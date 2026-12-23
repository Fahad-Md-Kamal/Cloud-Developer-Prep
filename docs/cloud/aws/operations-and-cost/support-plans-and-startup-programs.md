---
title: "AWS Support Plans, Startup Credits & Help Programs"
---

# AWS Support Plans, Startup Credits & Help Programs

AWS sells help as well as services: support plans, credits for new
companies, experts for hire and managed operations. Exam questions name
four of these side by side. Sort them by one question: **who does the
work, and who pays?**

!!! note "Version"

    Checked against AWS pages in December 2026.

    - **The support plan lineup is changing.** Developer Support,
      Business Support and Enterprise On-Ramp are discontinued on
      **January 1, 2027**. The current plans are Basic, **Business
      Support+**, **Enterprise Support** and **Unified Operations**.
    - Exam material may still use the old names, so both are covered.
    - I couldn't read the page for **AWS IQ** (see §3), and AWS's two
      Activate pages disagree on the starter credit amount (see §2).

## 1. "What do the AWS Support plans give you, and which one fits?"

**Answer:** The plan decides how fast an AWS engineer answers and how
much personal help you get. It does not change what any service does.

| Plan | Who it's for | What you get |
|---|---|---|
| **Basic** | Everyone, free | 24/7 help with account and billing questions, forums and documentation, service health information. No technical support cases. |
| **Business Support+** | Production workloads | From $29 a month per account. 24/7 phone, web and chat, AI-assisted help, and full Trusted Advisor (500+ checks). Response in under 30 minutes when a business-critical system is down, under 1 hour for production down. |
| **Enterprise Support** | Business-critical workloads across an organization | From $5,000 a month. A designated **TAM (Technical Account Manager)**, a 15-minute response for critical cases, and AWS Security Incident Response at no extra cost. |
| **Unified Operations** | Mission-critical workloads | Adds Domain Specialist Engineers, 24/7 workload monitoring and Incident Management Engineers, with a response under 5 minutes. No price was shown on AWS's pages. |

- **The old plans, still seen in exam questions:**
    - **Developer:** for testing and early projects, with business-hours
      email access to support engineers.
    - **Business:** for production, with 24/7 access and the full set of
      Trusted Advisor checks.
    - **Enterprise On-Ramp** and **Enterprise:** add a TAM (the TAM is
      the clue for Enterprise).
    - They are discontinued January 1, 2027, but the idea behind each
      one survives in the new plans.
- **A TAM is a person at AWS who knows your workloads.** The clue "a
  named technical contact who reviews our architecture" points to
  the Enterprise-level plans.
- **Cost:** support is billed as a percentage or minimum per account. AWS
  Budgets can include support charges in a budget; see
  [AWS Budgets](../storage/storage-and-observability.md#aws-budgets-cost-alerts-tracking).

### What a TAM does, and what they don't

A **TAM (Technical Account Manager)** is a proactive **advisor**, not a
ticket solver. Only Enterprise Support and Unified Operations include
one. Business Support+ does not.

- **Advice and reviews:** leads Well-Architected reviews and gives
  architecture guidance across security, reliability, performance, cost
  and operations.
- **Cost and usage:** gives FinOps (cloud financial management)
  guidance and uses Trusted Advisor, including **Trusted Advisor
  Priority**, which is for Enterprise Support customers. This is the
  usual exam answer: the TAM helps you **optimize billing and usage**.
- **Big events:** reviews readiness and capacity before a launch, helps
  during it and leads a review afterwards.
- **Coordination:** brings in AWS specialists when needed, and escalates
  your case to the **Support Engineers**, who investigate and resolve
  technical cases. Business Support+ and above include 24/7 access to
  them.
- **Not a TAM's defining job:** Agile coaching, a training catalogue,
  or fixing each ticket by hand. AWS's pages describe escalation to
  Support Engineers, and I found no statement that TAMs resolve cases
  themselves.

### Trusted Advisor: the plan decides how much you see

**Trusted Advisor** scans your account and recommends improvements in six
categories: cost optimization, performance, security, fault tolerance,
service limits and operational excellence.

- **Basic (and Developer):**
    - All **service limits** checks.
    - Six checks in security and fault tolerance: public EBS snapshots,
      public RDS snapshots, S3 bucket permissions, MFA (Multi-Factor
      Authentication) on the root account, unrestricted security
      group ports, and STS (Security Token Service) global endpoint use.
- **Business Support+, Enterprise Support and Unified Operations:** all
  checks, plus access through the API and CLI (Command Line Interface).

!!! success "The exam signal"

    "Full Trusted Advisor checks" or "24/7 phone support for production"
    → a **Business-level plan or higher**. "A designated TAM" →
    **Enterprise Support or above**. "Only account and billing
    help, free" → **Basic**.

## 2. "How can a startup get free AWS credits and training?"

**Answer:** **AWS Activate**, AWS's program for early-stage companies. It
gives credits, expert guidance and partner offers.

- **Two tiers:**
    - **Founders:** for startups without an investor or accelerator
      behind them.
    - **Portfolio:** for startups backed by an approved **Activate
      Provider** (an accelerator, angel investor or venture capital
      firm). It offers **up to $200,000** in credits.
    - Credits are money off the AWS bill. They are not free usage of one
      service.
- **The Founders amount is unclear.** AWS's two pages disagree on it. One
  says "up to $5,000, starting with $1,000". The other lists no tiers.
  Check the current Activate page before you rely on a number.
- **Typical eligibility:** an early-stage company (before Series B,
  founded within about ten years) that is on a paid AWS account. Terms
  change, so check AWS's page.
- **Other help it bundles:** technical guidance, mentorship, and
  co-selling with AWS partners.

### AWS Free Tier is a different thing

- **Free plan:** new accounts get $100 in credits straight away, plus up
  to $100 more for trying key services: up to **$200 over 6 months**. It
  covers a limited set of services and **can't incur charges**. The
  account closes after 6 months or when the credits run out, unless you
  move to the Paid plan.
- **Paid plan:** all services, and you pay once any credits are used up.
- **Always free:** 30+ services have a monthly free allowance on both
  plans.
- The Free plan is the one for learning. The
  [cost page](cost-management-tools.md) and your
  [AWS Budgets](../storage/storage-and-observability.md#aws-budgets-cost-alerts-tracking)
  alerts are still worth setting up.

## 3. "How do you get expert help or hand off operations?"

**Answer:** Four options, depending on who should do the work.

| Option | What it is | Pick it when |
|---|---|---|
| **AWS IQ** | A marketplace for hiring AWS Certified freelancers or consulting firms for a project | You want hands-on help with one job. I couldn't confirm AWS IQ's current availability, so check before relying on it. |
| **AWS Professional Services** | AWS's own consultants, who help with migrations and transformations | A large, guided project run by AWS |
| **AWS Partner Network (APN)** | Companies that build and sell on AWS, such as consulting firms and software vendors | You want a vendor with proven AWS skills |
| **AWS Managed Services (AMS)** | AWS operates your infrastructure for you: monitoring, incident management, patching, backup and security. It is an add-on to a support plan, for an extra fee. | You want to **outsource day-to-day operations**, not just get advice |

- **AWS re:Post** is the community Q&A site. Basic support customers can
  use it around the clock.
- **Safe partner access:** when a partner works inside your account,
  follow
  [Third-Party and Partner Access](../security-and-governance/aws-accounts-and-iam.md#third-party-and-partner-access).

!!! tip "Memory aid: one word each"

    - **Activate** = a **startup** gets credits.
    - **IQ** = **hire** a certified expert.
    - **Support** = **talk** to AWS engineers (the plan sets how fast).
    - **AMS** = **outsource** the running of your infrastructure.

    The distractors in the exam question (AWS IQ, Support, AMS) are all
    real services that solve a different problem.

## 4. Self-test

Answer each one from memory before opening it. The method is explained in
[How to Learn & Remember](../exam-prep/how-to-learn-and-remember.md).

??? question "A new startup wants AWS credits, training and technical guidance for early-stage companies. Which program? (a) AWS IQ (b) AWS Support (c) AWS Managed Services (d) AWS Activate"

    **(d) AWS Activate.**

    - (a) is for hiring certified third-party experts.
    - (b) sells technical help by plan, not startup credits.
    - (c) runs your infrastructure for you, usually for enterprises.

??? question "What is a Technical Account Manager's role? (a) direct technical support for specific services (b) Agile practices (c) optimize billing and usage (d) training courses and workshops"

    **(c) help customers optimize their AWS billing and usage.** A TAM is
    an advisor who reviews architecture and costs and coordinates
    help.

    - (a) is the Support Engineers' job. The TAM escalates to them.
    - (b) is not part of the role.
    - (d) can happen as workshops, but is not the defining role.

??? question "A company wants a named person at AWS who knows its architecture and reviews it regularly. What does it need?"

    A **TAM (Technical Account Manager)**, which comes with Enterprise
    Support or Unified Operations (in the older lineup: Enterprise).

??? question "A team on a free plan sees only a few Trusted Advisor checks. What do they need to see them all?"

    A Business-level plan or higher (Business Support+, Enterprise
    Support or Unified Operations). Basic and Developer get service
    limits plus six security and fault-tolerance checks.

??? question "A small company has no operations team and wants AWS to patch, monitor and respond to incidents on its servers. Which option?"

    **AWS Managed Services (AMS).** AWS operates the infrastructure.
    IQ and Professional Services give project help, not ongoing
    operations.

??? question "A student opens a new AWS account to learn. What protects them from surprise bills?"

    The **Free plan** (up to $200 in credits over 6 months, no charges).
    Also set a Budget alert, because upgrading to the Paid plan removes
    that protection.

## Code Samples

No dedicated code samples for this page. For practice questions, use the
[Exam Generator](../../../exams/generator/index.html).
