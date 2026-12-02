---
title: "AWS API Gateway vs. Kong: Types, Deployment Modes & Trade-offs"
---

# AWS API Gateway vs. Kong: Types, Deployment Modes & Trade-offs

The two gateways interviewers compare most: a managed AWS service and a
self-run open-source proxy. Read [API Gateway Architecture](api-gateway-architecture.md)
and [Request Lifecycle & Patterns](api-gateway-request-lifecycle-and-patterns.md)
first. For Kong's plugins and config, see [Kong API Gateway](kong-api-gateway.md).

!!! note "Version"
    Kong Gateway is on the 3.x line. AWS prices below are us-east-1
    list prices at the time of writing; prices change and vary by
    region, so check the
    [AWS pricing page](https://aws.amazon.com/api-gateway/pricing/)
    before quoting numbers.

## 1. "What are the types of AWS API Gateway, and how do you choose?"

**Answer:** Three types. Default to HTTP APIs, and move to REST APIs
only when you need a REST-only feature.

| Type | Best for | Key points |
|---|---|---|
| **HTTP API** | Most new APIs, Lambda or HTTP backends | Lower latency, about $1.00 per million requests, built-in JWT authorizer (works with OIDC, OpenID Connect) |
| **REST API** | APIs needing full API management | About $3.50 per million requests, API keys and usage plans, per-client throttling, request validation, response caching, AWS WAF, private endpoints |
| **WebSocket API** | Real-time, two-way messaging (chat, live dashboards) | Persistent connections, routes by message content |

- AWS says HTTP APIs offer up to about 71% lower cost and 60% lower
  latency than REST APIs ([AWS docs](https://docs.aws.amazon.com/apigateway/latest/developerguide/http-api-vs-rest.html)).
- **Choose REST** if you need API keys, per-client throttling, WAF,
  caching, or private endpoints. Otherwise HTTP.
- Both can share one custom domain, so routes can be split across them.
- **Pros of AWS API Gateway:** no servers to run, scales automatically,
  deep AWS integration (Lambda, Cognito, CloudWatch, IAM). See
  [Serverless & Managed Compute](../cloud-devops/aws/containers-and-serverless/serverless-and-managed-compute.md).
- **Cons:** cloud lock-in, per-request pricing that grows with traffic,
  and limits you cannot change (such as the integration timeout).

## 2. "How is Kong built, and what are its deployment modes?"

**Answer:** Kong is a gateway built on NGINX (a fast web server) and
OpenResty (NGINX plus LuaJIT, a fast Lua runtime). Plugins run as Lua
inside the request path, which is why latency stays low.

| Mode | How it works | Use when |
|---|---|---|
| **Traditional (clustered)** | Every node reads config from a shared PostgreSQL database | Simple setups; the database is an extra dependency |
| **Hybrid** | A **control plane** holds config and the admin API. **Data planes** only proxy traffic | Many nodes, multiple regions or clouds |
| **DB-less** | Config comes from a declarative YAML file. No database | GitOps and Kubernetes |

- **Control plane vs. data plane:** the control plane decides what the
  rules are. The data plane applies them to live traffic. Splitting
  them keeps the admin surface off the traffic-serving nodes.
- **Key advantage of hybrid mode:** each data plane caches its last
  config locally. If the control plane goes down, data planes keep
  serving traffic, and can even restart from the cache. You just cannot
  change config until it returns. ([Kong docs](https://developer.konghq.com/gateway/hybrid-mode/))
- **Extensibility:** 200+ plugins (auth, rate limiting backed by
  Redis, logging) plus custom plugins in Lua, Go, Python, or
  JavaScript. Non-Lua plugins run in a separate plugin-server process,
  which costs some speed versus native Lua.
- **Pros:** very low added latency (typically 1-3 ms), portable across
  clouds and Kubernetes.
- **Cons:** you operate it: upgrades, scaling, high availability,
  security patches.

## 3. "AWS API Gateway or Kong, how would you decide?"

**Answer:** Managed and AWS-only → AWS API Gateway. Portable,
multi-cloud, or Kubernetes-first → Kong.

| Question | AWS API Gateway | Kong |
|---|---|---|
| Who runs it? | AWS | You (or Kong's Konnect hosted control plane) |
| Pricing | Per request | Infrastructure cost, plus license for Enterprise |
| Portability | AWS only | Any cloud, on-prem, Kubernetes |
| Latency | Low (HTTP API); higher on REST API | Lowest, runs next to your services |
| Config style | Console, IaC (Infrastructure as Code: Terraform, CloudFormation) | Declarative YAML, Git-friendly |
| Custom logic | Lambda authorizers | Plugins in Lua, Go, Python, JS |
| Best fit | Serverless, small teams | Platform teams, Kubernetes, multi-cloud |

- A common real answer is **both** (the hybrid pattern in
  [Request Lifecycle §4](api-gateway-request-lifecycle-and-patterns.md#4-what-are-the-common-ways-to-deploy-an-api-gateway)).
- Team size matters. A small team without platform engineers pays less
  overall for the managed service even at higher per-request cost.

## 4. Interview Questions You're Likely to Get Asked

**AWS**

- "HTTP API or REST API for a new Lambda backend?" — expects HTTP API
  unless API keys, WAF, caching, or private endpoints are needed (§1).

**Kong**

- "What happens to Kong traffic if the control plane dies?" — expects
  data planes keep serving from their cached config (§2).
- "What is DB-less mode good for?" — expects GitOps: config is a file
  in Git, no database to run (§2).

**Comparison**

- "Why might a company run both?" — expects serverless on AWS API
  Gateway, Kubernetes and multi-cloud on Kong (§3).

## Code Samples

No dedicated code samples for this page. Kong declarative config:
[Kong API Gateway §2](kong-api-gateway.md#2-how-would-you-implement-api-key-authentication-and-per-tenant-rate-limiting-in-kong).
