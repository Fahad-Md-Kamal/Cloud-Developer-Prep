---
title: "Django Auth, Sessions & Security: Login, CSRF, XSS & Production Hardening"
---

# Django Auth, Sessions & Security: Login, CSRF, XSS & Production Hardening

How Django knows who you are, what it protects by default, and the
settings that make a deployment safe. Builds on the
[Request Lifecycle](django-request-lifecycle-and-middleware.md)
(session and auth are middleware). For general ideas (JWT, OAuth, SSO) see
[Authentication Patterns](../../../architecture/authentication-patterns.md)
and [Authorization Patterns](../../../architecture/authorization-patterns.md).
For API authentication in DRF see
[Authentication & Permissions](django-drf.md#4-authentication-permissions).

## 1. "How does Django authentication work?"

**Answer:** `django.contrib.auth` provides users, groups, permissions,
and the functions to log in and out.

- **`authenticate(request, username=..., password=...)`** asks each
  configured *authentication backend* in turn whether the credentials are
  valid. It returns a user or `None`. The default backend checks the
  password against the database.
- **`login(request, user)`** stores the user's ID in the session, so later
  requests are recognized. **`logout(request)`** erases the session data.
- **`request.user`** is set by `AuthenticationMiddleware`. It is a real
  user or `AnonymousUser`.
- **Use a custom user model from day one.**

```python
# accounts/models.py
from django.contrib.auth.models import AbstractUser
class User(AbstractUser):
    pass        # add fields later without painful migrations

# settings.py
AUTH_USER_MODEL = "accounts.User"
```

- **Why:** changing the user model *after* other tables point to it is
  very hard. Starting custom costs nothing.
- **Permissions:** every model gets `add`, `change`, `delete`, `view`
  permissions. Check with `user.has_perm("orders.change_order")`, the
  `@permission_required` decorator, or `PermissionRequiredMixin`.
- **Groups** bundle permissions. Assign users to groups, not
  permissions one by one.
- **Protect views by default:** `LoginRequiredMiddleware` (5.1+) redirects
  anonymous users on every view unless you mark it public with
  `@login_not_required`. "Everything is private unless said otherwise" is
  safer than remembering a decorator on each view.
- **Object-level rules** ("can this user edit *this* order?") are not
  built in. Check ownership in the view or use a library such as
  `django-guardian`. This is a classic gap (IDOR, Insecure Direct Object
  Reference, in OWASP terms).

## 2. "How are passwords stored?"

**Answer:** As a salted, slow hash. Never the password itself.

- **Default hasher:** PBKDF2 with SHA-256, a random salt, and a high
  iteration count that Django raises in newer releases. Argon2 and bcrypt
  are available if you install them (set `PASSWORD_HASHERS`).
- **Auto-upgrade:** when a user logs in, Django re-hashes with the
  current preferred algorithm and settings if the stored hash is older.
- **Slow on purpose:** so that guessing millions of passwords from a
  stolen database is expensive.
- **Validators:** `AUTH_PASSWORD_VALIDATORS` reject short, common or
  numeric-only passwords.
- **Password reset:** uses a signed, time-limited token. Do not build your
  own.
- **Rate limit login attempts** (a package such as `django-axes`, or at the
  gateway). See [Rate Limiting Strategies](../../../distributed-systems/rate-limiting-strategies.md).
- **For many companies,** use single sign-on (OIDC or SAML) instead of
  storing passwords at all.

## 3. "How do sessions work, and where is the data?"

<svg viewBox="0 20 900 370" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Live view of Django login and sessions: a login creates a session and a cookie while later requests use the cookie to find the user, all at once" style="width:100%;max-width:900px;height:auto;display:block;margin:0 auto;font-family:sans-serif">
<circle cx="33.68" cy="374" r="6" fill="#d9534f" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="147.76" cy="374" r="6" fill="#17a2b8" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="304.96" cy="374" r="6" fill="#e08a1e" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="419.04" cy="374" r="6" fill="#2e9b5f" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="588.56" cy="374" r="6" fill="#2f6fdd" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="702.64" cy="374" r="6" fill="#8e44ad" stroke="#ffffff" stroke-width="1.5"/>
<path d="M120 187 L230 187" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M420 165 L560 72" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M420 210 L560 302" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M65 172 L325 172 L660 72" fill="none" stroke="#d9534f" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M640 100 L420 178" fill="none" stroke="#17a2b8" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M400 205 L660 295" fill="none" stroke="#e08a1e" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M325 224 L325 252 L65 252 L65 224" fill="none" stroke="#2e9b5f" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M65 200 L325 200 L660 318" fill="none" stroke="#2f6fdd" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M640 285 L400 215" fill="none" stroke="#8e44ad" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<rect x="10" y="150" width="110" height="74" rx="8" fill="#f0f0f0" stroke="#999"/>
<text x="65" y="182.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Browser</text>
<text x="65" y="199.5" text-anchor="middle" font-size="11" fill="#1a1a1a">holds the cookie</text>
<rect x="230" y="150" width="190" height="74" rx="8" fill="#e8f0fe" stroke="#4a6fa5"/>
<text x="325" y="174" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Django</text>
<text x="325" y="191" text-anchor="middle" font-size="11" fill="#1a1a1a">SessionMiddleware,</text>
<text x="325" y="208" text-anchor="middle" font-size="11" fill="#1a1a1a">AuthenticationMiddleware</text>
<rect x="560" y="40" width="200" height="64" rx="8" fill="#fff4e0" stroke="#b9822f"/>
<text x="660" y="67.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">authenticate()</text>
<text x="660" y="84.5" text-anchor="middle" font-size="11" fill="#1a1a1a">password hash check</text>
<rect x="560" y="270" width="200" height="64" rx="8" fill="#e6f4ea" stroke="#3f8f5a"/>
<text x="660" y="297.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Session store</text>
<text x="660" y="314.5" text-anchor="middle" font-size="11" fill="#1a1a1a">database or cache</text>
<text x="325" y="276" text-anchor="middle" font-size="11" font-weight="bold" fill="#2e7d4f">the cookie travels back to the browser</text>
<text x="450" y="352" text-anchor="middle" font-size="12" font-weight="bold" fill="#555">request.user is now alice. The cookie holds only a random ID. The data stays on the server.</text>
<text x="43.68" y="378" text-anchor="start" font-size="11" fill="#1a1a1a">login request</text>
<text x="157.76" y="378" text-anchor="start" font-size="11" fill="#1a1a1a">credentials accepted</text>
<text x="314.96" y="378" text-anchor="start" font-size="11" fill="#1a1a1a">session saved</text>
<text x="429.04" y="378" text-anchor="start" font-size="11" fill="#1a1a1a">cookie sent to browser</text>
<text x="598.56" y="378" text-anchor="start" font-size="11" fill="#1a1a1a">later request</text>
<text x="712.64" y="378" text-anchor="start" font-size="11" fill="#1a1a1a">user found from session</text>
<rect x="227" y="147" width="196" height="80" rx="10" fill="none" stroke="#d9534f" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.6615;0.7226;0.9061;0.9672;1" dur="3.2709s" repeatCount="indefinite"/></rect>
<rect x="557" y="37" width="206" height="70" rx="10" fill="none" stroke="#d9534f" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.6331;0.6943;0.8777;0.9389;1" dur="3.2709s" repeatCount="indefinite"/></rect>
<rect x="557" y="267" width="206" height="70" rx="10" fill="none" stroke="#e08a1e" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0;1;1;0;0" keyTimes="0;0;0.1081;0.4056;0.5137;0.9733;1;1;1;1" dur="1.8506s" repeatCount="indefinite"/></rect>
<rect x="7" y="147" width="116" height="80" rx="10" fill="none" stroke="#2e9b5f" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0;1;1;0;0" keyTimes="0;0.7723;0.8705;0.9018;1;1;1;1;1;1" dur="2.0364s" repeatCount="indefinite"/></rect>
<rect x="225" y="145" width="200" height="84" rx="11" fill="none" stroke="#2f6fdd" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.1365;0.1954;0.3721;0.431;1" dur="3.3962s" repeatCount="indefinite"/></rect>
<rect x="555" y="265" width="210" height="74" rx="11" fill="none" stroke="#2f6fdd" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.0872;0.1461;0.3228;0.3817;1" dur="3.3962s" repeatCount="indefinite"/></rect>
<g opacity="0"><animateMotion dur="6.5419s" begin="-0s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.8471;1" path="M65 172 L325 172 L660 72"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0382;0.8089;0.8471;1" dur="6.5419s" begin="-0s" repeatCount="indefinite"/><circle r="7" fill="#d9534f" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0153;0.8319;0.8471;1" dur="6.5419s" repeatCount="indefinite"/>POST /login</text><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.8471;0.8471;0.8471;0.8471;1" dur="6.5419s" repeatCount="indefinite"/>check password</text></g>
<g opacity="0"><animateMotion dur="6.5419s" begin="-3.2709s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.8471;1" path="M65 172 L325 172 L660 72"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0382;0.8089;0.8471;1" dur="6.5419s" begin="-3.2709s" repeatCount="indefinite"/><circle r="7" fill="#d9534f" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="4.122s" begin="-0.8s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.5148;1" path="M640 100 L420 178"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0412;0.4736;0.5148;1" dur="4.122s" begin="-0.8s" repeatCount="indefinite"/><circle r="7" fill="#17a2b8" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0.8s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0243;0.4905;0.5148;1" dur="4.122s" repeatCount="indefinite"/>user is valid</text></g>
<g opacity="0"><animateMotion dur="3.7012s" begin="-0.5s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.6758;1" path="M400 205 L660 295"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0541;0.6217;0.6758;1" dur="3.7012s" begin="-0.5s" repeatCount="indefinite"/><circle r="7" fill="#e08a1e" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0.5s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.027;0.6488;0.6758;1" dur="3.7012s" repeatCount="indefinite"/>save session row</text></g>
<g opacity="0"><animateMotion dur="3.7012s" begin="-2.3506s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.6758;1" path="M400 205 L660 295"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0541;0.6217;0.6758;1" dur="3.7012s" begin="-2.3506s" repeatCount="indefinite"/><circle r="7" fill="#e08a1e" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="4.0727s" begin="-1.1s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.7054;1" path="M325 224 L325 252 L65 252 L65 224"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0564;0.6489;0.7054;1" dur="4.0727s" begin="-1.1s" repeatCount="indefinite"/><circle r="7" fill="#2e9b5f" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-1.1s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0246;0.6808;0.7054;1" dur="4.0727s" repeatCount="indefinite"/>Set-Cookie: sessionid</text></g>
<g opacity="0"><animateMotion dur="4.0727s" begin="-3.1364s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.7054;1" path="M325 224 L325 252 L65 252 L65 224"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0564;0.6489;0.7054;1" dur="4.0727s" begin="-3.1364s" repeatCount="indefinite"/><circle r="7" fill="#2e9b5f" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="6.7925s" begin="-1.7s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.8233;1" path="M65 200 L325 200 L660 318"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0368;0.7865;0.8233;1" dur="6.7925s" begin="-1.7s" repeatCount="indefinite"/><circle r="7" fill="#2f6fdd" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-1.7s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0147;0.8086;0.8233;1" dur="6.7925s" repeatCount="indefinite"/>GET /orders + cookie</text><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-1.7s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.8233;0.8233;0.8233;0.8233;1" dur="6.7925s" repeatCount="indefinite"/>load session</text></g>
<g opacity="0"><animateMotion dur="6.7925s" begin="-5.0962s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.8233;1" path="M65 200 L325 200 L660 318"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0368;0.7865;0.8233;1" dur="6.7925s" begin="-5.0962s" repeatCount="indefinite"/><circle r="7" fill="#2f6fdd" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="4.2727s" begin="-2.4s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.5319;1" path="M640 285 L400 215"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0426;0.4894;0.5319;1" dur="4.2727s" begin="-2.4s" repeatCount="indefinite"/><circle r="7" fill="#8e44ad" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-2.4s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0234;0.5085;0.5319;1" dur="4.2727s" repeatCount="indefinite"/>user_id = 7</text></g>
</svg>

**Answer:** The server keeps the data. The browser keeps only a random
key in a cookie.

1. The user submits the login form.
2. Django checks the credentials, then calls `login()`.
3. A session is created in the **session store** and a **new random
   session ID** is generated.
4. The response includes `Set-Cookie: sessionid=...`.
5. On every later request the browser sends the cookie.
   `SessionMiddleware` loads the session, and `AuthenticationMiddleware`
   turns the stored user ID into `request.user`.

- **Session backends:** database (the default), cache, `cached_db`,
  signed cookies (data stored in the cookie, signed but not secret), file.
  For scale, use **Redis (cache) or `cached_db`**, so each request does
  not query the database.
- **Cookie flags that matter:**

| Setting | Effect |
|---|---|
| `SESSION_COOKIE_SECURE = True` | Cookie only sent over HTTPS |
| `SESSION_COOKIE_HTTPONLY = True` | JavaScript cannot read it (blocks theft through XSS). On by default |
| `SESSION_COOKIE_SAMESITE = "Lax"` | Not sent on most cross-site requests (helps against CSRF) |
| `SESSION_COOKIE_AGE` | How long a login lasts |

- **Session fixation defense:** `login()` rotates the session ID, so an
  attacker who planted a known ID cannot use it.
- **Sessions are stateful.** A load balancer can send any request to any
  server because the data is in a shared store, not in server memory.
- **Sessions vs tokens (JWT):** sessions can be revoked instantly (delete
  the row). Pure JWTs cannot, until they expire. Browser apps are usually
  better with sessions. APIs for other services often use tokens.

## 4. "What is CSRF, and how does Django stop it?"

**Answer:** CSRF (Cross-Site Request Forgery) tricks a logged-in user's
browser into sending a request they did not intend. Django blocks it by
requiring a secret token that other sites cannot read.

- **The attack:** you are logged in to `bank.example`. A page on
  `evil.example` contains a hidden form that POSTs to `bank.example`.
  Your browser *automatically adds your cookie*, so the bank sees a valid
  session.
- **The defense:** every unsafe request (POST, PUT, PATCH, DELETE) must
  also carry a CSRF token that only the real site's pages contain.
  `CsrfViewMiddleware` checks it.
- **In templates:** `{% csrf_token %}` inside each `<form method="post">`.
- **In JavaScript:** send the token in the `X-CSRFToken` header.
- **Behind HTTPS** Django also checks the `Origin`/`Referer` header. If
  you serve from several domains or behind a proxy, set
  `CSRF_TRUSTED_ORIGINS = ["https://app.example.com"]` (the scheme is
  required).
- **`@csrf_exempt`** switches the check off for a view. Use it only for
  endpoints that are not cookie-authenticated (such as a webhook that
  verifies a signature). A code assistant suggesting it to "fix a 403"
  is hiding the real problem.
- **Token-authenticated APIs** (an `Authorization` header, not a cookie)
  are not exposed to CSRF, because the browser does not attach that header
  by itself. DRF applies CSRF checks only when it uses *session*
  authentication.
- **`SameSite` cookies** are a second layer, not a replacement.

## 5. "What attacks does Django protect against by default?"

| Threat | Built-in protection | Where you can break it |
|---|---|---|
| **SQL injection** | The ORM sends values as parameters | `raw()`, `extra()` or `cursor.execute()` with string formatting |
| **XSS** (Cross-Site Scripting) | Templates auto-escape output | `\|safe`, `mark_safe()` on user input |
| **CSRF** | Token check (§4) | `@csrf_exempt`, missing `{% csrf_token %}` |
| **Clickjacking** | `XFrameOptionsMiddleware` sets `X-Frame-Options` | Removing the middleware |
| **Host header attacks** | `ALLOWED_HOSTS` | Setting it to `["*"]` |
| **Session theft** | HttpOnly cookie, ID rotation, secure flags | `SESSION_COOKIE_SECURE = False` in production |
| **Mass assignment** | Explicit `fields` on `ModelForm` | `fields = "__all__"` |
| **Open redirect** | `url_has_allowed_host_and_scheme()` helper | Redirecting to a raw `?next=` value |
| **Weak passwords** | Hashers and validators | Disabling validators |

- **CSP (Content Security Policy, Django 6.0):** an HTTP header that tells
  the browser which scripts and resources may load, limiting the damage if
  XSS slips through. Configure with the `SECURE_CSP` setting. Start in
  report-only mode (`SECURE_CSP_REPORT_ONLY`) to see what would break.
- **File uploads:** validate type and size, store them outside the web
  root or on object storage, and never serve user files from your main
  domain with the ability to run scripts.
- **More on vulnerabilities:**
  [OWASP Top 10 in Depth](../../../security/owasp-top-10-in-depth.md) and
  [Security Hardening](../../../architecture/security-hardening.md).

## 6. "What settings make a Django deployment safe?"

**Answer:** Turn on the HTTPS and cookie protections, and let Django
audit you.

```python
# settings/production.py
DEBUG = False
SECRET_KEY = env("DJANGO_SECRET_KEY")                  # from the environment, never in Git
ALLOWED_HOSTS = ["app.example.com"]
CSRF_TRUSTED_ORIGINS = ["https://app.example.com"]

SECURE_SSL_REDIRECT = True                             # HTTP -> HTTPS
SECURE_HSTS_SECONDS = 31536000                         # browsers insist on HTTPS for a year
SECURE_HSTS_INCLUDE_SUBDOMAINS = True
SESSION_COOKIE_SECURE = True
CSRF_COOKIE_SECURE = True
SECURE_CONTENT_TYPE_NOSNIFF = True

# Only when a trusted proxy/load balancer terminates TLS AND strips this header from clients:
SECURE_PROXY_SSL_HEADER = ("HTTP_X_FORWARDED_PROTO", "https")
```

```bash
python manage.py check --deploy       # warns about missing protections
```

- **`SECRET_KEY`** signs sessions, password-reset links and more. If it
  leaks, attackers can forge them. Keep it secret, and use
  `SECRET_KEY_FALLBACKS` to rotate it without logging everyone out.
- **HSTS** is hard to undo: start with a short time and raise it.
- **`SECURE_PROXY_SSL_HEADER`** tells Django the request was HTTPS when a
  proxy terminated TLS. If clients can send that header themselves, they
  can spoof it, so your proxy must overwrite it.
- **AI-assisted coding:** assistants commonly suggest `DEBUG = True`,
  `ALLOWED_HOSTS = ["*"]`, `@csrf_exempt` or `mark_safe` to make an error
  disappear. Review those lines in every generated change, and run
  `check --deploy` in CI.
- More deployment settings: [Settings & Deployment](django-settings-and-deployment.md).

## 7. Interview Questions You're Likely to Get Asked

**Auth and sessions**

- "Why define a custom user model at the start?" — expects it is very hard
  to swap later (§1).
- "How are passwords stored?" — expects salted PBKDF2 (or Argon2) with
  automatic upgrade (§2).
- "Where is the session data, and what is in the cookie?" — expects the
  data is on the server, the cookie holds a random ID (§3).
- "What is session fixation, and how does Django prevent it?" — expects
  the ID is rotated on login (§3).

**CSRF and security**

- "What is CSRF and how does Django prevent it?" — expects a per-session
  token the attacker's site cannot read (§4).
- "Why are token-authenticated APIs not affected by CSRF?" — expects the
  browser does not auto-attach an `Authorization` header (§4).
- "How does Django defend against XSS and SQL injection?" — expects
  auto-escaping and parameterized queries, and how `safe` and `raw` break
  them (§5).
- "What does `check --deploy` check?" — expects HTTPS, HSTS, secure
  cookies, `DEBUG`, and the secret key (§6).

## Code Samples

No dedicated code samples for this page. Run the audit on any project:

```bash
python manage.py check --deploy
python manage.py shell -c "from django.contrib.auth import get_user_model as g; print(g())"
```
