---
title: "Storage, Secrets & Observability on AWS"
---

# Storage, Secrets & Observability on AWS

Hands-on notes from a personal AWS lab, covering the "keep the lights on"
half of running a real service on AWS: S3 for object storage (lifecycle,
versioning, replication), Secrets Manager and Parameter Store for
configuration, CloudWatch and X-Ray for observability, and AWS Budgets so
a forgotten resource doesn't quietly burn through the account. Every CLI
command below was run against a real account, not copied from docs.

## S3 Deep Dive

For what S3 is, why it exists, and how it compares with EBS and EFS, see
[Block, File & Object Storage](storage-block-file-object-ebs-efs-s3.md#4-what-is-s3-why-does-it-exist-and-what-are-its-trade-offs).
This section covers the hands-on parts.

### Storage Classes

| Class | Availability | Min. storage duration | Retrieval | Storage, per GB-month | Use for |
|---|---|---|---|---|---|
| Standard | 99.99% | None | Milliseconds | $0.023 | Frequently accessed, hot data |
| Intelligent-Tiering | 99.9% | None | Milliseconds | $0.023 down to $0.00099 (by tier), plus a monitoring fee | Access pattern unknown or changing — AWS moves objects between tiers automatically based on actual access, no lifecycle rule to write |
| Express One Zone | 99.95% (single AZ) | 1 hour | Single-digit milliseconds | $0.11 | Most frequently accessed, latency-sensitive data (ML training, analytics). Lives in a *directory bucket*, not a general purpose bucket, so lifecycle rules can't move objects in or out of it |
| Standard-IA | 99.9% | 30 days | Milliseconds | $0.0125 | Infrequent access, but needs millisecond retrieval when it is accessed |
| One Zone-IA | 99.5% (single AZ) | 30 days | Milliseconds | $0.01 | Same as Standard-IA, but the data is reproducible / non-critical enough to risk a single AZ for a lower price |
| Glacier Instant Retrieval | 99.9% | 90 days | Milliseconds | $0.004 | Archive data that's rarely accessed but still needs instant reads (e.g. medical images, news archives) |
| Glacier Flexible Retrieval | 99.99% | 90 days | Minutes to hours | $0.0036 | Archive, retrieval isn't urgent |
| Glacier Deep Archive | 99.99% | 180 days | Hours (up to 12) | $0.00099 | Long-term compliance retention, cheapest option, retrieval is rare |

!!! note "Cost, cheapest to dearest"

    Prices are US East (N. Virginia) list prices from the AWS price list
    (published December 2026), first pricing tier. Prices change and differ
    by Region, so check the [S3 pricing page](https://aws.amazon.com/s3/pricing/)
    before relying on them.

    - **Storage order:** Deep Archive ($0.00099) < Glacier Flexible
      ($0.0036) < Glacier Instant ($0.004) < One Zone-IA ($0.01) <
      Standard-IA ($0.0125) < Standard ($0.023) < Express One Zone ($0.11).
    - **Retrieval fee:** the cheaper the storage, the more you pay to read
      it back:
        - Standard, Intelligent-Tiering: none.
        - Standard-IA, One Zone-IA: $0.01 per GB.
        - Glacier Instant: $0.03 per GB.
        - Glacier Flexible: $0.01 per GB (Standard), $0.03 (Expedited),
          free (Bulk).
        - Deep Archive: $0.02 per GB (Standard), $0.0025 (Bulk).
        - Express One Zone: $0.0006 per GB, but storage is about 5x
          Standard. Its saving is on request costs, not storage.
    - **Intelligent-Tiering:** Standard-like price for hot data, then
      $0.0125 (Infrequent Access), $0.004 (Archive Instant Access) and
      $0.0036 / $0.00099 (optional archive tiers). It adds a small monthly
      monitoring charge per object and has no retrieval fee.
    - **Reduced Redundancy Storage:** about $0.024, dearer than Standard,
      which is why it is legacy. Outposts has no public per-GB price.
    - **Trap:** a class with a minimum storage duration charges you for
      the full period even if you delete early. Archive classes also bill
      per request.

!!! success "The exam signal"

    "Access pattern is unpredictable or changing" → Intelligent-Tiering,
    not a hand-written lifecycle rule. "Cheapest possible, retrieval
    within 12 hours is fine, compliance retention" → Glacier Deep
    Archive. "Non-critical, reproducible data, lower cost than
    Standard-IA" → One Zone-IA.

!!! tip "Memory aid: all the S3 storage classes"

    **"Standard Express Intelligent, Standard-IA One-Zone; Glacier
    Instant, Flexible, Deep; Reduced; Outposts."** (IA = Infrequent Access)

    - **Everyday (S-E-I):** Standard, Express One Zone, Intelligent-Tiering
    - **Infrequent access (S-O):** Standard-IA, One Zone-IA
    - **Archive (I-F-D):** Glacier Instant, Flexible, Deep Archive
    - **Special cases (R-O):** Reduced Redundancy Storage, Outposts

    Short form: **S-E-I → S-O → I-F-D → R-O**

    - The table above covers every class except two special cases:
      Reduced Redundancy Storage (legacy, avoid for new data) and
      Outposts (S3 on AWS Outposts hardware, data stays on-premises).

### Lifecycle policies

Lifecycle policies automatically transition objects between storage
classes to optimize cost:

```
Day 0:   Standard        ($0.023/GB)  ← hot data, frequent access
Day 30:  Standard-IA     ($0.0125/GB) ← infrequent access, lower cost
Day 90:  Glacier Instant  ($0.004/GB)  ← archive, millisecond retrieval
Day 365: Delete                        ← remove old data
```

- Set this once on the bucket and S3 moves objects automatically — no
  scripts, no cron job, no manual re-tiering.

### Changing a storage class later

The storage class belongs to each object, not the bucket, so you can
change it after the object exists.

- **Lifecycle rule:** the usual way. Moves objects down automatically
  after N days (see above).
- **Copy the object over itself:** copy it to the same key with a new
  storage class (console "Edit storage class", `aws s3 cp`, or
  `CopyObject`). On a versioned bucket this creates a new version.
- **S3 Batch Operations:** the same copy, run across thousands of
  objects from an inventory list.
- **Intelligent-Tiering:** S3 moves the object between its tiers by
  itself.

Limits to remember:

- **Lifecycle only goes down:** it moves objects to colder classes,
  never back up. Going back to Standard needs a copy.
- **Lifecycle minimums:** moving into Standard-IA or One Zone-IA needs
  the object to be at least 30 days old. Objects under 128 KB are not
  moved by default.
- **Cost to switch:** leaving a class early still bills its minimum
  storage duration. Copies cost request fees, and archive restores add
  retrieval fees.
- **Glacier Flexible Retrieval and Deep Archive:** restore the object
  first. A restore gives only a temporary copy, so for a permanent change
  copy the restored object into a new class.
- **Glacier Instant Retrieval:** needs no restore, so copy it straight to
  another class.
- **Express One Zone:** lives in a directory bucket, so there is no
  in-place switch. Copy the data into a different bucket.

### Versioning

- Versioning keeps all versions of every object.
- If a file is accidentally overwritten or deleted, the previous version
  still exists.
- Deleting a versioned object adds a "delete marker" instead of actually
  removing it — the object is hidden but not gone, and can be restored.

!!! note "Requirement"

    - Cross-region replication requires versioning enabled on both the
      source and destination buckets.
    - Only *new* objects replicate automatically — existing objects have
      to be copied manually, e.g. with `aws s3 sync`.

### Cross-region replication

- Replication to a bucket in another region is asynchronous.
- It's used for disaster recovery (RPO) and compliance (keeping data in
  specific regions).
- Combined with lifecycle policies, the replicated bucket can use
  cheaper storage classes than the source.

### Object Lock

Write-Once-Read-Many (WORM) storage — once locked, an object genuinely
cannot be deleted or overwritten by anyone, including the account root
user, until the lock expires.

- **Governance mode** — users with a special IAM permission can still
  override or delete the lock. Protects against accidental deletion.
- **Compliance mode** — nobody can override it, not even the root
  account, until the retention period ends. The actual regulatory
  requirement (SEC 17a-4, financial/healthcare retention rules) exam
  questions point at.
- Requires versioning to be enabled on the bucket — same prerequisite as
  cross-region replication above.

!!! success "The exam signal"

    "Data must be provably unchangeable/undeletable for a regulatory
    retention period, not even an administrator can remove it early" →
    Object Lock in Compliance mode.

### Presigned URLs

A time-limited URL that grants temporary access to a specific private
object, generated using the credentials of whoever creates it — without
making the object or the bucket public.

```
aws s3 presign s3://my-bucket/report.pdf --expires-in 3600
```

- Lets an application hand out a direct download/upload link (e.g. "let
  this user upload a profile photo straight to S3") without routing the
  actual file bytes through the application server, and without the
  bucket ever being publicly readable.
- The URL embeds a signature and an expiry — it stops working the moment
  that expiry passes, no extra cleanup needed.

### Encryption Options

| Option | Who manages the key | Use when |
|---|---|---|
| SSE-S3 | AWS, fully managed | Default, simplest, no key management needed |
| SSE-KMS | You, via [a KMS key](../security-and-governance/kms-secrets-and-cognito.md#kms-keys-not-the-secrets-themselves) | Need an audit trail of key usage (CloudTrail), or control over who can decrypt |
| DSSE-KMS | You, via a KMS key | Compliance rules that require **two independent layers** of AES-256 encryption (Dual-layer Server-Side Encryption) |
| SSE-C | You, provided with every request | You manage keys entirely outside AWS, but still want S3 to do the encryption work |
| Client-side | You, entirely | Data must be encrypted before it ever reaches AWS, keys never touch AWS at all |

!!! success "The exam signal"

    "Needs an audit trail of exactly who used the encryption key, and
    when" → SSE-KMS — this is the only option where key usage shows up
    in CloudTrail. "Simplest possible, no key management overhead
    needed" → SSE-S3.

#### When does S3 actually encrypt an object?

The core idea: **encryption happens when the object is written** (a
`PUT` or a multipart upload), never when it is read. A `GET` only
decrypts what is already stored.

- **Two ways an upload gets encrypted:**
    - The request asks for it, with the header
      `x-amz-server-side-encryption: AES256` (SSE-S3) or `aws:kms`
      (SSE-KMS).
    - The bucket's **default encryption** applies it automatically when
      the request says nothing.
- **Every bucket is encrypted with SSE-S3 by default.** Since January 5,
  2023, all new uploads get it at no extra cost.
- **You can change the bucket default at any time**, even on an old
  bucket, to SSE-S3, SSE-KMS or DSSE-KMS. A single upload request can
  also override it with its own header.
- **A change only affects new uploads.** Objects already in the bucket
  keep the encryption they had.
    - To re-encrypt them, copy each object over itself with the new
      setting: `CopyObject` for a few, or **S3 Batch Operations** with
      the "Copy objects" action for many (S3 Inventory can supply the
      list).
    - With versioning on, the copy creates a new version.
- **SSE-C can't be the bucket default.** You send your own key on every
  upload and every download, over HTTPS.
    - Since April 2026, AWS disables SSE-C for new writes on all new
      general purpose buckets, and on existing buckets that hold no
      SSE-C objects. Turn it back on with `PutBucketEncryption` if you
      really need it.
- **Client-side encryption is a different thing.** You encrypt before the
  upload (for example with the S3 Encryption Client), and S3 never sees
  the plaintext or the key.

#### SSE-KMS: the cost and speed catch

- **Each object operation calls KMS** to get or use a key. That costs
  about $0.03 per 10,000 requests, plus $1 a month per key, with the
  first 20,000 requests a month free.
- **Heavy traffic can hit KMS request-rate quotas**, so uploads or
  downloads get throttled. SSE-S3 has no such limit.
- **S3 Bucket Keys fix both.** The bucket gets a short-lived key from
  KMS and uses it to protect many objects, cutting KMS request costs by
  up to 99 percent.
    - They apply to **new** objects only. Copy older ones to benefit.
    - They are not supported with DSSE-KMS.

!!! tip "Memory aid: encrypt on the way in, decrypt on the way out"

    **PUT = lock the box**, **GET = open it**. Default encryption is the
    mailroom that locks any box that arrived unlocked. Old boxes already
    on the shelf stay as they were until you copy them.

### CLI: S3 bucket operations

``` bash
# Create a bucket (name must be globally unique)
aws s3 mb s3://demo-ecommerce-assets-dev

# Enable versioning
aws s3api put-bucket-versioning \
  --bucket demo-ecommerce-assets-dev \
  --versioning-configuration Status=Enabled

# Upload a file
aws s3 cp ./logo.png s3://demo-ecommerce-assets-dev/images/logo.png

# Upload an entire folder
aws s3 sync ./static/ s3://demo-ecommerce-assets-dev/static/

# List objects
aws s3 ls s3://demo-ecommerce-assets-dev/ --recursive

# Download a file
aws s3 cp s3://demo-ecommerce-assets-dev/images/logo.png ./downloaded-logo.png

# Set lifecycle policy (Standard → IA after 30 days → Glacier after 90)
aws s3api put-bucket-lifecycle-configuration \
  --bucket demo-ecommerce-assets-dev \
  --lifecycle-configuration '{
    "Rules": [{
      "ID": "archive-old-objects",
      "Status": "Enabled",
      "Filter": {"Prefix": ""},
      "Transitions": [
        {"Days": 30, "StorageClass": "STANDARD_IA"},
        {"Days": 90, "StorageClass": "GLACIER"}
      ],
      "Expiration": {"Days": 365}
    }]
  }'

# Check bucket size and object count
aws s3 ls s3://demo-ecommerce-assets-dev/ --recursive --summarize \
  | tail -2

# Block all public access (security best practice)
aws s3api put-public-access-block \
  --bucket demo-ecommerce-assets-dev \
  --public-access-block-configuration \
    BlockPublicAcls=true,IgnorePublicAcls=true,BlockPublicPolicy=true,RestrictPublicBuckets=true

# Delete all objects and the bucket
aws s3 rb s3://demo-ecommerce-assets-dev --force
```

## Secrets Manager & Parameter Store

| Feature | Secrets Manager | Parameter Store (SSM) |
|---|---|---|
| **Purpose** | Passwords, API keys, DB credentials | Configuration values, feature flags, non-secret config |
| **Auto rotation** | Yes — Lambda rotates credentials on a schedule | No built-in rotation |
| **Cost** | $0.40/secret/month + API calls | Free tier (standard params), $0.05/advanced/month |
| **Hierarchy** | Flat names | Hierarchical paths: `/app/prod/db-host` |
| **Use when** | DB passwords, third-party API keys | App config, feature flags, non-sensitive settings |

``` bash
# Store a database password
aws secretsmanager create-secret \
  --name ecommerce/prod/db-password \
  --secret-string '{"username":"app","password":"s3cureP@ss"}'

# Retrieve it (your app does this at startup)
aws secretsmanager get-secret-value \
  --secret-id ecommerce/prod/db-password \
  --query SecretString --output text

# Update (rotate) a secret
aws secretsmanager update-secret \
  --secret-id ecommerce/prod/db-password \
  --secret-string '{"username":"app","password":"n3wP@ssw0rd"}'

# List all secrets
aws secretsmanager list-secrets \
  --query "SecretList[].{Name:Name,LastChanged:LastChangedDate}" \
  --output table

# Delete a secret (has a 7-day recovery window by default)
aws secretsmanager delete-secret \
  --secret-id ecommerce/prod/db-password

# --- Parameter Store (SSM) ---

# Store a config value (not secret — use StringType)
aws ssm put-parameter \
  --name "/ecommerce/dev/app-port" \
  --value "8080" \
  --type String

# Store a secret value (encrypted)
aws ssm put-parameter \
  --name "/ecommerce/dev/api-key" \
  --value "sk-abc123" \
  --type SecureString

# Retrieve a parameter
aws ssm get-parameter \
  --name "/ecommerce/dev/app-port" \
  --query "Parameter.Value" --output text

# Retrieve with decryption (for SecureString)
aws ssm get-parameter \
  --name "/ecommerce/dev/api-key" \
  --with-decryption \
  --query "Parameter.Value" --output text

# List all parameters under a path
aws ssm get-parameters-by-path \
  --path "/ecommerce/dev/" \
  --query "Parameters[].{Name:Name,Value:Value}" \
  --output table
```

!!! danger "Never"

    - Never hardcode secrets in application code, Dockerfiles,
      environment files committed to Git, or Terraform state.
    - Always read secrets from Secrets Manager or Parameter Store at
      runtime instead.

[Aurora RDS](../databases/aurora-and-rds-proxy.md) credentials are a natural fit for
this — pairing a managed Postgres/MySQL instance with Secrets Manager
for rotation is a common pattern worth knowing alongside Aurora itself.

## CloudWatch — Metrics, Alarms & Logs

### Metrics

- Every AWS service publishes metrics to CloudWatch automatically — EC2
  CPU utilization, RDS connections, ALB request count, S3 bucket size,
  and more.
- Custom metrics can also be published directly from an app.
- **Memory and disk use are not included for EC2.** They are measured
  inside the operating system, so install the CloudWatch agent to send
  them.
- **Basic monitoring** sends EC2 metrics every 5 minutes for free.
  **Detailed monitoring** (paid) sends them every 1 minute.
- CloudWatch is about *health and performance*. For "who did it" use
  CloudTrail, and for "what did it look like" use AWS Config. See
  [CloudWatch vs CloudTrail vs Config](../security-and-governance/aws-security-and-compliance-services.md#aws-config-resource-configuration-compliance).

### Alarms

Alarms trigger actions when a metric crosses a threshold:

``` bash
# Alert when CPU exceeds 80% for 5 minutes
aws cloudwatch put-metric-alarm \
  --alarm-name high-cpu-web \
  --metric-name CPUUtilization \
  --namespace AWS/EC2 \
  --statistic Average \
  --period 300 \
  --threshold 80 \
  --comparison-operator GreaterThanThreshold \
  --evaluation-periods 2 \
  --alarm-actions arn:aws:sns:ap-south-1:111122223333:alerts
```

An alarm can trigger any of:

- SNS notifications (email/SMS)
- Auto Scaling actions
- Lambda functions
- Systems Manager actions

### CLI: CloudWatch metrics and alarms

``` bash
# Create an SNS topic for alerts (you need this for alarm actions)
aws sns create-topic --name demo-alerts \
  --query "TopicArn" --output text

# Subscribe your email to the topic
aws sns subscribe \
  --topic-arn arn:aws:sns:ap-south-1:111122223333:demo-alerts \
  --protocol email \
  --notification-endpoint alerts@example.com
# Check your email and click "Confirm subscription"

# Create alarm: high CPU on an instance
aws cloudwatch put-metric-alarm \
  --alarm-name demo-high-cpu-web \
  --metric-name CPUUtilization \
  --namespace AWS/EC2 \
  --statistic Average \
  --period 300 \
  --threshold 80 \
  --comparison-operator GreaterThanThreshold \
  --evaluation-periods 2 \
  --alarm-actions arn:aws:sns:ap-south-1:111122223333:demo-alerts \
  --dimensions Name=InstanceId,Value=i-xxxxx

# Create alarm: high 5xx errors on ALB
aws cloudwatch put-metric-alarm \
  --alarm-name demo-alb-5xx-errors \
  --metric-name HTTPCode_Target_5XX_Count \
  --namespace AWS/ApplicationELB \
  --statistic Sum \
  --period 60 \
  --threshold 10 \
  --comparison-operator GreaterThanThreshold \
  --evaluation-periods 2 \
  --alarm-actions arn:aws:sns:ap-south-1:111122223333:demo-alerts

# List all alarms
aws cloudwatch describe-alarms \
  --query "MetricAlarms[].{Name:AlarmName,State:StateValue,Metric:MetricName}" \
  --output table

# Get CPU metrics for an instance (last 1 hour)
aws cloudwatch get-metric-statistics \
  --namespace AWS/EC2 \
  --metric-name CPUUtilization \
  --dimensions Name=InstanceId,Value=i-xxxxx \
  --start-time $(date -u -d '1 hour ago' +%Y-%m-%dT%H:%M:%S) \
  --end-time $(date -u +%Y-%m-%dT%H:%M:%S) \
  --period 300 \
  --statistics Average \
  --output table
```

### Dashboards

- Build a visual dashboard per environment.
- Include request rate, error rate (5xx), latency p50/p95/p99, CPU
  utilization, active DB connections, and disk usage.
- This is the first thing to look at during an incident.

### CLI: Logs

CloudWatch Logs centralizes logs from all services. Structure:

```
Log group:   /ecs/ecommerce-prod     ← one per service per environment
Log stream:  instance-i-0aee8c/app    ← one per source (instance, container)
Log events:  individual log lines      ← timestamped, searchable
```

``` bash
# Create a log group
aws logs create-log-group \
  --log-group-name /ec2/demo-web-dev

# List log groups
aws logs describe-log-groups \
  --query "logGroups[].{Name:logGroupName,Size:storedBytes}" \
  --output table

# Tail logs in real-time (requires aws-cli v2)
aws logs tail /ec2/demo-web-dev --follow

# Search logs for errors (last 1 hour)
aws logs filter-log-events \
  --log-group-name /ec2/demo-web-dev \
  --filter-pattern "ERROR" \
  --start-time $(date -u -d '1 hour ago' +%s)000 \
  --query "events[].{Time:timestamp,Message:message}" \
  --output table

# Delete a log group (cleanup)
aws logs delete-log-group \
  --log-group-name /ec2/demo-web-dev
```

**Log Insights** queries across all log streams with SQL-like syntax (in
the Console → CloudWatch → Logs → Insights):

``` sql
fields @timestamp, @message
| filter @message like /ERROR/
| sort @timestamp desc
| limit 50
```

## CloudWatch vs. Prometheus, Grafana & Nagios

A real interview question: "Do you have experience with Grafana,
Nagios, and Prometheus?" — worth knowing how they actually relate to
CloudWatch above, not just whether you've used them.

| | What it actually is | Where it fits |
|---|---|---|
| **CloudWatch** | AWS-native metrics/logs/alarms store | The default when everything already runs on AWS — zero extra infrastructure to run yourself |
| **Prometheus** | Open-source metrics store, pull-based (it scrapes targets on an interval) | The de facto standard for Kubernetes/self-hosted stacks — but it's infrastructure you run and scale yourself, unlike CloudWatch |
| **Grafana** | A visualization/dashboard layer — **not** a metrics store | Queries one or more data sources (CloudWatch, Prometheus, or both at once) and renders them — commonly layered on top of whichever store(s) a team already has |
| **Nagios** | Older, check-based alerting ("is this service up or down") | Common in legacy/on-prem infra; a binary up/down check model rather than the continuous time-series metrics the other three are built around |

**Interview point:** Grafana is frequently misunderstood as a
competitor to CloudWatch or Prometheus — it's a visualization layer
that reads *from* them, not a replacement for either. A team running
both AWS-native services and a self-hosted Kubernetes cluster commonly
points one Grafana instance at both CloudWatch and Prometheus as data
sources, giving a single dashboard pane over infrastructure that
otherwise has two separate metrics stores.

## X-Ray Distributed Tracing

X-Ray traces a request as it flows through the entire system — from the
ALB, through the app, to the database, to any external APIs — and shows
exactly where time is spent.

```
Trace: GET /api/orders
├── ALB: 2ms
├── Django app: 145ms
│   ├── Auth middleware: 3ms
│   ├── DB query (orders): 89ms  ← bottleneck!
│   ├── DB query (users): 12ms
│   └── Serialize response: 41ms
└── Total: 147ms
```

- Without X-Ray, debugging "the API is slow" means guessing.
- With X-Ray, the trace shows exactly which call is the bottleneck — here
  an 89ms database query — so the next step is `EXPLAIN`, not a guess.

!!! success "Django context"

    - The `aws-xray-sdk` Python package patches Django, `requests`,
      `boto3`, and `psycopg2` automatically.
    - Add it to middleware and every request is traced — no
      per-function instrumentation needed.

## AWS Budgets — Cost Alerts & Tracking

- AWS Budgets sets spending limits and sends email alerts when spend
  approaches or exceeds them.
- This matters most on a personal learning account — one forgotten NAT
  Gateway or ALB left running can eat through the account's credits
  overnight with nobody watching.

### Method 1: Inline (single command, no files)

``` bash
aws budgets create-budget \
  --account-id 111122223333 \
  --budget '{
    "BudgetName": "ramp-plan-demo",
    "BudgetLimit": {"Amount": "80", "Unit": "USD"},
    "TimeUnit": "QUARTERLY",
    "BudgetType": "COST",
    "TimePeriod": {
      "Start": "2026-09-01T00:00:00Z",
      "End": "2026-12-31T23:59:59Z"
    }
  }' \
  --notifications-with-subscribers '[
    {
      "Notification": {
        "NotificationType": "ACTUAL",
        "ComparisonOperator": "GREATER_THAN",
        "Threshold": 50,
        "ThresholdType": "PERCENTAGE"
      },
      "Subscribers": [{
        "SubscriptionType": "EMAIL",
        "Address": "alerts@example.com"
      }]
    },
    {
      "Notification": {
        "NotificationType": "ACTUAL",
        "ComparisonOperator": "GREATER_THAN",
        "Threshold": 80,
        "ThresholdType": "PERCENTAGE"
      },
      "Subscribers": [{
        "SubscriptionType": "EMAIL",
        "Address": "alerts@example.com"
      }]
    }
  ]' \
  --profile demo
```

### Method 2: File-based (separate JSON files — cleaner for version control)

Create two files, then reference them:

**budget.json:**

``` json
{
  "BudgetName": "ramp-plan-demo",
  "BudgetLimit": {
    "Amount": "80",
    "Unit": "USD"
  },
  "TimeUnit": "QUARTERLY",
  "BudgetType": "COST",
  "CostTypes": {
    "IncludeTax": true,
    "IncludeSubscription": true,
    "UseBlended": false,
    "IncludeRefund": false,
    "IncludeCredit": false,
    "IncludeUpfront": true,
    "IncludeRecurring": true,
    "IncludeOtherSubscription": true,
    "IncludeSupport": true,
    "IncludeDiscount": true,
    "UseAmortized": false
  },
  "TimePeriod": {
    "Start": "2026-09-01T00:00:00Z",
    "End": "2026-12-31T23:59:59Z"
  }
}
```

!!! danger "Date format"

    - Dates must be ISO 8601, e.g. `2026-09-01T00:00:00Z` — with `T`
      between date and time, and `Z` for UTC.
    - Using underscores (`2026-09-01_00:00`) or omitting `Z` will fail.

**notifications.json:**

``` json
[
  {
    "Notification": {
      "NotificationType": "ACTUAL",
      "ComparisonOperator": "GREATER_THAN",
      "Threshold": 50,
      "ThresholdType": "PERCENTAGE"
    },
    "Subscribers": [{
      "SubscriptionType": "EMAIL",
      "Address": "alerts@example.com"
    }]
  },
  {
    "Notification": {
      "NotificationType": "ACTUAL",
      "ComparisonOperator": "GREATER_THAN",
      "Threshold": 80,
      "ThresholdType": "PERCENTAGE"
    },
    "Subscribers": [{
      "SubscriptionType": "EMAIL",
      "Address": "alerts@example.com"
    }]
  }
]
```

!!! danger "Gotcha"

    - The notifications file must be a bare JSON **array** `[...]`, not
      an object `{"NotificationWithSubscribers": [...]}`.
    - The CLI flag already names the parameter — the file provides just
      the value.

**The command:**

``` bash
# cd into the directory containing the JSON files first
cd ~/Desktop/devops-syllabus

aws budgets create-budget \
  --account-id 111122223333 \
  --budget file://budget.json \
  --notifications-with-subscribers file://notifications.json \
  --profile demo
```

!!! note "file:// paths"

    - `file://budget.json` is relative to the current directory.
    - Use `file:///full/path/budget.json` (triple slash) for absolute
      paths, or `cd` into the directory first.

### Method 3: AWS Console

- Go to **AWS Console → Billing → Budgets → Create budget**.
- The guided wizard generates the same thing as the CLI, but through a
  visual form.
- Good for one-off budgets; the CLI is better for reproducibility.

### All possible field values — reference

**Budget object fields:**

| Field | Possible values | Description |
|---|---|---|
| `BudgetName` | Any string (unique per account) | Name for the budget. Used in describe/delete commands. |
| `BudgetLimit.Amount` | Any number as a **string** — e.g. `"80"`, `"100.50"` | Must be a string, not a number. `"80"` not `80`. |
| `BudgetLimit.Unit` | `USD` \| `GB` \| `HOURS` | `USD` for cost budgets. `GB` or `HOURS` for usage budgets. |
| `BudgetType` | `COST` \| `USAGE` \| `RI_UTILIZATION` \| `RI_COVERAGE` \| `SAVINGS_PLANS_UTILIZATION` \| `SAVINGS_PLANS_COVERAGE` | `COST` tracks dollars spent. `USAGE` tracks resource consumption (hours, GB). The RI/SP types track reserved instance and savings plan efficiency. |
| `TimeUnit` | `DAILY` \| `MONTHLY` \| `QUARTERLY` \| `ANNUALLY` | How the budget resets. `MONTHLY` = $80/month. `QUARTERLY` = $80/quarter. `DAILY` = $80/day (unusual). |

**TimePeriod:**

| Field | Format | Example |
|---|---|---|
| `Start` | ISO 8601 timestamp | `2026-09-01T00:00:00Z` |
| `End` | ISO 8601 timestamp | `2026-12-31T23:59:59Z` |

!!! note "Tip"

    If omitted, `TimePeriod` defaults to starting immediately with no
    end date — the budget recurs forever at the `TimeUnit` interval,
    which is fine for ongoing monitoring.

**CostTypes (all booleans — what to include in the cost calculation):**

| Field | Default | When to change |
|---|---|---|
| `IncludeTax` | `true` | Set `false` to track pre-tax spend only |
| `IncludeSubscription` | `true` | Includes marketplace subscriptions |
| `IncludeCredit` | `true` | Set `false` to see raw spend before credits are applied — **recommended for learning** so you see what you'd actually owe |
| `IncludeRefund` | `true` | Include refunds in the calculation |
| `IncludeSupport` | `true` | Include AWS Support plan charges |
| `IncludeDiscount` | `true` | Include volume and bundled discounts |
| `UseBlended` | `false` | Set `true` for blended rate (averaged across linked accounts in an Organization) |
| `UseAmortized` | `false` | Set `true` to spread upfront RI/SP payments across their term |
| `IncludeUpfront` | `true` | Include one-time upfront fees |
| `IncludeRecurring` | `true` | Include recurring monthly fees |
| `IncludeOtherSubscription` | `true` | Include other subscription costs |

**CostFilters (optional — narrow budget to specific services):**

``` json
// Track ALL services (recommended — don't add this field)
// No CostFilters = everything is tracked

// Track only EC2
"CostFilters": {
  "Service": ["Amazon Elastic Compute Cloud - Compute"]
}

// Track only RDS and EC2
"CostFilters": {
  "Service": [
    "Amazon Elastic Compute Cloud - Compute",
    "Amazon Relational Database Service"
  ]
}

// Track only a specific tag
"CostFilters": {
  "TagKeyValue": ["user:Project$ecommerce-platform"]
}
```

!!! danger "Recommendation"

    - Don't filter by service for a learning budget — it'll miss things
      like NAT Gateway ($32/month) and ALB ($16/month) that aren't EC2.
    - Track everything instead.

**Notification fields:**

| Field | Possible values | Description |
|---|---|---|
| `NotificationType` | `ACTUAL` \| `FORECASTED` | `ACTUAL` = alert when you've already spent X. `FORECASTED` = alert when AWS predicts you'll exceed X by end of period. |
| `ComparisonOperator` | `GREATER_THAN` \| `LESS_THAN` \| `EQUAL_TO` | Usually `GREATER_THAN`. `LESS_THAN` is useful for RI utilization ("alert if utilization drops below 80%"). |
| `Threshold` | 0–100 (when `PERCENTAGE`) or absolute number | The value to compare against. 50 = 50% or $50 depending on ThresholdType. |
| `ThresholdType` | `PERCENTAGE` \| `ABSOLUTE_VALUE` | `PERCENTAGE` = % of BudgetLimit. `ABSOLUTE_VALUE` = exact dollar amount. |

**Subscriber fields:**

| Field | Possible values | Description |
|---|---|---|
| `SubscriptionType` | `EMAIL` \| `SNS` | `EMAIL` sends directly to the address. `SNS` publishes to an SNS topic (can trigger Lambda, Slack, PagerDuty). |
| `Address` | Email address or SNS topic ARN | Where the alert goes. |

### Manage existing budgets

``` bash
# List all budgets
aws budgets describe-budgets \
  --account-id 111122223333 \
  --query "Budgets[].{Name:BudgetName,Limit:BudgetLimit.Amount,Spent:CalculatedSpend.ActualSpend.Amount,Type:BudgetType,TimeUnit:TimeUnit}" \
  --output table \
  --profile demo

# Update a budget (change the limit to $100)
aws budgets update-budget \
  --account-id 111122223333 \
  --new-budget '{
    "BudgetName": "ramp-plan-demo",
    "BudgetLimit": {"Amount": "100", "Unit": "USD"},
    "TimeUnit": "QUARTERLY",
    "BudgetType": "COST",
    "TimePeriod": {
      "Start": "2026-09-01T00:00:00Z",
      "End": "2026-12-31T23:59:59Z"
    }
  }' \
  --profile demo

# Delete a budget
aws budgets delete-budget \
  --account-id 111122223333 \
  --budget-name "ramp-plan-demo" \
  --profile demo

# Check current spend vs budget
aws ce get-cost-and-usage \
  --time-period Start=2026-09-01,End=2026-09-30 \
  --granularity DAILY \
  --metrics "UnblendedCost" \
  --profile demo

# Spend breakdown by service (find what's costing the most)
aws ce get-cost-and-usage \
  --time-period Start=2026-09-01,End=2026-09-30 \
  --granularity MONTHLY \
  --metrics "UnblendedCost" \
  --group-by Type=DIMENSION,Key=SERVICE \
  --profile demo
```

### Common budget patterns

| Pattern | Settings | Use case |
|---|---|---|
| **Zero-spend trip-wire** | Limit: $1, TimeUnit: MONTHLY, Threshold: 80% | Catch any unexpected spend immediately. Alert at $0.80. |
| **Learning budget** | Limit: $80, TimeUnit: QUARTERLY, Thresholds: 50% + 80% | A full quarter's practice budget with an early and late warning. |
| **Monthly guard rail** | Limit: $50, TimeUnit: MONTHLY, Threshold: 90% | Per-month cap for ongoing projects. |
| **Forecast alert** | NotificationType: FORECASTED, Threshold: 100% | Alert before you exceed — AWS predicts the trajectory and warns early. |
| **Per-service budget** | CostFilter on SERVICE, Limit: $30 | Track one expensive service (e.g. RDS only). |
| **Per-project budget** | CostFilter on TagKeyValue, Limit: $100 | Track spend by project tag — requires tagged resources. |

## Self-test

Answer each one from memory before opening it. The method is explained in
[How to Learn & Remember](../exam-prep/how-to-learn-and-remember.md).

??? question "When does S3 encrypt an object? (a) only when the bucket is created (b) every time you upload it (c) every time you download it (d) only when the request has encryption headers"

    **(b) every time you upload it** (`PUT` or multipart upload).

    - (a) is wrong: you can change the bucket default on an existing
      bucket.
    - (c) is wrong: a download only decrypts.
    - (d) is wrong: bucket default encryption encrypts uploads that have
      no header.

??? question "You switch a bucket's default encryption from SSE-S3 to SSE-KMS. What happens to the 5 million objects already in it?"

    Nothing. They stay as they were. To re-encrypt them, copy them over
    themselves, using S3 Batch Operations "Copy objects" with an S3
    Inventory list.

??? question "An SSE-KMS bucket gets thousands of requests a second. Uploads are throttled and the KMS bill is high. What fixes both?"

    Turn on **S3 Bucket Keys**. They cut KMS requests by up to 99 percent.
    They apply to new objects only.

??? question "Can SSE-C be set as a bucket's default encryption?"

    No. With SSE-C you supply the key in every request, so S3 can't
    apply it by default. It is also off by default for new writes on
    new buckets since April 2026.


## Code Samples

No dedicated code samples for this page. For practice questions, use the
[Exam Generator](../../../exams/generator/index.html).
