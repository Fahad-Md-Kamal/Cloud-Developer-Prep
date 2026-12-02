---
title: "Operating Kafka"
---

# Operating Kafka

**Operating Kafka** means keeping a cluster reachable, secure, sized
correctly and healthy, and knowing what to look at when it is not. The
first half of this page covers the setup decisions (network addresses,
security, quotas, sizing). The second half covers what to watch, the
command-line tools, the incidents you will actually meet, and upgrading.

Builds on [Kafka Architecture and the Log](kafka-architecture-and-the-log.md),
[Storage Internals and Retention](storage-internals-and-retention.md),
[Replication and Durability](replication-and-durability.md),
[Producers in Depth](producers-in-depth.md),
[Consumers and Consumer Groups](consumers-and-consumer-groups.md) and
[Delivery Semantics and Transactions](delivery-semantics-and-transactions.md).

!!! note "Version"
    Written for Apache Kafka 4.4 (KRaft only, no ZooKeeper). Metric and
    config names are from the Kafka 4.4 docs. Anything not confirmed in
    those docs is marked as general guidance or left out. Always check
    the docs for your exact version before copying a number.

## 1. Listeners and advertised.listeners

**"Clients connect to the bootstrap address but then time out. Why?"**

**Answer:**

- Core idea: the bootstrap address only gets a client **metadata**. The
  metadata tells the client the address of each partition leader, and the
  client then connects **directly to those addresses**.
- So every broker must publish an address that clients can actually reach.
  This is the most common first-day Kafka networking bug.
- Two settings, two jobs:
    - `listeners` = what the broker **binds to** (the sockets it opens), as `NAME://host:port`.
    - `advertised.listeners` = what the broker **tells clients** to connect to.
- Typical failure: in Docker or on a cloud VM, the broker binds to an
  internal name or IP and advertises it. The client reaches the bootstrap
  host, gets the internal address back, and cannot connect.
- Several listeners let you separate traffic (clients, other brokers,
  controllers), each with its own security protocol:

```properties
process.roles=broker
node.id=1
listeners=CLIENT://:9092,BROKER://:9093
advertised.listeners=CLIENT://kafka-1.example.com:9092,BROKER://kafka-1.internal:9093
listener.security.protocol.map=CLIENT:SASL_SSL,BROKER:SSL,CONTROLLER:SSL
inter.broker.listener.name=BROKER
controller.listener.names=CONTROLLER
```

- Rules:
    - `listener.security.protocol.map` maps each listener name to a protocol: `PLAINTEXT`, `SSL`, `SASL_PLAINTEXT` or `SASL_SSL`.
    - `inter.broker.listener.name` picks the listener brokers use between themselves.
    - `controller.listener.names` must be different from the inter-broker listener.
- In 4.4 `broker.id` is deprecated in favor of `node.id`.
- KRaft recap (see [Replication and Durability](replication-and-durability.md)):
  `process.roles` is `broker`, `controller` or `broker,controller`.
  Combined nodes are not recommended for critical production. Use 3 or 5
  dedicated controllers, and `controller.quorum.bootstrap.servers` so nodes
  can find the active controller.

## 2. Security: TLS, SASL and ACLs

**"How do you secure a Kafka cluster?"**

**Answer:**

- Three separate questions, three separate tools:
    - **Encryption** (can someone read the traffic?) = TLS (Transport Layer Security).
    - **Authentication** (who is this client?) = TLS client certificates, or SASL (Simple Authentication and Security Layer).
    - **Authorization** (what may they do?) = ACLs (Access Control Lists).
- The protocol per listener combines them:

| Protocol | Encryption | Authentication |
|---|---|---|
| `PLAINTEXT` | No | No |
| `SSL` | Yes | Optional (mutual TLS) |
| `SASL_PLAINTEXT` | No | SASL |
| `SASL_SSL` | Yes | SASL |

- `SASL_PLAINTEXT` sends data and, depending on the mechanism, secrets in
  clear. Use `SASL_SSL` for anything beyond a laptop. SASL mechanisms
  commonly used with Kafka include PLAIN, SCRAM, GSSAPI (Kerberos) and
  OAUTHBEARER. Check the docs for the setup of the one you choose.
- Performance note: with TLS enabled, Kafka cannot use `sendfile`
  zero-copy for reads, so the broker spends more CPU. See
  [Storage Internals and Retention](storage-internals-and-retention.md).
- **Authorization in KRaft** uses the built-in authorizer:

```properties
authorizer.class.name=org.apache.kafka.metadata.authorizer.StandardAuthorizer
super.users=User:admin
allow.everyone.if.no.acl.found=false
```

- Default is **deny**: no matching ACL means the request is rejected,
  except for `super.users`. `allow.everyone.if.no.acl.found` defaults to
  `false`.
- ACLs are managed with `kafka-acls.sh`:

```bash
# let User:billing-app read topic orders as part of group billing
kafka-acls.sh --bootstrap-server localhost:9092 --add \
  --allow-principal User:billing-app --consumer --topic orders --group billing

# let an app write to every topic whose name starts with "events-"
kafka-acls.sh --bootstrap-server localhost:9092 --add \
  --allow-principal User:ingest --producer --topic events- --resource-pattern-type prefixed

kafka-acls.sh --bootstrap-server localhost:9092 --list
```

- `--producer` and `--consumer` are shortcuts that add the several
  low-level permissions those roles need (for example Write plus
  Describe for producers, Read on the topic and group for consumers).
- Operational habit: one principal per application, least privilege, and
  `prefixed` patterns to avoid one ACL per topic.

## 3. Quotas

**"One noisy client is slowing the whole cluster. What can you do?"**

**Answer:**

- A **quota** limits how much a client or user may take from the brokers,
  so one misbehaving app cannot starve the rest.
- Kinds of limits:
    - `producer_byte_rate`: bytes per second a client may write
    - `consumer_byte_rate`: bytes per second it may read
    - `request_percentage`: share of broker request-handling time
- Set them per user or per client id with `kafka-configs.sh`:

```bash
kafka-configs.sh --bootstrap-server localhost:9092 --alter \
  --add-config 'producer_byte_rate=10485760,consumer_byte_rate=20971520' \
  --entity-type users --entity-name billing-app
```

- How enforcement works, in short: the broker does not reject over-quota
  requests. It **delays the response** (throttling), so the client slows
  down on its own. Broker metrics for throttle time show it happening.
- Quotas are protection, not capacity planning. If healthy clients are
  throttled all day, the cluster is too small.

## 4. Topic and Partition Sizing

**"How many partitions should a topic have?"**

**Answer:**

- Core idea: the partition is the unit of **parallelism** and of
  **ordering**. Count it from the most parallel consumer you will need, and
  your throughput target, not from habit.
- Facts that drive the decision:
    - Each partition lives on **one broker** (plus its replicas). More partitions spread load over more brokers.
    - Partition count **caps consumer parallelism** within one group. Twelve partitions means at most twelve active consumers. See [Consumers and Consumer Groups](consumers-and-consumer-groups.md).
    - You can **increase** partitions, never decrease.
    - Increasing changes `hash(key) % N`, so existing keys move to other partitions and per-key ordering across the change is lost. See [Producers in Depth](producers-in-depth.md).
- Sizing approach:
    1. Pick a target throughput and measure what one partition handles for your messages (a quick test with `kafka-producer-perf-test.sh` helps).
    2. Take the larger of "target divided by per-partition throughput" and "most consumers you will run".
    3. Add headroom, because you cannot shrink later, but do not go wild.
- Why not simply "thousands, to be safe": every partition has costs.
  Each adds files and open handles per replica, more leader elections and
  metadata work after a failure, and more memory for producer batching.
  Recovery after a broker failure takes longer with more partitions.
- Replication factor: the docs suggest 2 or 3. The typical safe setup is
  3 with `min.insync.replicas=2` and `acks=all`. See
  [Replication and Durability](replication-and-durability.md).
- Topic names can be up to 249 characters.
- **Never** change the partition count of the internal topics
  `__consumer_offsets`, `__transaction_state`, `__share_group_state` or
  `__cluster_metadata`.
- Disk sizing, roughly: write rate times retention times replication
  factor, plus room to spare. See
  [Storage Internals and Retention](storage-internals-and-retention.md)
  and [Data and Capacity Scaling](../data-and-capacity-scaling.md).

## 5. Key Metrics to Alert On

**"Which broker metrics would you alert on?"**

**Answer:**

- Start from a small set that answers: is data safe, is it flowing, and is
  the broker overloaded. These are JMX (Java Management Extensions) MBean
  names from the Kafka docs.

| Metric | Healthy value | What it tells you |
|---|---|---|
| `kafka.server:type=ReplicaManager,name=UnderReplicatedPartitions` | 0 | Followers are behind the leader: reduced safety |
| `kafka.server:type=ReplicaManager,name=UnderMinIsrPartitionCount` | 0 | Partitions below `min.insync.replicas`: `acks=all` writes fail |
| `kafka.server:type=ReplicaManager,name=IsrShrinksPerSec` and `IsrExpandsPerSec` | 0 outside broker outages | Followers falling out of and rejoining the ISR (In-Sync Replicas) |
| `kafka.server:type=ReplicaManager,name=FailedIsrUpdatesPerSec` | 0 | ISR changes that failed |
| `kafka.controller:type=KafkaController,name=ActiveControllerCount` | 1 on the active controller | Sum across the cluster should be 1 |
| `kafka.controller:type=ControllerStats,name=UncleanLeaderElectionsPerSec` | 0 | Data-loss-risk elections happened |
| `kafka.network:type=SocketServer,name=NetworkProcessorAvgIdlePercent` | Ideally above 0.3 | Network threads saturated if low |
| `kafka.server:type=KafkaRequestHandlerPool,name=RequestHandlerAvgIdlePercent` | Ideally above 0.3 | Request handler threads saturated if low |
| `kafka.network:type=RequestMetrics,name=TotalTimeMs,request=Produce` (also `FetchConsumer`, `FetchFollower`) | Baseline, then watch for rises | End-to-end request latency |
| Consumer metric `records-lag-max` | Depends on the app | How far behind the slowest partition is |

- `TotalTimeMs` is the sum of smaller parts. Split it to find where time
  goes: `RequestQueueTimeMs` (waiting for a handler), `LocalTimeMs`
  (leader work), `RemoteTimeMs` (waiting for followers), and
  `ResponseSendTimeMs`.
- Alert thinking:
    - Page on **data safety**: `UnderMinIsrPartitionCount` above 0, `UncleanLeaderElectionsPerSec` above 0, active controller count not 1.
    - Warn on **degraded**: sustained `UnderReplicatedPartitions` above 0, ISR churn, low idle percentages.
    - Alert on **consumer lag** per group as a ticket or page depending on the business impact. A lag value alone is meaningless: alert on lag that **keeps growing**.
- Disk usage and network are not Kafka JMX metrics. Monitor them from the
  host or the platform (see [Metrics and Prometheus](../metrics-and-prometheus.md)
  and [Dashboards and Alerting](../dashboards-and-alerting.md)).

## 6. CLI Cheat Sheet

**"Create a topic, inspect a consumer group and reset its offsets."**

**Answer:**

- All tools live in `bin/` and talk to a broker with `--bootstrap-server`.

```bash
# topics
kafka-topics.sh --bootstrap-server localhost:9092 --create --topic orders \
  --partitions 20 --replication-factor 3 --config min.insync.replicas=2
kafka-topics.sh --bootstrap-server localhost:9092 --describe --topic orders
kafka-topics.sh --bootstrap-server localhost:9092 --alter --topic orders --partitions 40
kafka-topics.sh --bootstrap-server localhost:9092 --delete --topic orders

# consumer groups
kafka-consumer-groups.sh --bootstrap-server localhost:9092 --list
kafka-consumer-groups.sh --bootstrap-server localhost:9092 --describe --group billing
kafka-consumer-groups.sh --bootstrap-server localhost:9092 --describe --group billing --members --verbose
kafka-consumer-groups.sh --bootstrap-server localhost:9092 --describe --group billing --state
kafka-consumer-groups.sh --bootstrap-server localhost:9092 --delete --group billing

# reset offsets: dry run by default, add --execute to apply
kafka-consumer-groups.sh --bootstrap-server localhost:9092 --reset-offsets \
  --group billing --topic orders --to-earliest
kafka-consumer-groups.sh --bootstrap-server localhost:9092 --reset-offsets \
  --group billing --topic orders --to-earliest --execute

# change a topic config
kafka-configs.sh --bootstrap-server localhost:9092 --alter \
  --add-config retention.ms=86400000 --entity-type topics --entity-name orders
```

- `--describe --group` prints, per partition, `CURRENT-OFFSET`,
  `LOG-END-OFFSET` and **`LAG`**. This is the first command during a lag
  incident.
- Reset scenarios besides `--to-earliest`: `--to-latest`, `--to-datetime`,
  `--by-duration`, `--shift-by`, `--to-offset`, `--from-file`,
  `--to-current` and `--export`.
- Reset needs the group to be **inactive** (no running members). Because
  the default is a dry run, always run it once without `--execute` to see
  what would change.
- `--alter --partitions` can only go up, and it moves keys
  ([§4](#4-topic-and-partition-sizing)).
- Share groups (queue-style consumption, preview in Kafka 4.1 and listed
  as production-ready in 4.2) have their own tool `kafka-share-groups.sh`,
  and `kafka-groups.sh --list` shows the group type. They are outside this
  page.

## 7. Incident: Under-Replicated Partitions

**"`UnderReplicatedPartitions` is above zero. What do you check?"**

**Answer:**

- Meaning: for some partitions, at least one follower is not in the ISR.
  Data is still served, but you have lost a safety margin
  ([Replication and Durability](replication-and-durability.md)).
- Reading the pattern is the whole diagnosis:
    - **All affected partitions share one broker** (as a follower): that broker is down, slow, or disconnected. Check it first.
    - **Spread over many brokers**: a cluster-wide cause, such as network trouble, an overloaded leader, or disk saturation.
    - **Started right after a change**: deploy, config, quota or partition move (a reassignment makes followers catch up).
- Steps:
    1. `kafka-topics.sh --describe` (or the `--under-replicated-partitions` filter) to list affected partitions and see which replicas are missing from the ISR.
    2. Check whether the missing broker is alive, its logs, GC (garbage collection) pauses, disk and network.
    3. Look at `IsrShrinksPerSec` and request latency for `FetchFollower`.
- A follower is dropped from the ISR when it fails to catch up within
  `replica.lag.time.max.ms` (30000 ms by default per the docs) or loses
  its session with the controller.
- Escalation: `UnderMinIsrPartitionCount` above 0 means producers using
  `acks=all` are now being rejected (`NotEnoughReplicas`). That is an
  outage for writers, treat it as a page.
- Do **not** "fix" this by enabling `unclean.leader.election.enable`. It
  trades availability for possible data loss.

## 8. Incident: Rebalance Storms

**"A consumer group keeps rebalancing and nothing gets processed."**

**Answer:**

- Mechanism: a rebalance happens when group membership changes. Under the
  classic protocol, processing for affected partitions pauses while
  partitions are reassigned. Repeated rebalances mean the group spends its
  time reassigning instead of working.
- Frequent causes:
    - **`max.poll.interval.ms` exceeded** (default 300000): a batch takes too long, so the consumer is considered dead and leaves the group. Fix by lowering `max.poll.records` (default 500) or speeding up processing, not just raising the timeout.
    - **Session timeouts** (`session.timeout.ms` default 45000, `heartbeat.interval.ms` default 3000) from long GC pauses or network problems.
    - **Rolling deploys** that restart every consumer one after another. Each restart is another rebalance.
    - **Autoscaling** that adds and removes consumers repeatedly.
- Mitigations:
    - **Static membership** (`group.instance.id`): a restarting consumer rejoins without triggering a reassignment, as long as it returns within the session timeout. Each id must be unique, or the second one gets `FencedInstanceIdException`.
    - **Cooperative assignor** (`CooperativeStickyAssignor`): only moved partitions are revoked, not everything.
    - **The new group protocol** (`group.protocol=consumer`, KIP-848, GA since 4.0): the broker coordinates assignments, and clients no longer set `session.timeout.ms`, `heartbeat.interval.ms` or `partition.assignment.strategy`. Server side is on by default, clients opt in.
- Diagnose with `kafka-consumer-groups.sh --describe --group billing --state`
  and `--members --verbose`, and read the consumer logs for the reason
  each member left. Details in
  [Consumers and Consumer Groups](consumers-and-consumer-groups.md).

## 9. Incident: Consumer Lag

**"Lag for group `billing` is growing. How do you find the cause?"**

**Answer:**

- **Lag** = log end offset minus the group's committed offset: how many
  records are waiting. It is a symptom, so first ask which of three things
  is true:
    1. **Consumers are slower than producers** (steady growth, all partitions).
    2. **One partition is behind** (a hot partition, [§11](#11-incident-hot-partition), or one stuck consumer).
    3. **Consumers are not consuming** (crashed, rebalancing, or blocked, see [§8](#8-incident-rebalance-storms)).
- Triage:
    1. `kafka-consumer-groups.sh --describe --group billing`: is lag on all partitions or just a few? Does `CURRENT-OFFSET` move between two runs?
    2. `--state` and `--members`: is the group stable, and do all consumers have partitions?
    3. App side: processing time per record, downstream dependency latency (a slow database makes consumers slow), and errors being retried in a loop.
- Fixes by cause:
    - **Not enough parallelism**: add consumers, up to the partition count. Beyond that you need more partitions ([§4](#4-topic-and-partition-sizing)) or faster processing.
    - **Slow processing**: batch downstream writes, move slow work off the poll thread carefully, or cache.
    - **Poison message** retried forever: skip it or send it to a dead letter topic.
    - **A burst** that will drain by itself: just watch that the lag falls.
- Lag is also a **time** problem: with `retention.ms` at 7 days by
  default, a consumer more than that far behind loses records it never
  read, and `auto.offset.reset` decides what happens when its committed
  offset no longer exists. See
  [Storage Internals and Retention](storage-internals-and-retention.md).

## 10. Incident: Disk Full

**"A broker's disk is full. What happens, and what do you do?"**

**Answer:**

- Mechanism: the log is files on disk, and retention deletes old
  **segments** only when they are eligible by time or size
  ([Storage Internals and Retention](storage-internals-and-retention.md)).
  If writes outpace deletion, the disk fills.
- When a log directory fails, the broker typically stops using it. With a
  single log directory this takes the broker down, and its partitions fail
  over to replicas. The failure then moves load to the other brokers, which
  can fill up too, so act fast.
- Causes to check:
    - retention too long, or `retention.bytes` unset (`-1`, unlimited) on a fast topic
    - a sudden traffic increase, or a consumer-less topic filling up
    - a compacted topic that is not compacting (the cleaner is behind, or `min.cleanable.dirty.ratio` is too high for the churn)
    - a **large partition reassignment** adding copies temporarily
    - `segment.bytes` very large: a segment is only deleted when the whole segment is eligible, and the active segment is never deleted
- Quick relief:
    - lower `retention.ms` or set `retention.bytes` on the biggest topics with `kafka-configs.sh --alter` (deletion happens when the log cleanup runs, not instantly)
    - add disk, or add brokers and move partitions
    - delete topics that are no longer needed
- Do not delete segment files by hand on a running broker.
- Prevention: alert on disk usage at a warning level well before full, and
  size disks as in [§4](#4-topic-and-partition-sizing). Tiered storage
  (KIP-405) can move old segments to remote storage, but Kafka ships no
  remote storage implementation (you plug one in), it is off by default,
  and it does not support compacted topics.

## 11. Incident: Hot Partition

**"One partition gets most of the traffic. Why, and what can you do?"**

**Answer:**

- A **hot partition** is one partition receiving far more traffic than
  the others, so its leader broker and its single consumer become the
  bottleneck while the rest sit idle.
- The cause is almost always **key skew**: the partition is
  `hash(key) % partitions`, so one very popular key (a large tenant, a
  default or `null`-like value such as "unknown") sends everything to one
  place. See [Producers in Depth](producers-in-depth.md).
- Symptoms: lag on one partition, one broker with high request latency or
  disk growth, and uneven bytes-in per broker.
- Fixes, in order of how much they change:
    1. **Confirm** the key distribution (sample keys, or compare end offsets per partition with `kafka-topics.sh --describe` and the group's `--describe`).
    2. **Choose a better key**: one with higher cardinality and even spread.
    3. **Salt hot keys** (append a small random suffix like `tenantA#3`) so one key maps to several partitions. This gives up strict ordering for that key, so only do it when you can accept that.
    4. **Add partitions**: does not fix one dominant key, because the same key still maps to one partition, and it remaps all other keys.
    5. **Move partition leaders** if the problem is broker imbalance rather than key skew.
- Keyless messages are spread by the producer's sticky partitioner, so hot
  partitions there point at a broker or consumer problem, not a key problem.

## 12. Upgrading from 3.x to 4.x

**"How do you move from Kafka 3.x to 4.x?"**

**Answer:**

- Biggest change: **ZooKeeper is gone from 4.0**. Kafka 4.x is KRaft only.
  A cluster that still uses ZooKeeper must **migrate to KRaft first**, using
  the documented ZooKeeper-to-KRaft migration, and the last version that
  supports that migration is the bridge release **3.9**. The path is:
  your 3.x cluster, then 3.9, then migrate to KRaft, then upgrade to 4.x.
  You cannot jump a ZooKeeper cluster straight to 4.x.
- Java: brokers, Connect and the command-line tools need **Java 17**.
  Clients and Streams still run on Java 11 or newer. Java 17, 21 and 25
  are supported.
- Things removed or changed in 4.0 that break old code or scripts:
    - the `DefaultPartitioner` and `UniformStickyPartitioner` (the built-in partitioner is used when `partitioner.class` is unset)
    - `poll(long)` on the consumer (use `poll(Duration)`)
    - `alterConfigs` (use `incrementalAlterConfigs`)
    - MirrorMaker 1 (use MirrorMaker 2)
    - `log.message.format.version`
- Default change: the producer `linger.ms` went from 0 to **5**, so a
  producer batches slightly more by default. See
  [Producers in Depth](producers-in-depth.md).
- Other 4.x features, for orientation: the new consumer group protocol
  (KIP-848) is GA since 4.0, share groups arrived as preview in 4.1,
  and transactions v2 (KIP-890) is GA on the server since 4.0. These are
  opt-in or feature-flagged. See
  [Delivery Semantics and Transactions](delivery-semantics-and-transactions.md).
- Version support: Kafka ships about three releases a year. In 2026 the
  4.4 line is the newest and the 4.3 and 4.2 lines are also supported.
  Plan upgrades at least once a year.
- General rolling-upgrade shape (read the official upgrade notes for your
  exact versions first, the details there are authoritative):
    1. read the upgrade notes and the removed-features list
    2. upgrade clients last or in step, never assume old clients work with a much newer broker without checking compatibility notes
    3. roll brokers one at a time, waiting for `UnderReplicatedPartitions` to return to 0 before the next
    4. upgrade controllers and brokers in the order the upgrade notes give
- Test the upgrade in a staging cluster with a copy of your real client
  configs. Removed APIs fail at compile time or at startup, not quietly.

## 13. Interview Questions You're Likely to Get Asked

**Networking and security**

- "Why can a client reach the bootstrap server but not produce?" — expects `advertised.listeners` is wrong, because clients connect directly to partition leaders using advertised addresses, [§1](#1-listeners-and-advertisedlisteners).
- "How do you secure Kafka end to end?" — expects TLS for encryption, TLS or SASL for authentication, ACLs with `StandardAuthorizer` for authorization, default deny, [§2](#2-security-tls-sasl-and-acls).
- "How do you stop one client from overloading the cluster?" — expects quotas (`producer_byte_rate`, `consumer_byte_rate`, `request_percentage`) enforced by delaying responses, [§3](#3-quotas).

**Sizing**

- "How many partitions do you choose?" — expects throughput and maximum consumer parallelism, can grow but never shrink, growth remaps keys, too many costs recovery time, [§4](#4-topic-and-partition-sizing).

**Monitoring and incidents**

- "Which metrics do you alert on?" — expects under-replicated partitions, under min ISR, active controller count, unclean elections, idle percentages, request latency, consumer lag, [§5](#5-key-metrics-to-alert-on).
- "Under-replicated partitions are non-zero. Walk me through it." — expects check whether one broker or many, ISR shrink rate, follower fetch latency, and never enabling unclean election, [§7](#7-incident-under-replicated-partitions).
- "A group is stuck rebalancing." — expects `max.poll.interval.ms`, session timeouts, rolling deploys, and mitigations: static membership, cooperative assignor, new group protocol, [§8](#8-incident-rebalance-storms).
- "Lag is growing. What now?" — expects find whether all partitions or one, are consumers alive, add consumers up to partition count, fix slow processing or poison messages, [§9](#9-incident-consumer-lag).
- "A broker ran out of disk." — expects retention and segment mechanics, relieve by lowering retention or adding capacity, never delete files by hand, [§10](#10-incident-disk-full).
- "One partition is hot." — expects key skew diagnosis, better key or salting, and the ordering trade-off, [§11](#11-incident-hot-partition).

**Upgrades**

- "We run Kafka 3.x with ZooKeeper. How do we get to 4.x?" — expects migrate to KRaft through the 3.9 bridge release first, then upgrade, Java 17 for brokers, [§12](#12-upgrading-from-3x-to-4x).

## Code Samples

No dedicated code samples for this page — snippets are inline.
