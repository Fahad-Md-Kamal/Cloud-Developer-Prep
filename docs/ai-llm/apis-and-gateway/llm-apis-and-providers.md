---
title: "LLM APIs & Providers"
---

# LLM APIs & Providers

Choosing a provider, managing credentials, understanding what drives cost, and
counting tokens. The production client-side concerns (async architecture,
rate limiting, retries, monitoring, security) continue in
[Production LLM Clients](production-llm-clients.md). For the gateway and
multi-provider layer see
[LLM Gateway & Multi-Provider Integration](llm-gateway-multi-provider.md);
for response caching see [LLM Response Caching](llm-response-caching.md).
Reasoning (thinking) settings are covered in
[Reasoning Models](../fundamentals/reasoning-models.md), and tool calling in
[Tool Calling & Structured Outputs](../prompting-and-context/tool-calling-and-structured-outputs.md).

!!! note "Version"
    Model names, prices and context sizes on this page reflect early December 2026
    and change often; treat every number as an example.
    Check each vendor's model and pricing page before relying on it.

## 1. "How do you choose between OpenAI, Anthropic, and Vertex AI/Azure OpenAI for a given task?"

```python
# Example values at the time of writing (Dec 2026) -- check each vendor's model page.
PROVIDER_PROFILES = {
    "openai/gpt-6.2-sol": {
        "context_tokens": 1_050_000,
        "strengths": ["tool calling (Responses API)", "vision", "broad tooling ecosystem"],
    },
    "anthropic/claude-sonnet-5-5": {
        "context_tokens": 1_000_000,
        "strengths": ["long-document reasoning", "agentic coding", "adaptive thinking"],
    },
    "google/gemini-4-neon": {
        "context_tokens": 1_000_000,
        "strengths": ["very large context", "native multimodal", "GCP-native"],
    },
    "azure/gpt-6.2-sol": {
        "context_tokens": 1_050_000,
        "strengths": ["data residency", "enterprise compliance (SOC 2, HIPAA)"],
    },
}
```

**Answer:** There's no universally "best" provider — the decision is
driven by the specific task and constraints. Context window matters for
long-document work, but at the time of writing the flagship models of
all three vendors list roughly 1 million tokens, so context size alone
rarely decides anymore; compare price, latency and quality on *your*
task instead. Tool-calling maturity and ecosystem tooling are strong at
every major vendor now, so test your own tool set rather than assuming
one vendor is ahead. Compliance and data-residency requirements (regulated
industries, contractual data-location constraints) often force Azure
OpenAI even when it isn't the strongest model, because it's deployed
inside the customer's own Azure tenant (Anthropic models are likewise
offered through Amazon Bedrock, Google Cloud Vertex AI and Microsoft
Foundry, which matters when your company is already committed to one
cloud). In practice, teams pick a
*default* provider and keep the abstraction layer (see the gateway
page) thin enough that a second provider is a config change, not a
rewrite, when a task's requirements shift.

**Likely follow-up — "which API surface do you build on?"** Use the
vendor's current primary API, because new features land there first:
OpenAI's Responses API (Chat Completions still works; the Assistants API
was shut down on 2026-08-26), and Anthropic's Messages API. Models change
every few months, so keep model IDs in config, not code.

**Likely follow-up — "would you hardcode this mapping?"** No — externalize
it as config (model name, context length, cost per 1k tokens,
capabilities) so a new model release or price change doesn't require a
code deploy. `code_samples/chapter-21/config/llm_providers.json` is a
worked example of this: per-provider rate limits, per-model context
length and `cost_per_1k_tokens`, and a capability list, all as data.

## 2. "How do you manage API keys and credentials for multiple LLM providers securely?"

```python
import os
from dataclasses import dataclass
from typing import Optional

@dataclass
class APICredentials:
    api_key: str
    organization_id: Optional[str] = None
    project_id: Optional[str] = None

class CredentialManager:
    def __init__(self, secrets_client):
        self._secrets = secrets_client  # e.g. a Vault/Secrets Manager client

    def get_credentials(self, provider: str) -> APICredentials:
        # Never read raw keys from source, env files committed to the repo,
        # or application config -- pull from a secrets manager per request/startup.
        secret = self._secrets.get_secret(f"llm/{provider}")
        return APICredentials(**secret)
```

**Answer:** Treat LLM API keys the same as any other production secret:
pulled from a secrets manager (not `.env` files or source), scoped per
environment (dev/staging/prod get separate keys so a leaked dev key
can't touch production spend), and rotated on a schedule without a
deploy — the credential manager re-fetches rather than the key being
baked into a config map at build time. Add per-key usage/cost
attribution so a compromised or misbehaving key is identifiable from
billing data alone, and put role-based access on who can *retrieve* a
raw key vs. who can only call through an internal service that holds
one.

| Pros | Cons / Trade-offs |
|---|---|
| Centralized rotation — one place to rotate/revoke, not N call sites | Adds a dependency on the secrets manager's own availability |
| Per-environment isolation limits blast radius of a leaked key | More moving parts than reading `os.environ` directly |
| Usage/cost attribution per key aids audit and anomaly detection | Requires discipline — a hardcoded fallback key defeats the whole point |

## 3. "What actually drives LLM API cost, and how do you estimate it before shipping a feature?"

```python
from decimal import Decimal

# Real asymmetry: output tokens typically cost ~4-5x input tokens.
# Example prices per 1M tokens at the time of writing -- check the vendor pages.
PRICING_PER_1M = {
    "claude-sonnet-5-5": {"input": Decimal("2.00"), "output": Decimal("10.00")},
    "claude-haiku-5-5": {"input": Decimal("0.10"), "output": Decimal("0.50")},
}

def estimate_monthly_cost(model: str, requests_per_day: int,
                           avg_input_tokens: int, avg_output_tokens: int) -> Decimal:
    price = PRICING_PER_1M[model]
    per_request = (Decimal(avg_input_tokens) / 1_000_000 * price["input"]
                   + Decimal(avg_output_tokens) / 1_000_000 * price["output"])
    return per_request * requests_per_day * 30
```

**Answer:** Cost is `(input_tokens * input_price) + (output_tokens *
output_price)` per request, summed over volume — but the two token
types aren't priced equally: output tokens are consistently the more
expensive side (roughly 4-5x input at the time of writing, vendor-dependent), so a feature
that generates long completions (summaries, long-form drafts) costs far
more per request than one that just classifies or extracts a short
answer from a long input. Before shipping, estimate with realistic
average token counts for *both* sides, multiply by expected daily
volume, and sanity-check against a monthly budget — this catches
"we picked a flagship model for a high-volume, low-value classification task" long
before it shows up as a bill. Three more things move the bill:

- **Reasoning (thinking) tokens** are billed as output tokens and
  are hidden or only summarized, so a high effort setting can cost far
  more than the visible answer suggests (see
  [Reasoning Models](../fundamentals/reasoning-models.md)).
- **Prompt caching** makes repeated input much cheaper (for Anthropic,
  cache reads cost about 10% of the base input price), and the **Batch
  API** (for Anthropic, 50% of the normal cost, asynchronous) suits
  work that can wait. See [LLM Response Caching](llm-response-caching.md).
- **Model tier** matters most: at the time of writing, a small model costs
  roughly 20x less than a flagship for the same tokens.

 `cost_optimization_system.py` builds this
into a full tracker with per-department/per-application cost
attribution and downgrade-opportunity detection (flagging requests
where a cheaper model would likely produce equivalent quality).

## 4. "How do you count and manage tokens before sending a request, and why does it matter?"

```python
import tiktoken
import anthropic

claude = anthropic.Anthropic()

def count_openai_tokens(text: str, encoding: str = "o200k_base") -> int:
    # Exact only for OpenAI models that use this encoding; check the model's docs.
    return len(tiktoken.get_encoding(encoding).encode(text))

def count_claude_tokens(messages: list[dict], model: str = "claude-sonnet-5-5") -> int:
    # Server-side count with the exact tokenizer of that model -- never use tiktoken for Claude.
    return claude.messages.count_tokens(model=model, messages=messages).input_tokens

def fits_budget(token_count: int, max_input_tokens: int) -> bool:
    return token_count <= max_input_tokens
```

**Answer:** Token count determines both cost and whether a request even
fits the model's context window — sending a prompt that exceeds it
fails outright, not gracefully. `tiktoken` gives counts for
OpenAI's tokenizers, but it is the wrong tool for other vendors: it can
undercount Claude tokens noticeably. Anthropic offers a counting endpoint
(`messages.count_tokens`, pass the same model you will call), and token
counts differ between model generations, so re-count when you change
models. Where no endpoint exists, treat counts as estimates (roughly
4 characters per token as a rule of thumb). A token is a subword unit, not a word — see
[How LLMs Actually Work §2](../fundamentals/how-llms-actually-work.md#2-what-is-a-token-really-and-why-doesnt-token-count-match-word-count)
for why that 4-characters-per-token rule is only a rough average, and
why the same sentence can cost noticeably more tokens in one language
than another. In practice: count before sending, truncate or
summarize the least-important context first when over budget (not a
blind tail-truncation that might cut off the actual question), and
budget tokens across system prompt + conversation history + user input
+ reserved output space — it's easy to forget that the model's own
"max tokens" setting for the *response* also eats into what's available
in a shared context-length limit on some providers. With reasoning
models, hidden thinking tokens also count against that output budget and
the context window. Anthropic's Models API (`GET /v1/models`) returns
`max_input_tokens` and `max_tokens` per model, so you can read limits from
the API instead of hardcoding them.

## 5. Interview Questions You're Likely to Get Asked

**Choosing and configuring providers**

- "How do you choose between LLM providers?" — expects task, price, latency, compliance and context needs weighed on your own test set, with no single winner and model IDs kept in config ([§1](#1-how-do-you-choose-between-openai-anthropic-and-vertex-aiazure-openai-for-a-given-task)).
- "Why not hardcode model names and prices?" — expects they change every few months, so config-driven catalogs avoid code deploys ([§1](#1-how-do-you-choose-between-openai-anthropic-and-vertex-aiazure-openai-for-a-given-task)).
- "Where do LLM API keys live?" — expects a secrets manager, per-environment keys, rotation without redeploy and per-key cost attribution ([§2](#2-how-do-you-manage-api-keys-and-credentials-for-multiple-llm-providers-securely)).

**Cost and tokens**

- "What drives LLM API cost?" — expects input and output tokens priced separately (output about 4-5x), plus hidden reasoning tokens, model tier and volume ([§3](#3-what-actually-drives-llm-api-cost-and-how-do-you-estimate-it-before-shipping-a-feature)).
- "How do you cut cost without hurting quality?" — expects smaller model for easy traffic, prompt caching, a batch API for non-urgent work, and caps on output and reasoning effort ([§3](#3-what-actually-drives-llm-api-cost-and-how-do-you-estimate-it-before-shipping-a-feature)).
- "How do you count tokens before sending a request?" — expects the vendor's own counter (`tiktoken` for OpenAI encodings, `count_tokens` for Claude), not one tokenizer for all ([§4](#4-how-do-you-count-and-manage-tokens-before-sending-a-request-and-why-does-it-matter)).
- "Why can a request fail even if the prompt fits the context window?" — expects output budget and hidden reasoning tokens also count ([§4](#4-how-do-you-count-and-manage-tokens-before-sending-a-request-and-why-does-it-matter)).
- "Which OpenAI API should new code use?" — expects the Responses API, since new features land there, with Chat Completions still working and the Assistants API shut down ([§1](#1-how-do-you-choose-between-openai-anthropic-and-vertex-aiazure-openai-for-a-given-task)).

---

## Code Samples

- `code_samples/chapter-21/cost_optimization_system.py` — real-time cost
  tracking, model-downgrade opportunity detection, predictive monthly
  cost modeling
- `code_samples/chapter-21/config/llm_providers.json` — per-provider
  model catalog: context length, cost per 1k tokens, capabilities
