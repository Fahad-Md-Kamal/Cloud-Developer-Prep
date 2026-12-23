---
title: "AWS WorkSpaces: Desktop-as-a-Service"
---

# AWS WorkSpaces: Desktop-as-a-Service

**Amazon WorkSpaces** is a managed **DaaS (Desktop-as-a-Service)**
offering — AWS provisions and runs a full desktop (Windows or Linux) in
the cloud, streamed to a client app or browser, instead of that desktop
living on physical hardware a user owns. It sits next to
[EC2, AMIs & Launch Templates](compute-and-scaling.md) as another
compute delivery model: same underlying compute, just packaged as "a
desktop for one person" instead of "a server for an application."

!!! note "Version"
    Current as of November 2026. **WorkSpaces Pools** (the pooled,
    non-persistent product) stopped accepting new customers on July 31,
    2026, with support ending December 31, 2027 — AWS now directs new
    non-persistent/application-streaming needs to **WorkSpaces
    Applications** (the rebranded AppStream 2.0) instead. This page
    covers **WorkSpaces Personal**, the persistent-desktop product,
    which is unaffected.

## WorkSpaces Personal vs. WorkSpaces Applications

`WorkSpaces Personal`
:   A persistent desktop assigned to one user, like a physical PC —
    files, installed software, and settings all survive between
    sessions. This is what most "give someone a cloud desktop"
    questions actually mean.

`WorkSpaces Applications` (formerly AppStream 2.0)
:   Streams individual applications, or disposable session-based
    desktops, to many users from a shared pool — nothing persists
    between sessions. The current answer for non-persistent/pooled
    needs, now that WorkSpaces Pools is being phased out.

!!! success "The exam/interview signal"

    "Assign a persistent, personalized desktop to a named user" →
    WorkSpaces Personal. "Stream one specific application, or hand out
    disposable session desktops, to many users" → WorkSpaces
    Applications, not Pools (closed to new customers since mid-2026).

## WorkSpaces Applications (formerly AppStream 2.0)

**WorkSpaces Applications** runs a desktop application (for example
Excel, a CAD tool or an old Windows-only program) on AWS servers and
streams only the screen to the user's web browser. The user installs
nothing, and the app needs no rewrite.

- Exam questions and older docs still say **AppStream 2.0**. It is the
  same service; the documentation URL still contains `appstream2`.
- Both services belong to AWS **End User Computing (EUC)**, the AWS
  family of services that deliver desktops and apps to people.
- **Access:**
    - Any **HTML5 browser**, with nothing to install.
    - A native **WorkSpaces Applications client**, which the docs
      describe for Windows only.
- **Sign-in:** a built-in **user pool**, **SAML 2.0** federation with
  your identity provider, or a **streaming URL** generated through the
  API by your own app.
- **GPU instance types** are available for graphics-heavy apps such as
  CAD, 3D modelling, GIS (Geographic Information System) and video
  editing.

### How it fits together

1. **Image builder**: a temporary instance where you install and test
   the apps.
2. **Image**: the snapshot you create from the image builder.
3. **Fleet**: the instances, launched from the image, that run user
   sessions.
4. **Stack**: the user-facing settings on top of a fleet: which users get
   access, whether home folders are on, clipboard and file-transfer rules.

**Elastic** fleets skip the image. They mount **app blocks** (packaged
apps) onto instances that AWS manages for you.

### Fleet types

| Fleet type | How it runs | What you pay for | Pick it when |
|---|---|---|---|
| **Always-On** | Instances run all the time, even with nobody streaming | The full running fee for every instance | Users need to connect instantly |
| **On-Demand** | Unused instances wait in a stopped state; sessions take 1-2 minutes to start | The running fee while someone streams, a lower stopped-instance fee otherwise | Users can wait a minute or two, and you want to save money |
| **Elastic** | AWS manages a pool; you only set the maximum number of concurrent sessions | Only while streaming, billed per second with a 15-minute minimum | Usage is spiky or unpredictable, and you don't want to manage scaling |

You can't change a fleet's type after you create it.

### What persists

Sessions are **non-persistent by default**: every sign-in starts from a
clean instance. You can keep two things in an S3 bucket in your account:

- **Home folders.** The user's files are backed up to S3 automatically.
- **Application settings persistence**, Windows stacks only. It keeps
  things like browser favourites and toolbar customizations.

Anything else installed or changed during a session is lost. That is the
difference from **WorkSpaces Personal**, where the whole desktop persists.

### Cost

Prices are us-east-1 list prices, checked December 2026.

- **Instance fee, per hour:**
    - Windows `stream.standard.medium`: $0.10.
    - The same instance on Linux: $0.084.
- **Stopped-instance fee** (On-Demand fleets): $0.025 per hour, the same
  for every instance size.
- **Microsoft user fee (Windows only)** for the RDS SAL (Remote Desktop
  Services Subscriber Access License):
    - $4.19 per user per month, or $6.42 for multi-session fleets.
    - It is charged in full for every month a user streams at least
      once, not prorated.
    - Schools and similar institutions pay a reduced rate.
- **Linux streaming has no user fee.** Public IPv4 addresses cost extra.

### Telling it apart from the distractors

| Option | What it really is | Streams a desktop app to a browser? |
|---|---|---|
| **WorkSpaces Applications** | Streams individual apps, or non-persistent sessions | **Yes**: this is its whole job |
| **WorkSpaces Personal** | A full, persistent virtual desktop (VDI, Virtual Desktop Infrastructure) for one named user | Streams a whole desktop, not a single app |
| **Elastic Beanstalk** | A platform that deploys and scales *your own* web apps and APIs, a PaaS (Platform as a Service); see [Elastic Beanstalk](../containers-and-serverless/serverless-and-managed-compute.md#elastic-beanstalk) | No: it hosts web code, not desktop apps |
| **[Lambda](../containers-and-serverless/serverless-and-managed-compute.md#lambda-limits-concurrency-event-sources)** | Short-lived, event-driven functions | No: it runs code for at most 30 minutes and has no screen |
| **Snowball** | A shipped, rugged device for offline data transfer and edge computing (support ends December 31, 2026, see [Moving Data](../storage/storage-options-ebs-efs-fsx.md#moving-data-into-and-out-of-aws)) | No: it moves data, not desktops |
| **[Wavelength](../security-and-governance/aws-accounts-and-iam.md#extending-aws-beyond-regions-local-zones-wavelength-outposts)** | AWS compute placed inside telecom carrier networks, for low latency to mobile devices | No: it runs apps close to mobile users |

!!! success "The exam signal"

    "Run an existing desktop application **from a web browser** with no
    local install and no re-architecting" or "give students or trial
    users temporary access to a heavy app" → **WorkSpaces Applications
    (AppStream 2.0)**. "Employees need their **own persistent desktop**"
    → **WorkSpaces Personal**. A question with the words "web
    application" and "deploy and scale" points to Elastic Beanstalk, not
    either of these.

!!! tip "Memory aid: Stream vs Space"

    - **App-Stream** = you **stream** one app, like a video: watch it,
      close it, nothing stays on your device.
    - **Work-Space** = you get your own **space**, a desk you come back
      to with everything where you left it.

    "Browser + one app + no install" → Stream. "My desktop, every day" →
    Space.

## Bundles: Hardware, OS & Protocol

A **bundle** is the combination of OS plus compute/storage tier (plus,
for a custom bundle, a pre-built image) that a WorkSpace launches from.

- **Tiers** scale from `Value`/`Standard` through `Performance`,
  `Power`, `PowerPro`, up to GPU-backed `GraphicsPro`/`Graphics G4dn`/
  `G6`/`G7` for CAD (Computer-Aided Design) or ML workstation use cases.
- **OS choice**: Windows (Server-licensed, included; or Windows 10/11
  **BYOL (Bring Your Own License)**), or Linux (Ubuntu, Rocky Linux,
  RHEL — Amazon Linux 2 is deprecated, EOL June 2026).
- **Protocol**: **DCV** (Amazon's own streaming protocol) is now the
  default across current bundles; **PCoIP** is being retired — no new
  PCoIP customers accepted after July 2026, full end-of-support October
  2027, with existing ones migrated to DCV at no extra cost.
- A **custom image** captures just the OS/software/settings from a
  running WorkSpace; a **custom bundle** pairs that image with a
  specific hardware tier, so every new WorkSpace launched from it is
  identical — the WorkSpaces answer to "keep 200 desktops consistent"
  without configuring each one by hand.

## Running Mode: AlwaysOn vs. AutoStop

`AlwaysOn`
:   Flat monthly fee, unlimited usage. Best for a full-time primary
    desktop — someone on it most of the working day, every day.

`AutoStop`
:   Small monthly base fee plus an hourly rate while running; stops
    (pausing the hourly charge) after a configurable idle delay once
    disconnected. Best for occasional or part-time use, where paying
    only for active hours comes out cheaper.

!!! success "The exam signal"

    "Minimize cost for a desktop used only a few hours a week" →
    AutoStop. "User is on it all day, every day" → AlwaysOn is cheaper
    past the break-even point (AutoStop's hourly rate × expected hours
    vs. AlwaysOn's flat fee).

## Directories: How Users Authenticate

Every WorkSpace is tied to a **directory** that stores user and
WorkSpace information and handles sign-in — WorkSpaces itself doesn't
manage identity.

- **Simple AD** — AWS-managed, free to use with WorkSpaces. Moved to
  maintenance mode in July 2026 (existing customers unaffected, but new
  customers can no longer create one) — previously the quick-setup
  default, now a declining option.
- **AD Connector** — a proxy to an existing on-premises **Active
  Directory (AD)**, for organizations that already run one and want
  WorkSpaces to authenticate against it directly instead of duplicating
  users.
- **AWS Managed Microsoft AD** — a real, AWS-hosted Microsoft AD
  domain — the option when WorkSpaces needs full AD feature support
  (Group Policy, trusts) without an existing on-premises AD to connect
  to.
- WorkSpaces can also authenticate through **IAM Identity Center** for
  directories that WorkSpaces itself manages, rather than through
  Directory Service at all.

## Volumes & Networking

- Each WorkSpace has a **root volume** (the OS and installed software)
  and a separate **user volume** (the user's own files/profile) — kept
  logically apart so a rebuild can reset the OS volume without
  necessarily touching user data, depending on the exact action taken.
- Each WorkSpace sits in a VPC, with two network interfaces: one for
  WorkSpaces' own management/streaming traffic, one acting as the
  WorkSpace's actual presence on the VPC (same subnets as the
  directory) — see [VPC & Subnet Design](../networking/aws-networking-vpc.md) for the
  networking primitives this builds on.
- Client traffic is HTTPS (port 443) for authentication, plus a
  streaming port (4195 for DCV, 4172 for the legacy PCoIP) for the
  actual desktop pixels.

## Lifecycle & Data Protection

- Deleting, rebuilding, or migrating a WorkSpace affects the root and
  user volumes differently depending on the exact action — don't assume
  data survives (or is wiped) without checking the specific operation
  first.
- Encryption, via **KMS (Key Management Service)**, applies to both
  volumes if enabled at launch — it can't be turned on retroactively for
  an already-running WorkSpace.
- Treat WorkSpaces user-volume backup like any other stateful resource:
  confirm what's actually covered before relying on it, rather than
  assuming EC2-style backup habits carry over automatically.

## Self-test

Answer each one from memory before opening it. The method is explained in
[How to Learn & Remember](../exam-prep/how-to-learn-and-remember.md).

??? question "Which AWS service lets users run desktop applications in a web browser without installing anything locally? (a) Amazon WorkSpaces (b) Amazon AppStream 2.0 (c) AWS Elastic Beanstalk (d) AWS Lambda"

    **(b) AppStream 2.0**, now called WorkSpaces Applications.

    - (a) gives each user a full persistent desktop, not single apps.
    - (c) deploys your own web applications.
    - (d) runs short functions with no screen.

??? question "A university runs a CAD lab. Students use the app for a few hours each week, at unpredictable times, and must not keep files on lab machines. Which service and fleet type?"

    WorkSpaces Applications with an **Elastic** (or On-Demand) fleet and
    GPU instances. Elastic bills per second, with a 15-minute minimum,
    only while a student is streaming. Turn on home folders if students
    need to keep their work between sessions.

??? question "A company wants employees to use a full, persistent Windows or Linux desktop from laptops and tablets, with files and settings kept between sessions. Which service? (a) WorkSpaces (b) AppStream 2.0 (c) Snowball (d) Wavelength"

    **(a) WorkSpaces** (WorkSpaces Personal), a managed VDI (Virtual
    Desktop Infrastructure) service with a persistent desktop.

    - (b) streams single apps to a browser and doesn't persist the
      desktop.
    - (c) ships physical devices for offline data transfer.
    - (d) places compute in telecom carrier networks for mobile users.

??? question "Users complain that their app settings disappear after every WorkSpaces Applications session. Why, and what fixes it?"

    Sessions are non-persistent by default. On a Windows stack, turn on
    **application settings persistence**; for files, turn on **home
    folders**. Both are stored in S3 in your account.

??? question "A support team needs instant access to a streamed app at 9 a.m. every day, with no 1-2 minute wait. Which fleet type?"

    **Always-On.** On-Demand instances wait in a stopped state and take
    1-2 minutes to start a session.

??? question "An accountant works in the same Windows desktop all day, every day, with personal files and installed tools. AppStream or WorkSpaces?"

    **WorkSpaces Personal**, probably in AlwaysOn mode. The whole desktop
    persists. WorkSpaces Applications would reset everything except home
    folders and app settings at each sign-in.

## Code Samples

No dedicated code samples for this page: WorkSpaces and WorkSpaces
Applications are set up mostly in the console. For practice questions,
use the [Exam Generator](../../../exams/generator/index.html).
