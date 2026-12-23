---
title: "Security & Compliance Services"
---

# Security & Compliance Services

[AWS Accounts & IAM](aws-accounts-and-iam.md#debugging-accessdenied-with-cloudtrail)
already covers CloudTrail from the "debug this AccessDenied" angle. This
page covers the rest of the services the exam groups under security,
identity, and compliance — each watching for, or blocking, a different
kind of problem. The distinctions between them (which watches *actions*
vs *configuration* vs *known vulnerabilities* vs *active attacks*) are
what the exam actually tests, more than any single service's feature list.

## WAF — Web Application Firewall

- Protects against **application-layer (layer 7)** attacks: SQL
  injection, cross-site scripting, and rate-based rules (block an IP
  making too many requests per 5 minutes).
- Attaches to **CloudFront, an Application Load Balancer, API Gateway,
  or AppSync** — never directly to EC2 or a Network Load Balancer, since
  those don't terminate HTTP themselves.
- A **Web ACL** holds an ordered list of **rules** — hand-written, or
  pulled from an AWS/Marketplace **managed rule group** (e.g. a
  ready-made "block the OWASP Top 10" rule set) instead of writing every
  pattern yourself.

## Shield — DDoS Protection

|  | Shield Standard | Shield Advanced |
|---|---|---|
| Cost | Free, automatic, every AWS customer | Paid subscription |
| Protects against | Common layer 3/4 attacks (e.g. SYN floods) | Same, plus more sophisticated/large-scale attacks |
| Support | None dedicated | 24/7 access to the DDoS Response Team (DRT) |
| Cost protection | None | Covers scaling charges incurred from an attack-driven traffic spike |

- Shield guards the **network/transport layer**; WAF guards the
  **application layer** — a real production setup typically runs both
  together, not one instead of the other.

## GuardDuty — Continuous Threat Detection

- Machine-learning-based threat detection that's **always on** once
  enabled — no agent to install, analyzes CloudTrail logs, VPC Flow
  Logs, and DNS logs it already has access to.
- Finds *active, unusual behavior*: credentials being used from a
  geography they've never been used from, an EC2 instance suddenly
  talking to a known cryptomining or command-and-control IP.
- This is **reactive/continuous** monitoring for things already
  happening — contrast with Inspector below, which looks for problems
  *before* they're exploited.

## Inspector — Vulnerability Scanning

- Automated, continuous vulnerability scanning for **EC2 instances,
  container images in ECR, and Lambda functions**.
- Finds **known CVEs** and unintended network exposure (e.g. a security
  group that's wider than it needs to be).
- This is **proactive** — it scans for known weaknesses in what you've
  deployed, not for an attack already underway.

!!! note "GuardDuty vs Inspector, the exam's favorite pairing here"

    GuardDuty asks "is something bad happening right now." Inspector
    asks "does this resource already have a known weakness, whether or
    not it's being exploited yet." A question about finding *unpatched
    software* points to Inspector; a question about *detecting a
    compromised credential in active use* points to GuardDuty.

## Macie — Sensitive Data Discovery

- Machine-learning-powered scanning, specifically of **S3**, that finds
  sensitive data sitting in a bucket — PII, credit card numbers, API
  keys committed by mistake.
- The typical exam scenario: "find out if any S3 bucket mistakenly made
  public contains sensitive customer data" — Macie, not Inspector (which
  doesn't look at S3 object contents at all) and not GuardDuty (which
  watches behavior, not data content).

## AWS Config — Resource Configuration Compliance

- Records **configuration changes to resources over time** — a
  timeline answering "what did this security group's rules actually
  look like at 3 PM yesterday," independent of who made the change.
- **Config Rules** continuously evaluate resources against a desired
  state (e.g. "every EBS volume must be encrypted") and flag — or,
  with a remediation action attached, automatically fix — anything
  non-compliant.
- This is exactly what
  [Control Tower's detective guardrails](aws-organizations-and-control-tower.md#control-tower)
  are built from.

!!! danger "CloudWatch vs CloudTrail vs Config — the exam's observability trio"

    - **CloudWatch** answers "is it healthy right now?" — metrics, logs
      and alarms about *performance*, with actions such as Auto Scaling
      or an SNS (Simple Notification Service) alert. See
      [CloudWatch — Metrics, Alarms & Logs](../storage/storage-and-observability.md#cloudwatch-metrics-alarms-logs).
    - **CloudTrail** answers "who made this API call, and when" — an
      audit log of *actions*, already covered for
      [debugging AccessDenied](aws-accounts-and-iam.md#debugging-accessdenied-with-cloudtrail).
    - **AWS Config** answers "what did this resource's *configuration*
      look like at a given point in time" — a history of *state*, not
      actions, plus rules that flag non-compliance.
    - A question about "who deleted this S3 bucket" is CloudTrail. A
      question about "show me every time this security group's rules
      changed, and what they changed to" is Config. "Alert when CPU
      stays above 80%" is CloudWatch.

!!! tip "Memory aid: Watch, Trail, Config"

    - **Cloud*Watch*** = a heart-rate monitor: how is it doing *now*?
    - **Cloud*Trail*** = footprints: *who* went where and did what?
    - **Config** = a photo album: what did it *look like* then, and is it
      allowed to look like that?

### Gotchas that turn into exam questions

- **CloudWatch can't see inside the OS by default:** EC2 memory and disk
  use need the **CloudWatch agent**. CPU, network and disk I/O are
  measured from outside the instance, so they come for free.
- **Basic vs detailed monitoring:** EC2 sends metrics every 5 minutes by
  default. Detailed monitoring (paid) sends them every 1 minute.
- **CloudTrail keeps 90 days of management events for free** in Event
  history. To keep more, or to query it later, create a trail that
  writes to S3.
- **CloudTrail data events are off by default:** S3 object reads and
  writes or Lambda invokes are high-volume and cost extra, so you must
  turn them on.
- **Alarm on an API call:** send CloudTrail to CloudWatch Logs, add a
  metric filter, then a CloudWatch alarm. This is the usual "notify us
  when someone changes a security group" answer. EventBridge rules on
  CloudTrail events are the other common answer.
- **Config only records what you enable:** it runs per Region, and
  nothing is recorded before you turn it on.

## Quick Reference: Which Service, Which Question

| Exam phrase | Service |
|---|---|
| "Block SQL injection / XSS on our web app" | WAF |
| "Protect against a large-scale DDoS attack, with cost protection" | Shield Advanced |
| "Detect a compromised credential being used unusually" | GuardDuty |
| "Find unpatched CVEs on our EC2 fleet" | Inspector |
| "Find out if sensitive data is sitting in a public S3 bucket" | Macie |
| "Track every configuration change to this resource over time" | AWS Config |
| "Find out who made this API call" | CloudTrail |
| "Alarm when CPU or error rate crosses a threshold" | CloudWatch |

## Self-test

Answer each one from memory before opening it. The method is explained in
[How to Learn & Remember](../exam-prep/how-to-learn-and-remember.md).

??? question "Which service monitors AWS resources and applications in real time? (a) Amazon CloudFront (b) AWS Config (c) AWS CloudTrail (d) Amazon CloudWatch"

    **(d) CloudWatch** — metrics, logs, alarms and automated actions.

    - (a) CloudFront is a CDN (Content Delivery Network), not monitoring.
    - (b) Config records configuration state and compliance over time.
    - (c) CloudTrail records API calls: who did what, and when.

??? question "An EC2 instance's memory use must trigger an alarm above 90%. The alarm never fires because there is no memory metric. Why?"

    Memory is measured inside the operating system. Install the
    CloudWatch agent to publish it as a custom metric, then alarm on it.

??? question "Security wants an email within minutes whenever anyone changes a security group. Which services?"

    CloudTrail records the API call (for example
    `AuthorizeSecurityGroupIngress`). Send it to CloudWatch Logs with a
    metric filter and alarm, or match it with an EventBridge rule. Then
    notify through SNS.

??? question "An auditor asks what a security group's rules were last Tuesday and whether every EBS volume is encrypted. Which service?"

    AWS Config. It keeps a configuration history per resource, and
    Config Rules check compliance such as encryption.

??? question "A security team needs to know who read a sensitive S3 object last week, but CloudTrail shows nothing. Why?"

    S3 object-level reads are **data events**, which are off by default.
    They must be enabled on a trail before the access happens.

## Code Samples

No dedicated code samples for this page. For practice questions, use the
[Exam Generator](../../../exams/generator/index.html).
