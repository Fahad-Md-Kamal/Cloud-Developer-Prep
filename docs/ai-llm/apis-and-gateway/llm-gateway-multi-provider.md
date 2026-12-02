---
title: "LLM Gateway & Multi-Provider Integration"
---

# LLM Gateway & Multi-Provider Integration

Putting one API layer in front of OpenAI, Anthropic, Gemini, and
others — the pattern behind "unified LLM gateway" in a job description,
and what LiteLLM actually does for you.

!!! note "Version"
    Model names in the examples reflect December 2026 and are placeholders; the
    patterns matter more than the IDs. Check each vendor's model page, and
    LiteLLM's supported-models list, before copying a model string.

## 1. "Why put a gateway layer in front of multiple LLM providers instead of calling each API directly?"

<svg viewBox="0 40 900 380" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Live view of an LLM gateway: applications send requests to one gateway that authenticates, rate limits, checks a cache, routes to a provider, and fails over to another provider when one returns an error" style="width:100%;max-width:900px;height:auto;display:block;margin:0 auto;font-family:sans-serif">
<circle cx="84.56" cy="391" r="6" fill="#d9534f" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="247.92" cy="391" r="6" fill="#2e9b5f" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="362" cy="391" r="6" fill="#e08a1e" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="500.72" cy="391" r="6" fill="#17a2b8" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="639.44" cy="391" r="6" fill="#8e44ad" stroke="#ffffff" stroke-width="1.5"/>
<path d="M480 195 L680 85" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M480 195 L680 195" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M480 195 L680 305" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M140 185 L230 185" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M75 170 L355 170 L780 85" fill="none" stroke="#d9534f" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M780 105 L600 140 L355 195 L75 195" fill="none" stroke="#2e9b5f" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M75 205 L355 205 L780 190" fill="none" stroke="#e08a1e" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M355 225 L200 225 L75 225" fill="none" stroke="#17a2b8" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M355 250 L780 300" fill="none" stroke="#8e44ad" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<rect x="10" y="150" width="130" height="70" rx="8" fill="#f0f0f0" stroke="#999"/>
<text x="75" y="180.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Your apps</text>
<text x="75" y="197.5" text-anchor="middle" font-size="11" fill="#1a1a1a">one API, one key</text>
<rect x="230" y="70" width="250" height="250" rx="8" fill="#e8f0fe" stroke="#4a6fa5"/>
<text x="355" y="156.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">LLM gateway</text>
<text x="355" y="173.5" text-anchor="middle" font-size="11" fill="#1a1a1a">1. auth + budget</text>
<text x="355" y="190.5" text-anchor="middle" font-size="11" fill="#1a1a1a">2. rate limit</text>
<text x="355" y="207.5" text-anchor="middle" font-size="11" fill="#1a1a1a">3. cache lookup</text>
<text x="355" y="224.5" text-anchor="middle" font-size="11" fill="#1a1a1a">4. route + retry</text>
<text x="355" y="241.5" text-anchor="middle" font-size="11" fill="#1a1a1a">5. log cost + latency</text>
<rect x="680" y="50" width="200" height="70" rx="8" fill="#e6f4ea" stroke="#3f8f5a"/>
<text x="780" y="80.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Provider A</text>
<text x="780" y="97.5" text-anchor="middle" font-size="11" fill="#1a1a1a">primary</text>
<rect x="680" y="160" width="200" height="70" rx="8" fill="#e6f4ea" stroke="#3f8f5a"/>
<text x="780" y="190.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Provider B</text>
<text x="780" y="207.5" text-anchor="middle" font-size="11" fill="#1a1a1a">fallback</text>
<rect x="680" y="270" width="200" height="70" rx="8" fill="#e6f4ea" stroke="#3f8f5a"/>
<text x="780" y="300.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Self-hosted model</text>
<text x="780" y="317.5" text-anchor="middle" font-size="11" fill="#1a1a1a">cheap tier</text>
<text x="94.56" y="395" text-anchor="start" font-size="11" fill="#1a1a1a">routed to the primary</text>
<text x="257.92" y="395" text-anchor="start" font-size="11" fill="#1a1a1a">response back</text>
<text x="372" y="395" text-anchor="start" font-size="11" fill="#1a1a1a">failover on error</text>
<text x="510.72" y="395" text-anchor="start" font-size="11" fill="#1a1a1a">served from cache</text>
<text x="649.44" y="395" text-anchor="start" font-size="11" fill="#1a1a1a">routed by task difficulty</text>
<rect x="227" y="67" width="256" height="256" rx="10" fill="none" stroke="#d9534f" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.6093;0.6562;0.7968;0.8437;1" dur="4.2671s" repeatCount="indefinite"/></rect>
<rect x="677" y="47" width="206" height="76" rx="10" fill="none" stroke="#d9534f" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.625;0.6719;0.8125;0.8594;1" dur="4.2671s" repeatCount="indefinite"/></rect>
<rect x="677" y="157" width="206" height="76" rx="10" fill="none" stroke="#e08a1e" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.5442;0.5649;0.627;0.6478;1" dur="9.6526s" repeatCount="indefinite"/></rect>
<rect x="677" y="267" width="206" height="76" rx="10" fill="none" stroke="#8e44ad" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.2582;0.2856;0.3681;0.3955;1" dur="7.2793s" repeatCount="indefinite"/></rect>
<g opacity="0"><animateMotion dur="8.5342s" begin="-0s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.836;1" path="M75 170 L355 170 L780 85"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0293;0.8067;0.836;1" dur="8.5342s" begin="-0s" repeatCount="indefinite"/><circle r="7" fill="#d9534f" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0117;0.3164;0.3281;1" dur="8.5342s" repeatCount="indefinite"/>chat request</text><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.3281;0.3398;0.8242;0.836;1" dur="8.5342s" repeatCount="indefinite"/>route to A</text></g>
<g opacity="0"><animateMotion dur="8.5342s" begin="-4.2671s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.836;1" path="M75 170 L355 170 L780 85"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0293;0.8067;0.836;1" dur="8.5342s" begin="-4.2671s" repeatCount="indefinite"/><circle r="7" fill="#d9534f" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="8.5447s" begin="-0.7s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.8362;1" path="M780 105 L600 140 L355 195 L75 195"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0293;0.8069;0.8362;1" dur="8.5447s" begin="-0.7s" repeatCount="indefinite"/><circle r="7" fill="#2e9b5f" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0.7s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0117;0.8245;0.8362;1" dur="8.5447s" repeatCount="indefinite"/>response</text><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0.7s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.8362;0.8362;0.8362;0.8362;1" dur="8.5447s" repeatCount="indefinite"/></text></g>
<g opacity="0"><animateMotion dur="8.5447s" begin="-4.9723s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.8362;1" path="M780 105 L600 140 L355 195 L75 195"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0293;0.8069;0.8362;1" dur="8.5447s" begin="-4.9723s" repeatCount="indefinite"/><circle r="7" fill="#2e9b5f" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="9.6526s" begin="-1.6s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.7306;1" path="M75 205 L355 205 L780 190"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0259;0.7047;0.7306;1" dur="9.6526s" begin="-1.6s" repeatCount="indefinite"/><circle r="7" fill="#e08a1e" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-1.6s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0104;0.2797;0.2901;1" dur="9.6526s" repeatCount="indefinite"/>request</text><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-1.6s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.2901;0.3004;0.7203;0.7306;1" dur="9.6526s" repeatCount="indefinite"/>A returned 429: fail over to B</text></g>
<g opacity="0"><animateMotion dur="3s" begin="-0.3s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.6667;1" path="M355 225 L200 225 L75 225"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0533;0.6133;0.6667;1" dur="3s" begin="-0.3s" repeatCount="indefinite"/><circle r="7" fill="#17a2b8" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0.3s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0333;0.6333;0.6667;1" dur="3s" repeatCount="indefinite"/>cache hit: no model call</text></g>
<g opacity="0"><animateMotion dur="3s" begin="-1.8s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.6667;1" path="M355 225 L200 225 L75 225"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0533;0.6133;0.6667;1" dur="3s" begin="-1.8s" repeatCount="indefinite"/><circle r="7" fill="#17a2b8" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="7.2793s" begin="-2.2s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.5879;1" path="M355 250 L780 300"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0343;0.5535;0.5879;1" dur="7.2793s" begin="-2.2s" repeatCount="indefinite"/><circle r="7" fill="#8e44ad" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-2.2s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0137;0.5741;0.5879;1" dur="7.2793s" repeatCount="indefinite"/>simple task: cheap model</text></g>
</svg>

```python
# Without a gateway -- every call site knows about every provider's SDK
if provider == "openai":
    response = openai.responses.create(model="gpt-6.2-sol", input=messages)
elif provider == "anthropic":
    response = anthropic.messages.create(model="claude-sonnet-5-5", max_tokens=1024, messages=messages)
elif provider == "gemini":
    response = genai.models.generate_content(model="gemini-4-neon", contents=messages)
```

**Answer:** Without a gateway, every call site in the codebase needs to
know each provider's SDK, request shape, and response shape — a
provider outage, price change, or model deprecation means hunting down
every call site. A gateway centralizes provider selection, credential
management, and response normalization behind one interface, so
switching or adding a provider is a config change, not a code change
scattered across the app. The request shapes really do differ: OpenAI's
current API is the Responses API (`input`), Anthropic's Messages API
requires `max_tokens`, and each vendor has its own way to set reasoning
effort, structured output and caching.

**Where this maps to the platform's requirements:** "unified API layer,"
"authentication and API key lifecycle," and "evaluate new model
releases" are all naturally gateway-layer responsibilities, not
per-caller responsibilities.

## 2. "How does LiteLLM let you swap providers without changing application code?"

```python
from litellm import completion

# Same call shape regardless of which provider actually serves it --
# LiteLLM translates to each provider's native API internally.
response = completion(
    model="gpt-6.2-sol",  # or "anthropic/claude-sonnet-5-5", "gemini/gemini-4-neon", ...
    messages=[{"role": "user", "content": "Summarize this document"}],
)
```

**Answer:** LiteLLM implements the OpenAI SDK's call shape as a
universal interface and translates it to whichever provider's native
API the `model` string points at — the calling code stays identical
whether it's actually hitting OpenAI, Anthropic, Gemini, or a
self-hosted model (a self-hosted server such as vLLM also speaks the
OpenAI-style API, see
[Inference Serving & KV Cache](../models-and-deployment/inference-serving-and-kv-cache.md)). Swapping providers, or falling back to a second
provider on failure, becomes a config/routing change instead of a
rewrite.

**Likely follow-up — "what does this NOT solve for you?"** Provider
responses still differ in subtle ways LiteLLM can't fully paper over —
token counting conventions, function-calling schema quirks, content
policy differences, and newer vendor-specific features: reasoning
controls (`reasoning.effort`, Anthropic `output_config.effort`, Gemini
`thinking_level`), Anthropic `cache_control` for prompt caching, and
server-side tools often need provider-specific parameters, and a new model
may not be in the library's catalog until its next release. See
[Tool Calling & Structured Outputs](../prompting-and-context/tool-calling-and-structured-outputs.md)
for the tool-schema differences. Test against the actual provider you're routing to,
not just against the unified interface.

## 3. "How do you handle a provider outage or rate limit gracefully in a multi-provider setup?"

```python
from litellm import completion
from litellm.exceptions import RateLimitError, ServiceUnavailableError

def completion_with_fallback(messages, primary="gpt-6.2-sol", fallback="anthropic/claude-sonnet-5-5"):
    try:
        return completion(model=primary, messages=messages, timeout=10)
    except (RateLimitError, ServiceUnavailableError):
        return completion(model=fallback, messages=messages, timeout=10)
```

**Answer:** Explicit fallback chains (try provider A, fall back to
provider B on a rate limit or 5xx) rather than letting a provider
outage become a user-facing outage. LiteLLM supports this natively via
a router with a configured fallback list, but the underlying pattern —
timeout + typed exception handling + a secondary provider — is the
part worth understanding independent of the library. Two
cautions: a fallback model needs its own prompt tests (prompts tuned for
one model can behave differently on another), and sampling parameters
such as `temperature` are rejected by some current models (for example
current Anthropic models), so a shared parameter set can fail on one
side. For hosted multi-vendor access, managed gateways from cloud
providers exist too; check their model lists.

| Pros | Cons / Trade-offs |
|---|---|
| One interface, one place to add auth/logging/retries for every provider | Another moving piece in the request path — a gateway bug affects every provider |
| Swapping or A/B testing providers is a config change | Abstraction can hide provider-specific capabilities (a feature one provider has and others don't) |
| Centralizes cost tracking and rate-limit handling across providers | Adds latency (however small) versus calling a provider directly |

## 4. "Beyond failing over on error, how do you load-balance across multiple providers or deployments during normal operation?"

```python
from dataclasses import dataclass

@dataclass
class ProviderMetrics:
    success_rate: float
    average_latency: float
    cost_per_token: float

def select_provider(providers: list[str], metrics: dict[str, ProviderMetrics],
                     strategy: str) -> str:
    if strategy == "lowest_cost":
        return min(providers, key=lambda p: metrics[p].cost_per_token)
    if strategy == "lowest_latency":
        return min(providers, key=lambda p: metrics[p].average_latency)
    if strategy == "highest_success_rate":
        return max(providers, key=lambda p: metrics[p].success_rate)
    raise ValueError(f"unknown strategy: {strategy}")
```

**Answer:** Failover is reactive — it only kicks in once a provider is
already failing. Load balancing is proactive: route *every* request
based on live metrics (rolling success rate, average latency,
cost-per-token) rather than sending everything to one primary until it
breaks. Common strategies are weighted-random (traffic split
proportional to a target ratio, e.g. for cost control), lowest-latency
(route to whichever provider is currently fastest), and
highest-success-rate (route away from a provider that's degrading
before it fully fails). A hybrid weighted score combining cost +
latency + success rate is what production routers actually use, rather
than picking a single dimension — pure lowest-cost routing will happily
send traffic to a provider that's slow or flaky, if it's cheap.

**Likely follow-up — "how do you avoid oscillating between providers
when metrics are noisy?"** Use a rolling window (last N requests or
last T minutes) rather than instantaneous values, and require a
metric to cross a threshold by a meaningful margin — not just be
momentarily lower — before shifting significant traffic, otherwise the
router thrashes on normal variance.

## 5. "How would you A/B test two models or providers against each other in production?"

```python
from dataclasses import dataclass

@dataclass
class ExperimentConfig:
    name: str
    traffic_split: dict[str, float]  # e.g. {"gpt-6.2-sol": 0.5, "claude-sonnet-5-5": 0.5}
    minimum_sample_size: int

def assign_variant(config: ExperimentConfig, rng) -> str:
    roll = rng.random()
    cumulative = 0.0
    for provider, share in config.traffic_split.items():
        cumulative += share
        if roll <= cumulative:
            return provider
    return next(iter(config.traffic_split))  # fallback for float rounding
```

**Answer:** Split live traffic between variants by a configured
percentage, record per-variant metrics (latency, cost, success rate,
and — the part that's LLM-specific — some proxy for output quality:
user thumbs-up/down, a downstream task success signal, or an
LLM-as-judge score), and don't call a winner until you've hit a minimum
sample size and a real statistical significance test, not just "variant
B's average looked better this afternoon." A multi-armed bandit
(shifting traffic toward the better-performing variant *during* the
experiment instead of waiting for a fixed-duration test to end) trades
some statistical cleanliness for faster convergence and less traffic
wasted on a clearly-losing variant — reasonable for cost-sensitive
experiments, less rigorous for a decision that needs to hold up to
scrutiny.

| Pros | Cons / Trade-offs |
|---|---|
| Data-driven model/provider selection instead of anecdote-driven | Needs real traffic volume to reach significance — slow for low-traffic features |
| Bandit approach limits cost/quality exposure to the losing variant | Bandit's faster convergence trades off some statistical rigor |
| Catches provider-specific quality differences a benchmark might miss | Output-quality metrics for LLMs are inherently harder to define than latency/cost |

## 6. "Beyond routing by provider health or cost, how do you cut spend on queries that don't need your best model?"

```python
async def generate(query: str, complexity: str = "auto"):
    if complexity == "auto":
        # Cheap model classifies the query cheaply before the real call
        complexity = await cheap_model.classify_complexity(query)

    model = "claude-haiku-5-5" if complexity == "simple" else "claude-sonnet-5-5"
    return await llm.generate(query, model=model)
```

**Answer:**

- Not every request needs the most capable (and most expensive) model
  — route by **query complexity**, not just by provider health/cost.
- A cheap, fast model can act as a triage step: classify whether a
  query is simple enough for a cheap model or genuinely needs the
  expensive one, before the real generation call happens.
- This is a distinct dimension from the provider-level load balancing
  in question 4 — that routes *between providers* for the same
  request; this routes *between model tiers* based on what the
  request actually needs.

- At the time of writing, the price gap between a small and a mid-tier
  model is roughly 20x per token, so a good split pays off quickly.
- A newer alternative to a separate router is a single model with a low
  reasoning-effort setting for easy queries (see
  [Reasoning Models](../fundamentals/reasoning-models.md)); measure that
  first, since it keeps one model and one cache.

**Likely follow-up — "what's the risk of getting the triage step wrong?"**

- A misclassified complex query routed to the cheap model produces a
  worse answer than the user would have gotten otherwise — the triage
  step itself needs monitoring (sampling misclassified cases, not
  just trusting it silently).
- The triage call itself has a cost and adds latency — worth it only
  when the cheap/expensive split is skewed enough (most traffic is
  genuinely simple) that the savings outweigh the extra call.

## 7. Interview Questions You're Likely to Get Asked

**Gateway basics**

- "Why put a gateway in front of LLM providers?" — expects one place for auth, routing, logging and cost tracking, so a provider change is config, not a rewrite ([§1](#1-why-put-a-gateway-layer-in-front-of-multiple-llm-providers-instead-of-calling-each-api-directly)).
- "What does LiteLLM do, and what doesn't it solve?" — expects it translates one call shape to many providers, but vendor-specific features and behavior still differ ([§2](#2-how-does-litellm-let-you-swap-providers-without-changing-application-code)).

**Reliability and routing**

- "How do you survive a provider outage?" — expects timeouts, typed error handling and a fallback chain to a second provider, tested with that model's own prompts ([§3](#3-how-do-you-handle-a-provider-outage-or-rate-limit-gracefully-in-a-multi-provider-setup)).
- "Failover vs load balancing?" — expects failover is reactive, balancing routes every request by live cost, latency and success rate, with a rolling window to avoid flapping ([§4](#4-beyond-failing-over-on-error-how-do-you-load-balance-across-multiple-providers-or-deployments-during-normal-operation)).
- "How do you stop a router from oscillating?" — expects rolling windows and a margin before shifting traffic ([§4](#4-beyond-failing-over-on-error-how-do-you-load-balance-across-multiple-providers-or-deployments-during-normal-operation)).

**Cost and experiments**

- "How would you A/B test two models in production?" — expects traffic split, a quality signal (user feedback, task success or an LLM judge), and a minimum sample size ([§5](#5-how-would-you-ab-test-two-models-or-providers-against-each-other-in-production)).
- "How do you cut spend on easy queries?" — expects a cheap model or a low reasoning effort for simple requests, with the triage step monitored for misroutes ([§6](#6-beyond-routing-by-provider-health-or-cost-how-do-you-cut-spend-on-queries-that-dont-need-your-best-model)).
- "What is the risk of routing by complexity?" — expects misclassified hard queries get worse answers, and the triage call adds cost and latency ([§6](#6-beyond-routing-by-provider-health-or-cost-how-do-you-cut-spend-on-queries-that-dont-need-your-best-model)).

---

## Code Samples

- `code_samples/chapter-21/multi_provider_llm_client.py` — provider
  abstraction, failover, rate limiting, async connection pooling across
  providers
- `code_samples/chapter-21/ab_testing_framework.py` — traffic-split
  experiment management, multi-armed bandit routing, statistical
  significance testing
