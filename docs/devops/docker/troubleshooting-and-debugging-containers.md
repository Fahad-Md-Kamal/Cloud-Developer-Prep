---
title: "Troubleshooting & Debugging Docker Containers"
---

# Troubleshooting & Debugging Docker Containers

A repeatable way to find out why a container will not start, keeps
dying, runs slowly, or cannot be reached. Uses everything from the
earlier pages: [namespaces and cgroups](docker-production-images.md#what-a-container-actually-is),
[networking](docker-networking.md), and
[the runtime stack](docker-architecture-and-runtimes.md). The same five
failures on ECS and EKS are in
[The Same Failure on Both Platforms](../../cloud/aws/containers-and-serverless/container-orchestration-ecs-eks.md#the-same-failure-on-both-platforms).

## 1. "A container is misbehaving. Where do I start?"

**Answer:** Ask in order: is it running, if not why did it stop, what
did it say, then what does it see.

<svg viewBox="0 0 780 300" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Triage flow: docker ps -a leads to three branches, exited, running but unhealthy, and running but unreachable" style="width:100%;max-width:780px;height:auto;font-family:sans-serif;display:block;margin:0 auto">
<rect x="290" y="6" width="200" height="40" rx="8" fill="#f0f0f0" stroke="#999"/>
<text x="390" y="31" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">docker ps -a</text>
<line x1="390" y1="46" x2="130" y2="86" stroke="#555" stroke-width="2"/>
<line x1="390" y1="46" x2="390" y2="86" stroke="#555" stroke-width="2"/>
<line x1="390" y1="46" x2="650" y2="86" stroke="#555" stroke-width="2"/>
<rect x="10" y="86" width="240" height="200" rx="8" fill="#fdecea" stroke="#d9534f"/>
<text x="130" y="108" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Exited / restarting</text>
<text x="22" y="134" font-size="11" fill="#1a1a1a">1. docker logs --tail 100 NAME</text>
<text x="22" y="154" font-size="11" fill="#1a1a1a">2. docker inspect NAME</text>
<text x="40" y="170" font-size="10" fill="#555">ExitCode, OOMKilled, Error</text>
<text x="22" y="192" font-size="11" fill="#1a1a1a">3. Run it by hand:</text>
<text x="40" y="208" font-size="10" fill="#555">docker run --rm -it --entrypoint sh IMAGE</text>
<text x="22" y="232" font-size="11" fill="#1a1a1a">Usual causes: bad command, missing</text>
<text x="22" y="248" font-size="11" fill="#1a1a1a">env var, no permission, out of memory,</text>
<text x="22" y="264" font-size="11" fill="#1a1a1a">wrong CPU architecture</text>
<rect x="270" y="86" width="240" height="200" rx="8" fill="#fff4e0" stroke="#b9822f"/>
<text x="390" y="108" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Up, but (unhealthy)</text>
<text x="282" y="134" font-size="11" fill="#1a1a1a">1. docker inspect --format</text>
<text x="300" y="150" font-size="10" fill="#555">'{{json .State.Health}}' NAME</text>
<text x="282" y="172" font-size="11" fill="#1a1a1a">2. docker exec NAME sh</text>
<text x="300" y="188" font-size="10" fill="#555">run the health check yourself</text>
<text x="282" y="212" font-size="11" fill="#1a1a1a">Usual causes: check runs before the</text>
<text x="282" y="228" font-size="11" fill="#1a1a1a">app is ready (add start_period), wrong</text>
<text x="282" y="244" font-size="11" fill="#1a1a1a">path or port, tool missing in image</text>
<rect x="530" y="86" width="240" height="200" rx="8" fill="#e8f0fe" stroke="#4a6fa5"/>
<text x="650" y="108" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Up, but unreachable</text>
<text x="542" y="134" font-size="11" fill="#1a1a1a">1. docker port NAME</text>
<text x="542" y="154" font-size="11" fill="#1a1a1a">2. docker exec NAME ss -ltnp</text>
<text x="560" y="170" font-size="10" fill="#555">bound to 127.0.0.1 or 0.0.0.0?</text>
<text x="542" y="192" font-size="11" fill="#1a1a1a">3. docker network inspect NET</text>
<text x="542" y="216" font-size="11" fill="#1a1a1a">Usual causes: app on loopback, wrong</text>
<text x="542" y="232" font-size="11" fill="#1a1a1a">port, different network, host firewall</text>
<text x="542" y="248" font-size="11" fill="#1a1a1a">(see Docker Networking §5)</text>
</svg>

## 2. "What do container exit codes mean?"

**Answer:** The exit code says *how* it ended. Codes above 128 mean it
was killed by a signal: the signal number is the code minus 128.

<svg viewBox="0 0 780 190" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Common container exit codes and what they mean" style="width:100%;max-width:780px;height:auto;font-family:sans-serif;display:block;margin:0 auto">
<rect x="6" y="10" width="120" height="110" rx="8" fill="#e6f4ea" stroke="#3f8f5a"/>
<text x="66" y="44" text-anchor="middle" font-size="22" font-weight="bold" fill="#1a1a1a">0</text>
<text x="66" y="68" text-anchor="middle" font-size="11" fill="#1a1a1a">Finished normally</text>
<text x="66" y="86" text-anchor="middle" font-size="10" fill="#555">(job done, or the</text>
<text x="66" y="100" text-anchor="middle" font-size="10" fill="#555">main process ended)</text>
<rect x="134" y="10" width="120" height="110" rx="8" fill="#fff4e0" stroke="#b9822f"/>
<text x="194" y="44" text-anchor="middle" font-size="22" font-weight="bold" fill="#1a1a1a">1</text>
<text x="194" y="68" text-anchor="middle" font-size="11" fill="#1a1a1a">App error</text>
<text x="194" y="86" text-anchor="middle" font-size="10" fill="#555">read the logs</text>
<rect x="262" y="10" width="120" height="110" rx="8" fill="#fff4e0" stroke="#b9822f"/>
<text x="322" y="44" text-anchor="middle" font-size="20" font-weight="bold" fill="#1a1a1a">125-127</text>
<text x="322" y="68" text-anchor="middle" font-size="11" fill="#1a1a1a">Could not run</text>
<text x="322" y="86" text-anchor="middle" font-size="10" fill="#555">125 docker error</text>
<text x="322" y="100" text-anchor="middle" font-size="10" fill="#555">126 not executable</text>
<text x="322" y="114" text-anchor="middle" font-size="10" fill="#555">127 not found</text>
<rect x="390" y="10" width="120" height="110" rx="8" fill="#fdecea" stroke="#d9534f"/>
<text x="450" y="44" text-anchor="middle" font-size="22" font-weight="bold" fill="#1a1a1a">137</text>
<text x="450" y="68" text-anchor="middle" font-size="11" fill="#1a1a1a">SIGKILL (128+9)</text>
<text x="450" y="86" text-anchor="middle" font-size="10" fill="#555">often out of memory,</text>
<text x="450" y="100" text-anchor="middle" font-size="10" fill="#555">or docker stop timed out</text>
<rect x="518" y="10" width="120" height="110" rx="8" fill="#fdecea" stroke="#d9534f"/>
<text x="578" y="44" text-anchor="middle" font-size="22" font-weight="bold" fill="#1a1a1a">139</text>
<text x="578" y="68" text-anchor="middle" font-size="11" fill="#1a1a1a">SIGSEGV (128+11)</text>
<text x="578" y="86" text-anchor="middle" font-size="10" fill="#555">crash in native code</text>
<text x="578" y="100" text-anchor="middle" font-size="10" fill="#555">or wrong architecture</text>
<rect x="646" y="10" width="128" height="110" rx="8" fill="#e8f0fe" stroke="#4a6fa5"/>
<text x="710" y="44" text-anchor="middle" font-size="22" font-weight="bold" fill="#1a1a1a">143</text>
<text x="710" y="68" text-anchor="middle" font-size="11" fill="#1a1a1a">SIGTERM (128+15)</text>
<text x="710" y="86" text-anchor="middle" font-size="10" fill="#555">asked to stop</text>
<text x="710" y="100" text-anchor="middle" font-size="10" fill="#555">(a normal shutdown)</text>
<text x="390" y="156" text-anchor="middle" font-size="12" fill="#1a1a1a">docker inspect --format '{{.State.ExitCode}} OOM={{.State.OOMKilled}}' NAME</text>
<text x="390" y="176" text-anchor="middle" font-size="11" fill="#555">137 with OOM=true means the kernel killed it for exceeding its memory limit.</text>
</svg>

- **Out of memory (OOM):** the cgroup limit from `--memory` killed the
  process. Raise the limit, or fix the leak. See
  [cgroups](docker-production-images.md#cgroups-how-much-the-process-is-allowed-to-use).
- **127 / 126:** the `CMD` or `ENTRYPOINT` names a program that is not
  in the image or not executable. Check the path and the file mode.
- **A container that exits 0 immediately** has nothing to keep running.
  A container lives as long as its main (PID 1) process.

## 3. "Why does docker stop take ten seconds, and why do I get zombie processes?"

**Answer:** Your app is not receiving the stop signal because it is not
PID 1, or PID 1 is not handling signals.

- **How stop works:** `docker stop` sends **SIGTERM**, waits 10 seconds,
  then sends **SIGKILL** (exit 137). A well-behaved app catches SIGTERM,
  finishes in-flight requests, and exits.
- **Shell form hides your app.** `CMD python app.py` runs as
  `/bin/sh -c "python app.py"`. The shell is PID 1 and may not pass the
  signal on. **Exec form** (`CMD ["python", "app.py"]`) makes your app
  PID 1 directly.
- **PID 1 duties:** on Linux, PID 1 must reap orphaned child processes
  (collect their exit status), or zombies pile up. Most apps do not do
  this.
- **Fix:** run a tiny init process with `docker run --init` (or
  `init: true` in Compose), or use `tini` in the image. The same
  SIGTERM handling matters for Kubernetes and ECS graceful shutdown.
- **Use `STOPSIGNAL`** in the Dockerfile if the app expects a different
  signal (nginx uses SIGQUIT for graceful stop).

## 4. "How do I look inside a container?"

**Answer:** Run commands in it, or attach a tool container to its
namespaces when the image has no shell.

```bash
docker exec -it NAME sh                       # shell in a running container
docker run --rm -it --entrypoint sh IMAGE     # shell in a fresh one (ignores CMD)
docker top NAME                               # its processes, as the host sees them
docker stats                                  # live CPU, memory, network, I/O
docker events --since 10m                     # what the daemon did: die, oom, health_status
docker diff NAME                              # files changed in the writable layer
docker cp NAME:/app/error.log .               # copy a file out
```

- **Minimal or distroless images have no shell.** Attach a debug
  container that shares the target's namespaces:

```bash
docker run --rm -it \
  --network container:NAME --pid container:NAME \
  nicolaka/netshoot
# now ss, curl, dig, tcpdump, ps all see the target's network and processes
```

- **Why it works:** namespaces are just kernel objects. A second
  container can join the first one's. See
  [Namespaces](docker-production-images.md#namespaces-what-the-process-is-allowed-to-see).
- **From the host:** `nsenter -t PID -n ip addr` runs a host tool inside a
  container's network namespace. Get the PID with
  `docker inspect --format '{{.State.Pid}}' NAME`.
- **Do not fix things inside a running container.** The change is lost
  at the next recreate. Find the cause, then fix the image or config.

## 5. "How do logs work, and how do they fill a disk?"

**Answer:** Docker captures whatever the main process writes to stdout
and stderr. By default it stores that as JSON files that grow forever.

- **Write logs to stdout/stderr**, not to a file inside the container.
  `docker logs` and every log driver depend on it. See
  [Structured Logging](../../distributed-systems/structured-logging.md).
- **Default driver `json-file` has no size limit.** A chatty container
  can fill the host disk. Set rotation in `daemon.json`:

```json
{
  "log-driver": "json-file",
  "log-opts": { "max-size": "10m", "max-file": "3" }
}
```

- **Other drivers:** `awslogs` (CloudWatch), `fluentd`, `syslog`, `local`
  (compact, rotated by default). ECS ships task logs with `awslogs`. See
  [CloudWatch](../../cloud/aws/storage/storage-and-observability.md#cloudwatch-metrics-alarms-logs).
- **`docker logs -f --since 5m NAME`** follows recent output only.

## 6. "The disk is full or Docker is slow. What is using space?"

**Answer:** Old images, stopped containers, build cache and logs. Look
before you delete.

```bash
docker system df              # space by images, containers, volumes, build cache
docker system df -v           # per-item detail
docker image prune            # dangling images only
docker builder prune          # build cache
docker container prune        # stopped containers
```

!!! danger "docker system prune and volumes"

    `docker system prune` removes stopped containers, unused networks and
    dangling images. Adding `--volumes` (or running `docker volume prune`)
    also deletes **unused volumes**, which includes a database volume
    whose container is currently stopped. Always read what it lists.

- **Where space hides:** `/var/lib/docker` (images, volumes, container
  layers) and container log files. A large writable layer usually means
  the app wrote data it should have put on a volume (`docker diff`).

## 7. "What are the most common failures and their fixes?"

| Symptom | Likely cause | Fix |
|---|---|---|
| `exec format error` | Image built for a different CPU architecture (arm64 vs amd64) | Multi-platform build. See [Images, Layers & BuildKit §6](images-layers-and-buildkit.md#6-how-do-you-build-for-several-cpu-architectures-and-speed-builds-up-in-ci) |
| `port is already allocated` | Another process or container uses that host port | Change the host side of `-p`, or stop the other one |
| `permission denied` on a mounted folder | Container user's UID does not match the owner of the host folder | Match `--user` to the owner, or fix ownership. See [Non-Root Users](docker-production-images.md#non-root-users) |
| `no space left on device` | Images, cache, logs or a full volume | §6; set log rotation |
| `Cannot connect to the Docker daemon` | Daemon not running, or no permission on the socket | Start the service, check `docker` group (which is root-equivalent) |
| Container restarts forever | App crashes at start, with `restart: always` hiding it | `docker logs`, then `docker inspect` the exit code |
| Name does not resolve | Containers on different networks, or the default bridge | See [Docker Networking §4](docker-networking.md#4-how-do-containers-find-each-other-by-name) |
| Works on my machine, not in CI | Different base image tag, architecture, or cached layers | Pin digests, use `--no-cache` once, compare `docker history` |

## 8. Interview Questions You're Likely to Get Asked

**Diagnosis**

- "A container exits with code 137. What happened?" — expects SIGKILL,
  often an out-of-memory kill; confirm with `OOMKilled` (§2).
- "How do you debug a container that has no shell?" — expects a debug
  container sharing its namespaces, or `nsenter` (§4).
- "Container is running but the service is unreachable." — expects the
  triage steps, usually the app bound to `127.0.0.1` (§1).

**Behavior**

- "Why does `docker stop` take ten seconds?" — expects shell-form `CMD`
  hiding the app from SIGTERM; use exec form and an init (§3).
- "How can logs fill a server's disk?" — expects the default `json-file`
  driver has no rotation (§5).

**Operations**

- "What does `docker system prune --volumes` risk?" — expects deleting
  unused volumes, including a stopped database's data (§6).

## Code Samples

No dedicated code samples for this page. The commands above can be run
as written against any local container. A quick way to practice: start
`docker run -d --name t --memory=20m python:3.13-slim python -c "x=bytearray(10**9)"`
and diagnose why it dies (exit 137, `OOMKilled=true`).
