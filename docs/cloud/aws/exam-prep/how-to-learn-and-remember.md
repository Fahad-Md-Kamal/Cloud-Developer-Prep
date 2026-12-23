---
title: "How to Learn and Remember AWS Topics"
---

# How to Learn and Remember AWS Topics

Reading something until it feels familiar is not learning it. What makes
knowledge stick is **pulling it out of your memory again and again, with
gaps in between**. Everything on this page builds on that one idea.

- It is written for preparing several AWS certifications one after
  another, but the method works for any technical topic.
- The techniques come from well-replicated learning research (testing
  effect, spacing effect, interleaving, elaboration, dual coding). The
  page names each so you can look it up.
- It does not cover exam logistics (booking, scoring, retakes). See the
  [SAA-C03 Domain Review Index](saa-c03-exam-prep-index.md) for
  exam content.

## 1. "What actually makes something stick in memory?"

**Answer:**

- **Retrieval (the testing effect):** each time you recall a fact
  *without looking*, the memory gets stronger. Recalling beats re-reading
  by a wide margin, even when recall fails.
- **Spacing:** memory fades along a "forgetting curve". Reviewing just as
  you start to forget resets the curve higher and flatter. Three short
  sessions spread over a week beat one long session.
- **Effort is the signal ("desirable difficulty"):** if studying feels
  easy, you are probably re-reading. If it feels a bit hard (you have to
  dig for the answer), memory is being built.
- **Meaning beats repetition:** a fact linked to a *reason* ("Global
  Accelerator fails over fast *because* the IP never changes, so no DNS
  cache is involved") is far easier to recall than a bare fact.
- **Sleep consolidates:** the brain stores the day's learning during
  sleep. A short review before bed and a quick recall the next morning
  is a cheap win.

## 2. "Why does re-reading my research notes feel productive but not stick?"

**Answer:**

- **The fluency illusion:** familiar text reads smoothly, and the brain
  mistakes "I recognize this" for "I know this". The exam asks you to
  *produce* or *choose under pressure*, not to recognize.
- **AI answers make this worse:** a Gemini or Claude answer is
  well-organized and complete, so it feels learned on first read. You did
  none of the work, so little is stored.
- **Fix:** after reading, close it and write down what you remember,
  then check the gaps. The gaps are what you actually study.

## 3. "How should I study one new AWS service?"

Use the same six steps for every service. The order matters: understand
before you memorize, and memorize only what you understand.

**Answer:**

1. **Problem first (understand):** write one sentence: *what problem
   does this service solve, and what did people do before it?* If you
   can't, you don't understand it yet.
2. **Mechanism (understand):** how does it work under the hood? Draw a
   box-and-arrow sketch from memory: user → edge → backbone → endpoint.
   Drawing it yourself (dual coding: words plus picture) beats looking at
   a diagram.
3. **Contrast with neighbours (understand):** list the 2–3 services it
   gets confused with and the *one* clue that picks each. Exams are built
   from these contrasts, not from definitions. Example: Global
   Accelerator vs CloudFront vs Route 53.
4. **Compress (memorize):** squeeze the service into a one-line anchor
   plus a few paired gotchas. See the
   [Global Accelerator memory aid](../networking/caching-layers-and-global-accelerator.md#global-accelerator).
5. **Retrieve (memorize):** close everything and answer questions:
   the page's self-test, then 5–10 generated questions in the
   [Exam Generator](../../../exams/generator/index.html) using
   "AWS service deep dive". Write down every miss.
6. **Apply (make it last):** do one small hands-on task (create it, break
   it, look at the bill). One real `aws` CLI command you ran is worth ten
   paragraphs read.

## 4. "How do I memorize lists like the S3 storage classes?"

**Answer:**

- **Chunk first:** the brain holds about 4 items at once. Split a list of
  ten into 3–4 named groups. The
  [S3 storage class memory aid](../storage/storage-and-observability.md#storage-classes)
  turns 10 classes into 4 groups: everyday, infrequent, archive, special.
- **Hang it on an order you already know:** sort by price, speed or
  temperature (hot → cold). Then one rule ("colder = cheaper to store,
  dearer to read") regenerates most details.
- **Acronyms and sentences:** first letters (S-E-I → S-O → I-F-D → R-O)
  work for fixed lists. Silly or vivid sentences stick better than
  sensible ones.
- **Memory palace (method of loci):** for longer lists, place each item
  at a spot along a route you know (front door = Standard, hallway =
  Intelligent-Tiering ...). Walk the route to recall. Strange images
  work best.
- **Don't memorize what you can derive:** if you understand *why* One
  Zone-IA is cheaper (one AZ, less redundancy), you don't need to store
  it as a separate fact.

## 5. "How do I turn AI research (Gemini, Claude) into learning, not just reading?"

**Answer:**

- **Make the AI test you, not tell you:** ask "Quiz me with 5
  scenario questions on X. Don't give answers until I reply." Answering
  is retrieval. Reading an answer is not.
- **Explain it back:** write your own explanation and ask the AI to find
  mistakes and gaps (the Feynman technique: if you can't explain it
  simply, you don't understand it yet).
- **Ask "why?" after each fact (elaborative interrogation):** "Why can't
  WAF attach to Global Accelerator?" (Answer: WAF inspects HTTP at Layer
  7, while Global Accelerator only forwards TCP/UDP at Layer 4.) The
  reason is easier to remember than the rule.
- **Verify before you save:** AI notes are confident but sometimes
  wrong or out of date. Check numbers, limits and "always/never" claims
  against AWS docs. On this site, two claims in a pasted Global
  Accelerator note could not be confirmed and were left out.
- **Save the compressed version, not the transcript:** a one-line anchor
  plus your missed questions is worth more than a page of copied prose.

## 6. "How do I schedule reviews across several certifications?"

**Answer:**

- **Expanding intervals:** review a topic after about 1 day, 3 days, 7
  days, then 3 weeks. Only re-test; don't re-read unless you missed it.
- **Keep a miss log:** one list of every question you got wrong, with
  the one-line reason. Review the log, not whole chapters. It shrinks as
  you master things.
- **Leitner boxes (simple flashcards):** box 1 = review daily, box 2 =
  every 3 days, box 3 = weekly. A correct answer moves a card up a box;
  a miss sends it back to box 1. Anki does this automatically.
- **Interleave:** mix services in one session (S3, then EC2, then
  Route 53) instead of 50 S3 questions in a row. It feels harder and
  produces better exam performance, because the exam mixes topics too and
  you must first work out *which* service a question is about.
- **Reuse overlap between certs:** core services (IAM, VPC, S3, EC2)
  appear in almost every AWS certification. Each new cert re-tests old
  material at a deeper level, which is spaced review for free.

## 7. "What daily habits make the biggest difference?"

**Answer:**

- **Short, focused blocks:** 25–50 minutes, then a break. Attention, and
  so memory, drops in long sessions.
- **Start each session with recall:** spend 5 minutes recalling
  yesterday's topic before starting a new one.
- **Teach it:** explain a service out loud as if to a junior engineer.
  Where you stumble is where your understanding has a hole.
- **Sleep:** cutting sleep to study more usually loses more memory than
  it gains.
- **Tie it to your work:** link each service to a system you have built
  or used ("where would Global Accelerator sit in our architecture?").
  Personal links make memories easier to find.

## 8. "How do I know I've really learned a topic?"

These are rules of thumb, not official benchmarks.

**Answer:**

- You can explain the problem, mechanism and main contrast **without
  notes**, in under two minutes.
- You score about 80% or more at Intermediate difficulty in the
  [Exam Generator](../../../exams/generator/index.html), **on two
  different days**.
- You can say *why* each wrong option in a scenario question is wrong,
  not just which one is right.
- Your miss log for that topic is empty or holds only fresh items.

## Code Samples

No dedicated code samples for this page. For retrieval practice, use the
[Exam Generator](../../../exams/generator/index.html) (any topic, any
AWS service or certification) and the
[SAA-C03 Mock Exams](saa-c03-mock-exams.md).
