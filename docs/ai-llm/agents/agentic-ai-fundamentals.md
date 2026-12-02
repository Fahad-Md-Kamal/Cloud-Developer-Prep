---
title: "Agentic AI Fundamentals"
---

# Agentic AI Fundamentals

What "agentic AI" actually means, why you'd split work across multiple
agents, and how to actually build one with real API/tooling access —
before diving into coordination topologies in
[Multi-Agent Systems](multi-agent-systems.md).

!!! note "Version"
    This page reflects the state of agent tooling in December 2026.
    Vendor SDKs (Claude Agent SDK, OpenAI Agents SDK, LangChain) change
    often, so check their official docs for current APIs.

## 1. "What is agentic AI, in plain terms?"

<svg viewBox="0 40 900 360" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Live view of the agent loop: the model reads the goal and context, asks for a tool, the tool runs, its result is added to the context, and the loop repeats until the model gives a final answer" style="width:100%;max-width:900px;height:auto;display:block;margin:0 auto;font-family:sans-serif">
<circle cx="87.64" cy="388" r="6" fill="#d9534f" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="170.92" cy="388" r="6" fill="#e08a1e" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="334.28" cy="388" r="6" fill="#17a2b8" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="503.8" cy="388" r="6" fill="#2f6fdd" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="679.48" cy="388" r="6" fill="#2e9b5f" stroke="#ffffff" stroke-width="1.5"/>
<path d="M140 185 L290 185" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M490 150 L650 120" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M650 140 L490 175" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M390 230 L390 290" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M770 170 L770 250" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M75 175 L390 175" fill="none" stroke="#d9534f" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M490 145 L765 110" fill="none" stroke="#e08a1e" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M770 170 L770 250" fill="none" stroke="#c0392b" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M650 150 L490 190" fill="none" stroke="#17a2b8" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M430 230 L430 290" fill="none" stroke="#2f6fdd" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M390 120 L390 80 L75 80 L75 150" fill="none" stroke="#2e9b5f" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<rect x="10" y="150" width="130" height="70" rx="8" fill="#f0f0f0" stroke="#999"/>
<text x="75" y="180.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">User</text>
<text x="75" y="197.5" text-anchor="middle" font-size="11" fill="#1a1a1a">goal: fix the failing test</text>
<rect x="290" y="120" width="200" height="110" rx="8" fill="#fdecea" stroke="#d9534f"/>
<text x="390" y="162" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">LLM</text>
<text x="390" y="179" text-anchor="middle" font-size="11" fill="#1a1a1a">reads the context,</text>
<text x="390" y="196" text-anchor="middle" font-size="11" fill="#1a1a1a">decides the next step</text>
<rect x="650" y="60" width="230" height="110" rx="8" fill="#e8f0fe" stroke="#4a6fa5"/>
<text x="765" y="102" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Tools</text>
<text x="765" y="119" text-anchor="middle" font-size="11" fill="#1a1a1a">search, read file, run tests,</text>
<text x="765" y="136" text-anchor="middle" font-size="11" fill="#1a1a1a">edit code, call an API</text>
<rect x="290" y="290" width="200" height="70" rx="8" fill="#fff4e0" stroke="#b9822f"/>
<text x="390" y="320.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Context window</text>
<text x="390" y="337.5" text-anchor="middle" font-size="11" fill="#1a1a1a">goal + history + results</text>
<rect x="650" y="250" width="230" height="70" rx="8" fill="#e6f4ea" stroke="#3f8f5a"/>
<text x="765" y="280.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Guardrails</text>
<text x="765" y="297.5" text-anchor="middle" font-size="11" fill="#1a1a1a">permissions, limits, approval</text>
<text x="97.64" y="392" text-anchor="start" font-size="11" fill="#1a1a1a">the goal</text>
<text x="180.92" y="392" text-anchor="start" font-size="11" fill="#1a1a1a">model asks for a tool</text>
<text x="344.28" y="392" text-anchor="start" font-size="11" fill="#1a1a1a">tool result comes back</text>
<text x="513.8" y="392" text-anchor="start" font-size="11" fill="#1a1a1a">context grows each turn</text>
<text x="689.48" y="392" text-anchor="start" font-size="11" fill="#1a1a1a">done: final answer</text>
<rect x="287" y="117" width="206" height="116" rx="10" fill="none" stroke="#d9534f" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.4646;0.4961;0.5906;0.622;1" dur="6.35s" repeatCount="indefinite"/></rect>
<rect x="647" y="57" width="236" height="116" rx="10" fill="none" stroke="#e08a1e" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0;1;1;0;0" keyTimes="0;0.8495;0.9454;0.9454;1;1;1;1;1;1" dur="2.0861s" repeatCount="indefinite"/></rect>
<rect x="647" y="247" width="236" height="76" rx="10" fill="none" stroke="#c0392b" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0;1;1;0;0" keyTimes="0;0;0.0462;0.1692;0.2154;0.9846;1;1;1;1" dur="4.3333s" repeatCount="indefinite"/></rect>
<rect x="285" y="115" width="210" height="120" rx="11" fill="none" stroke="#17a2b8" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0;1;1;0;0" keyTimes="0;0;0.1312;0.4914;0.6226;0.9667;1;1;1;1" dur="1.5246s" repeatCount="indefinite"/></rect>
<rect x="287" y="287" width="206" height="76" rx="10" fill="none" stroke="#2f6fdd" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0;1;1;0;0" keyTimes="0;0.2093;0.3721;0.8372;1;1;1;1;1;1" dur="1.2286s" repeatCount="indefinite"/></rect>
<rect x="7" y="147" width="136" height="76" rx="10" fill="none" stroke="#2e9b5f" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.2276;0.2552;0.3379;0.3655;1" dur="7.25s" repeatCount="indefinite"/></rect>
<g opacity="0"><animateMotion dur="6.35s" begin="-0s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.4961;1" path="M75 175 L390 175"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0394;0.4567;0.4961;1" dur="6.35s" begin="-0s" repeatCount="indefinite"/><circle r="7" fill="#d9534f" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0157;0.4803;0.4961;1" dur="6.35s" repeatCount="indefinite"/>fix the failing test</text></g>
<g opacity="0"><animateMotion dur="4.1722s" begin="-0.8s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.6644;1" path="M490 145 L765 110"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0532;0.6113;0.6644;1" dur="4.1722s" begin="-0.8s" repeatCount="indefinite"/><circle r="7" fill="#e08a1e" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0.8s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.024;0.6405;0.6644;1" dur="4.1722s" repeatCount="indefinite"/>tool&#95;use: run&#95;tests()</text></g>
<g opacity="0"><animateMotion dur="4.1722s" begin="-2.8861s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.6644;1" path="M490 145 L765 110"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0532;0.6113;0.6644;1" dur="4.1722s" begin="-2.8861s" repeatCount="indefinite"/><circle r="7" fill="#e08a1e" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="4.3333s" begin="-1.2s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.3077;1" path="M770 170 L770 250"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0246;0.2831;0.3077;1" dur="4.3333s" begin="-1.2s" repeatCount="indefinite"/><circle r="7" fill="#c0392b" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-1.2s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0231;0.2846;0.3077;1" dur="4.3333s" repeatCount="indefinite"/>check before running</text></g>
<g opacity="0"><animateMotion dur="3.0492s" begin="-1.5s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.5409;1" path="M650 150 L490 190"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0433;0.4976;0.5409;1" dur="3.0492s" begin="-1.5s" repeatCount="indefinite"/><circle r="7" fill="#17a2b8" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-1.5s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0328;0.5081;0.5409;1" dur="3.0492s" repeatCount="indefinite"/>tool&#95;result: 1 failed</text></g>
<g opacity="0"><animateMotion dur="3.0492s" begin="-3.0246s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.5409;1" path="M650 150 L490 190"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0433;0.4976;0.5409;1" dur="3.0492s" begin="-3.0246s" repeatCount="indefinite"/><circle r="7" fill="#17a2b8" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="2.4571s" begin="-0.4s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.3488;1" path="M430 230 L430 290"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0279;0.3209;0.3488;1" dur="2.4571s" begin="-0.4s" repeatCount="indefinite"/><circle r="7" fill="#2f6fdd" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0.4s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0407;0.3081;0.3488;1" dur="2.4571s" repeatCount="indefinite"/>append to context</text></g>
<g opacity="0"><animateMotion dur="2.4571s" begin="-1.6286s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.3488;1" path="M430 230 L430 290"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0279;0.3209;0.3488;1" dur="2.4571s" begin="-1.6286s" repeatCount="indefinite"/><circle r="7" fill="#2f6fdd" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="7.25s" begin="-2.4s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.5862;1" path="M390 120 L390 80 L75 80 L75 150"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0345;0.5517;0.5862;1" dur="7.25s" begin="-2.4s" repeatCount="indefinite"/><circle r="7" fill="#2e9b5f" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-2.4s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0138;0.5724;0.5862;1" dur="7.25s" repeatCount="indefinite"/>final answer: fixed and tests pass</text></g>
</svg>

**Answer:**

- A single LLM call is one-shot — prompt in, response out, done.
- An **agent** wraps the LLM in a loop that can act and observe, not
  just respond.
- The loop: **Reason** (decide what to do next) → **Act** (call a
  tool) → **Observe** (see the result) → repeat until the goal is done.
- "Agentic" means the LLM decides how many steps to take and in what
  order — you don't hard-code the sequence yourself.

**Core building blocks:**

- **LLM** — the reasoning engine deciding what happens next.
- **Tools** — what the agent can actually do (run code, query a DB,
  call an API, edit a file).
- **Memory/context** — what it remembers as it works through the task.
- **Orchestrator** — the code driving the loop and enforcing stop
  conditions, so it doesn't run forever or spiral on a bad decision.

**Likely follow-up — "give a concrete example."**

- A coding agent: read a file → decide what's wrong → run a build →
  observe the error → fix it → repeat until the build passes.

**Likely follow-up — "is the model actually *deciding* to call a tool, or
just predicting text?"**

- Just predicting text — there's no separate decision-making step
  bolted onto the model. Tool-calling uses the exact same
  next-token-prediction mechanism as generating a sentence; the model
  has simply been fine-tuned to recognize when a structured,
  schema-matching output is the most probable thing to generate next,
  given the current context and the tools it's been told are available.
- That's worth knowing because it explains real failure modes: a vague
  or overlapping tool description confuses the pattern match the same
  way an ambiguous prompt confuses any other generation, and nothing
  inside generation itself checks "does this tool actually exist"
  before those tokens come out — that check happens in the calling
  code, after the fact.
- See [How LLMs Actually Work §6](../fundamentals/how-llms-actually-work.md#6-when-an-agent-decides-to-call-a-tool-is-it-actually-reasoning-about-that-decision)
  for the full mechanism.
- In API terms: the model returns a `tool_use` block, your code (or an SDK
  helper) runs the tool, and you send back a `tool_result`. Several
  tool calls can arrive in one turn, and all results go back together.
  See
  [Tool Calling and Structured Outputs](../prompting-and-context/tool-calling-and-structured-outputs.md).

**Likely follow-up — "what does the loop look like in code?"**

```python
messages = [{"role": "user", "content": task}]
for _ in range(MAX_STEPS):                      # hard stop condition
    reply = call_model(messages, tools=TOOLS)   # any provider's API
    messages.append(reply.as_message())
    calls = reply.tool_calls
    if not calls:                               # no tool requested: done
        break
    messages.append(run_tools(calls))           # observe: results go back
```

- The loop ends when the model stops asking for tools. Your code adds
  the safety limits: a step cap, a cost budget, and approval gates.
- Modern SDKs hide this loop, but it is still this loop underneath.

## 2. "Why split into multiple agents instead of one?"

**Answer — reasons to split:**

- One agent juggling everything means mixed context and one bloated
  system prompt.
- Splitting gives each agent a narrow job — a focused prompt, a
  focused tool set.
- Independent sub-tasks can run in parallel instead of serially.
- A separate reviewer/critic agent gives real independent checking —
  a single agent reviewing its own output tends to rubber-stamp itself.

**Common coordination patterns, at a glance:**

- **Orchestrator/manager** — one lead agent delegates to workers,
  merges results. Easiest to debug.
- **Pipeline** — sequential handoff, A's output feeds B feeds C. Good
  for ordered stages.
- **Conversational/peer** — agents talk to each other until they
  converge. Most flexible, hardest to bound.

**The main risk:**

- Debugging is harder than a single agent — if agent B misreads agent
  A's output, you get a confidently wrong result with no obvious
  failure point.
- Default to orchestrator/pipeline unless the task genuinely needs
  open-ended negotiation between agents.

For the full breakdown of these patterns, their trade-offs, and how to
debug a multi-agent loop that won't converge, see
[Multi-Agent Systems](multi-agent-systems.md).

## 3. "I have a Claude subscription through my organization — how do I actually build multiple agents?"

**Answer — first, check which access you actually have:**

- A **claude.ai seat** (Pro/Team/Enterprise) is chat-UI access only.
- It does **not** let you write code that calls Claude programmatically.
- **API access** (console.anthropic.com, billed by token usage) is
  separate — that's what you need to actually build agents in code.
- Ask your org whether you have both, or just the chat seat — this is
  a common gap.

**Once you have API access, three practical paths:**

- **Claude Code** (an agent orchestration tool from Anthropic)
    - Already has multi-agent orchestration built in.
    - Spawns subagents with their own context and tools.
    - Runs scripted, deterministic multi-agent pipelines.
    - Needs zero extra setup if the goal is "get agentic workflows
      running," not "build a custom product."
    - Its own tool/resource access to external systems runs on
      [Model Context Protocol](model-context-protocol.md) — worth
      knowing as the concrete, real-world example of that standard.
- **Claude Agent SDK** (Python: `claude-agent-sdk`, TypeScript:
  `@anthropic-ai/claude-agent-sdk`)
    - Claude Code packaged as a library, so you get the same agent loop
      (built-in tools, context management, subagents, permissions) in
      your own code. You host it.
    - Anthropic also offers **Managed Agents** (beta at the time of
      writing), where Anthropic hosts the agent loop and a sandbox for
      you. Check Anthropic's docs for current status.
    - You write the tools and orchestration logic yourself.
    - Full control, no extra abstractions to learn — a natural fit for
      a Python background.
- **Frameworks on top of the API**
    - LangChain/LangGraph, the OpenAI Agents SDK, Microsoft Agent
      Framework (successor to AutoGen), CrewAI.
    - Add ready-made agent/tool/memory abstractions and coordination
      primitives.
    - Cost: another layer of framework-specific convention to learn.
    - The **OpenAI Agents SDK** (Python and TypeScript) is the same idea
      from OpenAI: agents, handoffs, guardrails, sessions and tracing.
    - See [LangChain Agents](langchain-agents.md) and
      [Autogen: Multi-Agent Orchestration](autogen-orchestration.md)
      (AutoGen is now in maintenance mode) for the concrete APIs.

| Pros | Cons / Trade-offs |
|---|---|
| Claude Code: zero setup, already running | Less control — tied to its own orchestration model |
| Agent SDK: full control, minimal abstraction | You build the tools, memory, and orchestration yourself |
| Frameworks (LangChain/OpenAI Agents SDK/CrewAI): fastest to a working prototype | Another abstraction layer, framework-specific conventions to learn |

## 4. "What does a production agent need beyond the basic loop?"

**Answer:**

- A demo agent is the loop. A production agent adds four controls around it.
- **Context management** — long tasks fill the context window.
    - Trim or clear old tool results, summarize old turns
      (compaction), or move facts into external memory.
    - Anthropic offers server-side compaction and context editing
      (beta at the time of writing); LangChain has summarization
      middleware ([LangChain Agents §3](langchain-agents.md)).
    - See
      [Context Engineering and Agent Memory](../prompting-and-context/context-engineering-and-agent-memory.md).
- **Human approval** — pause before irreversible actions (sending
  email, deleting data, spending money).
    - Both the Claude Agent SDK (permission modes) and LangChain
      (`HumanInTheLoopMiddleware`) support this.
- **Limits** — step cap, token or cost budget, timeout per tool.
- **Observability** — a trace of every model call and tool call, so you
  can see why it went wrong. See
  [LLM Observability and Guardrails](../evaluation-and-operations/llm-observability-and-guardrails.md).
- Plain tools are the base. Standard tools from other teams arrive via
  [MCP](model-context-protocol.md).

## 5. "How do you evaluate an agent?"

**Answer:**

- Agents are harder to test than single calls: the path varies, and one
  early mistake compounds.
- Check three things:
    - **Outcome** — did the final state match the goal (tests pass, the
      right record changed)?
    - **Trajectory** — were the tool calls sensible, in a reasonable
      number of steps?
    - **Cost and latency** — tokens and wall-clock time per task.
- Build a small set of realistic tasks with a pass/fail check each, run
  them on every prompt, model or tool change, and keep failing traces
  as new test cases.
- Run each task several times: the same agent can pass and fail on the
  same input.
- See [Evaluating LLM Output](../evaluation-and-operations/evaluating-llm-output.md).

## 6. Interview Questions You're Likely to Get Asked

**Fundamentals**

- "What makes something an agent rather than a single LLM call?" -
  expects a loop where the model chooses tool calls until done,
  [§1](#1-what-is-agentic-ai-in-plain-terms).
- "Does the model actually execute the tool?" - expects no: it emits a
  structured request, and your code runs it and returns the result,
  [§1](#1-what-is-agentic-ai-in-plain-terms).

**Design**

- "When would you use several agents instead of one?" - expects
  separate roles, parallel work or an independent reviewer, and a
  single agent otherwise,
  [§2](#2-why-split-into-multiple-agents-instead-of-one).
- "Build with a framework or the vendor SDK?" - expects SDK for control
  and fewer layers, framework for speed to prototype and built-in
  durability,
  [§3](#3-i-have-a-claude-subscription-through-my-organization-how-do-i-actually-build-multiple-agents).
- "How do you stop an agent running forever or doing something
  harmful?" - expects step and cost limits, human approval gates and
  least-privilege tools,
  [§4](#4-what-does-a-production-agent-need-beyond-the-basic-loop).
- "How do you test an agent?" - expects outcome, trajectory and cost
  checks on a fixed task set, run repeatedly,
  [§5](#5-how-do-you-evaluate-an-agent).

---

## Code Samples

No dedicated code samples yet for this section.
