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
