---
title: "Reasoning Models & Test-Time Compute: Thinking Tokens, Effort Settings & When They Pay Off"
---

# Reasoning Models & Test-Time Compute: Thinking Tokens, Effort Settings & When They Pay Off

Newer models can "think" before they answer: they write a long hidden
scratchpad first, then give the final answer. This page explains what that
is, why it works, how you control it, what it costs, and when it is worth
using. Builds on [How LLMs Actually Work](how-llms-actually-work.md) (one
token at a time) and [Why LLMs Hallucinate](why-llms-hallucinate.md).
For cost basics see [Types of AI Models & What They Actually Cost](types-of-ai-models-and-their-cost.md).

!!! note "Version"
    Reflects the vendor documentation as of December 2026. Parameter names
    and which values each model accepts change between model versions, so
    check the vendor's reasoning or thinking page before copying a setting.

## 1. "What is a reasoning model, and what is test-time compute?"

**Answer:** A reasoning model spends extra computation *while answering*
by generating thinking tokens first. That extra computation is called
**test-time compute** (or inference-time compute).

- **A plain model** reads the prompt and starts writing the answer
  immediately. Every token is part of the answer.
- **A reasoning model** first writes a long chain of intermediate steps
  (plan, try an idea, check it, revise), then writes the answer. These
  **thinking tokens** are usually hidden or only summarized.
- **Why it helps:** the model computes a bit at each token. More tokens
  before the final answer means more computation spent on the problem, the
  way a person does better on a hard problem with scratch paper.
- **Two ways to spend compute:**

| Axis | What you spend it on | When |
|---|---|---|
| **Training compute** | A bigger model, more data, longer training | Once, by the vendor |
| **Test-time compute** | Longer thinking on *this* question | Every request, and you pay for it |

- **How they are trained (in general):** reinforcement learning on tasks
  with checkable answers (math, code, puzzles) rewards chains of thought
  that end up correct. See
  [Fine-Tuning & the Model Training Lifecycle](fine-tuning-and-training-lifecycle.md).
- **Effort is adjustable.** The same model can think briefly or at length,
  chosen per request.

## 2. "How do I control how much it thinks?"

<svg viewBox="0 10 900 410" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Live view of reasoning models: an easy question gets a quick answer with few thinking tokens, while a hard question makes the model think at length in hidden reasoning tokens that are billed as output" style="width:100%;max-width:900px;height:auto;display:block;margin:0 auto;font-family:sans-serif">
<circle cx="124.72" cy="401" r="6" fill="#2e9b5f" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="281.92" cy="401" r="6" fill="#d9534f" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="580.8" cy="401" r="6" fill="#e08a1e" stroke="#ffffff" stroke-width="1.5"/>
<path d="M160 82 L300 82" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M530 82 L690 82" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M160 272 L300 272" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M530 290 L690 272" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M85 75 L415 75 L785 75" fill="none" stroke="#2e9b5f" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M85 262 L415 262 L415 310 L330 310 L330 245 L500 245 L500 310 L415 310 L415 262 L785 272" fill="none" stroke="#d9534f" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M415 340 L415 372 L785 372 L785 304" fill="none" stroke="#e08a1e" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<rect x="10" y="50" width="150" height="64" rx="8" fill="#f0f0f0" stroke="#999"/>
<text x="85" y="77.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Question</text>
<text x="85" y="94.5" text-anchor="middle" font-size="11" fill="#1a1a1a">What is the capital of France?</text>
<rect x="300" y="40" width="230" height="84" rx="8" fill="#e6f4ea" stroke="#3f8f5a"/>
<text x="415" y="77.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Model</text>
<text x="415" y="94.5" text-anchor="middle" font-size="11" fill="#1a1a1a">thinks a little, answers</text>
<rect x="690" y="50" width="190" height="64" rx="8" fill="#d6f1e1" stroke="#3f8f5a"/>
<text x="785" y="77.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Answer</text>
<text x="785" y="94.5" text-anchor="middle" font-size="11" fill="#1a1a1a">about 40 tokens billed</text>
<rect x="10" y="240" width="150" height="64" rx="8" fill="#f0f0f0" stroke="#999"/>
<text x="85" y="267.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Question</text>
<text x="85" y="284.5" text-anchor="middle" font-size="11" fill="#1a1a1a">Find the bug in this concurrent code</text>
<rect x="300" y="225" width="230" height="130" rx="8" fill="#fdecea" stroke="#d9534f"/>
<text x="415" y="277" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Reasoning (hidden)</text>
<text x="415" y="294" text-anchor="middle" font-size="11" fill="#1a1a1a">plan, try an idea,</text>
<text x="415" y="311" text-anchor="middle" font-size="11" fill="#1a1a1a">check it, revise</text>
<rect x="690" y="240" width="190" height="64" rx="8" fill="#d6f1e1" stroke="#3f8f5a"/>
<text x="785" y="267.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Answer</text>
<text x="785" y="284.5" text-anchor="middle" font-size="11" fill="#1a1a1a">about 6,000 tokens billed</text>
<text x="20" y="24" text-anchor="start" font-size="12" font-weight="bold" fill="#2e7d4f">EASY QUESTION, low effort</text>
<text x="20" y="214" text-anchor="start" font-size="12" font-weight="bold" fill="#a02622">HARD QUESTION, high effort</text>
<text x="134.72" y="405" text-anchor="start" font-size="11" fill="#1a1a1a">easy: fast and cheap</text>
<text x="291.92" y="405" text-anchor="start" font-size="11" fill="#1a1a1a">hard: long hidden thinking, then the answer</text>
<text x="590.8" y="405" text-anchor="start" font-size="11" fill="#1a1a1a">you pay for the thinking too</text>
<rect x="297" y="37" width="236" height="90" rx="10" fill="none" stroke="#2e9b5f" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0;1;1;0;0" keyTimes="0;0.6818;0.75;0.9318;1;1;1;1;1;1" dur="2.9333s" repeatCount="indefinite"/></rect>
<rect x="687" y="47" width="196" height="70" rx="10" fill="none" stroke="#2e9b5f" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.5227;0.5909;0.7955;0.8636;1" dur="2.9333s" repeatCount="indefinite"/></rect>
<rect x="297" y="222" width="236" height="136" rx="10" fill="none" stroke="#d9534f" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.348;0.3839;0.4917;0.5276;1" dur="5.5698s" repeatCount="indefinite"/></rect>
<rect x="687" y="237" width="196" height="70" rx="10" fill="none" stroke="#d9534f" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.6409;0.6768;0.7846;0.8205;1" dur="5.5698s" repeatCount="indefinite"/></rect>
<g opacity="0"><animateMotion dur="5.8667s" begin="-0s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.7955;1" path="M85 75 L415 75 L785 75"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0426;0.7528;0.7955;1" dur="5.8667s" begin="-0s" repeatCount="indefinite"/><circle r="7" fill="#2e9b5f" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.017;0.358;0.375;1" dur="5.8667s" repeatCount="indefinite"/>question</text><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.375;0.392;0.7784;0.7955;1" dur="5.8667s" repeatCount="indefinite"/>short thought</text><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.7955;0.7955;0.7955;0.7955;1" dur="5.8667s" repeatCount="indefinite"/>Paris</text></g>
<g opacity="0"><animateMotion dur="5.8667s" begin="-2.9333s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.7955;1" path="M85 75 L415 75 L785 75"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0426;0.7528;0.7955;1" dur="5.8667s" begin="-2.9333s" repeatCount="indefinite"/><circle r="7" fill="#2e9b5f" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="11.1395s" begin="-0.4s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.8743;1" path="M85 262 L415 262 L415 310 L330 310 L330 245 L500 245 L500 310 L415 310 L415 262 L785 272"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0224;0.8519;0.8743;1" dur="11.1395s" begin="-0.4s" repeatCount="indefinite"/><circle r="7" fill="#d9534f" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0.4s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.009;0.252;0.261;1" dur="11.1395s" repeatCount="indefinite"/>question</text><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0.4s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.261;0.27;0.3556;0.3646;1" dur="11.1395s" repeatCount="indefinite"/>try idea 1</text><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0.4s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.3646;0.3736;0.5179;0.5269;1" dur="11.1395s" repeatCount="indefinite"/>check: fails</text><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0.4s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.5269;0.5359;0.8653;0.8743;1" dur="11.1395s" repeatCount="indefinite"/>revise: try idea 2</text><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0.4s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.8743;0.8743;0.8743;0.8743;1" dur="11.1395s" repeatCount="indefinite"/>answer</text></g>
<g opacity="0"><animateMotion dur="11.1395s" begin="-5.9698s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.8743;1" path="M85 262 L415 262 L415 310 L330 310 L330 245 L500 245 L500 310 L415 310 L415 262 L785 272"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0224;0.8519;0.8743;1" dur="11.1395s" begin="-5.9698s" repeatCount="indefinite"/><circle r="7" fill="#d9534f" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="6.9167s" begin="-1s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.5663;1" path="M415 340 L415 372 L785 372 L785 304"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0361;0.5301;0.5663;1" dur="6.9167s" begin="-1s" repeatCount="indefinite"/><circle r="7" fill="#e08a1e" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-1s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0145;0.5518;0.5663;1" dur="6.9167s" repeatCount="indefinite"/>thinking tokens are billed as output</text></g>
</svg>

**Answer:** With an effort or level setting. The name differs by vendor,
and the idea is the same: more effort, more thinking tokens, better answers
on hard problems, higher cost and latency.

| Vendor | How you control it (at the time of writing) |
|---|---|
| **Anthropic (Claude)** | `thinking: {type: "adaptive"}` lets the model decide when and how much to think, and `output_config: {effort: "low" \| "medium" \| "high" \| "xhigh" \| "max"}` sets the depth. On current models the old fixed `budget_tokens` setting is rejected, and some models always think (thinking cannot be switched off) |
| **OpenAI** | `reasoning.effort` in the Responses API. The accepted values depend on the model (from `none` or `minimal` up to `xhigh`), and some models reject `none` |
| **Google (Gemini)** | `thinking_level` (low, medium, high) on current models. Older models used a `thinkingBudget` token count |
| **Others** | Mistral Small 4 has `reasoning_effort`. DeepSeek V4 thinks by default and can switch modes per request |

- **A token budget is a soft cap, effort is a dial.** Newer APIs moved from
  "think at most N tokens" to "how hard should I try", and let the model
  decide how many tokens that takes.
- **Sampling controls are often gone.** Current reasoning models usually
  reject custom `temperature`, `top_p` and similar settings. You steer with
  effort and the prompt instead.
- **Start low, measure, raise only if quality improves.** The default is
  often `medium` or `high`. Routine tasks usually do not need the top
  setting.
- **Streaming:** thinking happens before the first answer token, so the
  user sees a pause. Stream a progress summary if the API offers one (for
  example Claude's summarized thinking display), or show a "working"
  indicator. See
  [Production LLM Clients](../apis-and-gateway/production-llm-clients.md).

## 3. "What does it cost, and where does the money go?"

**Answer:** Thinking tokens are billed as output tokens, even when you
cannot see them.

- **The bill:** `thinking tokens + answer tokens` at the *output* price,
  which is typically several times the input price.
- **They also use context.** Thinking tokens occupy the context window for
  that request.
- **Easy questions get cheap, hard ones expensive.** The diagram shows about
  40 tokens for "What is the capital of France?" and thousands for a
  debugging problem. Cost per request becomes unpredictable, so you need
  limits (`max_tokens` or `max_output_tokens`) and monitoring. See
  [Production LLM Clients](../apis-and-gateway/production-llm-clients.md#4-what-do-you-track-in-production-to-catch-cost-or-performance-problems-before-they-page-someone).
- **Latency grows with thinking.** A high-effort answer can take many
  seconds to minutes. Plan timeouts, use streaming, and consider running
  slow requests in the background.
- **Overthinking is real:** on simple tasks, high effort adds cost and
  latency with no quality gain, and can occasionally make things worse.
- **Caching still helps:** the stable prefix of your prompt (instructions,
  tool definitions) can still be cached even though thinking varies. See
  [LLM Response Caching](../apis-and-gateway/llm-response-caching.md).
- **Compare cost per *completed task*,** not per request. A cheaper model
  that needs three retries can cost more than a stronger one that succeeds
  once.

## 4. "When should I use a reasoning model, and when not?"

**Answer:** Use it where the answer needs multiple dependent steps or
careful checking. Skip it for lookup, formatting and chat.

| Good fit | Poor fit |
|---|---|
| Multi-step math, logic and planning | Simple classification and extraction |
| Debugging and non-trivial code changes | Rewriting, formatting, translation |
| Ambiguous problems that need the model to weigh options | Casual chat and quick factual questions |
| Agents that plan across many tool calls | Latency-critical paths (autocomplete, voice) |
| Checking its own work before answering | High-volume, low-margin calls |

- **Route by difficulty.** Send easy requests to a small, fast model, and
  hard ones to a high-effort model. See
  [LLM Gateway & Multi-Provider Integration](../apis-and-gateway/llm-gateway-multi-provider.md).
- **A bigger prompt does not replace thinking,** and thinking does not
  replace knowledge. A reasoning model can still be confidently wrong about
  a fact it never learned. Retrieval still matters. See
  [RAG Pipelines & Chunking](../rag-and-retrieval/rag-pipelines-and-chunking.md).
- **Agents benefit most.** Thinking between tool calls lets the model
  plan, notice a failed step and change course. See
  [Agentic AI Fundamentals](../agents/agentic-ai-fundamentals.md).

## 5. "How does prompting change for reasoning models?"

**Answer:** Say *what* you want and the constraints. Do not script *how*
to think.

- **Drop "think step by step."** The model already does, and an
  instruction like that can interfere. Explicit chain-of-thought prompting
  was a workaround for models that did not think.
- **Give the goal, the rules, and the success criteria.** Fewer, clearer
  instructions beat long procedures. Prompts written for older models are
  often too prescriptive and can reduce quality.
- **Keep examples few.** One or two good examples; many can over-constrain.
- **Give it a way to check.** A test suite, a validator or a tool result
  lets the model verify its work, which is where thinking pays off.
- **Specify the output format** (length, structure) in the prompt. Effort
  changes thinking depth more than answer length.
- **Do not rely on the visible reasoning as an explanation.** A summary of
  thinking, when offered, is not guaranteed to be a faithful account of why
  the model answered as it did. Ask for justification in the *answer* if you
  need one, and verify it.
- More on prompting: [Prompt Engineering & Context Management](../prompting-and-context/prompt-engineering.md).

## 6. "Do I need to handle anything special in code?"

- **Thinking blocks in multi-turn conversations.** Some APIs return thinking
  blocks you must pass back unchanged on the next request, especially when
  continuing after a tool call. Dropping or editing them can break the
  conversation or lose the reasoning. Follow your vendor's guide, and see
  [Tool Calling & Structured Outputs](../prompting-and-context/tool-calling-and-structured-outputs.md).
- **Check why generation stopped.** A `max_tokens` limit can cut off the
  answer after the model spent its budget thinking. Raise the limit or
  lower the effort.
- **Do not log hidden reasoning as if it were user data,** and do not show
  it to users unless the vendor intends it. See
  [LLM Observability & Guardrails](../evaluation-and-operations/llm-observability-and-guardrails.md).
- **Evaluate with and without thinking** on your own test set. See
  [Evaluating LLM Output at Scale](../evaluation-and-operations/evaluating-llm-output.md).

## 7. Interview Questions You're Likely to Get Asked

**Concepts**

- "What is a reasoning model? What is test-time compute?" — expects hidden
  thinking tokens before the answer, spending computation at inference (§1).
- "Why does generating more tokens first improve answers?" — expects more
  computation per problem, and intermediate steps as working memory (§1).

**Controls and cost**

- "How do you control how much a model thinks?" — expects an effort or
  level setting, with vendor examples, and a soft cap rather than a fixed
  budget (§2).
- "A feature's cost per request is spiking. What could cause it?" —
  expects thinking tokens billed as output, varying with difficulty (§3).
- "How would you keep latency acceptable with a reasoning model?" —
  expects lower effort, routing easy requests away, streaming, background
  jobs (§2, §3).

**Judgment**

- "When would you not use a reasoning model?" — expects simple extraction,
  formatting, chat, latency-critical paths (§4).
- "How is prompting different?" — expects goal and constraints instead of
  step-by-step instructions (§5).
- "Can you trust the model's shown reasoning as an explanation?" — expects
  no, it may not be faithful; verify (§5).

## Code Samples

No dedicated code samples for this page. A minimal request with adaptive
thinking and an explicit effort (Anthropic SDK, Python):

```python
import anthropic
client = anthropic.Anthropic()

with client.messages.stream(
    model="claude-opus-5-5",
    max_tokens=32000,                                   # leave room: thinking tokens count
    thinking={"type": "adaptive"},                      # the model decides when to think
    output_config={"effort": "medium"},                 # depth: low | medium | high | xhigh | max
    messages=[{"role": "user", "content": "Find the race condition in this code: ..."}],
) as stream:
    message = stream.get_final_message()

print(message.stop_reason)                              # check it: 'max_tokens' means it was cut off
print(message.usage.output_tokens)                      # includes the thinking tokens
```
