---
title: "Kafka Connect and Schema Registry"
---

# Kafka Connect and Schema Registry

**Kafka Connect** is a ready-made runtime for moving data between
Kafka and other systems (databases, search indexes, object storage)
without writing producer or consumer code. **Schema Registry** is a
separate service that stores the shape ("schema") of every message so
producers and consumers can change that shape safely over time. This page
covers both because they are almost always used together: Connect moves
the data, Schema Registry keeps its format under control.

Builds on [Kafka Architecture and the Log](kafka-architecture-and-the-log.md),
[Producers in Depth](producers-in-depth.md),
[Consumers and Consumer Groups](consumers-and-consumer-groups.md) and
[Delivery Semantics and Transactions](delivery-semantics-and-transactions.md).

!!! note "Version"
    Written for Apache Kafka 4.4 (KRaft only, no ZooKeeper). Kafka
    Connect ships with Apache Kafka. Schema Registry does **not**: it is
    part of Confluent Platform (the Schema Registry details here follow
    the Confluent Platform 8.4 docs), and other compatible registries
    exist. Connectors and Debezium are separate projects with their own
    release cycles.

## 1. What Kafka Connect Is

**"Why use Kafka Connect instead of writing your own consumer that writes to a database?"**

**Answer:**

- Connect is a framework that streams data between Kafka and other
  systems, scalably and reliably. You configure a connector instead of
  writing code.
- A **source** connector reads from an external system and writes into
  Kafka topics. A **sink** connector reads from Kafka topics and writes
  to an external system.
- The framework solves the boring hard parts once:
    - offset tracking (where did I stop?)
    - splitting work across processes
    - retries, restarts and failure handling
    - data format conversion
- A hand-written consumer has to re-solve all of those. A connector
  usually does not need a line of Java.
- Trade-off: you depend on the connector plugin's quality and limits. For
  unusual logic, a custom consumer or [Kafka Streams](kafka-streams.md)
  is more flexible.

## 2. Workers, Connectors and Tasks

**"What are the moving parts inside a Connect cluster?"**

**Answer:**

- Three words to keep apart:
    - **Worker** = a JVM (Java Virtual Machine) process that runs the Connect runtime.
    - **Connector** = the configured job ("copy table `orders` to topic `orders`"). It only decides how to split the work.
    - **Task** = the thing that actually copies data. A connector creates
      one or more tasks, and the workers run them.
- `tasks.max` is the upper limit on tasks for a connector. A connector may
  create fewer (a single-table source has nothing to split).
- Why tasks exist: parallelism and failure isolation. Tasks are spread over
  the workers, and a failed task can restart without touching others.
- Sink tasks are consumers underneath. A sink connector's tasks form a
  normal consumer group, so the rules from
  [Consumers and Consumer Groups](consumers-and-consumer-groups.md) apply:
  you never get more useful sink tasks than topic partitions.
- Plugins (connector jars) are loaded from the directories listed in the
  worker setting `plugin.path`.

A minimal connector config (sent as JSON to the REST API, see
[§5](#5-the-rest-api)):

```json
{
  "name": "orders-sink",
  "connector.class": "<fully qualified class of your sink plugin>",
  "tasks.max": "4",
  "topics": "orders"
}
```

- `name`, `connector.class` and `tasks.max` are common to all connectors.
- Sink connectors pick input with `topics` (a list) or `topics.regex`.
- Everything else (connection URL, table names) is defined by the specific plugin.

## 3. Standalone vs Distributed Mode

**"When would you run Connect in standalone mode, and when distributed?"**

**Answer:**

- **Standalone**: one process, started with `bin/connect-standalone.sh`.
    - Source offsets are stored in a local file (`offset.storage.file.filename`).
    - No fault tolerance: if the process or machine dies, the work stops.
    - Fine for local development, tests, or a one-off job.
- **Distributed**: many workers form one cluster, started with
  `bin/connect-distributed.sh`. This is the production mode.
    - All workers that share the same worker `group.id` belong to one
      Connect cluster.
    - If a worker dies, its connectors and tasks are moved to the others.
    - Connectors are managed through the REST (Representational State
      Transfer) API, not command-line arguments.
- Why distributed needs no external database: Connect keeps its own state
  **in Kafka topics**, which is the same trick Kafka uses everywhere
  (see [Kafka Architecture and the Log](kafka-architecture-and-the-log.md)).

| Internal topic (setting) | What it stores | Notes |
|---|---|---|
| `config.storage.topic` | Connector and task configurations | Single partition, compacted |
| `offset.storage.topic` | Source connector offsets | Where each source task stopped reading |
| `status.storage.topic` | Connector and task status | Running, failed, paused |

- A worker also needs `bootstrap.servers`, `group.id`, and the default
  `key.converter` and `value.converter` (next section).
- Operational note: size and replicate these topics like real data. Losing
  them loses the cluster's configuration and source positions.
  Sink offsets are not here, they live in `__consumer_offsets` like any
  consumer group.

## 4. Converters and Single Message Transforms

**"What is a converter, and how is it different from an SMT?"**

**Answer:**

- Connect has its own internal data model. Two different hooks sit on
  either side of it:
    - **Converter** = translates between Connect's internal form and the
      **bytes stored in Kafka** (JSON, Avro, Protobuf, JSON Schema).
    - **SMT (Single Message Transform)** = changes one record's content
      while it passes through (rename a field, drop a field, route to
      another topic).
- Converters are set per worker (`key.converter`, `value.converter`) and
  can be overridden per connector. This is where Schema Registry plugs
  in: an Avro, Protobuf or JSON Schema converter stores schemas in the
  registry ([§9](#9-why-schemas-what-goes-wrong-without-them)).
- Why a separate converter layer: the connector plugin does not care how
  bytes look in Kafka, and you can switch format without changing the
  connector.
- SMTs are configured as an ordered list of aliases:

```properties
transforms=mask,route
transforms.mask.type=org.apache.kafka.connect.transforms.MaskField$Value
transforms.mask.fields=card_number
transforms.route.type=org.apache.kafka.connect.transforms.RegexRouter
transforms.route.regex=(.*)
transforms.route.replacement=prod-$1
```

- Built-in SMTs include `Cast`, `ExtractField`, `Filter`, `Flatten`,
  `HoistField`, `InsertField`, `MaskField`, `RegexRouter`, `ReplaceField`,
  `TimestampConverter`, `TimestampRouter`, `ValueToKey`, `DropHeaders`,
  `InsertHeader` and `HeaderFrom`.
- **Predicates** (`TopicNameMatches`, `HasHeaderKey`, `RecordIsTombstone`)
  make a transform apply only to some records.
- Rule of thumb: SMTs are for small per-record edits. Joins,
  aggregations and anything stateful belong in
  [Kafka Streams](kafka-streams.md), not in a chain of SMTs.

## 5. The REST API

**"How do you create, check and restart a connector?"**

**Answer:**

- The worker exposes a REST API (default port `8083`). All workers in a
  cluster serve it, and a change sent to any worker applies cluster-wide.
- Common calls:

| Call | Purpose |
|---|---|
| `GET /connectors` | List connectors |
| `POST /connectors` | Create a connector (JSON body with `name` and `config`) |
| `GET /connectors/{name}/status` | State of the connector and each task |
| `GET` / `PUT /connectors/{name}/config` | Read, or create-or-update, the config |
| `PUT /connectors/{name}/pause` (or `resume`, `stop`) | Control a running connector |
| `POST /connectors/{name}/restart?includeTasks=true&onlyFailed=true` | Restart failed pieces only |
| `DELETE /connectors/{name}` | Remove a connector |
| `GET /connector-plugins` | Which plugins are installed on this worker |
| `GET` / `PATCH` / `DELETE /connectors/{name}/offsets` | Inspect or change offsets (connector must be stopped) |

```bash
curl -s -X PUT http://connect.example.com:8083/connectors/orders-sink/config \
  -H 'Content-Type: application/json' \
  -d '{"connector.class":"<plugin class>","tasks.max":"4","topics":"orders"}'

curl -s http://connect.example.com:8083/connectors/orders-sink/status
```

- `PUT .../config` is idempotent (create or update), so it is the better
  call for automation and GitOps style deployments.
- The offsets endpoints let you rewind a source or sink position without
  deleting the connector. The connector must be **stopped** first.
- Debugging tip: a connector can be `RUNNING` while one of its tasks is
  `FAILED`. Always read the task status, not just the connector status.

## 6. Error Handling and the Dead Letter Queue

**"A bad record keeps crashing your sink connector. What are your options?"**

**Answer:**

- Defaults are strict: `errors.tolerance=none`, `errors.retry.timeout=0`,
  `errors.log.enable=false`. The first bad record fails the task.
- Strict is right when a bad record means a bug you must see. It is wrong
  when one poison message blocks millions of good ones.
- The tolerant setup sends bad records to a **dead letter queue (DLQ)**:
  a normal Kafka topic that holds records the connector could not process.

```properties
errors.tolerance=all
errors.log.enable=true
errors.deadletterqueue.topic.name=orders-sink-dlq
errors.deadletterqueue.context.headers.enable=true
```

- With `errors.deadletterqueue.context.headers.enable=true`, the DLQ record
  carries headers describing why it failed (which stage, which exception).
- DLQ support is documented for **sink** connectors. A source connector has
  no "bad Kafka record" to park, so do not expect the same feature there.
- Failures covered are in the conversion and transform stages (and
  record-level errors the connector reports). A broken downstream system
  (database down) is a different problem: the task fails or retries and
  the sink stops making progress.
- `errors.tolerance=all` without monitoring the DLQ just hides data loss.
  Alert on DLQ topic growth and have a replay plan.
- Poison messages in plain consumers have the same shape, see
  [Consumers and Consumer Groups](consumers-and-consumer-groups.md).

## 7. Exactly-Once in Connect

**"Can Kafka Connect give exactly-once delivery?"**

**Answer:**

- Short answer: sometimes, and it depends on the connector.
- **Sink connectors**: Connect consumers can read with
  `isolation.level=read_committed`, so they skip aborted transactional
  records. Writing to the external system still has to be idempotent
  (for example an upsert by primary key), because the external system is
  outside Kafka's transaction. See
  [Delivery Semantics and Transactions](delivery-semantics-and-transactions.md).
- **Source connectors**: supported since Kafka 3.3.0, in distributed mode
  only, with the worker setting `exactly.once.source.support`.
    - New cluster: set it to `enabled`.
    - Existing cluster: two rolling upgrades, first `preparing`, then `enabled`.
    - The connector itself must also support it. Many do not.
- Same limit as everywhere: exactly-once is a Kafka-to-Kafka property.
  Anything reaching a database or an HTTP service needs idempotent writes.
  See [Messaging: Kafka, Redis and AWS](../messaging-kafka-redis-and-aws.md)
  for duplicate handling in consumers.

## 8. Change Data Capture with Debezium

**"How do you get database changes into Kafka without dual writes?"**

**Answer:**

- **Change Data Capture (CDC)** turns each row-level change (insert,
  update, delete) in a database into an event in a stream.
- **Debezium** is a separate open-source project: a set of distributed
  services that capture row-level changes from databases into change event
  streams. Its connectors run inside Kafka Connect as source connectors.
- In general, CDC reads the database's own transaction log, not the tables,
  so it adds little load and sees deletes and every intermediate update.
- Why it matters: the **dual write** problem. Writing to the database and
  then to Kafka in application code can leave them disagreeing if one
  write fails. With CDC (often combined with the outbox pattern) the
  database commit is the single source of truth, and Kafka follows it.
- Typical shape: one topic per table, a key made from the row's primary
  key, and a value that carries the row before and after the change.
  Check the Debezium docs for the exact envelope of your connector.
- Pair it with a **compacted** topic and tombstones for delete, see
  [Storage Internals and Retention](storage-internals-and-retention.md).
- Cross-cluster copying is a different tool: **MirrorMaker 2** is Kafka's
  cross-cluster replication tool, itself built on Connect.

## 9. Why Schemas: What Goes Wrong Without Them

**"Why not just send JSON and be flexible?"**

**Answer:**

- Kafka stores **bytes**. The broker neither knows nor checks what is in
  a message. See [Kafka Architecture and the Log](kafka-architecture-and-the-log.md).
- Producers and consumers are deployed independently, often by different
  teams, so the shape of a message is a contract between them.
- Without a checked contract:
    - a producer renames `total` to `amount` and a downstream job silently
      reads `null`
    - a field changes from int to string and consumers crash on old and
      new records mixed in one topic
    - nobody knows which fields are safe to remove
- A **schema** describes the fields and types of a message (Avro,
  Protobuf and JSON Schema are the usual formats). **Schema Registry**
  stores schemas and enforces rules when a producer tries to change them.
- Binary formats (Avro, Protobuf) also make messages smaller, because
  field names are not repeated in every record.
- Cost: an extra service to run and secure, and a producer cannot publish
  until the registry is reachable (schemas are cached after first use).

## 10. Subjects and the Wire Format

**"How does a consumer know which schema a message used?"**

**Answer:**

- The registry keeps schemas in **subjects**. A subject is a named
  history of one schema as it evolves.
- Each registered schema gets a numeric **schema id**. A change under the
  same subject gets a new id and a new version number.
- The serializer registers (or looks up) the schema, then writes the id
  **into the message**. The message does not carry the full schema.
- Wire format (per the Confluent docs):

| Bytes | Content |
|---|---|
| 0 | Magic byte, value `0` |
| 1 to 4 | Schema id, 4 bytes, big-endian |
| 5 onward | The serialized payload |

- On read, the deserializer takes the id from bytes 1 to 4, fetches that
  schema from the registry (and caches it), then decodes the payload.
- Why an id and not the full schema: a 5-byte overhead per message
  instead of repeating a schema in every record.
- **Subject naming strategy** decides which subject a message belongs to:
    - `TopicNameStrategy` (default): `<topic>-key` and `<topic>-value`. One schema history per topic.
    - `RecordNameStrategy`: subject = the record's type name. Lets one topic hold several event types.
    - `TopicRecordNameStrategy`: topic name plus record name.
- Pick `RecordNameStrategy` or `TopicRecordNameStrategy` when you want
  several event types in one topic to keep their relative order (for
  example `OrderCreated` and `OrderShipped` for the same key).

```java
Properties props = new Properties();
props.put("bootstrap.servers", "kafka.example.com:9092");
props.put("key.serializer", "org.apache.kafka.common.serialization.StringSerializer");
props.put("value.serializer", "io.confluent.kafka.serializers.KafkaAvroSerializer");
props.put("schema.registry.url", "http://registry.example.com:8081");
KafkaProducer<String, GenericRecord> producer = new KafkaProducer<>(props);
```

## 11. Compatibility Modes and Upgrade Order

**"A team wants to add a field to an event. Who must upgrade first?"**

**Answer:**

- Core idea: the compatibility mode decides **who may upgrade first**.
  Pick it based on which side you control.
- The registry checks each new schema against earlier versions of the
  same subject, and rejects the registration if it breaks the rule.
- The default is `BACKWARD`, and it is **non-transitive**: checked only
  against the latest version.

| Mode | Guarantee | Upgrade first |
|---|---|---|
| `BACKWARD` (default) | Consumers on the new schema can read data written with the previous version | Consumers |
| `BACKWARD_TRANSITIVE` | Same, against **all** earlier versions | Consumers |
| `FORWARD` | Data written with the new schema can be read by consumers on the previous version | Producers |
| `FORWARD_TRANSITIVE` | Same, against all earlier versions | Producers |
| `FULL` | Both of the above, against the previous version | Any order |
| `FULL_TRANSITIVE` | Both, against all earlier versions | Any order |
| `NONE` | No checks | You are on your own |

- Why `BACKWARD` is the default: a consumer that can **replay old data**
  from the start of a topic must handle every old record. Consumers go
  first so they never meet a record they cannot read.
- Why transitive matters: with non-transitive modes, version 3 only has
  to be compatible with version 2. A consumer replaying version 1 data may
  still break. If you retain data for a long time and replay it, use a
  `_TRANSITIVE` mode.
- Use `FORWARD` when you cannot upgrade consumers first (many unknown
  consumers) but control the producer.
- Kafka Streams apps (see [Kafka Streams](kafka-streams.md)) support only
  `BACKWARD*` and `FULL*` modes, and the Streams app should be upgraded
  **before** its upstream producers.
- Compatibility is set per subject (`PUT /config/{subject}`) or globally
  (`PUT /config`):

```bash
curl -X PUT -H "Content-Type: application/vnd.schemaregistry.v1+json" \
  --data '{"compatibility":"FULL_TRANSITIVE"}' \
  http://registry.example.com:8081/config/orders-value
```

- `NONE` is a last resort for development or a planned breaking change.
  The safer breaking-change pattern is a **new topic** (or new subject)
  with a migration period, not turning checks off.

## 12. Schema Evolution Rules

**"Which changes to an Avro schema are safe?"**

**Answer:**

- The recurring rule: a field **with a default value** can be added or
  removed safely, because the reader can fill in the gap. A field
  **without** a default cannot.
- General rules (Avro style; Protobuf and JSON Schema have their own, check
  the registry docs for exact behavior):

| Change | `BACKWARD` | `FORWARD` | `FULL` |
|---|---|---|---|
| Add a field **with** a default | Allowed | Allowed | Allowed |
| Add a field **without** a default | Rejected | Allowed | Rejected |
| Delete a field **with** a default | Allowed | Allowed | Allowed |
| Delete a field **without** a default | Allowed | Rejected | Rejected |
| Rename a field | Rejected (unless an alias is defined) | Rejected | Rejected |
| Change a field's type | Rejected (except safe promotions, e.g. int to long) | Rejected | Rejected |

- Reading the table:
    - **Add without default, BACKWARD**: new consumers read old records that lack the field, with no value to fill in, so it fails.
    - **Delete without default, FORWARD**: old consumers expect that field, and new records no longer have it.
- Practical habits:
    - give every new field a default (`null` via a union, or a real value)
    - never reuse or rename a field. Add a new one, migrate, then remove the old one in a later release
    - treat enum changes carefully, since adding a symbol can break readers
- The registry only checks **structure**. It cannot tell that `amount`
  changed from dollars to cents. Meaning changes need a new field or
  topic, and a human review.
- Related: contract and versioning ideas for synchronous APIs are in
  [API Management and Versioning](../api-management-and-versioning.md).

## 13. Interview Questions You're Likely to Get Asked

**Kafka Connect**

- "What is the difference between a connector, a task and a worker?" —
  expects connector = the job definition, task = the unit doing the copying, worker = the process hosting tasks, [§2](#2-workers-connectors-and-tasks).
- "Standalone vs distributed Connect?" — expects single process with file offsets vs a fault-tolerant cluster that stores state in three internal Kafka topics, [§3](#3-standalone-vs-distributed-mode).
- "Converter vs SMT?" — expects converter = bytes format at the Kafka boundary, SMT = per-record edit, [§4](#4-converters-and-single-message-transforms).
- "A sink connector stops on one bad record. What do you do?" — expects `errors.tolerance=all` plus a DLQ topic, with monitoring so data is not silently lost, [§6](#6-error-handling-and-the-dead-letter-queue).
- "Is a Connect pipeline exactly-once?" — expects sink: read_committed plus an idempotent write; source: only with `exactly.once.source.support` and a supporting connector, [§7](#7-exactly-once-in-connect).

**CDC and data movement**

- "How do you avoid the dual-write problem?" — expects CDC from the transaction log (Debezium) or the outbox pattern, [§8](#8-change-data-capture-with-debezium).

**Schema Registry**

- "What is in the first bytes of an Avro message from the Confluent serializer?" — expects magic byte 0 plus a 4-byte schema id, [§10](#10-subjects-and-the-wire-format).
- "What does `BACKWARD` compatibility mean, and who upgrades first?" — expects new-schema consumers can read old data, so consumers upgrade first, [§11](#11-compatibility-modes-and-upgrade-order).
- "Why would you choose a `_TRANSITIVE` mode?" — expects replaying old data requires compatibility with every earlier version, not just the last, [§11](#11-compatibility-modes-and-upgrade-order).
- "Which schema changes are safe?" — expects add or remove fields only with defaults; renames and type changes break, [§12](#12-schema-evolution-rules).
- "How do you make a truly breaking change?" — expects a new topic or subject plus a migration period, not `NONE`, [§11](#11-compatibility-modes-and-upgrade-order).

## Code Samples

No dedicated code samples for this page — snippets are inline.
