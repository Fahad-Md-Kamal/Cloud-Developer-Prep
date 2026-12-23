---
title: "Caching Layers & Global Accelerator"
---

# Caching Layers & Global Accelerator

This project already covers three of the four caching layers the exam
asks about in depth — this page fills the fourth (API Gateway caching),
adds Global Accelerator, and ties all four together with the one
question the exam actually cares about: **which layer is this cache
actually sitting in front of.**

## The Four Caching Layers, at a Glance

| Layer | Caches | Covered in |
|---|---|---|
| CloudFront | Static/dynamic HTTP responses, at edge locations near the user | [CloudFront: Content Delivery & Edge Caching](cloudfront-cdn.md) |
| API Gateway caching | A specific API's responses, keyed by endpoint + parameters | Below |
| ElastiCache | Arbitrary application data (sessions, query results, leaderboards) | [ElastiCache: Redis vs Memcached](../databases/dynamodb-and-elasticache.md#elasticache-redis-vs-memcached) |
| DAX | DynamoDB reads specifically | [DAX — DynamoDB Accelerator](../databases/dynamodb-and-elasticache.md#dax-dynamodb-accelerator) |

- Moving **down** this table moves the cache **closer to the actual data
  source** and **narrower in scope** — CloudFront caches whole HTTP
  responses globally, DAX caches only DynamoDB item/query results,
  right next to DynamoDB itself.
- A real production stack often runs more than one of these
  simultaneously, each solving a different hop: CloudFront in front of
  the whole app, DAX in front of just the DynamoDB calls a Lambda
  function makes.

## API Gateway Caching

Caches a REST API's responses directly in API Gateway, keyed by endpoint
path and request parameters — so an identical request within the TTL
window never reaches the backend integration (Lambda, HTTP endpoint) at
all.

- Enabled per **stage**, with a configurable TTL (up to 1 hour) and
  cache size (0.5 GB – 237 GB).
- Can be **encrypted** at rest, and can require specific cache keys
  (e.g. caching per-user by including an auth header in the cache key)
  so one user's cached response is never served to another.
- Only available for **REST APIs**, not HTTP APIs — a real, frequently
  tested limitation. An HTTP API (cheaper, lower-latency, fewer
  features) needs caching built another way — typically CloudFront in
  front of it, or caching inside the Lambda function itself.

!!! success "The exam signal"

    "Reduce load on the backend for an API with repeated identical
    requests" → API Gateway caching, *if* it's a REST API. "Same
    requirement, but it's an HTTP API" → the trick is that built-in
    caching isn't available there at all — reach for CloudFront instead.

## Global Accelerator

Improves performance for **non-HTTP, or genuinely global, TCP/UDP
traffic** by routing it onto AWS's own private global network backbone
as early as possible, instead of the public internet.

- Gives your application **static anycast IP addresses** that never
  change, even as you add or remove backend endpoints (ALBs, NLBs, EC2
  instances) behind them in different regions.
- Routes a user's traffic to the nearest healthy AWS edge location, then
  onto AWS's backbone for the rest of the trip — cutting the number of
  internet hops and jitter along the way.
- Automatic failover to a healthy region's endpoint if the primary
  region becomes unhealthy, without any DNS change or TTL to wait out.

!!! danger "Global Accelerator vs CloudFront — the exam's favorite pairing here"

    Both make an application faster for global users, but for different
    traffic: **CloudFront** is for **HTTP/HTTPS content that can be
    cached** (static assets, cacheable API responses). **Global
    Accelerator** is for **non-HTTP protocols** (gaming, VoIP, IoT) or
    for HTTP traffic that genuinely can't be cached but still benefits
    from a faster network path and **static IPs** — a requirement
    CloudFront doesn't need or provide, since it's accessed by domain
    name. A question mentioning "static IP addresses" or "non-HTTP/TCP
    traffic" points to Global Accelerator; "cache content at the edge"
    points to CloudFront.

!!! tip "Memory aid: Global Accelerator in one line"

    **Global Accelerator = AWS backbone + 2 static anycast IPs + no
    caching.**

    - **CloudFront:** caching, HTTP/HTTPS, WAF at the edge.
    - **Route 53:** DNS-based routing, slower failover because of TTL and
      DNS caching.

    Pair each gotcha with its opposite instead of memorizing a list:

    - **WAF:** not on Global Accelerator → put it on the ALB behind it.
    - **Traffic dial vs weight:** dial = Region (0–100%, blue/green or
      drain). Weight = endpoint inside a Region (0–255, uneven capacity).
    - **Accelerator type:** standard = nearest healthy endpoint. Custom
      routing = fixed IP and port (game sessions).
    - **Client IP preservation:** keeps the real source IP for audits and
      security groups, on supported targets only.

### Exam trigger words

If a question says one of these, think Global Accelerator:

- **"Static IP addresses" / "fixed entry point":** customers must
  allowlist exact IPs in their firewalls.
- **Non-HTTP protocols (TCP or UDP):** multiplayer gaming, VoIP (Voice
  over IP), MQTT (a lightweight IoT messaging protocol), custom binary
  protocols.
- **"Instant" regional failover:** no waiting for DNS (Domain Name
  System) TTL (Time To Live) or client DNS caches to expire.
- **Blue/green or A/B testing across Regions:** shift traffic by exact
  percentages.
- **Consistent performance on the AWS network:** for dynamic content
  that can't be cached.

### Concepts the exam tests

- **Two static anycast IPv4 addresses:**
    - They sit in two independent network zones for redundancy.
    - You can bring your own IP range (BYOIP, Bring Your Own IP) so
      addresses customers already allowlisted survive a migration to AWS.
- **Client IP preservation:**
    - The backend can see the user's real source IP, not an AWS address.
    - Supported for ALB (Application Load Balancer), EC2 instances and
      NLB (Network Load Balancer, with security groups).
    - It matters when security groups, VPC flow logs, audits or
      geo-filtering depend on the real client IP.
- **Traffic dial vs endpoint weight:**
    - **Traffic dial (0–100%):** set per endpoint group, which is one per
      Region. Use it to drain a Region for maintenance or move traffic
      gradually. Default is 100%.
    - **Endpoint weight (0–255):** set per endpoint inside a Region. Use
      it to split load unevenly, for example a bigger instance gets a
      higher weight.
- **Standard vs custom routing accelerator:**
    - **Standard:** sends each user to the nearest healthy endpoint
      (proximity plus health checks).
    - **Custom routing:** maps a user to one specific EC2 instance and
      port. Example: put a game player on the exact server hosting their
      match.
- **Health checks and failover:**
    - TCP, HTTP or HTTPS checks.
    - Clients keep the same static IP, so failover needs no DNS lookup
      and happens in seconds.
- **DDoS (Distributed Denial of Service) protection:**
    - AWS Shield Standard is automatic. Shield Advanced is optional.
    - **AWS WAF (Web Application Firewall) cannot attach to Global
      Accelerator.** Attach it to the ALB behind it for Layer 7 rules.

### Classic comparisons

Versus Route 53 (failover or latency routing):

| | Global Accelerator | Route 53 |
|---|---|---|
| Mechanism | Static anycast IPs, traffic rides the AWS backbone | DNS answer returns an endpoint IP |
| Failover speed | Seconds, bypasses DNS | Slower, depends on TTL and DNS caching |
| IP allowlisting | Easy: two static IPs | Hard: IPs change as endpoints scale or fail over |
| Performance | Optimizes the whole path from the edge | Normal internet routing after the lookup |

Versus CloudFront:

| | Global Accelerator | CloudFront |
|---|---|---|
| Caching | No, it only forwards traffic | Yes, caches at the edge |
| Protocols | TCP and UDP (Layer 4) | HTTP and HTTPS (Layer 7) |
| AWS WAF | Attach to the ALB behind it | Attach directly to the distribution |
| IP addresses | Two static anycast IPv4 addresses | Changing pool of edge IPs |

### Common exam patterns

- **Multi-Region API with strict firewalls:**
    - Users → Global Accelerator (two static IPs) → ALBs in `us-east-1`
      and `eu-west-1` → ECS (Elastic Container Service) or EC2.
    - Customers allowlist two IPs once. If one Region fails, traffic
      moves to the other.
- **Global real-time or gaming app:**
    - Players (UDP) → Global Accelerator (custom routing) → EC2 game
      servers.
    - Less jitter and packet loss on the AWS backbone, and each player
      lands on the server hosting their session.
- **Zero-downtime blue/green migration:**
    - Blue Region ALB at traffic dial 100%, green Region ALB at 0%.
    - Dial blue down and green up while watching CloudWatch metrics. No
      DNS change needed.

### Cost

- **Fixed fee:** $0.025 for every hour an accelerator exists (about $18
  a month), even with no traffic. Source: AWS price list, September 2026.
- **Data transfer premium:** an extra per-GB charge on top of normal
  data transfer. It varies by the source and destination Regions.
- **Exam angle:** Global Accelerator is not the "most cost-effective"
  answer for cacheable HTTP content. CloudFront is cheaper there and
  also cuts load on the origin.

### Self-test

Answer each one from memory before opening it. For more, use the
[Exam Generator](../../../exams/generator/index.html) in "AWS service deep
dive" mode. The method is explained in
[How to Learn & Remember](../exam-prep/how-to-learn-and-remember.md).

??? question "A bank's partners must allowlist the IPs of a multi-Region API in their firewalls. The IPs must not change during a Regional failover. What do you use?"

    Global Accelerator in front of an ALB in each Region. It gives two
    static anycast IPs that never change. Route 53 failover changes the
    IP that clients receive, so partners would need to update their
    allowlists.

??? question "A news site wants to speed up images and videos for readers worldwide, with WAF rules at the edge. Global Accelerator or CloudFront?"

    CloudFront. The content can be cached, and WAF attaches directly to a
    CloudFront distribution. Global Accelerator does no caching and WAF
    cannot attach to it.

??? question "You want to send 10% of traffic to a new Region, then raise it slowly. Which setting do you change?"

    The traffic dial on that Region's endpoint group (0–100%). Endpoint
    weights (0–255) split traffic between endpoints *inside* one Region.

??? question "A multiplayer game must connect each player to the exact EC2 server hosting their match, over UDP. Which accelerator type?"

    A custom routing accelerator. It maps each user to a specific
    instance IP and port. A standard accelerator would send the player to
    any healthy endpoint nearby.

??? question "Why does Global Accelerator fail over faster than Route 53?"

    Clients always connect to the same anycast IP, so no DNS answer has
    to change. Route 53 failover must wait for the record's TTL and for
    DNS caches at the client and ISP (Internet Service Provider) to
    expire.

## Code Samples

No dedicated code samples for this page. For practice questions, see the
[Exam Generator](../../../exams/generator/index.html).
