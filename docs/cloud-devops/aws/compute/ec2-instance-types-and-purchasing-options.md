---
title: "EC2 Instance Families, Purchasing Options & Placement Groups"
---

# EC2 Instance Families, Purchasing Options & Placement Groups

[EC2, AMIs & Launch Templates](compute-and-scaling.md) covers actually
launching and managing instances. This page covers the two decisions
that come before that: *which* instance type, and *how you pay for it*
— the pair of questions nearly every "most cost-effective" exam question
is built around.

## Instance Families: The Letter Tells You the Trade-off

| Family | Letter examples | Optimized for | Typical use |
|---|---|---|---|
| General purpose | `t3`, `m6i` | Balanced CPU/memory/network | Web servers, small databases, dev/test |
| Compute optimized | `c6i` | High CPU-to-memory ratio | Batch processing, video encoding, scientific modeling |
| Memory optimized | `r6i`, `x2idn` | High memory-to-CPU ratio | In-memory databases, large caches, real-time big data analytics |
| Storage optimized | `i4i`, `d3` | High-speed local (NVMe) storage, high IOPS | NoSQL databases, data warehousing, distributed file systems |
| Accelerated computing | `p5`, `g5` | GPUs / dedicated hardware | ML training/inference, graphics rendering |

!!! success "The exam signal"

    A question describing the *workload* ("CPU-intensive video
    transcoding," "an in-memory cache holding terabytes of data," "GPU
    training a model") is really asking you to pick the family, not a
    specific instance size — size (`.large`, `.2xlarge`, …) just scales
    the same ratio up or down.

### Reading an instance name

Take `c7g.xlarge`:

- **`c`:** the family (Compute Optimized).
- **`7`:** the generation. Newer generations usually give better
  price-performance.
- **`g`:** the processor or capability modifier:
    - `g`: AWS Graviton (Arm-based) processor.
    - `i`: Intel.
    - `a`: AMD.
    - `n`: enhanced networking.
    - `d`: local NVMe (Non-Volatile Memory Express) SSD (Solid State
      Drive) storage.
- **`xlarge`:** the size. It scales vCPU (virtual CPU), memory and
  network bandwidth together.

Family letters beyond the table above:

- **General purpose:** `T` (burstable), `M`.
- **Compute optimized:** `C`.
- **Memory optimized:** `R`, `X`, `Z`.
- **Storage optimized:** `I`, `D`, `H`.
- **Accelerated computing:** `P`, `G` (GPUs), `Inf` (inference chips),
  `Trn` (training chips).

### When to choose Compute Optimized (`C`)

- **Core idea:** pick `C` when the workload is CPU-limited and memory
  sits mostly idle, so you don't pay for RAM you don't use.
- **Signs:** high CPU use while memory stays low.
- **Typical uses:** batch processing, media transcoding, high-traffic web
  servers, gaming servers, HPC (High-Performance Computing) and ad
  serving.
- **If it needs lots of RAM too:** that is a Memory Optimized job
  (`R`, `X`), not `C`.

## Purchasing Options: Trading Flexibility for Discount

| Option | Discount vs On-Demand | Commitment | Best for |
|---|---|---|---|
| On-Demand | None (baseline) | None | Unpredictable, short-term, or spiky workloads |
| Reserved Instances | Up to ~72% | 1 or 3 years, a *specific* instance family/region | Steady-state workloads you're confident won't change shape |
| Savings Plans | Up to ~72% | 1 or 3 years, a *dollar-per-hour* commitment | Steady-state spend, but flexible across instance family/size/region (even across EC2, Fargate, and Lambda for Compute Savings Plans) |
| Spot Instances | Up to ~90% | None — AWS can reclaim it with a 2-minute warning | Fault-tolerant, interruptible workloads |

- **Reserved Instances vs Savings Plans** is the pairing the exam tests
  most: both need a 1/3-year commitment for a steep discount, but a
  Savings Plan commits to a *spend rate* and lets the actual instance
  family/size/region vary underneath it, while an RI locks in a specific
  configuration. A Savings Plan is almost always the more flexible
  choice for a question that doesn't specifically require RI-only
  features (like Reserved Instance *marketplace* resale).
- **Spot** is reclaimed with only a two-minute warning — never for
  anything that can't tolerate an abrupt interruption. Good fits: batch
  jobs, CI build fleets, stateless web tier capacity behind an ASG
  alongside On-Demand instances, big data processing that checkpoints
  its progress.

!!! success "The exam signal"

    "Cost-effective" + "fault-tolerant" / "can be interrupted" / "batch
    processing" → Spot. "Cost-effective" + "steady-state," "predictable,"
    "running 24/7 for the next year" → Savings Plan (or RI if the
    question is specifically about reselling unused capacity). "No
    upfront commitment, usage is unpredictable" → On-Demand.

### Dedicated Hosts, Dedicated Instances and Capacity Reservations

These are not discounts. They buy **isolation** or **guaranteed
capacity**, and you can still pay for them On-Demand or cover them with
a Savings Plan or Reserved Instance.

| Option | What you get | Pick it when |
|---|---|---|
| Dedicated Instance | Your instances run on hardware no other AWS account uses | Compliance says "no shared hardware", but you don't care which server |
| Dedicated Host | A whole physical server, with visibility of its sockets and cores | BYOL (Bring Your Own License) software licensed per socket or core, for example Windows Server, SQL Server or Oracle |
| On-Demand Capacity Reservation | Capacity held for you in one AZ, billed at On-Demand rates whether you use it or not | You must be *sure* instances will launch (a big event, DR (Disaster Recovery) failover) and no 1-year commitment is wanted |

- **Trap:** a Capacity Reservation gives **no discount** by itself. Pair
  it with a Savings Plan or a Regional Reserved Instance to get one.
- **Trap:** "licensing per core / per socket" points to a **Dedicated
  Host**, not a Dedicated Instance. Only the Host shows you the physical
  cores.

### Billing detail

- **On-Demand billing:** per second (60-second minimum) for Linux and
  Windows instances. Some other operating systems bill per hour.
- **Spot:** the price moves with AWS's spare capacity, and AWS can
  reclaim the instance with a two-minute warning.

!!! tip "Memory aid: pick the purchasing option from one question"

    **"How sure am I about the next year, and can it be interrupted?"**

    - **Not sure at all** → On-Demand.
    - **Sure of the baseline** → Savings Plan (flexible) or Reserved
      Instance (fixed configuration).
    - **Can be interrupted** → Spot.
    - **Needs its own hardware** → Dedicated Instance; **needs to see
      cores for licensing** → Dedicated Host.
    - **Needs guaranteed launch, no commitment** → Capacity Reservation.

## Placement Groups: Controlling Where Instances Physically Land

| Strategy | What it does | Trade-off |
|---|---|---|
| Cluster | Packs instances close together, on the same low-latency, high-throughput network | A single hardware failure can take out the whole group — use for a single AZ workload that needs the throughput badly enough to accept that risk |
| Spread | Spreads each instance onto distinct underlying hardware | Limited to 7 instances per AZ per group — use for a small number of critical instances that must never share a failure domain |
| Partition | Groups instances into partitions (up to 7 per AZ), each on separate hardware, instances *within* a partition can share hardware | Used by distributed systems that already understand "partitions" themselves (HDFS, Cassandra, Kafka) and want partition-aware placement |

!!! success "The exam signal"

    "Needs the lowest possible network latency between instances, same
    AZ" → Cluster. "A handful of critical instances that must never fail
    together" → Spread. "A distributed data system like Hadoop/Cassandra
    that wants rack-awareness" → Partition.

## Self-test

Answer each one from memory before opening it. The method is explained in
[How to Learn & Remember](../exam-prep/how-to-learn-and-remember.md).

??? question "When is On-Demand the best purchasing option? (a) a dedicated instance for long periods (b) a fixed budget with limited resources (c) fluctuating demand with unpredictable spikes (d) a predictable workload on a set schedule"

    **(c).** On-Demand has no commitment and no upfront fee, so it fits
    spiky or hard-to-forecast load.

    - (a) is about hardware isolation → Dedicated Instance or Host.
    - (b) a tight budget → Savings Plans, Reserved Instances, or Spot if
      the job can be interrupted.
    - (d) predictable → Savings Plan or Reserved Instance for the
      baseline.

??? question "A company runs a web tier 24/7 and expects to move from Intel to Graviton instances next year. Which option gives a discount without locking the instance family?"

    A Compute Savings Plan. It commits to a dollar-per-hour spend and
    lets family, size and Region change. A Standard Reserved Instance
    would lock the configuration.

??? question "Nightly image processing can be restarted if stopped, and it checkpoints progress. Cheapest option?"

    Spot Instances, up to about 90% off. The two-minute interruption
    warning is acceptable because the job resumes from its checkpoint.

??? question "Software is licensed per physical CPU core, and the licence must be reused on AWS. Dedicated Instance or Dedicated Host?"

    Dedicated Host. Only a Host shows you the physical sockets and cores
    that per-core licensing counts.

??? question "A retailer must be certain 200 instances can launch in one AZ on Black Friday, but won't commit for a year. What do they buy?"

    An On-Demand Capacity Reservation for that AZ. It guarantees capacity
    but gives no discount on its own.

## Code Samples

No dedicated code samples for this page. For practice questions, use the
[Exam Generator](../../../exams/generator/index.html) in "AWS service
deep dive" mode with Amazon EC2.
