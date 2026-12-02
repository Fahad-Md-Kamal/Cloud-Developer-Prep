---
title: "API Gateway Request Lifecycle, Deployment Patterns & Anti-Patterns"
---

# API Gateway Request Lifecycle, Deployment Patterns & Anti-Patterns

The step-by-step path of one request through a gateway, the five ways
gateways are deployed, and the production rules (and mistakes) that
interviewers probe. Builds on [API Gateway Architecture](api-gateway-architecture.md)
(what a gateway is and why) and
[Service Boundaries & Architecture §2](service-boundaries-and-architecture.md#2-api-gateway-vs-service-mesh)
(gateway vs. service mesh). For the products, see
[Kong API Gateway](kong-api-gateway.md) and
[AWS API Gateway vs. Kong](aws-api-gateway-vs-kong.md).

## 1. "What is an API gateway, and what problem does it solve?"

**Answer:** An API (Application Programming Interface) gateway is a
reverse proxy that enforces policy for every request between outside
clients and your backend microservices.

- **Reverse proxy:** a server that receives requests on behalf of
  other servers and forwards them. Clients talk to the proxy, never to
  the backend directly.
- **Policy-enforcing:** it does not just forward. It checks who you
  are, how often you call, and where the request should go.
- **Think of it as** a bouncer (auth), a translator (format
  conversion), and a traffic cop (routing and limits).
- **Why:** four cross-cutting concerns would otherwise be rebuilt in
  every service.

| Concern | What the gateway does |
|---|---|
| Authentication & authorization | Validates JWT (JSON Web Token) signatures, API keys, or OAuth (Open Authorization) tokens. See [Authentication Patterns](../architecture/authentication-patterns.md) |
| Rate limiting | Protects backends from spikes and DoS (Denial of Service). See [Rate Limiting Strategies](rate-limiting-strategies.md) |
| Request & response transformation | Rewrites headers, converts XML to JSON, strips internal headers, applies gzip compression |
| Observability | Emits latency metrics, structured logs, and trace IDs. See [Distributed Tracing](distributed-tracing.md) |

## 2. "What is the difference between north-south and east-west traffic, and which tool handles each?"

**Answer:** Gateways handle traffic entering the system. A service
mesh handles traffic between services inside it.

- **North-south traffic:** external client → your services. Handled by
  an **API gateway**.
- **East-west traffic:** service → service inside the cluster. Handled
  by a **service mesh** (Istio, Linkerd) using **mTLS** (mutual
  Transport Layer Security: both sides prove their identity with
  certificates).
- **Related, easy to confuse:**
    - A **load balancer** spreads traffic across identical copies of
      one service, at L4 (Layer 4, TCP/UDP connections) or L7 (Layer 7,
      HTTP requests). See [Load Balancing & DNS](../cloud-devops/aws/compute/load-balancing-and-dns.md).
    - A **reverse proxy** works at L7 and can filter or rewrite.
    - An **API gateway** is an L7 reverse proxy that adds API-level
      policy (auth, quotas, transformation).

## 3. "Walk me through what happens to a request inside an API gateway."

<svg viewBox="0 0 820 150" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="A request moving through the seven gateway stages" style="width:100%;max-width:820px;height:auto;font-family:sans-serif">
<rect x="4" y="40" width="108" height="56" rx="6" fill="#e8f0fe" stroke="#4a6fa5"/>
<text x="58" y="64" text-anchor="middle" font-size="12" fill="#1a1a1a">1. TLS</text>
<text x="58" y="82" text-anchor="middle" font-size="11" fill="#1a1a1a">termination</text>
<rect x="120" y="40" width="108" height="56" rx="6" fill="#e8f0fe" stroke="#4a6fa5"/>
<text x="174" y="64" text-anchor="middle" font-size="12" fill="#1a1a1a">2. Authenticate</text>
<text x="174" y="82" text-anchor="middle" font-size="11" fill="#1a1a1a">JWT / key</text>
<rect x="236" y="40" width="108" height="56" rx="6" fill="#e8f0fe" stroke="#4a6fa5"/>
<text x="290" y="64" text-anchor="middle" font-size="12" fill="#1a1a1a">3. Rate limit</text>
<text x="290" y="82" text-anchor="middle" font-size="11" fill="#1a1a1a">429 if empty</text>
<rect x="352" y="40" width="108" height="56" rx="6" fill="#e8f0fe" stroke="#4a6fa5"/>
<text x="406" y="64" text-anchor="middle" font-size="12" fill="#1a1a1a">4. Transform</text>
<text x="406" y="82" text-anchor="middle" font-size="11" fill="#1a1a1a">add trace ID</text>
<rect x="468" y="40" width="108" height="56" rx="6" fill="#e8f0fe" stroke="#4a6fa5"/>
<text x="522" y="64" text-anchor="middle" font-size="12" fill="#1a1a1a">5. Route</text>
<text x="522" y="82" text-anchor="middle" font-size="11" fill="#1a1a1a">pick upstream</text>
<rect x="584" y="40" width="108" height="56" rx="6" fill="#fff4e0" stroke="#b9822f"/>
<text x="638" y="64" text-anchor="middle" font-size="12" fill="#1a1a1a">6. Backend +</text>
<text x="638" y="82" text-anchor="middle" font-size="11" fill="#1a1a1a">response shaping</text>
<rect x="700" y="40" width="108" height="56" rx="6" fill="#e8f0fe" stroke="#4a6fa5"/>
<text x="754" y="64" text-anchor="middle" font-size="12" fill="#1a1a1a">7. Telemetry</text>
<text x="754" y="82" text-anchor="middle" font-size="11" fill="#1a1a1a">metrics, logs</text>
<circle cx="0" cy="68" r="9" fill="#d9534f">
<animate attributeName="cx" values="10;58;174;290;406;522;638;754;808" dur="10s" repeatCount="indefinite"/>
</circle>
<text x="410" y="132" text-anchor="middle" font-size="11" fill="#555">The red dot is one request. If a stage rejects it (401, 429), it never reaches stage 6.</text>
</svg>

**Answer:** Seven stages, in this order. The order matters: cheap
checks first, so bad traffic is rejected before it costs anything.

1. **TLS (Transport Layer Security) termination:** the gateway ends
   the HTTPS connection and presents the server certificate. TLS 1.3
   cuts the handshake to one round trip, so connections start faster.
2. **Authentication:** extract the token, check the signature (RS256 or
   HS256), and check claims such as expiry (`exp`) and audience (`aud`).
3. **Rate limiting:** check the caller's counter, usually a **token
   bucket**. Empty bucket → `HTTP 429 Too Many Requests`.
4. **Request transformation:** rewrite headers, convert formats, and
   inject a unique trace ID.
5. **Routing:** pick the upstream service by URL path (`/orders`),
   header, query parameter, or content type.
6. **Backend call + response transformation:** forward the request,
   then add CORS (Cross-Origin Resource Sharing) headers, strip
   internal headers, and compress.
7. **Telemetry:** emit metrics (P99 latency, error rate), structured
   logs, and trace spans.

- **Why auth before rate limiting?** Two common designs exist. Limiting
  *after* auth lets you limit per consumer. Adding a coarse per-IP limit
  *before* auth protects the token check itself from floods. Real
  gateways often do both.
- **Why TLS first?** Nothing else can be read until the connection is
  decrypted.

## 4. "What are the common ways to deploy an API gateway?"

**Answer:** Five patterns. Pick by who the callers are and what
compliance rules apply.

**Pattern 1: Public edge gateway**

```text
Client → DNS (Route 53) → CDN (CloudFront) → WAF → API Gateway → Backend services
```

- Standard for public SaaS (Software as a Service).
- The CDN (Content Delivery Network) absorbs cacheable traffic and the
  WAF (Web Application Firewall) blocks common attacks before the
  gateway sees them. See [CloudFront](../cloud-devops/aws/networking/cloudfront-cdn.md).

**Pattern 2: Private internal gateway**

```text
Internal client (inside VPC) → Private gateway endpoint → Services in private subnets
        (no route to or from the public internet)
```

- Zero internet exposure. Uses AWS PrivateLink or a Kubernetes
  `ClusterIP` service. See [VPC Connectivity](../cloud-devops/aws/networking/vpc-connectivity-and-hybrid-networking.md).
- Essential for banking and healthcare compliance.

**Pattern 3: Kubernetes ingress controller**

```text
Client → Load balancer → Ingress controller (Kong) → HTTPRoute rules → Pods
```

- The Kubernetes **Gateway API** is the standard way to describe
  routes (`Gateway`, `HTTPRoute` objects). A controller such as Kong
  turns those objects into live proxy config.
- Routing rules live in Git as YAML, next to the app. See
  [GitOps Fundamentals](../cloud-devops/gitops/gitops-fundamentals.md).

**Pattern 4: Hybrid enterprise**

```text
Serverless workloads  → AWS API Gateway
Kubernetes / multi-cloud → Kong
Service-to-service (east-west) → Service mesh
```

- Each tool covers the area where it is strongest. The cost is three
  systems to operate and keep consistent.

**Pattern 5: Backend for Frontend (BFF)**

```text
Mobile app → Mobile BFF (compact JSON)      ┐
Web app    → Web BFF (GraphQL)              ├→ Shared backend services
IoT device → IoT BFF (MQTT bridge)          ┘
```

- One gateway per client type. Each returns exactly what that client
  needs, so mobile does not over-fetch (too much data) or under-fetch
  (too many round trips).
- Trade-off: more gateways to own. See
  [API Gateway Architecture §3](api-gateway-architecture.md#3-whats-request-aggregation-and-when-do-you-actually-need-it)
  for aggregation.

## 5. "What are the production best practices for running a gateway?"

**Answer:** Treat the gateway as critical infrastructure: versioned,
limited per client, measured, and split between public and private.

1. **Configuration as code:** all rules in Git, applied by a CI/CD
   (Continuous Integration / Continuous Delivery) pipeline. No manual
   console edits.
2. **One authentication standard** across the organization (JWT,
   OAuth, or API keys, not a mix per team).
3. **Per-consumer rate limits**, so one noisy neighbor cannot use up
   everyone's capacity.
4. **Timeout budgets:** set a strict timeout per route from its P99
   latency target. The gateway timeout must be shorter than the
   client's, and longer than the backend's own.
5. **Benchmark plugin overhead** before production. Every plugin adds
   latency to every request.
6. **Separate public and private exposure:** never serve internal
   endpoints from the public gateway.

## 6. "What gateway anti-patterns would you flag in a design review?"

**Answer:** The gateway is a policy layer. Most mistakes come from
treating it as something else.

- **Business logic in the gateway.** It is not an application server.
  Logic there needs its own tests, releases, and on-call, and slows
  every team down.
- **Routing east-west traffic through it.** Use a service mesh. A
  central hop for internal calls adds latency and a single point of
  failure.
- **Admin API exposed to the internet** (for Kong, port 8001 by
  default). Anyone who reaches it can rewrite all routes and policies.
  Bind it to localhost or a private network and require auth.
- **Single-layer rate limiting.** Add limits in downstream services
  too (defense in depth), because the gateway can be bypassed or
  misconfigured. See [Circuit Breakers, Retries & Bulkheads](circuit-breakers-retries-and-bulkheads.md).

## 7. Interview Questions You're Likely to Get Asked

**Fundamentals**

- "What does a gateway do that a load balancer does not?" — expects
  auth, rate limiting, transformation, and routing by request content
  (§1; [Architecture §1](api-gateway-architecture.md#1-what-does-an-api-gateway-actually-do-that-a-plain-load-balancer-doesnt)).
- "Gateway or service mesh for service-to-service calls?" — expects
  mesh with mTLS for east-west, gateway for north-south (§2).

**Lifecycle**

- "A client gets a 429. Where in the pipeline did that happen, and what
  ran before it?" — expects TLS termination and authentication, then
  the rate-limit stage (§3).

**Design**

- "Design the API layer for a banking app with web, mobile, and
  partners." — expects a private gateway for internal calls, a public
  edge pattern with WAF, and BFFs per client (§4).
- "What would make you reject this gateway design?" — expects the
  anti-patterns in §6.

## Code Samples

No dedicated code samples for this page. For a runnable gateway
config see the Kong declarative file in
[Kong API Gateway §2](kong-api-gateway.md#2-how-would-you-implement-api-key-authentication-and-per-tenant-rate-limiting-in-kong).
