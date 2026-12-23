---
title: "Docker Networking: Bridges, Port Publishing & Container DNS"
---

# Docker Networking: Bridges, Port Publishing & Container DNS

!!! tip "New to networking?"
    This page assumes the basics. Start with [Network Layers](../../computer-science/networking-fundamentals/network-layers-osi-and-tcp-ip.md), [IP, Routing & NAT](../../computer-science/networking-fundamentals/ip-addressing-routing-and-nat.md) in [Networking Fundamentals](../../computer-science/networking-fundamentals/network-layers-osi-and-tcp-ip.md).

How a container gets an IP address, how two containers find each other,
and what `-p 8080:80` really does to the host. Most "I cannot reach my
container" problems are explained by the pictures on this page. Builds
on [Production Container Images](docker-production-images.md#namespaces-what-the-process-is-allowed-to-see)
(network namespaces). Compose networking is in [Compose in Depth](docker-compose-in-depth.md).

## 1. "How does a container get network access?"

**Answer:** Each container has its own network namespace, connected to a
virtual switch on the host by a virtual cable.

<svg viewBox="0 0 860 380" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Live view of container networking: an outbound request with NAT, its reply, an inbound published-port request and container to container traffic, all at once" style="width:100%;max-width:860px;height:auto;display:block;margin:0 auto;font-family:sans-serif">
<rect x="4" y="4" width="764" height="300" rx="10" fill="#fafafa" stroke="#bbb"/>
<circle cx="66.16" cy="326" r="6" fill="#d9534f" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="328.08" cy="326" r="6" fill="#2f6fdd" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="423.68" cy="326" r="6" fill="#2e9b5f" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="642.48" cy="326" r="6" fill="#e08a1e" stroke="#ffffff" stroke-width="1.5"/>
<path d="M105 126 L105 190" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M305 126 L305 190" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M380 214 L440 214" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M600 214 L640 214" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M736 214 L780 214" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M105 88 L105 205 L520 205 L688 205 L818 205" fill="none" stroke="#d9534f" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M818 223 L688 223 L520 223 L105 223 L105 100" fill="none" stroke="#2f6fdd" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M818 232 L688 232 L520 232 L305 232 L305 88" fill="none" stroke="#2e9b5f" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M130 126 L130 214 L280 214 L280 126" fill="none" stroke="#e08a1e" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<rect x="30" y="50" width="150" height="76" rx="8" fill="#fff4e0" stroke="#b9822f"/>
<text x="105" y="83.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Container A</text>
<text x="105" y="100.5" text-anchor="middle" font-size="11" fill="#1a1a1a">eth0 172.17.0.2</text>
<rect x="230" y="50" width="150" height="76" rx="8" fill="#fff4e0" stroke="#b9822f"/>
<text x="305" y="83.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Container B</text>
<text x="305" y="100.5" text-anchor="middle" font-size="11" fill="#1a1a1a">eth0 172.17.0.3</text>
<rect x="30" y="190" width="350" height="48" rx="8" fill="#e8f0fe" stroke="#4a6fa5"/>
<text x="205" y="209.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">docker0 bridge</text>
<text x="205" y="226.5" text-anchor="middle" font-size="11" fill="#1a1a1a">virtual switch 172.17.0.1</text>
<rect x="440" y="170" width="160" height="88" rx="8" fill="#e6f4ea" stroke="#3f8f5a"/>
<text x="520" y="201" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">NAT rules</text>
<text x="520" y="218" text-anchor="middle" font-size="11" fill="#1a1a1a">iptables / nftables</text>
<text x="520" y="235" text-anchor="middle" font-size="11" fill="#1a1a1a">rewrite addresses</text>
<rect x="640" y="180" width="96" height="68" rx="8" fill="#f0f0f0" stroke="#999"/>
<text x="688" y="209.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Host NIC</text>
<text x="688" y="226.5" text-anchor="middle" font-size="11" fill="#1a1a1a">203.0.113.10</text>
<rect x="780" y="180" width="76" height="68" rx="8" fill="#ffffff" stroke="#555"/>
<text x="818" y="218" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Internet</text>
<text x="20" y="26" text-anchor="start" font-size="13" font-weight="bold" fill="#1a1a1a">Docker host</text>
<text x="112" y="162" text-anchor="start" font-size="10" fill="#4a6fa5">veth</text>
<text x="312" y="162" text-anchor="start" font-size="10" fill="#4a6fa5">veth</text>
<text x="76.16" y="330" text-anchor="start" font-size="11" fill="#1a1a1a">A sends out (source rewritten by NAT)</text>
<text x="338.08" y="330" text-anchor="start" font-size="11" fill="#1a1a1a">reply to A</text>
<text x="433.68" y="330" text-anchor="start" font-size="11" fill="#1a1a1a">request to published port 8080</text>
<text x="652.48" y="330" text-anchor="start" font-size="11" fill="#1a1a1a">A talks to B (no NAT)</text>
<text x="430" y="354" text-anchor="middle" font-size="11" fill="#555">All four flows run at the same time. Colors show which flow a packet belongs to.</text>
<rect x="27" y="47" width="156" height="82" rx="10" fill="none" stroke="#d9534f" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0;1;1;0;0" keyTimes="0;0;0.0702;0.2106;0.2809;0.9298;1;1;1;1" dur="2.8485s" repeatCount="indefinite"/></rect>
<rect x="437" y="167" width="166" height="94" rx="10" fill="none" stroke="#d9534f" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.6277;0.6979;0.9085;0.9787;1" dur="2.8485s" repeatCount="indefinite"/></rect>
<rect x="777" y="177" width="82" height="74" rx="10" fill="none" stroke="#d9534f" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.5787;0.6489;0.8596;0.9298;1" dur="2.8485s" repeatCount="indefinite"/></rect>
<rect x="227" y="47" width="156" height="82" rx="10" fill="none" stroke="#2e9b5f" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.4941;0.5802;0.8383;0.9244;1" dur="2.3242s" repeatCount="indefinite"/></rect>
<g opacity="0"><animateMotion dur="8.5455s" begin="-0s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.883;1" path="M105 88 L105 205 L520 205 L688 205 L818 205"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0293;0.8537;0.883;1" dur="8.5455s" begin="-0s" repeatCount="indefinite"/><circle r="7" fill="#d9534f" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0117;0.733;0.7447;1" dur="8.5455s" repeatCount="indefinite"/>src 172.17.0.2</text><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.7447;0.7564;0.8713;0.883;1" dur="8.5455s" repeatCount="indefinite"/>src 203.0.113.10</text></g>
<g opacity="0"><animateMotion dur="8.5455s" begin="-2.8485s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.883;1" path="M105 88 L105 205 L520 205 L688 205 L818 205"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0293;0.8537;0.883;1" dur="8.5455s" begin="-2.8485s" repeatCount="indefinite"/><circle r="7" fill="#d9534f" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="8.5455s" begin="-5.697s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.883;1" path="M105 88 L105 205 L520 205 L688 205 L818 205"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0293;0.8537;0.883;1" dur="8.5455s" begin="-5.697s" repeatCount="indefinite"/><circle r="7" fill="#d9534f" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="8.6s" begin="-1.2s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.8837;1" path="M818 223 L688 223 L520 223 L105 223 L105 100"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0291;0.8547;0.8837;1" dur="8.6s" begin="-1.2s" repeatCount="indefinite"/><circle r="7" fill="#2f6fdd" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-1.2s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0116;0.7421;0.7537;1" dur="8.6s" repeatCount="indefinite"/>dst 203.0.113.10</text><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-1.2s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.7537;0.7653;0.8721;0.8837;1" dur="8.6s" repeatCount="indefinite"/>dst 172.17.0.2</text></g>
<g opacity="0"><animateMotion dur="8.6s" begin="-4.0667s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.8837;1" path="M818 223 L688 223 L520 223 L105 223 L105 100"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0291;0.8547;0.8837;1" dur="8.6s" begin="-4.0667s" repeatCount="indefinite"/><circle r="7" fill="#2f6fdd" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="8.6s" begin="-6.9333s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.8837;1" path="M818 223 L688 223 L520 223 L105 223 L105 100"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0291;0.8547;0.8837;1" dur="8.6s" begin="-6.9333s" repeatCount="indefinite"/><circle r="7" fill="#2f6fdd" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="6.9727s" begin="-2.3s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.8566;1" path="M818 232 L688 232 L520 232 L305 232 L305 88"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0359;0.8207;0.8566;1" dur="6.9727s" begin="-2.3s" repeatCount="indefinite"/><circle r="7" fill="#2e9b5f" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-2.3s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0143;0.6545;0.6688;1" dur="6.9727s" repeatCount="indefinite"/>host:8080</text><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-2.3s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.6688;0.6832;0.8422;0.8566;1" dur="6.9727s" repeatCount="indefinite"/>172.17.0.3:80</text></g>
<g opacity="0"><animateMotion dur="6.9727s" begin="-4.6242s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.8566;1" path="M818 232 L688 232 L520 232 L305 232 L305 88"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0359;0.8207;0.8566;1" dur="6.9727s" begin="-4.6242s" repeatCount="indefinite"/><circle r="7" fill="#2e9b5f" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="6.9727s" begin="-6.9485s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.8566;1" path="M818 232 L688 232 L520 232 L305 232 L305 88"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0359;0.8207;0.8566;1" dur="6.9727s" begin="-6.9485s" repeatCount="indefinite"/><circle r="7" fill="#2e9b5f" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="4.8222s" begin="-0.4s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.7512;1" path="M130 126 L130 214 L280 214 L280 126"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0518;0.6993;0.7512;1" dur="4.8222s" begin="-0.4s" repeatCount="indefinite"/><circle r="7" fill="#e08a1e" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0.4s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0207;0.7304;0.7512;1" dur="4.8222s" repeatCount="indefinite"/>A to B</text></g>
<g opacity="0"><animateMotion dur="4.8222s" begin="-2.8111s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.7512;1" path="M130 126 L130 214 L280 214 L280 126"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0518;0.6993;0.7512;1" dur="4.8222s" begin="-2.8111s" repeatCount="indefinite"/><circle r="7" fill="#e08a1e" stroke="#ffffff" stroke-width="2"/></g>
</svg>

- **Network namespace:** the container's private network stack (own
  interfaces, routes, ports). See the namespace section on the previous
  page.
- **veth pair (virtual Ethernet):** a virtual cable with two ends. One
  end is `eth0` inside the container, the other is attached to a bridge
  on the host.
- **Bridge:** a virtual switch in the kernel. Containers on the same
  bridge talk directly by IP address.
- **Outbound traffic:** the host rewrites the source address to its own
  (NAT: Network Address Translation, via a `MASQUERADE` rule) so replies
  find their way back.
- **Inbound traffic** exists only if you publish a port (section 3).

## 2. "What network types does Docker offer?"

**Answer:** Pick by how much isolation or speed you need. Bridge is the
default and right for most things.

| Driver | What it does | Use for |
|---|---|---|
| **bridge** | Private virtual network on one host (the default) | Almost everything on one machine |
| **host** | No separate network namespace. Container uses the host's network directly | Max network speed, or many ports. Gives up isolation, and port clashes with the host become possible |
| **none** | Loopback only | Jobs that must have no network |
| **overlay** | Virtual network spanning several hosts (VXLAN, Virtual Extensible LAN, tunnels) | Docker Swarm. Kubernetes uses CNI (Container Network Interface) plugins instead |
| **macvlan / ipvlan** | Container gets its own address on the physical LAN | Legacy apps that must look like a real machine on the network |
| **container:NAME** | Share another container's network namespace | Debug sidecars (see [Troubleshooting](troubleshooting-and-debugging-containers.md)) |

- **Note:** host mode works as described on Linux. Docker Desktop on
  macOS and Windows runs a VM, so the "host" is that VM.

## 3. "What does -p 8080:80 actually do?"

**Answer:** It adds a rule on the host that forwards traffic from host
port 8080 to the container's port 80.

- **Mechanism:** a DNAT (Destination NAT) rule changes the destination
  of packets arriving on host port 8080 to `container-IP:80`. A helper
  process, `docker-proxy`, handles some cases such as connections from
  the host to itself.
- **Format:** `-p HOST_PORT:CONTAINER_PORT`. Add an address to limit who
  can connect: `-p 127.0.0.1:8080:80` listens on the host's loopback
  only.
- **`EXPOSE` in a Dockerfile is documentation only.** It does not open
  or publish anything. `-p` (or `-P` for all exposed ports) does.
- **Security trap:** `-p 8080:80` binds to **all** interfaces
  (`0.0.0.0`) and Docker writes its own firewall rules. These can bypass
  host firewalls such as `ufw`. A "blocked" port may still be open to
  the internet. Bind to `127.0.0.1` for anything private, and check
  `docker ps` and your cloud security group. See
  [Security Groups, Gateways & Flow Logs](../../cloud/aws/networking/vpc-security-groups-and-flow-logs.md).

## 4. "How do containers find each other by name?"

**Answer:** On a user-defined bridge network, Docker runs a small DNS
(Domain Name System) server that resolves container names.

```bash
docker network create appnet
docker run -d --name db  --network appnet postgres:17
docker run -d --name api --network appnet -e DB_HOST=db myapi:1.0
# Inside "api", the name "db" resolves to the database container's IP
docker exec api getent hosts db
```

- **User-defined bridge:** automatic name resolution through Docker's
  embedded DNS (at `127.0.0.11` inside the container), and better
  isolation, since only containers on that network can talk.
- **Default `bridge` network (`docker0`):** no automatic names. Only the
  legacy `--link` flag adds them. Avoid the default bridge for
  anything but quick tests.
- **Use the container's own port**, not the published one, when talking
  container to container. `db:5432`, not `localhost:5432`.
- **Aliases:** `--network-alias` gives a container extra names. A
  Compose service name works the same way.
- **Several networks:** a container can join more than one. Put a
  database only on a "backend" network, with the API on both
  "frontend" and "backend".

## 5. "Why can I not reach my app even though the container is running?"

**Answer:** Work from the app outward. Four causes cover most cases.

- **App listens on `127.0.0.1` inside the container.** Loopback inside
  a container is private to it, so the published port cannot reach the
  app. Bind to `0.0.0.0`. (Examples: `uvicorn --host 0.0.0.0`, Flask
  `host="0.0.0.0"`.)
- **Port not published, or published on the wrong side.** Check
  `docker port NAME` and `docker ps`. The container side must match the
  port the app listens on.
- **Wrong network.** Two containers on different networks cannot
  resolve or reach each other. Check `docker network inspect NAME`.
- **`localhost` confusion.** From inside a container, `localhost` is the
  container. To reach the host, use `host.docker.internal` (built in on
  Docker Desktop; on Linux add
  `--add-host=host.docker.internal:host-gateway`).
- **Tools:** `docker exec NAME ss -ltnp` (what is listening),
  `docker exec NAME getent hosts OTHER` (DNS), and
  `docker network inspect NAME` (who is attached, which subnet).

## 6. "How does this relate to AWS and Kubernetes networking?"

**Answer:** Same ideas, different plumbing. Each container still gets
its own network namespace.

- **ECS with `awsvpc`:** each task gets its own ENI (Elastic Network
  Interface) and VPC IP address, so security groups apply per task.
  See [`awsvpc` Networking](../../cloud/aws/containers-and-serverless/container-orchestration-ecs-eks.md#awsvpc-networking).
- **Kubernetes:** a CNI plugin gives every Pod its own IP, reachable from
  other Pods without NAT. The bridge-and-NAT model above is the
  single-host Docker version of that idea. See
  [How a Service Actually Reaches a Pod](../../cloud/aws/containers-and-serverless/container-orchestration-ecs-eks.md#how-a-service-actually-reaches-a-pod).
- **Subnet clashes:** Docker's default `172.17.0.0/16` can overlap with
  a corporate VPN or a VPC range. Change it with `bip` and
  `default-address-pools` in `daemon.json`. See
  [VPC & Subnet Design](../../cloud/aws/networking/aws-networking-vpc.md).

## 7. Interview Questions You're Likely to Get Asked

**Fundamentals**

- "How does a container get an IP address?" — expects network
  namespace, veth pair, bridge (§1).
- "Bridge vs host vs overlay?" — expects the table in §2.

**Ports and names**

- "What does `-p 8080:80` do? What does `EXPOSE` do?" — expects DNAT
  forwarding; `EXPOSE` is documentation only (§3).
- "Why can two containers resolve each other on a custom network but
  not the default one?" — expects embedded DNS on user-defined bridges
  (§4).

**Debugging**

- "Container is up, port is published, still nothing. Why?" — expects
  the app bound to `127.0.0.1` (§5).
- "Is `-p 5432:5432` safe on a server?" — expects it binds all
  interfaces and bypasses `ufw`; bind to `127.0.0.1` or do not publish
  (§3).

## Code Samples

No dedicated code samples for this page. Run the snippets in §4 on any
machine with Docker.
