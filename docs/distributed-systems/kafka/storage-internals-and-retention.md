---
title: "Kafka Storage Internals and Retention"
---

# Kafka Storage Internals and Retention

Kafka stores every partition as plain **files on a disk**: a folder of
log files, each holding records in write order. Kafka's speed and its
retention rules both come from that simple layout and from letting the
operating system do the heavy lifting (caching and copying).

- Page 2 of 3. Read first:
  [Kafka Architecture and the Log](kafka-architecture-and-the-log.md).
  Next:
  [Replication and Durability](replication-and-durability.md).

!!! note "Version"
    Written for Apache Kafka 4.4 (KRaft only, no ZooKeeper). Defaults
    below are the 4.4 documentation defaults unless stated otherwise.

## 1. "What does a partition look like on disk?"

**Answer:**

- A partition is a **directory** (for example `orders-0/`) on a broker's
  disk. Inside are **segment** files.
- Why segments and not one huge file? You cannot delete the front of a
  giant file cheaply. With segments, deleting old data means deleting
  whole old files.
- Each segment is a group of files that share a name: the **offset of
  its first record**, padded to 20 digits.

```text
orders-0/
  00000000000000000000.log          <- records 0 .. 4,999
  00000000000000000000.index        <- offset -> file position
  00000000000000000000.timeindex    <- timestamp -> offset
  00000000000000005000.log          <- records 5,000 .. 9,999
  00000000000000005000.index
  00000000000000005000.timeindex
  00000000000000005000.snapshot     <- producer state (for dedup)
  leader-epoch-checkpoint           <- leader history (see replication page)
```

- Only the **last** segment, the **active segment**, is written to.
  Older segments are never changed (except by compaction, §6).
- The active segment is closed and a new one starts (**rolls**) when
  either limit is hit:
    - `segment.bytes`: default 1 GiB (Gibibyte).
    - `segment.ms`: default 7 days.
- The `.log` file holds the record batches. The other files are helpers:
    - `.index`: maps an offset to a byte position in the `.log`.
    - `.timeindex`: maps a timestamp to an offset.
    - `.snapshot`: producer state used for idempotent writes (see
      [Producers in Depth](producers-in-depth.md), covered later).
    - `leader-epoch-checkpoint`: records of which leader wrote which
      range, used after failovers (see
      [Replication and Durability §2](replication-and-durability.md#2-leaders-followers-and-the-isr)).
- Segment size is a trade-off:
    - Small segments: retention is more precise, but many open files.
    - Huge segments: fewer files, but old data lingers until the whole
      segment is eligible for deletion (§5).

## 2. "Why is Kafka fast: the page cache and zero-copy?"

**Answer:**

- The core idea: **Kafka does not manage its own cache. It writes to
  files and lets the operating system's page cache hold hot data.**
- The **page cache** is spare RAM (Random Access Memory) that the OS
  uses to keep recently used file data. Reads from it never touch disk.
- Writes:
    - A produce request is appended to the segment file. That write goes
      into the **page cache** first; the OS flushes it to disk later.
    - Kafka does not call `fsync` on each message by default. Safety
      comes from **replication** (copies on other brokers), not from
      forcing every write to disk. See
      [Replication and Durability §7](replication-and-durability.md#7-what-does-durable-really-mean-in-kafka).
- Reads:
    - A consumer that is keeping up reads the newest data, which is
      almost always still in the page cache. No disk read happens.
    - Because the cache belongs to the OS, it survives a Kafka process
      restart. A restarted broker starts "warm".
    - This is also why Kafka brokers should not run with a huge Java
      heap: leave RAM free for the page cache.
- Sequential I/O (Input/Output) is the second reason. Appending and
  reading forward is far faster than random access, even on spinning
  disks, and the OS prefetches ahead for sequential reads.
- **Zero-copy** is the third:
    - Normal "read file, send to network" copies data several times:
      disk to kernel buffer, kernel to application, application to
      socket buffer, socket buffer to the network card (NIC, Network
      Interface Card).
    - On Linux, the `sendfile` system call moves data from the page
      cache directly to the NIC without passing through the Kafka
      process. Kafka uses it for consumer fetches.
    - Less CPU (Central Processing Unit) work and fewer copies means
      more throughput.
- **Why TLS (Transport Layer Security) breaks zero-copy:**
    - With SSL/TLS enabled, data must be **encrypted** before it leaves.
      Encryption happens in the application (the JVM, Java Virtual
      Machine), so the bytes have to be copied into user space first.
    - `sendfile` cannot be used then. Expect higher CPU use and lower
      throughput on encrypted listeners. Plan capacity accordingly; do
      not skip encryption just to keep zero-copy.

```text
Without zero-copy:  disk -> page cache -> Kafka process -> socket buffer -> NIC
With sendfile:      disk -> page cache ----------------------------------> NIC
With TLS:           page cache -> Kafka process (encrypt) -> socket -> NIC
```

## 3. "How do batching and compression work?"

**Answer:**

- Kafka moves **batches**, not single records. The producer groups
  records headed for the same partition into one **record batch**, and
  that batch is what is sent, written to the log, replicated and
  fetched.
- Why batch:
    - One network request and one disk write for many records.
    - Better compression, because more data is compressed together.
- Producer settings that shape batches (4.4 defaults):
    - `linger.ms` = 5: wait up to 5 ms for more records before sending.
    - `batch.size` = 16384 bytes: upper size of a batch per partition.
    - Details are in [Producers in Depth](producers-in-depth.md).
- **Compression is per batch**, not per record. Choices: `gzip`,
  `snappy`, `lz4`, `zstd`.
    - The producer's `compression.type` defaults to `none`.
    - The broker and topic `compression.type` default to `producer`,
      which means "keep whatever the producer used".
- The batch **stays compressed** on the broker's disk, in replication
  and on the wire to consumers. The consumer decompresses it. The broker
  only decompresses to validate a batch when it must.
    - Result: compression saves network, disk and page cache space all
      at once.
    - Setting a different broker-side codec than the producer's forces
      the broker to recompress. That costs CPU, so avoid it unless
      needed.
- Simple guidance:
    - Text and JSON (JavaScript Object Notation) records compress very
      well; turn on `zstd` or `lz4` in the producer.
    - Already compressed payloads (images, encrypted data) gain little.

```java
props.put("compression.type", "zstd");
props.put("linger.ms", "20");       // more batching, a bit more latency
props.put("batch.size", "65536");
```

## 4. "How does Kafka find a record by offset without scanning the log?"

**Answer:**

- Kafka uses a **sparse index**: an index with an entry only every so
  many bytes, not for every record.
- `index.interval.bytes` (default 4096) sets the spacing: roughly one
  index entry per 4 KiB of log data.
- To read offset `N`:
    - Pick the segment: segment file names are sorted offsets, so a
      binary search finds the last segment whose name is less than or
      equal to `N`.
    - Binary search that segment's `.index` for the nearest entry at or
      below `N`. It gives a byte position in the `.log`.
    - Scan forward from that position until offset `N`. It is at most
      about 4 KiB of data to read, which sits in the page cache.
- Why sparse and not one entry per record:
    - The index stays tiny, so it can be memory-mapped and cached.
    - Cost is a short forward scan, which is cheap for sequential data.
- `segment.index.bytes` (default 10485760) limits the index file size.
- The `.timeindex` works the same way for timestamps. Reading "from 10:00
  yesterday" looks up an offset from the time index, then reads from
  there. This powers offset reset by time:

```bash
kafka-consumer-groups.sh --bootstrap-server localhost:9092 \
  --group billing --topic orders --reset-offsets --to-datetime 2026-12-01T10:00:00.000 --execute
```

- `--reset-offsets` without `--execute` is only a dry run. The group
  must have no active consumers when you reset.

## 5. "Retention: how old data is deleted"

**Answer:**

- A topic's `cleanup.policy` decides how the log is trimmed. The default
  is `delete`: old data goes away by age or size. The other policy is
  `compact` (§6).
- Settings for `delete` (4.4 defaults):
    - `retention.ms` = 604800000 (7 days). Broker-level default from
      `log.retention.hours` = 168.
    - `retention.bytes` = -1: no size limit per partition.
    - Both can apply: whichever is reached first makes a segment
      eligible.
- **Retention works per segment, not per record.**
    - A segment is deleted only when it is closed (no longer active) and
      the **largest timestamp** in it is older than `retention.ms`.
    - Consequence: records can live longer than `retention.ms`. If a
      segment is still the active one, nothing in it is deleted, even if
      its first records are very old.
    - If a low-traffic topic keeps a huge active segment, set `segment.ms`
      smaller so the segment rolls and old data can go.
- Offsets are not renumbered after deletion. The first available offset
  just moves forward (the **log start offset**). A consumer asking for
  an offset that is already gone gets an out-of-range error and falls
  back to its `auto.offset.reset` policy (default `latest`).
- Retention is not a backup. Consumers that are down longer than
  retention lose records. Choose retention longer than your longest
  expected consumer outage.

```bash
kafka-configs.sh --bootstrap-server localhost:9092 --alter \
  --entity-type topics --entity-name orders \
  --add-config retention.ms=259200000,segment.ms=86400000
```

## 6. "What is log compaction, and what is a tombstone?"

**Answer:**

- **Log compaction** keeps **at least the latest value for every key**
  and removes older values of the same key. Set with
  `cleanup.policy=compact`.
- Think of the topic as a changing table: the full history is not
  needed, only the current row for each key. Examples: current user
  profile, current price per product, a Kafka Streams state changelog,
  Kafka Connect's own config topic.

```text
before:  [k1=A] [k2=B] [k1=C] [k3=D] [k2=null] [k1=E]
after:           [k3=D]  [k2=null*]        [k1=E]      (* removed later)
```

- Rules that matter:
    - **Order is kept.** Surviving records stay in their original order.
    - **Offsets never change.** A surviving record keeps its original
      offset, so offsets can have gaps.
    - The **active segment is never compacted**; only closed segments
      are cleaned.
    - Compaction runs in the background (the **log cleaner**) and does
      not block reads. Consumers near the head of the log still see
      every record, including those that will later be removed.
    - Compaction is not immediate. Old values stay until the cleaner
      reaches them.
- **Tombstone:** a record with a key and a **null value**. It means
  "delete this key".
    - Compaction removes older values for the key, and keeps the
      tombstone for `delete.retention.ms` (default 86400000, 1 day) so
      slow consumers can still see the delete.
    - After that time, the tombstone itself is removed.
    - Consumers must treat a null value as a delete.
- Tuning knobs:
    - `min.cleanable.dirty.ratio` = 0.5: the cleaner starts on a log when
      about half of it is "dirty" (not yet cleaned).
    - `min.compaction.lag.ms` = 0: minimum time a record must wait before
      it can be compacted. Raise it if consumers need to see recent
      history.
    - `max.compaction.lag.ms` defaults to a very large value (effectively
      no upper bound).
- Compaction does not replace the retention policy. A topic can use both
  with `cleanup.policy=compact,delete`.
- Compaction needs **keys**. A record without a key cannot be compacted
  in a compact topic.

```bash
kafka-topics.sh --bootstrap-server localhost:9092 --create --topic user-profiles \
  --partitions 6 --replication-factor 3 \
  --config cleanup.policy=compact --config delete.retention.ms=86400000
```

- Compare with Kafka Streams' `KTable` (a table view of a changelog),
  covered later in [Kafka Streams](kafka-streams.md).

## 7. "Tiered storage: keeping old data somewhere cheaper"

**Answer:**

- **Tiered storage** (KIP-405) lets a broker keep only recent segments
  on **local disks** and move older segments to **remote storage**, such
  as object storage like Amazon S3 (Simple Storage Service).
- Why: disks on brokers are expensive and tie storage to compute. If you
  want weeks or months of retention, you would have to add brokers just
  for disk space. With tiers, you scale storage separately.
- How to enable:
    - Broker: `remote.log.storage.system.enable=true` (default `false`).
    - Per topic: `remote.storage.enable=true` (default `false`).
    - Local retention is set with `local.retention.ms` and
      `local.retention.bytes`. Their default of -2 means "use the normal
      `retention.*` settings".
- **Kafka itself ships no remote storage implementation.** You plug in a
  `RemoteStorageManager` plugin for your storage (from a vendor or open
  source). Check the docs for the support status in your version.
- Limits to know:
    - **Compacted topics are not supported** with tiered storage.
    - Reading old data from remote storage is slower than local disks.
      Consumers near the head of the log are not affected; consumers
      doing a big replay are.
- Tiered storage reduces the cost of long retention, but it does not
  change the log model. Offsets, ordering and replication work the same.

## 8. Interview Questions You're Likely to Get Asked

**On-disk layout**

- "How does Kafka store data?" — expects: a directory per partition,
  segment files named by first offset, with offset and time indexes;
  appends only to the active segment; §1.
- "How does it find offset N quickly?" — expects: binary search of
  segment names, then the sparse index, then a short forward scan;
  §4.

**Performance**

- "Why is Kafka fast even though it writes to disk?" — expects:
  sequential I/O, OS page cache, batching, compression, zero-copy
  `sendfile`; §2, §3.
- "What is zero-copy, and when does it stop working?" — expects: data
  goes page cache to NIC without passing through the app; lost with TLS
  because encryption needs the data in user space; §2.
- "Where is compression applied and where is it undone?" — expects:
  per batch in the producer, stays compressed on broker and wire,
  decompressed by the consumer; §3.

**Retention and compaction**

- "How does retention work? Why do records sometimes outlive
  `retention.ms`?" — expects: whole segments only, closed segments, age
  by the segment's largest timestamp; the active segment is never
  deleted; §5.
- "What is log compaction? When would you use it?" — expects: keeps the
  latest value per key; for changelogs and current-state topics;
  offsets unchanged, order kept; §6.
- "How do you delete a key in a compacted topic?" — expects: send a
  record with that key and a null value (tombstone); removed after
  `delete.retention.ms`; §6.
- "How would you keep a year of data without buying huge disks?" —
  expects: tiered storage with a remote storage plugin; not for
  compacted topics; §7.

## Code Samples

No dedicated code samples for this page — snippets are inline.
