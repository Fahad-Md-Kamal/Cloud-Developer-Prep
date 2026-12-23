---
title: "AWS CloudFormation: Infrastructure as Code on AWS"
---

# AWS CloudFormation: Infrastructure as Code on AWS

**AWS CloudFormation** is AWS's own IaC (Infrastructure as Code) service:
you write a text file describing the AWS resources you want, and
CloudFormation creates, updates or deletes them **as one unit** called a
*stack*. It does the same job as Terraform, which this site covers in
[its own track](../../../devops/terraform/terraform-fundamentals.md), but it is
built into AWS and is what AWS certification exams test.

- This page covers the mechanism (stacks, templates, change sets,
  rollback, drift), the exam-tested features (StackSets, nested stacks,
  DeletionPolicy, helper scripts), CDK and SAM, and how it compares with
  Terraform.
- It does not cover every resource type or every intrinsic function.
  The [CloudFormation template reference](https://docs.aws.amazon.com/AWSCloudFormation/latest/TemplateReference/introduction.html)
  is the full list.

!!! note "Version"

    CloudFormation is a managed service with no version to install. The
    template format version is still `2010-09-09`, the only valid value.
    Terraform figures on this page refer to Terraform 1.17 (latest stable
    release, December 2026).

## 1. "What is a stack, and what does CloudFormation actually do with a template?"

**Answer:**

- **Template:** a YAML or JSON file listing resources and their
  settings. It is the *desired state*.
- **Stack:** one deployed copy of a template. CloudFormation tracks every
  resource it created for that stack, so the stack *is* the state. There
  is no state file for you to store, lock or protect.
- **What happens on deploy:**
    1. CloudFormation reads the template and works out the order from
       references (a subnet before the instance that uses it).
    2. It calls the AWS APIs to create resources, in parallel where it
       can.
    3. It records each resource's physical ID (for example `i-0abc...`)
       against its *logical ID* in the template (for example
       `WebServer`).
- **On update:** it compares the new template to the stack and changes
  only what differs. Some property changes update in place. Others force
  a *replacement*: a new resource is created and the old one deleted.
- **On delete:** deleting the stack deletes every resource in it, unless
  a `DeletionPolicy` says otherwise (§5).
- **Cost:** no extra charge for `AWS::*` resources. You pay only for the
  resources themselves. Third-party registry extensions are charged per
  handler operation.

## 2. "What does a template look like?"

```yaml
AWSTemplateFormatVersion: "2010-09-09"
Description: One S3 bucket and an EC2 instance that can read it

Parameters:                  # inputs supplied at deploy time
  Env:
    Type: String
    AllowedValues: [dev, prod]

Conditions:                  # true/false values computed from inputs
  IsProd: !Equals [!Ref Env, prod]

Resources:                   # the only required section
  DataBucket:
    Type: AWS::S3::Bucket
    DeletionPolicy: Retain   # keep the bucket if the stack is deleted
    Properties:
      BucketName: !Sub "demo-data-${Env}-${AWS::AccountId}"

  WebServer:
    Type: AWS::EC2::Instance
    Properties:
      InstanceType: !If [IsProd, m7g.large, t4g.micro]
      ImageId: "{{resolve:ssm:/aws/service/ami-amazon-linux-latest/al2023-ami-kernel-default-arm64}}"

Outputs:                     # values shown after deploy, or exported
  BucketArn:
    Value: !GetAtt DataBucket.Arn
    Export:
      Name: !Sub "${AWS::StackName}-BucketArn"
```

- **Sections:** `Parameters`, `Mappings` (lookup tables), `Conditions`,
  `Resources` (required), `Outputs`. Also `Metadata`, `Rules` and
  `Transform` (used by SAM, §7).
- **Intrinsic functions** you will meet most:
    - `!Ref`: a parameter's value, or a resource's main ID.
    - `!GetAtt`: another attribute of a resource, such as an ARN (Amazon
      Resource Name).
    - `!Sub`: build a string with `${...}` placeholders.
    - `!If`, `!Equals`: choose a value from a condition.
    - `!FindInMap`: read from `Mappings`, for example an AMI (Amazon
      Machine Image) per Region.
    - `!ImportValue`: read another stack's exported output (§4).
- **Pseudo parameters:** `AWS::Region`, `AWS::AccountId`,
  `AWS::StackName` are filled in for you, so templates don't hardcode
  them.
- **Dynamic references:** `{{resolve:ssm:...}}` and
  `{{resolve:secretsmanager:...}}` read values at deploy time, so secrets
  never sit in the template.

## 3. "How do I change a running stack safely, and what if the change fails?"

**Answer:**

- **Change set:** a preview of an update, the same idea as
  `terraform plan`. It lists each resource that will be added, modified
  or removed, and whether a modify means **Replacement: True**. Read
  that column: replacing a database means a new, empty database unless
  you planned for it.
- **Automatic rollback:** if any resource fails during create or update,
  CloudFormation undoes the whole operation and returns the stack to its
  last working state. That is the "all-or-nothing" guarantee Terraform
  does not give.
    - On a failed *create*, rollback deletes what was made. You can turn
      this off (`--disable-rollback`) to inspect the failure.
    - `UPDATE_ROLLBACK_FAILED` means even the rollback failed (often a
      resource changed by hand). Fix the cause, then use **Continue
      update rollback**.
- **Stack policy:** a JSON policy that blocks updates to chosen
  resources, for example "never replace the production database".
- **Termination protection:** stops the whole stack from being deleted
  by mistake.
- **Drift detection:** compares real resources with what the stack
  expects and reports manual changes ("someone edited the security group
  in the console"). It **detects** drift, it does not fix it. You fix it
  by updating the template or reverting the manual change.

### Drift detection in more depth

**Drift** is the gap between what the stack *expects* (the template plus
its parameters) and what the resource *really* looks like, usually
because someone changed it by hand in the console or CLI.

```bash
# Start a check (runs in the background, returns an ID)
aws cloudformation detect-stack-drift --stack-name demo-app

# Is it done, and did the stack drift?
aws cloudformation describe-stack-drift-detection-status \
  --stack-drift-detection-id <id-from-above>

# Which resources and properties differ?
aws cloudformation describe-stack-resource-drifts --stack-name demo-app \
  --stack-resource-drift-status-filters MODIFIED DELETED
```

- **Resource statuses:** `IN_SYNC`, `MODIFIED` (a property differs),
  `DELETED` (the resource is gone), `NOT_CHECKED` (this resource type
  doesn't support drift detection).
- **Only properties you set are checked.** A property left at its
  default isn't compared. To track it, set it explicitly in the
  template, even to the default value.
- **Nested stacks are not included** when you check the parent. Run
  detection on each nested stack directly.
- **It never changes anything.** To fix drift, either update the
  template to match the change you want to keep, or undo the manual
  change, then deploy again.
- **Run it on a schedule:** the AWS Config managed rule
  `cloudformation-stack-drift-detection-check` flags drifted stacks
  automatically. StackSets have their own drift detection across all
  stack instances.
- **Terraform's version of this** is `terraform plan` showing changes
  you didn't make. See
  [Terraform drift detection](../../../devops/terraform/terraform-operating-in-production.md#drift-detection).

## 4. "How do stacks share values and reuse pieces?"

**Answer:**

- **Cross-stack references:** stack A `Export`s an output, stack B reads
  it with `!ImportValue`. Typical split: a long-lived network stack
  exports VPC and subnet IDs, and app stacks import them.
    - While any stack imports a value, the exporting stack can't delete
      or change that export.
- **Nested stacks:** a resource of type `AWS::CloudFormation::Stack`
  points to another template. Use them to reuse a component (a standard
  ALB setup) inside one parent stack. The parent deploys and rolls back
  all children together.
- **Rule of thumb:**
    - Separate lifecycles, owned by different teams → cross-stack
      references.
    - Reusable building block, deployed together → nested stacks.

## 5. "Which resource attributes keep data safe and control the order of creation?"

**Answer:**

- **`DeletionPolicy`:** what happens to a resource when it leaves the
  stack:
    - `Delete` (the default for most resources).
    - `Retain`: keep it, and stop managing it.
    - `Snapshot`: take a final snapshot, then delete. Works for
      resources that support snapshots, such as RDS (Relational Database
      Service) instances and EBS volumes.
    - `RetainExceptOnCreate`: keep it, unless the stack's *first*
      create failed (then clean it up).
- **`UpdateReplacePolicy`:** the same choices, applied to the *old*
  resource when an update replaces it.
- **`DependsOn`:** forces an order when there is no reference to infer
  it from.
- **`CreationPolicy` with `cfn-signal`:** makes CloudFormation wait
  until the instance itself reports "my software is installed and
  running" before marking it complete. Without it, an instance counts as
  done the moment it boots.
- **Helper scripts:** `cfn-init` (install packages and files described
  in the template's metadata), `cfn-signal` (report success or failure),
  `cfn-hup` (pick up metadata changes on a running instance).

## 6. "How do I deploy the same stack to many accounts and Regions?"

**Answer:**

- **StackSets:** one template, deployed as *stack instances* into many
  accounts and Regions in one operation.
- **Two permission models:**
    - *Self-managed:* you create the IAM roles in each target account.
    - *Service-managed:* works with
      [AWS Organizations](../security-and-governance/aws-organizations-and-control-tower.md).
      You target an OU (Organizational Unit), and new accounts added to
      it get the stack automatically.
- **Typical uses:** a baseline in every account (CloudTrail, Config
  rules, an audit IAM role), or the same app in several Regions.
- **Controls:** maximum concurrent accounts and failure tolerance, so a
  bad template doesn't break all accounts at once.

### AWS Service Catalog

**AWS Service Catalog** is an internal "app store" for infrastructure.
Platform admins publish approved templates, and other teams launch them
in a few clicks, without needing IAM rights to create the underlying
resources themselves.

- **Product:** one approved template (CloudFormation, or Terraform)
  with versions, for example "standard encrypted S3 bucket" or "team
  VPC".
- **Portfolio:** a group of products, shared with chosen IAM users,
  groups or roles, or with other accounts through Organizations.
- **Provisioned product:** what a user gets when they launch a product.
  Behind the scenes it is a CloudFormation stack (or a Terraform run).
- **Constraints** control how products are used:
    - *Launch constraint:* the IAM role Service Catalog uses to create
      the resources. This is why end users need no direct permissions.
    - *Template constraint:* limits parameter values, for example only
      small instance types.
    - *Notification constraint:* sends stack events to an SNS (Simple
      Notification Service) topic.
    - *Stack set constraint:* allows deploying the product across
      accounts and Regions with StackSets.
    - *Tag update constraint:* whether users may change tags after
      launch.
- **Why it exists:** self-service with guard rails. Teams move fast, but
  only with approved, compliant setups.
- **Exam signal:** "let developers launch only approved, pre-configured
  resources without giving them broad IAM permissions" → Service
  Catalog with a launch constraint.

## 7. "What are CDK and SAM, and how do they relate to CloudFormation?"

**Answer:**

- **Both are layers on top of CloudFormation.** They turn something
  shorter or more convenient into a normal CloudFormation template.
  Deploying, rollback, change sets and drift detection are still
  CloudFormation.
- **AWS CDK (Cloud Development Kit):** infrastructure written in a
  programming language. Best for large or repetitive infrastructure.
- **AWS SAM (Serverless Application Model):** a shorter YAML format plus
  a CLI (Command Line Interface) for serverless apps. Best for Lambda
  and API Gateway projects.

!!! note "Version"

    AWS CDK v2 (latest release 2.279.0, December 2026) and SAM CLI
    1.176.0 (December 2026). CDK v1 reached end of support in 2023. Its
    many `@aws-cdk/...` packages became one `aws-cdk-lib` package in v2.

### AWS CDK in more depth

```python
# app.py  (CDK v2, Python)
from aws_cdk import App, Stack, Duration, RemovalPolicy
from aws_cdk import aws_s3 as s3, aws_lambda as lambda_
from constructs import Construct

class DemoStack(Stack):
    def __init__(self, scope: Construct, id: str, **kwargs):
        super().__init__(scope, id, **kwargs)

        bucket = s3.Bucket(self, "Data",
            encryption=s3.BucketEncryption.S3_MANAGED,
            removal_policy=RemovalPolicy.RETAIN)       # = DeletionPolicy: Retain

        fn = lambda_.Function(self, "Reader",
            runtime=lambda_.Runtime.PYTHON_3_13,
            handler="index.handler",
            code=lambda_.Code.from_asset("lambda"),
            timeout=Duration.seconds(10))

        bucket.grant_read(fn)   # writes the least-privilege IAM policy for you

app = App()
DemoStack(app, "demo-app")
app.synth()
```

- **Building blocks:**
    - *App:* the whole program. It holds one or more stacks.
    - *Stack:* becomes one CloudFormation stack.
    - *Construct:* any reusable piece, from one resource to a whole
      architecture.
- **Three construct levels:**
    - *L1:* `CfnBucket` and friends, a 1-to-1 copy of the CloudFormation
      resource. Every property, no help.
    - *L2:* `s3.Bucket`, with safe defaults and helper methods such as
      `grant_read()`. This is what you use most.
    - *L3 (patterns):* a whole architecture in one line, for example
      `ApplicationLoadBalancedFargateService` (load balancer, ECS
      service, task definition, security groups).
- **Workflow:**
    - `cdk bootstrap`: run once per account and Region. It creates the
      `CDKToolkit` stack (an S3 bucket and ECR (Elastic Container
      Registry) repository for assets, plus deploy roles).
    - `cdk synth`: writes the template to the `cdk.out/` folder. Nothing
      is deployed.
    - `cdk diff`: compares your code with the deployed stack, like a
      change set.
    - `cdk deploy`: uploads assets (Lambda code, Docker images), then
      deploys through CloudFormation. `cdk destroy` deletes the stack.
- **Gotchas:**
    - "`cdk deploy` fails, bootstrap stack missing" → run `cdk bootstrap`
      in that account and Region.
    - Changing a construct's ID (the second argument) makes a new
      logical ID, so CloudFormation **replaces** the resource. Treat IDs
      of stateful resources as permanent.
    - Code runs only at *synth* time. Loops and `if` statements decide
      what goes in the template. They do not run in AWS.
- **CDK vs Terraform:** both can use loops and modules, but CDK keeps
  CloudFormation's managed state and rollback. Terraform keeps its own
  state file and supports many providers (§8).

### AWS SAM in more depth

```yaml
AWSTemplateFormatVersion: "2010-09-09"
Transform: AWS::Serverless-2016-10-31     # turns this into a SAM template

Globals:                                  # shared settings for every function
  Function:
    Runtime: python3.13
    Timeout: 10

Resources:
  OrdersTable:
    Type: AWS::Serverless::SimpleTable    # a DynamoDB table with a simple key

  GetOrder:
    Type: AWS::Serverless::Function
    Properties:
      Handler: app.handler
      CodeUri: src/
      Policies:
        - DynamoDBReadPolicy:             # a SAM policy template
            TableName: !Ref OrdersTable
      Events:
        Api:
          Type: HttpApi                   # creates an API Gateway HTTP API
          Properties:
            Path: /orders/{id}
            Method: get
      AutoPublishAlias: live              # safe, gradual deploys
      DeploymentPreference:
        Type: Canary10Percent5Minutes
```

- **How it works:** the `Transform` line tells CloudFormation to expand
  each `AWS::Serverless::*` resource. The ~25 lines above become a Lambda
  function, IAM role, API Gateway HTTP API, routes, permissions and a
  DynamoDB table.
- **Main resource types:** `Function`, `Api` (REST API), `HttpApi`,
  `SimpleTable`, `LayerVersion`, `StateMachine` (Step Functions).
- **Policy templates:** short named policies such as
  `DynamoDBReadPolicy` or `S3ReadPolicy`, scoped to one resource,
  instead of hand-written IAM.
- **SAM CLI workflow:**
    - `sam init`: start from a project template.
    - `sam build`: install dependencies and package the code.
    - `sam local invoke` / `sam local start-api`: run functions or the
      API on your machine in a Docker container that mimics Lambda.
    - `sam deploy --guided`: first deploy, asks questions and saves
      answers in `samconfig.toml`.
    - `sam sync --watch`: pushes code changes to a dev stack in seconds
      while you edit. For development only.
    - `sam logs`: tail a function's CloudWatch logs.
- **Safe deployments (an exam favourite):** `AutoPublishAlias` plus
  `DeploymentPreference` makes SAM use CodeDeploy to shift traffic
  gradually:
    - *Canary:* 10% first, the rest after a wait.
    - *Linear:* a fixed percentage more every few minutes.
    - *AllAtOnce*.
    - CloudWatch alarms can trigger automatic rollback.

### CDK, SAM or plain CloudFormation?

| Situation | Pick |
|---|---|
| Lambda + API Gateway + DynamoDB app, want local testing | SAM |
| Large or repetitive infrastructure, team prefers code | CDK |
| Small, stable template, or a team that must read raw YAML | Plain CloudFormation |
| CDK app, but want to test Lambdas locally | Both: SAM CLI can run functions from CDK output |

- **Exam signals:**
    - "Define infrastructure in a programming language the developers
      already know" → CDK.
    - "Package, test locally and deploy a serverless application" → SAM.
    - "Shift Lambda traffic gradually with automatic rollback" → SAM
      with CodeDeploy deployment preferences.

!!! tip "Memory aid: CDK and SAM"

    **Both compile to CloudFormation. CDK = Code. SAM = Serverless
    shorthand plus local testing.**

    - CDK: L1 = raw, L2 = sensible defaults, L3 = whole pattern.
      Bootstrap once, then synth → diff → deploy.
    - SAM: `Transform` line + `AWS::Serverless::*` → build → local →
      deploy. Canary / Linear / AllAtOnce via CodeDeploy.

## 8. "CloudFormation or Terraform?"

Both are declarative IaC tools: you describe the end state, and the tool
works out what to create, change or delete. The differences are scope,
state and failure handling.

| | CloudFormation | Terraform |
|---|---|---|
| Scope | AWS (plus registry extensions) | Many providers: AWS, Azure, GCP (Google Cloud Platform), GitHub, Datadog, Kubernetes ... |
| Language | YAML / JSON, or CDK / SAM on top | HCL (HashiCorp Configuration Language) |
| State | Kept by the service, per stack | A state file you store and lock, usually in S3 ([state guide](../../../devops/terraform/terraform-state-environments-and-regions.md)) |
| Preview | Change set | `terraform plan` |
| Failed change | Automatic rollback to the last good state | Stops where it failed; resources already created stay, and you fix and re-run `apply` |
| Multi-account / Region | StackSets | Provider aliases, workspaces or a wrapper tool |
| New AWS features | Usually supported at launch | Usually quick, sometimes a short lag |
| Licence | AWS service | BSL (Business Source License) since 1.6; OpenTofu is the open-source fork |

- **Terraform's state file** gives fast diffs and wiring across many
  providers, but you must protect it: locking, backups, and secrets that
  end up stored inside it.
- **Terraform locking update:** the S3 backend now locks with
  `use_lockfile = true`. The older DynamoDB lock table is deprecated, so
  material that says "S3 + DynamoDB" is out of date. See
  [Migrating dynamodb_table to use_lockfile](../../../devops/terraform/terraform-state-environments-and-regions.md#migrating-dynamodb_table-to-use_lockfile).
- **Exam rule:** AWS exams treat CloudFormation as *the* IaC answer.
  "Native", "StackSets", "drift detection", "Service Catalog" →
  CloudFormation. "Must also manage non-AWS platforms" → Terraform.
- **In real teams:** many AWS-only shops still pick Terraform for its
  ecosystem and module registry. Both are valid; pick one per codebase.

### What "cloud-agnostic tooling" means

A **cloud-agnostic** tool works the same way no matter which cloud or
platform it manages. The opposite is a **cloud-native** (or
provider-specific) tool, built for one cloud only.

| Cloud-native (one provider) | Cloud-agnostic (many) |
|---|---|
| AWS CloudFormation, CDK, SAM | Terraform / OpenTofu (via providers) |
| Azure Resource Manager (ARM) and Bicep | Pulumi (IaC in general-purpose languages) |
| Google Cloud Deployment Manager | Kubernetes manifests and Helm charts, Ansible |

- **Why teams want it:** one tool, one workflow and one skill set across
  AWS, Azure, GCP and SaaS (Software as a Service) platforms such as
  GitHub or Datadog. It also lowers *vendor lock-in*: depending so much on
  one provider that leaving becomes very expensive.
- **The catch:** the *tool* is agnostic, but your *code* is not.
  `aws_instance` in Terraform can't create a Google Cloud VM. Moving
  clouds still means rewriting those resources. You just keep the same
  language, workflow and state handling.
- **The trade-off:** cloud-native tools usually support new provider
  features first and are tightly integrated (for example CloudFormation
  rollback, StackSets, Service Catalog). Cloud-agnostic tools trade
  some of that for breadth.
- **Exam signal:** "manage resources across AWS *and* other clouds or
  SaaS tools with one IaC tool" → Terraform. Anything AWS-only → the
  AWS-native answer.

!!! tip "Memory aid: CloudFormation in one line"

    **CloudFormation = AWS keeps the state, and a failed change rolls
    back by itself.**

    - Terraform = you keep the state, and a failed change stops halfway.
    - Change set = "plan". Drift detection = "who touched it by hand?"
      (detects, doesn't fix). StackSets = "every account, every Region".
    - DeletionPolicy: **R**etain, **S**napshot, **D**elete, "**R**ead
      **S**ome **D**ocs".

## 9. "How does AI change day-to-day IaC work?"

**Answer:**

- AI assistants write CloudFormation, CDK and Terraform quickly, and are
  often asked about in interviews ("how do you use AI for
  infrastructure?").
- The risk is a confident template that replaces a database or opens a
  security group to the internet. The guard rails are the ones on this
  page: always read the **change set** (or `plan`) before deploying, set
  `DeletionPolicy` on stateful resources, and run a linter such as
  `cfn-lint` in CI.
- A good interview answer: "AI drafts it, I review the change set and the
  IAM permissions, and CI enforces lint and policy checks."

## 10. Self-test

Answer each one from memory before opening it. The method is explained in
[How to Learn & Remember](../exam-prep/how-to-learn-and-remember.md).

??? question "A company must deploy the same security baseline to every account in its organization, including accounts created later. What do you use?"

    CloudFormation StackSets with service-managed permissions, targeting
    the organization's OUs. New accounts in those OUs get the stack
    automatically.

??? question "Someone changed a security group in the console. How do you find out which resources no longer match their stack?"

    Run drift detection on the stack. It reports the difference but does
    not fix it.

??? question "An update to a production stack would replace the RDS instance. How would you have seen that before deploying, and how do you protect the data?"

    A change set shows "Replacement: True" for the database. Protect it
    with `DeletionPolicy` and `UpdateReplacePolicy` set to `Snapshot`
    (or `Retain`), and a stack policy that blocks replacing it.

??? question "An EC2 instance is marked CREATE_COMPLETE, but the app on it isn't installed yet and the next resource fails. How do you make CloudFormation wait?"

    Add a `CreationPolicy` and call `cfn-signal` at the end of the
    instance's setup. The stack waits for the signal, or fails after the
    timeout.

??? question "A team must manage AWS, GitHub repositories and Datadog monitors from one IaC tool. CloudFormation or Terraform?"

    Terraform. It has providers for all three. CloudFormation targets
    AWS.

??? question "Developers must be able to launch an approved RDS setup themselves, but must not get IAM permissions to create RDS instances directly. What do you use?"

    AWS Service Catalog. Publish the template as a product in a portfolio
    shared with the developers, and add a launch constraint so Service
    Catalog creates the resources with its own IAM role.

??? question "Drift detection says a security group is IN_SYNC, but someone changed a property you never set in the template. Why wasn't it caught?"

    Drift detection compares only properties set explicitly in the
    template or parameters. Set the property explicitly (even to its
    default) to have it tracked.

??? question "Terraform is called cloud-agnostic. Can the same Terraform code create the same server on AWS and on Google Cloud?"

    No. The tool and workflow are shared, but resources are
    provider-specific (`aws_instance` vs `google_compute_instance`), so
    the code must be rewritten for each cloud.

??? question "`cdk deploy` fails in a new account with an error about a missing bootstrap stack or assets bucket. What do you run?"

    `cdk bootstrap` in that account and Region. It creates the
    `CDKToolkit` stack with the S3 bucket, ECR repository and roles that
    CDK deploys need.

??? question "A Lambda release must send 10% of traffic to the new version for 5 minutes, then the rest, and roll back if errors rise. How with SAM?"

    `AutoPublishAlias` plus `DeploymentPreference` of type
    `Canary10Percent5Minutes`, with CloudWatch alarms. SAM sets up
    CodeDeploy to shift traffic and roll back.

??? question "A developer renamed a construct ID in CDK, and the deploy wants to replace the production database. Why?"

    The construct ID makes the CloudFormation logical ID. A new ID looks
    like a new resource, so CloudFormation creates a new one and deletes
    the old one. Keep IDs of stateful resources unchanged.

??? question "Several app stacks need the VPC ID created by a network stack. How do they get it?"

    The network stack exports the VPC ID as an output, and each app stack
    reads it with `!ImportValue`.

## 11. Interview Questions You're Likely to Get Asked

**Basics**

- "What happens when a CloudFormation update fails halfway?" — expects
  automatic rollback to the last good state, and
  `UPDATE_ROLLBACK_FAILED` with Continue update rollback, §3.
- "Where does CloudFormation keep state, compared with Terraform?" —
  expects "in the service, per stack" vs "a state file you store and
  lock", §1 and §8.

**Safety**

- "How do you stop a deploy from deleting production data?" — expects
  change sets, `DeletionPolicy` / `UpdateReplacePolicy`, stack policy,
  termination protection, §3 and §5.
- "What is drift and how do you handle it?" — expects drift detection,
  then fixing either the template or the resource, §3.

**Scale**

- "How would you roll out a baseline to 200 accounts?" — expects
  StackSets with Organizations, service-managed permissions, concurrency
  and failure tolerance, §6.
- "When do you choose nested stacks vs cross-stack references?" —
  expects same lifecycle vs separate lifecycles, §4.

**Tooling**

- "CDK, SAM or raw CloudFormation?" — expects all three end as
  CloudFormation; CDK for code and constructs, SAM for serverless, §7.
- "What are L1, L2 and L3 constructs?" — expects raw CloudFormation
  mapping, curated defaults with helpers, whole-architecture patterns,
  §7.
- "How do you deploy a Lambda safely?" — expects SAM
  `AutoPublishAlias` + CodeDeploy canary or linear with alarm-based
  rollback, §7.
- "CloudFormation or Terraform for an AWS-only company?" — expects the
  trade-offs (state, rollback, multi-provider, ecosystem), not a single
  "right" answer, §8.

## Code Samples

No dedicated code samples for this page. The template in §2 is a
complete template (it needs a default VPC in the Region, and it was not
run for this page). Deploy it with:

```bash
aws cloudformation deploy \
  --template-file template.yaml \
  --stack-name demo-app \
  --parameter-overrides Env=dev
```

For practice questions, use the
[Exam Generator](../../../exams/generator/index.html) in "AWS service
deep dive" mode with AWS CloudFormation.
