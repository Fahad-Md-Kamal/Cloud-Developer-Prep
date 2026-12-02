---
title: "How LLMs Actually Work: Tokens, Attention & Generation"
---

# How LLMs Actually Work: Tokens, Attention & Generation

Every other page in this section — prompting, caching, RAG, agents,
tool-calling — treats the LLM as a box you send text into and get text
back from. That's fine for building with one, but several facts
everywhere else on this site get asserted without being explained:
why token count isn't word count, why "lost in the middle" happens, what
temperature actually changes, why a context window is a hard wall and
not just a setting. This page is the mechanism underneath all of that.

!!! note "Version"

    Reflects the state of the field at the end of 2026. Context sizes,
    sampling parameters and model names change often. Check the vendor's
    model page for current values.

## 1. "What actually happens between sending a prompt and getting a response back?"

<svg viewBox="0 0 900 400" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Live view of how an LLM generates text: the prompt becomes tokens and vectors, passes through transformer layers that reuse a cache of past keys and values, a sampler picks the next token, and that token is fed back in to repeat" style="width:100%;max-width:900px;height:auto;display:block;margin:0 auto;font-family:sans-serif">
<circle cx="-7.84" cy="391" r="6" fill="#d9534f" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="161.68" cy="391" r="6" fill="#e08a1e" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="392.8" cy="391" r="6" fill="#2e9b5f" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="500.72" cy="391" r="6" fill="#2f6fdd" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="731.84" cy="391" r="6" fill="#8e44ad" stroke="#ffffff" stroke-width="1.5"/>
<path d="M120 155 L150 155" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M270 155 L300 155" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M410 155 L440 155" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M640 155 L680 155" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M540 220 L540 270" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M740 190 L835 270" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M65 140 L210 140 L355 140 L540 140" fill="none" stroke="#d9534f" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M640 170 L740 170" fill="none" stroke="#e08a1e" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M740 192 L835 270" fill="none" stroke="#2e9b5f" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M835 326 L835 365 L540 365 L540 345 L540 220" fill="none" stroke="#2f6fdd" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M500 220 L500 270" fill="none" stroke="#8e44ad" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<rect x="10" y="120" width="110" height="70" rx="8" fill="#f0f0f0" stroke="#999"/>
<text x="65" y="150.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Prompt</text>
<text x="65" y="167.5" text-anchor="middle" font-size="11" fill="#1a1a1a">text</text>
<rect x="150" y="120" width="120" height="70" rx="8" fill="#e8f0fe" stroke="#4a6fa5"/>
<text x="210" y="150.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Tokenizer</text>
<text x="210" y="167.5" text-anchor="middle" font-size="11" fill="#1a1a1a">text to token IDs</text>
<rect x="300" y="120" width="110" height="70" rx="8" fill="#e8f0fe" stroke="#4a6fa5"/>
<text x="355" y="150.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Embeddings</text>
<text x="355" y="167.5" text-anchor="middle" font-size="11" fill="#1a1a1a">IDs to vectors</text>
<rect x="440" y="90" width="200" height="130" rx="8" fill="#e6f4ea" stroke="#3f8f5a"/>
<text x="540" y="142" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Transformer</text>
<text x="540" y="159" text-anchor="middle" font-size="11" fill="#1a1a1a">N layers of</text>
<text x="540" y="176" text-anchor="middle" font-size="11" fill="#1a1a1a">attention + feed-forward</text>
<rect x="440" y="270" width="200" height="60" rx="8" fill="#fff4e0" stroke="#b9822f"/>
<text x="540" y="295.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">KV cache</text>
<text x="540" y="312.5" text-anchor="middle" font-size="11" fill="#1a1a1a">keys and values of past tokens</text>
<rect x="680" y="120" width="120" height="70" rx="8" fill="#fdecea" stroke="#d9534f"/>
<text x="740" y="150.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Sampler</text>
<text x="740" y="167.5" text-anchor="middle" font-size="11" fill="#1a1a1a">probabilities, pick one</text>
<rect x="780" y="270" width="110" height="56" rx="8" fill="#d6f1e1" stroke="#3f8f5a"/>
<text x="835" y="302" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Next token</text>
<text x="2.16" y="395" text-anchor="start" font-size="11" fill="#1a1a1a">prompt becomes vectors</text>
<text x="171.68" y="395" text-anchor="start" font-size="11" fill="#1a1a1a">probabilities for the next token</text>
<text x="402.8" y="395" text-anchor="start" font-size="11" fill="#1a1a1a">chosen token</text>
<text x="510.72" y="395" text-anchor="start" font-size="11" fill="#1a1a1a">fed back in: one token at a time</text>
<text x="741.84" y="395" text-anchor="start" font-size="11" fill="#1a1a1a">cache saves recomputation</text>
<rect x="147" y="117" width="126" height="76" rx="10" fill="none" stroke="#d9534f" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.4505;0.5225;0.7387;0.8108;1" dur="2.775s" repeatCount="indefinite"/></rect>
<rect x="297" y="117" width="116" height="76" rx="10" fill="none" stroke="#d9534f" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0;1;1;0;0" keyTimes="0;0;0.0721;0.2613;0.3333;0.973;1;1;1;1" dur="2.775s" repeatCount="indefinite"/></rect>
<rect x="437" y="87" width="206" height="136" rx="10" fill="none" stroke="#d9534f" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0;1;1;0;0" keyTimes="0;0.6396;0.7117;0.9279;1;1;1;1;1;1" dur="2.775s" repeatCount="indefinite"/></rect>
<rect x="677" y="117" width="126" height="76" rx="10" fill="none" stroke="#e08a1e" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0;1;1;0;0" keyTimes="0;0.3;0.5;0.8;1;1;1;1;1;1" dur="1s" repeatCount="indefinite"/></rect>
<rect x="777" y="267" width="116" height="62" rx="10" fill="none" stroke="#2e9b5f" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.024;0.1887;0.6827;0.8474;1" dur="1.2146s" repeatCount="indefinite"/></rect>
<rect x="437" y="267" width="206" height="66" rx="10" fill="none" stroke="#8e44ad" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0;1;1;0;0" keyTimes="0;0.8765;0.963;0.963;1;1;1;1;1;1" dur="2.3143s" repeatCount="indefinite"/></rect>
<g opacity="0"><animateMotion dur="5.55s" begin="-0s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.8559;1" path="M65 140 L210 140 L355 140 L540 140"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.045;0.8108;0.8559;1" dur="5.55s" begin="-0s" repeatCount="indefinite"/><circle r="7" fill="#d9534f" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.018;0.2432;0.2613;1" dur="5.55s" repeatCount="indefinite"/>The capital of France is</text><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.2613;0.2793;0.5045;0.5225;1" dur="5.55s" repeatCount="indefinite"/>[464, 3139, ...]</text><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.5225;0.5405;0.8378;0.8559;1" dur="5.55s" repeatCount="indefinite"/>vectors</text></g>
<g opacity="0"><animateMotion dur="5.55s" begin="-2.775s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.8559;1" path="M65 140 L210 140 L355 140 L540 140"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.045;0.8108;0.8559;1" dur="5.55s" begin="-2.775s" repeatCount="indefinite"/><circle r="7" fill="#d9534f" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="2s" begin="-0.5s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.5;1" path="M640 170 L740 170"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.04;0.46;0.5;1" dur="2s" begin="-0.5s" repeatCount="indefinite"/><circle r="7" fill="#e08a1e" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0.5s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.05;0.45;0.5;1" dur="2s" repeatCount="indefinite"/>Paris 91%, Lyon 3%, ...</text></g>
<g opacity="0"><animateMotion dur="2s" begin="-1.5s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.5;1" path="M640 170 L740 170"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.04;0.46;0.5;1" dur="2s" begin="-1.5s" repeatCount="indefinite"/><circle r="7" fill="#e08a1e" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="2.4292s" begin="-1s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.506;1" path="M740 192 L835 270"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0405;0.4655;0.506;1" dur="2.4292s" begin="-1s" repeatCount="indefinite"/><circle r="7" fill="#2e9b5f" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-1s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0412;0.4648;0.506;1" dur="2.4292s" repeatCount="indefinite"/>Paris</text></g>
<g opacity="0"><animateMotion dur="2.4292s" begin="-2.2146s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.506;1" path="M740 192 L835 270"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0405;0.4655;0.506;1" dur="2.4292s" begin="-2.2146s" repeatCount="indefinite"/><circle r="7" fill="#2e9b5f" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="6.19s" begin="-0.3s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.7738;1" path="M835 326 L835 365 L540 365 L540 345 L540 220"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0404;0.7334;0.7738;1" dur="6.19s" begin="-0.3s" repeatCount="indefinite"/><circle r="7" fill="#2f6fdd" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0.3s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0162;0.5557;0.5719;1" dur="6.19s" repeatCount="indefinite"/>append, then predict the next one</text><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0.3s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.5719;0.588;0.7577;0.7738;1" dur="6.19s" repeatCount="indefinite"/></text></g>
<g opacity="0"><animateMotion dur="6.19s" begin="-3.395s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.7738;1" path="M835 326 L835 365 L540 365 L540 345 L540 220"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0404;0.7334;0.7738;1" dur="6.19s" begin="-3.395s" repeatCount="indefinite"/><circle r="7" fill="#2f6fdd" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="2.3143s" begin="-0.8s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.3086;1" path="M500 220 L500 270"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0247;0.284;0.3086;1" dur="2.3143s" begin="-0.8s" repeatCount="indefinite"/><circle r="7" fill="#8e44ad" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0.8s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0432;0.2654;0.3086;1" dur="2.3143s" repeatCount="indefinite"/>reuse past K/V</text></g>
</svg>

**Answer — the pipeline, at a high level:**

- **Tokenize** — the input text is split into tokens (see §2), each
  mapped to an integer ID from the model's fixed vocabulary.
- **Embed** — each token ID is looked up in an embedding table,
  producing a vector that represents that token, plus a positional
  signal added so the model knows *where* in the sequence each token
  sits (without it, "dog bites man" and "man bites dog" would look
  identical to the model).
- **Transform** — those vectors pass through many stacked layers, each
  combining **self-attention** (§3) with a small feedforward network —
  this is where the actual "understanding" happens, as each token's
  representation gets updated based on every other token's.
- **Predict** — the final layer produces a probability distribution
  over the entire vocabulary for "what token comes next."
- **Sample** — one token is chosen from that distribution (§4), appended
  to the sequence, and the whole process repeats to generate the next
  one — this is why generation happens one token at a time, not all at
  once.
- **Detokenize** — once generation stops, the chosen token IDs are
  converted back into text.

!!! success "The one-sentence version"

    An LLM doesn't "think up" a reply and then write it down — it
    repeatedly answers one narrow question, "given everything so far,
    what's the single most probable next token," and the illusion of a
    coherent, reasoned answer emerges from doing that thousands of times
    in a row.

## 2. "What is a token, really, and why doesn't token count match word count?"

```text
"unbelievable"      -> ["un", "believ", "able"]        (3 tokens)
"The cat sat."       -> ["The", " cat", " sat", "."]    (4 tokens)
"অবিশ্বাস্য"          -> many more tokens than its English gloss
```

**Answer:**

- Tokens are **subword units**, not whole words — produced by an
  algorithm like Byte-Pair Encoding (BPE) that starts from individual
  characters and repeatedly merges the most frequent adjacent pair,
  trained once on a huge text corpus until it reaches a fixed vocabulary
  size (commonly 50K-100K+ entries).
- Subword splitting solves a real problem whole-word tokenization can't:
  a fixed vocabulary of whole words either explodes in size or can't
  represent a word it's never seen. Subwords let the model represent
  *any* string — a rare word, a typo, a made-up word — by breaking it
  into pieces it has seen, instead of hitting a hard "unknown word"
  wall.
- This is exactly why [token-counting before sending a
  request](../apis-and-gateway/llm-apis-and-providers.md#4-how-do-you-count-and-manage-tokens-before-sending-a-request-and-why-does-it-matter)
  matters, and why it isn't just "count the words": common English
  words are often one token, but rarer words, code, and — notably —
  most non-English languages split into *several* tokens per word,
  since the vocabulary was trained on a corpus dominated by English
  text. The practical consequence: the same sentence meaning costs more
  tokens (more money, more context-window budget) in a language the
  tokenizer saw less of during training.

## 3. "What is self-attention, and why is it the mechanism that made transformers work?"

**Answer:**

- The core idea: for every token, self-attention lets it "look at"
  every other token in the sequence and decide how much each one
  matters for understanding *this* token, before updating its own
  representation accordingly.
- Mechanically, each token produces three vectors — a **Query** (what
  am I looking for), a **Key** (what do I offer), and a **Value** (what
  information do I actually carry). A token's updated representation is
  a weighted sum of every other token's Value, where the weights come
  from how well this token's Query matches each other token's Key.
- Concretely: in "the trophy didn't fit in the suitcase because **it**
  was too big," resolving what "it" refers to requires attention to
  weigh "trophy" far more heavily than "suitcase" (or vice versa, in
  the "because it was too small" version) — one word's meaning depends
  on a specific other word, regardless of how far apart they sit in the
  sentence.
- This is the real reason transformers replaced the previous generation
  of sequence models (RNNs): an RNN processes tokens one at a time *in
  order*, so token 500 only learns about token 1 after passing through
  499 intermediate steps, and that signal degrades over distance.
  Self-attention lets every token connect to every other token
  directly, in one step, regardless of distance — and because there's
  no inherent sequential dependency, the whole computation parallelizes
  across a GPU instead of being forced to run step-by-step.
- The direct payoff elsewhere on this site:
  ["lost in the middle"](../rag-and-retrieval/rag-pipelines-and-chunking.md#3-how-do-you-decide-what-to-include-in-the-context-window-and-what-happens-when-everything-relevant-doesnt-fit)
  — content buried in the middle of a long context getting attended to
  less reliably than content at the start or end — is an empirical
  attention-pattern phenomenon, not a bug; attention weights aren't
  perfectly uniform across position in practice, and models show a
  measurable bias toward the sequence's edges.

## 4. "Why does an LLM generate one token at a time, and what does 'temperature' actually control?"

```python
import math

def softmax_with_temperature(logits: list[float], temperature: float) -> list[float]:
    scaled = [x / temperature for x in logits]
    exp_vals = [math.exp(x) for x in scaled]
    total = sum(exp_vals)
    return [v / total for v in exp_vals]

# temperature < 1 sharpens the distribution (more confident, more deterministic)
# temperature > 1 flattens it (more randomness, more varied output)
```

**Answer:**

- This is called **autoregressive generation**: the model predicts a
  probability distribution over its entire vocabulary for "what's the
  next token," one token gets chosen, it's appended to the input, and
  the model runs again on the new, longer sequence — repeated until it
  emits a stop token or hits a length limit.
- **Temperature** scales the raw output scores (logits) before they're
  turned into probabilities via softmax. Dividing by a temperature
  below 1 makes the highest-scoring tokens even more dominant (closer
  to always picking the single most likely token — more deterministic,
  more repetitive). Dividing by a temperature above 1 flattens the
  distribution, giving lower-probability tokens a real chance of being
  picked — more varied, but also more likely to wander off-topic.
- **Greedy decoding** (always pick the single highest-probability
  token, equivalent to temperature → 0) sounds like it should be best,
  but in practice tends to produce flatter, more repetitive, sometimes
  factually worse text than sampling with modest randomness — always
  taking the locally-best next token isn't the same as producing the
  best overall sequence.
- **Top-k** (only sample from the k highest-probability tokens) and
  **top-p/nucleus sampling** (sample from the smallest set of tokens
  whose probabilities sum past p) are both ways to bound *how much*
  randomness temperature is allowed to reach into, cutting off the long
  tail of implausible tokens rather than letting temperature alone
  decide.
- Some current APIs no longer let you set these knobs. At the time of
  writing, Anthropic's current Claude models reject `temperature`,
  `top_p` and `top_k`, and some OpenAI reasoning models reject custom
  `temperature` and `top_p`. Check the vendor's API reference before
  relying on sampling controls.
- Practical consequence worth knowing: "temperature 0" is not
  perfectly deterministic in production on most hosted APIs — batching,
  floating-point non-associativity, and hardware-level parallelism can
  still produce tiny numerical differences run to run, even with
  identical input and temperature=0.

## 5. "Why is the context window a hard architectural limit, not just a configuration setting?"

**Answer:**

- Self-attention's actual cost comes from every token needing to be
  compared against every other token — that's a number of comparisons
  that grows roughly with the *square* of the sequence length, not
  linearly with it.
- Doubling the context length doesn't double the compute and memory
  cost of attention — it roughly quadruples it. This is the real reason
  large context windows were historically expensive and rare, and why
  "just make the context window bigger" isn't a free knob to turn —
  it's a direct, steep cost trade-off baked into the architecture
  itself.
- This is also why context-window size varies so much between models
  and keeps improving over time: newer models use engineering
  workarounds (sparse/local attention patterns, memory-efficient
  attention implementations, architectural changes) specifically to
  push this cost curve down, not because the fundamental quadratic
  relationship went away.
- Context sizes have grown a lot. At the time of writing, current
  frontier models from the major vendors list about 1 million tokens
  (check each vendor's model page), and some older or smaller models
  still list 128K-200K.
- Generation also keeps a **KV cache** (the stored Key and Value vectors
  of every earlier token), so each new token does not recompute the whole
  sequence. It trades speed for GPU memory that grows with context
  length. See
  [Inference Serving & the KV Cache](../models-and-deployment/inference-serving-and-kv-cache.md).
- This is the mechanism underneath the practical token-budgeting advice
  in
  [Prompt Engineering & Context Management](../prompting-and-context/prompt-engineering.md#5-a-long-running-chat-conversation-eventually-blows-past-the-models-context-window-how-do-you-keep-it-going-without-just-truncating-history-and-losing-earlier-context)
  and the RAG-vs-long-context trade-off in
  [RAG & Vector Databases](../rag-and-retrieval/rag-pipelines-and-chunking.md#3-how-do-you-decide-what-to-include-in-the-context-window-and-what-happens-when-everything-relevant-doesnt-fit) —
  a bigger context window is never free, even when it technically fits
  what you want to put in it.

## 6. "When an agent 'decides' to call a tool, is it actually reasoning about that decision?"

**Answer:**

- Not in the sense of a separate decision-making module — tool-calling
  is the *same* next-token-prediction mechanism as everything else,
  applied to a model that's been specifically fine-tuned to recognize
  when a specially-formatted output (a structured call to a named
  function, with arguments) is the right thing to generate next.
- Concretely: instead of generating prose, the model generates tokens
  that happen to form valid, schema-matching structured output (the
  same mechanism behind
  [schema-constrained structured output](../prompting-and-context/prompt-engineering.md#3-downstream-code-needs-to-parse-the-models-output-programmatically-how-do-you-get-reliable-structured-output-instead-of-prose-the-code-has-to-regex-out)
  generally) — the calling application recognizes that shape, actually
  executes the function, and feeds the result back into the model's
  context as if it were just more conversation text.
- This explains why tool descriptions matter so much in practice (see
  [LangChain Agents §2](../agents/langchain-agents.md#2-tool-integration-and-custom-tool-creation-how-do-you-build-a-custom-tool-and-what-actually-makes-an-agent-pick-the-right-one)):
  the model isn't consulting a real decision tree over your actual
  available tools — it's pattern-matching the current context against
  what it learned, during fine-tuning, tends to precede a
  tool-call-shaped output. A vague or overlapping tool description
  genuinely confuses that pattern match, the same way an ambiguous
  prompt confuses any other generation.
- It also explains why an agent can confidently call a tool that
  doesn't exist, or call the right tool with plausible-looking but
  wrong arguments — there's no built-in verification step inside
  generation itself that checks "does this tool actually exist" before
  the tokens are produced; that check has to happen in the calling
  code, after the fact.
- For the full tool-calling flow and strict schemas, see
  [Tool Calling & Structured Outputs](../prompting-and-context/tool-calling-and-structured-outputs.md).

## 7. "How do reasoning models fit into this picture?"

**Answer:**

- A reasoning model is still a next-token predictor. It first generates
  hidden "thinking" tokens, then the visible answer.
- Those thinking tokens are billed as output tokens and use up context.
- Vendors expose this as an effort or level setting rather than a
  temperature. See [Reasoning Models](reasoning-models.md).

## 8. Interview Questions You're Likely to Get Asked

**Generation**

- "What happens between sending a prompt and getting an answer?" — expects tokenize, embed, transform, predict, sample, repeat, detokenize ([§1](#1-what-actually-happens-between-sending-a-prompt-and-getting-a-response-back)).
- "Why is a token not a word?" — expects subword units from Byte-Pair Encoding (BPE), and more tokens for non-English text and code ([§2](#2-what-is-a-token-really-and-why-doesnt-token-count-match-word-count)).
- "What does temperature do?" — expects scaling logits before softmax: low is sharper, high is flatter ([§4](#4-why-does-an-llm-generate-one-token-at-a-time-and-what-does-temperature-actually-control)).
- "Is temperature 0 fully deterministic?" — expects no, because of batching and floating-point effects ([§4](#4-why-does-an-llm-generate-one-token-at-a-time-and-what-does-temperature-actually-control)).

**Architecture**

- "Why did transformers replace RNNs?" — expects direct token-to-token links in one step and parallel computation on GPUs ([§3](#3-what-is-self-attention-and-why-is-it-the-mechanism-that-made-transformers-work)).
- "Why is a long context expensive?" — expects attention cost growing with the square of length, plus KV cache memory ([§5](#5-why-is-the-context-window-a-hard-architectural-limit-not-just-a-configuration-setting)).
- "Does an agent reason about which tool to call?" — expects it is next-token prediction on tool-shaped output, with no built-in check that the tool exists ([§6](#6-when-an-agent-decides-to-call-a-tool-is-it-actually-reasoning-about-that-decision)).
- "What is a reasoning model, mechanically?" — expects extra hidden thinking tokens billed as output ([§7](#7-how-do-reasoning-models-fit-into-this-picture)).

---

## Code Samples

No dedicated code samples for this page — it's architectural
background, not a runnable system. See
[Embeddings & Semantic Search](../rag-and-retrieval/embeddings-semantic-search.md) for how
this same transformer machinery gets adapted to produce similarity
vectors instead of generated text.
