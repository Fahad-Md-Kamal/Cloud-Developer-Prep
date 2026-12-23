---
title: "Container Security Hardening: Capabilities, Seccomp, Rootless & Supply Chain"
---

# Container Security Hardening: Capabilities, Seccomp, Rootless & Supply Chain

A container is a process on a shared kernel, so security means taking
away what that process does not need. This page goes past
[Non-Root Users](docker-production-images.md#non-root-users) and
[ECR and Image Scanning](docker-production-images.md#ecr-and-image-scanning)
into the controls the kernel gives you, and how to protect the image
supply chain. It assumes the mechanics in
[Architecture & Runtimes](docker-architecture-and-runtimes.md).

## 1. "What is the threat model for a container?"

**Answer:** The kernel is shared, so a bug or a too-generous setting can
turn a compromised app into a compromised host.

- **Isolation is kernel bookkeeping**, not a hardware wall like a VM's.
  See [Why This Beats a VM for Density, and Loses to One for Isolation](docker-production-images.md#why-this-beats-a-vm-for-density-and-loses-to-one-for-isolation).
- **Three things an attacker uses:**
    - **The app** (a bug that runs their code in your container).
    - **Too many privileges** (root user, extra capabilities, a mounted
      Docker socket, `--privileged`).
    - **The supply chain** (a poisoned base image or dependency).
- **Strategy:** defense in depth. Assume the first layer fails, so the
  next one limits the damage.

<svg viewBox="0 0 780 330" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Defense in depth: five nested layers of container protection around your process" style="width:100%;max-width:780px;height:auto;font-family:sans-serif;display:block;margin:0 auto">
<rect x="6" y="6" width="768" height="318" rx="14" fill="#e8f0fe" stroke="#4a6fa5" stroke-width="2"/>
<text x="22" y="30" font-size="13" font-weight="bold" fill="#1a1a1a">1. Trusted image: minimal base, pinned digest, scanned, signed</text>
<rect x="66" y="40" width="648" height="250" rx="12" fill="#e6f4ea" stroke="#3f8f5a" stroke-width="2"/>
<text x="82" y="64" font-size="13" font-weight="bold" fill="#1a1a1a">2. Not root: USER set, no-new-privileges</text>
<rect x="126" y="74" width="528" height="182" rx="10" fill="#fff4e0" stroke="#b9822f" stroke-width="2"/>
<text x="142" y="98" font-size="13" font-weight="bold" fill="#1a1a1a">3. Kernel filters: capabilities dropped, seccomp, AppArmor / SELinux</text>
<rect x="186" y="108" width="408" height="112" rx="10" fill="#fdecea" stroke="#d9534f" stroke-width="2"/>
<text x="202" y="132" font-size="13" font-weight="bold" fill="#1a1a1a">4. Limits: read-only filesystem, memory, CPU, PIDs</text>
<rect x="246" y="142" width="288" height="62" rx="10" fill="#ffffff" stroke="#555" stroke-width="2"/>
<text x="390" y="168" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">5. Your process</text>
<text x="390" y="188" text-anchor="middle" font-size="11" fill="#1a1a1a">in its own namespaces and cgroup</text>
<text x="390" y="278" text-anchor="middle" font-size="11" fill="#555">An attacker has to get through every ring to reach the host kernel.</text>
</svg>

## 2. "What are Linux capabilities, and why drop them?"

**Answer:** Capabilities split root's power into small pieces. A
container gets a default set, and you should remove all it does not use.

- **Root is not one permission.** Linux divides it into capabilities,
  for example `NET_BIND_SERVICE` (bind ports below 1024), `CHOWN`
  (change file owners), `SYS_ADMIN` (a huge catch-all, close to full
  root).
- **Docker's default set** is a moderate list that includes `CHOWN`,
  `DAC_OVERRIDE`, `FOWNER`, `SETUID`, `SETGID`, `NET_BIND_SERVICE`,
  `NET_RAW`, `KILL`, and a few others. Most apps need almost none.
- **Pattern:** drop everything, add back only what the app needs.

```bash
docker run --rm \
  --cap-drop=ALL --cap-add=NET_BIND_SERVICE \
  myapp:1.4.2
```

- **`NET_RAW`** (raw network sockets) is in the default set and enables
  spoofing and sniffing attacks. Dropping it rarely breaks anything,
  though `ping` may stop working in some images.
- **Never `--cap-add=SYS_ADMIN`** to "make it work." Find the specific
  capability needed instead.

## 3. "What do seccomp, AppArmor and SELinux add?"

**Answer:** They limit which system calls and resources the process can
use, even if it still has a capability.

- **seccomp (secure computing mode):** a syscall filter. Docker applies a
  **default profile**, an allowlist that blocks dangerous or rarely used
  system calls (for example loading kernel modules). It is on by default.
- **Do not turn it off.** `--security-opt seccomp=unconfined` removes
  the filter. Use a custom profile if one extra call is needed.
- **AppArmor** (Ubuntu, Debian) and **SELinux** (Red Hat family): mandatory
  access control that limits which files and operations a process may
  touch. Docker ships a default AppArmor profile where available.
- **`--security-opt no-new-privileges`:** stops a process from gaining
  more privileges than it started with (blocks `setuid` tricks). Low
  cost, high value.

## 4. "How do you harden the filesystem and resources?"

**Answer:** Make the root filesystem read-only and cap what the process
can consume.

- **`--read-only`:** the root filesystem cannot be written. An attacker
  cannot drop tools or modify binaries. Give the app writable space only
  where it needs it with `--tmpfs /tmp` or a named volume.
- **Resource limits:** `--memory`, `--cpus`, and `--pids-limit` stop one
  container from taking the host down (a fork bomb is blocked by the
  PID limit). They use the same cgroups described in
  [cgroups](docker-production-images.md#cgroups-how-much-the-process-is-allowed-to-use).
- **Avoid broad bind mounts.** Mounting `/`, `/etc`, or a home folder
  hands the container the host's files. Mount only the subfolder needed,
  and add `:ro` where possible.

```bash
docker run -d --name api \
  --user 10001:10001 \
  --read-only --tmpfs /tmp \
  --cap-drop=ALL --security-opt no-new-privileges \
  --memory=512m --cpus=1 --pids-limit=200 \
  -p 127.0.0.1:8000:8000 \
  myapp:1.4.2
```

```yaml
# The same settings in Compose
services:
  api:
    image: myapp:1.4.2
    user: "10001:10001"
    read_only: true
    tmpfs: [/tmp]
    cap_drop: [ALL]
    security_opt: ["no-new-privileges:true"]
    mem_limit: 512m
    pids_limit: 200
```

## 5. "What are the dangerous flags and mounts?"

**Answer:** A few options remove most protections. Treat each as a
red flag in review.

| Setting | Why it is dangerous |
|---|---|
| `--privileged` | All capabilities, all devices, no seccomp. Close to running on the host as root |
| Mounting `/var/run/docker.sock` | Lets the container control the daemon, which means root on the host (see [Architecture §6](docker-architecture-and-runtimes.md#6-what-is-the-docker-socket-and-why-is-it-so-sensitive)) |
| `--network host` | Shares the host's network, ignoring network isolation |
| `--pid host` | Container can see and signal every host process |
| `--cap-add SYS_ADMIN` | Near-root, and the usual first step of container escapes |
| `--security-opt seccomp=unconfined` | Removes the syscall filter |
| Running as root (UID 0) | Any escape lands as root on the host |

- **CI systems** often mount the socket to build images. Prefer a
  daemonless builder, a rootless builder, or a separate build host.

## 6. "What is rootless mode, and how does it differ from user namespaces?"

**Answer:** Both stop container root from being host root. Rootless goes
further by running the Docker daemon itself without root.

- **User namespaces (`userns-remap`):** UID 0 inside the container maps
  to an unprivileged high UID on the host. The daemon still runs as
  root. An escape lands as that unprivileged user.
- **Rootless mode:** the daemon *and* containers run as a normal user.
  A daemon compromise does not give root.
- **Trade-offs:** some limits on networking (extra layer for port
  forwarding), binding ports below 1024 needs a setting, and some
  storage and feature gaps. The containerd image store is also not
  available with `userns-remap`. Check the
  [rootless docs](https://docs.docker.com/engine/security/rootless/) for
  current limits.
- **When it matters:** shared build servers and hosts running code you
  do not fully trust.

## 7. "How do you handle secrets?"

**Answer:** Keep them out of the image and out of the environment.

- **Never** `COPY` a secrets file, or put one in `ENV`/`ARG`. It stays in
  the [image history](docker-production-images.md#union-filesystem-why-layers-actually-cache-and-why-a-deleted-secret-isnt-really-gone).
- **Build time:** BuildKit secret mounts. See
  [Images, Layers & BuildKit §5](images-layers-and-buildkit.md#5-how-do-cache-mounts-and-secret-mounts-work).
- **Run time:** mount as files (Compose `secrets:`), or fetch at start
  from a secrets service such as AWS Secrets Manager. See
  [Encryption, Secrets & Identity Federation](../../cloud/aws/security-and-governance/kms-secrets-and-cognito.md).
- **Why not environment variables:** they show in `docker inspect`,
  child processes inherit them, and crash dumps and logs often print
  them.
- **Use IAM roles instead of keys** on AWS: a task role or IRSA gives
  short-lived credentials with nothing to leak. See
  [Task Role vs. Execution Role](../../cloud/aws/containers-and-serverless/container-orchestration-ecs-eks.md#task-role-vs-execution-role).

## 8. "How do you secure the image supply chain?"

**Answer:** Know exactly what is in an image, and only run images you
can prove came from your pipeline.

- **Minimal base:** fewer packages, fewer vulnerabilities. See
  [Images, Layers & BuildKit §7](images-layers-and-buildkit.md#7-how-would-you-make-an-image-smaller-and-safer).
- **Pin by digest:** a tag can be moved by its owner. A digest cannot.
- **Scan** on every build and again on a schedule, because new CVEs
  (Common Vulnerabilities and Exposures) appear for old images.
  Examples: Trivy, Grype, Docker Scout, and ECR scanning.
- **SBOM (Software Bill of Materials):** a list of every package in the
  image. Generate it at build time so you can answer "are we affected?"
  within minutes when a new CVE lands.
- **Sign and verify:** sign images with a tool such as **cosign**
  (Sigstore), then make the cluster or pipeline refuse unsigned images.
- **Private registry with access control:** only CI can push, and only
  your runtime can pull.
- **The AI-assisted workflow angle:** AI assistants often suggest
  `FROM image:latest`, `--privileged`, or a copied `docker.sock` mount to
  "make it work." Review generated Dockerfiles and Compose files against
  the table in §5 before merging.

## 9. "Is there a checklist?"

**Answer:** Yes. Start with the CIS Docker Benchmark.

- **CIS (Center for Internet Security) Docker Benchmark:** a published
  list of host, daemon and container settings, with scanners such as
  Docker Bench for Security that check them.
- **Quick review list for any container:** non-root user, capabilities
  dropped, seccomp on, read-only root filesystem, limits set, no
  privileged flag, no socket mount, no secrets in image or environment,
  image pinned and scanned.
- **Stronger isolation when needed:** sandboxed runtimes (gVisor, Kata
  Containers) or microVMs. AWS Fargate runs each task in its own
  microVM, which is part of why it isolates tenants better than shared
  EC2 hosts. See [ECS Fargate](../../cloud/aws/containers-and-serverless/container-orchestration-ecs-eks.md#ecs-fargate).

## 10. Interview Questions You're Likely to Get Asked

**Controls**

- "A container runs as root. How bad is that?" — expects an escape lands
  as root on the host, so use a non-root user plus dropped capabilities
  (§1, §2).
- "What does `--cap-drop=ALL` do?" — expects removal of every Linux
  capability; add back only what is needed (§2).
- "What is `no-new-privileges`?" — expects blocking gaining privileges
  through `setuid` binaries (§3).

**Risks**

- "Why is mounting `docker.sock` dangerous?" — expects root-equivalent
  control of the host (§5).
- "What does `--privileged` do?" — expects all capabilities, devices and
  no filters (§5).
- "Rootless vs `userns-remap`?" — expects rootless also runs the daemon
  unprivileged (§6).

**Supply chain**

- "How would you know if a new CVE affects what you run?" — expects an
  SBOM plus scanning (§8).
- "How do you make sure only trusted images run?" — expects signing and
  admission verification (§8).

## Code Samples

No dedicated code samples for this page. The `docker run` and Compose
snippets in §4 are complete. Test a hardened container by trying
`docker exec api touch /x` (should fail on a read-only root).
