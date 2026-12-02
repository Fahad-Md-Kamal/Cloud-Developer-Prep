---
title: "Django Caching, Async & Background Tasks: Cache Levels, ASGI & Task Queues"
---

# Django Caching, Async & Background Tasks: Cache Levels, ASGI & Task Queues

Three ways to make a Django app faster and more responsive: remember
results (caching), wait without blocking (async), and move slow work out
of the request (background tasks). This page expands the short
[Caching](django-drf.md#9-caching) and
[Async Views](django-drf.md#16-async-views-in-djangodrf) notes in the DRF
deep dive. Builds on the
[Request Lifecycle](django-request-lifecycle-and-middleware.md) and
[ORM Internals](django-orm-internals-and-performance.md).

!!! note "Version"
    Django 6.0 added a built-in **Tasks framework** (§5). It defines and
    queues tasks but does not include a production worker, so most teams
    still use Celery or a similar tool. Check the
    [Django docs](https://docs.djangoproject.com/en/dev/topics/tasks/)
    for the current backends and settings.

## 1. "How does caching work in Django?"

<svg viewBox="0 30 900 370" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Live view of Django caching: cache hits return quickly while misses go to the database and fill the cache, and a stampede of requests can hit the database together" style="width:100%;max-width:900px;height:auto;display:block;margin:0 auto;font-family:sans-serif">
<rect x="10" y="150" width="110" height="74" rx="8" fill="#f0f0f0" stroke="#999"/>
<text x="65" y="191" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Browser</text>
<rect x="210" y="150" width="150" height="74" rx="8" fill="#e8f0fe" stroke="#4a6fa5"/>
<text x="285" y="182.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Django view</text>
<text x="285" y="199.5" text-anchor="middle" font-size="11" fill="#1a1a1a">cache.get(key)</text>
<rect x="520" y="50" width="180" height="70" rx="8" fill="#e6f4ea" stroke="#3f8f5a"/>
<text x="610" y="80.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Cache</text>
<text x="610" y="97.5" text-anchor="middle" font-size="11" fill="#1a1a1a">Redis / Memcached</text>
<rect x="520" y="250" width="180" height="70" rx="8" fill="#f0f0f0" stroke="#999"/>
<text x="610" y="280.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Database</text>
<text x="610" y="297.5" text-anchor="middle" font-size="11" fill="#1a1a1a">slow, expensive query</text>
<text x="610" y="345" text-anchor="middle" font-size="11" font-weight="bold" fill="#6c2e85">Stampede: when a hot key expires, many requests miss together</text>
<text x="610" y="362" text-anchor="middle" font-size="11" fill="#555">and all hit the database. Use locks or a refresh before expiry.</text>
<circle cx="180.16" cy="388" r="6" fill="#2e9b5f" stroke="#ffffff" stroke-width="1.5"/>
<text x="190.16" y="392" text-anchor="start" font-size="11" fill="#1a1a1a">cache hit (fast)</text>
<circle cx="312.72" cy="388" r="6" fill="#e08a1e" stroke="#ffffff" stroke-width="1.5"/>
<text x="322.72" y="392" text-anchor="start" font-size="11" fill="#1a1a1a">cache miss: compute, then store</text>
<circle cx="537.68" cy="388" r="6" fill="#8e44ad" stroke="#ffffff" stroke-width="1.5"/>
<text x="547.68" y="392" text-anchor="start" font-size="11" fill="#1a1a1a">stampede on an expired key</text>
<path d="M120 187 L210 187" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M360 170 L520 85" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M360 205 L520 285" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M65 172 L285 172 L610 80 L305 172 L65 172" fill="none" stroke="#2e9b5f" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M65 200 L285 200 L610 100 L300 200 L610 285 L320 205 L610 112 L285 205 L65 205" fill="none" stroke="#e08a1e" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M285 215 L610 270" fill="none" stroke="#8e44ad" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<rect x="207" y="147" width="156" height="80" rx="10" fill="none" stroke="#2e9b5f" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.4948;0.5554;0.7372;0.7977;1" dur="3.301s" repeatCount="indefinite"/></rect>
<rect x="517" y="47" width="186" height="76" rx="10" fill="none" stroke="#2e9b5f" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.3475;0.4081;0.5899;0.6505;1" dur="3.301s" repeatCount="indefinite"/></rect>
<rect x="205" y="145" width="160" height="84" rx="11" fill="none" stroke="#e08a1e" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.0714;0.0908;0.1492;0.1687;1" dur="10.2776s" repeatCount="indefinite"/></rect>
<rect x="515" y="45" width="190" height="80" rx="11" fill="none" stroke="#e08a1e" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.3471;0.3665;0.4249;0.4444;1" dur="10.2776s" repeatCount="indefinite"/></rect>
<rect x="517" y="247" width="186" height="76" rx="10" fill="none" stroke="#e08a1e" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.8718;0.8913;0.9496;0.9691;1" dur="10.2776s" repeatCount="indefinite"/></rect>
<rect x="513" y="43" width="194" height="84" rx="12" fill="none" stroke="#e08a1e" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.3627;0.3821;0.4405;0.46;1" dur="10.2776s" repeatCount="indefinite"/></rect>
<g opacity="0"><animateMotion dur="9.9029s" begin="-0s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.9394;1" path="M65 172 L285 172 L610 80 L305 172 L65 172"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0252;0.9142;0.9394;1" dur="9.9029s" begin="-0s" repeatCount="indefinite"/><circle r="7" fill="#2e9b5f" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0101;0.175;0.1851;1" dur="9.9029s" repeatCount="indefinite"/>GET /stats</text><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.1851;0.1952;0.4593;0.4694;1" dur="9.9029s" repeatCount="indefinite"/>cache.get</text><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.4694;0.4795;0.7274;0.7374;1" dur="9.9029s" repeatCount="indefinite"/>HIT</text><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.7374;0.7475;0.9293;0.9394;1" dur="9.9029s" repeatCount="indefinite"/>200 in 2 ms</text></g>
<g opacity="0"><animateMotion dur="9.9029s" begin="-3.301s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.9394;1" path="M65 172 L285 172 L610 80 L305 172 L65 172"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0252;0.9142;0.9394;1" dur="9.9029s" begin="-3.301s" repeatCount="indefinite"/><circle r="7" fill="#2e9b5f" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="9.9029s" begin="-6.6019s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.9394;1" path="M65 172 L285 172 L610 80 L305 172 L65 172"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0252;0.9142;0.9394;1" dur="9.9029s" begin="-6.6019s" repeatCount="indefinite"/><circle r="7" fill="#2e9b5f" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="20.5553s" begin="-0.9s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.9611;1" path="M65 200 L285 200 L610 100 L300 200 L610 285 L320 205 L610 112 L285 205 L65 205"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0122;0.9489;0.9611;1" dur="20.5553s" begin="-0.9s" repeatCount="indefinite"/><circle r="7" fill="#e08a1e" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0.9s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0049;0.2222;0.227;1" dur="20.5553s" repeatCount="indefinite"/>GET /stats (cold)</text><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0.9s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.227;0.2319;0.4846;0.4894;1" dur="20.5553s" repeatCount="indefinite"/>MISS</text><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0.9s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.4894;0.4943;0.73;0.7348;1" dur="20.5553s" repeatCount="indefinite"/>compute from DB</text><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0.9s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.7348;0.7397;0.9562;0.9611;1" dur="20.5553s" repeatCount="indefinite"/>cache.set(ttl=300)</text><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0.9s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.9611;0.9611;0.9611;0.9611;1" dur="20.5553s" repeatCount="indefinite"/>200 in 180 ms</text></g>
<g opacity="0"><animateMotion dur="20.5553s" begin="-11.1776s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.9611;1" path="M65 200 L285 200 L610 100 L300 200 L610 285 L320 205 L610 112 L285 205 L65 205"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0122;0.9489;0.9611;1" dur="20.5553s" begin="-11.1776s" repeatCount="indefinite"/><circle r="7" fill="#e08a1e" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="2.2975s" begin="-0.3s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.9565;1" path="M285 215 L610 270"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0765;0.88;0.9565;1" dur="2.2975s" begin="-0.3s" repeatCount="indefinite"/><circle r="5" fill="#8e44ad" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0.3s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0435;0.9129;0.9565;1" dur="2.2975s" repeatCount="indefinite"/>50 requests miss at once</text></g>
<g opacity="0"><animateMotion dur="2.2975s" begin="-0.7595s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.9565;1" path="M285 215 L610 270"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0765;0.88;0.9565;1" dur="2.2975s" begin="-0.7595s" repeatCount="indefinite"/><circle r="5" fill="#8e44ad" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="2.2975s" begin="-1.219s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.9565;1" path="M285 215 L610 270"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0765;0.88;0.9565;1" dur="2.2975s" begin="-1.219s" repeatCount="indefinite"/><circle r="5" fill="#8e44ad" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="2.2975s" begin="-1.6785s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.9565;1" path="M285 215 L610 270"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0765;0.88;0.9565;1" dur="2.2975s" begin="-1.6785s" repeatCount="indefinite"/><circle r="5" fill="#8e44ad" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="2.2975s" begin="-2.138s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.9565;1" path="M285 215 L610 270"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0765;0.88;0.9565;1" dur="2.2975s" begin="-2.138s" repeatCount="indefinite"/><circle r="5" fill="#8e44ad" stroke="#ffffff" stroke-width="2"/></g>
</svg>

**Answer:** Store the result of expensive work in a fast store, and reuse
it until it is stale.

- **Hit:** the value is in the cache. Return it (in milliseconds).
- **Miss:** it is not. Compute it, store it with an expiry time (TTL,
  Time To Live), and return it.
- **Backends** (`CACHES` setting):

| Backend | Use for |
|---|---|
| `LocMemCache` | Development and tests. Per-process, not shared |
| **Redis** (`django.core.cache.backends.redis.RedisCache`) | Production default. Shared across servers |
| `Memcached` | Production, simple key-value |
| `DatabaseCache`, `FileBasedCache` | Rarely. Slow compared to memory |
| `DummyCache` | Disable caching without changing code |

```python
from django.core.cache import cache

def dashboard_stats(org_id):
    key = f"dash:v2:{org_id}"                       # include everything the value depends on
    stats = cache.get(key)
    if stats is None:
        stats = compute_expensive_stats(org_id)
        cache.set(key, stats, timeout=300)
    return stats
# or in one line: cache.get_or_set(key, lambda: compute_expensive_stats(org_id), 300)
```

## 2. "Which cache levels does Django give me?"

**Answer:** Four, from coarse to fine. Choose the smallest one that works.

| Level | How | Good for | Risk |
|---|---|---|---|
| **Per-site** | `UpdateCacheMiddleware` / `FetchFromCacheMiddleware` | Mostly static sites | Caches everything, including pages that differ per user |
| **Per-view** | `@cache_page(60 * 15)` | Public pages and feeds | Same response for everyone unless it varies correctly |
| **Template fragment** | `{% load cache %}{% cache 500 sidebar %}...{% endcache %}` | An expensive part of a page | Stale fragments |
| **Low-level API** | `cache.get/set/delete/get_many` | Computed values, API responses | You must design keys and invalidation |

- **Per-user data:** do not put it in a shared per-view cache. Use `Vary`
  headers (`vary_on_cookie`) so each user gets their own entry, or cache
  inside the view with a key that includes the user.
- **Browser and CDN caching** also matters: `Cache-Control` headers
  (`cache_control`, `never_cache`), and `ETag`/`Last-Modified` (the
  `condition` decorator) let clients skip downloading unchanged pages. See
  [CloudFront](../../../cloud-devops/aws/networking/cloudfront-cdn.md).
- **Do not cache errors or secrets,** and do not cache before checking
  permissions.

## 3. "Why is cache invalidation hard, and what is a stampede?"

**Answer:** Stale data is the price of caching, and a popular key
expiring can overload the database.

- **Invalidation options:**
    - **TTL only:** simple, accepts staleness up to the TTL.
    - **Explicit delete:** call `cache.delete(key)` when the data changes.
      Do it in `transaction.on_commit`, so you do not clear the cache
      before the new data is committed (an old value could be re-cached).
    - **Versioned keys:** put a version or a "last updated" value in the
      key (`dash:v2:{org}:{updated_at}`), so old keys are simply never read.
- **Stampede (thundering herd):** a hot key expires. 50 requests all miss
  at the same moment and all run the expensive query (the purple packets in
  the diagram).
- **Mitigations:**
    - Add **random jitter** to TTLs so keys do not all expire together.
    - Use a **lock** (`cache.add(lock_key, 1, timeout=30)` succeeds only
      for one caller), so one request recomputes while the others wait or
      serve the old value.
    - **Refresh before expiry** in a background task.
    - Serve **stale while revalidating**.
- **Cache keys:** keep them predictable, namespaced and versioned
  (`KEY_PREFIX`, `VERSION`). Treat anything in the cache as disposable:
  the app must still work if the cache is empty.
- See [Caching Layers & Global Accelerator](../../../cloud-devops/aws/networking/caching-layers-and-global-accelerator.md)
  and [DynamoDB & ElastiCache](../../../cloud-devops/aws/databases/dynamodb-and-elasticache.md).

## 4. "When does async Django help, and when does it not?"

**Answer:** Async helps when a request *waits* on slow I/O that can be done
at the same time. It does not speed up CPU work or a single database
query.

```python
import asyncio, httpx

async def order_overview(request, order_id):
    async with httpx.AsyncClient() as client:
        payment, shipping, stock = await asyncio.gather(          # three calls at once
            client.get(f"https://pay.example.com/orders/{order_id}"),
            client.get(f"https://ship.example.com/orders/{order_id}"),
            client.get(f"https://stock.example.com/orders/{order_id}"),
        )
    order = await Order.objects.aget(pk=order_id)                # async ORM method
    return JsonResponse({"order": order.status, "payment": payment.json(), "shipping": shipping.json()})
```

- **Run under ASGI** (uvicorn, Daphne, Hypercorn) to use async properly.
  See [Settings & Deployment](django-settings-and-deployment.md).
- **Good fits:** calling several external services in parallel, streaming
  responses, long-lived connections, WebSockets (which need Django
  Channels).
- **Poor fits:** a page that only runs ORM queries and renders a template.
  The database call still runs in a worker thread, so there is little to
  gain. See [Is the async ORM truly async?](django-orm-internals-and-performance.md#7-is-the-async-orm-truly-async).
- **Crossing the boundary:**
    - `sync_to_async(func)`: call blocking code from async code (runs it in
      a thread).
    - `async_to_sync(func)`: call async code from sync code.
- **Common error:** `SynchronousOnlyOperation` means you used the sync ORM
  inside an `async def`. Use the `a`-methods or `sync_to_async`.
- **Never run blocking code in an async view** (`time.sleep`, `requests`,
  heavy CPU). It freezes the event loop for everyone. See
  [AsyncIO Internals](../../concurrency/asyncio-internals.md) and
  [Choosing a Concurrency Model](../../concurrency/choosing-a-concurrency-model.md).
- **DRF:** classic DRF views are synchronous. See the note in
  [Async Views in Django/DRF](django-drf.md#16-async-views-in-djangodrf).
- **If you mostly need async,** compare with FastAPI in
  [Choosing a Python Web Framework](../choosing-a-python-web-framework.md).

## 5. "How do I run slow work outside the request?"

**Answer:** Put it on a queue. A separate worker process runs it later.

- **Why:** a request that sends an email, builds a PDF, or calls a slow
  API makes the user wait, ties up a worker, and fails if the client gives
  up. A queued task lets the request return at once.
- **The parts:** your code *enqueues* a message, a **broker** (Redis or a
  message queue) holds it, and a **worker** process takes it and runs it.
- **Options:**

| Tool | Notes |
|---|---|
| **Celery** | The long-standing standard. Retries, schedules (beat), many brokers. Heavier to operate |
| **RQ / Huey / Dramatiq** | Simpler alternatives, often Redis only |
| **Django Tasks framework (6.0)** | A built-in `@task` API to define and enqueue tasks. Does **not** run workers. Built-in backends are for development and testing, so production needs a third-party backend |
| **Cloud queues** | SQS, with your own consumers. See [Messaging & Event-Driven Services](../../../cloud-devops/aws/integration-and-analytics/messaging-and-event-driven-services.md) |

```python
# Sketch of the 6.0 style (check the docs for exact settings and backends)
from django.tasks import task

@task
def send_receipt(order_id: int):
    order = Order.objects.get(pk=order_id)      # pass IDs, not objects
    ...

# in a view, enqueue AFTER the transaction commits
transaction.on_commit(lambda: send_receipt.enqueue(order_id=order.pk))
```

- **Pass IDs, not objects.** Data may change before the task runs, and
  objects must be serialized.
- **Enqueue inside `transaction.on_commit`** so the worker never looks for
  a row that is not committed yet, or work that was rolled back. See
  [Transactions](django-orm-internals-and-performance.md#5-how-do-transactions-work-in-django).
- **Make tasks idempotent** (safe to run twice). Queues deliver at least
  once, and retries happen.
- **Retries and backoff:** retry failures with growing delays, and cap them.
  Send hopeless tasks to a dead-letter queue. See
  [Circuit Breakers, Retries & Bulkheads](../../../distributed-systems/circuit-breakers-retries-and-bulkheads.md).
- **Do not use signals for heavy work.** A signal runs inline in the
  request. See [Django Signals](django-drf.md#5-django-signals-and-why-to-be-careful-with-them).
- **Monitor queue length and task failures.** A growing queue is an
  outage waiting to happen.

## 6. Interview Questions You're Likely to Get Asked

**Caching**

- "Which cache levels does Django offer?" — expects site, view, template
  fragment, low-level (§2).
- "How do you invalidate a cache entry correctly?" — expects delete or
  versioned keys, after commit (§3).
- "What is a cache stampede and how do you reduce it?" — expects jitter,
  locks, refresh ahead (§3).
- "What must you be careful about when caching a view?" — expects
  per-user data and `Vary` (§2).

**Async and tasks**

- "When would you use an async view?" — expects parallel I/O to several
  services, not a plain ORM page (§4).
- "What is `SynchronousOnlyOperation`?" — expects sync ORM in async code (§4).
- "How do you send an email without making the user wait?" — expects a
  task queue, enqueued on commit, idempotent (§5).
- "Django 6.0 added tasks. Is Celery obsolete?" — expects no: Django
  defines the API but has no production worker (§5).

## Code Samples

No dedicated code samples for this page. The cache and async snippets
above run in any project. For a local cache with Redis:

```bash
docker run -d --name redis -p 127.0.0.1:6379:6379 redis:7
# settings: CACHES = {"default": {"BACKEND": "django.core.cache.backends.redis.RedisCache", "LOCATION": "redis://127.0.0.1:6379/1"}}
```
