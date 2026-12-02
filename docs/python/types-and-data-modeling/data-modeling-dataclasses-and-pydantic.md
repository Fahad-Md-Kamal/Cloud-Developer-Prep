---
title: "Data Modeling in Python: dataclasses, NamedTuple, TypedDict, Enum & Pydantic"
---

# Data Modeling in Python: dataclasses, NamedTuple, TypedDict, Enum & Pydantic

How to represent data clearly and safely, and which tool fits which job.
Passing plain dicts everywhere works until a key is misspelled in
production. This page covers the options and the one rule that decides
between them: *is this data trusted or not?* Builds on
[Data Structures & Their Memory Model](../performance-and-memory/data-structures-and-memory.md)
and [Python Internals & Advanced OOP](../language-fundamentals/python-internals-and-advanced-oop.md)
(`__eq__`, `__hash__`, `__slots__`). Next: [Static Typing in Depth](static-typing-in-depth.md).

## 1. "Why not just use dicts?"

**Answer:** Dicts have no shape. A typo or a missing key fails late, and
nothing tells readers or tools what the data looks like.

- `order["totl"]` raises `KeyError` only when that line runs. An editor or
  type checker cannot warn you.
- A dict does not say which keys are required, or what type each holds.
- **A model** gives data a name, a shape, defaults, validation, and
  methods. The code then documents itself.
- **Memory:** a small class instance with `__slots__` uses less memory than
  a dict per record. See
  [A live-coding dict vs class example](../performance-and-memory/memory-and-caching.md#3-a-live-coding-exercise-used-a-dict-to-return-a-record-why-would-that-take-more-memory-than-the-alternatives).

## 2. "How does `@dataclass` work, and what are the options?"

**Answer:** It writes `__init__`, `__repr__` and `__eq__` for you from the
annotated fields.

```python
from dataclasses import dataclass, field

@dataclass(frozen=True, slots=True, kw_only=True)
class Order:
    order_id: int
    customer: str
    items: list[str] = field(default_factory=list)   # a fresh list per instance
    total: float = 0.0

    def __post_init__(self):                          # extra checks after __init__
        if self.total < 0:
            raise ValueError("total must be >= 0")
```

| Option | Effect |
|---|---|
| `frozen=True` | Fields cannot change after creation. Also makes instances hashable (with `eq=True`) |
| `slots=True` | Uses `__slots__`: less memory, faster attribute access, no accidental new attributes |
| `kw_only=True` | All fields must be passed by name, so reordering fields is safe |
| `order=True` | Adds `<`, `<=`, `>`, `>=` comparing fields in order |
| `field(default_factory=...)` | The correct way to give a mutable default |

- **Never write `items: list = []`.** One list would be shared by every
  instance. A dataclass raises an error for this to protect you. See the
  same trap in [Practical Patterns](../language-fundamentals/practical-patterns.md).
- **Dataclasses do not validate types.** `Order(order_id="abc")` works. The
  annotations are hints (see the typing page). Add checks in
  `__post_init__`, or use Pydantic for untrusted data (§5).
- **`frozen` instances** are safe as dictionary keys and to share between
  threads. Change a copy with `dataclasses.replace(order, total=10)`.
- **Equality and hashing:** with `eq=True` and not frozen, dataclasses set
  `__hash__` to `None` (unhashable), avoiding the inconsistency described in
  [`__eq__` and `__hash__`](../language-fundamentals/python-internals-and-advanced-oop.md#4-what-breaks-if-you-implement-__eq__-without-__hash__-or-implement-them-inconsistently).
- **Convert:** `dataclasses.asdict(order)` and `astuple(order)`.

## 3. "What are the lighter options?"

**Answer:** Pick the smallest tool that fits.

| Tool | What it is | Use for |
|---|---|---|
| **`tuple`** | Anonymous, ordered, immutable | A pair or triple used right where it is made |
| **`NamedTuple`** | A tuple with field names, immutable | Small records, lightweight, can unpack like a tuple |
| **`dataclass`** | A regular class with generated methods | Internal domain objects, mutable or frozen |
| **`TypedDict`** | A dict whose keys and value types are declared | Describing JSON-like dicts for a type checker. **No runtime checks** |
| **`Enum` / `StrEnum`** | A fixed set of named constants | Statuses, modes, choices |
| **`attrs`** | A third-party, richer dataclass | Validators and converters, more options |
| **Pydantic `BaseModel`** | Parses and validates data | Data entering your system (§5) |

```python
from enum import StrEnum
from typing import NamedTuple, TypedDict

class Status(StrEnum):                  # compares equal to its string value
    NEW = "new"
    PAID = "paid"

class Point(NamedTuple):
    x: float
    y: float

class OrderJSON(TypedDict):             # only for the type checker; at runtime it is a plain dict
    order_id: int
    status: Status
```

- **Enums replace "magic strings".** `Status.PAID` can be checked and
  completed by tools. A misspelled string cannot.
- **`TypedDict` is documentation for tools,** not enforcement. A wrong dict
  still runs.

## 4. "What does `__slots__` do?"

**Answer:** It removes the per-instance dictionary, saving memory.

- A normal object stores attributes in a hidden `__dict__`. With
  `__slots__ = ("a", "b")` they live in fixed slots instead.
- **Benefits:** much less memory when you create millions of objects, and a
  typo like `obj.totl = 5` raises `AttributeError` instead of silently
  creating an attribute.
- **Costs:** no dynamic attributes, and care with multiple inheritance.
  `@dataclass(slots=True)` gives you this without writing it.
- Details: [Python's memory model](../language-fundamentals/python-internals-and-advanced-oop.md).

## 5. "When do I use Pydantic?"

<svg viewBox="0 80 860 240" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Live view of validating data at the boundary: untrusted input is checked by a Pydantic model, valid data becomes typed objects for your code, and invalid data returns an error" style="width:100%;max-width:860px;height:auto;display:block;margin:0 auto;font-family:sans-serif">
<circle cx="223.36" cy="288" r="6" fill="#2e9b5f" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="436" cy="288" r="6" fill="#d9534f" stroke="#ffffff" stroke-width="1.5"/>
<path d="M160 157 L230 157" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M430 157 L500 157" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M650 157 L710 157" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M85 140 L330 140 L575 140 L780 140" fill="none" stroke="#2e9b5f" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M85 175 L330 175 L330 232 L85 232 L85 194" fill="none" stroke="#d9534f" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<rect x="10" y="120" width="150" height="74" rx="8" fill="#f0f0f0" stroke="#999"/>
<text x="85" y="152.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Untrusted input</text>
<text x="85" y="169.5" text-anchor="middle" font-size="11" fill="#1a1a1a">JSON from a client</text>
<rect x="230" y="120" width="200" height="74" rx="8" fill="#e8f0fe" stroke="#4a6fa5"/>
<text x="330" y="144" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Pydantic model</text>
<text x="330" y="161" text-anchor="middle" font-size="11" fill="#1a1a1a">check types, coerce,</text>
<text x="330" y="178" text-anchor="middle" font-size="11" fill="#1a1a1a">apply rules</text>
<rect x="500" y="120" width="150" height="74" rx="8" fill="#e6f4ea" stroke="#3f8f5a"/>
<text x="575" y="152.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Your code</text>
<text x="575" y="169.5" text-anchor="middle" font-size="11" fill="#1a1a1a">typed objects</text>
<rect x="710" y="120" width="140" height="74" rx="8" fill="#fff4e0" stroke="#b9822f"/>
<text x="780" y="152.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Response</text>
<text x="780" y="169.5" text-anchor="middle" font-size="11" fill="#1a1a1a">model_dump_json</text>
<text x="206" y="252" text-anchor="middle" font-size="11" font-weight="bold" fill="#a02622">422 Unprocessable (the client is told exactly which field failed)</text>
<text x="233.36" y="292" text-anchor="start" font-size="11" fill="#1a1a1a">valid: becomes a typed object</text>
<text x="446" y="292" text-anchor="start" font-size="11" fill="#1a1a1a">invalid: rejected at the door</text>
<rect x="227" y="117" width="206" height="80" rx="10" fill="none" stroke="#2e9b5f" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.554;0.6087;0.7727;0.8273;1" dur="3.6591s" repeatCount="indefinite"/></rect>
<rect x="497" y="117" width="156" height="80" rx="10" fill="none" stroke="#2e9b5f" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.1627;0.2174;0.3814;0.436;1" dur="3.6591s" repeatCount="indefinite"/></rect>
<rect x="707" y="117" width="146" height="80" rx="10" fill="none" stroke="#2e9b5f" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.672;0.7267;0.8907;0.9453;1" dur="3.6591s" repeatCount="indefinite"/></rect>
<g opacity="0"><animateMotion dur="7.3182s" begin="-0s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.8634;1" path="M85 140 L330 140 L575 140 L780 140"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0342;0.8292;0.8634;1" dur="7.3182s" begin="-0s" repeatCount="indefinite"/><circle r="7" fill="#2e9b5f" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0137;0.2907;0.3043;1" dur="7.3182s" repeatCount="indefinite"/>{"age": "42"}</text><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.3043;0.318;0.595;0.6087;1" dur="7.3182s" repeatCount="indefinite"/>age=42 (int)</text><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.6087;0.6224;0.8497;0.8634;1" dur="7.3182s" repeatCount="indefinite"/>Order(...)</text><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.8634;0.8634;0.8634;0.8634;1" dur="7.3182s" repeatCount="indefinite"/>JSON out</text></g>
<g opacity="0"><animateMotion dur="7.3182s" begin="-3.6591s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.8634;1" path="M85 140 L330 140 L575 140 L780 140"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0342;0.8292;0.8634;1" dur="7.3182s" begin="-3.6591s" repeatCount="indefinite"/><circle r="7" fill="#2e9b5f" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="6.9182s" begin="-1s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.7687;1" path="M85 175 L330 175 L330 232 L85 232 L85 194"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0361;0.7326;0.7687;1" dur="6.9182s" begin="-1s" repeatCount="indefinite"/><circle r="7" fill="#d9534f" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-1s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0145;0.3824;0.3968;1" dur="6.9182s" repeatCount="indefinite"/>{"age": "abc"}</text><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-1s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.3968;0.4113;0.7543;0.7687;1" dur="6.9182s" repeatCount="indefinite"/>ValidationError: age, not a number</text></g>
<g opacity="0"><animateMotion dur="6.9182s" begin="-4.4591s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.7687;1" path="M85 175 L330 175 L330 232 L85 232 L85 194"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0361;0.7326;0.7687;1" dur="6.9182s" begin="-4.4591s" repeatCount="indefinite"/><circle r="7" fill="#d9534f" stroke="#ffffff" stroke-width="2"/></g>
</svg>

**Answer:** At the *boundary*, where data comes from outside and cannot be
trusted: web requests, files, queues, environment variables.

```python
from datetime import date
from pydantic import BaseModel, Field, field_validator

class CreateOrder(BaseModel):
    customer_id: int
    quantity: int = Field(gt=0, le=100)
    due: date
    coupon: str | None = None

    @field_validator("coupon")
    @classmethod
    def normalize(cls, v):
        return v.strip().upper() if v else v

order = CreateOrder.model_validate({"customer_id": "7", "quantity": "3", "due": "2026-12-31"})
order.customer_id   # 7 (str "7" converted to int)
order.model_dump_json()
# CreateOrder.model_validate({"quantity": 0})  -> ValidationError listing every failing field
```

- **What it does:** takes untrusted input, **checks and converts** it
  (`"7"` becomes `7`), applies rules, and returns a typed object. On
  failure it raises a `ValidationError` that lists *every* problem with its
  field path.
- **Pydantic v2** has its validation core written in Rust, which makes it
  fast.
- **`model_validate`** (from a dict), **`model_validate_json`** (from a JSON
  string), **`model_dump`** / **`model_dump_json`** (back out).
  **`TypeAdapter`** validates plain types such as `list[int]`.
- **Strict mode** turns off conversions when you want exact types.
- **Settings:** `pydantic-settings` loads configuration from environment
  variables with validation. See
  [Config & CLI Tools](../standard-library/config-and-cli-tools.md).
- **It powers FastAPI:** request and response models are Pydantic models.
  See [Routing & Pydantic Validation](../web-frameworks/fastapi/fastapi-routing-and-validation.md).
  Django uses forms and serializers for the same role. See
  [Views, Forms & Templates](../web-frameworks/django/django-views-forms-and-templates.md).
- **Do not parse JSON into plain dicts and use them everywhere.** Validate
  once at the door, then pass typed objects inward.

## 6. "How do I choose?"

**Answer:** Ask where the data comes from and who may change it.

| Situation | Choose |
|---|---|
| Data from outside (HTTP, files, queue, env) | **Pydantic** (validate and convert) |
| Internal objects you already trust | **dataclass** (`frozen`, `slots`, `kw_only`) |
| Tiny immutable record, tuple-like use | **NamedTuple** |
| Typing a dict that comes from JSON | **TypedDict** (for tooling only) |
| A fixed set of values | **Enum / StrEnum** |
| Millions of small objects | `dataclass(slots=True)` or `__slots__` |
| Need speed over features for huge volumes | Consider `msgspec` |

- **Do not use Pydantic for every internal object.** Validation has a cost,
  and trusted objects do not need it repeatedly.
- **Serialization:** keep the wire format (JSON) separate from your
  domain objects. Convert at the edges so internal code can change.
- **Immutability helps:** frozen objects are easier to reason about, safe to
  cache and to share across threads (important with
  [free-threading](../language-fundamentals/modern-python-3-13-and-3-14.md)).

## 7. Interview Questions You're Likely to Get Asked

**Basics**

- "Why use a dataclass instead of a dict or a plain class?" — expects
  generated methods, named fields, tool support (§1, §2).
- "What is wrong with `items: list = []` in a dataclass?" — expects the
  shared mutable default and `default_factory` (§2).
- "Do dataclasses check types at runtime?" — expects no (§2).

**Choosing**

- "Dataclass vs Pydantic?" — expects trusted internal data vs untrusted
  boundary data (§5, §6).
- "What does `frozen=True` give you?" — expects immutability and hashability
  (§2).
- "What does `__slots__` do?" — expects no per-instance dict, less memory
  (§4).
- "Is `TypedDict` validated at runtime?" — expects no, it is for type
  checkers (§3).

## Code Samples

No dedicated code samples for this page. The snippets above run as written
(Pydantic needs `pip install pydantic`). Compare memory:

```python
import sys
from dataclasses import dataclass

@dataclass(slots=True)
class P: x: int; y: int
@dataclass
class Q: x: int; y: int
print(sys.getsizeof(P(1, 2)), sys.getsizeof(Q(1, 2)) + sys.getsizeof(Q(1, 2).__dict__))
```
