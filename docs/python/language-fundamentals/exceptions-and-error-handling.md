---
title: "Python Exceptions & Error Handling: Propagation, Chaining & Designing Errors"
---

# Python Exceptions & Error Handling: Propagation, Chaining & Designing Errors

How an exception travels, how to catch it without hiding bugs, and how to
design errors your callers can handle. Builds on
[Python's Execution Model](pythons-execution-model.md) (the call stack).
For logging what you catch, see
[Logging in Depth](../testing-and-logging/logging-in-depth.md). For
retries and failure handling across services, see
[Circuit Breakers, Retries & Bulkheads](../../distributed-systems/circuit-breakers-retries-and-bulkheads.md).

## 1. "What happens when an exception is raised?"

<svg viewBox="0 0 860 340" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Live view of exception propagation: a raised exception climbs the call stack running finally blocks until a matching except catches it, while an unhandled one reaches the interpreter" style="width:100%;max-width:860px;height:auto;display:block;margin:0 auto;font-family:sans-serif">
<circle cx="16.88" cy="288" r="6" fill="#d9534f" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="241.84" cy="288" r="6" fill="#8e44ad" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="448.32" cy="288" r="6" fill="#2e9b5f" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="654.8" cy="288" r="6" fill="#17a2b8" stroke="#ffffff" stroke-width="1.5"/>
<path d="M150 155 L185 155" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M325 155 L360 155" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M500 155 L535 155" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M675 155 L710 155" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M780 140 L605 140 L430 140" fill="none" stroke="#d9534f" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M780 170 L605 170 L430 170 L255 170 L80 170" fill="none" stroke="#8e44ad" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M430 200 L255 200" fill="none" stroke="#2e9b5f" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M780 235 L605 235 L430 235 L255 235" fill="none" stroke="#17a2b8" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<rect x="10" y="120" width="140" height="70" rx="8" fill="#fdecea" stroke="#d9534f"/>
<text x="80" y="150.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Interpreter</text>
<text x="80" y="167.5" text-anchor="middle" font-size="11" fill="#1a1a1a">prints traceback</text>
<rect x="185" y="120" width="140" height="70" rx="8" fill="#e8f0fe" stroke="#4a6fa5"/>
<text x="255" y="150.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">main()</text>
<text x="255" y="167.5" text-anchor="middle" font-size="11" fill="#1a1a1a">no handler</text>
<rect x="360" y="120" width="140" height="70" rx="8" fill="#e6f4ea" stroke="#3f8f5a"/>
<text x="430" y="150.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">handler()</text>
<text x="430" y="167.5" text-anchor="middle" font-size="11" fill="#1a1a1a">except ValueError:</text>
<rect x="535" y="120" width="140" height="70" rx="8" fill="#fff4e0" stroke="#b9822f"/>
<text x="605" y="150.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">service()</text>
<text x="605" y="167.5" text-anchor="middle" font-size="11" fill="#1a1a1a">finally: close()</text>
<rect x="710" y="120" width="140" height="70" rx="8" fill="#e8f0fe" stroke="#4a6fa5"/>
<text x="780" y="150.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">db_query()</text>
<text x="780" y="167.5" text-anchor="middle" font-size="11" fill="#1a1a1a">raises the error</text>
<text x="26.88" y="292" text-anchor="start" font-size="11" fill="#1a1a1a">ValueError: caught by handler()</text>
<text x="251.84" y="292" text-anchor="start" font-size="11" fill="#1a1a1a">TypeError: nobody catches it</text>
<text x="458.32" y="292" text-anchor="start" font-size="11" fill="#1a1a1a">after except: code continues</text>
<text x="664.8" y="292" text-anchor="start" font-size="11" fill="#1a1a1a">normal return, no exception</text>
<text x="430" y="318" text-anchor="middle" font-size="11" fill="#555">An exception skips the rest of each function and climbs until an except matches. finally blocks run on the way.</text>
<rect x="532" y="117" width="146" height="76" rx="10" fill="none" stroke="#d9534f" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0;1;1;0;0" keyTimes="0;0.6349;0.7261;0.9087;1;1;1;1;1;1" dur="2.1909s" repeatCount="indefinite"/></rect>
<rect x="357" y="117" width="146" height="76" rx="10" fill="none" stroke="#d9534f" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.361;0.4523;0.7261;0.8174;1" dur="2.1909s" repeatCount="indefinite"/></rect>
<rect x="530" y="115" width="150" height="80" rx="11" fill="none" stroke="#8e44ad" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.1007;0.1522;0.3068;0.3583;1" dur="3.8818s" repeatCount="indefinite"/></rect>
<rect x="355" y="115" width="150" height="80" rx="11" fill="none" stroke="#8e44ad" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.5105;0.5621;0.7166;0.7681;1" dur="3.8818s" repeatCount="indefinite"/></rect>
<rect x="182" y="117" width="146" height="76" rx="10" fill="none" stroke="#8e44ad" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0;1;1;0;0" keyTimes="0;0.9204;0.9719;0.9719;1;1;1;1;1;1" dur="3.8818s" repeatCount="indefinite"/></rect>
<rect x="7" y="117" width="146" height="76" rx="10" fill="none" stroke="#8e44ad" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.3302;0.3817;0.5363;0.5878;1" dur="3.8818s" repeatCount="indefinite"/></rect>
<rect x="180" y="115" width="150" height="80" rx="11" fill="none" stroke="#2e9b5f" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0;1;1;0;0" keyTimes="0;0.6877;0.8421;0.8456;1;1;1;1;1;1" dur="1.2955s" repeatCount="indefinite"/></rect>
<g opacity="0"><animateMotion dur="4.3818s" begin="-0s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.7261;1" path="M780 140 L605 140 L430 140"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0571;0.6691;0.7261;1" dur="4.3818s" begin="-0s" repeatCount="indefinite"/><circle r="7" fill="#d9534f" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0228;0.3402;0.3631;1" dur="4.3818s" repeatCount="indefinite"/>raise ValueError</text><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.3631;0.3859;0.7033;0.7261;1" dur="4.3818s" repeatCount="indefinite"/>finally runs</text></g>
<g opacity="0"><animateMotion dur="4.3818s" begin="-2.1909s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.7261;1" path="M780 140 L605 140 L430 140"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0571;0.6691;0.7261;1" dur="4.3818s" begin="-2.1909s" repeatCount="indefinite"/><circle r="7" fill="#d9534f" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="7.7636s" begin="-1s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.8197;1" path="M780 170 L605 170 L430 170 L255 170 L80 170"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0322;0.7875;0.8197;1" dur="7.7636s" begin="-1s" repeatCount="indefinite"/><circle r="7" fill="#8e44ad" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-1s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0129;0.6019;0.6148;1" dur="7.7636s" repeatCount="indefinite"/>raise TypeError</text><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-1s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.6148;0.6276;0.8068;0.8197;1" dur="7.7636s" repeatCount="indefinite"/>not caught anywhere</text></g>
<g opacity="0"><animateMotion dur="7.7636s" begin="-4.8818s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.8197;1" path="M780 170 L605 170 L430 170 L255 170 L80 170"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0322;0.7875;0.8197;1" dur="7.7636s" begin="-4.8818s" repeatCount="indefinite"/><circle r="7" fill="#8e44ad" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="2.5909s" begin="-0.5s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.614;1" path="M430 200 L255 200"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0491;0.5649;0.614;1" dur="2.5909s" begin="-0.5s" repeatCount="indefinite"/><circle r="7" fill="#2e9b5f" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0.5s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0386;0.5754;0.614;1" dur="2.5909s" repeatCount="indefinite"/>handled: returns normally</text></g>
<g opacity="0"><animateMotion dur="2.5909s" begin="-1.7955s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.614;1" path="M430 200 L255 200"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0491;0.5649;0.614;1" dur="2.5909s" begin="-1.7955s" repeatCount="indefinite"/><circle r="7" fill="#2e9b5f" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="6.1727s" begin="-0.2s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.7732;1" path="M780 235 L605 235 L430 235 L255 235"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0405;0.7327;0.7732;1" dur="6.1727s" begin="-0.2s" repeatCount="indefinite"/><circle r="7" fill="#17a2b8" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0.2s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0162;0.757;0.7732;1" dur="6.1727s" repeatCount="indefinite"/>no error: return value</text></g>
<g opacity="0"><animateMotion dur="6.1727s" begin="-3.2864s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.7732;1" path="M780 235 L605 235 L430 235 L255 235"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0405;0.7327;0.7732;1" dur="6.1727s" begin="-3.2864s" repeatCount="indefinite"/><circle r="7" fill="#17a2b8" stroke="#ffffff" stroke-width="2"/></g>
</svg>

**Answer:** Python stops the current function and looks for a matching
`except` in the caller, then the caller's caller, up the call stack. This
is called *unwinding*.

- **The steps:**
    1. `raise` creates an exception object and starts unwinding.
    2. In each frame, Python checks `except` clauses in order. The first
       whose type matches (including subclasses) runs.
    3. `finally` blocks run on the way out, even when nothing catches the
       error.
    4. If nothing catches it, the interpreter prints the **traceback** (the
       chain of frames) and the program exits with an error code.
- **The rest of each function is skipped.** Code after the failing line
  does not run.
- **Cost:** in modern CPython, a `try` block with no exception is nearly
  free. Raising and catching one is slower than an `if`, so do not use
  exceptions for normal control flow in a hot loop. But do use them where
  they make code clearer. Python style is **EAFP** (Easier to Ask
  Forgiveness than Permission): try it, handle the failure, rather than
  **LBYL** (Look Before You Leap) with many checks. EAFP also avoids race
  conditions: checking `os.path.exists()` and then opening is not atomic.

```python
try:
    value = cache[key]            # EAFP
except KeyError:
    value = compute(key)
```

## 2. "How do try, except, else and finally fit together?"

**Answer:** Each clause has one job.

```python
try:
    f = open(path)                 # code that might fail
except FileNotFoundError as e:     # handle one specific failure
    log.warning("missing %s", e.filename)
    data = default
except (PermissionError, IsADirectoryError):   # several types, one handler
    raise
else:                              # runs only if the try block did NOT raise
    data = f.read()
finally:                           # always runs: cleanup
    cleanup()
```

- **`else`** keeps the `try` block small, so you only catch errors from the
  line you expect to fail. Code in `else` is not protected by the `except`.
- **`finally`** is for cleanup that must always happen. Prefer a `with`
  statement (context manager), which does it for you.
- **A `return` or `break` in `finally` swallows a pending exception.** Avoid
  it.
- **Catch the narrowest type you can handle.**
    - `except Exception` is acceptable at a boundary (a request handler, a
      worker loop) where you log and keep going.
    - **Never use a bare `except:`.** It also catches `KeyboardInterrupt`
      and `SystemExit`, so Ctrl-C stops working.
- **The hierarchy:**

| Class | Meaning |
|---|---|
| `BaseException` | The root. Includes the next two |
| `KeyboardInterrupt`, `SystemExit` | Meant to end the program. Do not swallow |
| `Exception` | The base for ordinary errors you may handle |
| `LookupError` (`KeyError`, `IndexError`), `ValueError`, `TypeError`, `OSError` | Common built-ins to catch by name |
| `asyncio.CancelledError` | A `BaseException` since 3.8. Re-raise it so cancellation works |

## 3. "What is exception chaining, and what is `raise ... from`?"

**Answer:** When you raise a new exception while handling another, Python
links them, so the traceback tells the whole story.

```python
try:
    row = db.fetch(order_id)
except DatabaseError as e:
    raise OrderNotAvailable(order_id) from e      # explicit cause
```

- **`raise X from e`** sets `X.__cause__ = e`. The traceback says "The above
  exception was the direct cause of the following exception."
- **Without `from`**, an exception raised inside an `except` block gets
  `__context__` set automatically ("During handling of the above exception,
  another exception occurred"). That often means a *bug in your handler*.
- **`raise X from None`** hides the original. Use it only when the
  original is noise to your caller.
- **Re-raise as-is** with a bare `raise` inside `except`. This keeps the
  original traceback.
- **Add context without changing type:** `e.add_note("while loading order 42")`
  (3.11+). Notes appear in the traceback.
- **Translate errors at layer boundaries.** A web handler should not leak
  `psycopg.OperationalError` to clients. Catch it in the data layer and
  raise your own error, keeping the original as the cause.

## 4. "How do I design my own exceptions?"

**Answer:** One base class per library or app, then specific subclasses
callers can catch.

```python
class PaymentError(Exception):
    """Base for everything this package raises."""

class CardDeclined(PaymentError):
    def __init__(self, reason: str, *, retryable: bool = False):
        super().__init__(reason)
        self.reason = reason
        self.retryable = retryable

class GatewayTimeout(PaymentError):
    pass
```

- **Name the failure, not the place:** `CardDeclined`, not `PaymentModuleError3`.
- **Carry data callers need** as attributes (a code, a retry hint), not
  only in the message string.
- **A base class** lets callers catch "anything from this library" with one
  `except PaymentError`.
- **Do not inherit from `BaseException`** or use exceptions for ordinary
  results (such as "no rows found"). Return `None` or an empty list.
- **Choose the right built-in:** `ValueError` for a bad value, `TypeError`
  for a wrong type, `KeyError` for a missing key. Do not invent a type when
  one fits.
- **Do not catch and return error codes** where an exception is clearer. And
  do not swallow errors silently: `except Exception: pass` hides real bugs.

## 5. "What are exception groups and `except*`?" (3.11+)

**Answer:** A way to raise and handle *several* unrelated errors at once,
which concurrent code needs.

```python
import asyncio

async def main():
    try:
        async with asyncio.TaskGroup() as tg:        # if tasks fail, errors are collected
            tg.create_task(fetch_a())
            tg.create_task(fetch_b())
    except* TimeoutError as eg:                       # handles the TimeoutErrors in the group
        log.warning("timeouts: %d", len(eg.exceptions))
    except* ValueError as eg:
        log.error("bad data: %s", eg.exceptions)
```

- **`ExceptionGroup`** wraps a list of exceptions. **`except*`** matches
  by type inside the group, and each clause gets the matching ones.
- **Why:** two concurrent tasks can fail at the same time. A single
  exception cannot represent that.
- **`asyncio.TaskGroup`** (3.11+) raises an `ExceptionGroup` and cancels
  the other tasks when one fails. See
  [AsyncIO Internals](../concurrency/asyncio-internals.md).

## 6. "What are good practices for handling errors in real services?"

**Answer:** Handle it where you can do something useful. Otherwise let it
climb to one place that logs it.

- **Decide at each `except`:** can I recover, retry, or add useful context?
  If not, do not catch it.
- **Log once,** at the top, with the traceback (`logger.exception(...)`).
  Logging at every layer fills logs with duplicates. See
  [Logging in Depth](../testing-and-logging/logging-in-depth.md).
- **Validate early** at the boundary and raise clear errors. See
  [Data Modeling](../types-and-data-modeling/data-modeling-dataclasses-and-pydantic.md).
- **Retries** belong around operations that are safe to repeat
  (idempotent), with limits and backoff. See
  [Circuit Breakers, Retries & Bulkheads](../../distributed-systems/circuit-breakers-retries-and-bulkheads.md).
- **Clean up with `with`** (files, locks, connections), not manual
  `try/finally` everywhere.
- **Never put secrets or personal data in exception messages.** They end up
  in logs and error trackers.
- **Cancellation:** in async code, do not swallow `CancelledError`.
- **Return types:** for expected "failure as a value" (such as a lookup that
  may find nothing), return `None` or use a small result object. Reserve
  exceptions for the unexpected or truly exceptional.
- **AI-assisted code:** generated code often wraps big blocks in
  `except Exception: pass` or prints and continues. Look for swallowed
  errors in reviews.

## 7. Interview Questions You're Likely to Get Asked

**Mechanics**

- "What happens when an exception is not caught?" — expects unwinding,
  `finally` blocks, traceback, exit (§1).
- "What are `else` and `finally` on a `try` for?" — expects `else` for the
  no-error path, `finally` for cleanup (§2).
- "Why is a bare `except:` bad?" — expects it catches `KeyboardInterrupt`
  and `SystemExit` and hides bugs (§2).
- "EAFP or LBYL?" — expects try-and-handle, with the race-condition example
  (§1).

**Design**

- "What does `raise X from e` do?" — expects `__cause__` and a clear
  traceback chain (§3).
- "How would you design the exceptions for a library?" — expects a base
  class, specific subclasses, useful attributes (§4).
- "What is `except*`?" — expects exception groups for concurrent failures
  (§5).
- "Where do you catch and where do you log?" — expects catch where you can
  act, log once at the boundary (§6).

## Code Samples

No dedicated code samples for this page. See the chain in action:

```python
def load(order_id):
    try:
        {}[order_id]
    except KeyError as e:
        raise LookupError(f"order {order_id} not found") from e

load(7)    # the traceback shows the KeyError as the direct cause
```
