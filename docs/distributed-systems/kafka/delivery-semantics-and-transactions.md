---
title: "Kafka Delivery Semantics & Transactions"
---

# Kafka Delivery Semantics & Transactions

**Delivery semantics** describe how many times a record is processed
when failures (crashes, timeouts, lost responses) happen: zero or once,
once or more, or exactly once. Kafka's default is "at least once".
**Transactions** let a producer write to several partitions, and commit
consumer offsets, as one atomic unit, which is the building block for
"exactly once" inside Kafka.

Backward references: the producer pipeline is in
[Producers In Depth](producers-in-depth.md), offsets and commits in
[Consumers & Consumer Groups](consumers-and-consumer-groups.md), the
durability layer these guarantees sit on in
[Replication & Durability](replication-and-durability.md), and the log
in [Kafka Architecture & the Log](kafka-architecture-and-the-log.md).

!!! note "Version"
    Written for Apache Kafka 4.4 (KRaft only, no ZooKeeper). Transactions
    v2 (KIP-890) has been available on the server since 4.0 via the
    feature flag `transaction.version=2`; with 4.0+ producers the epoch
    is bumped on every transaction. Internals of the transaction
    coordinator are summarized at a high level here; see the official
    docs for protocol details.

## 1. The Three Delivery Semantics

**"What do at-most-once, at-least-once and exactly-once mean in Kafka,
and which one do you get by default?"**

**Answer:**

- Core idea: failures can happen between "do the work" and "record that
  the work is done". The order of those two steps *is* the semantic.
- **At-most-once**: record progress first, then process.
    - Producer: send with `acks=0` and no retries.
    - Consumer: commit the offset **before** handling the record.
    - A crash loses records; none are repeated.
- **At-least-once** (the default): process first, then record progress.
    - Producer: `acks=all` with retries, but without idempotence a
      retry after a lost response writes a duplicate.
    - Consumer: commit **after** handling. A crash re-delivers the
      uncommitted records.
    - No loss, but duplicates are possible.
- **Exactly-once**: the effect of each record happens once, even with
  retries and crashes.
    - Inside Kafka it is achievable: idempotent producer + transactions
      + `read_committed` consumers, with offsets committed in the same
      transaction as the output.
    - Across outside systems it needs cooperation from those systems
      ([§6](#6-what-exactly-once-does-not-cover)).
- Why you cannot get it for free: a network call can succeed while its
  acknowledgement is lost. The sender cannot tell "failed" from "lost
  reply", so it must either retry (maybe duplicate) or not (maybe
  lose). Exactly-once is built by making the retry **safe**.

    | Semantic | Duplicates | Loss | Typical use |
    | --- | --- | --- | --- |
    | At-most-once | no | possible | metrics, logs where gaps are fine |
    | At-least-once | possible | no | most apps, with idempotent handling |
    | Exactly-once | no (within Kafka) | no | Kafka-to-Kafka pipelines, money-like counts |

## 2. How the Idempotent Producer Works

**"How can the broker tell that a retried batch is a duplicate?"**

**Answer:**

- Core idea: every batch is stamped with a **producer ID** and a
  **sequence number**; the broker keeps the last accepted sequence per
  producer and partition and refuses repeats.
- Step by step:
    - On start, an idempotent producer asks the broker for a **producer
      ID** (PID). Idempotence is on by default in 4.4
      (`enable.idempotence=true`).
    - For each partition it keeps a counter: batch 0, 1, 2, and so on,
      with sequence numbers per record in the batch.
    - The partition leader stores the latest sequence it has accepted
      for each PID. This state is kept with the partition's log files
      (the `.snapshot` file, see
      [Storage Internals & Retention](storage-internals-and-retention.md)).
    - A retried batch with an already-seen sequence is acknowledged but
      **not appended again**.
    - A batch that skips ahead (a gap) is rejected with an
      out-of-order-sequence error, so ordering is also protected even
      with up to 5 requests in flight.
- Because the dedup state is on the partition leader and replicated with
  the log, it survives leader failover (see
  [Replication & Durability](replication-and-durability.md)).
- Limits:
    - The PID is tied to one producer *instance*. If the process
      restarts it gets a new PID, so duplicates across a restart are
      **not** caught.
    - It only covers writes to Kafka by that producer; it says nothing
      about what your consumer did.
    - Per partition only: it cannot make a write to two partitions
      atomic.
- Requirements and defaults: `acks=all`, `retries` above 0 (default is
  2147483647), `max.in.flight.requests.per.connection` of 5 or less.

## 3. Transactions

**"What is a Kafka transaction and what problem does it solve?"**

**Answer:**

- Core idea: a transaction makes writes to **multiple partitions and
  topics** (and consumer offset commits) become visible **all together
  or not at all**.
- Setup: give the producer a stable **`transactional.id`**
  (default `null`, which means no transactions).
    - It identifies "the logical producer" across restarts, unlike the
      PID.
    - `transaction.timeout.ms` (default 60000): the longest a
      transaction may stay open before the coordinator aborts it.
- The API calls: `initTransactions()`, `beginTransaction()`, `send(...)`
  (many), `sendOffsetsToTransaction(...)`, then `commitTransaction()` or
  `abortTransaction()`.
- Rough mechanism (high level only):
    - A **transaction coordinator** (a broker; its state lives in the
      internal topic `__transaction_state`) tracks which partitions the
      transaction touched.
    - Records are written to the partition logs immediately, but marked
      as part of an open transaction.
    - At commit (or abort) the coordinator writes **control markers**
      into every involved partition, which tells readers whether those
      records count.
- **Fencing (zombie protection).**
    - `initTransactions()` registers the `transactional.id` and
      increases an **epoch** for it. Any older producer with the same
      id now has a stale epoch and its writes are rejected
      (`ProducerFencedException`); it must shut down.
    - It also aborts any transaction the previous instance left open.
    - Why this matters: after a network partition or long pause, an old
      "zombie" instance may wake up and write duplicates. Fencing
      stops it.
    - Rule: the `transactional.id` must be stable per logical task,
      and unique among concurrently running instances (for example,
      derived from the input partition or the pod's stable name).
- Visibility is decided on the **reading** side, next section.

## 4. Reading Transactions: `read_committed` and the LSO

**"How does a consumer avoid seeing records from aborted transactions?"**

**Answer:**

- Core idea: consumers choose `isolation.level`:
    - `read_uncommitted` (default): see everything, including records
      of open and aborted transactions.
    - `read_committed`: see only non-transactional records and records
      of **committed** transactions.
- The **last stable offset (LSO)** is the boundary: the offset before
  the first still-open transaction. A `read_committed` consumer can
  only read up to the LSO. Records after it may be committed already,
  but readers must wait because an earlier open transaction blocks the
  view (order within the partition is preserved).
- Consequences:
    - A **hung or very slow transaction** delays *every*
      `read_committed` consumer of those partitions until it commits,
      aborts or times out (`transaction.timeout.ms`). Keep
      transactions short.
    - Aborted records stay in the log (the log is append-only; see
      [Kafka Architecture & the Log](kafka-architecture-and-the-log.md))
      and are skipped by readers using the abort information; they use
      disk until retention removes them.
    - `read_committed` adds a little end-to-end latency: data is visible
      only after the commit marker.
- The LSO sits at or below the high watermark (the offset up to which
  replicas have copied the data, see
  [Replication & Durability](replication-and-durability.md)). In short:
  replication decides "committed to the log", the LSO decides
  "committed transactions".
- Every consumer in the chain must set `read_committed`, or exactly-once
  is broken downstream.

## 5. The Consume-Transform-Produce Pattern

<svg viewBox="0 0 900 380" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Live view of a Kafka consume-transform-produce transaction: records are read from the input topic, results and the consumed offsets are written inside one transaction, and read&#95;committed consumers see them only after commit" style="width:100%;max-width:900px;height:auto;display:block;margin:0 auto;font-family:sans-serif">
<path d="M160 170 L240 170" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M410 150 L490 85" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M410 190 L490 280" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M680 280 L740 280" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<rect x="10" y="130" width="150" height="80" rx="8" fill="#e8f0fe" stroke="#4a6fa5"/>
<text x="85" y="165.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Input topic</text>
<text x="85" y="182.5" text-anchor="middle" font-size="11" fill="#1a1a1a">orders</text>
<rect x="240" y="130" width="170" height="80" rx="8" fill="#e6f4ea" stroke="#3f8f5a"/>
<text x="325" y="165.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Your app</text>
<text x="325" y="182.5" text-anchor="middle" font-size="11" fill="#1a1a1a">transactional.id=billing-1</text>
<rect x="490" y="40" width="190" height="70" rx="8" fill="#fff4e0" stroke="#b9822f"/>
<text x="585" y="70.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Transaction coordinator</text>
<text x="585" y="87.5" text-anchor="middle" font-size="11" fill="#1a1a1a">a broker</text>
<rect x="490" y="240" width="190" height="80" rx="8" fill="#e8f0fe" stroke="#4a6fa5"/>
<text x="585" y="275.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Output topic</text>
<text x="585" y="292.5" text-anchor="middle" font-size="11" fill="#1a1a1a">invoices + &#95;&#95;consumer&#95;offsets</text>
<rect x="740" y="240" width="150" height="80" rx="8" fill="#f3e8fa" stroke="#8e44ad"/>
<text x="815" y="275.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Consumer</text>
<text x="815" y="292.5" text-anchor="middle" font-size="11" fill="#1a1a1a">read&#95;committed</text>
<rect x="237" y="127" width="176" height="86" rx="10" fill="none" stroke="#f5a623" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.0514;0.0607;0.0935;0.1028;1" dur="21.4s" repeatCount="indefinite"/></rect>
<rect x="487" y="37" width="196" height="76" rx="10" fill="none" stroke="#f5a623" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.2077;0.2171;0.2498;0.2591;1" dur="21.4s" repeatCount="indefinite"/></rect>
<rect x="487" y="237" width="196" height="86" rx="10" fill="none" stroke="#f5a623" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0;1;1;0;0" keyTimes="0;0.3507;0.36;0.3927;0.4021;0.647;0.6564;0.6891;0.6984;1" dur="21.4s" repeatCount="indefinite"/></rect>
<rect x="737" y="237" width="156" height="86" rx="10" fill="none" stroke="#f5a623" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0;1;1;0;0" keyTimes="0;0.4439;0.4533;0.5654;0.5748;0.7461;0.7555;0.7882;0.7975;1" dur="21.4s" repeatCount="indefinite"/></rect>
<text x="450" y="355" text-anchor="middle" font-size="12" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.0234;0.0327;0.1542;0.1636;1" dur="21.4s" repeatCount="indefinite"/>1. The app reads a batch of records from the input topic</text>
<text x="450" y="355" text-anchor="middle" font-size="12" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.1636;0.1729;0.2944;0.3037;1" dur="21.4s" repeatCount="indefinite"/>2. beginTransaction: the app registers the transaction with the coordinator</text>
<text x="450" y="355" text-anchor="middle" font-size="12" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.3037;0.3131;0.4346;0.4439;1" dur="21.4s" repeatCount="indefinite"/>3. It writes the results to the output topic and the consumed offsets to the transaction (sendOffsetsToTransaction)</text>
<text x="450" y="355" text-anchor="middle" font-size="12" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.4439;0.4533;0.5748;0.5841;1" dur="21.4s" repeatCount="indefinite"/>4. A read&#95;committed consumer still sees nothing: the records are written but the transaction is open</text>
<text x="450" y="355" text-anchor="middle" font-size="12" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.5841;0.5935;0.715;0.7243;1" dur="21.4s" repeatCount="indefinite"/>5. commitTransaction: the coordinator writes a commit marker to every partition involved</text>
<text x="450" y="355" text-anchor="middle" font-size="12" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.7243;0.7336;0.8645;0.8738;1" dur="21.4s" repeatCount="indefinite"/>6. Now the output and the offsets become visible together, or, after an abort, neither ever does</text>
<g opacity="0"><animateMotion dur="21.4s" repeatCount="indefinite" calcMode="linear" keyPoints="0;0;1;1" keyTimes="0;0.0234;0.0607;1" path="M160 170 L240 170"/><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.0234;0.0304;0.0537;0.0607;1" dur="21.4s" repeatCount="indefinite"/><circle r="7" fill="#2f6fdd" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke">poll</text></g>
<g opacity="0"><animateMotion dur="21.4s" repeatCount="indefinite" calcMode="linear" keyPoints="0;0;1;1" keyTimes="0;0.1636;0.2171;1" path="M410 150 L490 85"/><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.1636;0.1706;0.2101;0.2171;1" dur="21.4s" repeatCount="indefinite"/><circle r="7" fill="#e08a1e" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke">begin</text></g>
<g opacity="0"><animateMotion dur="21.4s" repeatCount="indefinite" calcMode="linear" keyPoints="0;0;1;1" keyTimes="0;0.3037;0.36;1" path="M410 190 L490 280"/><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.3037;0.3107;0.353;0.36;1" dur="21.4s" repeatCount="indefinite"/><circle r="7" fill="#2e9b5f" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke">results + offsets</text></g>
<g opacity="0"><animateMotion dur="21.4s" repeatCount="indefinite" calcMode="linear" keyPoints="0;0;1;1" keyTimes="0;0.5841;0.6564;1" path="M490 85 L560 240"/><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.5841;0.5911;0.6494;0.6564;1" dur="21.4s" repeatCount="indefinite"/><circle r="7" fill="#d9534f" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke">commit marker</text></g>
<g opacity="0"><animateMotion dur="21.4s" repeatCount="indefinite" calcMode="linear" keyPoints="0;0;1;1" keyTimes="0;0.7243;0.7555;1" path="M680 280 L740 280"/><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.7243;0.7313;0.7484;0.7555;1" dur="21.4s" repeatCount="indefinite"/><circle r="7" fill="#8e44ad" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke">visible</text></g>
</svg>

**"How do you build an exactly-once pipeline from topic A to topic B?"**

**Answer:**

- Core idea: **write the output and the input offsets in the same
  transaction**. Either both happen or neither, so a crash and replay
  never produces output twice.
- Requirements:
    - Consumer: `enable.auto.commit=false`,
      `isolation.level=read_committed`.
    - Producer: `transactional.id` set.
    - Offsets are committed via the producer, not the consumer.

```java
producerProps.put(ProducerConfig.TRANSACTIONAL_ID_CONFIG, "enricher-orders-0");
consumerProps.put(ConsumerConfig.ENABLE_AUTO_COMMIT_CONFIG, "false");
consumerProps.put(ConsumerConfig.ISOLATION_LEVEL_CONFIG, "read_committed");

producer.initTransactions();
consumer.subscribe(List.of("orders"));

while (true) {
    ConsumerRecords<String, String> batch = consumer.poll(Duration.ofMillis(500));
    if (batch.isEmpty()) continue;
    producer.beginTransaction();
    try {
        Map<TopicPartition, OffsetAndMetadata> offsets = new HashMap<>();
        for (ConsumerRecord<String, String> r : batch) {
            producer.send(new ProducerRecord<>("orders-enriched", r.key(), enrich(r.value())));
            offsets.put(new TopicPartition(r.topic(), r.partition()),
                        new OffsetAndMetadata(r.offset() + 1));
        }
        producer.sendOffsetsToTransaction(offsets, consumer.groupMetadata());
        producer.commitTransaction();
    } catch (ProducerFencedException e) {
        producer.close();          // zombie: stop for good
        throw e;
    } catch (KafkaException e) {
        producer.abortTransaction();
        // rewind the consumer to the last committed offsets, then retry
    }
}
```

- What happens on a crash mid-batch: the transaction never commits, so
  the output records stay invisible to `read_committed` readers and the
  input offsets did not advance. The restarted app (same
  `transactional.id`) aborts the leftover transaction and reprocesses
  the same input.
- After an abort you must **reset the consumer** to its last committed
  position (seek back), or it will skip the batch it just failed.
- `enrich()` must be free of external side effects, or those happen
  again on retry ([§6](#6-what-exactly-once-does-not-cover)).
- Kafka Streams does all of this for you with
  `processing.guarantee=exactly_once_v2` (covered later in the Streams
  page of this track).
- Cost: transactions add latency (coordinator round trips and commit
  markers) and some throughput; use bigger batches per transaction, not
  one transaction per record.

## 6. What Exactly-Once Does NOT Cover

**"Does exactly-once mean my database is updated exactly once?"**

**Answer:**

- Core idea: Kafka's guarantee covers **Kafka reads, Kafka writes and
  offset commits**. The moment your code calls something outside Kafka,
  the guarantee ends.
- Not covered:
    - A row inserted in PostgreSQL.
    - An HTTP call to a payment API.
    - An email or a push notification.
    - Writes to another Kafka cluster (transactions do not span
      clusters).
- Why: Kafka cannot roll back a database commit, and cannot know that a
  crash happened after the side effect but before the offset commit. The
  docs say exactly-once beyond Kafka generally requires cooperation
  with the external system.
- The practical answers:
    - **Idempotent consumer**: make the effect safe to repeat.
        - Store a unique event id (or `topic-partition-offset`) with a
          unique constraint, and skip if seen.
        - Use upserts (`INSERT ... ON CONFLICT DO NOTHING`) and natural
          keys.
        - Pass an idempotency key to the external API.
    - **Store offsets with the data**: write results and the offset in
      the same database transaction, and on startup `seek()` to the
      stored offset. Gives effectively-once on that database.
    - **Transactional outbox** (for the producing side): write the
      business row and an "outbox" row in one database transaction, and
      have a separate relay (for example a change-data-capture
      connector, see
      [Messaging: Kafka, Redis & AWS](../messaging-kafka-redis-and-aws.md)
      and the Connect page of this track) publish the outbox to Kafka.
      This fixes the "write DB, then crash before sending" dual-write
      problem.
- The duplicate-handling patterns are also in
  [Messaging: Kafka, Redis & AWS §3](../messaging-kafka-redis-and-aws.md#3-aws-sqs-vs-kafka-and-how-to-actually-handle-duplicate-events).
- Honest framing for interviews: say "exactly-once *processing within
  Kafka*, and at-least-once plus idempotence everywhere else". That is
  the accurate claim.

## 7. Transactions v2 and Failure Handling

**"What changed with transactions v2, and how should errors be handled?"**

**Answer:**

- Core idea: **transactions v2** (KIP-890) makes transactions safer and
  simpler to reason about; it is available on the server since 4.0 and
  enabled through the feature flag `transaction.version=2`.
- Key visible change: with 4.0+ producers, the producer **epoch is
  bumped on every transaction**. A delayed message from an earlier
  transaction can then be recognized as stale, which closes gaps that
  could leave "hanging" transactions in the first version.
- Kafka Streams' `exactly_once_v2` relies on the improved
  server behavior (it needs brokers 2.5 or later; introduced in client
  2.6). `exactly_once` and `exactly_once_beta` are deprecated.
- Error handling for transactional producers:
    - `ProducerFencedException` (or the related fencing errors): a newer
      instance owns the id. Close the producer; do not retry.
    - Other abortable errors (the docs name an `AbortableException`
      class): call `abortTransaction()`, reset consumer position, retry
      the batch.
    - Fatal or unknown errors: close the producer and create a new one.
    - Unclear outcome after a timeout in `commitTransaction()`: do not
      assume; follow the client's documented behavior and make the
      downstream idempotent anyway.
- Operational notes:
    - `__transaction_state` is an internal topic; never change its
      partition count.
    - Monitor for long-open transactions: they stall `read_committed`
      consumers via the LSO ([§4](#4-reading-transactions-read_committed-and-the-lso)).
    - Set `transaction.timeout.ms` below any consumer's tolerance for
      stalls; it must also be within the broker's allowed maximum.

## 8. Interview Questions You're Likely to Get Asked

**Semantics**

- "What delivery guarantees does Kafka offer by default?" — expects
  at-least-once, and that commit timing decides it,
  [§1](#1-the-three-delivery-semantics).
- "Why can't you get exactly-once by just retrying?" — expects the
  lost-acknowledgement ambiguity; retries must be made safe,
  [§1](#1-the-three-delivery-semantics).

**Idempotence and transactions**

- "How does the idempotent producer dedupe?" — expects producer ID plus
  per-partition sequence numbers, with limits on restart,
  [§2](#2-how-the-idempotent-producer-works).
- "What is a `transactional.id` and what is fencing?" — expects stable
  logical identity, epoch bump, zombie rejection,
  [§3](#3-transactions).
- "What does `read_committed` do and what is the LSO?" — expects only
  committed transaction data, up to the first open transaction,
  [§4](#4-reading-transactions-read_committed-and-the-lso).
- "Why might a `read_committed` consumer stop making progress?" —
  expects a long-open transaction holding the LSO back,
  [§4](#4-reading-transactions-read_committed-and-the-lso).

**Design**

- "Design an exactly-once topic-to-topic processor." — expects
  consume-transform-produce with `sendOffsetsToTransaction`, auto commit
  off, `read_committed`, [§5](#5-the-consume-transform-produce-pattern).
- "Your consumer writes to PostgreSQL. Is it exactly-once?" — expects
  no; idempotent consumer or offsets stored with the data,
  [§6](#6-what-exactly-once-does-not-cover).
- "How do you publish an event and update the database atomically?" —
  expects transactional outbox plus relay,
  [§6](#6-what-exactly-once-does-not-cover).
- "What does transactions v2 change?" — expects epoch bump per
  transaction and safer handling of delayed messages,
  [§7](#7-transactions-v2-and-failure-handling).

## Code Samples

No dedicated code samples for this page — snippets are inline.
