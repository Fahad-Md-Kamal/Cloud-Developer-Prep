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

<svg viewBox="0 0 900 280" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Live view of a request through the seven gateway stages, with a successful request and a rate-limited one" style="width:100%;max-width:900px;height:auto;font-family:sans-serif;display:block;margin:0 auto">
<rect x="4" y="100" width="74" height="60" rx="8" fill="#f0f0f0" stroke="#999"/>
<text x="41" y="134" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Client</text>
<rect x="90" y="100" width="96" height="60" rx="8" fill="#e8f0fe" stroke="#4a6fa5"/>
<text x="138" y="125.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">1. TLS</text>
<text x="138" y="142.5" text-anchor="middle" font-size="11" fill="#1a1a1a">termination</text>
<rect x="192" y="100" width="96" height="60" rx="8" fill="#e8f0fe" stroke="#4a6fa5"/>
<text x="240" y="125.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">2. Auth</text>
<text x="240" y="142.5" text-anchor="middle" font-size="11" fill="#1a1a1a">JWT / key</text>
<rect x="294" y="100" width="96" height="60" rx="8" fill="#e8f0fe" stroke="#4a6fa5"/>
<text x="342" y="125.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">3. Rate limit</text>
<text x="342" y="142.5" text-anchor="middle" font-size="11" fill="#1a1a1a">token bucket</text>
<rect x="396" y="100" width="96" height="60" rx="8" fill="#e8f0fe" stroke="#4a6fa5"/>
<text x="444" y="125.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">4. Transform</text>
<text x="444" y="142.5" text-anchor="middle" font-size="11" fill="#1a1a1a">trace ID</text>
<rect x="498" y="100" width="96" height="60" rx="8" fill="#e8f0fe" stroke="#4a6fa5"/>
<text x="546" y="125.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">5. Route</text>
<text x="546" y="142.5" text-anchor="middle" font-size="11" fill="#1a1a1a">pick upstream</text>
<rect x="600" y="100" width="96" height="60" rx="8" fill="#fff4e0" stroke="#b9822f"/>
<text x="648" y="125.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">6. Response</text>
<text x="648" y="142.5" text-anchor="middle" font-size="11" fill="#1a1a1a">CORS, gzip</text>
<rect x="702" y="100" width="96" height="60" rx="8" fill="#e8f0fe" stroke="#4a6fa5"/>
<text x="750" y="125.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">7. Telemetry</text>
<text x="750" y="142.5" text-anchor="middle" font-size="11" fill="#1a1a1a">metrics, logs</text>
<rect x="547" y="195" width="100" height="50" rx="8" fill="#e6f4ea" stroke="#3f8f5a"/>
<text x="597" y="215.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Backend</text>
<text x="597" y="232.5" text-anchor="middle" font-size="11" fill="#1a1a1a">order service</text>
<text x="450" y="18" text-anchor="middle" font-size="12" font-weight="bold" fill="#555">Gateway</text>
<path d="M78 130 L90 130" fill="none" stroke="#8a98ab" stroke-width="2" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M186 130 L192 130" fill="none" stroke="#8a98ab" stroke-width="2" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M288 130 L294 130" fill="none" stroke="#8a98ab" stroke-width="2" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M390 130 L396 130" fill="none" stroke="#8a98ab" stroke-width="2" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M492 130 L498 130" fill="none" stroke="#8a98ab" stroke-width="2" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M594 130 L600 130" fill="none" stroke="#8a98ab" stroke-width="2" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M696 130 L702 130" fill="none" stroke="#8a98ab" stroke-width="2" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M597 160 L597 195" fill="none" stroke="#8a98ab" stroke-width="2" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<rect x="1" y="97" width="80" height="66" rx="10" fill="none" stroke="#f5a623" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0;1;1;0;0;1;1;0;0;1;1;0;0" keyTimes="0;0.0048;0.0143;0.0476;0.0571;0.5604;0.57;0.6033;0.6128;0.619;0.6286;0.6619;0.6714;0.8872;0.8967;0.93;0.9396;1" dur="21s" repeatCount="indefinite"/></rect>
<rect x="87" y="97" width="102" height="66" rx="10" fill="none" stroke="#f5a623" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0;1;1;0;0" keyTimes="0;0.0403;0.0498;0.0832;0.0927;0.6546;0.6641;0.6974;0.707;1" dur="21s" repeatCount="indefinite"/></rect>
<rect x="189" y="97" width="102" height="66" rx="10" fill="none" stroke="#f5a623" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0;1;1;0;0" keyTimes="0;0.0777;0.0872;0.1205;0.13;0.6919;0.7015;0.7348;0.7443;1" dur="21s" repeatCount="indefinite"/></rect>
<rect x="291" y="97" width="102" height="66" rx="10" fill="none" stroke="#f5a623" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0;1;1;0;0" keyTimes="0;0.115;0.1245;0.1579;0.1674;0.7293;0.7388;0.7722;0.7817;1" dur="21s" repeatCount="indefinite"/></rect>
<rect x="393" y="97" width="102" height="66" rx="10" fill="none" stroke="#f5a623" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.1524;0.1619;0.1952;0.2048;1" dur="21s" repeatCount="indefinite"/></rect>
<rect x="495" y="97" width="102" height="66" rx="10" fill="none" stroke="#f5a623" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.1897;0.1993;0.2326;0.2421;1" dur="21s" repeatCount="indefinite"/></rect>
<rect x="597" y="97" width="102" height="66" rx="10" fill="none" stroke="#f5a623" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.2655;0.2751;0.3084;0.3179;1" dur="21s" repeatCount="indefinite"/></rect>
<rect x="699" y="97" width="102" height="66" rx="10" fill="none" stroke="#f5a623" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.3278;0.3374;0.3707;0.3802;1" dur="21s" repeatCount="indefinite"/></rect>
<rect x="544" y="192" width="106" height="56" rx="10" fill="none" stroke="#f5a623" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.2276;0.2372;0.2705;0.28;1" dur="21s" repeatCount="indefinite"/></rect>
<text x="450" y="268" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.0143;0.0238;0.0571;0.0667;1" dur="21s" repeatCount="indefinite"/>TLS termination: the HTTPS connection is decrypted</text>
<text x="450" y="268" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.0667;0.0762;0.1143;0.1238;1" dur="21s" repeatCount="indefinite"/>Authentication: the JWT signature and expiry are checked</text>
<text x="450" y="268" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.1238;0.1333;0.1571;0.1667;1" dur="21s" repeatCount="indefinite"/>Rate limiting: the caller's bucket still has tokens</text>
<text x="450" y="268" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.1667;0.1762;0.2;0.2095;1" dur="21s" repeatCount="indefinite"/>Transformation: a trace ID header is added</text>
<text x="450" y="268" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.2095;0.219;0.2333;0.2429;1" dur="21s" repeatCount="indefinite"/>Routing: /orders goes to the order service</text>
<text x="450" y="268" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.2429;0.2524;0.2762;0.2857;1" dur="21s" repeatCount="indefinite"/>The backend does the work and returns a result</text>
<text x="450" y="268" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.3;0.3095;0.3714;0.381;1" dur="21s" repeatCount="indefinite"/>Response shaping: CORS headers added, internal headers removed, body compressed</text>
<text x="450" y="268" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.381;0.3905;0.5604;0.57;1" dur="21s" repeatCount="indefinite"/>The response returns to the client. Telemetry is emitted on the side</text>
<text x="450" y="268" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.6286;0.6381;0.7293;0.7388;1" dur="21s" repeatCount="indefinite"/>A second request. The caller has already used up its tokens</text>
<text x="450" y="268" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.7388;0.7484;0.8872;0.8967;1" dur="21s" repeatCount="indefinite"/>Rejected at stage 3. The 429 goes straight back and the backend is never called</text>
<g opacity="0"><animateMotion dur="21s" repeatCount="indefinite" calcMode="linear" keyPoints="0;0;1;1" keyTimes="0;0.0143;0.0872;1" path="M41 130 L138 130 L240 130"/><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.0143;0.0214;0.08;0.0872;1" dur="21s" repeatCount="indefinite"/><circle r="7" fill="#d9534f" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke">GET /orders</text></g>
<g opacity="0"><animateMotion dur="21s" repeatCount="indefinite" calcMode="linear" keyPoints="0;0;1;1" keyTimes="0;0.0872;0.1993;1" path="M240 130 L342 130 L444 130 L546 130"/><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.0872;0.0943;0.1921;0.1993;1" dur="21s" repeatCount="indefinite"/><circle r="7" fill="#d9534f" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke">+ trace ID</text></g>
<g opacity="0"><animateMotion dur="21s" repeatCount="indefinite" calcMode="linear" keyPoints="0;0;1;1" keyTimes="0;0.1993;0.2751;1" path="M546 130 L597 220 L648 130"/><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.1993;0.2064;0.2679;0.2751;1" dur="21s" repeatCount="indefinite"/><circle r="7" fill="#d9534f" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke">to service and back</text></g>
<g opacity="0"><animateMotion dur="21s" repeatCount="indefinite" calcMode="linear" keyPoints="0;0;1;1" keyTimes="0;0.3;0.57;1" path="M648 130 L648 50 L41 50 L41 100"/><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.3;0.3071;0.5628;0.57;1" dur="21s" repeatCount="indefinite"/><circle r="7" fill="#2e9b5f" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke">200 OK</text></g>
<g opacity="0"><animateMotion dur="21s" repeatCount="indefinite" calcMode="linear" keyPoints="0;0;1;1" keyTimes="0;0.3;0.3374;1" path="M648 130 L750 130"/><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.3;0.3071;0.3302;0.3374;1" dur="21s" repeatCount="indefinite"/><circle r="7" fill="#2f6fdd" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke">metrics</text></g>
<g opacity="0"><animateMotion dur="21s" repeatCount="indefinite" calcMode="linear" keyPoints="0;0;1;1" keyTimes="0;0.6286;0.7388;1" path="M41 130 L138 130 L240 130 L342 130"/><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.6286;0.6357;0.7317;0.7388;1" dur="21s" repeatCount="indefinite"/><circle r="7" fill="#d9534f" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke">GET /orders</text></g>
<g opacity="0"><animateMotion dur="21s" repeatCount="indefinite" calcMode="linear" keyPoints="0;0;1;1" keyTimes="0;0.7388;0.8967;1" path="M342 130 L342 50 L41 50 L41 100"/><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.7388;0.746;0.8896;0.8967;1" dur="21s" repeatCount="indefinite"/><circle r="7" fill="#e08a1e" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke">429 Too Many Requests</text></g>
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

<svg viewBox="0 0 830 280" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Live view of the public edge pattern: DNS lookup, then a request through CDN, WAF, API gateway and service, and a cached reply" style="width:100%;max-width:830px;height:auto;font-family:sans-serif;display:block;margin:0 auto">
<rect x="6" y="90" width="120" height="70" rx="8" fill="#f0f0f0" stroke="#999"/>
<text x="66" y="120.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Client</text>
<text x="66" y="137.5" text-anchor="middle" font-size="11" fill="#1a1a1a">browser or app</text>
<rect x="176" y="90" width="130" height="70" rx="8" fill="#e8f0fe" stroke="#4a6fa5"/>
<text x="241" y="120.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">CDN</text>
<text x="241" y="137.5" text-anchor="middle" font-size="11" fill="#1a1a1a">CloudFront</text>
<rect x="346" y="90" width="130" height="70" rx="8" fill="#fdecea" stroke="#d9534f"/>
<text x="411" y="120.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">WAF</text>
<text x="411" y="137.5" text-anchor="middle" font-size="11" fill="#1a1a1a">blocks attacks</text>
<rect x="516" y="90" width="130" height="70" rx="8" fill="#e8f0fe" stroke="#4a6fa5"/>
<text x="581" y="120.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">API gateway</text>
<text x="581" y="137.5" text-anchor="middle" font-size="11" fill="#1a1a1a">auth, limits, routing</text>
<rect x="686" y="90" width="130" height="70" rx="8" fill="#e6f4ea" stroke="#3f8f5a"/>
<text x="751" y="120.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Service</text>
<text x="751" y="137.5" text-anchor="middle" font-size="11" fill="#1a1a1a">your backend</text>
<rect x="86" y="200" width="130" height="50" rx="8" fill="#fff4e0" stroke="#b9822f"/>
<text x="151" y="220.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">DNS</text>
<text x="151" y="237.5" text-anchor="middle" font-size="11" fill="#1a1a1a">Route 53</text>
<path d="M126 125 L176 125" fill="none" stroke="#8a98ab" stroke-width="2" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M301 125 L346 125" fill="none" stroke="#8a98ab" stroke-width="2" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M471 125 L516 125" fill="none" stroke="#8a98ab" stroke-width="2" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M641 125 L686 125" fill="none" stroke="#8a98ab" stroke-width="2" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<rect x="3" y="87" width="126" height="76" rx="10" fill="none" stroke="#f5a623" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0;1;1;0;0;1;1;0;0;1;1;0;0" keyTimes="0;0.0042;0.0125;0.0417;0.05;0.1081;0.1164;0.1667;0.175;0.6663;0.6747;0.7375;0.7458;0.8667;0.875;0.9042;0.9125;1" dur="24s" repeatCount="indefinite"/></rect>
<rect x="173" y="87" width="136" height="76" rx="10" fill="none" stroke="#f5a623" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0;1;1;0;0" keyTimes="0;0.1899;0.1983;0.2274;0.2358;0.7608;0.7691;0.7983;0.8066;1" dur="24s" repeatCount="indefinite"/></rect>
<rect x="343" y="87" width="136" height="76" rx="10" fill="none" stroke="#f5a623" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.249;0.2573;0.2865;0.2948;1" dur="24s" repeatCount="indefinite"/></rect>
<rect x="513" y="87" width="136" height="76" rx="10" fill="none" stroke="#f5a623" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.308;0.3163;0.3455;0.3538;1" dur="24s" repeatCount="indefinite"/></rect>
<rect x="683" y="87" width="136" height="76" rx="10" fill="none" stroke="#f5a623" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.367;0.3753;0.4045;0.4128;1" dur="24s" repeatCount="indefinite"/></rect>
<rect x="83" y="197" width="136" height="56" rx="10" fill="none" stroke="#f5a623" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.0497;0.0581;0.1;0.1083;1" dur="24s" repeatCount="indefinite"/></rect>
<text x="415" y="270" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.0125;0.0208;0.05;0.0583;1" dur="24s" repeatCount="indefinite"/>1. The client asks DNS for the gateway's IP address</text>
<text x="415" y="270" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.0708;0.0792;0.1083;0.1167;1" dur="24s" repeatCount="indefinite"/>2. DNS answers with the address of the CDN</text>
<text x="415" y="270" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.1375;0.1458;0.1917;0.2;1" dur="24s" repeatCount="indefinite"/>3. The request reaches the CDN edge. Nothing cached, so it goes on</text>
<text x="415" y="270" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.2;0.2083;0.25;0.2583;1" dur="24s" repeatCount="indefinite"/>4. The WAF checks for attacks such as SQL injection and bad bots</text>
<text x="415" y="270" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.2583;0.2667;0.3083;0.3167;1" dur="24s" repeatCount="indefinite"/>5. The API gateway checks the token, the rate limit and the route</text>
<text x="415" y="270" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.3167;0.325;0.3708;0.3792;1" dur="24s" repeatCount="indefinite"/>6. The service handles the request</text>
<text x="415" y="270" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.4;0.4083;0.6663;0.6747;1" dur="24s" repeatCount="indefinite"/>7. The response returns the same way. The CDN may keep a copy</text>
<text x="415" y="270" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.7083;0.7167;0.8667;0.875;1" dur="24s" repeatCount="indefinite"/>Next time: the CDN has a copy and answers. The gateway and service are never touched</text>
<g opacity="0"><animateMotion dur="24s" repeatCount="indefinite" calcMode="linear" keyPoints="0;0;1;1" keyTimes="0;0.0125;0.0581;1" path="M66 125 L151 225"/><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.0125;0.0187;0.0518;0.0581;1" dur="24s" repeatCount="indefinite"/><circle r="7" fill="#2f6fdd" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke">DNS query</text></g>
<g opacity="0"><animateMotion dur="24s" repeatCount="indefinite" calcMode="linear" keyPoints="0;0;1;1" keyTimes="0;0.0708;0.1164;1" path="M151 225 L66 125"/><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.0708;0.0771;0.1102;0.1164;1" dur="24s" repeatCount="indefinite"/><circle r="7" fill="#2f6fdd" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke">IP address</text></g>
<g opacity="0"><animateMotion dur="24s" repeatCount="indefinite" calcMode="linear" keyPoints="0;0;1;1" keyTimes="0;0.1375;0.1983;1" path="M66 125 L241 125"/><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.1375;0.1437;0.192;0.1983;1" dur="24s" repeatCount="indefinite"/><circle r="7" fill="#d9534f" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke">HTTPS request</text></g>
<g opacity="0"><animateMotion dur="24s" repeatCount="indefinite" calcMode="linear" keyPoints="0;0;1;1" keyTimes="0;0.1983;0.2573;1" path="M241 125 L411 125"/><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.1983;0.2045;0.251;0.2573;1" dur="24s" repeatCount="indefinite"/><circle r="7" fill="#d9534f" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="24s" repeatCount="indefinite" calcMode="linear" keyPoints="0;0;1;1" keyTimes="0;0.2573;0.3163;1" path="M411 125 L581 125"/><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.2573;0.2635;0.3101;0.3163;1" dur="24s" repeatCount="indefinite"/><circle r="7" fill="#d9534f" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="24s" repeatCount="indefinite" calcMode="linear" keyPoints="0;0;1;1" keyTimes="0;0.3163;0.3753;1" path="M581 125 L751 125"/><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.3163;0.3226;0.3691;0.3753;1" dur="24s" repeatCount="indefinite"/><circle r="7" fill="#d9534f" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="24s" repeatCount="indefinite" calcMode="linear" keyPoints="0;0;1;1" keyTimes="0;0.4;0.6747;1" path="M751 125 L751 178 L66 178 L66 125"/><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.4;0.4062;0.6684;0.6747;1" dur="24s" repeatCount="indefinite"/><circle r="7" fill="#2e9b5f" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke">response</text></g>
<g opacity="0"><animateMotion dur="24s" repeatCount="indefinite" calcMode="linear" keyPoints="0;0;1;1" keyTimes="0;0.7083;0.7691;1" path="M66 125 L241 125"/><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.7083;0.7146;0.7628;0.7691;1" dur="24s" repeatCount="indefinite"/><circle r="7" fill="#d9534f" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke">same request</text></g>
<g opacity="0"><animateMotion dur="24s" repeatCount="indefinite" calcMode="linear" keyPoints="0;0;1;1" keyTimes="0;0.7774;0.875;1" path="M241 125 L241 178 L66 178 L66 125"/><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.7774;0.7837;0.8688;0.875;1" dur="24s" repeatCount="indefinite"/><circle r="7" fill="#2e9b5f" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke">cached copy</text></g>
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
