---
title: "Inference Serving & the KV Cache: Prefill, Decode, Batching & Speculative Decoding"
---

# Inference Serving & the KV Cache: Prefill, Decode, Batching & Speculative Decoding

How a model actually runs when you send it a prompt: what the GPU does in
which order, why memory (not arithmetic) is usually the limit, and the
tricks that let one GPU serve many users. Useful for choosing between an API
and self-hosting, and for understanding why long prompts and long outputs
cost what they do. Builds on
[How LLMs Actually Work](../fundamentals/how-llms-actually-work.md) (one
token at a time) and [Quantization & Running Models Locally](quantization-and-local-models.md)
(memory for the weights).

!!! note "Version"
    Reflects the open serving engines as of December 2026. Engines such as
    vLLM release often and change defaults, so check the project's release
    notes before relying on a specific flag or version.

## 1. "What happens between sending a prompt and getting the first token?"

<svg viewBox="0 30 900 430" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Live view of LLM serving: several requests are batched together, each prompt is processed at once in the prefill step, then tokens are generated one per step in the decode step, reading and extending each request's KV cache" style="width:100%;max-width:900px;height:auto;display:block;margin:0 auto;font-family:sans-serif">
<circle cx="163.04" cy="426" r="6" fill="#d9534f" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="203.2" cy="426" r="6" fill="#2f6fdd" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="243.36" cy="426" r="6" fill="#2e9b5f" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="375.92" cy="426" r="6" fill="#17a2b8" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="490" cy="426" r="6" fill="#8e44ad" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="647.2" cy="426" r="6" fill="#e08a1e" stroke="#ffffff" stroke-width="1.5"/>
<path d="M140 82 L190 185" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M140 182 L190 185" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M140 282 L190 185" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M360 150 L430 110" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M360 215 L430 240" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M630 110 L700 110" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M630 240 L700 240" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M75 75 L275 150 L530 100" fill="none" stroke="#d9534f" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M75 175 L275 170 L530 108" fill="none" stroke="#2f6fdd" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M75 275 L275 190 L530 116" fill="none" stroke="#2e9b5f" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M630 105 L795 105" fill="none" stroke="#17a2b8" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M530 290 L440 290 L440 205 L600 205 L600 290 L530 290" fill="none" stroke="#e08a1e" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M700 235 L630 235" fill="none" stroke="#8e44ad" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M430 245 L275 245 L275 340 L75 340" fill="none" stroke="#2e9b5f" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<rect x="10" y="50" width="130" height="64" rx="8" fill="#ffffff" stroke="#d9534f"/>
<text x="75" y="77.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Request A</text>
<text x="75" y="94.5" text-anchor="middle" font-size="11" fill="#1a1a1a">prompt + max tokens</text>
<rect x="10" y="150" width="130" height="64" rx="8" fill="#ffffff" stroke="#2f6fdd"/>
<text x="75" y="177.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Request B</text>
<text x="75" y="194.5" text-anchor="middle" font-size="11" fill="#1a1a1a">prompt + max tokens</text>
<rect x="10" y="250" width="130" height="64" rx="8" fill="#ffffff" stroke="#2e9b5f"/>
<text x="75" y="277.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Request C</text>
<text x="75" y="294.5" text-anchor="middle" font-size="11" fill="#1a1a1a">prompt + max tokens</text>
<rect x="190" y="110" width="170" height="150" rx="8" fill="#e8f0fe" stroke="#4a6fa5"/>
<text x="275" y="163.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Scheduler</text>
<text x="275" y="180.5" text-anchor="middle" font-size="11" fill="#1a1a1a">continuous batching:</text>
<text x="275" y="197.5" text-anchor="middle" font-size="11" fill="#1a1a1a">add or remove requests</text>
<text x="275" y="214.5" text-anchor="middle" font-size="11" fill="#1a1a1a">at every step</text>
<rect x="430" y="70" width="200" height="80" rx="8" fill="#fff4e0" stroke="#b9822f"/>
<text x="530" y="97" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Prefill</text>
<text x="530" y="114" text-anchor="middle" font-size="11" fill="#1a1a1a">whole prompt in parallel</text>
<text x="530" y="131" text-anchor="middle" font-size="11" fill="#1a1a1a">compute-bound</text>
<rect x="430" y="200" width="200" height="80" rx="8" fill="#fdecea" stroke="#d9534f"/>
<text x="530" y="227" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Decode</text>
<text x="530" y="244" text-anchor="middle" font-size="11" fill="#1a1a1a">one token per step</text>
<text x="530" y="261" text-anchor="middle" font-size="11" fill="#1a1a1a">memory-bound</text>
<rect x="700" y="70" width="190" height="210" rx="8" fill="#e6f4ea" stroke="#3f8f5a"/>
<text x="795" y="153.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">KV cache (GPU memory)</text>
<text x="795" y="170.5" text-anchor="middle" font-size="11" fill="#1a1a1a">per request, in fixed-size</text>
<text x="795" y="187.5" text-anchor="middle" font-size="11" fill="#1a1a1a">blocks (paged)</text>
<text x="795" y="204.5" text-anchor="middle" font-size="11" fill="#1a1a1a">grows with every token</text>
<text x="450" y="392" text-anchor="middle" font-size="12" font-weight="bold" fill="#555">Prompt tokens are processed together. Output tokens come one at a time, so decoding limits speed.</text>
<text x="173.04" y="430" text-anchor="start" font-size="11" fill="#1a1a1a">A</text>
<text x="213.2" y="430" text-anchor="start" font-size="11" fill="#1a1a1a">B</text>
<text x="253.36" y="430" text-anchor="start" font-size="11" fill="#1a1a1a">C: share the GPU</text>
<text x="385.92" y="430" text-anchor="start" font-size="11" fill="#1a1a1a">cache written</text>
<text x="500" y="430" text-anchor="start" font-size="11" fill="#1a1a1a">cache read each step</text>
<text x="657.2" y="430" text-anchor="start" font-size="11" fill="#1a1a1a">decode loop</text>
<rect x="427" y="67" width="206" height="86" rx="10" fill="none" stroke="#d9534f" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.7392;0.7718;0.8696;0.9022;1" dur="6.1346s" repeatCount="indefinite"/></rect>
<rect x="697" y="67" width="196" height="216" rx="10" fill="none" stroke="#17a2b8" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0;1;1;0;0" keyTimes="0;0.7368;0.8772;0.8772;1;1;1;1;1;1" dur="1.425s" repeatCount="indefinite"/></rect>
<rect x="427" y="197" width="206" height="86" rx="10" fill="none" stroke="#8e44ad" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0;1;1;0;0" keyTimes="0;0;0.0667;0.2;0.2667;0.9333;1;1;1;1" dur="3s" repeatCount="indefinite"/></rect>
<g opacity="0"><animateMotion dur="6.1346s" begin="-0s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.7718;1" path="M75 75 L275 150 L530 100"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0408;0.731;0.7718;1" dur="6.1346s" begin="-0s" repeatCount="indefinite"/><circle r="7" fill="#d9534f" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0163;0.3319;0.3482;1" dur="6.1346s" repeatCount="indefinite"/>prompt</text><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.3482;0.3645;0.7555;0.7718;1" dur="6.1346s" repeatCount="indefinite"/></text></g>
<g opacity="0"><animateMotion dur="6.0249s" begin="-0.7s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.7676;1" path="M75 175 L275 170 L530 108"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0415;0.7261;0.7676;1" dur="6.0249s" begin="-0.7s" repeatCount="indefinite"/><circle r="7" fill="#2f6fdd" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="6.2283s" begin="-1.4s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.7752;1" path="M75 275 L275 190 L530 116"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0401;0.7351;0.7752;1" dur="6.2283s" begin="-1.4s" repeatCount="indefinite"/><circle r="7" fill="#2e9b5f" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="2.85s" begin="-0.4s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.5789;1" path="M630 105 L795 105"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0463;0.5326;0.5789;1" dur="2.85s" begin="-0.4s" repeatCount="indefinite"/><circle r="7" fill="#17a2b8" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0.4s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0351;0.5439;0.5789;1" dur="2.85s" repeatCount="indefinite"/>write K/V for the prompt</text></g>
<g opacity="0"><animateMotion dur="2.85s" begin="-1.825s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.5789;1" path="M630 105 L795 105"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0463;0.5326;0.5789;1" dur="2.85s" begin="-1.825s" repeatCount="indefinite"/><circle r="7" fill="#17a2b8" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="3.9692s" begin="-0.2s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.9496;1" path="M530 290 L440 290 L440 205 L600 205 L600 290 L530 290"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.063;0.8866;0.9496;1" dur="3.9692s" begin="-0.2s" repeatCount="indefinite"/><circle r="7" fill="#e08a1e" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0.2s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0252;0.9244;0.9496;1" dur="3.9692s" repeatCount="indefinite"/>next token, next token...</text></g>
<g opacity="0"><animateMotion dur="3.9692s" begin="-1.5231s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.9496;1" path="M530 290 L440 290 L440 205 L600 205 L600 290 L530 290"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.063;0.8866;0.9496;1" dur="3.9692s" begin="-1.5231s" repeatCount="indefinite"/><circle r="7" fill="#e08a1e" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="3.9692s" begin="-2.8462s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.9496;1" path="M530 290 L440 290 L440 205 L600 205 L600 290 L530 290"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.063;0.8866;0.9496;1" dur="3.9692s" begin="-2.8462s" repeatCount="indefinite"/><circle r="7" fill="#e08a1e" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="3s" begin="-1s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.3333;1" path="M700 235 L630 235"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0267;0.3067;0.3333;1" dur="3s" begin="-1s" repeatCount="indefinite"/><circle r="7" fill="#8e44ad" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-1s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0333;0.3;0.3333;1" dur="3s" repeatCount="indefinite"/>read past K/V</text></g>
<g opacity="0"><animateMotion dur="5.5s" begin="-0.9s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.8182;1" path="M430 245 L275 245 L275 340 L75 340"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0455;0.7727;0.8182;1" dur="5.5s" begin="-0.9s" repeatCount="indefinite"/><circle r="7" fill="#2e9b5f" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0.9s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0182;0.4364;0.4545;1" dur="5.5s" repeatCount="indefinite"/>stream tokens back</text><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0.9s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.4545;0.4727;0.8;0.8182;1" dur="5.5s" repeatCount="indefinite"/>to each request</text></g>
<g opacity="0"><animateMotion dur="5.5s" begin="-3.65s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.8182;1" path="M430 245 L275 245 L275 340 L75 340"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0455;0.7727;0.8182;1" dur="5.5s" begin="-3.65s" repeatCount="indefinite"/><circle r="7" fill="#2e9b5f" stroke="#ffffff" stroke-width="2"/></g>
</svg>

**Answer:** Two different phases with different bottlenecks.

- **Prefill:** the model reads the *whole prompt* in one big parallel
  pass and builds its internal state. This is **compute-bound** (lots of
  arithmetic). Its duration decides the **time to first token** (TTFT).
  A longer prompt means a longer wait before anything appears.
- **Decode:** the model generates the answer **one token per step**. Each
  step must read all the model weights and the cache of earlier tokens from
  GPU memory to produce a single token. This is **memory-bandwidth-bound**.
  Its speed is measured as **time per output token** (or tokens per second).
- **Why they feel different:** a 10,000-token document in and one sentence
  out is dominated by prefill. A one-line question and a 2,000-token answer
  is dominated by decode.
- **Why output tokens cost more than input tokens:** input tokens are
  processed together in prefill. Output tokens each need a sequential
  decode step. That matches API pricing, where output is typically several
  times the input price.
- **Reasoning models** produce many hidden output tokens, so they spend most
  of their time in decode. See
  [Reasoning Models & Test-Time Compute](../fundamentals/reasoning-models.md).

## 2. "What is the KV cache, and why does it matter so much?"

**Answer:** It stores the attention *keys and values* of every earlier
token so the model does not recompute them at each step. It makes decoding
fast, and it is also what uses up GPU memory.

- **The idea:** to produce token 501, attention looks at tokens 1 to 500.
  Their keys (K) and values (V) never change, so compute them once, store
  them, and reuse them. Only the newest token needs fresh computation.
- **Without it,** every new token would reprocess the entire sequence, and
  generation would slow down quadratically.
- **Size per token** (the per-layer K and V for every layer):
  `2 x layers x KV heads x head dimension x bytes per number`.
- **Worked example** (a typical 70B-class model: 80 layers, 8 KV heads,
  head dimension 128, 16-bit numbers):
  `2 x 80 x 8 x 128 x 2 bytes = about 330 KB per token`. A single 8,000-token
  conversation then needs about **2.6 GB** of cache, on top of the model
  weights.
- **Consequences:**
    - Long contexts are expensive in memory, not just compute.
    - The KV cache grows with **every user's context length times the
      number of concurrent users**. It, not the weights, usually limits how
      many requests one GPU can serve.
    - A 1M-token context is only practical with careful engineering,
      which is why it is priced and rate-limited differently.
- **Ways to shrink it:**
    - **Grouped-query attention (GQA)** shares keys and values across
      several attention heads. The 8 KV heads in the example are what keeps
      it small. Newer architectures are designed around a small KV cache.
    - **Quantizing the cache** (storing it in 8-bit or 4-bit).
    - **Sliding-window attention** (some layers only look at recent tokens).
    - **Evicting or compressing** old entries.
- **API prompt caching is the same idea at the product level:** if the start
  of your prompt is identical to a recent request, the provider reuses the
  stored state instead of recomputing it, and charges less. See
  [LLM Response Caching](../apis-and-gateway/llm-response-caching.md).

## 3. "How does one GPU serve many users at once?"

**Answer:** By batching requests together, and managing the KV cache like
an operating system manages memory.

- **Why batch:** decoding reads all the weights from memory to produce one
  token. If you generate one token for *many* requests per step, you read the
  weights once and share that cost. Throughput rises sharply with batch size.
- **Static batching is wasteful:** wait for a batch to fill, run them all
  until the *longest* finishes, while shorter ones sit idle.
- **Continuous batching** (iteration-level scheduling): after every
  step, finished requests leave and new ones join. The GPU stays full.
  This is standard in modern serving engines.
- **PagedAttention** (introduced by vLLM): store each request's KV cache in
  small fixed-size **blocks** that need not be contiguous, tracked by a page
  table, exactly like virtual memory. This removes fragmentation and wasted
  reserved space, so more requests fit. Compare with
  [virtual memory in the kernel](../../computer-science/how-programs-run/operating-system-kernel.md#4-how-does-the-kernel-manage-memory-virtual-memory).
- **Prefix caching:** requests that share the same beginning (the same
  system prompt, the same document) reuse the same cache blocks instead of
  recomputing them.
- **Chunked prefill:** split a long prompt into pieces and interleave them
  with other requests' decode steps, so one huge prompt does not stall
  everyone else.
- **The trade-off to manage is latency vs throughput:** bigger batches mean
  more total tokens per second but slower tokens for each user.

## 4. "What is speculative decoding?"

**Answer:** A small, fast "draft" model guesses several tokens ahead, and the
big model checks them all in a single pass. The output is the same as
running the big model alone, just faster.

- **Why it works:** verifying many tokens at once costs about the same as
  generating one, because decoding is memory-bound (§1). If the draft is
  right most of the time, you get several tokens for the price of one big
  step.
- **Correctness:** the verification step accepts only tokens the big model
  would have produced (with the same sampling distribution), so quality does
  not change.
- **The speedup depends on the acceptance rate:** it is best for predictable
  text (code, boilerplate, templates) and smaller for creative text.
- **Variants** use the big model itself to draft (extra prediction heads) or
  look up likely continuations from the prompt.
- It costs extra memory for the draft model, and support differs between
  serving engines.

## 5. "Which tools run models, and how do I choose?"

**Answer:** Pick by where it runs and how many users it serves.

| Tool | Best for | Notes |
|---|---|---|
| **vLLM** | Shared GPU serving, high throughput | PagedAttention, continuous batching, prefix caching, many quantization formats |
| **SGLang** | Shared GPU serving, structured and multi-call workloads | Similar goals to vLLM, strong prefix reuse |
| **TensorRT-LLM** | Maximum speed on NVIDIA GPUs | NVIDIA's optimized stack, more setup work |
| **llama.cpp / Ollama** | One machine, laptops, local development, edge | GGUF files, simple, runs on CPU and Apple silicon |
| **Managed endpoints** | No GPU operations | A cloud or vendor API serves open models for you |

- **Quantization shrinks both weights and cache,** which raises how many
  users fit. See [Quantization & Running Models Locally](quantization-and-local-models.md).
- **Metrics to watch:** TTFT, time per output token, tokens per second,
  queue time, GPU memory and cache usage, and requests per second at your
  target latency.
- **Self-host or use an API?**
    - **API:** no GPU operations, instant access to the strongest models,
      pay per token, scales to zero.
    - **Self-host:** control over data and latency, predictable cost *at
      high, steady utilization*, ability to run open models and fine-tunes.
      GPUs that sit idle still cost money, and operating them is real work.
    - Decide with a realistic estimate of tokens per day and peak
      concurrency. See [Types of AI Models & What They Actually Cost](../fundamentals/types-of-ai-models-and-their-cost.md)
      and [LLM APIs & Providers](../apis-and-gateway/llm-apis-and-providers.md).
- **On Kubernetes and the cloud:** serving engines run as containers on GPU
  nodes. See [Container Orchestration: ECS & EKS](../../cloud-devops/aws/containers-and-serverless/container-orchestration-ecs-eks.md)
  and [Scheduling & Autoscaling](../../cloud-devops/kubernetes/kubernetes-scheduling-and-autoscaling.md).
  Autoscaling on GPU workloads is slow (large images, model loading), so
  keep warm capacity.

## 6. Interview Questions You're Likely to Get Asked

**Mechanics**

- "What is the difference between prefill and decode?" — expects
  compute-bound whole-prompt pass vs memory-bound token-by-token generation,
  and TTFT vs per-token speed (§1).
- "What is the KV cache and why is it needed?" — expects stored keys and
  values of earlier tokens, avoiding recomputation (§2).
- "How would you estimate KV cache memory for a model?" — expects the
  per-token formula and a worked example (§2).
- "Why are output tokens priced higher than input tokens?" — expects
  sequential decode vs parallel prefill (§1).

**Throughput**

- "What is continuous batching and why is it better than static batching?"
  — expects iteration-level scheduling that keeps the GPU full (§3).
- "What problem does PagedAttention solve?" — expects KV cache
  fragmentation and over-reservation, via fixed-size blocks (§3).
- "What is speculative decoding and does it change the output?" — expects
  draft-and-verify, no change in distribution (§4).

**Design**

- "When would you self-host a model instead of calling an API?" — expects
  data control, steady high utilization, and the operational cost
  trade-off (§5).
- "A long-context feature makes the GPU run out of memory with few users.
  Why, and what do you do?" — expects KV cache growth, then GQA, cache
  quantization, shorter contexts, prefix caching, more GPUs (§2, §3).

## Code Samples

No dedicated code samples for this page. A quick KV cache size calculator:

```python
def kv_bytes_per_token(layers: int, kv_heads: int, head_dim: int, bytes_per_value: int = 2) -> int:
    return 2 * layers * kv_heads * head_dim * bytes_per_value      # 2 = keys and values

per_token = kv_bytes_per_token(layers=80, kv_heads=8, head_dim=128)    # a typical 70B-class shape
for tokens in (1_000, 8_000, 128_000):
    print(f"{tokens:>8} tokens: {per_token * tokens / 1e9:6.1f} GB per request")
# 330 KB/token -> 8k tokens = 2.6 GB, 128k tokens = 42 GB for ONE request
```

To try a serving engine locally (needs a GPU), start an OpenAI-compatible
server with `vllm serve <model-name>` and call it like any API.
