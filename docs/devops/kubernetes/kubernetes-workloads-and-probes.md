---
title: "Kubernetes Workloads: Pods, Deployments, StatefulSets, Jobs & Probes"
---

# Kubernetes Workloads: Pods, Deployments, StatefulSets, Jobs & Probes

The objects that actually run your code, how updates roll out, and how
Kubernetes decides a Pod is healthy and ready for traffic. Builds on
[Kubernetes Architecture](kubernetes-architecture.md). The container
side of health checks and shutdown is in
[Production Container Images](../docker/docker-production-images.md#health-endpoints)
and [Troubleshooting Docker Containers §3](../docker/troubleshooting-and-debugging-containers.md#3-why-does-docker-stop-take-ten-seconds-and-why-do-i-get-zombie-processes).

## 1. "What is a Pod, and why is it not just a container?"

**Answer:** A Pod is a group of containers that run together on one
node and share a network address and storage.

- **Shared network:** all containers in a Pod have one IP address and can
  reach each other on `localhost`. That is why two containers in one Pod
  cannot use the same port.
- **Shared volumes:** containers can mount the same volume to exchange
  files.
- **Why groups exist:** some processes must be tightly paired, for
  example an app and a log shipper, or an app and a proxy sidecar.
- **Most Pods have one main container.** Extra containers are helpers.
- **Pods are disposable.** A Pod is never "repaired". It is replaced by
  a new Pod with a new name and a new IP. Never depend on a Pod's IP or
  name (except in StatefulSets).
- **Do not create bare Pods in production.** Nothing recreates them if
  the node dies. Use a controller (next sections).
- **The pause container:** a tiny hidden container that holds the Pod's
  network namespace so the others can share it. See
  [Namespaces](../docker/docker-production-images.md#namespaces-what-the-process-is-allowed-to-see).

## 2. "Which workload object do I use?"

**Answer:** Pick by how the workload behaves.

| Object | Use for | Key behavior |
|---|---|---|
| **Deployment** | Stateless apps (web, APIs) | Interchangeable Pods, rolling updates, rollback |
| **StatefulSet** | Databases, brokers, clustered apps | Stable names and storage per Pod, ordered start and stop |
| **DaemonSet** | Node agents (log collectors, monitoring, CNI) | Exactly one Pod on every node (or a chosen set) |
| **Job** | Run to completion (migration, batch) | Retries until it succeeds, then stops |
| **CronJob** | Scheduled jobs | Creates a Job on a schedule |
| **ReplicaSet** | (Rarely used directly) | Keeps N identical Pods. A Deployment manages these for you |

## 3. "How does a Deployment roll out an update without downtime?"

<svg viewBox="0 0 860 430" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Live view of a Deployment rolling update: new Pods start and become Ready before old Pods are removed" style="width:100%;max-width:860px;height:auto;display:block;margin:0 auto;font-family:sans-serif">
<rect x="40" y="90" width="170" height="90" rx="8" fill="#ffffff" stroke="#bbb" stroke-dasharray="5,3"/>
<rect x="245" y="90" width="170" height="90" rx="8" fill="#ffffff" stroke="#bbb" stroke-dasharray="5,3"/>
<rect x="450" y="90" width="170" height="90" rx="8" fill="#ffffff" stroke="#bbb" stroke-dasharray="5,3"/>
<rect x="655" y="90" width="170" height="90" rx="8" fill="#ffffff" stroke="#bbb" stroke-dasharray="5,3"/>
<text x="430" y="24" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Deployment: 3 replicas, update image v1 to v2 (maxSurge 1, maxUnavailable 0)</text>
<text x="125" y="78" text-anchor="middle" font-size="11" fill="#888">slot 1</text>
<text x="330" y="78" text-anchor="middle" font-size="11" fill="#888">slot 2</text>
<text x="535" y="78" text-anchor="middle" font-size="11" fill="#888">slot 3</text>
<text x="740" y="78" text-anchor="middle" font-size="11" fill="#888">slot 4</text>
<text x="110" y="222" text-anchor="start" font-size="12" font-weight="bold" fill="#1a1a1a">ReplicaSet v1 replicas:</text>
<text x="470" y="222" text-anchor="start" font-size="12" font-weight="bold" fill="#1a1a1a">ReplicaSet v2 replicas:</text>
<text x="110" y="262" text-anchor="start" font-size="12" font-weight="bold" fill="#1a1a1a">Service sends traffic to:</text>
<text x="430" y="292" text-anchor="middle" font-size="11" fill="#555">Only Ready Pods receive traffic. A new Pod joins the Service after its readiness probe passes</text>
<text x="430" y="345" text-anchor="middle" font-size="12" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.0015;0.0025;0.0059;0.0069;1" dur="202s" repeatCount="indefinite"/>Start: 3 Pods run v1</text>
<text x="430" y="345" text-anchor="middle" font-size="12" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.0074;0.0084;0.0163;0.0173;1" dur="202s" repeatCount="indefinite"/>1. The Deployment starts one extra Pod running v2 (maxSurge 1). It is not Ready yet, so it gets no traffic</text>
<text x="430" y="345" text-anchor="middle" font-size="12" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.0173;0.0183;0.0188;0.0198;1" dur="202s" repeatCount="indefinite"/>2. The readiness probe passes. The v2 Pod joins the Service</text>
<text x="430" y="345" text-anchor="middle" font-size="12" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.0198;0.0208;0.0287;0.0297;1" dur="202s" repeatCount="indefinite"/>3. Now one old Pod can go. It is removed from the Service, then given time to shut down</text>
<text x="430" y="345" text-anchor="middle" font-size="12" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.0297;0.0307;0.0411;0.0421;1" dur="202s" repeatCount="indefinite"/>4. The cycle repeats: start a v2 Pod, wait until Ready</text>
<text x="430" y="345" text-anchor="middle" font-size="12" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.0421;0.0431;0.0634;0.0644;1" dur="202s" repeatCount="indefinite"/>5. Replace the next old Pod, again with no drop in capacity</text>
<text x="430" y="345" text-anchor="middle" font-size="12" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.0644;0.0653;0.9965;0.9975;1" dur="202s" repeatCount="indefinite"/>Done: 3 Pods on v2. If a new Pod never became Ready, the rollout would stop and old Pods would keep serving</text>
<rect x="40" y="90" width="170" height="90" rx="8" fill="#dbe7ff" stroke="#4a6fa5" stroke-width="2" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0015;0.0183;0.0198;1" dur="202s" repeatCount="indefinite"/></rect>
<text x="125" y="142" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0007;0.0191;0.0198;1" dur="202s" repeatCount="indefinite"/>Pod v1 | Ready</text>
<rect x="40" y="90" width="170" height="90" rx="8" fill="#fbd6d3" stroke="#d9534f" stroke-width="2" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.0198;0.0213;0.0257;0.0272;1" dur="202s" repeatCount="indefinite"/></rect>
<text x="125" y="142" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.0198;0.0205;0.0265;0.0272;1" dur="202s" repeatCount="indefinite"/>Pod v1 | Terminating</text>
<rect x="40" y="90" width="170" height="90" rx="8" fill="#fde8c8" stroke="#e08a1e" stroke-width="2" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.0297;0.0312;0.0381;0.0396;1" dur="202s" repeatCount="indefinite"/></rect>
<text x="125" y="142" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.0297;0.0304;0.0389;0.0396;1" dur="202s" repeatCount="indefinite"/>Pod v2 | Starting</text>
<rect x="40" y="90" width="170" height="90" rx="8" fill="#d6f1e1" stroke="#3f8f5a" stroke-width="2" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.0396;0.0411;0.996;0.9975;1" dur="202s" repeatCount="indefinite"/></rect>
<text x="125" y="142" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.0396;0.0403;0.9968;0.9975;1" dur="202s" repeatCount="indefinite"/>Pod v2 | Ready</text>
<rect x="245" y="90" width="170" height="90" rx="8" fill="#dbe7ff" stroke="#4a6fa5" stroke-width="2" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0015;0.0406;0.0421;1" dur="202s" repeatCount="indefinite"/></rect>
<text x="330" y="142" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0007;0.0413;0.0421;1" dur="202s" repeatCount="indefinite"/>Pod v1 | Ready</text>
<rect x="245" y="90" width="170" height="90" rx="8" fill="#fbd6d3" stroke="#d9534f" stroke-width="2" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.0421;0.0436;0.048;0.0495;1" dur="202s" repeatCount="indefinite"/></rect>
<text x="330" y="142" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.0421;0.0428;0.0488;0.0495;1" dur="202s" repeatCount="indefinite"/>Pod v1 | Terminating</text>
<rect x="245" y="90" width="170" height="90" rx="8" fill="#fde8c8" stroke="#e08a1e" stroke-width="2" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.052;0.0535;0.0604;0.0619;1" dur="202s" repeatCount="indefinite"/></rect>
<text x="330" y="142" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.052;0.0527;0.0611;0.0619;1" dur="202s" repeatCount="indefinite"/>Pod v2 | Starting</text>
<rect x="245" y="90" width="170" height="90" rx="8" fill="#d6f1e1" stroke="#3f8f5a" stroke-width="2" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.0619;0.0634;0.996;0.9975;1" dur="202s" repeatCount="indefinite"/></rect>
<text x="330" y="142" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.0619;0.0626;0.9968;0.9975;1" dur="202s" repeatCount="indefinite"/>Pod v2 | Ready</text>
<rect x="450" y="90" width="170" height="90" rx="8" fill="#dbe7ff" stroke="#4a6fa5" stroke-width="2" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0015;0.0629;0.0644;1" dur="202s" repeatCount="indefinite"/></rect>
<text x="535" y="142" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0007;0.0636;0.0644;1" dur="202s" repeatCount="indefinite"/>Pod v1 | Ready</text>
<rect x="450" y="90" width="170" height="90" rx="8" fill="#fbd6d3" stroke="#d9534f" stroke-width="2" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.0644;0.0658;0.0703;0.0718;1" dur="202s" repeatCount="indefinite"/></rect>
<text x="535" y="142" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.0644;0.0651;0.071;0.0718;1" dur="202s" repeatCount="indefinite"/>Pod v1 | Terminating</text>
<rect x="655" y="90" width="170" height="90" rx="8" fill="#fde8c8" stroke="#e08a1e" stroke-width="2" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.0074;0.0089;0.0158;0.0173;1" dur="202s" repeatCount="indefinite"/></rect>
<text x="740" y="142" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.0074;0.0082;0.0166;0.0173;1" dur="202s" repeatCount="indefinite"/>Pod v2 | Starting</text>
<rect x="655" y="90" width="170" height="90" rx="8" fill="#d6f1e1" stroke="#3f8f5a" stroke-width="2" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.0173;0.0188;0.996;0.9975;1" dur="202s" repeatCount="indefinite"/></rect>
<text x="740" y="142" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.0173;0.0181;0.9968;0.9975;1" dur="202s" repeatCount="indefinite"/>Pod v2 | Ready</text>
<text x="300" y="222" text-anchor="middle" font-size="14" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0007;0.0191;0.0198;1" dur="202s" repeatCount="indefinite"/>3</text>
<text x="300" y="222" text-anchor="middle" font-size="14" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.0198;0.0205;0.0413;0.0421;1" dur="202s" repeatCount="indefinite"/>2</text>
<text x="300" y="222" text-anchor="middle" font-size="14" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.0421;0.0428;0.0636;0.0644;1" dur="202s" repeatCount="indefinite"/>1</text>
<text x="300" y="222" text-anchor="middle" font-size="14" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.0644;0.0651;0.9968;0.9975;1" dur="202s" repeatCount="indefinite"/>0</text>
<text x="660" y="222" text-anchor="middle" font-size="14" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0007;0.0067;0.0074;1" dur="202s" repeatCount="indefinite"/>0</text>
<text x="660" y="222" text-anchor="middle" font-size="14" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.0074;0.0082;0.029;0.0297;1" dur="202s" repeatCount="indefinite"/>1</text>
<text x="660" y="222" text-anchor="middle" font-size="14" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.0297;0.0304;0.0512;0.052;1" dur="202s" repeatCount="indefinite"/>2</text>
<text x="660" y="222" text-anchor="middle" font-size="14" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.052;0.0527;0.9968;0.9975;1" dur="202s" repeatCount="indefinite"/>3</text>
<text x="430" y="262" text-anchor="middle" font-size="14" font-weight="bold" fill="#2f4f9d" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0007;0.0166;0.0173;1" dur="202s" repeatCount="indefinite"/>v1  v1  v1</text>
<text x="430" y="262" text-anchor="middle" font-size="14" font-weight="bold" fill="#2f4f9d" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.0173;0.0181;0.0191;0.0198;1" dur="202s" repeatCount="indefinite"/>v1  v1  v1  v2</text>
<text x="430" y="262" text-anchor="middle" font-size="14" font-weight="bold" fill="#2f4f9d" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.0198;0.0205;0.0389;0.0396;1" dur="202s" repeatCount="indefinite"/>v1  v1  v2</text>
<text x="430" y="262" text-anchor="middle" font-size="14" font-weight="bold" fill="#2f4f9d" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.0396;0.0403;0.0413;0.0421;1" dur="202s" repeatCount="indefinite"/>v1  v1  v2  v2</text>
<text x="430" y="262" text-anchor="middle" font-size="14" font-weight="bold" fill="#2f4f9d" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.0421;0.0428;0.0611;0.0619;1" dur="202s" repeatCount="indefinite"/>v1  v2  v2</text>
<text x="430" y="262" text-anchor="middle" font-size="14" font-weight="bold" fill="#2f4f9d" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.0619;0.0626;0.0636;0.0644;1" dur="202s" repeatCount="indefinite"/>v1  v2  v2  v2</text>
<text x="430" y="262" text-anchor="middle" font-size="14" font-weight="bold" fill="#2f4f9d" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.0644;0.0651;0.9968;0.9975;1" dur="202s" repeatCount="indefinite"/>v2  v2  v2</text>
</svg>

**Answer:** It starts new Pods, waits until they are Ready, then removes
old ones, one step at a time.

- **ReplicaSets:** each Deployment version gets its own ReplicaSet. An
  update scales the new one up and the old one down. The old ReplicaSet
  is kept (empty) so you can roll back.
- **Two dials control the pace:**
    - **`maxSurge`:** how many extra Pods are allowed above the desired
      count during the update (default 25%).
    - **`maxUnavailable`:** how many Pods may be missing (default 25%).
- **Readiness gates the whole thing.** A new Pod only counts once its
  readiness probe passes. If it never does, the rollout stalls and the
  old Pods keep serving. This is the safety net.
- **A bad release stops safely.** Check with `kubectl rollout status`.
  Undo with `kubectl rollout undo deployment/orders`.

```yaml
spec:
  replicas: 3
  revisionHistoryLimit: 5          # old ReplicaSets kept for rollback
  strategy:
    type: RollingUpdate            # the alternative, Recreate, stops all old Pods first
    rollingUpdate: { maxSurge: 1, maxUnavailable: 0 }   # never lose capacity
  minReadySeconds: 10              # a new Pod must stay Ready 10s to count
```

- **Changing the Pod template triggers a rollout.** Changing only
  `replicas` does not.
- **Tags:** deploy an immutable tag. If you reuse `:latest`, Kubernetes
  sees no change in the YAML and does nothing. See
  [Tagging by Commit](../docker/docker-production-images.md#tagging-by-commit).
- **Progressive delivery** (canary, blue-green) builds on this. See
  [CI/CD & Progressive Delivery](../ci-cd/cicd-and-progressive-delivery.md).

## 4. "How is a StatefulSet different from a Deployment?"

**Answer:** Its Pods are *not* interchangeable. Each has a stable
identity.

- **Stable names:** `db-0`, `db-1`, `db-2`. A replaced Pod comes back as
  the same name, not a random one.
- **Stable storage:** `volumeClaimTemplates` give each Pod its own
  PersistentVolumeClaim. Pod `db-1` always reattaches to *its* disk. See
  [Config & Storage](kubernetes-config-and-storage.md).
- **Stable network identity:** with a **headless Service** (`clusterIP:
  None`), each Pod gets its own DNS name such as
  `db-0.db.shop.svc.cluster.local`.
- **Ordered operations:** start `0, 1, 2` and stop in reverse (by
  default), so a primary can start before replicas.
- **Deleting a StatefulSet does not delete its disks.** This protects
  data, and also leaves cost behind.
- **Running a database in Kubernetes** needs more than a StatefulSet:
  backups, failover and upgrades. Use a mature operator, or a managed
  database such as RDS. See [RDS Operations](../../cloud/aws/databases/databases-rds-operations.md).

## 5. "What are liveness, readiness and startup probes?"

**Answer:** Three different questions, each with a different reaction.

| Probe | Question | When it fails |
|---|---|---|
| **Startup** | Has the app finished starting? | Other probes wait. If it never passes, the container is restarted |
| **Liveness** | Is the app stuck beyond recovery? | The kubelet **restarts** the container |
| **Readiness** | Can the app take traffic right now? | The Pod is **removed from the Service** (no restart) |

```yaml
containers:
  - name: api
    image: registry.example.com/orders:1.4.2
    startupProbe:                   # allows up to 30 x 5s = 150s to start
      httpGet: { path: /healthz, port: 8000 }
      periodSeconds: 5
      failureThreshold: 30
    readinessProbe:                 # checks dependencies: is it safe to send traffic?
      httpGet: { path: /ready, port: 8000 }
      periodSeconds: 5
      failureThreshold: 3
    livenessProbe:                  # checks only the process itself
      httpGet: { path: /healthz, port: 8000 }
      periodSeconds: 10
      failureThreshold: 3
```

- **Probe types:** `httpGet`, `tcpSocket`, `exec` (run a command), and
  `grpc`.
- **Mistakes that cause outages:**
    - **Liveness checks the database.** The database blips, every Pod
      restarts at once, and a small problem becomes a full outage. Keep
      liveness about the process only.
    - **No startup probe on a slow app,** so liveness kills it before it
      finishes starting, in a loop.
    - **Aggressive timeouts** (1 second, 1 failure) cause restarts under
      brief load.
    - **No readiness probe:** traffic arrives before the app is ready.
- **Readiness is also how rolling updates stay safe** (§3).

## 6. "What happens when a Pod is deleted or replaced?"

**Answer:** The Pod gets a polite warning and time to finish, then is
killed.

1. The Pod is marked `Terminating` and removed from Service endpoints.
2. The kubelet runs the `preStop` hook (if any).
3. The kubelet sends **SIGTERM** to the main process.
4. It waits up to `terminationGracePeriodSeconds` (default 30).
5. If still running, it sends **SIGKILL**.

- **The race:** steps 1 and 3 happen at about the same time, but removing
  the Pod from every node's routing rules takes a moment. Some requests
  can still arrive after SIGTERM. A short `preStop` sleep (for example 5
  seconds) gives the network time to catch up.
- **Your app must handle SIGTERM:** stop accepting new work, finish
  in-flight requests, exit. This depends on being PID 1 and using exec
  form. See the Docker page linked at the top.
- **PodDisruptionBudgets** limit how many Pods may be down during
  voluntary events such as node drains. See
  [Scheduling & Autoscaling §3](kubernetes-scheduling-and-autoscaling.md#4-how-do-i-keep-an-app-up-during-maintenance).

```yaml
lifecycle:
  preStop:
    exec: { command: ["sleep", "5"] }
terminationGracePeriodSeconds: 45
```

## 7. "What are init containers and sidecars?"

**Answer:** Helper containers with different timing.

- **Init containers** run one after another *before* the main containers
  start, and must finish successfully. Use them to wait for a
  dependency, run a migration, or fetch files.
- **Sidecar containers** run *alongside* the main container for its whole
  life: a log shipper, a proxy, a credentials refresher. Recent
  Kubernetes supports native sidecars (an init container with
  `restartPolicy: Always`), which start before and stop after the main
  container, fixing old ordering problems.
- **Ambient alternatives:** some service meshes now avoid per-Pod
  sidecars altogether, to save resources.

## 8. "How do Jobs and CronJobs behave?"

**Answer:** They run work to completion, and they retry.

- **`backoffLimit`:** how many failures are tolerated before the Job is
  marked Failed.
- **`restartPolicy`:** must be `Never` or `OnFailure` for Jobs.
- **`ttlSecondsAfterFinished`:** clean up finished Jobs automatically.
- **CronJob `concurrencyPolicy`:** `Allow`, `Forbid` (skip if the last
  is still running) or `Replace`. Choose deliberately.
- **Make jobs idempotent:** a retry or a duplicate run must be safe.

## 9. Interview Questions You're Likely to Get Asked

**Basics**

- "Why does Kubernetes use Pods instead of containers?" — expects shared
  network and storage for tightly coupled containers (§1).
- "Deployment vs StatefulSet?" — expects stable identity and per-Pod
  storage for StatefulSets (§4).

**Updates and health**

- "How does a rolling update avoid downtime?" — expects `maxSurge`,
  `maxUnavailable` and readiness gating (§3).
- "Liveness vs readiness?" — expects restart vs remove from Service (§5).
- "A rollout is stuck. Why, and what is the safe outcome?" — expects new
  Pods never become Ready; old Pods keep serving (§3).

**Shutdown**

- "Users see errors during deploys. Why?" — expects the SIGTERM and
  endpoint-removal race; add `preStop` and handle SIGTERM (§6).

## Code Samples

No dedicated code samples for this page. Useful commands:

```bash
kubectl rollout status deployment/orders
kubectl rollout history deployment/orders
kubectl rollout undo deployment/orders
kubectl set image deployment/orders api=registry.example.com/orders:1.4.3
kubectl describe pod POD     # shows probe failures under Events
```
