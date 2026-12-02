---
title: "Production LLM Clients"
---

# Production LLM Clients

What a production-grade LLM client needs beyond one API call: an async
architecture, rate limiting of your own outgoing traffic, error handling and
retries, monitoring cost and performance, and security and compliance
monitoring. Builds on [LLM APIs & Providers](llm-apis-and-providers.md). For tracing,
metrics and safety checks in more depth, see
[LLM Observability & Guardrails](../evaluation-and-operations/llm-observability-and-guardrails.md).

!!! note "Version"
    Retry defaults and rate-limit behavior reflect vendor SDKs in December 2026.
    Limits and error codes differ per vendor and per account tier, so check each
    vendor's rate-limit and error documentation.

## 1. "Design an async client for calling an LLM API under load — what does it need beyond `await client.chat.completions.create(...)`?"

```python
import asyncio
import aiohttp

class AsyncLLMClient:
    def __init__(self, max_concurrent_requests: int = 100, timeout_s: float = 30):
        self._semaphore = asyncio.Semaphore(max_concurrent_requests)
        self._session: aiohttp.ClientSession | None = None
        self._timeout = aiohttp.ClientTimeout(total=timeout_s)

    async def __aenter__(self):
        self._session = aiohttp.ClientSession(timeout=self._timeout)
        return self

    async def __aexit__(self, *exc):
        await self._session.close()

    async def generate(self, prompt: str, model: str) -> str:
        async with self._semaphore:  # bound concurrency, don't overrun the provider
            return await self._request(prompt, model)  # your HTTP call to the provider
```

**Answer:** A bare per-call `await` doesn't bound concurrency — fan out
1,000 requests with `asyncio.gather` and you'll fire 1,000 simultaneous
connections at the provider and get rate-limited immediately. A
production client needs: a semaphore (or similar) capping in-flight
requests to a sane number; one shared, reused `aiohttp`/`httpx` session
for connection pooling instead of opening a new TCP+TLS connection per
call; explicit per-request timeouts (LLM calls can hang far longer than
a typical REST call under provider-side load); and a way to fail fast
via a circuit breaker when the provider is clearly down, instead of
queuing requests behind a dead endpoint.

**Likely follow-up — "how is this different from just using the
provider SDK's built-in async client?"** The SDK's async client handles
the HTTP mechanics (the official OpenAI and Anthropic SDKs also retry
connection errors, 408, 409, 429 and 5xx responses by default, with
exponential backoff and a small retry count that you can change), but concurrency bounding, cross-provider connection
pooling, and application-level circuit breaking are still the caller's
responsibility — the SDK doesn't know your target throughput or your
fallback provider.

## 2. "How do you rate-limit your own outgoing requests to a provider, instead of just reacting to 429s?"

```python
import time
from collections import deque
from asyncio import Lock

class SlidingWindowLimiter:
    def __init__(self, max_requests_per_minute: int):
        self._limit = max_requests_per_minute
        self._request_times: deque[float] = deque()
        self._lock = Lock()

    async def acquire(self) -> bool:
        async with self._lock:
            now = time.monotonic()  # monotonic clock: immune to system clock changes
            while self._request_times and now - self._request_times[0] > 60:
                self._request_times.popleft()
            if len(self._request_times) < self._limit:
                self._request_times.append(now)
                return True
            return False
```

**Answer:** Waiting for a 429 and then backing off means you've already
wasted a request and eaten a latency hit for the caller behind it. A
client-side limiter (sliding window or token bucket, sized to the
provider's published per-minute/per-day limits) throttles *before* the
request goes out, so the app degrades predictably — queue or reject
early — rather than discovering the limit reactively. Read the limits
from the provider's response headers where it sends them (for example
a `retry-after` header on a 429) instead of guessing, and remember that
limits are usually counted in both requests *and* tokens per minute, so
a few huge prompts can trip the token limit while the request count
looks fine. This is separate
from the routing/failover logic in a multi-provider gateway (see the
gateway page): this is per-provider, client-side throttling to avoid
tripping the limit in the first place, one layer below "which provider
do I fall back to when I do get rate-limited." `config/rate_limits.json`
in the code samples is a worked example of per-provider limits (global,
per-provider requests/min, tokens/min) externalized as config rather
than hardcoded constants.

## 3. "Walk through error handling and retry strategy for an LLM API call — what's different from a typical REST API retry?"

```python
import random
from enum import Enum

class LLMErrorType(Enum):
    RATE_LIMIT = "rate_limit"
    TIMEOUT = "timeout"
    MODEL_OVERLOAD = "model_overload"
    CONTENT_FILTER = "content_filter"     # not retryable
    AUTHENTICATION = "authentication"      # not retryable

MAX_RETRIES = {
    LLMErrorType.RATE_LIMIT: 5,
    LLMErrorType.TIMEOUT: 3,
    LLMErrorType.MODEL_OVERLOAD: 4,
    LLMErrorType.CONTENT_FILTER: 0,
    LLMErrorType.AUTHENTICATION: 0,
}

def backoff_delay(attempt: int, error_type: LLMErrorType) -> float:
    base = 2 ** attempt
    jitter = random.uniform(0.5, 1.5)
    return base * jitter * (2 if error_type == LLMErrorType.RATE_LIMIT else 1)
```

**Answer:** The key difference from a generic REST retry is
*classification* — an LLM API's failure modes aren't uniformly
retryable. A `429` or a transient `503` (model overload) should retry
with exponential backoff and jitter; a content-filter rejection or an
auth failure retrying won't ever succeed and just burns time and
quota — those should fail fast and surface to the caller. Rate limits
specifically warrant a longer backoff than a generic timeout, since
hammering a rate-limited endpoint with fast retries makes the underlying
throttling worse. When the provider sends a `retry-after` header, honor it before
your own backoff schedule. Streaming adds one more case: an error can
arrive *mid-stream*, after some text was already shown, so decide
whether to retry from scratch or resume. Also check the finish reason
(`stop_reason` on Anthropic, `finish_reason` on OpenAI-style APIs): a
response cut off by the output limit, or a safety refusal, is not an
error status but still needs handling, and retrying it unchanged
returns the same result. Wrap the whole thing in a circuit breaker so a
provider that's clearly down (multiple consecutive failures) stops
receiving new requests for a cooldown window instead of every in-flight
request individually working through its own retry budget against a
dead endpoint.

| Pros | Cons / Trade-offs |
|---|---|
| Error-type-specific retry avoids wasting attempts on unretryable failures | Requires knowing each provider's actual error taxonomy — not one-size-fits-all |
| Jittered exponential backoff avoids thundering-herd retries | Adds latency for the caller on the retried path — needs a sane overall timeout budget |
| Circuit breaker stops cascading load onto an already-struggling provider | Another piece of state to monitor — a stuck-open breaker silently kills traffic |

## 4. "What do you track in production to catch cost or performance problems before they page someone?"

```python
from dataclasses import dataclass
from datetime import datetime

@dataclass
class LLMRequestMetrics:
    timestamp: datetime
    provider: str
    model: str
    input_tokens: int
    output_tokens: int
    latency_ms: float
    cost_dollars: float
    success: bool
    application: str
```

**Answer:** Per-request metrics (provider, model, token counts,
latency, cost, success, and an application/team label for attribution)
feeding real-time aggregation, not just periodic batch reports. The
dimensions that actually catch problems early: cost by
provider/model/application (a single misconfigured caller can spike
spend fast), latency percentiles rather than averages (P95/P99 catch
degradation an average hides), and success-rate trend per provider (a
slow decline is a leading indicator of a provider having a bad day,
before it becomes an outage). Log the token counts the API returns in
each response (`usage` fields, including cached and reasoning tokens)
rather than estimating them. Pair this with budget alerts (threshold
on projected monthly spend, not just current spend) and anomaly
detection on the request-volume/cost time series — a sudden 10x spike
is usually a bug (an unbounded retry loop, a runaway batch job), not
organic growth. `cost_optimization_system.py` and
`fastapi_llm_server.py` show this wired into an actual service: the
FastAPI layer emits the metrics, the cost system aggregates and flags
downgrade/caching opportunities from them.

## 5. "What security and compliance monitoring is specific to LLM APIs, as opposed to a typical API?"

```python
import re

PII_PATTERNS = {
    "ssn": r"\b\d{3}-\d{2}-\d{4}\b",
    "email": r"\b[\w.-]+@[\w.-]+\.\w+\b",
}

def scan_prompt_for_pii(prompt: str) -> list[str]:
    return [pii_type for pii_type, pattern in PII_PATTERNS.items()
            if re.search(pattern, prompt)]
```

**Answer:** A typical API's security monitoring is about who can call
it; an LLM API adds monitoring of *what's inside the payload itself* on
both sides — the prompt going out to a third-party provider, and the
completion coming back. On the outbound side: scanning prompts for PII
before they leave the network boundary (a name, SSN, or medical detail
pasted into a prompt by an end user shouldn't silently go to an external
provider without a policy decision about that), with redaction or
blocking depending on data classification. On the inbound side:
scoring responses for safety/policy violations before they reach a user
or get logged verbatim. Both need an audit trail — which requests
touched PII, what was redacted, whether a response tripped a safety
check — because compliance frameworks (GDPR, HIPAA, SOC 2) require
demonstrating this happened, not just that the capability exists.
`security_monitoring.py` implements PII detection/redaction, response
safety scoring, and audit logging together; the test suite in
`tests/test_comprehensive_llm_system.py` includes security/auth test
cases for this layer.

| Pros | Cons / Trade-offs |
|---|---|
| Catches PII leakage to third-party providers before it happens, not after an incident | Regex/pattern-based PII detection has real false-negative and false-positive rates |
| Audit trail satisfies compliance evidence requirements (GDPR/HIPAA/SOC 2) | Scanning every prompt/response adds latency to the request path |
| Response safety scoring catches provider-side quality/safety regressions | Needs tuning per data-sensitivity level — over-redaction breaks legitimate use cases |

## 6. Interview Questions You're Likely to Get Asked

**Concurrency and rate limits**

- "How do you call an LLM API 10,000 times without being throttled?" — expects a semaphore for concurrency, a client-side limiter sized to requests and tokens per minute, and a batch API for non-urgent work ([§1](#1-design-an-async-client-for-calling-an-llm-api-under-load-what-does-it-need-beyond-await-clientchatcompletionscreate), [§2](#2-how-do-you-rate-limit-your-own-outgoing-requests-to-a-provider-instead-of-just-reacting-to-429s)).
- "Why share one HTTP session?" — expects connection pooling, so no new TCP and TLS handshake per call ([§1](#1-design-an-async-client-for-calling-an-llm-api-under-load-what-does-it-need-beyond-await-clientchatcompletionscreate)).
- "Why throttle yourself instead of reacting to 429s?" — expects wasted requests and added latency, so degrade predictably before the limit ([§2](#2-how-do-you-rate-limit-your-own-outgoing-requests-to-a-provider-instead-of-just-reacting-to-429s)).

**Errors and retries**

- "Which LLM errors do you retry?" — expects 429 and transient 5xx or timeouts with jittered exponential backoff; never auth or content-policy errors ([§3](#3-walk-through-error-handling-and-retry-strategy-for-an-llm-api-call-whats-different-from-a-typical-rest-api-retry)).
- "What is a circuit breaker for?" — expects stopping traffic to a provider that is clearly down, for a cooldown window ([§3](#3-walk-through-error-handling-and-retry-strategy-for-an-llm-api-call-whats-different-from-a-typical-rest-api-retry)).
- "A response ends with `max_tokens` or a refusal. Is that an error?" — expects no: HTTP succeeded, so check the stop reason and handle it ([§3](#3-walk-through-error-handling-and-retry-strategy-for-an-llm-api-call-whats-different-from-a-typical-rest-api-retry)).

**Monitoring and security**

- "What do you monitor for an LLM service?" — expects cost, tokens, latency percentiles and success rate per provider, model and application, with budget alerts ([§4](#4-what-do-you-track-in-production-to-catch-cost-or-performance-problems-before-they-page-someone)).
- "What is different about securing an LLM API?" — expects checking the payload both ways: PII before it leaves, safety of what comes back, with an audit trail ([§5](#5-what-security-and-compliance-monitoring-is-specific-to-llm-apis-as-opposed-to-a-typical-api)).

---

## Code Samples

- `code_samples/chapter-21/security_monitoring.py` — PII detection and
  redaction, response safety scoring, audit logging
- `code_samples/chapter-21/fastapi_llm_server.py` — production FastAPI
  server: auth/rate-limiting middleware, multi-provider request
  handling, streaming responses
- `code_samples/chapter-21/production_integration_example.py` — all of
  the above (client, cost tracking, caching, security, A/B testing)
  wired together into one service
- `code_samples/chapter-21/tests/test_comprehensive_llm_system.py` —
  unit/integration/performance/security test patterns for this layer
- `code_samples/chapter-21/config/rate_limits.json` — global and
  per-provider rate limit config (requests/min, tokens/min, concurrency)
