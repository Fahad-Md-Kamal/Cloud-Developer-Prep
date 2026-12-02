---
title: "Static Typing in Depth: Type Hints, mypy & pyright, TypeVar, Protocol & Overloads"
---

# Static Typing in Depth: Type Hints, mypy & pyright, TypeVar, Protocol & Overloads

How Python's gradual type system works, what the tools do with it, and the
features that matter in real code. This page is the foundation for
[Typing & Generics](typing-and-generics.md) (generic repositories,
Protocols). It builds on
[Data Modeling](data-modeling-dataclasses-and-pydantic.md).

## 1. "What are type hints, and does Python enforce them?"

<svg viewBox="0 0 860 320" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Live view of type hints: a static type checker reads them before the program runs and reports errors, while the Python runtime ignores them and runs the code anyway" style="width:100%;max-width:860px;height:auto;display:block;margin:0 auto;font-family:sans-serif">
<circle cx="211.04" cy="302" r="6" fill="#2f6fdd" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="436" cy="302" r="6" fill="#2e9b5f" stroke="#ffffff" stroke-width="1.5"/>
<path d="M160 130 L250 67" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M450 67 L560 67" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M160 165 L250 237" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M450 237 L560 237" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M85 130 L350 67 L700 67" fill="none" stroke="#2f6fdd" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M85 165 L350 237 L700 237" fill="none" stroke="#2e9b5f" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<rect x="10" y="110" width="150" height="74" rx="8" fill="#f0f0f0" stroke="#999"/>
<text x="85" y="142.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Your code</text>
<text x="85" y="159.5" text-anchor="middle" font-size="11" fill="#1a1a1a">with type hints</text>
<rect x="250" y="30" width="200" height="74" rx="8" fill="#e8f0fe" stroke="#4a6fa5"/>
<text x="350" y="54" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Type checker</text>
<text x="350" y="71" text-anchor="middle" font-size="11" fill="#1a1a1a">mypy, pyright</text>
<text x="350" y="88" text-anchor="middle" font-size="11" fill="#1a1a1a">in the editor and CI</text>
<rect x="560" y="30" width="280" height="74" rx="8" fill="#fff4e0" stroke="#b9822f"/>
<text x="700" y="62.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Errors reported</text>
<text x="700" y="79.5" text-anchor="middle" font-size="11" fill="#1a1a1a">add('a', 1) is wrong</text>
<rect x="250" y="200" width="200" height="74" rx="8" fill="#e6f4ea" stroke="#3f8f5a"/>
<text x="350" y="232.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Python runtime</text>
<text x="350" y="249.5" text-anchor="middle" font-size="11" fill="#1a1a1a">hints are only metadata</text>
<rect x="560" y="200" width="280" height="74" rx="8" fill="#fdecea" stroke="#d9534f"/>
<text x="700" y="232.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Program runs</text>
<text x="700" y="249.5" text-anchor="middle" font-size="11" fill="#1a1a1a">TypeError only if it really fails</text>
<text x="221.04" y="306" text-anchor="start" font-size="11" fill="#1a1a1a">static: before the program runs</text>
<text x="446" y="306" text-anchor="start" font-size="11" fill="#1a1a1a">runtime: hints are not enforced</text>
<rect x="247" y="27" width="206" height="80" rx="10" fill="none" stroke="#2f6fdd" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.6838;0.7438;0.9241;0.9841;1" dur="3.329s" repeatCount="indefinite"/></rect>
<rect x="557" y="27" width="286" height="80" rx="10" fill="none" stroke="#2f6fdd" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.6395;0.6996;0.8798;0.9399;1" dur="3.329s" repeatCount="indefinite"/></rect>
<rect x="247" y="197" width="206" height="80" rx="10" fill="none" stroke="#2e9b5f" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.4781;0.538;0.7177;0.7776;1" dur="3.3391s" repeatCount="indefinite"/></rect>
<rect x="557" y="197" width="286" height="80" rx="10" fill="none" stroke="#2e9b5f" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.431;0.4909;0.6706;0.7305;1" dur="3.3391s" repeatCount="indefinite"/></rect>
<g opacity="0"><animateMotion dur="6.6581s" begin="-0s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.8498;1" path="M85 130 L350 67 L700 67"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0375;0.8123;0.8498;1" dur="6.6581s" begin="-0s" repeatCount="indefinite"/><circle r="7" fill="#2f6fdd" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.015;0.3569;0.3719;1" dur="6.6581s" repeatCount="indefinite"/>source</text><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.3719;0.3869;0.8348;0.8498;1" dur="6.6581s" repeatCount="indefinite"/>analyze (no run)</text><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.8498;0.8498;0.8498;0.8498;1" dur="6.6581s" repeatCount="indefinite"/>report</text></g>
<g opacity="0"><animateMotion dur="6.6581s" begin="-3.329s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.8498;1" path="M85 130 L350 67 L700 67"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0375;0.8123;0.8498;1" dur="6.6581s" begin="-3.329s" repeatCount="indefinite"/><circle r="7" fill="#2f6fdd" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="6.6782s" begin="-0.7s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.8503;1" path="M85 165 L350 237 L700 237"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0374;0.8128;0.8503;1" dur="6.6782s" begin="-0.7s" repeatCount="indefinite"/><circle r="7" fill="#2e9b5f" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0.7s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.015;0.3588;0.3738;1" dur="6.6782s" repeatCount="indefinite"/>source</text><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0.7s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.3738;0.3888;0.8353;0.8503;1" dur="6.6782s" repeatCount="indefinite"/>execute</text><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0.7s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.8503;0.8503;0.8503;0.8503;1" dur="6.6782s" repeatCount="indefinite"/>no type check</text></g>
<g opacity="0"><animateMotion dur="6.6782s" begin="-4.0391s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.8503;1" path="M85 165 L350 237 L700 237"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0374;0.8128;0.8503;1" dur="6.6782s" begin="-4.0391s" repeatCount="indefinite"/><circle r="7" fill="#2e9b5f" stroke="#ffffff" stroke-width="2"/></g>
</svg>

**Answer:** Type hints are labels on code. **Python itself does not
enforce them.** Separate tools read them and report mistakes.

```python
def add(a: int, b: int) -> int:
    return a + b

add("x", "y")      # Python runs this and returns "xy". No error.
# mypy / pyright would flag it before you run: Argument 1 has incompatible type "str"
```

- **Static checking:** a tool (the *type checker*) analyses your code
  without running it. It runs in the editor and in CI.
- **At runtime** the interpreter stores hints as metadata and ignores them.
  A wrong call fails only if it really breaks (`TypeError`).
- **Gradual typing:** you can add hints piece by piece. Unannotated code is
  treated as "anything goes", so adoption can start small.
- **Why bother:**
    - Catches whole classes of bugs (wrong type, `None` where a value is
      needed) before they ship.
    - Better editor completion and refactoring.
    - Hints document what a function expects.
- **Tools:** **mypy** (the original), **pyright** (fast, used by Pylance
  in VS Code), and newer Rust-based checkers such as **ty** and
  **pyrefly**. Pick one and run it in CI. They disagree on edge cases.
- **Hints for runtime use:** Pydantic and FastAPI *do* read annotations to
  validate data. That is a library choice, not Python enforcing them. See
  [Data Modeling](data-modeling-dataclasses-and-pydantic.md#5-when-do-i-use-pydantic).

## 2. "What syntax should I know?"

**Answer:** Modern syntax is shorter than the old `typing` imports.

```python
def find(users: list[User], name: str | None = None) -> User | None: ...   # 3.10+: X | None
def total(prices: dict[str, float]) -> float: ...                          # built-in generics, 3.9+
from collections.abc import Callable, Iterable, Sequence, Mapping
def apply(f: Callable[[int], str], xs: Iterable[int]) -> list[str]: ...
```

| Need | Write |
|---|---|
| May be missing | `X \| None` (not `Optional[X]` in new code) |
| One of several types | `int \| str` |
| A list, dict, set | `list[int]`, `dict[str, int]`, `set[str]` |
| A function | `Callable[[int, str], bool]` |
| Accept any list-like | `Sequence[int]` (more flexible than `list[int]`) |
| Accept any dict-like | `Mapping[str, int]` |
| A fixed set of values | `Literal["r", "w"]` |
| A constant | `Final` |
| "Anything" (opt out) | `Any` (use rarely) |
| A tuple of fixed shape | `tuple[int, str]`; variable: `tuple[int, ...]` |

- **Parameters: accept the broad type, return the specific one.** Take
  `Iterable[int]` or `Sequence[int]`, return `list[int]`. It keeps callers
  free.
- **`Any` vs `object`:** `Any` turns checking off. `object` means "anything,
  but you must check before using it". Prefer `object` or a union.
- **Narrowing:** after `if x is not None:` the checker knows `x` is not
  `None` inside the block. It understands `isinstance`, `in`, and early
  returns.
- **3.14:** annotations are evaluated lazily, so forward references no
  longer need quotes. See
  [What's New in 3.13 & 3.14](../language-fundamentals/modern-python-3-13-and-3-14.md#3-what-changed-about-annotations-314).

## 3. "How do generics (`TypeVar`) work?"

**Answer:** They let one function or class work for many types while keeping
the relationship between them.

```python
# 3.12+ syntax: type parameters in brackets
def first[T](items: Sequence[T]) -> T:
    return items[0]

class Box[T]:
    def __init__(self, value: T) -> None:
        self.value = value
    def get(self) -> T:
        return self.value

type UserId = int                                   # 3.12+: a clear type alias
n: int = first([1, 2, 3])                           # the checker infers T = int
```

- **Why:** without generics you would write `-> Any` and lose all checking.
  With `T`, `first([1, 2, 3])` is known to be an `int`.
- **Constraints:** `def biggest[T: (int, float)](...)` limits to those
  types, and `[T: Comparable]` sets an upper bound.
- **Older syntax** (`T = TypeVar("T")`) still works and appears in older
  code.
- **`NewType`:** a distinct type for safety, with no runtime cost:
  `UserId = NewType("UserId", int)` stops you passing an `OrderId` by
  accident.
- **`Self`:** the type of the current class, for methods that return
  `self`.

## 4. "What are Protocols, and why prefer them to inheritance?"

**Answer:** A Protocol describes *behavior* ("has a `read()` method"). Any
class with that behavior matches. It does not need to inherit.

```python
from typing import Protocol

class SupportsClose(Protocol):
    def close(self) -> None: ...

def shutdown(resource: SupportsClose) -> None:
    resource.close()          # works for files, sockets, your own classes
```

- This is **structural typing** (duck typing, checked statically).
  Details and a repository example: [Typing & Generics](typing-and-generics.md).
- **Use Protocols at boundaries** (accept "anything with this method") so
  code is easy to test with fakes. See
  [Test Doubles & TDD](../../testing/test-doubles-and-tdd.md).
- **`@runtime_checkable`** allows `isinstance` checks against a Protocol,
  but it only checks method names exist.

## 5. "What other features come up in real code?"

- **`TypedDict`** and **`dataclass`** describe records. See
  [Data Modeling](data-modeling-dataclasses-and-pydantic.md).
- **`@overload`:** several signatures for one function, when the return type
  depends on the argument. Each is a stub, and one real implementation
  follows.
- **`ParamSpec`:** keeps the signature of the function a decorator wraps, so
  decorated functions are still checked:

```python
from collections.abc import Callable
from functools import wraps

def logged[**P, R](f: Callable[P, R]) -> Callable[P, R]:
    @wraps(f)
    def inner(*args: P.args, **kwargs: P.kwargs) -> R:
        print("calling", f.__name__)
        return f(*args, **kwargs)
    return inner
```

- **`TypeGuard` / `TypeIs`:** a function that tells the checker "if I return
  true, this value is of that type" (a custom narrowing function).
- **`@override` (3.12+):** marks a method that must override a parent
  method. The checker complains if the parent method is renamed.
- **`Annotated[int, ...]`:** attach extra metadata (used by Pydantic and
  FastAPI for constraints).
- **`cast(T, x)`:** tell the checker "trust me". It does nothing at runtime.
  Overusing it hides bugs.
- **`# type: ignore[code]`:** silence one specific error, with a comment on
  why. Avoid blanket ignores.
- **`TYPE_CHECKING`:** imports needed only for hints, skipped at runtime.
  This also breaks import cycles. See
  [The Import System](../modules-and-packaging/python-import-system.md).

## 6. "How do I adopt typing in a real project?"

**Answer:** Gradually, with the checker in CI, strictest on new code.

1. **Add a checker to CI** with a permissive config. Fix the errors that
   show up.
2. **Type the public edges first:** function signatures in modules other
   code calls.
3. **Turn on stricter options per package** (for example `disallow_untyped_defs`
   in mypy, or "strict" paths in pyright) as modules are ready.
4. **Add stubs for libraries** that lack hints (`types-requests` and
   similar packages), and ship a `py.typed` file in your own library so
   users get your hints.
5. **Do not chase 100 percent.** Aim for value: public APIs, data models,
   tricky logic.
- **Keep runtime validation separate:** type checking does not replace
  validating untrusted data. See
  [Data Modeling](data-modeling-dataclasses-and-pydantic.md).
- **AI-assisted code:** assistants often produce hints that are too loose
  (`Any`, `dict`) or wrong for edge cases (`None`). Treat the checker as the
  reviewer: if it passes only after adding `Any` or `cast`, look closer.

## 7. Interview Questions You're Likely to Get Asked

**Fundamentals**

- "Does Python enforce type hints at runtime?" — expects no; tools check
  them separately (§1).
- "What is gradual typing?" — expects typing can be added incrementally;
  untyped code is unchecked (§1).
- "`Optional[int]` vs `int | None`?" — expects they mean the same; the
  second is the modern form (§2).

**Features**

- "What is a `TypeVar`, and when do you need one?" — expects keeping the
  link between input and output types (§3).
- "Protocol vs abstract base class?" — expects structural vs nominal
  (inheritance-based) typing (§4).
- "How do you type a decorator without losing the wrapped signature?" —
  expects `ParamSpec` (§5).
- "`Any` vs `object`?" — expects `Any` disables checking (§2).

## Code Samples

No dedicated code samples for this page. Try it:

```bash
pip install mypy
printf 'def add(a: int, b: int) -> int:\n    return a + b\nadd("x", "y")\n' > demo.py
mypy demo.py        # reports the bad call without running anything
python demo.py      # runs fine, hints are ignored
```
