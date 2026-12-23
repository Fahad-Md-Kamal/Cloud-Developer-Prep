---
title: "Kubernetes Networking: Services, Ingress, Gateway API, DNS & NetworkPolicy"
---

# Kubernetes Networking: Services, Ingress, Gateway API, DNS & NetworkPolicy

!!! tip "New to networking?"
    This page assumes the basics. Start with [Network Layers](../../computer-science/networking-fundamentals/network-layers-osi-and-tcp-ip.md), [IP, Routing & NAT](../../computer-science/networking-fundamentals/ip-addressing-routing-and-nat.md), [DNS Fundamentals](../../computer-science/networking-fundamentals/dns-fundamentals.md) in [Networking Fundamentals](../../computer-science/networking-fundamentals/network-layers-osi-and-tcp-ip.md).

How a request gets to the right Pod when Pods come and go and their IPs
change. Builds on [Kubernetes Workloads](kubernetes-workloads-and-probes.md)
and [Docker Networking](../docker/docker-networking.md) (network
namespaces, veth pairs, NAT). The kernel-level view of a Service is in
[How a Service Actually Reaches a Pod](../../cloud/aws/containers-and-serverless/container-orchestration-ecs-eks.md#how-a-service-actually-reaches-a-pod).

## 1. "What is the Kubernetes network model?"

**Answer:** Three simple rules that every networking plugin must honor.

- Every Pod gets **its own IP address**.
- Any Pod can reach any other Pod **directly by IP, without NAT**
  (Network Address Translation), across nodes.
- Nodes can reach all Pods, and agents on a node can reach Pods on it.
- **CNI (Container Network Interface)** plugins implement this. Examples:
  Calico, Cilium, Flannel, and the **AWS VPC CNI**.
- **AWS VPC CNI:** Pods get real VPC IP addresses, taken from the node's
  network interfaces. That makes Pods first-class VPC citizens
  (security groups, flow logs), but it means **subnets can run out of
  IPs** as Pods multiply. Size subnets generously. See
  [VPC & Subnet Design](../../cloud/aws/networking/aws-networking-vpc.md).
- **Pod IPs are temporary.** Because Pods are replaced, clients must not
  use them. That is the problem Services solve.

## 2. "What is a Service, and what types are there?"

<svg viewBox="0 0 900 470" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Live view of Kubernetes networking: outside requests through a load balancer and ingress to different Pods, replies, and a Pod resolving a Service name, all at once" style="width:100%;max-width:900px;height:auto;display:block;margin:0 auto;font-family:sans-serif">
<circle cx="113.76" cy="444" r="6" fill="#d9534f" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="246.32" cy="444" r="6" fill="#e08a1e" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="378.88" cy="444" r="6" fill="#8e44ad" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="511.44" cy="444" r="6" fill="#2e9b5f" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="594.72" cy="444" r="6" fill="#2f6fdd" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="702.64" cy="444" r="6" fill="#17a2b8" stroke="#ffffff" stroke-width="1.5"/>
<path d="M100 200 L130 200" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M240 200 L280 200" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M420 200 L470 200" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M620 190 L700 88" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M620 200 L700 200" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M620 210 L700 312" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M420 390 L470 390" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M55 190 L185 190 L350 190 L545 190 L790 88" fill="none" stroke="#d9534f" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M55 190 L185 190 L350 190 L545 190 L790 190" fill="none" stroke="#e08a1e" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M55 190 L185 190 L350 190 L545 190 L790 300" fill="none" stroke="#8e44ad" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M790 100 L545 215 L350 215 L185 215 L55 215" fill="none" stroke="#2e9b5f" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M350 390 L545 390" fill="none" stroke="#2f6fdd" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M545 405 L350 405" fill="none" stroke="#17a2b8" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M400 360 L545 235 L790 312" fill="none" stroke="#e08a1e" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<rect x="10" y="170" width="90" height="60" rx="8" fill="#f0f0f0" stroke="#999"/>
<text x="55" y="204" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">User</text>
<rect x="130" y="170" width="110" height="60" rx="8" fill="#e8f0fe" stroke="#4a6fa5"/>
<text x="185" y="195.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Load balancer</text>
<text x="185" y="212.5" text-anchor="middle" font-size="11" fill="#1a1a1a">NLB / ALB</text>
<rect x="280" y="170" width="140" height="60" rx="8" fill="#e8f0fe" stroke="#4a6fa5"/>
<text x="350" y="195.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Ingress / Gateway</text>
<text x="350" y="212.5" text-anchor="middle" font-size="11" fill="#1a1a1a">routes by host, path</text>
<rect x="470" y="170" width="150" height="60" rx="8" fill="#fff4e0" stroke="#b9822f"/>
<text x="545" y="195.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Service</text>
<text x="545" y="212.5" text-anchor="middle" font-size="11" fill="#1a1a1a">ClusterIP 10.96.0.42</text>
<rect x="700" y="60" width="180" height="56" rx="8" fill="#e6f4ea" stroke="#3f8f5a"/>
<text x="790" y="83.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Pod 1</text>
<text x="790" y="100.5" text-anchor="middle" font-size="11" fill="#1a1a1a">10.244.1.5</text>
<rect x="700" y="172" width="180" height="56" rx="8" fill="#e6f4ea" stroke="#3f8f5a"/>
<text x="790" y="195.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Pod 2</text>
<text x="790" y="212.5" text-anchor="middle" font-size="11" fill="#1a1a1a">10.244.2.7</text>
<rect x="700" y="284" width="180" height="56" rx="8" fill="#e6f4ea" stroke="#3f8f5a"/>
<text x="790" y="307.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Pod 3</text>
<text x="790" y="324.5" text-anchor="middle" font-size="11" fill="#1a1a1a">10.244.1.9</text>
<rect x="280" y="360" width="140" height="60" rx="8" fill="#f0f0f0" stroke="#999"/>
<text x="350" y="385.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Client Pod</text>
<text x="350" y="402.5" text-anchor="middle" font-size="11" fill="#1a1a1a">inside the cluster</text>
<rect x="470" y="360" width="150" height="60" rx="8" fill="#e8f0fe" stroke="#4a6fa5"/>
<text x="545" y="385.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">CoreDNS</text>
<text x="545" y="402.5" text-anchor="middle" font-size="11" fill="#1a1a1a">cluster DNS</text>
<text x="123.76" y="448" text-anchor="start" font-size="11" fill="#1a1a1a">request to Pod 1</text>
<text x="256.32" y="448" text-anchor="start" font-size="11" fill="#1a1a1a">request to Pod 2</text>
<text x="388.88" y="448" text-anchor="start" font-size="11" fill="#1a1a1a">request to Pod 3</text>
<text x="521.44" y="448" text-anchor="start" font-size="11" fill="#1a1a1a">response</text>
<text x="604.72" y="448" text-anchor="start" font-size="11" fill="#1a1a1a">DNS question</text>
<text x="712.64" y="448" text-anchor="start" font-size="11" fill="#1a1a1a">DNS answer</text>
<rect x="127" y="167" width="116" height="66" rx="10" fill="none" stroke="#d9534f" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.2496;0.3004;0.453;0.5038;1" dur="3.9336s" repeatCount="indefinite"/></rect>
<rect x="277" y="167" width="146" height="66" rx="10" fill="none" stroke="#d9534f" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.6309;0.6818;0.8343;0.8852;1" dur="3.9336s" repeatCount="indefinite"/></rect>
<rect x="467" y="167" width="156" height="66" rx="10" fill="none" stroke="#d9534f" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.0816;0.1324;0.285;0.3358;1" dur="3.9336s" repeatCount="indefinite"/></rect>
<rect x="697" y="57" width="186" height="62" rx="10" fill="none" stroke="#d9534f" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.6949;0.7458;0.8983;0.9492;1" dur="3.9336s" repeatCount="indefinite"/></rect>
<rect x="697" y="169" width="186" height="62" rx="10" fill="none" stroke="#e08a1e" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.5053;0.5574;0.7136;0.7657;1" dur="3.8409s" repeatCount="indefinite"/></rect>
<rect x="697" y="281" width="186" height="62" rx="10" fill="none" stroke="#8e44ad" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.3414;0.3921;0.5441;0.5947;1" dur="3.948s" repeatCount="indefinite"/></rect>
<rect x="467" y="357" width="156" height="66" rx="10" fill="none" stroke="#2f6fdd" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.2226;0.3781;0.8445;1;1" dur="1.2864s" repeatCount="indefinite"/></rect>
<rect x="277" y="357" width="146" height="66" rx="10" fill="none" stroke="#17a2b8" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0;1;1;0;0" keyTimes="0;0.523;0.6784;0.8445;1;1;1;1;1;1" dur="1.2864s" repeatCount="indefinite"/></rect>
<g opacity="0"><animateMotion dur="7.8671s" begin="-0s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.8729;1" path="M55 190 L185 190 L350 190 L545 190 L790 88"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0318;0.8411;0.8729;1" dur="7.8671s" begin="-0s" repeatCount="indefinite"/><circle r="7" fill="#d9534f" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0127;0.5535;0.5662;1" dur="7.8671s" repeatCount="indefinite"/>shop.example.com/orders</text><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.5662;0.5789;0.8602;0.8729;1" dur="7.8671s" repeatCount="indefinite"/>DNAT to Pod 1</text></g>
<g opacity="0"><animateMotion dur="7.8671s" begin="-3.9336s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.8729;1" path="M55 190 L185 190 L350 190 L545 190 L790 88"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0318;0.8411;0.8729;1" dur="7.8671s" begin="-3.9336s" repeatCount="indefinite"/><circle r="7" fill="#d9534f" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="7.6818s" begin="-0.7s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.8698;1" path="M55 190 L185 190 L350 190 L545 190 L790 190"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0325;0.8373;0.8698;1" dur="7.6818s" begin="-0.7s" repeatCount="indefinite"/><circle r="7" fill="#e08a1e" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0.7s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.013;0.5669;0.5799;1" dur="7.6818s" repeatCount="indefinite"/>next request</text><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0.7s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.5799;0.5929;0.8568;0.8698;1" dur="7.6818s" repeatCount="indefinite"/>DNAT to Pod 2</text></g>
<g opacity="0"><animateMotion dur="7.6818s" begin="-4.5409s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.8698;1" path="M55 190 L185 190 L350 190 L545 190 L790 190"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0325;0.8373;0.8698;1" dur="7.6818s" begin="-4.5409s" repeatCount="indefinite"/><circle r="7" fill="#e08a1e" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="7.896s" begin="-1.4s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.8734;1" path="M55 190 L185 190 L350 190 L545 190 L790 300"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0317;0.8417;0.8734;1" dur="7.896s" begin="-1.4s" repeatCount="indefinite"/><circle r="7" fill="#8e44ad" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-1.4s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0127;0.5515;0.5642;1" dur="7.896s" repeatCount="indefinite"/>another user</text><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-1.4s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.5642;0.5768;0.8607;0.8734;1" dur="7.896s" repeatCount="indefinite"/>DNAT to Pod 3</text></g>
<g opacity="0"><animateMotion dur="7.896s" begin="-5.348s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.8734;1" path="M55 190 L185 190 L350 190 L545 190 L790 300"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0317;0.8417;0.8734;1" dur="7.896s" begin="-5.348s" repeatCount="indefinite"/><circle r="7" fill="#8e44ad" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="7.915s" begin="-0.3s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.8737;1" path="M790 100 L545 215 L350 215 L185 215 L55 215"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0316;0.8421;0.8737;1" dur="7.915s" begin="-0.3s" repeatCount="indefinite"/><circle r="7" fill="#2e9b5f" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0.3s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0126;0.861;0.8737;1" dur="7.915s" repeatCount="indefinite"/>response</text></g>
<g opacity="0"><animateMotion dur="7.915s" begin="-4.2575s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.8737;1" path="M790 100 L545 215 L350 215 L185 215 L55 215"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0316;0.8421;0.8737;1" dur="7.915s" begin="-4.2575s" repeatCount="indefinite"/><circle r="7" fill="#2e9b5f" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="2.5727s" begin="-0s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.689;1" path="M350 390 L545 390"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0551;0.6339;0.689;1" dur="2.5727s" begin="-0s" repeatCount="indefinite"/><circle r="7" fill="#2f6fdd" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0389;0.6502;0.689;1" dur="2.5727s" repeatCount="indefinite"/>orders.default.svc?</text></g>
<g opacity="0"><animateMotion dur="2.5727s" begin="-1.2864s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.689;1" path="M350 390 L545 390"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0551;0.6339;0.689;1" dur="2.5727s" begin="-1.2864s" repeatCount="indefinite"/><circle r="7" fill="#2f6fdd" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="2.5727s" begin="-0.9s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.689;1" path="M545 405 L350 405"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0551;0.6339;0.689;1" dur="2.5727s" begin="-0.9s" repeatCount="indefinite"/><circle r="7" fill="#17a2b8" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0.9s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0389;0.6502;0.689;1" dur="2.5727s" repeatCount="indefinite"/>10.96.0.42</text></g>
<g opacity="0"><animateMotion dur="2.5727s" begin="-2.1864s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.689;1" path="M545 405 L350 405"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0551;0.6339;0.689;1" dur="2.5727s" begin="-2.1864s" repeatCount="indefinite"/><circle r="7" fill="#17a2b8" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="5.2751s" begin="-0.5s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.7725;1" path="M400 360 L545 235 L790 312"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0474;0.7251;0.7725;1" dur="5.2751s" begin="-0.5s" repeatCount="indefinite"/><circle r="7" fill="#e08a1e" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0.5s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.019;0.7536;0.7725;1" dur="5.2751s" repeatCount="indefinite"/>to ClusterIP</text><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0.5s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.7725;0.7725;0.7725;0.7725;1" dur="5.2751s" repeatCount="indefinite"/>Pod chosen</text></g>
<g opacity="0"><animateMotion dur="5.2751s" begin="-3.1375s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.7725;1" path="M400 360 L545 235 L790 312"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0474;0.7251;0.7725;1" dur="5.2751s" begin="-3.1375s" repeatCount="indefinite"/><circle r="7" fill="#e08a1e" stroke="#ffffff" stroke-width="2"/></g>
</svg>

**Answer:** A Service is a stable name and IP in front of a changing set
of Pods.

- **Selector:** the Service finds its Pods by label. The list of ready
  Pod IPs is kept in **EndpointSlices**.
- **Only Ready Pods** are in the list. This is how readiness probes
  protect users. See [Probes](kubernetes-workloads-and-probes.md#5-what-are-liveness-readiness-and-startup-probes).
- **A Service is not a process.** The ClusterIP exists only as kernel
  rules written by **kube-proxy** on every node. Each new connection is
  rewritten (DNAT) to one of the ready Pod IPs.

| Type | What you get | Use for |
|---|---|---|
| **ClusterIP** (default) | A virtual IP reachable only inside the cluster | Service to service traffic |
| **NodePort** | A port (30000-32767) opened on every node, plus a ClusterIP | Simple tests, or as a building block for a load balancer |
| **LoadBalancer** | A cloud load balancer in front of the nodes or Pods, plus the above | Exposing one Service to the internet. On AWS this is an NLB |
| **ExternalName** | A DNS alias (CNAME) to an outside name | Pointing a cluster name at an external service |
| **Headless** (`clusterIP: None`) | No virtual IP. DNS returns the Pod IPs directly | StatefulSets, client-side load balancing |

```yaml
apiVersion: v1
kind: Service
metadata: { name: orders, namespace: shop }
spec:
  selector: { app: orders }        # must match the Pod labels exactly
  ports:
    - port: 80                     # the Service's port
      targetPort: 8000             # the container's port
```

- **`port` vs `targetPort`:** a frequent mix-up. Clients use `port`.
  Traffic arrives at the container on `targetPort`.
- **Load balancing is per connection,** not per request. A long-lived
  connection (gRPC, HTTP/2) stays on one Pod, so scaling out can leave
  new Pods idle. Use a proxy or client-side balancing for those.
- **Session affinity** (`sessionAffinity: ClientIP`) pins a client to a
  Pod, but it is best avoided. Keep Pods stateless.

## 3. "How does service discovery and DNS work?"

**Answer:** CoreDNS, the cluster's DNS server, turns Service names into
ClusterIPs.

- **Name format:** `service.namespace.svc.cluster.local`. Inside the
  same namespace, `orders` is enough. From another namespace, use
  `orders.shop`.
- **How:** each Pod's `/etc/resolv.conf` points at CoreDNS and has
  search domains, so short names expand automatically.
- **`ndots:5` cost:** a name with fewer than 5 dots (like
  `api.example.com`) is first tried with each search suffix, causing
  several wasted lookups. In busy clusters, use fully qualified names
  with a trailing dot, or lower `ndots`, to cut DNS load and latency.
- **DNS is a common failure point.** CoreDNS under-provisioned, or a
  NetworkPolicy blocking port 53, shows up as random slowness or
  timeouts. See [Troubleshooting](troubleshooting-kubernetes.md).
- **Headless Services** return the individual Pod IPs, so a client can
  talk to a specific Pod (for example `db-0`).
- **Environment variables** for Services also exist but depend on
  creation order. Prefer DNS.

## 4. "How do I expose HTTP traffic to the outside: Ingress or Gateway API?"

**Answer:** Put one smart HTTP router in front, instead of one load
balancer per Service. Use Gateway API for new work.

- **Ingress:** the older object. It maps hosts and paths to Services
  (`shop.example.com/orders` to the `orders` Service). A separate
  **ingress controller** (a Pod running NGINX, Envoy, an AWS ALB
  controller...) does the actual routing. The Ingress API is stable but
  no longer evolving.
- **Annotations are the weak spot:** each controller uses its own,
  so Ingress configs are hard to move between controllers.
- **Gateway API:** the newer standard. It splits roles into separate
  objects: **GatewayClass** (which controller), **Gateway** (listeners,
  owned by the platform team) and **HTTPRoute** (routing rules, owned by
  app teams). It supports header matching, weighted traffic splits and
  more without custom annotations.
- **Retirement notice:** the community **ingress-nginx** controller was
  scheduled to stop receiving releases and security fixes in March 2026.
  Existing installs keep working, but new designs should pick a
  maintained controller and favor Gateway API. Check the
  [Kubernetes announcement](https://kubernetes.io/blog/2025/11/11/ingress-nginx-retirement/).
- **On EKS:** the AWS Load Balancer Controller turns Ingress objects
  into ALBs and LoadBalancer Services into NLBs. See
  [AWS Load Balancer Controller](../../cloud/aws/containers-and-serverless/container-orchestration-ecs-eks.md#aws-load-balancer-controller)
  and [Load Balancing & DNS](../../cloud/aws/compute/load-balancing-and-dns.md).
- **TLS** is terminated at the router, usually with certificates
  managed by cert-manager or the cloud.

```yaml
apiVersion: gateway.networking.k8s.io/v1
kind: HTTPRoute
metadata: { name: orders, namespace: shop }
spec:
  parentRefs: [{ name: public-gateway }]     # the Gateway this attaches to
  hostnames: ["shop.example.com"]
  rules:
    - matches: [{ path: { type: PathPrefix, value: /orders } }]
      backendRefs: [{ name: orders, port: 80 }]
```

## 5. "How do I restrict which Pods can talk to which?"

**Answer:** With NetworkPolicy. By default, every Pod can reach every
other Pod.

- **Default is allow-all.** A cluster with no policies has a flat network.
- **How policies work:** a policy selects Pods. Once a Pod is selected
  for a direction (ingress or egress), only traffic the policies *allow*
  is permitted for it. Policies only add allows, never deny rules.
- **Needs enforcement:** the CNI plugin must support NetworkPolicy
  (Calico, Cilium, and the AWS VPC CNI with network policy enabled). A
  policy applied on a plugin that ignores it does nothing, silently.
- **Common pattern:** a default deny, then explicit allows.

```yaml
# Only Pods labelled app=frontend may reach the api Pods, on port 8000
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata: { name: api-from-frontend, namespace: shop }
spec:
  podSelector: { matchLabels: { app: api } }
  policyTypes: [Ingress]
  ingress:
    - from: [{ podSelector: { matchLabels: { app: frontend } } }]
      ports: [{ port: 8000 }]
```

- **Egress gotcha:** if you deny egress, you must allow DNS (port 53 to
  CoreDNS), or every name lookup fails.
- **Layers of defense:** NetworkPolicy works inside the cluster. AWS
  security groups work at the VPC level. Use both. See
  [Security Groups, Gateways & Flow Logs](../../cloud/aws/networking/vpc-security-groups-and-flow-logs.md).

## 6. "A Service is not reachable. How do I debug it?"

**Answer:** Walk from the Pod outward and test one layer at a time.

1. **Is the Pod Ready?** `kubectl get pods`. Not Ready means no traffic.
2. **Does the Service have endpoints?** `kubectl get endpointslices -l
   kubernetes.io/service-name=orders`. Empty usually means the selector
   does not match the Pod labels, or no Pod is Ready.
3. **Does the app listen on `targetPort`, on `0.0.0.0`?** (Same
   loopback trap as in Docker.)
4. **Can you reach it by Pod IP?** From a debug Pod, `curl POD_IP:8000`.
   If this works but the Service fails, the problem is the Service
   definition.
5. **Does DNS resolve?** `nslookup orders.shop`.
6. **Does a NetworkPolicy block it?** Check policies in both
   namespaces, including egress.

## 7. Interview Questions You're Likely to Get Asked

**Services**

- "What is a Service, and is it a load balancer process?" — expects a
  stable virtual IP implemented as kernel rules by kube-proxy (§2).
- "ClusterIP vs NodePort vs LoadBalancer?" — expects the §2 table.
- "A Service has no endpoints. Why?" — expects a selector mismatch or no
  Ready Pods (§2, §6).

**Routing and policy**

- "Ingress vs Gateway API?" — expects Gateway API's role split and
  portability (§4).
- "How would you stop the frontend from talking to the database?" —
  expects NetworkPolicy with an enforcing CNI, and the DNS egress
  gotcha (§5).
- "Why might DNS be slow in a big cluster?" — expects `ndots:5` and
  CoreDNS capacity (§3).

## Code Samples

No dedicated code samples for this page. Useful commands:

```bash
kubectl get svc,endpointslices -n shop
kubectl run net-debug --rm -it --image=nicolaka/netshoot -n shop -- sh
#   inside: nslookup orders ; curl -v http://orders ; curl http://POD_IP:8000
kubectl describe networkpolicy -n shop
```
