---
title: Embeddings & Semantic Search
---

# Embeddings & Semantic Search

What an embedding actually is, how similarity search works on top of
them, and where embedding-focused models (Sentence-Transformers, MiniLM)
fit next to generative models (Mistral, LLaMA, Gemma, T5) in a
pre-trained-model landscape. For the retrieval/vector-database side of
this, see [RAG & Vector Databases](rag-pipelines-and-chunking.md).

!!! note "Version"
    Model names and sizes reflect the state of things around December 2026
    and change fast. Check each vendor's model page and an up-to-date
    embedding leaderboard before choosing; this page teaches the ideas, not a ranking.

## 1. "What is an embedding, concretely?"

<svg viewBox="0 0 900 400" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Live view of semantic search in embedding space: texts about similar things sit close together, a question is embedded as a point, and its nearest neighbors are the results" style="width:100%;max-width:900px;height:auto;display:block;margin:0 auto;font-family:sans-serif">
<rect x="10" y="10" width="640" height="340" rx="10" fill="#fafafa" stroke="#bbb"/>
<circle cx="110" cy="90" r="7" fill="#2e9b5f" fill-opacity="0.7" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="150" cy="120" r="7" fill="#2e9b5f" fill-opacity="0.7" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="90" cy="140" r="7" fill="#2e9b5f" fill-opacity="0.7" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="140" cy="70" r="7" fill="#2e9b5f" fill-opacity="0.7" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="120" cy="160" r="7" fill="#2e9b5f" fill-opacity="0.7" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="480" cy="90" r="7" fill="#2f6fdd" fill-opacity="0.7" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="520" cy="130" r="7" fill="#2f6fdd" fill-opacity="0.7" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="450" cy="140" r="7" fill="#2f6fdd" fill-opacity="0.7" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="500" cy="60" r="7" fill="#2f6fdd" fill-opacity="0.7" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="540" cy="100" r="7" fill="#2f6fdd" fill-opacity="0.7" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="300" cy="260" r="7" fill="#e08a1e" fill-opacity="0.7" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="340" cy="290" r="7" fill="#e08a1e" fill-opacity="0.7" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="270" cy="300" r="7" fill="#e08a1e" fill-opacity="0.7" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="330" cy="230" r="7" fill="#e08a1e" fill-opacity="0.7" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="380" cy="270" r="7" fill="#e08a1e" fill-opacity="0.7" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="230" cy="180" r="9" fill="#d9534f" stroke="#ffffff" stroke-width="2"/>
<circle cx="169.56" cy="372" r="6" fill="#d9534f" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="351.4" cy="372" r="6" fill="#c9c9c9" stroke="#ffffff" stroke-width="1.5"/>
<path d="M230 180 L150 120" fill="none" stroke="#d9534f" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M230 180 L140 70" fill="none" stroke="#d9534f" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M230 180 L330 230" fill="none" stroke="#c9c9c9" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M790 110 L790 150" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M790 220 L790 260" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M790 110 L790 150" fill="none" stroke="#2f6fdd" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M790 222 L790 262" fill="none" stroke="#2e9b5f" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<rect x="690" y="40" width="200" height="70" rx="8" fill="#f0f0f0" stroke="#999"/>
<text x="790" y="70.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Question text</text>
<text x="790" y="87.5" text-anchor="middle" font-size="11" fill="#1a1a1a">how do I feed a kitten?</text>
<rect x="690" y="150" width="200" height="70" rx="8" fill="#e8f0fe" stroke="#4a6fa5"/>
<text x="790" y="180.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Embedding model</text>
<text x="790" y="197.5" text-anchor="middle" font-size="11" fill="#1a1a1a">text to a vector</text>
<rect x="690" y="260" width="200" height="80" rx="8" fill="#d6f1e1" stroke="#3f8f5a"/>
<text x="790" y="287" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Results</text>
<text x="790" y="304" text-anchor="middle" font-size="11" fill="#1a1a1a">top-k nearest chunks,</text>
<text x="790" y="321" text-anchor="middle" font-size="11" fill="#1a1a1a">ranked by similarity</text>
<text x="330" y="30" text-anchor="middle" font-size="11" fill="#555">a 2D slice of a 1,024-dimension space</text>
<text x="122" y="82" text-anchor="middle" font-size="12" font-weight="bold" fill="#2e9b5f">pets</text>
<text x="498" y="70" text-anchor="middle" font-size="12" font-weight="bold" fill="#2f6fdd">finance</text>
<text x="324" y="236" text-anchor="middle" font-size="12" font-weight="bold" fill="#e08a1e">cooking</text>
<text x="230" y="205" text-anchor="middle" font-size="11" font-weight="bold" fill="#a02622">your question</text>
<text x="179.56" y="376" text-anchor="start" font-size="11" fill="#1a1a1a">closest points: returned</text>
<text x="361.4" y="376" text-anchor="start" font-size="11" fill="#1a1a1a">far points: ignored</text>
<rect x="687" y="147" width="206" height="76" rx="10" fill="none" stroke="#2f6fdd" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.1;0.175;0.4;0.475;1" dur="2.6667s" repeatCount="indefinite"/></rect>
<rect x="687" y="257" width="206" height="86" rx="10" fill="none" stroke="#2e9b5f" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0;1;1;0;0" keyTimes="0;0.8;0.875;0.925;1;1;1;1;1;1" dur="2.6667s" repeatCount="indefinite"/></rect>
<g opacity="0"><animateMotion dur="3.25s" begin="-0s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.3846;1" path="M230 180 L150 120"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0308;0.3538;0.3846;1" dur="3.25s" begin="-0s" repeatCount="indefinite"/><circle r="7" fill="#d9534f" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0308;0.3538;0.3846;1" dur="3.25s" repeatCount="indefinite"/>nearest: cosine 0.91</text></g>
<g opacity="0"><animateMotion dur="4.1766s" begin="-0.8s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.4254;1" path="M230 180 L140 70"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.034;0.3913;0.4254;1" dur="4.1766s" begin="-0.8s" repeatCount="indefinite"/><circle r="7" fill="#d9534f" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0.8s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0239;0.4014;0.4254;1" dur="4.1766s" repeatCount="indefinite"/>second: 0.88</text></g>
<g opacity="0"><animateMotion dur="3.3975s" begin="-1.6s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.4113;1" path="M230 180 L330 230"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0329;0.3784;0.4113;1" dur="3.3975s" begin="-1.6s" repeatCount="indefinite"/><circle r="7" fill="#c9c9c9" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-1.6s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0294;0.3819;0.4113;1" dur="3.3975s" repeatCount="indefinite"/>farther: 0.41, skipped</text></g>
<g opacity="0"><animateMotion dur="2.6667s" begin="-0.2s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.25;1" path="M790 110 L790 150"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.02;0.23;0.25;1" dur="2.6667s" begin="-0.2s" repeatCount="indefinite"/><circle r="7" fill="#2f6fdd" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0.2s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0375;0.2125;0.25;1" dur="2.6667s" repeatCount="indefinite"/></text></g>
<g opacity="0"><animateMotion dur="2.6667s" begin="-1s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.25;1" path="M790 222 L790 262"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.02;0.23;0.25;1" dur="2.6667s" begin="-1s" repeatCount="indefinite"/><circle r="7" fill="#2e9b5f" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-1s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0375;0.2125;0.25;1" dur="2.6667s" repeatCount="indefinite"/></text></g>
</svg>

```python
from sentence_transformers import SentenceTransformer

model = SentenceTransformer("all-MiniLM-L6-v2")
embedding = model.encode("The quick brown fox jumps over the lazy dog")
# embedding.shape == (384,) -- a fixed-length vector of floats
```

**Answer:** A fixed-length vector of numbers that represents the
*meaning* of a piece of text (or image, or audio), produced by a model
trained so that semantically similar inputs end up close together in
that vector space, and dissimilar inputs end up far apart. "A dog is
running" and "A canine is sprinting" produce embeddings close to each
other despite sharing almost no words in common — the model captured
meaning, not just surface text.

**How that training actually happens:**

- The model is built on the same transformer/self-attention machinery
  covered in
  [How LLMs Actually Work](../fundamentals/how-llms-actually-work.md#3-what-is-self-attention-and-why-is-it-the-mechanism-that-made-transformers-work),
  but trained with a different objective — it never learns to *generate*
  text at all.
- Training uses **contrastive learning**: the model is shown pairs of
  text known to mean the same thing (two paraphrases, a question and its
  correct answer) alongside pairs known to mean different things, and is
  adjusted so matching pairs get pushed closer together in vector space
  while mismatched pairs get pushed further apart.
- "Hard negatives" — pairs that are *topically* similar but not actually
  equivalent ("how do I reset my password" vs. "how do I delete my
  account") — matter more for training quality than easy negatives,
  since those are exactly the cases a weaker model would confuse.
- This is also why an embedding model's output vector has no fixed
  "meaning" per dimension the way a spreadsheet column would — the
  vector only means something *relative to other vectors from the same
  model*, which is the whole reason mixing vectors from two different
  embedding models in one index silently breaks (see the migration
  follow-up in §4 below).

## 2. "How do you measure similarity between two embeddings?"

```python
import numpy as np

def cosine_similarity(a, b):
    return np.dot(a, b) / (np.linalg.norm(a) * np.linalg.norm(b))

similarity = cosine_similarity(embedding_1, embedding_2)  # -1 to 1, higher = more similar
```

**Answer:** Cosine similarity is the standard metric — it measures the
angle between two vectors, not their magnitude, which matters because
embedding magnitude often reflects something incidental (like text
length) rather than meaning. A cosine similarity near 1 means "nearly
the same meaning," near 0 means "unrelated," negative means "opposite."
At scale, this comparison runs inside a vector database's approximate
nearest-neighbor index (see
[RAG & Vector Databases](vector-databases-and-retrieval-quality.md#1-how-do-you-choose-a-vector-database-and-what-actually-differs-between-them))
rather than a brute-force loop over every stored vector.

## 3. "Sentence-Transformers/MiniLM vs. a full LLM like Mistral/LLaMA for generating embeddings — what's the difference?"

**Answer:**

- Core idea: use a model trained for embeddings, not a chat model you
  repurpose. Chat models generate text; embedding models are trained so
  that distance in vector space means similarity in meaning.
- Modern embedding models are often themselves built on a transformer
  base, sometimes a small LLM, but they are fine-tuned with a contrastive
  objective (see §1). Open-weight example at the time of writing:
  Qwen3-Embedding (0.6B to 8B parameters, up to 4096 dimensions, 32K-token
  input, Apache 2.0 licence). Check the model card for exact figures.

**More detail:** Sentence-Transformers and MiniLM are trained *specifically*
to produce good embeddings — small, fast, and optimized so that
semantic similarity in the output vector space actually reflects
semantic similarity in the input text. Mistral, LLaMA, Gemma, and T5 are
primarily *generative* models (trained to produce fluent text
continuations); they *can* be used to derive embeddings from their
internal representations, but a purpose-built embedding model is
usually smaller, faster, and more accurate for retrieval/similarity
tasks specifically, since that's the only thing it was optimized for.

**Likely follow-up — "when would you self-host one of these models
instead of calling a hosted API (OpenAI embeddings, etc.)?"** Cost at
volume (a self-hosted MiniLM running on your own GPU/CPU can be far
cheaper than per-call API pricing once volume is high enough), data
residency/privacy requirements that rule out sending text to a
third-party API, and latency-sensitive paths where a local model call
beats a network round trip. The trade-off is owning the
serving infrastructure, model updates, and scaling yourself instead of
a vendor handling it.

| Pros | Cons / Trade-offs |
|---|---|
| Purpose-built embedding models (MiniLM, Sentence-Transformers) are small, fast, and cheap to self-host | Smaller models can lag larger/hosted models on nuanced or domain-specific semantic tasks |
| Self-hosting avoids per-call API cost and keeps data in your own infrastructure | You own serving, scaling, and model-update work a hosted API would otherwise handle |
| Cosine similarity search is cheap and well-supported by every vector database | Embedding quality is only as good as the model's training data — domain mismatch degrades results silently |

## 4. "General-purpose embeddings aren't retrieving well for a specialized domain (legal, medical, internal jargon) — what do you do before reaching for a bigger model?"

```python
class EmbeddingStrategy:
    def __init__(self, model_name: str, batch_size: int = 32):
        self.model = SentenceTransformer(model_name)
        self.batch_size = batch_size

    def embed_documents(self, documents: list[str]) -> np.ndarray:
        embeddings = []
        for i in range(0, len(documents), self.batch_size):
            batch = documents[i:i + self.batch_size]
            embeddings.extend(self.model.encode(batch, show_progress_bar=False))
        return np.array(embeddings)
```

**Answer:** A general-purpose model like MiniLM is trained on broad,
generic text, so it can genuinely under-perform on vocabulary it rarely
saw in training — legal citation formats, medical terminology, a
company's internal product/acronym jargon — because words that are
semantically distinct in that domain may not have been pushed apart in
the model's training data. Two options, in order of how much effort
they cost: first, try a domain-specific *pre-trained* model if one
exists (Legal-BERT-derived sentence encoders for legal text, PubMedBERT-based
encoders for biomedical text) — someone already did the domain adaptation
work. If nothing suitable exists for your domain, fine-tune a
general-purpose sentence-embedding model on domain pairs (contrastive
fine-tuning on "these two chunks mean the same thing in our domain"
examples) — meaningfully more effort than swapping models, but it directly
teaches the embedding space your domain's actual semantic distinctions
instead of hoping a bigger general model happens to have learned them.
The batching in the snippet above is a separate, purely operational
concern from model choice — encoding documents in batches instead of one
at a time is what makes embedding a large corpus computationally
practical, regardless of which model you're running.

**Likely follow-up — "you fine-tuned or swapped the embedding model in
production — what breaks if you're not careful?"** Every vector already
in the index was produced by the *old* model's embedding space, and a
new model's vectors are not comparable to the old ones — mixing them in
one index silently corrupts similarity search, because "close" in the
new model's space has no defined relationship to "close" in the old
one's. Migrating requires re-embedding the entire corpus with the new
model and treating the switch as a full reindex, not an incremental
update — this is the same blue-green reindexing concern covered in
[RAG & Vector Databases](vector-databases-and-retrieval-quality.md#5-the-knowledge-base-needs-to-reflect-new-documents-within-minutes-not-after-a-nightly-batch-job-how-do-you-support-that-without-downtime),
and it's why production systems track which model version produced a
given set of vectors rather than assuming the index is always
homogeneous.

| Pros | Cons / Trade-offs |
|---|---|
| A domain-specific pre-trained model is a drop-in swap if one already exists for your domain | Rarely exists for narrow/internal jargon — most teams end up fine-tuning instead |
| Fine-tuning on domain pairs directly teaches the semantic distinctions that matter for your data | Needs labeled/contrastive training pairs and real ML iteration, not just a config change |
| Batched encoding makes embedding large corpora computationally practical regardless of model choice | Batch size is a memory/throughput trade-off that needs tuning per model and hardware |
| — | Swapping or fine-tuning the embedding model invalidates the existing index — requires a full re-embed, not an incremental update |

## 5. "How do you pick an embedding model today, and what do dimensions and context length change?"

**Answer:**

- Core idea: choose by testing on *your* data, not by a leaderboard rank.
  Build a small set of real queries with known relevant chunks and
  measure recall@k (see
  [Evaluating LLM Output](../evaluation-and-operations/evaluating-llm-output.md))
  for two or three candidate models.
- Options at the time of writing (verify on each vendor page):
    - Hosted APIs from the model vendors, such as Google's Gemini
      Embedding (a second generation is multimodal, up to 3072 dimensions)
      and Voyage models. Anthropic does not sell its own embedding model;
      its documentation points to third-party providers.
    - Open-weight models you host yourself, such as Qwen3-Embedding or
      the Sentence-Transformers family.
- **Dimensions** (vector length) set storage and search cost: a vector
  of 3072 float32 numbers is about 12 KB, so 10 million of them is about
  120 GB before the index. Many recent models support Matryoshka-style
  truncation (the first N numbers are still a usable embedding), so you
  can store shorter vectors with a small quality loss. Check the model
  card to see if it is supported.
- **Input context length** caps how big a chunk you can embed. A model
  with a 32K-token limit does not mean you *should* embed 32K tokens as one
  vector: one vector for a whole long text is diluted (see chunking in
  [RAG Pipelines & Chunking](rag-pipelines-and-chunking.md)).
- Some models need an instruction or prefix on the query side (for
  example "Represent this question for retrieving passages"). Using it
  wrongly lowers quality silently, so read the model card.
- **Multilingual and multimodal**: if users search in several languages
  or you index images and PDFs, pick a model trained for that; an
  English-only model degrades quietly.
- Embedding model choice is expensive to undo: changing it means
  re-embedding everything (§4).

## 6. Interview Questions You're Likely to Get Asked

**Fundamentals**

- "What is an embedding and how is the model trained?" — expects a
  fixed-length vector for meaning, trained contrastively with hard
  negatives, [§1](#1-what-is-an-embedding-concretely).
- "Why cosine similarity and not Euclidean distance?" — expects angle
  not magnitude, which can reflect text length,
  [§2](#2-how-do-you-measure-similarity-between-two-embeddings).

**Choosing and operating a model**

- "Why not use your chat model to create embeddings?" - expects
  purpose-built models are smaller, cheaper and better at retrieval,
  [§3](#3-sentence-transformersminilm-vs-a-full-llm-like-mistralllama-for-generating-embeddings-whats-the-difference).
- "Retrieval is poor on legal or medical text. What do you try first?" -
  expects a domain model, then contrastive fine-tuning, before a bigger
  model, [§4](#4-general-purpose-embeddings-arent-retrieving-well-for-a-specialized-domain-legal-medical-internal-jargon-what-do-you-do-before-reaching-for-a-bigger-model).
- "You want to switch embedding models in production. What breaks?" -
  expects vectors from different models are not comparable, so full
  re-embed and blue-green index,
  [§4](#4-general-purpose-embeddings-arent-retrieving-well-for-a-specialized-domain-legal-medical-internal-jargon-what-do-you-do-before-reaching-for-a-bigger-model).
- "How do dimensions affect cost, and what is Matryoshka truncation?" -
  expects storage and search cost grow with dimensions; some models let
  you keep just the first N numbers, [§5](#5-how-do-you-pick-an-embedding-model-today-and-what-do-dimensions-and-context-length-change).
- "How do you choose between a hosted and a self-hosted model?" - expects
  cost at volume, privacy, latency versus owning the serving, and testing
  on your own data, [§5](#5-how-do-you-pick-an-embedding-model-today-and-what-do-dimensions-and-context-length-change).

---

## Code Samples

No dedicated code samples yet for this section — flag if you want a
runnable Sentence-Transformers + similarity-search example added under
`code_samples/`.
