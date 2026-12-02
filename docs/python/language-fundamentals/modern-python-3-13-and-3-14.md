---
title: "What's New in Python 3.13 & 3.14: Free-Threading, t-strings, Deferred Annotations & More"
---

# What's New in Python 3.13 & 3.14: Free-Threading, t-strings, Deferred Annotations & More

The recent changes that affect how real code is written and run, with the
reasoning behind each. Not a full changelog. Builds on
[Python Implementations](python-implementations.md) (CPython),
[Python's Execution Model](pythons-execution-model.md), and
[Threading & the GIL](../concurrency/threading-and-the-gil.md).

!!! note "Version"
    Python 3.14 was released on 7 October 2025. Newer releases follow each
    October, so check the
    [official "What's New"](https://docs.python.org/3/whatsnew/) for
    the version you run, and for anything that has changed since. The
    features below were confirmed against the 3.14 documentation and
    release notes unless a line says otherwise.

## 1. "What is the GIL, and what does free-threaded Python change?"

<svg viewBox="0 0 900 400" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Live view of threads with the GIL and in a free-threaded build: with the GIL only one thread runs Python code at a time, while free-threaded threads run on all cores together" style="width:100%;max-width:900px;height:auto;display:block;margin:0 auto;font-family:sans-serif">
<rect x="6" y="6" width="436" height="330" rx="10" fill="#fdf4f3" stroke="#d9534f"/>
<rect x="458" y="6" width="436" height="330" rx="10" fill="#f2faf5" stroke="#3f8f5a"/>
<circle cx="289.44" cy="368" r="6" fill="#d9534f" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="372.72" cy="368" r="6" fill="#2f6fdd" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="456" cy="368" r="6" fill="#2e9b5f" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="539.28" cy="368" r="6" fill="#e08a1e" stroke="#ffffff" stroke-width="1.5"/>
<path d="M320 185 L340 185" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M77 84 L275 185 L385 185" fill="none" stroke="#d9534f" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M529 84 L825 84" fill="none" stroke="#d9534f" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M77 150 L275 185 L385 185" fill="none" stroke="#2f6fdd" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M529 150 L825 150" fill="none" stroke="#2f6fdd" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M77 216 L275 185 L385 185" fill="none" stroke="#2e9b5f" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M529 216 L825 216" fill="none" stroke="#2e9b5f" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M77 282 L275 185 L385 185" fill="none" stroke="#e08a1e" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M529 282 L825 282" fill="none" stroke="#e08a1e" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<rect x="22" y="60" width="110" height="48" rx="8" fill="#ffffff" stroke="#bbb"/>
<text x="77" y="88" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Thread 1</text>
<rect x="474" y="60" width="110" height="48" rx="8" fill="#ffffff" stroke="#bbb"/>
<text x="529" y="88" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Thread 1</text>
<rect x="770" y="60" width="110" height="48" rx="8" fill="#ffffff" stroke="#3f8f5a"/>
<text x="825" y="88" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Core 1</text>
<rect x="22" y="126" width="110" height="48" rx="8" fill="#ffffff" stroke="#bbb"/>
<text x="77" y="154" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Thread 2</text>
<rect x="474" y="126" width="110" height="48" rx="8" fill="#ffffff" stroke="#bbb"/>
<text x="529" y="154" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Thread 2</text>
<rect x="770" y="126" width="110" height="48" rx="8" fill="#ffffff" stroke="#3f8f5a"/>
<text x="825" y="154" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Core 2</text>
<rect x="22" y="192" width="110" height="48" rx="8" fill="#ffffff" stroke="#bbb"/>
<text x="77" y="220" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Thread 3</text>
<rect x="474" y="192" width="110" height="48" rx="8" fill="#ffffff" stroke="#bbb"/>
<text x="529" y="220" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Thread 3</text>
<rect x="770" y="192" width="110" height="48" rx="8" fill="#ffffff" stroke="#3f8f5a"/>
<text x="825" y="220" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Core 3</text>
<rect x="22" y="258" width="110" height="48" rx="8" fill="#ffffff" stroke="#bbb"/>
<text x="77" y="286" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Thread 4</text>
<rect x="474" y="258" width="110" height="48" rx="8" fill="#ffffff" stroke="#bbb"/>
<text x="529" y="286" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Thread 4</text>
<rect x="770" y="258" width="110" height="48" rx="8" fill="#ffffff" stroke="#3f8f5a"/>
<text x="825" y="286" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Core 4</text>
<rect x="230" y="150" width="90" height="70" rx="8" fill="#fbd6d3" stroke="#d9534f"/>
<text x="275" y="180.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">GIL</text>
<text x="275" y="197.5" text-anchor="middle" font-size="11" fill="#1a1a1a">one lock</text>
<rect x="340" y="150" width="90" height="70" rx="8" fill="#ffffff" stroke="#bbb"/>
<text x="385" y="180.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Core 1</text>
<text x="385" y="197.5" text-anchor="middle" font-size="11" fill="#1a1a1a">one at a time</text>
<text x="224" y="30" text-anchor="middle" font-size="14" font-weight="bold" fill="#a02622">Default build: the GIL</text>
<text x="676" y="30" text-anchor="middle" font-size="14" font-weight="bold" fill="#2e7d4f">Free-threaded build (3.14, officially supported)</text>
<text x="224" y="316" text-anchor="middle" font-size="12" font-weight="bold" fill="#a02622">Threads take turns holding the lock. CPU-bound threads gain nothing.</text>
<text x="676" y="316" text-anchor="middle" font-size="12" font-weight="bold" fill="#2e7d4f">Each thread runs on its own core. CPU-bound threads can speed up.</text>
<text x="299.44" y="372" text-anchor="start" font-size="11" fill="#1a1a1a">thread 1</text>
<text x="382.72" y="372" text-anchor="start" font-size="11" fill="#1a1a1a">thread 2</text>
<text x="466" y="372" text-anchor="start" font-size="11" fill="#1a1a1a">thread 3</text>
<text x="549.28" y="372" text-anchor="start" font-size="11" fill="#1a1a1a">thread 4</text>
<rect x="227" y="147" width="96" height="76" rx="10" fill="none" stroke="#d9534f" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.2204;0.2548;0.358;0.3924;1" dur="5.8151s" repeatCount="indefinite"/></rect>
<rect x="337" y="147" width="96" height="76" rx="10" fill="none" stroke="#d9534f" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.3465;0.3809;0.4841;0.5185;1" dur="5.8151s" repeatCount="indefinite"/></rect>
<rect x="767" y="57" width="116" height="54" rx="10" fill="none" stroke="#d9534f" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0;1;1;0;0" keyTimes="0;0.5601;0.7361;0.824;1;1;1;1;1;1" dur="1.1367s" repeatCount="indefinite"/></rect>
<rect x="225" y="145" width="100" height="80" rx="11" fill="none" stroke="#2f6fdd" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.0071;0.0424;0.1481;0.1834;1" dur="5.6738s" repeatCount="indefinite"/></rect>
<rect x="767" y="123" width="116" height="54" rx="10" fill="none" stroke="#2f6fdd" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0;1;1;0;0" keyTimes="0;0.3842;0.5601;0.824;1;1;1;1;1;1" dur="1.1367s" repeatCount="indefinite"/></rect>
<rect x="223" y="143" width="104" height="84" rx="12" fill="none" stroke="#2e9b5f" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.8123;0.8476;0.9534;0.9887;1" dur="5.6694s" repeatCount="indefinite"/></rect>
<rect x="767" y="189" width="116" height="54" rx="10" fill="none" stroke="#2e9b5f" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0;1;1;0;0" keyTimes="0;0.2082;0.3842;0.824;1;1;1;1;1;1" dur="1.1367s" repeatCount="indefinite"/></rect>
<rect x="221" y="141" width="108" height="88" rx="13" fill="none" stroke="#e08a1e" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.6502;0.6846;0.788;0.8225;1" dur="5.8032s" repeatCount="indefinite"/></rect>
<rect x="767" y="255" width="116" height="54" rx="10" fill="none" stroke="#e08a1e" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.0323;0.2082;0.7361;0.912;1" dur="1.1367s" repeatCount="indefinite"/></rect>
<g opacity="0"><animateMotion dur="5.8151s" begin="-0s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.3809;1" path="M77 84 L275 185 L385 185"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0305;0.3505;0.3809;1" dur="5.8151s" begin="-0s" repeatCount="indefinite"/><circle r="6" fill="#d9534f" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0172;0.3637;0.3809;1" dur="5.8151s" repeatCount="indefinite"/>thread 1</text></g>
<g opacity="0"><animateMotion dur="2.2733s" begin="-0s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.868;1" path="M529 84 L825 84"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0694;0.7986;0.868;1" dur="2.2733s" begin="-0s" repeatCount="indefinite"/><circle r="6" fill="#d9534f" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.044;0.824;0.868;1" dur="2.2733s" repeatCount="indefinite"/>thread 1</text></g>
<g opacity="0"><animateMotion dur="2.2733s" begin="-1.1367s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.868;1" path="M529 84 L825 84"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0694;0.7986;0.868;1" dur="2.2733s" begin="-1.1367s" repeatCount="indefinite"/><circle r="6" fill="#d9534f" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="5.6738s" begin="-1.1s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.3655;1" path="M77 150 L275 185 L385 185"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0292;0.3363;0.3655;1" dur="5.6738s" begin="-1.1s" repeatCount="indefinite"/><circle r="6" fill="#2f6fdd" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="2.2733s" begin="-0.2s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.868;1" path="M529 150 L825 150"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0694;0.7986;0.868;1" dur="2.2733s" begin="-0.2s" repeatCount="indefinite"/><circle r="6" fill="#2f6fdd" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="2.2733s" begin="-1.3367s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.868;1" path="M529 150 L825 150"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0694;0.7986;0.868;1" dur="2.2733s" begin="-1.3367s" repeatCount="indefinite"/><circle r="6" fill="#2f6fdd" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="5.6694s" begin="-2.2s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.365;1" path="M77 216 L275 185 L385 185"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0292;0.3358;0.365;1" dur="5.6694s" begin="-2.2s" repeatCount="indefinite"/><circle r="6" fill="#2e9b5f" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="2.2733s" begin="-0.4s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.868;1" path="M529 216 L825 216"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0694;0.7986;0.868;1" dur="2.2733s" begin="-0.4s" repeatCount="indefinite"/><circle r="6" fill="#2e9b5f" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="2.2733s" begin="-1.5367s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.868;1" path="M529 216 L825 216"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0694;0.7986;0.868;1" dur="2.2733s" begin="-1.5367s" repeatCount="indefinite"/><circle r="6" fill="#2e9b5f" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="5.8032s" begin="-3.3s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.3797;1" path="M77 282 L275 185 L385 185"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0304;0.3493;0.3797;1" dur="5.8032s" begin="-3.3s" repeatCount="indefinite"/><circle r="6" fill="#e08a1e" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="2.2733s" begin="-0.6s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.868;1" path="M529 282 L825 282"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0694;0.7986;0.868;1" dur="2.2733s" begin="-0.6s" repeatCount="indefinite"/><circle r="6" fill="#e08a1e" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="2.2733s" begin="-1.7367s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.868;1" path="M529 282 L825 282"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0694;0.7986;0.868;1" dur="2.2733s" begin="-1.7367s" repeatCount="indefinite"/><circle r="6" fill="#e08a1e" stroke="#ffffff" stroke-width="2"/></g>
</svg>

**Answer:** The GIL (Global Interpreter Lock) lets only one thread run
Python code at a time. The free-threaded build removes that limit, so
threads can run in parallel on several cores.

- **Why the GIL existed:** it keeps CPython's memory management (reference
  counting) simple and safe, at the cost of parallelism. See
  [Threading & the GIL](../concurrency/threading-and-the-gil.md) and the
  [memory model](python-internals-and-advanced-oop.md).
- **3.13:** an *experimental* free-threaded build (PEP 703) appeared, a
  separate build you install on purpose.
- **3.14:** free-threaded Python is *officially supported* (PEP 779). It is
  still an optional build, not the default. Its single-thread slowdown was
  reported at roughly 5 to 10 percent.
- **What you gain:** CPU-bound work in threads can use all cores without
  multiprocessing and without copying data between processes.
- **What to watch for:**
    - **Your code must be thread-safe.** The GIL used to hide some races
      (`counter += 1` was usually fine in practice). Without it, protect
      shared state with locks, or avoid sharing.
    - **C extension modules** must support free-threading. Many popular
      packages are working on it, so check each one you depend on.
    - **Single-threaded code** can be a little slower.
- **Choosing:** I/O-bound work still fits `asyncio` or threads. CPU-bound
  parallel work now has a new option beside `multiprocessing`. See
  [Choosing a Concurrency Model](../concurrency/choosing-a-concurrency-model.md)
  and [Multiprocessing in Practice](../concurrency/multiprocessing-in-practice.md).

## 2. "What is a t-string?" (3.14)

**Answer:** A *template string*. It looks like an f-string, but it does not
build a string. It gives your code the pieces, so you can process them
safely.

```python
name = "Robert'); DROP TABLE users;--"
t = t"SELECT * FROM users WHERE name = {name}"     # a Template object, not a str
# t.strings -> ('SELECT * FROM users WHERE name = ', '')
# t.interpolations -> the value of `name`, kept separate

def to_query(template):                             # your function decides how to combine them
    sql = "?".join(template.strings)                # placeholders instead of pasted values
    params = [i.value for i in template.interpolations]
    return sql, params
```

- **The problem it solves:** an f-string pastes values into text
  immediately. With untrusted values, that causes **injection** bugs (SQL,
  HTML, shell). A t-string keeps the fixed text and the inserted values
  apart until a function you choose combines them.
- **Uses:** safe SQL parameters, HTML escaping, logging with structured
  fields, shell commands.
- **A t-string is not safe by itself.** The safety comes from the function
  that consumes it. Libraries are adding support.
- Compare: [F-Strings](syntax-idioms-and-expressions.md#6-f-strings-formatted-string-literals).

## 3. "What changed about annotations?" (3.14)

**Answer:** Type annotations are no longer evaluated when the function or
class is defined. They are evaluated lazily, when something asks.

- **Before:** `def f(x: Node)` needed `Node` to exist at definition time.
  You had to write `"Node"` in quotes, or add
  `from __future__ import annotations`, for forward references.
- **3.14 (PEP 649 and 749):** annotations are stored and evaluated only on
  demand, so forward references just work, and importing is a little
  faster.
- **`annotationlib`** is the new module for reading annotations
  (for example in a framework that inspects hints).
- **Effect on libraries:** tools that read `__annotations__` directly may
  need updating to use the new helper. Frameworks such as Pydantic and
  FastAPI handle this for you.
- More on typing: [Static Typing in Depth](../types-and-data-modeling/static-typing-in-depth.md).

## 4. "What else is worth knowing?"

- **Multiple interpreters in the standard library (3.14,
  `concurrent.interpreters`, PEP 734):** several isolated Python
  interpreters in one process, each with its own state. Another route to
  parallelism with less overhead than separate processes.
- **Remote debugging (3.14, PEP 768):** `pdb` can attach to a running
  Python process, which is very useful for a stuck production service.
- **Experimental JIT (3.13, PEP 744):** an optional just-in-time compiler
  in CPython. It is off by default and the gains are modest so far. For
  other implementations see [Python Implementations](python-implementations.md).
- **Better interactive shell (3.13):** a new REPL (Read-Eval-Print Loop)
  with multi-line editing and color, and clearer error messages.
- **Version policy:** each release is supported for about five years, with
  a yearly release in October. Plan upgrades so you are never on an
  unsupported version.
- **Tooling around the language** is changing quickly too: faster
  installers and project managers such as `uv`, and new type checkers. See
  [Packaging & Dependency Management](../modules-and-packaging/packaging-and-dependency-management.md).

## 5. "How should I approach upgrading Python?"

**Answer:** Treat it as a routine, tested change, not a big event.

- **Read the release notes** for removed and deprecated features first.
  Run your tests with warnings turned into errors
  (`python -W error -m pytest`) on the new version.
- **Check dependencies:** each package needs wheels for the new version.
  Pin and test in CI on the old and new versions side by side.
- **Upgrade in steps,** one minor version at a time, rather than jumping
  several.
- **Containers:** change the base image tag, rebuild, run the suite. See
  [Production Container Images](../../cloud-devops/docker/docker-production-images.md).
- **Do not adopt free-threading by accident.** It is a separate build.
  Test your whole dependency set on it before relying on it.
- **AI-assisted code:** assistants trained before a release know little
  about it. They will not suggest t-strings or the new APIs, and may suggest
  patterns the new version makes unnecessary (such as quoting forward
  references). Verify against the official docs.

## 6. Interview Questions You're Likely to Get Asked

**Concurrency**

- "What is the GIL and why does it exist?" — expects one thread runs
  Python bytecode at a time, protecting reference counting (§1).
- "What does free-threaded Python change, and what are the risks?" —
  expects parallel threads, thread-safety of your code, extension support
  and a small single-thread cost (§1).
- "Threads, processes, asyncio, or free-threading: how do you choose?" —
  expects I/O-bound vs CPU-bound reasoning (§1).

**Language**

- "What is a t-string and what problem does it solve?" — expects a
  template object that keeps text and values separate, helping prevent
  injection (§2).
- "Why are forward references easier in 3.14?" — expects lazy annotation
  evaluation (§3).

## Code Samples

No dedicated code samples for this page. To see which build you run:

```python
import sys, sysconfig
print(sys.version)
print("free-threaded build:", bool(sysconfig.get_config_var("Py_GIL_DISABLED")))
# On a free-threaded build you can also check at runtime: sys._is_gil_enabled()
```
