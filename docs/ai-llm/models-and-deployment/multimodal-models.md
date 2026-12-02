---
title: "Multimodal Models"
---

# Multimodal Models

A model built entirely around "predict the next text token" somehow
also looks at a photo and describes what's in it. This page covers how
that actually works — it turns out to need surprisingly little new
machinery on top of
[everything already covered about how LLMs work](../fundamentals/how-llms-actually-work.md)
— before the practical question of when a multimodal model is actually
the right tool versus a simpler pipeline.

!!! note "Version"

    Reflects the field as of late 2026. Which input types (image, PDF,
    audio, video) each model accepts, and what they cost, change often.
    Check the vendor's model page for current support and prices.

## 1. "How does a model that only predicts 'the next token' understand an image at all?"

<svg viewBox="0 30 900 350" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Live view of a multimodal model: an image is cut into patches and encoded into vectors, projected into the same space as text tokens, and the transformer reads both together to answer a question about the image" style="width:100%;max-width:900px;height:auto;display:block;margin:0 auto;font-family:sans-serif">
<circle cx="297.2" cy="341" r="6" fill="#d9534f" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="392.8" cy="341" r="6" fill="#2f6fdd" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="482.24" cy="341" r="6" fill="#2e9b5f" stroke="#ffffff" stroke-width="1.5"/>
<path d="M130 100 L170 100" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M310 100 L350 100" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M470 100 L560 150" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M130 260 L170 260" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M310 260 L560 230" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M740 190 L790 190" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M70 90 L240 90 L410 90 L650 150" fill="none" stroke="#d9534f" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M70 250 L240 250 L650 235" fill="none" stroke="#2f6fdd" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M740 190 L840 190" fill="none" stroke="#2e9b5f" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<rect x="10" y="60" width="120" height="80" rx="8" fill="#f0f0f0" stroke="#999"/>
<text x="70" y="95.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Image</text>
<text x="70" y="112.5" text-anchor="middle" font-size="11" fill="#1a1a1a">a chart</text>
<rect x="170" y="60" width="140" height="80" rx="8" fill="#e8f0fe" stroke="#4a6fa5"/>
<text x="240" y="95.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Vision encoder</text>
<text x="240" y="112.5" text-anchor="middle" font-size="11" fill="#1a1a1a">patches to vectors</text>
<rect x="350" y="60" width="120" height="80" rx="8" fill="#e8f0fe" stroke="#4a6fa5"/>
<text x="410" y="95.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Projector</text>
<text x="410" y="112.5" text-anchor="middle" font-size="11" fill="#1a1a1a">into text space</text>
<rect x="10" y="220" width="120" height="80" rx="8" fill="#f0f0f0" stroke="#999"/>
<text x="70" y="255.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Text question</text>
<text x="70" y="272.5" text-anchor="middle" font-size="11" fill="#1a1a1a">what is the trend?</text>
<rect x="170" y="220" width="140" height="80" rx="8" fill="#e8f0fe" stroke="#4a6fa5"/>
<text x="240" y="255.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Tokenizer</text>
<text x="240" y="272.5" text-anchor="middle" font-size="11" fill="#1a1a1a">+ embeddings</text>
<rect x="560" y="120" width="180" height="140" rx="8" fill="#e6f4ea" stroke="#3f8f5a"/>
<text x="650" y="177" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Transformer</text>
<text x="650" y="194" text-anchor="middle" font-size="11" fill="#1a1a1a">attends over image</text>
<text x="650" y="211" text-anchor="middle" font-size="11" fill="#1a1a1a">and text tokens together</text>
<rect x="790" y="160" width="100" height="60" rx="8" fill="#d6f1e1" stroke="#3f8f5a"/>
<text x="840" y="185.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Answer</text>
<text x="840" y="202.5" text-anchor="middle" font-size="11" fill="#1a1a1a">text</text>
<text x="307.2" y="345" text-anchor="start" font-size="11" fill="#1a1a1a">image path</text>
<text x="402.8" y="345" text-anchor="start" font-size="11" fill="#1a1a1a">text path</text>
<text x="492.24" y="345" text-anchor="start" font-size="11" fill="#1a1a1a">generated answer</text>
<text x="450" y="368" text-anchor="middle" font-size="11" fill="#555">After projection, image patches are just more tokens: the same attention mechanism handles both.</text>
<rect x="167" y="57" width="146" height="86" rx="10" fill="none" stroke="#d9534f" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.4364;0.4946;0.6692;0.7274;1" dur="3.4369s" repeatCount="indefinite"/></rect>
<rect x="347" y="57" width="126" height="86" rx="10" fill="none" stroke="#d9534f" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0;1;1;0;0" keyTimes="0;0.9311;0.9893;0.9893;1;1;1;1;1;1" dur="3.4369s" repeatCount="indefinite"/></rect>
<rect x="557" y="117" width="186" height="146" rx="10" fill="none" stroke="#d9534f" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.6509;0.709;0.8836;0.9418;1" dur="3.4369s" repeatCount="indefinite"/></rect>
<rect x="167" y="217" width="146" height="86" rx="10" fill="none" stroke="#2f6fdd" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.2352;0.294;0.4704;0.5292;1" dur="3.4014s" repeatCount="indefinite"/></rect>
<rect x="555" y="115" width="190" height="150" rx="11" fill="none" stroke="#2f6fdd" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.4414;0.5002;0.6766;0.7354;1" dur="3.4014s" repeatCount="indefinite"/></rect>
<rect x="787" y="157" width="106" height="66" rx="10" fill="none" stroke="#2e9b5f" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0;1;1;0;0" keyTimes="0;0.7374;0.8788;0.8788;1;1;1;1;1;1" dur="1.4143s" repeatCount="indefinite"/></rect>
<g opacity="0"><animateMotion dur="6.8739s" begin="-0s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.8545;1" path="M70 90 L240 90 L410 90 L650 150"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0364;0.8182;0.8545;1" dur="6.8739s" begin="-0s" repeatCount="indefinite"/><circle r="7" fill="#d9534f" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0145;0.2328;0.2473;1" dur="6.8739s" repeatCount="indefinite"/>pixels</text><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.2473;0.2619;0.4801;0.4946;1" dur="6.8739s" repeatCount="indefinite"/>256 patch vectors</text><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.4946;0.5092;0.84;0.8545;1" dur="6.8739s" repeatCount="indefinite"/>as 'image tokens'</text></g>
<g opacity="0"><animateMotion dur="6.8739s" begin="-3.4369s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.8545;1" path="M70 90 L240 90 L410 90 L650 150"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0364;0.8182;0.8545;1" dur="6.8739s" begin="-3.4369s" repeatCount="indefinite"/><circle r="7" fill="#d9534f" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="6.8027s" begin="-0.7s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.853;1" path="M70 250 L240 250 L650 235"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0367;0.8163;0.853;1" dur="6.8027s" begin="-0.7s" repeatCount="indefinite"/><circle r="7" fill="#2f6fdd" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0.7s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0147;0.2352;0.2499;1" dur="6.8027s" repeatCount="indefinite"/>text</text><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0.7s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.2499;0.2646;0.8383;0.853;1" dur="6.8027s" repeatCount="indefinite"/>text token vectors</text></g>
<g opacity="0"><animateMotion dur="6.8027s" begin="-4.1014s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.853;1" path="M70 250 L240 250 L650 235"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0367;0.8163;0.853;1" dur="6.8027s" begin="-4.1014s" repeatCount="indefinite"/><circle r="7" fill="#2f6fdd" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="2.8286s" begin="-1.6s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.5051;1" path="M740 190 L840 190"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0404;0.4646;0.5051;1" dur="2.8286s" begin="-1.6s" repeatCount="indefinite"/><circle r="7" fill="#2e9b5f" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-1.6s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0354;0.4697;0.5051;1" dur="2.8286s" repeatCount="indefinite"/>rising since March</text></g>
<g opacity="0"><animateMotion dur="2.8286s" begin="-3.0143s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.5051;1" path="M740 190 L840 190"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0404;0.4646;0.5051;1" dur="2.8286s" begin="-3.0143s" repeatCount="indefinite"/><circle r="7" fill="#2e9b5f" stroke="#ffffff" stroke-width="2"/></g>
</svg>

**Answer:**

- The image is first split into a grid of small patches (a common
  approach, used by Vision Transformers), and each patch is run through
  a vision encoder that converts it into a vector embedding — the same
  kind of fixed-length numeric vector covered in
  [Embeddings & Semantic Search](../rag-and-retrieval/embeddings-semantic-search.md), just
  produced from image data instead of text.
- Critically, that vision encoder is trained (or aligned via further
  training) so its output embeddings land in the **same vector space**
  the text transformer already operates in — an image patch's embedding
  and a text token's embedding are dimensionally compatible and
  meaningfully comparable, not two separate, unrelated kinds of data.
- Once that's true, the image-patch embeddings are simply interleaved
  into the sequence alongside the text token embeddings, and the rest of
  the transformer proceeds exactly as described in
  [How LLMs Actually Work §3](../fundamentals/how-llms-actually-work.md#3-what-is-self-attention-and-why-is-it-the-mechanism-that-made-transformers-work) —
  self-attention lets every token, whether it came from text or an image
  patch, attend to every other token, regardless of which modality it
  originated from.
- The practical upshot: there's no separate "image understanding module"
  bolted onto a text model — the same attention mechanism that relates
  words to each other is relating image patches to words and to each
  other, once both are embedded into one shared space.

## 2. "Is audio input the same idea?"

**Answer:**

- Conceptually, yes — the specific encoding step differs (audio is
  typically processed into a spectrogram or passed through an audio
  encoder that produces a sequence of discrete tokens or embeddings),
  but the pattern is identical: encode the raw modality into the shared
  embedding space, then hand it to the same transformer alongside text.
- This is why adding a new modality to a model is fundamentally an
  encoding problem, not a generation-mechanism problem — once something
  can be reliably turned into embeddings that live in the same space as
  everything else, the self-attention machinery that already exists
  doesn't need to change to make use of it.

## 3. "Native multimodal input vs. a pipeline of separate models (OCR, then a text LLM) — when does each make sense?"

**Answer:**

- A **native multimodal model** processes the actual image directly —
  it sees layout, visual structure, and non-text elements (a chart's
  shape, a diagram's arrows, a table's grid) in one pass, because
  nothing about the image was thrown away before the model ever saw it.
- An **OCR-then-text pipeline** (extract text from the image first, then
  feed that extracted text to a normal text-only LLM) is cheaper and
  simpler, and works fine when the image genuinely only contains text
  worth extracting — a scanned paragraph, a simple label.
- It breaks down for anything where the *visual* structure carries
  meaning OCR discards: a bar chart's actual shape, a flowchart's
  arrows and layout, a form's spatial relationship between a label and
  its filled-in value — OCR hands back flat text with that structure
  gone, and no downstream text model can recover information that was
  never captured to begin with.
- It also compounds errors in a way native multimodal input doesn't: an
  OCR misread becomes the LLM's input, with the LLM having no way to
  notice or correct a transcription mistake it never saw the original
  image to check against.

## 4. "What's a practical, interview-relevant use case for multimodal input?"

**Answer:**

- **Document/invoice/receipt extraction** — reading a scanned invoice
  and extracting structured fields (vendor, amount, date) in one pass,
  using the same
  [structured-output pattern](../prompting-and-context/prompt-engineering.md#3-downstream-code-needs-to-parse-the-models-output-programmatically-how-do-you-get-reliable-structured-output-instead-of-prose-the-code-has-to-regex-out)
  already covered for text, just with an image as part of the input.
- **UI screenshot understanding** — an agent that needs to act on what's
  visually on screen (a specific button's location, a form's current
  state) rather than working from a text description of the UI — the
  visual/"computer-use" extension of the
  [agent loop](../agents/agentic-ai-fundamentals.md#1-what-is-agentic-ai-in-plain-terms)
  covered elsewhere in this section.
- **Chart/graph question-answering** — answering a question about a
  chart's actual shape or trend, which genuinely requires seeing the
  image rather than a flattened textual description of its data.

| Pros | Cons / Trade-offs |
|---|---|
| Native multimodal input preserves visual structure OCR-then-text discards | Costs more per call than a pure text model, and image tokens eat into context budget |
| One model call handles both reading and reasoning about an image | Harder to debug than a text pipeline — there's no intermediate "extracted text" to inspect |
| Compounds fewer errors than a two-stage OCR-then-LLM pipeline | Still only as good as the vision encoder's training — unusual image types can degrade quality |
| An OCR-then-text pipeline is cheaper and simpler when the image is purely text | Throws away any non-text visual structure the image actually carried |

## 5. "What is the multimodal landscape today, and how is it priced?"

**Answer:**

- Image input is now standard on frontier models from the major vendors,
  and many also take PDFs, audio or video. Support differs per model, so
  check the vendor's model page.
- Open-weight options exist too. At the time of writing, Mistral Medium
  3.5 and Meta's Muse Glimmer are listed as multimodal, and Llama Guard 4
  is a multimodal safety classifier. Verify on each vendor's page.
- Images are converted into tokens and billed as input tokens, so large
  or many images eat both money and context. Resize images to what the
  task needs.
- Embeddings can be multimodal as well: Gemini Embedding 2 is described
  as embedding several modalities into one space, which allows searching
  images with text. See
  [Embeddings & Semantic Search](../rag-and-retrieval/embeddings-semantic-search.md).
- Output modalities (generated images, speech, video) are separate
  products, usually priced per item or per second. See
  [Types of AI Models & Cost §8](../fundamentals/types-of-ai-models-and-their-cost.md#8-what-about-models-that-generate-images-audio-or-video-priced-the-same-way).
- AI-assisted workflow note: pasting a screenshot of an error or a
  diagram into a coding assistant is now an everyday habit. Be ready to
  say what you would not paste (secrets, customer data).

## 6. Interview Questions You're Likely to Get Asked

**Mechanism**

- "How does a text model understand an image?" — expects patches encoded into the same vector space as text tokens, then normal self-attention ([§1](#1-how-does-a-model-that-only-predicts-the-next-token-understand-an-image-at-all)).
- "How is audio input handled?" — expects an audio encoder into the same shared space ([§2](#2-is-audio-input-the-same-idea)).

**Design choices**

- "Native multimodal or OCR then an LLM?" — expects native when layout or visuals carry meaning, OCR when it is only text and cost matters ([§3](#3-native-multimodal-input-vs-a-pipeline-of-separate-models-ocr-then-a-text-llm-when-does-each-make-sense)).
- "Why can an OCR pipeline compound errors?" — expects the LLM never sees the original image to correct a misread ([§3](#3-native-multimodal-input-vs-a-pipeline-of-separate-models-ocr-then-a-text-llm-when-does-each-make-sense)).
- "Give a practical multimodal use case." — expects invoice extraction with structured output, screenshot-driven agents, chart Q&A ([§4](#4-whats-a-practical-interview-relevant-use-case-for-multimodal-input)).
- "How do images affect cost?" — expects image tokens billed as input and consuming context ([§5](#5-what-is-the-multimodal-landscape-today-and-how-is-it-priced)).

---

## Code Samples

No dedicated code samples for this page — multimodal input is typically
a parameter on an existing provider SDK call (passing an image alongside
text) rather than a standalone system.
