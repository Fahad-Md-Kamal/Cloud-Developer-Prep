---
title: "Kafka Architecture and the Log"
---

# Kafka Architecture and the Log

**Apache Kafka** is a distributed, replicated **commit log**: an
append-only file of records that many programs can write to and read
from, spread over several servers. It is not a queue that deletes a
message once it is read. The log is kept for a set time, and each reader
tracks its own position in it.

- This is page 1 of 3 on Kafka's internals. Next:
  [Storage Internals and Retention](storage-internals-and-retention.md),
  then [Replication and Durability](replication-and-durability.md).
- For the short "Kafka or Redis?" comparison, see
  [Messaging: Kafka, Redis & AWS §1](../messaging-kafka-redis-and-aws.md#1-choosing-between-kafka-and-redis).
  This page explains the mechanism behind that answer.

!!! note "Version"
    Written for Apache Kafka 4.4 (released October 2026). Since 4.0,
    Kafka runs in KRaft mode only; ZooKeeper support is gone. Older
    behavior is mentioned only where it helps.

## 1. "What is Kafka, in plain words?"

**Answer:**

- Kafka is a **commit log as a service**: producers append records to
  the end, consumers read from any position.
- A **record** (also called a message or event) is a key, a value, a
  timestamp and optional headers. The value is just bytes to Kafka.
- A **producer** is a program that writes records. A **consumer** is a
  program that reads them.
- The log is **distributed**: it is split into pieces and copied across
  many servers (called **brokers**), so it can grow past one machine and
  survive a machine failure.
- Records stay on disk after being read. They are removed only by
  **retention** rules (by age, by size, or by key; see
  [Storage Internals §5](storage-internals-and-retention.md#5-retention-how-old-data-is-deleted)).
- That one design choice gives Kafka its main strengths:
    - Many independent readers of the same data.
    - Replay: re-read old data after a bug or for a new consumer.
    - High throughput, because writing to the end of a file is fast.

```text
producer A ──┐                     ┌──> consumer group "billing"   (at offset 7)
producer B ──┼──> topic "orders" ──┼──> consumer group "search"    (at offset 3)
producer C ──┘    (a log)          └──> consumer group "analytics" (at offset 7)
```

- Each consumer group has its own position. A slow group does not slow
  down the others, and does not delete anything for them.

## 2. "What are records, topics, partitions and offsets?"

<svg viewBox="0 0 900 420" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Live view of a Kafka topic: producers append records to three partitions by key, each partition is an ordered log with its own offsets, and two consumer groups read the same partitions independently" style="width:100%;max-width:900px;height:auto;display:block;margin:0 auto;font-family:sans-serif">
<circle cx="220.2" cy="391" r="6" fill="#2f6fdd" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="469.8" cy="391" r="6" fill="#17a2b8" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="583.88" cy="391" r="6" fill="#8e44ad" stroke="#ffffff" stroke-width="1.5"/>
<path d="M160 115 L290 97" fill="none" stroke="#2f6fdd" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M160 125 L290 187" fill="none" stroke="#e08a1e" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M160 255 L290 270" fill="none" stroke="#2e9b5f" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M160 270 L290 115" fill="none" stroke="#2f6fdd" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M520 97 L680 90" fill="none" stroke="#17a2b8" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M520 187 L680 95" fill="none" stroke="#17a2b8" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M520 277 L680 165" fill="none" stroke="#17a2b8" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M520 205 L680 265" fill="none" stroke="#8e44ad" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<rect x="10" y="90" width="150" height="70" rx="8" fill="#f0f0f0" stroke="#999"/>
<text x="85" y="120.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Producer A</text>
<text x="85" y="137.5" text-anchor="middle" font-size="11" fill="#1a1a1a">orders service</text>
<rect x="10" y="230" width="150" height="70" rx="8" fill="#f0f0f0" stroke="#999"/>
<text x="85" y="260.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Producer B</text>
<text x="85" y="277.5" text-anchor="middle" font-size="11" fill="#1a1a1a">checkout service</text>
<rect x="290" y="60" width="230" height="75" rx="8" fill="#e8f0fe" stroke="#4a6fa5"/>
<text x="405" y="93" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Partition 0</text>
<text x="405" y="110" text-anchor="middle" font-size="11" fill="#1a1a1a">append-only log: 0 1 2 3 4 ...</text>
<rect x="290" y="150" width="230" height="75" rx="8" fill="#e8f0fe" stroke="#4a6fa5"/>
<text x="405" y="183" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Partition 1</text>
<text x="405" y="200" text-anchor="middle" font-size="11" fill="#1a1a1a">append-only log: 0 1 2 3 4 ...</text>
<rect x="290" y="240" width="230" height="75" rx="8" fill="#e8f0fe" stroke="#4a6fa5"/>
<text x="405" y="273" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Partition 2</text>
<text x="405" y="290" text-anchor="middle" font-size="11" fill="#1a1a1a">append-only log: 0 1 2 3 4 ...</text>
<rect x="680" y="60" width="200" height="60" rx="8" fill="#e6f4ea" stroke="#3f8f5a"/>
<text x="780" y="85.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">billing: consumer 1</text>
<text x="780" y="102.5" text-anchor="middle" font-size="11" fill="#1a1a1a">reads P0 and P1</text>
<rect x="680" y="135" width="200" height="60" rx="8" fill="#e6f4ea" stroke="#3f8f5a"/>
<text x="780" y="160.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">billing: consumer 2</text>
<text x="780" y="177.5" text-anchor="middle" font-size="11" fill="#1a1a1a">reads P2</text>
<rect x="680" y="230" width="200" height="70" rx="8" fill="#fff4e0" stroke="#b9822f"/>
<text x="780" y="252" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">search: consumer</text>
<text x="780" y="269" text-anchor="middle" font-size="11" fill="#1a1a1a">own group, own offsets</text>
<text x="780" y="286" text-anchor="middle" font-size="11" fill="#1a1a1a">reads P0, P1, P2</text>
<text x="405" y="40" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Topic: orders (3 partitions)</text>
<text x="230.2" y="395" text-anchor="start" font-size="11" fill="#1a1a1a">same key = same partition = ordered</text>
<text x="479.8" y="395" text-anchor="start" font-size="11" fill="#1a1a1a">billing group</text>
<text x="593.88" y="395" text-anchor="start" font-size="11" fill="#1a1a1a">search group</text>
<text x="450" y="360" text-anchor="middle" font-size="12" font-weight="bold" fill="#555">Order is guaranteed inside a partition, not across partitions. Consumers pull; the log is not deleted when read.</text>
<rect x="287" y="57" width="236" height="81" rx="10" fill="none" stroke="#2f6fdd" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0;1;1;0;0" keyTimes="0;0.7111;0.8543;0.8568;1;1;1;1;1;1" dur="1.3965s" repeatCount="indefinite"/></rect>
<rect x="287" y="147" width="236" height="81" rx="10" fill="none" stroke="#e08a1e" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0;1;1;0;0" keyTimes="0;0.3501;0.4876;0.8625;1;1;1;1;1;1" dur="1.4547s" repeatCount="indefinite"/></rect>
<rect x="287" y="237" width="236" height="81" rx="10" fill="none" stroke="#2e9b5f" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0;1;1;0;0" keyTimes="0;0.4944;0.6378;0.8566;1;1;1;1;1;1" dur="1.3948s" repeatCount="indefinite"/></rect>
<rect x="677" y="57" width="206" height="66" rx="10" fill="none" stroke="#17a2b8" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0;1;1;0;0" keyTimes="0;0.5994;0.7395;0.8599;1;1;1;1;1;1" dur="1.428s" repeatCount="indefinite"/></rect>
<rect x="677" y="132" width="206" height="66" rx="10" fill="none" stroke="#17a2b8" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0;1;1;0;0" keyTimes="0;0.5514;0.6774;0.874;1;1;1;1;1;1" dur="1.5877s" repeatCount="indefinite"/></rect>
<rect x="677" y="227" width="206" height="76" rx="10" fill="none" stroke="#8e44ad" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.2242;0.351;0.7316;0.8584;1" dur="1.5767s" repeatCount="indefinite"/></rect>
<g opacity="0"><animateMotion dur="2.7931s" begin="-0s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.4272;1" path="M160 115 L290 97"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0342;0.393;0.4272;1" dur="2.7931s" begin="-0s" repeatCount="indefinite"/><circle r="7" fill="#2f6fdd" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0358;0.3914;0.4272;1" dur="2.7931s" repeatCount="indefinite"/>key=user-1</text></g>
<g opacity="0"><animateMotion dur="2.7931s" begin="-1.3965s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.4272;1" path="M160 115 L290 97"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0342;0.393;0.4272;1" dur="2.7931s" begin="-1.3965s" repeatCount="indefinite"/><circle r="7" fill="#2f6fdd" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="2.9093s" begin="-0.6s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.45;1" path="M160 125 L290 187"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.036;0.414;0.45;1" dur="2.9093s" begin="-0.6s" repeatCount="indefinite"/><circle r="7" fill="#e08a1e" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0.6s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0344;0.4157;0.45;1" dur="2.9093s" repeatCount="indefinite"/>key=user-2</text></g>
<g opacity="0"><animateMotion dur="2.9093s" begin="-2.0547s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.45;1" path="M160 125 L290 187"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.036;0.414;0.45;1" dur="2.9093s" begin="-2.0547s" repeatCount="indefinite"/><circle r="7" fill="#e08a1e" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="2.7897s" begin="-0.3s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.4265;1" path="M160 255 L290 270"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0341;0.3923;0.4265;1" dur="2.7897s" begin="-0.3s" repeatCount="indefinite"/><circle r="7" fill="#2e9b5f" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0.3s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0358;0.3906;0.4265;1" dur="2.7897s" repeatCount="indefinite"/>key=user-3</text></g>
<g opacity="0"><animateMotion dur="2.7897s" begin="-1.6948s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.4265;1" path="M160 255 L290 270"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0341;0.3923;0.4265;1" dur="2.7897s" begin="-1.6948s" repeatCount="indefinite"/><circle r="7" fill="#2e9b5f" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="3.8391s" begin="-1.2s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.479;1" path="M160 270 L290 115"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0383;0.4407;0.479;1" dur="3.8391s" begin="-1.2s" repeatCount="indefinite"/><circle r="7" fill="#2f6fdd" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-1.2s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.026;0.453;0.479;1" dur="3.8391s" repeatCount="indefinite"/>key=user-1 (same partition)</text></g>
<g opacity="0"><animateMotion dur="2.8559s" begin="-0.4s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.5098;1" path="M520 97 L680 90"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0408;0.469;0.5098;1" dur="2.8559s" begin="-0.4s" repeatCount="indefinite"/><circle r="7" fill="#17a2b8" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0.4s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.035;0.4748;0.5098;1" dur="2.8559s" repeatCount="indefinite"/>pull</text></g>
<g opacity="0"><animateMotion dur="2.8559s" begin="-1.828s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.5098;1" path="M520 97 L680 90"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0408;0.469;0.5098;1" dur="2.8559s" begin="-1.828s" repeatCount="indefinite"/><circle r="7" fill="#17a2b8" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="3.4779s" begin="-0.9s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.4824;1" path="M520 187 L680 95"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0386;0.4438;0.4824;1" dur="3.4779s" begin="-0.9s" repeatCount="indefinite"/><circle r="7" fill="#17a2b8" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0.9s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0288;0.4537;0.4824;1" dur="3.4779s" repeatCount="indefinite"/>pull</text></g>
<g opacity="0"><animateMotion dur="3.1755s" begin="-0.7s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.5591;1" path="M520 277 L680 165"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0447;0.5144;0.5591;1" dur="3.1755s" begin="-0.7s" repeatCount="indefinite"/><circle r="7" fill="#17a2b8" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0.7s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0315;0.5276;0.5591;1" dur="3.1755s" repeatCount="indefinite"/>pull</text></g>
<g opacity="0"><animateMotion dur="3.1755s" begin="-2.2877s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.5591;1" path="M520 277 L680 165"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0447;0.5144;0.5591;1" dur="3.1755s" begin="-2.2877s" repeatCount="indefinite"/><circle r="7" fill="#17a2b8" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="3.1535s" begin="-1s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.4926;1" path="M520 205 L680 265"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0394;0.4532;0.4926;1" dur="3.1535s" begin="-1s" repeatCount="indefinite"/><circle r="7" fill="#8e44ad" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-1s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0317;0.4609;0.4926;1" dur="3.1535s" repeatCount="indefinite"/>pull, own offset</text></g>
<g opacity="0"><animateMotion dur="3.1535s" begin="-2.5767s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.4926;1" path="M520 205 L680 265"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0394;0.4532;0.4926;1" dur="3.1535s" begin="-2.5767s" repeatCount="indefinite"/><circle r="7" fill="#8e44ad" stroke="#ffffff" stroke-width="2"/></g>
</svg>

**Answer:**

- A **topic** is a named stream of records, such as `orders`. It is the
  thing producers write to and consumers subscribe to.
- A single log on a single server cannot hold or serve unlimited data.
  So a topic is split into **partitions**.
- A **partition** is one ordered, append-only log. A topic with 6
  partitions is 6 separate logs.
- An **offset** is the position of a record inside one partition:
  0, 1, 2, and so on. Offsets only grow, and an offset is never reused
  or changed, even after old records are deleted.
- To find one record you need three things: topic, partition, offset.
- Which partition does a record go to?
    - If the record has a **key**, the producer hashes the key, so the
      same key always goes to the same partition (as long as the
      partition count stays the same).
    - If there is no key, the producer spreads records across
      partitions. The exact rules are in the producer page,
      [Producers in Depth](producers-in-depth.md) (covered later).

```text
topic "orders", 3 partitions

partition 0:  [0] [1] [2] [3] [4] ...  --> newest
partition 1:  [0] [1] [2] ...
partition 2:  [0] [1] [2] [3] ...
```

Create and inspect a topic with the CLI (Command Line Interface):

```bash
kafka-topics.sh --bootstrap-server localhost:9092 \
  --create --topic orders --partitions 6 --replication-factor 3

kafka-topics.sh --bootstrap-server localhost:9092 --describe --topic orders
```

- `--bootstrap-server` is any broker to start from. The client asks it
  for the full cluster layout and then talks to the right brokers.
- `--replication-factor 3` means each partition is stored on 3 brokers
  (see [Replication and Durability](replication-and-durability.md)).

A minimal Java producer (the client library is `kafka-clients`):

```java
Properties props = new Properties();
props.put("bootstrap.servers", "broker1.example.com:9092");
props.put("key.serializer", "org.apache.kafka.common.serialization.StringSerializer");
props.put("value.serializer", "org.apache.kafka.common.serialization.StringSerializer");

try (Producer<String, String> producer = new KafkaProducer<>(props)) {
    producer.send(new ProducerRecord<>("orders", "order-42", "{\"total\": 19.99}"));
}
```

## 3. "Why is Kafka built on a log, and what does that give you?"

**Answer:**

- The core idea: **a log is the simplest data structure that keeps
  order.** Append to the end, read forward by position. Almost
  everything Kafka offers follows from that.
- **Ordering is per partition, not per topic.**
    - Inside one partition, records are read in exactly the order they
      were written.
    - Across partitions there is no order guarantee.
    - Practical rule: put records that must stay in order (all events
      of one order) on the same partition by giving them the same key.
- **Replay.** Because reading does not delete, a consumer can move its
  offset back and re-read.
    - Fix a bug in a consumer, rewind, and reprocess.
    - Add a new consumer (for example, a search indexer) that starts
      from the oldest record.
- **Fast sequential disk I/O (Input/Output).** Appending and reading
  forward is the access pattern disks and the operating system cache do
  best. Details in
  [Storage Internals §2](storage-internals-and-retention.md#2-why-is-kafka-fast-the-page-cache-and-zero-copy).
- **Simple broker, smart client.** The broker does not track who read
  what per message. It stores the log; each consumer group stores one
  number per partition (its offset). This is why one broker can serve
  many readers cheaply.
- **Trade-offs you accept:**
    - No per-message routing, priority or delay. It is a log, not a
      broker with queues and rules.
    - Order and parallelism pull against each other: more partitions
      means more parallel readers but less global order.
    - The partition count is a design decision that is hard to undo
      (see §4).

## 4. "How do brokers and partitions fit together in a cluster?"

**Answer:**

- A **broker** is one Kafka server process. A **cluster** is a set of
  brokers working together.
- Each partition is stored on several brokers (its **replicas**).
  Exactly one replica is the **leader**; the others are **followers**.
    - Producers and consumers talk to the leader of each partition.
    - Followers copy the leader. How that works is the topic of
      [Replication and Durability](replication-and-durability.md).
- Leaders are spread over brokers, so load is spread too. A topic with
  6 partitions on 3 brokers has about 2 leaders per broker.
- Every partition lives on one server per replica. That has real
  consequences:
    - The partition count caps **consumer parallelism** inside one
      group: at most one consumer in a group reads a given partition at
      a time. 6 partitions means at most 6 active consumers per group.
    - Partitions can be **increased but never decreased**.
    - Increasing the count changes the key-to-partition mapping
      (`hash(key) % N`), so the same key can land on a different
      partition afterwards. Per-key order across the change is lost.
    - So choose the count with growth in mind, then leave it.
- Never change the partition count of Kafka's internal topics
  (`__consumer_offsets`, `__transaction_state`, `__share_group_state`,
  `__cluster_metadata`).
- Topic names can be up to 249 characters.

Spread across brokers (replication factor 2 shown for brevity):

```text
            broker 1        broker 2        broker 3
orders-0    leader          follower        -
orders-1    -               leader          follower
orders-2    follower        -               leader
```

## 5. "Who pushes data: does Kafka send to consumers, or do they pull?"

**Answer:**

- Consumers **pull**. A consumer sends a fetch request ("give me records
  from partition 2, starting at offset 500") and the broker answers.
- Why pull and not push:
    - **The consumer controls its own speed.** A slow consumer is not
      flooded; it just falls behind (this gap is called **lag**).
    - **Batching is natural.** One fetch can return many records, which
      is efficient. A push system must guess when to send.
    - **Rewind is trivial.** The consumer chooses the offset in each
      request.
- The downside of pull is idle polling. Kafka reduces it with a
  long-poll: a fetch can wait on the broker until enough data arrives
  (`fetch.min.bytes`, `fetch.max.wait.ms`).
- Where does a consumer keep its position?
    - In an internal topic called `__consumer_offsets`, stored by
      **consumer group** (a set of consumers that share the work of
      reading a topic, identified by a `group.id` such as `billing`).
    - Inside one group, each partition goes to exactly one member. Two
      groups each get every record.
- Reading from the CLI:

```bash
kafka-console-consumer.sh --bootstrap-server localhost:9092 \
  --topic orders --from-beginning --group billing
```

- Groups, rebalancing and committing offsets are covered later in
  [Consumers and Consumer Groups](consumers-and-consumer-groups.md).

## 6. "How is a Kafka cluster laid out in KRaft mode: broker vs controller?"

**Answer:**

- A Kafka cluster must keep **metadata**: which topics exist, how many
  partitions, which broker leads which partition, configs, ACLs
  (Access Control Lists). This is the cluster's "brain".
- **KRaft** (Kafka's Raft-based metadata quorum) stores that metadata
  inside Kafka itself, as a log. Before 4.0, a separate system,
  Apache ZooKeeper, did this job. It is removed in 4.0.
- Each node has one or two roles, set with `process.roles`:
    - `broker`: stores partition data and serves producers and consumers.
    - `controller`: takes part in the metadata quorum.
    - `broker,controller`: both in one process (**combined mode**).
- **Controllers** form a quorum. One is the **active controller** (the
  leader); the others are standbys that copy its metadata log.
    - The active controller handles changes: create a topic, elect a new
      partition leader after a broker dies, update configs.
    - The metadata log is an internal topic called `__cluster_metadata`.
    - Controllers keep metadata in memory and on disk. The docs call
      about 5 GB of disk "sufficient" for a typical cluster.
- **Brokers** send heartbeats to the controller. A broker that stops
  heartbeating (see `broker.session.timeout.ms`) is considered gone, and
  its partitions get new leaders.
- Use **3 or 5 controllers**. A quorum needs a majority alive, so
  tolerating N failed controllers needs 2N+1 controllers: 3 controllers
  survive 1 failure, 5 survive 2.
- **Combined mode is not recommended for critical production.** A
  broker under heavy load or restart then also weakens the quorum.
  Dedicated controller nodes are the safer layout; combined mode is fine
  for development and small setups.

Two example `server.properties` snippets:

```properties
# dedicated controller node
process.roles=controller
node.id=1
controller.listener.names=CONTROLLER
listeners=CONTROLLER://ctrl1.example.com:9093
controller.quorum.bootstrap.servers=ctrl1.example.com:9093,ctrl2.example.com:9093,ctrl3.example.com:9093
```

```properties
# dedicated broker node
process.roles=broker
node.id=101
controller.listener.names=CONTROLLER
listeners=PLAINTEXT://broker1.example.com:9092
advertised.listeners=PLAINTEXT://broker1.example.com:9092
controller.quorum.bootstrap.servers=ctrl1.example.com:9093,ctrl2.example.com:9093,ctrl3.example.com:9093
```

- `controller.quorum.bootstrap.servers` is how nodes find the active
  controller. This is the **dynamic quorum** style (KIP-853, where the
  quorum members can change without a full restart). The older style is
  a fixed list in `controller.quorum.voters`.
- Each node's storage must be formatted once before first start:

```bash
KAFKA_CLUSTER_ID="$(kafka-storage.sh random-uuid)"
kafka-storage.sh format --cluster-id "$KAFKA_CLUSTER_ID" \
  --config server.properties --standalone      # first controller, dynamic quorum
```

- `--standalone` is for the very first controller of a dynamic quorum;
  `--initial-controllers` is the option when several start together. See
  the official docs for the exact form for your layout.
- Metric to watch: `ActiveControllerCount` is 1 on the active controller
  and 0 on all others.
- Quorum voting and failover are explained in
  [Replication and Durability §6](replication-and-durability.md#6-kraft-quorum-and-controller-failover).

## 7. "What changed in Kafka 4.x that I should know?"

**Answer:**

- **ZooKeeper is gone (4.0).** KRaft is the only mode. To move an old
  ZooKeeper cluster, upgrade through the 3.9 bridge release first, then
  to 4.x.
- **Release rhythm:** about 3 releases per year. 4.4.0 is the latest;
  4.3.x and 4.2.x are also supported lines.
- **Java:** brokers, Connect and tools need Java 17. Clients and Kafka
  Streams run on Java 11 or newer. Java 17, 21 and 25 are fully
  supported.
- **Removed in 4.0:** the old `DefaultPartitioner` and
  `UniformStickyPartitioner` (the built-in partitioner replaced them),
  `poll(long)` on the consumer (use `poll(Duration)`), the old
  `alterConfigs` admin call (use `incrementalAlterConfigs`), MirrorMaker 1,
  and the `log.message.format.version` setting.
- **Producer default:** `linger.ms` changed from 0 to 5, so producers
  wait up to 5 ms to build bigger batches.
- **New consumer rebalance protocol (KIP-848):** generally available
  since 4.0. The server side is on by default; clients opt in with
  `group.protocol=consumer`. Rebalances become incremental and
  coordinated by the broker.
- **Share groups (KIP-932), "queues for Kafka":** preview in 4.1,
  production-ready from 4.2. Consumers acknowledge records one by one,
  and you can have more consumers than partitions.
- **Transactions v2 (KIP-890):** better protection against hanging
  transactions, enabled through the `transaction.version=2` feature.
- **Tiered storage (KIP-405):** old segments can be moved to cheaper
  remote storage (see
  [Storage Internals §7](storage-internals-and-retention.md#7-tiered-storage-keeping-old-data-somewhere-cheaper)).
- **4.4:** `broker.id` is deprecated in favor of `node.id`, which is
  already the name used in KRaft configs.

## 8. "When do you use Kafka, and when a queue or Redis?"

**Answer:**

- The deciding question: **is the message a task to finish once, or an
  event that many readers may use, now or later?**
- Use **Kafka** when:
    - Several independent systems must react to the same event
      (analytics, search index, notifications).
    - You need **replay**: reprocess history, or bootstrap a new service.
    - Throughput is high and you need durable, replicated storage.
    - You want ordered processing per key (all events of one customer).
    - You build streaming pipelines or an event log as a source of truth
      (see event sourcing in
      [Consistency and Consensus §2](../consistency-and-consensus.md#2-eventual-consistency-in-practice-event-sourcing)).
- Use a **queue** (RabbitMQ, SQS) when:
    - Each message is a job to do once, and then it can disappear.
    - You need per-message features: routing rules, priorities, delays,
      dead-letter queues out of the box, no partition planning.
    - See
      [Messaging §3](../messaging-kafka-redis-and-aws.md#3-aws-sqs-vs-kafka-and-how-to-actually-handle-duplicate-events)
      for SQS vs Kafka and how to handle duplicate events.
- Use **Redis** (lists, or streams) when the workload is small: low
  latency, short retention, one consumer group, and you already run
  Redis. It is less work to operate. Redis memory limits and weaker
  durability guarantees are the usual reasons to move to Kafka.
- Kafka has a real **operational cost**: partition planning, replication
  settings, consumer group behavior, upgrades. Do not use it for "send
  one email in the background".
- The gap is narrowing: **share groups** (4.2+) give queue-style
  per-record acknowledgment on top of Kafka. They suit job-like work
  that you still want on a durable log.
- Quick table:

| Need | Kafka | Queue | Redis |
| --- | --- | --- | --- |
| Many readers of the same data | Yes, by design | Needs fan-out setup | Streams only |
| Replay old data | Yes, within retention | Usually no | Limited |
| Per-message routing or priority | No | Yes | Basic |
| Ordering | Per partition | Varies | Per list or stream |
| Operational weight | High | Low to medium | Low |

## 9. Interview Questions You're Likely to Get Asked

**Fundamentals**

- "What is Kafka, and how is it different from a message queue?" —
  expects: a distributed commit log; records are kept and replayable,
  each consumer group has its own offset, not deleted on read; §1, §8.
- "What is a partition, and why does Kafka have them?" — expects: one
  ordered log; the unit of storage, ordering and parallelism; §2, §4.
- "What is an offset?" — expects: position of a record inside one
  partition; never reused; consumers store it per group; §2, §5.
- "Is order guaranteed in Kafka?" — expects: only within a partition;
  use a key to keep related records together; §3.

**Design**

- "How many partitions should a topic have?" — expects: enough for the
  target consumer parallelism and throughput with growth room; can
  increase, never decrease, and increasing breaks key mapping; §4.
- "Why does Kafka use pull instead of push?" — expects: consumer
  controls rate, natural batching, easy rewind; §5.
- "Kafka or Redis for background jobs?" — expects: Redis or a task
  queue for simple one-consumer jobs; Kafka for fan-out, replay and
  durability; §8.

**Cluster**

- "What did KRaft replace, and what are broker and controller roles?" —
  expects: ZooKeeper; controllers keep the metadata log and elect
  leaders, brokers serve data; 3 or 5 controllers; §6.
- "What happens when a broker fails?" — expects: the controller notices
  missed heartbeats and elects new leaders for its partitions from the
  followers; §4, §6, and
  [Replication and Durability](replication-and-durability.md).
- "What changed in Kafka 4.0?" — expects: ZooKeeper removed, KRaft only,
  new consumer protocol (KIP-848), old partitioners removed, producer
  `linger.ms` default 5; §7.

## Code Samples

No dedicated code samples for this page — snippets are inline.
