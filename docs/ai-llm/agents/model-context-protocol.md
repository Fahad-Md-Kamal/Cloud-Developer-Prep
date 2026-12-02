---
title: "Model Context Protocol (MCP)"
---

# Model Context Protocol (MCP)

MCP (Model Context Protocol, an open standard for connecting AI
applications to tools and data) is the common plug between AI
applications and the outside world. Claude Code itself is an MCP client.
This page covers what problem MCP solves, how it works, and how to build
and secure a server.

!!! note "Version"
    This page reflects the MCP specification revision **2026-07-28**
    (the previous revision was 2025-11-25), as of December 2026.
    The protocol is still moving fast. Check
    [modelcontextprotocol.io](https://modelcontextprotocol.io/specification/2026-07-28/changelog)
    for the current revision and your SDK's docs for exact APIs.

## 1. "What problem does MCP actually solve that tool-calling didn't already?"

**Answer:**

- [Tool-calling itself](../fundamentals/how-llms-actually-work.md#6-when-an-agent-decides-to-call-a-tool-is-it-actually-reasoning-about-that-decision)
  — a model generating structured output that an application recognizes
  and executes — already existed before MCP, and MCP doesn't change that
  mechanism at all.
- What it actually solves is an **integration** problem: without a
  shared standard, every AI application that wants to read a file, query
  a database, or call an internal API has to write bespoke integration
  code for each tool or data source — and every tool/data source that
  wants to be usable by AI applications has to write bespoke
  integrations for each client. That's an N×M problem: N applications
  times M tools/data sources, each pair needing its own glue code.
- MCP standardizes the interface in the middle, the same shape as other
  successful standards: any MCP-compatible client can talk to any
  MCP-compatible server with zero bespoke integration code, the same way
  a USB-C port lets any compliant device talk to any compliant cable
  without a custom adapter per device.
- Concretely, this means a tool/data-source author writes **one** MCP
  server, and it instantly becomes usable by every MCP-compatible AI
  application (Claude Code, Claude Desktop, and others) — not a
  per-application integration.

## 2. "What's the actual client-server architecture, mechanically?"

<svg viewBox="0 40 900 380" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Live view of the Model Context Protocol: an AI application with an MCP client connects to several MCP servers, discovers their tools and resources, and calls them with JSON-RPC messages" style="width:100%;max-width:900px;height:auto;display:block;margin:0 auto;font-family:sans-serif">
<circle cx="98.36" cy="388" r="6" fill="#2f6fdd" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="274.04" cy="388" r="6" fill="#17a2b8" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="369.64" cy="388" r="6" fill="#d9534f" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="471.4" cy="388" r="6" fill="#2e9b5f" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="573.16" cy="388" r="6" fill="#e08a1e" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="699.56" cy="388" r="6" fill="#8e44ad" stroke="#ffffff" stroke-width="1.5"/>
<path d="M240 185 L600 100" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M240 185 L600 210" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M240 185 L600 320" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M130 140 L740 85" fill="none" stroke="#2f6fdd" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M130 160 L740 195" fill="none" stroke="#17a2b8" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M130 190 L740 100" fill="none" stroke="#d9534f" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M740 110 L130 210" fill="none" stroke="#2e9b5f" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M130 235 L740 305" fill="none" stroke="#e08a1e" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M740 320 L130 255" fill="none" stroke="#8e44ad" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<rect x="10" y="90" width="230" height="190" rx="8" fill="#fdecea" stroke="#d9534f"/>
<text x="125" y="172" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">AI application (host)</text>
<text x="125" y="189" text-anchor="middle" font-size="11" fill="#1a1a1a">the LLM +</text>
<text x="125" y="206" text-anchor="middle" font-size="11" fill="#1a1a1a">an MCP client per server</text>
<rect x="600" y="60" width="280" height="80" rx="8" fill="#e6f4ea" stroke="#3f8f5a"/>
<text x="740" y="95.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">GitHub MCP server</text>
<text x="740" y="112.5" text-anchor="middle" font-size="11" fill="#1a1a1a">tools: create&#95;issue, list&#95;prs</text>
<rect x="600" y="170" width="280" height="80" rx="8" fill="#e6f4ea" stroke="#3f8f5a"/>
<text x="740" y="205.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Database MCP server</text>
<text x="740" y="222.5" text-anchor="middle" font-size="11" fill="#1a1a1a">tools: query; resource: schema</text>
<rect x="600" y="280" width="280" height="80" rx="8" fill="#e6f4ea" stroke="#3f8f5a"/>
<text x="740" y="315.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Files MCP server</text>
<text x="740" y="332.5" text-anchor="middle" font-size="11" fill="#1a1a1a">resources: project files</text>
<text x="420" y="346" text-anchor="middle" font-size="11" fill="#555">stdio (local process)  or  Streamable HTTP (remote). 2026-07-28 spec: stateless, version and capabilities travel with each request</text>
<text x="108.36" y="392" text-anchor="start" font-size="11" fill="#1a1a1a">discover (no handshake)</text>
<text x="284.04" y="392" text-anchor="start" font-size="11" fill="#1a1a1a">list tools</text>
<text x="379.64" y="392" text-anchor="start" font-size="11" fill="#1a1a1a">call a tool</text>
<text x="481.4" y="392" text-anchor="start" font-size="11" fill="#1a1a1a">tool result</text>
<text x="583.16" y="392" text-anchor="start" font-size="11" fill="#1a1a1a">read a resource</text>
<text x="709.56" y="392" text-anchor="start" font-size="11" fill="#1a1a1a">resource data</text>
<rect x="597" y="57" width="286" height="86" rx="10" fill="none" stroke="#2f6fdd" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.5526;0.6023;0.7515;0.8012;1" dur="4.0235s" repeatCount="indefinite"/></rect>
<rect x="597" y="167" width="286" height="86" rx="10" fill="none" stroke="#17a2b8" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.4024;0.4522;0.6016;0.6514;1" dur="4.0158s" repeatCount="indefinite"/></rect>
<rect x="595" y="55" width="290" height="90" rx="11" fill="none" stroke="#d9534f" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.228;0.2763;0.421;0.4693;1" dur="4.1453s" repeatCount="indefinite"/></rect>
<rect x="7" y="87" width="236" height="196" rx="10" fill="none" stroke="#2e9b5f" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.0369;0.0851;0.2295;0.2777;1" dur="4.1534s" repeatCount="indefinite"/></rect>
<rect x="597" y="277" width="286" height="86" rx="10" fill="none" stroke="#e08a1e" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.3055;0.3551;0.5039;0.5535;1" dur="4.0316s" repeatCount="indefinite"/></rect>
<g opacity="0"><animateMotion dur="8.0471s" begin="-0s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.8012;1" path="M130 140 L740 85"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0311;0.7701;0.8012;1" dur="8.0471s" begin="-0s" repeatCount="indefinite"/><circle r="7" fill="#2f6fdd" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0124;0.7887;0.8012;1" dur="8.0471s" repeatCount="indefinite"/>server/discover</text><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.8012;0.8012;0.8012;0.8012;1" dur="8.0471s" repeatCount="indefinite"/>capabilities + tools</text></g>
<g opacity="0"><animateMotion dur="8.0471s" begin="-4.0235s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.8012;1" path="M130 140 L740 85"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0311;0.7701;0.8012;1" dur="8.0471s" begin="-4.0235s" repeatCount="indefinite"/><circle r="7" fill="#2f6fdd" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="8.0316s" begin="-0.6s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.8008;1" path="M130 160 L740 195"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0311;0.7697;0.8008;1" dur="8.0316s" begin="-0.6s" repeatCount="indefinite"/><circle r="7" fill="#17a2b8" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0.6s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0125;0.7883;0.8008;1" dur="8.0316s" repeatCount="indefinite"/>tools/list</text><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0.6s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.8008;0.8008;0.8008;0.8008;1" dur="8.0316s" repeatCount="indefinite"/>query, schema</text></g>
<g opacity="0"><animateMotion dur="8.0316s" begin="-4.6158s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.8008;1" path="M130 160 L740 195"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0311;0.7697;0.8008;1" dur="8.0316s" begin="-4.6158s" repeatCount="indefinite"/><circle r="7" fill="#17a2b8" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="8.2906s" begin="-1.2s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.7829;1" path="M130 190 L740 100"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0302;0.7527;0.7829;1" dur="8.2906s" begin="-1.2s" repeatCount="indefinite"/><circle r="7" fill="#d9534f" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-1.2s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0121;0.7708;0.7829;1" dur="8.2906s" repeatCount="indefinite"/>tools/call create&#95;issue</text><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-1.2s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.7829;0.7829;0.7829;0.7829;1" dur="8.2906s" repeatCount="indefinite"/>args as JSON</text></g>
<g opacity="0"><animateMotion dur="8.2906s" begin="-5.3453s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.7829;1" path="M130 190 L740 100"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0302;0.7527;0.7829;1" dur="8.2906s" begin="-5.3453s" repeatCount="indefinite"/><circle r="7" fill="#d9534f" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="8.3068s" begin="-2s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.7833;1" path="M740 110 L130 210"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0301;0.7532;0.7833;1" dur="8.3068s" begin="-2s" repeatCount="indefinite"/><circle r="7" fill="#2e9b5f" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-2s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.012;0.7713;0.7833;1" dur="8.3068s" repeatCount="indefinite"/>result: issue #42</text></g>
<g opacity="0"><animateMotion dur="8.3068s" begin="-6.1534s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.7833;1" path="M740 110 L130 210"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0301;0.7532;0.7833;1" dur="8.3068s" begin="-6.1534s" repeatCount="indefinite"/><circle r="7" fill="#2e9b5f" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="8.0632s" begin="-1s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.8016;1" path="M130 235 L740 305"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.031;0.7706;0.8016;1" dur="8.0632s" begin="-1s" repeatCount="indefinite"/><circle r="7" fill="#e08a1e" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-1s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0124;0.7892;0.8016;1" dur="8.0632s" repeatCount="indefinite"/>resources/read file</text></g>
<g opacity="0"><animateMotion dur="8.0632s" begin="-5.0316s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.8016;1" path="M130 235 L740 305"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.031;0.7706;0.8016;1" dur="8.0632s" begin="-5.0316s" repeatCount="indefinite"/><circle r="7" fill="#e08a1e" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="8.0574s" begin="-2.4s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.8014;1" path="M740 320 L130 255"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.031;0.7704;0.8014;1" dur="8.0574s" begin="-2.4s" repeatCount="indefinite"/><circle r="7" fill="#8e44ad" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-2.4s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0124;0.789;0.8014;1" dur="8.0574s" repeatCount="indefinite"/>file contents</text></g>
<g opacity="0"><animateMotion dur="8.0574s" begin="-6.4287s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.8014;1" path="M740 320 L130 255"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.031;0.7704;0.8014;1" dur="8.0574s" begin="-6.4287s" repeatCount="indefinite"/><circle r="7" fill="#8e44ad" stroke="#ffffff" stroke-width="2"/></g>
</svg>

**Answer:**

- An **MCP host** is the AI application itself (Claude Code, for
  example) — it runs one or more **MCP clients**, each of which connects
  to a separate **MCP server**.
- A server exposes some combination of three things:
    - **Tools** — callable functions the model can invoke (the same
      structured-output tool-calling mechanism as always, just exposed
      through this standard interface).
    - **Resources** — readable data the host can pull into context (a
      file's contents, a query result) without that data needing to be a
      callable function.
    - **Prompts** — reusable prompt templates the server provides, so
      common task framings don't need to be reinvented per client.
- Communication uses **JSON-RPC 2.0** (a lightweight remote-procedure-call
  message format) over one of two transports:
    - **stdio** — the server runs as a local subprocess and talks over
      stdin/stdout. The usual choice for a tool on the same machine.
    - **Streamable HTTP** — the server is a web endpoint (for example
      `https://example.com/mcp`). Every message is its own HTTP POST, and
      the server replies with plain JSON or a Server-Sent Events (SSE)
      stream. This is the remote transport.
    - The older **HTTP+SSE** transport is deprecated. New servers
      should not use it.
- Since 2026-07-28 the protocol is **stateless**: there is no
  `initialize` handshake and no session id. Each request carries its
  protocol version and client capabilities in `_meta`. A client can call
  `server/discover` to learn what a server supports. Earlier revisions
  (up to 2025-11-25) opened with an `initialize` /
  `notifications/initialized` handshake and could assign an
  `Mcp-Session-Id`. Older servers still exist, so clients keep a fallback.
- None of this changes what the model itself is doing — it's still just
  generating text, including the occasional structured tool-call-shaped
  output. MCP standardizes *how the host discovers and exposes* what's
  available to the model in the first place, not the generation
  mechanism underneath.

## 3. "How is an MCP tool actually different from a function the model calls directly?"

**Answer:**

- Mechanically, it isn't — once the host has made the tool available to
  the model, the model calls it exactly the same way it would call any
  other tool: by generating structured output matching the tool's
  declared schema, which the host recognizes and executes.
- The difference is entirely upstream of that moment: a hand-written
  tool function is wired into one specific application's codebase,
  while an MCP tool is exposed by a standalone server process that any
  MCP-compatible host can connect to and discover without custom code.
- This is also why building an MCP server doesn't require a different
  mental model of tool design than the advice already covered in
  [LangChain Agents §2](langchain-agents.md#2-tool-integration-and-custom-tool-creation-how-do-you-build-a-custom-tool-and-what-actually-makes-an-agent-pick-the-right-one)
  — narrow, single-purpose tools with precise descriptions matter
  exactly as much here, since the model is still picking a tool by
  matching its description against context, regardless of which
  protocol exposed that tool to it.

## 4. "When would you actually build an MCP server instead of just writing a custom tool function?"

**Answer:**

- Writing a plain function wired directly into your application is
  simpler and fine when the integration is genuinely one-off — a tool
  only one specific agent in one specific codebase will ever call.
- Build an MCP server when the same capability — a company's internal
  API, a specific database, a file system, a third-party service — needs
  to be reusable across multiple different AI applications or clients
  without re-implementing the same integration logic for each one.
- The same reasoning that favors a shared library over copy-pasted code
  across projects applies here: a one-off integration doesn't earn the
  extra process/protocol overhead, but a genuinely reused one earns it
  back many times over.

| Pros | Cons / Trade-offs |
|---|---|
| Write one server, usable by any MCP-compatible client — no per-application integration code | Real overhead (a separate process, a protocol layer) for a tool that will only ever be used by one application |
| Standard interface means a new AI application can use existing MCP servers with zero extra integration work | Still a relatively new, fast-moving standard — expect rougher edges than a decade-old protocol |
| Resources and prompts, not just tools, get the same standardized exposure | Tool descriptions still need the same careful, narrow design as any other tool-calling setup — the protocol doesn't fix a vague description |

## 5. "What changed in the 2026-07-28 revision compared with earlier ones?"

**Answer:**

- The big idea: **MCP became stateless**, so servers scale like ordinary
  web services behind a load balancer.
- Main changes (see the
  [official changelog](https://modelcontextprotocol.io/specification/2026-07-28/changelog)):
    - No `initialize` handshake and no `Mcp-Session-Id`. Version and
      capabilities travel in `_meta` on every request.
    - New `server/discover` call to advertise versions, capabilities and
      identity.
    - A server that needs state across calls hands out its own handle (a
      cart id, a workflow id) that the model passes back as a normal tool
      argument.
    - `subscriptions/listen` replaces `resources/subscribe` for change
      notifications.
    - **Multi Round-Trip Requests (MRTR)** replace server-initiated
      requests. See §6.
    - **Tasks** (long-running work) moved out of the core into an
      official extension.
    - List results carry `ttlMs` and `cacheScope` so clients can cache.
    - HTTP requests carry `Mcp-Method` and `Mcp-Name` headers, so gateways
      can route without parsing the body.
    - OpenTelemetry trace context (`traceparent`, `tracestate`) can ride
      in `_meta`, so one trace can span client, server and tools.
    - Roots, Sampling and Logging are deprecated. They still work, but
      new code should not add them.
- Governance: MCP now sits under the Linux Foundation's **Agentic AI
  Foundation (AAIF)**, announced in December 2025.

## 6. "If the server can't send requests to the client any more, how does it ask the user a question?"

**Answer:**

- Through a **Multi Round-Trip Request (MRTR)**: the server answers a
  request with an `InputRequiredResult` (`resultType: "input_required"`)
  holding `inputRequests`, for example "ask the user to confirm."
- The client gathers the answer and **retries the original request**,
  adding `inputResponses`.
- Why it matters: the server never needs an open connection back to the
  client, so it stays stateless. Earlier revisions let servers send
  `elicitation/create` or `sampling/createMessage` requests to the
  client directly.
- A server that must tell retries apart can put its own marker in
  `requestState`.

## 7. "What are the main security risks with MCP servers, and how do you reduce them?"

**Answer:**

- Treat every MCP server as **code running with real privileges**, and
  every tool result as **untrusted input**. A malicious or compromised
  server (or a poisoned tool description or result) can try to steer the
  model. This is prompt injection again; see
  [Tool Calling and Structured Outputs](../prompting-and-context/tool-calling-and-structured-outputs.md)
  and
  [LLM Observability and Guardrails](../evaluation-and-operations/llm-observability-and-guardrails.md).
- Risks the official
  [security best practices](https://modelcontextprotocol.io/specification/2026-07-28/basic/security_best_practices)
  page names:
    - **Confused deputy** — an MCP proxy to a third-party API lets an
      attacker reuse an earlier consent. Fix: per-client consent.
    - **Token passthrough** — forwarding tokens not issued for your
      server. Forbidden. Accept only tokens issued for your server.
    - **Local server compromise** — a one-click "install" can run any
      command. Clients must show the exact command and ask first.
    - **Server-side request forgery (SSRF)** — a hostile server points
      OAuth discovery URLs at internal addresses. Block private IP
      ranges.
    - **State handle hijacking** — a guessed handle must never count as
      authentication. Bind handles to the verified user.
    - **Scope minimization** — grant narrow scopes, escalate on demand.
- Practical rules:
    - **Least privilege**: read-only tools by default, narrow scopes,
      separate credentials per server.
    - **Human approval** for destructive or irreversible tools.
    - **Pin and review** third-party servers like any dependency.
    - For Streamable HTTP, validate the `Origin` header, bind local
      servers to `127.0.0.1`, and require authentication.
- "Tool poisoning" (hidden instructions inside a tool description) is a
  widely discussed community-reported attack. The spec treats the
  mitigation as general: do not trust server-provided text, and show
  users what tools do.

## 8. "How does a remote MCP server handle authentication?"

**Answer:**

- Remote servers use **OAuth 2.x**-based authorization. The MCP server is
  an OAuth resource server, and the client gets a token from an
  authorization server.
- The client sends the token on each HTTP request. The server must
  check the token was issued **for that server** (audience check).
- Client registration: Dynamic Client Registration is deprecated in
  favor of **Client ID Metadata Documents** (the client's id is a URL to
  a metadata document). Clients also validate the `iss` parameter in
  authorization responses.
- stdio servers do not use this flow; they inherit the local user's
  environment. Pass secrets through environment variables, not tool
  arguments.
- Read the authorization pages of the spec before building this. It is
  the area that changes most.

## 9. "How do you build a minimal MCP server?"

```python
# pip install "mcp[cli]"   -- the official Python SDK
from mcp.server.fastmcp import FastMCP

mcp = FastMCP("demo-tools")

@mcp.tool()
def add(a: int, b: int) -> int:
    """Add two integers. Use for exact arithmetic."""
    return a + b

if __name__ == "__main__":
    mcp.run(transport="stdio")   # or "streamable-http" for a remote server
```

**Answer:**

- The SDK turns type hints and the docstring into the tool's JSON schema
  and description. The description matters most (§3).
- Start with **stdio** (easy to test, launched by the client). Move to
  **Streamable HTTP** when many users need the same server.
- The SDK's helper names change between versions and the new revision
  changes the lifecycle. At the time of writing, check the SDK README
  for the current API before copying this snippet.
- Test with the MCP Inspector tool, then add the server to a client
  such as Claude Code through its MCP configuration.
- Keep servers small: a few narrow tools beat one giant "do everything"
  tool.

## 10. Interview Questions You're Likely to Get Asked

**Fundamentals**

- "What problem does MCP solve that function calling does not?" - expects
  the N×M integration problem solved by one shared interface,
  [§1](#1-what-problem-does-mcp-actually-solve-that-tool-calling-didnt-already).
- "What are tools, resources and prompts?" - expects callable functions,
  readable data and reusable templates,
  [§2](#2-whats-the-actual-client-server-architecture-mechanically).
- "When would you NOT build an MCP server?" - expects a one-off tool used
  by one app, where a plain function is simpler,
  [§4](#4-when-would-you-actually-build-an-mcp-server-instead-of-just-writing-a-custom-tool-function).

**Protocol**

- "stdio or Streamable HTTP?" - expects stdio for local subprocess
  servers and Streamable HTTP for remote ones; HTTP+SSE is deprecated,
  [§2](#2-whats-the-actual-client-server-architecture-mechanically).
- "What does it mean that MCP is stateless now?" - expects no
  `initialize` handshake or session id, per-request `_meta`, and
  server-minted handles for state,
  [§5](#5-what-changed-in-the-2026-07-28-revision-compared-with-earlier-ones).
- "How can a server ask the user for input without calling the
  client?" - expects Multi Round-Trip Requests,
  [§6](#6-if-the-server-cant-send-requests-to-the-client-any-more-how-does-it-ask-the-user-a-question).

**Security**

- "What is the confused deputy problem in MCP?" - expects an OAuth proxy
  reusing consent for the wrong client; fix with per-client consent,
  [§7](#7-what-are-the-main-security-risks-with-mcp-servers-and-how-do-you-reduce-them).
- "A third-party MCP server wants broad access. What do you do?" -
  expects least privilege, read-only by default, human approval for
  risky tools, and treating results as untrusted,
  [§7](#7-what-are-the-main-security-risks-with-mcp-servers-and-how-do-you-reduce-them).

---

## Code Samples

No dedicated code samples for this page. The server in §9 is a minimal
sketch; see the official SDK docs for runnable, current examples.
