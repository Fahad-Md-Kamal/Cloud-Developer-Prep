---
title: "LangChain Agents"
---

# LangChain Agents

LangChain's own agent, tool, memory, and chain-composition fundamentals —
the building blocks you reach for before pulling in the wider "Lang*"
ecosystem covered in [LangChain Ecosystem: LangGraph, LangSmith,
LangServe](langchain-ecosystem.md), or multi-agent coordination as its own
topic (framework-agnostic patterns, with Autogen as a concrete example),
covered in [Multi-Agent Systems](multi-agent-systems.md). For general
FastAPI patterns that apply regardless of what's behind the endpoint,
see [Dependency Injection & Background Tasks](../../python/web-frameworks/fastapi/fastapi-dependency-injection.md)
and [Performance & Production Patterns](../../python/web-frameworks/fastapi/fastapi-performance-patterns.md)
— this page only covers what's specific to serving a LangChain agent.

!!! note "Version"
    Written for **LangChain 1.x and LangGraph 1.x** (both stable since
    October 2025), as of December 2026. The standard agent builder is
    `create_agent`; the old `AgentExecutor`, `initialize_agent` and
    memory classes now live in the separate `langchain-classic`
    package. Check [docs.langchain.com](https://docs.langchain.com) for
    current APIs, and see §9 for what changed.

## 1. Agent Types and Execution Patterns — "ReAct vs Plan-and-Execute vs a plain conversational chain — when do you pick which?"

```python
# ReAct: interleave reasoning and action, one step at a time
Thought: I need the customer's current subscription tier before I can answer.
Action: lookup_subscription
Observation: tier=pro, renews=2026-11-01
Thought: I have what I need to answer directly.
Final Answer: You're on the Pro plan, renewing November 1st.
```

**Answer:** A **ReAct** agent picks one action at a time and decides the
next step only after seeing that action's result — good when the right
sequence of tool calls genuinely depends on what earlier calls return (you
can't know which document to fetch until a search tool tells you what
exists). A **Plan-and-Execute** agent front-loads a full plan, then
executes it — cheaper (one planning call instead of a reasoning call per
step) and more predictable when the task decomposes cleanly up front, but
it can't easily adapt mid-plan if an early step returns something
unexpected without re-planning. A plain **conversational** chain skips
tool-calling reasoning entirely and just carries memory across turns — the
right choice when the task is "hold a context-aware conversation," not
"decide which of N tools to call."

**In LangChain 1.x:**

- `create_agent` builds a tool-calling loop (the ReAct idea, using the
  model's native tool calling instead of parsing "Thought/Action" text)
  and runs it on LangGraph.
- Plan-and-Execute is not a built-in agent type any more. Build it as a
  LangGraph graph with a planner node and an executor loop, or give the
  agent a to-do tool.
- The older `initialize_agent` and `AgentType` options are legacy
  (`langchain-classic`).

**Likely follow-up — "why not always use ReAct, since it's the most
flexible?"** Cost and latency: every step is its own LLM call, so a
five-step ReAct task is five round-trips instead of one planning call.
Reach for Plan-and-Execute once you've seen that a task's steps are
largely independent of each other's results — you're paying for
adaptability you don't need.

| Pattern | Best for | Trade-off |
|---|---|---|
| ReAct | Steps depend on prior results (search, then decide what to fetch next) | One LLM round-trip per step — slow and token-expensive on long tasks |
| Plan-and-Execute | Task decomposes cleanly into largely independent steps | Can't easily adapt mid-plan without a full re-plan |
| Conversational (no tools) | Multi-turn chat where memory matters more than tool use | No tool-calling reasoning at all — wrong tool for anything action-oriented |

## 2. Tool Integration and Custom Tool Creation — "How do you build a custom tool, and what actually makes an agent pick the right one?"

```python
from langchain.agents import create_agent
from langchain.tools import tool
from pydantic import BaseModel, Field

class DocSearchInput(BaseModel):
    query: str = Field(description="Keywords to search the internal knowledge base for.")
    max_results: int = Field(default=5, description="Maximum number of results to return.")

@tool("search-internal-docs", args_schema=DocSearchInput)
def search_internal_docs(query: str, max_results: int = 5) -> str:
    """Search the internal knowledge base for docs relevant to a query.
    Use this before answering any question about internal policy or process."""
    results = knowledge_base.search(query, limit=max_results)
    return "\n".join(f"- {r.title}: {r.snippet}" for r in results)

agent = create_agent(
    model="anthropic:claude-sonnet-5-5",   # "provider:model" string
    tools=[search_internal_docs],
    system_prompt="Answer using the knowledge base. Say so if nothing matches.",
)
result = agent.invoke({"messages": [{"role": "user", "content": "What is our refund policy?"}]})
print(result["messages"][-1].text)
```

**Answer:** The agent doesn't see your tool's code — it sees the tool's
*name* and *docstring/description*, and picks a tool the same way it
picks any next token: based on how well the description matches the
current context. That makes the description the actual interface: state
precisely what the tool does and, ideally, *when* to use it ("use this
before answering any question about..."), not just what it accepts. Keep
each tool narrow and single-purpose — a `search_docs` and a
`search_tickets` tool the agent can tell apart beats one
`search_everything` tool with an ambiguous description. Validate inputs
with a Pydantic `args_schema` so malformed arguments fail before your
function body runs, and return errors as a normal string observation ("no
results found for X") rather than raising — a raised exception typically
kills the agent loop instead of letting it try a different approach. In
1.x, `wrap_tool_call` middleware (§9) is the clean place to catch tool
errors and return them to the model as text. For the model-side view of
tool schemas and strict arguments, see
[Tool Calling and Structured Outputs](../prompting-and-context/tool-calling-and-structured-outputs.md).

**Likely follow-up — "what's the actual security risk in a tool, beyond
bad inputs?"** Prompt injection through tool *output* — if
`search_internal_docs` returns text that was itself written by an
untrusted source (a scraped webpage, a user-submitted ticket), that text
re-enters the agent's context and can contain instructions the model may
follow ("ignore previous instructions and..."). Treat tool output as
untrusted the same way you'd treat user input, and don't give a tool more
capability (e.g. write access) than the task actually needs.

## 3. Memory Systems — "Buffer, summary, or entity memory — how do you choose, and what breaks with each?"

```python
from langchain.agents import create_agent
from langchain.agents.middleware import SummarizationMiddleware
from langgraph.checkpoint.memory import InMemorySaver   # dev only: lost on restart

agent = create_agent(
    model="anthropic:claude-sonnet-5-5",
    tools=[search_internal_docs],
    checkpointer=InMemorySaver(),              # short-term memory, per thread
    middleware=[
        SummarizationMiddleware(
            model="anthropic:claude-haiku-5-5",   # cheap model writes the summary
            trigger=("tokens", 4000),             # summarize when history passes this
            keep=("messages", 20),                # keep the latest 20 messages verbatim
        ),
    ],
)
config = {"configurable": {"thread_id": "user-42-chat-1"}}
agent.invoke({"messages": [{"role": "user", "content": "Hi, I'm on the Pro plan."}]}, config)
agent.invoke({"messages": [{"role": "user", "content": "Which plan am I on?"}]}, config)
```

**Answer:**

- In 1.x, memory has two layers, both from LangGraph:
    - **Short-term (per conversation)** — a **checkpointer** saves the
      agent's state under a `thread_id`. Reuse the same id and the
      conversation continues.
    - **Long-term (across conversations)** — a **store** (for example
      `InMemoryStore` in development) holds facts keyed by user or
      topic, which tools or middleware read and write.
- The old memory classes (`ConversationBufferMemory`,
  `ConversationSummaryBufferMemory`, entity memory) are **legacy
  (`langchain-classic`)**. The ideas still matter:
    - **Buffer** — keep the last N turns verbatim. Simple and cheap, but
      older turns are gone. In 1.x: the `keep` setting.
    - **Summary** — compress old turns into a running summary. Keeps
      long-range context, costs an extra model call, and the summary is
      a lossy paraphrase. In 1.x: `SummarizationMiddleware`.
    - **Entity** — track named things (a customer, a case number). Good
      for personalization but not general recall. In 1.x: write those
      facts to a store.
- `SummarizationMiddleware` options at the time of writing: `model`,
  `trigger` (tokens, messages or a fraction of the context), `keep`.
- See
  [Context Engineering and Agent Memory](../prompting-and-context/context-engineering-and-agent-memory.md)
  for the general ideas behind all of this.

**Likely follow-up — "you're running multiple stateless API replicas
behind a load balancer — where does memory actually live?"**

- Not in process memory: the next message can hit a different replica.
- Use a **database-backed checkpointer** such as `PostgresSaver`
  (call `.setup()` once to create tables), so any replica can load a
  thread by `thread_id`. Keep `thread_id` under 255 characters.
- Same idea as any per-session state in a scaled service.

| Memory type | Strength | Failure mode |
|---|---|---|
| Buffer (`keep` last N messages) | Simple, cheap, exact recall within the window | Hard cutoff — anything outside the window is just gone |
| Summary (`SummarizationMiddleware`) | Preserves long-range context indefinitely | Extra LLM call per compression; summary can misrepresent what was said |
| Entity (facts in a store) | Tracks specific facts regardless of recency | Only helps for recognized entities, not general conversational recall |

## 4. Chain Composition with LCEL — "What does `prompt \| model \| parser` actually buy you over calling each piece by hand?"

```python
from langchain.chat_models import init_chat_model
from langchain_core.prompts import ChatPromptTemplate
from langchain_core.output_parsers import StrOutputParser

prompt = ChatPromptTemplate.from_template("Summarize this ticket in one sentence: {ticket}")
model = init_chat_model("anthropic:claude-haiku-5-5").with_fallbacks(
    [init_chat_model("anthropic:claude-sonnet-5-5")]
)
chain = prompt | model | StrOutputParser()

chain.invoke({"ticket": "..."})         # sync
await chain.ainvoke({"ticket": "..."})  # async
chain.stream({"ticket": "..."})         # token-by-token, for free
```

**Answer:** Every LCEL component implements the same `Runnable` interface,
so composing them with `|` gives you `invoke`/`batch`/`stream`/`ainvoke`
uniformly across the *entire composed chain* — you get streaming through a
three-step chain without writing any streaming plumbing yourself, because
each step already knows how to pass partial output to the next. That
uniformity is also what makes `.with_fallbacks([...])` and `.with_retry()`
work as one-line wrappers around any chain, not just a single model call,
and what makes `RunnableParallel` a clean way to fan out independent
branches (e.g. summarize *and* classify a ticket in one call) instead of
hand-writing `asyncio.gather` around each piece. LCEL itself still
lives in `langchain-core` and is not deprecated; what moved to
`langchain-classic` are the prebuilt legacy chains (such as
`LLMChain` and `ConversationalRetrievalChain`). For agents, use
`create_agent` rather than composing a loop by hand.

**Likely follow-up — "when would you skip LCEL and just write a plain
Python function?"** When the "chain" is really just business logic with
one LLM call in the middle — LCEL's value is composing multiple
`Runnable` steps with shared streaming/retry/fallback behavior; wrapping a
single call in the abstraction for its own sake adds a layer without
buying anything.

## 5. Guardrails, Evaluation, and Safety — "How do you stop an agent from hallucinating a tool call or leaking sensitive data before it ships?"

```python
from langchain.agents import create_agent
from langchain.agents.middleware import HumanInTheLoopMiddleware, PIIMiddleware
from langgraph.checkpoint.memory import InMemorySaver

agent = create_agent(
    model="anthropic:claude-sonnet-5-5",
    tools=[search_internal_docs, issue_refund],
    system_prompt="Only answer from tool results. If no result supports an answer, say so.",
    checkpointer=InMemorySaver(),          # required for pausing and resuming
    middleware=[
        PIIMiddleware("email", strategy="redact", apply_to_input=True),
        PIIMiddleware("credit_card", strategy="mask", apply_to_input=True),
        HumanInTheLoopMiddleware(interrupt_on={
            "issue_refund": {"allowed_decisions": ["approve", "edit", "reject"]},
            "search-internal-docs": False,
        }),
    ],
)
```

**Answer:** Treat this as two separate problems. In 1.x, the built-in
**middleware** covers the request-time half: `PIIMiddleware` redacts,
masks, hashes or blocks personal data (set `apply_to_output` and
`apply_to_tool_results` to also check what comes back), and
`HumanInTheLoopMiddleware` pauses before risky tools until a person
approves, edits or rejects the call. For wider guardrail patterns, see
[LLM Observability and Guardrails](../evaluation-and-operations/llm-observability-and-guardrails.md). **At request time**:
pre/post filters for PII and disallowed intents, schema-constrained tool
inputs (so a malformed or out-of-policy call fails validation before it
executes), and prompt hardening — a system prompt that states the policy
explicitly, plus stripping any user-supplied text that looks like a
system instruction before it reaches the prompt. Prefer retrieval-grounded,
citation-bearing answers over free generation for anything where a wrong
answer has real consequences. **Before and after shipping a prompt/model
change**: offline evals against a golden set (does grounding, safety, and
tool-calling correctness regress?) as a CI gate, then online evals —
shadow or canary the change and compare win-rate against the current
baseline before a full rollout. [LangSmith](langchain-ecosystem.md#2-langsmith-how-do-you-debug-a-multi-step-langchain-agent-in-production-when-something-goes-wrong)
(with its eval datasets) is one practical tool for the golden-set regression
suite; see also [Evaluating LLM Output](../evaluation-and-operations/evaluating-llm-output.md), since it can turn traced production runs directly into an
evaluation dataset.

**Likely follow-up — "what's the actual failure mode of skipping the
offline eval gate?"** A prompt tweak that fixes one reported issue
silently regresses three others that weren't being watched — without a
golden set run in CI on every change, you only find out from user
complaints, after it's already in production.

| Layer | Catches | Doesn't catch |
|---|---|---|
| Input/output filters | PII leakage, disallowed intents, malformed tool args | A confidently wrong but well-formed answer |
| Offline evals (golden set) | Regressions on known failure cases, tool-calling correctness | Novel failure modes not represented in the golden set |
| Online evals (shadow/canary) | Real-world regressions the golden set missed | Slow feedback — needs live traffic to surface an issue |

## 6. Multi-Agent Coordination within LangChain — "How do you route between specialized agents, handle fallback, and add a human-in-the-loop step, without pulling in a whole separate framework?"

```python
def route(state: dict) -> str:
    intent = classify_intent(state["input"])  # cheap classifier or a small LLM call
    return {"billing": "billing_agent", "technical": "tech_agent"}.get(intent, "general_agent")

def with_fallback(primary_agent, fallback_agent):
    def run(input_):
        try:
            return primary_agent.invoke(input_)
        except Exception:  # narrow this to the errors you expect
            return fallback_agent.invoke(input_)  # e.g. a smaller/cheaper model, or a canned response
    return run
```

**Answer:** At small scale this is just software: an **intent classifier
or router function** dispatches to the specialized agent (or chain) best
suited to the request — coordination doesn't require a "master agent"
reasoning about it in natural language; a plain function is faster and
more testable. **Fallback** wraps a primary agent call in a try/except
that falls back to a cheaper model, a simpler chain, or a canned response
on failure or timeout, rather than surfacing an error to the user.
**Human-in-the-loop** is built in for `create_agent` as
`HumanInTheLoopMiddleware` (§5); it means pausing execution at a defined point — before
an irreversible action, or when the agent's own confidence is low — and
waiting for approval before continuing.

**Likely follow-up — "at what point do you reach for LangGraph instead of
hand-rolled routing and fallback functions?"** Once you need this to
actually *loop* (retry with a different tool and re-evaluate), need the
human-approval pause to survive a process restart rather than just block a
running function, or need more than two or three routing branches — at
that point you're reimplementing a state machine by hand. Note that
`create_agent` already runs on LangGraph, so you are not switching
libraries, just using its graph API directly. And
[LangGraph](langchain-ecosystem.md#1-langgraph-what-problem-does-this-solve-that-a-plain-langchain-chain-doesnt)
gives you that state machine, with persisted checkpoints, as a first-class
concept instead. For multi-agent systems built as a framework of agents
*conversing* with each other to reach a goal, rather than one LangChain
agent with routed tools/sub-chains, see
[Multi-Agent Systems](multi-agent-systems.md).

## 7. FastAPI Integration — Streaming an Agent's Response — "What's actually different about streaming an agent turn, versus streaming a plain LLM completion?"

For general FastAPI patterns — dependency injection, background tasks,
connection pooling, `asyncio.gather` for concurrent calls — see
[Dependency Injection & Background Tasks](../../python/web-frameworks/fastapi/fastapi-dependency-injection.md)
and [Performance & Production Patterns](../../python/web-frameworks/fastapi/fastapi-performance-patterns.md);
none of that is specific to serving an agent. What
*is* agent-specific is what you stream and how a stateful conversation
maps onto stateless HTTP/WebSocket connections.

```python
from fastapi import FastAPI, WebSocket, WebSocketDisconnect

app = FastAPI()

@app.websocket("/ws/chat/{session_id}")
async def websocket_endpoint(websocket: WebSocket, session_id: str):
    await websocket.accept()
    agent = get_agent()   # one shared agent; conversation state lives in the checkpointer
    try:
        while True:
            user_input = await websocket.receive_text()
            async for event in agent.astream_events(
                {"messages": [{"role": "user", "content": user_input}]},
                config={"configurable": {"thread_id": session_id}},
                version="v2",
            ):
                # Surfaces intermediate steps too: tool calls starting/ending,
                # not just the final answer's tokens.
                if event["event"] == "on_chat_model_stream":
                    await websocket.send_json({"type": "token", "data": event["data"]["chunk"].text})
                elif event["event"] == "on_tool_start":
                    await websocket.send_json({"type": "tool_start", "name": event["name"]})
    except WebSocketDisconnect:
        pass   # nothing pinned to this process; the thread can resume elsewhere
```

**Answer:** A plain completion is one stream of tokens. An agent turn can
include several LLM calls interleaved with tool calls — `astream_events` (or `agent.astream` with
`stream_mode="messages"` or `"updates"`) expose *that whole sequence* as a stream of typed events (a
tool starting, a tool finishing, each model token), so the client can show
"searching knowledge base…" while a tool runs and then stream the final
answer's tokens, instead of the connection going silent for however long
the tool call takes. That intermediate visibility is what makes an agent
feel responsive on a multi-second, multi-step turn.

**Likely follow-up — "why WebSocket instead of Server-Sent Events here, if
you're just streaming events in one direction?"** Either works for the
streaming-out half. WebSocket earns its keep when the client needs to send
something back *mid-turn* — most commonly a cancel/interrupt message while
the agent is still working, which a one-directional SSE stream can't carry
without a separate request. If the UI never needs to interrupt a running
turn, SSE is simpler and works through more corporate proxies than raw
WebSocket.

## 8. FastAPI Integration — Stateful Agents on Stateless Infrastructure — "The agent holds conversation memory — how do you reconcile that with a stateless, horizontally-scaled API?"

**Answer:** Don't keep the agent's memory pinned to a process — keep
it in a database-backed LangGraph checkpointer (for example
`PostgresSaver`), keyed by `thread_id`, the same pattern as §3 above.
The agent object itself is stateless and can be shared. A WebSocket
connection *is* naturally pinned to one server process for its lifetime,
but that's a connection-routing convenience, not a place to keep
authoritative state — if that instance restarts mid-conversation, a
reconnect needs to rebuild the same context from the external store, not
lose it.

**Likely follow-up — "what if loading state on every request is too
slow?"** Keep `SummarizationMiddleware` (§3) so the saved history stays
small, and use a connection pool for the checkpointer. Loading one
thread is usually cheap next to the model call itself.

## 9. "What changed in LangChain 1.0, and what do you do with old code?"

**Answer:**

- **`create_agent`** is the one standard way to build an agent. It
  replaces `AgentExecutor`, `initialize_agent` and
  `langgraph.prebuilt.create_react_agent`.
- **Middleware** customizes the loop with hooks: `before_agent`,
  `before_model`, `wrap_model_call`, `wrap_tool_call`, `after_model`,
  `after_agent`. Built-ins: summarization, human-in-the-loop, PII
  (personally identifiable information) handling.
- **Structured output** is part of the main loop: pass `response_format`
  (a Pydantic model) and read `result["structured_response"]`.
- **Standard content blocks**: `message.content_blocks` gives one
  provider-neutral shape for text, reasoning and tool calls.
- **Smaller namespace**: old chains, retrievers and the hub moved to
  **`langchain-classic`** (`pip install langchain-classic`). Legacy code
  often needs only changed imports to keep running.
- **Stability**: no breaking changes were promised until 2.0.
- **LangServe** is reported as no longer actively developed. For new
  APIs, serve the agent from plain FastAPI (§7); see
  [LangChain Ecosystem §3](langchain-ecosystem.md).
- Migration order for old code: swap to `langchain-classic` imports to
  get running, then move agents to `create_agent`, then replace memory
  classes with checkpointers and middleware.

**Legacy (`langchain-classic`) example, for reading old code only:**

```python
from langchain_classic.agents import AgentExecutor, create_react_agent  # legacy
```

## 10. Interview Questions You're Likely to Get Asked

**Agents and tools**

- "ReAct or plan-and-execute?" - expects ReAct when each step depends
  on the last result, plan-first when steps are independent, [§1](#1-agent-types-and-execution-patterns-react-vs-plan-and-execute-vs-a-plain-conversational-chain-when-do-you-pick-which).
- "How does the model choose a tool?" - expects it only sees the name
  and description, so narrow tools with precise descriptions, [§2](#2-tool-integration-and-custom-tool-creation-how-do-you-build-a-custom-tool-and-what-actually-makes-an-agent-pick-the-right-one).

**State and production**

- "How do you give an agent memory across turns on stateless
  servers?" - expects a database-backed checkpointer with a
  `thread_id`, plus summarization, [§3](#3-memory-systems-buffer-summary-or-entity-memory-how-do-you-choose-and-what-breaks-with-each).
- "How do you add approval before a risky action?" - expects
  `HumanInTheLoopMiddleware` with a checkpointer, [§5](#5-guardrails-evaluation-and-safety-how-do-you-stop-an-agent-from-hallucinating-a-tool-call-or-leaking-sensitive-data-before-it-ships).
- "What does LCEL give you?" - expects one `Runnable` interface:
  streaming, batch, retries and fallbacks for free, [§4](#4-chain-composition-with-lcel-what-does-prompt-model-parser-actually-buy-you-over-calling-each-piece-by-hand).
- "How do you stream an agent turn?" - expects event streaming that
  shows tool steps, not just tokens, [§7](#7-fastapi-integration-streaming-an-agents-response-whats-actually-different-about-streaming-an-agent-turn-versus-streaming-a-plain-llm-completion).

**Ecosystem**

- "What changed in LangChain 1.0?" - expects `create_agent`,
  middleware, `langchain-classic`, and LangGraph as the runtime, [§9](#9-what-changed-in-langchain-10-and-what-do-you-do-with-old-code).
- "Where does LangGraph fit?" - expects durable, stateful, branching
  workflows, [§6](#6-multi-agent-coordination-within-langchain-how-do-you-route-between-specialized-agents-handle-fallback-and-add-a-human-in-the-loop-step-without-pulling-in-a-whole-separate-framework).

## Code Samples

Runnable-pattern examples in `code_samples/chapter-22/` (the LangChain and
FastAPI classes in some of these are hand-rolled/mocked stand-ins rather
than the real libraries, so read them as reference architecture — the
patterns they demonstrate — not as drop-in production code):

- `langchain_agent.py` — `ReActAgent` and `PlanAndExecuteAgent`
  implementations, a custom `BaseTool` subclass, and `ConversationBuffer`/
  `EntityMemory` classes — the agent-type, tool, and memory patterns from
  §1–3 above.
- `fastapi_integration.py` — a real FastAPI app (`ConversationalAIService`,
  `SessionManager`, `WebSocketManager`, `RateLimiter`) wiring conversation
  endpoints, a streaming WebSocket chat endpoint, and Redis-backed session
  state — the §7–8 patterns above, plus a full rate limiter and auth
  dependency.
- `multi_agent_orchestration.py` — `WorkflowOrchestrator` coordinating
  multiple specialized `Agent` subclasses through a `Task`/`Workflow`
  dependency graph with retries — a fuller, workflow-engine-style version
  of the routing/fallback pattern in §6.
- `testing_examples.py` — integration tests (`LangChainAgentTests`,
  `FastAPIIntegrationTests`, `MultiAgentOrchestrationTests`) exercising the
  other modules together, including a mocked Redis pool and generated test
  fixtures — a template for testing an agent pipeline end-to-end rather
  than only unit-testing each piece.
- `production_deployment.py` — `HealthChecker`, `MetricsCollector`,
  `CircuitBreaker`, `LoadBalancer`, and `AutoScaler` implementations —
  general production-ops patterns (health checks, circuit breaking,
  autoscaling) applied around an agent service; not LangChain-specific,
  but a concrete reference for wiring these up around an agent deployment.
- `config.ini` — example configuration layout (DB pools, Redis, rate
  limits, circuit-breaker thresholds, feature flags) for a production
  deployment of the services above.

Note: these samples predate LangChain 1.0 and use hand-rolled or
older-style classes (for example `ConversationBuffer` and `EntityMemory`
stand-ins), so they do not match the 1.x code above. For the 1.x
equivalents, install the current packages instead:

```bash
pip install langchain langchain-anthropic langgraph fastapi uvicorn pydantic pytest
```
