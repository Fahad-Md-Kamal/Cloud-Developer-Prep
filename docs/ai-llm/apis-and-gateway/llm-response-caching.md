---
title: "LLM Response Caching: Semantic & Hybrid Caching"
---

# LLM Response Caching: Semantic & Hybrid Caching

Why exact-match caching mostly fails for LLM traffic, and the semantic/
hybrid caching patterns that actually work — plus what "hybrid caching"
means in this context. For a concrete named product implementing this
pattern, see [LangCache](../agents/langchain-ecosystem.md#4-langcache-the-named-product-behind-semantic-caching-for-llms).

!!! note "Version"
    This page covers *response* caching (you store the answer). Vendor
    *prompt* caching, a separate feature, is described in section 5. Cache
    prices, minimum sizes and lifetimes are from December 2026; check each
    vendor's prompt-caching and pricing pages.

## 1. "Why doesn't a normal Redis key-value cache work well for caching LLM responses?"

```python
# Exact-match caching -- misses constantly for LLM traffic
cache_key = hashlib.sha256(prompt.encode()).hexdigest()
cached = redis_client.get(cache_key)
```

**Answer:** Exact-match caching only hits when the *literal string* of
a new prompt matches a previously-cached one, byte for byte. LLM inputs
are natural language — "summarize this email" and "please summarize
this email for me" express the same intent but hash to completely
different keys, so the cache hit rate on real traffic is far lower than
the actual amount of redundant, cacheable intent flowing through the
system.

## 2. "Explain semantic caching — how is it different from exact-match caching?"

<svg viewBox="0 60 900 340" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Live view of LLM response caching: an exact-match cache answers repeated prompts, a semantic cache answers similar prompts, and only a true miss reaches the model, whose answer is then stored" style="width:100%;max-width:900px;height:auto;display:block;margin:0 auto;font-family:sans-serif">
<circle cx="107.72" cy="356" r="6" fill="#2e9b5f" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="289.56" cy="356" r="6" fill="#17a2b8" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="440.6" cy="356" r="6" fill="#e08a1e" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="603.96" cy="356" r="6" fill="#2f6fdd" stroke="#ffffff" stroke-width="1.5"/>
<path d="M130 175 L180 175" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M330 175 L380 175" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M550 175 L640 175" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M70 160 L255 160 L255 100 L70 100 L70 140" fill="none" stroke="#2e9b5f" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M70 185 L255 185 L465 185 L465 250 L70 250 L70 210" fill="none" stroke="#17a2b8" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M70 175 L255 175 L465 175 L715 175" fill="none" stroke="#e08a1e" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M715 215 L715 300 L465 300 L255 300 L70 300 L70 210" fill="none" stroke="#2f6fdd" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<rect x="10" y="140" width="120" height="70" rx="8" fill="#f0f0f0" stroke="#999"/>
<text x="70" y="179" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Your app</text>
<rect x="180" y="140" width="150" height="70" rx="8" fill="#fff4e0" stroke="#b9822f"/>
<text x="255" y="170.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Exact cache</text>
<text x="255" y="187.5" text-anchor="middle" font-size="11" fill="#1a1a1a">hash of the prompt</text>
<rect x="380" y="140" width="170" height="70" rx="8" fill="#e8f0fe" stroke="#4a6fa5"/>
<text x="465" y="170.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Semantic cache</text>
<text x="465" y="187.5" text-anchor="middle" font-size="11" fill="#1a1a1a">embed + similarity</text>
<rect x="640" y="140" width="150" height="70" rx="8" fill="#fdecea" stroke="#d9534f"/>
<text x="715" y="170.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">LLM provider</text>
<text x="715" y="187.5" text-anchor="middle" font-size="11" fill="#1a1a1a">$$$ and seconds</text>
<text x="117.72" y="360" text-anchor="start" font-size="11" fill="#1a1a1a">exact hit: free, instant</text>
<text x="299.56" y="360" text-anchor="start" font-size="11" fill="#1a1a1a">semantic hit: cheap</text>
<text x="450.6" y="360" text-anchor="start" font-size="11" fill="#1a1a1a">miss: full model call</text>
<text x="613.96" y="360" text-anchor="start" font-size="11" fill="#1a1a1a">answer stored for next time</text>
<rect x="177" y="137" width="156" height="76" rx="10" fill="none" stroke="#2e9b5f" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.5789;0.6491;0.8596;0.9298;1" dur="2.85s" repeatCount="indefinite"/></rect>
<rect x="377" y="137" width="176" height="76" rx="10" fill="none" stroke="#17a2b8" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.5894;0.628;0.744;0.7826;1" dur="5.175s" repeatCount="indefinite"/></rect>
<rect x="637" y="137" width="156" height="76" rx="10" fill="none" stroke="#e08a1e" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.1801;0.2298;0.3789;0.4286;1" dur="4.025s" repeatCount="indefinite"/></rect>
<g opacity="0"><animateMotion dur="5.7s" begin="-0s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.8246;1" path="M70 160 L255 160 L255 100 L70 100 L70 140"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0439;0.7807;0.8246;1" dur="5.7s" begin="-0s" repeatCount="indefinite"/><circle r="7" fill="#2e9b5f" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0175;0.307;0.3246;1" dur="5.7s" repeatCount="indefinite"/>same prompt again</text><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.3246;0.3421;0.807;0.8246;1" dur="5.7s" repeatCount="indefinite"/>exact hit</text></g>
<g opacity="0"><animateMotion dur="5.7s" begin="-2.85s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.8246;1" path="M70 160 L255 160 L255 100 L70 100 L70 140"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0439;0.7807;0.8246;1" dur="5.7s" begin="-2.85s" repeatCount="indefinite"/><circle r="7" fill="#2e9b5f" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="10.35s" begin="-0.7s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.8647;1" path="M70 185 L255 185 L465 185 L465 250 L70 250 L70 210"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0242;0.8406;0.8647;1" dur="10.35s" begin="-0.7s" repeatCount="indefinite"/><circle r="7" fill="#17a2b8" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0.7s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0097;0.372;0.3816;1" dur="10.35s" repeatCount="indefinite"/>'refund policy?' vs 'how do refunds work?'</text><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0.7s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.3816;0.3913;0.8551;0.8647;1" dur="10.35s" repeatCount="indefinite"/>similar enough: semantic hit</text></g>
<g opacity="0"><animateMotion dur="10.35s" begin="-5.875s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.8647;1" path="M70 185 L255 185 L465 185 L465 250 L70 250 L70 210"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0242;0.8406;0.8647;1" dur="10.35s" begin="-5.875s" repeatCount="indefinite"/><circle r="7" fill="#17a2b8" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="8.05s" begin="-1.5s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.8012;1" path="M70 175 L255 175 L465 175 L715 175"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0311;0.7702;0.8012;1" dur="8.05s" begin="-1.5s" repeatCount="indefinite"/><circle r="7" fill="#e08a1e" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-1.5s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0124;0.4783;0.4907;1" dur="8.05s" repeatCount="indefinite"/>new question</text><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-1.5s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.4907;0.5031;0.7888;0.8012;1" dur="8.05s" repeatCount="indefinite"/>miss: call the model</text></g>
<g opacity="0"><animateMotion dur="8.05s" begin="-5.525s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.8012;1" path="M70 175 L255 175 L465 175 L715 175"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0311;0.7702;0.8012;1" dur="8.05s" begin="-5.525s" repeatCount="indefinite"/><circle r="7" fill="#e08a1e" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="9.8s" begin="-2.4s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.8367;1" path="M715 215 L715 300 L465 300 L255 300 L70 300 L70 210"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0255;0.8112;0.8367;1" dur="9.8s" begin="-2.4s" repeatCount="indefinite"/><circle r="7" fill="#2f6fdd" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-2.4s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0102;0.0765;0.0867;1" dur="9.8s" repeatCount="indefinite"/>answer</text><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-2.4s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.0867;0.0969;0.7347;0.7449;1" dur="9.8s" repeatCount="indefinite"/>store in both caches</text><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-2.4s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.7449;0.7551;0.8265;0.8367;1" dur="9.8s" repeatCount="indefinite"/>answer to app</text></g>
<g opacity="0"><animateMotion dur="9.8s" begin="-7.3s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.8367;1" path="M715 215 L715 300 L465 300 L255 300 L70 300 L70 210"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0255;0.8112;0.8367;1" dur="9.8s" begin="-7.3s" repeatCount="indefinite"/><circle r="7" fill="#2f6fdd" stroke="#ffffff" stroke-width="2"/></g>
</svg>

```python
def semantic_cache_lookup(prompt: str, threshold: float = 0.92):
    query_embedding = embed(prompt)
    candidates = vector_store.search(query_embedding, top_k=1)
    if candidates and candidates[0].score >= threshold:
        return candidates[0].cached_response  # cache hit -- similar enough
    return None  # cache miss -- call the LLM, then store this prompt+response
```

**Answer:** Instead of hashing the literal prompt, semantic caching
embeds it and searches for a *previously cached prompt with a similar
enough embedding* (cosine similarity above a threshold) — "summarize
this email" and "please summarize this email for me" land close enough
in embedding space to hit the same cache entry, even though their exact
text differs.

**Likely follow-up — "what's the risk of setting the similarity
threshold too low?"** A false cache hit — returning a cached response
for a prompt that's *similar* but not actually asking the same thing,
which silently returns a wrong answer instead of a fresh one. The
threshold is a real precision/recall trade-off, not a free efficiency
win — tune it against real traffic, and consider excluding
high-stakes/factual queries from semantic caching entirely if a stale
or mismatched answer would be costly.

## 3. "What's 'hybrid caching' in this context?"

**Answer:** Layering exact-match caching (fast, free of false positives,
catches genuinely repeated queries) with semantic caching (catches
paraphrased/similar queries the exact-match layer would miss) — check
exact-match first since it's cheaper and has no risk of a wrong
semantic match, then fall back to semantic search only on an exact-match
miss. This gets the speed and safety of exact matching for literal
repeats, plus the higher hit rate of semantic matching for the much
larger volume of paraphrased-but-equivalent traffic.

```python
def hybrid_cache_lookup(prompt: str):
    exact_hit = redis_client.get(exact_key(prompt))
    if exact_hit:
        return exact_hit  # cheap, zero false-positive risk

    return semantic_cache_lookup(prompt)  # broader net, tunable risk
```

**Likely follow-up — "how do you invalidate a semantic cache when the
underlying data changes?"** Harder than exact-match invalidation, since
there's no single key to delete — common approaches are a short TTL on
cache entries (accept some staleness, bounded), or tagging cached
entries with the data version/source they depended on and invalidating
by tag when that source changes, rather than trying to invalidate by
prompt content.

| Pros | Cons / Trade-offs |
|---|---|
| Meaningfully higher hit rate than exact-match alone on natural-language traffic | Semantic matches can be wrong — a similarity threshold is a tuned trade-off, not a guarantee |
| Cuts LLM API cost and latency for genuinely repeated intent | Adds an embedding call + vector search to the cache-lookup path itself |
| Hybrid approach keeps exact-match's safety for literal repeats | Invalidation is harder than a simple key delete — needs a TTL or tagging strategy |

## 4. "Is every LLM response worth caching, and how do you pick a TTL?"

```python
def cache_ttl_seconds(request_cost: float, content_volatility: str) -> int:
    # Expensive requests earn a longer TTL -- a cache miss on them is costly.
    # Volatile content (news, prices, anything time-sensitive) earns a
    # shorter one regardless of cost, since a stale answer is actively wrong.
    base_ttl = {"static": 86400, "moderate": 3600, "volatile": 60}[content_volatility]
    if request_cost > 0.10:  # dollars per request
        return base_ttl * 4
    return base_ttl
```

**Answer:** Not automatically — caching is a cost/staleness trade-off,
not a free win. Two independent factors decide the TTL: **request
cost** (an expensive request, e.g. a large-context call against a
premium model, is worth caching longer because a miss is expensive to
recompute) and **content volatility** (a summary of a static
legal-clause template can be cached for days; anything referencing
current events, prices, or user-specific state shouldn't be cached long
regardless of how expensive it was to generate, because a stale
answer isn't just slower — it's wrong). The two factors can conflict —
an expensive *and* volatile request is exactly the case that needs the
most judgment, not just "cache everything expensive."

**Likely follow-up — "what's cache warming, and when is it worth
doing?"** Proactively populating the cache with responses for known
high-frequency queries (common FAQ-style prompts, a fixed set of
report templates run on a schedule) *before* traffic hits them, instead
of waiting for the first real request to pay the cache-miss cost. Worth
doing when a query pattern is predictable and high-volume enough that
the first-request latency/cost hit matters (e.g. right after a deploy
or cache flush) — not worth building for genuinely long-tail,
unpredictable traffic where warming would just be guessing.

| Pros | Cons / Trade-offs |
|---|---|
| Cost-based TTL keeps expensive responses cached longer, cutting spend where it matters most | Requires tracking per-request cost, not just a flat TTL config |
| Volatility-aware TTL avoids serving confidently-wrong stale answers | Volatility classification is often a manual/heuristic judgment call per request type |
| Cache warming eliminates cold-start latency for known-common queries | Warming is only worth building for predictable, high-volume patterns — wasted effort on long-tail traffic |

## 5. "How is vendor prompt caching different from caching responses?"

```python
import anthropic

client = anthropic.Anthropic()

response = client.messages.create(
    model="claude-sonnet-5-5",
    max_tokens=1024,
    system=[{
        "type": "text",
        "text": LONG_STABLE_INSTRUCTIONS,           # same bytes on every request
        "cache_control": {"type": "ephemeral"},     # cache everything up to here
    }],
    messages=[{"role": "user", "content": user_question}],  # varies per request
)
print(response.usage.cache_read_input_tokens)  # > 0 means the prefix was served from cache
```

**Answer:**

- Response caching skips the model call entirely; prompt caching still runs the model, but reuses the already-processed *input prefix* so you pay less for it and it starts faster.
- On Anthropic, the cache matches a *prefix*: any change in the cached part (tools, then system, then messages) invalidates everything after it.
- Put stable content first (instructions, tool list, reference documents) and per-request content last; a timestamp or request ID early in the prompt silently breaks the cache.
- You mark breakpoints with `cache_control` (up to 4) or use top-level automatic caching.
- Cache reads cost about 10% of the base input price for Anthropic; verify hits with `usage.cache_read_input_tokens`. Other vendors cache automatically or differently, so check their pages.
- Mechanism: the vendor keeps the model's attention state for the prefix (the KV cache), see [Inference Serving & KV Cache](../models-and-deployment/inference-serving-and-kv-cache.md).
- Related saving: the Batch API runs non-urgent requests asynchronously at 50% cost on Anthropic. It combines with caching.
- Use both layers: prompt caching for large repeated context, response caching for repeated questions.

## 6. Interview Questions You're Likely to Get Asked

**Response caching**

- "Why does an exact-match cache work poorly for LLM traffic?" — expects paraphrases hash to different keys, so the hit rate is low ([§1](#1-why-doesnt-a-normal-redis-key-value-cache-work-well-for-caching-llm-responses)).
- "How does semantic caching work, and what can go wrong?" — expects embedding similarity above a threshold; a too-low threshold returns wrong answers ([§2](#2-explain-semantic-caching-how-is-it-different-from-exact-match-caching)).
- "What is hybrid caching?" — expects exact match first, then semantic fallback ([§3](#3-whats-hybrid-caching-in-this-context)).
- "How do you invalidate a semantic cache?" — expects short TTLs or tagging entries by data version ([§3](#3-whats-hybrid-caching-in-this-context)).
- "How do you choose a TTL?" — expects request cost and content volatility, and not caching volatile or user-specific answers ([§4](#4-is-every-llm-response-worth-caching-and-how-do-you-pick-a-ttl)).

**Prompt caching**

- "What is prompt caching and how is it different?" — expects reuse of the processed input prefix (cheaper reads), not skipping the model call ([§5](#5-how-is-vendor-prompt-caching-different-from-caching-responses)).
- "Your cache hit rate is zero. Why?" — expects something early in the prefix changes each request (timestamp, ID, unsorted JSON, changed tool list), or the prefix is below the minimum size ([§5](#5-how-is-vendor-prompt-caching-different-from-caching-responses)).

---

## Code Samples

- `code_samples/chapter-21/intelligent_caching.py` — multi-layer
  (memory + Redis) caching, semantic similarity matching, cost-aware
  eviction, cache warming
