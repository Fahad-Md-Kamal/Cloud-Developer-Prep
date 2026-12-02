---
title: "Iterators, Generators & Coroutines: The Protocols Behind Every for Loop"
---

# Iterators, Generators & Coroutines: The Protocols Behind Every for Loop

How Python loops really work, how a function can pause and resume, and
how that one idea grows into lazy pipelines and `async`/`await`. Builds on
[Python's Execution Model](pythons-execution-model.md) (frames and the
call stack) and [Syntax Idioms](syntax-idioms-and-expressions.md)
(comprehensions). The practical tools are in
[Collections & Itertools](../standard-library/collections-and-itertools.md).
The async side continues in [AsyncIO Internals](../concurrency/asyncio-internals.md).

## 1. "What actually happens in a for loop?"

**Answer:** Python asks the object for an *iterator*, then calls
`next()` on it until it raises `StopIteration`.

```python
# for x in items: print(x)   is roughly:
it = iter(items)                 # calls items.__iter__()
while True:
    try:
        x = next(it)             # calls it.__next__()
    except StopIteration:        # the signal that there is nothing left
        break
    print(x)
```

- **Iterable:** anything you can loop over. It has `__iter__()`, which
  returns an iterator. Lists, strings, dicts, files and ranges are
  iterables.
- **Iterator:** an object with `__next__()` (and an `__iter__()` that
  returns itself). It remembers where it is.
- **They are different:** a list is iterable, but it is not an iterator.
  `iter(my_list)` gives a *new* iterator each time, so you can loop over
  the same list twice.
- **Iterators are one-shot.** Once exhausted, they stay empty. Looping a
  generator a second time gives nothing. This is a very common bug.
- **Everything that consumes iterables uses this protocol:** `for`,
  `list()`, `sum()`, `in`, unpacking, `zip`, `sorted`, and `*args` calls.
- **Two-argument `iter(callable, sentinel)`** calls a function until it
  returns the sentinel: `for block in iter(lambda: f.read(8192), b"")`.

```python
class Countdown:                       # an iterable that makes a fresh iterator each time
    def __init__(self, start): self.start = start
    def __iter__(self):
        n = self.start
        while n > 0:
            yield n                    # a generator method is the easy way to write __iter__
            n -= 1
```

## 2. "What is a generator, and how can a function pause?"

<svg viewBox="0 0 760 330" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Live view of the generator protocol: the caller resumes a generator with next and send, the generator pauses at each yield and hands a value back, and close or return end it" style="width:100%;max-width:760px;height:auto;display:block;margin:0 auto;font-family:sans-serif">
<circle cx="110.04" cy="258" r="6" fill="#d9534f" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="181" cy="258" r="6" fill="#2f6fdd" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="375.16" cy="258" r="6" fill="#2e9b5f" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="513.88" cy="258" r="6" fill="#e08a1e" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="578.68" cy="258" r="6" fill="#8e44ad" stroke="#ffffff" stroke-width="1.5"/>
<path d="M200 145 L500 145" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M110 100 L620 100" fill="none" stroke="#d9534f" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M110 125 L620 125" fill="none" stroke="#2f6fdd" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M620 165 L110 165" fill="none" stroke="#2e9b5f" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M110 190 L620 190" fill="none" stroke="#e08a1e" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M620 205 L110 205" fill="none" stroke="#8e44ad" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<rect x="20" y="70" width="180" height="150" rx="8" fill="#e8f0fe" stroke="#4a6fa5"/>
<text x="110" y="123.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Caller</text>
<text x="110" y="140.5" text-anchor="middle" font-size="11" fill="#1a1a1a">for x in gen:</text>
<text x="110" y="157.5" text-anchor="middle" font-size="11" fill="#1a1a1a">next(gen)</text>
<text x="110" y="174.5" text-anchor="middle" font-size="11" fill="#1a1a1a">gen.send(v)</text>
<rect x="500" y="70" width="240" height="150" rx="8" fill="#e6f4ea" stroke="#3f8f5a"/>
<text x="620" y="123.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Generator</text>
<text x="620" y="140.5" text-anchor="middle" font-size="11" fill="#1a1a1a">function frame, paused</text>
<text x="620" y="157.5" text-anchor="middle" font-size="11" fill="#1a1a1a">at the last yield</text>
<text x="620" y="174.5" text-anchor="middle" font-size="11" fill="#1a1a1a">locals are kept</text>
<text x="120.04" y="262" text-anchor="start" font-size="11" fill="#1a1a1a">resume</text>
<text x="191" y="262" text-anchor="start" font-size="11" fill="#1a1a1a">resume and send a value in</text>
<text x="385.16" y="262" text-anchor="start" font-size="11" fill="#1a1a1a">value yielded out</text>
<text x="523.88" y="262" text-anchor="start" font-size="11" fill="#1a1a1a">close</text>
<text x="588.68" y="262" text-anchor="start" font-size="11" fill="#1a1a1a">finished</text>
<text x="380" y="288" text-anchor="middle" font-size="11" fill="#555">Each resume runs the function until its next yield, then freezes it with all its local variables.</text>
<rect x="497" y="67" width="246" height="156" rx="10" fill="none" stroke="#d9534f" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0;1;1;0;0" keyTimes="0;0.604;0.6832;0.9208;1;1;1;1;1;1" dur="2.525s" repeatCount="indefinite"/></rect>
<rect x="17" y="67" width="186" height="156" rx="10" fill="none" stroke="#2e9b5f" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.3196;0.4433;0.8144;0.9381;1" dur="1.6167s" repeatCount="indefinite"/></rect>
<g opacity="0"><animateMotion dur="5.05s" begin="-0s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.8416;1" path="M110 100 L620 100"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0495;0.7921;0.8416;1" dur="5.05s" begin="-0s" repeatCount="indefinite"/><circle r="7" fill="#d9534f" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0198;0.8218;0.8416;1" dur="5.05s" repeatCount="indefinite"/>next(gen)</text></g>
<g opacity="0"><animateMotion dur="5.05s" begin="-2.525s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.8416;1" path="M110 100 L620 100"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0495;0.7921;0.8416;1" dur="5.05s" begin="-2.525s" repeatCount="indefinite"/><circle r="7" fill="#d9534f" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="5.25s" begin="-0.7s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.8095;1" path="M110 125 L620 125"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0476;0.7619;0.8095;1" dur="5.25s" begin="-0.7s" repeatCount="indefinite"/><circle r="7" fill="#2f6fdd" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0.7s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.019;0.7905;0.8095;1" dur="5.25s" repeatCount="indefinite"/>gen.send(42)</text></g>
<g opacity="0"><animateMotion dur="5.25s" begin="-3.325s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.8095;1" path="M110 125 L620 125"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0476;0.7619;0.8095;1" dur="5.25s" begin="-3.325s" repeatCount="indefinite"/><circle r="7" fill="#2f6fdd" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="4.85s" begin="-0.3s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.8763;1" path="M620 165 L110 165"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0515;0.8247;0.8763;1" dur="4.85s" begin="-0.3s" repeatCount="indefinite"/><circle r="7" fill="#2e9b5f" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0.3s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0206;0.8557;0.8763;1" dur="4.85s" repeatCount="indefinite"/>yield value</text></g>
<g opacity="0"><animateMotion dur="4.85s" begin="-1.9167s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.8763;1" path="M620 165 L110 165"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0515;0.8247;0.8763;1" dur="4.85s" begin="-1.9167s" repeatCount="indefinite"/><circle r="7" fill="#2e9b5f" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="4.85s" begin="-3.5333s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.8763;1" path="M620 165 L110 165"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0515;0.8247;0.8763;1" dur="4.85s" begin="-3.5333s" repeatCount="indefinite"/><circle r="7" fill="#2e9b5f" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="6.65s" begin="-1s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.6391;1" path="M110 190 L620 190"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0376;0.6015;0.6391;1" dur="6.65s" begin="-1s" repeatCount="indefinite"/><circle r="7" fill="#e08a1e" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-1s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.015;0.6241;0.6391;1" dur="6.65s" repeatCount="indefinite"/>gen.close()</text></g>
<g opacity="0"><animateMotion dur="6.65s" begin="-2.1s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.6391;1" path="M620 205 L110 205"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0376;0.6015;0.6391;1" dur="6.65s" begin="-2.1s" repeatCount="indefinite"/><circle r="7" fill="#8e44ad" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-2.1s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.015;0.6241;0.6391;1" dur="6.65s" repeatCount="indefinite"/>return: StopIteration</text></g>
</svg>

**Answer:** A generator is a function that can pause at `yield` and resume
later with all its local variables intact. Calling it does not run it. It
returns a generator object (an iterator).

```python
def count_up(limit):
    n = 0
    while n < limit:
        received = yield n        # pause here, hand n to the caller
        if received is not None:  # a value sent in with .send()
            n = received
        n += 1

g = count_up(3)       # nothing has run yet
next(g)               # runs to the first yield, returns 0
next(g)               # resumes after the yield, returns 1
g.send(10)            # resumes and sets `received` = 10
```

- **Why it can pause:** a normal call creates a *frame* (the function's
  local variables and position), runs it, and discards it. A generator
  keeps its frame alive between calls. See
  [Function Calls and the Call Stack](pythons-execution-model.md#function-calls-and-the-call-stack-frames).
- **States** (`inspect.getgeneratorstate`): created, running, suspended,
  closed.
- **The methods:**
    - `next(g)`: resume, run to the next `yield`, return its value.
    - `g.send(v)`: resume, and make the paused `yield` expression
      evaluate to `v`. (The first call must be `next(g)` or `send(None)`.)
    - `g.throw(exc)`: resume by raising an exception at the `yield`.
    - `g.close()`: raise `GeneratorExit` there, so `finally` blocks run.
- **`return value`** ends the generator. The value rides on
  `StopIteration.value`. A `for` loop discards it.
- **Generator expressions** are the short form: `(x * x for x in data)`.
- **`yield from other`** hands control to another iterator and passes
  values (and `send`, `throw`) through. It also returns that iterator's
  return value, which is what made coroutines possible (§5).
- **Gotcha (PEP 479):** a stray `StopIteration` raised inside a generator
  becomes a `RuntimeError`, so bugs are not hidden as "the loop ended".

## 3. "Why are generators useful? What is a lazy pipeline?"

<svg viewBox="0 0 860 260" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Live view of a lazy generator pipeline: the consumer asks for one item at a time and each item flows through the stages without building a list" style="width:100%;max-width:860px;height:auto;display:block;margin:0 auto;font-family:sans-serif">
<circle cx="244.92" cy="196" r="6" fill="#2f6fdd" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="439.08" cy="196" r="6" fill="#2e9b5f" stroke="#ffffff" stroke-width="1.5"/>
<path d="M180 117 L205 117" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M375 117 L400 117" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M570 117 L595 117" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M95 98 L290 98 L485 98 L680 98" fill="none" stroke="#2f6fdd" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M680 136 L485 136 L290 136 L95 136" fill="none" stroke="#2e9b5f" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<rect x="10" y="80" width="170" height="74" rx="8" fill="#e8f0fe" stroke="#4a6fa5"/>
<text x="95" y="112.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Consumer</text>
<text x="95" y="129.5" text-anchor="middle" font-size="11" fill="#1a1a1a">for row in rows:</text>
<rect x="205" y="80" width="170" height="74" rx="8" fill="#e6f4ea" stroke="#3f8f5a"/>
<text x="290" y="112.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">filter stage</text>
<text x="290" y="129.5" text-anchor="middle" font-size="11" fill="#1a1a1a">keep valid lines</text>
<rect x="400" y="80" width="170" height="74" rx="8" fill="#e6f4ea" stroke="#3f8f5a"/>
<text x="485" y="112.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">parse stage</text>
<text x="485" y="129.5" text-anchor="middle" font-size="11" fill="#1a1a1a">split into fields</text>
<rect x="595" y="80" width="170" height="74" rx="8" fill="#e6f4ea" stroke="#3f8f5a"/>
<text x="680" y="112.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">source</text>
<text x="680" y="129.5" text-anchor="middle" font-size="11" fill="#1a1a1a">open(file)</text>
<text x="254.92" y="200" text-anchor="start" font-size="11" fill="#1a1a1a">demand: the consumer pulls</text>
<text x="449.08" y="200" text-anchor="start" font-size="11" fill="#1a1a1a">data: one item flows back</text>
<text x="430" y="228" text-anchor="middle" font-size="12" font-weight="bold" fill="#555">Only one item is in flight at a time, so memory stays flat even for a file of any size.</text>
<rect x="202" y="77" width="176" height="80" rx="10" fill="none" stroke="#2f6fdd" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.5315;0.5991;0.8018;0.8694;1" dur="2.9591s" repeatCount="indefinite"/></rect>
<rect x="397" y="77" width="176" height="80" rx="10" fill="none" stroke="#2f6fdd" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.1306;0.1982;0.4009;0.4685;1" dur="2.9591s" repeatCount="indefinite"/></rect>
<rect x="592" y="77" width="176" height="80" rx="10" fill="none" stroke="#2f6fdd" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0;1;1;0;0" keyTimes="0;0.7296;0.7972;0.9324;1;1;1;1;1;1" dur="2.9591s" repeatCount="indefinite"/></rect>
<rect x="7" y="77" width="176" height="80" rx="10" fill="none" stroke="#2e9b5f" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.3241;0.3917;0.5945;0.6621;1" dur="2.9591s" repeatCount="indefinite"/></rect>
<g opacity="0"><animateMotion dur="5.9182s" begin="-0s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.8986;1" path="M95 98 L290 98 L485 98 L680 98"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0422;0.8564;0.8986;1" dur="5.9182s" begin="-0s" repeatCount="indefinite"/><circle r="6" fill="#2f6fdd" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0169;0.2826;0.2995;1" dur="5.9182s" repeatCount="indefinite"/>next()</text><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.2995;0.3164;0.5822;0.5991;1" dur="5.9182s" repeatCount="indefinite"/>next()</text><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.5991;0.616;0.8817;0.8986;1" dur="5.9182s" repeatCount="indefinite"/>next()</text></g>
<g opacity="0"><animateMotion dur="5.9182s" begin="-2.9591s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.8986;1" path="M95 98 L290 98 L485 98 L680 98"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0422;0.8564;0.8986;1" dur="5.9182s" begin="-2.9591s" repeatCount="indefinite"/><circle r="6" fill="#2f6fdd" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="5.9182s" begin="-1.2s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.8986;1" path="M680 136 L485 136 L290 136 L95 136"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0422;0.8564;0.8986;1" dur="5.9182s" begin="-1.2s" repeatCount="indefinite"/><circle r="6" fill="#2e9b5f" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-1.2s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0169;0.2826;0.2995;1" dur="5.9182s" repeatCount="indefinite"/>one raw line</text><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-1.2s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.2995;0.3164;0.5822;0.5991;1" dur="5.9182s" repeatCount="indefinite"/>fields</text><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-1.2s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.5991;0.616;0.8817;0.8986;1" dur="5.9182s" repeatCount="indefinite"/>valid row</text></g>
<g opacity="0"><animateMotion dur="5.9182s" begin="-4.1591s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.8986;1" path="M680 136 L485 136 L290 136 L95 136"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0422;0.8564;0.8986;1" dur="5.9182s" begin="-4.1591s" repeatCount="indefinite"/><circle r="6" fill="#2e9b5f" stroke="#ffffff" stroke-width="2"/></g>
</svg>

**Answer:** They produce items one at a time, on demand. Memory use stays
flat no matter how much data flows through.

```python
def read_lines(path):
    with open(path) as f:
        for line in f:
            yield line.rstrip("\n")

def valid(lines):
    return (l for l in lines if l and not l.startswith("#"))

def parse(lines):
    for l in lines:
        name, qty = l.split(",")
        yield name, int(qty)

total = sum(qty for _, qty in parse(valid(read_lines("orders.csv"))))   # one line in memory at a time
```

- **Pull-based:** the consumer asks for the next item, which asks the
  stage before it, and so on down to the source. Nothing runs until
  something asks. The blue packets are those requests. The green ones are
  data coming back.
- **Memory:** a list of 10 million rows needs gigabytes. A generator
  needs a few lines. See
  [How would you process a file too large to fit in memory?](../performance-and-memory/memory-and-caching.md#1-how-would-you-process-a-file-too-large-to-fit-in-memory)
- **Short-circuit:** `any(...)`, `next(...)`, or `itertools.islice` stop
  early, so the rest is never computed.
- **Trade-offs:**
    - One pass only. Need two passes? Build a list, or use a function that
      returns a fresh generator.
    - No `len()` and no indexing.
    - Errors surface late, at the point of consumption, not at creation.
    - Stack traces point into the consuming code, which can confuse
      debugging.
- **`itertools`** gives ready-made building blocks (`chain`, `islice`,
  `groupby`, `tee`). `itertools.tee` buffers items, so it can use a lot of
  memory if the copies advance at different speeds.

## 4. "How do `@contextmanager` and generators relate?"

**Answer:** `contextlib.contextmanager` turns a generator with one `yield`
into a context manager. The code before the `yield` is `__enter__`, and the
code after is `__exit__`.

```python
from contextlib import contextmanager
import time

@contextmanager
def timed(label):
    start = time.perf_counter()
    try:
        yield                              # the body of the `with` block runs here
    finally:
        print(f"{label}: {time.perf_counter() - start:.3f}s")   # runs even if the block raised

with timed("load"):
    load_data()
```

- **Why `try/finally`:** if the `with` body raises, the exception is
  thrown *into* the generator at the `yield`. Without `finally`, your
  cleanup would be skipped.
- More on context managers: [Practical Patterns](practical-patterns.md).

## 5. "How do coroutines and `async`/`await` connect to generators?"

**Answer:** A coroutine is a function that can pause too, but it pauses at
`await` and an *event loop* decides when to resume it.

- **History:** early async code used generators with `yield from`. Python
  3.5 added `async def` and `await` as dedicated syntax for the same idea.
- **A coroutine function** (`async def`) returns a coroutine object when
  called. It does nothing until awaited or scheduled.
- **`await x`** pauses this coroutine until `x` is done and lets other
  coroutines run meanwhile. The loop resumes it when the result is ready.
- **Async generators** (`async def` with `yield`) are consumed with
  `async for`. They are lazy streams you can pause for I/O between items.
- **Mental model:**

| | Generator | Coroutine |
|---|---|---|
| Pauses at | `yield` | `await` |
| Resumed by | `next()` / `send()` in your code | The event loop |
| Typical use | Lazy sequences | Waiting on I/O without blocking |

- **Never call blocking code** (`time.sleep`, a blocking HTTP client) in a
  coroutine. It freezes every other task. See
  [AsyncIO Internals](../concurrency/asyncio-internals.md) and
  [Choosing a Concurrency Model](../concurrency/choosing-a-concurrency-model.md).

## 6. Interview Questions You're Likely to Get Asked

**Protocols**

- "What is the difference between an iterable and an iterator?" — expects
  `__iter__` returns an iterator; iterators have `__next__`, are one-shot
  and return themselves (§1).
- "What does a `for` loop do under the hood?" — expects `iter()`, repeated
  `next()`, and catching `StopIteration` (§1).
- "Why does my generator give nothing the second time?" — expects
  exhaustion (§1).

**Generators**

- "How is a generator different from a function returning a list?" —
  expects lazy, one at a time, flat memory, one pass (§2, §3).
- "What do `send`, `throw` and `close` do?" — expects the §2 list (§2).
- "What does `yield from` do?" — expects delegating to a sub-iterator and
  passing its return value (§2).
- "How does `@contextmanager` work?" — expects a single-yield generator and
  `try/finally` (§4).

**Coroutines**

- "Generator vs coroutine?" — expects `yield` vs `await`, who resumes it
  (§5).

## Code Samples

No dedicated code samples for this page. Try the generator states:

```python
import inspect
g = count_up(2)
inspect.getgeneratorstate(g)    # 'GEN_CREATED'
next(g); inspect.getgeneratorstate(g)    # 'GEN_SUSPENDED'
g.close(); inspect.getgeneratorstate(g)  # 'GEN_CLOSED'
```
