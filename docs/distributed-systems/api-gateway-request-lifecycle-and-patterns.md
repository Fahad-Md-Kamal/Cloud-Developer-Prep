---
title: "API Gateway Request Lifecycle, Deployment Patterns & Anti-Patterns"
---

# API Gateway Request Lifecycle, Deployment Patterns & Anti-Patterns

!!! tip "New to networking?"
    This page assumes the basics. Start with [HTTP & TLS](../computer-science/networking-fundamentals/http-and-tls.md), [Network Layers](../computer-science/networking-fundamentals/network-layers-osi-and-tcp-ip.md) in [Networking Fundamentals](../computer-science/networking-fundamentals/network-layers-osi-and-tcp-ip.md).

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

<svg viewBox="0 48 900 282" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Live view of requests through the seven gateway stages: successful requests, responses, telemetry and rate-limited requests moving at once" style="width:100%;max-width:900px;height:auto;display:block;margin:0 auto;font-family:sans-serif">
<circle cx="153.92" cy="308" r="6" fill="#d9534f" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="348.08" cy="308" r="6" fill="#2e9b5f" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="431.36" cy="308" r="6" fill="#2f6fdd" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="520.8" cy="308" r="6" fill="#e08a1e" stroke="#ffffff" stroke-width="1.5"/>
<path d="M78 160 L90 160" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M186 160 L192 160" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M288 160 L294 160" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M390 160 L396 160" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M492 160 L498 160" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M594 160 L600 160" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M696 160 L702 160" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M597 190 L597 235" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M41 150 L138 150 L240 150 L342 150 L444 150 L546 150 L597 258 L648 150" fill="none" stroke="#d9534f" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M648 172 L648 60 L41 60 L41 130" fill="none" stroke="#2e9b5f" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M648 172 L750 172" fill="none" stroke="#2f6fdd" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M41 172 L138 172 L240 172 L342 172 L342 84 L41 84 L41 130" fill="none" stroke="#e08a1e" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<rect x="4" y="130" width="74" height="60" rx="8" fill="#f0f0f0" stroke="#999"/>
<text x="41" y="164" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Client</text>
<rect x="90" y="130" width="96" height="60" rx="8" fill="#e8f0fe" stroke="#4a6fa5"/>
<text x="138" y="155.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">1. TLS</text>
<text x="138" y="172.5" text-anchor="middle" font-size="11" fill="#1a1a1a">termination</text>
<rect x="192" y="130" width="96" height="60" rx="8" fill="#e8f0fe" stroke="#4a6fa5"/>
<text x="240" y="155.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">2. Auth</text>
<text x="240" y="172.5" text-anchor="middle" font-size="11" fill="#1a1a1a">JWT / key</text>
<rect x="294" y="130" width="96" height="60" rx="8" fill="#e8f0fe" stroke="#4a6fa5"/>
<text x="342" y="155.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">3. Rate limit</text>
<text x="342" y="172.5" text-anchor="middle" font-size="11" fill="#1a1a1a">token bucket</text>
<rect x="396" y="130" width="96" height="60" rx="8" fill="#e8f0fe" stroke="#4a6fa5"/>
<text x="444" y="155.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">4. Transform</text>
<text x="444" y="172.5" text-anchor="middle" font-size="11" fill="#1a1a1a">trace ID</text>
<rect x="498" y="130" width="96" height="60" rx="8" fill="#e8f0fe" stroke="#4a6fa5"/>
<text x="546" y="155.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">5. Route</text>
<text x="546" y="172.5" text-anchor="middle" font-size="11" fill="#1a1a1a">pick upstream</text>
<rect x="600" y="130" width="96" height="60" rx="8" fill="#fff4e0" stroke="#b9822f"/>
<text x="648" y="155.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">6. Response</text>
<text x="648" y="172.5" text-anchor="middle" font-size="11" fill="#1a1a1a">CORS, gzip</text>
<rect x="702" y="130" width="96" height="60" rx="8" fill="#e8f0fe" stroke="#4a6fa5"/>
<text x="750" y="155.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">7. Telemetry</text>
<text x="750" y="172.5" text-anchor="middle" font-size="11" fill="#1a1a1a">metrics, logs</text>
<rect x="547" y="235" width="100" height="50" rx="8" fill="#e6f4ea" stroke="#3f8f5a"/>
<text x="597" y="255.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Backend</text>
<text x="597" y="272.5" text-anchor="middle" font-size="11" fill="#1a1a1a">order service</text>
<text x="450" y="116" text-anchor="middle" font-size="12" font-weight="bold" fill="#555">Gateway</text>
<text x="163.92" y="312" text-anchor="start" font-size="11" fill="#1a1a1a">request through all stages</text>
<text x="358.08" y="312" text-anchor="start" font-size="11" fill="#1a1a1a">response</text>
<text x="441.36" y="312" text-anchor="start" font-size="11" fill="#1a1a1a">telemetry</text>
<text x="530.8" y="312" text-anchor="start" font-size="11" fill="#1a1a1a">rate-limited: rejected at stage 3</text>
<rect x="87" y="127" width="102" height="66" rx="10" fill="none" stroke="#d9534f" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.2754;0.3515;0.5798;0.6559;1" dur="2.6282s" repeatCount="indefinite"/></rect>
<rect x="189" y="127" width="102" height="66" rx="10" fill="none" stroke="#d9534f" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0;1;1;0;0" keyTimes="0;0.645;0.7211;0.9239;1;1;1;1;1;1" dur="2.6282s" repeatCount="indefinite"/></rect>
<rect x="291" y="127" width="102" height="66" rx="10" fill="none" stroke="#d9534f" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.0146;0.0907;0.319;0.3951;1" dur="2.6282s" repeatCount="indefinite"/></rect>
<rect x="393" y="127" width="102" height="66" rx="10" fill="none" stroke="#d9534f" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.3843;0.4604;0.6887;0.7648;1" dur="2.6282s" repeatCount="indefinite"/></rect>
<rect x="495" y="127" width="102" height="66" rx="10" fill="none" stroke="#d9534f" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0;1;1;0;0" keyTimes="0;0.7539;0.83;0.9239;1;1;1;1;1;1" dur="2.6282s" repeatCount="indefinite"/></rect>
<rect x="544" y="232" width="106" height="56" rx="10" fill="none" stroke="#d9534f" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.1867;0.2628;0.4911;0.5672;1" dur="2.6282s" repeatCount="indefinite"/></rect>
<rect x="597" y="127" width="102" height="66" rx="10" fill="none" stroke="#d9534f" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.6195;0.6956;0.9239;1;1" dur="2.6282s" repeatCount="indefinite"/></rect>
<rect x="1" y="127" width="80" height="66" rx="10" fill="none" stroke="#2e9b5f" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.3893;0.4362;0.5772;0.6242;1" dur="4.2571s" repeatCount="indefinite"/></rect>
<rect x="699" y="127" width="102" height="66" rx="10" fill="none" stroke="#2f6fdd" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0;1;1;0;0" keyTimes="0;0.5699;0.7204;0.8495;1;1;1;1;1;1" dur="1.3286s" repeatCount="indefinite"/></rect>
<g opacity="0"><animateMotion dur="7.8845s" begin="-0s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.8985;1" path="M41 150 L138 150 L240 150 L342 150 L444 150 L546 150 L597 258 L648 150"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0317;0.8668;0.8985;1" dur="7.8845s" begin="-0s" repeatCount="indefinite"/><circle r="7" fill="#d9534f" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0127;0.3509;0.3636;1" dur="7.8845s" repeatCount="indefinite"/>GET /orders</text><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.3636;0.3763;0.7416;0.7543;1" dur="7.8845s" repeatCount="indefinite"/>+ trace ID</text><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.7543;0.7669;0.8859;0.8985;1" dur="7.8845s" repeatCount="indefinite"/>to the service</text></g>
<g opacity="0"><animateMotion dur="7.8845s" begin="-2.6282s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.8985;1" path="M41 150 L138 150 L240 150 L342 150 L444 150 L546 150 L597 258 L648 150"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0317;0.8668;0.8985;1" dur="7.8845s" begin="-2.6282s" repeatCount="indefinite"/><circle r="7" fill="#d9534f" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="7.8845s" begin="-5.2563s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.8985;1" path="M41 150 L138 150 L240 150 L342 150 L444 150 L546 150 L597 258 L648 150"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0317;0.8668;0.8985;1" dur="7.8845s" begin="-5.2563s" repeatCount="indefinite"/><circle r="7" fill="#d9534f" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="8.5143s" begin="-1.4s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.8826;1" path="M648 172 L648 60 L41 60 L41 130"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0294;0.8532;0.8826;1" dur="8.5143s" begin="-1.4s" repeatCount="indefinite"/><circle r="7" fill="#2e9b5f" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-1.4s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0117;0.8708;0.8826;1" dur="8.5143s" repeatCount="indefinite"/>200 OK</text></g>
<g opacity="0"><animateMotion dur="8.5143s" begin="-5.6571s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.8826;1" path="M648 172 L648 60 L41 60 L41 130"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0294;0.8532;0.8826;1" dur="8.5143s" begin="-5.6571s" repeatCount="indefinite"/><circle r="7" fill="#2e9b5f" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="2.6571s" begin="-0.5s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.5484;1" path="M648 172 L750 172"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0439;0.5045;0.5484;1" dur="2.6571s" begin="-0.5s" repeatCount="indefinite"/><circle r="7" fill="#2f6fdd" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0.5s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0376;0.5108;0.5484;1" dur="2.6571s" repeatCount="indefinite"/>metrics + logs</text></g>
<g opacity="0"><animateMotion dur="2.6571s" begin="-1.8286s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.5484;1" path="M648 172 L750 172"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0439;0.5045;0.5484;1" dur="2.6571s" begin="-1.8286s" repeatCount="indefinite"/><circle r="7" fill="#2f6fdd" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="8.4095s" begin="-0.9s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.8335;1" path="M41 172 L138 172 L240 172 L342 172 L342 84 L41 84 L41 130"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0297;0.8038;0.8335;1" dur="8.4095s" begin="-0.9s" repeatCount="indefinite"/><circle r="7" fill="#e08a1e" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0.9s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0119;0.4287;0.4405;1" dur="8.4095s" repeatCount="indefinite"/>GET /orders</text><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0.9s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.4405;0.4524;0.8216;0.8335;1" dur="8.4095s" repeatCount="indefinite"/>429 Too Many Requests</text></g>
<g opacity="0"><animateMotion dur="8.4095s" begin="-5.1048s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.8335;1" path="M41 172 L138 172 L240 172 L342 172 L342 84 L41 84 L41 130"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0297;0.8038;0.8335;1" dur="8.4095s" begin="-5.1048s" repeatCount="indefinite"/><circle r="7" fill="#e08a1e" stroke="#ffffff" stroke-width="2"/></g>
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

<svg viewBox="0 58 830 242" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Live view of the public edge pattern: DNS lookups, requests, responses and cached replies moving through CDN, WAF, API gateway and service at once" style="width:100%;max-width:830px;height:auto;display:block;margin:0 auto;font-family:sans-serif">
<circle cx="58.8" cy="276" r="6" fill="#2f6fdd" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="148.24" cy="276" r="6" fill="#17a2b8" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="243.84" cy="276" r="6" fill="#d9534f" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="413.36" cy="276" r="6" fill="#2e9b5f" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="496.64" cy="276" r="6" fill="#e08a1e" stroke="#ffffff" stroke-width="1.5"/>
<path d="M126 115 L176 115" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M301 115 L346 115" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M471 115 L516 115" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M641 115 L686 115" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M51 150 L140 225" fill="none" stroke="#2f6fdd" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M160 225 L81 150" fill="none" stroke="#17a2b8" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M66 105 L241 105 L411 105 L581 105 L751 105" fill="none" stroke="#d9534f" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M751 130 L751 170 L66 170 L66 150" fill="none" stroke="#2e9b5f" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M86 125 L221 125 L221 185 L86 185 L86 150" fill="none" stroke="#e08a1e" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<rect x="6" y="80" width="120" height="70" rx="8" fill="#f0f0f0" stroke="#999"/>
<text x="66" y="110.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Client</text>
<text x="66" y="127.5" text-anchor="middle" font-size="11" fill="#1a1a1a">browser or app</text>
<rect x="176" y="80" width="130" height="70" rx="8" fill="#e8f0fe" stroke="#4a6fa5"/>
<text x="241" y="110.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">CDN</text>
<text x="241" y="127.5" text-anchor="middle" font-size="11" fill="#1a1a1a">CloudFront</text>
<rect x="346" y="80" width="130" height="70" rx="8" fill="#fdecea" stroke="#d9534f"/>
<text x="411" y="110.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">WAF</text>
<text x="411" y="127.5" text-anchor="middle" font-size="11" fill="#1a1a1a">blocks attacks</text>
<rect x="516" y="80" width="130" height="70" rx="8" fill="#e8f0fe" stroke="#4a6fa5"/>
<text x="581" y="110.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">API gateway</text>
<text x="581" y="127.5" text-anchor="middle" font-size="11" fill="#1a1a1a">auth, limits, routing</text>
<rect x="686" y="80" width="130" height="70" rx="8" fill="#e6f4ea" stroke="#3f8f5a"/>
<text x="751" y="110.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Service</text>
<text x="751" y="127.5" text-anchor="middle" font-size="11" fill="#1a1a1a">your backend</text>
<rect x="86" y="200" width="130" height="50" rx="8" fill="#fff4e0" stroke="#b9822f"/>
<text x="151" y="220.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">DNS</text>
<text x="151" y="237.5" text-anchor="middle" font-size="11" fill="#1a1a1a">Route 53</text>
<text x="68.8" y="280" text-anchor="start" font-size="11" fill="#1a1a1a">DNS query</text>
<text x="158.24" y="280" text-anchor="start" font-size="11" fill="#1a1a1a">DNS answer</text>
<text x="253.84" y="280" text-anchor="start" font-size="11" fill="#1a1a1a">request to the service</text>
<text x="423.36" y="280" text-anchor="start" font-size="11" fill="#1a1a1a">response</text>
<text x="506.64" y="280" text-anchor="start" font-size="11" fill="#1a1a1a">CDN cache hit (never reaches the gateway)</text>
<rect x="83" y="197" width="136" height="56" rx="10" fill="none" stroke="#2f6fdd" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0;1;1;0;0" keyTimes="0;0.7828;0.926;0.926;1;1;1;1;1;1" dur="1.3966s" repeatCount="indefinite"/></rect>
<rect x="3" y="77" width="126" height="76" rx="10" fill="none" stroke="#17a2b8" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.0814;0.229;0.6718;0.8193;1" dur="1.3552s" repeatCount="indefinite"/></rect>
<rect x="173" y="77" width="136" height="76" rx="10" fill="none" stroke="#d9534f" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0;1;1;0;0" keyTimes="0;0.5938;0.6792;0.9146;1;1;1;1;1;1" dur="2.3424s" repeatCount="indefinite"/></rect>
<rect x="343" y="77" width="136" height="76" rx="10" fill="none" stroke="#d9534f" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.2536;0.3389;0.5951;0.6805;1" dur="2.3424s" repeatCount="indefinite"/></rect>
<rect x="513" y="77" width="136" height="76" rx="10" fill="none" stroke="#d9534f" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0;1;1;0;0" keyTimes="0;0.9133;0.9987;0.9987;1;1;1;1;1;1" dur="2.3424s" repeatCount="indefinite"/></rect>
<rect x="683" y="77" width="136" height="76" rx="10" fill="none" stroke="#d9534f" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0;1;1;0;0" keyTimes="0;0.5731;0.6585;0.9146;1;1;1;1;1;1" dur="2.3424s" repeatCount="indefinite"/></rect>
<g opacity="0"><animateMotion dur="2.7932s" begin="-0s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.463;1" path="M51 150 L140 225"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.037;0.4259;0.463;1" dur="2.7932s" begin="-0s" repeatCount="indefinite"/><circle r="7" fill="#2f6fdd" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0358;0.4272;0.463;1" dur="2.7932s" repeatCount="indefinite"/>DNS query</text></g>
<g opacity="0"><animateMotion dur="2.7932s" begin="-1.3966s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.463;1" path="M51 150 L140 225"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.037;0.4259;0.463;1" dur="2.7932s" begin="-1.3966s" repeatCount="indefinite"/><circle r="7" fill="#2f6fdd" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="2.7103s" begin="-0.9s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.4466;1" path="M160 225 L81 150"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0357;0.4108;0.4466;1" dur="2.7103s" begin="-0.9s" repeatCount="indefinite"/><circle r="7" fill="#17a2b8" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0.9s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0369;0.4097;0.4466;1" dur="2.7103s" repeatCount="indefinite"/>IP address</text></g>
<g opacity="0"><animateMotion dur="2.7103s" begin="-2.2552s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.4466;1" path="M160 225 L81 150"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0357;0.4108;0.4466;1" dur="2.7103s" begin="-2.2552s" repeatCount="indefinite"/><circle r="7" fill="#17a2b8" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="7.0273s" begin="-0s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.8862;1" path="M66 105 L241 105 L411 105 L581 105 L751 105"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0356;0.8506;0.8862;1" dur="7.0273s" begin="-0s" repeatCount="indefinite"/><circle r="7" fill="#d9534f" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0142;0.8719;0.8862;1" dur="7.0273s" repeatCount="indefinite"/>HTTPS request</text></g>
<g opacity="0"><animateMotion dur="7.0273s" begin="-2.3424s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.8862;1" path="M66 105 L241 105 L411 105 L581 105 L751 105"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0356;0.8506;0.8862;1" dur="7.0273s" begin="-2.3424s" repeatCount="indefinite"/><circle r="7" fill="#d9534f" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="7.0273s" begin="-4.6848s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.8862;1" path="M66 105 L241 105 L411 105 L581 105 L751 105"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0356;0.8506;0.8862;1" dur="7.0273s" begin="-4.6848s" repeatCount="indefinite"/><circle r="7" fill="#d9534f" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="7.5727s" begin="-1.6s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.8944;1" path="M751 130 L751 170 L66 170 L66 150"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.033;0.8613;0.8944;1" dur="7.5727s" begin="-1.6s" repeatCount="indefinite"/><circle r="7" fill="#2e9b5f" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-1.6s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0132;0.8812;0.8944;1" dur="7.5727s" repeatCount="indefinite"/>response</text></g>
<g opacity="0"><animateMotion dur="7.5727s" begin="-4.1242s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.8944;1" path="M751 130 L751 170 L66 170 L66 150"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.033;0.8613;0.8944;1" dur="7.5727s" begin="-4.1242s" repeatCount="indefinite"/><circle r="7" fill="#2e9b5f" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="7.5727s" begin="-6.6485s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.8944;1" path="M751 130 L751 170 L66 170 L66 150"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.033;0.8613;0.8944;1" dur="7.5727s" begin="-6.6485s" repeatCount="indefinite"/><circle r="7" fill="#2e9b5f" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="4.5182s" begin="-0.5s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.7344;1" path="M86 125 L221 125 L221 185 L86 185 L86 150"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0553;0.6791;0.7344;1" dur="4.5182s" begin="-0.5s" repeatCount="indefinite"/><circle r="7" fill="#e08a1e" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0.5s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0221;0.7123;0.7344;1" dur="4.5182s" repeatCount="indefinite"/>cached copy</text></g>
<g opacity="0"><animateMotion dur="4.5182s" begin="-2.7591s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.7344;1" path="M86 125 L221 125 L221 185 L86 185 L86 150"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0553;0.6791;0.7344;1" dur="4.5182s" begin="-2.7591s" repeatCount="indefinite"/><circle r="7" fill="#e08a1e" stroke="#ffffff" stroke-width="2"/></g>
</svg>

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
