---
title: "Python Packaging & Dependency Management: venv, pyproject.toml, Wheels, Lockfiles & uv"
---

# Python Packaging & Dependency Management: venv, pyproject.toml, Wheels, Lockfiles & uv

How a Python project declares its dependencies, how code becomes an
installable package, and how to make installs repeatable. Builds on
[The Import System](python-import-system.md) (`sys.path`, site-packages).
Containers that use this are in
[Production Container Images](../../cloud-devops/docker/docker-production-images.md)
and [Images, Layers & BuildKit](../../cloud-devops/docker/images-layers-and-buildkit.md).

## 1. "Why do virtual environments exist?"

**Answer:** So each project has its own set of packages, instead of one
shared pile that breaks when two projects need different versions.

- **The problem:** project A needs `requests 2.28`, project B needs `2.32`.
  Installing both into one Python makes one of them break.
- **A virtual environment (venv)** is a folder with its own Python
  interpreter link and its own `site-packages`. Activating it puts it first
  on your `PATH`.

```bash
python -m venv .venv
source .venv/bin/activate            # Windows: .venv\Scripts\activate
python -m pip install requests       # goes into .venv only
deactivate
```

- **Never install project packages into the system Python.** Linux tools
  may depend on it.
- **Do not commit `.venv`.** Commit the files that *describe* it (§3).
- **Which Python:** tools such as `pyenv` and `uv python` install and pick
  specific versions.
- **Containers** act as the environment in production, but you still use a
  venv or an isolated install inside the image.

## 2. "What goes in `pyproject.toml`?"

**Answer:** The single file that describes your project: its name, version,
dependencies, and how to build it.

```toml
[build-system]                       # how to build the package
requires = ["hatchling"]
build-backend = "hatchling.build"

[project]                            # metadata and dependencies (PEP 621)
name = "shop-orders"
version = "1.4.2"
requires-python = ">=3.12"
dependencies = [
    "httpx>=0.27,<1",
    "pydantic>=2.7",
]

[project.optional-dependencies]       # extras: pip install "shop-orders[postgres]"
postgres = ["psycopg[binary]>=3.2"]

[dependency-groups]                   # dev-only tools, not shipped (PEP 735)
dev = ["pytest>=8", "mypy"]

[project.scripts]                     # creates a command: `shop-orders`
shop-orders = "shop.cli:main"
```

- **Build backend:** the tool that turns your source into a package:
  `setuptools`, `hatchling`, `flit`, `poetry-core`, or `maturin` (for Rust
  extensions). You pick one in `[build-system]`, and the frontend (`pip`,
  `uv`, `python -m build`) just calls it.
- **Version specifiers:** `>=1.2,<2` allows 1.x from 1.2. `~=1.2` is
  "compatible release" (`>=1.2,<2`). `==1.2.3` pins exactly.
- **Library vs application:**
    - A **library** declares *loose* ranges (so it fits in many projects).
    - An **application** pins exact versions with a lock file (§3).
- **Source layout:** put code in `src/shop/...` so tests import the
  *installed* package, not the folder next to them, which catches missing
  files and packaging errors.
- **Editable install** (`pip install -e .`): links your working folder, so
  code changes apply without reinstalling.
- **Old style:** `setup.py` and `setup.cfg` still exist in older projects.
  New projects use `pyproject.toml`.
- **Single-file scripts** can carry their own dependencies in a comment
  block (PEP 723), which tools such as `uv run script.py` read.

## 3. "How do I make installs repeatable?"

**Answer:** Record the *exact* versions of everything, including indirect
dependencies, in a lock file, and install from it.

- **The problem:** `requests>=2` installs a different version next month.
  A build that passed yesterday can fail today, or worse, behave
  differently in production than in testing.
- **Direct vs transitive:** you depend on `httpx`. `httpx` depends on
  `httpcore` and others. A lock file records all of them.
- **Tools:**

| Tool | Notes |
|---|---|
| **pip** + `requirements.txt` | Universal. `pip freeze > requirements.txt` captures exact versions. Add hashes with `pip-compile --generate-hashes` |
| **pip-tools** | `requirements.in` (what you want) compiles into `requirements.txt` (exact pins) |
| **uv** | A very fast installer and project manager from Astral. `uv lock` writes `uv.lock`, `uv sync` installs it, `uv run` runs commands in the environment. Also has a pip-compatible mode |
| **Poetry** | Project and dependency manager with `poetry.lock` |
| **PDM, Hatch** | Alternatives with similar ideas |

- **Install with the lock file in CI and production** (`uv sync --frozen`,
  or `pip install -r requirements.txt --require-hashes`). Update it on
  purpose, in its own commit, then run the tests.
- **Resolution:** the *resolver* picks versions that satisfy every
  constraint. When two packages need incompatible versions, you get a
  conflict error. Loosen a range, or upgrade one side.
- **Separate dev and runtime dependencies** so production images stay small
  and have fewer things to attack.
- **Update regularly** (Dependabot or Renovate open pull requests), or old
  pins become security holes.

## 4. "What is the difference between a wheel and an sdist?"

<svg viewBox="0 20 900 330" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Live view of Python packaging: source is built into a wheel and sdist, uploaded to an index, then resolved and installed into a virtual environment" style="width:100%;max-width:900px;height:auto;display:block;margin:0 auto;font-family:sans-serif">
<circle cx="247.8" cy="331" r="6" fill="#d9534f" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="312.6" cy="331" r="6" fill="#e08a1e" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="389.72" cy="331" r="6" fill="#2f6fdd" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="503.8" cy="331" r="6" fill="#17a2b8" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="587.08" cy="331" r="6" fill="#2e9b5f" stroke="#ffffff" stroke-width="1.5"/>
<path d="M150 77 L200 77" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M360 77 L410 77" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M570 77 L620 77" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M700 114 L540 230" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M580 267 L650 267" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M80 60 L280 60 L490 60" fill="none" stroke="#d9534f" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M490 95 L700 95" fill="none" stroke="#e08a1e" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M500 230 L690 114" fill="none" stroke="#2f6fdd" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M720 114 L560 230" fill="none" stroke="#17a2b8" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M500 285 L760 285" fill="none" stroke="#2e9b5f" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<rect x="10" y="40" width="140" height="74" rx="8" fill="#f0f0f0" stroke="#999"/>
<text x="80" y="72.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Your project</text>
<text x="80" y="89.5" text-anchor="middle" font-size="11" fill="#1a1a1a">pyproject.toml, src/</text>
<rect x="200" y="40" width="160" height="74" rx="8" fill="#e8f0fe" stroke="#4a6fa5"/>
<text x="280" y="72.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Build backend</text>
<text x="280" y="89.5" text-anchor="middle" font-size="11" fill="#1a1a1a">python -m build</text>
<rect x="410" y="40" width="160" height="74" rx="8" fill="#fff4e0" stroke="#b9822f"/>
<text x="490" y="72.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Artifacts</text>
<text x="490" y="89.5" text-anchor="middle" font-size="11" fill="#1a1a1a">sdist + wheel</text>
<rect x="620" y="40" width="160" height="74" rx="8" fill="#e6f4ea" stroke="#3f8f5a"/>
<text x="700" y="72.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Index</text>
<text x="700" y="89.5" text-anchor="middle" font-size="11" fill="#1a1a1a">PyPI or private</text>
<rect x="410" y="230" width="170" height="74" rx="8" fill="#e8f0fe" stroke="#4a6fa5"/>
<text x="495" y="262.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Installer</text>
<text x="495" y="279.5" text-anchor="middle" font-size="11" fill="#1a1a1a">pip or uv: resolve</text>
<rect x="650" y="230" width="220" height="74" rx="8" fill="#d6f1e1" stroke="#3f8f5a"/>
<text x="760" y="262.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Virtual environment</text>
<text x="760" y="279.5" text-anchor="middle" font-size="11" fill="#1a1a1a">site-packages</text>
<text x="257.8" y="335" text-anchor="start" font-size="11" fill="#1a1a1a">build</text>
<text x="322.6" y="335" text-anchor="start" font-size="11" fill="#1a1a1a">publish</text>
<text x="399.72" y="335" text-anchor="start" font-size="11" fill="#1a1a1a">ask the index</text>
<text x="513.8" y="335" text-anchor="start" font-size="11" fill="#1a1a1a">download</text>
<text x="597.08" y="335" text-anchor="start" font-size="11" fill="#1a1a1a">install</text>
<rect x="197" y="37" width="166" height="80" rx="10" fill="none" stroke="#d9534f" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0;1;1;0;0" keyTimes="0;0.6846;0.7692;0.9154;1;1;1;1;1;1" dur="2.3636s" repeatCount="indefinite"/></rect>
<rect x="407" y="37" width="166" height="80" rx="10" fill="none" stroke="#d9534f" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.4923;0.5769;0.8308;0.9154;1" dur="2.3636s" repeatCount="indefinite"/></rect>
<rect x="617" y="37" width="166" height="80" rx="10" fill="none" stroke="#e08a1e" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0;1;1;0;0" keyTimes="0;0.5848;0.7135;0.8713;1;1;1;1;1;1" dur="1.5545s" repeatCount="indefinite"/></rect>
<rect x="407" y="227" width="176" height="80" rx="10" fill="none" stroke="#17a2b8" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.3629;0.4888;0.8666;0.9925;1" dur="1.5881s" repeatCount="indefinite"/></rect>
<rect x="647" y="227" width="226" height="80" rx="10" fill="none" stroke="#2e9b5f" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0;1;1;0;0" keyTimes="0;0;0.1189;0.4054;0.5243;0.9297;1;1;1;1" dur="1.6818s" repeatCount="indefinite"/></rect>
<g opacity="0"><animateMotion dur="4.7273s" begin="-0s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.7885;1" path="M80 60 L280 60 L490 60"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0529;0.7356;0.7885;1" dur="4.7273s" begin="-0s" repeatCount="indefinite"/><circle r="7" fill="#d9534f" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0212;0.3635;0.3846;1" dur="4.7273s" repeatCount="indefinite"/>source</text><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.3846;0.4058;0.7673;0.7885;1" dur="4.7273s" repeatCount="indefinite"/>build</text></g>
<g opacity="0"><animateMotion dur="4.7273s" begin="-2.3636s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.7885;1" path="M80 60 L280 60 L490 60"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0529;0.7356;0.7885;1" dur="4.7273s" begin="-2.3636s" repeatCount="indefinite"/><circle r="7" fill="#d9534f" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="3.1091s" begin="-0.8s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.614;1" path="M490 95 L700 95"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0491;0.5649;0.614;1" dur="3.1091s" begin="-0.8s" repeatCount="indefinite"/><circle r="7" fill="#e08a1e" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0.8s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0322;0.5819;0.614;1" dur="3.1091s" repeatCount="indefinite"/>upload (trusted publishing)</text></g>
<g opacity="0"><animateMotion dur="3.1091s" begin="-2.3545s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.614;1" path="M490 95 L700 95"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0491;0.5649;0.614;1" dur="3.1091s" begin="-2.3545s" repeatCount="indefinite"/><circle r="7" fill="#e08a1e" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="3.4261s" begin="-0.4s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.6497;1" path="M500 230 L690 114"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.052;0.5978;0.6497;1" dur="3.4261s" begin="-0.4s" repeatCount="indefinite"/><circle r="7" fill="#2f6fdd" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0.4s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0292;0.6206;0.6497;1" dur="3.4261s" repeatCount="indefinite"/>which versions? which dependencies?</text></g>
<g opacity="0"><animateMotion dur="3.4261s" begin="-2.1131s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.6497;1" path="M500 230 L690 114"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.052;0.5978;0.6497;1" dur="3.4261s" begin="-2.1131s" repeatCount="indefinite"/><circle r="7" fill="#2f6fdd" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="3.1763s" begin="-1.2s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.6222;1" path="M720 114 L560 230"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0498;0.5724;0.6222;1" dur="3.1763s" begin="-1.2s" repeatCount="indefinite"/><circle r="7" fill="#17a2b8" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-1.2s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0315;0.5907;0.6222;1" dur="3.1763s" repeatCount="indefinite"/>wheel files</text></g>
<g opacity="0"><animateMotion dur="3.1763s" begin="-2.7881s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.6222;1" path="M720 114 L560 230"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0498;0.5724;0.6222;1" dur="3.1763s" begin="-2.7881s" repeatCount="indefinite"/><circle r="7" fill="#17a2b8" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="3.3636s" begin="-0.6s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.7027;1" path="M500 285 L760 285"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0562;0.6465;0.7027;1" dur="3.3636s" begin="-0.6s" repeatCount="indefinite"/><circle r="7" fill="#2e9b5f" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0.6s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0297;0.673;0.7027;1" dur="3.3636s" repeatCount="indefinite"/>unpack wheel</text><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0.6s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.7027;0.7027;0.7027;0.7027;1" dur="3.3636s" repeatCount="indefinite"/>installed</text></g>
<g opacity="0"><animateMotion dur="3.3636s" begin="-2.2818s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.7027;1" path="M500 285 L760 285"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0562;0.6465;0.7027;1" dur="3.3636s" begin="-2.2818s" repeatCount="indefinite"/><circle r="7" fill="#2e9b5f" stroke="#ffffff" stroke-width="2"/></g>
</svg>

**Answer:** A wheel is a ready-to-unpack package. An sdist is source that
must be built first.

- **Wheel (`.whl`):** a zip with the files already in place (and compiled
  code for a specific platform and Python version). Installing is copying
  files. Fast and safe, with no code run on your machine.
- **sdist (`.tar.gz`):** the source. Installing it runs the build backend,
  which may need compilers and system libraries. Slower and more likely to
  fail.
- **Platform tags** in a wheel name show where it works, for example
  `cp313-manylinux_2_28_x86_64` (CPython 3.13, Linux, 64-bit Intel/AMD).
  Pure-Python wheels are `py3-none-any` and work anywhere.
- **Why it matters:** when a package has no wheel for your Python or
  platform (a new Python version, ARM, Alpine Linux's musl), `pip` falls
  back to building from source. That is why a new Python can break an
  install until packages publish wheels.
- **Build and publish:**

```bash
python -m build                       # creates dist/shop_orders-1.4.2.tar.gz and a .whl
python -m twine check dist/*
# upload to PyPI, ideally from CI with "trusted publishing" (no long-lived token)
```

- **Trusted publishing:** PyPI can trust your CI provider through OIDC
  (OpenID Connect), so you do not store a secret upload token.
- **Private packages:** use a private index (an artifact repository or
  cloud service) and configure `pip`/`uv` to use it. Beware of
  *dependency confusion*: ensure internal names cannot be taken from the
  public index.

## 5. "How do I keep dependencies safe?"

**Answer:** Know what you install, pin it, and scan it.

- **Supply chain risks:** typosquatted names (`reqeusts`), hijacked
  packages, malicious install scripts in sdists.
- **Habits that help:**
    - Install from the lock file with hashes.
    - Prefer wheels, and review new dependencies before adding them.
    - Scan with `pip-audit` or your platform's dependency scanner on every
      build.
    - Generate an SBOM (Software Bill of Materials) so you can answer "are
      we affected?" quickly. See
      [Container Security Hardening §8](../../cloud-devops/docker/container-security-hardening.md#8-how-do-you-secure-the-image-supply-chain).
    - Keep few dependencies. Each one is code you trust.
- **AI-assisted coding:** assistants sometimes suggest packages that do not
  exist, or names close to real ones. Attackers register those names
  ("slopsquatting"). Check that a package is real, maintained and the
  correct one before installing it.

## 6. "What does a good project layout and workflow look like?"

```text
shop-orders/
  pyproject.toml
  uv.lock                      # committed lock file
  src/shop/...                 # your package
  tests/
  .python-version              # which Python
  README.md
```

- **New developer:** clone, run `uv sync`, run the tests.
- **CI:** install from the lock file, run lint, type checks and tests on
  every Python version you support. See
  [Static Typing in Depth](../types-and-data-modeling/static-typing-in-depth.md)
  and [pytest in Depth](../testing-and-logging/pytest-in-depth.md).
- **Docker:** copy the dependency files first and install, then copy the
  code, so the install layer is cached. See
  [A Small, Cacheable Dockerfile](../../cloud-devops/docker/docker-production-images.md#a-small-cacheable-dockerfile).
- **Releasing:** tag a version, CI builds and publishes. Follow semantic
  versioning (major.minor.patch) so users know what a change means.
- **Python versions:** declare `requires-python`, and test the oldest and
  newest you claim to support.

## 7. Interview Questions You're Likely to Get Asked

**Environments and files**

- "Why use a virtual environment?" — expects per-project isolation (§1).
- "What is `pyproject.toml` for?" — expects metadata, dependencies and the
  build backend (§2).
- "Library vs application dependencies?" — expects loose ranges vs a lock
  file with exact versions (§2, §3).

**Repeatability and safety**

- "Why is a lock file important?" — expects reproducible builds, including
  transitive dependencies (§3).
- "Wheel vs sdist?" — expects prebuilt vs build-on-install, and why wheels
  are safer and faster (§4).
- "A package installs fine on my laptop but not in Docker. Why?" —
  expects missing wheels for the platform (Alpine/ARM) forcing a build
  from source (§4).
- "How do you protect against malicious dependencies?" — expects pinning,
  hashes, scanning, small dependency set (§5).

## Code Samples

No dedicated code samples for this page. A complete flow with `uv`:

```bash
uv init shop-orders && cd shop-orders
uv add httpx pydantic              # writes pyproject.toml and uv.lock
uv add --dev pytest mypy
uv run pytest                      # runs inside the managed environment
uv build                           # creates the sdist and wheel in dist/
```
