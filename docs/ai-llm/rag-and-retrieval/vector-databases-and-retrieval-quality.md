---
title: "Vector Databases & Retrieval Quality"
---

# Vector Databases & Retrieval Quality

Choosing and scaling a vector database, and the retrieval patterns that go
beyond one similarity search: hybrid dense and keyword search, multi-hop
retrieval, query expansion, and keeping the index fresh. Builds on
[RAG Pipelines & Chunking](rag-pipelines-and-chunking.md) and
[Embeddings & Semantic Search](embeddings-semantic-search.md).

!!! note "Version"
    The product landscape reflects around December 2026. Vector database
    features and pricing change often; this page deliberately gives no
    version numbers. Check each vendor's documentation before deciding.

## 1. "How do you choose a vector database, and what actually differs between them?"

```python
class VectorDatabase:
    def __init__(self, provider: str, config: dict):
        self.provider = provider
        self.client = self._init_client(provider, config)

    async def similarity_search(self, query_embedding, k: int, filters: dict | None = None):
        # Provider-specific call — the interface stays the same either way
        ...
```

**Answer:** The practical differences are managed-vs-self-hosted,
filtering/hybrid-search capability, and operational maturity — not raw
similarity-search correctness, which is table stakes across all of
them. Pinecone is a fully managed service — good when you want scaling
and ops handled for you and are fine with the vendor lock-in and
per-vector cost. Qdrant and Weaviate are strong self-hosted options —
Qdrant for a fast, filter-heavy workload with a smaller resource
footprint, Weaviate for built-in hybrid (vector + keyword) search and a
GraphQL API. Milvus targets distributed, very-large-scale deployments
where sharding is a first-class concern. Chroma is the easiest to get
running locally for prototyping but is the least battle-tested at
production scale. The selection criteria that actually matter for a
production system are query latency at your real vector count,
horizontal scaling story, metadata-filtering expressiveness (can it
combine "similar to this vector" with "where tenant_id = X" efficiently,
not as a post-filter), and how it fits your existing ops footprint — a
team already running Kubernetes will operate a self-hosted Qdrant
cluster very differently than a team that wants zero infra to manage.

**Likely follow-up — "what index type would you pick, and does that
choice change with scale?"** Yes — index choice is a function of corpus
size and the latency/accuracy trade-off you're willing to make, not a
one-time decision. Flat (brute-force exact search) is fine and actually
preferable under roughly 100K vectors — it's exact and there's no index
to tune. HNSW (graph-based approximate nearest neighbor) is the default
for the 100K–10M range — very good recall at low latency, at the cost of
memory (the graph structure lives in RAM). Beyond that, IVF combined
with product quantization trades some accuracy for dramatically lower
memory by compressing vectors, which matters once the raw vectors
themselves no longer fit affordably in memory. This mirrors an ordinary
database indexing decision: a full scan is fine on a small table, and
you reach for a more complex index only once scale demands it.

**What HNSW is actually doing, mechanically:** it builds a multi-layer
graph where each vector is a node connected to its approximate nearest
neighbors — the top layer is sparse with long-range links (for quickly
jumping to roughly the right neighborhood of the whole space), and each
layer below is progressively denser with shorter-range links (for
refining within that neighborhood). A search starts at the sparse top
layer, greedily hops toward whichever neighbor is closest to the query,
then drops down a layer and repeats with finer-grained links — similar
in spirit to a skip list, trading a small, bounded chance of missing the
true nearest neighbor (hence "approximate") for avoiding a full scan of
every vector in the database.

**The landscape in layers (at the time of writing):**

- **A vector extension on a database you already run** — PostgreSQL with
  pgvector is the usual first choice: vectors sit next to your relational
  data, so one query can join, filter by tenant and search by similarity,
  and you have no new system to operate. It is enough for many
  applications up to a few million vectors; very large or very
  high-query-rate workloads may outgrow it. Elasticsearch/OpenSearch and
  MongoDB also offer vector search, which helps when you already run them.
- **Object-storage-backed vector storage** — Amazon S3 Vectors (generally
  available since December 2025) stores vectors in S3 with a query API.
  It aims at large, cheap, less latency-sensitive collections; check the
  AWS documentation for current limits and latency. Amazon Bedrock
  Knowledge Bases is a managed RAG layer (ingest, chunk, embed, retrieve)
  that can use S3 Vectors and other stores as its backend.
- **Dedicated vector databases** — managed (Pinecone) or self-hosted
  (Qdrant, Weaviate, Milvus), for high scale, rich filtering or
  specialised indexes.
- Decision rule: start with what you already operate (often pgvector),
  and move to a dedicated service when measured latency, scale or
  filtering needs show it is required, not before.

| Pros | Cons / Trade-offs |
|---|---|
| Managed services (Pinecone) remove index tuning and scaling ops entirely | Managed services cost more per vector at volume and add a hard external dependency |
| Self-hosted options (Qdrant, Weaviate, Milvus) give full control over indexing, filtering, and cost | You own uptime, backups, upgrades, and capacity planning yourself |
| HNSW gives near-exact recall at low latency for the common mid-size range | HNSW's graph lives in memory — cost scales with vector count long before disk would be the bottleneck |
| Metadata filtering combined with vector search enables precise, access-controlled retrieval | Filter expressiveness and performance vary a lot between providers — verify it isn't just a slow post-filter |

## 2. "Pure vector similarity missed an obviously-relevant document that shares exact keywords with the query — how do you fix that class of problem?"

```python
async def hybrid_search(query: str, filters: dict, k: int = 10) -> list[Document]:
    dense = await vector_search(embed_query(query), k=k * 2)
    sparse = await keyword_search(query, k=k * 2)          # BM25 / TF-IDF
    combined = combine_results(dense, sparse)               # e.g. reciprocal rank fusion
    filtered = apply_filters(combined, filters)
    return rerank_final_results(query, filtered, k=k)
```

**Answer:** This is the known weak spot of pure embedding similarity —
it captures semantic meaning well but can under-rank a document that's
an exact keyword/ID/code match if the surrounding phrasing differs
enough that the embeddings drift apart. Hybrid search runs both a dense
retriever (vector similarity, good at "these mean the same thing") and a
sparse retriever (BM25/TF-IDF, good at "these share the exact terms")
in parallel, then fuses the two ranked lists — commonly with reciprocal
rank fusion, which combines rank positions rather than trying to
normalize two differently-scaled similarity scores directly. Metadata
filters (date range, category, access permissions) are then applied as
a genuine filter on top, not another scored signal to blend in.

**Likely follow-up — "why not just always use hybrid search — is there a
downside?"** Extra cost and complexity for a gain that's workload-dependent.
Running two retrieval paths means maintaining two indexes (or one index
that supports both), and merging their results is an extra step with its
own tuning (the fusion weighting between dense and sparse). For
workloads that are inherently conceptual — "find documents about this
general topic" — vector search alone usually already covers it well and
sparse search adds little. Hybrid search earns its cost specifically
where users query with exact terms that matter — product SKUs, legal
citations, error codes, proper nouns — where a pure semantic match can
plausibly rank the literal match below a merely-related document.

| Pros | Cons / Trade-offs |
|---|---|
| Catches exact-term/keyword matches that pure vector similarity can under-rank | Two retrieval paths to run, tune, and keep in sync instead of one |
| Reciprocal rank fusion avoids the pitfall of blending two differently-scaled similarity scores | Fusion weighting is itself a tunable that needs real query data to get right |
| Metadata filters compose cleanly on top for access control and structured constraints | Adds latency (two searches + a fusion + re-rank) versus a single vector search |

## 3. "A query needs information that no single retrieved chunk contains on its own — how do you handle multi-hop questions?"

```python
async def multi_step_retrieval(query: str) -> str:
    sub_queries = await decompose_query(query)

    context = []
    for sub_query in sub_queries:
        results = await retrieve_documents(sub_query, context)
        context.extend(results)
        if not validate_retrieval_quality(sub_query, results):
            refined = await refine_query(sub_query, context)
            context.extend(await retrieve_documents(refined, context))

    return await generate_final_response(query, context)
```

**Answer:** Single-shot retrieval assumes one query embedding can find
everything the answer needs, which breaks down for questions that
genuinely require chaining facts together — "what's the liability
exposure of a policy that didn't exist when the underlying regulation
was written" needs the regulation, a separate lookup on how it's been
applied since, and a synthesis step, not one similarity search. Multi-step
retrieval decomposes the query into sub-questions, retrieves for each one
in sequence (feeding prior results in as context so later sub-queries can
build on earlier findings), optionally validates and refines a sub-query
that came back with weak results, and only then generates a final answer
over the accumulated context. It's strictly more expensive — each
sub-query is its own retrieval round, and decomposition itself is
typically an LLM call — so it's worth reaching for only when single-shot
retrieval is demonstrably insufficient, not as a default.

**Likely follow-up — "how do you know when a query actually needs this
instead of a normal single retrieval pass?"** In practice, either the
query itself signals it (explicit multi-part questions, comparisons
across sources, "how has X changed since Y") or you find out empirically
— single-shot retrieval quality metrics (see the RAG-evaluation
follow-up below) are consistently poor on a cluster of queries even
though the corpus clearly contains the relevant information split across
multiple documents. A cheap middle ground before committing to full
decomposition: query expansion (below) or simply raising `k` and letting
re-ranking do more work — multi-step retrieval is the heavier answer for
when those don't close the gap.

| Pros | Cons / Trade-offs |
|---|---|
| Handles genuinely compositional questions a single similarity search can't answer | Multiple sequential retrieval rounds — meaningfully higher latency and LLM-call cost per query |
| Feeding earlier results into later sub-queries lets retrieval build on itself | Query decomposition quality is itself an LLM call that can decompose badly |
| Refinement step catches and retries a sub-query that came back weak | Harder to reason about and test than a deterministic single-pass pipeline |

## 4. "Users search with different vocabulary than the corpus uses — how do you improve recall for that?"

**Answer:** Query expansion — generate related terms, synonyms, and
contextual variations of the original query and search on the expanded
set, not just the literal query text. This matters most in domains with
jargon, acronyms, or multiple valid ways to say the same thing: a search
for "conversion optimization" should also surface documents about "CRO,"
"funnel optimization," or "A/B testing" even if the query never used
those exact words. Expansion sources range from a domain-specific
synonym list (cheap, deterministic, good for known acronyms and
terminology) to an LLM call that generates plausible related phrasings
of the query (more flexible, catches cases a static list wouldn't, but
non-deterministic and adds latency). Expanded queries are typically
searched in parallel and their results merged, similar to hybrid search
above, rather than concatenated into one giant query string.

**Likely follow-up — "can query expansion hurt more than it helps?"**
Yes — over-expansion drags in tangentially related results that dilute
precision, especially with an LLM-generated expansion that drifts from
the original intent. The mitigation is the same re-ranking step used
everywhere else in the pipeline: expand generously for recall, then
re-rank the combined candidate pool against the *original* query (not
the expanded ones) so precision is restored before anything reaches the
context window.

## 5. "The knowledge base needs to reflect new documents within minutes, not after a nightly batch job — how do you support that without downtime?"

**Answer:** Incremental indexing rather than full reindexing — new or
changed documents are embedded and upserted into the vector database as
they arrive (via a queue/background worker), while deletions and updates
apply to just the affected vectors rather than rebuilding the whole
index. The operational risk is a partially-applied update leaving the
index in an inconsistent state, which is why production systems wrap
updates in a version/transaction concept — track a version id, apply the
batch, and roll back cleanly if any part fails, rather than leaving some
new documents indexed and others not. For a change large enough to alter
retrieval behavior broadly (switching embedding models, a major
re-chunking pass), a blue-green approach — build the new index
completely alongside the old one, then cut traffic over — avoids
degrading live search quality mid-rebuild the way an in-place full
reindex would.

**Likely follow-up — "how do you know an update actually helped instead
of quietly hurting retrieval quality?"** The same way you'd validate any
production change: a held-out set of query/expected-document pairs run
against both the old and new index, comparing standard retrieval metrics
(precision@k, recall@k, Mean Reciprocal Rank), plus canarying the update
to a fraction of traffic before a full cutover rather than trusting the
offline metrics alone. Without that check, "we updated the embedding
model" and "retrieval quality quietly dropped" are indistinguishable
until users notice.

## 6. "Vector search returns plausible chunks but the best one is rarely first. What is reranking and how do you add it?"

**Answer:**

- Core idea: retrieve many candidates cheaply, then rerank a few
  precisely. Stage one favors recall at low cost; stage two favors precision.
- A **bi-encoder** (the embedding model) turns query and chunk into
  vectors *separately*, so chunk vectors are precomputed and search is
  fast, but the model never sees the query and chunk together.
- A **cross-encoder** reads the query and one chunk *together* in a
  single pass and outputs a relevance score. It is more accurate but too
  slow to run over the whole corpus, so it only scores the top 20 to 100
  candidates.
- An **LLM reranker** asks a language model to order or score candidates.
  It is more flexible (can follow instructions such as "prefer the newest
  policy") but slower and more expensive.
- Typical shape: hybrid search returns 50 to 100, the reranker keeps 5 to
  20, and those go into the prompt (see
  [RAG Pipelines & Chunking §1](rag-pipelines-and-chunking.md)).
- Reranking models come from several vendors and as open weights. This
  page does not name a "best" one; measure two or three on your own data
  with recall@k and answer quality (see
  [Evaluating LLM Output](../evaluation-and-operations/evaluating-llm-output.md)).
- Trade-off: adds latency (tens to hundreds of milliseconds) and cost per
  query. Skip it if retrieval already puts the right chunk first.

## 7. "Chunks lose their context when split. What is contextual retrieval, and when is GraphRAG worth it?"

**Answer:**

- Core idea: fix the *chunk* so retrieval finds it, instead of only
  fixing the search.
- **Contextual retrieval**: before embedding, an LLM writes one or two
  sentences that situate the chunk in its document ("This is from the
  2024 refund policy, section on EU customers") and prepends them to the
  chunk. Then you embed *and* keyword-index the enriched text. It fixes
  chunks such as "it must be filed within 30 days" that mean nothing alone.
- Cost: one LLM call per chunk at indexing time, paid once. Prompt
  caching the full document across its chunks cuts that cost
  considerably. Combine it with hybrid search and reranking, and measure
  the gain on your data; it is not free quality.
- **GraphRAG**: an LLM extracts entities and relationships from the
  corpus into a knowledge graph, groups it into communities and summarises
  them; queries can then use the graph. It helps with whole-corpus
  questions ("what are the main themes?") and relationship-heavy
  questions that plain chunk retrieval answers badly.
- GraphRAG caveats:
    - Indexing is expensive (many LLM calls over the whole corpus), and
      the graph goes stale when documents change.
    - Entity extraction errors become wrong graph edges.
    - Lighter variants exist (for example Microsoft's LazyGraphRAG aims
      to cut indexing cost); check current product status before relying
      on one.
    - Try cheaper tools first: hybrid search, reranking, query
      decomposition (§3).
- Related: agents can run retrieval as a tool, deciding when and what to
  search (see
  [Tool Calling & Structured Outputs](../prompting-and-context/tool-calling-and-structured-outputs.md));
  watch retrieval quality in production with
  [LLM Observability & Guardrails](../evaluation-and-operations/llm-observability-and-guardrails.md).

## 8. Interview Questions You're Likely to Get Asked

**Storage and indexing**

- "How would you choose a vector database?" — expects start with what you
  run (pgvector), then managed or dedicated for scale or filtering; test
  filtering, not just speed,
  [§1](#1-how-do-you-choose-a-vector-database-and-what-actually-differs-between-them).
- "Explain HNSW and when you would use a flat index." — expects layered
  graph search, approximate, memory-hungry; flat for small sets,
  [§1](#1-how-do-you-choose-a-vector-database-and-what-actually-differs-between-them).
- "How do you update the index without downtime?" — expects incremental
  upserts with versions, blue-green for model changes,
  [§5](#5-the-knowledge-base-needs-to-reflect-new-documents-within-minutes-not-after-a-nightly-batch-job-how-do-you-support-that-without-downtime).

**Retrieval quality**

- "A user searches an exact error code and gets nothing. Why?" — expects
  dense search misses exact tokens; add BM25 and fuse with reciprocal rank
  fusion,
  [§2](#2-pure-vector-similarity-missed-an-obviously-relevant-document-that-shares-exact-keywords-with-the-query-how-do-you-fix-that-class-of-problem).
- "What is a cross-encoder and why not use it for all retrieval?" —
  expects joint query-chunk scoring is accurate but too slow for the whole
  corpus, so use it on the top candidates,
  [§6](#6-vector-search-returns-plausible-chunks-but-the-best-one-is-rarely-first-what-is-reranking-and-how-do-you-add-it).
- "What is contextual retrieval?" — expects prepend an LLM-written
  situating summary to each chunk before embedding and BM25,
  [§7](#7-chunks-lose-their-context-when-split-what-is-contextual-retrieval-and-when-is-graphrag-worth-it).
- "When is GraphRAG worth the cost?" — expects whole-corpus and
  relationship questions, with high indexing cost and staleness,
  [§7](#7-chunks-lose-their-context-when-split-what-is-contextual-retrieval-and-when-is-graphrag-worth-it).
- "How do you handle questions that need several documents?" — expects
  decomposition and iterative retrieval, only when single-shot fails,
  [§3](#3-a-query-needs-information-that-no-single-retrieved-chunk-contains-on-its-own-how-do-you-handle-multi-hop-questions).

---

## Code Samples

- `code_samples/chapter-23/vector_databases.py` — a provider-abstraction
  layer over multiple vector databases (mocked Pinecone/Qdrant-style
  clients) covering upsert, similarity search, metadata filtering, and
  index-configuration selection by dataset size.
- `code_samples/chapter-23/advanced_rag_patterns.py` — multi-step
  (decompose-and-refine) retrieval, query expansion, hybrid dense/sparse
  search, and document-relationship-graph-based retrieval expansion.
