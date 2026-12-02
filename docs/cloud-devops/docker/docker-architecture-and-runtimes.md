---
title: "Docker Architecture & Runtimes: From docker run to runc"
---

# Docker Architecture & Runtimes: From docker run to runc

"Docker" is not one program. It is a stack of four, and each layer has one
job. Knowing the stack explains why containers survive a daemon restart,
why Kubernetes no longer needs Docker, and what a "runtime" really is.
Builds on [Docker: Production Container Images](docker-production-images.md)
(namespaces, cgroups, layers). Next: [Images, Layers & BuildKit](images-layers-and-buildkit.md).

!!! note "Version"
    Docker Engine 29 is the current major line at the time of writing.
    Behavior described below is the same across recent versions unless
    noted. Check the [Docker Engine release notes](https://docs.docker.com/engine/release-notes/)
    before quoting a version-specific detail.

## 1. "What actually runs when I type docker run?"

**Answer:** Five programs pass the request down, and the last one starts
your process.

<svg viewBox="0 0 800 190" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="A docker run request passing from the CLI through dockerd, containerd, the shim and runc to the container process" style="width:100%;max-width:800px;height:auto;font-family:sans-serif">
<rect x="4" y="50" width="136" height="64" rx="8" fill="#e8f0fe" stroke="#4a6fa5"/>
<text x="72" y="76" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">docker CLI</text>
<text x="72" y="96" text-anchor="middle" font-size="11" fill="#1a1a1a">sends the command</text>
<rect x="164" y="50" width="136" height="64" rx="8" fill="#e8f0fe" stroke="#4a6fa5"/>
<text x="232" y="76" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">dockerd</text>
<text x="232" y="96" text-anchor="middle" font-size="11" fill="#1a1a1a">API, build, networks</text>
<rect x="324" y="50" width="136" height="64" rx="8" fill="#e6f4ea" stroke="#3f8f5a"/>
<text x="392" y="76" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">containerd</text>
<text x="392" y="96" text-anchor="middle" font-size="11" fill="#1a1a1a">images, lifecycle</text>
<rect x="484" y="50" width="136" height="64" rx="8" fill="#e6f4ea" stroke="#3f8f5a"/>
<text x="552" y="76" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">shim + runc</text>
<text x="552" y="96" text-anchor="middle" font-size="11" fill="#1a1a1a">sets up, then starts</text>
<rect x="644" y="50" width="150" height="64" rx="8" fill="#fff4e0" stroke="#b9822f"/>
<text x="719" y="76" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Your process</text>
<text x="719" y="96" text-anchor="middle" font-size="11" fill="#1a1a1a">PID 1 in its namespace</text>
<line x1="140" y1="82" x2="160" y2="82" stroke="#555" stroke-width="2"/>
<line x1="300" y1="82" x2="320" y2="82" stroke="#555" stroke-width="2"/>
<line x1="460" y1="82" x2="480" y2="82" stroke="#555" stroke-width="2"/>
<line x1="620" y1="82" x2="640" y2="82" stroke="#555" stroke-width="2"/>
<circle cx="0" cy="82" r="8" fill="#d9534f">
<animate attributeName="cx" values="72;232;392;552;719;719" keyTimes="0;0.2;0.4;0.6;0.8;1" dur="8s" repeatCount="indefinite"/>
</circle>
<text x="400" y="160" text-anchor="middle" font-size="11" fill="#555">The red dot is the request. runc exits after starting the process. The shim stays.</text>
</svg>

- **docker CLI (Command Line Interface):** only parses your command and
  sends it as an HTTP request over a Unix socket
  (`/var/run/docker.sock`) to the daemon. It holds no state.
- **dockerd (the Docker daemon):** the long-running server. It owns the
  Docker API (Application Programming Interface), builds, volumes,
  networks, and the user-facing features. It does *not* start containers
  itself.
- **containerd:** a lower-level daemon that manages the container
  lifecycle and stores images and their layers. Also used directly by
  Kubernetes.
- **containerd-shim:** one tiny process per container. It stays alive as
  the parent of the container process, holds its input and output, and
  reports its exit code.
- **runc:** the low-level runtime. It makes the kernel set up the
  container, starts your process, then **exits**. It is the only part
  that talks to the kernel features from the previous page.

## 2. "What does runc actually do to create a container?"

**Answer:** It turns a config file into kernel calls, in a fixed order.

1. Read the container's **OCI (Open Container Initiative) runtime
   spec**: a `config.json` plus a root filesystem folder (the image's
   layers, mounted as the overlay from the
   [union filesystem section](docker-production-images.md#union-filesystem-why-layers-actually-cache-and-why-a-deleted-secret-isnt-really-gone)).
2. Create the **namespaces** (PID, network, mount, UTS, IPC, optionally
   user) so the process gets its own view. See
   [Namespaces](docker-production-images.md#namespaces-what-the-process-is-allowed-to-see).
3. Place the process in a **cgroup** with the CPU, memory, and process
   limits. See [cgroups](docker-production-images.md#cgroups-how-much-the-process-is-allowed-to-use).
4. Switch the root to the image filesystem (`pivot_root`), so the host
   filesystem is no longer visible.
5. **Drop capabilities** and load the **seccomp** filter (see
   [Security Hardening](container-security-hardening.md)).
6. `exec` your `ENTRYPOINT`/`CMD`. That process is now PID 1 inside the
   container.

- **Why this matters:** every limit and isolation feature is plain
  kernel behavior. There is no "Docker sandbox" doing extra work, so the
  same applies to any OCI runtime, including Kubernetes.

## 3. "What is the OCI, and why does it matter?"

**Answer:** The OCI (Open Container Initiative) is a set of open
standards, so images and runtimes from different vendors work together.

| Spec | What it fixes |
|---|---|
| **Image spec** | The format of an image: layers, config, manifest |
| **Runtime spec** | How to run an unpacked image (what `runc` implements) |
| **Distribution spec** | How a registry serves images (the push and pull API) |

- **Result:** an image built with Docker runs on containerd, CRI-O,
  Podman, or a cloud service. Nothing about the image is Docker-only.
- **Docker's real contribution:** the Dockerfile, the developer
  experience, and Docker Hub. The kernel features already existed.

## 4. "Does Kubernetes still need Docker?"

**Answer:** No. Kubernetes talks to containerd directly.

- **CRI (Container Runtime Interface):** the API the kubelet (the
  per-node Kubernetes agent) uses to talk to a runtime. containerd and
  CRI-O both implement it.
- **dockershim:** the old adapter that let Kubernetes use Docker. It
  was removed in Kubernetes 1.24. Docker was never the real runtime; it
  sat on top of containerd anyway.
- **What still works:** images built with Docker run unchanged. Only the
  `docker` CLI on the node is gone, so use `crictl` to inspect
  containers there. See [EKS Fundamentals](../aws/containers-and-serverless/container-orchestration-ecs-eks.md#eks-fundamentals).
- **Podman:** a daemonless alternative. Each `podman run` is a direct
  child process, so there is no central root daemon. Commands are
  almost the same as Docker's.

## 5. "What happens to running containers if the Docker daemon crashes or restarts?"

**Answer:** By default they stop. With one setting they keep running.

- **Default:** stopping `dockerd` stops its containers.
- **`live-restore`:** setting `"live-restore": true` in
  `/etc/docker/daemon.json` keeps containers running while the daemon
  restarts, because each one is held by its own shim. Useful for daemon
  upgrades without downtime.
- **Limits:** you cannot manage containers (stop, exec, new logs) until
  the daemon is back, and some changes still need a restart.
- **Restart policies** (`--restart unless-stopped`) restart *stopped*
  containers when the daemon or host comes back. They are a different
  tool from `live-restore`.

## 6. "What is the Docker socket, and why is it so sensitive?"

**Answer:** It is the daemon's control channel, and the daemon runs as
root. Whoever can write to the socket controls the host.

- With socket access you can start a container that mounts the host's
  `/` filesystem, then read or change anything. That is root on the host.
- **Rule:** never mount `/var/run/docker.sock` into a container unless
  that container is trusted like root. Being in the `docker` group is
  also root-equivalent.
- **Safer designs:** rootless mode, a socket proxy that allows only
  specific API calls, or building images with a tool that needs no
  daemon. Details in [Security Hardening](container-security-hardening.md).

## 7. "What changed with the containerd image store?"

**Answer:** Docker now stores images through containerd by default on
fresh installs, instead of its own storage code.

- **Before:** Docker managed layers itself with a *graph driver*
  (`overlay2` on most Linux hosts).
- **Now (Engine 29, new installs):** images live in containerd's store.
  Hosts upgraded from older versions keep `overlay2` until you switch.
  The graph drivers are deprecated and planned for removal.
- **Why it matters:** one store means Docker and Kubernetes agree on
  what is on a node, and it enables features such as multi-platform
  images stored locally and lazy-pulled layers.
- **Caveat:** the containerd store is not available together with user
  namespace remapping (`userns-remap`). Check the
  [containerd storage docs](https://docs.docker.com/engine/storage/containerd/)
  for current limits.

## 8. Interview Questions You're Likely to Get Asked

**Architecture**

- "Walk me through what happens on `docker run`." — expects CLI → dockerd
  → containerd → shim → runc → process (§1, §2).
- "What is runc?" — expects the OCI runtime that sets up namespaces,
  cgroups, and starts the process, then exits (§2).
- "Difference between Docker and containerd?" — expects Docker is the
  user-facing layer built on containerd (§1).

**Kubernetes and standards**

- "Does Kubernetes need Docker?" — expects no; dockershim removed in
  1.24, images still work (§4).
- "What is the OCI?" — expects the image, runtime, and distribution
  specs (§3).

**Operations**

- "Can I upgrade Docker without stopping containers?" — expects
  `live-restore` (§5).
- "Why is `-v /var/run/docker.sock:/var/run/docker.sock` risky?" —
  expects root-equivalent control of the host (§6).

## Code Samples

No dedicated code samples for this page. Useful inspection commands:

```bash
# See the daemon, containerd and runc versions
docker version
docker info | grep -i -E "runtime|storage driver|live restore"

# Find the shim and process tree for a running container
docker run -d --name demo nginx
ps -ef --forest | grep -B2 -A2 containerd-shim
docker rm -f demo
```
