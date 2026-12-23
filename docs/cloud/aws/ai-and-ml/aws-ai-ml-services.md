---
title: "AWS AI & ML Services: Which One for Which Job"
---

# AWS AI & ML Services: Which One for Which Job

AWS has many AI services, and exam questions often list four of them
with similar-sounding names. The fastest way to sort them is by two
questions:

- **What goes in, and what comes out?** Audio → text, image → labels,
  PDF → table.
- **How much ML (Machine Learning) work do you own?** None (call an API),
  some (customize a foundation model) or all of it (train your own
  model).

!!! note "Version"

    Checked against AWS documentation in December 2026.

    - **SageMaker was renamed Amazon SageMaker AI** on December 3, 2024.
      The name "Amazon SageMaker" now means the wider data, analytics and
      AI platform, including SageMaker Unified Studio. The API names did
      not change.
    - **No longer open to new customers:**
        - **Amazon Fraud Detector** (since November 7, 2025).
        - **Amazon Kendra.** AWS suggests Bedrock Knowledge Bases.
        - **Amazon Augmented AI (A2I).**

      Existing customers can keep using them, and older exam questions
      still mention them, so they are covered here.

## 1. "What are the three layers of AWS AI services?"

**Answer:**

| Layer | What you do | Services |
|---|---|---|
| **AI services** (ready-made) | Call an API. No ML knowledge needed. | Transcribe, Polly, Translate, Comprehend, Textract, Lex, Rekognition, Personalize |
| **Generative AI platform** | Use and customize foundation models through an API | Amazon Bedrock |
| **ML platform** | Build, train and host your own models | Amazon SageMaker AI |
| **Infrastructure** | Rent the hardware | GPU EC2 instances, AWS Trainium (training chips), AWS Inferentia (inference chips) |

- A **foundation model (FM)** is a large model pretrained on huge
  amounts of data, which you use as-is or adapt. Large language models
  (LLMs) are one kind. See
  [LLM APIs and Providers](../../../ai-llm/apis-and-gateway/llm-apis-and-providers.md).
- Exam rule: **pick the highest layer that does the job.** A question
  about "transcribe calls" doesn't need SageMaker.

## 2. "Bedrock or SageMaker AI?"

**Answer:** Bedrock gives you **someone else's foundation model through
an API**. SageMaker AI is for **your own model**, from data to training
to a hosted endpoint.

- **Amazon Bedrock**
    - A fully managed, serverless way to call foundation models from
      several AI companies through one API. You never manage a GPU.
    - **Knowledge Bases**: managed RAG (Retrieval-Augmented Generation),
      which retrieves your documents and adds them to the prompt. The
      pipeline is explained in
      [Pinecone & Weaviate §2](../../../ai-llm/rag-and-retrieval/pinecone-and-weaviate-in-practice.md#2-what-does-a-complete-rag-pipeline-look-like-independent-of-the-database).
    - **Guardrails**: filters for harmful content, denied topics and PII
      (Personally Identifiable Information) on both input and output.
    - **Agents and AgentCore**: let a model call tools and APIs to
      finish multi-step tasks.
    - **Customization**: fine-tuning and other adaptation of supported
      models. See
      [Domain Adaptation & Fine-Tuning](../../../ai-llm/models-and-deployment/domain-adaptation-and-fine-tuning-in-practice.md).
- **Amazon SageMaker AI**
    - The whole ML lifecycle:
        - data labelling and preparation
        - notebooks
        - distributed training and hyperparameter tuning
        - model registry and pipelines (MLOps), see
          [MLOps](../../../machine-learning/mlops-experiment-tracking-and-deployment.md)
        - hosted inference endpoints
    - Pick it for a custom model, for example demand forecasting on your
      own tabular data, or when you need full control of training.
- **Cost:**
    - Bedrock charges per input and output token, or a fixed hourly
      price for provisioned throughput.
    - SageMaker AI charges per instance-hour for notebooks, training
      jobs and endpoints. An endpoint left running bills all month.

## 3. "Which language, speech or document service turns what into what?"

**Answer:** Name the input and output, and the service follows.

| Service | Input → Output | Exam clue |
|---|---|---|
| **Transcribe** | Audio or video → text | Speech-to-text, separate speakers (*speaker diarization*), PII redaction, call analytics |
| **Polly** | Text → speech | Text-to-speech, lifelike voices, SSML (Speech Synthesis Markup Language) for pauses and pronunciation |
| **Translate** | Text in language A → text in language B | Neural machine translation |
| **Comprehend** | Text → insights | Sentiment, entities, key phrases, language detection, PII detection, topic modelling |
| **Textract** | Scanned document, PDF or image → structured data | OCR (Optical Character Recognition) **plus** forms, tables, invoices, receipts, ID documents |
| **Lex** | Typed or spoken input → user's intent + details (*slots*) | Chatbots and phone menus (IVR, Interactive Voice Response); the same technology as Alexa |

- **Chaining is common.** A call-centre pipeline: Transcribe (audio →
  text) → Comprehend (text → sentiment) → Translate if needed.
- **Cost** is per unit of input:
    - Transcribe: per second of audio.
    - Polly and Translate: per character.
    - Comprehend: per 100-character unit.
    - Textract: per page.

## 4. "Which vision, search and recommendation service fits?"

**Answer:**

- **Amazon Rekognition**: image and video analysis.
    - Objects, scenes, faces, content moderation, celebrity
      recognition, and text in photos.
    - **Face Liveness** checks a real person is in front of the camera.
    - Works on stored and streaming video.
- **Amazon Textract**, not Rekognition, for documents: forms, tables
  and invoices. Rekognition can read words in a photo, such as a street
  sign, but not the structure of a form.
- **Amazon Kendra** (closed to new customers): enterprise search across
  company documents through connectors. Its GenAI index can feed
  Bedrock Knowledge Bases. **For new builds, use Bedrock Knowledge
  Bases.**
- **Amazon Personalize**: real-time recommendations ("customers also
  bought") trained on your users' interaction data, without building a
  recommender yourself.
- **Amazon Fraud Detector** (closed to new customers): fraud scoring
  for sign-ups and payments. AWS suggests SageMaker AI, AutoGluon or
  AWS WAF instead.
- **Amazon Augmented AI (A2I)** (closed to new customers): sends
  low-confidence predictions to human reviewers. It has built-in
  workflows for Textract and Rekognition, and custom ones for your own
  models.

## 5. "How do you tell the look-alikes apart?"

**Answer:**

1. **Transcribe vs Comprehend.** Transcribe gets the *words* out of
   the audio. Comprehend works out what the words *mean*.
2. **Rekognition vs Textract.** Photos, video, faces, moderation →
   Rekognition. Forms, tables, invoices, PDFs → Textract.
3. **Lex vs Bedrock.**
    - Lex: a fixed-task bot with known intents ("book a room", "check
      balance").
    - Bedrock: open-ended answers, RAG or agents.
4. **Bedrock vs SageMaker AI.** Someone else's foundation model
   through an API → Bedrock. Train or host your own model → SageMaker
   AI.
5. **Comprehend vs Bedrock** for sentiment.
    - Comprehend: a fixed, cheap, well-defined analysis at scale.
    - Bedrock: when you need free-form reasoning or a custom output
      shape.
6. **Polly vs Transcribe.** They are opposites. **P**olly **P**roduces
   speech. **T**ranscribe **T**akes speech in.

!!! tip "Memory aid: sort by senses"

    Picture one assistant with senses:

    - **Ears** = Transcribe (hear) · **Mouth** = Polly (speak)
    - **Eyes** = Rekognition (see photos) · **Reading glasses** =
      Textract (read forms)
    - **Brain** = Comprehend (understand text) · **Interpreter** =
      Translate
    - **Receptionist** = Lex (handles fixed requests) · **Shopkeeper**
      = Personalize (suggests products)

    Behind the assistant: **Bedrock** rents it a ready-made brain;
    **SageMaker AI** is the school where you train your own.

### Gotchas

- **Some names have changed.** "SageMaker" in an older question means
  today's SageMaker AI.
- **Closed services can still appear as answers.** Fraud Detector,
  Kendra and A2I are closed to new customers. In real projects choose
  the replacement; in an exam, still answer the service that fits the
  description.
- **The PII features differ by service:**
    - Comprehend *detects* PII in text.
    - Transcribe can *redact* it from transcripts, at an extra charge.
    - Bedrock Guardrails filter it in model input and output.
- **Avoid SageMaker AI when an AI service already fits.** Training
  your own OCR model on SageMaker AI is a distractor when Textract
  exists.

## 6. Self-test

Answer each one from memory before opening it. The method is explained in
[How to Learn & Remember](../exam-prep/how-to-learn-and-remember.md).

??? question "A bank wants to pull totals, dates and line items out of thousands of scanned invoices. Which service?"

    **Textract**, which is built for invoices and receipts. Rekognition
    reads loose text in photos but not the structure of a document.

??? question "Customer-support calls must be converted to text, then scored as positive or negative. Which two services, in order?"

    **Transcribe** (audio → text), then **Comprehend** (text →
    sentiment).

??? question "A startup wants a chatbot that answers questions from its internal PDFs using a foundation model, without managing GPUs or a vector database. Which service and feature?"

    **Bedrock Knowledge Bases**, which is managed RAG. Kendra is closed
    to new customers, and SageMaker AI would mean hosting a model
    yourself.

??? question "A hotel wants a phone menu where callers say 'book a room for Friday' and the system fills in the date. Which service?"

    **Lex.** It finds the intent (book a room) and fills in the slot
    (Friday). Add Polly if the replies must be spoken in a custom voice.

??? question "A retailer wants to train a custom demand-forecasting model on its own sales history, with full control over the algorithm. Which service?"

    **SageMaker AI.** It's a custom model on your own tabular data.
    Bedrock is for using foundation models, not training your own
    forecasting model.

??? question "A social app must automatically block uploaded images that contain unsafe content. Which service?"

    **Rekognition** content moderation.

## 7. Interview Questions You're Likely to Get Asked

**Choosing a layer**

- "When would you use Bedrock instead of hosting an open-weights model
  on SageMaker AI?" — expects: Bedrock when a managed model fits and
  you don't want to manage GPUs; SageMaker AI when you need a custom or
  unsupported model, full control of the serving stack, or steady
  high-volume traffic. [§2](#2-bedrock-or-sagemaker-ai)
- "Would you use Comprehend or an LLM for sentiment analysis?" —
  expects: Comprehend for a fixed, high-volume, cheap analysis; an LLM
  for nuance or a custom output; the trade-off is cost and
  predictability. [§5](#5-how-do-you-tell-the-look-alikes-apart)

**Pipelines**

- "Design a pipeline that turns recorded calls into searchable,
  sentiment-tagged transcripts." — expects: S3 upload → Transcribe
  (with speaker diarization and PII redaction) → Comprehend → store and
  index the results. [§3](#3-which-language-speech-or-document-service-turns-what-into-what)
- "How do you handle low-confidence document extraction?" — expects:
  a confidence threshold that sends those items to human review (A2I
  for existing users, or your own review queue).
  [§4](#4-which-vision-search-and-recommendation-service-fits)

**AI-assisted work**

- "How do you use AI tools when building on these services?" —
  expects: AI assistants are good at drafting boto3 calls and IAM
  policies, but always check each service's current availability and
  its pricing unit against AWS docs. Services get renamed and closed
  (SageMaker AI, Kendra), and AI tools often miss that.

## Code Samples

No dedicated code samples for this page. For hands-on LLM API code, see
[LLM APIs and Providers](../../../ai-llm/apis-and-gateway/llm-apis-and-providers.md).
For practice questions, use the
[Exam Generator](../../../exams/generator/index.html) in "AWS service
deep dive" mode.
