---
title: "Fine-Tuning & the Model Training Lifecycle"
---

# Fine-Tuning & the Model Training Lifecycle

Every other page in this section treats a model as a finished artifact
you call through an API. This page covers how it got that way — the
stages between "a pile of text" and "a model that follows instructions
and refuses to help with a bomb" — and the practical question that
actually comes up in interviews: when do you fine-tune at all, instead
of just prompting or retrieving?

!!! note "Version"

    Reflects the field as of late 2026. Which vendors offer hosted
    fine-tuning, and for which models, changes often. Check the vendor's
    fine-tuning docs and model page for what is available and what it costs.

## 1. "What are the actual stages a model goes through before it's the thing you call via an API?"

<svg viewBox="0 0 900 330" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Live view of the model training lifecycle: pretraining on huge text, supervised fine-tuning on examples, preference tuning, evaluation, and deployment" style="width:100%;max-width:900px;height:auto;display:block;margin:0 auto;font-family:sans-serif">
<path d="M180 135 L185 135" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M355 135 L360 135" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M530 135 L535 135" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M705 135 L710 135" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<rect x="10" y="90" width="170" height="90" rx="8" fill="#e8f0fe" stroke="#4a6fa5"/>
<text x="95" y="122" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">1. Pretraining</text>
<text x="95" y="139" text-anchor="middle" font-size="11" fill="#1a1a1a">predict the next token</text>
<text x="95" y="156" text-anchor="middle" font-size="11" fill="#1a1a1a">on trillions of tokens</text>
<rect x="185" y="90" width="170" height="90" rx="8" fill="#e8f0fe" stroke="#4a6fa5"/>
<text x="270" y="122" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">2. Supervised fine-tuning</text>
<text x="270" y="139" text-anchor="middle" font-size="11" fill="#1a1a1a">learn to follow</text>
<text x="270" y="156" text-anchor="middle" font-size="11" fill="#1a1a1a">instructions from examples</text>
<rect x="360" y="90" width="170" height="90" rx="8" fill="#e8f0fe" stroke="#4a6fa5"/>
<text x="445" y="122" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">3. Preference tuning</text>
<text x="445" y="139" text-anchor="middle" font-size="11" fill="#1a1a1a">RLHF or DPO:</text>
<text x="445" y="156" text-anchor="middle" font-size="11" fill="#1a1a1a">prefer better answers</text>
<rect x="535" y="90" width="170" height="90" rx="8" fill="#e6f4ea" stroke="#3f8f5a"/>
<text x="620" y="122" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">4. Evaluation</text>
<text x="620" y="139" text-anchor="middle" font-size="11" fill="#1a1a1a">benchmarks, safety,</text>
<text x="620" y="156" text-anchor="middle" font-size="11" fill="#1a1a1a">your own test set</text>
<rect x="710" y="90" width="170" height="90" rx="8" fill="#e6f4ea" stroke="#3f8f5a"/>
<text x="795" y="122" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">5. Deployment</text>
<text x="795" y="139" text-anchor="middle" font-size="11" fill="#1a1a1a">serve, monitor,</text>
<text x="795" y="156" text-anchor="middle" font-size="11" fill="#1a1a1a">collect feedback</text>
<rect x="7" y="87" width="176" height="96" rx="10" fill="none" stroke="#f5a623" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.0151;0.0226;0.1434;0.1509;1" dur="26.5s" repeatCount="indefinite"/></rect>
<rect x="182" y="87" width="176" height="96" rx="10" fill="none" stroke="#f5a623" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.1942;0.2017;0.2282;0.2357;1" dur="26.5s" repeatCount="indefinite"/></rect>
<rect x="357" y="87" width="176" height="96" rx="10" fill="none" stroke="#f5a623" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.3808;0.3884;0.4148;0.4224;1" dur="26.5s" repeatCount="indefinite"/></rect>
<rect x="532" y="87" width="176" height="96" rx="10" fill="none" stroke="#f5a623" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.5675;0.575;0.6015;0.609;1" dur="26.5s" repeatCount="indefinite"/></rect>
<rect x="707" y="87" width="176" height="96" rx="10" fill="none" stroke="#f5a623" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.7541;0.7617;0.7881;0.7956;1" dur="26.5s" repeatCount="indefinite"/></rect>
<text x="450" y="250" text-anchor="middle" font-size="12" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.0151;0.0226;0.1434;0.1509;1" dur="26.5s" repeatCount="indefinite"/>Pretraining builds raw knowledge. The model can continue text but does not follow instructions yet</text>
<text x="450" y="250" text-anchor="middle" font-size="12" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.1509;0.1585;0.33;0.3376;1" dur="26.5s" repeatCount="indefinite"/>Supervised fine-tuning teaches the format: answer the question, follow the instruction</text>
<text x="450" y="250" text-anchor="middle" font-size="12" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.3376;0.3451;0.5167;0.5242;1" dur="26.5s" repeatCount="indefinite"/>Preference tuning shapes behavior: helpful, harmless, honest, using ranked answers</text>
<text x="450" y="250" text-anchor="middle" font-size="12" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.5242;0.5318;0.7033;0.7109;1" dur="26.5s" repeatCount="indefinite"/>Evaluation decides whether it is good enough, before real users see it</text>
<text x="450" y="250" text-anchor="middle" font-size="12" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.7109;0.7184;0.89;0.8975;1" dur="26.5s" repeatCount="indefinite"/>Deployed models are monitored. Feedback and new data start the next training round</text>
<g opacity="0"><animateMotion dur="26.5s" repeatCount="indefinite" calcMode="linear" keyPoints="0;0;1;1" keyTimes="0;0.1509;0.2017;1" path="M95 135 L270 135"/><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.1509;0.1566;0.1961;0.2017;1" dur="26.5s" repeatCount="indefinite"/><circle r="7" fill="#e08a1e" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="26.5s" repeatCount="indefinite" calcMode="linear" keyPoints="0;0;1;1" keyTimes="0;0.3376;0.3884;1" path="M270 135 L445 135"/><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.3376;0.3433;0.3827;0.3884;1" dur="26.5s" repeatCount="indefinite"/><circle r="7" fill="#e08a1e" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="26.5s" repeatCount="indefinite" calcMode="linear" keyPoints="0;0;1;1" keyTimes="0;0.5242;0.575;1" path="M445 135 L620 135"/><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.5242;0.5299;0.5694;0.575;1" dur="26.5s" repeatCount="indefinite"/><circle r="7" fill="#e08a1e" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="26.5s" repeatCount="indefinite" calcMode="linear" keyPoints="0;0;1;1" keyTimes="0;0.7109;0.7617;1" path="M620 135 L795 135"/><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.7109;0.7165;0.756;0.7617;1" dur="26.5s" repeatCount="indefinite"/><circle r="7" fill="#2e9b5f" stroke="#ffffff" stroke-width="2"/></g>
</svg>

**Answer:**

- **Pretraining** — the model learns to predict the next token over a
  huge, broad corpus of text, with no human-written labels at all (see
  §2). This is where the vast majority of compute and cost goes, and
  where general language ability and world knowledge come from.
- **Supervised fine-tuning (SFT)** — the pretrained model is further
  trained on a much smaller set of human-written example conversations
  (a prompt and a high-quality response), teaching it to behave like an
  assistant that follows instructions, instead of just completing text
  the way pretraining alone would.
- **Preference alignment (RLHF/DPO)** — a further pass that tunes the
  model toward responses humans actually *prefer*, not just responses
  that look like the SFT examples (see §4) — this is where behaviors
  like refusing harmful requests or being appropriately concise get
  reinforced.
- **(Optional) task-specific fine-tuning** — what most people mean by
  "fine-tuning" in a product context: taking that already-aligned model
  and adapting it further on your own narrow data (§3-5).

!!! success "The exam/interview framing"

    A model you call via an API has already been through the first
    three stages by the provider. "Fine-tuning" in a job description
    almost always means the fourth stage — adapting an already-capable
    model to a narrower task, not training one from scratch.

## 2. "What is pretraining actually learning, and why does it need so much data and compute?"

**Answer:**

- The training objective is deceptively simple: given a huge amount of
  real text, predict the next token at every position (see
  [How LLMs Actually Work §1](how-llms-actually-work.md#1-what-actually-happens-between-sending-a-prompt-and-getting-a-response-back)
  for the mechanism this is actually running).
- It's **self-supervised** — the "label" for every training example is
  just the next word in text that already exists, so no human has to
  hand-label anything. That's exactly why it can scale to a huge corpus:
  the entire readable internet and more becomes usable training data
  with zero manual annotation.
- To get good at this one narrow-sounding task at genuinely massive
  scale, the model has to implicitly absorb grammar, facts, reasoning
  patterns, and style — predicting the next word of a physics textbook
  well enough to be consistently right requires something that behaves
  a lot like understanding physics, even though "understand physics"
  was never the stated goal.
- This is also why pretraining has a **knowledge cutoff**: whatever
  happened after the training corpus was collected simply isn't in
  there to learn from — a fact covered in the hallucination page.

## 3. "What's the actual difference between prompting, RAG, and fine-tuning — when do you really need to fine-tune?"

**Answer:**

- These solve three genuinely different problems, and the single most
  common mistake is reaching for fine-tuning to fix something prompting
  or retrieval would fix more cheaply.
- **Prompting** changes *instructions* for one call — use it for
  anything expressible as "here's what I want you to do," which is most
  tasks.
- **RAG** changes what *facts/knowledge* the model has access to for one
  call (see [RAG & Vector Databases](../rag-and-retrieval/rag-pipelines-and-chunking.md)) — use
  it when the model needs information it wasn't trained on, or
  information that changes over time.
- **Fine-tuning** changes the model's *underlying behavior* — its
  default tone, its output format, a narrow skill it doesn't reliably
  do out of the box — use it when that behavior needs to be consistent
  across every call without re-stating a long instruction every time, or
  when the task is too subtle to fully specify in a prompt (matching a
  very particular writing style from hundreds of examples, rather than a
  describable rule).
- The misconception worth correcting explicitly: fine-tuning is a poor,
  expensive way to teach a model new *facts* — those facts get baked
  into weights in a way that's hard to verify, hard to update, and
  doesn't give you a citation back to a source. RAG is almost always the
  right tool for "the model needs to know X," and fine-tuning is the
  right tool for "the model needs to consistently behave like Y."

| | Changes | Good for | Cost to maintain |
|---|---|---|---|
| Prompting | Instructions, per call | Most tasks — the default starting point | Free to iterate, but repeated on every call |
| RAG | Available facts, per call | Knowledge that's large, changes over time, or needs citations | Needs a retrieval pipeline, but facts stay current and verifiable |
| Fine-tuning | The model's default behavior | Consistent tone/format/narrow skill, compressing a long repeated prompt | Needs training data and a retraining pass to update |

## 4. "What is RLHF, mechanically, and why not just supervised fine-tune on only the best examples?"

**Answer:**

- Supervised fine-tuning alone only teaches the model to imitate the
  *specific examples* it was shown — it has no signal about *why* one
  plausible response is better than another similarly plausible one.
- **RLHF (Reinforcement Learning from Human Feedback)** adds that
  signal in two steps: first, train a separate **reward model** on human
  preference data — pairs of responses where a person judged "A is
  better than B" — so the reward model learns to score any response's
  quality. Then, use that reward model to further train the main model
  via reinforcement learning (commonly PPO), nudging it to produce
  outputs the reward model scores highly.
- The reason this works better than collecting more labeled "ideal"
  answers directly: humans are much more reliable at *relative*
  judgments ("which of these two is better") than at producing or
  scoring an absolute "ideal" response from scratch — comparison is an
  easier, more consistent task to crowdsource at scale.
- **DPO (Direct Preference Optimization)** is a newer, simpler
  alternative that skips training a separate reward model and the RL
  loop entirely — it optimizes the model directly on the same
  preference pairs using a more direct loss function, reaching a similar
  effect with meaningfully less infrastructure and instability than
  full RLHF.

## 5. "What is LoRA, and why does it matter practically for fine-tuning?"

**Answer:**

- **Full fine-tuning** updates every single weight in the model — for a
  model with tens of billions of parameters, that means enough GPU
  memory to hold the full model, its gradients, and optimizer state all
  at once, and a full new copy of the model's weights for every separate
  task you fine-tune for.
- **LoRA (Low-Rank Adaptation)** freezes the original model's weights
  entirely and instead trains a small pair of additional low-rank
  matrices injected alongside each frozen weight matrix — the frozen
  weights never change; only this small add-on does.
- This cuts the number of trainable parameters by orders of magnitude
  (often under 1% of the full model), which means fine-tuning that
  would otherwise need a multi-GPU cluster can run on a single GPU, and
  storing a fine-tuned "version" per task means storing just the small
  LoRA adapter, not a full duplicate copy of the entire model.
- The practical consequence: a team can maintain many narrow,
  task-specific adapters cheaply, swapping which one sits on top of the
  same shared frozen base model at inference time, instead of hosting a
  full separate fine-tuned model per task.

**Likely follow-up — "what's the risk of fine-tuning at all?"**

- **Catastrophic forgetting** — fine-tuning hard on a narrow dataset can
  degrade the model's broader general ability, since the weights are
  being pulled toward the new, narrow distribution of examples.
- This is one more reason LoRA's lighter touch (and techniques like
  mixing in some general-purpose data during fine-tuning) matter in
  practice — a full, aggressive fine-tune is the fastest way to end up
  with a model that's great at the one task and worse at everything
  else than the base model was.

| Pros | Cons / Trade-offs |
|---|---|
| LoRA cuts fine-tuning cost and GPU requirements by orders of magnitude | A slightly weaker fit than full fine-tuning on the hardest adaptation tasks |
| Small adapters mean many task-specific variants without duplicating the full model | Still needs real, well-curated training data — not a free lunch over prompting |
| DPO skips the reward-model + RL infrastructure RLHF needs | Fine-tuning any kind risks catastrophic forgetting if not managed carefully |

## 6. "What does the training lifecycle look like for today's reasoning models, and where does fine-tuning fit?"

**Answer:**

- The first three stages (pretraining, SFT, preference alignment) are
  still the base. Newer reasoning models add a further
  reinforcement-learning stage that rewards correct final answers on
  checkable tasks such as math and code. This is why they learn to
  "think" before answering. See [Reasoning Models](reasoning-models.md).
- For your own adaptation, the common route is an open-weight model
  (for example the Qwen, gpt-oss or Mistral families, at the time of
  writing) tuned with LoRA, often combined with
  [quantization (QLoRA)](../models-and-deployment/quantization-and-local-models.md)
  to fit one GPU.
- Hosted fine-tuning of closed frontier models is offered by some
  vendors and not others, and often only for older or smaller models.
  Check the vendor's page before planning around it.
- Strong prompting plus
  [context engineering](../prompting-and-context/context-engineering-and-agent-memory.md)
  now covers many cases that needed fine-tuning a few years ago. Try
  those first, and measure with an
  [evaluation set](../evaluation-and-operations/evaluating-llm-output.md).
- AI-assisted workflow note: interviewers often ask "would you fine-tune
  here?" Answer with the order prompting, then RAG, then fine-tuning, and
  name the eval you would use to justify the step.

## 7. Interview Questions You're Likely to Get Asked

**Lifecycle**

- "What stages does a model go through before it reaches an API?" — expects pretraining, SFT, preference alignment ([§1](#1-what-are-the-actual-stages-a-model-goes-through-before-its-the-thing-you-call-via-an-api)).
- "Why is pretraining self-supervised?" — expects the label is the next token in existing text, so no manual labeling ([§2](#2-what-is-pretraining-actually-learning-and-why-does-it-need-so-much-data-and-compute)).
- "How do reasoning models get trained differently?" — expects an extra reinforcement-learning stage on checkable rewards ([§6](#6-what-does-the-training-lifecycle-look-like-for-todays-reasoning-models-and-where-does-fine-tuning-fit)).

**Choosing a technique**

- "Prompting, RAG or fine-tuning?" — expects prompts for instructions, RAG for facts, fine-tuning for consistent behavior ([§3](#3-whats-the-actual-difference-between-prompting-rag-and-fine-tuning-when-do-you-really-need-to-fine-tune)).
- "Can you teach a model new facts by fine-tuning?" — expects it is a poor fit: hard to verify or update, no citations, so use RAG ([§3](#3-whats-the-actual-difference-between-prompting-rag-and-fine-tuning-when-do-you-really-need-to-fine-tune)).

**Methods**

- "What is RLHF and why use it over plain SFT?" — expects a reward model from human comparisons, then reinforcement learning, because ranking is easier than writing ideal answers ([§4](#4-what-is-rlhf-mechanically-and-why-not-just-supervised-fine-tune-on-only-the-best-examples)).
- "How does DPO differ from RLHF?" — expects direct optimization on preference pairs with no reward model or RL loop ([§4](#4-what-is-rlhf-mechanically-and-why-not-just-supervised-fine-tune-on-only-the-best-examples)).
- "Why LoRA?" — expects frozen base weights, small trainable adapters, one GPU, cheap per-task adapters ([§5](#5-what-is-lora-and-why-does-it-matter-practically-for-fine-tuning)).
- "What is catastrophic forgetting?" — expects narrow fine-tuning degrading general ability ([§5](#5-what-is-lora-and-why-does-it-matter-practically-for-fine-tuning)).

---

## Code Samples

No dedicated code samples for this page — it's training-process
background, not a runnable system.
