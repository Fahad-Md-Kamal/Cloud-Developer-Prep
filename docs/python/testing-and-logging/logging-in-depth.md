---
title: "Python Logging in Depth: Loggers, Handlers, Formatters & Structured Logs"
---

# Python Logging in Depth: Loggers, Handlers, Formatters & Structured Logs

How the `logging` module is organized, how a log message travels, and how
to configure it so logs are useful in production. Builds on
[Exceptions & Error Handling](../language-fundamentals/exceptions-and-error-handling.md).
The platform side (collecting, searching, correlating) is in
[Structured Logging](../../distributed-systems/structured-logging.md) and
[Distributed Tracing](../../distributed-systems/distributed-tracing.md).

## 1. "Why `logging` instead of `print`?"

**Answer:** Logs have levels, destinations, formats and names. `print` has
none, and it cannot be switched off or redirected by the person running
your code.

- **Levels:** you can show only the important messages in production and
  everything while debugging, without changing code.
- **Destinations:** console, file, a remote service, several at once.
- **Context:** timestamp, module name, line number, process and thread,
  added for you.
- **Libraries need it:** a library cannot decide where its messages go. With
  `logging`, the *application* decides.
- **Exceptions:** `logger.exception("...")` records the full traceback.

## 2. "How does a log record travel?"

<svg viewBox="0 0 900 380" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Live view of Python logging: log records start at a named logger, travel up to parent loggers, and each handler checks its own level before writing to its destination" style="width:100%;max-width:900px;height:auto;display:block;margin:0 auto;font-family:sans-serif">
<circle cx="220.2" cy="346" r="6" fill="#2e9b5f" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="365.08" cy="346" r="6" fill="#d9534f" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="540.76" cy="346" r="6" fill="#2f6fdd" stroke="#ffffff" stroke-width="1.5"/>
<path d="M180 177 L225 177" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M355 177 L400 177" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M530 160 L600 77" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M530 195 L600 277" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M95 160 L290 160 L465 160 L735 77" fill="none" stroke="#2e9b5f" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M95 185 L290 185 L465 185 L735 77" fill="none" stroke="#d9534f" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M465 200 L735 277" fill="none" stroke="#d9534f" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M95 200 L290 200 L465 200 L640 90" fill="none" stroke="#2f6fdd" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<rect x="10" y="140" width="170" height="74" rx="8" fill="#e8f0fe" stroke="#4a6fa5"/>
<text x="95" y="172.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">app.payments</text>
<text x="95" y="189.5" text-anchor="middle" font-size="11" fill="#1a1a1a">logger.info(...)</text>
<rect x="225" y="140" width="130" height="74" rx="8" fill="#e8f0fe" stroke="#4a6fa5"/>
<text x="290" y="172.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">app</text>
<text x="290" y="189.5" text-anchor="middle" font-size="11" fill="#1a1a1a">parent logger</text>
<rect x="400" y="140" width="130" height="74" rx="8" fill="#e8f0fe" stroke="#4a6fa5"/>
<text x="465" y="172.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">root</text>
<text x="465" y="189.5" text-anchor="middle" font-size="11" fill="#1a1a1a">top logger</text>
<rect x="600" y="40" width="270" height="74" rx="8" fill="#e6f4ea" stroke="#3f8f5a"/>
<text x="735" y="72.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Console handler</text>
<text x="735" y="89.5" text-anchor="middle" font-size="11" fill="#1a1a1a">level INFO, text format</text>
<rect x="600" y="240" width="270" height="74" rx="8" fill="#fff4e0" stroke="#b9822f"/>
<text x="735" y="272.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">File / JSON handler</text>
<text x="735" y="289.5" text-anchor="middle" font-size="11" fill="#1a1a1a">level ERROR, JSON format</text>
<text x="700" y="128" text-anchor="middle" font-size="11" font-weight="bold" fill="#2f6fdd">X DEBUG dropped by this handler's level</text>
<text x="230.2" y="350" text-anchor="start" font-size="11" fill="#1a1a1a">INFO: console only</text>
<text x="375.08" y="350" text-anchor="start" font-size="11" fill="#1a1a1a">ERROR: console and file</text>
<text x="550.76" y="350" text-anchor="start" font-size="11" fill="#1a1a1a">DEBUG: filtered out</text>
<text x="450" y="372" text-anchor="middle" font-size="11" fill="#555">propagate=True: a record bubbles up through parent loggers; each handler applies its own level and format.</text>
<rect x="222" y="137" width="136" height="80" rx="10" fill="none" stroke="#2e9b5f" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.4411;0.4972;0.6654;0.7215;1" dur="3.5658s" repeatCount="indefinite"/></rect>
<rect x="397" y="137" width="136" height="80" rx="10" fill="none" stroke="#2e9b5f" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0;1;1;0;0" keyTimes="0;0.8872;0.9433;0.9439;1;1;1;1;1;1" dur="3.5658s" repeatCount="indefinite"/></rect>
<rect x="597" y="37" width="276" height="80" rx="10" fill="none" stroke="#2e9b5f" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.6074;0.6635;0.8317;0.8878;1" dur="3.5658s" repeatCount="indefinite"/></rect>
<rect x="597" y="237" width="276" height="80" rx="10" fill="none" stroke="#d9534f" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0;1;1;0;0" keyTimes="0;0.5551;0.6514;0.9037;1;1;1;1;1;1" dur="2.0762s" repeatCount="indefinite"/></rect>
<g opacity="0"><animateMotion dur="7.1315s" begin="-0s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.8317;1" path="M95 160 L290 160 L465 160 L735 77"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0351;0.7967;0.8317;1" dur="7.1315s" begin="-0s" repeatCount="indefinite"/><circle r="7" fill="#2e9b5f" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.014;0.8177;0.8317;1" dur="7.1315s" repeatCount="indefinite"/>INFO: order paid</text><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.8317;0.8317;0.8317;0.8317;1" dur="7.1315s" repeatCount="indefinite"/>printed</text></g>
<g opacity="0"><animateMotion dur="7.1315s" begin="-3.5658s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.8317;1" path="M95 160 L290 160 L465 160 L735 77"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0351;0.7967;0.8317;1" dur="7.1315s" begin="-3.5658s" repeatCount="indefinite"/><circle r="7" fill="#2e9b5f" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="7.6073s" begin="-0.8s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.7897;1" path="M95 185 L290 185 L465 185 L735 77"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0329;0.7568;0.7897;1" dur="7.6073s" begin="-0.8s" repeatCount="indefinite"/><circle r="7" fill="#d9534f" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0.8s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0131;0.7765;0.7897;1" dur="7.6073s" repeatCount="indefinite"/>ERROR: card declined</text><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0.8s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.7897;0.7897;0.7897;0.7897;1" dur="7.6073s" repeatCount="indefinite"/>printed</text></g>
<g opacity="0"><animateMotion dur="7.6073s" begin="-4.6036s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.7897;1" path="M95 185 L290 185 L465 185 L735 77"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0329;0.7568;0.7897;1" dur="7.6073s" begin="-4.6036s" repeatCount="indefinite"/><circle r="7" fill="#d9534f" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="4.1524s" begin="-1.2s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.6147;1" path="M465 200 L735 277"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0492;0.5655;0.6147;1" dur="4.1524s" begin="-1.2s" repeatCount="indefinite"/><circle r="7" fill="#d9534f" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-1.2s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0241;0.5906;0.6147;1" dur="4.1524s" repeatCount="indefinite"/>ERROR also goes to the file</text></g>
<g opacity="0"><animateMotion dur="4.1524s" begin="-3.2762s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.6147;1" path="M465 200 L735 277"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0492;0.5655;0.6147;1" dur="4.1524s" begin="-3.2762s" repeatCount="indefinite"/><circle r="7" fill="#d9534f" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="6.6427s" begin="-1.6s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.7892;1" path="M95 200 L290 200 L465 200 L640 90"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0376;0.7516;0.7892;1" dur="6.6427s" begin="-1.6s" repeatCount="indefinite"/><circle r="7" fill="#2f6fdd" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-1.6s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0151;0.7742;0.7892;1" dur="6.6427s" repeatCount="indefinite"/>DEBUG: cart contents</text><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-1.6s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.7892;0.7892;0.7892;0.7892;1" dur="6.6427s" repeatCount="indefinite"/>dropped: below INFO</text></g>
<g opacity="0"><animateMotion dur="6.6427s" begin="-4.9214s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.7892;1" path="M95 200 L290 200 L465 200 L640 90"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0376;0.7516;0.7892;1" dur="6.6427s" begin="-4.9214s" repeatCount="indefinite"/><circle r="7" fill="#2f6fdd" stroke="#ffffff" stroke-width="2"/></g>
</svg>

**Answer:** A call on a named logger creates a *record*. The record is
checked, handed to that logger's handlers, then bubbles up to the parent
loggers' handlers.

1. **A logger is looked up by name:** `log = logging.getLogger("app.payments")`.
   Names with dots form a tree: `app.payments` is a child of `app`, which
   is a child of the **root** logger.
2. **Level check on the logger:** `log.debug(...)` does nothing if the
   logger's effective level is higher than DEBUG. (Effective level: its own,
   or the nearest parent's that is set.)
3. **A record is created** (message, level, time, module, line...).
4. **Each handler on that logger** gets the record. A handler has its **own
   level**, so it can ignore records the logger accepted.
5. **The record propagates** to the parent logger's handlers (not the
   parent's level check). This continues up to root. Set
   `logger.propagate = False` to stop it.
6. **Each handler formats** the record with its **formatter** and writes it
   to its destination.

- **Levels:** `DEBUG` (10), `INFO` (20), `WARNING` (30), `ERROR` (40),
  `CRITICAL` (50). The default root level is WARNING, which is why plain
  `logging.info("x")` shows nothing until you configure it.
- **Handlers you will meet:** `StreamHandler` (console), `FileHandler`,
  `RotatingFileHandler` / `TimedRotatingFileHandler` (rotate by size or
  time), `QueueHandler` + `QueueListener` (hand off to a background thread
  so slow I/O does not block your code), `SysLogHandler`, `HTTPHandler`.
- **Filters** add conditions or extra fields to records.
- **Names should follow the module path:** use `logging.getLogger(__name__)`
  in every module. The tree then mirrors your code, and you can turn one
  area up or down (`"app.payments": DEBUG`).

## 3. "How do I configure logging properly?"

**Answer:** Once, at the application entry point, preferably with a
dictionary. Never inside library code.

```python
import logging.config

LOGGING = {
    "version": 1,
    "disable_existing_loggers": False,           # keep loggers created before this call
    "formatters": {
        "text": {"format": "%(asctime)s %(levelname)s %(name)s: %(message)s"},
    },
    "handlers": {
        "console": {"class": "logging.StreamHandler", "formatter": "text", "level": "INFO"},
    },
    "loggers": {
        "app": {"level": "DEBUG", "handlers": ["console"], "propagate": False},
        "urllib3": {"level": "WARNING"},          # quieten a noisy library
    },
    "root": {"level": "WARNING", "handlers": ["console"]},
}
logging.config.dictConfig(LOGGING)
```

- **`basicConfig(level=..., format=...)`** is fine for small scripts. It
  does nothing if the root logger already has handlers.
- **Libraries:** do not configure handlers. At most add
  `logging.getLogger("mylib").addHandler(logging.NullHandler())` so the
  application controls output.
- **Framework configs:** Django (`LOGGING` setting), Uvicorn and Gunicorn
  have their own settings and loggers. See
  [Settings & Deployment](../web-frameworks/django/django-settings-and-deployment.md#7-how-do-i-log-and-monitor-a-django-app).
- **In containers:** log to stdout/stderr and let the platform collect it.
  Do not manage log files and rotation inside the container. See
  [Troubleshooting Docker Containers §5](../../cloud-devops/docker/troubleshooting-and-debugging-containers.md#5-how-do-logs-work-and-how-do-they-fill-a-disk).

## 4. "What makes a good log message?"

**Answer:** One clear event, with the data needed to find the cause, and no
secrets.

```python
log = logging.getLogger(__name__)

def charge(order_id, amount):
    log.info("charging order", extra={"order_id": order_id, "amount": amount})
    try:
        gateway.charge(order_id, amount)
    except GatewayTimeout:
        log.exception("charge failed", extra={"order_id": order_id})     # includes the traceback
        raise
```

- **Use lazy formatting:** `log.debug("user %s has %d items", user, n)`
  (arguments, not an f-string). The string is built only if the message is
  actually emitted. An f-string is built every time, even when DEBUG is off.
  For genuinely expensive values, guard with `if log.isEnabledFor(logging.DEBUG):`.
- **Log events, not noise.** Avoid logging inside tight loops. Log at the
  start and end of important operations, and on every decision a person
  would need when debugging.
- **Pick the right level:**
    - `DEBUG`: detail for developers.
    - `INFO`: normal milestones ("order paid").
    - `WARNING`: unexpected but handled ("retrying").
    - `ERROR`: an operation failed.
    - `CRITICAL`: the service may be unusable.
- **`logger.exception`** only inside an `except` block. Log an error
  **once**, where you handle it, not at every layer it passes through.
- **Never log secrets or personal data** (passwords, tokens, full card
  numbers, health data). Scrub with a filter if needed.
- **`print` and logging `error` are not tests.** Do not rely on log text in
  business logic.

## 5. "How do I get structured, correlated logs?"

**Answer:** Emit each record as JSON with fields, and attach an ID that ties
all the lines for one request together.

- **Why structured:** a platform can search `order_id=42` or
  `level=ERROR` across millions of lines, instead of matching text with
  regular expressions.
- **How:** a JSON formatter (`python-json-logger`, or `structlog` for a
  richer API). Fields passed with `extra=` become JSON keys.
- **Request IDs with `contextvars`:** store the current request ID in a
  `ContextVar`, and add it in a filter so every record carries it, without
  passing it through every function. It works across threads and `asyncio`
  tasks. See [Concurrency models](../concurrency/choosing-a-concurrency-model.md).

```python
import contextvars, logging
request_id = contextvars.ContextVar("request_id", default="-")

class RequestIdFilter(logging.Filter):
    def filter(self, record):
        record.request_id = request_id.get()       # add the field to every record
        return True
```

- **Correlation across services:** pass the ID in a header and log it
  everywhere, or use OpenTelemetry trace IDs. See
  [Distributed Tracing](../../distributed-systems/distributed-tracing.md).
- **Dashboards and alerts** on log-derived metrics: see
  [Dashboards & Alerting](../../distributed-systems/dashboards-and-alerting.md).

## 6. "What are the common logging mistakes?"

- **Nothing is printed:** the root level is WARNING, or no handler is
  configured. Set the level and a handler once at startup.
- **Messages appear twice:** a logger and its parent both have a
  `StreamHandler` and `propagate=True`. Put handlers on one level only.
- **Configuring logging in a library,** or at import time in several
  modules.
- **f-strings in log calls** (wasted work), or `str(e)` instead of
  `exception()` (no traceback).
- **Blocking handlers** (network or file I/O) in a hot path. Use
  `QueueHandler`.
- **Unbounded files,** so the disk fills. Rotate, or log to stdout.
- **Testing logs:** use the `caplog` fixture to assert a message was logged.
  See [pytest in Depth](pytest-in-depth.md).
- **AI-assisted code:** assistants often sprinkle `print` or log secrets in
  debug lines. Review log statements in generated code.

## 7. Interview Questions You're Likely to Get Asked

**Design**

- "How does Python's logger hierarchy work?" — expects dotted names,
  propagation to parents, root logger (§2).
- "Logger level vs handler level?" — expects both must allow the record
  (§2).
- "How should a library log?" — expects `getLogger(__name__)`,
  `NullHandler`, no configuration (§3).

**Practice**

- "Why use `%s` arguments instead of an f-string in `log.debug`?" —
  expects lazy formatting, skipping the work when disabled (§4).
- "How do you include the traceback?" — expects `logger.exception` or
  `exc_info=True` (§4).
- "How do you add a request ID to every log line?" — expects a
  `contextvars` variable and a filter (§5).
- "My log lines appear twice. Why?" — expects duplicate handlers with
  propagation (§6).

## Code Samples

No dedicated code samples for this page. A minimal working setup:

```python
import logging, sys
logging.basicConfig(level=logging.INFO, stream=sys.stdout,
                    format="%(asctime)s %(levelname)s %(name)s: %(message)s")
log = logging.getLogger("app.payments")
log.info("order paid")        # shown
log.debug("cart %s", [1, 2])  # hidden: below INFO
```
