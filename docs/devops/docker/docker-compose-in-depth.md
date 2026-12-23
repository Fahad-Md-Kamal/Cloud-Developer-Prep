---
title: "Docker Compose in Depth: Startup Order, Profiles, Overrides & Watch"
---

# Docker Compose in Depth: Startup Order, Profiles, Overrides & Watch

Compose describes a whole multi-container application in one file and
runs it with one command. This page goes past the short "local stack"
note in [Production Container Images](docker-production-images.md#a-local-multi-container-stack-to-develop-against):
what the file really means, how startup order works, and where Compose
stops being the right tool. Networking details are in
[Docker Networking](docker-networking.md).

!!! note "Version"
    This page uses Compose v2 (the `docker compose` plugin, written in
    Go), which follows the open **Compose Specification**. The old
    `docker-compose` (with a hyphen, Python) is retired. The top-level
    `version:` key is obsolete and can be removed. Some newer features
    below need a recent Compose; run `docker compose version` and check
    the [Compose docs](https://docs.docker.com/compose/) before relying
    on a version-specific detail.

## 1. "What is Compose, and what does the file actually describe?"

**Answer:** A Compose file is a declarative description of services,
networks and volumes. `docker compose up` makes Docker match it.

- **Service:** one container definition (image or build, ports,
  environment, health check). Scaling a service runs more copies.
- **Network:** Compose creates one user-defined bridge network per
  project, so services reach each other by service name. See
  [Docker Networking §4](docker-networking.md#4-how-do-containers-find-each-other-by-name).
- **Volume:** named storage that outlives containers.
- **Config and secret:** files mounted into containers (secrets are
  mounted read-only under `/run/secrets/`).
- **Project:** the group of everything above, named after the folder
  (override with `-p` or `name:`). The name prefixes container, network
  and volume names, which is how two copies of a stack avoid clashing.

<svg viewBox="0 0 830 280" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Live view of Compose startup order: db becomes healthy, migrate runs and exits, then api and web start" style="width:100%;max-width:830px;height:auto;display:block;margin:0 auto;font-family:sans-serif">
<rect x="14" y="205" width="780" height="28" rx="14" fill="#f5f5f5" stroke="#bbb"/>
<path d="M89 100 L299 100" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M299 100 L509 100" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M509 100 L719 100" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<rect x="14" y="60" width="150" height="80" rx="8" fill="#e6f4ea" stroke="#3f8f5a"/>
<text x="89" y="95.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">db</text>
<text x="89" y="112.5" text-anchor="middle" font-size="11" fill="#1a1a1a">postgres</text>
<rect x="224" y="60" width="150" height="80" rx="8" fill="#fff4e0" stroke="#b9822f"/>
<text x="299" y="95.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">migrate</text>
<text x="299" y="112.5" text-anchor="middle" font-size="11" fill="#1a1a1a">one-off job</text>
<rect x="434" y="60" width="150" height="80" rx="8" fill="#e8f0fe" stroke="#4a6fa5"/>
<text x="509" y="95.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">api</text>
<text x="509" y="112.5" text-anchor="middle" font-size="11" fill="#1a1a1a">the application</text>
<rect x="644" y="60" width="150" height="80" rx="8" fill="#e8f0fe" stroke="#4a6fa5"/>
<text x="719" y="95.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">web</text>
<text x="719" y="112.5" text-anchor="middle" font-size="11" fill="#1a1a1a">proxy</text>
<text x="194" y="50" text-anchor="middle" font-size="10" fill="#555">service_healthy</text>
<text x="404" y="38" text-anchor="middle" font-size="10" fill="#555">service_completed_</text>
<text x="404" y="50" text-anchor="middle" font-size="10" fill="#555">successfully</text>
<text x="614" y="50" text-anchor="middle" font-size="10" fill="#555">service_started</text>
<text x="404" y="224" text-anchor="middle" font-size="11" fill="#555">default network: services reach each other by name (db, api, ...)</text>
<rect x="11" y="57" width="156" height="86" rx="10" fill="none" stroke="#f5a623" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.17;0.18;0.215;0.225;1" dur="20s" repeatCount="indefinite"/></rect>
<rect x="221" y="57" width="156" height="86" rx="10" fill="none" stroke="#f5a623" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0;1;1;0;0" keyTimes="0;0.2575;0.2675;0.3025;0.3125;0.395;0.405;0.44;0.45;1" dur="20s" repeatCount="indefinite"/></rect>
<rect x="431" y="57" width="156" height="86" rx="10" fill="none" stroke="#f5a623" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0;1;1;0;0" keyTimes="0;0.4825;0.4925;0.5275;0.5375;0.595;0.605;0.64;0.65;1" dur="20s" repeatCount="indefinite"/></rect>
<rect x="641" y="57" width="156" height="86" rx="10" fill="none" stroke="#f5a623" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.6825;0.6925;0.7275;0.7375;1" dur="20s" repeatCount="indefinite"/></rect>
<text x="404" y="262" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.01;0.02;0.165;0.175;1" dur="20s" repeatCount="indefinite"/>db starts and its health check runs. Everything else waits</text>
<text x="404" y="262" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.18;0.19;0.26;0.27;1" dur="20s" repeatCount="indefinite"/>db is healthy. Compose lets migrate start</text>
<text x="404" y="262" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.27;0.28;0.39;0.4;1" dur="20s" repeatCount="indefinite"/>migrate applies the database changes, then exits</text>
<text x="404" y="262" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.405;0.415;0.485;0.495;1" dur="20s" repeatCount="indefinite"/>migrate exited with 0. api may start</text>
<text x="404" y="262" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.495;0.505;0.685;0.695;1" dur="20s" repeatCount="indefinite"/>api starts, then web</text>
<text x="404" y="262" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.695;0.705;0.97;0.98;1" dur="20s" repeatCount="indefinite"/>All running. These conditions are checked at startup only</text>
<text x="89" y="168" text-anchor="middle" font-size="13" font-weight="bold" fill="#888" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0075;0.0125;0.02;1" dur="20s" repeatCount="indefinite"/>waiting</text>
<text x="89" y="168" text-anchor="middle" font-size="13" font-weight="bold" fill="#e08a1e" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.02;0.0275;0.1675;0.175;1" dur="20s" repeatCount="indefinite"/>starting...</text>
<text x="89" y="168" text-anchor="middle" font-size="13" font-weight="bold" fill="#2e9b5f" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.175;0.1825;0.9725;0.98;1" dur="20s" repeatCount="indefinite"/>healthy</text>
<text x="299" y="168" text-anchor="middle" font-size="13" font-weight="bold" fill="#888" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0075;0.2625;0.27;1" dur="20s" repeatCount="indefinite"/>waiting for db</text>
<text x="299" y="168" text-anchor="middle" font-size="13" font-weight="bold" fill="#e08a1e" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.27;0.2775;0.3925;0.4;1" dur="20s" repeatCount="indefinite"/>running...</text>
<text x="299" y="168" text-anchor="middle" font-size="13" font-weight="bold" fill="#2e9b5f" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.4;0.4075;0.9725;0.98;1" dur="20s" repeatCount="indefinite"/>exited 0</text>
<text x="509" y="168" text-anchor="middle" font-size="13" font-weight="bold" fill="#888" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0075;0.4875;0.495;1" dur="20s" repeatCount="indefinite"/>waiting</text>
<text x="509" y="168" text-anchor="middle" font-size="13" font-weight="bold" fill="#e08a1e" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.495;0.5025;0.5925;0.6;1" dur="20s" repeatCount="indefinite"/>starting...</text>
<text x="509" y="168" text-anchor="middle" font-size="13" font-weight="bold" fill="#2e9b5f" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.6;0.6075;0.9725;0.98;1" dur="20s" repeatCount="indefinite"/>running</text>
<text x="719" y="168" text-anchor="middle" font-size="13" font-weight="bold" fill="#888" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0075;0.6875;0.695;1" dur="20s" repeatCount="indefinite"/>waiting</text>
<text x="719" y="168" text-anchor="middle" font-size="13" font-weight="bold" fill="#e08a1e" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.695;0.7025;0.7425;0.75;1" dur="20s" repeatCount="indefinite"/>starting...</text>
<text x="719" y="168" text-anchor="middle" font-size="13" font-weight="bold" fill="#2e9b5f" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.75;0.7575;0.9725;0.98;1" dur="20s" repeatCount="indefinite"/>running</text>
<g opacity="0"><animateMotion dur="20s" repeatCount="indefinite" calcMode="linear" keyPoints="0;0;1;1" keyTimes="0;0.18;0.2675;1" path="M89 100 L299 100"/><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.18;0.1875;0.26;0.2675;1" dur="20s" repeatCount="indefinite"/><circle r="7" fill="#2f6fdd" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke">healthy</text></g>
<g opacity="0"><animateMotion dur="20s" repeatCount="indefinite" calcMode="linear" keyPoints="0;0;1;1" keyTimes="0;0.405;0.4925;1" path="M299 100 L509 100"/><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.405;0.4125;0.485;0.4925;1" dur="20s" repeatCount="indefinite"/><circle r="7" fill="#2f6fdd" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke">exit 0</text></g>
<g opacity="0"><animateMotion dur="20s" repeatCount="indefinite" calcMode="linear" keyPoints="0;0;1;1" keyTimes="0;0.605;0.6925;1" path="M509 100 L719 100"/><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.605;0.6125;0.685;0.6925;1" dur="20s" repeatCount="indefinite"/><circle r="7" fill="#2f6fdd" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke">started</text></g>
</svg>

```yaml
# compose.yaml  (no "version:" key needed)
name: shop

services:
  db:
    image: postgres:17
    environment:
      POSTGRES_PASSWORD_FILE: /run/secrets/db_password
    secrets: [db_password]
    volumes: [pgdata:/var/lib/postgresql/data]
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U postgres"]
      interval: 5s
      timeout: 3s
      retries: 10

  migrate:
    build: .
    command: ["python", "manage.py", "migrate"]
    depends_on:
      db: { condition: service_healthy }

  api:
    build: .
    ports: ["127.0.0.1:8000:8000"]
    env_file: [.env]
    depends_on:
      db:      { condition: service_healthy }
      migrate: { condition: service_completed_successfully }
    develop:
      watch:
        - { action: sync,    path: ./src,             target: /app/src }
        - { action: rebuild, path: ./requirements.txt }

  debug-tools:
    image: nicolaka/netshoot
    profiles: [debug]          # only starts with --profile debug

volumes:
  pgdata:

secrets:
  db_password:
    file: ./secrets/db_password.txt
```

## 2. "Does depends_on mean the dependency is ready?"

**Answer:** Only if you ask for it. The default waits for the container
to *start*, not for the service inside to be ready.

- **`service_started`** (the default): the dependency's container was
  created and started. A database can take seconds more to accept
  connections.
- **`service_healthy`:** waits until the dependency's **health check**
  passes. Define `healthcheck` on the dependency, or Compose has nothing
  to wait for.
- **`service_completed_successfully`:** waits for a one-off service to
  exit with code 0. The right tool for database migrations or seed data.
- **Startup only:** these conditions are checked while starting. If the
  database becomes unhealthy later, Compose does not stop or restart the
  API.
- **So the app must still retry its connection.** Compose ordering
  removes most start-up races but is not a substitute for reconnect
  logic. See [Health Endpoints](docker-production-images.md#health-endpoints)
  and [Circuit Breakers, Retries & Bulkheads](../../distributed-systems/circuit-breakers-retries-and-bulkheads.md).

## 3. "How do you handle different settings for dev, test and production?"

**Answer:** Layer files. Keep one base file and add small overrides.

- **Automatic override:** `compose.yaml` plus `compose.override.yaml` in
  the same folder merge when you run `docker compose up`. Keep
  developer-only settings (bind mounts, debug ports) in the override.
- **Explicit files:** `docker compose -f compose.yaml -f compose.prod.yaml up`.
  Later files win.
- **Merge rules:** single values are replaced, mappings (like
  `environment`) are merged key by key, and lists (like `ports`) are
  usually added together. Newer Compose can replace instead with the
  `!override` and `!reset` YAML tags.
- **See the result:** `docker compose config` prints the final merged
  file with variables filled in. Use it whenever behavior is a surprise.
- **Profiles:** `profiles: [debug]` keeps optional services (debug
  tools, a mail catcher) out of a normal `up`. Start them with
  `--profile debug`.
- **Reuse across files:** `include:` pulls in another Compose file, and
  `extends:` reuses one service definition.

## 4. "How do variables and environment files work?"

**Answer:** Two different mechanisms share similar names. Mixing them up
is a common mistake.

| Mechanism | What it does | Where the value ends up |
|---|---|---|
| **`.env` file** in the project folder | Fills `${VAR}` placeholders *inside the Compose file* | In the Compose file, before containers are created |
| **`environment:`** | Sets variables inside the container | Container environment |
| **`env_file:`** | Loads a file of `KEY=value` lines into the container | Container environment |

- **Defaults and required values:** `${PORT:-8000}` uses 8000 if unset.
  `${DB_PASSWORD:?must be set}` stops with an error if unset.
- **Secrets:** an environment variable is visible in `docker inspect`
  and to anything that dumps the environment. Prefer `secrets:`, which
  mounts a file. See [Security Hardening](container-security-hardening.md).
- **Never commit `.env` files with real credentials.** Commit a
  `.env.example` instead.

## 5. "What is Compose watch?"

**Answer:** A development feature that updates running containers when
you edit files, without a manual rebuild.

- **Enable:** add `develop.watch` rules (as in the file above), then run
  `docker compose up --watch` or `docker compose watch`.
- **Actions:**
    - `sync` copies changed files straight into the container (best for
      interpreted code with auto-reload).
    - `rebuild` rebuilds the image and recreates the container (needed
      when dependencies change).
    - `sync+restart` copies files, then restarts the container.
- **Versus a bind mount:** a bind mount shares your whole source folder
  live, which can be slow on macOS or Windows and can hide files baked
  into the image. Watch copies only what you list.

## 6. "Is Compose fine for production?"

**Answer:** For one machine, sometimes. Beyond that, use an orchestrator.

- **What Compose does well:** local development, CI test environments,
  demos, and small single-server deployments.
- **What it does not do:**
    - Schedule containers across several hosts.
    - Replace a failed *host*. Restart policies only restart containers
      on the same machine.
    - Roll out new versions with health-gated rolling updates and
      automatic rollback.
    - Autoscale on load.
- **One-host production:** it can work with `restart: unless-stopped`,
  health checks, resource limits, a managed database (not a container),
  and backups. The host is still a single point of failure.
- **Where to go next:** [ECS & EKS](../../cloud/aws/containers-and-serverless/container-orchestration-ecs-eks.md#ecs-vs-eks-the-decision)
  for AWS, or Kubernetes. A Compose file maps closely onto ECS task
  definitions, so it is a good first draft of what to deploy.

## 7. "What mistakes show up most with Compose?"

- **`docker compose down -v` deletes named volumes.** That is your
  database. Use plain `down` unless you want a clean slate.
- **Publishing database ports to the world.** `ports: ["5432:5432"]`
  listens on all interfaces. Use `127.0.0.1:5432:5432` or do not publish
  it (services reach each other without publishing). See
  [Docker Networking §3](docker-networking.md#3-what-does-p-808080-actually-do).
- **Editing the file but not recreating.** `docker compose up -d`
  recreates changed services. A changed image tag needs `pull` or
  `--build`.
- **Relying on `depends_on` alone** for readiness (§2).
- **Using the default `latest` tag** so teammates get different images.
  Pin versions, as in [Tagging by Commit](docker-production-images.md#tagging-by-commit).

## 8. Interview Questions You're Likely to Get Asked

**Basics**

- "What is Compose for?" — expects defining and running a multi-container
  app from one file; dev, CI, small deployments (§1).
- "How do containers in a Compose project reach each other?" — expects
  the service name, through the project's default network (§1).

**Startup and config**

- "Does `depends_on` wait until the database is ready?" — expects no by
  default; use `condition: service_healthy` with a health check (§2).
- "How do you run migrations before the app starts?" — expects a
  one-off service plus `service_completed_successfully` (§2).
- "`.env` vs `env_file`?" — expects the §4 table.

**Judgment**

- "Would you run Compose in production?" — expects single host only, no
  scheduling or rolling updates; move to ECS or Kubernetes (§6).

## Code Samples

No dedicated code samples for this page. The `compose.yaml` in §1 is
complete. Save it with a `Dockerfile`, a `.env`, and a
`secrets/db_password.txt`, then:

```bash
docker compose config            # check the merged result
docker compose up -d --build
docker compose ps
docker compose logs -f api
docker compose --profile debug up -d
docker compose down              # keep volumes
```
