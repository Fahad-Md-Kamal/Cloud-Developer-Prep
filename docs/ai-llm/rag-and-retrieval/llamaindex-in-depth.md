---
title: "LlamaIndex: Data Framework for RAG and Agents"
---

# LlamaIndex: Data Framework for RAG and Agents

LlamaIndex is a Python framework for connecting your own data to a large
language model (LLM). This page covers the data pipeline it is built
around, its main building blocks, agents and workflows, evaluation, and
when a framework is the wrong choice. Builds on
[RAG Pipelines & Chunking](rag-pipelines-and-chunking.md) and
[Embeddings & Semantic Search](embeddings-semantic-search.md).

!!! note "Version"
    Checked against the official docs, README and PyPI (Python Package
    Index) around December 2026. `llama-index-core` and `llama-index`
    were both at 0.14.26 (released November 13, 2026). MIT licence,
    Python 3.11 or newer. The library is pre-1.0, so class names and
    import paths move between minor versions. Pin the version and check
    the docs before copying code.

## 1. "What is LlamaIndex, and what problem does it solve?"

**Answer:**

- **Core idea:** LlamaIndex is a data and retrieval-first framework. It
  helps you get your own data (PDFs, databases, APIs) in front of an LLM.
- An LLM only knows its training data. To answer questions about your
  documents, you must find the right pieces and put them in the prompt.
  This is Retrieval-Augmented Generation (RAG).
- LlamaIndex gives ready-made parts for each step: loaders, chunkers,
  indexes, retrievers, answer builders, and evaluators.
- It also has agent and workflow tools. The centre of gravity is still
  data: load it, structure it, retrieve it.
- It does not replace the LLM, the embedding model, or the vector
  database. It connects them.
- Without a framework, you write each step yourself with an SDK
  (Software Development Kit) and a database client. See §12.

## 2. "How is the package laid out, and what do I install?"

```bash
# Starter: core + a selection of common integrations
pip install llama-index

# Customized route: core + only what you use
pip install llama-index-core llama-index-llms-openai llama-index-embeddings-huggingface
```

**Answer:**

- **Two layers:** a core package plus a large set of integration
  packages. The docs say "over 300" integrations.
- `llama-index-core` holds the building blocks. Import it as
  `llama_index.core.*`.
- `llama-index` (the starter) is core plus a selection of integrations.
  Good for learning and prototypes.
- For production, install `llama-index-core` plus only the integration
  packages you use. Fewer dependencies, smaller attack surface.
- Integrations are separate PyPI packages, one per provider. Imports
  follow the package name, for example
  `from llama_index.llms.openai import OpenAI`.
- **Naming pattern:** `llama-index-<kind>-<name>`, where kind is `llms`,
  `embeddings`, `vector-stores`, and so on. The import path swaps hyphens
  for dots and underscores. Always check the integration's docs page for
  the exact package name.
- Integrations update on their own schedule, so core and integration
  versions can drift. Pin all of them.

## 3. "Walk me through the mental model of a LlamaIndex pipeline."

<svg viewBox="0 0 900 340" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Live view of a LlamaIndex pipeline: documents are loaded and split into nodes, embedded, indexed and stored once, then every question retrieves nodes, reranks them and synthesizes an answer" style="width:100%;max-width:900px;height:auto;display:block;margin:0 auto;font-family:sans-serif">
<path d="M112 135 L121 135" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M223 135 L232 135" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M334 135 L343 135" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M445 135 L454 135" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M556 135 L565 135" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M667 135 L676 135" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M778 135 L787 135" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<rect x="10" y="90" width="102" height="90" rx="8" fill="#f0f0f0" stroke="#999"/>
<text x="61" y="130.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Documents</text>
<text x="61" y="147.5" text-anchor="middle" font-size="11" fill="#1a1a1a">loaded by a reader</text>
<rect x="121" y="90" width="102" height="90" rx="8" fill="#e8f0fe" stroke="#4a6fa5"/>
<text x="172" y="130.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Nodes</text>
<text x="172" y="147.5" text-anchor="middle" font-size="11" fill="#1a1a1a">chunks + metadata</text>
<rect x="232" y="90" width="102" height="90" rx="8" fill="#e8f0fe" stroke="#4a6fa5"/>
<text x="283" y="130.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Embed</text>
<text x="283" y="147.5" text-anchor="middle" font-size="11" fill="#1a1a1a">vector per node</text>
<rect x="343" y="90" width="102" height="90" rx="8" fill="#e8f0fe" stroke="#4a6fa5"/>
<text x="394" y="130.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Index + store</text>
<text x="394" y="147.5" text-anchor="middle" font-size="11" fill="#1a1a1a">vector store</text>
<rect x="454" y="90" width="102" height="90" rx="8" fill="#e6f4ea" stroke="#3f8f5a"/>
<text x="505" y="130.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Retrieve</text>
<text x="505" y="147.5" text-anchor="middle" font-size="11" fill="#1a1a1a">top-k nodes</text>
<rect x="565" y="90" width="102" height="90" rx="8" fill="#e6f4ea" stroke="#3f8f5a"/>
<text x="616" y="130.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Postprocess</text>
<text x="616" y="147.5" text-anchor="middle" font-size="11" fill="#1a1a1a">filter, rerank</text>
<rect x="676" y="90" width="102" height="90" rx="8" fill="#fff4e0" stroke="#b9822f"/>
<text x="727" y="130.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Synthesize</text>
<text x="727" y="147.5" text-anchor="middle" font-size="11" fill="#1a1a1a">LLM writes answer</text>
<rect x="787" y="90" width="102" height="90" rx="8" fill="#fff4e0" stroke="#b9822f"/>
<text x="838" y="130.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Answer</text>
<text x="838" y="147.5" text-anchor="middle" font-size="11" fill="#1a1a1a">with sources</text>
<text x="240" y="62" text-anchor="middle" font-size="12" font-weight="bold" fill="#2e5f9a">Ingest: once, or when data changes</text>
<text x="680" y="62" text-anchor="middle" font-size="12" font-weight="bold" fill="#2e7d4f">Query: every question</text>
<rect x="7" y="87" width="108" height="96" rx="10" fill="none" stroke="#f5a623" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.0148;0.0221;0.1033;0.1107;1" dur="27.1s" repeatCount="indefinite"/></rect>
<rect x="118" y="87" width="108" height="96" rx="10" fill="none" stroke="#f5a623" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.151;0.1584;0.1842;0.1916;1" dur="27.1s" repeatCount="indefinite"/></rect>
<rect x="229" y="87" width="108" height="96" rx="10" fill="none" stroke="#f5a623" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.2617;0.2691;0.2949;0.3023;1" dur="27.1s" repeatCount="indefinite"/></rect>
<rect x="340" y="87" width="108" height="96" rx="10" fill="none" stroke="#f5a623" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.3724;0.3798;0.4056;0.413;1" dur="27.1s" repeatCount="indefinite"/></rect>
<rect x="451" y="87" width="108" height="96" rx="10" fill="none" stroke="#f5a623" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.4831;0.4905;0.5163;0.5237;1" dur="27.1s" repeatCount="indefinite"/></rect>
<rect x="562" y="87" width="108" height="96" rx="10" fill="none" stroke="#f5a623" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.5938;0.6012;0.627;0.6344;1" dur="27.1s" repeatCount="indefinite"/></rect>
<rect x="673" y="87" width="108" height="96" rx="10" fill="none" stroke="#f5a623" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.7045;0.7119;0.7377;0.7451;1" dur="27.1s" repeatCount="indefinite"/></rect>
<rect x="784" y="87" width="108" height="96" rx="10" fill="none" stroke="#f5a623" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.8152;0.8226;0.8484;0.8558;1" dur="27.1s" repeatCount="indefinite"/></rect>
<text x="450" y="305" text-anchor="middle" font-size="12" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.0221;0.0295;0.1255;0.1328;1" dur="27.1s" repeatCount="indefinite"/>A reader loads files, web pages or database rows as Document objects</text>
<text x="450" y="305" text-anchor="middle" font-size="12" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.1328;0.1402;0.2362;0.2435;1" dur="27.1s" repeatCount="indefinite"/>A node parser splits each document into nodes and keeps metadata and links to the source</text>
<text x="450" y="305" text-anchor="middle" font-size="12" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.2435;0.2509;0.3469;0.3542;1" dur="27.1s" repeatCount="indefinite"/>The embedding model turns each node into a vector</text>
<text x="450" y="305" text-anchor="middle" font-size="12" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.3542;0.3616;0.4576;0.4649;1" dur="27.1s" repeatCount="indefinite"/>The vectors go into an index backed by a vector store, which can be persisted or external</text>
<text x="450" y="305" text-anchor="middle" font-size="12" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.4649;0.4723;0.5683;0.5756;1" dur="27.1s" repeatCount="indefinite"/>A question is embedded and the retriever returns the most similar nodes</text>
<text x="450" y="305" text-anchor="middle" font-size="12" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.5756;0.583;0.679;0.6863;1" dur="27.1s" repeatCount="indefinite"/>Postprocessors drop low scores, filter by metadata or rerank the candidates</text>
<text x="450" y="305" text-anchor="middle" font-size="12" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.6863;0.6937;0.7897;0.797;1" dur="27.1s" repeatCount="indefinite"/>The response synthesizer gives the best nodes to the LLM and asks for an answer</text>
<text x="450" y="305" text-anchor="middle" font-size="12" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.797;0.8044;0.9004;0.9077;1" dur="27.1s" repeatCount="indefinite"/>The answer comes back with the source nodes so you can show citations</text>
<g opacity="0"><animateMotion dur="27.1s" repeatCount="indefinite" calcMode="linear" keyPoints="0;0;1;1" keyTimes="0;0.1292;0.1584;1" path="M61 135 L172 135"/><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.1292;0.1347;0.1529;0.1584;1" dur="27.1s" repeatCount="indefinite"/><circle r="7" fill="#2f6fdd" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="27.1s" repeatCount="indefinite" calcMode="linear" keyPoints="0;0;1;1" keyTimes="0;0.2399;0.2691;1" path="M172 135 L283 135"/><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.2399;0.2454;0.2636;0.2691;1" dur="27.1s" repeatCount="indefinite"/><circle r="7" fill="#2f6fdd" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="27.1s" repeatCount="indefinite" calcMode="linear" keyPoints="0;0;1;1" keyTimes="0;0.3506;0.3798;1" path="M283 135 L394 135"/><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.3506;0.3561;0.3743;0.3798;1" dur="27.1s" repeatCount="indefinite"/><circle r="7" fill="#2f6fdd" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="27.1s" repeatCount="indefinite" calcMode="linear" keyPoints="0;0;1;1" keyTimes="0;0.4613;0.4905;1" path="M394 135 L505 135"/><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.4613;0.4668;0.485;0.4905;1" dur="27.1s" repeatCount="indefinite"/><circle r="7" fill="#2e9b5f" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="27.1s" repeatCount="indefinite" calcMode="linear" keyPoints="0;0;1;1" keyTimes="0;0.572;0.6012;1" path="M505 135 L616 135"/><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.572;0.5775;0.5957;0.6012;1" dur="27.1s" repeatCount="indefinite"/><circle r="7" fill="#2e9b5f" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="27.1s" repeatCount="indefinite" calcMode="linear" keyPoints="0;0;1;1" keyTimes="0;0.6827;0.7119;1" path="M616 135 L727 135"/><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.6827;0.6882;0.7064;0.7119;1" dur="27.1s" repeatCount="indefinite"/><circle r="7" fill="#2e9b5f" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="27.1s" repeatCount="indefinite" calcMode="linear" keyPoints="0;0;1;1" keyTimes="0;0.7934;0.8226;1" path="M727 135 L838 135"/><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.7934;0.7989;0.8171;0.8226;1" dur="27.1s" repeatCount="indefinite"/><circle r="7" fill="#2e9b5f" stroke="#ffffff" stroke-width="2"/></g>
</svg>

**Answer:**

- **Core idea:** every RAG app is the same pipeline. LlamaIndex names
  each stage, so you can swap one without touching the others.
- **Stages, in order:**

| Stage | What happens | LlamaIndex term |
| --- | --- | --- |
| Load | Read raw files or records into objects | `Document` (via a reader) |
| Parse | Split documents into small pieces | `Node` (via a node parser) |
| Embed | Turn each node's text into a vector | embedding model |
| Index | Organize nodes for fast lookup | index (for example `VectorStoreIndex`) |
| Store | Keep nodes, vectors and metadata | document store, vector store |
| Retrieve | Find the nodes most relevant to a question | retriever |
| Postprocess | Filter or rerank the retrieved nodes | node postprocessor |
| Synthesize | Have the LLM write the answer from the nodes | response synthesizer |

- A `Document` is a container for one source (a PDF, a web page) plus its
  metadata.
- A `Node` is a chunk of a document. It remembers which document it came
  from and its neighbours.
- A **transformation** is any step that takes nodes in and returns nodes
  out (splitting, title extraction, embedding).
- Embeddings, vectors and similarity search are explained in
  [Embeddings & Semantic Search](embeddings-semantic-search.md).

## 4. "How do you configure the LLM and embedding model?"

```python
from llama_index.core import Settings
from llama_index.llms.openai import OpenAI
from llama_index.embeddings.huggingface import HuggingFaceEmbedding

Settings.llm = OpenAI(model="<model-id>")  # placeholder; use a current model id
Settings.embed_model = HuggingFaceEmbedding(model_name="BAAI/bge-small-en-v1.5")
```

**Answer:**

- `Settings` is a global configuration object from `llama_index.core`.
  Set it once at start-up and every component uses it.
- Main fields: `Settings.llm`, `Settings.embed_model`,
  `Settings.tokenizer`. The docs also list `text_splitter`,
  `transformations`, `callback_manager`, `context_window` and
  `num_output`.
- **Gotcha:** if you set nothing, it defaults to OpenAI models for both
  the LLM and embeddings. The docs' starter example recommends
  `text-embedding-3-small`. You then need an OpenAI API key, and your data
  goes to OpenAI.
- Most components also accept the model directly (for example passing
  `embed_model=` to an index). Use that when two parts of one app need
  different models.
- **Pitfall:** the embed model used at query time must match the one used
  at index time. Changing `Settings.embed_model` after building an index
  means you must re-embed everything.
- For provider-specific model ids and parameters, see
  [LLM APIs & Providers](../apis-and-gateway/llm-apis-and-providers.md).

## 5. "How do you get data in? What is `SimpleDirectoryReader`?"

```python
from llama_index.core import SimpleDirectoryReader

documents = SimpleDirectoryReader("./data").load_data()
```

**Answer:**

- **Core idea:** a reader turns files or records into `Document`
  objects. `SimpleDirectoryReader` is the built-in one for a folder of
  local files.
- It picks a parser by file type, so one call handles a mixed folder.
- Each `Document` carries text plus metadata (such as the file name).
  Metadata travels onto every node, so you can filter on it later.
- For other sources (databases, Slack, Notion, web pages) there are
  reader integrations. Same `load_data()` shape, different package.
- **Limit:** simple text extraction struggles with complex layouts such
  as scanned pages, multi-column PDFs and tables. See §15 for hosted
  parsing options.
- Treat loaded text as untrusted input. A document can contain text that
  tries to instruct the LLM (prompt injection). See
  [LLM Observability & Guardrails](../evaluation-and-operations/llm-observability-and-guardrails.md).

## 6. "How are documents split into nodes, and who controls chunking?"

```python
from llama_index.core.node_parser import SentenceSplitter

nodes = SentenceSplitter(chunk_size=512, chunk_overlap=50).get_nodes_from_documents(documents)
```

**Answer:**

- **Core idea:** a node parser splits `Document` objects into `Node`
  objects. Chunk size and overlap decide what the retriever can find.
- The docs have a whole "Node Parser modules" section. Parsers differ in
  how they cut: by sentence, by token count, by Markdown structure, by
  semantic similarity, and so on.
- Without a choice, the framework uses a default splitter. Do not trust
  the default blindly. Set chunk size on purpose and measure.
- Why chunk size matters, the trade-offs, overlap, and structure-aware
  splitting are taught in
  [RAG Pipelines & Chunking](rag-pipelines-and-chunking.md). This page
  does not repeat them.
- LlamaIndex-specific point: nodes keep links to their source document
  and to neighbouring nodes. Some retrieval patterns use these links, for
  example to pull in surrounding text. See the "Retriever modules" guide.

## 7. "Re-running ingestion is slow and creates duplicates. What does `IngestionPipeline` do?"

<svg viewBox="0 0 900 380" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Live view of a LlamaIndex ingestion pipeline with a docstore: each incoming document's id and content hash are compared, unchanged documents are skipped, and new or changed ones are split, embedded and upserted" style="width:100%;max-width:900px;height:auto;display:block;margin:0 auto;font-family:sans-serif">
<path d="M150 195 L210 195" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M400 175 L480 80" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M400 215 L480 270" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M690 270 L740 270" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<rect x="10" y="150" width="140" height="90" rx="8" fill="#f0f0f0" stroke="#999"/>
<text x="80" y="190.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Source files</text>
<text x="80" y="207.5" text-anchor="middle" font-size="11" fill="#1a1a1a">3 documents arrive</text>
<rect x="210" y="150" width="190" height="90" rx="8" fill="#e8f0fe" stroke="#4a6fa5"/>
<text x="305" y="182" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Docstore</text>
<text x="305" y="199" text-anchor="middle" font-size="11" fill="#1a1a1a">doc id + content hash</text>
<text x="305" y="216" text-anchor="middle" font-size="11" fill="#1a1a1a">from the last run</text>
<rect x="480" y="40" width="210" height="80" rx="8" fill="#e6f4ea" stroke="#3f8f5a"/>
<text x="585" y="75.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Unchanged: skip</text>
<text x="585" y="92.5" text-anchor="middle" font-size="11" fill="#1a1a1a">no embedding cost</text>
<rect x="480" y="230" width="210" height="80" rx="8" fill="#fff4e0" stroke="#b9822f"/>
<text x="585" y="265.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">New or changed</text>
<text x="585" y="282.5" text-anchor="middle" font-size="11" fill="#1a1a1a">re-process this one</text>
<rect x="740" y="230" width="150" height="80" rx="8" fill="#e8f0fe" stroke="#4a6fa5"/>
<text x="815" y="265.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Split, embed, upsert</text>
<text x="815" y="282.5" text-anchor="middle" font-size="11" fill="#1a1a1a">cached steps are reused</text>
<rect x="207" y="147" width="196" height="96" rx="10" fill="none" stroke="#f5a623" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0;1;1;0;0" keyTimes="0;0.0541;0.0634;0.0961;0.1055;0.1636;0.1729;0.285;0.2944;1" dur="21.4s" repeatCount="indefinite"/></rect>
<rect x="477" y="37" width="216" height="86" rx="10" fill="none" stroke="#f5a623" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.3773;0.3866;0.4194;0.4287;1" dur="21.4s" repeatCount="indefinite"/></rect>
<rect x="477" y="227" width="216" height="86" rx="10" fill="none" stroke="#f5a623" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.4994;0.5087;0.5414;0.5508;1" dur="21.4s" repeatCount="indefinite"/></rect>
<rect x="737" y="227" width="156" height="86" rx="10" fill="none" stroke="#f5a623" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.6137;0.6231;0.6558;0.6651;1" dur="21.4s" repeatCount="indefinite"/></rect>
<text x="450" y="355" text-anchor="middle" font-size="12" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.0234;0.0327;0.1542;0.1636;1" dur="21.4s" repeatCount="indefinite"/>1. The pipeline runs over the source files again, for example after a nightly sync</text>
<text x="450" y="355" text-anchor="middle" font-size="12" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.1636;0.1729;0.2944;0.3037;1" dur="21.4s" repeatCount="indefinite"/>2. Each document's id and content hash are compared with the docstore</text>
<text x="450" y="355" text-anchor="middle" font-size="12" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.3037;0.3131;0.4346;0.4439;1" dur="21.4s" repeatCount="indefinite"/>3. Same id, same hash: the document is skipped. Nothing is re-embedded, so it costs nothing</text>
<text x="450" y="355" text-anchor="middle" font-size="12" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.4439;0.4533;0.5748;0.5841;1" dur="21.4s" repeatCount="indefinite"/>4. Same id, new hash: the document changed, so it goes through the transformations</text>
<text x="450" y="355" text-anchor="middle" font-size="12" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.5841;0.5935;0.715;0.7243;1" dur="21.4s" repeatCount="indefinite"/>5. The new nodes are upserted into the vector store, replacing the old version of that document</text>
<text x="450" y="355" text-anchor="middle" font-size="12" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.7243;0.7336;0.8645;0.8738;1" dur="21.4s" repeatCount="indefinite"/>The IngestionCache can also reuse the output of unchanged transformation steps</text>
<g opacity="0"><animateMotion dur="21.4s" repeatCount="indefinite" calcMode="linear" keyPoints="0;0;1;1" keyTimes="0;0.0234;0.0634;1" path="M150 195 L210 195"/><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.0234;0.0304;0.0564;0.0634;1" dur="21.4s" repeatCount="indefinite"/><circle r="7" fill="#2f6fdd" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke">3 docs</text></g>
<g opacity="0"><animateMotion dur="21.4s" repeatCount="indefinite" calcMode="linear" keyPoints="0;0;1;1" keyTimes="0;0.3037;0.3866;1" path="M400 175 L480 80"/><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.3037;0.3107;0.3796;0.3866;1" dur="21.4s" repeatCount="indefinite"/><circle r="7" fill="#2e9b5f" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke">same hash</text></g>
<g opacity="0"><animateMotion dur="21.4s" repeatCount="indefinite" calcMode="linear" keyPoints="0;0;1;1" keyTimes="0;0.4439;0.5087;1" path="M400 215 L480 270"/><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.4439;0.4509;0.5017;0.5087;1" dur="21.4s" repeatCount="indefinite"/><circle r="7" fill="#e08a1e" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke">new hash</text></g>
<g opacity="0"><animateMotion dur="21.4s" repeatCount="indefinite" calcMode="linear" keyPoints="0;0;1;1" keyTimes="0;0.5841;0.6231;1" path="M690 270 L740 270"/><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.5841;0.5911;0.616;0.6231;1" dur="21.4s" repeatCount="indefinite"/><circle r="7" fill="#17a2b8" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke">upsert</text></g>
</svg>

```python
from llama_index.core import Settings
from llama_index.core.ingestion import IngestionPipeline
from llama_index.core.extractors import TitleExtractor
from llama_index.core.node_parser import SentenceSplitter

pipeline = IngestionPipeline(
    transformations=[
        SentenceSplitter(chunk_size=512, chunk_overlap=50),
        TitleExtractor(),
        Settings.embed_model,   # embedding is also just a transformation
    ],
)
nodes = pipeline.run(documents=documents, num_workers=4)
```

**Answer:**

- **Core idea:** `IngestionPipeline` runs a list of transformations over
  your documents. It caches results and skips unchanged documents, so
  re-runs are cheap.
- Transformations run in order. Typical list: a splitter, a metadata
  extractor such as `TitleExtractor`, then an embedding model.
- `num_workers` runs the work in parallel processes.
- **Cache:** an `IngestionCache` remembers the output of each
  transformation for a given input. A repeat run reuses it, and you avoid
  paying again for embedding calls or LLM-based extractors. The docs list
  Redis, MongoDB and Firestore as remote cache backends.
- **Dedupe:** attach a document store and the pipeline tracks each
  document's id and content hash.
    - Unchanged document: skipped.
    - Changed document: processed again, and upserted when a vector store
      is attached.
- **Why it matters:** cost and freshness. Embedding is the slowest and
  most expensive step. Re-embedding the whole corpus every night is
  wasteful. See also the freshness section in
  [Vector Databases & Retrieval Quality](vector-databases-and-retrieval-quality.md).
- Stable document ids are your job. If ids change on each run, dedupe
  cannot work.

## 8. "How do you build and persist a `VectorStoreIndex`?"

```python
from llama_index.core import (
    SimpleDirectoryReader, VectorStoreIndex, StorageContext, load_index_from_storage,
)

# Starter (shape from the README)
documents = SimpleDirectoryReader("./data").load_data()
index = VectorStoreIndex.from_documents(documents)
query_engine = index.as_query_engine()
print(query_engine.query("What does the refund policy say?"))

# Persist to disk
index.storage_context.persist()                       # writes to ./storage

# Reload later, without re-embedding
storage_context = StorageContext.from_defaults(persist_dir="./storage")
index = load_index_from_storage(storage_context)
```

**Answer:**

- **Core idea:** a `VectorStoreIndex` embeds your nodes and stores the
  vectors. A query is embedded, and the nearest nodes are returned.
- `from_documents` runs the whole pipeline in one call: split, embed,
  store. Good for a first demo.
- **Persistence:** by default the index lives in memory. Without
  `persist()`, you re-embed on every start and pay for it again.
- `persist()` writes to `./storage` by default. `persist_dir` in
  `StorageContext.from_defaults` tells it where to read.
- The storage context bundles the stores the docs list: document store,
  index store, key-value store, and a vector store (plus chat stores for
  conversations).
- **Local files are for prototypes.** For many users, concurrent writes,
  or large data, use an external vector database (§9).
- Load the index with the same embedding model it was built with.

## 9. "How do you plug in an external vector store such as Pinecone or Weaviate?"

```python
# Pattern only. Replace <name> with the integration; check its docs page for exact names.
# pip install llama-index-vector-stores-<name>
from llama_index.core import VectorStoreIndex, StorageContext

vector_store = ...  # built from the integration's class and your client or config
storage_context = StorageContext.from_defaults(vector_store=vector_store)
index = VectorStoreIndex.from_documents(documents, storage_context=storage_context)
```

**Answer:**

- **Core idea:** you hand `StorageContext` a different vector store. The
  rest of your code stays the same.
- The vector store lives in its own integration package. The naming
  pattern is `llama-index-vector-stores-<name>`.
- Pinecone and Weaviate both have integration pages in the docs. Exact
  package and class names change, so read the page for your version
  rather than copying from memory.
- **What you gain:** a managed or shared database, many readers and
  writers, scaling, filtering, and no re-embedding on restart.
- **What you give up:** a network hop, a bill, and a second system to
  operate. LlamaIndex hides the client calls, not the operational work.
- What each database is good at, and how to run Pinecone and Weaviate, is
  in [Pinecone & Weaviate in Practice](pinecone-and-weaviate-in-practice.md).
  How to choose one is in
  [Vector Databases & Retrieval Quality](vector-databases-and-retrieval-quality.md).
- **Pitfall:** with an external store, the index object is thin. Your
  data is in the database, so deleting the local folder changes nothing.
  Plan deletion and updates in the database itself.

## 10. "What is the difference between a query engine, a retriever, and a chat engine?"

```python
retriever = index.as_retriever(similarity_top_k=5)   # only retrieval
nodes = retriever.retrieve("What is the refund window?")

query_engine = index.as_query_engine()               # retrieve + synthesize
chat_engine = index.as_chat_engine()                 # query engine + memory
```

**Answer:**

- **Core idea:** the three are layers. A retriever finds nodes. A query
  engine adds an answer. A chat engine adds conversation memory.
- **Retriever:** takes a question, returns nodes with scores. No LLM
  answer. Use it when you want the sources only, or when you feed another
  system.
- **Query engine:** retriever plus postprocessing plus response
  synthesis. One question in, one written answer out. No memory between
  calls.
- **Chat engine:** a multi-turn wrapper. It keeps the history and
  usually rewrites a follow-up ("what about for EU users?") into a
  standalone question before retrieving.
- The docs have separate "Retriever modules", "Node Postprocessor
  modules" and "Response Synthesis modules" guides. Read them for the
  full list of options. This page does not list class names it has not
  confirmed.
- **Postprocessors:** act on the retrieved nodes before the LLM sees
  them. Typical jobs: drop low-scoring nodes, filter by metadata, rerank
  with a stronger model. Why reranking helps is in
  [Vector Databases & Retrieval Quality](vector-databases-and-retrieval-quality.md).
- Start with a retriever alone when debugging. Most bad answers come from
  bad retrieval, and a retriever lets you see that directly.

## 11. "How does the answer get written? What are response synthesis modes?"

```python
from llama_index.core import get_response_synthesizer

synthesizer = get_response_synthesizer(response_mode="tree_summarize")
```

**Answer:**

- **Core idea:** retrieved nodes may not fit in one prompt. A response
  mode decides how the LLM reads them and builds the final answer.
- **`refine`:** go through the nodes one by one. Answer from the first,
  then ask the LLM to improve that answer with each next node. More LLM
  calls, more detail kept, slower.
- **`tree_summarize`:** summarize groups of nodes, then summarize the
  summaries upward until one answer remains. Good for broad "summarize
  this" questions.
- A `compact` mode is widely known as the default, packing as many nodes
  as fit into each prompt before calling the LLM. Treat that as general
  knowledge and confirm it in the Response Synthesis module guide.
- **Trade-off:** more calls mean more cost and latency. Fewer calls mean
  a risk that something is cut or lost in the middle of a long prompt.
- The mode does not fix poor retrieval. If the right node was not
  retrieved, no mode can recover it.
- Grounding the answer in the sources and refusing when they are
  missing is a prompt and evaluation problem. See
  [Why LLMs Hallucinate](../fundamentals/why-llms-hallucinate.md).

## 12. "A question needs more than one data source, or is really several questions. How does LlamaIndex handle it?"

<svg viewBox="0 0 900 400" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Live view of query routing in LlamaIndex: a question goes to a router that picks the best query engine, the chosen engine retrieves from its own data, and the synthesizer returns the answer" style="width:100%;max-width:900px;height:auto;display:block;margin:0 auto;font-family:sans-serif">
<path d="M360 195 L470 75" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M670 75 L740 195" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M360 195 L470 195" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M670 195 L740 195" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M360 195 L470 315" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M670 315 L740 195" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M130 195 L200 195" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M130 195 L200 195" fill="none" stroke="#2f6fdd" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M360 195 L470 75" fill="none" stroke="#2e9b5f" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M360 195 L470 195" fill="none" stroke="#7a7a7a" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M670 75 L740 195" fill="none" stroke="#e08a1e" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<rect x="10" y="160" width="120" height="70" rx="8" fill="#f0f0f0" stroke="#999"/>
<text x="70" y="190.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Question</text>
<text x="70" y="207.5" text-anchor="middle" font-size="11" fill="#1a1a1a">what is our refund policy?</text>
<rect x="200" y="150" width="160" height="90" rx="8" fill="#f3e8fa" stroke="#8e44ad"/>
<text x="280" y="182" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Router</text>
<text x="280" y="199" text-anchor="middle" font-size="11" fill="#1a1a1a">LLM picks a tool</text>
<text x="280" y="216" text-anchor="middle" font-size="11" fill="#1a1a1a">from the descriptions</text>
<rect x="470" y="30" width="200" height="90" rx="8" fill="#e6f4ea" stroke="#3f8f5a"/>
<text x="570" y="70.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Policy docs</text>
<text x="570" y="87.5" text-anchor="middle" font-size="11" fill="#1a1a1a">vector index</text>
<rect x="470" y="150" width="200" height="90" rx="8" fill="#e6f4ea" stroke="#3f8f5a"/>
<text x="570" y="190.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Sales database</text>
<text x="570" y="207.5" text-anchor="middle" font-size="11" fill="#1a1a1a">text-to-SQL engine</text>
<rect x="470" y="270" width="200" height="90" rx="8" fill="#e6f4ea" stroke="#3f8f5a"/>
<text x="570" y="310.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Product wiki</text>
<text x="570" y="327.5" text-anchor="middle" font-size="11" fill="#1a1a1a">summary index</text>
<rect x="740" y="160" width="150" height="70" rx="8" fill="#fff4e0" stroke="#b9822f"/>
<text x="815" y="190.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Answer</text>
<text x="815" y="207.5" text-anchor="middle" font-size="11" fill="#1a1a1a">with sources</text>
<text x="450" y="385" text-anchor="middle" font-size="12" font-weight="bold" fill="#555">Router engines choose among tools by their descriptions. Sub-question engines instead split one question into several.</text>
<rect x="197" y="147" width="166" height="96" rx="10" fill="none" stroke="#2f6fdd" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0;1;1;0;0" keyTimes="0;0.4286;0.625;0.8036;1;1;1;1;1;1" dur="1.0182s" repeatCount="indefinite"/></rect>
<rect x="467" y="27" width="206" height="96" rx="10" fill="none" stroke="#2e9b5f" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0;1;1;0;0" keyTimes="0;0.3333;0.4722;0.8611;1;1;1;1;1;1" dur="1.4399s" repeatCount="indefinite"/></rect>
<rect x="737" y="157" width="156" height="76" rx="10" fill="none" stroke="#e08a1e" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0;1;1;0;0" keyTimes="0;0.5966;0.7469;0.8498;1;1;1;1;1;1" dur="1.3315s" repeatCount="indefinite"/></rect>
<g opacity="0"><animateMotion dur="2.0364s" begin="-0s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.3125;1" path="M130 195 L200 195"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.025;0.2875;0.3125;1" dur="2.0364s" begin="-0s" repeatCount="indefinite"/><circle r="7" fill="#2f6fdd" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0491;0.2634;0.3125;1" dur="2.0364s" repeatCount="indefinite"/>question</text></g>
<g opacity="0"><animateMotion dur="2.0364s" begin="-1.0182s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.3125;1" path="M130 195 L200 195"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.025;0.2875;0.3125;1" dur="2.0364s" begin="-1.0182s" repeatCount="indefinite"/><circle r="7" fill="#2f6fdd" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="2.8799s" begin="-0.8s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.5139;1" path="M360 195 L470 75"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0411;0.4728;0.5139;1" dur="2.8799s" begin="-0.8s" repeatCount="indefinite"/><circle r="7" fill="#2e9b5f" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0.8s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0347;0.4791;0.5139;1" dur="2.8799s" repeatCount="indefinite"/>chosen</text></g>
<g opacity="0"><animateMotion dur="2.8799s" begin="-2.2399s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.5139;1" path="M360 195 L470 75"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0411;0.4728;0.5139;1" dur="2.8799s" begin="-2.2399s" repeatCount="indefinite"/><circle r="7" fill="#2e9b5f" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="4s" begin="-1.2s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.25;1" path="M360 195 L470 195"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.02;0.23;0.25;1" dur="4s" begin="-1.2s" repeatCount="indefinite"/><circle r="7" fill="#7a7a7a" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-1.2s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.025;0.225;0.25;1" dur="4s" repeatCount="indefinite"/>not chosen</text></g>
<g opacity="0"><animateMotion dur="2.6629s" begin="-1.6s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.4743;1" path="M670 75 L740 195"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0379;0.4363;0.4743;1" dur="2.6629s" begin="-1.6s" repeatCount="indefinite"/><circle r="7" fill="#e08a1e" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-1.6s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0376;0.4367;0.4743;1" dur="2.6629s" repeatCount="indefinite"/>context</text></g>
<g opacity="0"><animateMotion dur="2.6629s" begin="-2.9315s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.4743;1" path="M670 75 L740 195"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0379;0.4363;0.4743;1" dur="2.6629s" begin="-2.9315s" repeatCount="indefinite"/><circle r="7" fill="#e08a1e" stroke="#ffffff" stroke-width="2"/></g>
</svg>

**Answer:**

- **Core idea:** put a decision step in front of retrieval. The docs
  cover this under "Router" and in the query-engine guides. Names below
  are concepts, not confirmed class names.
- **Router:** an LLM looks at the question and a short description of each
  available query engine, then picks one (or several).
    - Example: "What was Q3 revenue?" goes to a SQL engine. "What does
      the policy say about leave?" goes to the document index.
    - It is as good as your descriptions. Vague descriptions give wrong
      routing.
- **Sub-question decomposition:** the LLM splits a complex question into
  smaller ones, sends each to the right source, and combines the answers.
    - Example: "Compare the 2025 and 2026 refund policies" becomes one
      question per year.
- **Cost:** each extra LLM decision adds latency and a place to fail.
  Use these only when a single retriever measurably fails.
- Both are small versions of agentic behaviour. When the number of
  branches grows, move to an agent (§13).

## 13. "How do agents and workflows work in LlamaIndex?"

```python
from llama_index.core.agent.workflow import FunctionAgent

def get_order_status(order_id: str) -> str:
    """Return the status of an order."""
    return "shipped"

agent = FunctionAgent(
    tools=[get_order_status],      # plain Python functions
    llm=Settings.llm,
    system_prompt="You answer questions about customer orders.",
)
response = await agent.run(user_msg="Where is order 1234?")
```

**Answer:**

- **Core idea:** an agent is an LLM in a loop. It decides which tool to
  call, reads the result, and repeats until it can answer. General
  concepts are in
  [Agentic AI Fundamentals](../agents/agentic-ai-fundamentals.md).
- **Tools** are plain Python functions passed in `tools=[...]`. The
  function name, type hints and docstring tell the LLM what the tool
  does. See
  [Tool Calling & Structured Outputs](../prompting-and-context/tool-calling-and-structured-outputs.md).
- A query engine can also be wrapped as a tool, so an agent can search
  your documents as one of its steps.
- **Agent types in the docs:**
    - `FunctionAgent`: uses the model's native tool-calling. The usual
      first choice.
    - `ReActAgent`: prompts the model to write out reasoning and action
      steps as text. Useful with models that lack native tool-calling.
    - `CodeActAgent`: the model writes code as its action. Higher power,
      so higher risk. Sandbox it.
- **`AgentWorkflow`:** manages several agents that can hand work to each
  other. See
  [Multi-Agent Systems](../agents/multi-agent-systems.md).
- Run an agent with `await workflow.run(user_msg=...)`. It is async, so
  call it from an async context.
- **Event-driven `Workflow`s:** the lower-level building block. You write
  steps. A step runs when a certain event arrives and emits another
  event. A start event begins the run, and a stop event ends it, with a
  shared context for state. This page describes the idea only. For exact
  class and decorator names, read the Workflows guide.
    - Why events: branches, loops and retries are explicit, rather than
      hidden inside a prompt.
- Agents are non-deterministic and costly. If a fixed pipeline solves the
  task, use the pipeline.

## 14. "How do you know the RAG system is any good? How does LlamaIndex help evaluate?"

**Answer:**

- **Core idea:** evaluate retrieval and the final answer separately.
  A good answer from bad retrieval is luck.
- The docs have an "Evaluating" section with two groups:
    - **Response evaluation:** judge the written answer, usually with an
      LLM as the judge.
        - Faithfulness: is the answer supported by the retrieved text, or
          made up?
        - Relevancy: does the answer (and the retrieved text) address the
          question?
    - **Retrieval evaluation:** compare retrieved nodes with known-correct
      ones from a labelled dataset.
        - Hit rate: how often the right node appears in the top k.
        - MRR (Mean Reciprocal Rank): rewards putting the right node
          higher. Rank 1 scores 1, rank 2 scores 0.5, and so on, averaged
          over questions.
- Exact evaluator class names are in the Evaluating guide. They are not
  repeated here, as they change between versions.
- **You need a dataset.** Write real questions with the expected source
  chunk. LLMs can draft questions from your documents, but a human must
  review them.
- Change one thing at a time (chunk size, embedding model, top-k,
  reranker) and re-run the same set.
- Judge LLMs have biases and make mistakes. Spot-check by hand. The
  methods and traps are in
  [Evaluating LLM Output](../evaluation-and-operations/evaluating-llm-output.md).
- For tracing each step in production, the docs have an "Observability"
  section (callbacks and instrumentation). See also
  [LLM Observability & Guardrails](../evaluation-and-operations/llm-observability-and-guardrails.md).

## 15. "My PDFs are scans and full of tables. What are LlamaParse and LlamaExtract?"

**Answer:**

- **Core idea:** these are hosted, commercial services from the same
  company. They are not part of the open-source library.
- **LlamaParse:** a document-parsing platform. It reads messy files
  (the README mentions 130+ formats) and returns clean text. The company
  calls this "agentic OCR" (Optical Character Recognition).
- **LlamaExtract:** pulls structured fields out of documents (for
  example invoice number, date, total) into a schema you define.
- Both need a LlamaCloud API key from `cloud.llamaindex.ai`.
- **LiteParse:** a free text parser in the `run-llama/liteparse` GitHub
  repository, for simple cases.
- **Company direction:** the README says the company's primary focus has
  shifted toward LlamaParse. The open-source framework remains. For a
  long-lived project, that is a reason to keep your own code thin around
  LlamaIndex, and to check the repository's release activity yourself.
- **Hosted trade-offs:** your documents leave your network, there is a
  per-page cost, and you depend on a vendor. Legal, health and financial
  data may rule it out. Check the vendor's terms and your compliance
  rules first.
- Parsing quality sets the ceiling for everything after it. Garbled
  tables in means wrong answers out, however good the retriever is.

## 16. "LlamaIndex or LangChain?"

**Answer:**

- **Core idea:** they overlap a lot, and the choice is less important
  than the design of your pipeline. Prototype what you need in each if
  unsure.
- The official docs do not compare the two. The framing below is this
  page's own, a rough guide, not a fact from either project.
- **LlamaIndex tends to start from the data:** loading, parsing,
  indexing, retrieval, response synthesis. It has many readers and
  retrieval options built in.
- **LangChain and LangGraph tend to start from orchestration:** chains,
  tools, agents and state graphs. Retrieval is one component among many.
  See [LangChain Agents](../agents/langchain-agents.md) and
  [LangChain Ecosystem](../agents/langchain-ecosystem.md).
- **In practice:** both have retrievers, agents, workflows and
  integrations. Many teams use one and borrow a piece of the other.
- **Pick by the hard part of your project:**
    - Many messy data sources and retrieval tuning: look at LlamaIndex
      first.
    - Complex multi-step agent control flow and state: look at LangGraph
      first.
- Both are young and change fast. Isolate framework calls behind your own
  small interface, so you can swap or drop them.

## 17. "When should you not use a framework like LlamaIndex?"

```python
# A plain RAG core without a framework (sketch)
vec = embed_client.embed(question)                 # your embedding SDK
hits = vector_db.query(vector=vec, top_k=5)        # your vector DB client
context = "\n\n".join(h.text for h in hits)
answer = llm_client.generate(prompt.format(context=context, question=question))
```

**Answer:**

- **Core idea:** basic RAG is about 20 lines. A framework earns its place
  only when it saves more work than it adds.
- **Skip it when:**
    - One data source, one vector database, one simple flow. A provider
      SDK and a database client are enough.
    - You need full control of the prompt, retries, logging and errors.
      Framework layers can hide them.
    - The team is small and does not want to track a fast-moving,
      pre-1.0 library and its 300+ integrations.
    - Debugging matters more than speed of development. Stack traces
      through several abstraction layers are hard to read.
- **Use it when:**
    - Many data source types, and you want ready-made readers.
    - You want built-in ingestion caching, dedupe, evaluation helpers,
      and many retriever patterns without writing them.
    - You are experimenting and swapping parts often.
- **Middle path:** use the framework for one hard part (for example,
  ingestion) and plain code for the rest.
- Pitfall: a framework can make a bad design look finished. Evaluate
  retrieval quality (§14) before and after adopting one.
- Client patterns for plain SDK code are in
  [Production LLM Clients](../apis-and-gateway/production-llm-clients.md).

## 18. Interview Questions You're Likely to Get Asked

**Basics**

- "What is LlamaIndex and how does it differ from calling an LLM API
  directly?" — expects the data and retrieval-first framing, the
  pipeline of load, parse, embed, index, retrieve, synthesize, and why an
  LLM needs your data in the prompt, § 1, § 3.
- "What is the difference between a Document and a Node?" — expects a
  source with metadata versus a chunk that links to its source and
  neighbours, § 3, § 6.
- "What happens if you do not set `Settings`?" — expects the OpenAI
  default for both LLM and embeddings, plus the key and privacy
  consequences, § 4.

**Indexing and storage**

- "How do you avoid re-embedding everything on each run?" — expects
  `persist()` and reload, `IngestionPipeline` caching, and document id
  plus content-hash dedupe, § 7, § 8.
- "Why must the embedding model match between indexing and querying?" —
  expects vectors from different models live in different spaces, so
  similarity scores become meaningless, § 4, and
  [Embeddings & Semantic Search](embeddings-semantic-search.md).
- "When do you move from local persistence to Pinecone or Weaviate?" —
  expects concurrency, scale, filtering and shared access, versus cost
  and ops, § 9.
- "How do you update or delete one document in the index?" — expects
  stable ids, the docstore and hash comparison, and upsert into the
  vector store, § 7.

**Retrieval and answers**

- "Retriever versus query engine versus chat engine?" — expects the
  three layers, § 10.
- "The answers are wrong. How do you debug?" — expects checking the
  retriever output first, then the chunking, then the synthesis mode,
  then the prompt, with a labelled set and hit rate and MRR, § 10, § 14.
- "What are `refine` and `tree_summarize`?" — expects the sequential
  improve-as-you-go approach versus hierarchical summarizing, with the
  cost and latency trade-off, § 11.
- "How would you handle a question that spans several documents or
  sources?" — expects a router and sub-question decomposition, with the
  cost warning, § 12.

**Agents and evaluation**

- "What is the difference between `FunctionAgent` and `ReActAgent`?" —
  expects native tool-calling versus text-based reasoning and actions,
  § 13.
- "What are Workflows and why use events?" — expects steps triggered by
  events with explicit branching and loops, at concept level, § 13, and
  [Agentic AI Fundamentals](../agents/agentic-ai-fundamentals.md).
- "How do you measure faithfulness and retrieval quality?" — expects
  response evaluation versus retrieval evaluation, an LLM judge with its
  caveats, hit rate and MRR, § 14, and
  [Evaluating LLM Output](../evaluation-and-operations/evaluating-llm-output.md).

**Judgment**

- "LlamaIndex or LangChain for this project?" — expects the hedged
  data-first versus orchestration-first framing, the overlap, and
  choosing by the hard part, § 16,
  [LangChain Agents](../agents/langchain-agents.md).
- "Would you use a framework at all?" — expects the plain-SDK baseline,
  the cost of abstraction, and the criteria for adopting one, § 17.
- "Is it safe to send contracts to LlamaParse?" — expects data-leaving-
  the-network risk, vendor terms and compliance, and a local alternative,
  § 15.
- "How do you keep your code from being locked into the framework?" —
  expects a thin interface around retrieval, pinned versions, and the
  fact that the library is pre-1.0, § 2, § 16.

## Code Samples

No dedicated code samples for this page. The snippets are inline. They
are shaped like the official README and docs, so check class and package
names against the docs for your pinned version before running them.
