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
