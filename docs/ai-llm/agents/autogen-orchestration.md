---
title: "Autogen: Multi-Agent Orchestration"
---

# Autogen: Multi-Agent Orchestration

[Microsoft Autogen](https://github.com/microsoft/autogen) — a concrete
framework for structuring a task as a conversation between multiple
agents, and one real implementation of the peer-to-peer topology
covered in
[Multi-Agent Systems](multi-agent-systems.md#2-what-are-the-common-ways-to-structure-how-multiple-agents-talk-to-each-other-and-how-do-you-pick-one).

!!! note "Version"
    **Status, December 2026:** the AutoGen repository was **archived on
    November 20, 2026** (read-only). Its README says Microsoft provides
    no bug fixes, security fixes, new features or support, calls the
    project community-managed, and tells new users to start with
    **Microsoft Agent Framework** (Python and .NET), described as its
    successor and built by the core AutoGen and Semantic Kernel teams.
    The last PyPI release of `autogen-agentchat`, `autogen-core` and
    `autogen-ext` is **0.7.5** (September 30, 2025). A community fork,
    **AG2** (`pip install ag2`), continues separately. The ideas below
    still apply, and §4 maps them to current frameworks. Check the
    [Agent Framework repo](https://github.com/microsoft/agent-framework)
    for its current status.

## 1. "What problem does Autogen solve that a single LLM call doesn't?"

```python
# Legacy AutoGen 0.2-style API, shown to teach the idea. Do not start
# new projects on it.
from autogen import ConversableAgent

assistant = ConversableAgent(
    "assistant",
    system_message="You write Python code to solve tasks.",
    llm_config={"model": "<your-model-name>"},  # AutoGen 0.2-style API
)
user_proxy = ConversableAgent(
    "user_proxy",
    human_input_mode="NEVER",
    code_execution_config={"work_dir": "coding"},
)

user_proxy.initiate_chat(assistant, message="Plot y = x^2 from -10 to 10")
```

**Answer:**

- A single LLM call is one-shot — prompt in, completion out, no way
  for the model to check its own work, run code, or iterate based on a
  result.
- Autogen structures a task as a **conversation between multiple
  agents**, each with a role (a planner, a coder, a critic, a
  code-executor).
- Example: the coder writes code, the executor runs it and reports
  back errors, the coder fixes it, and so on — without a human
  manually relaying each step.

## 2. "How is Autogen different from LangChain?"

**Answer:**

- LangChain is primarily a toolkit for *chaining* steps — retrieval,
  prompt templates, tool calls — in a largely predetermined sequence
  you design.
- Autogen is built around **agents conversing with each other** to
  reach a goal, where the actual sequence of who does what emerges
  from the conversation rather than being fully scripted upfront.
- They're not mutually exclusive — a LangChain-built tool or retrieval
  chain can be one capability an Autogen agent calls during its part
  of the conversation.

**Likely follow-up — "when would you reach for Autogen specifically?"**

- Tasks that genuinely benefit from role separation and iterative
  back-and-forth: code generation with self-correction, a
  researcher-and-critic pair refining an answer, multi-step tasks
  where one agent's output needs another agent's review before
  proceeding.
- For a single well-defined pipeline (retrieve → prompt → generate), a
  simpler LangChain chain or a direct API call is usually the better,
  more predictable choice.
- Multi-agent conversation adds real non-determinism and cost (more
  LLM calls per task) that isn't worth paying for a task that doesn't
  need it.

## 3. "What are the practical risks of a multi-agent conversation loop?"

**Answer:**

- **Cost** — each turn in the agent conversation is its own LLM call,
  so a task that would be one API call directly can become five or ten
  calls through a multi-agent exchange.
- **Runaway loops** — a poorly-bounded conversation (agents that keep
  "discussing" without converging) can loop far longer than expected.
- Production use needs:
    - An explicit max-turn limit.
    - A termination condition the agents actually respect.
    - Cost/latency budgets treated as first-class constraints, not an
      afterthought.
- This is the concrete version of the convergence problem raised for
  peer-to-peer topologies generally in
  [Multi-Agent Systems](multi-agent-systems.md#3-a-hierarchical-multi-agent-systems-supervisor-keeps-producing-bad-delegation-plans-or-a-peer-to-peer-conversation-wont-converge-how-do-you-debug-and-bound-that).

| Pros | Cons / Trade-offs |
|---|---|
| Handles tasks needing iteration/self-correction a single call can't | Meaningfully more expensive — many LLM calls per task instead of one |
| Role separation (planner/coder/critic) mirrors how a human team would tackle it | Less predictable/deterministic than a scripted chain — harder to test |
| Built-in code execution loop is genuinely useful for coding tasks | Needs explicit turn limits and termination conditions to avoid runaway loops |

## 4. "AutoGen is in maintenance mode. Where do these ideas live now?"

**Answer:**

- The concepts are not obsolete; the library is. Pick a maintained
  framework and map the ideas:

| AutoGen idea | Microsoft Agent Framework | LangGraph | OpenAI Agents SDK | Claude Agent SDK |
|---|---|---|---|---|
| Agent with role and tools | `Agent` with instructions and tools | Agent via `create_agent` or a graph node | `Agent` | Agent with allowed tools |
| Sequential pipeline | Sequential workflow pattern | Graph with edges | Run agents one after another | Chain of calls |
| Supervisor and workers | Group collaboration and handoff patterns | Supervisor node plus worker nodes | Handoffs, or agents as tools | Subagents |
| Group chat (peers) | Group collaboration pattern | Possible, but you design the graph | Handoffs between peers | Not the usual shape |
| Code-executing agent | Tools or hosted code execution | A tool node | Sandboxed tools | Built-in code and shell tools |
| Max turns and termination | Workflow limits and checkpoints | Recursion limit, conditional edges | `max_turns` | Turn and budget limits |

- Microsoft Agent Framework describes its patterns as sequential,
  concurrent, handoff and group collaboration, on top of graph-based
  workflows with checkpointing and human-in-the-loop. The mapping above
  is approximate, so confirm names in each framework's docs.
- For a graph design, see
  [LangChain Ecosystem §1](langchain-ecosystem.md). For topologies, see
  [Multi-Agent Systems](multi-agent-systems.md).
- Migrating: Microsoft publishes an AutoGen migration guide for Agent
  Framework. Check the repo for it.

## 5. Interview Questions You're Likely to Get Asked

**Concepts**

- "What is a multi-agent conversation framework?" - expects agents with
  roles that exchange messages until a stop condition,
  [§1](#1-what-problem-does-autogen-solve-that-a-single-llm-call-doesnt).
- "AutoGen versus LangChain?" - expects conversation-driven versus
  chain or graph you design,
  [§2](#2-how-is-autogen-different-from-langchain).
- "What goes wrong with agent-to-agent chat?" - expects cost growth and
  loops, so max turns and clear termination,
  [§3](#3-what-are-the-practical-risks-of-a-multi-agent-conversation-loop).

**Ecosystem**

- "AutoGen is in maintenance mode. What would you use today?" - expects
  Microsoft Agent Framework, LangGraph or a vendor SDK, chosen by
  durability and ecosystem needs,
  [§4](#4-autogen-is-in-maintenance-mode-where-do-these-ideas-live-now).
- "How do you stop a runaway agent group?" - expects turn caps, a
  respected termination condition and a cost budget,
  [§3](#3-what-are-the-practical-risks-of-a-multi-agent-conversation-loop).

---

## Code Samples

No dedicated code samples for this page. The snippet in §1 uses the
legacy AutoGen 0.2-style API; for new work see the Microsoft Agent
Framework repository.
