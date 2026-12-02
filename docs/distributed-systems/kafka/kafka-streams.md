---
title: "Kafka Streams"
---

# Kafka Streams

**Kafka Streams** is a Java library you add to your own application to
read topics, transform, aggregate and join the data, and write results
back to topics. It is a **library, not a cluster**: there is nothing to
install on the Kafka brokers and no separate processing servers. You
scale by starting more copies of your app.

Builds on [Consumers and Consumer Groups](consumers-and-consumer-groups.md),
[Producers in Depth](producers-in-depth.md),
[Replication and Durability](replication-and-durability.md) and
[Delivery Semantics and Transactions](delivery-semantics-and-transactions.md).

!!! note "Version"
    Written for Apache Kafka 4.4 (KRaft only, no ZooKeeper). Streams
    client apps run on Java 11 or newer (the brokers need Java 17).
    The DSL (Domain Specific Language) names below are from the
    `org.apache.kafka.streams` API. Check the Javadoc of your exact
    version for method signatures.

## 1. What Streams Is: a Library, Not a Cluster

**"What is Kafka Streams, and how is it different from Spark or Flink?"**

**Answer:**

- Core idea: a Streams app is **just a Kafka consumer and producer with
  a processing model on top**. Kafka does the distribution, Streams adds
  the operators and state.
- No external dependency besides Kafka itself. You package it in a normal
  jar and deploy it like any service (container, Kubernetes, VM).
- How it scales: one **task** per input partition. Tasks are spread over
  all running instances of your app, using the same consumer-group
  mechanism as in [Consumers and Consumer Groups](consumers-and-consumer-groups.md).
    - Start another instance with the same `application.id`: tasks move to it.
    - Stop an instance: its tasks move to the others.
    - More instances than input partitions leaves the extra ones idle.
- `application.id` is the key setting. It is used as the consumer group
  id and as the prefix for internal topic names, so two different apps
  must never share one by accident.
- Compared to cluster engines, the trade-offs are in
  [§11](#11-streams-vs-flink-or-spark-a-general-guide).
- Related: **ksqlDB** is a separate SQL layer built on Kafka Streams.
  It is not covered here.

## 2. KStream, KTable and GlobalKTable

**"Explain the difference between a KStream and a KTable."**

**Answer:**

- One data, two readings:
    - **KStream** = a record stream. Every record is an **insert**, an independent event.
    - **KTable** = a changelog. Every record is an **upsert** for its key, so the table holds the *latest value per key*. A `null` value deletes the key (a tombstone).
- Same input, different result. For records `("alice", 1)` then `("alice", 3)`:
    - as a KStream, summing gives `4`
    - as a KTable, the latest value is `3`
- This is the **stream-table duality**: a table is a stream compacted to
  its latest value per key (which is exactly what log compaction does,
  see [Storage Internals and Retention](storage-internals-and-retention.md)),
  and a stream is the full history of changes to a table.
- Use KStream for events ("order placed"), KTable for state ("current
  customer profile").
- **GlobalKTable** is a KTable where **every app instance holds all
  partitions** of the topic, not just its share.
    - Joins against it need no co-partitioning ([§7](#7-joins-and-co-partitioning)).
    - It has no notion of time, so it is not for time-based logic.
    - Cost: storage and network on every instance. Fit it to small
      reference data (country codes, product catalog), not large topics.

## 3. Stateless vs Stateful Operations

**"Which operations need state, and why does that matter?"**

**Answer:**

- **Stateless**: look at one record at a time and remember nothing.
  `map`, `mapValues`, `filter`, `flatMap`, `flatMapValues`, `peek`,
  `branch`-style routing. Cheap, and recovery is trivial.
- **Stateful**: need memory of earlier records. Aggregations (`count`,
  `reduce`, `aggregate`), windowing, and joins.
- Why it matters: state must survive crashes and move when tasks move
  between instances. That is the hard part of stream processing, and the
  next section is how Streams does it.

## 4. State Stores, Changelog Topics and Standby Replicas

**"Where does Streams keep state, and what happens when an instance dies?"**

**Answer:**

- A **state store** is a local key-value store next to the task that uses
  it. The default is **RocksDB** (an embedded on-disk database), so state
  can be larger than memory and reads are local and fast.
- A local disk is not safe storage. So every update is also written to a
  **changelog topic**, an internal compacted Kafka topic.
    - The topic is the durable source of truth, the store is a cache of it.
    - Its replication follows the topic setting, default `replication.factor`
      of `-1` means "use the broker default". See
      [Replication and Durability](replication-and-durability.md).
- Recovery: when a task starts on a new instance, it **replays the
  changelog** into an empty local store. For a big store this can take
  minutes, and the task does no work until it finishes.
- **Standby replicas** shorten that wait. With `num.standby.replicas`
  above 0 (the default is 0), another instance keeps a warm copy of the
  store by continuously reading the changelog. On failure it takes over
  almost immediately.
    - Trade-off: extra disk and network for faster failover. `1` is a common choice for important apps.
    - Related settings: `max.warmup.replicas` (default 2) and `acceptable.recovery.lag` (default 10000) control how a new instance warms up a store before taking the task.
- Name your stores. A store must have an explicit name to be queried
  from outside ([§9](#9-interactive-queries)), and stable names keep
  internal topic names stable across code changes.

```java
KTable<String, Long> counts = orders
    .groupByKey()
    .count(Materialized.as("orders-per-customer"));
```

## 5. Windowing and Grace Periods

**"How do you count events per five minutes when events arrive late?"**

**Answer:**

- A **window** groups records of the same key by time, so an aggregation
  has an end. Types:

| Window | Shape | Use |
|---|---|---|
| Tumbling | Fixed size, no overlap | "Orders per 5 minutes" |
| Hopping | Fixed size, advance smaller than size (overlaps) | "Moving 10 minute window every minute" |
| Sliding | Fixed size, based on record time differences | "Any two events within 10 seconds" |
| Session | Closed by a gap of inactivity | "One user visit" |

- Which time? By default Streams uses the record's **event time**
  (timestamp in the record), not the processing clock. See
  [Producers in Depth](producers-in-depth.md) for where that timestamp comes from.
- Real data arrives **out of order**. The **grace period** is how long a
  window stays open for late records after its end.
    - A record is dropped if **stream time** (the highest timestamp seen so far) is greater than window end plus grace.
    - Short grace = faster results, more dropped late data. Long grace = more correct, later results and more state kept.
- Results update on every record by default, so a window emits many
  intermediate updates. To get only the **final** result per window, use
  `suppress(Suppressed.untilWindowCloses(...))`. The final result then
  appears only after the window closes, which is after end plus grace.

```java
orders
  .groupByKey()
  .windowedBy(TimeWindows.ofSizeAndGrace(Duration.ofMinutes(5), Duration.ofSeconds(30)))
  .count()
  .suppress(Suppressed.untilWindowCloses(Suppressed.BufferConfig.unbounded()))
  .toStream()
  .to("orders-per-5min");
```

- An unbounded suppression buffer can run out of memory with many keys. Read the `BufferConfig` options in the Javadoc before using this in production.

## 6. Repartition Topics

**"Why does Streams create extra topics I did not ask for?"**

**Answer:**

- Rule behind it: records with the same key must be handled by **the same
  task**, or per-key state (a count, a join) would be split over several
  instances and be wrong.
- Input records are partitioned by whatever key the producer used. If
  your code **changes the key** (`map`, `selectKey`, `flatMap`) and a later
  grouping or join needs the new key, Streams must reshuffle the data.
- It does that by writing to an internal **repartition topic** and
  reading it back, partitioned by the new key. That is a real network and
  disk round trip.
- `groupBy` always repartitions. `groupByKey` does not, but only works if
  the key is already right.
- Cheaper habits:
    - use `mapValues` and `flatMapValues` when you do not need to change the key (they never trigger repartitioning)
    - set the right key once, early
    - give repartition and state names with `Grouped.as(...)` or `Materialized.as(...)` so topology changes do not rename topics
- Both repartition and changelog topics are visible with
  `kafka-topics.sh --list`, named after your `application.id`.

## 7. Joins and Co-Partitioning

**"What does it mean that join inputs must be co-partitioned?"**

**Answer:**

- A join looks up records with the same key from two inputs. A task
  processes one partition number of **both** inputs together. For the
  matching key to be in the same task, both topics must:
    - have the **same number of partitions**
    - use the **same partitioning strategy** (same hash of the same key)
- Streams does **not** fix this for you. Violating it gives wrong or
  missing join results, not an obvious error. Checking it is your job.
- Why changing partition count later is dangerous: it changes
  `hash(key) % N`, so keys land in different partitions. See
  [Producers in Depth](producers-in-depth.md).
- Join kinds, by input type:

| Join | Result | Notes |
|---|---|---|
| KStream to KStream | Windowed | Matches events close in time, needs a join window |
| KStream to KTable | Enriches each event with the latest table value | Not windowed |
| KTable to KTable | A new table | Updates when either side changes |
| KStream or KTable to GlobalKTable | Enrichment by a derived key | No co-partitioning needed |

- Practical default: enrich a stream with reference data using a
  GlobalKTable if it is small, otherwise co-partition and use a KTable.

## 8. Exactly-Once in Streams

**"How does Kafka Streams give exactly-once?"**

**Answer:**

- One setting: `processing.guarantee=exactly_once_v2`. The default is
  `at_least_once`.
- It builds on the **transactions** from
  [Delivery Semantics and Transactions](delivery-semantics-and-transactions.md):
  for each batch, Streams writes output records, state store changelog
  updates and the **consumer offset commit** in **one atomic transaction**.
  Either all happen or none.
- Without that, a crash between "wrote the output" and "committed the
  offset" reprocesses the input, producing duplicate output and
  double-counted aggregates.
- Requirements and notes:
    - brokers 2.5 or newer; `exactly_once_v2` arrived in Kafka 2.6.0
    - the older values `exactly_once` and `exactly_once_beta` are deprecated
    - `commit.interval.ms` defaults to 30000 for at-least-once and **100** for exactly-once, so commits are much more frequent
- Same boundary as always: it covers reads and writes **inside Kafka**.
  A call to a REST API or a database from inside a processor is not
  rolled back. Make those idempotent.
- Downstream consumers must read with `isolation.level=read_committed`,
  otherwise they can see output from aborted transactions.

## 9. Interactive Queries

**"Can another service query the data your Streams app has aggregated?"**

**Answer:**

- Yes. **Interactive queries** let you do read-only lookups on the local
  state stores, so a result can be served without writing it to an
  external database.
- Each instance holds only its **share** of keys. A query for a key held
  by another instance must be sent to that instance. Streams tells you
  which instance owns a key. You build the HTTP or RPC layer between
  instances yourself.
- The store must have a name ([§4](#4-state-stores-changelog-topics-and-standby-replicas)).
- State is eventually consistent while tasks restart or move, so queries
  can fail or be stale during a rebalance.
- Good fit: dashboards and "current count per customer" lookups.
  Poor fit: anything needing strong consistency or ad-hoc queries over
  all data. Write results to a database for that.

## 10. A Word-Count and Aggregate Example

**"Show a simple Streams application."**

```java
Properties props = new Properties();
props.put(StreamsConfig.APPLICATION_ID_CONFIG, "word-count");
props.put(StreamsConfig.BOOTSTRAP_SERVERS_CONFIG, "kafka.example.com:9092");
props.put(StreamsConfig.DEFAULT_KEY_SERDE_CLASS_CONFIG, Serdes.String().getClass());
props.put(StreamsConfig.DEFAULT_VALUE_SERDE_CLASS_CONFIG, Serdes.String().getClass());
props.put(StreamsConfig.PROCESSING_GUARANTEE_CONFIG, StreamsConfig.EXACTLY_ONCE_V2);

StreamsBuilder builder = new StreamsBuilder();

KStream<String, String> lines = builder.stream("text-lines");

KTable<String, Long> counts = lines
    .flatMapValues(line -> Arrays.asList(line.toLowerCase().split("\\W+")))
    .groupBy((key, word) -> word)                       // key changes -> repartition topic
    .count(Materialized.as("word-counts"));             // named store + changelog topic

counts.toStream().to("word-counts-out", Produced.with(Serdes.String(), Serdes.Long()));

KafkaStreams streams = new KafkaStreams(builder.build(), props);
Runtime.getRuntime().addShutdownHook(new Thread(streams::close));
streams.start();
```

- Reading it:
    - `flatMapValues` is stateless and keeps the key, no repartition.
    - `groupBy` picks the **word** as new key, so Streams creates a repartition topic.
    - `count` is stateful: RocksDB store plus changelog topic, both named after `application.id`.
    - `to(...)` writes the table's update stream to an output topic.
- A second example, summing order totals per customer:

```java
KTable<String, Double> totals = builder
    .<String, Order>stream("orders")                    // value serde must be set for Order
    .groupByKey()
    .aggregate(
        () -> 0.0,
        (customerId, order, running) -> running + order.total(),
        Materialized.<String, Double, KeyValueStore<Bytes, byte[]>>as("customer-totals")
            .withValueSerde(Serdes.Double()));
```

- `aggregate` needs an initializer (the starting value) and an adder.
  Forgetting serdes (serializer and deserializer pairs) is the most common
  runtime error for new users.
- You can print the full processing graph with `builder.build().describe()`,
  and it is the quickest way to find unexpected repartition topics.

## 11. Streams vs Flink or Spark: a General Guide

**"When would you pick Kafka Streams, and when Flink or Spark?"**

**Answer:**

- Hedged guidance, not a benchmark. Check current docs for every claim
  about a specific engine.
- **Kafka Streams fits when:**
    - your data starts and ends in Kafka
    - you want to ship it as a normal app, with your own CI, deployment and monitoring
    - the team is on the JVM (Java Virtual Machine)
    - you want no extra cluster to operate
- **A cluster engine (Flink, Spark) fits when:**
    - the sources or sinks are not mainly Kafka (files, many databases, batch plus stream)
    - you need very large or complex jobs, or SQL and batch-style analytics, or non-JVM languages
    - a platform team already runs the cluster for many jobs
- Cost of the Streams approach: your app owns its state, disk, and
  rebalancing behavior. Large state means slow restarts, which is the
  reason for standby replicas.
- Cost of the cluster approach: another system to run, upgrade and secure.
- For simple per-record movement, [Kafka Connect](connect-and-schema-registry.md)
  with transforms may be enough, and no processing framework is needed.

## 12. Interview Questions You're Likely to Get Asked

**Basics**

- "Is Kafka Streams a cluster?" — expects no, a library inside your app; scaling by running more instances of the same `application.id`, [§1](#1-what-streams-is-a-library-not-a-cluster).
- "KStream vs KTable vs GlobalKTable?" — expects insert vs upsert vs fully replicated table, plus the `("alice",1),("alice",3)` example, [§2](#2-kstream-ktable-and-globalktable).
- "What is stream-table duality?" — expects a table is a stream compacted to the latest value per key, and a stream is a table's change history, [§2](#2-kstream-ktable-and-globalktable).

**State and fault tolerance**

- "Where is state stored and how is it recovered?" — expects RocksDB locally, changelog topic as durable copy, replay on restart, [§4](#4-state-stores-changelog-topics-and-standby-replicas).
- "How do you shorten failover for a big state store?" — expects `num.standby.replicas` above 0, [§4](#4-state-stores-changelog-topics-and-standby-replicas).

**Time and joins**

- "What is a grace period?" — expects how long a window accepts late records; dropped if stream time passes window end plus grace, [§5](#5-windowing-and-grace-periods).
- "Why did my join return nothing?" — expects check co-partitioning: same partition count and same partitioning strategy, [§7](#7-joins-and-co-partitioning).
- "When does Streams create a repartition topic?" — expects after a key-changing operation followed by a grouping or join; prefer `mapValues`, [§6](#6-repartition-topics).

**Guarantees and serving**

- "How do you get exactly-once in Streams?" — expects `processing.guarantee=exactly_once_v2`: output, state updates and offset commit in one transaction; still not external side effects, [§8](#8-exactly-once-in-streams).
- "How would you expose aggregated results to another service?" — expects interactive queries on named stores, with routing to the owning instance, [§9](#9-interactive-queries).
- "Streams or Flink?" — expects Kafka-in/Kafka-out and no extra cluster vs a general processing engine, with hedged trade-offs, [§11](#11-streams-vs-flink-or-spark-a-general-guide).

## Code Samples

No dedicated code samples for this page — snippets are inline.
