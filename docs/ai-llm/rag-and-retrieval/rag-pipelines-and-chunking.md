---
title: "RAG Pipelines & Chunking"
---

# RAG Pipelines & Chunking

Retrieval-Augmented Generation end to end: how a question becomes an answer,
how to chunk and preprocess documents, and how to assemble context within a
token budget. Retrieval *quality* (vector database choice, hybrid search,
multi-hop, query expansion, real-time updates) continues in
[Vector Databases & Retrieval Quality](vector-databases-and-retrieval-quality.md).
For embedding *model* selection see
[Embeddings & Semantic Search](embeddings-semantic-search.md).

!!! note "Version"
    Context-window sizes and model names reflect around December 2026
    (current frontier models list windows of about 1 million tokens).
    Check each vendor's model page for current limits and prices.

## 1. "Walk me through a RAG pipeline end to end — what actually happens between a user's question and the final answer?"

<svg viewBox="0 8 900 432" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Live view of RAG: documents are chunked, embedded and stored offline, while at question time the question is embedded, similar chunks are retrieved, put in a prompt and the LLM answers from them" style="width:100%;max-width:900px;height:auto;display:block;margin:0 auto;font-family:sans-serif">
<circle cx="183.12" cy="421" r="6" fill="#17a2b8" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="297.2" cy="421" r="6" fill="#2f6fdd" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="392.8" cy="421" r="6" fill="#e08a1e" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="531.52" cy="421" r="6" fill="#8e44ad" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="657.92" cy="421" r="6" fill="#2e9b5f" stroke="#ffffff" stroke-width="1.5"/>
<path d="M120 68 L160 68" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M280 68 L320 68" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M460 68 L540 140" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M300 348 L500 215" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M670 190 L720 180" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M805 220 L805 270" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M720 300 L670 360" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M65 60 L220 60 L390 60 L585 150" fill="none" stroke="#17a2b8" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M65 348 L230 348 L585 215" fill="none" stroke="#2f6fdd" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M670 185 L805 180" fill="none" stroke="#e08a1e" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M805 225 L805 295" fill="none" stroke="#8e44ad" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M740 322 L600 365" fill="none" stroke="#2e9b5f" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<rect x="10" y="40" width="110" height="56" rx="8" fill="#f0f0f0" stroke="#999"/>
<text x="65" y="63.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Documents</text>
<text x="65" y="80.5" text-anchor="middle" font-size="11" fill="#1a1a1a">PDF, HTML, wiki</text>
<rect x="160" y="40" width="120" height="56" rx="8" fill="#e8f0fe" stroke="#4a6fa5"/>
<text x="220" y="63.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Chunker</text>
<text x="220" y="80.5" text-anchor="middle" font-size="11" fill="#1a1a1a">split + overlap</text>
<rect x="320" y="40" width="140" height="56" rx="8" fill="#e8f0fe" stroke="#4a6fa5"/>
<text x="390" y="72" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Embedding model</text>
<rect x="500" y="140" width="170" height="100" rx="8" fill="#fff4e0" stroke="#b9822f"/>
<text x="585" y="177" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Vector database</text>
<text x="585" y="194" text-anchor="middle" font-size="11" fill="#1a1a1a">chunks + vectors</text>
<text x="585" y="211" text-anchor="middle" font-size="11" fill="#1a1a1a">+ metadata</text>
<rect x="10" y="320" width="110" height="56" rx="8" fill="#f0f0f0" stroke="#999"/>
<text x="65" y="352" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Question</text>
<rect x="160" y="320" width="140" height="56" rx="8" fill="#e8f0fe" stroke="#4a6fa5"/>
<text x="230" y="343.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Same embedding</text>
<text x="230" y="360.5" text-anchor="middle" font-size="11" fill="#1a1a1a">model</text>
<rect x="720" y="140" width="170" height="80" rx="8" fill="#e6f4ea" stroke="#3f8f5a"/>
<text x="805" y="167" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Prompt</text>
<text x="805" y="184" text-anchor="middle" font-size="11" fill="#1a1a1a">top-k chunks +</text>
<text x="805" y="201" text-anchor="middle" font-size="11" fill="#1a1a1a">the question</text>
<rect x="720" y="270" width="170" height="56" rx="8" fill="#fdecea" stroke="#d9534f"/>
<text x="805" y="293.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">LLM</text>
<text x="805" y="310.5" text-anchor="middle" font-size="11" fill="#1a1a1a">answers from the chunks</text>
<rect x="500" y="340" width="170" height="56" rx="8" fill="#d6f1e1" stroke="#3f8f5a"/>
<text x="585" y="363.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Answer</text>
<text x="585" y="380.5" text-anchor="middle" font-size="11" fill="#1a1a1a">with citations</text>
<text x="20" y="24" text-anchor="start" font-size="12" font-weight="bold" fill="#3730a3">INDEX (offline, once per document)</text>
<text x="20" y="292" text-anchor="start" font-size="12" font-weight="bold" fill="#a02622">QUERY (online, every question)</text>
<text x="193.12" y="425" text-anchor="start" font-size="11" fill="#1a1a1a">indexing path</text>
<text x="307.2" y="425" text-anchor="start" font-size="11" fill="#1a1a1a">query path</text>
<text x="402.8" y="425" text-anchor="start" font-size="11" fill="#1a1a1a">retrieved context</text>
<text x="541.52" y="425" text-anchor="start" font-size="11" fill="#1a1a1a">prompt to model</text>
<text x="667.92" y="425" text-anchor="start" font-size="11" fill="#1a1a1a">answer</text>
<rect x="157" y="37" width="126" height="62" rx="10" fill="none" stroke="#17a2b8" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.422;0.4846;0.6721;0.7346;1" dur="3.1988s" repeatCount="indefinite"/></rect>
<rect x="317" y="37" width="146" height="62" rx="10" fill="none" stroke="#17a2b8" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0;1;1;0;0" keyTimes="0;0;0.0625;0.2036;0.2661;0.9535;1;1;1;1" dur="3.1988s" repeatCount="indefinite"/></rect>
<rect x="497" y="137" width="176" height="106" rx="10" fill="none" stroke="#17a2b8" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.6249;0.6874;0.875;0.9375;1" dur="3.1988s" repeatCount="indefinite"/></rect>
<rect x="157" y="317" width="146" height="62" rx="10" fill="none" stroke="#2f6fdd" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.256;0.3162;0.4969;0.5571;1" dur="3.3205s" repeatCount="indefinite"/></rect>
<rect x="495" y="135" width="180" height="110" rx="11" fill="none" stroke="#2f6fdd" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.3977;0.4579;0.6386;0.6988;1" dur="3.3205s" repeatCount="indefinite"/></rect>
<rect x="717" y="137" width="176" height="86" rx="10" fill="none" stroke="#e08a1e" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.0697;0.2075;0.6212;0.7591;1" dur="1.4505s" repeatCount="indefinite"/></rect>
<rect x="717" y="267" width="176" height="62" rx="10" fill="none" stroke="#8e44ad" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0;1;1;0;0" keyTimes="0;0;0.1667;0.5833;0.75;0.9167;1;1;1;1" dur="1.2s" repeatCount="indefinite"/></rect>
<rect x="497" y="337" width="176" height="62" rx="10" fill="none" stroke="#2e9b5f" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0;1;1;0;0" keyTimes="0;0;0.1166;0.3677;0.4843;0.9013;1;1;1;1" dur="1.7153s" repeatCount="indefinite"/></rect>
<g opacity="0"><animateMotion dur="6.3977s" begin="-0s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.8437;1" path="M65 60 L220 60 L390 60 L585 150"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0391;0.8046;0.8437;1" dur="6.3977s" begin="-0s" repeatCount="indefinite"/><circle r="7" fill="#17a2b8" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0156;0.2266;0.2423;1" dur="6.3977s" repeatCount="indefinite"/>raw text</text><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.2423;0.2579;0.4924;0.508;1" dur="6.3977s" repeatCount="indefinite"/>chunks of ~500 tokens</text><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.508;0.5236;0.8281;0.8437;1" dur="6.3977s" repeatCount="indefinite"/>vectors</text><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.8437;0.8437;0.8437;0.8437;1" dur="6.3977s" repeatCount="indefinite"/>upsert</text></g>
<g opacity="0"><animateMotion dur="6.3977s" begin="-3.1988s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.8437;1" path="M65 60 L220 60 L390 60 L585 150"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0391;0.8046;0.8437;1" dur="6.3977s" begin="-3.1988s" repeatCount="indefinite"/><circle r="7" fill="#17a2b8" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="6.641s" begin="-0.6s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.8193;1" path="M65 348 L230 348 L585 215"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0376;0.7817;0.8193;1" dur="6.641s" begin="-0.6s" repeatCount="indefinite"/><circle r="7" fill="#2f6fdd" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0.6s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0151;0.2334;0.2485;1" dur="6.641s" repeatCount="indefinite"/>How do refunds work?</text><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0.6s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.2485;0.2635;0.8042;0.8193;1" dur="6.641s" repeatCount="indefinite"/>query vector</text><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0.6s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.8193;0.8193;0.8193;0.8193;1" dur="6.641s" repeatCount="indefinite"/>nearest neighbors</text></g>
<g opacity="0"><animateMotion dur="6.641s" begin="-3.9205s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.8193;1" path="M65 348 L230 348 L585 215"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0376;0.7817;0.8193;1" dur="6.641s" begin="-3.9205s" repeatCount="indefinite"/><circle r="7" fill="#2f6fdd" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="2.901s" begin="-1.2s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.5174;1" path="M670 185 L805 180"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0414;0.476;0.5174;1" dur="2.901s" begin="-1.2s" repeatCount="indefinite"/><circle r="7" fill="#e08a1e" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-1.2s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0345;0.4829;0.5174;1" dur="2.901s" repeatCount="indefinite"/>top 5 chunks</text></g>
<g opacity="0"><animateMotion dur="2.901s" begin="-2.6505s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.5174;1" path="M670 185 L805 180"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0414;0.476;0.5174;1" dur="2.901s" begin="-2.6505s" repeatCount="indefinite"/><circle r="7" fill="#e08a1e" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="2.4s" begin="-0.9s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.4167;1" path="M805 225 L805 295"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0333;0.3833;0.4167;1" dur="2.4s" begin="-0.9s" repeatCount="indefinite"/><circle r="7" fill="#8e44ad" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0.9s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0417;0.375;0.4167;1" dur="2.4s" repeatCount="indefinite"/>prompt</text></g>
<g opacity="0"><animateMotion dur="2.4s" begin="-2.1s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.4167;1" path="M805 225 L805 295"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0333;0.3833;0.4167;1" dur="2.4s" begin="-2.1s" repeatCount="indefinite"/><circle r="7" fill="#8e44ad" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="3.4307s" begin="-1.8s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.5336;1" path="M740 322 L600 365"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0427;0.4909;0.5336;1" dur="3.4307s" begin="-1.8s" repeatCount="indefinite"/><circle r="7" fill="#2e9b5f" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-1.8s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0291;0.5045;0.5336;1" dur="3.4307s" repeatCount="indefinite"/>grounded answer</text></g>
<g opacity="0"><animateMotion dur="3.4307s" begin="-3.5153s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.5336;1" path="M740 322 L600 365"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0427;0.4909;0.5336;1" dur="3.4307s" begin="-3.5153s" repeatCount="indefinite"/><circle r="7" fill="#2e9b5f" stroke="#ffffff" stroke-width="2"/></g>
</svg>

```python
async def rag_pipeline(query: str) -> str:
    # 1. Embed the query with the same model used to embed the corpus
    query_embedding = await embed_query(query)

    # 2. Vector similarity search for candidate chunks
    candidates = await vector_db.similarity_search(query_embedding, k=20)

    # 3. Re-rank/filter down to the most relevant subset
    relevant_docs = await rerank_documents(query, candidates)

    # 4. Assemble a context block within the model's token budget
    context = assemble_context(relevant_docs, max_tokens=4000)

    # 5. Generate the answer grounded in that context
    return await generate_response(query, context)
```

**Answer:** Five stages, and the failure mode at each stage is
different, which is why "the RAG system is wrong" is rarely one bug.
Query embedding uses the *same* embedding model the corpus was indexed
with — a mismatch there silently tanks recall because the two vector
spaces aren't comparable. The similarity search over-fetches (`k=20`
when you only need ~5) because raw vector similarity is a noisy
relevance signal on its own. Re-ranking narrows that noisy candidate set
down using a stronger, more expensive signal — a cross-encoder, an LLM
call, or metadata rules. Context assembly fits the *survivors* into the
generation model's context window, in priority order, and the
generation step is a normal LLM call with an explicit instruction to
answer from the provided context. The whole point of separating
retrieval from generation is that each stage is independently
debuggable: a bad answer with the right sources in context is a
generation/prompting bug, a bad answer with the wrong sources in context
is a retrieval bug.

**Likely follow-up — "why retrieve 20 candidates and re-rank down to 5
instead of just retrieving 5 directly?"** Vector similarity search
optimizes for *recall* at low latency — cheap, approximate, and prone to
returning near-misses that are lexically or topically related but not
actually the best answer. A re-ranker (typically a cross-encoder that
scores the query and each candidate jointly, which is more accurate but
too slow to run over the whole corpus) trades a small amount of extra
latency on a small candidate set for a large precision gain on the
handful of chunks that actually make it into the prompt.

| Pros | Cons / Trade-offs |
|---|---|
| Grounds generation in retrieved facts, cutting [hallucination](../fundamentals/why-llms-hallucinate.md) vs. relying on parametric knowledge alone | Answer quality is bounded by retrieval quality — a perfect generator can't fix a bad retrieval set |
| Retrieve-then-rerank separates a cheap recall step from an expensive precision step | Extra re-ranking hop adds latency the naive "just embed and search" pipeline doesn't have |
| Each stage (embed, retrieve, rerank, assemble, generate) is independently testable | More moving parts than a single LLM call — more places for something to silently degrade |

## 2. "How do you chunk documents for RAG, and what breaks if you get chunk size wrong?"

```python
def semantic_chunking(document: str, max_chunk_size: int = 512) -> list[str]:
    sentences = split_into_sentences(document)
    chunks, current = [], []

    for sentence in sentences:
        if len(" ".join(current + [sentence])) <= max_chunk_size:
            current.append(sentence)
        else:
            if current:
                chunks.append(" ".join(current))
            current = [sentence]

    if current:
        chunks.append(" ".join(current))
    return chunks
```

**Answer:** Chunking is a trade-off between semantic coherence and
retrieval granularity, and getting it wrong shows up as a specific,
recognizable symptom. Chunks too large (a whole document section)
dilute the embedding — a chunk covering five different sub-topics
produces a vector that's mediocre-similar to queries about any one of
them, so it under-ranks even when it contains the answer. Chunks too
small (a single sentence) lose the surrounding context needed to make
sense of the sentence on its own — "it must be filed within 30 days"
retrieved without the paragraph that says what "it" refers to is
useless. The common middle ground is sentence- or paragraph-boundary
chunking with a target size (a few hundred tokens) and a small overlap
between consecutive chunks, so a sentence that would otherwise sit right
at a chunk boundary still has its immediate context in at least one of
the neighboring chunks.

**Likely follow-up — "would you use the same chunking strategy for every
document type?"** No — structure should drive the split where it's
available. Headings-and-sections documents (docs, wikis) chunk cleanly
along their own structure (recursive chunking by heading, falling back
to sentence-boundary within a section). Loosely structured text falls
back to sentence-boundary chunking with overlap. Short, already-atomic
content (a product title, an FAQ answer) often shouldn't be chunked at
all — chunking a single sentence just to hit a target size adds no
value. The one thing that should carry through every strategy is
metadata: source, section heading, position in the parent document —
because you need it later both to reconstruct context around a
retrieved chunk and to attribute the answer back to its source.

| Pros | Cons / Trade-offs |
|---|---|
| Structure-aware (heading/section) chunking preserves semantic coherence better than fixed-size splitting | Requires the document to actually have usable structure — plain text or scanned PDFs don't |
| Overlap between chunks protects against losing context at a boundary | Overlap means the same content is stored (and embedded) more than once — more index size and cost |
| Smaller chunks improve retrieval precision (less dilution per chunk) | Smaller chunks lose surrounding context and multiply the total chunk count, both of which can hurt |

## 3. "How do you decide what to include in the context window, and what happens when everything relevant doesn't fit?"

```python
def assemble_context(documents: list[Document], max_tokens: int = 4000) -> str:
    parts, used = [], 0
    for doc in sorted(documents, key=lambda d: d.score, reverse=True):
        doc_tokens = estimate_tokens(doc.content)
        if used + doc_tokens > max_tokens:
            break
        parts.append(f"Source: {doc.metadata['source']}\n{doc.content}")
        used += doc_tokens
    return "\n\n---\n\n".join(parts)
```

**Answer:** Context assembly is a budgeting problem: rank retrieved
chunks by relevance score, then greedily add them to the prompt until
the token budget for context is exhausted, leaving separate budget for
the system prompt, the conversation history, and the generation itself.
The chunks that don't fit are simply dropped — which is why over-fetch
and re-rank (question 1) matters so much: if re-ranking put the actually
useful chunk in position 3, it survives a budget that only fits 5; if
it's in position 15 out of 20 raw candidates, it doesn't. Ordering
inside the assembled context also matters for generation quality, not
just which chunks make the cut — putting the single most relevant chunk
first (or, for some models, last, immediately before the question) tends
to get it attended to more reliably than burying it in the middle of a
long context block, an effect sometimes called "lost in the middle."

**Likely follow-up — "when do you stuff more into the context window
instead of retrieving more precisely?"** This is the RAG-versus-long-context
question, and long context did not make retrieval obsolete (full
treatment in §4).

- Core idea: 1M-token windows make "put the whole corpus in the prompt"
  possible for small corpora, but cost, latency, recall and freshness
  still favor retrieval for most real systems.
- Stuffing is reasonable when the corpus fits comfortably (one contract,
  a small codebase) and the question is rare, so the extra tokens cost little.
- See
  [Prompt Engineering & Context Management](../prompting-and-context/prompt-engineering.md#6-when-do-you-reach-for-rag-retrieval-vs-just-putting-more-into-the-context-window)
  and
  [Context Engineering & Agent Memory](../prompting-and-context/context-engineering-and-agent-memory.md)
  for the budgeting side.

| Pros | Cons / Trade-offs |
|---|---|
| Relevance-ordered greedy assembly is simple and keeps the most useful chunks even under a tight budget | Chunks that don't fit are silently dropped — a real answer can be in the corpus and never reach the prompt |
| Source attribution per chunk enables citations and audit trails | Formatting overhead (source labels, separators) eats into the same token budget as the content |
| Placing the top-ranked chunk first/last mitigates "lost in the middle" | Requires re-testing prompt layout per model — attention-to-position behavior isn't identical across models |

## 4. "Models now accept about a million tokens. Is RAG still worth building?"

**Answer:**

- Core idea: yes. A big window raises the size of corpus you can skip
  retrieval for, but it does not remove the reasons for retrieval.
- **Cost:** you pay for every input token on every call. Sending 500K tokens
  per question costs far more than sending 5K retrieved tokens, even with
  prompt caching (cache reads are cheaper but still not free, and a cache
  only helps when the prefix stays identical).
- **Latency:** processing a huge prompt takes seconds to tens of seconds
  before the first output token. See
  [Inference Serving & KV Cache](../models-and-deployment/inference-serving-and-kv-cache.md)
  for why long prompts are slow and memory-hungry.
- **Recall in the middle:** accuracy on facts buried in the middle of a
  very long prompt is usually worse than on a short, focused one, and gets
  worse with distractors. Quality at your length must be measured, not
  assumed from the advertised window.
- **Freshness and permissions:** a retrieval index is updated per
  document and can filter by user permission before anything reaches the
  model. A giant static prompt cannot easily do either.
- **Corpus size:** most company knowledge bases are far bigger than even
  1M tokens (roughly 700K words).
- **Where long context wins:** one-off questions over a single large
  document, codebase-wide reasoning, and as the *second stage* (retrieve
  generously, keep 20 to 50 chunks instead of 5).
- A practical hybrid: retrieve broadly, rerank, and let the model read
  more chunks than old 4K-window designs allowed (see
  [Vector Databases & Retrieval Quality §6](vector-databases-and-retrieval-quality.md)).

## 5. Interview Questions You're Likely to Get Asked

**Pipeline**

- "Walk me through a RAG pipeline." — expects embed query, over-fetch,
  rerank, assemble, generate, and that each stage fails differently,
  [§1](#1-walk-me-through-a-rag-pipeline-end-to-end-what-actually-happens-between-a-users-question-and-the-final-answer).
- "A RAG answer is wrong. How do you tell retrieval from generation bugs?" —
  expects check whether the right chunks were in the prompt,
  [§1](#1-walk-me-through-a-rag-pipeline-end-to-end-what-actually-happens-between-a-users-question-and-the-final-answer).
- "Why retrieve 20 and rerank to 5?" — expects cheap recall first,
  precise cross-encoder second,
  [§1](#1-walk-me-through-a-rag-pipeline-end-to-end-what-actually-happens-between-a-users-question-and-the-final-answer).

**Chunking and context**

- "What goes wrong with chunks that are too big or too small?" — expects
  diluted embeddings versus lost context, overlap and structure-aware splits,
  [§2](#2-how-do-you-chunk-documents-for-rag-and-what-breaks-if-you-get-chunk-size-wrong).
- "What happens when relevant chunks do not fit the token budget?" —
  expects they are dropped, so rank well; put the best chunk first or last,
  [§3](#3-how-do-you-decide-what-to-include-in-the-context-window-and-what-happens-when-everything-relevant-doesnt-fit).
- "With 1M-token windows, why keep RAG?" — expects cost, latency,
  middle-of-prompt recall, freshness and permissions,
  [§4](#4-models-now-accept-about-a-million-tokens-is-rag-still-worth-building).

---

## Code Samples

- `code_samples/chapter-23/rag_pipeline.py` — a complete end-to-end RAG
  pipeline: query embedding, vector similarity search, context assembly,
  and generation, wired together with mocked embedding/LLM clients so it
  runs standalone.
- `code_samples/chapter-23/document_processing.py` — multi-format
  document parsing (PDF/DOCX/HTML/Markdown, mocked) with semantic
  chunking, overlap handling, and metadata extraction.
- `code_samples/chapter-23/production_rag_system.py` — a production-shaped
  RAG service: caching (mocked Redis), monitoring/metrics hooks, and
  access-control filtering layered around the core pipeline.
