---
title: "Block, File & Object Storage on AWS: Why EBS, EFS and S3 Exist"
---

# Block, File & Object Storage on AWS: Why EBS, EFS and S3 Exist

AWS has three core storage services because computers store data in
three different ways. Each one fixes a problem the other two cannot.
This page explains what each is, why it exists, and its pros and cons.
Read it before [Storage Options: EBS, EFS, FSx & Data Transfer](storage-options-ebs-efs-fsx.md)
(the comparison table and the data-movement services) and the
[S3 Deep Dive](storage-and-observability.md#s3-deep-dive) (storage
classes, lifecycle, versioning, CLI commands).

!!! note "Version"
    Figures below come from AWS documentation at the time of writing.
    Limits and prices change, so confirm them on the AWS pages before
    quoting numbers.

## 1. "What are block, file and object storage, and why does AWS need all three?"

<svg viewBox="0 0 760 190" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Block, file and object storage compared" style="width:100%;max-width:760px;height:auto;font-family:sans-serif;display:block;margin:0 auto">
<rect x="6" y="6" width="238" height="178" rx="8" fill="#e8f0fe" stroke="#4a6fa5"/>
<text x="125" y="30" text-anchor="middle" font-size="15" font-weight="bold" fill="#1a1a1a">Block: EBS</text>
<text x="125" y="54" text-anchor="middle" font-size="12" fill="#1a1a1a">A raw disk, split into blocks</text>
<text x="125" y="74" text-anchor="middle" font-size="12" fill="#1a1a1a">The OS adds a filesystem</text>
<text x="125" y="94" text-anchor="middle" font-size="12" fill="#1a1a1a">One instance, one AZ</text>
<text x="125" y="124" text-anchor="middle" font-size="12" fill="#1a1a1a">Edit one block in place</text>
<text x="125" y="160" text-anchor="middle" font-size="12" fill="#555">Like a hard drive</text>
<rect x="258" y="6" width="238" height="178" rx="8" fill="#e6f4ea" stroke="#3f8f5a"/>
<text x="377" y="30" text-anchor="middle" font-size="15" font-weight="bold" fill="#1a1a1a">File: EFS</text>
<text x="377" y="54" text-anchor="middle" font-size="12" fill="#1a1a1a">Folders and files, over NFS</text>
<text x="377" y="74" text-anchor="middle" font-size="12" fill="#1a1a1a">Shared by many instances</text>
<text x="377" y="94" text-anchor="middle" font-size="12" fill="#1a1a1a">Spans AZs in a Region</text>
<text x="377" y="124" text-anchor="middle" font-size="12" fill="#1a1a1a">Edit part of a file in place</text>
<text x="377" y="160" text-anchor="middle" font-size="12" fill="#555">Like a shared network drive</text>
<rect x="510" y="6" width="244" height="178" rx="8" fill="#fff4e0" stroke="#b9822f"/>
<text x="632" y="30" text-anchor="middle" font-size="15" font-weight="bold" fill="#1a1a1a">Object: S3</text>
<text x="632" y="54" text-anchor="middle" font-size="12" fill="#1a1a1a">Key + bytes + metadata</text>
<text x="632" y="74" text-anchor="middle" font-size="12" fill="#1a1a1a">Used over an HTTP API</text>
<text x="632" y="94" text-anchor="middle" font-size="12" fill="#1a1a1a">Whole Region, no size limit</text>
<text x="632" y="124" text-anchor="middle" font-size="12" fill="#1a1a1a">Replace the whole object</text>
<text x="632" y="160" text-anchor="middle" font-size="12" fill="#555">Like a giant web-reachable bucket</text>
</svg>

**Answer:** Each type is built for a different way of reading and
changing data.

- **Block storage:** data is split into fixed-size blocks, each with an
  address. A server treats it as a raw disk and puts a filesystem
  (ext4, XFS, NTFS) on top. You can change one block without touching
  the rest. This is what databases and operating systems expect.
- **File storage:** a ready-made filesystem (folders, files,
  permissions, locks) reached over the network. Many servers use the
  same files at the same time.
- **Object storage:** a flat set of objects. Each has a key (its name),
  the data, and metadata. You use it through an HTTP (Hypertext
  Transfer Protocol) API (Application Programming Interface) with
  `PUT` and `GET`. You cannot edit part of an object. You replace all
  of it.
- **Why AWS needs all three:**
    - A server's own disk (Instance Store) is lost when the instance
      stops. A durable disk is needed → **EBS** (Elastic Block Store).
    - A disk attaches to one server. Many servers sharing files need a
      shared filesystem → **EFS** (Elastic File System).
    - Disks and file servers do not scale cheaply to billions of files
      or serve users over the internet → **S3** (Simple Storage
      Service).

## 2. "What is EBS, why does it exist, and what are its trade-offs?"

**Answer:** EBS is a network-attached disk for EC2 (Elastic Compute
Cloud) instances. It exists so data outlives the instance. See
[EC2, AMIs & Launch Templates](../compute/compute-and-scaling.md) for the
instance side.

**What it brings:**

- **Durability:** a volume lives independently of the instance. Stop
  or terminate the instance and the volume (and its data) can remain.
- **Low latency, in-place edits:** it acts like a local disk. Databases
  and boot drives need this.
- **Tunable performance:** pick the volume type for the workload.
    - **gp3** (General Purpose SSD): baseline of 3,000 IOPS (Input/Output
      Operations Per Second) and 125 MiB/s at any size. IOPS and
      throughput can be raised separately from size, up to the limits in
      the AWS docs. The default choice.
    - **io2 Block Express** (Provisioned IOPS SSD): for the most
      demanding databases. AWS documents up to 256,000 IOPS, 4,000 MiB/s,
      and 64 TiB per volume, and it supports Multi-Attach.
    - **st1 / sc1** (HDD, Hard Disk Drive): cheap, high-throughput
      sequential workloads such as logs. They cannot be boot volumes.
- **Snapshots:** point-in-time backups, incremental (only changed
  blocks are saved after the first), stored durably by AWS and
  restorable into a new volume, including in another AZ (Availability
  Zone) or Region. See [Disaster Recovery Strategies](../operations-and-cost/disaster-recovery-strategies.md).
- **Encryption** at rest with KMS (Key Management Service) keys. See
  [KMS, Secrets & Cognito](../security-and-governance/kms-secrets-and-cognito.md).
- **Resize without downtime:** grow a volume or change its type while
  it is in use (Elastic Volumes).

| Pros | Cons |
|---|---|
| Lowest latency of the three. Works as a normal disk | Tied to **one AZ**. An instance in another AZ cannot attach it |
| Predictable, tunable IOPS | Attaches to one instance at a time (Multi-Attach is the narrow exception: io2, same AZ, Nitro instances) |
| Cheap, easy snapshots and restore | You pay for the **provisioned** size, used or not |
| Survives instance stop | Capacity is fixed. You must resize it yourself |

**Use it for:** boot volumes, databases you run yourself on EC2, any
workload that needs a fast disk owned by one server.

## 3. "What is EFS, why does it exist, and what are its trade-offs?"

**Answer:** EFS is a managed shared filesystem. It exists so many
servers can read and write the same files, without you running and
patching your own NFS (Network File System) server.

**What it brings:**

- **Shared access:** thousands of clients mount the same filesystem at
  once, from EC2, ECS (Elastic Container Service), EKS (Elastic
  Kubernetes Service) and Lambda. See
  [Container Orchestration: ECS & EKS](../containers-and-serverless/container-orchestration-ecs-eks.md).
- **Multi-AZ by default:** a regional filesystem is stored across AZs,
  with one mount target per AZ, so it survives an AZ failure.
- **Automatic growth:** it grows and shrinks as you add and remove
  files. Nothing to provision or resize.
- **Throughput modes:** **Elastic** (the default and recommended for
  most workloads, scales with demand), **Provisioned** (set throughput
  independent of data size), and **Bursting** (throughput tied to data
  size, with bursts).
- **Storage classes:** **Standard** for hot files, and **Infrequent
  Access** and **Archive** for cold files, with lifecycle management
  moving files down automatically. Colder classes have first-byte
  latency of tens of milliseconds.
- **POSIX (Portable Operating System Interface) behavior:** normal
  permissions and file locking, so existing Linux software works
  unchanged.

| Pros | Cons |
|---|---|
| Shared by many servers at once | Linux (NFS) only. For Windows shares use FSx for Windows File Server |
| Multi-AZ and highly available out of the box | Higher latency than EBS (network plus NFS overhead) |
| No capacity planning, pay for what is stored | Costs more per GB than EBS and S3 |
| Works with serverless and containers | Not for databases that need disk-like latency |

**Use it for:** shared content (CMS media, home directories), machine
learning data shared across workers, and container or Lambda state
that must persist and be shared.

## 4. "What is S3, why does it exist, and what are its trade-offs?"

**Answer:** S3 is object storage that scales without limit and is
reached over HTTP. It exists because disks and file servers cannot
hold billions of files cheaply, or serve them to the whole internet.

**What it brings:**

- **Extreme durability:** designed for 99.999999999% (11 nines)
  durability. Standard stores data across at least three AZs.
- **No capacity planning:** unlimited objects, pay for what is stored.
- **Strong read-after-write consistency:** after a successful write, a
  read returns the new data.
- **Storage classes and lifecycle rules** move data to cheaper tiers
  over time. Details in the [S3 Deep Dive](storage-and-observability.md#s3-deep-dive).
- **Built-in features:** versioning, replication, Object Lock,
  presigned URLs (temporary access links), and encryption.
- **A platform:** static website hosting, backups, logs, data lakes,
  and the source for [CloudFront](../networking/cloudfront-cdn.md).

| Pros | Cons |
|---|---|
| Cheapest per GB of the three | **Not a filesystem.** No in-place edit or append. "Rename" is copy plus delete |
| Practically unlimited, highly durable | Higher latency per request than EBS or EFS. Best for larger objects |
| Reachable from anywhere over HTTP | Must be accessed through an SDK/API, so most apps need code changes |
| Rich features: versioning, lifecycle, replication | Request and data-transfer charges can surprise you. Public buckets are a common security mistake |

**Use it for:** backups, media, logs, data lakes, static websites, and
artifacts that many systems read.

- **Newer option:** AWS announced Amazon S3 Files in April 2026,
  built on EFS, which lets compute mount an S3 bucket as a file system.
  It narrows the "S3 is not a filesystem" gap for some workloads. It is
  new, so check the AWS docs for limits before relying on it.

## 5. "Given a requirement, how do I pick EBS, EFS or S3?"

**Answer:** Ask how the data is accessed, then who shares it.

| Requirement | Pick |
|---|---|
| Boot disk, or a database on one EC2 instance | EBS |
| Many Linux servers share the same files | EFS |
| Backups, images, logs, a data lake, static site | S3 |
| Data must survive the whole AZ failing | EFS or S3 (EBS needs snapshots) |
| Cheapest storage for large, rarely-changed data | S3 |
| Need to edit part of a file in place | EBS or EFS (not S3) |
| Serverless function needs a shared, persistent directory | EFS |

- **Cost order (cheapest first), roughly:** S3, then EBS, then EFS. Check
  current prices, and note EBS bills provisioned size.
- **Common mistake:** using S3 like a disk (for example, constant
  small edits). It works, but it is slow and costly per request.
- **Common mistake:** running a shared directory on EBS. EBS cannot be
  shared across instances, so use EFS.

## 6. Interview Questions You're Likely to Get Asked

**Fundamentals**

- "Block, file and object storage, what is the difference?" — expects
  the access-model answer in §1.
- "Why is Instance Store not enough?" — expects data loss on stop, the
  reason EBS exists (§1, §2; see the danger note in
  [Storage Options](storage-options-ebs-efs-fsx.md)).

**EBS**

- "Can I attach one EBS volume to two instances in different AZs?" —
  expects no: AZ-bound. Use a snapshot to restore in another AZ (§2).
- "gp3 or io2?" — expects gp3 by default, io2 for the most demanding
  databases (§2).

**EFS and S3**

- "Many web servers need the same uploads directory. What do you use?"
  — expects EFS (or S3 via the SDK if the app can use it) (§3, §4).
- "Why can't I append to an S3 object?" — expects objects are replaced
  whole, so S3 is not a filesystem (§4).

**Design**

- "Pick storage for a self-hosted database, its backups, and a shared
  media folder." — expects EBS, S3, and EFS or S3 respectively (§5).

## Code Samples

No dedicated code samples for this page. For S3 CLI commands (create a
bucket, versioning, lifecycle, presigned URLs), see
[S3 Deep Dive](storage-and-observability.md#s3-deep-dive).
