---
title: "Kafka Consumers & Consumer Groups"
---

# Kafka Consumers & Consumer Groups

A **consumer** reads records from topic partitions, and remembers how
far it got using an **offset** (the position of a record in a
partition's log). A **consumer group** is a set of consumers that share
the work of one subscription: each partition is read by exactly one
member of the group at a time. This page covers how that sharing, the
offset bookkeeping, and the rebalancing work.

Backward references: partitions and offsets come from
[Kafka Architecture & the Log](kafka-architecture-and-the-log.md);
what a consumer is allowed to see (committed records only) comes from
[Replication & Durability](replication-and-durability.md); the writing
side is [Producers In Depth](producers-in-depth.md).

!!! note "Version"
    Written for Apache Kafka 4.4 (KRaft only, no ZooKeeper). The new
    consumer rebalance protocol (KIP-848, Kafka Improvement Proposal
    848) has been generally available since 4.0; clients opt in with
    `group.protocol=consumer`, while the default is still `classic`.
    Share groups (KIP-932) were a preview in 4.1 and are described by
    the docs as production-ready from 4.2. The old `poll(long)` method
    was removed in 4.0; use `poll(Duration)`.

## 1. The Pull Model

**"Does Kafka push messages to consumers or do consumers pull? Why?"**

**Answer:**

- Core idea: consumers **pull**. They ask the broker "give me records
  from offset N" and the broker returns a batch.
- Why pull works well for a log:
    - Each consumer reads at its own speed; a slow one cannot be
      overwhelmed by a broker pushing faster than it can handle.
    - Consumers can read batches, which is efficient, and can
      **rewind** to any retained offset (see
      [Storage Internals & Retention](storage-internals-and-retention.md)).
    - The broker stays simple: it does not track per-message
      delivery state, only the log.
- Downside: a consumer with no data would spin. Fetch requests wait
  on the broker until `fetch.min.bytes` (default 1) are available or
  `fetch.max.wait.ms` (per the docs, 500 ms) passes (long polling).
- A basic loop:

```java
Properties p = new Properties();
p.put(ConsumerConfig.BOOTSTRAP_SERVERS_CONFIG, "broker1.example.com:9092");
p.put(ConsumerConfig.GROUP_ID_CONFIG, "billing");
p.put(ConsumerConfig.KEY_DESERIALIZER_CLASS_CONFIG, StringDeserializer.class.getName());
p.put(ConsumerConfig.VALUE_DESERIALIZER_CLASS_CONFIG, StringDeserializer.class.getName());
p.put(ConsumerConfig.ENABLE_AUTO_COMMIT_CONFIG, "false");

try (KafkaConsumer<String, String> c = new KafkaConsumer<>(p)) {
    c.subscribe(List.of("orders"));
    while (true) {
        ConsumerRecords<String, String> batch = c.poll(Duration.ofMillis(500));
        for (ConsumerRecord<String, String> r : batch) {
            handle(r);                 // your business logic
        }
        c.commitSync();                // after the whole batch is handled
    }
}
```

- `poll()` does more than fetch: it also joins and rebalances the
  group and triggers auto commits. **A consumer that stops calling `poll()` is considered
  dead** (see [§6](#6-maxpollinterval-pitfalls)).
- The consumer object is **not thread-safe**. Use one consumer per
  thread (or hand work to other threads yourself, carefully).

## 2. Consumer Groups and Partition Assignment

**"How do consumer groups split the work, and what limits parallelism?"**

**Answer:**

- Core idea: within a group, **each partition is assigned to exactly one
  consumer**. A consumer may hold several partitions.
- Consequences:
    - Parallelism is capped by the partition count: 6 partitions can
      keep at most 6 active consumers in a group; the 7th sits idle.
    - Adding consumers beyond the partition count does not help
      throughput.
    - Per-partition order is preserved, because one consumer reads a
      partition sequentially.
- **Different groups are independent.** Group `billing` and group
  `search-indexer` each get every record of `orders`, each with its own
  offsets. This is how Kafka does fan-out to many services; compare with
  queue semantics in
  [Messaging: Kafka, Redis & AWS](../messaging-kafka-redis-and-aws.md).
- The **group coordinator** is a broker that manages the group. In
  short, it is the leader of the `__consumer_offsets` partition that the
  hash of `group.id` maps to. It tracks membership, runs rebalances and
  stores committed offsets.
- With the classic protocol one member (the **group leader**, chosen by
  the coordinator) runs the assignment on the client. Built-in
  strategies (`partition.assignment.strategy`, default
  `RangeAssignor, CooperativeStickyAssignor`):
    - **Range**: per topic, split partitions into contiguous ranges
      per consumer. Can be uneven when topics have few partitions.
    - **RoundRobin**: spread all partitions one by one.
    - **Sticky / CooperativeSticky**: balanced, and keeps as many
      assignments unchanged as possible when membership changes.
- With the new protocol (`group.protocol=consumer`) the **broker**
  computes assignments (see [§5](#5-rebalances)).
- `assign()` (manual assignment) skips the group mechanism: you pick
  partitions yourself, no rebalancing, no group coordination.
- A group's member list and partition assignments:

```bash
kafka-consumer-groups.sh --bootstrap-server localhost:9092 --describe --group billing
kafka-consumer-groups.sh --bootstrap-server localhost:9092 --describe --group billing --members --verbose
kafka-consumer-groups.sh --bootstrap-server localhost:9092 --describe --group billing --state
```

## 3. Offsets and Commit Strategies

**"Where are offsets stored and how should an application commit them?"**

**Answer:**

- Core idea: a **committed offset** is the group's bookmark, "the next
  record to read from this partition". It is stored in the internal
  topic `__consumer_offsets`, keyed by group, topic and partition. On
  restart or reassignment the consumer resumes from the committed
  offset.
- Because that topic is a log (compacted, see
  [Storage Internals & Retention](storage-internals-and-retention.md)),
  offsets are durable and replicated like any other data.
- Committing is **separate from processing**. The *timing* of the commit
  decides your delivery guarantee:
    - Commit **before** processing: crash loses unprocessed records
      (at-most-once).
    - Commit **after** processing: crash re-delivers some records
      (at-least-once, the usual choice).
    - Details in
      [Delivery Semantics & Transactions](delivery-semantics-and-transactions.md).
- Strategies:

    | Strategy | How | Trade-off |
    | --- | --- | --- |
    | Auto commit | `enable.auto.commit=true` (default), every `auto.commit.interval.ms` (per docs, 5000) inside `poll()` | simple, but commit may happen before work finishes; at-least-once only if you finish each batch before the next `poll()` |
    | `commitSync()` | blocks until the broker confirms, retries on retriable errors | safe, adds latency per call |
    | `commitAsync()` | returns immediately, with a callback; no retry | fast; a late retry could commit an older offset over a newer one, so it is not retried |
    | Specific offsets | `commitSync(Map<TopicPartition, OffsetAndMetadata>)` | per-record or per-partition control |

- A common pattern: `commitAsync()` in the loop, then one `commitSync()`
  in a `finally` block on shutdown or when partitions are revoked.
- **Off-by-one trap**: the offset you commit is the *next* one to
  read, so commit `record.offset() + 1` when committing explicit
  offsets.
- To stop auto commit from surprising you, set
  `enable.auto.commit=false` and commit after the batch (as in
  [§1](#1-the-pull-model)).
- No committed offset for a group (new group) or the offset no longer
  exists (data aged out): `auto.offset.reset` decides.
    - `latest` (default): start at the end, skipping history.
    - `earliest`: start at the oldest retained record.
    - `none`: throw an exception.
    - The docs also list a `by_duration:<d>` form.
- Offsets are per group: committing in group A does not move group B.

## 4. Lag, Seek and Resetting Offsets

**"How do you know a consumer is falling behind, and how do you replay
or skip data?"**

**Answer:**

- Core idea: **lag** is how far a group's committed offset is behind the
  newest offset in each partition. It is the main health number for a
  consumer.
- Where to see it:
    - CLI: the `LAG` column of
      `kafka-consumer-groups.sh --describe --group billing`.
    - Client metrics: `records-lag-max` (and per-partition
      `records-lag`).
- Growing lag means consumers cannot keep up; check processing time per
  record, `max.poll.records`, partition count, and rebalance storms
  ([§5](#5-rebalances)).
- Lag only matters relative to retention: if lag exceeds how long data
  is kept, records are deleted before being read and are lost to that
  group.
- In code, `seek(partition, offset)`, `seekToBeginning(...)`,
  `seekToEnd(...)` move the read position (and `offsetsForTimes` maps a
  timestamp to an offset). These change the position for the running
  consumer; a commit makes it durable.
- From the CLI, with the group **inactive** (no running members):

```bash
# dry run is the default: shows what would change
kafka-consumer-groups.sh --bootstrap-server localhost:9092 \
  --group billing --topic orders --reset-offsets --to-earliest
# apply it
kafka-consumer-groups.sh --bootstrap-server localhost:9092 \
  --group billing --topic orders --reset-offsets --to-earliest --execute
```

- Other scenarios: `--to-latest`, `--to-datetime`, `--by-duration`,
  `--shift-by`, `--to-offset`, `--from-file`, `--to-current`.
- Typical uses: replay after a bug fix, skip a poison backlog, start a
  new read model from a point in time.
- Replay is cheap in Kafka because the log is retained; this is a core
  difference from queues where consumed messages are gone.

## 5. Rebalances

<svg viewBox="0 0 900 380" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Live view of a consumer group rebalance: a new consumer joins a group of two, the group coordinator reassigns partitions, and with the cooperative protocol only the moved partition stops being read" style="width:100%;max-width:900px;height:auto;display:block;margin:0 auto;font-family:sans-serif">
<path d="M230 125 L380 170" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M230 265 L380 200" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M690 185 L580 185" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<rect x="40" y="80" width="190" height="90" rx="8" fill="#e6f4ea" stroke="#3f8f5a"/>
<text x="135" y="120.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Consumer 1</text>
<text x="135" y="137.5" text-anchor="middle" font-size="11" fill="#1a1a1a">P0, P1</text>
<rect x="40" y="220" width="190" height="90" rx="8" fill="#e6f4ea" stroke="#3f8f5a"/>
<text x="135" y="260.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Consumer 2</text>
<text x="135" y="277.5" text-anchor="middle" font-size="11" fill="#1a1a1a">P2, P3</text>
<rect x="380" y="140" width="200" height="90" rx="8" fill="#fff4e0" stroke="#b9822f"/>
<text x="480" y="172" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Group coordinator</text>
<text x="480" y="189" text-anchor="middle" font-size="11" fill="#1a1a1a">a broker; tracks members</text>
<text x="480" y="206" text-anchor="middle" font-size="11" fill="#1a1a1a">and committed offsets</text>
<rect x="690" y="140" width="190" height="90" rx="8" fill="#f0f0f0" stroke="#999"/>
<text x="785" y="180.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Consumer 3</text>
<text x="785" y="197.5" text-anchor="middle" font-size="11" fill="#1a1a1a">joins later</text>
<text x="450" y="24" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Group billing reading topic orders (partitions 0 to 3)</text>
<rect x="37" y="217" width="196" height="96" rx="10" fill="none" stroke="#f5a623" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.5146;0.5239;0.5563;0.5656;1" dur="21.6s" repeatCount="indefinite"/></rect>
<rect x="377" y="137" width="206" height="96" rx="10" fill="none" stroke="#f5a623" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0;1;1;0;0;1;1;0;0" keyTimes="0;0.0944;0.1037;0.1361;0.1454;0.2094;0.2186;0.251;0.2603;0.3009;0.3102;0.4213;0.4306;1" dur="21.6s" repeatCount="indefinite"/></rect>
<rect x="687" y="137" width="196" height="96" rx="10" fill="none" stroke="#f5a623" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0;1;1;0;0" keyTimes="0;0.6353;0.6445;0.677;0.6862;0.7454;0.7546;0.8657;0.875;1" dur="21.6s" repeatCount="indefinite"/></rect>
<text x="450" y="355" text-anchor="middle" font-size="12" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.0231;0.0324;0.1528;0.162;1" dur="21.6s" repeatCount="indefinite"/>1. Steady state: consumers send heartbeats to the group coordinator and each reads its own partitions</text>
<text x="450" y="355" text-anchor="middle" font-size="12" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.162;0.1713;0.2917;0.3009;1" dur="21.6s" repeatCount="indefinite"/>2. Consumer 3 starts and asks to join the group</text>
<text x="450" y="355" text-anchor="middle" font-size="12" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.3009;0.3102;0.4306;0.4398;1" dur="21.6s" repeatCount="indefinite"/>3. The coordinator notices the membership changed and starts a rebalance</text>
<text x="450" y="355" text-anchor="middle" font-size="12" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.4398;0.4491;0.5787;0.588;1" dur="21.6s" repeatCount="indefinite"/>4. Cooperative: only P3 must move. Consumer 1 and 2 keep reading P0, P1, P2 the whole time</text>
<text x="450" y="355" text-anchor="middle" font-size="12" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.588;0.5972;0.7269;0.7361;1" dur="21.6s" repeatCount="indefinite"/>5. Consumer 2 gives up P3, the coordinator hands it to Consumer 3, which resumes from the committed offset</text>
<text x="450" y="355" text-anchor="middle" font-size="12" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.7454;0.7546;0.875;0.8843;1" dur="21.6s" repeatCount="indefinite"/>6. New steady state. In the classic eager protocol every consumer would have stopped and rejoined first</text>
<g opacity="0"><animateMotion dur="21.6s" repeatCount="indefinite" calcMode="linear" keyPoints="0;0;1;1" keyTimes="0;0.0231;0.1037;1" path="M230 125 L380 170"/><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.0231;0.0301;0.0968;0.1037;1" dur="21.6s" repeatCount="indefinite"/><circle r="7" fill="#2e9b5f" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke">heartbeat</text></g>
<g opacity="0"><animateMotion dur="21.6s" repeatCount="indefinite" calcMode="linear" keyPoints="0;0;1;1" keyTimes="0;0.037;0.1211;1" path="M230 265 L380 200"/><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.037;0.044;0.1142;0.1211;1" dur="21.6s" repeatCount="indefinite"/><circle r="7" fill="#2e9b5f" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke">heartbeat</text></g>
<g opacity="0"><animateMotion dur="21.6s" repeatCount="indefinite" calcMode="linear" keyPoints="0;0;1;1" keyTimes="0;0.162;0.2186;1" path="M690 185 L580 185"/><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.162;0.169;0.2117;0.2186;1" dur="21.6s" repeatCount="indefinite"/><circle r="7" fill="#2f6fdd" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke">join</text></g>
<g opacity="0"><animateMotion dur="21.6s" repeatCount="indefinite" calcMode="linear" keyPoints="0;0;1;1" keyTimes="0;0.4398;0.5239;1" path="M380 200 L230 265"/><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.4398;0.4468;0.517;0.5239;1" dur="21.6s" repeatCount="indefinite"/><circle r="7" fill="#e08a1e" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke">revoke P3</text></g>
<g opacity="0"><animateMotion dur="21.6s" repeatCount="indefinite" calcMode="linear" keyPoints="0;0;1;1" keyTimes="0;0.588;0.6445;1" path="M580 185 L690 185"/><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.588;0.5949;0.6376;0.6445;1" dur="21.6s" repeatCount="indefinite"/><circle r="7" fill="#8e44ad" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke">assign P3</text></g>
</svg>

**"What is a rebalance, why do they hurt, and how have they been
improved?"**

**Answer:**

- Core idea: a **rebalance** is the group redistributing partitions
  among members after something changes: a member joins, leaves, or
  is declared dead, or the topic's partition count changes.
- Why they hurt: while partitions are moved, the affected consumers
  stop reading. A rebalance storm (repeated rebalances) can make lag
  explode.
- **Classic protocol, eager rebalance** (the original behavior):
    - Every member gives up **all** its partitions, then everyone
      rejoins and receives a new assignment.
    - Simple, but the whole group pauses even if one member changed
      ("stop the world").
- **Classic protocol, cooperative rebalance**
  (`CooperativeStickyAssignor`, included in the default list):
    - In short, only partitions that actually need to move are revoked,
      in two rounds; the rest keep processing.
    - Much smaller pause. Needs all members to support it.
- **Static membership** (`group.instance.id`, KIP-345):
    - A member with a stable id that restarts quickly keeps its
      partitions; reassignment only happens if it stays away longer
      than the session timeout.
    - Ideal for rolling restarts of Kubernetes pods (give each pod a
      stable name). Two live consumers with the same id: the newer one
      wins and the old one gets `FencedInstanceIdException`.
    - Trade-off: a really dead member's partitions stay unread until
      the session timeout expires.
- **New consumer protocol** (`group.protocol=consumer`, KIP-848):
    - The **broker** (coordinator) drives the assignment and tracks
      heartbeats; there is no client-side group leader and no
      group-wide "sync barrier".
    - Members get changes incrementally, so one member's change does not
      stop the others.
    - Settings move to the server: heartbeat interval
      `group.consumer.heartbeat.interval.ms` (default 5000), session
      timeout `group.consumer.session.timeout.ms`, assignors
      `group.consumer.assignors` (default `uniform`, also `range`). The
      client picks one with `group.remote.assignor`.
    - These client configs are **not usable** with it:
      `heartbeat.interval.ms`, `session.timeout.ms`,
      `partition.assignment.strategy`. There are no client-side
      assignors, and rack-aware assignment is described as incomplete.
    - Migration: a classic group moves online when the first
      new-protocol consumer joins (if its classic assignor uses no
      custom metadata), or offline when the group is empty.
    - Roadmap per KIP-1274: 5.0 makes `consumer` the client default,
      6.0 drops `classic` on the client.
- Classic-protocol liveness settings:
    - `heartbeat.interval.ms` (default 3000): how often the background
      thread tells the coordinator "alive".
    - `session.timeout.ms` (default 45000): no heartbeat for this long
      means the member is removed and a rebalance starts.
    - Keep heartbeat at roughly one third of the session timeout or
      less.
- A rebalance listener (`ConsumerRebalanceListener`) lets you commit
  offsets in `onPartitionsRevoked` and clean up local state.
  Commit before partitions leave, or the next owner re-reads records.

## 6. `max.poll.interval` Pitfalls

**"A consumer keeps getting kicked out of the group and the group
rebalances repeatedly. What is happening?"**

**Answer:**

- Core idea: Kafka checks two different things, and people confuse
  them:
    - **Heartbeats** (background thread): process is alive. Governed by
      `session.timeout.ms`.
    - **`poll()` frequency** (your thread): your *code* is making
      progress. Governed by `max.poll.interval.ms` (default 300000 = 5
      minutes).
- If the time between two `poll()` calls exceeds `max.poll.interval.ms`,
  the consumer is considered stuck and **leaves the group**, causing a
  rebalance. It can then fail to commit (`CommitFailedException`)
  because it no longer owns the partitions.
- Common causes:
    - Batch of up to `max.poll.records` (default 500) takes too long to
      process (slow database or HTTP call per record).
    - A downstream outage with long retries inside the loop.
    - A long garbage collection pause or a blocked thread.
- Fixes, in order of preference:
    - Lower `max.poll.records` so a batch fits comfortably in the
      interval.
    - Make per-record work faster or bounded (timeouts on every
      external call).
    - Raise `max.poll.interval.ms` (only if work is legitimately slow).
    - Hand work to a worker pool and call `pause()` on the partitions
      while workers run, keep calling `poll()` (so the consumer stays
      in the group), then `resume()`. Be careful: this complicates
      commit ordering and per-partition ordering.
- Related fetch settings (per docs defaults): `fetch.min.bytes` 1,
  `fetch.max.bytes` 52428800, `max.partition.fetch.bytes` 1048576.
- Consumers also respect isolation: `isolation.level` default
  `read_uncommitted`; with `read_committed` the consumer only sees
  committed transactional records (see
  [Delivery Semantics & Transactions](delivery-semantics-and-transactions.md)).

## 7. Share Groups (Queue-Like Consumption)

**"What are share groups, and how do they differ from consumer groups?"**

**Answer:**

- Core idea: a **share group** (KIP-932, "queues for Kafka") lets many
  consumers read from the **same partitions** and acknowledge records
  one at a time, like a work queue, while the data still lives in a
  normal Kafka topic.
- Differences from a consumer group:

    | | Consumer group | Share group |
    | --- | --- | --- |
    | Partition to consumer | exactly one consumer per partition | many consumers can share a partition |
    | Consumers vs partitions | capped by partition count | more consumers than partitions is allowed |
    | Progress tracking | one committed offset per partition | per-record acknowledgement |
    | Order | strict within a partition | not guaranteed in the same way |

- Per-record outcomes: accept, release (make it available again),
  reject, or renew (extend the lock).
- A delivered record is **acquired** under a lock; if not acknowledged
  before it expires (`share.record.lock.duration.ms`, default 30 s per
  the docs), it becomes available again.
- Share-group state lives in the internal topic `__share_group_state`;
  CLI: `kafka-share-groups.sh`, and `kafka-groups.sh --list` shows
  whether a group is of type Consumer or Share.
- Status: preview in 4.1, described as production-ready in 4.2. Check
  the 4.4 docs for the current feature limits before relying on it.
- When to use: spiky work-queue style jobs where per-record retry
  matters and strict order does not. For ordered stream processing,
  stay with consumer groups. For SQS comparison see
  [Messaging: Kafka, Redis & AWS](../messaging-kafka-redis-and-aws.md).

## 8. Interview Questions You're Likely to Get Asked

**Groups and assignment**

- "How many consumers can usefully read a topic with 12 partitions in
  one group?" — expects 12; extra ones idle,
  [§2](#2-consumer-groups-and-partition-assignment).
- "How do two services each get every message?" — expects separate
  `group.id`s, [§2](#2-consumer-groups-and-partition-assignment).
- "What is the group coordinator?" — expects the broker leading the
  `__consumer_offsets` partition for the group,
  [§2](#2-consumer-groups-and-partition-assignment).

**Offsets**

- "When should you commit offsets?" — expects after processing, with
  auto commit off for control,
  [§3](#3-offsets-and-commit-strategies).
- "`commitSync` versus `commitAsync`?" — expects blocking with retry
  versus fast without retry, [§3](#3-offsets-and-commit-strategies).
- "What does `auto.offset.reset` do?" — expects behavior when no valid
  committed offset exists, [§3](#3-offsets-and-commit-strategies).

**Rebalancing**

- "What triggers a rebalance and why is it costly?" — expects
  join/leave/dead member/partition change, paused reads,
  [§5](#5-rebalances).
- "Eager versus cooperative rebalancing?" — expects revoke-all versus
  revoke-only-moved, [§5](#5-rebalances).
- "What problem does static membership solve?" — expects avoiding
  rebalances on quick restarts, [§5](#5-rebalances).
- "What does the new consumer protocol change?" — expects
  broker-side assignment and incremental changes, `group.protocol=consumer`,
  [§5](#5-rebalances).
- "Consumer is repeatedly removed from the group — why?" — expects
  `max.poll.interval.ms` exceeded, slow processing,
  [§6](#6-maxpollinterval-pitfalls).

**Operations**

- "How do you monitor and fix a lagging group?" — expects lag via CLI
  and `records-lag-max`, scale consumers up to partition count, fix
  slow work, [§4](#4-lag-seek-and-resetting-offsets).
- "How do you reprocess last week's data?" — expects offset reset to a
  datetime or earliest, within retention,
  [§4](#4-lag-seek-and-resetting-offsets).
- "How is a share group different from a consumer group?" — expects
  per-record acknowledgement and more consumers than partitions,
  [§7](#7-share-groups-queue-like-consumption).

## Code Samples

No dedicated code samples for this page — snippets are inline.
