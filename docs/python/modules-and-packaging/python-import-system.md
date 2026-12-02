---
title: "Python's Import System: sys.modules, Finders, Packages & Circular Imports"
---

# Python's Import System: sys.modules, Finders, Packages & Circular Imports

What `import` really does, why a module runs only once, and where odd
errors such as "circular import" and "wrong file imported" come from.
Builds on [Python's Execution Model](../language-fundamentals/pythons-execution-model.md)
(source to bytecode). Next: [Packaging & Dependency Management](packaging-and-dependency-management.md).

## 1. "What happens when I write `import foo`?"

<svg viewBox="0 50 860 310" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Live view of Python's import system: a cached module is reused at once while a new one is found, loaded, run and stored, and a circular import finds a half-built module" style="width:100%;max-width:860px;height:auto;display:block;margin:0 auto;font-family:sans-serif">
<circle cx="41.52" cy="318" r="6" fill="#e08a1e" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="254.16" cy="318" r="6" fill="#2e9b5f" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="436" cy="318" r="6" fill="#2f6fdd" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="704.08" cy="318" r="6" fill="#d9534f" stroke="#ffffff" stroke-width="1.5"/>
<path d="M126 175 L148 175" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M266 175 L288 175" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M406 175 L428 175" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M546 175 L568 175" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M686 175 L708 175" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M67 160 L207 160 L347 160 L487 160 L627 160 L767 160" fill="none" stroke="#e08a1e" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M67 190 L207 190 L207 240 L767 240 L767 210" fill="none" stroke="#2e9b5f" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M627 140 L627 100 L207 100 L207 140" fill="none" stroke="#2f6fdd" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M647 140 L647 70 L227 70 L227 140" fill="none" stroke="#d9534f" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<rect x="8" y="140" width="118" height="70" rx="8" fill="#f0f0f0" stroke="#999"/>
<text x="67" y="170.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">import foo</text>
<text x="67" y="187.5" text-anchor="middle" font-size="11" fill="#1a1a1a">the statement</text>
<rect x="148" y="140" width="118" height="70" rx="8" fill="#fff4e0" stroke="#b9822f"/>
<text x="207" y="170.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">sys.modules</text>
<text x="207" y="187.5" text-anchor="middle" font-size="11" fill="#1a1a1a">already imported?</text>
<rect x="288" y="140" width="118" height="70" rx="8" fill="#e8f0fe" stroke="#4a6fa5"/>
<text x="347" y="170.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Finders</text>
<text x="347" y="187.5" text-anchor="middle" font-size="11" fill="#1a1a1a">sys.meta_path, sys.path</text>
<rect x="428" y="140" width="118" height="70" rx="8" fill="#e8f0fe" stroke="#4a6fa5"/>
<text x="487" y="170.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Loader</text>
<text x="487" y="187.5" text-anchor="middle" font-size="11" fill="#1a1a1a">reads, compiles</text>
<rect x="568" y="140" width="118" height="70" rx="8" fill="#e6f4ea" stroke="#3f8f5a"/>
<text x="627" y="170.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Run module</text>
<text x="627" y="187.5" text-anchor="middle" font-size="11" fill="#1a1a1a">top to bottom</text>
<rect x="708" y="140" width="118" height="70" rx="8" fill="#d6f1e1" stroke="#3f8f5a"/>
<text x="767" y="170.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Name bound</text>
<text x="767" y="187.5" text-anchor="middle" font-size="11" fill="#1a1a1a">foo is usable</text>
<text x="537" y="262" text-anchor="middle" font-size="11" font-weight="bold" fill="#2e7d4f">Module cached by name: the same object everywhere</text>
<text x="51.52" y="322" text-anchor="start" font-size="11" fill="#1a1a1a">first import: find, load, run</text>
<text x="264.16" y="322" text-anchor="start" font-size="11" fill="#1a1a1a">later imports: cache hit</text>
<text x="446" y="322" text-anchor="start" font-size="11" fill="#1a1a1a">module registered before its code runs</text>
<text x="714.08" y="322" text-anchor="start" font-size="11" fill="#1a1a1a">circular import</text>
<rect x="145" y="137" width="124" height="76" rx="10" fill="none" stroke="#e08a1e" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.2957;0.3478;0.5043;0.5565;1" dur="3.8333s" repeatCount="indefinite"/></rect>
<rect x="285" y="137" width="124" height="76" rx="10" fill="none" stroke="#e08a1e" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.6435;0.6957;0.8522;0.9043;1" dur="3.8333s" repeatCount="indefinite"/></rect>
<rect x="425" y="137" width="124" height="76" rx="10" fill="none" stroke="#e08a1e" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0;1;1;0;0" keyTimes="0;0;0.0522;0.2;0.2522;0.9913;1;1;1;1" dur="3.8333s" repeatCount="indefinite"/></rect>
<rect x="565" y="137" width="124" height="76" rx="10" fill="none" stroke="#e08a1e" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.3391;0.3913;0.5478;0.6;1" dur="3.8333s" repeatCount="indefinite"/></rect>
<rect x="705" y="137" width="124" height="76" rx="10" fill="none" stroke="#e08a1e" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.687;0.7391;0.8957;0.9478;1" dur="3.8333s" repeatCount="indefinite"/></rect>
<g opacity="0"><animateMotion dur="7.6667s" begin="-0s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.8696;1" path="M67 160 L207 160 L347 160 L487 160 L627 160 L767 160"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0326;0.837;0.8696;1" dur="7.6667s" begin="-0s" repeatCount="indefinite"/><circle r="7" fill="#e08a1e" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.013;0.3348;0.3478;1" dur="7.6667s" repeatCount="indefinite"/>first import</text><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.3478;0.3609;0.6826;0.6957;1" dur="7.6667s" repeatCount="indefinite"/>find the file</text><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.6957;0.7087;0.8565;0.8696;1" dur="7.6667s" repeatCount="indefinite"/>run it</text></g>
<g opacity="0"><animateMotion dur="7.6667s" begin="-3.8333s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.8696;1" path="M67 160 L207 160 L347 160 L487 160 L627 160 L767 160"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0326;0.837;0.8696;1" dur="7.6667s" begin="-3.8333s" repeatCount="indefinite"/><circle r="7" fill="#e08a1e" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="8.8286s" begin="-0.8s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.8414;1" path="M67 190 L207 190 L207 240 L767 240 L767 210"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0283;0.8131;0.8414;1" dur="8.8286s" begin="-0.8s" repeatCount="indefinite"/><circle r="7" fill="#2e9b5f" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0.8s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0113;0.1397;0.151;1" dur="8.8286s" repeatCount="indefinite"/>second import</text><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0.8s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.151;0.1624;0.8301;0.8414;1" dur="8.8286s" repeatCount="indefinite"/>hit: reuse</text></g>
<g opacity="0"><animateMotion dur="8.8286s" begin="-5.2143s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.8414;1" path="M67 190 L207 190 L207 240 L767 240 L767 210"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0283;0.8131;0.8414;1" dur="8.8286s" begin="-5.2143s" repeatCount="indefinite"/><circle r="7" fill="#2e9b5f" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="6.5619s" begin="-0.4s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.7257;1" path="M627 140 L627 100 L207 100 L207 140"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0381;0.6876;0.7257;1" dur="6.5619s" begin="-0.4s" repeatCount="indefinite"/><circle r="7" fill="#2f6fdd" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0.4s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0152;0.7104;0.7257;1" dur="6.5619s" repeatCount="indefinite"/>stored in sys.modules</text></g>
<g opacity="0"><animateMotion dur="7.7333s" begin="-2s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.6897;1" path="M647 140 L647 70 L227 70 L227 140"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0323;0.6573;0.6897;1" dur="7.7333s" begin="-2s" repeatCount="indefinite"/><circle r="7" fill="#d9534f" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-2s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0129;0.6767;0.6897;1" dur="7.7333s" repeatCount="indefinite"/>circular import: sees the half-built module</text></g>
</svg>

**Answer:** Python checks a cache first. Only on a miss does it find the
file, load it, run it, and store the result.

1. **Check `sys.modules`**, a dictionary of every module imported so far.
   If `foo` is there, use that object. Done. (Green path.)
2. **Find it.** Python asks the *finders* in `sys.meta_path` in order. The
   standard ones check built-in modules, frozen modules, then search the
   folders in `sys.path` for `foo.py`, a `foo/` package, or a compiled
   extension.
3. **Load it.** The finder returns a *spec* (where and how). A *loader*
   reads the file and compiles it to bytecode. Compiled code is cached in
   `__pycache__/foo.cpython-313.pyc` so the next run skips compiling.
4. **Register it** in `sys.modules` **before running the code.**
5. **Run the module's code** from top to bottom, in a fresh namespace. The
   names it defines become the module's attributes.
6. **Bind the name** `foo` in the importing code.

- **A module is a singleton.** Every `import foo` anywhere returns the same
  object. State at module level (a config dict, a connection) is shared.
- **Module code runs once**, at the first import, not at every import.
  Side effects at import time (connecting to a database, reading
  environment variables) happen at that moment. Avoid heavy work there.
- **`from foo import bar`** imports `foo` (same steps), then binds `bar` to
  that attribute. It copies the *reference* at that time. If `foo.bar` is
  later reassigned, your `bar` does not change.
- **`import foo.bar.baz`** imports each package in the chain.
- **`importlib.import_module("foo.bar")`** imports by a string name, which
  plugins and frameworks use. `importlib.reload(foo)` re-runs a module (not
  a safe tool for production).
- **Speed:** slow starts are often slow imports. Measure with
  `python -X importtime -c "import app"`.

## 2. "Where does Python look for modules? (`sys.path`)"

**Answer:** In a list of folders, in order. The first match wins.

- **`sys.path` usually contains, in order:**
    1. The folder of the script you ran (or the current folder for `-c`
       and interactive use).
    2. Folders listed in the `PYTHONPATH` environment variable.
    3. The standard library.
    4. `site-packages` (installed packages), often inside a virtual
       environment.
- **Shadowing bug:** a file named `random.py`, `json.py`, `email.py` or
  `test.py` in your project hides the standard module of the same name,
  because your folder comes first. The error looks like
  `AttributeError: module 'random' has no attribute 'randint'`. Rename your
  file.
- **See it:** `python -c "import sys; print(sys.path)"` and
  `import foo; print(foo.__file__)` to see which file was imported.
- **Do not edit `sys.path` in code** to make imports work. Install your
  project properly (an editable install, see the packaging page), and the
  problem goes away.
- **Run modules with `python -m package.module`** so the package context
  and `sys.path` are set up correctly.

## 3. "What is a package, and what do relative imports need?"

**Answer:** A package is a folder of modules. Imports inside it can be
absolute or relative.

```text
shop/
  __init__.py          # makes shop a package (can be empty)
  orders/
    __init__.py
    models.py
    service.py         # from .models import Order     (relative)
                       # from shop.orders.models import Order   (absolute)
```

- **`__init__.py`** runs when the package is imported. Keep it light.
  Re-exporting a few public names there is common
  (`from .models import Order`), and `__all__` lists what
  `from shop.orders import *` should expose.
- **Namespace packages:** a folder *without* `__init__.py` can still be
  imported (PEP 420). Mostly used when one logical package is split across
  several distribution folders. Missing `__init__.py` in your own package
  usually works, but can surprise tools.
- **Absolute imports** (`from shop.orders import models`) are clearer and
  recommended. **Relative imports** (`from . import models`,
  `from ..common import utils`) work only *inside a package* and break if
  you run the file directly as a script.
- **`__name__ == "__main__"`:** when a file is run as the main script its
  `__name__` is `"__main__"`. When imported, it is the module name. The
  `if __name__ == "__main__":` guard keeps script code from running on
  import.
- **Layout:** put code in a package, not loose files, and use the `src/`
  layout for libraries. See the packaging page.

## 4. "What is a circular import, and how do I fix it?"

**Answer:** Two modules import each other. Because a module is added to
`sys.modules` *before* its code finishes, the second module can receive a
half-built first module.

```python
# a.py
from b import B          # starts running b.py ...
class A: ...

# b.py
from a import A          # a is in sys.modules but A is not defined yet -> ImportError
class B: ...
```

- **What you see:** `ImportError: cannot import name 'A' from partially
  initialized module 'a' (most likely due to a circular import)`.
- **Fixes, best first:**
    1. **Restructure.** A cycle means the two modules are tangled. Move the
       shared piece to a third module both import.
    2. **Import the module, not the name** (`import a` then `a.A` later),
       so the lookup happens when the code runs, not when it is imported.
    3. **Import inside the function** that needs it (a deferred import).
       Works, but hides the dependency.
    4. **For type hints only,** import under `if TYPE_CHECKING:`. That block
       runs only for type checkers. See
       [Static Typing in Depth](../types-and-data-modeling/static-typing-in-depth.md).
- **Prevention:** keep dependencies pointing one way (high-level modules
  import low-level ones, not the reverse). See
  [Cohesion & Coupling](../../architecture/cohesion-and-coupling.md).

## 5. "How do plugins and dynamic imports work?"

**Answer:** By importing a module from a string name, or through entry
points.

- **`importlib.import_module(name)`** loads a module chosen at runtime,
  for example from a setting like `"myapp.backends.redis"`. Django and
  many frameworks use this for settings.
- **Entry points:** an installed package can advertise plugins in its
  metadata (`[project.entry-points]`). Tools find them with
  `importlib.metadata.entry_points()`. This is how `pytest` plugins and
  command-line tools are discovered.
- **Security:** never import a module whose name comes from user input.
  Importing runs code.
- **Speeding up startup:** import heavy libraries lazily (inside the
  function) in command-line tools where start time matters, and measure
  with `-X importtime`.

## 6. Interview Questions You're Likely to Get Asked

**Mechanics**

- "What happens on `import foo`?" — expects the cache check, find, load,
  register, run, bind steps (§1).
- "Why does a module's top-level code run only once?" — expects
  `sys.modules` caching (§1).
- "`import foo` vs `from foo import bar`?" — expects a module binding vs a
  reference copied at import time (§1).

**Problems**

- "Why do I get `module has no attribute` for a standard module?" —
  expects shadowing by a local file of the same name (§2).
- "What is a circular import and how do you fix it?" — expects the
  half-initialized module, then restructure first (§4).
- "Absolute vs relative imports?" — expects package context and the script
  limitation (§3).
- "What does `if __name__ == '__main__'` do?" — expects script vs import
  behavior (§3).

## Code Samples

No dedicated code samples for this page. Useful commands:

```bash
python -c "import sys; print('\n'.join(sys.path))"
python -c "import json; print(json.__file__)"
python -X importtime -c "import app" 2> imports.txt      # which imports are slow?
python -m pytest --import-mode=importlib                 # a safer import mode for tests
```
