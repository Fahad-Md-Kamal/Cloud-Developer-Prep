---
title: "LangChain Ecosystem: LangGraph, LangSmith, LangServe"
---

# LangChain Ecosystem: LangGraph, LangSmith, LangServe

The "Lang*" tools beyond core LangChain — orchestration, observability,
and deployment. For LangChain's own agent/chain/tool fundamentals, see
[LangChain Agents](langchain-agents.md).

!!! note "Version"
    Reflects **LangGraph 1.x** and **LangChain 1.x** (stable since
    October 2025) as of December 2026. LangChain's `create_agent` runs
    on LangGraph. LangServe is reported to be no longer actively
    developed (§3). Check [docs.langchain.com](https://docs.langchain.com)
    for current APIs.

## 1. LangGraph — "What problem does this solve that a plain LangChain chain doesn't?"

```python
from langgraph.graph import StateGraph, START, END

def should_retry(state) -> str:
    return "retry" if state["needs_retry"] else "done"

graph = StateGraph(AgentState)              # AgentState: a TypedDict or Pydantic model
graph.add_node("generate", generate_step)
graph.add_node("validate", validate_step)
graph.add_edge(START, "generate")
graph.add_edge("generate", "validate")
graph.add_conditional_edges("validate", should_retry, {"retry": "generate", "done": END})
app = graph.compile()                       # add checkpointer=... to persist state
```

**Answer (LangGraph is the runtime under LangChain 1.x agents):**
`create_agent` is itself a small LangGraph graph (a model node and a
tool node in a loop). Use `create_agent` for the standard tool-calling
agent. Drop to the graph API when you need custom branches, several
cooperating agents, or exact control of the flow.

A standard LangChain chain is fundamentally a straight-line
sequence — step A, then B, then C. Real agent workflows need loops
("keep retrying until validation passes"), branches ("if the tool call
failed, take a different path"), and checkpoints ("pause here for human
approval before continuing"). LangGraph models the workflow as an
explicit state graph — nodes are steps, edges (including *conditional*
edges) decide what runs next based on the current state — which a
linear chain has no clean way to express.

**Likely follow-up — "how does this relate to Autogen, which also does
multi-step agent orchestration?"** Different orchestration philosophy
(AutoGen is now in maintenance mode; see
[Autogen: Multi-Agent Orchestration](autogen-orchestration.md)):
Autogen frames it as multiple agents *conversing* to reach a goal;
LangGraph frames it as an explicit state machine you design up front.
LangGraph's flow is more predictable and easier to test (you can reason
about every possible edge), at the cost of needing to actually design
the graph rather than letting behavior emerge from an agent
conversation.

| Pros | Cons / Trade-offs |
|---|---|
| Explicit graph is testable and debuggable — every transition is a defined edge | More upfront design work than a simple linear chain |
| Naturally supports retry loops, branching, and human-in-the-loop pauses | Overkill for a genuinely linear pipeline — adds structure you don't need |
| State persistence (checkpointers) and resumable runs are first-class, not bolted on | Another abstraction layer on top of LangChain to learn |

## 2. LangSmith — "How do you debug a multi-step LangChain agent in production when something goes wrong?"

```python
import os
os.environ["LANGSMITH_TRACING"] = "true"
os.environ["LANGSMITH_API_KEY"] = "..."
# Every chain/agent/graph run is now traced automatically -- no code
# changes needed. (Older docs use LANGCHAIN_TRACING_V2 / LANGCHAIN_API_KEY;
# check the current docs for which names your version expects.)
```

**Answer:** Without tracing, a failed or wrong agent output is a black
box — you see the final result, not which of the 5 intermediate steps
(retrieval, tool call, prompt, generation) actually went wrong.
LangSmith captures every step of a run — the exact prompt sent, the
model's raw output, which tool was called with what arguments, latency
and token count per step — so debugging becomes "look at the trace and
find the step that produced the bad output" instead of guessing.

**Where this actually shows up:** the JD-level requirement "monitor
backend performance, debug production issues, improve observability"
applied specifically to LLM/agent systems — traditional APM tools
(Prometheus/Grafana, see [Metrics & Prometheus](../../distributed-systems/metrics-and-prometheus.md)) show you latency
and error rates, but not *why* an agent produced a specific wrong
answer. LangSmith fills that gap specifically for LLM call chains.
It is a commercial LangChain product, and it is not the only choice:
OpenTelemetry-based and open-source tools do similar work. See
[LLM Observability and Guardrails](../evaluation-and-operations/llm-observability-and-guardrails.md)
and [Evaluating LLM Output](../evaluation-and-operations/evaluating-llm-output.md).

| Pros | Cons / Trade-offs |
|---|---|
| Full visibility into every intermediate step, not just the final output | Sends trace data to LangSmith's platform — a data-residency consideration for sensitive prompts |
| Minimal code changes to enable — mostly configuration | Adds a dependency on an external service for debugging your own system |
| Supports evaluation datasets — regression-test prompt/chain changes | Doesn't replace general infra observability (still need Chapter 10's RED metrics too) |

## 3. LangServe — "How do you turn a LangChain chain into a production API?"

```python
from fastapi import FastAPI
from langserve import add_routes

app = FastAPI()
add_routes(app, my_chain, path="/summarize")
# Automatically provides POST /summarize/invoke, /summarize/stream,
# /summarize/batch -- plus an interactive playground UI.
```

!!! warning "Status"
    LangServe is reported to be deprecated or no longer actively
    developed, and LangChain's current docs steer new work toward
    LangGraph and plain FastAPI. Treat the code below as something you
    may meet in older projects, and confirm the status in the docs
    before starting anything new with it.

**Answer:** `add_routes` wraps any LangChain `Runnable` (a chain, an
agent) as a set of FastAPI endpoints — synchronous invoke, streaming,
and batch — without hand-writing the request/response handling,
streaming plumbing, or schema validation yourself. It's the deployment
counterpart to LangChain's chain-building: build the chain, then expose
it with a few lines instead of a full custom API layer.

**What to do instead for a new project:** write a normal FastAPI
endpoint that calls `agent.invoke(...)` or streams `agent.astream(...)`
(see [LangChain Agents §7](langchain-agents.md)), and keep conversation
state in a LangGraph checkpointer. LangGraph also has its own hosted and
self-hosted deployment options; check the docs for current names.

**Likely follow-up — "when would you skip LangServe and just write the
FastAPI endpoint yourself?"** When the API needs behavior LangServe's
generated routes don't cleanly support — custom auth logic per
endpoint, non-standard response shaping, or integrating the chain as
just one piece of a larger endpoint that also does other work. LangServe
is fastest when the chain *is* the endpoint; once the endpoint needs to
do meaningfully more than invoke the chain, plain FastAPI (see
[FastAPI](../../python/web-frameworks/fastapi/fastapi-dependency-injection.md)) gives more control.

| Pros | Cons / Trade-offs |
|---|---|
| Streaming, batch, and sync endpoints generated automatically from one chain | Generated routes are opinionated — less flexible than hand-written endpoints |
| Built-in playground UI for manual testing without a separate frontend | Best fit when the chain *is* the API — awkward when it's one piece of a bigger endpoint |
| Less boilerplate than wiring up streaming responses by hand | Yet another framework-specific convention layered on top of FastAPI |

## 4. LangCache — the named product behind "semantic caching for LLMs"

**Answer:** LangCache (from Redis) is a concrete, managed implementation
of the semantic caching pattern already covered in
[LLM Response Caching](../apis-and-gateway/llm-response-caching.md#2-explain-semantic-caching-how-is-it-different-from-exact-match-caching)
— it embeds incoming prompts, checks for a semantically similar cached
entry above a similarity threshold, and returns the cached response on
a hit, all as a managed service rather than something you build and
operate yourself on raw Redis. Worth knowing as the specific named
product a JD might reference, but the *pattern* underneath it (embed →
similarity search → cache hit/miss) is the transferable knowledge —
see the linked page for how that pattern actually works and its
precision/recall trade-offs.

## 5. Workflow Automation as a LangGraph State Machine — "How would you design a multi-step business process — say, a document-approval pipeline — as a LangGraph workflow instead of a bespoke if/else script?"

```python
from langgraph.graph import StateGraph, START, END
from langgraph.checkpoint.postgres import PostgresSaver
from langgraph.types import interrupt, Command

def ai_review(state: ApprovalState) -> dict:
    verdict = llm.invoke(f"Review this document for policy compliance: {state['document']}")
    return {"ai_verdict": verdict.decision, "confidence": verdict.confidence}

def route_after_review(state: ApprovalState) -> str:
    if state["confidence"] < 0.7:
        return "human_approval"          # low confidence -- don't auto-decide
    return "approved" if state["ai_verdict"] == "compliant" else "rejected"

def human_approval(state: ApprovalState) -> dict:
    decision = interrupt({"document": state["document"], "ai_verdict": state["ai_verdict"]})
    return {"ai_verdict": decision}      # value supplied when the run is resumed

builder = StateGraph(ApprovalState)
builder.add_node("ai_review", ai_review)
builder.add_node("human_approval", human_approval)   # pauses here
builder.add_node("approved", notify_approved)
builder.add_node("rejected", notify_rejected)
builder.add_edge(START, "ai_review")
builder.add_conditional_edges("ai_review", route_after_review,
    {"human_approval": "human_approval", "approved": "approved", "rejected": "rejected"})
builder.add_edge("human_approval", "approved")   # simplified: a real graph would route on the decision
builder.add_edge("approved", END)
builder.add_edge("rejected", END)

with PostgresSaver.from_conn_string("postgresql://...") as checkpointer:
    checkpointer.setup()                 # creates tables once
    app = builder.compile(checkpointer=checkpointer)
    config = {"configurable": {"thread_id": "doc-123"}}
    app.invoke({"document": text}, config)                      # runs until interrupt()
    app.invoke(Command(resume="compliant"), config)             # later: a human resumes it
```

**Answer:** Model the process as explicit state (what document, what
stage, what decisions have been made so far) plus a node per processing
step, exactly like §1 above — but the business-process framing changes
what you lean on. **Conditional branching** replaces hand-written if/else
chains for "route to human review if confidence is low, otherwise
auto-approve or auto-reject." **`interrupt()`** (or `interrupt_before=[...]` at compile time) turns "pause for
approval" into a first-class part of the graph rather than a separately
managed queue-and-callback system. Pair it with a checkpointer: pausing
needs saved state — the graph literally stops and
persists its state at that node until something resumes it. **Compensation
and error handling**: a failed step (an external system call that
partially succeeded) gets its own explicit node — a
`rollback_partial_charge` node reachable from an error edge — rather than
a generic try/except that doesn't know how to undo a domain-specific side
effect. The **checkpointer** (Postgres-backed here; keep `thread_id` under 255
characters) is what makes
all of this durable: if the process crashes mid-workflow, or waits three
days for a human to approve something, the graph resumes from its last
checkpoint instead of restarting from node one — and that same checkpoint
history doubles as an audit trail of every state transition the document
went through.

**Likely follow-up — "what stops the AI-review node from being wrong in a
way nobody catches?"** The confidence-gated route to `human_approval`
above is exactly that safety valve — treat "route to a human" as the
default for anything below a calibrated confidence threshold, not only
for cases the model explicitly flags as uncertain, since a miscalibrated
model is often confidently wrong rather than visibly unsure.

| Approach | Good fit | Cost |
|---|---|---|
| Hand-written if/else + a status column on a DB row | A genuinely short, linear, rarely-changed process | Every new branch/retry/pause is more ad hoc code; no built-in resumability |
| LangGraph state machine | Multi-step, branching, needs human-in-the-loop pauses or resumability | Upfront design cost of modeling the process as a graph |
| A dedicated workflow engine (Temporal, Airflow) | Long-running, cross-system orchestration at large scale, strong durability guarantees | Heavier infrastructure — overkill when the process is LLM-decision-centric rather than infra-orchestration-centric |

## 6. Monitoring a Long-Running Orchestrated Workflow — "How do you monitor and debug a multi-step LangGraph workflow in production, versus a single LLM call?"

```python
# Per-node timing/cost, not just end-to-end latency
for event in app.stream(initial_state, config={"configurable": {"thread_id": doc_id}}):
    node_name, node_output = next(iter(event.items()))
    record_metric(f"workflow.node.{node_name}.duration_ms", node_output.get("_duration_ms"))
    record_metric(f"workflow.node.{node_name}.tokens", node_output.get("_token_count"))
```

**Answer:** The unit of observability shifts from "one LLM call" to "one
node in a graph, resumed possibly hours or days apart." Instrument
**per-node** latency, token count, and error rate — not just an
end-to-end timer — so a bottleneck ("the human-approval node sits open
for a median of 2 days, dominating perceived latency") is visible instead
of buried inside one big number. [LangSmith](#2-langsmith-how-do-you-debug-a-multi-step-langchain-agent-in-production-when-something-goes-wrong)
traces a graph run the same way it traces a chain — every node's
inputs/outputs/latency — but a graph adds one genuinely new debugging
capability a linear chain doesn't have: because state is **checkpointed
per node**, you can inspect or resume from the exact node that failed
instead of re-running the whole workflow from the start to reproduce a
bug. For cost, cache sub-workflow results that repeat across runs (the
same document re-entering review after a revision doesn't need every
upstream node re-executed) and batch independent branches instead of
running them serially. For quality, run evals **per node** where it
matters (is the `ai_review` node's compliance verdict actually correct
against a labeled set?) rather than scoring only the workflow's final
output — a workflow that ends correctly by accident (a wrong AI verdict a
human happened to catch and override) still means the AI-review node
itself is failing silently, and that failure won't show up in an
end-to-end success metric.

**Likely follow-up — "how do you find where a workflow is losing time
when it spans days, not seconds?"** Separate "wall-clock time" from
"processing time" per node — a node waiting on human approval for two
days isn't a bottleneck in the usual sense, but a node that takes 40
seconds of actual compute is. Track both, and alert on processing-time
regressions rather than raw wall-clock duration, which will always be
dominated by whichever node includes a human wait.

## 7. Interview Questions You're Likely to Get Asked

**LangGraph**

- "Why use LangGraph instead of a chain or a loop you write yourself?" -
  expects explicit state, branches, loops, persistence and
  human pauses,
  [§1](#1-langgraph-what-problem-does-this-solve-that-a-plain-langchain-chain-doesnt).
- "What is a checkpointer for?" - expects saving state per `thread_id`
  so runs resume after a crash or a human pause, and give an audit trail,
  §5.
- "How do you add human approval?" - expects `interrupt()` plus a
  checkpointer, resumed with `Command(resume=...)`,
  §5.

**Operations**

- "How do you debug an agent in production?" - expects traces of each
  step (LangSmith or an OpenTelemetry tool) plus per-node metrics,
  [§2](#2-langsmith-how-do-you-debug-a-multi-step-langchain-agent-in-production-when-something-goes-wrong).
- "A team wants LangServe for a new project. What do you say?" - expects
  it is reported as no longer actively developed, so use FastAPI and
  check the docs,
  [§3](#3-langserve-how-do-you-turn-a-langchain-chain-into-a-production-api).
- "What is semantic caching?" - expects reusing answers for similar
  prompts via embedding similarity,
  [§4](#4-langcache-the-named-product-behind-semantic-caching-for-llms).
