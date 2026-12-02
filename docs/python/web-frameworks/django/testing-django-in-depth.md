---
title: "Testing Django in Depth: Test Database, TestCase, pytest-django & Parallel Runs"
---

# Testing Django in Depth: Test Database, TestCase, pytest-django & Parallel Runs

How Django's test tools work, so your tests are fast, isolated and
trustworthy. This goes beyond the short
[Testing DRF](django-drf.md#8-testing-drf) section. For general strategy
(what to test, the pyramid) see
[Testing Strategy](../../../testing/testing-strategy-pyramid-and-trophy.md)
and [Test Doubles & TDD](../../../testing/test-doubles-and-tdd.md).

## 1. "How does Django's test database work?"

**Answer:** Django builds a separate, temporary database for the test run,
and runs each test so it leaves no trace.

- **The test database:** when tests start, Django creates `test_<name>`,
  runs all migrations to build the schema, and drops it at the end. Your
  real data is never touched.
- **Reuse it:** `--keepdb` (or pytest's `--reuse-db`) keeps the database
  between runs to skip the migration time.
- **Same database engine as production.** Testing on SQLite while running
  PostgreSQL hides bugs (JSON fields, locking, constraints, case
  sensitivity). Run PostgreSQL in CI, for example as a container. See
  [Compose in Depth](../../../cloud-devops/docker/docker-compose-in-depth.md).
- **Settings:** tests use their own settings module (fast password
  hasher, in-memory cache, eager tasks).

```python
# settings/test.py
PASSWORD_HASHERS = ["django.contrib.auth.hashers.MD5PasswordHasher"]   # fast, tests only
CACHES = {"default": {"BACKEND": "django.core.cache.backends.locmem.LocMemCache"}}
EMAIL_BACKEND = "django.core.mail.backends.locmem.EmailBackend"
```

## 2. "TestCase, TransactionTestCase, SimpleTestCase: which one?"

**Answer:** `TestCase` almost always. The others exist for special cases.

| Class | Database | How isolation works | Use for |
|---|---|---|---|
| **`SimpleTestCase`** | Not allowed | Nothing to isolate | Pure logic, URL tests, template rendering without queries |
| **`TestCase`** | Yes | Each test runs inside a transaction that is **rolled back** | Most tests. Fast |
| **`TransactionTestCase`** | Yes | Real commits, then the tables are emptied after each test | Code that depends on real commits or multiple connections (`select_for_update`, threads) |

- **Why `TestCase` is fast:** a rollback is far cheaper than recreating
  data.
- **`transaction.on_commit` and `TestCase`:** the transaction never
  commits, so `on_commit` callbacks do not run. Use
  `with self.captureOnCommitCallbacks(execute=True):` to run them in the
  test, or use `TransactionTestCase`.
- **`setUpTestData`** (a class method) creates shared data **once** per
  class. Django resets it for each test, so tests still do not affect
  each other. Use it for read-only fixtures.

```python
class OrderViewTests(TestCase):
    @classmethod
    def setUpTestData(cls):                      # runs once for the class
        cls.user = User.objects.create_user("alice", password="pw")
        cls.order = Order.objects.create(customer=cls.user.customer, total=50)

    def test_owner_sees_order(self):
        self.client.force_login(self.user)       # skip the login form
        response = self.client.get(f"/orders/{self.order.pk}/")
        self.assertContains(response, "50")

    def test_list_query_count(self):
        self.client.force_login(self.user)
        with self.assertNumQueries(3):           # fails if someone adds an N+1
            self.client.get("/orders/")

    def test_receipt_task_after_commit(self):
        with self.captureOnCommitCallbacks(execute=True) as callbacks:
            self.client.post("/orders/", {"total": 10})
        self.assertEqual(len(callbacks), 1)
```

## 3. "Which tools do I use inside tests?"

**Answer:** The test client for full requests, `RequestFactory` for fast
unit tests, and mocks only at the edges.

- **`self.client`** goes through the whole stack (middleware, URL
  resolver, view, template). Use it for integration-style view tests.
  Useful: `force_login`, `assertRedirects`, `assertTemplateUsed`,
  `response.context`.
- **`RequestFactory`** builds a request object and lets you call a view
  function directly, skipping middleware. Faster, good for unit tests of a
  view or a middleware in isolation.
- **Useful assertions and helpers:**
    - `assertNumQueries(n)` and `assertQuerySetEqual`.
    - `override_settings` to change a setting for one test.
    - `django.core.mail.outbox` to check sent emails (in-memory backend).
    - `SimpleUploadedFile` for upload tests.
- **Time:** freeze or move the clock with `time-machine` or `freezegun`
  for expiry logic.
- **Test data:** prefer **factories** (`factory_boy`, `model_bakery`) that
  build only what a test needs, over large JSON fixtures that nobody can
  read or maintain.
- **Mock at the boundary:** patch the *external* call (a payment API, an
  email service) where your code **uses** it, not deep inside libraries.
  Do not mock the ORM. Use the real test database. See
  [Test Doubles & TDD](../../../testing/test-doubles-and-tdd.md).
- **HTTP calls to other services:** record or stub them (`responses`,
  `respx`, `vcrpy`), so tests never depend on the network.

## 4. "How does pytest-django change things?"

**Answer:** Same database behavior, nicer syntax and more speed options.

```python
import pytest

@pytest.mark.django_db                       # grants database access (wrapped in a rolled-back transaction)
def test_total_is_positive(order_factory):
    order = order_factory(total=10)
    assert order.total > 0

def test_order_list_is_authenticated(client, django_user_model):
    client.force_login(django_user_model.objects.create_user("bob", password="pw"))
    assert client.get("/orders/").status_code == 200

@pytest.mark.parametrize("status", ["new", "paid", "shipped"])
def test_status_choices(status):
    assert status in Order.Status.values
```

- **Fixtures** replace `setUp`/`tearDown`: `client`, `settings`,
  `django_user_model`, `db`, `transactional_db`, plus your own in
  `conftest.py`.
- **Tests without `django_db`** cannot touch the database. This catches
  accidental database use in unit tests.
- **Speed options:** `--reuse-db`, `-n auto` (parallel), `--nomigrations`
  (builds tables from models, faster but skips migration bugs).
- **Plain `assert`** with detailed failure output replaces `assertEqual`
  style.

## 5. "How do I run tests in parallel?"

<svg viewBox="0 0 900 340" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Live view of parallel Django tests: each worker runs tests inside transactions against its own test database at the same time" style="width:100%;max-width:900px;height:auto;display:block;margin:0 auto;font-family:sans-serif">
<rect x="10" y="130" width="130" height="74" rx="8" fill="#f0f0f0" stroke="#999"/>
<text x="75" y="162.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">pytest -n 3</text>
<text x="75" y="179.5" text-anchor="middle" font-size="11" fill="#1a1a1a">xdist controller</text>
<rect x="260" y="30" width="170" height="74" rx="8" fill="#e8f0fe" stroke="#4a6fa5"/>
<text x="345" y="62.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Worker gw0</text>
<text x="345" y="79.5" text-anchor="middle" font-size="11" fill="#1a1a1a">runs a share of tests</text>
<rect x="600" y="30" width="200" height="74" rx="8" fill="#fff4e0" stroke="#b9822f"/>
<text x="700" y="62.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">test_db_gw0</text>
<text x="700" y="79.5" text-anchor="middle" font-size="11" fill="#1a1a1a">own copy of the schema</text>
<rect x="260" y="130" width="170" height="74" rx="8" fill="#e8f0fe" stroke="#4a6fa5"/>
<text x="345" y="162.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Worker gw1</text>
<text x="345" y="179.5" text-anchor="middle" font-size="11" fill="#1a1a1a">runs a share of tests</text>
<rect x="600" y="130" width="200" height="74" rx="8" fill="#fff4e0" stroke="#b9822f"/>
<text x="700" y="162.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">test_db_gw1</text>
<text x="700" y="179.5" text-anchor="middle" font-size="11" fill="#1a1a1a">own copy of the schema</text>
<rect x="260" y="230" width="170" height="74" rx="8" fill="#e8f0fe" stroke="#4a6fa5"/>
<text x="345" y="262.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Worker gw2</text>
<text x="345" y="279.5" text-anchor="middle" font-size="11" fill="#1a1a1a">runs a share of tests</text>
<rect x="600" y="230" width="200" height="74" rx="8" fill="#fff4e0" stroke="#b9822f"/>
<text x="700" y="262.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">test_db_gw2</text>
<text x="700" y="279.5" text-anchor="middle" font-size="11" fill="#1a1a1a">own copy of the schema</text>
<text x="450" y="322" text-anchor="middle" font-size="12" font-weight="bold" fill="#555">Each test runs in a transaction that is rolled back, so tests never see each other's data.</text>
<circle cx="87.64" cy="296" r="6" fill="#17a2b8" stroke="#ffffff" stroke-width="1.5"/>
<text x="97.64" y="300" text-anchor="start" font-size="11" fill="#1a1a1a">work handed to workers</text>
<circle cx="257.16" cy="296" r="6" fill="#d9534f" stroke="#ffffff" stroke-width="1.5"/>
<text x="267.16" y="300" text-anchor="start" font-size="11" fill="#1a1a1a">worker 0 queries</text>
<circle cx="389.72" cy="296" r="6" fill="#2e9b5f" stroke="#ffffff" stroke-width="1.5"/>
<text x="399.72" y="300" text-anchor="start" font-size="11" fill="#1a1a1a">worker 1 queries</text>
<circle cx="522.28" cy="296" r="6" fill="#8e44ad" stroke="#ffffff" stroke-width="1.5"/>
<text x="532.28" y="300" text-anchor="start" font-size="11" fill="#1a1a1a">worker 2 queries</text>
<circle cx="654.84" cy="296" r="6" fill="#7a7a7a" stroke="#ffffff" stroke-width="1.5"/>
<text x="664.84" y="300" text-anchor="start" font-size="11" fill="#1a1a1a">rollback (data erased)</text>
<path d="M140 167 L260 67" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M430 67 L600 67" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M140 167 L260 167" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M430 167 L600 167" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M140 167 L260 267" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M430 267 L600 267" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M75 167 L345 67" fill="none" stroke="#17a2b8" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M345 55 L700 55" fill="none" stroke="#d9534f" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M700 80 L345 80" fill="none" stroke="#7a7a7a" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M75 167 L345 167" fill="none" stroke="#17a2b8" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M345 155 L700 155" fill="none" stroke="#2e9b5f" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M700 180 L345 180" fill="none" stroke="#7a7a7a" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M75 167 L345 267" fill="none" stroke="#17a2b8" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M345 255 L700 255" fill="none" stroke="#8e44ad" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M700 280 L345 280" fill="none" stroke="#7a7a7a" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<rect x="257" y="27" width="176" height="80" rx="10" fill="none" stroke="#17a2b8" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.647;0.7058;0.8823;0.9412;1" dur="3.3994s" repeatCount="indefinite"/></rect>
<rect x="597" y="27" width="206" height="80" rx="10" fill="none" stroke="#d9534f" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.5056;0.5955;0.8652;0.9551;1" dur="2.225s" repeatCount="indefinite"/></rect>
<rect x="257" y="127" width="176" height="80" rx="10" fill="none" stroke="#17a2b8" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.4769;0.5385;0.7231;0.7846;1" dur="3.25s" repeatCount="indefinite"/></rect>
<rect x="597" y="127" width="206" height="80" rx="10" fill="none" stroke="#2e9b5f" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.191;0.2809;0.5506;0.6404;1" dur="2.225s" repeatCount="indefinite"/></rect>
<rect x="257" y="227" width="176" height="80" rx="10" fill="none" stroke="#17a2b8" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.3528;0.4117;0.5882;0.647;1" dur="3.3994s" repeatCount="indefinite"/></rect>
<rect x="597" y="227" width="206" height="80" rx="10" fill="none" stroke="#8e44ad" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0;1;1;0;0" keyTimes="0;0.8764;0.9663;0.9663;1;1;1;1;1;1" dur="2.225s" repeatCount="indefinite"/></rect>
<g opacity="0"><animateMotion dur="3.3994s" begin="-0s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.7058;1" path="M75 167 L345 67"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0565;0.6494;0.7058;1" dur="3.3994s" begin="-0s" repeatCount="indefinite"/><circle r="7" fill="#17a2b8" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0294;0.6764;0.7058;1" dur="3.3994s" repeatCount="indefinite"/>test ids</text></g>
<g opacity="0"><animateMotion dur="4.45s" begin="-0s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.7978;1" path="M345 55 L700 55"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0562;0.7416;0.7978;1" dur="4.45s" begin="-0s" repeatCount="indefinite"/><circle r="7" fill="#d9534f" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0225;0.7753;0.7978;1" dur="4.45s" repeatCount="indefinite"/>BEGIN</text><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.7978;0.7978;0.7978;0.7978;1" dur="4.45s" repeatCount="indefinite"/>INSERT, SELECT</text></g>
<g opacity="0"><animateMotion dur="4.45s" begin="-2.225s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.7978;1" path="M345 55 L700 55"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0562;0.7416;0.7978;1" dur="4.45s" begin="-2.225s" repeatCount="indefinite"/><circle r="7" fill="#d9534f" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="4.45s" begin="-1.1s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.7978;1" path="M700 80 L345 80"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0562;0.7416;0.7978;1" dur="4.45s" begin="-1.1s" repeatCount="indefinite"/><circle r="7" fill="#7a7a7a" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-1.1s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0225;0.7753;0.7978;1" dur="4.45s" repeatCount="indefinite"/>ROLLBACK</text></g>
<g opacity="0"><animateMotion dur="4.45s" begin="-3.325s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.7978;1" path="M700 80 L345 80"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0562;0.7416;0.7978;1" dur="4.45s" begin="-3.325s" repeatCount="indefinite"/><circle r="7" fill="#7a7a7a" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="3.25s" begin="-0.5s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.6923;1" path="M75 167 L345 167"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0554;0.6369;0.6923;1" dur="3.25s" begin="-0.5s" repeatCount="indefinite"/><circle r="7" fill="#17a2b8" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="4.45s" begin="-0.7s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.7978;1" path="M345 155 L700 155"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0562;0.7416;0.7978;1" dur="4.45s" begin="-0.7s" repeatCount="indefinite"/><circle r="7" fill="#2e9b5f" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0.7s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0225;0.7753;0.7978;1" dur="4.45s" repeatCount="indefinite"/>BEGIN</text><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0.7s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.7978;0.7978;0.7978;0.7978;1" dur="4.45s" repeatCount="indefinite"/>INSERT, SELECT</text></g>
<g opacity="0"><animateMotion dur="4.45s" begin="-2.925s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.7978;1" path="M345 155 L700 155"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0562;0.7416;0.7978;1" dur="4.45s" begin="-2.925s" repeatCount="indefinite"/><circle r="7" fill="#2e9b5f" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="4.45s" begin="-1.8s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.7978;1" path="M700 180 L345 180"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0562;0.7416;0.7978;1" dur="4.45s" begin="-1.8s" repeatCount="indefinite"/><circle r="7" fill="#7a7a7a" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="4.45s" begin="-4.025s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.7978;1" path="M700 180 L345 180"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0562;0.7416;0.7978;1" dur="4.45s" begin="-4.025s" repeatCount="indefinite"/><circle r="7" fill="#7a7a7a" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="3.3994s" begin="-1s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.7058;1" path="M75 167 L345 267"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0565;0.6494;0.7058;1" dur="3.3994s" begin="-1s" repeatCount="indefinite"/><circle r="7" fill="#17a2b8" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="4.45s" begin="-1.4s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.7978;1" path="M345 255 L700 255"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0562;0.7416;0.7978;1" dur="4.45s" begin="-1.4s" repeatCount="indefinite"/><circle r="7" fill="#8e44ad" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-1.4s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0225;0.7753;0.7978;1" dur="4.45s" repeatCount="indefinite"/>BEGIN</text><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-1.4s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.7978;0.7978;0.7978;0.7978;1" dur="4.45s" repeatCount="indefinite"/>INSERT, SELECT</text></g>
<g opacity="0"><animateMotion dur="4.45s" begin="-3.625s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.7978;1" path="M345 255 L700 255"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0562;0.7416;0.7978;1" dur="4.45s" begin="-3.625s" repeatCount="indefinite"/><circle r="7" fill="#8e44ad" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="4.45s" begin="-2.5s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.7978;1" path="M700 280 L345 280"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0562;0.7416;0.7978;1" dur="4.45s" begin="-2.5s" repeatCount="indefinite"/><circle r="7" fill="#7a7a7a" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="4.45s" begin="-4.725s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.7978;1" path="M700 280 L345 280"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0562;0.7416;0.7978;1" dur="4.45s" begin="-4.725s" repeatCount="indefinite"/><circle r="7" fill="#7a7a7a" stroke="#ffffff" stroke-width="2"/></g>
</svg>

**Answer:** Give each worker process its own copy of the test database.

- **Django's runner:** `python manage.py test --parallel` clones the test
  database for each process.
- **pytest:** `pytest -n auto` (the `pytest-xdist` plugin) creates
  `test_db_gw0`, `test_db_gw1`, and so on.
- **Why separate databases:** each test runs in a transaction. Two workers
  sharing one database could still collide on locks, sequences and
  `TransactionTestCase` cleanups.
- **Tests must be independent.** Parallel runs expose hidden order
  dependencies: a test that only passes after another created some data.
- **Shared resources break parallel runs:** the same Redis database,
  fixed file paths, fixed ports. Give each worker its own (for example by
  worker ID).

## 6. "What should I test, and what does a good test look like?"

**Answer:** Behavior that matters, at the cheapest level that proves it.

- **High-value targets in Django:**
    - **Permissions:** who can and cannot see or change an object (a
      small table of roles and expected status codes).
    - **Validation and constraints:** bad input is rejected, database
      constraints hold (see
      [Models & Migrations](django-models-and-migrations.md#3-how-do-i-make-the-database-enforce-my-rules)).
    - **Query counts** on list pages and API endpoints (guards against
      [N+1](django-orm-internals-and-performance.md#3-what-is-the-n1-problem-and-how-do-i-fix-it)).
    - **Business rules** in plain functions or services, tested without HTTP.
    - **Migrations:** CI runs `makemigrations --check --dry-run`, and
      applies all migrations to an empty database. Data migrations deserve
      their own test.
- **Async views:** use `AsyncClient` and `async def` tests.
- **Tasks:** run them eagerly in tests (the immediate backend), and test the
  task function directly. Test idempotency by running it twice.
- **API endpoints:** see [Testing DRF](django-drf.md#8-testing-drf) and
  [API Production Readiness](../../../architecture/api-production-readiness.md).
- **Good tests** name the behavior (`test_non_owner_gets_404`), arrange
  only the data they need, assert outcomes rather than implementation, and
  fail for one reason.
- **AI-assisted tests:** generated tests often mirror the code (assert the
  mock was called) and pass for the wrong reasons. Check that each test
  would *fail* if the behavior broke, for example by temporarily breaking
  the code.
- **Coverage** shows what code ran, not whether it is verified. Use it to
  find untested areas, not as a goal.
- **In CI:** use the production database engine, run in parallel, cache
  dependencies, and fail the build on migration drift.

## 7. Interview Questions You're Likely to Get Asked

**Mechanics**

- "How does Django isolate tests that touch the database?" — expects each
  `TestCase` test runs in a rolled-back transaction (§2).
- "`TestCase` vs `TransactionTestCase`?" — expects rollback vs real commit,
  and when each is needed (§2).
- "Why do `on_commit` callbacks not fire in my test?" — expects the
  transaction never commits; use `captureOnCommitCallbacks` (§2).
- "`Client` vs `RequestFactory`?" — expects full stack vs a bare request (§3).

**Quality**

- "How do you stop N+1 regressions?" — expects `assertNumQueries` (§2, §6).
- "Why test with the same database as production?" — expects SQLite hides
  PostgreSQL-specific behavior (§1).
- "How do you speed up a slow test suite?" — expects `--reuse-db`,
  parallel runs, `setUpTestData`, fast hasher, fewer end-to-end tests
  (§1, §2, §5).
- "What do you mock and what not?" — expects external services yes, the
  database no (§3).

## Code Samples

No dedicated code samples for this page. The test classes and pytest
examples above are complete. Run them with:

```bash
python manage.py test --parallel --keepdb
# or
pip install pytest pytest-django pytest-xdist
pytest -n auto --reuse-db
```
