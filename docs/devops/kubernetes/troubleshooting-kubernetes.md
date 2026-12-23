---
title: "Troubleshooting Kubernetes: Pod States, Events, Debugging & Upgrades"
---

# Troubleshooting Kubernetes: Pod States, Events, Debugging & Upgrades

A repeatable method for finding out why a Pod will not start, keeps
restarting, or cannot be reached. Uses the architecture from
[Kubernetes Architecture](kubernetes-architecture.md): find the *step*
that stalled, then look at the component that owns it. For the same
failures on ECS and EKS side by side, see
[The Same Failure on Both Platforms](../../cloud/aws/containers-and-serverless/container-orchestration-ecs-eks.md#the-same-failure-on-both-platforms).
Container-level debugging is in
[Troubleshooting Docker Containers](../docker/troubleshooting-and-debugging-containers.md).

## 1. "Where does a Pod get stuck, and what does each state mean?"

<svg viewBox="0 0 900 400" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Live view of a Pod's life from Pending to Ready, with where it commonly gets stuck and a crashing container ending in CrashLoopBackOff" style="width:100%;max-width:900px;height:auto;display:block;margin:0 auto;font-family:sans-serif">
<path d="M170 102 L190 102" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M350 102 L370 102" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M530 102 L550 102" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M710 102 L730 102" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M630 134 L630 240" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<rect x="10" y="70" width="160" height="64" rx="8" fill="#e8f0fe" stroke="#4a6fa5"/>
<text x="90" y="97.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Pending</text>
<text x="90" y="114.5" text-anchor="middle" font-size="11" fill="#1a1a1a">no node chosen yet</text>
<rect x="190" y="70" width="160" height="64" rx="8" fill="#e8f0fe" stroke="#4a6fa5"/>
<text x="270" y="97.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Scheduled</text>
<text x="270" y="114.5" text-anchor="middle" font-size="11" fill="#1a1a1a">node assigned</text>
<rect x="370" y="70" width="160" height="64" rx="8" fill="#e8f0fe" stroke="#4a6fa5"/>
<text x="450" y="97.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">ContainerCreating</text>
<text x="450" y="114.5" text-anchor="middle" font-size="11" fill="#1a1a1a">image, volumes, network</text>
<rect x="550" y="70" width="160" height="64" rx="8" fill="#e8f0fe" stroke="#4a6fa5"/>
<text x="630" y="97.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Running</text>
<text x="630" y="114.5" text-anchor="middle" font-size="11" fill="#1a1a1a">process started</text>
<rect x="730" y="70" width="160" height="64" rx="8" fill="#d6f1e1" stroke="#3f8f5a"/>
<text x="810" y="97.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Ready</text>
<text x="810" y="114.5" text-anchor="middle" font-size="11" fill="#1a1a1a">gets traffic</text>
<rect x="550" y="240" width="160" height="64" rx="8" fill="#fdecea" stroke="#d9534f"/>
<text x="630" y="267.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">CrashLoopBackOff</text>
<text x="630" y="284.5" text-anchor="middle" font-size="11" fill="#1a1a1a">waits 10s, 20s, 40s...</text>
<text x="90" y="168" text-anchor="middle" font-size="11" fill="#a02622">stuck here: no CPU or</text>
<text x="90" y="182" text-anchor="middle" font-size="11" fill="#a02622">memory fits, taints,</text>
<text x="90" y="196" text-anchor="middle" font-size="11" fill="#a02622">unbound volume claim</text>
<text x="450" y="168" text-anchor="middle" font-size="11" fill="#a02622">stuck here: ImagePullBackOff,</text>
<text x="450" y="182" text-anchor="middle" font-size="11" fill="#a02622">volume will not mount,</text>
<text x="450" y="196" text-anchor="middle" font-size="11" fill="#a02622">network setup fails</text>
<text x="810" y="168" text-anchor="middle" font-size="11" fill="#a02622">stuck here: readiness</text>
<text x="810" y="182" text-anchor="middle" font-size="11" fill="#a02622">probe keeps failing</text>
<rect x="7" y="67" width="166" height="70" rx="10" fill="none" stroke="#f5a623" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.0067;0.0201;0.0671;0.0805;1" dur="14.9s" repeatCount="indefinite"/></rect>
<rect x="187" y="67" width="166" height="70" rx="10" fill="none" stroke="#f5a623" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.0778;0.0912;0.1382;0.1516;1" dur="14.9s" repeatCount="indefinite"/></rect>
<rect x="367" y="67" width="166" height="70" rx="10" fill="none" stroke="#f5a623" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.1555;0.169;0.2159;0.2294;1" dur="14.9s" repeatCount="indefinite"/></rect>
<rect x="547" y="67" width="166" height="70" rx="10" fill="none" stroke="#f5a623" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0;1;1;0;0" keyTimes="0;0.2333;0.2467;0.2937;0.3071;0.5713;0.5847;0.6317;0.6451;1" dur="14.9s" repeatCount="indefinite"/></rect>
<rect x="727" y="67" width="166" height="70" rx="10" fill="none" stroke="#f5a623" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.3111;0.3245;0.3715;0.3849;1" dur="14.9s" repeatCount="indefinite"/></rect>
<rect x="547" y="237" width="166" height="70" rx="10" fill="none" stroke="#f5a623" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.6451;0.6585;0.7055;0.7189;1" dur="14.9s" repeatCount="indefinite"/></rect>
<text x="450" y="360" text-anchor="middle" font-size="12" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.0201;0.0336;0.0845;0.0979;1" dur="14.9s" repeatCount="indefinite"/>1. Pending: the Pod exists but no node has been chosen. Then the scheduler binds it</text>
<text x="450" y="360" text-anchor="middle" font-size="12" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.0979;0.1113;0.1623;0.1757;1" dur="14.9s" repeatCount="indefinite"/>2. The kubelet pulls the image, attaches volumes and sets up the network</text>
<text x="450" y="360" text-anchor="middle" font-size="12" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.1757;0.1891;0.24;0.2535;1" dur="14.9s" repeatCount="indefinite"/>3. Running: the container's main process has started. That does not mean it is ready</text>
<text x="450" y="360" text-anchor="middle" font-size="12" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.2535;0.2669;0.4118;0.4252;1" dur="14.9s" repeatCount="indefinite"/>4. Ready: the readiness probe passes and the Pod is added to the Service endpoints</text>
<text x="450" y="360" text-anchor="middle" font-size="12" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.484;0.4975;0.8196;0.833;1" dur="14.9s" repeatCount="indefinite"/>A container that keeps exiting is restarted with growing delays (up to 5 minutes). Read kubectl logs --previous</text>
<g opacity="0"><animateMotion dur="14.9s" repeatCount="indefinite" calcMode="linear" keyPoints="0;0;1;1" keyTimes="0;0.0201;0.0912;1" path="M90 102 L270 102"/><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.0201;0.0302;0.0811;0.0912;1" dur="14.9s" repeatCount="indefinite"/><circle r="7" fill="#e08a1e" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke">scheduler binds</text></g>
<g opacity="0"><animateMotion dur="14.9s" repeatCount="indefinite" calcMode="linear" keyPoints="0;0;1;1" keyTimes="0;0.0979;0.169;1" path="M270 102 L450 102"/><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.0979;0.108;0.1589;0.169;1" dur="14.9s" repeatCount="indefinite"/><circle r="7" fill="#e08a1e" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke">kubelet starts</text></g>
<g opacity="0"><animateMotion dur="14.9s" repeatCount="indefinite" calcMode="linear" keyPoints="0;0;1;1" keyTimes="0;0.1757;0.2467;1" path="M450 102 L630 102"/><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.1757;0.1857;0.2367;0.2467;1" dur="14.9s" repeatCount="indefinite"/><circle r="7" fill="#e08a1e" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke">container starts</text></g>
<g opacity="0"><animateMotion dur="14.9s" repeatCount="indefinite" calcMode="linear" keyPoints="0;0;1;1" keyTimes="0;0.2535;0.3245;1" path="M630 102 L810 102"/><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.2535;0.2635;0.3144;0.3245;1" dur="14.9s" repeatCount="indefinite"/><circle r="7" fill="#2e9b5f" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke">probe passes</text></g>
<g opacity="0"><animateMotion dur="14.9s" repeatCount="indefinite" calcMode="linear" keyPoints="0;0;1;1" keyTimes="0;0.4453;0.5847;1" path="M90 102 L630 102"/><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.4453;0.4554;0.5746;0.5847;1" dur="14.9s" repeatCount="indefinite"/><circle r="7" fill="#e08a1e" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke">another Pod</text></g>
<g opacity="0"><animateMotion dur="14.9s" repeatCount="indefinite" calcMode="linear" keyPoints="0;0;1;1" keyTimes="0;0.5914;0.6585;1" path="M630 102 L630 272"/><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.5914;0.6015;0.6485;0.6585;1" dur="14.9s" repeatCount="indefinite"/><circle r="7" fill="#d9534f" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke">exit code 1</text></g>
</svg>

**Answer:** A Pod moves through stages, and each stage has its own
failures.

- **Pending, no node:** the scheduler cannot place it (requests too
  large, taints, no volume in the zone). Look at Events.
- **ContainerCreating:** a node was chosen, but the kubelet is still
  pulling the image, attaching volumes, or setting up the network.
- **Running:** the main process started. This says nothing about whether
  it works.
- **Ready:** the readiness probe passes, so the Pod receives traffic.
- **CrashLoopBackOff:** the container keeps exiting. Kubernetes restarts
  it with a growing delay (10s, 20s, 40s... up to 5 minutes).

## 2. "What do I run first?"

**Answer:** Four commands, in this order. Most problems show up by the
second or third.

```bash
kubectl get pods -n shop -o wide          # state, restarts, which node
kubectl describe pod POD -n shop          # read the EVENTS section at the bottom first
kubectl logs POD -n shop --previous       # logs of the crashed run (drop --previous if still running)
kubectl get events -n shop --sort-by=.lastTimestamp
```

- **`describe` Events are the single best clue.** They name the failing
  component: scheduler, kubelet, image pull, probe, volume.
- **`--previous`** is essential for CrashLoopBackOff. The current
  container has just started and has no useful logs yet.
- **Multi-container Pods:** add `-c CONTAINER`.
- **Exit code and reason:** `kubectl get pod POD -o
  jsonpath='{.status.containerStatuses[0].lastState}'`. Exit `137` with
  reason `OOMKilled` means the memory limit was hit.

## 3. "What does each failure state usually mean?"

| State | Likely cause | First check and fix |
|---|---|---|
| **Pending** | No node fits: requests too big, taints, node selector, PVC unbound | `describe pod` Events: "0/N nodes available: ..." Reduce requests, add a node, fix the selector or storage |
| **ImagePullBackOff / ErrImagePull** | Wrong image name or tag, private registry without credentials, no route to the registry | Check the image string, `imagePullSecrets`, node IAM for ECR, NAT or VPC endpoint |
| **CrashLoopBackOff** | The app exits on start: bad config, missing env var, failed dependency, bad command | `logs --previous`, then check config and probes |
| **OOMKilled** | Memory use above the limit | Raise the limit, or fix a leak. `kubectl top pod` |
| **CreateContainerConfigError** | A referenced ConfigMap or Secret does not exist, or a key is missing | `describe pod`, create the missing object |
| **ContainerCreating (long)** | Volume attach or mount failure, CNI problem, slow image pull | Events: volume or network errors. See [Config & Storage §5](kubernetes-config-and-storage.md#5-a-pod-is-stuck-because-of-its-volume-what-are-the-usual-causes) |
| **Running but not Ready** | Readiness probe failing | Hit the probe path yourself. Check dependencies and thresholds |
| **Evicted** | The node ran low on memory or disk | `describe node`, set requests and limits properly |
| **Terminating (stuck)** | A finalizer waits for a controller, or the node is gone | Check finalizers, node status. Last resort: force delete |
| **Init:Error / Init:CrashLoopBackOff** | An init container failed | `logs POD -c INIT_CONTAINER` |

- **Probes cause a lot of restarts.** If restarts coincide with load, the
  liveness probe is probably too strict. See
  [Probes](kubernetes-workloads-and-probes.md#5-what-are-liveness-readiness-and-startup-probes).
- **Admission rejections** appear when you apply, not as Pod states.
  Read the error from `kubectl apply`. See
  [Security](kubernetes-security-rbac-and-policies.md).

## 4. "The Pod is Running but the app is unreachable. What now?"

**Answer:** Check each hop: Pod, Service, DNS, policy, ingress.

- Follow the six steps in
  [Networking §6](kubernetes-services-ingress-and-dns.md#6-a-service-is-not-reachable-how-do-i-debug-it).
- **Quick tests from inside the cluster:**

```bash
kubectl run net-debug --rm -it --image=nicolaka/netshoot -n shop -- sh
#   curl -v http://orders/healthz          (the Service name)
#   curl -v http://POD_IP:8000/healthz     (the Pod directly)
#   nslookup orders
```

- **`kubectl port-forward`** gives you a direct tunnel from your laptop
  to a Pod or Service, which separates "the app is broken" from "the
  routing is broken": `kubectl port-forward svc/orders 8080:80`.

## 5. "How do I debug a Pod that has no shell?"

**Answer:** Attach a temporary debug container, without changing the
Pod.

```bash
# Ephemeral container that shares the target's processes and network
kubectl debug -it POD -n shop --image=nicolaka/netshoot --target=api

# A throwaway copy of the Pod, with a shell and a different image
kubectl debug POD -n shop -it --copy-to=POD-debug --container=api -- sh

# A shell on the NODE (to inspect the kubelet, disk, container runtime)
kubectl debug node/NODE -it --image=busybox
```

- **Why it works:** containers in a Pod can share namespaces, so the
  debug container sees the same processes and network. See
  [Namespaces](../docker/docker-production-images.md#namespaces-what-the-process-is-allowed-to-see).
- **Minimal and distroless images** have no shell, so this is the normal
  way to debug them.
- **Do not fix problems by editing a running Pod.** Change the
  Deployment, so the fix survives the next restart.

## 6. "A node is NotReady. What do I check?"

**Answer:** Node problems come from the kubelet, resources, or the
network.

- **`kubectl describe node NODE`:** read **Conditions**
  (`MemoryPressure`, `DiskPressure`, `PIDPressure`, `Ready`) and Events.
- **Pressure conditions** make the kubelet evict Pods. Find the heavy
  Pods, and set limits.
- **Kubelet or runtime down:** debug the node (§5) or check the instance
  in the cloud console. Often the fix is to replace the node.
- **Safe replacement:** `kubectl cordon NODE`, then `kubectl drain NODE
  --ignore-daemonsets --delete-emptydir-data`. Pod disruption budgets are
  respected. See [Scheduling §4](kubernetes-scheduling-and-autoscaling.md#4-how-do-i-keep-an-app-up-during-maintenance).
- **On EKS with managed nodes or Karpenter,** an unhealthy node is
  usually replaced automatically. Your job is to make sure Pods tolerate
  that: replicas, spreading, graceful shutdown.

## 7. "How do I roll back a bad release, and how do upgrades go wrong?"

**Answer:** Roll back with the Deployment's history, and upgrade the
cluster in a careful order.

- **Rollback:** `kubectl rollout undo deployment/orders`. With GitOps,
  revert the commit instead, so Git stays the source of truth. See
  [GitOps Fundamentals](../gitops/gitops-fundamentals.md).
- **Helm:** `helm rollback`. See [Helm](helm-packaging-kubernetes-apps.md).
- **Cluster upgrades:** upgrade the control plane first, then the nodes.
  Kubernetes supports a limited version skew between them, so do not skip
  minor versions.
- **Removed APIs break upgrades:** an object using a removed API version
  fails after the upgrade. Scan your manifests for deprecated APIs
  (tools such as `pluto`) *before* upgrading.
- **Test on a non-production cluster first,** and make sure PDBs and
  replicas let nodes drain.
- **Extended support has a price:** staying on an old Kubernetes version
  on EKS moves you to a higher per-hour control plane fee. See
  [ECS vs. EKS cost](../../cloud/aws/containers-and-serverless/container-orchestration-ecs-eks.md#cost-compared).

## 8. "Is there a review checklist for a new workload?"

**Answer:** Yes. Most production incidents trace back to a missing item.

- Resource **requests** set, memory limit set.
- **Readiness** probe, and a **startup** probe for slow starters. Liveness
  checks only the process.
- At least **2 replicas**, spread across zones, with a **PDB**.
- Handles **SIGTERM**, has a `preStop` sleep, and a suitable grace period.
- Runs as **non-root**, drops capabilities, read-only root filesystem.
- Image pinned to an **immutable tag or digest**, from an approved
  registry.
- Config from ConfigMaps and Secrets, not baked into the image.
- A **NetworkPolicy**, and a ServiceAccount with only the access it needs.
- **AI-assisted manifests:** assistants frequently produce YAML that
  runs but misses the items above. Review generated manifests against
  this list, or enforce it with admission policy.

## 9. Interview Questions You're Likely to Get Asked

**Diagnosis**

- "A Pod is in CrashLoopBackOff. Walk me through debugging it." —
  expects `describe` Events, `logs --previous`, exit code, then probes
  and config (§2, §3).
- "A Pod is Pending. Why?" — expects the scheduler message in Events:
  resources, taints, selectors, volumes (§3).
- "ImagePullBackOff, what do you check?" — expects image name and tag,
  pull secrets or IAM, and network path to the registry (§3).

**Operations**

- "How do you debug a distroless container?" — expects `kubectl debug`
  with an ephemeral container (§5).
- "Running, but users get errors. Where do you look?" — expects
  readiness, endpoints, then the networking checklist (§4).
- "How do you upgrade a cluster safely?" — expects control plane first,
  deprecated API scan, drain with PDBs, test elsewhere (§7).

## Code Samples

No dedicated code samples for this page. The commands in §2 to §6 can be
run as written. To practice, create a Pod with a bad image tag, a Pod
that exits immediately, and a Pod requesting more memory than any node
has, then diagnose each with the steps above:

```bash
kubectl run bad-image --image=nginx:does-not-exist
kubectl run crasher --image=busybox -- sh -c "echo starting; exit 1"
kubectl run huge --image=nginx --overrides='{"spec":{"containers":[{"name":"huge","image":"nginx","resources":{"requests":{"memory":"900Gi"}}}]}}'
```
