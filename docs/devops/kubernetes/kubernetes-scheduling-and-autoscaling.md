---
title: "Kubernetes Scheduling, Resources & Autoscaling: Requests, Taints, Affinity, HPA & Karpenter"
---

# Kubernetes Scheduling, Resources & Autoscaling: Requests, Taints, Affinity, HPA & Karpenter

How Kubernetes decides *where* a Pod runs, how to steer it, and how the
cluster grows and shrinks with load. Builds on
[Workloads](kubernetes-workloads-and-probes.md). The short versions of
requests, limits and HPA are in
[Practical EKS Concepts](../../cloud/aws/containers-and-serverless/container-orchestration-ecs-eks.md#practical-eks-concepts).

!!! note "Version"
    In-place Pod resize (changing a running Pod's CPU and memory without
    restarting it) is stable in Kubernetes 1.35. On older versions a
    resource change restarts the Pod.

## 1. "How does the scheduler pick a node?"

<svg viewBox="0 0 900 440" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Live view of the Kubernetes scheduler: it checks every node at once, drops those that cannot run the Pod, scores the rest and binds the Pod to the winner" style="width:100%;max-width:900px;height:auto;display:block;margin:0 auto;font-family:sans-serif">
<circle cx="214.04" cy="401" r="6" fill="#2f6fdd" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="365.08" cy="401" r="6" fill="#e08a1e" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="509.96" cy="401" r="6" fill="#d9534f" stroke="#ffffff" stroke-width="1.5"/>
<path d="M115 130 L115 180" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M210 220 L380 91" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M210 220 L380 176" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M210 220 L380 261" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M210 220 L380 346" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M115 220 L500 91" fill="none" stroke="#2f6fdd" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M115 220 L500 176" fill="none" stroke="#2f6fdd" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M115 220 L500 261" fill="none" stroke="#e08a1e" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M115 220 L500 346" fill="none" stroke="#d9534f" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<rect x="20" y="60" width="190" height="70" rx="8" fill="#fff4e0" stroke="#b9822f"/>
<text x="115" y="90.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Pending Pod</text>
<text x="115" y="107.5" text-anchor="middle" font-size="11" fill="#1a1a1a">needs 500m CPU</text>
<rect x="20" y="180" width="190" height="80" rx="8" fill="#e6f4ea" stroke="#3f8f5a"/>
<text x="115" y="215.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Scheduler</text>
<text x="115" y="232.5" text-anchor="middle" font-size="11" fill="#1a1a1a">filter, then score</text>
<rect x="380" y="60" width="240" height="62" rx="8" fill="#fbd6d3" stroke="#d9534f"/>
<text x="500" y="86.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">node-1</text>
<text x="500" y="103.5" text-anchor="middle" font-size="11" fill="#1a1a1a">taint gpu=true:NoSchedule</text>
<rect x="380" y="145" width="240" height="62" rx="8" fill="#fbd6d3" stroke="#d9534f"/>
<text x="500" y="171.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">node-2</text>
<text x="500" y="188.5" text-anchor="middle" font-size="11" fill="#1a1a1a">200m CPU free</text>
<rect x="380" y="230" width="240" height="62" rx="8" fill="#d6f1e1" stroke="#3f8f5a"/>
<text x="500" y="256.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">node-3</text>
<text x="500" y="273.5" text-anchor="middle" font-size="11" fill="#1a1a1a">zone a, 1.5 CPU free</text>
<rect x="380" y="315" width="240" height="62" rx="8" fill="#d6f1e1" stroke="#3f8f5a"/>
<text x="500" y="341.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">node-4</text>
<text x="500" y="358.5" text-anchor="middle" font-size="11" fill="#1a1a1a">zone b, 2 CPU free</text>
<text x="760" y="96" text-anchor="middle" font-size="12" font-weight="bold" fill="#a02622">filtered: untolerated taint</text>
<text x="760" y="181" text-anchor="middle" font-size="12" font-weight="bold" fill="#a02622">filtered: not enough CPU</text>
<text x="760" y="266" text-anchor="middle" font-size="12" font-weight="bold" fill="#2e7d4f">score 62</text>
<text x="760" y="351" text-anchor="middle" font-size="12" font-weight="bold" fill="#2e7d4f">score 88: WINNER</text>
<text x="224.04" y="405" text-anchor="start" font-size="11" fill="#1a1a1a">checked and dropped</text>
<text x="375.08" y="405" text-anchor="start" font-size="11" fill="#1a1a1a">checked and scored</text>
<text x="519.96" y="405" text-anchor="start" font-size="11" fill="#1a1a1a">chosen: Pod is bound here</text>
<rect x="377" y="57" width="246" height="68" rx="10" fill="none" stroke="#2f6fdd" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0;1;1;0;0" keyTimes="0;0.2933;0.4347;0.8587;1;1;1;1;1;1" dur="1.4151s" repeatCount="indefinite"/></rect>
<rect x="377" y="142" width="246" height="68" rx="10" fill="none" stroke="#2f6fdd" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0;1;1;0;0" keyTimes="0;0;0.1461;0.5251;0.6712;0.9407;1;1;1;1" dur="1.3688s" repeatCount="indefinite"/></rect>
<rect x="377" y="227" width="246" height="68" rx="10" fill="none" stroke="#e08a1e" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0;1;1;0;0" keyTimes="0;0.6111;0.7573;0.8538;1;1;1;1;1;1" dur="1.3679s" repeatCount="indefinite"/></rect>
<rect x="377" y="312" width="246" height="68" rx="10" fill="none" stroke="#d9534f" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0;1;1;0;0" keyTimes="0;0.3366;0.4781;0.8584;1;1;1;1;1;1" dur="1.4127s" repeatCount="indefinite"/></rect>
<g opacity="0"><animateMotion dur="2.8302s" begin="-0s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.7173;1" path="M115 220 L500 91"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0574;0.6599;0.7173;1" dur="2.8302s" begin="-0s" repeatCount="indefinite"/><circle r="7" fill="#2f6fdd" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0353;0.682;0.7173;1" dur="2.8302s" repeatCount="indefinite"/>filter</text></g>
<g opacity="0"><animateMotion dur="2.8302s" begin="-1.4151s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.7173;1" path="M115 220 L500 91"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0574;0.6599;0.7173;1" dur="2.8302s" begin="-1.4151s" repeatCount="indefinite"/><circle r="7" fill="#2f6fdd" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="2.7375s" begin="-0.45s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.7078;1" path="M115 220 L500 176"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0566;0.6511;0.7078;1" dur="2.7375s" begin="-0.45s" repeatCount="indefinite"/><circle r="7" fill="#2f6fdd" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0.45s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0365;0.6712;0.7078;1" dur="2.7375s" repeatCount="indefinite"/>filter</text></g>
<g opacity="0"><animateMotion dur="2.7375s" begin="-1.8188s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.7078;1" path="M115 220 L500 176"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0566;0.6511;0.7078;1" dur="2.7375s" begin="-1.8188s" repeatCount="indefinite"/><circle r="7" fill="#2f6fdd" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="2.7359s" begin="-0.9s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.7076;1" path="M115 220 L500 261"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0566;0.651;0.7076;1" dur="2.7359s" begin="-0.9s" repeatCount="indefinite"/><circle r="7" fill="#e08a1e" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0.9s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0366;0.671;0.7076;1" dur="2.7359s" repeatCount="indefinite"/>filter, score</text></g>
<g opacity="0"><animateMotion dur="2.7359s" begin="-2.2679s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.7076;1" path="M115 220 L500 261"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0566;0.651;0.7076;1" dur="2.7359s" begin="-2.2679s" repeatCount="indefinite"/><circle r="7" fill="#e08a1e" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="2.8255s" begin="-1.35s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.7169;1" path="M115 220 L500 346"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0573;0.6595;0.7169;1" dur="2.8255s" begin="-1.35s" repeatCount="indefinite"/><circle r="7" fill="#d9534f" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-1.35s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0354;0.6815;0.7169;1" dur="2.8255s" repeatCount="indefinite"/>filter, score, bind</text></g>
<g opacity="0"><animateMotion dur="2.8255s" begin="-2.7627s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.7169;1" path="M115 220 L500 346"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0573;0.6595;0.7169;1" dur="2.8255s" begin="-2.7627s" repeatCount="indefinite"/><circle r="7" fill="#d9534f" stroke="#ffffff" stroke-width="2"/></g>
</svg>

**Answer:** Two phases: filter out nodes that cannot run the Pod, then
score the rest and pick the best.

- **Filter (hard rules):** enough unreserved CPU and memory for the
  Pod's **requests**, no untolerated **taint**, matching selectors and
  affinity, a volume available in that zone, free ports. A node that
  fails any rule is dropped.
- **Score (soft preferences):** spread Pods across zones, prefer nodes
  with free capacity, preferred affinity, image already present.
- **If no node passes the filter,** the Pod stays `Pending` with an event
  such as `0/5 nodes are available: 3 Insufficient cpu, 2 node(s) had
  untolerated taint`. That message is the most useful scheduling clue.
- **The scheduler decides once.** It binds a Pod to a node at creation.
  It does not move running Pods later. (Descheduler tools can.)

## 2. "What do requests and limits really do?"

**Answer:** Requests drive *placement*. Limits drive *enforcement*.

- **Request:** the amount reserved for the Pod. The scheduler sums the
  requests on each node. Real usage is irrelevant for placement.
- **Limit:** the ceiling, enforced by the kernel through cgroups. See
  [cgroups](../docker/docker-production-images.md#cgroups-how-much-the-process-is-allowed-to-use).
    - **Memory over the limit:** the container is killed (OOMKilled).
    - **CPU over the limit:** it is throttled (slowed), not killed.
- **QoS (Quality of Service) class**, set automatically from the numbers:

| Class | When | Eviction order under node pressure |
|---|---|---|
| **Guaranteed** | Requests equal limits for every container | Last |
| **Burstable** | At least one request or limit set | Middle |
| **BestEffort** | No requests or limits | First |

- **Setting them badly is the top cause of cluster trouble:**
    - **No requests:** the scheduler thinks Pods are free, packs nodes too
      tightly, and Pods fight for CPU.
    - **Requests far above real use:** nodes look full while mostly idle,
      and you pay for waste.
    - **Memory limit too low:** repeated OOMKilled restarts.
    - **A tight CPU limit** can slow an app that never looks busy.
- **Practice:** set memory request equal to the memory limit, set CPU
  requests from measured use, and be cautious with CPU limits.
- **LimitRange and ResourceQuota** set defaults and per-namespace caps so
  one team cannot use the whole cluster.

## 3. "How do I steer where Pods go?"

**Answer:** Use the lightest tool that works.

| Tool | What it does | Typical use |
|---|---|---|
| **nodeSelector** | Run only on nodes with a label | `disktype=ssd` |
| **Node affinity** | Same, with `required` or `preferred` rules and more operators | Prefer a zone or instance type |
| **Pod affinity** | Run near certain Pods | Cache next to the app |
| **Pod anti-affinity** | Stay away from certain Pods | Keep replicas on different nodes |
| **Topology spread** | Keep Pods evenly spread across zones or nodes | High availability |
| **Taints and tolerations** | A node *repels* Pods unless they tolerate the taint | Dedicated nodes (GPU), keep general Pods off |
| **Priority and preemption** | Important Pods can evict less important ones | Protect critical services |

```yaml
spec:
  topologySpreadConstraints:                  # spread evenly across zones
    - maxSkew: 1
      topologyKey: topology.kubernetes.io/zone
      whenUnsatisfiable: DoNotSchedule
      labelSelector: { matchLabels: { app: orders } }
  tolerations:                                # allowed on the GPU nodes
    - { key: gpu, operator: Equal, value: "true", effect: NoSchedule }
```

- **Taint effects:** `NoSchedule` (do not place new Pods), `PreferNoSchedule`
  (try to avoid), `NoExecute` (also evict running Pods).
- **A taint says "stay away". A toleration only says "I may enter".** It
  does not attract. To *pull* Pods onto tainted nodes, add a node selector
  or affinity too.
- **High availability needs spreading.** Three replicas on one node, or
  one zone, give no protection. Use topology spread across zones. See
  [Fault Tolerance Patterns](../../distributed-systems/fault-tolerance-patterns.md).

## 4. "How do I keep an app up during maintenance?"

**Answer:** Use a PodDisruptionBudget and drain nodes gracefully.

- **Voluntary disruptions:** node drains for upgrades, autoscaler
  scale-down, manual evictions. Kubernetes can control these.
- **Involuntary disruptions:** hardware failure, a spot instance
  reclaimed. Budgets cannot prevent these, only replicas and spreading.
- **PodDisruptionBudget (PDB):** "at least 2 of 3 must stay available".
  A drain waits rather than breaking the rule.
- **Drain steps:** `kubectl cordon NODE` (no new Pods), then
  `kubectl drain NODE --ignore-daemonsets` (evict gracefully).
- **A PDB set too strictly** (`minAvailable` equal to replicas) blocks node
  upgrades forever. Leave room for at least one Pod to move.

```yaml
apiVersion: policy/v1
kind: PodDisruptionBudget
metadata: { name: orders }
spec:
  minAvailable: 2
  selector: { matchLabels: { app: orders } }
```

## 5. "How does autoscaling work?"

<svg viewBox="0 0 900 360" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Live view of Kubernetes autoscaling: metrics, scaling decisions, pending Pods, node launches and scheduling all flowing at once" style="width:100%;max-width:900px;height:auto;display:block;margin:0 auto;font-family:sans-serif">
<circle cx="221.68" cy="306" r="6" fill="#2f6fdd" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="298.8" cy="306" r="6" fill="#d9534f" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="437.52" cy="306" r="6" fill="#e08a1e" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="582.4" cy="306" r="6" fill="#2e9b5f" stroke="#ffffff" stroke-width="1.5"/>
<path d="M120 72 L150 72" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M280 72 L310 72" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M460 72 L490 72" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M640 72 L670 72" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M775 104 L775 190" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M670 222 L620 222" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M450 222 L410 222" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M250 222 L210 222" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M65 60 L215 60 L385 60" fill="none" stroke="#2f6fdd" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M385 85 L565 85 L775 85" fill="none" stroke="#d9534f" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M790 104 L790 222" fill="none" stroke="#e08a1e" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M775 238 L535 238 L330 238 L125 238" fill="none" stroke="#2e9b5f" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<rect x="10" y="40" width="110" height="64" rx="8" fill="#f0f0f0" stroke="#999"/>
<text x="65" y="67.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Load</text>
<text x="65" y="84.5" text-anchor="middle" font-size="11" fill="#1a1a1a">more requests</text>
<rect x="150" y="40" width="130" height="64" rx="8" fill="#e8f0fe" stroke="#4a6fa5"/>
<text x="215" y="67.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">metrics-server</text>
<text x="215" y="84.5" text-anchor="middle" font-size="11" fill="#1a1a1a">CPU per Pod</text>
<rect x="310" y="40" width="150" height="64" rx="8" fill="#e8f0fe" stroke="#4a6fa5"/>
<text x="385" y="67.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">HPA</text>
<text x="385" y="84.5" text-anchor="middle" font-size="11" fill="#1a1a1a">target CPU 60%</text>
<rect x="490" y="40" width="150" height="64" rx="8" fill="#e6f4ea" stroke="#3f8f5a"/>
<text x="565" y="67.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Deployment</text>
<text x="565" y="84.5" text-anchor="middle" font-size="11" fill="#1a1a1a">replicas</text>
<rect x="670" y="40" width="210" height="64" rx="8" fill="#fff4e0" stroke="#b9822f"/>
<text x="775" y="67.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Pods</text>
<text x="775" y="84.5" text-anchor="middle" font-size="11" fill="#1a1a1a">some are Pending</text>
<rect x="670" y="190" width="210" height="64" rx="8" fill="#e8f0fe" stroke="#4a6fa5"/>
<text x="775" y="217.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Node autoscaler</text>
<text x="775" y="234.5" text-anchor="middle" font-size="11" fill="#1a1a1a">Karpenter / Cluster AS</text>
<rect x="450" y="190" width="170" height="64" rx="8" fill="#e6f4ea" stroke="#3f8f5a"/>
<text x="535" y="217.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Cloud API</text>
<text x="535" y="234.5" text-anchor="middle" font-size="11" fill="#1a1a1a">launch an instance</text>
<rect x="250" y="190" width="160" height="64" rx="8" fill="#e6f4ea" stroke="#3f8f5a"/>
<text x="330" y="217.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">New node</text>
<text x="330" y="234.5" text-anchor="middle" font-size="11" fill="#1a1a1a">joins the cluster</text>
<rect x="40" y="190" width="170" height="64" rx="8" fill="#d6f1e1" stroke="#3f8f5a"/>
<text x="125" y="217.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Pods Running</text>
<text x="125" y="234.5" text-anchor="middle" font-size="11" fill="#1a1a1a">scheduled on it</text>
<text x="231.68" y="310" text-anchor="start" font-size="11" fill="#1a1a1a">metrics</text>
<text x="308.8" y="310" text-anchor="start" font-size="11" fill="#1a1a1a">scale-up decision</text>
<text x="447.52" y="310" text-anchor="start" font-size="11" fill="#1a1a1a">unschedulable Pods</text>
<text x="592.4" y="310" text-anchor="start" font-size="11" fill="#1a1a1a">new capacity</text>
<text x="450" y="336" text-anchor="middle" font-size="11" fill="#555">The loop never stops: load changes, metrics update, replicas and nodes follow.</text>
<rect x="147" y="37" width="136" height="70" rx="10" fill="none" stroke="#2f6fdd" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0;1;1;0;0" keyTimes="0;0.6735;0.7653;0.9082;1;1;1;1;1;1" dur="2.1778s" repeatCount="indefinite"/></rect>
<rect x="307" y="37" width="156" height="70" rx="10" fill="none" stroke="#2f6fdd" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0;1;1;0;0" keyTimes="0;0.5408;0.6327;0.9082;1;1;1;1;1;1" dur="2.1778s" repeatCount="indefinite"/></rect>
<rect x="487" y="37" width="156" height="70" rx="10" fill="none" stroke="#d9534f" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.4286;0.5065;0.7403;0.8182;1" dur="2.5667s" repeatCount="indefinite"/></rect>
<rect x="667" y="37" width="216" height="70" rx="10" fill="none" stroke="#d9534f" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.3377;0.4156;0.6494;0.7273;1" dur="2.5667s" repeatCount="indefinite"/></rect>
<rect x="667" y="187" width="216" height="70" rx="10" fill="none" stroke="#e08a1e" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0;1;1;0;0" keyTimes="0;0.7879;0.9495;0.9495;1;1;1;1;1;1" dur="1.2375s" repeatCount="indefinite"/></rect>
<rect x="447" y="187" width="176" height="70" rx="10" fill="none" stroke="#2e9b5f" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.3568;0.4054;0.5514;0.6;1" dur="4.1111s" repeatCount="indefinite"/></rect>
<rect x="247" y="187" width="166" height="70" rx="10" fill="none" stroke="#2e9b5f" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0;1;1;0;0" keyTimes="0;0.9108;0.9595;0.9595;1;1;1;1;1;1" dur="4.1111s" repeatCount="indefinite"/></rect>
<rect x="37" y="187" width="176" height="70" rx="10" fill="none" stroke="#2e9b5f" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.4649;0.5135;0.6595;0.7081;1" dur="4.1111s" repeatCount="indefinite"/></rect>
<g opacity="0"><animateMotion dur="4.3556s" begin="-0s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.8163;1" path="M65 60 L215 60 L385 60"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0574;0.7589;0.8163;1" dur="4.3556s" begin="-0s" repeatCount="indefinite"/><circle r="7" fill="#2f6fdd" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.023;0.7934;0.8163;1" dur="4.3556s" repeatCount="indefinite"/>CPU usage</text><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.8163;0.8163;0.8163;0.8163;1" dur="4.3556s" repeatCount="indefinite"/>CPU 85%</text></g>
<g opacity="0"><animateMotion dur="4.3556s" begin="-2.1778s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.8163;1" path="M65 60 L215 60 L385 60"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0574;0.7589;0.8163;1" dur="4.3556s" begin="-2.1778s" repeatCount="indefinite"/><circle r="7" fill="#2f6fdd" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="5.1333s" begin="-0.7s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.8442;1" path="M385 85 L565 85 L775 85"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0487;0.7955;0.8442;1" dur="5.1333s" begin="-0.7s" repeatCount="indefinite"/><circle r="7" fill="#d9534f" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0.7s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0195;0.8247;0.8442;1" dur="5.1333s" repeatCount="indefinite"/>replicas 3 to 6</text><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0.7s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.8442;0.8442;0.8442;0.8442;1" dur="5.1333s" repeatCount="indefinite"/>3 new Pods</text></g>
<g opacity="0"><animateMotion dur="5.1333s" begin="-3.2667s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.8442;1" path="M385 85 L565 85 L775 85"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0487;0.7955;0.8442;1" dur="5.1333s" begin="-3.2667s" repeatCount="indefinite"/><circle r="7" fill="#d9534f" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="2.475s" begin="-0.3s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.596;1" path="M790 104 L790 222"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0477;0.5483;0.596;1" dur="2.475s" begin="-0.3s" repeatCount="indefinite"/><circle r="7" fill="#e08a1e" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0.3s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0404;0.5556;0.596;1" dur="2.475s" repeatCount="indefinite"/>Pending Pods</text></g>
<g opacity="0"><animateMotion dur="2.475s" begin="-1.5375s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.596;1" path="M790 104 L790 222"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0477;0.5483;0.596;1" dur="2.475s" begin="-1.5375s" repeatCount="indefinite"/><circle r="7" fill="#e08a1e" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="8.2222s" begin="-1s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.8784;1" path="M775 238 L535 238 L330 238 L125 238"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0304;0.848;0.8784;1" dur="8.2222s" begin="-1s" repeatCount="indefinite"/><circle r="7" fill="#2e9b5f" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-1s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0122;0.3122;0.3243;1" dur="8.2222s" repeatCount="indefinite"/>launch instance</text><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-1s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.3243;0.3365;0.5892;0.6014;1" dur="8.2222s" repeatCount="indefinite"/>node Ready</text><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-1s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.6014;0.6135;0.8662;0.8784;1" dur="8.2222s" repeatCount="indefinite"/>Pods scheduled</text></g>
<g opacity="0"><animateMotion dur="8.2222s" begin="-5.1111s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.8784;1" path="M775 238 L535 238 L330 238 L125 238"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0304;0.848;0.8784;1" dur="8.2222s" begin="-5.1111s" repeatCount="indefinite"/><circle r="7" fill="#2e9b5f" stroke="#ffffff" stroke-width="2"/></g>
</svg>

**Answer:** Three different loops scale three different things.

| Autoscaler | Scales | Based on |
|---|---|---|
| **HPA** (Horizontal Pod Autoscaler) | Number of Pods | CPU, memory, or custom metrics |
| **VPA** (Vertical Pod Autoscaler) | Size of each Pod (requests) | Observed usage |
| **Node autoscaler** (Cluster Autoscaler, or **Karpenter** on AWS) | Number and type of nodes | Pods that cannot be scheduled |

- **HPA formula:** `desired = ceil(current replicas x current metric /
  target metric)`. With 3 Pods at 85% CPU and a 60% target:
  `ceil(3 x 85 / 60) = 5`.
- **HPA needs CPU requests set.** Utilization is a percentage *of the
  request*. With no request, it cannot compute anything.
- **HPA needs a metric source:** metrics-server for CPU and memory, or an
  adapter for custom metrics. **KEDA** adds event-driven scaling (queue
  length, Kafka lag) and scale to zero.
- **Scaling takes time,** so budget for lag: metrics delay, Pod start,
  image pull, and possibly a new node (about a minute or more). Keep
  headroom for spikes. Stabilization windows stop it from flapping up
  and down.
- **Node autoscaling follows Pods.** Karpenter picks instance types to
  fit the waiting Pods and can consolidate nodes when load drops.
  Cluster Autoscaler works with fixed node groups. See
  [Auto Scaling Groups](../../cloud/aws/compute/auto-scaling-groups.md) and
  [Managed Node Groups vs. Fargate Profiles](../../cloud/aws/containers-and-serverless/container-orchestration-ecs-eks.md#managed-node-groups-vs-fargate-profiles).
- **Do not run HPA and VPA on the same metric** for the same Pods. They
  fight.
- **Cost link:** autoscaling is your biggest cost lever. See
  [Cost Management](../../cloud/aws/operations-and-cost/cost-management-tools.md).

## 6. Interview Questions You're Likely to Get Asked

**Scheduling**

- "A Pod is `Pending`. How do you find out why?" — expects
  `kubectl describe pod` events and reading the "0/N nodes available"
  message (§1).
- "Requests vs limits?" — expects placement vs enforcement, and the
  OOMKilled vs throttle difference (§2).
- "How do you make sure replicas survive a zone outage?" — expects
  topology spread constraints plus enough replicas (§3).
- "What is a taint?" — expects a node repelling Pods unless they
  tolerate it (§3).

**Scaling and availability**

- "How does the HPA compute replicas?" — expects the ratio formula and
  the dependence on requests (§5).
- "HPA scaled Pods up but they stay Pending. What now?" — expects a node
  autoscaler (Karpenter or Cluster Autoscaler) (§5).
- "A node drain hangs. Why?" — expects a PDB that allows no disruption
  (§4).

## Code Samples

No dedicated code samples for this page. Useful commands:

```bash
kubectl describe pod POD | sed -n '/Events/,$p'     # why Pending
kubectl top nodes ; kubectl top pods -A             # needs metrics-server
kubectl describe node NODE | sed -n '/Allocated resources/,/Events/p'
kubectl get hpa -w
kubectl taint nodes NODE gpu=true:NoSchedule
kubectl drain NODE --ignore-daemonsets --delete-emptydir-data
```
