---
title: "Django Settings & Deployment: Config, Gunicorn, Static Files, Migrations & Containers"
---

# Django Settings & Deployment: Config, Gunicorn, Static Files, Migrations & Containers

How to configure Django for different environments and run it in
production: app servers, static files, database connections, migrations,
containers and logging. Builds on the
[Request Lifecycle](django-request-lifecycle-and-middleware.md) and
[Auth, Sessions & Security](django-auth-sessions-and-security.md) (the
safety settings).

## 1. "How should I manage Django settings across environments?"

**Answer:** One codebase, behavior controlled by the environment, and no
secrets in Git.

- **The 12-factor idea:** keep config that changes between deploys
  (database URL, secret key, hosts) in **environment variables**, not in
  code.
- **Layout:** a base settings module with shared defaults, plus small
  `dev`, `test` and `production` modules. `DJANGO_SETTINGS_MODULE` picks
  one.
- **Read variables safely:** a helper library (`django-environ`, or a
  settings class with validation) that fails at startup when a required
  value is missing, so mistakes appear early.
- **Secrets** come from a secrets manager or the platform, injected as
  environment variables or mounted files. See
  [Encryption, Secrets & Identity Federation](../../../cloud-devops/aws/security-and-governance/kms-secrets-and-cognito.md)
  and [Config & Storage (Kubernetes)](../../../cloud-devops/kubernetes/kubernetes-config-and-storage.md).
- **The settings that bite most often:**

| Setting | Why it matters |
|---|---|
| `DEBUG` | Must be `False` in production |
| `ALLOWED_HOSTS` | The hostnames you serve. Wrong value gives 400 errors |
| `SECRET_KEY` | Sign sessions and tokens. Keep secret |
| `DATABASES` | Connection, pooling, timeouts (§3) |
| `USE_TZ`, `TIME_ZONE` | Store UTC, convert for display |
| `STORAGES` | Where static and media files go (§4) |
| `LOGGING` | Where logs go and in what format (§7) |
| `CACHES` | See [Caching](django-caching-async-and-tasks.md) |

- **Feature flags and per-tenant behavior** belong in the database or a
  flag service, not in settings files that need a redeploy.

## 2. "How do I run Django in production: which server, and how many workers?"

<svg viewBox="0 40 900 400" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Live view of a Django deployment: dynamic requests reach app workers and the database while static files come from a CDN and a one-off migration job runs, all at once" style="width:100%;max-width:900px;height:auto;display:block;margin:0 auto;font-family:sans-serif">
<circle cx="118.44" cy="421" r="6" fill="#d9534f" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="269.48" cy="421" r="6" fill="#e08a1e" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="420.52" cy="421" r="6" fill="#17a2b8" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="571.56" cy="421" r="6" fill="#2f6fdd" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="679.48" cy="421" r="6" fill="#8e44ad" stroke="#ffffff" stroke-width="1.5"/>
<path d="M110 207 L150 207" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M270 190 L340 97" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M270 207 L340 207" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M270 225 L340 317" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M510 97 L650 190" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M510 207 L650 207" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M510 317 L650 225" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M730 330 L730 244" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M60 195 L210 195 L425 97 L730 195" fill="none" stroke="#d9534f" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M60 215 L210 215 L425 207 L730 215" fill="none" stroke="#e08a1e" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M60 235 L210 235 L425 317 L730 225" fill="none" stroke="#17a2b8" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M60 244 L60 380 L150 380" fill="none" stroke="#2f6fdd" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M730 330 L730 244" fill="none" stroke="#8e44ad" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<rect x="10" y="170" width="100" height="74" rx="8" fill="#f0f0f0" stroke="#999"/>
<text x="60" y="211" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Users</text>
<rect x="150" y="170" width="120" height="74" rx="8" fill="#e8f0fe" stroke="#4a6fa5"/>
<text x="210" y="202.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Load balancer</text>
<text x="210" y="219.5" text-anchor="middle" font-size="11" fill="#1a1a1a">ALB / ingress</text>
<rect x="340" y="60" width="170" height="74" rx="8" fill="#e6f4ea" stroke="#3f8f5a"/>
<text x="425" y="92.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Worker 1</text>
<text x="425" y="109.5" text-anchor="middle" font-size="11" fill="#1a1a1a">gunicorn + Django</text>
<rect x="340" y="170" width="170" height="74" rx="8" fill="#e6f4ea" stroke="#3f8f5a"/>
<text x="425" y="202.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Worker 2</text>
<text x="425" y="219.5" text-anchor="middle" font-size="11" fill="#1a1a1a">gunicorn + Django</text>
<rect x="340" y="280" width="170" height="74" rx="8" fill="#e6f4ea" stroke="#3f8f5a"/>
<text x="425" y="312.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Worker 3</text>
<text x="425" y="329.5" text-anchor="middle" font-size="11" fill="#1a1a1a">gunicorn + Django</text>
<rect x="650" y="170" width="160" height="74" rx="8" fill="#fff4e0" stroke="#b9822f"/>
<text x="730" y="202.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Database</text>
<text x="730" y="219.5" text-anchor="middle" font-size="11" fill="#1a1a1a">pool of connections</text>
<rect x="150" y="350" width="120" height="60" rx="8" fill="#e8f0fe" stroke="#4a6fa5"/>
<text x="210" y="375.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">CDN / S3</text>
<text x="210" y="392.5" text-anchor="middle" font-size="11" fill="#1a1a1a">static + media</text>
<rect x="650" y="330" width="160" height="70" rx="8" fill="#f3e8fa" stroke="#8e44ad"/>
<text x="730" y="360.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Migration job</text>
<text x="730" y="377.5" text-anchor="middle" font-size="11" fill="#1a1a1a">manage.py migrate</text>
<text x="128.44" y="425" text-anchor="start" font-size="11" fill="#1a1a1a">request to worker 1</text>
<text x="279.48" y="425" text-anchor="start" font-size="11" fill="#1a1a1a">request to worker 2</text>
<text x="430.52" y="425" text-anchor="start" font-size="11" fill="#1a1a1a">request to worker 3</text>
<text x="581.56" y="425" text-anchor="start" font-size="11" fill="#1a1a1a">static files</text>
<text x="689.48" y="425" text-anchor="start" font-size="11" fill="#1a1a1a">migration job</text>
<rect x="147" y="167" width="126" height="80" rx="10" fill="none" stroke="#d9534f" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.314;0.3738;0.5532;0.613;1" dur="3.3443s" repeatCount="indefinite"/></rect>
<rect x="337" y="57" width="176" height="80" rx="10" fill="none" stroke="#d9534f" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0;1;1;0;0" keyTimes="0;0.9027;0.9625;0.9625;1;1;1;1;1;1" dur="3.3443s" repeatCount="indefinite"/></rect>
<rect x="647" y="167" width="166" height="80" rx="10" fill="none" stroke="#d9534f" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.701;0.7608;0.9402;1;1" dur="3.3443s" repeatCount="indefinite"/></rect>
<rect x="337" y="167" width="176" height="80" rx="10" fill="none" stroke="#e08a1e" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0;1;1;0;0" keyTimes="0;0.7025;0.7651;0.9374;1;1;1;1;1;1" dur="3.1927s" repeatCount="indefinite"/></rect>
<rect x="337" y="277" width="176" height="80" rx="10" fill="none" stroke="#17a2b8" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.5338;0.5942;0.7754;0.8358;1" dur="3.3112s" repeatCount="indefinite"/></rect>
<rect x="147" y="347" width="126" height="66" rx="10" fill="none" stroke="#2f6fdd" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.0184;0.1411;0.5092;0.6319;1" dur="1.63s" repeatCount="indefinite"/></rect>
<rect x="645" y="165" width="170" height="84" rx="11" fill="none" stroke="#8e44ad" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.2627;0.3136;0.4661;0.5169;1" dur="3.9333s" repeatCount="indefinite"/></rect>
<g opacity="0"><animateMotion dur="6.6887s" begin="-0s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.8804;1" path="M60 195 L210 195 L425 97 L730 195"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0374;0.843;0.8804;1" dur="6.6887s" begin="-0s" repeatCount="indefinite"/><circle r="7" fill="#d9534f" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.015;0.4663;0.4813;1" dur="6.6887s" repeatCount="indefinite"/>GET /orders</text><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.4813;0.4962;0.8654;0.8804;1" dur="6.6887s" repeatCount="indefinite"/>worker 1</text><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.8804;0.8804;0.8804;0.8804;1" dur="6.6887s" repeatCount="indefinite"/>SQL</text></g>
<g opacity="0"><animateMotion dur="6.6887s" begin="-3.3443s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.8804;1" path="M60 195 L210 195 L425 97 L730 195"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0374;0.843;0.8804;1" dur="6.6887s" begin="-3.3443s" repeatCount="indefinite"/><circle r="7" fill="#d9534f" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="6.3854s" begin="-0.6s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.8747;1" path="M60 215 L210 215 L425 207 L730 215"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0392;0.8356;0.8747;1" dur="6.3854s" begin="-0.6s" repeatCount="indefinite"/><circle r="7" fill="#e08a1e" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0.6s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0157;0.4609;0.4765;1" dur="6.3854s" repeatCount="indefinite"/>POST /orders</text><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0.6s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.4765;0.4922;0.8591;0.8747;1" dur="6.3854s" repeatCount="indefinite"/>worker 2</text></g>
<g opacity="0"><animateMotion dur="6.3854s" begin="-3.7927s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.8747;1" path="M60 215 L210 215 L425 207 L730 215"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0392;0.8356;0.8747;1" dur="6.3854s" begin="-3.7927s" repeatCount="indefinite"/><circle r="7" fill="#e08a1e" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="6.6223s" begin="-1.2s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.8792;1" path="M60 235 L210 235 L425 317 L730 225"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0378;0.8414;0.8792;1" dur="6.6223s" begin="-1.2s" repeatCount="indefinite"/><circle r="7" fill="#17a2b8" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-1.2s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0151;0.4632;0.4783;1" dur="6.6223s" repeatCount="indefinite"/>GET /api/items</text><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-1.2s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.4783;0.4934;0.8641;0.8792;1" dur="6.6223s" repeatCount="indefinite"/>worker 3</text></g>
<g opacity="0"><animateMotion dur="6.6223s" begin="-4.5112s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.8792;1" path="M60 235 L210 235 L425 317 L730 225"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0378;0.8414;0.8792;1" dur="6.6223s" begin="-4.5112s" repeatCount="indefinite"/><circle r="7" fill="#17a2b8" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="3.26s" begin="-0.4s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.6933;1" path="M60 244 L60 380 L150 380"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0555;0.6378;0.6933;1" dur="3.26s" begin="-0.4s" repeatCount="indefinite"/><circle r="7" fill="#2f6fdd" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0.4s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0307;0.3865;0.4172;1" dur="3.26s" repeatCount="indefinite"/>/static/app.css</text><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0.4s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.4172;0.4479;0.6626;0.6933;1" dur="3.26s" repeatCount="indefinite"/>from CDN</text></g>
<g opacity="0"><animateMotion dur="3.26s" begin="-2.03s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.6933;1" path="M60 244 L60 380 L150 380"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0555;0.6378;0.6933;1" dur="3.26s" begin="-2.03s" repeatCount="indefinite"/><circle r="7" fill="#2f6fdd" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="3.9333s" begin="-0.2s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.3644;1" path="M730 330 L730 244"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0292;0.3353;0.3644;1" dur="3.9333s" begin="-0.2s" repeatCount="indefinite"/><circle r="7" fill="#8e44ad" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0.2s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0254;0.339;0.3644;1" dur="3.9333s" repeatCount="indefinite"/>schema change, once per release</text></g>
</svg>

**Answer:** A reverse proxy in front, an app server such as gunicorn
running several workers, and a database behind them.

- **Reverse proxy or load balancer** (nginx, ALB, ingress): ends TLS,
  buffers slow clients, spreads traffic, and serves static files.
  Behind it Django needs `SECURE_PROXY_SSL_HEADER` and a correct
  `ALLOWED_HOSTS`. See [Load Balancing & DNS](../../../cloud-devops/aws/compute/load-balancing-and-dns.md).
- **Gunicorn (WSGI)**, the common choice:

```bash
gunicorn config.wsgi:application \
  --bind 0.0.0.0:8000 \
  --workers 4 --threads 2 --worker-class gthread \
  --timeout 30 --graceful-timeout 30 \
  --max-requests 1000 --max-requests-jitter 100 \
  --access-logfile -
```

- **Workers vs threads:** each worker is a process (uses a CPU core and its
  own memory). Threads inside it handle I/O waits. A starting rule of thumb
  is about `2 x cores + 1` workers, then measure.
- **`--max-requests`** restarts workers now and then, to contain memory
  leaks. The jitter avoids all restarting at once.
- **ASGI** (for async views and WebSockets): run `uvicorn` or Daphne
  directly, or manage uvicorn workers with gunicorn. See
  [Async](django-caching-async-and-tasks.md#4-when-does-async-django-help-and-when-does-it-not).
- **`runserver` is never for production.**
- **Do not do slow work in the request.** Use a worker queue. See
  [Background tasks](django-caching-async-and-tasks.md#5-how-do-i-run-slow-work-outside-the-request).

## 3. "How do database connections behave under load?"

**Answer:** Each worker thread may hold its own connection, and databases
only allow a limited number.

- **Connection math:** `servers x workers x threads` can easily exceed
  PostgreSQL's connection limit. Symptoms: "too many connections" errors.
- **Default behavior:** Django opens a connection per request and closes it
  at the end.
- **Persistent connections:** `CONN_MAX_AGE = 60` keeps them for reuse,
  saving the connection cost. Add `CONN_HEALTH_CHECKS = True` so a dead
  connection is replaced instead of failing a request.
- **Built-in pooling (5.1+):** with the `psycopg` 3 driver, set
  `OPTIONS = {"pool": True}` on PostgreSQL to use a connection pool inside
  Django.
- **External poolers:** PgBouncer or **RDS Proxy** share a small number of
  real database connections among many clients. See
  [Aurora & RDS Proxy](../../../cloud-devops/aws/databases/aurora-and-rds-proxy.md).
  In PgBouncer transaction mode, disable server-side cursors.
- **Timeouts:** set a statement timeout and a connect timeout so a slow
  query cannot hold a worker forever.
- **Read replicas:** route reads with a database router. See
  [Multiple Databases and Routers](django-orm.md#17-multiple-databases-and-routers).

## 4. "How are static and media files handled in production?"

**Answer:** Collect them into one place, give them versioned names, and
serve them from something other than Django.

- **Static files** (your CSS, JavaScript, admin assets): `collectstatic`
  gathers them into `STATIC_ROOT`.
- **Cache busting:** `ManifestStaticFilesStorage` (or WhiteNoise's
  compressed manifest storage) adds a content hash to each file name
  (`app.3f2a1c.css`), so browsers cache forever and still get updates.
- **Where to serve them:**
    - **WhiteNoise:** the app serves its own static files efficiently. A
      simple option for small deployments.
    - **CDN or S3 + CloudFront:** best at scale. See
      [CloudFront](../../../cloud-devops/aws/networking/cloudfront-cdn.md).
- **Media files** (user uploads) **must not live on the app server's
  disk** when you run several instances or containers. The disk is
  temporary and not shared. Use object storage (S3 with `django-storages`).
  See [Block, File & Object Storage](../../../cloud-devops/aws/storage/storage-block-file-object-ebs-efs-s3.md).
- **Configure with `STORAGES`** (4.2+): separate backends for the default
  file storage and for `staticfiles`.

## 5. "How do migrations fit into a deployment?"

**Answer:** Run them once, as their own step, before the new code takes
traffic. Make every migration backward compatible.

- **One job, not every worker.** If each of ten starting containers runs
  `migrate`, they race. Run one migration job (a Kubernetes `Job`, an ECS
  task, a CI step), and start the app only after it succeeds.
- **Old and new code overlap** during a rolling update, so each release
  must work with the schema *before and after* the migration. That is why
  risky changes are split into steps. See
  [Safe schema changes](django-models-and-migrations.md#6-how-do-i-change-a-live-schema-without-downtime).
- **Guard in CI:** `makemigrations --check --dry-run` fails if a model
  change lacks a migration.
- **Rollback:** code rolls back easily. Schema often cannot. Plan the
  forward-only path.

## 6. "How do I containerize and run it on Kubernetes or ECS?"

**Answer:** Build a small image, run as non-root, add health endpoints,
and let the platform scale it.

```dockerfile
# syntax=docker/dockerfile:1
FROM python:3.13-slim AS build
WORKDIR /app
COPY requirements.txt .
RUN --mount=type=cache,target=/root/.cache/pip pip install --prefix=/install -r requirements.txt

FROM python:3.13-slim
ENV PYTHONUNBUFFERED=1 PYTHONDONTWRITEBYTECODE=1
RUN useradd --uid 10001 --create-home app
COPY --from=build /install /usr/local
WORKDIR /app
COPY --chown=app:app . .
RUN python manage.py collectstatic --noinput        # needs settings that do not require secrets at build time
USER app
EXPOSE 8000
CMD ["gunicorn", "config.wsgi:application", "--bind", "0.0.0.0:8000", "--workers", "3"]
```

- **Image practices:** multi-stage build, non-root user, no secrets baked
  in, cache-friendly order. See
  [Images, Layers & BuildKit](../../../cloud-devops/docker/images-layers-and-buildkit.md)
  and [Production Container Images](../../../cloud-devops/docker/docker-production-images.md).
- **One process per container:** gunicorn only. Run Celery workers and
  beat as separate containers or Deployments from the same image.
- **Health endpoints:** a cheap `/healthz` (process is up) for liveness,
  and a `/ready` that checks the database for readiness. Keep liveness
  independent of the database. See
  [Probes](../../../cloud-devops/kubernetes/kubernetes-workloads-and-probes.md#5-what-are-liveness-readiness-and-startup-probes).
- **Graceful shutdown:** gunicorn handles `SIGTERM` and finishes
  in-flight requests within `--graceful-timeout`. Keep that below the
  platform's grace period.
- **Local stack:** Docker Compose with a database and Redis. See
  [Compose in Depth](../../../cloud-devops/docker/docker-compose-in-depth.md).
- **Where to run it:** [ECS & EKS](../../../cloud-devops/aws/containers-and-serverless/container-orchestration-ecs-eks.md#ecs-vs-eks-the-decision),
  Elastic Beanstalk, or a platform service.

## 7. "How do I log and monitor a Django app?"

**Answer:** Write structured logs to stdout, add a request ID, and watch
errors and latency.

- **`LOGGING`** is configured with `dictConfig`. Useful loggers:
  `django.request` (4xx and 5xx), `django.security`, and
  `django.db.backends` (SQL, development only).
- **Log to stdout/stderr**, one JSON object per line. The platform
  collects them. See [Structured Logging](../../../distributed-systems/structured-logging.md).
- **Request IDs:** generate one in middleware and attach it to every log
  line and outgoing call. See
  [Distributed Tracing](../../../distributed-systems/distributed-tracing.md).
- **Errors:** an error tracker (Sentry, or your cloud's equivalent) shows
  stack traces grouped by cause.
- **Metrics to watch:** request rate, p95 and p99 latency, error rate,
  database pool usage, queue length. See
  [Metrics & Prometheus](../../../distributed-systems/metrics-and-prometheus.md).
- **Never log secrets or personal data** (passwords, tokens, full card
  numbers).

## 8. Interview Questions You're Likely to Get Asked

**Configuration**

- "How do you handle settings and secrets across environments?" —
  expects environment variables, split settings, secrets manager (§1).
- "What do you check before going to production?" — expects
  `check --deploy`, `DEBUG`, `ALLOWED_HOSTS`, HTTPS, secrets (§1; see
  [Security §6](django-auth-sessions-and-security.md#6-what-settings-make-a-django-deployment-safe)).

**Running it**

- "Why not `runserver` in production?" — expects it is single-process,
  unhardened, and not built for load (§2).
- "How do you size gunicorn workers?" — expects cores, threads, memory,
  and the database connection limit, then measure (§2, §3).
- "You get 'too many connections'. Why, and what do you do?" — expects
  workers × instances, then pooling or a pooler (§3).
- "Where do user uploads go in a containerized app?" — expects object
  storage, not the container disk (§4).

**Releases**

- "Where do migrations run in a rolling deploy?" — expects one job before
  the new code, backward-compatible steps (§5).
- "Why a separate liveness and readiness check?" — expects liveness has no
  dependencies; readiness may check the database (§6).

## Code Samples

No dedicated code samples for this page. The gunicorn command and
Dockerfile above are complete. Try them locally:

```bash
docker build -t myapp:dev . && docker run --rm -p 127.0.0.1:8000:8000 -e DJANGO_SETTINGS_MODULE=config.settings.production myapp:dev
python manage.py check --deploy
```
