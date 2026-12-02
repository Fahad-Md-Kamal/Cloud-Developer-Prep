---
title: "Django Request Lifecycle: WSGI, ASGI, Middleware, URL Routing & Responses"
---

# Django Request Lifecycle: WSGI, ASGI, Middleware, URL Routing & Responses

What happens between a browser sending a request and Django sending a
response. Almost every other Django topic (auth, caching, sessions,
security) plugs into one of the steps on this page. Start here. For the
DRF-specific part (parsers, renderers), see
[Request/Response Lifecycle in the DRF deep dive](django-drf.md#18-requestresponse-lifecycle).

!!! note "Version"
    These pages target Django 6.0 (released December 2025). Django 6.0
    needs Python 3.12 or newer. Newer 6.x releases may exist, so check the
    [release notes](https://docs.djangoproject.com/en/dev/releases/)
    for the current version. Features that need a recent version are
    marked.

## 1. "How does an HTTP request actually get into Django?"

**Answer:** Through a standard Python interface: WSGI or ASGI. Django
does not listen on a network port itself.

- **The problem:** web servers speak HTTP (HyperText Transfer Protocol).
  Python frameworks need a common way to receive requests from any server.
- **WSGI (Web Server Gateway Interface):** the classic standard. The
  server calls `application(environ, start_response)` once per request,
  and waits for the result. One request ties up one worker thread or
  process until it finishes.
- **ASGI (Asynchronous Server Gateway Interface):** the newer standard.
  The server calls `await application(scope, receive, send)`. It supports
  `async` code, and long-lived connections such as WebSockets.
- **Django ships both:** `myproject/wsgi.py` and `myproject/asgi.py`. You
  pick one when you run a server.
- **App servers** implement these interfaces: **gunicorn** (WSGI),
  **uvicorn**, **Daphne** and **Hypercorn** (ASGI). In front of them you
  usually have **nginx** or a cloud load balancer. See
  [Settings & Deployment](django-settings-and-deployment.md).
- **`runserver`** is for development only. It is not hardened or fast.

## 2. "What are the steps from request to response?"

<svg viewBox="0 40 900 360" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Live view of a Django request: requests flow through the proxy, app server, middleware, URL resolver and view to the database while responses, early exits, errors and static files move at the same time" style="width:100%;max-width:900px;height:auto;display:block;margin:0 auto;font-family:sans-serif">
<circle cx="38.36" cy="316" r="6" fill="#d9534f" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="170.92" cy="316" r="6" fill="#2e9b5f" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="321.96" cy="316" r="6" fill="#2f6fdd" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="565.4" cy="316" r="6" fill="#e08a1e" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="747.24" cy="316" r="6" fill="#8e44ad" stroke="#ffffff" stroke-width="1.5"/>
<path d="M100 187 L128 187" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M228 187 L248 187" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M352 187 L372 187" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M504 187 L522 187" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M626 187 L646 187" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M750 187 L770 187" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M438 150 L438 100 L54 100 L54 150" fill="none" stroke="#e08a1e" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M698 150 L698 70 L54 70 L54 150" fill="none" stroke="#8e44ad" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M54 172 L178 172 L300 172 L438 172 L574 172 L698 172 L830 172" fill="none" stroke="#d9534f" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M830 204 L698 204 L438 204 L300 204 L178 204 L54 204" fill="none" stroke="#2e9b5f" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M54 236 L178 236 L54 236" fill="none" stroke="#2f6fdd" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M70 150 L70 100 L454 100 L454 150" fill="none" stroke="#e08a1e" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<rect x="8" y="150" width="92" height="74" rx="8" fill="#f0f0f0" stroke="#999"/>
<text x="54" y="182.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Client</text>
<text x="54" y="199.5" text-anchor="middle" font-size="11" fill="#1a1a1a">browser</text>
<rect x="128" y="150" width="100" height="74" rx="8" fill="#e8f0fe" stroke="#4a6fa5"/>
<text x="178" y="182.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Proxy</text>
<text x="178" y="199.5" text-anchor="middle" font-size="11" fill="#1a1a1a">nginx / ALB</text>
<rect x="248" y="150" width="104" height="74" rx="8" fill="#e8f0fe" stroke="#4a6fa5"/>
<text x="300" y="182.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">App server</text>
<text x="300" y="199.5" text-anchor="middle" font-size="11" fill="#1a1a1a">gunicorn / uvicorn</text>
<rect x="372" y="150" width="132" height="74" rx="8" fill="#e6f4ea" stroke="#3f8f5a"/>
<text x="438" y="174" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Middleware</text>
<text x="438" y="191" text-anchor="middle" font-size="11" fill="#1a1a1a">security, session,</text>
<text x="438" y="208" text-anchor="middle" font-size="11" fill="#1a1a1a">auth, CSRF...</text>
<rect x="522" y="150" width="104" height="74" rx="8" fill="#fff4e0" stroke="#b9822f"/>
<text x="574" y="182.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">URL resolver</text>
<text x="574" y="199.5" text-anchor="middle" font-size="11" fill="#1a1a1a">urls.py</text>
<rect x="646" y="150" width="104" height="74" rx="8" fill="#fff4e0" stroke="#b9822f"/>
<text x="698" y="182.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">View</text>
<text x="698" y="199.5" text-anchor="middle" font-size="11" fill="#1a1a1a">your code</text>
<rect x="770" y="150" width="120" height="74" rx="8" fill="#f0f0f0" stroke="#999"/>
<text x="830" y="182.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Database</text>
<text x="830" y="199.5" text-anchor="middle" font-size="11" fill="#1a1a1a">ORM queries</text>
<text x="446" y="94" text-anchor="start" font-size="11" font-weight="bold" fill="#a8610d">early response: cache hit, login redirect, CSRF failure</text>
<text x="706" y="64" text-anchor="start" font-size="11" font-weight="bold" fill="#6c2e85">uncaught error: 500 page</text>
<text x="48.36" y="320" text-anchor="start" font-size="11" fill="#1a1a1a">request going in</text>
<text x="180.92" y="320" text-anchor="start" font-size="11" fill="#1a1a1a">response coming out</text>
<text x="331.96" y="320" text-anchor="start" font-size="11" fill="#1a1a1a">static file (never reaches Django)</text>
<text x="575.4" y="320" text-anchor="start" font-size="11" fill="#1a1a1a">middleware answers early</text>
<text x="757.24" y="320" text-anchor="start" font-size="11" fill="#1a1a1a">unhandled error</text>
<text x="450" y="346" text-anchor="middle" font-size="11" fill="#555">Middleware wraps the view: each layer sees the request on the way in and the response on the way out.</text>
<rect x="125" y="147" width="106" height="80" rx="10" fill="none" stroke="#d9534f" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.3634;0.4418;0.677;0.7553;1" dur="2.5515s" repeatCount="indefinite"/></rect>
<rect x="245" y="147" width="110" height="80" rx="10" fill="none" stroke="#d9534f" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0;1;1;0;0" keyTimes="0;0.7981;0.8765;0.9216;1;1;1;1;1;1" dur="2.5515s" repeatCount="indefinite"/></rect>
<rect x="369" y="147" width="138" height="80" rx="10" fill="none" stroke="#d9534f" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.2898;0.3682;0.6033;0.6817;1" dur="2.5515s" repeatCount="indefinite"/></rect>
<rect x="519" y="147" width="110" height="80" rx="10" fill="none" stroke="#d9534f" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0;1;1;0;0" keyTimes="0;0.7743;0.8527;0.9216;1;1;1;1;1;1" dur="2.5515s" repeatCount="indefinite"/></rect>
<rect x="643" y="147" width="110" height="80" rx="10" fill="none" stroke="#d9534f" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.2162;0.2945;0.5297;0.6081;1" dur="2.5515s" repeatCount="indefinite"/></rect>
<rect x="767" y="147" width="126" height="80" rx="10" fill="none" stroke="#d9534f" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0;1;1;0;0" keyTimes="0;0.6865;0.7648;0.9216;1;1;1;1;1;1" dur="2.5515s" repeatCount="indefinite"/></rect>
<g opacity="0"><animateMotion dur="7.6545s" begin="-0s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.9216;1" path="M54 172 L178 172 L300 172 L438 172 L574 172 L698 172 L830 172"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0327;0.889;0.9216;1" dur="7.6545s" begin="-0s" repeatCount="indefinite"/><circle r="7" fill="#d9534f" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0131;0.2791;0.2922;1" dur="7.6545s" repeatCount="indefinite"/>GET /orders/42</text><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.2922;0.3052;0.6045;0.6176;1" dur="7.6545s" repeatCount="indefinite"/>HttpRequest</text><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.6176;0.6306;0.7518;0.7648;1" dur="7.6545s" repeatCount="indefinite"/>match path</text><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.7648;0.7779;0.9086;0.9216;1" dur="7.6545s" repeatCount="indefinite"/>SQL</text></g>
<g opacity="0"><animateMotion dur="7.6545s" begin="-2.5515s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.9216;1" path="M54 172 L178 172 L300 172 L438 172 L574 172 L698 172 L830 172"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0327;0.889;0.9216;1" dur="7.6545s" begin="-2.5515s" repeatCount="indefinite"/><circle r="7" fill="#d9534f" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="7.6545s" begin="-5.103s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.9216;1" path="M54 172 L178 172 L300 172 L438 172 L574 172 L698 172 L830 172"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0327;0.889;0.9216;1" dur="7.6545s" begin="-5.103s" repeatCount="indefinite"/><circle r="7" fill="#d9534f" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="7.6545s" begin="-1.2s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.9216;1" path="M830 204 L698 204 L438 204 L300 204 L178 204 L54 204"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0327;0.889;0.9216;1" dur="7.6545s" begin="-1.2s" repeatCount="indefinite"/><circle r="7" fill="#2e9b5f" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-1.2s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0131;0.1437;0.1568;1" dur="7.6545s" repeatCount="indefinite"/>rows</text><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-1.2s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.1568;0.1698;0.4525;0.4656;1" dur="7.6545s" repeatCount="indefinite"/>render template</text><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-1.2s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.4656;0.4786;0.9086;0.9216;1" dur="7.6545s" repeatCount="indefinite"/>HttpResponse 200</text></g>
<g opacity="0"><animateMotion dur="7.6545s" begin="-3.7515s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.9216;1" path="M830 204 L698 204 L438 204 L300 204 L178 204 L54 204"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0327;0.889;0.9216;1" dur="7.6545s" begin="-3.7515s" repeatCount="indefinite"/><circle r="7" fill="#2e9b5f" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="7.6545s" begin="-6.303s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.9216;1" path="M830 204 L698 204 L438 204 L300 204 L178 204 L54 204"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0327;0.889;0.9216;1" dur="7.6545s" begin="-6.303s" repeatCount="indefinite"/><circle r="7" fill="#2e9b5f" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="3.7556s" begin="-0.5s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.7337;1" path="M54 236 L178 236 L54 236"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0587;0.675;0.7337;1" dur="3.7556s" begin="-0.5s" repeatCount="indefinite"/><circle r="7" fill="#2f6fdd" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0.5s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0266;0.3402;0.3669;1" dur="3.7556s" repeatCount="indefinite"/>/static/app.css</text><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0.5s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.3669;0.3935;0.7071;0.7337;1" dur="3.7556s" repeatCount="indefinite"/>served by proxy</text></g>
<g opacity="0"><animateMotion dur="3.7556s" begin="-2.3778s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.7337;1" path="M54 236 L178 236 L54 236"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0587;0.675;0.7337;1" dur="3.7556s" begin="-2.3778s" repeatCount="indefinite"/><circle r="7" fill="#2f6fdd" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="5.5231s" begin="-0.9s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.6741;1" path="M70 150 L70 100 L454 100 L454 150"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0453;0.6288;0.6741;1" dur="5.5231s" begin="-0.9s" repeatCount="indefinite"/><circle r="7" fill="#e08a1e" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0.9s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0181;0.656;0.6741;1" dur="5.5231s" repeatCount="indefinite"/>cached page</text></g>
</svg>

**Answer:** The request passes through a fixed pipeline, and the response
comes back the same way.

1. **The server** (gunicorn, uvicorn) accepts the connection and calls
   Django's handler.
2. **The handler** builds an `HttpRequest` object from the raw data.
3. **Middleware** wraps the rest. Each layer can change the request,
   answer early, or change the response on the way out.
4. **The URL resolver** matches the path against `urls.py` and finds a
   view plus any captured values (such as `order_id=42`).
5. **The view** runs your code. It usually uses the ORM (Object-Relational
   Mapper) and a template, then returns an `HttpResponse`.
6. **The response travels back** through the same middleware, in reverse
   order, then the server sends it to the client.

- **Static files** (`/static/...`) should be served by the proxy or a CDN
  (Content Delivery Network), not by Django. They never enter this
  pipeline in production.
- **Where each topic lives:** sessions and auth are middleware; routing is
  `urls.py`; your logic is the view; caching can answer early in
  middleware or inside the view.

## 3. "What is middleware, and how does the ordering work?"

**Answer:** Middleware is a chain of small wrappers around your view.
Order matters because each layer assumes the ones above it already ran.

```python
import time
from django.http import HttpResponse

class RequestTimingMiddleware:
    def __init__(self, get_response):          # runs once, when the server starts
        self.get_response = get_response       # the next layer (or the view)

    def __call__(self, request):               # runs for every request
        start = time.monotonic()               # --- before the view ---
        response = self.get_response(request)  # call the next layer down
        elapsed = time.monotonic() - start     # --- after the view ---
        response["X-Response-Time"] = f"{elapsed:.3f}"
        return response
```

- **Onion model:** the request goes in through layer 1, 2, 3, then the view;
  the response comes out through 3, 2, 1. Code before `get_response` runs
  on the way in. Code after it runs on the way out.
- **Short-circuit:** a layer may return a response without calling
  `get_response`. Cache middleware (cache hit), `LoginRequiredMiddleware`
  (redirect to login) and `CsrfViewMiddleware` (reject) all do this.
  Layers below never see that request.
- **Optional hooks** (add as methods):
    - `process_view(request, view_func, args, kwargs)`: after the URL is
      resolved, just before the view runs.
    - `process_exception(request, exception)`: when the view raises.
    - `process_template_response(request, response)`: for lazily rendered
      template responses.
- **Typical order in `MIDDLEWARE`, and why:**

| Middleware | Why it sits there |
|---|---|
| `SecurityMiddleware` | First: HTTPS redirect, HSTS, and other security headers on every response |
| `SessionMiddleware` | Loads `request.session`. Must come before anything that uses it |
| `CommonMiddleware` | URL tidy-ups such as adding the trailing slash |
| `CsrfViewMiddleware` | Checks the CSRF token on unsafe requests |
| `AuthenticationMiddleware` | Sets `request.user`. Needs the session, so it comes after `SessionMiddleware` |
| `LoginRequiredMiddleware` (5.1+) | Redirects anonymous users from every view unless marked public |
| `MessageMiddleware` | Flash messages stored in the session or a cookie |
| `XFrameOptionsMiddleware` | Adds `X-Frame-Options` to prevent clickjacking |

- **Classic bug:** custom middleware placed above `AuthenticationMiddleware`
  sees `request.user` missing or empty.
- **Keep middleware cheap.** It runs on every request. A database query
  here is paid for every single call.
- **Request IDs and logs:** a middleware can create a request ID, store it
  in a `contextvars` variable, and add it to every log line. See
  [Structured Logging](../../../distributed-systems/structured-logging.md).
- **Async:** a middleware can declare `sync_capable` and `async_capable`.
  If one layer in the chain is sync-only under ASGI, Django adapts (with a
  small cost). See
  [Caching, Async & Background Tasks](django-caching-async-and-tasks.md).

## 4. "How does URL routing work?"

**Answer:** Django tries each pattern in `urls.py`, in order, and uses the
first match.

```python
# project/urls.py
from django.urls import include, path

urlpatterns = [
    path("admin/", admin.site.urls),
    path("orders/", include("orders.urls")),      # delegate a prefix to an app
]

# orders/urls.py
app_name = "orders"                               # namespace for reverse()
urlpatterns = [
    path("", views.order_list, name="list"),
    path("<int:order_id>/", views.order_detail, name="detail"),   # <converter:name>
    path("<slug:slug>/", views.order_by_slug, name="by-slug"),
]
```

- **Path converters:** `int`, `str`, `slug`, `uuid`, `path`. A wrong type
  does not match, so `/orders/abc/` gives 404 before your view runs.
- **First match wins.** A broad pattern placed too early hides later ones.
- **`reverse()` and `{% url %}`:** build URLs from the *name* (`"orders:detail"`),
  never by hand. Changing a path then needs one edit.
- **`APPEND_SLASH`:** with `CommonMiddleware`, `/orders` redirects to
  `/orders/`. A redirect on a POST loses the data, so use the right URL
  in clients.
- **Debug a route:** `from django.urls import resolve; resolve("/orders/42/")`
  shows which view and arguments it picks.
- **`re_path()`** uses regular expressions. Prefer `path()`.

## 5. "What do request and response objects contain?"

**Answer:** Everything about the HTTP exchange, as Python objects.

- **`HttpRequest`:**
    - `method`, `path`, `GET` and `POST` (both `QueryDict`, a dictionary
      that allows repeated keys), `body` (raw bytes), `FILES`, `COOKIES`.
    - `headers` (case-insensitive), `META` (server variables such as
      `REMOTE_ADDR`).
    - Added by middleware: `user`, `session`.
- **Pitfall:** `request.POST` is only filled for form-encoded bodies.
  JSON arrives in `request.body`, and you parse it yourself (DRF's
  `request.data` does this for you).
- **`HttpResponse` family:** `HttpResponse`, `JsonResponse`,
  `HttpResponseRedirect` (302), `StreamingHttpResponse` (send in chunks),
  `FileResponse` (efficient file download). `render()` and `redirect()` are
  shortcuts.
- **Status codes:** return the right one. `201` for created, `204` for no
  content, `400` for bad input, `403` for forbidden, `404` not found.
- **Safe methods:** a `GET` must not change data. Browsers, crawlers and
  prefetchers may repeat it.

## 6. "How does Django handle errors?"

**Answer:** Exceptions are turned into responses at the edge of the
pipeline.

- **`Http404`** and `get_object_or_404()` → 404 page.
- **`PermissionDenied`** → 403. **`SuspiciousOperation`** (bad host, bad
  session data) → 400.
- **Any other exception** → 500. The `django.request` logger records it.
- **`DEBUG=True`** shows a detailed page with settings and code. **Never
  run it in production.** With `DEBUG=False`, Django uses your `404.html`
  and `500.html` templates (or defaults) and, if `ADMINS` or logging is
  set up, reports errors.
- **Middleware sees exceptions too** through `process_exception`.
- **Log, do not swallow.** An error handler that hides the exception makes
  incidents hard to debug.

## 7. "What does the lifecycle look like under WSGI and ASGI?"

**Answer:** The same steps, but a different model for waiting.

- **WSGI (sync):** one worker thread handles one request at a time. While
  it waits for the database, it is blocked. Scale with more
  workers or threads.
- **ASGI (async):** the event loop can pause one request at an `await` and
  serve others. `async def` views benefit when they wait on network calls.
- **Sync code under ASGI** is run in a thread pool by Django, so ordinary
  views still work, with a small overhead.
- **Mixing carefully:** calling the ORM synchronously inside an `async def`
  view raises `SynchronousOnlyOperation`. Use the async ORM methods or wrap
  with `sync_to_async`. See
  [Caching, Async & Background Tasks](django-caching-async-and-tasks.md).
- For the underlying concepts see
  [AsyncIO Internals](../../concurrency/asyncio-internals.md).

## 8. Interview Questions You're Likely to Get Asked

**Basics**

- "What is the difference between WSGI and ASGI?" — expects sync call per
  request vs async interface that supports WebSockets and long-lived
  connections (§1).
- "Walk me through a request in Django." — expects server, handler,
  middleware, URL resolver, view, response back out (§2).

**Middleware**

- "Why does middleware order matter? Give an example." — expects
  `SessionMiddleware` before `AuthenticationMiddleware` (§3).
- "How can middleware stop a request from reaching the view?" — expects
  returning a response without calling `get_response` (§3).
- "Where would you add a request ID for logs?" — expects early middleware
  plus `contextvars` (§3).

**Routing and errors**

- "Why use `reverse()` instead of hard-coded URLs?" — expects one place
  to change, names stay stable (§4).
- "Why is `DEBUG=True` dangerous in production?" — expects leaking source,
  settings and queries (§6).

## Code Samples

No dedicated code samples for this page. Try these in `python manage.py shell`:

```python
from django.urls import resolve, reverse
resolve("/orders/42/")                    # ResolverMatch(func=..., kwargs={'order_id': 42})
reverse("orders:detail", kwargs={"order_id": 42})   # '/orders/42/'

from django.test import RequestFactory
rf = RequestFactory()
request = rf.get("/orders/42/")           # a request without running the server or middleware
```
