---
title: "Why LLMs Hallucinate"
---

# Why LLMs Hallucinate

"The model made something up" is the single most common complaint about
LLMs in production — and the most common wrong mental model for it is
"the model lied" or "the model got confused." Neither framing is quite
right. This page covers why hallucination happens as a direct
consequence of how generation works (see
[How LLMs Actually Work](how-llms-actually-work.md) first if you haven't),
not as a malfunction of it.

## 1. "What is a hallucination, precisely, and why does it happen at all?"

<svg viewBox="0 0 900 340" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Live view of why an LLM can state a wrong fact fluently: the model assigns probabilities to possible next words and samples one, so a plausible but wrong word can win even when the right one is most likely" style="width:100%;max-width:900px;height:auto;display:block;margin:0 auto;font-family:sans-serif">
<rect x="170" y="60" width="600" height="34" rx="4" fill="#fafafa" stroke="#e2e2e2"/>
<rect x="170" y="112" width="600" height="34" rx="4" fill="#fafafa" stroke="#e2e2e2"/>
<rect x="170" y="164" width="600" height="34" rx="4" fill="#fafafa" stroke="#e2e2e2"/>
<rect x="170" y="216" width="600" height="34" rx="4" fill="#fafafa" stroke="#e2e2e2"/>
<text x="450" y="28" text-anchor="middle" font-size="14" font-weight="bold" fill="#1a1a1a">Prompt: "The capital of Australia is ..."</text>
<text x="160" y="84" text-anchor="end" font-size="13" font-weight="bold" fill="#1a1a1a">Canberra</text>
<text x="160" y="136" text-anchor="end" font-size="13" font-weight="bold" fill="#1a1a1a">Sydney</text>
<text x="160" y="188" text-anchor="end" font-size="13" font-weight="bold" fill="#1a1a1a">Melbourne</text>
<text x="160" y="240" text-anchor="end" font-size="13" font-weight="bold" fill="#1a1a1a">other</text>
<text x="450" y="290" text-anchor="middle" font-size="12" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.2783;0.2957;0.5391;0.5565;1" dur="11.5s" repeatCount="indefinite"/>The model does not look facts up. It samples from these probabilities, so 35% of the time it says 'Sydney', fluently and confidently</text>
<text x="450" y="290" text-anchor="middle" font-size="12" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.5652;0.5826;0.9478;0.9652;1" dur="11.5s" repeatCount="indefinite"/>Fixes: retrieval (give it the fact), lower temperature, ask for citations, and verify outputs that matter</text>
<text x="450" y="312" text-anchor="middle" font-size="11" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.2783;0.2957;0.9478;0.9652;1" dur="11.5s" repeatCount="indefinite"/></text>
<rect x="170" y="60" width="0" height="34" rx="4" fill="#2e9b5f" fill-opacity="0.85"><animate attributeName="width" values="0;0;330;330;0" keyTimes="0;0.0522;0.1217;0.985;1" dur="11.5s" repeatCount="indefinite"/></rect>
<text x="528" y="83" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.1217;0.1348;0.9522;0.9652;1" dur="11.5s" repeatCount="indefinite"/>55%</text>
<rect x="170" y="112" width="0" height="34" rx="4" fill="#d9534f" fill-opacity="0.85"><animate attributeName="width" values="0;0;210;210;0" keyTimes="0;0.0957;0.1652;0.985;1" dur="11.5s" repeatCount="indefinite"/></rect>
<text x="408" y="135" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.1652;0.1783;0.9522;0.9652;1" dur="11.5s" repeatCount="indefinite"/>35%</text>
<rect x="170" y="164" width="0" height="34" rx="4" fill="#e08a1e" fill-opacity="0.85"><animate attributeName="width" values="0;0;48;48;0" keyTimes="0;0.1391;0.2087;0.985;1" dur="11.5s" repeatCount="indefinite"/></rect>
<text x="246" y="187" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.2087;0.2217;0.9522;0.9652;1" dur="11.5s" repeatCount="indefinite"/>8%</text>
<rect x="170" y="216" width="0" height="34" rx="4" fill="#999" fill-opacity="0.85"><animate attributeName="width" values="0;0;12;12;0" keyTimes="0;0.1826;0.2522;0.985;1" dur="11.5s" repeatCount="indefinite"/></rect>
<text x="210" y="239" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.2522;0.2652;0.9522;0.9652;1" dur="11.5s" repeatCount="indefinite"/>2%</text>
</svg>

**Answer:**

- A hallucination is fluent, confident, structurally correct output
  that is factually wrong — a citation that doesn't exist, a function
  that was never in the library, a statistic that was never published.
- The root cause is the training objective itself: a model is trained
  to predict the **most plausible next token**, not to verify a claim
  against ground truth before producing it. There is no step in
  generation that checks "is this actually true" — plausibility and
  truth are correlated most of the time, which is exactly why the model
  is usually right, but they are not the same thing.
- A hallucinated sentence and a correct sentence are produced by the
  *exact same mechanism* — the model has no internal flag that lights
  up differently for one versus the other. That's what makes
  hallucination hard to catch from the output alone: it reads exactly as
  confidently as a correct answer, because confidence of phrasing was
  never what the model was optimizing for truth with.

!!! success "The one-line interview answer"

    A model hallucinates because it was trained to produce the most
    probable next word, not to check facts — confident and correct are
    two separate things it never learned to distinguish between.

## 2. "Why can't a bigger, more capable model just fix this?"

**Answer:**

- Bigger, better-trained models do hallucinate less often on average —
  but "less often" isn't "never," because the underlying mechanism
  (predict the plausible next token) hasn't changed, only how good the
  model is at it.
- Specific, structural reasons hallucination doesn't go to zero with
  scale:
    - **Knowledge cutoff** — anything after the training data was
      collected simply isn't known, and a model asked about it will
      often produce something plausible-sounding rather than cleanly
      admitting it has no idea.
    - **Long-tail facts** — a fact mentioned once, in one obscure
      source, is far less reliably "learned" than a fact repeated across
      thousands of training documents — the model's confidence in its
      own output doesn't reliably track how well-represented that fact
      actually was in training.
    - **No access to ground truth at inference time** — without
      retrieval (RAG) or a tool call, the model is answering purely from
      what got compressed into its weights during training, with no way
      to look anything up and check.

## 3. "Is there a difference between a hallucinated fact and a confidently wrong chain of reasoning?"

**Answer:**

- Same underlying cause, different surface — both are the model
  producing the most plausible-*looking* continuation, whether that's a
  fact or a line of reasoning.
- A fluent, well-structured chain-of-thought trace (see
  [Prompt Engineering & Context Management §2](../prompting-and-context/prompt-engineering.md#2-a-multi-step-reasoning-task-a-word-problem-a-multi-part-policy-question-keeps-getting-the-wrong-final-answer-what-do-you-try-before-assuming-the-model-cant-do-it))
  can reach a wrong conclusion while reading exactly as convincingly as
  one that reaches a correct one — the trace is itself generated text,
  subject to the same plausible-not-necessarily-true dynamic as any
  other output.
- Practical implication: treating a model's own explanation of its
  reasoning as proof of correctness is the same mistake as treating
  confident phrasing as proof of a correct fact — neither is a reliable
  signal on its own.

## 4. "How do you actually reduce hallucination in a real product?"

**Answer — there's no single fix, so layer several:**

- **Ground answers in retrieval** — [RAG](../rag-and-retrieval/rag-pipelines-and-chunking.md)
  gives the model actual source text to work from instead of relying
  purely on what's compressed into its weights, and lets you require
  citations back to that source — a claim with no matching retrieved
  passage is a strong hallucination signal on its own.
- **Make "I don't know" an acceptable answer** — a system prompt that
  explicitly permits and rewards admitting uncertainty reduces the
  pressure toward confidently guessing; a model implicitly trained to
  always produce *some* answer will often produce a plausible-sounding
  wrong one rather than decline.
- **Constrain the output where possible** — [structured
  output](../prompting-and-context/prompt-engineering.md#3-downstream-code-needs-to-parse-the-models-output-programmatically-how-do-you-get-reliable-structured-output-instead-of-prose-the-code-has-to-regex-out)
  that requires a source field alongside a claim makes "no source" a
  visible, checkable gap, rather than letting an unsupported claim blend
  invisibly into fluent prose.
- **Add an independent verification pass** — a second model call (or a
  deterministic check against a database/API) that specifically checks
  claims in the first response, for anything where a wrong answer has
  real consequences.
- **Human-in-the-loop for high-stakes output** — the same architectural
  principle as defending against
  [prompt injection](../prompting-and-context/prompt-engineering.md#4-your-application-takes-untrusted-user-input-and-feeds-it-into-a-prompt-that-also-has-system-instructions-and-possibly-tool-access-whats-the-actual-attack-and-how-do-you-defend-against-it):
  treat this as defense in depth, not a single setting to toggle on.

## 5. "Can you detect a hallucination automatically, without a human reading every response?"

**Answer:**

- **Self-consistency sampling** — generate the same answer multiple
  times (with some randomness, where the API allows setting it) and check agreement; a fact the model is
  genuinely confident about tends to come out the same way repeatedly,
  while a hallucinated detail is more likely to vary across samples,
  since it isn't anchored to anything real.
- **Retrieval-grounded verification** — check whether the claim is
  actually supported by a retrieved source passage, rather than trusting
  the model's own citation; a model can hallucinate a citation that
  looks real but doesn't actually say what's claimed.
- **LLM-as-judge fact-checking** — a second model call scoring whether a
  claim is supported — useful, but inherits the same blind spots
  flagged in
  [Designing Adaptive AI Interview Systems §3](../agents/adaptive-ai-interview-systems.md#3-how-do-you-actually-score-a-candidates-answer-in-real-time-to-drive-that-adaptation):
  a judge model can be fooled by the same fluent confidence a human
  reviewer would be.
- None of these reach 100% — they reduce the rate and catch more cases,
  which is why production systems combine several rather than relying on
  any single detector.

| Pros | Cons / Trade-offs |
|---|---|
| Grounding in retrieval with required citations catches most unsupported claims | Still relies on retrieval quality — a bad retrieval set can "ground" a wrong answer in the wrong source |
| Self-consistency sampling needs no external data, just repeated calls | Extra cost/latency — multiple generations per answer instead of one |
| LLM-as-judge verification scales far better than human review | Inherits the same blind spots and confident-wrong failure mode as any other LLM output |

## 6. "Do reasoning models and newer models still hallucinate?"

**Answer:**

- Yes, less often on many tasks, but not never. Extra thinking helps the
  model check its own steps, yet the thinking trace is still generated
  text (see §3). See [Reasoning Models](reasoning-models.md).
- Tool use is the biggest practical fix: let the model search, query a
  database or run code instead of answering from memory. See
  [Tool Calling & Structured Outputs](../prompting-and-context/tool-calling-and-structured-outputs.md).
- Models can also hallucinate a tool call or a tool result. Validate
  arguments in your own code, and check the stop reason (for example,
  some APIs return a `refusal` stop reason) before reading the content.
- Production needs measurement: log answers, sample them for review and
  add checks on unsupported claims. See
  [LLM Observability & Guardrails](../evaluation-and-operations/llm-observability-and-guardrails.md)
  and [Evaluating LLM Output](../evaluation-and-operations/evaluating-llm-output.md).
- AI-assisted workflow note: hallucinated package names and API methods
  in generated code are a common review finding. Interviewers like to hear
  "I run the code and the tests, I do not trust the suggestion."

## 7. Interview Questions You're Likely to Get Asked

**Causes**

- "Why do LLMs hallucinate?" — expects training for the most plausible next token, with no fact-check step ([§1](#1-what-is-a-hallucination-precisely-and-why-does-it-happen-at-all)).
- "Will a bigger model fix it?" — expects less often but never zero: knowledge cutoff, long-tail facts, no ground truth ([§2](#2-why-cant-a-bigger-more-capable-model-just-fix-this)).
- "Can I trust the model's explanation of its reasoning?" — expects no, the trace is also generated text ([§3](#3-is-there-a-difference-between-a-hallucinated-fact-and-a-confidently-wrong-chain-of-reasoning)).

**Mitigation**

- "How do you reduce hallucination in a product?" — expects layers: RAG with citations, allow "I don't know", structured output, verification, human review ([§4](#4-how-do-you-actually-reduce-hallucination-in-a-real-product)).
- "How would you detect hallucinations automatically?" — expects self-consistency, retrieval-grounded checks, LLM-as-judge, combined ([§5](#5-can-you-detect-a-hallucination-automatically-without-a-human-reading-every-response)).
- "What is the weakness of an LLM judge?" — expects it can be fooled by fluent confidence like a human ([§5](#5-can-you-detect-a-hallucination-automatically-without-a-human-reading-every-response)).
- "Do reasoning models solve it?" — expects reduce, not eliminate, and tools help more ([§6](#6-do-reasoning-models-and-newer-models-still-hallucinate)).

---

## Code Samples

No dedicated code samples for this page — it's conceptual, not a
runnable system.
