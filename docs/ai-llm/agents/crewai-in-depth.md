---
title: "CrewAI: Role-Based Multi-Agent Crews and Flows"
---

# CrewAI: Role-Based Multi-Agent Crews and Flows

CrewAI is a Python framework for building teams of LLM (Large Language
Model) agents. Each agent has a job title, a goal and a backstory, and
the team works through a list of tasks. This page covers the mental
model, the two ways to run a team, Flows for production, and how to
choose it over AutoGen or LangGraph.

!!! note "Version"
    **Checked December 2026:** latest `crewai` on PyPI (Python Package
    Index) is **1.15.52** (11 Dec 2026). It needs Python `>=3.10,<3.14`.
    The docs install the command line tool with
    `uv tool install crewai`; `pip install crewai` also works. APIs
    below follow the 1.x docs. Check the
    [CrewAI docs](https://docs.crewai.com) before copying into a real
    project, because this framework changes fast.

## 1. "What is CrewAI, and how is it different from LangChain?"

CrewAI is an open-source Python framework where you describe agents by
role, give them tasks, and let a runtime execute the work.

**Answer:**

- It is a framework for **multi-agent** workflows. For the general
  ideas (topologies, hand-offs, when one agent is enough), see
  [Multi-Agent Systems](multi-agent-systems.md) and
  [Agentic AI Fundamentals](agentic-ai-fundamentals.md).
- It is **independent of LangChain**. The docs say it is built from the
  ground up. You do not need LangChain installed, but agents can still
  use LangChain tools if you want them.
- The unit of design is a **role**, not a graph node or a chat
  message. You write "a Senior Researcher whose goal is X" and a task
  "produce a report on Y".
- Two layers exist:
    - **Crews**: autonomous, role-based collaboration between agents.
    - **Flows**: event-driven workflows that own state and execution
      order, and can call Crews as steps (§7).
- Compare with the related frameworks on this site:
  [AutoGen](autogen-orchestration.md) (conversation between agents) and
  [LangChain agents](langchain-agents.md) (single-agent loops and
  LangGraph graphs).

## 2. "What is the CrewAI mental model?"

Three objects: Agent, Task, Crew. Learn these and the rest is options.

**Answer:**

- **Agent** = who does the work.
    - Required: `role`, `goal`, `backstory`. These become part of the
      system prompt, so they steer behavior.
    - Optional: `llm`, `tools`, `allow_delegation` (default `False`),
      `max_iter` (default 20), `max_rpm`, `max_execution_time`,
      `max_retry_limit` (default 2), `verbose` (default `False`),
      `knowledge_sources`, `cache` (default `True`),
      `respect_context_window` (default `True`), `planning`.
- **Task** = what must be produced.
    - Required: `description` and `expected_output`.
    - Optional: `agent`, `context` (other tasks whose output feeds this
      one), `tools`, `async_execution` (default `False`),
      `human_input` (default `False`), `output_file`, `callback`,
      `output_pydantic` / `output_json`, `guardrail`.
- **Crew** = the team plus how it runs.
    - Takes `agents`, `tasks` and `process` (default sequential).
    - Run it with `crew.kickoff(inputs={...})`. Placeholders such as
      `{topic}` in agent and task text are filled from `inputs`.
    - Other entry points: `kickoff_for_each`, `kickoff_async`,
      `akickoff`.
- Under the hood each agent runs the usual tool-using loop (think, call
  a tool, read result, repeat) until it can answer. `max_iter` caps
  that loop. See
  [Agentic AI Fundamentals](agentic-ai-fundamentals.md) for the loop
  itself.
- One agent can run alone without a Crew: `agent.kickoff("...")`
  returns an object with `.raw`, `.pydantic` and `usage_metrics`.

## 3. "What is the difference between a sequential and a hierarchical process?"

<svg viewBox="0 0 900 380" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Live view of a hierarchical CrewAI crew: a manager agent receives the goal, assigns work to worker agents, reviews their results and decides what happens next" style="width:100%;max-width:900px;height:auto;display:block;margin:0 auto;font-family:sans-serif">
<circle cx="244.84" cy="356" r="6" fill="#2f6fdd" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="321.96" cy="356" r="6" fill="#e08a1e" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="491.48" cy="356" r="6" fill="#2e9b5f" stroke="#ffffff" stroke-width="1.5"/>
<path d="M140 75 L310 75" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M450 120 L140 250" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M450 120 L450 250" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M450 120 L760 250" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M140 75 L310 75" fill="none" stroke="#2f6fdd" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M390 120 L120 250" fill="none" stroke="#e08a1e" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M160 250 L430 120" fill="none" stroke="#2e9b5f" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M430 120 L430 250" fill="none" stroke="#e08a1e" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M470 250 L470 120" fill="none" stroke="#2e9b5f" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M470 120 L740 250" fill="none" stroke="#e08a1e" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M780 250 L510 120" fill="none" stroke="#2e9b5f" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<rect x="310" y="30" width="280" height="90" rx="8" fill="#f3e8fa" stroke="#8e44ad"/>
<text x="450" y="62" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Manager agent</text>
<text x="450" y="79" text-anchor="middle" font-size="11" fill="#1a1a1a">manager&#95;llm or manager&#95;agent</text>
<text x="450" y="96" text-anchor="middle" font-size="11" fill="#1a1a1a">decides who does what</text>
<rect x="10" y="45" width="130" height="60" rx="8" fill="#f0f0f0" stroke="#999"/>
<text x="75" y="70.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Goal</text>
<text x="75" y="87.5" text-anchor="middle" font-size="11" fill="#1a1a1a">inputs</text>
<rect x="40" y="250" width="200" height="80" rx="8" fill="#e6f4ea" stroke="#3f8f5a"/>
<text x="140" y="285.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Researcher</text>
<text x="140" y="302.5" text-anchor="middle" font-size="11" fill="#1a1a1a">finds sources</text>
<rect x="350" y="250" width="200" height="80" rx="8" fill="#e6f4ea" stroke="#3f8f5a"/>
<text x="450" y="285.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Analyst</text>
<text x="450" y="302.5" text-anchor="middle" font-size="11" fill="#1a1a1a">checks the numbers</text>
<rect x="660" y="250" width="200" height="80" rx="8" fill="#e6f4ea" stroke="#3f8f5a"/>
<text x="760" y="285.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Writer</text>
<text x="760" y="302.5" text-anchor="middle" font-size="11" fill="#1a1a1a">drafts the report</text>
<text x="254.84" y="360" text-anchor="start" font-size="11" fill="#1a1a1a">goal in</text>
<text x="331.96" y="360" text-anchor="start" font-size="11" fill="#1a1a1a">manager assigns a task</text>
<text x="501.48" y="360" text-anchor="start" font-size="11" fill="#1a1a1a">worker returns a result</text>
<text x="450" y="205" text-anchor="middle" font-size="12" font-weight="bold" fill="#555">Tasks are not pre-assigned. The manager adds extra model calls, so cost and variance go up.</text>
<rect x="307" y="27" width="286" height="96" rx="10" fill="none" stroke="#2f6fdd" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.4054;0.4595;0.6216;0.6757;1" dur="3.7s" repeatCount="indefinite"/></rect>
<rect x="37" y="247" width="206" height="86" rx="10" fill="none" stroke="#e08a1e" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.407;0.4441;0.5553;0.5923;1" dur="5.3967s" repeatCount="indefinite"/></rect>
<rect x="347" y="247" width="206" height="86" rx="10" fill="none" stroke="#e08a1e" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0;1;1;0;0" keyTimes="0;0;0.0541;0.2162;0.2703;1;1;1;1;1" dur="3.7s" repeatCount="indefinite"/></rect>
<rect x="657" y="247" width="206" height="86" rx="10" fill="none" stroke="#e08a1e" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.2217;0.2588;0.37;0.407;1" dur="5.3967s" repeatCount="indefinite"/></rect>
<g opacity="0"><animateMotion dur="3.7s" begin="-0s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.4595;1" path="M140 75 L310 75"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0368;0.4227;0.4595;1" dur="3.7s" begin="-0s" repeatCount="indefinite"/><circle r="7" fill="#2f6fdd" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.027;0.4324;0.4595;1" dur="3.7s" repeatCount="indefinite"/>goal</text></g>
<g opacity="0"><animateMotion dur="5.3967s" begin="-0.6s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.5553;1" path="M390 120 L120 250"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0444;0.5109;0.5553;1" dur="5.3967s" begin="-0.6s" repeatCount="indefinite"/><circle r="7" fill="#e08a1e" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0.6s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0185;0.5368;0.5553;1" dur="5.3967s" repeatCount="indefinite"/></text></g>
<g opacity="0"><animateMotion dur="5.3967s" begin="-2.4s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.5553;1" path="M160 250 L430 120"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0444;0.5109;0.5553;1" dur="5.3967s" begin="-2.4s" repeatCount="indefinite"/><circle r="7" fill="#2e9b5f" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-2.4s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0185;0.5368;0.5553;1" dur="5.3967s" repeatCount="indefinite"/></text></g>
<g opacity="0"><animateMotion dur="3.7s" begin="-1.1s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.3514;1" path="M430 120 L430 250"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0281;0.3232;0.3514;1" dur="3.7s" begin="-1.1s" repeatCount="indefinite"/><circle r="7" fill="#e08a1e" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-1.1s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.027;0.3243;0.3514;1" dur="3.7s" repeatCount="indefinite"/>assign</text></g>
<g opacity="0"><animateMotion dur="3.7s" begin="-2.9s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.3514;1" path="M470 250 L470 120"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0281;0.3232;0.3514;1" dur="3.7s" begin="-2.9s" repeatCount="indefinite"/><circle r="7" fill="#2e9b5f" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-2.9s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.027;0.3243;0.3514;1" dur="3.7s" repeatCount="indefinite"/>result</text></g>
<g opacity="0"><animateMotion dur="5.3967s" begin="-1.6s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.5553;1" path="M470 120 L740 250"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0444;0.5109;0.5553;1" dur="5.3967s" begin="-1.6s" repeatCount="indefinite"/><circle r="7" fill="#e08a1e" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-1.6s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0185;0.5368;0.5553;1" dur="5.3967s" repeatCount="indefinite"/></text></g>
<g opacity="0"><animateMotion dur="5.3967s" begin="-3.4s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.5553;1" path="M780 250 L510 120"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0444;0.5109;0.5553;1" dur="5.3967s" begin="-3.4s" repeatCount="indefinite"/><circle r="7" fill="#2e9b5f" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-3.4s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0185;0.5368;0.5553;1" dur="5.3967s" repeatCount="indefinite"/></text></g>
</svg>

<svg viewBox="0 0 900 360" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Live view of a sequential CrewAI crew: inputs fill the first task, the researcher agent produces notes, those notes become context for the writer's task, and the last task output is the crew result" style="width:100%;max-width:900px;height:auto;display:block;margin:0 auto;font-family:sans-serif">
<path d="M130 175 L190 170" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M390 170 L460 170" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M670 170 L740 175" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<rect x="10" y="140" width="120" height="70" rx="8" fill="#f0f0f0" stroke="#999"/>
<text x="70" y="170.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Inputs</text>
<text x="70" y="187.5" text-anchor="middle" font-size="11" fill="#1a1a1a">topic = AI agents</text>
<rect x="190" y="110" width="200" height="120" rx="8" fill="#e6f4ea" stroke="#3f8f5a"/>
<text x="290" y="148.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Task 1: research</text>
<text x="290" y="165.5" text-anchor="middle" font-size="11" fill="#1a1a1a">agent: researcher</text>
<text x="290" y="182.5" text-anchor="middle" font-size="11" fill="#1a1a1a">tool: web search</text>
<text x="290" y="199.5" text-anchor="middle" font-size="11" fill="#1a1a1a">expected&#95;output: notes</text>
<rect x="460" y="110" width="210" height="120" rx="8" fill="#e8f0fe" stroke="#4a6fa5"/>
<text x="565" y="148.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Task 2: write</text>
<text x="565" y="165.5" text-anchor="middle" font-size="11" fill="#1a1a1a">agent: writer</text>
<text x="565" y="182.5" text-anchor="middle" font-size="11" fill="#1a1a1a">context: output of Task 1</text>
<text x="565" y="199.5" text-anchor="middle" font-size="11" fill="#1a1a1a">expected&#95;output: report</text>
<rect x="740" y="140" width="150" height="70" rx="8" fill="#fff4e0" stroke="#b9822f"/>
<text x="815" y="170.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Crew result</text>
<text x="815" y="187.5" text-anchor="middle" font-size="11" fill="#1a1a1a">the last task output</text>
<text x="450" y="24" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Crew with process = sequential: tasks run in the order listed</text>
<rect x="187" y="107" width="206" height="126" rx="10" fill="none" stroke="#f5a623" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0;1;1;0;0" keyTimes="0;0.0753;0.0883;0.1338;0.1468;0.2273;0.2403;0.3961;0.4091;1" dur="15.4s" repeatCount="indefinite"/></rect>
<rect x="457" y="107" width="216" height="126" rx="10" fill="none" stroke="#f5a623" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.4848;0.4978;0.5433;0.5563;1" dur="15.4s" repeatCount="indefinite"/></rect>
<rect x="737" y="137" width="156" height="76" rx="10" fill="none" stroke="#f5a623" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.6798;0.6928;0.7383;0.7513;1" dur="15.4s" repeatCount="indefinite"/></rect>
<text x="450" y="335" text-anchor="middle" font-size="12" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.0325;0.0455;0.2143;0.2273;1" dur="15.4s" repeatCount="indefinite"/>1. kickoff(inputs=...) fills the {topic} placeholders in the task descriptions</text>
<text x="450" y="335" text-anchor="middle" font-size="12" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.2273;0.2403;0.4091;0.4221;1" dur="15.4s" repeatCount="indefinite"/>2. The researcher agent runs Task 1: it thinks, calls its search tool and writes notes</text>
<text x="450" y="335" text-anchor="middle" font-size="12" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.4221;0.4351;0.6039;0.6169;1" dur="15.4s" repeatCount="indefinite"/>3. Task 1's output is passed as context to Task 2. The writer sees the notes, not the raw search</text>
<text x="450" y="335" text-anchor="middle" font-size="12" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.6169;0.6299;0.8117;0.8247;1" dur="15.4s" repeatCount="indefinite"/>4. The writer produces the report. The crew returns the last task's output</text>
<g opacity="0"><animateMotion dur="15.4s" repeatCount="indefinite" calcMode="linear" keyPoints="0;0;1;1" keyTimes="0;0.0325;0.0883;1" path="M130 175 L190 170"/><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.0325;0.0422;0.0786;0.0883;1" dur="15.4s" repeatCount="indefinite"/><circle r="7" fill="#2f6fdd" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke">topic</text></g>
<g opacity="0"><animateMotion dur="15.4s" repeatCount="indefinite" calcMode="linear" keyPoints="0;0;1;1" keyTimes="0;0.4221;0.4978;1" path="M390 170 L460 170"/><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.4221;0.4318;0.4881;0.4978;1" dur="15.4s" repeatCount="indefinite"/><circle r="7" fill="#2e9b5f" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke">notes</text></g>
<g opacity="0"><animateMotion dur="15.4s" repeatCount="indefinite" calcMode="linear" keyPoints="0;0;1;1" keyTimes="0;0.6169;0.6928;1" path="M670 170 L740 175"/><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.6169;0.6266;0.6831;0.6928;1" dur="15.4s" repeatCount="indefinite"/><circle r="7" fill="#e08a1e" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke">report</text></g>
</svg>

The process decides who picks the next task.

**Answer:**

- **Sequential** (the default):
    - Tasks run in list order.
    - Each task's output becomes context for the next.
    - Every task is assigned to a specific agent up front.
    - Predictable, cheap, easy to debug. Start here.
- **Hierarchical**:
    - A **manager** agent plans, hands out tasks and reviews results.
    - You must give `manager_llm` or a custom `manager_agent`.
    - Tasks are not pre-assigned to agents. The manager decides.
    - More flexible, but costs more LLM calls and is less predictable.
- These are the only two processes the docs describe.
- Rule of thumb:
    - Steps are known and ordered: sequential.
    - The order or the owner genuinely depends on the input:
      hierarchical, or better, a Flow with a router (§7).

```python
from crewai import Crew, Process

crew = Crew(
    agents=[researcher, writer],
    tasks=[research_task, write_task],
    process=Process.hierarchical,
    manager_llm="anthropic/claude-opus-5-5",
)
```

## 4. "How do agents get tools, and what is a custom tool?"

A tool is a function an agent may call. See
[Tool Calling and Structured Outputs](../prompting-and-context/tool-calling-and-structured-outputs.md)
for how the model asks for a call and why schemas matter.

**Answer:**

- Ready-made tools live in the `crewai_tools` package (for example
  `SerperDevTool` for web search). Install it separately.
- Pass tools on the **agent** (always available to it) or on the
  **task** (only for that task).
- A custom tool subclasses `BaseTool` with `name`, `description`,
  `args_schema` (a Pydantic model) and `_run`.
- The `description` and the schema are what the LLM reads to decide
  when and how to call the tool. Vague text means wrong calls.
- A `@tool` decorator also exists. This page shows the `BaseTool` form
  because it is the one the docs fully describe.
- Tools can also come from LangChain. MCP (Model Context Protocol) and
  A2A (Agent2Agent) support is listed in the README; check the docs for
  current setup. See
  [Model Context Protocol](model-context-protocol.md) for the concept.

```python
from pydantic import BaseModel, Field
from crewai.tools import BaseTool


class OrderLookupInput(BaseModel):
    order_id: str = Field(description="Order id such as 'A-1042'")


class OrderLookupTool(BaseTool):
    name: str = "order_lookup"
    description: str = "Look up the status of one order by its id."
    args_schema: type[BaseModel] = OrderLookupInput

    def _run(self, order_id: str) -> str:
        # call your internal API here
        return f"Order {order_id}: shipped"
```

## 5. "How does data move between tasks, and how do you get structured output?"

By default a task returns text. Two features make it dependable.

**Answer:**

- **Context passing**:
    - In a sequential crew the previous output flows forward.
    - Use `context=[task_a, task_b]` on a task to choose exactly which
      earlier outputs it receives. This keeps prompts small.
- **Structured output**: set `output_pydantic=MyModel` (or
  `output_json`) on a task.
    - Read `result.pydantic` or `result.json_dict` after
      `kickoff`.
    - Same idea as schema-constrained output in
      [Tool Calling and Structured Outputs](../prompting-and-context/tool-calling-and-structured-outputs.md).
- Use structured output **at boundaries**: the last task, and any task
  whose output code (not another LLM) will read.
- `output_file` writes the result to disk. `callback` runs a function
  when the task finishes.
- `async_execution=True` lets independent tasks run in parallel. Put a
  later task's `context` on them to wait for results.

```python
from pydantic import BaseModel
from crewai import Task


class Report(BaseModel):
    title: str
    key_points: list[str]


task = Task(
    description="Summarise {topic} for an engineering manager.",
    expected_output="A title and 3-5 key points.",
    agent=writer,
    output_pydantic=Report,
)
# result = crew.kickoff(inputs={"topic": "vector databases"})
# result.pydantic.key_points
```

## 6. "What are guardrails, delegation and memory in a crew, and what can go wrong?"

Three features that add power and add cost or risk.

**Answer:**

- **Guardrails** check a task's output before it is accepted.
    - Set `guardrail` (or a list in `guardrails`) on a task.
    - A **function** guardrail takes the `TaskOutput` and returns
      `(bool, Any)`: pass/fail plus the (possibly fixed) output or an
      error message.
    - A **string** guardrail is a plain-language rule, checked by the
      agent's LLM.
    - On failure the agent retries; `guardrail_max_retries` defaults to
      3.
    - Prefer code checks (length, JSON shape, banned words) over string
      guardrails: cheaper and deterministic. For wider safety design
      see
      [LLM Observability and Guardrails](../evaluation-and-operations/llm-observability-and-guardrails.md).
- **Delegation** (`allow_delegation=True`, default `False`):
    - Lets an agent hand a sub-question to another agent in the crew.
    - Risks:
        - **Loops**: two agents keep asking each other.
        - **Cost**: every hand-off is more LLM calls and more tokens.
        - **Blurred ownership**: hard to tell who produced what.
    - Mitigations: enable it only on one coordinating agent, keep
      `max_iter` low, set `max_rpm` and `max_execution_time`.
- **Memory and knowledge**:
    - Crew memory covers **short-term**, **long-term** and **entity**
      memory. Turn it on with `memory` on the Crew.
    - **Knowledge** (`knowledge_sources`) gives agents reference
      material, similar to retrieval in
      [RAG pipelines](../rag-and-retrieval/rag-pipelines-and-chunking.md).
    - Storage backends and tuning details are not covered here; read
      the memory docs for the current version.
    - Flows also have their own built-in memory with remember and
      recall. Treat it as a separate feature from crew memory.
    - General theory: see
      [Context Engineering and Agent Memory](../prompting-and-context/context-engineering-and-agent-memory.md).
- **Planning**: `planning=True` on a Crew (with `planning_llm`) or on an
  Agent adds a plan step before work. `PlanningConfig` exposes
  `reasoning_effort` (low, medium by default, high), `max_attempts`,
  `max_steps` (default 20) and `max_replans` (default 3). It costs
  extra calls.

## 7. "What are CrewAI Flows, and why does the official guidance prefer them for production?"

<svg viewBox="0 0 900 400" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Live view of a CrewAI Flow: a start step loads state, a crew step does the agent work, a router returns a label, and the step listening for that label runs next, all sharing one state object" style="width:100%;max-width:900px;height:auto;display:block;margin:0 auto;font-family:sans-serif">
<path d="M140 185 L190 185" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M370 185 L420 185" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M580 170 L650 85" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M580 200 L650 285" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<rect x="10" y="150" width="130" height="70" rx="8" fill="#f0f0f0" stroke="#999"/>
<text x="75" y="172" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">@start</text>
<text x="75" y="189" text-anchor="middle" font-size="11" fill="#1a1a1a">load inputs</text>
<text x="75" y="206" text-anchor="middle" font-size="11" fill="#1a1a1a">into state</text>
<rect x="190" y="150" width="180" height="70" rx="8" fill="#e6f4ea" stroke="#3f8f5a"/>
<text x="280" y="172" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Crew step</text>
<text x="280" y="189" text-anchor="middle" font-size="11" fill="#1a1a1a">crew.kickoff(inputs)</text>
<text x="280" y="206" text-anchor="middle" font-size="11" fill="#1a1a1a">agents do the work</text>
<rect x="420" y="150" width="160" height="70" rx="8" fill="#f3e8fa" stroke="#8e44ad"/>
<text x="500" y="180.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">@router</text>
<text x="500" y="197.5" text-anchor="middle" font-size="11" fill="#1a1a1a">returns a label</text>
<rect x="650" y="50" width="240" height="70" rx="8" fill="#fff4e0" stroke="#b9822f"/>
<text x="770" y="80.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">@listen approved</text>
<text x="770" y="97.5" text-anchor="middle" font-size="11" fill="#1a1a1a">publish the result</text>
<rect x="650" y="250" width="240" height="70" rx="8" fill="#e8f0fe" stroke="#4a6fa5"/>
<text x="770" y="280.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">@listen needs&#95;work</text>
<text x="770" y="297.5" text-anchor="middle" font-size="11" fill="#1a1a1a">run a revise crew</text>
<rect x="190" y="300" width="390" height="60" rx="8" fill="#e8f0fe" stroke="#4a6fa5"/>
<text x="385" y="325.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Flow state</text>
<text x="385" y="342.5" text-anchor="middle" font-size="11" fill="#1a1a1a">shared by every step, can be saved with persist</text>
<rect x="187" y="147" width="186" height="76" rx="10" fill="none" stroke="#f5a623" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0;1;1;0;0" keyTimes="0;0.0551;0.066;0.104;0.1149;0.1902;0.2011;0.3315;0.3424;1" dur="18.4s" repeatCount="indefinite"/></rect>
<rect x="417" y="147" width="166" height="76" rx="10" fill="none" stroke="#f5a623" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.3812;0.3921;0.4301;0.441;1" dur="18.4s" repeatCount="indefinite"/></rect>
<rect x="647" y="47" width="246" height="76" rx="10" fill="none" stroke="#f5a623" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.5909;0.6018;0.6398;0.6507;1" dur="18.4s" repeatCount="indefinite"/></rect>
<text x="450" y="380" text-anchor="middle" font-size="12" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.0272;0.038;0.1793;0.1902;1" dur="18.4s" repeatCount="indefinite"/>1. kickoff starts the flow. The start step puts the inputs into the shared state</text>
<text x="450" y="380" text-anchor="middle" font-size="12" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.1902;0.2011;0.3424;0.3533;1" dur="18.4s" repeatCount="indefinite"/>2. A step calls a crew. Agents and tasks run inside this one step</text>
<text x="450" y="380" text-anchor="middle" font-size="12" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.3533;0.3641;0.5054;0.5163;1" dur="18.4s" repeatCount="indefinite"/>3. The router looks at the result and returns a label such as approved</text>
<text x="450" y="380" text-anchor="middle" font-size="12" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.5163;0.5272;0.6685;0.6793;1" dur="18.4s" repeatCount="indefinite"/>4. The step listening for that label runs next. Another label would run a different branch</text>
<text x="450" y="380" text-anchor="middle" font-size="12" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.6793;0.6902;0.8424;0.8533;1" dur="18.4s" repeatCount="indefinite"/>Flows own the order and the state. Crews do the open-ended agent work inside a step</text>
<g opacity="0"><animateMotion dur="18.4s" repeatCount="indefinite" calcMode="linear" keyPoints="0;0;1;1" keyTimes="0;0.0272;0.066;1" path="M140 185 L190 185"/><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.0272;0.0353;0.0578;0.066;1" dur="18.4s" repeatCount="indefinite"/><circle r="7" fill="#2f6fdd" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke">inputs</text></g>
<g opacity="0"><animateMotion dur="18.4s" repeatCount="indefinite" calcMode="linear" keyPoints="0;0;1;1" keyTimes="0;0.0543;0.1268;1" path="M165 220 L165 300"/><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.0543;0.0625;0.1187;0.1268;1" dur="18.4s" repeatCount="indefinite"/><circle r="7" fill="#17a2b8" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke">state</text></g>
<g opacity="0"><animateMotion dur="18.4s" repeatCount="indefinite" calcMode="linear" keyPoints="0;0;1;1" keyTimes="0;0.3533;0.3921;1" path="M370 185 L420 185"/><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.3533;0.3614;0.3839;0.3921;1" dur="18.4s" repeatCount="indefinite"/><circle r="7" fill="#2e9b5f" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke">result</text></g>
<g opacity="0"><animateMotion dur="18.4s" repeatCount="indefinite" calcMode="linear" keyPoints="0;0;1;1" keyTimes="0;0.5163;0.6018;1" path="M580 170 L650 85"/><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.5163;0.5245;0.5936;0.6018;1" dur="18.4s" repeatCount="indefinite"/><circle r="7" fill="#e08a1e" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke">approved</text></g>
</svg>

A Flow is ordinary Python code organized as event-driven steps. A Crew is
one possible step inside it.

**Answer:**

- The docs describe Flows as "structured, event-driven workflows".
- Building blocks (import from `crewai.flow.flow`):
    - `@start()` marks entry points.
    - `@listen(step)` runs when another step (or a label) finishes.
    - `@router(step)` returns a **label string**; listeners on that
      label run. This is how you branch.
    - `or_()` and `and_()` wait for any or all of several steps.
- **State** is shared between steps:
    - Unstructured: `self.state` as a dict (an id is generated).
    - Structured: a Pydantic model via `Flow[MyState]`. Prefer this: it
      is typed and validated.
- `flow.kickoff()` returns the output of the last method. `flow.plot()`
  draws the graph.
- `@persist` saves state (SQLite by default) so a run can resume by id.
  `@human_feedback` (CrewAI 1.8.0 or newer) adds a human review step.
- A step can call `SomeCrew().crew().kickoff(inputs=...)`. That is the
  standard way to combine the two.
- **Official guidance**:
    - Crews = autonomous role-based collaboration.
    - Flows = production-ready, precise control.
    - The quickstart says Flows are the recommended way to structure
      production apps: they own state and execution order, while agents
      do the work inside a crew step.
- Why it makes sense (this page's reading of that guidance):
    - Your code decides the order, retries and branching, not an LLM.
    - Autonomy is limited to the steps that need it.
    - State is explicit, so you can persist, resume and test it.
- Scaffold one with `crewai create flow <name>` (includes `main.py`).

## 8. "Show a complete two-agent crew in the classic layout."

`crewai create crew <name>` now defaults to a JSON-config layout. The
`--classic` flag gives the YAML plus `crew.py` layout below, which most
tutorials still use.

**Answer:**

- Setup and run:

```bash
uv tool install crewai
crewai create crew --classic research_crew   # asks for provider and key
cd research_crew
crewai install        # installs project dependencies
crewai run            # runs main.py with your inputs
```

- `src/research_crew/config/agents.yaml`:

```yaml
researcher:
  role: >
    Senior {topic} Researcher
  goal: >
    Find the most important, verifiable facts about {topic}
  backstory: >
    You are careful. You separate confirmed facts from guesses
    and you say when you are unsure.
  llm: anthropic/claude-sonnet-5-5
  allow_delegation: false

writer:
  role: >
    Technical Writer
  goal: >
    Turn research notes into a short, clear briefing on {topic}
  backstory: >
    You write for busy engineers. Short bullets, plain words.
  llm: anthropic/claude-haiku-5-5
  allow_delegation: false
```

- `src/research_crew/config/tasks.yaml`:

```yaml
research_task:
  description: >
    Research {topic}. List 5-8 key facts with the reason each matters.
  expected_output: >
    A bullet list of facts, each marked confirmed or uncertain.
  agent: researcher

writing_task:
  description: >
    Using the research, write a one-page briefing on {topic}.
  expected_output: >
    A markdown briefing with a title and 4-6 bullets.
  agent: writer
  output_file: output/briefing.md
```

- `src/research_crew/crew.py`:

```python
from crewai import Agent, Crew, Process, Task
from crewai.project import CrewBase, agent, crew, task


@CrewBase
class ResearchCrew:
    """Researcher plus writer, run in order."""

    agents_config = "config/agents.yaml"
    tasks_config = "config/tasks.yaml"

    @agent
    def researcher(self) -> Agent:
        return Agent(config=self.agents_config["researcher"], verbose=True)

    @agent
    def writer(self) -> Agent:
        return Agent(config=self.agents_config["writer"], verbose=True)

    @task
    def research_task(self) -> Task:
        return Task(config=self.tasks_config["research_task"])

    @task
    def writing_task(self) -> Task:
        return Task(config=self.tasks_config["writing_task"])

    @crew
    def crew(self) -> Crew:
        return Crew(
            agents=self.agents,   # collected from @agent methods
            tasks=self.tasks,     # collected from @task methods
            process=Process.sequential,
            verbose=True,
        )
```

- `src/research_crew/main.py`:

```python
from research_crew.crew import ResearchCrew

result = ResearchCrew().crew().kickoff(inputs={"topic": "AI agents"})
print(result.raw)
```

- Points to notice:
    - The YAML holds prompts; Python holds wiring. Non-developers can
      tune prompts without touching code.
    - Method names in `crew.py` must match the YAML keys.
    - The `{topic}` placeholder is filled from `inputs`.
    - Models use provider-prefixed strings. OpenAI, Anthropic, Gemini,
      Azure and AWS Bedrock have native SDK support; others go through
      the LiteLLM extra (`crewai[litellm]`). Or build an
      `LLM(...)` object from `crewai` for more settings.
    - A cheaper model for the writer and a stronger one for the
      researcher is a common cost trick.
    - Exact scaffold file names can differ by version. Trust what
      `crewai create` generates.

## 9. "Show a small Flow that combines a router with a crew."

Goal: classify a request in plain code, then run a crew only when
research is needed.

**Answer:**

```python
from pydantic import BaseModel
from crewai.flow.flow import Flow, listen, router, start

from research_crew.crew import ResearchCrew


class BriefState(BaseModel):
    topic: str = ""
    needs_research: bool = False
    briefing: str = ""


class BriefFlow(Flow[BriefState]):

    @start()
    def classify(self):
        # Plain code. Could also be one cheap LLM call.
        self.state.needs_research = len(self.state.topic.split()) > 0

    @router(classify)
    def decide(self):
        return "research" if self.state.needs_research else "skip"

    @listen("research")
    def run_crew(self):
        result = ResearchCrew().crew().kickoff(
            inputs={"topic": self.state.topic}
        )
        self.state.briefing = result.raw
        return self.state.briefing

    @listen("skip")
    def nothing_to_do(self):
        return "No topic given."


flow = BriefFlow()
print(flow.kickoff(inputs={"topic": "vector databases"}))
```

- How it works:
    - `@start()` runs first, and sets state.
    - `@router` returns a label; only the matching `@listen` runs.
    - The crew runs inside one step. The flow, not the agents, decides
      that the crew runs at all.
    - `kickoff()` returns the last method's output.
    - Check the Flows docs for how `inputs` map onto the state model in
      your version.
- Add `@persist` to the class to keep state in SQLite and resume a
  failed run by id.

## 10. "How do you choose between CrewAI, AutoGen and LangGraph?"

**Answer:**

- **Read this section as the page's own framing**, not a benchmark.
  The comparisons CrewAI makes in its README are **self-reported
  marketing**: it says LangGraph needs more boilerplate and state
  management and is tightly coupled to LangChain, and that AutoGen
  lacks an inherent concept of process. Treat those as one vendor's
  view and test with your own task.
- A practical split:

| If you need... | Lean toward |
| --- | --- |
| Roles, tasks and a quick start with readable config | CrewAI |
| Explicit graph control, branching, cycles, checkpoints | LangGraph (see [LangChain agents](langchain-agents.md)) |
| Agents that solve things by talking to each other | AutoGen idea (see [AutoGen](autogen-orchestration.md)) |
| Hard production control with some autonomy inside | CrewAI Flows, or LangGraph |

- Maintenance matters: AutoGen is in maintenance mode (see its page for
  the successor). Check each project's activity before committing.
- Overlap is large. A CrewAI Flow with routers is conceptually close to
  a LangGraph graph. Both put control flow in code and let an LLM work
  inside steps.
- Questions that decide it:
    - Who owns control flow: the LLM or your code?
    - Do you need resumable state and human approval steps?
    - How good is the tracing and debugging story for your team?
    - Does the team want YAML config or pure code?
- First ask whether you need multiple agents at all. A single agent
  with good tools is cheaper and easier to evaluate. See
  [Multi-Agent Systems](multi-agent-systems.md).

## 11. "What breaks when you run CrewAI in production?"

**Answer:**

- **Cost and token use**:
    - Every agent step is an LLM call, and long backstories, tool
      outputs and context get re-sent each time.
    - Hierarchical crews and delegation multiply calls.
    - Levers: cheaper models for easy roles, `context=[...]` to trim
      inputs, `max_iter`, `max_rpm`, `max_execution_time`, caching
      (`cache` defaults to `True` for tool results), and
      `usage_metrics` on results to measure.
    - For app-level caching and routing see
      [LLM Response Caching](../apis-and-gateway/llm-response-caching.md)
      and [LLM Gateway](../apis-and-gateway/llm-gateway-multi-provider.md).
- **Determinism**:
    - LLM output varies run to run, so a crew is not a pure function.
    - Reduce it: low temperature, structured output at boundaries,
      guardrails, and a Flow that fixes the order.
    - Keep irreversible actions (payments, emails) behind code checks or
      `human_input` / `@human_feedback`.
- **Evals** (evaluation tests):
    - Build a fixed set of inputs and score outputs, per task and for
      the whole run. Re-run after every prompt, model or version
      change.
    - See [Evaluating LLM Output](../evaluation-and-operations/evaluating-llm-output.md).
- **Observability**:
    - You need traces of every agent step, tool call, token count and
      retry. `step_callback` and `task_callback` give you hooks.
    - Which tracing products integrate cleanly is version-dependent;
      confirm in the docs. See
      [LLM Observability and Guardrails](../evaluation-and-operations/llm-observability-and-guardrails.md).
- **Telemetry**:
    - CrewAI collects anonymous usage data by default.
    - Opting out is a documented environment variable, but the docs
      name it inconsistently (`CREWAI_DISABLE_TELEMETRY` in some places,
      `OTEL_SDK_DISABLED` in others). Check the docs for the current
      variable, and verify in a test environment that no outbound calls
      happen when privacy rules require it.
- **Failure handling**: `max_retry_limit` (default 2) retries failed
  agent runs; guardrails retry bad outputs; Flows with `@persist` let
  you resume rather than start over.
- **Version churn**: pin the `crewai` version. The default scaffold
  already changed once (JSON layout instead of YAML).

## 12. Interview Questions You're Likely to Get Asked

**Basics**

- "What are the three core objects in CrewAI?" — expects Agent (role,
  goal, backstory, tools, LLM), Task (description, expected output),
  Crew (agents, tasks, process), § 2.
- "Is CrewAI built on LangChain?" — expects no, independent and built
  from scratch, though LangChain tools can be used, § 1.
- "Why does an agent need a backstory?" — expects it is part of the
  prompt that shapes tone and behavior; it does not add capability, § 2.

**Design**

- "Sequential or hierarchical process, and when?" — expects sequential
  by default for known steps; hierarchical needs a manager LLM and
  costs more and varies more, § 3.
- "How do you make one task's output reliably usable by code?" —
  expects `output_pydantic` or `output_json`, read `result.pydantic`,
  § 5.
- "How do you stop a task from returning a bad answer?" — expects a
  guardrail function returning `(bool, Any)`, retries via
  `guardrail_max_retries`, § 6.
- "What is a Flow and when do you use it over a Crew?" — expects
  event-driven steps with `@start`, `@listen`, `@router`, explicit
  state, and the official advice to use Flows for production control
  with crews inside steps, § 7.
- "How would you combine a Flow and a Crew?" — expects a step calling
  `crew.kickoff(inputs=...)` and storing the result in state, § 9.

**Risks and operations**

- "What can go wrong with `allow_delegation=True`?" — expects loops,
  cost multiplication and unclear ownership; mitigations are limits and
  enabling it on one agent only, § 6.
- "An agent run costs ten times what you estimated. Where do you
  look?" — expects iteration count, tool output size, context passing,
  delegation, hierarchical manager calls and `usage_metrics`, § 11.
- "How do you test a non-deterministic multi-agent app?" — expects a
  fixed eval set, per-task scoring, structured outputs, guardrails and
  pinned versions, § 11.
- "What do you tell a client worried about data privacy?" — expects
  the default anonymous telemetry, the opt-out variable and checking
  current docs, § 11.

**Judgement**

- "CrewAI, AutoGen or LangGraph for a support-ticket triage system?" —
  expects a reasoned answer: control and resumability point to a Flow
  or LangGraph; mention that vendor comparisons are self-reported and
  that you would prototype both; first ask if one agent is enough,
  § 10.
- "When would you not use a multi-agent framework?" — expects a task
  one prompt or one tool-using agent solves, or where latency and cost
  limits rule out many LLM calls, § 10.

## Code Samples

No dedicated code samples for this page — snippets are inline.
