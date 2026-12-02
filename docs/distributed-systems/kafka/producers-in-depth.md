---
title: "Kafka Producers In Depth"
---

# Kafka Producers In Depth

A **producer** is the client library your application uses to append
records to Kafka topics. It does not just "send a message": it
serializes, picks a partition, groups records into batches, and ships
them from a background thread. Almost every producer setting (latency,
throughput, ordering, durability) is a knob on that pipeline.

Backward references: the log the producer writes to is explained in
[Kafka Architecture & the Log](kafka-architecture-and-the-log.md), how
batches land on disk in
[Storage Internals & Retention](storage-internals-and-retention.md), and
what "acknowledged" really means in
[Replication & Durability](replication-and-durability.md). The consuming
side is [Consumers & Consumer Groups](consumers-and-consumer-groups.md).

!!! note "Version"
    Written for Apache Kafka 4.4 (KRaft only, no ZooKeeper). Defaults
    below are the 4.4 client defaults. Two changes matter if you read
    older material: `linger.ms` default went from 0 to 5 in 4.0, and
    `acks=all` plus `enable.idempotence=true` are now the defaults.
    The old `DefaultPartitioner` and `UniformStickyPartitioner` classes
    were removed in 4.0; the built-in partitioning logic is used when
    `partitioner.class` is not set.

## 1. What Happens When You Call `send()`

**"Walk me through what a Kafka producer does between `send()` and the
record being on the broker."**

**Answer:**

- Core idea: `send()` does not touch the network. It puts the record
  in an in-memory buffer and returns a `Future`; a separate **sender
  thread** does the network I/O.
- The pipeline, in order:
    - **Serializer**: turns the key and value objects into `byte[]`
      (`StringSerializer`, Avro, Protobuf, and so on).
    - **Partitioner**: picks the target partition (see
      [§2](#2-keys-and-partitioning)).
    - **Record accumulator**: a buffer holding one queue of **batches**
      per partition. The record is appended to the open batch for its
      partition.
    - **Sender thread**: collects ready batches, groups them by the
      broker that leads each partition, and sends one request per
      broker.
    - **Response handling**: the broker's reply completes the
      `Future` and calls your callback, or triggers a retry.
- A batch is "ready" to send when either:
    - it is full (`batch.size`, default 16384 bytes), or
    - it has waited `linger.ms` (default 5 ms) since it was opened.
- Why batching exists: one request carrying many records amortizes
  network round trips, request overhead and (if enabled) compression
  across all of them. This is the main reason Kafka reaches high
  throughput.
- `buffer.memory` (default 32 MiB) is the total size of the accumulator.
  If it fills (broker slow, or you produce faster than the network
  drains), `send()` **blocks** for up to `max.block.ms` (default
  60000) and then throws `TimeoutException`.
- `send()` can also block on the first call to a topic while the client
  fetches its metadata (partition leaders), also bounded by
  `max.block.ms`.
- The in-flight limit: the sender keeps up to
  `max.in.flight.requests.per.connection` (default 5) unacknowledged
  requests per broker connection, to keep the pipe full.

## 2. Keys and Partitioning

**"How does a producer decide which partition a record goes to, and why
does the key matter?"**

**Answer:**

- Core idea: a **partition** is the unit of ordering and parallelism
  (see [Kafka Architecture & the Log](kafka-architecture-and-the-log.md)),
  so the key decides which records stay ordered relative to each other.
- Record has a key: the built-in partitioner computes
  `murmur2(serialized key) % numPartitions` (made positive first).
    - Same key, same partition, as long as the partition count is
      unchanged.
    - **murmur2** is a fast non-cryptographic hash. It spreads keys
      evenly but is not guaranteed to give perfectly even load if a few
      keys are very hot.
- Record has no key (`null`): the **sticky** behavior.
    - The producer sticks to one partition until a batch's worth of
      bytes (`batch.size`) has been written, then switches.
    - Why: sending each keyless record to a different partition would
      create many tiny batches. Sticking fills one batch fast, so
      batches are bigger and latency is lower.
    - Over time the load still spreads across partitions.
    - Per the docs, adaptive partitioning
      (`partitioner.adaptive.partitioning.enable`) is on by default and
      shifts keyless traffic away from slow brokers.
- You can force a specific partition by setting it in the
  `ProducerRecord` constructor. You can ignore keys for partitioning
  with `partitioner.ignore.keys=true` (default `false`).
- Custom logic: set `partitioner.class` to your own `Partitioner`. Use
  it rarely; a good key is almost always better.
- **Key choice rules of thumb:**
    - Use the entity whose events must stay in order (`order_id`,
      `account_id`), not a random UUID per event.
    - Avoid a low-cardinality key (a country code with one dominant
      value): one partition becomes a **hot partition**.
- **Danger: adding partitions changes the mapping.** Because the hash
  is taken modulo the partition count, going from 6 to 12 partitions
  moves existing keys to new partitions.
    - New records for key `A` may land on a different partition than
      old records for `A`, so per-key order across the change is lost.
    - Partitions can be increased but never decreased. Plan the count
      up front; see
      [Data & Capacity Scaling](../data-and-capacity-scaling.md) for the
      sizing mindset.

## 3. Acknowledgements, Retries and Timeouts

**"What do `acks`, `retries` and `delivery.timeout.ms` control, and how
do they fit together?"**

**Answer:**

- Core idea: `acks` says *who must have the record* before the broker
  replies; the retry settings say *how long the producer keeps trying*.
- `acks` values:

    | `acks` | Broker replies when | Risk |
    | --- | --- | --- |
    | `0` | never waits (fire and forget) | silent loss, no offset returned |
    | `1` | the partition leader wrote it | lost if leader dies before followers copy it |
    | `all` (default) | all current in-sync replicas (ISR) have it | safest; see below |

- `acks=all` means all *current* ISR members, so it is only as strong as
  `min.insync.replicas`. With the default of 1, a shrunken ISR of one
  broker still acknowledges. The safe pairing is replication factor 3,
  `min.insync.replicas=2`, `acks=all`. Mechanism in
  [Replication & Durability](replication-and-durability.md).
- If the ISR is smaller than `min.insync.replicas`, the broker rejects
  the write with `NotEnoughReplicas` (or `NotEnoughReplicasAfterAppend`),
  which is retriable.
- **Retries are bounded by time, not count.**
    - `retries` defaults to 2147483647 (effectively infinite).
    - The real limit is `delivery.timeout.ms` (default 120000 = 2
      minutes): the total time from `send()` returning to success or
      failure, including batching wait, retries and backoff.
    - It must be at least `request.timeout.ms` (default 30000) plus
      `linger.ms`; the client rejects configs that violate this.
    - `request.timeout.ms` is how long the producer waits for **one**
      response before treating that attempt as failed.
- After `delivery.timeout.ms` passes, the callback receives a
  `TimeoutException` and the record is dropped. Your code must decide:
  log, dead-letter, or alert.
- Retries without idempotence can create **duplicates** (the first
  attempt succeeded but the response was lost) and, with several
  requests in flight, **reordering**. Idempotence fixes both (next
  section).

## 4. The Idempotent Producer

**"What does `enable.idempotence=true` give you, and what does it cost?"**

**Answer:**

- Core idea: the broker deduplicates retried batches, so a retry can
  never write the same record twice **within one partition**.
- Mechanism (covered in full later, in
  [Delivery Semantics & Transactions](delivery-semantics-and-transactions.md#2-how-the-idempotent-producer-works)):
    - On startup the broker assigns the producer a **producer ID**
      (PID).
    - Each batch carries a per-partition **sequence number**.
    - The broker remembers the last sequences it accepted per PID and
      partition, and drops a batch it has already seen.
    - The producer state is persisted next to the log segments (a
      `.snapshot` file, see
      [Storage Internals & Retention](storage-internals-and-retention.md)).
- It is on by default in 4.4. It needs `acks=all`, retries above 0,
  and `max.in.flight.requests.per.connection` of 5 or less; incompatible
  settings make the client fail at startup rather than silently turn
  idempotence off, when you set them explicitly.
- It keeps **order** with up to 5 requests in flight: if a batch fails
  and a later one succeeds, the broker uses sequence numbers to reject
  the out-of-order arrival, and the producer resends in order.
- Limits:
    - Scope is one producer **session** and one partition. A restarted
      producer gets a new PID and cannot be deduplicated against its
      past self.
    - It does not stop your *application* from calling `send()` twice
      for the same business event.
    - For atomic writes across partitions and a restart-safe identity,
      you need transactions (see
      [Delivery Semantics & Transactions](delivery-semantics-and-transactions.md)).

## 5. Ordering Guarantees and When They Break

**"What ordering does Kafka guarantee, and what breaks it on the
producer side?"**

**Answer:**

- Core idea: Kafka guarantees order **within one partition** only.
  There is no order across partitions, so same-key-same-partition is how
  you get "per entity" order.
- Order of records written by one producer to one partition is the
  order of the log, if nothing reorders them on the way in.
- What breaks it:
    - **Retries with several requests in flight and no idempotence**:
      batch 1 fails, batch 2 succeeds, batch 1 is retried and lands
      after batch 2. Fix: keep idempotence on (default), or set
      `max.in.flight.requests.per.connection=1` (slow).
    - **Changing partition count** (see [§2](#2-keys-and-partitioning)).
    - **Different producers** writing the same key: order is whatever
      arrival order the broker sees. Two services writing the same
      entity's events have no shared ordering.
    - **Asynchronous sends from multiple threads** in your app that
      race before calling `send()`.
    - **Consumer side**: a parallel worker pool after `poll()` can
      process records out of order; see
      [Consumers & Consumer Groups](consumers-and-consumer-groups.md).
- If you need a total order across the whole topic, use one partition
  (and accept the throughput ceiling).

## 6. Batching, Linger and Compression Tuning

**"How do you tune a producer for throughput versus latency?"**

**Answer:**

- Core idea: throughput comes from bigger batches; latency comes from
  not waiting. The three knobs are `linger.ms`, `batch.size` and
  `compression.type`.
- `linger.ms` (default 5): how long to wait for more records before
  sending a not-yet-full batch.
    - Raising it (say 20 to 100 ms) gives fuller batches and better
      compression, at the price of that much added latency.
    - Setting it to 0 sends as soon as the sender thread is free.
      Under load batches still fill because records pile up while a
      request is in flight.
- `batch.size` (default 16384 bytes): the maximum size of one
  per-partition batch. It is a cap, not a target; a small value limits
  throughput on busy partitions. Many partitions times a large
  `batch.size` uses a lot of buffer memory.
- `compression.type` (default `none`): `gzip`, `snappy`, `lz4` or
  `zstd`.
    - Compression is applied **per batch**, so bigger batches compress
      better.
    - The broker stores batches compressed and consumers decompress
      them; the broker only decompresses to validate. Topic and broker
      `compression.type` default to `producer`, which keeps your codec
      as is (see
      [Storage Internals & Retention](storage-internals-and-retention.md)).
    - Trade-off in broad terms: `gzip` has the best ratio and the most
      CPU; `lz4` and `snappy` are fast; `zstd` is a strong middle. Test
      with your own data.
- `max.request.size` (default 1 MiB) caps a request; a single record
  bigger than this (or the broker's per-topic max message size) is
  rejected with `RecordTooLargeException`.
- Producer buffer: if `send()` blocks often, `buffer.memory` is
  exhausted, which means the brokers or the network cannot keep up.
  Raising the buffer only delays the problem; fix the throughput.
- Starting points:
    - Low latency: `linger.ms=0..5`, no compression or `lz4`.
    - High throughput: `linger.ms=20..100`, larger `batch.size` (for
      example 64 KiB to 256 KiB), `lz4` or `zstd`.
    - These are starting points to measure against, not rules.

## 7. Error Handling

**"How should an application handle producer errors?"**

**Answer:**

- Core idea: split errors into **retriable** (the client already
  retries them inside `delivery.timeout.ms`) and **fatal for this
  record** (retrying cannot help).
- The exception classes in the Java client: `RetriableException`
  (client retries internally), `AbortableException`,
  `ApplicationRecoverableException`, `InvalidConfigurationException`
  and the base `KafkaException`.
- Typical outcomes:
    - `TimeoutException` in a callback: delivery timeout expired
      without success. Record is lost unless you handle it.
    - `RecordTooLargeException`, `SerializationException`: your data is
      the problem; retry will never work. Send to a dead-letter place
      or drop with a metric.
    - `NotEnoughReplicasException`: durability protection working;
      back off and alert.
    - `AuthorizationException`: configuration or ACL (access control
      list) problem, not transient.
- **Always handle the result.** A `send()` with no callback and no
  `get()` silently drops failures.
- Calling `future.get()` after every send makes it synchronous: simple
  but throttles you to one round trip per record. Use callbacks for
  throughput.
- Always call `flush()` before shutdown (or `close()`, which flushes),
  or records sitting in the accumulator are lost.
- Related: with transactions, a fatal error needs `abortTransaction()`
  or closing the producer; see
  [Delivery Semantics & Transactions](delivery-semantics-and-transactions.md).

## 8. A Complete Java Producer

**"Show a production-minded producer."**

```java
import org.apache.kafka.clients.producer.*;
import org.apache.kafka.common.serialization.StringSerializer;
import java.util.Properties;

public class OrderProducer {
    public static void main(String[] args) {
        Properties p = new Properties();
        p.put(ProducerConfig.BOOTSTRAP_SERVERS_CONFIG, "broker1.example.com:9092");
        p.put(ProducerConfig.KEY_SERIALIZER_CLASS_CONFIG, StringSerializer.class.getName());
        p.put(ProducerConfig.VALUE_SERIALIZER_CLASS_CONFIG, StringSerializer.class.getName());

        // Durability (these are the 4.x defaults; shown for clarity)
        p.put(ProducerConfig.ACKS_CONFIG, "all");
        p.put(ProducerConfig.ENABLE_IDEMPOTENCE_CONFIG, "true");
        p.put(ProducerConfig.DELIVERY_TIMEOUT_MS_CONFIG, "120000");

        // Throughput tuning
        p.put(ProducerConfig.LINGER_MS_CONFIG, "20");
        p.put(ProducerConfig.BATCH_SIZE_CONFIG, "65536");
        p.put(ProducerConfig.COMPRESSION_TYPE_CONFIG, "lz4");

        try (Producer<String, String> producer = new KafkaProducer<>(p)) {
            ProducerRecord<String, String> rec =
                new ProducerRecord<>("orders", "order-42", "{\"status\":\"PAID\"}");

            producer.send(rec, (metadata, ex) -> {
                if (ex != null) {
                    // retries exhausted or non-retriable: log, alert, dead-letter
                    System.err.println("send failed: " + ex);
                } else {
                    System.out.printf("ok %s-%d@%d%n",
                        metadata.topic(), metadata.partition(), metadata.offset());
                }
            });
            producer.flush();   // close() also flushes
        }
    }
}
```

- Key `order-42` means all events for that order go to one partition,
  in order.
- The callback runs on the sender thread: keep it short, never block in
  it.
- One `KafkaProducer` instance is thread-safe and should be shared;
  creating one per request wastes connections and defeats batching.
- CLI smoke test, keys separated by a colon:

```bash
kafka-console-producer.sh --bootstrap-server localhost:9092 \
  --topic orders --property parse.key=true --property key.separator=:
```

## 9. Interview Questions You're Likely to Get Asked

**Send path**

- "What happens when you call `producer.send()`?" — expects serializer,
  partitioner, accumulator batch, sender thread, async callback,
  [§1](#1-what-happens-when-you-call-send).
- "Why is `send()` sometimes slow or blocking?" — expects full
  `buffer.memory` or metadata fetch, bounded by `max.block.ms`,
  [§1](#1-what-happens-when-you-call-send).

**Partitioning**

- "How does Kafka pick a partition for a keyed record? For a keyless
  one?" — expects murmur2 modulo partition count; sticky batching for
  null keys, [§2](#2-keys-and-partitioning).
- "What happens to ordering when you add partitions?" — expects key to
  partition mapping changes, per-key order breaks across the change,
  [§2](#2-keys-and-partitioning).

**Reliability**

- "What does `acks=all` guarantee?" — expects all current ISR members,
  only as strong as `min.insync.replicas`,
  [§3](#3-acknowledgements-retries-and-timeouts) and
  [Replication & Durability](replication-and-durability.md).
- "How long does a producer retry?" — expects `delivery.timeout.ms`,
  not the retries count, [§3](#3-acknowledgements-retries-and-timeouts).
- "How does the idempotent producer avoid duplicates?" — expects PID
  plus per-partition sequence numbers checked by the broker,
  [§4](#4-the-idempotent-producer).

**Ordering and tuning**

- "What can reorder messages from a producer?" — expects retries with
  multiple in-flight requests without idempotence, partition count
  change, multiple writers, [§5](#5-ordering-guarantees-and-when-they-break).
- "How would you raise throughput?" — expects larger batches via
  `linger.ms` and `batch.size`, compression, more partitions,
  [§6](#6-batching-linger-and-compression-tuning).
- "What if a record cannot be sent?" — expects callback handling,
  dead-lettering, `flush()` on shutdown, [§7](#7-error-handling).

## Code Samples

No dedicated code samples for this page — snippets are inline.
