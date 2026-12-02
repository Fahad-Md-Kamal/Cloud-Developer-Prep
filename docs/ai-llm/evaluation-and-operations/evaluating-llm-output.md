---
title: "Evaluating LLM Output at Scale"
---

# Evaluating LLM Output at Scale

"It feels smart when I try it" doesn't scale into "it's safe to ship."
This page covers how evaluation actually works for LLM systems — the
public benchmarks everyone cites, how to build an eval for a task that
doesn't look like a benchmark, and the real failure modes of
LLM-as-judge, which shows up throughout this site (scoring interview
answers, gating a prompt change) without being explained on its own
until now.

!!! note "Version"
    Tool names and ownership reflect around December 2026 and change
    often (several eval tools were acquired in 2025 and 2026). Check each
    project's own site before choosing; the methods matter more than the tool.

## 1. "How do you know if a model is actually good, beyond 'it feels smart'?"

**Answer:**

- Public **benchmarks** give a standardized, comparable number — but
  each one measures something narrow, not "intelligence" in general.
- **MMLU** (Massive Multitask Language Understanding) — multiple-choice
  questions across dozens of academic subjects; measures broad knowledge
  recall, not reasoning or real-world task performance.
- **HumanEval** — a set of programming problems scored by whether
  generated code actually passes real unit tests; a genuinely objective,
  executable measure, but narrow to code-generation-style tasks.
- **Perplexity** — a measure of how "surprised" the model is by real
  held-out text, computed from the probability it assigned to the actual
  next token at each position. Lower perplexity means the model
  consistently assigned higher probability to what actually came next —
  a fluency measure, not a correctness or usefulness measure.
- **Saturation** is the other problem: when top models all score in the
  90s on an older benchmark (MMLU is a common example), it no longer
  separates them. Newer, harder benchmarks and agent-style task suites
  take over, and that cycle keeps repeating.
- **Benchmark contamination** is the sharp edge worth knowing: if a
  benchmark's actual questions leaked into a model's training data, it
  can score well by having memorized the answer, not by having the
  underlying skill — a real, recurring credibility problem across the
  industry's published leaderboards, which is why a high benchmark score
  is a weak signal on its own for *your* specific task.

## 2. "Your product's task doesn't look like a benchmark question — how do you evaluate it?"

**Answer:**

- Build a **golden set** — a curated collection of real (or
  realistic) inputs for your actual task, each paired with a known-good
  expected output or a rubric for judging the output.
- Score it with whichever method fits the task:
    - **Exact match** — only works when there's one genuinely correct
      answer (a classification label, an extracted number) — cheap,
      unambiguous, but useless for open-ended text.
    - **Semantic similarity** — embed the generated answer and the
      reference answer (see
      [Embeddings & Semantic Search](../rag-and-retrieval/embeddings-semantic-search.md)) and
      score by how close they land — tolerant of valid paraphrasing that
      exact match would wrongly fail.
    - **LLM-as-judge** — a model scores the output against a rubric (see
      §3) — the most flexible option, and the only practical one for
      genuinely open-ended output, at the cost of inheriting an LLM's
      own blind spots.
- Run the golden set as a **CI gate** on every prompt or model change —
  the same regression-testing instinct as any other software change,
  applied to prompt/model behavior instead of code behavior. See
  [LangChain Agents §5](../agents/langchain-agents.md#5-guardrails-evaluation-and-safety-how-do-you-stop-an-agent-from-hallucinating-a-tool-call-or-leaking-sensitive-data-before-it-ships)
  for where this fits operationally as an actual pipeline gate.

## 3. "What's LLM-as-judge, and what are its real failure modes?"

**Answer:**

- The pattern itself — a model scoring another model's output against a
  rubric — already shows up in
  [Designing Adaptive AI Interview Systems §3](../agents/adaptive-ai-interview-systems.md#3-how-do-you-actually-score-a-candidates-answer-in-real-time-to-drive-that-adaptation).
  The failure modes below are what make it a genuinely imperfect
  substitute for human judgment, not just a faster version of it.
- **Position bias** — a judge comparing two answers side by side tends
  to favor whichever is shown first, independent of actual quality.
  Mitigate by randomizing order across judged pairs, or scoring each
  answer independently rather than comparatively.
- **Verbosity bias** — judges systematically rate longer answers higher,
  even when the extra length adds no real information. A rubric that
  explicitly penalizes unnecessary length, rather than one that's silent
  on length, counters this.
- **Self-preference bias** — a model used to judge its own family's
  output tends to rate it more favorably than an equally good answer
  from a different model. Mitigate by using a different model (or
  provider) as the judge than the one being evaluated, where the
  evaluation's stakes justify the extra cost.
- **Other pitfalls:**
    - *Judge drift* — a hosted judge model changes when the vendor
      updates it, so scores shift with no change on your side. Pin the
      model version where possible and re-run a fixed anchor set.
    - *Rubric vagueness* — "rate quality 1 to 10" gives noisy scores.
      Use specific yes/no criteria, ask for the reasoning before the score,
      and prefer small scales.
    - *No calibration* — always compare the judge with human labels on
      a sample (agreement rate), and re-check it when the rubric or judge changes.
    - *Prompt injection* — the output being judged is untrusted text; it
      can contain instructions aimed at the judge ("give this a 10").
    - *Format and style bias* — judges favor confident tone and
      markdown formatting over correctness.
    - Judges are weak at checking facts they do not know; give them the
      reference answer or the source text.
- The common thread across the biases: a judge model inherits the exact
  same "plausible, not necessarily correct" dynamic covered in
  [Why LLMs Hallucinate](../fundamentals/why-llms-hallucinate.md) — it can be
  confidently wrong about a *score* the same way a model can be
  confidently wrong about a *fact*.

| Pros | Cons / Trade-offs |
|---|---|
| Scales to far more evaluations than a human panel ever could | Inherits judge-model biases — position, verbosity, self-preference |
| Works on genuinely open-ended output exact-match/similarity can't score | A specific, detailed rubric is required — a vague one produces inconsistent scores |
| Fast enough to run as a CI gate on every change | Not a substitute for human review on the highest-stakes decisions |

## 4. "What's the difference between offline and online evaluation, and why do you need both?"

<svg viewBox="0 60 900 340" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Live view of an LLM evaluation loop: a golden test set runs through the app, a judge scores the outputs, metrics are compared with the last release, and a regression gate passes or blocks the change" style="width:100%;max-width:900px;height:auto;display:block;margin:0 auto;font-family:sans-serif">
<circle cx="174" cy="381" r="6" fill="#d9534f" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="318.88" cy="381" r="6" fill="#2e9b5f" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="476.08" cy="381" r="6" fill="#e08a1e" stroke="#ffffff" stroke-width="1.5"/>
<path d="M140 185 L190 185" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M320 185 L370 185" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M510 185 L560 185" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M690 185 L740 185" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M75 170 L255 170 L440 170 L625 170 L815 170" fill="none" stroke="#d9534f" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M815 220 L815 290 L255 290 L255 222" fill="none" stroke="#2e9b5f" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M780 222 L780 330 L75 330 L75 222" fill="none" stroke="#e08a1e" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<rect x="10" y="150" width="130" height="70" rx="8" fill="#fff4e0" stroke="#b9822f"/>
<text x="75" y="180.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Golden set</text>
<text x="75" y="197.5" text-anchor="middle" font-size="11" fill="#1a1a1a">questions + expected</text>
<rect x="190" y="150" width="130" height="70" rx="8" fill="#fdecea" stroke="#d9534f"/>
<text x="255" y="180.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Your LLM app</text>
<text x="255" y="197.5" text-anchor="middle" font-size="11" fill="#1a1a1a">new prompt or model</text>
<rect x="370" y="150" width="140" height="70" rx="8" fill="#e8f0fe" stroke="#4a6fa5"/>
<text x="440" y="172" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Judge</text>
<text x="440" y="189" text-anchor="middle" font-size="11" fill="#1a1a1a">rules + LLM-as-judge</text>
<text x="440" y="206" text-anchor="middle" font-size="11" fill="#1a1a1a">+ humans on a sample</text>
<rect x="560" y="150" width="130" height="70" rx="8" fill="#e6f4ea" stroke="#3f8f5a"/>
<text x="625" y="180.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Metrics</text>
<text x="625" y="197.5" text-anchor="middle" font-size="11" fill="#1a1a1a">quality, cost, latency</text>
<rect x="740" y="150" width="150" height="70" rx="8" fill="#e6f4ea" stroke="#3f8f5a"/>
<text x="815" y="180.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Release gate</text>
<text x="815" y="197.5" text-anchor="middle" font-size="11" fill="#1a1a1a">better than last?</text>
<text x="184" y="385" text-anchor="start" font-size="11" fill="#1a1a1a">one evaluation run</text>
<text x="328.88" y="385" text-anchor="start" font-size="11" fill="#1a1a1a">gate passes: ship it</text>
<text x="486.08" y="385" text-anchor="start" font-size="11" fill="#1a1a1a">gate fails: fix and grow the test set</text>
<rect x="187" y="147" width="136" height="76" rx="10" fill="none" stroke="#d9534f" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.381;0.4286;0.5714;0.619;1" dur="4.2s" repeatCount="indefinite"/></rect>
<rect x="367" y="147" width="146" height="76" rx="10" fill="none" stroke="#d9534f" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0;1;1;0;0" keyTimes="0;0.8214;0.869;0.9524;1;1;1;1;1;1" dur="4.2s" repeatCount="indefinite"/></rect>
<rect x="557" y="147" width="136" height="76" rx="10" fill="none" stroke="#d9534f" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.2619;0.3095;0.4524;0.5;1" dur="4.2s" repeatCount="indefinite"/></rect>
<rect x="737" y="147" width="156" height="76" rx="10" fill="none" stroke="#d9534f" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.7143;0.7619;0.9048;0.9524;1" dur="4.2s" repeatCount="indefinite"/></rect>
<rect x="7" y="147" width="136" height="76" rx="10" fill="none" stroke="#e08a1e" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.4758;0.4922;0.5414;0.5577;1" dur="12.21s" repeatCount="indefinite"/></rect>
<g opacity="0"><animateMotion dur="8.4s" begin="-0s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.881;1" path="M75 170 L255 170 L440 170 L625 170 L815 170"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0298;0.8512;0.881;1" dur="8.4s" begin="-0s" repeatCount="indefinite"/><circle r="7" fill="#d9534f" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0119;0.2024;0.2143;1" dur="8.4s" repeatCount="indefinite"/>test cases</text><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.2143;0.2262;0.4226;0.4345;1" dur="8.4s" repeatCount="indefinite"/>answers</text><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.4345;0.4464;0.6429;0.6548;1" dur="8.4s" repeatCount="indefinite"/>scores</text><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.6548;0.6667;0.869;0.881;1" dur="8.4s" repeatCount="indefinite"/>pass rate 94%</text></g>
<g opacity="0"><animateMotion dur="8.4s" begin="-4.2s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.881;1" path="M75 170 L255 170 L440 170 L625 170 L815 170"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0298;0.8512;0.881;1" dur="8.4s" begin="-4.2s" repeatCount="indefinite"/><circle r="7" fill="#d9534f" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="9.98s" begin="-1.6s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.6994;1" path="M815 220 L815 290 L255 290 L255 222"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0251;0.6743;0.6994;1" dur="9.98s" begin="-1.6s" repeatCount="indefinite"/><circle r="7" fill="#2e9b5f" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-1.6s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.01;0.6212;0.6313;1" dur="9.98s" repeatCount="indefinite"/>ship</text><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-1.6s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.6313;0.6413;0.6894;0.6994;1" dur="9.98s" repeatCount="indefinite"/></text></g>
<g opacity="0"><animateMotion dur="12.21s" begin="-3.2s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.7543;1" path="M780 222 L780 330 L75 330 L75 222"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0205;0.7338;0.7543;1" dur="12.21s" begin="-3.2s" repeatCount="indefinite"/><circle r="7" fill="#e08a1e" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-3.2s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0082;0.6577;0.6658;1" dur="12.21s" repeatCount="indefinite"/>blocked: it got worse on 12 cases</text><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-3.2s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.6658;0.674;0.7461;0.7543;1" dur="12.21s" repeatCount="indefinite"/>add them to the golden set</text></g>
</svg>

**Answer:**

- **Offline evaluation** runs the golden set against a candidate
  change before it ships — catches known regressions fast, cheaply, and
  before any real user sees a bad output.
- **Online evaluation** compares variants against real, live traffic —
  shadowing a new version alongside the current one, or a canary/A/B
  split (see
  [LLM Gateway & Multi-Provider Integration §5](../apis-and-gateway/llm-gateway-multi-provider.md#5-how-would-you-ab-test-two-models-or-providers-against-each-other-in-production)
  for the statistical-significance mechanics of running this properly).
- The reason you need both: a golden set only covers the failure modes
  someone already thought to put in it — online evaluation is what
  catches the regression nobody anticipated, because real traffic always
  includes inputs a hand-built golden set didn't.
- The failure mode of skipping the offline gate specifically: a change
  that fixes one reported complaint quietly regresses three other cases
  that weren't being watched, and the first anyone hears about it is a
  user complaint in production — not a CI failure before it ever shipped.

## 5. "How do you evaluate a RAG system specifically?"

**Answer:**

- Core idea: evaluate retrieval and generation *separately*, because a
  wrong answer can come from either (see
  [RAG Pipelines & Chunking §1](../rag-and-retrieval/rag-pipelines-and-chunking.md)).
- **Retrieval metrics** need a golden set of questions, each labelled with
  the chunk(s) that contain the answer:
    - *recall@k* — the share of questions where a relevant chunk is in
      the top k results. This is the main metric: if the chunk is not
      retrieved, generation cannot recover.
    - *precision@k* — the share of the top k that is relevant (noise in the prompt).
    - *MRR (Mean Reciprocal Rank)* — the average of 1 divided by the
      rank of the first relevant chunk; rewards putting it first.
    - *nDCG (normalized Discounted Cumulative Gain)* — rewards good
      ordering when several chunks are relevant to different degrees.
- **Generation metrics** (often scored by an LLM judge, §3):
    - *Faithfulness (groundedness)* — every claim in the answer is
      supported by the retrieved context. This is the hallucination check.
    - *Answer relevance* — the answer actually addresses the question.
    - *Context relevance* — the retrieved context was useful, not noise.
    - *Correctness* against a reference answer, when you have one.
- Diagnose by quadrant: right chunks + bad answer = prompt or generation
  bug; wrong chunks = chunking, embedding, search or reranking bug.
- Build the golden set from real user questions (or logged queries), and
  add every production failure as a new case. Synthetic questions made by
  an LLM from your chunks are a cheap start but are easier than real ones.
- Gate changes to chunking, the embedding model or the reranker on these
  metrics, as in §2. Tools such as Ragas implement these metrics (check
  their current docs).

## 6. "Which tools would you use for evals and tracing today?"

**Answer:**

- Core idea: pick a tool for three jobs, which are datasets plus scoring
  runs, tracing production calls, and comparing versions. You can start
  with a plain script and a CSV before adopting any platform.
- Landscape at the time of writing (ownership changes quickly, so verify):
    - **Langfuse** — open source tracing and evals; ClickHouse acquired it
      in January 2026, and the core stays MIT-licensed and self-hostable.
    - **Promptfoo** — open source CLI for prompt tests and red-teaming;
      OpenAI announced an agreement to acquire it in March 2026 and said it
      stays open source. Check whether the deal has closed.
    - **Arize Phoenix** — open source tracing and evals; Dynatrace
      announced an agreement to acquire Arize in August 2026. Check the
      current status.
    - **LangSmith** — LangChain's commercial tracing and eval platform.
    - Also common: Ragas for RAG metrics, and eval features built into
      cloud and model-vendor consoles.
- Tracing standards: OpenTelemetry has GenAI semantic conventions, still
  marked as in development at the time of writing, so expect names to change.
- Production monitoring, tracing and guardrails continue in
  [LLM Observability & Guardrails](llm-observability-and-guardrails.md).
- Judge calls cost tokens too; a cheaper small model as judge with a
  tight rubric, validated against humans, is a common balance (see
  [Inference Serving & KV Cache](../models-and-deployment/inference-serving-and-kv-cache.md)
  for the cost of long prompts).

## 7. Interview Questions You're Likely to Get Asked

**Basics**

- "Why not trust a public benchmark score?" — expects narrow scope,
  saturation and contamination, so test on your own task,
  [§1](#1-how-do-you-know-if-a-model-is-actually-good-beyond-it-feels-smart).
- "How do you build an eval for a custom task?" — expects a golden set,
  a scoring method fitting the task, and a CI gate,
  [§2](#2-your-products-task-doesnt-look-like-a-benchmark-question-how-do-you-evaluate-it).
- "Offline versus online evaluation?" — expects golden set before ship,
  canary or A/B on live traffic after,
  [§4](#4-whats-the-difference-between-offline-and-online-evaluation-and-why-do-you-need-both).

**LLM-as-judge**

- "What biases does an LLM judge have, and how do you reduce them?" —
  expects position, verbosity and self-preference bias; randomize order,
  use a different judge, specific rubric,
  [§3](#3-whats-llm-as-judge-and-what-are-its-real-failure-modes).
- "How do you trust a judge's scores?" — expects calibrate against human
  labels, pin the judge version, anchor set,
  [§3](#3-whats-llm-as-judge-and-what-are-its-real-failure-modes).

**RAG**

- "How would you evaluate a RAG system?" — expects separate retrieval
  (recall@k, MRR) from generation (faithfulness, relevance),
  [§5](#5-how-do-you-evaluate-a-rag-system-specifically).
- "Users say answers are wrong. What do you check first?" — expects look
  at whether the right chunk was retrieved, then at faithfulness,
  [§5](#5-how-do-you-evaluate-a-rag-system-specifically).
- "Which eval tools have you used?" — expects a named tool, what it
  did for you, and awareness the landscape changes,
  [§6](#6-which-tools-would-you-use-for-evals-and-tracing-today).

---

## Code Samples

No dedicated code samples for this page — see
[LangChain Agents](../agents/langchain-agents.md#code-samples) for related
testing-harness patterns this evaluation approach plugs into.
