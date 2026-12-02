---
title: "Kafka Replication and Durability"
---

# Kafka Replication and Durability

**Replication** means every partition is copied to more than one broker,
so the data survives a broker failure. **Durability** is the promise
that a record the system said "saved" is not lost afterwards. In Kafka
this promise is not one switch. It comes from several settings that must
agree: replication factor, `acks`, `min.insync.replicas` and leader
election rules.

- Page 3 of 3. Read first:
  [Kafka Architecture and the Log](kafka-architecture-and-the-log.md)
  and
  [Storage Internals and Retention](storage-internals-and-retention.md).
- For the general idea of agreement among nodes, see
  [Consistency and Consensus](../consistency-and-consensus.md).

!!! note "Version"
    Written for Apache Kafka 4.4 (KRaft only, no ZooKeeper). Defaults
    below are the 4.4 documentation defaults unless stated otherwise.

## 1. "Why does Kafka replicate, and what is the replication factor?"

**Answer:**

- A single copy of a partition on one disk is lost when that machine
  dies. Kafka keeps **N copies**, each on a different broker.
- The **replication factor** is that N, set per topic at creation
  (`--replication-factor 3`). The docs recommend 2 or 3.
- The design rule: with the ISR model (§2), a partition with `f + 1`
  replicas can tolerate `f` broker failures without losing committed
  data. Replication factor 3 survives 2 failures of data copies.
- Replicas are different brokers only. Two copies on the same broker
  protect nothing. Spreading replicas across racks or zones is also
  possible (rack-aware placement); see the official docs for the rack
  setting.
- Internal topics are replicated too: `offsets.topic.replication.factor`
  defaults to 3.
- More copies cost disk, network and write latency. Three is the common
  production choice.

## 2. "Leaders, followers and the ISR"

<svg viewBox="0 0 900 380" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Live view of Kafka replication: the producer writes to the partition leader, followers fetch and copy, and with acks equal to all the leader acknowledges once every in-sync replica has the record; a lagging follower is dropped from the in-sync set" style="width:100%;max-width:900px;height:auto;display:block;margin:0 auto;font-family:sans-serif">
<path d="M140 175 L270 175" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M440 160 L600 85" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M440 200 L600 285" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<rect x="10" y="140" width="130" height="70" rx="8" fill="#f0f0f0" stroke="#999"/>
<text x="75" y="170.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Producer</text>
<text x="75" y="187.5" text-anchor="middle" font-size="11" fill="#1a1a1a">acks=all</text>
<rect x="270" y="140" width="170" height="80" rx="8" fill="#e6f4ea" stroke="#3f8f5a"/>
<text x="355" y="175.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Broker 1: leader</text>
<text x="355" y="192.5" text-anchor="middle" font-size="11" fill="#1a1a1a">partition orders-0</text>
<rect x="600" y="50" width="190" height="70" rx="8" fill="#e8f0fe" stroke="#4a6fa5"/>
<text x="695" y="80.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Broker 2: follower</text>
<text x="695" y="97.5" text-anchor="middle" font-size="11" fill="#1a1a1a">in sync</text>
<rect x="600" y="250" width="190" height="70" rx="8" fill="#e8f0fe" stroke="#4a6fa5"/>
<text x="695" y="280.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Broker 3: follower</text>
<text x="695" y="297.5" text-anchor="middle" font-size="11" fill="#1a1a1a">in sync, then lagging</text>
<rect x="7" y="137" width="136" height="76" rx="10" fill="none" stroke="#f5a623" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.5888;0.5975;0.6281;0.6368;1" dur="22.9s" repeatCount="indefinite"/></rect>
<rect x="267" y="137" width="176" height="86" rx="10" fill="none" stroke="#f5a623" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0;1;1;0;0;1;1;0;0" keyTimes="0;0.0648;0.0735;0.1041;0.1128;0.1572;0.1659;0.2707;0.2795;0.4192;0.4279;0.5328;0.5415;1" dur="22.9s" repeatCount="indefinite"/></rect>
<rect x="597" y="47" width="196" height="76" rx="10" fill="none" stroke="#f5a623" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.3496;0.3584;0.3889;0.3977;1" dur="22.9s" repeatCount="indefinite"/></rect>
<rect x="597" y="247" width="196" height="76" rx="10" fill="none" stroke="#f5a623" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.3514;0.3601;0.3907;0.3994;1" dur="22.9s" repeatCount="indefinite"/></rect>
<text x="450" y="355" text-anchor="middle" font-size="12" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.0262;0.0349;0.1485;0.1572;1" dur="22.9s" repeatCount="indefinite"/>1. The producer sends a record to the leader of the partition</text>
<text x="450" y="355" text-anchor="middle" font-size="12" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.1572;0.1659;0.2795;0.2882;1" dur="22.9s" repeatCount="indefinite"/>2. The leader appends it to its local log. It is not committed yet</text>
<text x="450" y="355" text-anchor="middle" font-size="12" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.2882;0.2969;0.4105;0.4192;1" dur="22.9s" repeatCount="indefinite"/>3. Followers fetch the new record from the leader, like a consumer would</text>
<text x="450" y="355" text-anchor="middle" font-size="12" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.4192;0.4279;0.5415;0.5502;1" dur="22.9s" repeatCount="indefinite"/>4. All in-sync replicas have it: the record is committed and consumers may now read it</text>
<text x="450" y="355" text-anchor="middle" font-size="12" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.5502;0.559;0.6812;0.69;1" dur="22.9s" repeatCount="indefinite"/>5. With acks=all the leader now replies to the producer. min.insync.replicas decides how many replicas must be in the set</text>
<text x="450" y="355" text-anchor="middle" font-size="12" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.6987;0.7074;0.8734;0.8821;1" dur="22.9s" repeatCount="indefinite"/>If a follower falls behind for replica.lag.time.max.ms it leaves the in-sync set. The leader no longer waits for it</text>
<g opacity="0"><animateMotion dur="22.9s" repeatCount="indefinite" calcMode="linear" keyPoints="0;0;1;1" keyTimes="0;0.0262;0.0735;1" path="M140 175 L270 175"/><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.0262;0.0328;0.067;0.0735;1" dur="22.9s" repeatCount="indefinite"/><circle r="7" fill="#2f6fdd" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke">record</text></g>
<g opacity="0"><animateMotion dur="22.9s" repeatCount="indefinite" calcMode="linear" keyPoints="0;0;1;1" keyTimes="0;0.2882;0.3584;1" path="M440 160 L600 85"/><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.2882;0.2948;0.3518;0.3584;1" dur="22.9s" repeatCount="indefinite"/><circle r="7" fill="#17a2b8" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke">fetch + copy</text></g>
<g opacity="0"><animateMotion dur="22.9s" repeatCount="indefinite" calcMode="linear" keyPoints="0;0;1;1" keyTimes="0;0.2882;0.3601;1" path="M440 200 L600 285"/><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.2882;0.2948;0.3536;0.3601;1" dur="22.9s" repeatCount="indefinite"/><circle r="7" fill="#17a2b8" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke">fetch + copy</text></g>
<g opacity="0"><animateMotion dur="22.9s" repeatCount="indefinite" calcMode="linear" keyPoints="0;0;1;1" keyTimes="0;0.5502;0.5975;1" path="M270 175 L140 175"/><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.5502;0.5568;0.591;0.5975;1" dur="22.9s" repeatCount="indefinite"/><circle r="7" fill="#2e9b5f" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke">ack</text></g>
<g opacity="0"><animateMotion dur="22.9s" repeatCount="indefinite" calcMode="linear" keyPoints="0;0;1;1" keyTimes="0;0.6987;0.8965;1" path="M440 200 L600 285"/><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.6987;0.7052;0.8899;0.8965;1" dur="22.9s" repeatCount="indefinite"/><circle r="7" fill="#d9534f" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke">follower 3 stops fetching</text></g>
</svg>

**Answer:**

- For each partition, one replica is the **leader**. All produce and
  fetch requests from clients go to the leader. The other replicas are
  **followers**.
- Followers do not serve normal clients. They continuously **fetch from
  the leader**, using the same fetch mechanism consumers use, and append
  the records to their own log.
- The **ISR** (In-Sync Replicas) is the set of replicas that are
  currently caught up with the leader, **including the leader itself**.
- A follower is removed from the ISR when:
    - It fails to catch up within `replica.lag.time.max.ms` (default
      30000 ms, per the docs), or
    - Its session with the controller is lost (the broker is down or
      cut off).
- A follower is added back once it has caught up again.
- Why this design and not "wait for all replicas always":
    - One slow or dead replica must not block writes forever. The ISR
      lets the leader stop waiting for a replica that is clearly behind.
    - The price: the ISR can **shrink**, and then fewer copies protect
      the data (see §4).
- When a leader dies, the controller picks a new leader **from the ISR**.
  Since every ISR member has all committed data, none is lost.
- In short, Kafka also tracks a **leader epoch**: a number that grows with
  each new leader of a partition. It lets brokers reject requests from an
  old leader (**fencing**) and lets a returning replica detect that its
  log diverged from the new leader's and cut it back to match.

```bash
kafka-topics.sh --bootstrap-server localhost:9092 --describe --topic orders
# Topic: orders  Partition: 0  Leader: 2  Replicas: 2,3,1  Isr: 2,3,1
```

- `Replicas` lists all assigned replicas. `Isr` lists those in sync. If
  `Isr` is shorter than `Replicas`, the partition is **under-replicated**.
- Monitoring signals:
    - `UnderReplicatedPartitions` should be 0.
    - `IsrShrinksPerSec` and `IsrExpandsPerSec` should be 0 except
      during broker restarts or outages.

## 3. "What is a committed message, and what do consumers see?"

**Answer:**

- A record is **committed** once **all members of the ISR** have it.
- **Consumers only read committed records.** A record that exists on the
  leader but is not yet on every ISR member is invisible to readers.
- Why: if the leader died right then, the new leader (a follower) might
  not have that record. A consumer that had already read it would have
  seen data that later "never happened". Hiding uncommitted data keeps
  all readers consistent through failovers.
- In short, the leader tracks the **high watermark**: the offset up to
  which all ISR members have the data. Consumers can read up to it. It
  moves forward as followers catch up.
- Committed does not mean flushed to disk everywhere. It means the
  record is in the memory/page cache of every ISR broker (see §7).

```text
leader:      [0][1][2][3][4][5]
follower A:  [0][1][2][3][4]
follower B:  [0][1][2][3]
                    ^ high watermark after offset 3: all ISR have 0..3
consumers can read up to offset 3 only
```

## 4. "How do `acks` and `min.insync.replicas` work together?"

**Answer:**

- The core idea: **`acks` says who must confirm a write. `min.insync.replicas`
  says how small the ISR is allowed to get while still accepting it.**
  You need both.
- Producer setting `acks`:
    - `acks=0`: do not wait. Fastest, may lose data silently.
    - `acks=1`: wait for the leader only. If the leader dies before
      followers copy the record, the record is lost.
    - `acks=all` (or `-1`): wait until **all current ISR members** have
      the record. This is the default for producers in Kafka 4.4.
- The trap: `acks=all` means "all **current** ISR members", not "all
  replicas". If the ISR has shrunk to just the leader, `acks=all` is
  satisfied by the leader alone, which is no better than `acks=1`.
- `min.insync.replicas` (topic or broker setting, default 1) sets the
  minimum ISR size required for `acks=all` writes to succeed.
    - Replication factor 3, `min.insync.replicas=2`: a write needs the
      leader plus at least one follower.
    - If the ISR falls below the minimum, the broker **rejects** the
      write with `NotEnoughReplicas` (before appending) or
      `NotEnoughReplicasAfterAppend` (record was appended but not enough
      replicas confirmed). The producer sees an error.
- This is a deliberate trade: choose **consistency over availability**.
  When too many replicas are down, the partition stops accepting writes
  instead of accepting writes it cannot protect.
- Reading is not blocked by this setting; consumers can still read
  committed data.
- Example of what each setting tolerates, replication factor 3:

| `min.insync.replicas` | Brokers that may be down while writes still work | Brokers that may die with no loss of acknowledged data |
| --- | --- | --- |
| 1 (default) | 2 | 0 (ISR may be just the leader) |
| 2 | 1 | 1 |
| 3 | 0 | 2 |

- The usual choice is `min.insync.replicas=2` with replication factor 3.
  It survives one broker down, for both availability and safety.
- `acks=all` can raise latency, because a write waits for the slowest
  ISR member.

Set it per topic:

```bash
kafka-topics.sh --bootstrap-server localhost:9092 --create --topic orders \
  --partitions 6 --replication-factor 3 --config min.insync.replicas=2
```

And in the producer (these are already the 4.4 defaults for `acks` and
idempotence; shown for clarity):

```java
props.put("acks", "all");
props.put("enable.idempotence", "true");
```

- Retries and duplicates on the producer side are covered in
  [Producers in Depth](producers-in-depth.md) (covered later).

## 5. "What is unclean leader election, and why is it off?"

**Answer:**

- Normally a new leader must come from the ISR. But what if **every ISR
  member is down**, and only an out-of-sync replica (which is missing
  some committed records) is alive?
- Two choices:
    - **Wait** for an ISR member to come back. The partition is
      unavailable until then, but no committed data is lost.
    - **Elect the out-of-sync replica** (an **unclean leader election**).
      The partition is available again immediately, but records the new
      leader never received are **lost**, and different readers may see
      different histories.
- `unclean.leader.election.enable` defaults to `false`: Kafka prefers
  consistency over availability.
- When might `true` be acceptable? For data where availability matters
  more than completeness, for example metrics or logs where a gap is
  fine.
- Monitor `UncleanLeaderElectionsPerSec` (in `ControllerStats`). It
  should be 0.
- This is the same CAP (Consistency, Availability, Partition tolerance)
  trade-off seen in
  [Consistency and Consensus](../consistency-and-consensus.md): a
  per-topic knob lets you choose which side to give up.

## 6. "KRaft quorum and controller failover"

**Answer:**

- Partition replication (§2) protects **data**. The **metadata** (topics,
  leaders, ISR, configs) is protected by a different mechanism: the
  **KRaft controller quorum**.
- KRaft is Kafka's Raft-based metadata quorum. Raft is a consensus
  algorithm: a group of nodes agree on one ordered log, even if some
  nodes fail.
- The controllers hold the log `__cluster_metadata`:
    - One controller is the **active controller** (the Raft leader). It
      writes every metadata change to the log.
    - The others are **standby controllers** (Raft followers) that
      replicate the log and keep a full in-memory copy.
    - A change counts as committed once a **majority** of controllers
      have it.
- **Majority rule:** a quorum of `2N + 1` controllers survives `N` failures.
    - 3 controllers: survive 1.
    - 5 controllers: survive 2.
    - Even numbers add cost without more fault tolerance (4 controllers
      still survive only 1).
- **Controller failover:**
    - If the active controller dies, the remaining controllers hold an
      election. One with an up-to-date log wins a majority of votes and
      becomes active.
    - Because the standbys already have the metadata in memory, failover
      is fast. This is a key improvement over the old ZooKeeper mode,
      where a new controller had to load all metadata first.
    - While no active controller exists, **existing leaders keep
      serving** produce and fetch requests. What is blocked is metadata
      change: creating topics, electing new partition leaders.
    - If a majority of controllers is lost, the cluster cannot change
      metadata at all until the quorum recovers.
- **How brokers fit in:**
    - Brokers fetch the metadata log from the controller and apply it
      locally.
    - Brokers send heartbeats to the active controller. Missing
      heartbeats beyond `broker.session.timeout.ms` means the controller
      treats the broker as dead and moves its leaders.
- Do not confuse the two groups: **data replication** (ISR, followers)
  and **metadata replication** (Raft quorum) are separate mechanisms.
- Ops tips:
    - `ActiveControllerCount` is 1 on the active controller and 0 on
      the others. Summed over the cluster it should be exactly 1.
    - With dynamic quorum (KIP-853, `controller.quorum.bootstrap.servers`),
      controllers can be added or removed without a full restart.
    - Prefer dedicated controller nodes (`process.roles=controller`) for
      critical production. See
      [Architecture §6](kafka-architecture-and-the-log.md#6-how-is-a-kafka-cluster-laid-out-in-kraft-mode-broker-vs-controller).

## 7. "What does 'durable' really mean in Kafka?"

**Answer:**

- The core idea: **in Kafka, durable means "copied to enough brokers",
  not "written to disk everywhere".**
- By default, Kafka does not force each write to disk with `fsync`. It
  appends to the OS page cache (see
  [Storage Internals §2](storage-internals-and-retention.md#2-why-is-kafka-fast-the-page-cache-and-zero-copy)).
  The OS writes it to disk soon after.
- What survives what, with replication factor 3, `acks=all`,
  `min.insync.replicas=2`:
    - **One broker crashes or restarts:** safe. At least one other ISR
      member has every acknowledged record.
    - **A broker's OS crashes (power loss) before flushing:** that
      broker may lose the last records, but others still have them, and
      on return it truncates and re-syncs from the leader.
    - **Two brokers fail together** (for example the same rack or
      zone): the ISR may drop below 2, and writes stop. Acknowledged
      data is still on the survivor, but unclean election (§5) could
      lose data if enabled.
    - **All three lose power at the same instant** before any flush:
      acknowledged records can be lost. Spread brokers over racks or
      zones to make this unlikely.
- What replication does **not** protect against:
    - A bad application that writes wrong data (the log faithfully
      stores it).
    - Operator mistakes: deleting a topic, wrong retention.
    - Loss of the whole cluster or data center. For that, copy data to
      another cluster (MirrorMaker 2 is Kafka's cross-cluster
      replication tool) or keep backups.
- Retention (see
  [Storage Internals §5](storage-internals-and-retention.md#5-retention-how-old-data-is-deleted))
  also defines how long data is kept at all.
- **Producer side of durability:** a record is only safe after the
  producer gets a success acknowledgment. If the application ignores
  send errors or exits before `flush()`, records can be lost before they
  ever reach Kafka. Handle the send callback or the returned future.
- **Consumer side:** committing offsets before processing can lose work;
  that is a delivery-semantics topic, covered in
  [Delivery Semantics and Transactions](delivery-semantics-and-transactions.md)
  (later).

## 8. "What is a safe production setup? A checklist"

**Answer:**

- **Topic:**
    - `replication-factor 3` (or more).
    - `min.insync.replicas=2`.
    - `unclean.leader.election.enable=false` (the default).
- **Producer:**
    - `acks=all` and `enable.idempotence=true` (both are 4.4 defaults).
    - Check every send result (callback or future); flush before exit.
    - Keep `delivery.timeout.ms` (default 120000) above
      `request.timeout.ms` plus `linger.ms`.
- **Cluster:**
    - At least 3 brokers, so replicas fit on separate machines and a
      broker can be down for maintenance.
    - 3 dedicated controllers (or 5 for a larger or more critical
      cluster).
    - Spread brokers across failure domains (racks or availability
      zones).
    - Keep `offsets.topic.replication.factor` at 3.
- **Monitoring and alerts:**
    - `UnderReplicatedPartitions` greater than 0 for a sustained time.
    - `UnderMinIsrPartitionCount` greater than 0: writes with `acks=all`
      are being rejected.
    - `ActiveControllerCount` across the cluster not equal to 1.
    - `UncleanLeaderElectionsPerSec` greater than 0.
    - `IsrShrinksPerSec` outside planned restarts.
- **Operations:**
    - Restart brokers one at a time and wait for the ISR to recover
      between restarts. With `min.insync.replicas=2` and factor 3, two
      brokers down at once stops writes.
    - Do not change the partition count of internal topics.
- Quick trade-off summary:

| Goal | Settings |
| --- | --- |
| No acknowledged loss, writes stop if too few copies | RF 3, min ISR 2, `acks=all`, unclean off |
| Max availability, may lose data | min ISR 1, unclean on (only for tolerant data) |
| Max speed, accept loss | `acks=1` or `acks=0` |

## 9. Interview Questions You're Likely to Get Asked

**Replication basics**

- "How does Kafka replicate a partition?" — expects: one leader serves
  clients, followers fetch from the leader, the ISR is the caught-up
  set; §2.
- "What is the ISR, and what removes a replica from it?" — expects:
  in-sync replicas; removed if it lags beyond `replica.lag.time.max.ms`
  or loses its controller session; §2.
- "What is a committed message?" — expects: present on all ISR members;
  consumers only see committed records (high watermark); §3.

**Durability settings**

- "Explain `acks=all` and `min.insync.replicas`." — expects: `acks=all`
  waits for the current ISR; the minimum sets how small the ISR may be;
  RF 3 plus min ISR 2 is standard; §4.
- "Is `acks=all` alone enough to avoid data loss?" — expects: no; the
  ISR can shrink to the leader only, so set `min.insync.replicas` to 2;
  §4.
- "What error do producers see when the ISR is too small?" — expects:
  `NotEnoughReplicas` or `NotEnoughReplicasAfterAppend`; §4.
- "What is unclean leader election?" — expects: electing an out-of-sync
  replica when the ISR is empty, trading data loss for availability; off
  by default; §5.
- "Does Kafka fsync every message? Is it still durable?" — expects: no;
  durability comes from replication across brokers; correlated failures
  are the risk; §7.

**KRaft**

- "What happens when the active controller dies?" — expects: Raft
  election among the remaining controllers; standbys already hold the
  metadata so failover is fast; existing partition leaders keep serving;
  §6.
- "How many controllers do you need?" — expects: 3 or 5; majority rule
  2N+1; §6.
- "How is metadata replication different from partition replication?" —
  expects: metadata uses the Raft quorum on `__cluster_metadata`; data
  uses leader/follower and the ISR; §6.

**Design**

- "Design a Kafka setup so no acknowledged payment event is lost." —
  expects: the checklist in §8, plus idempotent producer, checked send
  results, and zone-spread brokers; §8.
- "How would you survive a full data center loss?" — expects: replication
  inside a cluster does not cover it; use a second cluster and
  cross-cluster replication; §7.

## Code Samples

No dedicated code samples for this page — snippets are inline.
