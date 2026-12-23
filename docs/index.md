---
title: Home
icon: lucide/house
---

# Software Engineering Interview Prep, Start to Staff

**A Living, Multi-Domain Study & Interview Guide**

A full map of software engineering — Computer Science Fundamentals, Frontend, Python, Rust, Backend,
Architecture, Microservices & Distributed Systems, Software Testing,
Cyber Security, Database, Data Engineering, Cloud & DevOps, AI & LLM, Machine Learning,
Algorithms, and Interview Prep — sixteen domains, 260+ chapters and
still growing, built from real practice sessions rather than a static
checklist.

- Each domain runs from real fundamentals up through senior/staff
  depth — this isn't scoped to one experience level or to backend
  alone.
- Most of it is **language-agnostic** — system design, architecture,
  testing, security, databases, cloud/DevOps, and behavioral prep
  apply whether the primary stack is Python, Go, Ruby, Rust, or a
  frontend framework.
- Python and Django get the deepest, most detailed coverage of any
  track on this site, since that's the author's own specialization and
  current job search — everything else stands on its own.

Hiring itself has changed, too — interviewers now routinely ask how
candidates actually use AI tools day to day, live coding happens with
an AI assistant in the room (not against one), some first-round panels
are run by an adaptive AI interviewer instead of a human, and resumes
increasingly pass through an AI-driven ATS before a person ever reads
them.
[Interviewing in the AI Era](interview-prep/interviewing-in-the-ai-era.md)
covers that layer directly.

## About this book

A living, multi-domain engineering study guide — not a single track
scoped to one role or one experience level.

- Covers the full breadth of a software engineering career: frontend,
  backend, architecture, QA/testing, cyber security, databases, cloud
  & DevOps, AI/LLM, algorithms, and interview prep.
- Each domain starts from real fundamentals (e.g. Manual Testing
  Fundamentals, Cybersecurity for Beginners, what an AI model even is)
  and goes up through senior/staff-level depth (e.g. distributed
  consensus, Terraform in production, the Staff Engineer mindset) — it
  serves someone starting a track from zero just as well as someone
  already deep into one.
- Python and Django get the deepest, most detailed coverage since
  that's the author's own specialization and current job search, but
  that lives in its own dedicated [Python](#python) track rather than
  being baked into the rest of the guide. A Go, Kotlin, Ruby, Rust, or
  frontend engineer gets full value from everything else.

## Who should read this

- Anyone preparing for a software engineering interview, at any level
  from "learning the fundamentals" to Staff Engineer
- Engineers specializing in one domain — frontend, backend, QA,
  security, data, or cloud/DevOps — who want that domain covered in
  real depth, not a shallow survey
- Engineers targeting roles in AI/ML, distributed systems, or
  fullstack platforms
- Technical leads advancing toward Staff Engineer positions
- Python/Django engineers specifically, where this guide's deepest,
  most detailed track lives

## What this covers

- Frontend, backend, and architecture — language-agnostic system
  design, distributed architecture, and microservices at scale, plus a
  deep Python/Django track and Go/Kotlin/React/React
  Native/TypeScript/Angular material
- Software testing and QA, from manual test design through
  property-based and mutation testing
- Cyber security, from a beginner's roadmap through offensive
  security, SecOps, compliance, and AI/LLM-specific security
- Databases and data engineering, cloud/DevOps (a full AWS + Terraform
  + CI/CD ramp plan, including SAA-C03 exam prep), and algorithms/DSA
- AI/LLM integration and conversational agent development, starting
  from "what is a model" for readers with zero prior AI knowledge
- Machine learning, from classical algorithms and model evaluation
  through deep learning fundamentals, MLOps, and ML system design
- Technical leadership and interview mastery, including
  industry-vertical case studies (healthcare, fintech, telecom, energy)

## Current job-search track: Senior Python/Django

Practice work from live sessions lives as "Practice Notes" sections
inside the relevant chapter, not on separate pages:

- Mutable default arguments → [Practical Patterns](python/language-fundamentals/practical-patterns.md#practice-notes-from-live-session)
- `select_related` vs `prefetch_related` → [Django ORM Query Cheat Sheet](python/web-frameworks/django/django-orm.md#practice-notes-from-live-session)
- SQL window functions + practice sandbox → [PostgreSQL for Scale](database/architecture/postgresql-for-scale.md#practice-notes-from-live-session)
- Project stories for system-design questions → [Personal Project Stories](interview-prep/project-stories.md)
- Django & DRF in depth (serializers, permissions, auth, signals, migrations, testing, caching) → [Django & DRF Deep Dive](python/web-frameworks/django/django-drf.md)

## Contents

Organized by domain instead of by when each topic was added — each
top-level area one click deep from here.

### Computer Science Fundamentals

Start here. How a computer runs your code and how computers talk to each
other: the foundation under every other domain. Language- and
cloud-independent, it explains *why* much of the rest of the guide behaves
the way it does.

- **How Programs Run**
    - [How Interpreters & Compilers Actually Work](computer-science/how-programs-run/how-interpreters-and-compilers-work.md) —
      lexing/parsing/AST, bytecode, JIT compilation (animated), the CPU's fetch-decode-execute cycle
    - [Computer Architecture & How a CPU Actually Processes Instructions](computer-science/how-programs-run/computer-and-cpu-architecture.md) —
      registers/ALU/control unit, pipelining (animated), branch prediction
      and Spectre/Meltdown, CISC vs. RISC, why multi-core is real hardware
      parallelism
    - [The OS Kernel](computer-science/how-programs-run/operating-system-kernel.md) —
      system calls, scheduling, virtual memory, interrupts, boot (animated)
- **Networking Fundamentals**
    - [The Network Layers](computer-science/networking-fundamentals/network-layers-osi-and-tcp-ip.md) — OSI vs TCP/IP, encapsulation, L2 to L7, troubleshooting by layer
    - [IP, Routing & NAT](computer-science/networking-fundamentals/ip-addressing-routing-and-nat.md) — IP addresses, routing tables, ARP, TTL, NAT, ports
    - [TCP & UDP](computer-science/networking-fundamentals/tcp-and-udp.md) — handshake, reliability, flow and congestion control, UDP, sockets
    - [DNS Fundamentals](computer-science/networking-fundamentals/dns-fundamentals.md) — the resolution chain, TTL and caching, record types, dig
    - [HTTP & TLS](computer-science/networking-fundamentals/http-and-tls.md) — HTTP/1.1 to 3, the TLS handshake, certificates
    - [How the Internet Moves Files](computer-science/networking-fundamentals/how-the-internet-moves-files.md) — TCP segmentation, multipart uploads, chunked transfer, Range requests
    - [What Happens When You Type a URL](computer-science/networking-fundamentals/what-happens-when-you-type-a-url.md) — every layer working together, with where it can fail

### Frontend

- [Frontend Fundamentals](frontend/frontend-fundamentals.md)
- [CSS & Styling Frameworks](frontend/css-styling-frameworks.md)
- [CMS Platforms](frontend/cms-platforms.md)
- [AI-Assisted Development Tools & Workflows](frontend/ai-assisted-development.md)
- **JavaScript**
    - [JavaScript & TypeScript Fundamentals](frontend/js-ts/javascript-and-typescript-fundamentals.md) —
      SOLID/cohesion in JS, immutability, currying, `Map` vs. object, the TS type system
    - [React & React Native](frontend/js-ts/react-and-react-native.md) —
      rendering performance, Redux/Immer/RTK Query, the RN bridge architecture
    - [TypeScript & Angular for Backend Leads](frontend/js-ts/typescript-and-angular-for-backend-leads.md)

### Python

This site's deepest, most detailed track, since that's the author's
own specialization and current job search — generic section name on
purpose, covers any Python framework added here later (web, desktop,
or otherwise), not just Django/FastAPI.

- **Language Fundamentals**
    - [Python's Execution Model](python/language-fundamentals/pythons-execution-model.md)
    - [Python Implementations: CPython, PyPy, GraalPy & Beyond](python/language-fundamentals/python-implementations.md) —
      what PyPy's JIT actually speeds up, GraalVM interop, why Jython/IronPython stalled, MicroPython for embedded
    - [Syntax Idioms & Expressions](python/language-fundamentals/syntax-idioms-and-expressions.md) —
      conditional expressions, list/dict/set/generator comprehensions,
      the walrus operator, unpacking, `match`/`case`, f-strings
    - [Iterators, Generators & Coroutines](python/language-fundamentals/iterators-generators-and-coroutines.md) — the iterator protocol, generators, lazy pipelines, coroutines
    - [Exceptions & Error Handling](python/language-fundamentals/exceptions-and-error-handling.md) — propagation, chaining, designing errors, exception groups
    - [Python Internals & Advanced OOP](python/language-fundamentals/python-internals-and-advanced-oop.md) — descriptors, metaclasses, MRO, dunder-method correctness
    - [Practical Patterns](python/language-fundamentals/practical-patterns.md)
    - [Python 3.13 & 3.14 Features](python/language-fundamentals/modern-python-3-13-and-3-14.md) — free-threading, t-strings, deferred annotations, interpreters
- **Types & Data Modeling**
    - [Data Modeling: Dataclasses & Pydantic](python/types-and-data-modeling/data-modeling-dataclasses-and-pydantic.md) — dataclass, NamedTuple, TypedDict, Enum, Pydantic at the boundary
    - [Static Typing in Depth](python/types-and-data-modeling/static-typing-in-depth.md) — gradual typing, mypy/pyright, generics, ParamSpec, adoption
    - [Typing & Generics](python/types-and-data-modeling/typing-and-generics.md)
- **Modules & Packaging**
    - [The Import System](python/modules-and-packaging/python-import-system.md) — sys.modules, finders, packages, circular imports
    - [Packaging & Dependencies](python/modules-and-packaging/packaging-and-dependency-management.md) — venv, pyproject.toml, wheels, lock files, uv, supply chain
- **Performance & Memory**
    - [Bit Manipulation Basics](python/performance-and-memory/bit-manipulation-basics.md)
    - [Memory & Caching](python/performance-and-memory/memory-and-caching.md)
    - [Data Structures & Their Memory Model](python/performance-and-memory/data-structures-and-memory.md)
    - [Profiling & Optimization](python/performance-and-memory/profiling-and-optimization.md) —
      cProfile/py-spy, tracemalloc, algorithmic complexity, bounding async concurrency
- **Concurrency & Parallelism**
    - [Choosing a Concurrency Model](python/concurrency/choosing-a-concurrency-model.md)
    - [Threading & the GIL](python/concurrency/threading-and-the-gil.md)
    - [AsyncIO Internals](python/concurrency/asyncio-internals.md)
    - [Worker Pools & Backpressure](python/concurrency/worker-pools-and-backpressure.md)
    - [Multiprocessing in Practice](python/concurrency/multiprocessing-in-practice.md)
    - [Capstone: A Concurrent Data Pipeline](python/concurrency/concurrent-data-pipeline-capstone.md)
- **Testing & Logging**
    - [pytest in Depth](python/testing-and-logging/pytest-in-depth.md) — fixtures and scopes, parametrize, mocking, plugins
    - [Logging in Depth](python/testing-and-logging/logging-in-depth.md) — logger hierarchy, handlers, dictConfig, structured logs
- **Web Frameworks**
    - [Choosing a Python Web Framework](python/web-frameworks/choosing-a-python-web-framework.md) —
      Django vs. FastAPI vs. Node/Rails/Spring Boot, and when each wins
    - **Django & DRF**
        - **Django In Depth**
            - [Request Lifecycle & Middleware](python/web-frameworks/django/django-request-lifecycle-and-middleware.md) — WSGI/ASGI, middleware order, URL routing, errors
            - [Models & Migrations](python/web-frameworks/django/django-models-and-migrations.md) — fields, constraints, migration internals, zero-downtime schema changes
            - [ORM Internals & Performance](python/web-frameworks/django/django-orm-internals-and-performance.md) — lazy QuerySets, N+1, transactions, measuring queries
            - [Django ORM Query Cheat Sheet](python/web-frameworks/django/django-orm.md)
            - [Views, Forms & Templates](python/web-frameworks/django/django-views-forms-and-templates.md) — class-based views, form validation, templates, partials
            - [Auth, Sessions & Security](python/web-frameworks/django/django-auth-sessions-and-security.md) — login, sessions, CSRF, XSS, production hardening
            - [Caching, Async & Tasks](python/web-frameworks/django/django-caching-async-and-tasks.md) — cache levels and stampedes, ASGI, Celery vs Django tasks
            - [Settings & Deployment](python/web-frameworks/django/django-settings-and-deployment.md) — settings, gunicorn, connections, static files, containers
            - [Testing in Depth](python/web-frameworks/django/testing-django-in-depth.md) — test database, TestCase, pytest-django, parallel runs
        - [Django & DRF Deep Dive](python/web-frameworks/django/django-drf.md) — serializers, permissions,
          auth, signals, migrations, testing, caching
    - **FastAPI**
        - [Routing & Pydantic Validation](python/web-frameworks/fastapi/fastapi-routing-and-validation.md) —
          path/query/body parameters, validators, response models, auto `422`s
        - [Dependency Injection & Background Tasks](python/web-frameworks/fastapi/fastapi-dependency-injection.md)
        - [Auth, Middleware & Lifecycle Events](python/web-frameworks/fastapi/fastapi-auth-and-middleware.md) —
          OAuth2/JWT, security scopes, Starlette middleware ordering, `lifespan` startup/shutdown
        - [Database Integration & Testing](python/web-frameworks/fastapi/fastapi-database-and-testing.md) —
          SQLAlchemy 2.0 async + Alembic, `httpx.AsyncClient`, dependency overrides
        - [Performance & Production Patterns](python/web-frameworks/fastapi/fastapi-performance-patterns.md) —
          connection pooling, WebSockets, ASGI vs. WSGI
- **Odoo**
    - **Framework**
        - [ORM & Recordsets](python/odoo/framework/odoo-orm-and-recordsets.md) —
          recordsets, domains, x2many commands, computed fields, `env`
        - [Views, Actions & QWeb](python/odoo/framework/odoo-views-actions-and-qweb.md) —
          menu → action → view, view inheritance, new expression syntax, QWeb directives
        - [Inheritance & Customization](python/odoo/framework/odoo-inheritance.md) —
          `_inherit` vs `_inherits`, `super()`, XPath view changes, mixins
        - [Security Model](python/odoo/framework/odoo-security.md) —
          `ir.access` rows with domains, multi-company, `sudo()`
        - [Mail, Chatter & Activities](python/odoo/framework/odoo-mail-chatter-and-activities.md) —
          `mail.thread`, tracking, email routing and aliases, `activity_schedule`
        - [Wizards & Reports](python/odoo/framework/odoo-wizards-and-reports.md) —
          transient models, `active_ids`, report actions, `_get_report_values`, `t-lang`
        - [Data Files, Sequences & Translations](python/odoo/framework/odoo-data-sequences-and-translations.md) —
          `noupdate`, `ir.sequence` (standard vs. no-gap), `.po` files
        - [Automation & Server Actions](python/odoo/framework/odoo-automation-and-server-actions.md) —
          triggers, before/after filters, how rules patch `write`, rule vs. code
        - [Performance & Testing](python/odoo/framework/odoo-performance-and-testing.md) —
          prefetching, N+1, `read_group`, `TransactionCase`, `Form`
    - **Integration & Frontend**
        - [External API (JSON-2)](python/odoo/integration/odoo-external-api.md) —
          bearer API keys, one transaction per call, moving off XML-RPC
        - [OWL & the Web Client](python/odoo/integration/odoo-owl-and-the-web-client.md) —
          Owl components, asset bundles, registries, services, `patch`
    - **Operations**
        - [Upgrades & Migration Scripts](python/odoo/operations/odoo-upgrades-and-migrations.md) —
          pre/post/end scripts, the exact upgrade order, hooks, upgrading custom modules
        - [Configuration & Deployment](python/odoo/operations/odoo-configuration-and-deployment.md) —
          `odoo.conf`, workers and limits, `proxy_mode`, what to check before going live
    - **Core Apps Flow**
        - [Sales to Cash](python/odoo/core-apps/odoo-sales-to-cash-flow.md) —
          bridge modules, hook methods, confirm → delivery → invoice, traced in the source
        - [Inventory Internals](python/odoo/core-apps/odoo-inventory-internals.md) —
          moves vs. quants, stock rules, reservation, what validate really does
        - [Accounting Internals](python/odoo/core-apps/odoo-accounting-internals.md) —
          `account.move`, journal items, balance check, posting, reconciliation
        - [Purchase to Pay](python/odoo/core-apps/odoo-purchase-to-pay-flow.md) —
          `_run_buy`, PO merging, approval, receipt, vendor bill
        - [Manufacturing Internals](python/odoo/core-apps/odoo-manufacturing-internals.md) —
          BoM vs. MO, `_run_manufacture`, multi-level shortages, mark as done
        - [Point of Sale Internals](python/odoo/core-apps/odoo-point-of-sale-internals.md) —
          offline sync with `sync_from_ui`, sessions, one combined entry at close
    - [Build an Odoo App: The Step-by-Step Plan](python/odoo/build-an-odoo-app-plan.md) —
      a Service Desk build in three parts (13 core steps, 7 design steps, 6 platform steps), each with a check and the page to read first
- **Python Standard Library**
    - [Pathlib & File Operations](python/standard-library/pathlib-and-file-operations.md)
    - [Collections & Itertools](python/standard-library/collections-and-itertools.md)
    - [Configuration & CLI Tools](python/standard-library/config-and-cli-tools.md)
    - [Functools: Caching & Decorators](python/standard-library/functools-patterns.md)
    - [Regex & Text Processing](python/standard-library/regex-and-text-processing.md)

### Rust

A deep, version-checked track for becoming a Rust expert, written for
**Rust 1.99** and the **2024 edition**. Every page has runnable code
in `code_samples/rust/` that was compiled and run, and real compiler
errors. Start at the roadmap, then follow the groups in order.

- [Rust Learning Roadmap](rust/rust-learning-roadmap.md) — the path, the stages, how to practice, and the reading list
- **Foundations**
    - [Toolchain & Cargo](rust/foundations/rust-toolchain-and-cargo.md) —
      rustup, editions, what `cargo build` does, profiles, features, workspaces
    - [Ownership & Borrowing](rust/foundations/rust-ownership-and-borrowing.md) —
      moves, drop order, the borrow rules and why they exist, reading borrow errors
    - [Lifetimes](rust/foundations/rust-lifetimes.md) —
      elision, structs that borrow, `'static`, higher-ranked bounds, 2024 `impl Trait` capture
    - [Types, Enums & Patterns](rust/foundations/rust-types-enums-and-patterns.md) —
      number rules, enums, every pattern form, let chains, `if let` guards
    - [Error Handling](rust/foundations/rust-error-handling.md) —
      `Result` and `?`, `thiserror` vs `anyhow`, panics, error design
    - [Collections & Strings](rust/foundations/rust-collections-and-strings.md) —
      `Vec` internals, UTF-8 strings, `HashMap`, `BTreeMap`, choosing a container
    - [Traits & Generics](rust/foundations/rust-traits-and-generics.md) —
      static vs dynamic dispatch, dyn compatibility, associated types, blanket impls
    - [Iterators & Closures](rust/foundations/rust-iterators-and-closures.md) —
      lazy adapters, custom iterators, `Fn`/`FnMut`/`FnOnce`, returning closures
    - [Smart Pointers & Interior Mutability](rust/foundations/rust-smart-pointers.md) —
      `Box`, `Rc`/`Arc`/`Weak`, `RefCell`, `Cow`, `OnceLock`, `Deref`
    - [Modules, Crates & Editions](rust/foundations/rust-modules-crates-and-editions.md) —
      privacy rules, re-exports, what each edition changed, the 2024 edition
    - [Testing & Documentation](rust/foundations/rust-testing-and-documentation.md) —
      unit, integration and doc tests, `proptest`, testable design
- **Advanced Language**
    - [Memory Layout & Dynamically Sized Types](rust/advanced-language/rust-memory-layout-and-dsts.md) —
      size and alignment, `repr`, niches, fat pointers, `Sized`
    - [Advanced Traits & Type-Level Design](rust/advanced-language/rust-advanced-traits-and-type-level-design.md) —
      GATs, higher-ranked bounds, typestate, sealed traits, const generics
    - [Variance, Drop Check & PhantomData](rust/advanced-language/rust-variance-dropck-and-phantomdata.md) —
      subtyping, invariance, dropck, `PhantomData`, auto traits
    - [Unsafe Rust & Miri](rust/advanced-language/rust-unsafe-and-miri.md) —
      the five powers, undefined behaviour, aliasing models, `MaybeUninit`, Miri
    - [FFI & C Interoperability](rust/advanced-language/rust-ffi-and-c-interop.md) —
      `extern "C"`, `repr(C)`, bindgen, ownership across the boundary, PyO3
    - [Declarative & Procedural Macros](rust/advanced-language/rust-macros.md) —
      `macro_rules!`, derive, attribute and function-like proc macros, hygiene
- **Concurrency & Async**
    - [Threads & Synchronization](rust/concurrency-and-async/rust-threads-and-synchronization.md) —
      `Send`/`Sync`, scoped threads, channels, `Mutex`, `Condvar`, rayon
    - [Atomics & Memory Ordering](rust/concurrency-and-async/rust-atomics-and-memory-ordering.md) —
      `Ordering`, happens-before, CAS loops, building a spinlock
    - [Async Rust Internals](rust/concurrency-and-async/rust-async-internals.md) —
      `Future`, `Poll`, wakers, state machines, `Pin`, writing an executor
    - [Tokio & Async Patterns](rust/concurrency-and-async/rust-tokio-and-async-patterns.md) —
      runtime, tasks, `select!`, cancellation safety, backpressure, shutdown
- **Performance & Internals**
    - [Performance Engineering](rust/performance-and-internals/rust-performance-engineering.md) —
      measuring, profiling, allocation, cache, SIMD, release tuning
    - [How rustc Works](rust/performance-and-internals/rustc-how-the-compiler-works.md) —
      pipeline, MIR, borrow checker, monomorphization, compile times
    - [no_std & Embedded Rust](rust/performance-and-internals/rust-no-std-and-embedded.md) —
      `core` vs `alloc`, panics, allocators, embedded HAL
    - [Rust & WebAssembly](rust/performance-and-internals/rust-webassembly.md) —
      targets, `wasm-bindgen`, size tuning, WASI
- **Production Rust**
    - [Web Services with Axum](rust/production/rust-web-services-with-axum.md) —
      Tokio, tower, extractors, middleware, state, graceful shutdown
    - [Databases in Rust](rust/production/rust-databases.md) —
      `sqlx`, Diesel, pools, transactions, migrations
    - [Serde & Serialization](rust/production/rust-serde-and-serialization.md) —
      how derive works, formats, zero-copy, custom (de)serializers
    - [Observability: Tracing, Metrics & Logs](rust/production/rust-observability.md) —
      `tracing`, spans, OpenTelemetry, metrics
    - [Project Architecture & API Design](rust/production/rust-project-architecture-and-api-design.md) —
      workspace layout, API guidelines, semver, error boundaries
    - [CLI Tools & Systems Programming](rust/production/rust-cli-and-systems-programming.md) —
      `clap`, processes, files, signals, memory mapping
    - [CI/CD & Supply Chain](rust/production/rust-ci-cd-and-supply-chain.md) —
      pipelines, `cargo deny`/`audit`, containers, reproducible builds
- **Mastery**
    - [Modern Rust: 2024 Edition to 1.99](rust/mastery/modern-rust-2024-to-1-99.md) —
      what changed from Rust 1.85 to 1.99, release by release
    - [Rust for Python, Go & Kotlin Developers](rust/mastery/rust-for-python-go-and-kotlin-developers.md) —
      idiom translation tables and the traps for each background
    - [Capstone Projects](rust/mastery/rust-capstone-projects.md) —
      ten graded projects from a CLI tool to a lock-free queue
    - [Guru Question Bank](rust/mastery/rust-guru-question-bank.md) —
      deep questions with answers, grouped by topic

### Backend

Backend language tracks beyond Python — earlier-stage tracks for
engineers coming from Go or Kotlin specifically, where Python's own
track (above) is this site's deepest.

**Go**

- [Go Fundamentals: Types, Structs & Interfaces](backend/go/go-fundamentals.md) —
  slices vs. arrays, structs and methods, interfaces as implicit/structural typing
- [Concurrency in Go: Goroutines, Channels & the Scheduler](backend/go/go-concurrency.md) —
  the M:N scheduler, channels, worker pools/fan-out-fan-in, `context`
- [Go Memory Management & Performance](backend/go/go-memory-and-performance.md) —
  escape analysis, the garbage collector, value vs. pointer semantics, `pprof`
- [Building Web Services & Microservices in Go](backend/go/go-web-services-and-microservices.md) —
  `net/http`, when gin/echo earn their place, middleware, graceful shutdown
- [Testing in Go](backend/go/go-testing.md) —
  table-driven tests, `testify`, benchmarks, native fuzzing
- [Go Standard Library Essentials](backend/go/go-standard-library.md) —
  `io.Reader`/`io.Writer`, `encoding/json`, file I/O, the `time` format gotcha

**Kotlin**

- [Kotlin for JVM Backend Interviews](backend/kotlin/kotlin-for-jvm-interviews.md) —
  coroutines vs. Python AsyncIO, Kotlin vs. Java

### Architecture

Framework-agnostic principles, system design methodology, and
technical leadership — apply regardless of which language or framework
sits underneath.

- **Code Quality & Engineering Practices**
    - [SOLID Principles](architecture/solid-principles.md)
    - [Cohesion & Coupling](architecture/cohesion-and-coupling.md)
    - [Design Patterns](architecture/design-patterns.md)
    - [Clean Code Practices](architecture/clean-code-practices.md)
    - [Refactoring Legacy Systems](architecture/refactoring-legacy-systems.md)
    - [Version Control & Git Workflows](architecture/version-control-and-git-workflows.md)
- **APIs**
    - [How the Internet Moves Files](computer-science/networking-fundamentals/how-the-internet-moves-files.md) —
      TCP segmentation, multipart uploads, chunked transfer, Range requests
    - [API Paradigms & Patterns](architecture/api-paradigms-and-patterns.md)
    - [REST Deep Dive](architecture/rest-deep-dive.md)
    - [GraphQL Deep Dive](architecture/graphql-deep-dive.md)
    - [gRPC Deep Dive](architecture/grpc-deep-dive.md)
    - [API Production Readiness](architecture/api-production-readiness.md)
- **Authentication, Authorization, and Security**
    - [Authentication Patterns](architecture/authentication-patterns.md) —
      11 mechanisms compared (sessions, JWT, OAuth2/OIDC, SAML, API
      keys, mTLS, HMAC signing, Kerberos, WebAuthn/passkeys, magic
      links), then JWT/OAuth2/MFA/SSO in depth
    - [Authorization Patterns](architecture/authorization-patterns.md)
    - [Security Hardening](architecture/security-hardening.md)
- **System Design Interviews**
    - [System Design Methodology](architecture/system-design-methodology.md)
    - [Architecture Diagramming & Communication](architecture/architecture-diagramming-and-communication.md) — includes the C4 model
    - [Common System Design Patterns](architecture/system-design-patterns.md)
    - [Scalability Case Studies](architecture/scalability-case-studies.md) — includes CAP and PACELC
    - [Event-Driven Architecture: CQRS & the Saga Pattern](architecture/event-driven-architecture.md) —
      splitting reads from writes, and compensating transactions across services

### Microservices & Distributed Systems

Service-to-service concerns at scale — language-agnostic, the same
way Architecture above is, just specifically about systems made of
many communicating services rather than any single one.

- **Microservices & Messaging**
    - [Service Boundaries & Architecture](distributed-systems/service-boundaries-and-architecture.md)
    - [Messaging: Kafka, Redis & AWS](distributed-systems/messaging-kafka-redis-and-aws.md) —
      includes SNS/SQS, the fan-out pattern, and idempotent event handling
    - [Inter-Service Communication](distributed-systems/inter-service-communication.md)
- **Kafka**
    - [Architecture & the Log](distributed-systems/kafka/kafka-architecture-and-the-log.md) — what Kafka is: the distributed log, topics, partitions, brokers, KRaft
    - [Storage & Retention](distributed-systems/kafka/storage-internals-and-retention.md) — segments, indexes, page cache and zero-copy, compaction, tiered storage
    - [Replication & Durability](distributed-systems/kafka/replication-and-durability.md) — ISR, acks vs min.insync.replicas, leader election, KRaft quorum
    - [Producers in Depth](distributed-systems/kafka/producers-in-depth.md) — batching, partitioning, idempotence, ordering
    - [Consumers & Groups](distributed-systems/kafka/consumers-and-consumer-groups.md) — offsets, rebalances, the KIP-848 protocol, lag, share groups
    - [Delivery Semantics & Transactions](distributed-systems/kafka/delivery-semantics-and-transactions.md) — at-least-once to exactly-once, and what it does not cover
    - [Connect & Schema Registry](distributed-systems/kafka/connect-and-schema-registry.md) — connectors, SMTs, DLQ, schema compatibility
    - [Kafka Streams](distributed-systems/kafka/kafka-streams.md) — KStream/KTable, state stores, windows, joins
    - [Operating Kafka](distributed-systems/kafka/operating-kafka.md) — listeners, security, metrics, CLI, common incidents
- **Distributed System Design**
    - [Fault Tolerance Patterns](distributed-systems/fault-tolerance-patterns.md)
    - [Load Balancing & Auto-Scaling](distributed-systems/load-balancing-and-autoscaling.md)
    - [Consistency & Consensus](distributed-systems/consistency-and-consensus.md)
    - [Data & Capacity Scaling](distributed-systems/data-and-capacity-scaling.md)
- **API Gateway & Resilience**
    - [API Gateway Architecture](distributed-systems/api-gateway-architecture.md)
    - [Request Lifecycle & Patterns](distributed-systems/api-gateway-request-lifecycle-and-patterns.md) — 7-stage pipeline, 5 deployment patterns, anti-patterns
    - [Rate Limiting Strategies](distributed-systems/rate-limiting-strategies.md)
    - [Circuit Breakers, Retries & Bulkheads](distributed-systems/circuit-breakers-retries-and-bulkheads.md)
    - [API Management & Versioning](distributed-systems/api-management-and-versioning.md)
    - [Kong API Gateway](distributed-systems/kong-api-gateway.md) — the concrete product behind "API Gateway (Kong)" in a JD
    - [AWS API Gateway vs Kong](distributed-systems/aws-api-gateway-vs-kong.md) — API types, Kong deployment modes, how to choose
- **Observability**
    - [Structured Logging](distributed-systems/structured-logging.md)
    - [Metrics & Prometheus](distributed-systems/metrics-and-prometheus.md)
    - [Distributed Tracing](distributed-systems/distributed-tracing.md)
    - [Dashboards & Alerting](distributed-systems/dashboards-and-alerting.md)

### Software Testing

Covers the field broadly enough for someone starting a testing career,
not just a developer's testing literacy — manual test design, the
fuller testing-type vocabulary, non-functional testing, and QA tooling,
alongside test doubles, TDD, flakiness, and the less commonly taught
automation techniques (property-based, mutation, and contract testing)
that catch what example-based tests and coverage percentages
structurally can't.

- [Manual Testing Fundamentals: Test Case Design & Bug Reports](testing/manual-testing-fundamentals.md) —
  equivalence partitioning, boundary values, decision tables, writing a bug report
- [Testing Types & Levels: Smoke, Sanity, Regression & UAT](testing/testing-types-and-levels.md) —
  black-box/white-box/gray-box, and the type vocabulary beyond unit/integration/E2E
- [Testing Strategy: The Pyramid, the Trophy & What Not to Test](testing/testing-strategy-pyramid-and-trophy.md) —
  pyramid vs. trophy, what coverage percentage actually misses
- [Test Doubles & TDD](testing/test-doubles-and-tdd.md) — mock vs.
  stub vs. fake vs. spy, the red-green-refactor cycle
- [Non-Functional Testing: Performance, Security & Accessibility](testing/non-functional-testing.md) —
  load/stress/soak testing, OWASP-style security testing, WCAG accessibility
- [Flaky Tests & CI Test Strategy](testing/flaky-tests-and-ci-strategy.md) —
  the four real causes of flakiness, and structuring CI's test stage
- [QA Tools & the Path from Manual to Automation (SDET)](testing/qa-tools-and-the-sdet-path.md) —
  TestRail/Jira, Postman/API testing, and the realistic manual-to-automation path
- [Property-Based Testing](testing/property-based-testing.md) —
  Hypothesis, shrinking, and when a property actually exists to state
- [Mutation Testing](testing/mutation-testing.md) — why mutation score
  is a stronger signal than line coverage
- [Contract Testing](testing/contract-testing.md) — catching the gap
  between two services that each pass their own tests
- [Integration & End-to-End Testing in Practice](testing/integration-and-e2e-testing.md) —
  test database isolation, parallel test data, and scoping E2E to
  critical journeys
- [Testing Tools & Frameworks by Type](testing/testing-tools-and-frameworks.md) —
  pytest/JUnit/Jest, Selenium/Playwright/Cypress, Cucumber/Behave,
  REST Assured, Appium, visual regression, organized by test type
- [Testing AI & LLM Applications](testing/testing-ai-and-llm-applications.md) —
  testing non-deterministic output, hallucination rate, prompt
  regression testing, adversarial/red-team testing, bias testing

### Cyber Security

Existing security content elsewhere on this site (AuthN/AuthZ, database
breach prevention, AWS-specific security services) is all application
security — secure coding and prevention. This track is the broader
field: cryptography and network security fundamentals, offensive
security methodology, security operations, identity, compliance
frameworks, cloud security posture, the certification/career path, and
AI/LLM-specific security — cross-linking into the existing AppSec
content rather than duplicating it.

**Fundamentals**

- [Cybersecurity for Beginners: The Learning Roadmap](security/cybersecurity-for-beginners-roadmap.md) —
  the prerequisites (networking, Linux, scripting), the recommended
  order through this track, and the single biggest beginner mistake
- [Network Security Fundamentals](security/network-security-fundamentals.md) —
  stateful vs. stateless firewalls, zero trust, ARP/DNS spoofing, nmap & Wireshark
- [Cryptography Fundamentals](security/cryptography-fundamentals.md) —
  symmetric vs. asymmetric, the TLS handshake, digital signatures, why bcrypt not SHA-256
- [The OWASP Top 10, In Depth](security/owasp-top-10-in-depth.md) —
  the canonical map, with insecure design, vulnerable components, and SSRF covered in full

**Offensive & Defensive Operations**

- [Cybersecurity Tools by Category](security/cybersecurity-tools-by-category.md) —
  Nessus/OpenVAS, Burp Suite/ZAP, Metasploit, Hashcat, Splunk/ELK, Autopsy/Volatility
- [Offensive Security & Penetration Testing Methodology](security/offensive-security-and-pentesting.md) —
  recon through reporting, red/blue/purple team, bug bounty programs
- [Security Operations: SIEM, Logging & Incident Response](security/security-operations-and-incident-response.md) —
  log correlation, and the full incident response lifecycle
- [Threat Detection & Monitoring](security/threat-detection-and-monitoring.md) —
  security audit logging, anomaly detection & behavior analytics, vulnerability management

**Identity & Human-Factor Threats**

- [Identity Security: Zero Trust & Privileged Access](security/identity-security-zero-trust-and-pam.md) —
  continuous verification, MFA method strength, PAM and just-in-time access
- [Malware, Phishing & Social Engineering](security/malware-phishing-and-social-engineering.md) —
  virus/worm/trojan/ransomware mechanics, why phishing works

**Governance & Cloud Security**

- [Compliance & Security Frameworks](security/compliance-and-security-frameworks.md) —
  SOC 2, ISO 27001, GDPR, PCI-DSS
- [Cloud Security Fundamentals](security/cloud-security-fundamentals.md) —
  shared responsibility, CSPM, why most cloud incidents are misconfiguration

**Career & Case Studies**

- [Security Certifications & Career Path](security/security-certifications-and-career-path.md) —
  Security+, OSCP/CEH, GCIH/GCIA, CISSP, and which track each fits
- [Real-World Breach Case Studies (2023–2025)](security/real-world-breach-case-studies.md) —
  MOVEit, Change Healthcare, the Snowflake customer campaign, Microsoft
  Storm-0558, and 23andMe, each mapped to the mechanism that caused it

**AI Security**

- [AI & LLM Security](security/ai-and-llm-security.md) —
  the OWASP Top 10 for LLM Applications, excessive agency, RAG corpus poisoning, model theft
- [AI-Assisted Security Vulnerability Audits](security/ai-assisted-security-vulnerability-audit.md) —
  a reusable prompt covering the OWASP Top 10 plus token/auth-specific
  attack scenarios, to run against your own code

### Database

How data is stored and queried — relational fundamentals and security,
then the database types and how each one scales.

**Fundamentals**

- [SQL & Relational Data Modeling](database/fundamentals/sql-data-modeling-fundamentals.md) —
  normalization, keys, JOINs, denormalization, DB-level constraints, MySQL-specific notes
- [Database Security & Breach Prevention](database/fundamentals/database-security-and-breach-prevention.md) —
  network isolation, PII encryption, secure backup handling

**Database Architecture for Scale**

- [Database Types: The Decision Framework](database/architecture/database-types-overview.md) —
  relational, document, key-value, wide-column, graph, vector,
  time-series, search-engine, and NewSQL, each explained by the
  mechanism that fits its use case
- [PostgreSQL for Scale](database/architecture/postgresql-for-scale.md)
- [MongoDB for Scale](database/architecture/mongodb-for-scale.md)
- [Elasticsearch Architecture](database/architecture/elasticsearch-architecture.md)
- [Redis as a Database](database/architecture/redis-as-a-database.md) — beyond
  caching: persistence, data structures, when it's the primary store
- [Graph Databases (Neo4j)](database/architecture/graph-databases-neo4j.md) —
  index-free adjacency and when relationship traversal earns its cost
- [Time-Series Databases](database/architecture/time-series-databases.md) —
  InfluxDB, TimescaleDB, Prometheus, and why Postgres alone struggles here
- [Wide-Column Stores (Cassandra)](database/architecture/wide-column-stores-cassandra.md) —
  the LSM-tree write path, partition keys, tunable consistency
- [NewSQL: Distributed SQL](database/architecture/newsql-distributed-sql.md) —
  Raft consensus, and how it gets ACID plus horizontal scale
- [Cross-Store Architecture Patterns](database/architecture/cross-store-architecture-patterns.md)

### Data Engineering

Moving and processing data at scale — pipelines, distributed compute,
and crawling.

**Big Data & Distributed Compute**

- [ETL vs. ELT: Data Pipeline Architecture](data-engineering/big-data/etl-vs-elt.md) —
  the one real difference, why ELT became viable, and when ETL still wins
- [Apache Spark & PySpark](data-engineering/big-data/spark-pyspark.md)
- [Databricks & Delta Lake](data-engineering/big-data/databricks-delta-lake.md)
- [Data Preprocessing: Pandas & NumPy](data-engineering/big-data/data-preprocessing-pandas-numpy.md)
- [Large-Scale Report Generation](data-engineering/big-data/large-scale-report-generation.md) —
  memory-efficient PDF/XLSX export from 10+GB source data

**Web Crawling & Pipelines**

- [Web Crawling at Scale](data-engineering/web-crawling/web-crawling-at-scale.md) —
  why some pages need a real browser, Selenium vs. Playwright's
  actual protocol difference, anti-bot fingerprinting
- [HTML Parsing & Data Pipelines](data-engineering/web-crawling/html-parsing-and-data-pipelines.md) —
  the DOM tree, BeautifulSoup vs. lxml, CSS selectors vs. XPath
- [Distributed Crawling Architecture](data-engineering/web-crawling/distributed-crawling-architecture.md) —
  Celery, Kafka, Ray, Bloom-filter frontiers, visibility timeouts
- [Data Cleaning, Normalization & Deduplication](data-engineering/web-crawling/data-cleaning-and-deduplication.md) —
  MinHash and LSH for near-duplicate detection at scale

### Cloud & DevOps

A hands-on AWS/DevOps ramp plan — real CLI commands, a real Terraform
codebase, and a real Jenkins pipeline deploying a real application,
mistakes and fixes kept in as teaching material.

- **DevOps Foundations**
    - [DevOps Principles & Delivery](cloud-devops/foundations/devops-principles-and-delivery.md) —
      The Three Ways, DORA metrics, SLOs/error budgets, deployment strategies
    - [Linux Fundamentals for DevOps](cloud-devops/foundations/linux-fundamentals-for-devops.md) —
      processes/signals, systemd, disk/filesystem and networking troubleshooting
- **Docker**
    - [Production Container Images](cloud-devops/docker/docker-production-images.md) — what a container is, multi-stage builds, non-root, health checks, tagging, ECR scanning
    - [Architecture & Runtimes](cloud-devops/docker/docker-architecture-and-runtimes.md) — dockerd, containerd, runc, the OCI, live-restore
    - [Images, Layers & BuildKit](cloud-devops/docker/images-layers-and-buildkit.md) — image anatomy, digests, build cache, cache/secret mounts, multi-platform builds
    - [Networking](cloud-devops/docker/docker-networking.md) — bridges, veth, port publishing, container DNS
    - [Compose in Depth](cloud-devops/docker/docker-compose-in-depth.md) — startup order, profiles, overrides, watch, limits of Compose
    - [Security Hardening](cloud-devops/docker/container-security-hardening.md) — capabilities, seccomp, rootless, secrets, supply chain
    - [Troubleshooting & Debugging](cloud-devops/docker/troubleshooting-and-debugging-containers.md) — exit codes, PID 1 and signals, debug containers, disk and logs
- **AWS**
    - **Security & Governance**
        - [AWS Accounts & IAM](cloud-devops/aws/security-and-governance/aws-accounts-and-iam.md)
        - [Encryption, Secrets & Identity Federation](cloud-devops/aws/security-and-governance/kms-secrets-and-cognito.md)
        - [AWS Organizations & Control Tower](cloud-devops/aws/security-and-governance/aws-organizations-and-control-tower.md)
        - [Security & Compliance Services](cloud-devops/aws/security-and-governance/aws-security-and-compliance-services.md)
        - [AWS Systems Manager](cloud-devops/aws/security-and-governance/aws-systems-manager.md)
    - **Networking & Edge**
        - [VPC & Subnet Design](cloud-devops/aws/networking/aws-networking-vpc.md)
        - [Security Groups, Gateways & Flow Logs](cloud-devops/aws/networking/vpc-security-groups-and-flow-logs.md)
        - [VPC Connectivity & Hybrid Networking](cloud-devops/aws/networking/vpc-connectivity-and-hybrid-networking.md)
        - [CloudFront: Content Delivery & Edge Caching](cloud-devops/aws/networking/cloudfront-cdn.md)
        - [Caching Layers & Global Accelerator](cloud-devops/aws/networking/caching-layers-and-global-accelerator.md)
    - **Compute & Scaling**
        - [EC2, AMIs & Launch Templates](cloud-devops/aws/compute/compute-and-scaling.md)
        - [EC2 Instance Families, Purchasing Options & Placement Groups](cloud-devops/aws/compute/ec2-instance-types-and-purchasing-options.md)
        - [Auto Scaling Groups & Scaling Policies](cloud-devops/aws/compute/auto-scaling-groups.md)
        - [Load Balancing & DNS](cloud-devops/aws/compute/load-balancing-and-dns.md) — includes ALB, NLB & Gateway Load Balancer
        - [AWS WorkSpaces](cloud-devops/aws/compute/aws-workspaces-desktop-as-a-service.md) — Desktop-as-a-Service: bundles, running mode, directories
    - **Databases**
        - [RDS Operations](cloud-devops/aws/databases/databases-rds-operations.md)
        - [Aurora & RDS Proxy](cloud-devops/aws/databases/aurora-and-rds-proxy.md)
        - [DynamoDB & ElastiCache](cloud-devops/aws/databases/dynamodb-and-elasticache.md)
    - **Storage**
        - [EBS, EFS & S3 Fundamentals](cloud-devops/aws/storage/storage-block-file-object-ebs-efs-s3.md) — why each exists, pros and cons, how to choose
        - [S3, Secrets & Observability](cloud-devops/aws/storage/storage-and-observability.md) — includes CloudWatch vs. Prometheus/Grafana/Nagios
        - [EBS, EFS, FSx & Data Transfer](cloud-devops/aws/storage/storage-options-ebs-efs-fsx.md)
    - **Containers & Serverless**
        - [Container Orchestration: ECS & EKS](cloud-devops/aws/containers-and-serverless/container-orchestration-ecs-eks.md)
        - [Serverless & Managed Compute](cloud-devops/aws/containers-and-serverless/serverless-and-managed-compute.md) — Lambda limits, Elastic Beanstalk, AWS Batch, Step Functions
    - **Integration & Analytics**
        - [Messaging & Event-Driven Services](cloud-devops/aws/integration-and-analytics/messaging-and-event-driven-services.md) — SQS, SNS, EventBridge, Kinesis, Amazon MQ
        - [Data Analytics: Glue, Lake Formation & EMR](cloud-devops/aws/integration-and-analytics/data-analytics-glue-lake-formation-emr.md)
    - **AI & ML Services**
        - [AI & ML Services](cloud-devops/aws/ai-and-ml/aws-ai-ml-services.md) — Bedrock vs SageMaker AI, Transcribe, Polly, Translate, Comprehend, Textract, Lex, Rekognition, Personalize
    - **Operations & Cost**
        - [CloudFormation (IaC)](cloud-devops/aws/operations-and-cost/cloudformation-infrastructure-as-code.md) — stacks, change sets, rollback, drift, StackSets, CDK/SAM, vs Terraform
        - [Cost Management: Cost Explorer, CUR & Data Transfer](cloud-devops/aws/operations-and-cost/cost-management-tools.md)
        - [Disaster Recovery Strategies & AWS Backup](cloud-devops/aws/operations-and-cost/disaster-recovery-strategies.md) — Backup & Restore, Pilot Light, Warm Standby, Multi-Site Active/Active
    - **Exam Prep (SAA-C03)**
        - [How to Learn & Remember](cloud-devops/aws/exam-prep/how-to-learn-and-remember.md) — study method for every AWS topic: recall, spacing, contrasts, memory aids
        - [SAA-C03 Exam Prep: Domain Review Index](cloud-devops/aws/exam-prep/saa-c03-exam-prep-index.md)
        - [SAA-C03 Practice Quiz](cloud-devops/aws/exam-prep/saa-c03-practice-quiz.md)
        - [Mock Exams (Interactive)](cloud-devops/aws/exam-prep/saa-c03-mock-exams.md) — three timed 65-question SAA-C03 exams with scoring, flagging and explanations
- **Kubernetes**
    - [Architecture & Control Plane](cloud-devops/kubernetes/kubernetes-architecture.md) — control plane, nodes, etcd, the reconciliation loop
    - [Workloads & Probes](cloud-devops/kubernetes/kubernetes-workloads-and-probes.md) — Pods, Deployments, StatefulSets, Jobs, probes, graceful shutdown
    - [Services, Ingress & DNS](cloud-devops/kubernetes/kubernetes-services-ingress-and-dns.md) — Services, kube-proxy, CoreDNS, Ingress and Gateway API, NetworkPolicy
    - [Config, Secrets & Storage](cloud-devops/kubernetes/kubernetes-config-and-storage.md) — ConfigMaps, Secrets, PV/PVC/StorageClass, CSI
    - [Helm](cloud-devops/kubernetes/helm-packaging-kubernetes-apps.md) —
      charts, releases, rollback, chart repositories
    - [Scheduling & Autoscaling](cloud-devops/kubernetes/kubernetes-scheduling-and-autoscaling.md) — requests and limits, taints, affinity, PDBs, HPA, Karpenter
    - [Security & RBAC](cloud-devops/kubernetes/kubernetes-security-rbac-and-policies.md) — API request pipeline, RBAC, Pod Security, admission policy
    - [Troubleshooting](cloud-devops/kubernetes/troubleshooting-kubernetes.md) — Pod states, events, kubectl debug, node problems, upgrades
- **GitOps**
    - [GitOps Fundamentals](cloud-devops/gitops/gitops-fundamentals.md) —
      pull-based deployment, secrets handling, promotion workflows
    - [ArgoCD In Depth](cloud-devops/gitops/argocd-in-depth.md) —
      architecture, the Application resource, sync waves/hooks,
      ApplicationSets, projects/RBAC, image updater
    - [Flux In Depth](cloud-devops/gitops/flux-in-depth.md) —
      the GitOps Toolkit, Kustomization & HelmRelease, image
      automation, multi-tenancy, bootstrap
- **Terraform (IaC)**
    - [Terraform Fundamentals](cloud-devops/terraform/terraform-fundamentals.md)
    - [Iteration, Modules & Advanced HCL](cloud-devops/terraform/terraform-modules-and-advanced-hcl.md)
    - [State, Environments & Regions](cloud-devops/terraform/terraform-state-environments-and-regions.md)
    - [Building a Platform in Code](cloud-devops/terraform/terraform-building-a-platform.md)
    - [EKS, Worked Examples & Lambda](cloud-devops/terraform/terraform-eks-and-lambda.md)
    - [Operating Terraform in Production](cloud-devops/terraform/terraform-operating-in-production.md)
- **CI/CD & Jenkins**
    - [Jenkins: Setup & Pipeline Configuration](cloud-devops/ci-cd/jenkins-setup-and-pipeline-configuration.md)
    - [Jenkins: Production Deployment Pipelines](cloud-devops/ci-cd/jenkins-production-deployment-pipelines.md)
    - [Jenkins: Security, Hardening & Production Patterns](cloud-devops/ci-cd/jenkins-security-hardening-and-production-patterns.md)
    - [GitLab CI/CD](cloud-devops/ci-cd/gitlab-ci.md)
    - [CI/CD & Progressive Delivery](cloud-devops/ci-cd/cicd-and-progressive-delivery.md) — includes diagnosing a green pipeline with a broken production deploy
- **Ansible (Configuration Management)**
    - [Ansible Fundamentals](cloud-devops/ansible/ansible-fundamentals.md)
    - [Handlers, Templates, Roles & Vault](cloud-devops/ansible/ansible-handlers-templates-roles-vault.md)
    - [Collections, Execution Environments & Automation Platform](cloud-devops/ansible/ansible-collections-and-automation-platform.md)

### AI & LLM

**Fundamentals**

- [AGI & ASI: The Intelligence Spectrum](ai-llm/fundamentals/agi-and-asi.md) — narrow AI vs. AGI vs. ASI, how we'd measure AGI, and the alignment problem
- [Types of AI Models & What They Actually Cost](ai-llm/fundamentals/types-of-ai-models-and-their-cost.md) — what a model, training and a parameter are, then classification vs. generation vs. embeddings, and why cost tracks output length
- [How LLMs Actually Work: Tokens, Attention & Generation](ai-llm/fundamentals/how-llms-actually-work.md) — tokenization, self-attention, autoregressive sampling, why context windows are a hard limit
- [Reasoning Models & Test-Time Compute](ai-llm/fundamentals/reasoning-models.md) — thinking tokens, effort and budgets, when reasoning helps and when it only costs more
- [Fine-Tuning & the Model Training Lifecycle](ai-llm/fundamentals/fine-tuning-and-training-lifecycle.md) — pretraining, SFT, RLHF/DPO, LoRA, and when to actually fine-tune
- [Why LLMs Hallucinate](ai-llm/fundamentals/why-llms-hallucinate.md) — the mechanism, and how to actually reduce it in production

**Prompting & Context**

- [Prompt Engineering & Context Management](ai-llm/prompting-and-context/prompt-engineering.md) — few-shot, chain of thought, structured output, prompt injection, long conversations
- [Reasoning Prompts: CoT & ReAct](ai-llm/prompting-and-context/reasoning-prompting-cot-and-react.md) — chain-of-thought, self-consistency, the ReAct loop and how it maps to tool calling
- [Tool Calling & Structured Outputs](ai-llm/prompting-and-context/tool-calling-and-structured-outputs.md) — how tool use works on the wire, schemas, strict mode, parallel calls, validation
- [Context Engineering & Agent Memory](ai-llm/prompting-and-context/context-engineering-and-agent-memory.md) — what goes in the window, compaction, retrieval, and memory that survives a session

**LLM APIs & Gateway**

- [LLM APIs & Providers](ai-llm/apis-and-gateway/llm-apis-and-providers.md) — provider selection, credentials, what drives cost, token counting
- [Production LLM Clients](ai-llm/apis-and-gateway/production-llm-clients.md) — async clients, your own rate limiting, retries, monitoring, LLM-specific security
- [LLM Gateway & Multi-Provider Integration](ai-llm/apis-and-gateway/llm-gateway-multi-provider.md) — LiteLLM, provider fallback
- [LLM Response Caching](ai-llm/apis-and-gateway/llm-response-caching.md) — semantic and hybrid caching

**Models & Deployment**

- [Multimodal Models](ai-llm/models-and-deployment/multimodal-models.md) — how image and audio input fits into the same transformer mechanism as text
- [Quantization & Running Models Locally](ai-llm/models-and-deployment/quantization-and-local-models.md) — GGUF, llama.cpp, Ollama, and self-hosting trade-offs
- [Domain Adaptation in Practice](ai-llm/models-and-deployment/domain-adaptation-and-fine-tuning-in-practice.md) — the playbook for fine-tuning and optimizing an LLM for a domain
- [Inference Serving & the KV Cache](ai-llm/models-and-deployment/inference-serving-and-kv-cache.md) — prefill vs. decode, the KV cache, continuous batching, vLLM, speculative decoding

**RAG & Retrieval**

- [Embeddings & Semantic Search](ai-llm/rag-and-retrieval/embeddings-semantic-search.md)
- [RAG Pipelines & Chunking](ai-llm/rag-and-retrieval/rag-pipelines-and-chunking.md) — the pipeline end to end, chunking, context budgeting
- [Vector Databases & Retrieval Quality](ai-llm/rag-and-retrieval/vector-databases-and-retrieval-quality.md) — choosing a vector database, hybrid search, multi-hop, query expansion, fresh indexes
- [RAG on Pinecone & Weaviate](ai-llm/rag-and-retrieval/pinecone-and-weaviate-in-practice.md) — a hands-on pipeline on both: namespaces, metadata filters, hybrid search, multi-tenancy
- [LlamaIndex in Depth](ai-llm/rag-and-retrieval/llamaindex-in-depth.md) — the data-to-answer pipeline, ingestion, query engines, agents and workflows
- [RAG Project Ideas: Beginner to Production](ai-llm/rag-and-retrieval/rag-project-ideas.md) — a progression of build projects, from a single-PDF bot to a production-grade multi-tenant assistant

**Agents**

- [Agentic AI Fundamentals](ai-llm/agents/agentic-ai-fundamentals.md) — the agent loop, and how to actually build agents with API access
- [Model Context Protocol (MCP)](ai-llm/agents/model-context-protocol.md) — the standard behind Claude Code's own tool and resource access
- [Designing Adaptive AI Interview Systems](ai-llm/agents/adaptive-ai-interview-systems.md) — LLM-driven question generation, answer scoring, and Computerized Adaptive Testing
- **Multi-Agent Systems**
    - [Coordination Patterns & Debugging](ai-llm/agents/multi-agent-systems.md) — coordination topologies, debugging
    - [Autogen: Multi-Agent Orchestration](ai-llm/agents/autogen-orchestration.md)
    - [CrewAI in Depth](ai-llm/agents/crewai-in-depth.md) — agents, tasks, crews, processes and Flows
- **LangChain**
    - [LangChain Agents](ai-llm/agents/langchain-agents.md) — agent types, tools, memory, LCEL
    - [LangChain Ecosystem: LangGraph/LangSmith/LangServe](ai-llm/agents/langchain-ecosystem.md) — plus LangCache

**Evaluation & Operations**

- [Evaluating LLM Output at Scale](ai-llm/evaluation-and-operations/evaluating-llm-output.md) — benchmarks, golden sets, and LLM-as-judge pitfalls
- [LLM Observability & Guardrails](ai-llm/evaluation-and-operations/llm-observability-and-guardrails.md) — tracing, cost and quality metrics, input and output guardrails

### Machine Learning

The classical ML body of knowledge — distinct from the LLM/agent-
focused material in AI & LLM above, and the skill set most "ML
Engineer"/"Data Scientist" interviews actually test.

**Foundations**

- [Supervised, Unsupervised & Reinforcement Learning](machine-learning/supervised-unsupervised-and-reinforcement-learning.md) —
  the three learning paradigms, and the bias-variance tradeoff underneath almost every technique that follows
- [Model Evaluation & Validation](machine-learning/model-evaluation-and-validation.md) —
  train/val/test splits, precision/recall/F1, ROC-AUC, MAE vs. RMSE

**ML Algorithms**

- [Classical ML: Regression, Trees & Ensembles](machine-learning/classical-ml-regression-trees-and-ensembles.md) —
  linear/logistic regression, decision trees, random forests, gradient boosting
- [Classical ML: Clustering, SVM & Dimensionality Reduction](machine-learning/classical-ml-clustering-svm-and-dimensionality-reduction.md) —
  k-means, DBSCAN, the kernel trick, PCA vs. t-SNE/UMAP
- [Deep Learning Fundamentals: Neural Networks Before Transformers](machine-learning/deep-learning-fundamentals.md) —
  backpropagation, vanishing gradients, CNNs, RNNs/LSTMs

**Model Building**

- [Feature Engineering for ML](machine-learning/feature-engineering-for-ml.md) —
  missing data, encoding, the data leakage trap, feature selection
- [Regularization & Hyperparameter Tuning](machine-learning/regularization-and-hyperparameter-tuning.md) —
  L1 vs. L2, dropout, cross-validation, grid vs. random vs. Bayesian search

**Production & MLOps**

- [MLOps: Experiment Tracking, Model Registry & CI/CD](machine-learning/mlops-experiment-tracking-and-deployment.md) —
  MLflow, model registries, shadow/canary deployment, batch vs. real-time serving
- [Model Monitoring & Drift Detection in Production](machine-learning/model-monitoring-and-drift-detection.md) —
  data drift vs. concept drift, what to monitor without waiting for labels
- [ML System Design Interviews](machine-learning/ml-system-design-interviews.md) —
  the ML-specific framework on top of regular system design, worked through a recommendation system

### Algorithms

A parallel-track universal skill, not backend-architecture-specific —
usually practiced alongside everything else, not saved for last.

- **Roadmaps & Tools**
    - [Blind 75, Grind 75 & NeetCode 150](dsa/roadmaps-and-tools/blind-75-grind-75-neetcode-150.md)
    - [Visualizing Algorithms with AI](dsa/roadmaps-and-tools/ai-assisted-algorithm-visualization.md) —
      a reusable prompt for generating a NeetCode-style step-through visualizer for your own solution
- [Big-O & the Hardware Underneath It](dsa/big-o-and-memory-hardware.md) —
  cache lines, memory locality, virtual memory
- **Core Patterns**
    - [Arrays & Hashing](dsa/core-patterns/arrays-and-hashing.md)
    - [Two Pointers](dsa/core-patterns/two-pointers.md)
    - [Sliding Window](dsa/core-patterns/sliding-window.md)
    - [Stack](dsa/core-patterns/stack.md)
    - [Binary Search](dsa/core-patterns/binary-search.md)
    - [Linked List](dsa/core-patterns/linked-list.md)
    - [Trees](dsa/core-patterns/trees.md)
- **Advanced Patterns**
    - [Tries / Prefix Tree](dsa/advanced-patterns/tries-prefix-tree.md)
    - [Heap / Priority Queue](dsa/advanced-patterns/heap-priority-queue.md)
    - [Backtracking](dsa/advanced-patterns/backtracking.md)
    - [Graphs](dsa/advanced-patterns/graphs.md)
    - [Dynamic Programming](dsa/advanced-patterns/dynamic-programming.md)
    - [Design](dsa/advanced-patterns/design-data-structures.md)

### Coding Practice

Drill problems by topic and difficulty — a condensed statement,
approach, solution, and complexity per entry, cross-linked back to the
deeper pattern walkthroughs in [Algorithms](#algorithms) where one
already exists.

- **Arrays & Hashing**
    - [Easy](coding-practice/arrays-hashing/easy.md)
    - [Medium](coding-practice/arrays-hashing/medium.md)
    - [Hard](coding-practice/arrays-hashing/hard.md)
- **Two Pointers**
    - [Easy](coding-practice/two-pointers/easy.md)
    - [Medium](coding-practice/two-pointers/medium.md)
    - [Hard](coding-practice/two-pointers/hard.md)

### Interview Prep

The capstone — behavioral prep, mock interviews, resume polish, project
stories for behavioral/system-design questions, domain-vertical deep
dives, and a final countdown review. Comes last: it's what you do right
before the interview, after the technical material above.

- [Behavioral Interview Prep: STAR, Leadership & Conflict](interview-prep/behavioral-interview-prep.md) —
  the STAR method precisely enough to use, plus disagreement/failure story framing
- [Leadership for Engineers](interview-prep/leadership-mentoring-and-team-scaling.md) —
  mentoring, reviews, team scaling (parked outline, not yet fleshed out)
- [Staff Engineer Mindset](interview-prep/staff-engineer-mindset.md) —
  strategy, influence without authority, vision (parked outline, not yet fleshed out)
- [Interviewing in the AI Era](interview-prep/interviewing-in-the-ai-era.md)
- [Take-Home & Live-Coding Exercises](interview-prep/take-home-and-live-coding-exercises.md) —
  real, scoped coding tasks recalled from interviews, e.g. a weather CLI
- [Resume, GitHub & Case Study Optimization](interview-prep/resume-github-and-case-study-optimization.md) —
  impact bullets, a GitHub profile that signals skill, turning a project into a readable case study
- [Validating Your Skill Level](interview-prep/validating-your-skill-level.md) —
  backing up a self-rated "expert" claim with something external
- [Final Review — The 30-Day Countdown](interview-prep/final-review-30-day-countdown.md) —
  a customizable week-by-week template across this site's actual current domains
- [Personal Project Stories](interview-prep/project-stories.md) — real project STAR stories
  for system-design/behavioral questions
- [Meeting-Intelligence System Case Study](interview-prep/meeting-intelligence-case-study.md)
- **Healthcare Interoperability** — genuinely healthcare-specific
  content from a real healthcare-interoperability-focused JD, a real
  domain gap, not yet an active application track
    - [FHIR R4](interview-prep/healthcare/fhir-r4.md)
    - [SMART on FHIR & Bulk Data Export](interview-prep/healthcare/smart-on-fhir-and-bulk-data.md) —
      the OAuth2 app-authorization layer and population-scale `$export`
    - [HL7 v2.x & C-CDA](interview-prep/healthcare/hl7-ccda.md)
    - [Healthcare Terminology](interview-prep/healthcare/healthcare-terminology.md) — SNOMED CT, LOINC, RxNorm
    - [Patient Matching & MPI](interview-prep/healthcare/patient-matching-mpi.md)
    - [HIPAA & PHI-Safe Engineering](interview-prep/healthcare/hipaa-phi-safety.md)
- **Fintech Interoperability** — the direct fintech parallel to
  Healthcare Interoperability above, same shape: a modern API standard,
  its auth/consent layer, legacy message rails, data taxonomy, entity
  resolution, and compliance engineering
    - [Open Banking & Financial Data APIs](interview-prep/fintech/open-banking-and-financial-apis.md) —
      FDX/PSD2, and what it replaced (screen scraping)
    - [FAPI & Consent Authorization Flows](interview-prep/fintech/fapi-and-consent-flows.md) —
      the stricter OAuth2 profile, token binding via mutual TLS
    - [Legacy Payment Rails: ISO 8583 & SWIFT MT/MX](interview-prep/fintech/iso8583-and-swift-mt-mx.md)
    - [Financial Data Taxonomy](interview-prep/fintech/financial-data-taxonomy.md) — MCC, ISO 4217, ISO 20022 codes
    - [Entity Resolution: KYC, AML & Beneficial Ownership](interview-prep/fintech/kyc-aml-entity-resolution.md) —
      why this becomes a graph problem, and why the precision/recall tuning flips vs. healthcare
    - [PCI-DSS & Financial Data Safety Engineering](interview-prep/fintech/pci-dss-and-financial-data-safety.md) —
      tokenization vs. encryption, the never-store-SAD rule
- **Telecom Interoperability** — same shape again: TM Forum/CAMARA APIs,
  SS7's actual role in SIM-swap/SMS-interception attacks, and fraud-ring
  detection as a graph problem
    - [TM Forum Open APIs](interview-prep/telecom/tm-forum-open-apis.md) —
      the API catalog, plus CAMARA's network-capability APIs
    - [Authorization for Telecom APIs: CIBA & Number Verification](interview-prep/telecom/telecom-api-authorization.md)
    - [Legacy Signaling: SS7 & Diameter](interview-prep/telecom/ss7-and-diameter.md) —
      how cross-carrier call routing actually works, and why SS7 has no built-in authentication
    - [Telecom Data Taxonomy](interview-prep/telecom/telecom-data-taxonomy.md) —
      CDRs, MCC/MNC (not fintech's MCC), E.164
    - [Entity Resolution: Subscriber Identity, SIM Swap & Fraud Rings](interview-prep/telecom/subscriber-identity-and-fraud-resolution.md)
    - [Telecom Compliance: CALEA, Number Portability & Data Retention](interview-prep/telecom/telecom-compliance.md)
- **Energy & Utilities Interoperability** — same shape once more: Green
  Button, why Modbus/DNP3 have zero built-in security by original
  design, and NERC CIP's physical-consequence risk model
    - [Green Button & Energy Data APIs](interview-prep/energy/green-button-and-energy-apis.md)
    - [Green Button Connect: Authorization & Consent](interview-prep/energy/green-button-connect-authorization.md)
    - [Legacy Industrial Protocols: Modbus, DNP3 & SCADA](interview-prep/energy/modbus-dnp3-and-scada.md) —
      why these protocols have no authentication at all, not just old age
    - [Energy Data Taxonomy](interview-prep/energy/energy-data-taxonomy.md) —
      interval reads, rate schedules, billed vs. AMI data
    - [Entity Resolution: Grid Assets & Customer-Meter Matching](interview-prep/energy/grid-asset-entity-resolution.md) —
      grid topology as a graph problem, outage correlation as a validation loop
    - [Energy & Utilities Compliance: NERC CIP](interview-prep/energy/energy-compliance.md)

## A note on names

[Personal Project Stories](interview-prep/project-stories.md) uses generic project labels
("geospatial data platform client", "cybersecurity risk platform
client") left over from when this content lived on a public site. The
repo is private now, so these could be restored to the real project
names if useful — ask if you want that
done.
