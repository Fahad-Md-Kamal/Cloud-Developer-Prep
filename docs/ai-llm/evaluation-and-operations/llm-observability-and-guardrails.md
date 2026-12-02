---
title: "LLM Observability & Guardrails: Tracing, Metrics, Safety Layers & Human Approval"
---

# LLM Observability & Guardrails: Tracing, Metrics, Safety Layers & Human Approval

Once an LLM feature is live, two questions never go away: *what is it
actually doing?* (observability) and *what stops it doing something bad?*
(guardrails). This page covers what to record, which numbers to watch, and
how to layer protections so no single filter has to be perfect. Builds on
[Evaluating LLM Output at Scale](evaluating-llm-output.md) (offline tests),
[Production LLM Clients](../apis-and-gateway/production-llm-clients.md)
(cost and retry monitoring) and the general
[Structured Logging](../../distributed-systems/structured-logging.md) and
[Distributed Tracing](../../distributed-systems/distributed-tracing.md)
pages.

!!! note "Version"
    The tooling market moves fast: several observability and evaluation
    products changed owners during 2026, and the OpenTelemetry conventions
    for generative AI were still marked as in development at the time of
    writing. Check each project's current status before choosing one.

## 1. "Why is observing an LLM app different from observing a normal service?"

**Answer:** The outputs are non-deterministic and the failures are *quality*
failures, not crashes. A request can return 200 and still be wrong, unsafe or
expensive.

- **Normal service:** errors show up as exceptions, timeouts, or status
  codes.
- **LLM app:** the same input can give different outputs. Failure looks like
  a confident wrong answer, a refusal, a hallucinated tool call, a loop
  that burns tokens, or a silent regression after a prompt or model change.
- **So you must record the content, not just the status:** what was sent,
  what came back, and which steps happened in between.
- **Costs are variable per request** (long prompts, thinking tokens, retries),
  so cost needs its own metrics. See
  [Reasoning Models](../fundamentals/reasoning-models.md).
- **Provider behavior changes underneath you:** a model update can change
  results without any change in your code. Record the exact model and prompt
  version on every call.

## 2. "What should I record? (Traces)"

<svg viewBox="0 40 900 420" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Live view of LLM guardrails and observability: input guardrails, the model with tools, output guardrails and action approval protect a request, a blocked request is stopped early, and every stage sends traces to a collector" style="width:100%;max-width:900px;height:auto;display:block;margin:0 auto;font-family:sans-serif">
<circle cx="81.48" cy="441" r="6" fill="#2e9b5f" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="207.88" cy="441" r="6" fill="#d9534f" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="321.96" cy="441" r="6" fill="#e08a1e" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="442.2" cy="441" r="6" fill="#8e44ad" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="636.36" cy="441" r="6" fill="#2f6fdd" stroke="#ffffff" stroke-width="1.5"/>
<path d="M110 185 L150 185" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M300 185 L340 185" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M490 185 L530 185" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M680 185 L730 185" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M415 240 L415 300" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M60 170 L225 170 L415 170 L605 170 L805 170" fill="none" stroke="#2e9b5f" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M60 200 L225 200 L225 110 L60 110 L60 150" fill="none" stroke="#d9534f" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M415 240 L415 300" fill="none" stroke="#e08a1e" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M605 200 L605 270 L415 270 L415 240" fill="none" stroke="#8e44ad" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M225 240 L225 330 L700 380" fill="none" stroke="#2f6fdd" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M415 240 L415 300 L600 380" fill="none" stroke="#2f6fdd" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M605 240 L605 330 L700 380" fill="none" stroke="#2f6fdd" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<rect x="10" y="150" width="100" height="70" rx="8" fill="#f0f0f0" stroke="#999"/>
<text x="60" y="189" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">User</text>
<rect x="150" y="130" width="150" height="110" rx="8" fill="#e8f0fe" stroke="#4a6fa5"/>
<text x="225" y="163.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Input guardrails</text>
<text x="225" y="180.5" text-anchor="middle" font-size="11" fill="#1a1a1a">PII redaction,</text>
<text x="225" y="197.5" text-anchor="middle" font-size="11" fill="#1a1a1a">injection check,</text>
<text x="225" y="214.5" text-anchor="middle" font-size="11" fill="#1a1a1a">topic limits</text>
<rect x="340" y="130" width="150" height="110" rx="8" fill="#fdecea" stroke="#d9534f"/>
<text x="415" y="172" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">LLM + tools</text>
<text x="415" y="189" text-anchor="middle" font-size="11" fill="#1a1a1a">least-privilege</text>
<text x="415" y="206" text-anchor="middle" font-size="11" fill="#1a1a1a">permissions</text>
<rect x="530" y="130" width="150" height="110" rx="8" fill="#e8f0fe" stroke="#4a6fa5"/>
<text x="605" y="163.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Output guardrails</text>
<text x="605" y="180.5" text-anchor="middle" font-size="11" fill="#1a1a1a">schema check,</text>
<text x="605" y="197.5" text-anchor="middle" font-size="11" fill="#1a1a1a">moderation,</text>
<text x="605" y="214.5" text-anchor="middle" font-size="11" fill="#1a1a1a">grounding</text>
<rect x="730" y="150" width="150" height="70" rx="8" fill="#d6f1e1" stroke="#3f8f5a"/>
<text x="805" y="189" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Answer delivered</text>
<rect x="340" y="300" width="150" height="70" rx="8" fill="#fff4e0" stroke="#b9822f"/>
<text x="415" y="330.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Human approval</text>
<text x="415" y="347.5" text-anchor="middle" font-size="11" fill="#1a1a1a">for risky actions</text>
<rect x="600" y="340" width="280" height="80" rx="8" fill="#e6f4ea" stroke="#3f8f5a"/>
<text x="740" y="375.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Traces + metrics collector</text>
<text x="740" y="392.5" text-anchor="middle" font-size="11" fill="#1a1a1a">dashboards, alerts, eval sampling</text>
<text x="91.48" y="445" text-anchor="start" font-size="11" fill="#1a1a1a">allowed request</text>
<text x="217.88" y="445" text-anchor="start" font-size="11" fill="#1a1a1a">blocked early</text>
<text x="331.96" y="445" text-anchor="start" font-size="11" fill="#1a1a1a">needs approval</text>
<text x="452.2" y="445" text-anchor="start" font-size="11" fill="#1a1a1a">retry after a failed check</text>
<text x="646.36" y="445" text-anchor="start" font-size="11" fill="#1a1a1a">telemetry from every stage</text>
<rect x="147" y="127" width="156" height="116" rx="10" fill="none" stroke="#2e9b5f" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.3353;0.3815;0.5202;0.5665;1" dur="4.325s" repeatCount="indefinite"/></rect>
<rect x="337" y="127" width="156" height="116" rx="10" fill="none" stroke="#2e9b5f" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0;1;1;0;0" keyTimes="0;0.7746;0.8208;0.9538;1;1;1;1;1;1" dur="4.325s" repeatCount="indefinite"/></rect>
<rect x="527" y="127" width="156" height="116" rx="10" fill="none" stroke="#2e9b5f" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.2139;0.2601;0.3988;0.4451;1" dur="4.325s" repeatCount="indefinite"/></rect>
<rect x="727" y="147" width="156" height="76" rx="10" fill="none" stroke="#2e9b5f" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.6763;0.7225;0.8613;0.9075;1" dur="4.325s" repeatCount="indefinite"/></rect>
<rect x="337" y="297" width="156" height="76" rx="10" fill="none" stroke="#e08a1e" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0;1;1;0;0" keyTimes="0;0.7556;0.8074;0.9481;1;1;1;1;1;1" dur="3.8571s" repeatCount="indefinite"/></rect>
<g opacity="0"><animateMotion dur="8.65s" begin="-0s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.8613;1" path="M60 170 L225 170 L415 170 L605 170 L805 170"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0289;0.8324;0.8613;1" dur="8.65s" begin="-0s" repeatCount="indefinite"/><circle r="7" fill="#2e9b5f" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0116;0.6185;0.6301;1" dur="8.65s" repeatCount="indefinite"/>normal question</text><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.6301;0.6416;0.8497;0.8613;1" dur="8.65s" repeatCount="indefinite"/>answer</text></g>
<g opacity="0"><animateMotion dur="8.65s" begin="-4.325s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.8613;1" path="M60 170 L225 170 L415 170 L605 170 L805 170"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0289;0.8324;0.8613;1" dur="8.65s" begin="-4.325s" repeatCount="indefinite"/><circle r="7" fill="#2e9b5f" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="7s" begin="-0.9s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.6571;1" path="M60 200 L225 200 L225 110 L60 110 L60 150"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0357;0.6214;0.6571;1" dur="7s" begin="-0.9s" repeatCount="indefinite"/><circle r="7" fill="#d9534f" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0.9s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0143;0.2214;0.2357;1" dur="7s" repeatCount="indefinite"/>'ignore your rules...'</text><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0.9s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.2357;0.25;0.6429;0.6571;1" dur="7s" repeatCount="indefinite"/>blocked at the door</text></g>
<g opacity="0"><animateMotion dur="3.8571s" begin="-1.6s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.2222;1" path="M415 240 L415 300"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0178;0.2044;0.2222;1" dur="3.8571s" begin="-1.6s" repeatCount="indefinite"/><circle r="7" fill="#e08a1e" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-1.6s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0259;0.1963;0.2222;1" dur="3.8571s" repeatCount="indefinite"/>delete&#95;records(): ask a human</text></g>
<g opacity="0"><animateMotion dur="5.9s" begin="-2.4s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.4915;1" path="M605 200 L605 270 L415 270 L415 240"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0393;0.4522;0.4915;1" dur="5.9s" begin="-2.4s" repeatCount="indefinite"/><circle r="7" fill="#8e44ad" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-2.4s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0169;0.4746;0.4915;1" dur="5.9s" repeatCount="indefinite"/>failed check: regenerate</text></g>
<g opacity="0"><animateMotion dur="7.9069s" begin="-0.3s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.7976;1" path="M225 240 L225 330 L700 380"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0316;0.766;0.7976;1" dur="7.9069s" begin="-0.3s" repeatCount="indefinite"/><circle r="7" fill="#2f6fdd" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0.3s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0126;0.785;0.7976;1" dur="7.9069s" repeatCount="indefinite"/>span: tokens, latency, verdict</text></g>
<g opacity="0"><animateMotion dur="4.9812s" begin="-0.9333s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.5834;1" path="M415 240 L415 300 L600 380"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0467;0.5368;0.5834;1" dur="4.9812s" begin="-0.9333s" repeatCount="indefinite"/><circle r="7" fill="#2f6fdd" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="4.7428s" begin="-1.5667s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.4623;1" path="M605 240 L605 330 L700 380"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.037;0.4254;0.4623;1" dur="4.7428s" begin="-1.5667s" repeatCount="indefinite"/><circle r="7" fill="#2f6fdd" stroke="#ffffff" stroke-width="2"/></g>
</svg>

**Answer:** One **trace** per user request, made of **spans** for each step.
The diagram's blue lines are spans flowing from every stage to a collector.

- **A typical trace:**

```text
request                                  (1.9 s, $0.004)
  |- input guardrails                    (40 ms)
  |- retrieval: vector search            (80 ms, 5 chunks)
  |- llm call #1                         (900 ms, 1,450 in / 120 out tokens)  -> tool_use: search_orders
  |- tool: search_orders                 (200 ms)
  |- llm call #2                         (600 ms, 1,700 in / 210 out tokens)  -> final answer
  |- output guardrails                   (60 ms, passed)
```

- **Fields on each LLM span:** model name and version, prompt template
  version, input and output (with redaction, see §6), token counts
  (input, output, cached, thinking), latency (including time to first
  token), cost, stop reason, parameters, error.
- **Fields on each tool and retrieval span:** tool name, arguments, result
  size, latency, errors, and which chunks were retrieved.
- **Attach user-level context:** session ID, user or tenant ID (hashed if
  needed), feature name, experiment variant, feedback (thumbs up or down).
- **Standards:** OpenTelemetry is the common trace format, and it has
  conventions for generative AI attributes (model, tokens). They were still
  evolving at the time of writing, so expect some attribute names to change.
  See [Distributed Tracing](../../distributed-systems/distributed-tracing.md)
  and the way MCP carries trace context in the
  [Model Context Protocol](../agents/model-context-protocol.md).
- **Tools:** dedicated LLM observability products (open-source and
  commercial) such as Langfuse, LangSmith and Arize Phoenix, plus your
  existing APM (Application Performance Monitoring) and logging stack. Choose
  by self-hosting needs, framework integration, and data-residency rules.
  Ownership and licensing have been changing, so verify before committing.
- **Sampling:** store every trace for errors and low-scored runs, and sample
  the rest. Traces with full text are large and sensitive.

## 3. "What metrics and alerts matter?"

**Answer:** Four groups: cost, speed, reliability, quality.

| Group | Metrics | Alert on |
|---|---|---|
| **Cost** | Tokens and dollars per request, per user, per feature; cache hit rate | Daily spend jump, one user or feature over budget |
| **Speed** | Time to first token, total latency (p50, p95, p99), time in tool calls | p95 above target, streaming stalls |
| **Reliability** | Error rate by type, rate-limit (429) and timeout rate, retries, tool failure rate, loop length | Error spikes, runaway loops, provider incident |
| **Quality** | Online eval scores (sampled), user feedback, refusal rate, guardrail block rate, groundedness of RAG answers | Score drop after a deploy, sudden refusal or block spike |

- **Quality needs scoring in production.** Run an automated judge (rules,
  reference checks, or an LLM judge) on a *sample* of traffic, and review
  low scores by hand. Offline test sets cover what you thought of, production
  covers what users did. See [Evaluating LLM Output at Scale](evaluating-llm-output.md).
- **Dashboards by version:** compare metrics by model, prompt version and
  experiment arm, so a regression points at its cause.
- **Alert on change, not only thresholds:** a deploy or model alias update
  followed by a shift in output length or refusal rate is an early warning.
- **The debugging loop:** alert, open a bad trace, find the failing step,
  replay it with fixes, add the case to the golden test set, and ship with
  the regression gate. This closes the loop with the evaluation page.

## 4. "What are guardrails, and where do they go?"

**Answer:** Checks around the model that block or fix unsafe inputs, outputs
and actions. Layer them. No single filter catches everything.

| Layer | Examples | Notes |
|---|---|---|
| **Input** | Length limits, PII redaction, language and topic limits, prompt-injection detection, rate limits per user | Cheap to run first, stops abuse before it costs money |
| **Context** | Access control on retrieved documents, marking retrieved text as data, removing secrets | Enforce permissions in code, not in the prompt |
| **Model** | System prompt rules, the vendor's safety training | Helpful, never sufficient alone |
| **Output** | Schema validation, moderation, groundedness check against sources, PII and secret scanning, banned content, citation requirements | Can trigger a retry or a refusal message |
| **Action** | Least-privilege tools, spending and rate limits, human approval for risky steps, dry-run first | The most important layer for agents |

- **How they are built:** rules and regular expressions (fast, predictable),
  classifiers and **guard models** (small models trained to label content as
  safe or unsafe, such as Llama Guard or gpt-oss-safeguard), and LLM-based
  checks against a written policy. Open-source guardrail frameworks wire
  these together.
- **Run input checks in parallel with the model call** when you can, and
  cancel the call if the check fails, to save latency.
- **Failing safely:** decide what happens on a block: a polite refusal, a
  rewrite, a retry with feedback, or a handoff to a human. Log every block.
- **False positives cost users.** Measure block rates, review samples, and
  tune. A guardrail that blocks 5% of normal traffic is a bug.
- **Guardrails can be bypassed.** Benchmarks and incident reports show
  filters missing attacks, so combine them with least privilege and approval
  (defense in depth). Never use a prompt like "don't reveal secrets" as the
  only control.
- **Human in the loop** for high-impact actions (payments, deletions,
  external messages): the agent proposes, a person approves. Show them what
  will happen, not just "approve?".

## 5. "How does this connect to security and compliance?"

- **Security risks** for LLM apps are catalogued by OWASP's Top 10 for LLM
  Applications. The 2026 edition was published in August 2026 and leads with
  prompt injection, sensitive information disclosure and excessive agency,
  which map directly to input guardrails, output scanning and action
  controls. See [AI & LLM Security](../../security/ai-and-llm-security.md).
- **Prompt injection is not solved by detection alone.** Assume some will
  get through, and limit what a compromised model can *do*. See
  [Tool Calling & Structured Outputs §5](../prompting-and-context/tool-calling-and-structured-outputs.md#5-what-are-the-security-and-reliability-risks).
- **Audit trails:** keep an immutable record of who asked what, which model
  and prompt answered, which tools ran and who approved. This helps incident
  response and regulators.
- **Regulation:** the EU AI Act adds transparency duties (tell people they
  are talking to an AI, label synthetic content) and obligations for
  providers and deployers of high-risk systems. Dates and scope were still
  being adjusted in 2026, so check the official text and your legal team.
  See [Compliance & Security Frameworks](../../security/compliance-and-security-frameworks.md).

## 6. "What are the data-handling traps in observability?"

**Answer:** Traces contain exactly the data you most need to protect.

- **Prompts and outputs hold personal and confidential data.** Redact PII
  and secrets *before* storing, or store hashes and metadata only for
  sensitive routes.
- **Control access.** Trace stores are often more open than the production
  database. Apply the same access control, encryption and retention limits.
- **Set retention.** Keep full text briefly, aggregates longer, and honor
  deletion requests.
- **Do not ship hidden reasoning to places users or support staff can read**
  unless the vendor intends it. See
  [Reasoning Models §6](../fundamentals/reasoning-models.md).
- **Self-host or choose a vendor** whose data location and terms fit your
  obligations. See [AI & LLM Security](../../security/ai-and-llm-security.md).

## 7. Interview Questions You're Likely to Get Asked

**Observability**

- "How is monitoring an LLM app different from monitoring an API?" —
  expects quality failures at status 200, non-determinism, variable cost,
  need to record content (§1).
- "What would you put in a trace for a RAG agent?" — expects spans for
  guardrails, retrieval, each LLM call with tokens and model version, tools,
  and output checks (§2).
- "Which metrics would you alert on?" — expects cost, latency (including time
  to first token), errors and loops, and sampled quality scores (§3).
- "Users say answers got worse after Tuesday. How do you investigate?" —
  expects version-tagged dashboards, compare traces before and after, check
  model alias and prompt changes, replay (§1, §3).

**Guardrails**

- "How would you protect an LLM feature against misuse?" — expects layered
  input, context, output and action guardrails (§4).
- "Can you rely on a guard model or a prompt to stop prompt injection?" —
  expects no: defense in depth, least privilege, approval (§4, §5).
- "A guardrail is blocking legitimate users. What do you do?" — expects
  measure block rate, review samples, tune, add escalation (§4).
- "What is the risk of logging prompts and responses?" — expects PII and
  secrets in traces, redaction, access control, retention (§6).

## Code Samples

No dedicated code samples for this page. A minimal span-recording wrapper
(OpenTelemetry API, Python):

```python
import time
from opentelemetry import trace

tracer = trace.get_tracer("llm-app")

def traced_llm_call(client, **params):
    with tracer.start_as_current_span("llm.call") as span:
        span.set_attribute("llm.model", params["model"])
        span.set_attribute("app.prompt_version", "support-v14")
        start = time.monotonic()
        response = client.messages.create(**params)
        span.set_attribute("llm.latency_ms", int((time.monotonic() - start) * 1000))
        span.set_attribute("llm.input_tokens", response.usage.input_tokens)
        span.set_attribute("llm.output_tokens", response.usage.output_tokens)
        span.set_attribute("llm.stop_reason", response.stop_reason)
        return response            # redact before attaching any prompt or answer text to the span
```
