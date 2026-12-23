---
title: "Data Analytics: Glue, Lake Formation & EMR"
---

# Data Analytics: Glue, Lake Formation & EMR

[Messaging & Event-Driven Services](messaging-and-event-driven-services.md#kinesis-streams-firehose-data-analytics)
covers getting streaming data *into* S3. This page covers what turns a
pile of files sitting in S3 into something queryable: cataloging it,
governing access to it, and running large-scale processing jobs against
it.

## AWS Glue

A managed **ETL (Extract, Transform, Load)** service, built around one
central piece that everything else in this page leans on:

`Glue Data Catalog`
:   A persistent metadata store — table definitions, schemas, partition
    info — for data sitting in S3 (or other sources). This is what lets
    Athena, Redshift Spectrum, and EMR all query the same S3 data as if
    it were a real database table, without duplicating the data itself
    anywhere.

`Glue Crawlers`
:   Scans data sitting in S3, infers its schema, and automatically
    populates the Data Catalog — so a new batch of files landing in a
    bucket becomes queryable without anyone manually defining a schema.

`Glue Jobs`
:   Serverless **Apache Spark** (batch or streaming) or **Python shell**
    scripts that transform data — reading from one source, applying
    transformations, writing to a destination — without provisioning or
    managing any cluster yourself.

!!! success "The exam signal"

    "Automatically discover the schema of new data landing in S3, so it
    can be queried without manual schema definition" → Glue Crawler +
    Data Catalog. "Transform data at scale with minimal infrastructure
    management" → Glue Jobs, not a hand-run EMR cluster.

### Glue in more depth

!!! note "Version"

    Checked against AWS documentation in December 2026. **Glue 6.1** is
    the newest version (Spark 4.1.3, Python 3.14), and **6.0** is the
    default for new jobs. Glue for **Ray** is end-of-support, so Spark is
    the engine to learn.

- **The rest of the toolbox:**
    - **Workflows and triggers:** chain crawlers and jobs, started on a
      schedule or by an event.
    - **Glue Studio:** a visual editor for building jobs.
    - **Glue DataBrew:** a visual data-preparation tool for people who
      don't write code.
    - **Glue Data Quality:** rules that check data (for example "no
      empty IDs"), written in **DQDL (Data Quality Definition
      Language)**.
    - **FindMatches:** a machine-learning transform that finds
      duplicate or matching records, even with no shared unique ID. The
      AWS docs list it under Lake Formation.
- **Job bookmarks:** Glue remembers what it already processed, so the
  next run reads only new data instead of reprocessing everything.
- **DPU (Data Processing Unit):** the unit of compute you are billed
  for.
- **Cost (list prices, check your Region):**
    - ETL jobs and crawlers: **$0.44 per DPU-hour**. Billed per
      second, with a 1-minute minimum on current versions.
    - Python shell jobs use 0.0625 DPU by default, 1 DPU at most.
    - **Data Catalog:** the first million objects are free, then $1.00
      per 100,000 objects each month.
    - You pay only while a job runs. An idle Glue setup costs almost
      nothing, unlike an idle EMR cluster.
- **Time limit:** a job runs for up to 480 minutes by default on Glue
  5.0 and later (2,880 minutes on 4.0 and earlier). The most you can
  set is 10,080 minutes (7 days).

### Glue or Lambda, Data Pipeline, MWAA, Step Functions?

| Service | What it is | Use it for |
|---|---|---|
| **Glue** | Serverless ETL plus a data catalog | Preparing and transforming large datasets |
| **Lambda** | Short event-driven functions: 30-minute maximum, up to 10,240 MB of memory and 10,240 MB of `/tmp` | Small triggers and light transforms, for example reacting to one S3 upload |
| **Data Pipeline** | Old scheduler for data movement. **Not available to new customers** and in maintenance mode | Only in old questions; replace it with Glue, MWAA or Step Functions |
| **MWAA (Amazon Managed Workflows for Apache Airflow)** | Managed Airflow | Orchestrating complex pipelines that already use Airflow |
| **[Step Functions](../containers-and-serverless/serverless-and-managed-compute.md#step-functions)** | Visual state machines | Orchestrating AWS services, including starting Glue jobs |
| **Lex** | A chatbot builder ([AI & ML Services](../ai-and-ml/aws-ai-ml-services.md#3-which-language-speech-or-document-service-turns-what-into-what)) | Not data preparation at all |

- **Glue vs EMR:** Glue for serverless ETL where you manage nothing.
  [EMR](#emr-elastic-mapreduce) for a cluster you tune and control.
- **Glue vs SageMaker AI:** Glue prepares and catalogs the data.
  [SageMaker AI](../ai-and-ml/aws-ai-ml-services.md#2-bedrock-or-sagemaker-ai)
  then trains the model.

!!! success "The exam signal"

    "Discover, catalog, clean and transform large datasets for
    analytics or ML, **serverless**" → **Glue**. "Heavy multi-gigabyte
    transformation" rules out Lambda. "Scheduling and orchestration" →
    Step Functions or MWAA, not Data Pipeline. A chatbot service is
    always a distractor in a data-preparation question.

!!! tip "Memory aid: Glue sticks the data lake together"

    **Crawler** finds the files. **Catalog** is the label on each shelf.
    **Job** moves and cleans the contents. **Bookmark** remembers where
    you stopped. **Data Quality** checks the result.

## Lake Formation

Built on top of the Glue Data Catalog — adds **centralized, fine-grained
access control** for a data lake, instead of managing S3 bucket
policies and IAM policies separately for every consumer of the data.

- Define permissions **once**, at the table, column, or even row level,
  and every service reading through the Data Catalog (Athena, Redshift
  Spectrum, EMR) respects them consistently.
- This is the data-lake equivalent of what
  [AWS Organizations](../security-and-governance/aws-organizations-and-control-tower.md#aws-organizations)
  does for account-level governance — one place to define policy,
  applied everywhere, instead of per-consumer configuration drifting out
  of sync.

!!! success "The exam signal"

    "Need column-level or row-level security on data in a data lake,
    enforced consistently across every tool that queries it" → Lake
    Formation. Plain S3 bucket policies and IAM can't express
    column-level restrictions at all — that granularity is specifically
    what Lake Formation adds.

## EMR (Elastic MapReduce)

A managed cluster platform for big data frameworks — **Spark, Hadoop,
Hive, Presto** — for processing that genuinely needs a cluster you
control, rather than the fully serverless model Glue Jobs offers.

- Choose when a job needs **long-running, tunable clusters**: a specific
  Spark version/configuration, a persistent cluster multiple teams share,
  or processing that doesn't fit Glue's serverless job model.
- Can run on EC2 (full control over instance types, including **Spot**
  for the task nodes — a classic cost-optimization pairing, since a lost
  Spot node just gets recomputed by the framework's own fault
  tolerance) or on EKS/serverless EMR for less operational overhead.

!!! success "The exam signal"

    "Needs a long-running or highly customized Spark/Hadoop cluster,
    full control over the processing environment" → EMR. "Simple,
    serverless ETL job, don't want to manage a cluster at all" → Glue
    Jobs — this is the core EMR-vs-Glue decision the exam tests, and it
    comes down to how much control vs how little operational overhead
    the question actually wants.

## Self-test

Answer each one from memory before opening it. The method is explained in
[How to Learn & Remember](../exam-prep/how-to-learn-and-remember.md).

??? question "Which service discovers, catalogs, cleans and transforms large datasets for analytics and ML? (a) AWS Lambda (b) AWS Data Pipeline (c) AWS Glue (d) Amazon Lex"

    **(c) AWS Glue.**

    - (a) is for short functions and hits its time and memory limits on
      big datasets.
    - (b) is a legacy scheduler, closed to new customers.
    - (d) builds chatbots.

??? question "New CSV files land in S3 every hour with a changing schema. How do you make them queryable in Athena without writing schemas by hand?"

    A **Glue Crawler** on a schedule, which updates the **Data Catalog**.
    Athena reads the table definitions from the catalog.

??? question "A nightly Glue job reprocesses the entire 2 TB bucket and the bill keeps growing. What feature helps?"

    **Job bookmarks.** The job reads only data added since the last
    successful run.

??? question "A job must keep a Spark cluster with custom libraries running all week for several teams. Glue or EMR?"

    **EMR.** Glue is serverless and per-run. A long-lived, tuned,
    shared cluster is what EMR is for.

??? question "A customer table holds the same person many times with slightly different spellings and no shared ID. Which Glue feature?"

    **FindMatches**, the machine-learning transform for matching and
    deduplicating records.

## Code Samples

No dedicated code samples for this page. For practice questions, use the
[Exam Generator](../../../exams/generator/index.html).
