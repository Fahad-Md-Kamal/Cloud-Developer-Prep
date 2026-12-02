---
title: "Quantization & Running Models Locally"
---

# Quantization & Running Models Locally

"Download a model and run it on your laptop" is possible today largely
because of one technique: quantization. Before getting to the actual
tools (GGUF, llama.cpp, Ollama), this page covers what quantization is
actually doing to a model's weights and why that trade-off works as well
as it does — the "depth before tools" the rest of this topic deserves.

!!! note "Version"

    Reflects the field as of late 2026. Model names, tool versions and
    supported number formats change quickly. Check each project's
    release page and model card for current details.

## 1. "What does 'quantization' actually mean for a model, mechanically?"

<svg viewBox="0 0 900 360" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Live view of quantization: the same 70 billion parameter model needs 140 GB in 16-bit, 70 GB in 8-bit and 35 GB in 4-bit, and only the smaller ones fit on a single 80 GB GPU" style="width:100%;max-width:900px;height:auto;display:block;margin:0 auto;font-family:sans-serif">
<rect x="160" y="70" width="616" height="36" rx="4" fill="#fafafa" stroke="#e2e2e2"/>
<rect x="160" y="140" width="616" height="36" rx="4" fill="#fafafa" stroke="#e2e2e2"/>
<rect x="160" y="210" width="616" height="36" rx="4" fill="#fafafa" stroke="#e2e2e2"/>
<line x1="512" y1="56" x2="512" y2="290" stroke="#2f6fdd" stroke-width="3" stroke-dasharray="6 4"/>
<text x="450" y="28" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Memory for the weights of a 70B-parameter model (before the KV cache)</text>
<text x="150" y="92" text-anchor="end" font-size="12" font-weight="bold" fill="#1a1a1a">16-bit (FP16)</text>
<text x="150" y="162" text-anchor="end" font-size="12" font-weight="bold" fill="#1a1a1a">8-bit (INT8)</text>
<text x="150" y="232" text-anchor="end" font-size="12" font-weight="bold" fill="#1a1a1a">4-bit (INT4)</text>
<text x="512" y="308" text-anchor="middle" font-size="12" font-weight="bold" fill="#2f6fdd">one 80 GB GPU</text>
<text x="450" y="340" text-anchor="middle" font-size="12" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.037;0.0519;0.3185;0.3333;1" dur="13.5s" repeatCount="indefinite"/>Same weights, fewer bits per number: memory shrinks in proportion</text>
<text x="450" y="340" text-anchor="middle" font-size="12" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.3407;0.3556;0.9556;0.9704;1" dur="13.5s" repeatCount="indefinite"/>Small quality loss, big savings. Lower precision also reads memory faster, which speeds up decoding</text>
<rect x="160" y="70" width="0" height="36" rx="4" fill="#d9534f" fill-opacity="0.85"><animate attributeName="width" values="0;0;616;616;0" keyTimes="0;0.0741;0.2074;0.985;1" dur="13.5s" repeatCount="indefinite"/></rect>
<text x="468" y="93" text-anchor="middle" font-size="13" font-weight="bold" fill="#ffffff" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.2074;0.2185;0.9519;0.963;1" dur="13.5s" repeatCount="indefinite"/>140 GB</text>
<text x="766" y="124" text-anchor="middle" font-size="11" font-weight="bold" fill="#555" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.2074;0.2185;0.9519;0.963;1" dur="13.5s" repeatCount="indefinite"/>does not fit one GPU</text>
<rect x="160" y="140" width="0" height="36" rx="4" fill="#e08a1e" fill-opacity="0.85"><animate attributeName="width" values="0;0;308;308;0" keyTimes="0;0.2222;0.3556;0.985;1" dur="13.5s" repeatCount="indefinite"/></rect>
<text x="314" y="163" text-anchor="middle" font-size="13" font-weight="bold" fill="#ffffff" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.3556;0.3667;0.9519;0.963;1" dur="13.5s" repeatCount="indefinite"/>70 GB</text>
<text x="478" y="194" text-anchor="middle" font-size="11" font-weight="bold" fill="#555" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.3556;0.3667;0.9519;0.963;1" dur="13.5s" repeatCount="indefinite"/>fits, little room left</text>
<rect x="160" y="210" width="0" height="36" rx="4" fill="#2e9b5f" fill-opacity="0.85"><animate attributeName="width" values="0;0;154;154;0" keyTimes="0;0.3704;0.5037;0.985;1" dur="13.5s" repeatCount="indefinite"/></rect>
<text x="237" y="233" text-anchor="middle" font-size="13" font-weight="bold" fill="#ffffff" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.5037;0.5148;0.9519;0.963;1" dur="13.5s" repeatCount="indefinite"/>35 GB</text>
<text x="324" y="264" text-anchor="middle" font-size="11" font-weight="bold" fill="#555" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.5037;0.5148;0.9519;0.963;1" dur="13.5s" repeatCount="indefinite"/>fits with room for the KV cache</text>
</svg>

**Answer:**

- A model's weights are just a huge number of floating-point numbers —
  commonly stored at 16-bit precision (FP16/BF16) after training.
- **Quantization** reduces the numerical precision used to store (and
  often compute with) those weights — down to 8-bit integers, or even
  4-bit, instead of 16-bit floats.
- This shrinks memory footprint roughly in proportion to the precision
  drop (a 4-bit quantized model takes roughly a quarter of the memory of
  its 16-bit original) and speeds up computation, since moving and
  multiplying smaller numbers is cheaper on real hardware.
- **Why this doesn't just break the model:** neural network weights are
  surprisingly tolerant of small numerical perturbation — a weight's
  exact value to many decimal places usually matters far less than its
  approximate magnitude and sign relative to its neighbors. Quantization
  exploits exactly that tolerance, rounding each weight to the nearest
  representable value in a much smaller numeric range, which measurably
  degrades precision but rarely breaks the model's behavior outright.
- The trade-off is real, not free: more aggressive quantization (4-bit
  and below) does cost some output quality, and that cost is uneven —
  it tends to show up more on tasks requiring precise reasoning or rare
  knowledge than on fluent conversational text.

## 2. "Why does a larger quantized model often outperform a smaller full-precision one at the same memory budget?"

**Answer:**

- Model capability scales with the number of parameters more reliably
  than it scales with numeric precision — a model with more parameters
  generally "knows" and can do more, even if each individual weight is
  stored less precisely.
- At a fixed memory budget, you're choosing between "fewer parameters,
  stored precisely" and "more parameters, stored approximately" — and in
  practice, the larger-but-quantized option usually wins, because the
  quality lost to quantization's rounding is smaller than the quality
  gained from the extra parameters.
- This is why "download the biggest model you can fit, quantized" is
  the practical rule of thumb for running something locally, rather than
  "download the most precisely-stored model that fits."

## 3. "What is GGUF, and what problem does it actually solve?"

**Answer:**

- **GGUF** is a file format (the successor to the earlier GGML format)
  that packages a quantized model's weights, its metadata (architecture,
  tokenizer, quantization scheme used), and everything needed to load
  and run it into a single portable file.
- Before a standard format like this, every quantization effort was its
  own bespoke setup — GGUF makes a quantized model a single file that
  "just works" across any inference tool built to read the format,
  similar in spirit to how a `.docx` file works across different word
  processors without each one needing its own conversion step.
- A single model is typically published in several GGUF variants at
  different quantization levels (commonly named like `Q4_K_M`, `Q5_K_M`,
  `Q8_0`) — the letter/number naming encodes the bit-width and the
  specific quantization method used, trading file size and speed against
  output quality, so you pick the variant that fits your actual
  hardware and quality bar rather than there being one "correct" choice.

## 4. "llama.cpp vs. Ollama — what's actually different between them?"

**Answer:**

- **llama.cpp** is the underlying inference engine — C/C++ code that
  loads a GGUF model and actually runs the forward pass (the same
  mechanism covered in
  [How LLMs Actually Work](../fundamentals/how-llms-actually-work.md#1-what-actually-happens-between-sending-a-prompt-and-getting-a-response-back)),
  optimized to run efficiently on ordinary CPUs and consumer GPUs rather
  than requiring the kind of data-center hardware the original
  full-precision model was trained and served on.
- **Ollama** is a higher-level wrapper built on top of an engine like
  this — it adds a simple CLI and local API (`ollama pull <model>`,
  `ollama run <model>`, where `<model>` is a tag from the Ollama
  library, such as a Qwen or gpt-oss model, check the library for
  current ones), model management that feels like pulling a
  Docker image, and automatic handling of which quantization/hardware
  configuration to use, so the end user doesn't need to hand-pick a
  specific GGUF file or compile anything themselves.
- The relationship is the mechanism-then-tool pattern this whole page is
  built around: llama.cpp is what makes running a quantized model on a
  laptop possible at all; Ollama is what makes doing so convenient.

## 5. "When would you actually self-host a local/open-weight model instead of calling a hosted API?"

**Answer:**

- This is the same underlying trade-off already covered for embedding
  models specifically in
  [Embeddings & Semantic Search §3](../rag-and-retrieval/embeddings-semantic-search.md#3-sentence-transformersminilm-vs-a-full-llm-like-mistralllama-for-generating-embeddings-whats-the-difference),
  generalized to full generative models.
- **Cost at volume** — a self-hosted model running on owned or rented
  hardware can beat per-token API pricing once request volume is high
  enough to amortize the hardware cost.
- **Data residency/privacy** — some data genuinely can't leave your own
  infrastructure, ruling out a third-party API regardless of its
  capability.
- **Offline/air-gapped requirements** — a system that needs to function
  with no network access at all has no other option.
- **Latency-sensitive paths** — a local call avoids the network
  round-trip a hosted API always pays.
- Against all of that: a hosted frontier model is almost always more
  capable than what you can practically run locally, and self-hosting
  means owning the serving infrastructure, scaling, and updates yourself
  instead of a vendor handling it — the same ownership trade-off that
  shows up anywhere "managed service vs. self-hosted" comes up.

| Pros | Cons / Trade-offs |
|---|---|
| Quantization makes running a capable model on consumer hardware possible at all | Output quality degrades, more at aggressive (4-bit and below) quantization levels |
| GGUF's single-file packaging makes a quantized model portable across tools | Picking the right quantization variant for your hardware/quality bar takes some trial and error |
| Self-hosting avoids per-token API cost at volume and keeps data in your own infrastructure | Hosted frontier models are usually more capable than anything practical to self-host locally |
| Ollama removes the setup friction of llama.cpp for everyday use | Less fine-grained control than configuring the underlying engine directly |

## 6. "What other quantization formats exist, and what is quantized besides the weights?"

**Answer:**

- **GGUF** is the usual choice for local CPU and consumer-GPU use.
- **AWQ and GPTQ** are 4-bit weight formats aimed at GPU servers.
- **FP8** is an 8-bit floating-point format with hardware support on
  recent NVIDIA GPUs. **FP4 / NVFP4** is a 4-bit floating-point format
  on newer NVIDIA hardware.
- Server engines such as vLLM list support for several of these. Which
  format works on which GPU depends on hardware and version, so check the
  engine's docs.
- Quantization can also apply to the **KV cache** (the stored attention
  keys and values), which often dominates memory at long context. See
  [Inference Serving & the KV Cache](inference-serving-and-kv-cache.md).
- Modern open-weight models are often released with a mixture-of-experts
  design, where only some of the parameters are active per token. At the
  time of writing, `gpt-oss-120b` is described as roughly 5.1B active
  parameters and fitting one 80 GB GPU. Memory still has to hold all the
  weights, so total size matters, not just active size.
- Always measure quality on your own task after quantizing. See
  [Evaluating LLM Output](../evaluation-and-operations/evaluating-llm-output.md).

## 7. Interview Questions You're Likely to Get Asked

**Concepts**

- "What is quantization?" — expects storing weights at lower precision (8-bit, 4-bit) to cut memory and speed up compute, at some quality cost ([§1](#1-what-does-quantization-actually-mean-for-a-model-mechanically)).
- "Why prefer a bigger quantized model over a smaller full-precision one?" — expects parameters matter more than precision at a fixed memory budget ([§2](#2-why-does-a-larger-quantized-model-often-outperform-a-smaller-full-precision-one-at-the-same-memory-budget)).
- "How much memory does a 4-bit model need compared to 16-bit?" — expects roughly a quarter for the weights, plus KV cache and overhead ([§1](#1-what-does-quantization-actually-mean-for-a-model-mechanically)).

**Tools and formats**

- "What is GGUF?" — expects a single-file format with weights and metadata, with variants such as Q4_K_M ([§3](#3-what-is-gguf-and-what-problem-does-it-actually-solve)).
- "llama.cpp versus Ollama?" — expects engine versus convenient wrapper ([§4](#4-llamacpp-vs-ollama-whats-actually-different-between-them)).
- "Which formats are used on GPU servers?" — expects AWQ, GPTQ, FP8, FP4 ([§6](#6-what-other-quantization-formats-exist-and-what-is-quantized-besides-the-weights)).

**Decisions**

- "When would you self-host instead of using an API?" — expects cost at volume, data residency, offline use, latency, against lower capability and ops burden ([§5](#5-when-would-you-actually-self-host-a-localopen-weight-model-instead-of-calling-a-hosted-api)).

---

## Code Samples

No dedicated code samples for this page — the tools above are meant to
be run directly (`ollama run <model>`), not wrapped in application code.
