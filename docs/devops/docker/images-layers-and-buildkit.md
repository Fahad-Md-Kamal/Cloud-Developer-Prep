---
title: "Docker Images, Layers & BuildKit: How Builds Really Work"
---

# Docker Images, Layers & BuildKit: How Builds Really Work

What an image is made of on disk, how the build cache decides what to
re-run, and the BuildKit features (cache mounts, secret mounts,
multi-platform builds) that make builds fast and safe. Builds on
[Production Container Images](docker-production-images.md) (the
Dockerfile checklist) and [Architecture & Runtimes](docker-architecture-and-runtimes.md).

## 1. "What is a Docker image, physically?"

**Answer:** A small JSON manifest that points to a JSON config and a
list of layer files, all named by their hash.

- **Layer:** a tarball (usually compressed) holding the files one build
  step added, changed, or deleted. Layers are stacked with the
  [union filesystem](docker-production-images.md#union-filesystem-why-layers-actually-cache-and-why-a-deleted-secret-isnt-really-gone).
- **Config:** a JSON file with the environment variables, `ENTRYPOINT`,
  `CMD`, exposed ports, user, and the build history.
- **Manifest:** a JSON file listing the config and the layers, each by
  **digest** (a SHA-256 hash of its content).
- **Content-addressable:** the name *is* the hash of the content.
  Change one byte and the name changes. Two images with the same base
  share those layer files on disk and in a registry. Pulling only
  downloads layers you do not already have.

<svg viewBox="0 0 780 260" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Anatomy of an image: an index points to a manifest, which points to a config and to layers named by digest" style="width:100%;max-width:780px;height:auto;font-family:sans-serif;display:block;margin:0 auto">
<rect x="300" y="6" width="180" height="42" rx="8" fill="#f0f0f0" stroke="#999"/>
<text x="390" y="25" text-anchor="middle" font-size="12" font-weight="bold" fill="#1a1a1a">Image index (the tag)</text>
<text x="390" y="40" text-anchor="middle" font-size="10" fill="#1a1a1a">one entry per CPU architecture</text>
<line x1="390" y1="48" x2="390" y2="76" stroke="#555" stroke-width="2"/>
<rect x="300" y="76" width="180" height="42" rx="8" fill="#e8f0fe" stroke="#4a6fa5"/>
<text x="390" y="95" text-anchor="middle" font-size="12" font-weight="bold" fill="#1a1a1a">Manifest (amd64)</text>
<text x="390" y="110" text-anchor="middle" font-size="10" fill="#1a1a1a">sha256:9f3c... lists config + layers</text>
<line x1="390" y1="118" x2="150" y2="156" stroke="#555" stroke-width="2"/>
<line x1="390" y1="118" x2="350" y2="156" stroke="#555" stroke-width="2"/>
<line x1="390" y1="118" x2="520" y2="156" stroke="#555" stroke-width="2"/>
<line x1="390" y1="118" x2="690" y2="156" stroke="#555" stroke-width="2"/>
<rect x="50" y="156" width="200" height="66" rx="8" fill="#fff4e0" stroke="#b9822f"/>
<text x="150" y="178" text-anchor="middle" font-size="12" font-weight="bold" fill="#1a1a1a">Config (JSON)</text>
<text x="150" y="196" text-anchor="middle" font-size="10" fill="#1a1a1a">ENV, ENTRYPOINT, CMD, USER</text>
<text x="150" y="211" text-anchor="middle" font-size="10" fill="#1a1a1a">build history</text>
<rect x="280" y="156" width="140" height="66" rx="8" fill="#e6f4ea" stroke="#3f8f5a" stroke-dasharray="5,3"/>
<text x="350" y="178" text-anchor="middle" font-size="12" font-weight="bold" fill="#1a1a1a">Layer 1: base OS</text>
<text x="350" y="196" text-anchor="middle" font-size="10" fill="#1a1a1a">sha256:a1b2...</text>
<text x="350" y="211" text-anchor="middle" font-size="10" fill="#1a1a1a">shared with other images</text>
<rect x="450" y="156" width="140" height="66" rx="8" fill="#e6f4ea" stroke="#3f8f5a"/>
<text x="520" y="178" text-anchor="middle" font-size="12" font-weight="bold" fill="#1a1a1a">Layer 2: deps</text>
<text x="520" y="196" text-anchor="middle" font-size="10" fill="#1a1a1a">sha256:c3d4...</text>
<text x="520" y="211" text-anchor="middle" font-size="10" fill="#1a1a1a">tar of added files</text>
<rect x="620" y="156" width="140" height="66" rx="8" fill="#e6f4ea" stroke="#3f8f5a"/>
<text x="690" y="178" text-anchor="middle" font-size="12" font-weight="bold" fill="#1a1a1a">Layer 3: app</text>
<text x="690" y="196" text-anchor="middle" font-size="10" fill="#1a1a1a">sha256:e5f6...</text>
<text x="690" y="211" text-anchor="middle" font-size="10" fill="#1a1a1a">your source code</text>
<text x="390" y="248" text-anchor="middle" font-size="11" fill="#555">Every box is named by the hash of its content. Change one byte and its name changes.</text>
</svg>

```bash
docker pull python:3.13-slim
docker image inspect python:3.13-slim --format '{{json .RootFS.Layers}}'
docker history python:3.13-slim            # one row per build step
docker save python:3.13-slim -o img.tar    # unpack with tar -tf to see manifest + blobs
```

## 2. "What is the difference between a tag and a digest?"

**Answer:** A tag is a movable label. A digest is a permanent identity.

- **Tag** (`python:3.13-slim`): a pointer that the publisher can move to
  a new image at any time. Pulling the same tag next week may give you
  different bytes.
- **Digest** (`python@sha256:ab12...`): the hash of the manifest. It can
  never point at different content.
- **Practice:** deploy by commit-based tag (see
  [Tagging by Commit](docker-production-images.md#tagging-by-commit)). For
  base images where you need exact reproducibility, pin the digest too.
- **Multi-platform images** use an **image index** (also called a
  manifest list): one tag that points to one manifest per CPU
  architecture. Your machine pulls the matching one automatically.
  Inspect with `docker buildx imagetools inspect <image>`.

## 3. "How does the build cache decide what to re-run?"

**Answer:** Each step is cached by a key. The first step whose key
changes, and every step after it, re-runs.

- **Key for most steps:** the instruction text plus the layer before it.
  Changing `RUN pip install -r requirements.txt` re-runs it.
- **Key for `COPY` and `ADD`:** a checksum of the files being copied.
  Edit one file and that step, and everything after, re-runs.

<svg viewBox="0 0 780 250" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Live view of a Docker build: three cached steps finish instantly, then the changed step and the step after it run again" style="width:100%;max-width:780px;height:auto;display:block;margin:0 auto;font-family:sans-serif">
<rect x="6" y="50" width="140" height="80" rx="8" fill="#f0f0f0" stroke="#999"/>
<rect x="160" y="50" width="140" height="80" rx="8" fill="#f0f0f0" stroke="#999"/>
<rect x="314" y="50" width="140" height="80" rx="8" fill="#f0f0f0" stroke="#999"/>
<rect x="468" y="50" width="140" height="80" rx="8" fill="#f0f0f0" stroke="#999"/>
<rect x="622" y="50" width="152" height="80" rx="8" fill="#f0f0f0" stroke="#999"/>
<path d="M146 90 L160 90" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M300 90 L314 90" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M454 90 L468 90" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M608 90 L622 90" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<text x="76" y="78" text-anchor="middle" font-size="12" font-weight="bold" fill="#1a1a1a">1. FROM python</text>
<text x="230" y="78" text-anchor="middle" font-size="12" font-weight="bold" fill="#1a1a1a">2. COPY</text>
<text x="230" y="96" text-anchor="middle" font-size="11" fill="#1a1a1a">requirements.txt</text>
<text x="384" y="78" text-anchor="middle" font-size="12" font-weight="bold" fill="#1a1a1a">3. RUN</text>
<text x="384" y="96" text-anchor="middle" font-size="11" fill="#1a1a1a">pip install</text>
<text x="538" y="78" text-anchor="middle" font-size="12" font-weight="bold" fill="#1a1a1a">4. COPY . /app</text>
<text x="538" y="96" text-anchor="middle" font-size="11" fill="#1a1a1a">you edited a file</text>
<text x="698" y="78" text-anchor="middle" font-size="12" font-weight="bold" fill="#1a1a1a">5. RUN</text>
<text x="698" y="96" text-anchor="middle" font-size="11" fill="#1a1a1a">build / test</text>
<text x="390" y="200" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.0312;0.0437;0.1937;0.2062;1" dur="16s" repeatCount="indefinite"/>Steps 1 to 3 have not changed, so Docker reuses them from the cache</text>
<text x="390" y="200" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.2125;0.225;0.5875;0.6;1" dur="16s" repeatCount="indefinite"/>Step 4's files changed, so it and every step after it must run again</text>
<text x="390" y="200" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.6062;0.6187;0.9625;0.975;1" dur="16s" repeatCount="indefinite"/>Only 2 of 5 steps ran. Put slow, rarely changing steps first</text>
<rect x="6" y="50" width="140" height="80" rx="8" fill="#d6f1e1" stroke="#3f8f5a" stroke-width="2" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.05;0.0688;0.9562;0.975;1" dur="16s" repeatCount="indefinite"/></rect>
<text x="76" y="118" text-anchor="middle" font-size="11" font-weight="bold" fill="#2e7d4f" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.05;0.0594;0.9656;0.975;1" dur="16s" repeatCount="indefinite"/>CACHED (instant)</text>
<rect x="160" y="50" width="140" height="80" rx="8" fill="#d6f1e1" stroke="#3f8f5a" stroke-width="2" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.1;0.1188;0.9562;0.975;1" dur="16s" repeatCount="indefinite"/></rect>
<text x="230" y="118" text-anchor="middle" font-size="11" font-weight="bold" fill="#2e7d4f" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.1;0.1094;0.9656;0.975;1" dur="16s" repeatCount="indefinite"/>CACHED (instant)</text>
<rect x="314" y="50" width="140" height="80" rx="8" fill="#d6f1e1" stroke="#3f8f5a" stroke-width="2" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.15;0.1687;0.9562;0.975;1" dur="16s" repeatCount="indefinite"/></rect>
<text x="384" y="118" text-anchor="middle" font-size="11" font-weight="bold" fill="#2e7d4f" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.15;0.1594;0.9656;0.975;1" dur="16s" repeatCount="indefinite"/>CACHED (instant)</text>
<rect x="468" y="50" width="140" height="80" rx="8" fill="#fbd6d3" stroke="#d9534f" stroke-width="2" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.2125;0.2312;0.9562;0.975;1" dur="16s" repeatCount="indefinite"/></rect>
<text x="538" y="118" text-anchor="middle" font-size="11" font-weight="bold" fill="#a02622" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.2125;0.2219;0.2219;0.2313;1" dur="16s" repeatCount="indefinite"/>CHANGED</text>
<text x="538" y="118" text-anchor="middle" font-size="11" font-weight="bold" fill="#a02622" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.2313;0.2406;0.3969;0.4062;1" dur="16s" repeatCount="indefinite"/>re-running...</text>
<text x="538" y="118" text-anchor="middle" font-size="11" font-weight="bold" fill="#a02622" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.4062;0.4156;0.9656;0.975;1" dur="16s" repeatCount="indefinite"/>done</text>
<rect x="478" y="140" width="0" height="8" rx="3" fill="#d9534f" fill-opacity="1"><animate attributeName="width" values="0;0;120;120;0" keyTimes="0;0.2313;0.4062;0.985;1" dur="16s" repeatCount="indefinite"/></rect>
<rect x="622" y="50" width="152" height="80" rx="8" fill="#fde8c8" stroke="#e08a1e" stroke-width="2" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.4188;0.4375;0.9562;0.975;1" dur="16s" repeatCount="indefinite"/></rect>
<text x="698" y="118" text-anchor="middle" font-size="11" font-weight="bold" fill="#9a5a00" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.4188;0.4281;0.5844;0.5938;1" dur="16s" repeatCount="indefinite"/>re-running...</text>
<text x="698" y="118" text-anchor="middle" font-size="11" font-weight="bold" fill="#9a5a00" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.5938;0.6031;0.9656;0.975;1" dur="16s" repeatCount="indefinite"/>done</text>
<rect x="632" y="140" width="0" height="8" rx="3" fill="#e08a1e" fill-opacity="1"><animate attributeName="width" values="0;0;132;132;0" keyTimes="0;0.4313;0.5938;0.985;1" dur="16s" repeatCount="indefinite"/></rect>
</svg>

- **Metadata-only steps** (`ENV`, `LABEL`, `CMD`, `EXPOSE`) change the
  config but add no files.
- **Consequence:** order steps from least to most often changed. Copy
  the dependency list, install, *then* copy the source. See
  [A Small, Cacheable Dockerfile](docker-production-images.md#a-small-cacheable-dockerfile).
- **Stale `RUN` caches:** `RUN apt-get update` is cached by its text, so
  it may serve month-old package lists. Combine
  `apt-get update && apt-get install -y ...` in one `RUN`, or rebuild
  with `--no-cache` or `--pull`.
- **`.dockerignore`:** the *build context* is everything sent to the
  builder. Exclude `.git`, `node_modules`, virtual environments, and
  secrets files. A smaller context builds faster and keeps secrets out.

## 4. "What is BuildKit, and what does it add?"

**Answer:** BuildKit is Docker's build engine and the default builder
in current Docker. It builds from a dependency graph instead of running
instructions top to bottom.

- **Parallel stages:** independent stages of a multi-stage build run at
  the same time.
- **Skips unused work:** a stage that the final image (or `--target`)
  does not need is never built.
- **Smarter caching:** it tracks exactly which files a step used.
- **Extra mounts** for `RUN` (next section): cache, secret, SSH (Secure
  Shell), and bind.
- **Cache export** to a registry or CI cache (section 6).
- **Attestations:** can attach an SBOM (Software Bill of Materials, a
  list of what is inside the image) and build provenance to the image.

## 5. "How do cache mounts and secret mounts work?"

**Answer:** They are temporary mounts that exist only during one `RUN`
step. Nothing mounted ends up in a layer.

```dockerfile
# syntax=docker/dockerfile:1
FROM python:3.13-slim

# Cache mount: pip's download cache persists across builds, never ships in the image
RUN --mount=type=cache,target=/root/.cache/pip \
    --mount=type=bind,source=requirements.txt,target=requirements.txt \
    pip install -r requirements.txt

# Secret mount: readable at /run/secrets/token during this step only
RUN --mount=type=secret,id=pip_token \
    PIP_INDEX_URL="https://__token__:$(cat /run/secrets/token)@pypi.example.com/simple" \
    pip install private-package
```

```bash
docker build --secret id=pip_token,env=PIP_TOKEN -t app .
```

- **Cache mount:** speeds up reinstalls even when the dependency list
  changes, because the package download cache survives.
- **Secret mount:** the safe way to use a credential at build time. A
  secret passed with `ARG` or `ENV` is stored in the image history. See
  [Configuration Through the Environment](docker-production-images.md#configuration-through-the-environment-not-baked-into-the-image).
- **SSH mount** (`--mount=type=ssh`): lets a build use your SSH agent to
  clone a private repository without copying the key into the image.
- **The first line** (`# syntax=docker/dockerfile:1`) selects the
  current Dockerfile frontend, so newer features work.

## 6. "How do you build for several CPU architectures, and speed builds up in CI?"

**Answer:** Use `docker buildx build --platform`, and export the cache so
a fresh CI machine does not start cold.

```bash
# One command, one tag, two architectures
docker buildx build \
  --platform linux/amd64,linux/arm64 \
  --cache-from type=registry,ref=registry.example.com/app:buildcache \
  --cache-to   type=registry,ref=registry.example.com/app:buildcache,mode=max \
  -t registry.example.com/app:1.4.2 --push .
```

- **Why multi-platform:** `amd64` (Intel/AMD) and `arm64` (Apple
  silicon, AWS Graviton) are different instruction sets. An image built
  for one fails on the other with `exec format error`.
- **How it is built:** by emulation with QEMU (slow) or by native
  builders for each architecture (fast). Compiled languages can
  cross-compile using the `BUILDPLATFORM`, `TARGETARCH` build arguments.
- **Cache export:** `--cache-to` saves build cache to a registry or CI
  cache. `mode=max` also caches intermediate stages, which multi-stage
  builds need.
- **CI is where cache matters most:** runners are usually fresh
  machines with an empty local cache.

## 7. "How would you make an image smaller and safer?"

**Answer:** Ship only what runs, and nothing the build needed.

- **Multi-stage build:** compile in a full image, copy only the result
  into a slim final image. See [Multi-Stage Builds](docker-production-images.md#multi-stage-builds).
- **Smaller bases:** `-slim` variants, **distroless** images (no shell or
  package manager), or `scratch` (empty) for static binaries.
- **Alpine trade-off:** small, but uses `musl` instead of `glibc`.
  Some Python wheels and native libraries then compile from source or
  misbehave. Slim Debian is often the safer small choice.
- **Fewer layers is not the goal.** Cache-friendly order and cleanup in
  the same `RUN` (remove caches in the step that created them) matter
  more. A file deleted in a *later* layer still takes space.
- **Smaller image, smaller attack surface:** less to scan, less for an
  attacker to use. See [Security Hardening](container-security-hardening.md).

## 8. Interview Questions You're Likely to Get Asked

**Image internals**

- "What is an image made of?" — expects manifest, config, and layers
  named by digest (§1).
- "Tag vs digest?" — expects mutable pointer vs immutable identity (§2).
- "Why does a deleted secret stay in the image?" — expects layers only
  add; a delete is a marker in a later layer (§1; see the union
  filesystem section).

**Builds**

- "Why does my build re-run `pip install` every time?" — expects a
  changed file copied earlier in the Dockerfile, or wrong step order
  (§3).
- "How do you pass a private-repo token to a build safely?" — expects a
  BuildKit secret mount, not `ARG`/`ENV` (§5).
- "`exec format error` on a server that worked on my laptop?" — expects
  an architecture mismatch (arm64 vs amd64), fixed with a multi-platform
  build (§6).

## Code Samples

No dedicated code samples for this page. The Dockerfile and `buildx`
snippets above are complete and can be run as written against any
project with a `requirements.txt`.
