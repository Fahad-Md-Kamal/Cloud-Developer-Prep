---
title: "pytest in Depth: Fixtures, Parametrization, Mocking & Plugins"
---

# pytest in Depth: Fixtures, Parametrization, Mocking & Plugins

How pytest finds, sets up and runs tests, and the habits that keep a test
suite fast and trustworthy. This is the general-Python page. For Django
specifics see [Testing Django in Depth](../web-frameworks/django/testing-django-in-depth.md).
For strategy (what to test) see
[Testing Strategy](../../testing/testing-strategy-pyramid-and-trophy.md) and
[Test Doubles & TDD](../../testing/test-doubles-and-tdd.md).

## 1. "Why pytest instead of `unittest`?"

**Answer:** Less boilerplate, better failure messages, and a powerful
fixture system.

```python
# tests/test_total.py
import pytest
from shop.pricing import total

def test_total_adds_items():
    assert total([10, 20, 5]) == 35          # plain assert; pytest shows both sides on failure

def test_total_rejects_negative():
    with pytest.raises(ValueError, match="negative"):
        total([10, -1])

def test_float_math():
    assert 0.1 + 0.2 == pytest.approx(0.3)   # compare floats with tolerance
```

- **Discovery:** files named `test_*.py` or `*_test.py`, functions named
  `test_*`, classes named `Test*` (without `__init__`).
- **Plain `assert`:** pytest rewrites assertions to show the values that
  differed. No `assertEqual` family to remember.
- **It also runs `unittest` tests,** so you can migrate gradually.
- **Useful flags:** `-x` (stop at first failure), `-k "name"` (select by
  name), `--lf` (rerun last failures), `-q`, `-vv`, `--durations=10` (slowest
  tests), `-p no:randomly`/`-n auto` for plugins.
- **Config:** put settings in `pyproject.toml` under `[tool.pytest.ini_options]`
  (test paths, markers, default flags).

## 2. "What is a fixture, and what do scopes mean?"

<svg viewBox="0 0 860 340" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Live view of pytest fixture scopes: a session fixture is set up once, a module fixture once per file, and a function fixture around every test, with a cursor moving through time" style="width:100%;max-width:860px;height:auto;display:block;margin:0 auto;font-family:sans-serif">
<text x="160" y="55" text-anchor="end" font-size="12" font-weight="bold" fill="#1a1a1a">session scope</text><text x="160" y="69" text-anchor="end" font-size="10" fill="#555">once per run</text>
<rect x="170" y="40" width="670" height="34" rx="5" fill="#f3e8fa" stroke="#8e44ad"/>
<text x="505" y="61" text-anchor="middle" font-size="11" font-weight="bold" fill="#1a1a1a">db_engine: created once, dropped at the very end</text>
<text x="160" y="115" text-anchor="end" font-size="12" font-weight="bold" fill="#1a1a1a">module scope</text><text x="160" y="129" text-anchor="end" font-size="10" fill="#555">once per file</text>
<rect x="170" y="100" width="440.6667" height="34" rx="5" fill="#fff4e0" stroke="#b9822f"/>
<text x="390.3333" y="121" text-anchor="middle" font-size="11" font-weight="bold" fill="#1a1a1a">api_client (test_orders.py)</text>
<rect x="616.6667" y="100" width="223.3333" height="34" rx="5" fill="#fff4e0" stroke="#b9822f"/>
<text x="728.3333" y="121" text-anchor="middle" font-size="11" font-weight="bold" fill="#1a1a1a">api_client (test_users.py)</text>
<text x="160" y="175" text-anchor="end" font-size="12" font-weight="bold" fill="#1a1a1a">function scope</text><text x="160" y="189" text-anchor="end" font-size="10" fill="#555">around every test</text>
<rect x="170" y="160" width="40" height="34" rx="5" fill="#d6f1e1" stroke="#3f8f5a"/>
<text x="190" y="181" text-anchor="middle" font-size="11" font-weight="bold" fill="#1a1a1a">setup</text>
<rect x="210" y="160" width="123.3333" height="34" rx="5" fill="#e8f0fe" stroke="#4a6fa5"/>
<text x="271.6667" y="181" text-anchor="middle" font-size="11" font-weight="bold" fill="#1a1a1a">test_a()</text>
<rect x="333.3333" y="160" width="54" height="34" rx="5" fill="#fbd6d3" stroke="#d9534f"/>
<text x="360.3333" y="181" text-anchor="middle" font-size="11" font-weight="bold" fill="#1a1a1a">teardown</text>
<rect x="393.3333" y="160" width="40" height="34" rx="5" fill="#d6f1e1" stroke="#3f8f5a"/>
<text x="413.3333" y="181" text-anchor="middle" font-size="11" font-weight="bold" fill="#1a1a1a">setup</text>
<rect x="433.3333" y="160" width="123.3333" height="34" rx="5" fill="#e8f0fe" stroke="#4a6fa5"/>
<text x="495" y="181" text-anchor="middle" font-size="11" font-weight="bold" fill="#1a1a1a">test_b()</text>
<rect x="556.6667" y="160" width="54" height="34" rx="5" fill="#fbd6d3" stroke="#d9534f"/>
<text x="583.6667" y="181" text-anchor="middle" font-size="11" font-weight="bold" fill="#1a1a1a">teardown</text>
<rect x="616.6667" y="160" width="40" height="34" rx="5" fill="#d6f1e1" stroke="#3f8f5a"/>
<text x="636.6667" y="181" text-anchor="middle" font-size="11" font-weight="bold" fill="#1a1a1a">setup</text>
<rect x="656.6667" y="160" width="123.3333" height="34" rx="5" fill="#e8f0fe" stroke="#4a6fa5"/>
<text x="718.3333" y="181" text-anchor="middle" font-size="11" font-weight="bold" fill="#1a1a1a">test_c()</text>
<rect x="780" y="160" width="54" height="34" rx="5" fill="#fbd6d3" stroke="#d9534f"/>
<text x="807" y="181" text-anchor="middle" font-size="11" font-weight="bold" fill="#1a1a1a">teardown</text>
<text x="505" y="232" text-anchor="middle" font-size="12" font-weight="bold" fill="#555">time</text>
<line x1="170" y1="240" x2="840" y2="240" stroke="#999" stroke-width="2"/><polygon points="846,240 838,236 838,244" fill="#999"/>
<line x1="170" y1="30" x2="170" y2="206" stroke="#d9534f" stroke-width="3"><animateTransform attributeName="transform" type="translate" values="0,0;670,0;670,0" keyTimes="0;0.9;1" dur="14s" repeatCount="indefinite"/></line>
<text x="505" y="270" text-anchor="middle" font-size="12" fill="#1a1a1a">Wider scope = set up less often and shared. Narrower scope = fresh for each test.</text>
<text x="505" y="292" text-anchor="middle" font-size="11" fill="#555">Teardown runs in reverse order: function first, then module, then session.</text>
</svg>

**Answer:** A fixture is a reusable piece of setup (and teardown) that a
test asks for by *naming it as an argument*. The **scope** says how long it
lives.

```python
import pytest

@pytest.fixture(scope="session")             # created once for the whole run
def db_engine():
    engine = create_engine("sqlite:///:memory:")
    yield engine                             # everything before yield is setup
    engine.dispose()                         # everything after is teardown

@pytest.fixture                              # scope="function" is the default
def db(db_engine):                           # a fixture can use another fixture
    conn = db_engine.connect()
    tx = conn.begin()
    yield conn
    tx.rollback()                            # undo every change this test made
    conn.close()

def test_insert(db):                         # pytest sees the name and supplies it
    db.execute("INSERT INTO users VALUES (1)")
```

- **Dependency injection:** you do not call fixtures. pytest sees the
  argument name, builds the fixture (and the fixtures it needs), and
  passes the result in.
- **`yield` fixtures** replace `setUp`/`tearDown`. The teardown runs even
  if the test fails, and in reverse order of setup.
- **Scopes:** `function` (default, fresh for every test), `class`,
  `module`, `package`, `session`.
    - Wider scope = faster (set up once) but shared, so tests can affect
      each other.
    - Narrower scope = isolated but more setup time.
    - **Rule:** share expensive *read-only* things (an engine, a config),
      and reset *mutable* state per test (transaction rollback).
- **`conftest.py`:** fixtures defined here are available to every test in
  that folder and below, with no import.
- **Built-in fixtures:** `tmp_path` (a fresh temporary directory),
  `monkeypatch` (temporarily change an attribute, env var, or dictionary),
  `capsys` / `capfd` (capture output), `caplog` (capture log records, see
  [Logging in Depth](logging-in-depth.md)), `request`.
- **`autouse=True`** applies a fixture to every test without naming it. Use
  rarely, because it hides setup.
- **Factories as fixtures:** return a function that builds objects with
  overrides when a test needs several variants.

## 3. "How do I run one test with many inputs?"

**Answer:** `@pytest.mark.parametrize`. One test function, many cases, each
reported separately.

```python
@pytest.mark.parametrize(
    ("amount", "rate", "expected"),
    [
        (100, 0.1, 10),
        (0, 0.1, 0),
        pytest.param(100, 0, 0, id="zero-rate"),
        pytest.param(-5, 0.1, None, marks=pytest.mark.xfail(reason="negative not supported yet")),
    ],
)
def test_discount(amount, rate, expected):
    assert discount(amount, rate) == expected
```

- **Why:** edge cases cost one line each, and a failure names the exact
  case (`test_discount[zero-rate]`).
- **Stack decorators** to get the combinations of two parameters.
- **Marks:** `skip`, `skipif`, `xfail` (expected to fail), and your own
  (register them in config so typos are caught): `@pytest.mark.slow`, then
  run `pytest -m "not slow"`.
- **For many random inputs,** property-based testing finds cases you did not
  think of. See [Property-Based Testing](../../testing/property-based-testing.md).

## 4. "How do I mock things correctly?"

**Answer:** Replace only what is slow, random or external, and patch it
*where it is used*, not where it is defined.

```python
# shop/orders.py
from shop.payments import charge            # the name `charge` now lives in shop.orders

def checkout(cart):
    return charge(cart.total)

# test
def test_checkout_charges_total(mocker):    # `mocker` comes from the pytest-mock plugin
    fake = mocker.patch("shop.orders.charge", return_value="ok")   # patch where it is USED
    assert checkout(Cart(total=50)) == "ok"
    fake.assert_called_once_with(50)
```

- **The classic mistake:** patching `shop.payments.charge` does not affect
  `shop.orders.charge`, because `from ... import` copied the name. Patch the
  name in the module that uses it.
- **`monkeypatch`** (built in) is simpler for environment variables, and
  swapping attributes: `monkeypatch.setenv("API_KEY", "test")`.
- **`unittest.mock`** (`Mock`, `MagicMock`, `patch`) is the underlying
  library. **`autospec=True`** makes the mock match the real function's
  signature, so a wrong call fails the test.
- **Prefer fakes to heavy mocking:** a small in-memory class with the same
  methods is clearer and survives refactors better than a mock with
  call assertions on every line. See
  [Test Doubles & TDD](../../testing/test-doubles-and-tdd.md).
- **Do not mock what you own and can run cheaply** (pure functions, your
  database in a test container). Mock at the edges: HTTP, clock, email.
- **Stub HTTP** with `responses`, `respx` or `pytest-httpx`, so tests never
  use the network. **Freeze time** with `time-machine` or `freezegun`.

## 5. "Which plugins and habits matter?"

- **`pytest-cov`:** coverage. Use `--cov=src --cov-branch`. Coverage shows
  what ran, not whether it was verified. See
  [Mutation Testing](../../testing/mutation-testing.md) for a stronger
  signal.
- **`pytest-xdist`:** `-n auto` runs tests in parallel. Tests must be
  independent (own temp dirs, own database).
- **`pytest-asyncio` or `anyio`:** run `async def` tests. See
  [AsyncIO Internals](../concurrency/asyncio-internals.md).
- **`pytest-randomly`:** shuffles order to expose hidden dependencies
  between tests.
- **`pytest-django`**, **`pytest-mock`**, **`pytest-httpx`**: integrations.
- **Layout:** mirror the source tree under `tests/`. Keep test names
  descriptive (`test_expired_coupon_is_rejected`).
- **A good test:** one reason to fail, no logic of its own (no loops and
  ifs), arranges only what it needs, and asserts behavior, not
  implementation.
- **Flaky tests** (sometimes fail) usually share state, depend on time or
  order, or use the network. Fix or quarantine them. See
  [Flaky Tests & CI Strategy](../../testing/flaky-tests-and-ci-strategy.md).
- **Speed:** keep the unit suite under a minute. Mark slow tests, and run
  them separately.
- **AI-assisted tests:** generated tests often assert that mocks were
  called, repeat the implementation, or pass for the wrong reason. Break the
  code on purpose to see the test fail.

## 6. Interview Questions You're Likely to Get Asked

**Fixtures and structure**

- "What is a fixture and how does pytest provide it?" — expects name-based
  injection, `yield` for teardown (§2).
- "Explain fixture scopes and a trade-off." — expects function to session,
  speed vs isolation (§2).
- "What is `conftest.py`?" — expects shared fixtures without imports (§2).

**Techniques**

- "How do you test the same logic with many inputs?" — expects
  `parametrize`, with ids (§3).
- "Why did my `patch` have no effect?" — expects patching where the name is
  used, not defined (§4).
- "Mock or fake?" — expects fakes for clarity, mocks at the edges (§4).
- "How do you make a test suite faster and less flaky?" — expects
  parallel runs, independent tests, narrow scopes for mutable state, no
  network (§5).

## Code Samples

No dedicated code samples for this page. Run any snippet above with:

```bash
pip install pytest pytest-mock pytest-cov
pytest -q --durations=5 --cov=src --cov-branch
```
