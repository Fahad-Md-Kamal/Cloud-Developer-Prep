---
title: "Adapting LLMs to a Domain: Fine-Tuning and Optimization in Practice"
---

# Adapting LLMs to a Domain: Fine-Tuning and Optimization in Practice

Adapting a model to a domain (law, medicine, finance, your own
product) is mostly **not** a training problem. It is a decision
problem, a data problem and an evaluation problem. The training run
is the short, cheap part in the middle.

- This page is the practical playbook: what to try first, how to
  measure, how to build data, which method to pick, a working recipe,
  and what to do after training.
- It does not re-teach what pretraining, LoRA (Low-Rank Adaptation)
  or RLHF (Reinforcement Learning from Human Feedback) are. That is in
  [Fine-Tuning & the Model Training Lifecycle](../fundamentals/fine-tuning-and-training-lifecycle.md).
  Read it first if those terms are new.

!!! note "Version"

    Library versions checked on 2026-12-17: `peft` 0.22.0,
    `trl` 1.20.0, `transformers` 5.27.1 (all need Python 3.11 or
    newer). Hosted fine-tuning offers change often and some were
    withdrawn recently. See [§6](#6-which-hosted-fine-tuning-services-exist-and-what-should-i-verify). Numbers in the worked
    example are illustrative, not measured.

## 1. "I want the model to know my domain. Do I fine-tune?"

<svg viewBox="0 0 900 400" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Live view of the domain adaptation ladder: start with a better prompt, add retrieval, add tools and structured output, then fine-tune, and only last consider continued pretraining, climbing only when the cheaper step measurably fails" style="width:100%;max-width:900px;height:auto;display:block;margin:0 auto;font-family:sans-serif">
<path d="M175 190 L188 178" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M353 178 L366 166" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M531 166 L544 154" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M709 154 L722 142" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<rect x="10" y="140" width="165" height="100" rx="8" fill="#f0f0f0" stroke="#999"/>
<text x="92.5" y="177" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">1. Better prompt</text>
<text x="92.5" y="194" text-anchor="middle" font-size="11" fill="#1a1a1a">instructions, examples,</text>
<text x="92.5" y="211" text-anchor="middle" font-size="11" fill="#1a1a1a">format</text>
<rect x="188" y="128" width="165" height="112" rx="8" fill="#e8f0fe" stroke="#4a6fa5"/>
<text x="270.5" y="171" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">2. RAG</text>
<text x="270.5" y="188" text-anchor="middle" font-size="11" fill="#1a1a1a">missing or fresh</text>
<text x="270.5" y="205" text-anchor="middle" font-size="11" fill="#1a1a1a">knowledge</text>
<rect x="366" y="116" width="165" height="124" rx="8" fill="#e6f4ea" stroke="#3f8f5a"/>
<text x="448.5" y="165" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">3. Tools</text>
<text x="448.5" y="182" text-anchor="middle" font-size="11" fill="#1a1a1a">actions, exact data,</text>
<text x="448.5" y="199" text-anchor="middle" font-size="11" fill="#1a1a1a">structured output</text>
<rect x="544" y="104" width="165" height="136" rx="8" fill="#fff4e0" stroke="#b9822f"/>
<text x="626.5" y="159" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">4. Fine-tune</text>
<text x="626.5" y="176" text-anchor="middle" font-size="11" fill="#1a1a1a">behavior, style, format,</text>
<text x="626.5" y="193" text-anchor="middle" font-size="11" fill="#1a1a1a">latency, cost</text>
<rect x="722" y="92" width="165" height="148" rx="8" fill="#fdecea" stroke="#d9534f"/>
<text x="804.5" y="153" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">5. Continued pretraining</text>
<text x="804.5" y="170" text-anchor="middle" font-size="11" fill="#1a1a1a">deep new domain</text>
<text x="804.5" y="187" text-anchor="middle" font-size="11" fill="#1a1a1a">language</text>
<text x="450" y="290" text-anchor="middle" font-size="13" font-weight="bold" fill="#555">effort, cost and risk grow  -&gt;</text>
<rect x="7" y="137" width="171" height="106" rx="10" fill="none" stroke="#f5a623" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.0187;0.028;0.1308;0.1402;1" dur="21.4s" repeatCount="indefinite"/></rect>
<rect x="185" y="125" width="171" height="118" rx="10" fill="none" stroke="#f5a623" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.1637;0.1731;0.2058;0.2151;1" dur="21.4s" repeatCount="indefinite"/></rect>
<rect x="363" y="113" width="171" height="130" rx="10" fill="none" stroke="#f5a623" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.3039;0.3132;0.3459;0.3553;1" dur="21.4s" repeatCount="indefinite"/></rect>
<rect x="541" y="101" width="171" height="142" rx="10" fill="none" stroke="#f5a623" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.4441;0.4534;0.4861;0.4955;1" dur="21.4s" repeatCount="indefinite"/></rect>
<rect x="719" y="89" width="171" height="154" rx="10" fill="none" stroke="#f5a623" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.5843;0.5936;0.6263;0.6357;1" dur="21.4s" repeatCount="indefinite"/></rect>
<text x="450" y="375" text-anchor="middle" font-size="12" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.0234;0.0327;0.1542;0.1636;1" dur="21.4s" repeatCount="indefinite"/>Start here: clearer instructions, a few examples, a strict output format. Cheapest, instant to change</text>
<text x="450" y="375" text-anchor="middle" font-size="12" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.1636;0.1729;0.2944;0.3037;1" dur="21.4s" repeatCount="indefinite"/>Missing or changing knowledge belongs in retrieval, not in the weights</text>
<text x="450" y="375" text-anchor="middle" font-size="12" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.3037;0.3131;0.4346;0.4439;1" dur="21.4s" repeatCount="indefinite"/>Need exact lookups or actions? Add tools and structured outputs. Still no training</text>
<text x="450" y="375" text-anchor="middle" font-size="12" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.4439;0.4533;0.5748;0.5841;1" dur="21.4s" repeatCount="indefinite"/>Fine-tune to change behavior: tone, format, a narrow skill, or to make a small model cheaper and faster</text>
<text x="450" y="375" text-anchor="middle" font-size="12" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.5841;0.5935;0.715;0.7243;1" dur="21.4s" repeatCount="indefinite"/>Last resort: continued pretraining on a large domain corpus. Rarely the right first step</text>
<text x="450" y="375" text-anchor="middle" font-size="12" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.7243;0.7336;0.8645;0.8738;1" dur="21.4s" repeatCount="indefinite"/>Climb only when an eval shows the cheaper step fails. Build the eval first</text>
<g opacity="0"><animateMotion dur="21.4s" repeatCount="indefinite" calcMode="linear" keyPoints="0;0;1;1" keyTimes="0;0.1589;0.1731;1" path="M175 190 L188 166"/><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.1589;0.1659;0.166;0.1731;1" dur="21.4s" repeatCount="indefinite"/><circle r="7" fill="#2e9b5f" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke">not enough?</text></g>
<g opacity="0"><animateMotion dur="21.4s" repeatCount="indefinite" calcMode="linear" keyPoints="0;0;1;1" keyTimes="0;0.2991;0.3132;1" path="M353 178 L366 154"/><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.2991;0.3061;0.3062;0.3132;1" dur="21.4s" repeatCount="indefinite"/><circle r="7" fill="#2e9b5f" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke">not enough?</text></g>
<g opacity="0"><animateMotion dur="21.4s" repeatCount="indefinite" calcMode="linear" keyPoints="0;0;1;1" keyTimes="0;0.4393;0.4534;1" path="M531 166 L544 142"/><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.4393;0.4463;0.4464;0.4534;1" dur="21.4s" repeatCount="indefinite"/><circle r="7" fill="#2e9b5f" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke">not enough?</text></g>
<g opacity="0"><animateMotion dur="21.4s" repeatCount="indefinite" calcMode="linear" keyPoints="0;0;1;1" keyTimes="0;0.5794;0.5936;1" path="M709 154 L722 130"/><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.5794;0.5864;0.5866;0.5936;1" dur="21.4s" repeatCount="indefinite"/><circle r="7" fill="#2e9b5f" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke">not enough?</text></g>
</svg>

**Answer:**

- Fine-tuning means continuing to train a model on your own examples
  so its weights change. Everything else (prompting, retrieval) leaves
  the weights alone.
- Core idea: **fine-tuning changes behaviour well and adds knowledge
  badly.** Pick the cheapest tool that fixes the actual failure.
- Climb this ladder one rung at a time. Stop at the first rung that
  passes your eval ([§2](#2-what-do-i-build-before-i-train-anything)).

| Rung | What it is | Fixes | Does not fix |
| --- | --- | --- | --- |
| 1. Better prompt | Clear instructions, a few examples, a defined output format ([Prompt Engineering](../prompting-and-context/prompt-engineering.md)) | Format, tone, simple behaviour | Missing facts, very long rules |
| 2. RAG (Retrieval-Augmented Generation) | Fetch relevant documents at query time and put them in the prompt ([RAG Pipelines](../rag-and-retrieval/rag-pipelines-and-chunking.md)) | Missing, private or changing knowledge; citations | Style, strict formats, latency |
| 3. Tool use | Let the model call code, databases, APIs ([Tool Calling](../prompting-and-context/tool-calling-and-structured-outputs.md)) | Exact facts, maths, live data, actions | Writing style, reasoning quality |
| 4. Fine-tuning (SFT or LoRA) | Train on input/output examples | Consistent format, tone, domain jargon, narrow task skill, shorter prompts (lower cost and latency), smaller model doing a big model's job | Fresh or frequently changing facts |
| 5. Continued pretraining | Keep training on raw domain text | Deep domain vocabulary and style at scale | Anything cheap or fast. It needs lots of text and compute |

- What each rung buys, in one line:
    - **Behaviour, format, style:** rungs 1 and 4.
    - **Knowledge:** rungs 2, 3 (and 5, expensively).
    - **Latency and cost:** rung 4. A tuned small model with a short
      prompt can replace a big model with a long prompt.
- What the research says about knowledge, hedged:
    - A study comparing RAG with fine-tuning (arXiv 2312.05934) found
      RAG consistently beat unsupervised fine-tuning, for knowledge the
      model already had and for new knowledge.
    - The same study found models struggle to learn new facts through
      unsupervised fine-tuning. Showing many paraphrases of a fact helped.
    - That is one study on its own setups. Read it as "RAG is the safer
      default for facts", not "fine-tuning can never teach facts".
- The rungs combine. RAFT (Retrieval-Augmented Fine-Tuning, arXiv
  2403.10131) fine-tunes a model to ignore distractor documents and
  quote the relevant text. The paper reports gains on PubMed,
  HotpotQA and Gorilla.
- A common wrong reason to fine-tune: "so it knows our documents".
  That is a retrieval job. A common right reason: "our extractor
  must return this exact JSON and a small model must be fast enough".

## 2. "What do I build before I train anything?"

**Answer:**

- Build the evaluation first. Without it you cannot tell whether
  tuning helped, hurt, or did nothing. OpenAI's fine-tuning guide says
  to invest in fine-tuning only after setting up evals.
- Start from a one-sentence target, for example: "extract the
  governing-law clause as JSON, with at least X percent field-level
  accuracy, within Y milliseconds". If you cannot write it, you are not
  ready to tune.
- Build three sets, kept apart from training data:

| Set | Purpose | What goes in it |
| --- | --- | --- |
| Domain test set | Did we improve at the real task? | Held-out examples that look like production, reviewed by a domain expert |
| Regression / forgetting set | Did we break anything else? | General tasks the base model did well: plain chat, safety refusals, other formats |
| Golden "hard cases" | Do known failures still fail? | Past bugs, edge cases, adversarial inputs |

- Always run the **base model plus your best prompt** on the same sets.
  That is the number fine-tuning must beat. If it does not clearly beat
  it, do not ship the tuned model.
- Forgetting check: also run the tuned model on out-of-domain tasks.
  This follows from "LoRA Learns Less and Forgets Less" (arXiv
  2405.09673) and is standard practice.
- LLM-as-judge pitfalls (full list in
  [Evaluating LLM Output](../evaluation-and-operations/evaluating-llm-output.md)):
    - Judges favour long answers and their own family's style.
    - A judge scores a tuned model that learned the judge's taste.
      Spot-check against human labels.
    - Where the answer is checkable (JSON fields, exact values, code
      that runs), use programmatic checks, not a judge.
- Do not tune hyperparameters against the domain test set until it is
  memorised. Keep a second final set that you look at once.

## 3. "How do I build the training data?"

**Answer:**

- Core idea: **quality beats quantity.** LIMA (arXiv 2305.11206)
  fine-tuned a 65B model on only 1,000 carefully curated
  prompt/response pairs, with no reinforcement learning, and got strong
  results. Its title is "Less Is More for Alignment".
- Google's Vertex AI docs say the same: high-quality, well-labeled
  data is better than quantity. Training data should match the
  production prompts, in distribution and in format.
- Steps:
    - **Collect:** real production inputs (logs, with consent and
      redaction), existing expert work (past contracts with their
      labels), and expert-written examples for the hard cases.
    - **Curate:** remove duplicates, wrong labels, truncated outputs,
      contradictory answers. Have an expert review a sample. One bad
      pattern repeated 200 times is learned perfectly.
    - **Balance:** include the boring common cases and the rare hard
      ones, in roughly the proportions you want handled well.
    - **Include "no answer" cases:** examples where the right output
      is "not found", or the model learns to always invent something.
- Formats the HF (Hugging Face) TRL (Transformer Reinforcement
  Learning) library accepts:

| Format | Shape | Use |
| --- | --- | --- |
| Standard | `{"text": "..."}` | Plain language modelling |
| Conversational | `{"messages": [{"role": "user", "content": "..."}, {"role": "assistant", "content": "..."}]}` | Chat models. The chat template is applied for you |
| Prompt-completion | `{"prompt": "...", "completion": "..."}` | Single-turn tasks such as extraction |
| Preference | `{"prompt": ..., "chosen": ..., "rejected": ...}` | DPO (Direct Preference Optimization) |

- Splits and leakage:
    - Split **before** any augmentation or paraphrasing, and split by
      document or customer, not by row. Otherwise near-copies of a
      test row sit in training and the score is fake.
    - Deduplicate across train and test (exact and near-duplicate).
    - If the eval set came from the same logs as training, check
      overlap explicitly.
- Synthetic data and distillation:
    - Meaning: use a stronger model to write or label training
      examples for a smaller one. Self-Instruct (arXiv 2212.10560)
      bootstraps from a model's own generations (+33% absolute on
      Super-NaturalInstructions for vanilla GPT-3). Orca (arXiv
      2306.02707) learns from a stronger model's step-by-step
      explanation traces.
    - It is cheap and fast, but it copies the teacher's mistakes.
      Have an expert check a sample, and filter with programmatic checks.
    - **Licence and terms:** many hosted-model terms restrict using
      outputs to train competing models, and some open-weight licences
      have their own rules. Read the provider's terms and the base
      model's licence before you train on generated data. This is a
      legal question, not a technical one.
- PII (personally identifiable information) and confidential data:
    - Training can make a model memorise and repeat rare strings.
      Remove or replace names, emails, ids and client details before
      training. Replace with consistent placeholders, not blanks.
    - Check the data agreement. "We may log this" does not always
      mean "we may train on this".
    - Treat the tuned weights as holding whatever the data held:
      control who can download or call them.

## 4. "Which method do I pick?"

**Answer:**

- Start cheap and move down the table only when the eval says the
  cheaper row failed. Details of how LoRA and RLHF work are in
  [the lifecycle page](../fundamentals/fine-tuning-and-training-lifecycle.md).
- Plain meaning of each:
    - **SFT (Supervised Fine-Tuning):** train on input/output pairs.
    - **QLoRA:** LoRA on top of a frozen model stored in 4 bits, to fit
      big models on small GPUs.
    - **DAPT (Domain-Adaptive Pretraining):** continue next-token
      training on raw domain text.
    - **DPO:** learn from "answer A is better than answer B" pairs.
    - **GRPO (Group Relative Policy Optimization):** reinforcement
      learning where a program checks the answer and scores it.

| Method | Use when | Rough cost | Main risk |
| --- | --- | --- | --- |
| Prompt only | Always try first | Near zero | Long prompts cost money on every call |
| SFT, LoRA | Fixed format or tone, narrow task, a few hundred to few thousand clean examples | One GPU, hours | Learns less than full tuning on hard domains; see below |
| SFT, QLoRA | Same, but the model does not fit in GPU memory at 16 bits | One GPU, slower than LoRA | Small quality loss from 4-bit; more moving parts |
| SFT, full fine-tune | LoRA plateaued on a hard task, you have lots of data and GPUs | Multiple GPUs; optimizer state for every weight | Highest forgetting and storage cost; a full model copy per variant |
| DAPT (continued pretraining) | Large raw domain corpus, the model misreads your vocabulary | Largest of this table | Forgetting general ability; you then still need instruction tuning |
| Preference tuning (DPO) | Outputs are acceptable but you can rank better and worse | Similar to SFT, needs preference pairs | Noisy pairs teach noisy taste |
| RL on verifiable rewards (GRPO) | The answer can be checked by code (maths, code, exact-match extraction) | High: many generations per prompt | Reward hacking; unstable; needs a good reward function |

- Facts behind the table:
    - LoRA (arXiv 2106.09685) freezes the base weights and trains small
      low-rank matrices. On GPT-3 175B it reported about 10,000 times
      fewer trainable parameters and 3 times less GPU memory than full
      fine-tuning with Adam, with no extra inference latency.
    - QLoRA (arXiv 2305.14314) backpropagates through a frozen 4-bit
      model (NF4, double quantization, paged optimizers). It fine-tuned
      a 65B model on a single 48 GB GPU while preserving the quality of
      16-bit fine-tuning.
    - "LoRA Learns Less and Forgets Less" (arXiv 2405.09673): on
      programming and maths, LoRA substantially underperformed full
      fine-tuning in standard settings, but kept the base model's
      outside-domain ability better. Full fine-tuning learned updates of
      rank 10 to 100 times higher than typical LoRA settings.
    - DAPT (Don't Stop Pretraining, arXiv 2004.10964) helped across 4
      domains and 8 classification tasks, and task-adaptive pretraining
      added more. BloombergGPT (arXiv 2303.17564) used a domain-heavy
      pretraining mix (financial plus general text) and beat comparable
      models on finance tasks without losing general ability.
    - DPO (arXiv 2305.18290) replaces RLHF's reward model and RL stage
      with a simple classification loss on preference pairs, with no
      sampling from the model during training.
    - GRPO (from DeepSeekMath, arXiv 2402.03300) is a PPO variant that
      cuts memory use. DeepSeek-R1 (arXiv 2501.12948) showed reasoning
      can be encouraged with pure RL on verifiable tasks, without
      human-labelled reasoning steps. See
      [Reasoning Models](../fundamentals/reasoning-models.md).
- Default for most teams: prompt, then SFT with LoRA, then maybe DPO.
  Full fine-tuning and DAPT are rare and need a reason you can write down.

## 5. "Show me a concrete recipe with Hugging Face."

<svg viewBox="0 0 900 400" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Live view of LoRA: the pretrained weights stay frozen while two small trainable matrices A and B learn a low-rank update that is added to the frozen output; after training the update can be merged into the base weights" style="width:100%;max-width:900px;height:auto;display:block;margin:0 auto;font-family:sans-serif">
<circle cx="304.96" cy="388" r="6" fill="#2f6fdd" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="437.52" cy="388" r="6" fill="#e08a1e" stroke="#ffffff" stroke-width="1.5"/>
<path d="M110 195 L200 95" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M110 200 L260 290" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M320 290 L360 290" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M480 95 L570 190" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M480 290 L570 215" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M660 200 L740 195" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M110 195 L200 95" fill="none" stroke="#2f6fdd" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M480 95 L570 190" fill="none" stroke="#2f6fdd" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M110 200 L260 290" fill="none" stroke="#e08a1e" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M320 290 L360 290" fill="none" stroke="#e08a1e" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M480 290 L570 215" fill="none" stroke="#e08a1e" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M660 200 L740 195" fill="none" stroke="#2e9b5f" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<rect x="10" y="160" width="100" height="70" rx="8" fill="#f0f0f0" stroke="#999"/>
<text x="60" y="190.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Input x</text>
<text x="60" y="207.5" text-anchor="middle" font-size="11" fill="#1a1a1a"></text>
<rect x="200" y="50" width="280" height="90" rx="8" fill="#e8f0fe" stroke="#4a6fa5"/>
<text x="340" y="90.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Pretrained weights W</text>
<text x="340" y="107.5" text-anchor="middle" font-size="11" fill="#1a1a1a">frozen, billions of parameters</text>
<rect x="200" y="250" width="120" height="80" rx="8" fill="#fff4e0" stroke="#b9822f"/>
<text x="260" y="277" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">A</text>
<text x="260" y="294" text-anchor="middle" font-size="11" fill="#1a1a1a">small, trainable</text>
<text x="260" y="311" text-anchor="middle" font-size="11" fill="#1a1a1a">d x r</text>
<rect x="360" y="250" width="120" height="80" rx="8" fill="#fff4e0" stroke="#b9822f"/>
<text x="420" y="277" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">B</text>
<text x="420" y="294" text-anchor="middle" font-size="11" fill="#1a1a1a">small, trainable</text>
<text x="420" y="311" text-anchor="middle" font-size="11" fill="#1a1a1a">r x d</text>
<rect x="570" y="165" width="90" height="70" rx="8" fill="#f3e8fa" stroke="#8e44ad"/>
<text x="615" y="195.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">+</text>
<text x="615" y="212.5" text-anchor="middle" font-size="11" fill="#1a1a1a">add</text>
<rect x="740" y="160" width="140" height="70" rx="8" fill="#e6f4ea" stroke="#3f8f5a"/>
<text x="810" y="190.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Output</text>
<text x="810" y="207.5" text-anchor="middle" font-size="11" fill="#1a1a1a">W x + B A x</text>
<text x="450" y="372" text-anchor="middle" font-size="12" font-weight="bold" fill="#555">Only A and B get gradients: a tiny fraction of the parameters. merge&#95;and&#95;unload() folds B A into W, so serving adds no latency.</text>
<text x="314.96" y="392" text-anchor="start" font-size="11" fill="#1a1a1a">frozen base path</text>
<text x="447.52" y="392" text-anchor="start" font-size="11" fill="#1a1a1a">trainable adapter path</text>
<rect x="197" y="47" width="286" height="96" rx="10" fill="none" stroke="#2f6fdd" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0;1;1;0;0" keyTimes="0;0.8344;0.9801;0.9801;1;1;1;1;1;1" dur="1.3727s" repeatCount="indefinite"/></rect>
<rect x="567" y="162" width="96" height="76" rx="10" fill="none" stroke="#2f6fdd" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.2279;0.3756;0.8186;0.9663;1" dur="1.3543s" repeatCount="indefinite"/></rect>
<rect x="197" y="247" width="126" height="86" rx="10" fill="none" stroke="#e08a1e" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0;1;1;0;0" keyTimes="0;0.8569;0.9839;0.9839;1;1;1;1;1;1" dur="1.5746s" repeatCount="indefinite"/></rect>
<rect x="357" y="247" width="126" height="86" rx="10" fill="none" stroke="#e08a1e" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0;1;1;0;0" keyTimes="0;0.4839;0.6774;0.8065;1;1;1;1;1;1" dur="1.0333s" repeatCount="indefinite"/></rect>
<rect x="737" y="157" width="146" height="76" rx="10" fill="none" stroke="#2e9b5f" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0;1;1;0;0" keyTimes="0;0.3662;0.5479;0.8183;1;1;1;1;1;1" dur="1.1008s" repeatCount="indefinite"/></rect>
<g opacity="0"><animateMotion dur="2.7454s" begin="-0s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.49;1" path="M110 195 L200 95"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0392;0.4508;0.49;1" dur="2.7454s" begin="-0s" repeatCount="indefinite"/><circle r="7" fill="#2f6fdd" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0364;0.4536;0.49;1" dur="2.7454s" repeatCount="indefinite"/>x</text></g>
<g opacity="0"><animateMotion dur="2.7454s" begin="-1.3727s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.49;1" path="M110 195 L200 95"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0392;0.4508;0.49;1" dur="2.7454s" begin="-1.3727s" repeatCount="indefinite"/><circle r="7" fill="#2f6fdd" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="2.7086s" begin="-0.8s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.4831;1" path="M480 95 L570 190"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0387;0.4445;0.4831;1" dur="2.7086s" begin="-0.8s" repeatCount="indefinite"/><circle r="7" fill="#2f6fdd" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0.8s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0369;0.4462;0.4831;1" dur="2.7086s" repeatCount="indefinite"/>frozen path</text></g>
<g opacity="0"><animateMotion dur="2.7086s" begin="-2.1543s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.4831;1" path="M480 95 L570 190"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0387;0.4445;0.4831;1" dur="2.7086s" begin="-2.1543s" repeatCount="indefinite"/><circle r="7" fill="#2f6fdd" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="3.1493s" begin="-0.2s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.5555;1" path="M110 200 L260 290"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0444;0.511;0.5555;1" dur="3.1493s" begin="-0.2s" repeatCount="indefinite"/><circle r="7" fill="#e08a1e" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0.2s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0318;0.5237;0.5555;1" dur="3.1493s" repeatCount="indefinite"/>x</text></g>
<g opacity="0"><animateMotion dur="3.1493s" begin="-1.7746s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.5555;1" path="M110 200 L260 290"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0444;0.511;0.5555;1" dur="3.1493s" begin="-1.7746s" repeatCount="indefinite"/><circle r="7" fill="#e08a1e" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="2.0667s" begin="-1s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.3226;1" path="M320 290 L360 290"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0258;0.2968;0.3226;1" dur="2.0667s" begin="-1s" repeatCount="indefinite"/><circle r="7" fill="#e08a1e" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-1s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0484;0.2742;0.3226;1" dur="2.0667s" repeatCount="indefinite"/></text></g>
<g opacity="0"><animateMotion dur="2.0667s" begin="-2.0333s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.3226;1" path="M320 290 L360 290"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0258;0.2968;0.3226;1" dur="2.0667s" begin="-2.0333s" repeatCount="indefinite"/><circle r="7" fill="#e08a1e" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="2.5715s" begin="-1.6s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.4556;1" path="M480 290 L570 215"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0364;0.4191;0.4556;1" dur="2.5715s" begin="-1.6s" repeatCount="indefinite"/><circle r="7" fill="#e08a1e" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-1.6s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0389;0.4167;0.4556;1" dur="2.5715s" repeatCount="indefinite"/>small update</text></g>
<g opacity="0"><animateMotion dur="2.5715s" begin="-2.8858s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.4556;1" path="M480 290 L570 215"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0364;0.4191;0.4556;1" dur="2.5715s" begin="-2.8858s" repeatCount="indefinite"/><circle r="7" fill="#e08a1e" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="2.2016s" begin="-2.4s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.3641;1" path="M660 200 L740 195"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0291;0.335;0.3641;1" dur="2.2016s" begin="-2.4s" repeatCount="indefinite"/><circle r="7" fill="#2e9b5f" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-2.4s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0454;0.3187;0.3641;1" dur="2.2016s" repeatCount="indefinite"/></text></g>
<g opacity="0"><animateMotion dur="2.2016s" begin="-3.5008s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.3641;1" path="M660 200 L740 195"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0291;0.335;0.3641;1" dur="2.2016s" begin="-3.5008s" repeatCount="indefinite"/><circle r="7" fill="#2e9b5f" stroke="#ffffff" stroke-width="2"/></g>
</svg>

**Answer:**

- The loop: data file, `SFTTrainer` with a `LoraConfig`, evaluate,
  optionally DPO, merge or ship the adapter.
- What `LoraConfig` does, in plain words:
    - `r` is the rank, the size of the small matrices. Bigger means
      more capacity and more memory.
    - `lora_alpha` scales the adapter's effect.
    - `target_modules` picks which layers get adapters.
      `"all-linear"` covers every linear layer.
    - The adapter starts as a no-op (matrix B is initialised to zeros),
      so training begins from the unchanged base model.
- Starting points from the docs: `r=16`, `lora_alpha` 16 to 32,
  `lora_dropout=0.1`, `bias="none"`, `task_type="CAUSAL_LM"`. The
  library defaults are lower (`r=8`, `lora_alpha=8`, `lora_dropout=0.0`).
  For adapters the TRL docs suggest a learning rate near `1e-4`.
  Treat these as starting values and tune against your eval.

```python
# pip install "trl==1.20.0" "peft==0.22.0" "transformers==5.27.1" datasets
from datasets import load_dataset
from peft import LoraConfig
from trl import SFTConfig, SFTTrainer

# Conversational format: {"messages": [{"role": ..., "content": ...}, ...]}
data = load_dataset("json", data_files={
    "train": "clauses_train.jsonl",
    "eval": "clauses_eval.jsonl",       # held-out, never trained on
})

lora = LoraConfig(
    r=16,
    lora_alpha=32,
    lora_dropout=0.1,
    bias="none",
    target_modules="all-linear",
    task_type="CAUSAL_LM",
)

args = SFTConfig(
    output_dir="out/clause-sft",
    learning_rate=1e-4,                 # docs' suggestion for adapters
    assistant_only_loss=True,           # needs a chat template with
                                        # generation markers; check per model
    eval_strategy="steps",
    eval_steps=50,
    num_train_epochs=2,                 # illustrative; watch eval loss
    per_device_train_batch_size=4,      # illustrative
    gradient_accumulation_steps=4,      # illustrative
)

trainer = SFTTrainer(
    model="Qwen/Qwen3-0.6B",            # swap in the base model you chose
    args=args,
    train_dataset=data["train"],
    eval_dataset=data["eval"],
    peft_config=lora,
)
trainer.train()
trainer.save_model("out/clause-sft")    # saves only the small adapter
```

- Notes on the snippet:
    - Conversational data gets the model's chat template applied
      automatically. That is exactly why the chat-template pitfall in
      [§8](#8-what-goes-wrong-and-what-does-it-cost-to-keep-a-tuned-model) matters.
    - `assistant_only_loss=True` trains only on the assistant's tokens,
      not the user's. It works for conversational data only, and the
      chat template must mark the assistant part. With prompt-completion
      data, `completion_only_loss` already defaults to on.
    - The eval loss is a hint only. The real check is your task metric
      from [§2](#2-what-do-i-build-before-i-train-anything), run on generated output.
- **QLoRA variant** (the usual Hugging Face way; see
  [Quantization & Local Models](quantization-and-local-models.md) for
  what 4-bit weights are):
    - Load the base model in 4-bit NF4 with the `bitsandbytes`
      library via a `BitsAndBytesConfig`
      (`load_in_4bit=True`, `bnb_4bit_quant_type="nf4"`,
      `bnb_4bit_use_double_quant=True`, a 16-bit compute dtype).
    - Pass that model (through `model_init_kwargs` or a preloaded
      model) to the same `SFTTrainer` with the same `LoraConfig`.
    - Confirm the exact argument names against the TRL and `peft`
      docs for your versions before relying on them.
- **DPO step** (optional, after SFT): needs `prompt`, `chosen`,
  `rejected` columns.
    - `DPOConfig` defaults: `beta=0.1`, `learning_rate=1e-6`, sigmoid
      loss. With adapters the docs suggest about `1e-5`.
    - Minimal shape:
      `DPOTrainer(model=..., args=DPOConfig(...), train_dataset=prefs)`
      then `.train()`.
    - Use your SFT result as the starting model. DPO polishes a model
      that already does the task. It cannot rescue one that does not.
- **Merge or keep the adapter:**
    - An adapter is a small file you load on top of the base model.
      Keeping it lets one base model serve many tunings.
    - `model.merge_and_unload()` folds the adapter into the base
      weights. It removes the adapter overhead at inference. It
      returns a merged model rather than editing in place, so save
      the returned object.
    - Merge for single-purpose serving. Keep adapters when you switch
      between many customers or tasks on one base.
    - If you plan to quantize the merged model afterwards, evaluate
      the final quantized artifact, not the 16-bit one
      ([§7](#7-what-do-i-do-after-tuning-to-make-it-cheaper-and-faster)).

## 6. "Which hosted fine-tuning services exist, and what should I verify?"

**Answer:**

- Hosted fine-tuning means the provider trains for you and serves the
  result. It is easy, but the offers change often. **Verify on the
  provider's docs on the day you decide.**
- What was checked on 2026-12-17:
    - **OpenAI:** per its deprecations page, the self-serve
      fine-tuning API and the dashboard tab shut down on
      December 15, 2026. Existing fine-tuned models keep serving until
      their base model shuts down. Its model-optimization guide now
      points to few-shot prompting.
    - **Google Vertex AI:** Gemini tuning supports supervised
      fine-tuning, preference tuning and reinforcement-learning
      fine-tuning, with adapter (LoRA-style) and full options. The
      docs are inconsistent on dataset size: the text says 100
      examples or more, a table says hundreds to thousands. Plan on
      hundreds of good examples and check the page.
    - **Anthropic and Amazon Bedrock model customization:** not
      confirmed in this review. Do not assume availability. Check the
      providers' current documentation.
- Lessons:
    - Hosted tuning can vanish. A design that depends on it needs an
      exit plan: keep your data, your eval and an open-weight route.
    - Your data and eval are the durable assets. The tuned weights are
      not, because they are tied to one base model.
- For self-hosting, see
  [Inference Serving & the KV Cache](inference-serving-and-kv-cache.md),
  and for calling several providers,
  [LLM Gateway](../apis-and-gateway/llm-gateway-multi-provider.md).

## 7. "What do I do after tuning to make it cheaper and faster?"

**Answer:**

- Tuning fixes quality. These steps fix cost and speed. Re-run the
  full eval after each one, because each can lose quality.
- **Quantization:** store weights in fewer bits (for example 8 or 4)
  so the model fits in less memory and runs faster. See
  [Quantization & Local Models](quantization-and-local-models.md).
  Quantize after merging, then evaluate the quantized model itself.
- **Distillation:** train a smaller "student" to copy a larger
  "teacher" (Hinton et al., arXiv 1503.02531: compress an ensemble or
  large model into one smaller model).
    - In practice: use a large model to label your data
      ([§3](#3-how-do-i-build-the-training-data)), then fine-tune a small one. Mind the
      licence caveat there.
- **Speculative decoding** (arXiv 2211.17192): a small draft model
  proposes several tokens and the large model checks them in one
  parallel pass.
    - The output distribution is unchanged, so quality is the same.
    - The paper reported 2 to 3 times speedup on T5-XXL. Gains depend
      on how often the draft guesses right.
- **Serving with vLLM and PagedAttention** (arXiv 2309.06180): stores
  the KV (key-value) cache in small blocks, like virtual memory pages,
  so almost no GPU memory is wasted.
    - The paper reported 2 to 4 times higher throughput than earlier
      systems at the same latency.
    - Mechanism and tuning: [Inference Serving & the KV Cache](inference-serving-and-kv-cache.md).
    - vLLM can serve LoRA adapters on one base model. Confirm the
      current flags in its docs.
- **Caching:** repeated or similar requests need not reach the model
  at all. See [LLM Response Caching](../apis-and-gateway/llm-response-caching.md).
- Also cheap: a tuned model needs a shorter prompt (no long
  instructions or few-shot examples). Measure tokens per request
  before and after. That saving is often the real return on tuning.

## 8. "What goes wrong, and what does it cost to keep a tuned model?"

**Answer:**

- Pitfalls and fixes:

| Pitfall | What happens | Guard |
| --- | --- | --- |
| Catastrophic forgetting | Model gets better at your task, worse at everything else | Regression set ([§2](#2-what-do-i-build-before-i-train-anything)); LoRA over full tuning; lower learning rate; mix some general data in |
| Overfitting to the eval | You tuned until the test set looks great; production does not | Final untouched set; fresh production samples monthly |
| Format drift | Output is mostly valid JSON, sometimes not | Constrained decoding or schema validation ([Tool Calling & Structured Outputs](../prompting-and-context/tool-calling-and-structured-outputs.md)); include failures in the eval |
| Chat-template mismatch | Trained with one template, served with another, quality drops silently | Use the same tokenizer and chat template in training and serving; print one rendered example from each |
| Learning the training set's quirks | Copies labeller habits, typos, boilerplate | Curate; review a sample of outputs by eye |
| Eval/judge mismatch | Judge model likes the tuned style | Check against human labels |

- Base-model upgrades mean retraining:
    - Adapters and tuned weights belong to **one** base model version.
      When a better base arrives, you retrain on it. Nothing transfers.
    - So keep the pipeline reproducible: versioned data, config,
      seed, eval, one command to rerun.
- Cost of keeping a tuned model:
    - Data upkeep: labels go stale when laws, products or formats change.
    - Retraining on each base upgrade, plus re-running the eval.
    - Serving a custom model: GPUs, monitoring and on-call, instead of
      one API call. See [Observability & Guardrails](../evaluation-and-operations/llm-observability-and-guardrails.md).
    - Opportunity cost: new frontier models improve fast. A
      well-prompted new base model often matches last year's tuned model.
- Decision rule:
    - Re-test "better base model plus good prompt plus RAG" on your
      eval every time a new model arrives.
    - Keep a tuned model only while it wins on quality, or wins on cost
      and latency by enough to pay for the upkeep.

## 9. "Walk me through a whole project end to end."

<svg viewBox="0 0 900 380" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Live view of a domain fine-tuning project: define the eval, build the data, train, evaluate on held-out and regression sets, deploy and monitor, with new failures feeding back into the eval and the data" style="width:100%;max-width:900px;height:auto;display:block;margin:0 auto;font-family:sans-serif">
<path d="M140 125 L158 125" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M288 125 L306 125" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M436 125 L454 125" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M584 125 L602 125" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M732 125 L750 125" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M805 170 L805 260 L75 260 L75 170" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<rect x="10" y="80" width="130" height="90" rx="8" fill="#f0f0f0" stroke="#999"/>
<text x="75" y="120.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Define eval</text>
<text x="75" y="137.5" text-anchor="middle" font-size="11" fill="#1a1a1a">held-out + regression</text>
<rect x="158" y="80" width="130" height="90" rx="8" fill="#e8f0fe" stroke="#4a6fa5"/>
<text x="223" y="120.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Build data</text>
<text x="223" y="137.5" text-anchor="middle" font-size="11" fill="#1a1a1a">curate, split, no leaks</text>
<rect x="306" y="80" width="130" height="90" rx="8" fill="#fff4e0" stroke="#b9822f"/>
<text x="371" y="120.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Train</text>
<text x="371" y="137.5" text-anchor="middle" font-size="11" fill="#1a1a1a">LoRA SFT, maybe DPO</text>
<rect x="454" y="80" width="130" height="90" rx="8" fill="#e6f4ea" stroke="#3f8f5a"/>
<text x="519" y="120.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Evaluate</text>
<text x="519" y="137.5" text-anchor="middle" font-size="11" fill="#1a1a1a">vs the base model</text>
<rect x="602" y="80" width="130" height="90" rx="8" fill="#f3e8fa" stroke="#8e44ad"/>
<text x="667" y="120.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Deploy</text>
<text x="667" y="137.5" text-anchor="middle" font-size="11" fill="#1a1a1a">merge, quantize, serve</text>
<rect x="750" y="80" width="130" height="90" rx="8" fill="#e8f0fe" stroke="#4a6fa5"/>
<text x="815" y="120.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Monitor</text>
<text x="815" y="137.5" text-anchor="middle" font-size="11" fill="#1a1a1a">real traffic, drift</text>
<text x="440" y="285" text-anchor="middle" font-size="12" font-weight="bold" fill="#555">new failures become new eval cases and new training data</text>
<rect x="7" y="77" width="136" height="96" rx="10" fill="none" stroke="#f5a623" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0;1;1;0;0" keyTimes="0;0.0164;0.0246;0.1148;0.123;0.916;0.9242;0.9529;0.9611;1" dur="24.4s" repeatCount="indefinite"/></rect>
<rect x="155" y="77" width="136" height="96" rx="10" fill="none" stroke="#f5a623" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.1778;0.186;0.2147;0.2229;1" dur="24.4s" repeatCount="indefinite"/></rect>
<rect x="303" y="77" width="136" height="96" rx="10" fill="none" stroke="#f5a623" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.3008;0.309;0.3376;0.3458;1" dur="24.4s" repeatCount="indefinite"/></rect>
<rect x="451" y="77" width="136" height="96" rx="10" fill="none" stroke="#f5a623" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.4237;0.4319;0.4606;0.4688;1" dur="24.4s" repeatCount="indefinite"/></rect>
<rect x="599" y="77" width="136" height="96" rx="10" fill="none" stroke="#f5a623" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.5467;0.5549;0.5835;0.5917;1" dur="24.4s" repeatCount="indefinite"/></rect>
<rect x="747" y="77" width="136" height="96" rx="10" fill="none" stroke="#f5a623" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.6696;0.6778;0.7065;0.7147;1" dur="24.4s" repeatCount="indefinite"/></rect>
<text x="450" y="350" text-anchor="middle" font-size="12" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.0205;0.0287;0.1352;0.1434;1" dur="24.4s" repeatCount="indefinite"/>1. Write the eval first: a held-out set that matches production plus a set that catches forgetting</text>
<text x="450" y="350" text-anchor="middle" font-size="12" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.1434;0.1516;0.2582;0.2664;1" dur="24.4s" repeatCount="indefinite"/>2. Build the training data: curated, deduplicated, split by document or client so nothing leaks</text>
<text x="450" y="350" text-anchor="middle" font-size="12" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.2664;0.2746;0.3811;0.3893;1" dur="24.4s" repeatCount="indefinite"/>3. Train with LoRA SFT (and DPO only if you have preference pairs). Keep the config in version control</text>
<text x="450" y="350" text-anchor="middle" font-size="12" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.3893;0.3975;0.5041;0.5123;1" dur="24.4s" repeatCount="indefinite"/>4. Compare with the base model and the best prompt-only baseline on the held-out and regression sets</text>
<text x="450" y="350" text-anchor="middle" font-size="12" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.5123;0.5205;0.627;0.6352;1" dur="24.4s" repeatCount="indefinite"/>5. If it wins: merge the adapter, quantize if needed, and serve it behind the same API as before</text>
<text x="450" y="350" text-anchor="middle" font-size="12" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.6352;0.6434;0.75;0.7582;1" dur="24.4s" repeatCount="indefinite"/>6. Watch real traffic. Drift and new failure types show up here</text>
<text x="450" y="350" text-anchor="middle" font-size="12" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.7582;0.7664;0.8811;0.8893;1" dur="24.4s" repeatCount="indefinite"/>7. Feed the failures back into the eval and the data, then repeat. A new base model means retraining</text>
<g opacity="0"><animateMotion dur="24.4s" repeatCount="indefinite" calcMode="linear" keyPoints="0;0;1;1" keyTimes="0;0.1393;0.186;1" path="M75 125 L223 125"/><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.1393;0.1455;0.1799;0.186;1" dur="24.4s" repeatCount="indefinite"/><circle r="7" fill="#2e9b5f" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="24.4s" repeatCount="indefinite" calcMode="linear" keyPoints="0;0;1;1" keyTimes="0;0.2623;0.309;1" path="M223 125 L371 125"/><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.2623;0.2684;0.3028;0.309;1" dur="24.4s" repeatCount="indefinite"/><circle r="7" fill="#2e9b5f" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="24.4s" repeatCount="indefinite" calcMode="linear" keyPoints="0;0;1;1" keyTimes="0;0.3852;0.4319;1" path="M371 125 L519 125"/><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.3852;0.3914;0.4258;0.4319;1" dur="24.4s" repeatCount="indefinite"/><circle r="7" fill="#2e9b5f" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="24.4s" repeatCount="indefinite" calcMode="linear" keyPoints="0;0;1;1" keyTimes="0;0.5082;0.5549;1" path="M519 125 L667 125"/><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.5082;0.5143;0.5487;0.5549;1" dur="24.4s" repeatCount="indefinite"/><circle r="7" fill="#2e9b5f" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="24.4s" repeatCount="indefinite" calcMode="linear" keyPoints="0;0;1;1" keyTimes="0;0.6311;0.6778;1" path="M667 125 L815 125"/><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.6311;0.6373;0.6717;0.6778;1" dur="24.4s" repeatCount="indefinite"/><circle r="7" fill="#2e9b5f" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="24.4s" repeatCount="indefinite" calcMode="linear" keyPoints="0;0;1;1" keyTimes="0;0.7377;0.9242;1" path="M805 170 L805 260 L75 260 L75 170"/><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.7377;0.7439;0.918;0.9242;1" dur="24.4s" repeatCount="indefinite"/><circle r="7" fill="#d9534f" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke">feedback</text></g>
</svg>

**Answer:**

- Scenario: a legal-tech startup wants to extract key clauses
  (governing law, term, termination, liability cap) from contracts as
  JSON. A large hosted model does it well but is slow and expensive at
  their volume, and some clients forbid sending contracts to third
  parties.
- **All numbers below are illustrative, not measured.**

| Step | What happens | Illustrative result |
| --- | --- | --- |
| 1. Target | "Return valid JSON with 6 fields; at least 95% field-level accuracy; under 2 seconds" | Written down |
| 2. Eval | 300 contracts labelled by a lawyer, split by client into dev (200) and final (100); 100 general chat prompts as a regression set | Ready before any training |
| 3. Baselines | Large hosted model with a good prompt; small open-weight model with the same prompt | Large: 94%; small: 71%; small has invalid JSON in 12% of outputs |
| 4. RAG and tools | Not needed: contracts fit in context, all facts are in the input | Skipped, with a reason |
| 5. Data | 1,500 contract/JSON pairs from past lawyer work, deduplicated, redacted for names and ids, split by client; plus 150 "clause absent" cases | Lawyer reviews a 100-row sample; 6 labelling errors fixed |
| 6. Train | LoRA SFT on the small model, as in [§5](#5-show-me-a-concrete-recipe-with-hugging-face) | One GPU, a few hours |
| 7. Evaluate | Dev and regression sets | Tuned small: 93%, valid JSON 99.5%; regression set drops a little on general chat |
| 8. Final check | Untouched final set, once | 92%, close to the large model's 94% |
| 9. Optimize | Merge adapter, quantize, serve with vLLM, add schema validation and a cache | Several times cheaper per document; under 2 seconds |
| 10. Operate | Sample live outputs weekly for lawyer review; rerun the pipeline when the base model or the contract templates change | Drift alarms on invalid-JSON rate |

- What to say about it:
    - The win was format reliability, cost and data privacy. It was
      not new legal knowledge.
    - They did not ship until the final set confirmed it.
    - They said how they would retire the tuned model if a cheaper
      hosted option beat it.

## 10. Interview Questions You're Likely to Get Asked

**Deciding whether to tune**

- "A team wants to fine-tune so the model 'knows our docs'. What do you say?" — expects "that is a retrieval problem; RAG first, fine-tune only for behaviour", citing the study finding hedged as above ([§1](#1-i-want-the-model-to-know-my-domain-do-i-fine-tune)).
- "When is fine-tuning the right answer?" — expects consistent format or tone, narrow task, lower latency or cost with a smaller model, after prompting failed on the eval ([§1](#1-i-want-the-model-to-know-my-domain-do-i-fine-tune)).
- "Fine-tuning versus a better prompt on a newer model?" — expects re-testing on the eval and counting upkeep cost ([§8](#8-what-goes-wrong-and-what-does-it-cost-to-keep-a-tuned-model)).

**Evaluation and data**

- "What do you do before you start training?" — expects target definition and held-out eval, base-model baseline, regression set ([§2](#2-what-do-i-build-before-i-train-anything)).
- "How many examples do you need?" — expects "depends; quality over quantity (LIMA's 1,000 curated pairs), start with hundreds of clean ones and measure" ([§3](#3-how-do-i-build-the-training-data)).
- "How can your eval score be wrong?" — expects leakage across splits, duplicates, judge bias, tuning on the test set ([§2](#2-what-do-i-build-before-i-train-anything), [§3](#3-how-do-i-build-the-training-data)).
- "Can you train on outputs from another provider's model?" — expects "check the terms of service and the base model's licence first" ([§3](#3-how-do-i-build-the-training-data)).
- "How do you handle personal data in training sets?" — expects redaction, consistent placeholders, memorisation risk, access control ([§3](#3-how-do-i-build-the-training-data)).

**Methods**

- "LoRA, QLoRA or full fine-tuning?" — expects the trade-off: LoRA is cheap and forgets less but can learn less on hard domains; QLoRA fits bigger models; full when LoRA plateaus ([§4](#4-which-method-do-i-pick)).
- "What do `r` and `lora_alpha` do?" — expects capacity of the low-rank matrices and scaling of the update, tuned against the eval ([§5](#5-show-me-a-concrete-recipe-with-hugging-face)).
- "SFT versus DPO versus GRPO?" — expects examples versus preference pairs versus checkable rewards ([§4](#4-which-method-do-i-pick)).
- "When would you do continued pretraining?" — expects a large raw domain corpus and vocabulary the model misreads, accepting cost and forgetting risk ([§4](#4-which-method-do-i-pick)).
- "Why `merge_and_unload()`?" — expects removing adapter overhead for single-purpose serving, versus keeping adapters for multi-tenant ([§5](#5-show-me-a-concrete-recipe-with-hugging-face)).

**After tuning and in production**

- "How do you make the tuned model faster and cheaper?" — expects quantization, distillation, speculative decoding, vLLM, caching, shorter prompts, with an eval re-run after each ([§7](#7-what-do-i-do-after-tuning-to-make-it-cheaper-and-faster)).
- "What is speculative decoding and does it change the output?" — expects draft-and-verify, same output distribution, speedup depends on acceptance rate ([§7](#7-what-do-i-do-after-tuning-to-make-it-cheaper-and-faster)).
- "The tuned model's quality dropped after deployment with no code change. Why?" — expects chat-template or tokenizer mismatch, format drift, input distribution change ([§8](#8-what-goes-wrong-and-what-does-it-cost-to-keep-a-tuned-model)).
- "The provider retires the base model under your fine-tune. What now?" — expects retraining on a new base from versioned data and eval, and an exit plan ([§6](#6-which-hosted-fine-tuning-services-exist-and-what-should-i-verify), [§8](#8-what-goes-wrong-and-what-does-it-cost-to-keep-a-tuned-model)).

---

## Code Samples

No dedicated code samples for this page — snippets are inline.
