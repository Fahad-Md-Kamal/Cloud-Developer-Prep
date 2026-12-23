---
title: "Kubernetes Architecture: Control Plane, Nodes & the Reconciliation Loop"
---

# Kubernetes Architecture: Control Plane, Nodes & the Reconciliation Loop

What Kubernetes is made of, and what really happens between typing
`kubectl apply` and a container running. Everything else in Kubernetes
(Pods, Services, scaling, security) is built on the ideas on this page.
Builds on [Docker Architecture & Runtimes](../docker/docker-architecture-and-runtimes.md)
(containerd and runc). The short EKS version of this is in
[EKS Fundamentals](../../cloud/aws/containers-and-serverless/container-orchestration-ecs-eks.md#eks-fundamentals).

!!! note "Version"
    These pages describe Kubernetes 1.35 and later. Kubernetes ships
    about three releases a year, so check the
    [releases page](https://kubernetes.io/releases/) for the current
    version, and your cloud provider's list for what it supports.

## 1. "What problem does Kubernetes solve?"

**Answer:** Docker runs containers on *one* machine. Kubernetes runs
and manages containers across *many* machines.

- **Without it, you handle by hand:** which machine has room, what
  happens when a machine dies, how containers find each other, how to
  update without downtime, and how to add copies under load.
- **Kubernetes does these jobs for you:**
    - **Scheduling:** place each container on a machine with room.
    - **Self-healing:** restart failed containers, replace lost ones.
    - **Service discovery and load balancing:** stable names and IPs.
    - **Rollouts and rollbacks:** update gradually, undo if it fails.
    - **Scaling:** add or remove copies automatically.
- **The model is declarative.** You write *what you want* ("3 copies of
  this image") in YAML (a plain-text data format). Kubernetes keeps
  reality equal to it. You do not tell it the steps.
- **A cluster** is a set of machines (**nodes**) run as one system.
- **Pod:** the smallest thing Kubernetes runs: one or more containers
  that share a network address and storage. See
  [Workloads & Probes](kubernetes-workloads-and-probes.md).

## 2. "What are the parts of a cluster, and what does each do?"

**Answer:** A control plane that decides, and worker nodes that run.

| Component | Where | Job |
|---|---|---|
| **kube-apiserver** | Control plane | The only front door. Every client and component talks to it. Checks identity, permissions, and validity, then reads and writes state |
| **etcd** | Control plane | A small, consistent key-value database holding all cluster state. Only the API server talks to it |
| **kube-scheduler** | Control plane | Chooses a node for each new Pod |
| **kube-controller-manager** | Control plane | Runs the controllers (Deployment, ReplicaSet, Node, Job...). Each one reconciles one kind of object |
| **cloud-controller-manager** | Control plane | Talks to the cloud: creates load balancers, learns about instances |
| **kubelet** | Every node | The node agent. Makes sure the Pods assigned to its node are running and healthy |
| **Container runtime** | Every node | containerd (or CRI-O) starts containers, using runc underneath |
| **kube-proxy** | Every node | Programs the node's kernel so Service IPs reach Pods (see [Networking](kubernetes-services-ingress-and-dns.md)) |

- **CRI (Container Runtime Interface):** the API between the kubelet and
  the runtime. This is why Kubernetes does not need Docker itself.
- **Managed Kubernetes (EKS, GKE, AKS):** the provider runs and upgrades
  the control plane. You manage worker nodes (or let the provider do it
  too). You never log in to etcd.

## 3. "What happens when I run kubectl apply on a Deployment?"

<svg viewBox="0 0 900 470" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Live view of Kubernetes components: your requests, writes to etcd, watch events, controller and scheduler decisions and status reports all flowing through the API server at once" style="width:100%;max-width:900px;height:auto;display:block;margin:0 auto;font-family:sans-serif">
<rect x="170" y="36" width="420" height="360" rx="10" fill="#fafafa" stroke="#4a6fa5"/>
<rect x="620" y="36" width="260" height="360" rx="10" fill="#fafafa" stroke="#3f8f5a"/>
<circle cx="61.4" cy="421" r="6" fill="#d9534f" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="267.88" cy="421" r="6" fill="#e08a1e" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="381.96" cy="421" r="6" fill="#17a2b8" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="502.2" cy="421" r="6" fill="#2f6fdd" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="610.12" cy="421" r="6" fill="#8e44ad" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="779.64" cy="421" r="6" fill="#2e9b5f" stroke="#ffffff" stroke-width="1.5"/>
<path d="M130 180 L200 180" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M270 210 L270 290" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M340 170 L410 100" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M340 190 L410 290" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M340 180 L650 160" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M750 190 L750 250" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M750 310 L750 330" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M70 168 L270 168" fill="none" stroke="#d9534f" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M255 195 L255 320" fill="none" stroke="#e08a1e" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M285 320 L285 195" fill="none" stroke="#17a2b8" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M300 165 L490 100" fill="none" stroke="#2f6fdd" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M490 112 L300 182" fill="none" stroke="#8e44ad" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M300 195 L490 290" fill="none" stroke="#2f6fdd" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M490 302 L300 205" fill="none" stroke="#8e44ad" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M340 172 L750 160" fill="none" stroke="#2f6fdd" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M750 172 L750 280" fill="none" stroke="#d9534f" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M750 292 L750 353" fill="none" stroke="#2e9b5f" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M750 148 L340 160" fill="none" stroke="#2e9b5f" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<rect x="20" y="150" width="110" height="60" rx="8" fill="#f0f0f0" stroke="#999"/>
<text x="75" y="175.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">kubectl</text>
<text x="75" y="192.5" text-anchor="middle" font-size="11" fill="#1a1a1a">your laptop</text>
<rect x="200" y="150" width="140" height="60" rx="8" fill="#e8f0fe" stroke="#4a6fa5"/>
<text x="270" y="175.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">API server</text>
<text x="270" y="192.5" text-anchor="middle" font-size="11" fill="#1a1a1a">the only front door</text>
<rect x="200" y="290" width="140" height="60" rx="8" fill="#fff4e0" stroke="#b9822f"/>
<text x="270" y="315.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">etcd</text>
<text x="270" y="332.5" text-anchor="middle" font-size="11" fill="#1a1a1a">desired state</text>
<rect x="410" y="70" width="160" height="60" rx="8" fill="#e6f4ea" stroke="#3f8f5a"/>
<text x="490" y="95.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Controllers</text>
<text x="490" y="112.5" text-anchor="middle" font-size="11" fill="#1a1a1a">Deployment, ReplicaSet</text>
<rect x="410" y="260" width="160" height="60" rx="8" fill="#e6f4ea" stroke="#3f8f5a"/>
<text x="490" y="285.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Scheduler</text>
<text x="490" y="302.5" text-anchor="middle" font-size="11" fill="#1a1a1a">picks a node</text>
<rect x="650" y="130" width="200" height="60" rx="8" fill="#e8f0fe" stroke="#4a6fa5"/>
<text x="750" y="155.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">kubelet</text>
<text x="750" y="172.5" text-anchor="middle" font-size="11" fill="#1a1a1a">node agent</text>
<rect x="650" y="250" width="200" height="60" rx="8" fill="#e6f4ea" stroke="#3f8f5a"/>
<text x="750" y="275.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">containerd + runc</text>
<text x="750" y="292.5" text-anchor="middle" font-size="11" fill="#1a1a1a">container runtime</text>
<rect x="650" y="330" width="200" height="46" rx="8" fill="#fff4e0" stroke="#b9822f"/>
<text x="750" y="357" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Pod containers</text>
<text x="190" y="58" text-anchor="start" font-size="13" font-weight="bold" fill="#3730a3">Control plane</text>
<text x="640" y="58" text-anchor="start" font-size="13" font-weight="bold" fill="#2e7d4f">Worker node</text>
<text x="71.4" y="425" text-anchor="start" font-size="11" fill="#1a1a1a">your request / start command</text>
<text x="277.88" y="425" text-anchor="start" font-size="11" fill="#1a1a1a">write to etcd</text>
<text x="391.96" y="425" text-anchor="start" font-size="11" fill="#1a1a1a">read from etcd</text>
<text x="512.2" y="425" text-anchor="start" font-size="11" fill="#1a1a1a">watch events</text>
<text x="620.12" y="425" text-anchor="start" font-size="11" fill="#1a1a1a">decisions written back</text>
<text x="789.64" y="425" text-anchor="start" font-size="11" fill="#1a1a1a">status</text>
<text x="450" y="452" text-anchor="middle" font-size="11" fill="#555">Every component talks only to the API server. They all run at the same time.</text>
<rect x="197" y="147" width="146" height="66" rx="10" fill="none" stroke="#d9534f" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.0982;0.227;0.6135;0.7423;1" dur="1.5524s" repeatCount="indefinite"/></rect>
<rect x="197" y="287" width="146" height="66" rx="10" fill="none" stroke="#e08a1e" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0;1;1;0;0" keyTimes="0;0.5657;0.7092;0.8566;1;1;1;1;1;1" dur="1.3944s" repeatCount="indefinite"/></rect>
<rect x="407" y="67" width="166" height="66" rx="10" fill="none" stroke="#2f6fdd" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.0386;0.176;0.588;0.7253;1" dur="1.4562s" repeatCount="indefinite"/></rect>
<rect x="407" y="257" width="166" height="66" rx="10" fill="none" stroke="#2f6fdd" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0;1;1;0;0" keyTimes="0;0;0.1323;0.4046;0.5369;0.8753;1;1;1;1" dur="1.5116s" repeatCount="indefinite"/></rect>
<rect x="647" y="127" width="206" height="66" rx="10" fill="none" stroke="#2f6fdd" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.1336;0.2299;0.5187;0.6149;1" dur="2.0776s" repeatCount="indefinite"/></rect>
<rect x="647" y="247" width="206" height="66" rx="10" fill="none" stroke="#d9534f" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0;1;1;0;0" keyTimes="0;0.6182;0.7636;0.8545;1;1;1;1;1;1" dur="1.375s" repeatCount="indefinite"/></rect>
<rect x="647" y="327" width="206" height="52" rx="10" fill="none" stroke="#2e9b5f" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0;1;1;0;0" keyTimes="0;0;0.1655;0.5103;0.6759;0.8483;1;1;1;1" dur="1.2083s" repeatCount="indefinite"/></rect>
<g opacity="0"><animateMotion dur="3.1048s" begin="-0s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.6135;1" path="M70 168 L270 168"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0491;0.5644;0.6135;1" dur="3.1048s" begin="-0s" repeatCount="indefinite"/><circle r="7" fill="#d9534f" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0322;0.5813;0.6135;1" dur="3.1048s" repeatCount="indefinite"/>kubectl apply</text></g>
<g opacity="0"><animateMotion dur="3.1048s" begin="-1.5524s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.6135;1" path="M70 168 L270 168"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0491;0.5644;0.6135;1" dur="3.1048s" begin="-1.5524s" repeatCount="indefinite"/><circle r="7" fill="#d9534f" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="2.7889s" begin="-0.4s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.498;1" path="M255 195 L255 320"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0398;0.4582;0.498;1" dur="2.7889s" begin="-0.4s" repeatCount="indefinite"/><circle r="7" fill="#e08a1e" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0.4s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0359;0.4622;0.498;1" dur="2.7889s" repeatCount="indefinite"/>write desired state</text></g>
<g opacity="0"><animateMotion dur="2.7889s" begin="-1.7944s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.498;1" path="M255 195 L255 320"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0398;0.4582;0.498;1" dur="2.7889s" begin="-1.7944s" repeatCount="indefinite"/><circle r="7" fill="#e08a1e" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="2.7889s" begin="-1.1s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.498;1" path="M285 320 L285 195"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0398;0.4582;0.498;1" dur="2.7889s" begin="-1.1s" repeatCount="indefinite"/><circle r="7" fill="#17a2b8" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-1.1s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0359;0.4622;0.498;1" dur="2.7889s" repeatCount="indefinite"/>read state</text></g>
<g opacity="0"><animateMotion dur="2.7889s" begin="-2.4944s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.498;1" path="M285 320 L285 195"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0398;0.4582;0.498;1" dur="2.7889s" begin="-2.4944s" repeatCount="indefinite"/><circle r="7" fill="#17a2b8" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="2.9125s" begin="-0.2s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.6567;1" path="M300 165 L490 100"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0525;0.6041;0.6567;1" dur="2.9125s" begin="-0.2s" repeatCount="indefinite"/><circle r="7" fill="#2f6fdd" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0.2s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0343;0.6223;0.6567;1" dur="2.9125s" repeatCount="indefinite"/>watch: new Deployment</text></g>
<g opacity="0"><animateMotion dur="2.9125s" begin="-1.6562s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.6567;1" path="M300 165 L490 100"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0525;0.6041;0.6567;1" dur="2.9125s" begin="-1.6562s" repeatCount="indefinite"/><circle r="7" fill="#2f6fdd" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="2.9284s" begin="-0.8s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.6585;1" path="M490 112 L300 182"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0527;0.6058;0.6585;1" dur="2.9284s" begin="-0.8s" repeatCount="indefinite"/><circle r="7" fill="#8e44ad" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0.8s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0341;0.6244;0.6585;1" dur="2.9284s" repeatCount="indefinite"/>create ReplicaSet + Pods</text></g>
<g opacity="0"><animateMotion dur="2.9284s" begin="-2.2642s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.6585;1" path="M490 112 L300 182"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0527;0.6058;0.6585;1" dur="2.9284s" begin="-2.2642s" repeatCount="indefinite"/><circle r="7" fill="#8e44ad" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="3.0231s" begin="-0.5s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.6692;1" path="M300 195 L490 290"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0535;0.6157;0.6692;1" dur="3.0231s" begin="-0.5s" repeatCount="indefinite"/><circle r="7" fill="#2f6fdd" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0.5s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0331;0.6361;0.6692;1" dur="3.0231s" repeatCount="indefinite"/>watch: unscheduled Pod</text></g>
<g opacity="0"><animateMotion dur="3.0231s" begin="-2.0116s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.6692;1" path="M300 195 L490 290"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0535;0.6157;0.6692;1" dur="3.0231s" begin="-2.0116s" repeatCount="indefinite"/><circle r="7" fill="#2f6fdd" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="3.0317s" begin="-1.1s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.6702;1" path="M490 302 L300 205"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0536;0.6165;0.6702;1" dur="3.0317s" begin="-1.1s" repeatCount="indefinite"/><circle r="7" fill="#8e44ad" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-1.1s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.033;0.6372;0.6702;1" dur="3.0317s" repeatCount="indefinite"/>bind to node-2</text></g>
<g opacity="0"><animateMotion dur="3.0317s" begin="-2.6158s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.6702;1" path="M490 302 L300 205"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0536;0.6165;0.6702;1" dur="3.0317s" begin="-2.6158s" repeatCount="indefinite"/><circle r="7" fill="#8e44ad" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="4.1552s" begin="-0.6s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.7593;1" path="M340 172 L750 160"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0602;0.6992;0.7593;1" dur="4.1552s" begin="-0.6s" repeatCount="indefinite"/><circle r="7" fill="#2f6fdd" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0.6s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0241;0.7353;0.7593;1" dur="4.1552s" repeatCount="indefinite"/>watch: Pod bound to me</text></g>
<g opacity="0"><animateMotion dur="4.1552s" begin="-2.6776s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.7593;1" path="M340 172 L750 160"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0602;0.6992;0.7593;1" dur="4.1552s" begin="-2.6776s" repeatCount="indefinite"/><circle r="7" fill="#2f6fdd" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="2.75s" begin="-0.3s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.4909;1" path="M750 172 L750 280"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0393;0.4516;0.4909;1" dur="2.75s" begin="-0.3s" repeatCount="indefinite"/><circle r="7" fill="#d9534f" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0.3s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0364;0.4545;0.4909;1" dur="2.75s" repeatCount="indefinite"/>CRI: create + start</text></g>
<g opacity="0"><animateMotion dur="2.75s" begin="-1.675s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.4909;1" path="M750 172 L750 280"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0393;0.4516;0.4909;1" dur="2.75s" begin="-1.675s" repeatCount="indefinite"/><circle r="7" fill="#d9534f" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="2.4167s" begin="-1s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.4207;1" path="M750 292 L750 353"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0337;0.387;0.4207;1" dur="2.4167s" begin="-1s" repeatCount="indefinite"/><circle r="7" fill="#2e9b5f" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-1s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0414;0.3793;0.4207;1" dur="2.4167s" repeatCount="indefinite"/>containers up</text></g>
<g opacity="0"><animateMotion dur="2.4167s" begin="-2.2083s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.4207;1" path="M750 292 L750 353"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0337;0.387;0.4207;1" dur="2.4167s" begin="-2.2083s" repeatCount="indefinite"/><circle r="7" fill="#2e9b5f" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="4.1552s" begin="-1.4s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.7593;1" path="M750 148 L340 160"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0602;0.6992;0.7593;1" dur="4.1552s" begin="-1.4s" repeatCount="indefinite"/><circle r="7" fill="#2e9b5f" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-1.4s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0241;0.7353;0.7593;1" dur="4.1552s" repeatCount="indefinite"/>status: Running</text></g>
<g opacity="0"><animateMotion dur="4.1552s" begin="-3.4776s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.7593;1" path="M750 148 L340 160"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0602;0.6992;0.7593;1" dur="4.1552s" begin="-3.4776s" repeatCount="indefinite"/><circle r="7" fill="#2e9b5f" stroke="#ffffff" stroke-width="2"/></g>
</svg>

**Answer:** Nothing runs *at* the cluster. You record a wish, and
independent components notice it and each do their part.

1. **kubectl** sends the YAML to the API server.
2. The API server **authenticates** you, **authorizes** the request
   (RBAC, Role-Based Access Control), runs **admission** checks, and
   validates the object.
3. It saves the object in **etcd**. At this moment no Pod exists.
4. The **Deployment controller** is watching. It creates a
   **ReplicaSet**, whose controller then creates the **Pod** objects.
5. The **scheduler** sees Pods with no node and writes a node name on
   each one (a "binding").
6. The **kubelet** on that node sees a Pod assigned to it and tells the
   runtime to pull the image and start the containers.
7. The kubelet reports status back to the API server.

- **No component calls another directly.** They only read and write
  objects through the API server. That is why you can restart any
  component without losing the cluster's state.
- **Debug rule:** find which step stalled. A Pod with no node: scheduler
  problem. A Pod with a node but no containers: kubelet or runtime
  problem. See [Troubleshooting](troubleshooting-kubernetes.md).

## 4. "What is a controller, and what is the reconciliation loop?"

**Answer:** A controller is a program that watches one kind of object
and keeps reality equal to the desired state, forever.

- **The loop:** observe actual state, compare with desired state, act
  to close the gap, repeat. This is the only mechanism. The first
  section of [What kubectl apply Actually Does](../../cloud/aws/containers-and-serverless/container-orchestration-ecs-eks.md#what-kubectl-apply-actually-does)
  shows why a deleted Pod comes back.
- **Watch, not poll:** controllers keep a long-lived connection to the
  API server and get a message when an object changes. They also cache
  objects locally, so thousands of controllers do not overload it.
- **Level-triggered:** a controller acts on the *current difference*, not
  on a remembered event. If it misses a notification, the next loop still
  notices the gap. This makes the system tolerant of crashes.
- **Eventually consistent:** after you change something, the cluster
  converges to it over seconds. `kubectl get` can show an in-between
  state, so do not treat it as an error.
- **Controllers form chains:** Deployment → ReplicaSet → Pod → (scheduler)
  → kubelet. Each link owns the next, via `ownerReferences`. Delete the
  Deployment and the garbage collector removes everything it owns.

## 5. "What is etcd, and why does everyone worry about it?"

**Answer:** etcd is the cluster's memory. Lose it and the cluster
forgets what should be running.

- **Raft consensus:** etcd keeps copies on several members and needs a
  majority (a *quorum*) to agree before accepting a write. That is why
  clusters use 3 or 5 members: 3 survive 1 failure, 5 survive 2.
- **Only the API server talks to it.** Everything else goes through the
  API server, which also protects it.
- **Sensitive:** it holds Secrets. Encrypt Secrets at rest. See
  [Security](kubernetes-security-rbac-and-policies.md).
- **Performance depends on disk speed.** Slow storage makes the whole
  cluster slow.
- **Backups matter** for self-managed clusters. On EKS and similar
  services the provider handles etcd and its backups.
- **It has a size limit** (about 2 GB by default, raised to a maximum
  of 8 GB). Very large objects, or a huge number of them, are a risk.

## 6. "What does every Kubernetes object look like?"

**Answer:** A header that names it, a `spec` you write, and a `status`
Kubernetes writes.

```yaml
apiVersion: apps/v1          # API group and version
kind: Deployment             # the type of object
metadata:
  name: orders
  namespace: shop            # a named partition of the cluster
  labels: { app: orders }    # key-value tags used to select objects
spec:                        # DESIRED state: what you want
  replicas: 3
  selector:
    matchLabels: { app: orders }
  template:
    metadata:
      labels: { app: orders }
    spec:
      containers:
        - name: api
          image: registry.example.com/orders:1.4.2
          ports: [{ containerPort: 8000 }]
# status: written by Kubernetes, shows ACTUAL state (readyReplicas, conditions...)
```

- **Labels and selectors** are how objects find each other. A Service
  picks its Pods by label. A typo in a label is a very common bug.
- **Namespaces** group and separate objects (teams, environments). They
  scope names, RBAC, quotas and policies. They are not a security
  boundary on their own.
- **Annotations** are free-form metadata for tools. They cannot be used
  to select objects.
- **Finalizers** hold an object in `Terminating` until a controller has
  cleaned up. A missing controller leaves it stuck.

## 7. "How do I extend Kubernetes?"

**Answer:** Add your own object types and your own controller.

- **CRD (CustomResourceDefinition):** teaches the API server a new
  object type, such as `Certificate` or `PostgresCluster`.
- **Operator:** a controller that manages those objects, encoding
  operational knowledge (create, back up, fail over a database).
- **Why it matters:** much of the ecosystem (Argo CD, cert-manager,
  Karpenter, database operators) is CRDs plus controllers. They use the
  same reconciliation loop as built-in features. See
  [GitOps Fundamentals](../gitops/gitops-fundamentals.md).

## 8. Interview Questions You're Likely to Get Asked

**Components**

- "Name the control plane components and what each does." — expects the
  table in §2.
- "What happens when you run `kubectl apply`?" — expects the §3 chain
  and that nothing runs directly.
- "Why does only the API server talk to etcd?" — expects one controlled
  entry point for validation, auth and caching (§2, §5).

**Concepts**

- "What is a controller?" — expects the observe, compare, act loop,
  level-triggered (§4).
- "A Pod is stuck Pending. Which component do you look at?" — expects
  the scheduler (§3).
- "What is the difference between `spec` and `status`?" — expects
  desired vs actual (§6).

## Code Samples

No dedicated code samples for this page. Useful commands:

```bash
kubectl get pods -A --watch                 # watch changes arrive, like a controller does
kubectl api-resources                       # every object type this cluster knows
kubectl explain deployment.spec.strategy    # built-in field documentation
kubectl get deploy orders -o yaml           # spec (yours) and status (Kubernetes's)
kubectl get events --sort-by=.lastTimestamp # what the components just did
```
