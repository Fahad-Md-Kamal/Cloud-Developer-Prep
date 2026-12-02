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

<svg viewBox="0 0 780 330" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Two containers connected by veth pairs to a docker0 bridge, with NAT to the host network card and the internet" style="width:100%;max-width:780px;height:auto;font-family:sans-serif">
<rect x="4" y="4" width="772" height="322" rx="10" fill="#fafafa" stroke="#bbb"/>
<text x="20" y="26" font-size="13" font-weight="bold" fill="#1a1a1a">Docker host</text>
<rect x="30" y="50" width="150" height="76" rx="8" fill="#fff4e0" stroke="#b9822f"/>
<text x="105" y="76" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Container A</text>
<text x="105" y="96" text-anchor="middle" font-size="11" fill="#1a1a1a">eth0 172.17.0.2</text>
<text x="105" y="114" text-anchor="middle" font-size="11" fill="#1a1a1a">own network namespace</text>
<rect x="230" y="50" width="150" height="76" rx="8" fill="#fff4e0" stroke="#b9822f"/>
<text x="305" y="76" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Container B</text>
<text x="305" y="96" text-anchor="middle" font-size="11" fill="#1a1a1a">eth0 172.17.0.3</text>
<text x="305" y="114" text-anchor="middle" font-size="11" fill="#1a1a1a">own network namespace</text>
<line x1="105" y1="126" x2="105" y2="190" stroke="#4a6fa5" stroke-width="2"/>
<line x1="305" y1="126" x2="305" y2="190" stroke="#4a6fa5" stroke-width="2"/>
<text x="112" y="162" font-size="11" fill="#4a6fa5">veth pair</text>
<text x="312" y="162" font-size="11" fill="#4a6fa5">veth pair</text>
<rect x="30" y="190" width="350" height="48" rx="8" fill="#e8f0fe" stroke="#4a6fa5"/>
<text x="205" y="212" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">docker0 bridge (a virtual switch)</text>
<text x="205" y="229" text-anchor="middle" font-size="11" fill="#1a1a1a">172.17.0.1, default subnet 172.17.0.0/16</text>
<line x1="380" y1="214" x2="470" y2="214" stroke="#4a6fa5" stroke-width="2"/>
<rect x="470" y="170" width="160" height="88" rx="8" fill="#e6f4ea" stroke="#3f8f5a"/>
<text x="550" y="196" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">iptables / nftables</text>
<text x="550" y="216" text-anchor="middle" font-size="11" fill="#1a1a1a">MASQUERADE: outbound NAT</text>
<text x="550" y="234" text-anchor="middle" font-size="11" fill="#1a1a1a">DNAT: published ports</text>
<line x1="630" y1="214" x2="680" y2="214" stroke="#4a6fa5" stroke-width="2"/>
<rect x="680" y="180" width="90" height="68" rx="8" fill="#f0f0f0" stroke="#999"/>
<text x="725" y="208" text-anchor="middle" font-size="12" font-weight="bold" fill="#1a1a1a">Host NIC</text>
<text x="725" y="226" text-anchor="middle" font-size="11" fill="#1a1a1a">eth0 / internet</text>
<text x="390" y="304" text-anchor="middle" font-size="11" fill="#555">A and B reach each other through the bridge. Everything else leaves through NAT on the host.</text>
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
