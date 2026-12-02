---
title: "Docker Networking: Bridges, Port Publishing & Container DNS"
---

# Docker Networking: Bridges, Port Publishing & Container DNS

How a container gets an IP address, how two containers find each other,
and what `-p 8080:80` really does to the host. Most "I cannot reach my
container" problems are explained by the pictures on this page. Builds
on [Production Container Images](docker-production-images.md#namespaces-what-the-process-is-allowed-to-see)
(network namespaces). Compose networking is in [Compose in Depth](docker-compose-in-depth.md).

## 1. "How does a container get network access?"

**Answer:** Each container has its own network namespace, connected to a
virtual switch on the host by a virtual cable.

<svg viewBox="0 0 860 360" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Live view of container networking: an outbound request with NAT, its reply, an inbound published-port request, and container to container traffic" style="width:100%;max-width:860px;height:auto;font-family:sans-serif;display:block;margin:0 auto">
<rect x="4" y="4" width="764" height="300" rx="10" fill="#fafafa" stroke="#bbb"/>
<text x="20" y="26" text-anchor="start" font-size="13" font-weight="bold" fill="#1a1a1a">Docker host</text>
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
<text x="112" y="162" text-anchor="start" font-size="10" fill="#4a6fa5">veth</text>
<text x="312" y="162" text-anchor="start" font-size="10" fill="#4a6fa5">veth</text>
<path d="M105 126 L105 190" fill="none" stroke="#8a98ab" stroke-width="2" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M305 126 L305 190" fill="none" stroke="#8a98ab" stroke-width="2" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M380 214 L440 214" fill="none" stroke="#8a98ab" stroke-width="2" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M600 214 L640 214" fill="none" stroke="#8a98ab" stroke-width="2" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M736 214 L780 214" fill="none" stroke="#8a98ab" stroke-width="2" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<rect x="27" y="47" width="156" height="82" rx="10" fill="none" stroke="#f5a623" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0;1;1;0;0;1;1;0;0" keyTimes="0;0.0038;0.0115;0.0385;0.0462;0.5689;0.5766;0.6035;0.6112;0.8269;0.8346;0.8615;0.8692;1" dur="26s" repeatCount="indefinite"/></rect>
<rect x="227" y="47" width="156" height="82" rx="10" fill="none" stroke="#f5a623" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0;1;1;0;0" keyTimes="0;0.8048;0.8125;0.8394;0.8471;0.9718;0.9795;0.9923;1;1" dur="26s" repeatCount="indefinite"/></rect>
<rect x="27" y="187" width="356" height="54" rx="10" fill="none" stroke="#f5a623" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0;1;1;0;0;1;1;0;0;1;1;0;0" keyTimes="0;0.0442;0.0519;0.0788;0.0865;0.5285;0.5362;0.5631;0.5708;0.7644;0.7721;0.799;0.8067;0.8673;0.875;0.9019;0.9096;1" dur="26s" repeatCount="indefinite"/></rect>
<rect x="437" y="167" width="166" height="94" rx="10" fill="none" stroke="#f5a623" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0;1;1;0;0;1;1;0;0" keyTimes="0;0.1772;0.1849;0.2119;0.2196;0.3955;0.4032;0.4301;0.4378;0.6955;0.7032;0.7301;0.7378;1" dur="26s" repeatCount="indefinite"/></rect>
<rect x="637" y="177" width="102" height="74" rx="10" fill="none" stroke="#f5a623" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0;1;1;0;0;1;1;0;0" keyTimes="0;0.2311;0.2388;0.2657;0.2734;0.3417;0.3494;0.3763;0.384;0.6417;0.6494;0.6763;0.684;1" dur="26s" repeatCount="indefinite"/></rect>
<rect x="777" y="177" width="82" height="74" rx="10" fill="none" stroke="#f5a623" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0;1;1;0;0" keyTimes="0;0.2728;0.2804;0.3346;0.3423;0.6;0.6077;0.6346;0.6423;1" dur="26s" repeatCount="indefinite"/></rect>
<text x="430" y="334" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.0115;0.0192;0.1769;0.1846;1" dur="26s" repeatCount="indefinite"/>1. Container A sends a request out. Its source address is private (172.17.0.2)</text>
<text x="430" y="334" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.1846;0.1923;0.2769;0.2846;1" dur="26s" repeatCount="indefinite"/>2. NAT rewrites the source to the host's address, so the internet can reply</text>
<text x="430" y="334" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.3077;0.3154;0.4;0.4077;1" dur="26s" repeatCount="indefinite"/>3. The reply arrives at the host's public address</text>
<text x="430" y="334" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.4077;0.4154;0.5769;0.5846;1" dur="26s" repeatCount="indefinite"/>4. NAT maps it back to container A and the bridge delivers it</text>
<text x="430" y="334" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.6077;0.6154;0.7;0.7077;1" dur="26s" repeatCount="indefinite"/>5. A request arrives for published port 8080 on the host</text>
<text x="430" y="334" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.7077;0.7154;0.8077;0.8154;1" dur="26s" repeatCount="indefinite"/>6. DNAT rewrites the destination to container B, port 80</text>
<text x="430" y="334" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.8346;0.8423;0.9769;0.9846;1" dur="26s" repeatCount="indefinite"/>7. A talks to B straight through the bridge. No NAT is involved</text>
<g opacity="0"><animateMotion dur="26s" repeatCount="indefinite" calcMode="linear" keyPoints="0;0;1;1" keyTimes="0;0.0115;0.1849;1" path="M105 88 L105 214 L520 214"/><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.0115;0.0173;0.1792;0.1849;1" dur="26s" repeatCount="indefinite"/><circle r="7" fill="#d9534f" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke">src 172.17.0.2</text></g>
<g opacity="0"><animateMotion dur="26s" repeatCount="indefinite" calcMode="linear" keyPoints="0;0;1;1" keyTimes="0;0.1849;0.2804;1" path="M520 214 L688 214 L818 214"/><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.1849;0.1907;0.2747;0.2804;1" dur="26s" repeatCount="indefinite"/><circle r="7" fill="#d9534f" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke">src 203.0.113.10</text></g>
<g opacity="0"><animateMotion dur="26s" repeatCount="indefinite" calcMode="linear" keyPoints="0;0;1;1" keyTimes="0;0.3077;0.4032;1" path="M818 214 L688 214 L520 214"/><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.3077;0.3135;0.3974;0.4032;1" dur="26s" repeatCount="indefinite"/><circle r="7" fill="#2f6fdd" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke">dst 203.0.113.10</text></g>
<g opacity="0"><animateMotion dur="26s" repeatCount="indefinite" calcMode="linear" keyPoints="0;0;1;1" keyTimes="0;0.4032;0.5766;1" path="M520 214 L105 214 L105 88"/><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.4032;0.409;0.5708;0.5766;1" dur="26s" repeatCount="indefinite"/><circle r="7" fill="#2f6fdd" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke">dst 172.17.0.2</text></g>
<g opacity="0"><animateMotion dur="26s" repeatCount="indefinite" calcMode="linear" keyPoints="0;0;1;1" keyTimes="0;0.6077;0.7032;1" path="M818 214 L688 214 L520 214"/><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.6077;0.6135;0.6974;0.7032;1" dur="26s" repeatCount="indefinite"/><circle r="7" fill="#2e9b5f" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke">host:8080</text></g>
<g opacity="0"><animateMotion dur="26s" repeatCount="indefinite" calcMode="linear" keyPoints="0;0;1;1" keyTimes="0;0.7032;0.8125;1" path="M520 214 L305 214 L305 88"/><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.7032;0.709;0.8067;0.8125;1" dur="26s" repeatCount="indefinite"/><circle r="7" fill="#2e9b5f" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke">172.17.0.3:80</text></g>
<g opacity="0"><animateMotion dur="26s" repeatCount="indefinite" calcMode="linear" keyPoints="0;0;1;1" keyTimes="0;0.8346;0.9795;1" path="M105 88 L105 214 L305 214 L305 88"/><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.8346;0.8404;0.9737;0.9795;1" dur="26s" repeatCount="indefinite"/><circle r="7" fill="#e08a1e" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke">A to B</text></g>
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
  [Security Groups, Gateways & Flow Logs](../aws/networking/vpc-security-groups-and-flow-logs.md).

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
  See [`awsvpc` Networking](../aws/containers-and-serverless/container-orchestration-ecs-eks.md#awsvpc-networking).
- **Kubernetes:** a CNI plugin gives every Pod its own IP, reachable from
  other Pods without NAT. The bridge-and-NAT model above is the
  single-host Docker version of that idea. See
  [How a Service Actually Reaches a Pod](../aws/containers-and-serverless/container-orchestration-ecs-eks.md#how-a-service-actually-reaches-a-pod).
- **Subnet clashes:** Docker's default `172.17.0.0/16` can overlap with
  a corporate VPN or a VPC range. Change it with `bip` and
  `default-address-pools` in `daemon.json`. See
  [VPC & Subnet Design](../aws/networking/aws-networking-vpc.md).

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
