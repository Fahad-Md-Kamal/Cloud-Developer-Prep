---
title: "Cost Management: Cost Explorer, CUR & Data Transfer"
---

# Cost Management: Cost Explorer, CUR & Data Transfer

[AWS Budgets](../storage/storage-and-observability.md#aws-budgets-cost-alerts-tracking)
already covers setting alerts before spend gets out of hand, and
[EC2 Purchasing Options](../compute/ec2-instance-types-and-purchasing-options.md#purchasing-options-trading-flexibility-for-discount)
covers Savings Plans and Spot. This page covers the CapEx vs OpEx idea
behind cloud pricing, the tools for
understanding spend *after* the fact, cost allocation tags for splitting
that spend by team or project, and the cost most people forget
to account for at all: moving data around.

## Cloud Economics: CapEx vs OpEx

The cloud's core money idea is **paying for what you use, as you use
it, instead of buying hardware up front**. Two accounting terms describe
that switch:

- **CapEx (Capital Expenditure):** a large upfront purchase of something
  you own and use for years, such as servers, storage arrays or a data
  center. You pay before you know how much you will need.
- **OpEx (Operational Expenditure):** the ongoing cost of running and
  maintaining a workload, such as the monthly AWS bill for compute,
  storage, data transfer, managed databases and monitoring.

| | CapEx (on-premises) | OpEx (AWS) |
|---|---|---|
| When you pay | Up front, before launch | As you go, every month |
| Capacity | Guessed in advance: too much wastes money, too little loses users | Matches demand, scaled up or down |
| Risk | You own the hardware even if the project fails | Stop paying when you stop using it |
| Examples | Buying servers, initial setup, data center build-out | EC2 hours, S3 storage, data transfer, RDS |

- **AWS's wording:** "trade fixed expense for variable expense" (older
  material says "trade capital expense for variable expense"). It is one
  of AWS's six advantages of cloud computing.
- **The other five:** benefit from massive economies of scale, stop
  guessing capacity, increase speed and agility, stop spending money
  running and maintaining data centers, go global in minutes.
- **Tools on the OpEx side:** AWS Pricing Calculator estimates the bill
  before you build. Cost Explorer (below) and
  [AWS Budgets](../storage/storage-and-observability.md#aws-budgets-cost-alerts-tracking)
  track and limit it afterwards.

!!! tip "Memory aid: CapEx vs OpEx"

    **CapEx = buy the car. OpEx = pay for the taxi ride.**

    - "Up front", "purchase", "hardware", "initial setup" → CapEx.
    - "Running", "maintaining", "pay-as-you-go", "monthly bill" → OpEx.
    - Moving to AWS turns most CapEx into OpEx.

## Cost Explorer

Visual, interactive analysis of **historical** spend — filter and group
by service, linked account, tag, region, or instance type; spot a cost
spike and drill into exactly what caused it.

- Built-in **forecasting**, based on historical usage patterns.
- Includes **Savings Plans / Reserved Instance recommendations**,
  calculated from actual historical usage — a concrete, data-driven
  answer to "how much would committing actually save us," rather than
  guessing.
- Good for **"what happened, and why"** — an interactive, exploratory
  tool, not a raw export.

## Cost and Usage Reports (CUR)

The most **detailed, granular** billing data AWS produces — every line
item, delivered as CSV/Parquet files to an S3 bucket on a schedule,
built for feeding into your own analysis (Athena, QuickSight, a
third-party FinOps tool) rather than reading directly.

!!! success "The exam signal"

    "Need the most granular possible billing data, to build custom
    cost-allocation reports or feed into our own BI tool" → CUR. "Just
    need to explore spend trends interactively, no custom tooling" →
    Cost Explorer. CUR is the raw data; Cost Explorer is AWS's own
    pre-built way to look at it.

## Cost Allocation Tags: Splitting One Bill by Team or Project

A **tag** is a key/value label you attach to an AWS resource, for example
`Project=checkout` or `Environment=prod`. A **cost allocation tag** is a
tag you have switched on in Billing, so Cost Explorer and CUR can group
the bill by it.

- **Two kinds:**
    - **User-defined.** You create and apply them (`CostCenter`, `Owner`,
      `Project`). In CUR they show up with a `user:` prefix.
    - **AWS-generated.** AWS creates and applies them, with the reserved
      `aws:` prefix. Example: `aws:createdBy` records who created the
      resource.
- **They work across services**, not only on EC2: EBS volumes, S3 buckets,
  RDS databases, Lambda functions and most other taggable resources.
- **They split costs inside an account.** To split costs between
  accounts, use the "linked account" view that comes with
  [AWS Organizations consolidated billing](../security-and-governance/aws-organizations-and-control-tower.md#aws-organizations).
  Most companies use both: one account per team or environment, then
  tags for finer detail inside each account.
- **Cost:** tags and cost allocation tags are free.
- A starting set of keys is in
  [Tagging Strategy](../security-and-governance/aws-accounts-and-iam.md#tagging-strategy).

### How a tag reaches the cost report

1. Apply the tag to the resource.
2. Wait up to **24 hours** for the key to appear in **Billing and Cost
   Management → Cost allocation tags**.
3. **Activate** it there. Only the Organizations **management account**,
   or a standalone account, can do this. A member account gets
   `AccessDeniedException`.
4. Wait for the next data refresh, which can take up to 24 hours. After
   that, Cost Explorer and CUR can group costs by the tag.

### Gotchas

- **A tag that hasn't been activated is invisible in billing.** It still
  appears on the resource in the console, which makes this easy to miss.
- **Tags are not retroactive.** Cost from before a resource had the tag
  stays untagged.
    - A **backfill** reaches back at most 12 months and can be run once
      every 24 hours.
    - A backfill only marks the tag key as active in those past months.
      It does not add tags to past usage.
- **Tags are case sensitive.** `CostCenter` and `costcenter` are two
  separate keys, so the report splits the cost in two. Agree on one
  spelling.
- **Limits:**
    - Each resource can hold at most 50 user-created tags; `aws:` tags
      don't count toward that limit.
    - A key can be up to 128 characters and a value up to 256.
- **Not every cost has a resource to tag.** The report always contains
  an untagged portion. Tags on non-metered services (for example,
  account tags) never appear in the cost tools. Plan for some cost to
  stay unallocated.
- **Tag policies don't force a tag to exist.** A
  [tag policy](../security-and-governance/aws-organizations-and-control-tower.md#aws-organizations)
  in Organizations standardizes key spelling and allowed values. With
  enforcement turned on, it blocks *noncompliant* tagging requests. It
  does not check untagged resources at all.
    - To *require* a tag, use one of these instead:
        - an SCP (Service Control Policy) that denies a create call when
          the tag is missing from the request (the `aws:RequestTag`
          condition key)
        - the AWS Config managed rule `required-tags`, which reports
          missing tags rather than blocking
- **Tag at creation time, not later.**
    - CloudFormation applies stack-level tags to the stack's resources.
    - The Terraform AWS provider has `default_tags`. See
      [CloudFormation (IaC)](cloudformation-infrastructure-as-code.md).
    - Adding tags by hand after deployment always misses some resources.

!!! success "The exam signal"

    "Allocate or track costs by department, project or environment" →
    **cost allocation tags**, applied to every resource you want to
    track. A distractor such as "only EC2 instances" or "tags are not
    for cost allocation" is wrong. "Costs per business unit, where each
    unit has its own account" → **AWS Organizations** (consolidated
    billing, grouped by linked account). "The tag is on the resource
    but not in Cost Explorer" → the tag was **never activated**.

!!! tip "Memory aid: Tag → Activate → Wait → Report"

    Picture a luggage tag. Writing your name on it (**tag**) does
    nothing until the airline scans it into its system (**activate**).
    Only bags scanned from that moment on are tracked (**not
    retroactive**). Accounts are separate suitcases; tags sort what's
    inside one suitcase.

## Data Transfer Costs: The One Everyone Forgets

Compute and storage get all the attention; data transfer is the line
item that surprises people, because the pricing isn't symmetric.

| Transfer | Cost |
|---|---|
| Data **in** to AWS, from the internet | Free |
| Data **out** to the internet | Charged, and it's the single biggest data-transfer cost in most bills |
| Between **AZs**, same region | Charged in both directions |
| Between **regions** | Charged, more than cross-AZ |
| Within the **same AZ** | Free |
| Through a **VPC endpoint** (S3, DynamoDB) instead of a NAT Gateway | Free (gateway endpoint) or a smaller endpoint-processing charge (interface endpoint) instead of the NAT Gateway's per-GB charge |

!!! success "The exam signal"

    "Reduce data transfer costs for traffic between an application and
    S3" →
    [a VPC Gateway Endpoint](../networking/vpc-connectivity-and-hybrid-networking.md#vpc-endpoints-reaching-aws-services-without-the-internet),
    removing the NAT Gateway's per-GB charge for that traffic entirely.
    "Reduce cost for a globally distributed user base pulling the same
    content repeatedly" →
    [CloudFront](../networking/cloudfront-cdn.md), since edge-cached responses don't
    re-incur origin data-transfer-out charges on every request. Placing
    resources that talk to each other constantly in the **same AZ**
    (where that's compatible with the availability requirements) avoids
    cross-AZ charges that are easy to miss until the bill arrives.

## Self-test

Answer each one from memory before opening it. The method is explained in
[How to Learn & Remember](../exam-prep/how-to-learn-and-remember.md).

??? question "Which statement best describes operational expenses (OpEx) on AWS? (a) initial setup costs (b) purchasing new hardware (c) upgrading software (d) the costs of running and maintaining a workload"

    **(d).** OpEx is the ongoing, pay-as-you-go cost of operating a
    system.

    - (a) and (b) are upfront investments → CapEx.
    - (c) is a maintenance task, not the definition of OpEx. Ongoing
      licence or support fees for it would be OpEx.

??? question "A startup doesn't know if its app will get 100 or 100,000 users. Which advantage of cloud computing helps most?"

    "Stop guessing capacity." Scale with real demand instead of buying
    servers for a guess, which is also trading fixed expense for variable
    expense.

??? question "Before migrating, a company wants an estimate of its monthly AWS bill. Which tool?"

    AWS Pricing Calculator. Cost Explorer and AWS Budgets work on spend
    that has already happened or is happening.

??? question "An app in us-east-1 reads 10 TB a month from S3 through a NAT Gateway. What cuts the cost without code changes?"

    A VPC Gateway Endpoint for S3. That traffic no longer pays the NAT
    Gateway's per-GB processing charge.

??? question "Which statement about cost allocation tags is true? (a) they work only on EC2 instances (b) they are not used for cost allocation (c) they should be applied to every resource whose cost you want to allocate (d) they allocate costs between AWS accounts"

    **(c).**

    - (a) is false: tags work on most taggable resources across
      services.
    - (b) is false: splitting cost is exactly what they are for.
    - (d) describes AWS Organizations, which splits cost per linked
      account.

??? question "A team tagged all its resources with Project=search last week. Cost Explorer still can't group by Project. Why?"

    The tag was never **activated** as a cost allocation tag. The
    management account must activate it in Billing and Cost Management.
    The tag then appears after the next data refresh, which can take up
    to 24 hours. Costs from before tagging stay untagged.

??? question "Finance sees costs split between CostCenter and costcenter in its report. What went wrong, and what prevents it?"

    Tag keys are case sensitive, so these are two different keys. An
    Organizations **tag policy** standardizes the spelling. To also
    block resources created with no tag, add an SCP that checks
    `aws:RequestTag`.

## Code Samples

No dedicated code samples for this page. For practice questions, use the
[Exam Generator](../../../exams/generator/index.html).
