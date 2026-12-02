---
title: "Multi-Agent Systems"
---

# Multi-Agent Systems

When and how to split a task across multiple cooperating LLM agents
instead of one — the coordination topologies that show up in practice
(sequential handoff, hierarchical/supervisor, peer-to-peer), their
trade-offs, and how to debug one that isn't working. For a concrete
framework built around one of these topologies, see
[Autogen: Multi-Agent Orchestration](autogen-orchestration.md)
(AutoGen is now in maintenance mode; that page maps its ideas to
current frameworks).

!!! note "Version"
    This page reflects frameworks and practice as of December 2026.
    Framework names and APIs change quickly, so check the official docs.

## 1. "When does a task actually need multiple agents instead of one well-prompted agent with tools?"

**Answer:**

- Default to a single agent — it's simpler to build, cheaper to run,
  and easier to debug/test, since there's one prompt and one linear
  trace to reason about.
- Multi-agent decomposition earns its complexity when a task genuinely
  needs **role separation a single prompt can't hold at once**:
    - Distinct responsibilities that benefit from different system
      prompts or different tools.
    - An adversarial/critical relationship between roles (a writer and
      a reviewer, a planner and an executor).
- It also helps when a task is naturally **parallelizable** —
  independent sub-tasks that don't depend on each other's output can
  run as separate agents concurrently instead of one agent working
  through them serially.
- Warning sign you've reached for multi-agent too early: the "agents"
  are just sequential prompts with no real disagreement, parallelism,
  or specialization between them.
    - That's a single agent with several steps wearing an
      unnecessarily expensive costume.
    - Each additional agent is another LLM call (or several) added to
      every task, and non-determinism compounds with each additional
      model in the loop.

**Likely follow-up — "give a concrete example where a single agent
genuinely can't do the job as well."**

- Code generation with self-correction: one agent that both writes
  code and judges its own correctness tends to be overly agreeable
  with its own output — the same failure mode as asking someone to
  review their own work.
- Splitting into a coder and a separate critic (or an execution step
  that reports back real errors) gives an actual independent check,
  not just the same model re-reading its own answer in a different
  turn of the same context.
- This is also the core case
  [Autogen](autogen-orchestration.md) was built around.

| Pros | Cons / Trade-offs |
|---|---|
| Role specialization gives each agent a focused prompt/tool set instead of one overloaded prompt | Every additional agent is more LLM calls, more cost, and more latency per task |
| Independent sub-tasks can run in parallel across agents instead of serially in one | More non-determinism — the emergent interaction between agents is harder to test than one scripted flow |
| A separate critic/reviewer agent gives real independent checking a self-reviewing single agent can't | Easy to over-decompose a task that a single well-prompted agent would have handled fine |

## 2. "What are the common ways to structure how multiple agents talk to each other, and how do you pick one?"

<svg viewBox="0 0 900 420" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Live view of a multi-agent system: an orchestrator splits a task among specialist agents that work in parallel, results flow back, a reviewer agent can send work back, and a shared state holds the plan" style="width:100%;max-width:900px;height:auto;display:block;margin:0 auto;font-family:sans-serif">
<circle cx="156.88" cy="401" r="6" fill="#d9534f" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="234" cy="401" r="6" fill="#2f6fdd" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="329.6" cy="401" r="6" fill="#e08a1e" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="394.4" cy="401" r="6" fill="#8e44ad" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="465.36" cy="401" r="6" fill="#2e9b5f" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="573.28" cy="401" r="6" fill="#c0392b" stroke="#ffffff" stroke-width="1.5"/>
<path d="M390 185 L560 75" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M390 185 L560 195" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M390 185 L560 315" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M295 230 L295 320" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M750 195 L790 195" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M65 185 L200 185" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M65 175 L295 175" fill="none" stroke="#d9534f" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M390 170 L655 75" fill="none" stroke="#2f6fdd" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M655 90 L390 200" fill="none" stroke="#2e9b5f" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M390 178 L655 195" fill="none" stroke="#e08a1e" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M655 210 L390 208" fill="none" stroke="#2e9b5f" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M390 186 L655 315" fill="none" stroke="#8e44ad" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M655 330 L390 216" fill="none" stroke="#2e9b5f" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M750 190 L790 190" fill="none" stroke="#17a2b8" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M795 235 L795 280 L390 280 L300 230" fill="none" stroke="#c0392b" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M295 230 L295 320" fill="none" stroke="#7a7a7a" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<rect x="10" y="150" width="110" height="70" rx="8" fill="#f0f0f0" stroke="#999"/>
<text x="65" y="180.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Task</text>
<text x="65" y="197.5" text-anchor="middle" font-size="11" fill="#1a1a1a">build the report</text>
<rect x="200" y="140" width="190" height="90" rx="8" fill="#fdecea" stroke="#d9534f"/>
<text x="295" y="172" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Orchestrator</text>
<text x="295" y="189" text-anchor="middle" font-size="11" fill="#1a1a1a">plans, delegates,</text>
<text x="295" y="206" text-anchor="middle" font-size="11" fill="#1a1a1a">merges results</text>
<rect x="560" y="40" width="190" height="70" rx="8" fill="#e6f4ea" stroke="#3f8f5a"/>
<text x="655" y="70.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Researcher agent</text>
<text x="655" y="87.5" text-anchor="middle" font-size="11" fill="#1a1a1a">web search tool</text>
<rect x="560" y="160" width="190" height="70" rx="8" fill="#e6f4ea" stroke="#3f8f5a"/>
<text x="655" y="190.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Coder agent</text>
<text x="655" y="207.5" text-anchor="middle" font-size="11" fill="#1a1a1a">code execution tool</text>
<rect x="560" y="280" width="190" height="70" rx="8" fill="#e6f4ea" stroke="#3f8f5a"/>
<text x="655" y="310.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Writer agent</text>
<text x="655" y="327.5" text-anchor="middle" font-size="11" fill="#1a1a1a">document tool</text>
<rect x="790" y="160" width="100" height="70" rx="8" fill="#e8f0fe" stroke="#4a6fa5"/>
<text x="840" y="190.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Reviewer</text>
<text x="840" y="207.5" text-anchor="middle" font-size="11" fill="#1a1a1a">checks</text>
<rect x="200" y="320" width="190" height="56" rx="8" fill="#fff4e0" stroke="#b9822f"/>
<text x="295" y="343.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Shared state</text>
<text x="295" y="360.5" text-anchor="middle" font-size="11" fill="#1a1a1a">plan, notes, results</text>
<text x="166.88" y="405" text-anchor="start" font-size="11" fill="#1a1a1a">task in</text>
<text x="244" y="405" text-anchor="start" font-size="11" fill="#1a1a1a">researcher</text>
<text x="339.6" y="405" text-anchor="start" font-size="11" fill="#1a1a1a">coder</text>
<text x="404.4" y="405" text-anchor="start" font-size="11" fill="#1a1a1a">writer</text>
<text x="475.36" y="405" text-anchor="start" font-size="11" fill="#1a1a1a">results back</text>
<text x="583.28" y="405" text-anchor="start" font-size="11" fill="#1a1a1a">reviewer sends work back</text>
<rect x="197" y="137" width="196" height="96" rx="10" fill="none" stroke="#d9534f" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.4097;0.4466;0.5573;0.5942;1" dur="5.4211s" repeatCount="indefinite"/></rect>
<rect x="557" y="37" width="196" height="76" rx="10" fill="none" stroke="#2f6fdd" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.0374;0.1291;0.4041;0.4958;1" dur="2.1817s" repeatCount="indefinite"/></rect>
<rect x="557" y="157" width="196" height="76" rx="10" fill="none" stroke="#e08a1e" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0;1;1;0;0" keyTimes="0;0.7605;0.8558;0.9047;1;1;1;1;1;1" dur="2.0976s" repeatCount="indefinite"/></rect>
<rect x="557" y="277" width="196" height="76" rx="10" fill="none" stroke="#8e44ad" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0;1;1;0;0" keyTimes="0;0.623;0.7118;0.9112;1;1;1;1;1;1" dur="2.2512s" repeatCount="indefinite"/></rect>
<rect x="787" y="157" width="106" height="76" rx="10" fill="none" stroke="#17a2b8" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.5625;0.625;0.8125;0.875;1" dur="3.2s" repeatCount="indefinite"/></rect>
<rect x="195" y="135" width="200" height="100" rx="11" fill="none" stroke="#c0392b" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.2905;0.3127;0.3792;0.4014;1" dur="9.0206s" repeatCount="indefinite"/></rect>
<rect x="197" y="317" width="196" height="62" rx="10" fill="none" stroke="#7a7a7a" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.2;0.2444;0.3778;0.4222;1" dur="4.5s" repeatCount="indefinite"/></rect>
<g opacity="0"><animateMotion dur="5.4211s" begin="-0s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.4466;1" path="M65 175 L295 175"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0357;0.4109;0.4466;1" dur="5.4211s" begin="-0s" repeatCount="indefinite"/><circle r="7" fill="#d9534f" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0184;0.4282;0.4466;1" dur="5.4211s" repeatCount="indefinite"/>build the report</text></g>
<g opacity="0"><animateMotion dur="4.3633s" begin="-0.5s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.6791;1" path="M390 170 L655 75"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0543;0.6248;0.6791;1" dur="4.3633s" begin="-0.5s" repeatCount="indefinite"/><circle r="7" fill="#2f6fdd" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0.5s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0229;0.6562;0.6791;1" dur="4.3633s" repeatCount="indefinite"/>sub-task: find sources</text></g>
<g opacity="0"><animateMotion dur="4.3633s" begin="-2.6817s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.6791;1" path="M390 170 L655 75"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0543;0.6248;0.6791;1" dur="4.3633s" begin="-2.6817s" repeatCount="indefinite"/><circle r="7" fill="#2f6fdd" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="4.4202s" begin="-1.4s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.6833;1" path="M655 90 L390 200"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0547;0.6286;0.6833;1" dur="4.4202s" begin="-1.4s" repeatCount="indefinite"/><circle r="7" fill="#2e9b5f" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-1.4s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0226;0.6607;0.6833;1" dur="4.4202s" repeatCount="indefinite"/>result</text></g>
<g opacity="0"><animateMotion dur="4.4202s" begin="-3.6101s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.6833;1" path="M655 90 L390 200"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0547;0.6286;0.6833;1" dur="4.4202s" begin="-3.6101s" repeatCount="indefinite"/><circle r="7" fill="#2e9b5f" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="4.1952s" begin="-1s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.6663;1" path="M390 178 L655 195"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0533;0.613;0.6663;1" dur="4.1952s" begin="-1s" repeatCount="indefinite"/><circle r="7" fill="#e08a1e" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-1s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0238;0.6424;0.6663;1" dur="4.1952s" repeatCount="indefinite"/>sub-task: analyze data</text></g>
<g opacity="0"><animateMotion dur="4.1952s" begin="-3.0976s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.6663;1" path="M390 178 L655 195"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0533;0.613;0.6663;1" dur="4.1952s" begin="-3.0976s" repeatCount="indefinite"/><circle r="7" fill="#e08a1e" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="4.1896s" begin="-1.9s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.6658;1" path="M655 210 L390 208"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0533;0.6126;0.6658;1" dur="4.1896s" begin="-1.9s" repeatCount="indefinite"/><circle r="7" fill="#2e9b5f" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="4.1896s" begin="-3.9948s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.6658;1" path="M655 210 L390 208"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0533;0.6126;0.6658;1" dur="4.1896s" begin="-3.9948s" repeatCount="indefinite"/><circle r="7" fill="#2e9b5f" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="4.5024s" begin="-1.5s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.6891;1" path="M390 186 L655 315"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0551;0.6339;0.6891;1" dur="4.5024s" begin="-1.5s" repeatCount="indefinite"/><circle r="7" fill="#8e44ad" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-1.5s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0222;0.6668;0.6891;1" dur="4.5024s" repeatCount="indefinite"/>sub-task: draft text</text></g>
<g opacity="0"><animateMotion dur="4.5024s" begin="-3.7512s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.6891;1" path="M390 186 L655 315"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0551;0.6339;0.6891;1" dur="4.5024s" begin="-3.7512s" repeatCount="indefinite"/><circle r="7" fill="#8e44ad" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="4.4366s" begin="-2.4s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.6844;1" path="M655 330 L390 216"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0548;0.6297;0.6844;1" dur="4.4366s" begin="-2.4s" repeatCount="indefinite"/><circle r="7" fill="#2e9b5f" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="4.4366s" begin="-4.6183s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.6844;1" path="M655 330 L390 216"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0548;0.6297;0.6844;1" dur="4.4366s" begin="-4.6183s" repeatCount="indefinite"/><circle r="7" fill="#2e9b5f" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="3.2s" begin="-2s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.25;1" path="M750 190 L790 190"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.02;0.23;0.25;1" dur="3.2s" begin="-2s" repeatCount="indefinite"/><circle r="7" fill="#17a2b8" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-2s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0312;0.2188;0.25;1" dur="3.2s" repeatCount="indefinite"/>draft</text></g>
<g opacity="0"><animateMotion dur="9.0206s" begin="-3s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.6453;1" path="M795 235 L795 280 L390 280 L300 230"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0277;0.6175;0.6453;1" dur="9.0206s" begin="-3s" repeatCount="indefinite"/><circle r="7" fill="#c0392b" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-3s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0111;0.6342;0.6453;1" dur="9.0206s" repeatCount="indefinite"/>needs another pass</text></g>
<g opacity="0"><animateMotion dur="4.5s" begin="-0.4s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.3333;1" path="M295 230 L295 320"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0267;0.3067;0.3333;1" dur="4.5s" begin="-0.4s" repeatCount="indefinite"/><circle r="7" fill="#7a7a7a" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0.4s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0222;0.3111;0.3333;1" dur="4.5s" repeatCount="indefinite"/>write plan + notes</text></g>
</svg>

```python
# Sequential handoff -- output of one agent becomes input to the next
draft = writer_agent.run(topic)
edited = editor_agent.run(draft)
final = fact_checker_agent.run(edited)

# Hierarchical/supervisor -- one agent plans and delegates, workers report back
plan = supervisor_agent.plan(task)
results = [worker_agents[step.role].run(step) for step in plan]
summary = supervisor_agent.synthesize(results)

# Peer-to-peer -- agents converse directly, no fixed controller
conversation = group_chat.run([agent_a, agent_b, agent_c], task)
```

**Answer:** Three topologies cover most real systems, trading
predictability against flexibility.

- **Sequential handoff** — a fixed pipeline: agent A's output becomes
  agent B's input, in a predetermined order (draft → edit →
  fact-check).
    - Most predictable and easiest to test — essentially a chain with
      LLM-powered steps.
    - Can't adapt if a later step discovers the earlier one needs
      redoing.
- **Hierarchical/supervisor** — one agent (or a scripted controller)
  decomposes the task, delegates sub-tasks to specialized worker
  agents, then synthesizes their results.
    - Scales better to complex tasks — the supervisor can adapt
      delegation based on intermediate results.
    - The supervisor becomes a single point of failure and a
      potential bottleneck.
- **Peer-to-peer** — agents converse directly with no fixed
  controller; the sequence of who acts next emerges from the
  conversation itself.
  ([Autogen's](autogen-orchestration.md) default model; LangGraph and
  Microsoft Agent Framework also support it.)
    - Most flexible — can handle tasks whose shape isn't known
      upfront.
    - Least predictable and hardest to put hard bounds on.

**Likely follow-up — "which one would you default to, and why?"**

- Sequential handoff, unless the task specifically needs the
  adaptability the other two provide.
- It's the easiest to reason about, test, and put cost/latency bounds
  on, since the number of LLM calls is fixed and known in advance.
- Move to hierarchical when sub-tasks genuinely need dynamic
  delegation based on what's discovered mid-task (an unknown number of
  sub-questions, work that only becomes clear after an earlier step
  completes).
- Reach for peer-to-peer conversation only when the task benefits from
  genuine back-and-forth negotiation between roles and you're willing
  to pay the cost/predictability price — in practice a smaller slice
  of real tasks than it might initially seem, since most "agents need
  to negotiate" tasks can usually be reframed as a supervisor with a
  retry/refinement loop.

| Pros | Cons / Trade-offs |
|---|---|
| Sequential handoff: fixed, predictable call count — easiest to test and cost-bound | Can't adapt mid-task — a later step discovering an earlier mistake has no way to loop back |
| Hierarchical/supervisor: adapts delegation based on intermediate results, scales to complex tasks | Supervisor is a single point of failure/bottleneck — a bad plan misdirects every worker under it |
| Peer-to-peer: most flexible, handles tasks whose shape isn't known upfront | Least predictable and hardest to bound — needs explicit turn limits to avoid runaway conversation loops |

## 3. "A hierarchical multi-agent system's supervisor keeps producing bad delegation plans, or a peer-to-peer conversation won't converge — how do you debug and bound that?"

**Answer:**

- Treat it the same way you'd debug any multi-stage pipeline —
  isolate which stage is actually failing before trying to fix the
  whole system at once.
- For a bad supervisor plan:
    - Test the planning step in isolation against known-good
      decompositions, the same way you'd unit-test one component,
      rather than only ever observing it through the full system's
      end-to-end output.
    - A supervisor prompt that lacks clear criteria for how to split
      work is a prompting problem localized to one agent, not a
      multi-agent-architecture problem.
- For a peer-to-peer conversation that won't converge, the fix is
  usually structural rather than a better prompt:
    - An explicit maximum-turn limit.
    - A concrete termination condition each agent is instructed to
      check for and respect — not just "stop when you think you're
      done."
    - If convergence is still unreliable, reconsider whether the task
      actually needed peer-to-peer conversation at all versus a more
      constrained topology (question 2) that doesn't have an
      open-ended termination problem in the first place.

| Pros | Cons / Trade-offs |
|---|---|
| Isolating and testing one agent's step (e.g. the supervisor's plan) in isolation localizes the actual bug | Requires building that isolated test harness — more upfront work than testing the system only end-to-end |
| Explicit turn limits and termination conditions give a hard ceiling on runaway conversations | A hard turn limit can cut off a conversation that was genuinely still converging, not looping |
| Falling back to a more constrained topology removes the open-ended convergence problem entirely | Gives up the flexibility that made peer-to-peer attractive for the task in the first place |

## 4. "What does multi-agent cost, and when is one agent with good tools better?"

**Answer:**

- **A single agent with well-designed tools is the better default.** Most
  "multi-agent" ideas work better as one agent with a good tool set.
- Token cost multiplies:
    - Each agent re-reads shared context, and handoffs repeat it.
    - Each agent has its own system prompt and tool definitions.
    - Published engineering write-ups from vendors report multi-agent
      runs using several times the tokens of a single-agent run. Treat
      the exact factor as task-dependent and measure your own.
- Quality can go down: agents misread each other's summaries, and errors
  compound across handoffs.
- Latency adds up when handoffs are sequential.
- Multi-agent pays off when:
    - Sub-tasks are truly independent and can run in parallel (broad
      research across many sources).
    - A sub-task would flood the main context. A sub-agent does the
      messy work and returns a short summary.
    - You need an independent reviewer, or different permissions per role.
- Cheaper alternatives to try first: a better prompt, better tools,
  a retrieval step, or a fixed workflow with one LLM call per step.
- Use a smaller, cheaper model for worker roles when quality allows. Model
  names and prices change often, so check the vendor's pricing page.

| Setup | Good for | Cost |
|---|---|---|
| One agent, good tools | Most tasks | Lowest |
| Fixed workflow (several LLM steps) | Predictable multi-step tasks | Low, bounded |
| Supervisor plus workers | Parallel or context-heavy research | Several times one agent |
| Free-form peer chat | Open-ended negotiation (rare) | Highest, hard to bound |

## 5. "How do agents built by different teams talk to each other?"

**Answer:**

- Agents inside one framework call each other in code. Across teams or
  vendors, they need a shared protocol.
- **A2A (Agent2Agent)** is an open protocol for agent-to-agent
  communication. It was donated to the Linux Foundation, and it was
  reported to have reached a stable 1.0 in 2026. Check the project site for
  the current spec.
- Do not confuse it with [MCP](model-context-protocol.md): MCP connects
  an agent to **tools and data**; A2A connects an agent to **another
  agent**.
- Most real systems today still use in-process orchestration. Reach for
  a cross-agent protocol only when agents truly belong to different
  owners or services.
- In-process frameworks to know: LangGraph
  ([LangChain Ecosystem](langchain-ecosystem.md)), Microsoft Agent
  Framework, the OpenAI Agents SDK (handoffs), and subagents in the
  Claude Agent SDK. See
  [Agentic AI Fundamentals](agentic-ai-fundamentals.md#3-i-have-a-claude-subscription-through-my-organization-how-do-i-actually-build-multiple-agents).

## 6. Interview Questions You're Likely to Get Asked

**Design decisions**

- "When do you need multiple agents?" - expects separate roles, parallel
  independent work, or a context-heavy sub-task, and one agent
  otherwise,
  [§1](#1-when-does-a-task-actually-need-multiple-agents-instead-of-one-well-prompted-agent-with-tools).
- "Supervisor, pipeline or peer chat?" - expects pipeline by default,
  supervisor for dynamic delegation, peers rarely,
  [§2](#2-what-are-the-common-ways-to-structure-how-multiple-agents-talk-to-each-other-and-how-do-you-pick-one).
- "What does multi-agent cost compared with one agent?" - expects
  multiplied tokens from repeated context, plus latency and
  compounding errors,
  [§4](#4-what-does-multi-agent-cost-and-when-is-one-agent-with-good-tools-better).

**Operations**

- "Your supervisor keeps giving bad plans. What do you do?" - expects
  testing the planner alone against known decompositions,
  [§3](#3-a-hierarchical-multi-agent-systems-supervisor-keeps-producing-bad-delegation-plans-or-a-peer-to-peer-conversation-wont-converge-how-do-you-debug-and-bound-that).
- "How do you stop agents looping forever?" - expects turn limits and
  a concrete termination condition,
  [§3](#3-a-hierarchical-multi-agent-systems-supervisor-keeps-producing-bad-delegation-plans-or-a-peer-to-peer-conversation-wont-converge-how-do-you-debug-and-bound-that).
- "MCP versus A2A?" - expects tools and data versus agent-to-agent,
  [§5](#5-how-do-agents-built-by-different-teams-talk-to-each-other).

---

## Code Samples

No dedicated code samples yet for this section — flag if you want a
runnable sequential-handoff or hierarchical-supervisor example added
under `code_samples/`. For an Autogen-specific example, see
[Autogen: Multi-Agent Orchestration](autogen-orchestration.md).
