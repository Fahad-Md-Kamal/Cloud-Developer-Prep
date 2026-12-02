---
title: "Tool Calling & Structured Outputs: How Models Use Tools and Return Reliable JSON"
---

# Tool Calling & Structured Outputs: How Models Use Tools and Return Reliable JSON

A language model only produces text. Tool calling is the protocol that turns
that text into actions, and structured outputs make the text safe to feed
into code. Almost every agent, assistant and extraction pipeline is built on
these two features. Builds on
[Prompt Engineering & Context Management](prompt-engineering.md) (prompt
level JSON) and [How LLMs Actually Work](../fundamentals/how-llms-actually-work.md).
The loop that repeats tool calls is covered in
[Agentic AI Fundamentals](../agents/agentic-ai-fundamentals.md), and the open
standard for sharing tools is [Model Context Protocol (MCP)](../agents/model-context-protocol.md).

!!! note "Version"
    Code uses the Anthropic Python SDK as documented in December 2026.
    Parameter names and which models accept them change, so check the
    vendor's tool-use documentation. OpenAI and Google offer the same ideas
    with different field names, described here in general terms.

## 1. "What actually happens when a model 'calls a tool'?"

<svg viewBox="0 20 900 420" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Live view of tool calling: the app sends a question with tool definitions, the model replies with tool-use requests, the app runs the tools and returns all results together, and the model writes the final answer" style="width:100%;max-width:900px;height:auto;display:block;margin:0 auto;font-family:sans-serif">
<circle cx="113.76" cy="424" r="6" fill="#d9534f" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="246.32" cy="424" r="6" fill="#e08a1e" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="360.4" cy="424" r="6" fill="#17a2b8" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="511.44" cy="424" r="6" fill="#2e9b5f" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="588.56" cy="424" r="6" fill="#2f6fdd" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="727.28" cy="424" r="6" fill="#8e44ad" stroke="#ffffff" stroke-width="1.5"/>
<path d="M170 200 L390 200" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M170 175 L700 85" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M170 225 L700 325" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M90 180 L475 180" fill="none" stroke="#d9534f" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M475 210 L90 210" fill="none" stroke="#e08a1e" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M90 175 L795 85" fill="none" stroke="#17a2b8" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M90 230 L795 330" fill="none" stroke="#17a2b8" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M795 110 L90 195" fill="none" stroke="#2e9b5f" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M795 300 L90 240" fill="none" stroke="#2e9b5f" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M90 255 L90 330 L475 330 L475 250" fill="none" stroke="#2f6fdd" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M560 215 L640 215 L640 400 L90 400 L90 250" fill="none" stroke="#8e44ad" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<rect x="10" y="150" width="160" height="100" rx="8" fill="#e8f0fe" stroke="#4a6fa5"/>
<text x="90" y="187" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Your app</text>
<text x="90" y="204" text-anchor="middle" font-size="11" fill="#1a1a1a">runs the loop,</text>
<text x="90" y="221" text-anchor="middle" font-size="11" fill="#1a1a1a">runs the tools</text>
<rect x="390" y="150" width="170" height="100" rx="8" fill="#fdecea" stroke="#d9534f"/>
<text x="475" y="187" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Model API</text>
<text x="475" y="204" text-anchor="middle" font-size="11" fill="#1a1a1a">decides, never</text>
<text x="475" y="221" text-anchor="middle" font-size="11" fill="#1a1a1a">executes anything</text>
<rect x="700" y="40" width="190" height="80" rx="8" fill="#e6f4ea" stroke="#3f8f5a"/>
<text x="795" y="75.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Tool: get&#95;weather</text>
<text x="795" y="92.5" text-anchor="middle" font-size="11" fill="#1a1a1a">input: city</text>
<rect x="700" y="290" width="190" height="80" rx="8" fill="#e6f4ea" stroke="#3f8f5a"/>
<text x="795" y="325.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Tool: search&#95;orders</text>
<text x="795" y="342.5" text-anchor="middle" font-size="11" fill="#1a1a1a">input: customer id</text>
<text x="123.76" y="428" text-anchor="start" font-size="11" fill="#1a1a1a">question + tools</text>
<text x="256.32" y="428" text-anchor="start" font-size="11" fill="#1a1a1a">tool requests</text>
<text x="370.4" y="428" text-anchor="start" font-size="11" fill="#1a1a1a">your code runs them</text>
<text x="521.44" y="428" text-anchor="start" font-size="11" fill="#1a1a1a">results</text>
<text x="598.56" y="428" text-anchor="start" font-size="11" fill="#1a1a1a">back to the model</text>
<text x="737.28" y="428" text-anchor="start" font-size="11" fill="#1a1a1a">answer</text>
<rect x="387" y="147" width="176" height="106" rx="10" fill="none" stroke="#d9534f" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.4899;0.5168;0.5973;0.6242;1" dur="7.45s" repeatCount="indefinite"/></rect>
<rect x="7" y="147" width="166" height="106" rx="10" fill="none" stroke="#e08a1e" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.3289;0.3557;0.4362;0.4631;1" dur="7.45s" repeatCount="indefinite"/></rect>
<rect x="697" y="37" width="196" height="86" rx="10" fill="none" stroke="#17a2b8" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.421;0.4396;0.4957;0.5143;1" dur="10.7072s" repeatCount="indefinite"/></rect>
<rect x="697" y="287" width="196" height="86" rx="10" fill="none" stroke="#17a2b8" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.3844;0.403;0.459;0.4776;1" dur="10.7206s" repeatCount="indefinite"/></rect>
<g opacity="0"><animateMotion dur="7.45s" begin="-0s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.5168;1" path="M90 180 L475 180"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0336;0.4832;0.5168;1" dur="7.45s" begin="-0s" repeatCount="indefinite"/><circle r="7" fill="#d9534f" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0134;0.5034;0.5168;1" dur="7.45s" repeatCount="indefinite"/>messages + tool definitions</text><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.5168;0.5168;0.5168;0.5168;1" dur="7.45s" repeatCount="indefinite"/></text></g>
<g opacity="0"><animateMotion dur="7.45s" begin="-1.2s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.5168;1" path="M475 210 L90 210"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0336;0.4832;0.5168;1" dur="7.45s" begin="-1.2s" repeatCount="indefinite"/><circle r="7" fill="#e08a1e" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-1.2s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0134;0.5034;0.5168;1" dur="7.45s" repeatCount="indefinite"/>stop&#95;reason: tool&#95;use (2 calls)</text></g>
<g opacity="0"><animateMotion dur="10.7072s" begin="-2.4s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.6638;1" path="M90 175 L795 85"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0233;0.6404;0.6638;1" dur="10.7072s" begin="-2.4s" repeatCount="indefinite"/><circle r="7" fill="#17a2b8" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-2.4s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0093;0.6544;0.6638;1" dur="10.7072s" repeatCount="indefinite"/>run get&#95;weather('Oslo')</text></g>
<g opacity="0"><animateMotion dur="10.7206s" begin="-2.8s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.6642;1" path="M90 230 L795 330"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0233;0.6409;0.6642;1" dur="10.7206s" begin="-2.8s" repeatCount="indefinite"/><circle r="7" fill="#17a2b8" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-2.8s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0093;0.6549;0.6642;1" dur="10.7206s" repeatCount="indefinite"/>run search&#95;orders(42)</text></g>
<g opacity="0"><animateMotion dur="10.7011s" begin="-3.6s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.6636;1" path="M795 110 L90 195"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0234;0.6402;0.6636;1" dur="10.7011s" begin="-3.6s" repeatCount="indefinite"/><circle r="7" fill="#2e9b5f" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-3.6s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0093;0.6542;0.6636;1" dur="10.7011s" repeatCount="indefinite"/>result: 4 C, rain</text></g>
<g opacity="0"><animateMotion dur="10.6755s" begin="-4s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.6628;1" path="M795 300 L90 240"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0234;0.6394;0.6628;1" dur="10.6755s" begin="-4s" repeatCount="indefinite"/><circle r="7" fill="#2e9b5f" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-4s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0094;0.6534;0.6628;1" dur="10.6755s" repeatCount="indefinite"/>result: 2 open orders</text></g>
<g opacity="0"><animateMotion dur="9s" begin="-4.8s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.6;1" path="M90 255 L90 330 L475 330 L475 250"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0278;0.5722;0.6;1" dur="9s" begin="-4.8s" repeatCount="indefinite"/><circle r="7" fill="#2f6fdd" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-4.8s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0111;0.5;0.5111;1" dur="9s" repeatCount="indefinite"/>both tool&#95;result blocks, one message</text><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-4.8s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.5111;0.5222;0.5889;0.6;1" dur="9s" repeatCount="indefinite"/></text></g>
<g opacity="0"><animateMotion dur="13.25s" begin="-5.6s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.7283;1" path="M560 215 L640 215 L640 400 L90 400 L90 250"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0189;0.7094;0.7283;1" dur="13.25s" begin="-5.6s" repeatCount="indefinite"/><circle r="7" fill="#8e44ad" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-5.6s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0075;0.7208;0.7283;1" dur="13.25s" repeatCount="indefinite"/>final answer in plain text</text></g>
</svg>

**Answer:** The model never runs anything. It *asks* for a tool to be run,
in a structured message, and your code does the work.

1. **Your app sends** the user's message *and* a list of **tool
   definitions** (name, description, input schema).
2. **The model replies** with either text, or a **tool-use request**: "call
   `get_weather` with `{"city": "Oslo"}`". The response stops with a
   reason such as `tool_use`.
3. **Your code runs the tool** (an HTTP call, a database query, a function).
   You decide if it is allowed and what it returns.
4. **You send the result back** as a tool-result message that carries the
   request's ID.
5. **The model continues,** possibly asking for more tools, until it writes
   the final answer.

- **It is a conversation, not a function call.** The model sees the
  results as new messages and the whole exchange is the context. Every
  loop iteration resends the history, so cost grows with the length. See
  [Context Engineering & Agent Memory](context-engineering-and-agent-memory.md).
- **Parallel calls:** the model can request several independent tools in
  one reply. Run them concurrently and return **all results in one
  message**. Splitting them across messages teaches the model to stop
  calling tools in parallel.
- **A tool the model cannot see does not exist,** and a tool it cannot
  understand will be misused. The *description is a prompt*.
- **Other vendors** use the same pattern: OpenAI's Responses API returns
  function-call items and expects function-call outputs matching their call
  IDs, and Gemini has function calling with function responses. The shapes
  differ, the loop is the same.

```python
import anthropic
client = anthropic.Anthropic()

tools = [{
    "name": "get_weather",
    "description": "Get the current weather for a city. Use for any question about weather now.",
    "input_schema": {
        "type": "object",
        "properties": {"city": {"type": "string", "description": "City name, e.g. Oslo"}},
        "required": ["city"],
    },
}]
messages = [{"role": "user", "content": "Do I need an umbrella in Oslo?"}]

while True:                                                     # the manual agentic loop
    response = client.messages.create(model="claude-opus-5-5", max_tokens=16000, tools=tools, messages=messages)
    if response.stop_reason == "end_turn":
        break
    messages.append({"role": "assistant", "content": response.content})   # keep tool_use blocks
    results = []
    for block in response.content:
        if block.type == "tool_use":
            results.append({
                "type": "tool_result",
                "tool_use_id": block.id,                        # must match the request's id
                "content": run_tool(block.name, block.input),   # your code, your checks
            })
    messages.append({"role": "user", "content": results})       # ALL results in one message

print(next(b.text for b in response.content if b.type == "text"))
```

- **Prefer the SDK's tool runner** (`client.beta.messages.tool_runner` with
  `@beta_tool`) when you do not need custom loop control. It generates the
  schema from type hints and runs the loop for you.
- **Errors go back to the model.** Return a `tool_result` with
  `"is_error": True` and a message that says how to fix the call (for
  example "city not found, give a city name"). The model can then retry.
  Do not drop the result.

## 2. "How do I design good tools?"

**Answer:** Few, clear, safe, and shaped for a model, not for a human
developer.

- **Descriptions matter most.** Say when to use the tool, when *not* to, and
  what the inputs mean. Include units and formats. Poor descriptions cause
  wrong or missing calls.
- **Few tools beat many.** Overlapping tools confuse the model. Merge
  near-duplicates, and consider one `search` tool over ten narrow ones.
- **Make inputs hard to get wrong:** use `enum`s, required fields, formats
  (`date`), and simple types. Avoid free-form strings where a choice list
  works.
- **Return small, relevant results.** A tool that dumps 50,000 tokens of
  JSON wastes context and hides the answer. Trim fields, paginate, and
  summarize.
- **Make results self-explanatory:** human-readable names beat internal
  IDs, and clear errors beat stack traces.
- **Many tools?** Tool definitions take tokens on every request. Some APIs
  offer **tool search**: tools are marked as deferred and loaded only when
  needed. Programmatic tool calling lets the model write code that calls
  your tools inside a sandbox, which cuts round trips for batch work.
- **Idempotency and safety:** assume a call may be repeated. Prefer
  read-only tools, and give write tools narrow scope. See §5.
- **Forced tool use is being phased out on newer models.** Setting
  `tool_choice` to force a specific tool returns an error on several
  current Claude models. Use the default (`auto`), name the tool in the
  prompt, and use `strict: true` (§3) for schema guarantees.

## 3. "How do I get reliable JSON out of a model?"

**Answer:** Ask the API for structured output, rather than asking nicely in
the prompt and hoping.

| Approach | Reliability | Use for |
|---|---|---|
| **Prompt only** ("reply in JSON") | Low to medium. Breaks on extra text, quotes, missing keys | Prototypes |
| **Structured outputs** (schema-constrained generation) | Valid JSON that matches the schema | Extraction, classification, anything parsed by code |
| **Strict tool use** (`strict: true` on a tool) | Tool arguments always match the input schema | Reliable tool calls |

```python
from pydantic import BaseModel
import anthropic

class ContactInfo(BaseModel):
    name: str
    email: str
    plan: str
    demo_requested: bool

client = anthropic.Anthropic()
response = client.messages.parse(
    model="claude-opus-5-5",
    max_tokens=16000,
    messages=[{"role": "user", "content": "Extract: John Smith (john@example.com) wants the Enterprise plan and a demo."}],
    output_format=ContactInfo,                 # the SDK turns the Pydantic model into a JSON Schema
)
contact = response.parsed_output               # a validated ContactInfo object
```

- **Raw schema alternative:** pass `output_config={"format": {"type":
  "json_schema", "schema": {...}}}` to `messages.create()` and parse the
  first text block yourself.
- **How it works:** the decoder only allows tokens that keep the output
  valid for the schema (constrained decoding). The *shape* is guaranteed,
  the *content* is not: a field can be valid and still wrong.
- **Always validate meaning anyway:** ranges, cross-field rules, and
  business checks. See [Data Modeling](../../python/types-and-data-modeling/data-modeling-dataclasses-and-pydantic.md).
- **Know the limits:**
    - Some schema features are unsupported, and complex or recursive schemas
      may be rejected.
    - If generation is cut off (`max_tokens`) or the model refuses
      (`stop_reason: refusal`), the JSON can be incomplete or absent. Check
      `stop_reason` before parsing.
    - Do not combine features that conflict (for example, citations and a
      JSON format on the same request can be rejected).
- **Design schemas for the model:** clear field names and descriptions,
  `enum` for categories, `null` where information may be missing instead of
  forcing the model to invent a value.
- **Assistant prefill is gone on current models.** The older trick of
  starting the reply with `{` to force JSON no longer works. Use structured
  outputs.
- Other vendors offer the same idea: JSON-schema output modes and typed
  parse helpers in their SDKs.

## 4. "How do tools connect to MCP and to servers?"

- **A tool can be any function you write,** or a tool from an **MCP
  server**: a standard way for an AI app to discover and call tools from
  other programs. See [Model Context Protocol](../agents/model-context-protocol.md).
- **Server-side tools** run on the vendor's infrastructure (web search,
  code execution, web fetch). You declare them, and results come back in the
  same response. You write no loop for them. Errors arrive as results with
  an error code, not as exceptions.
- **Client tools** run in your code (everything in §1). You own the
  security, timeouts and cost.
- **Tool use inside streaming:** large tool inputs can stream as the model
  writes them. Validate the parsed input against the schema before running
  it, since a cut-off stream can leave it incomplete.

## 5. "What are the security and reliability risks?"

**Answer:** The model's request is *untrusted input*. Treat a tool call like
a request from the internet.

- **Never execute blindly.** Validate arguments, check authorization for
  *this user*, and apply limits (rows, size, time, spend).
- **Least privilege.** Give the agent read-only access unless writing is
  essential. A tool that can "run any SQL" or "send any email" is a
  prompt-injection target.
- **Prompt injection arrives through tool results.** A web page, document or
  email returned by a tool can contain instructions. Treat results as data.
  Require human approval for risky actions. See
  [Prompt Engineering §4](prompt-engineering.md) and
  [AI & LLM Security](../../security/ai-and-llm-security.md).
- **Confirm irreversible actions** (delete, pay, send) with a person or a
  second check. See [LLM Observability & Guardrails](../evaluation-and-operations/llm-observability-and-guardrails.md).
- **Bound the loop:** maximum iterations, maximum tokens, timeouts, so a
  confused model cannot run forever and spend money.
- **Idempotency and retries:** a model may call a tool twice. Make write
  tools safe to repeat (idempotency keys), and return the same result.
- **Log every call** (tool, arguments, result, who, why) for audit and
  debugging.

## 6. Interview Questions You're Likely to Get Asked

**Mechanics**

- "How does tool calling work? Does the model run the tool?" — expects the
  model only requests, the app executes, and the result returns as a message
  (§1).
- "What do you do when the model asks for two tools at once?" — expects run
  them in parallel and return all results in one message (§1).
- "A tool fails. What do you send back?" — expects a tool result flagged as
  an error with a helpful message, so the model can retry (§1).

**Design**

- "What makes a good tool definition?" — expects a clear description, few
  non-overlapping tools, constrained inputs, small outputs (§2).
- "How do you get guaranteed-valid JSON from a model?" — expects structured
  outputs or strict tool use, and still validating meaning (§3).
- "What can go wrong with structured outputs?" — expects truncation,
  refusals, unsupported schema features, valid-but-wrong content (§3).

**Safety**

- "How could an attacker abuse an agent with tools?" — expects prompt
  injection via tool results or retrieved text, excessive permissions (§5).
- "How do you stop an agent loop from running away?" — expects iteration,
  token and time limits, approval for risky steps (§5).

## Code Samples

No dedicated code samples for this page. The snippets in §1 and §3 are
complete when `run_tool` is implemented. A minimal `run_tool`:

```python
def run_tool(name: str, args: dict) -> str:
    if name == "get_weather":
        city = args["city"].strip()
        if not city:
            return "Error: city is required"
        return f"Light rain in {city}, 4 C"          # call a real weather API here
    return f"Error: unknown tool {name}"
```
