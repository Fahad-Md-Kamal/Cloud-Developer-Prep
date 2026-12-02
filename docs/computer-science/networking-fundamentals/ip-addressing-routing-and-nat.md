---
title: "IP Addressing, Routing & NAT: How a Packet Finds Its Way"
---

# IP Addressing, Routing & NAT: How a Packet Finds Its Way

What an IP address is, how a packet crosses many networks to reach one
machine, and why your laptop's address is not the one the internet sees.
Builds on [Network Layers](network-layers-osi-and-tcp-ip.md) (the Internet
layer). The bit-level subnet arithmetic is practiced in
[VPC & Subnet Design](../../cloud-devops/aws/networking/aws-networking-vpc.md).
Next: [TCP & UDP](tcp-and-udp.md).

## 1. "What is an IP address?"

**Answer:** A number that identifies a network connection on a machine, so
packets can be delivered to it across networks.

- **IPv4:** 32 bits, written as four numbers, `93.184.216.34`. About 4.3
  billion addresses, which is too few for the world's devices.
- **IPv6:** 128 bits, written in hexadecimal, `2606:2800:220:1:248:1893:25c8:1946`.
  An almost unlimited supply. Both run side by side today ("dual stack").
- **Two parts:** a **network part** (which network) and a **host part**
  (which machine on it). A **subnet mask** or **CIDR** (Classless
  Inter-Domain Routing) suffix says where the split is: `192.168.1.0/24`
  means the first 24 bits name the network, leaving 8 bits (256 addresses)
  for hosts. The bit arithmetic is in
  [The `/` number](../../cloud-devops/aws/networking/aws-networking-vpc.md#the-number-how-many-bits-are-locked).
- **Special ranges to know:**

| Range | Meaning |
|---|---|
| `10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16` | **Private**: not routable on the internet. Used inside homes, companies, VPCs, and Docker and Kubernetes networks |
| `127.0.0.1` (`localhost`) | **Loopback**: this machine itself |
| `169.254.0.0/16` | **Link-local**: self-assigned when no address was given. Cloud providers also use it for the instance metadata service |
| `0.0.0.0` | "Any address" when listening, or "unknown" |
| Everything else | **Public**: globally unique |

- **How a device gets its address:** **DHCP** (Dynamic Host Configuration
  Protocol). Your device asks the network, and a server leases it an
  address, the router's address, and the DNS server.
- **IP is "best effort":** it delivers packets but promises nothing. They
  can be lost, duplicated or arrive out of order. TCP builds reliability on
  top. See [TCP & UDP](tcp-and-udp.md).

## 2. "How does a packet get from my laptop to a server?"

**Answer:** Hop by hop. Each router looks at the destination address and
passes the packet to the next router closer to it.

<svg viewBox="0 0 900 400" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Live view of IP routing and NAT: a private laptop sends a request that the home router rewrites with the public address, routers forward it hop by hop, and the reply is translated back" style="width:100%;max-width:900px;height:auto;display:block;margin:0 auto;font-family:sans-serif">
<circle cx="78.52" cy="368" r="6" fill="#d9534f" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="340.44" cy="368" r="6" fill="#2f6fdd" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="590.04" cy="368" r="6" fill="#2e9b5f" stroke="#ffffff" stroke-width="1.5"/>
<path d="M160 165 L210 165" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M370 165 L430 165" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M540 165 L590 165" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M700 165 L750 165" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M85 200 L85 270" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M85 150 L290 150 L485 150 L645 150 L820 150" fill="none" stroke="#d9534f" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M820 185 L645 185 L485 185 L290 185 L85 185" fill="none" stroke="#2f6fdd" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M85 205 L85 275" fill="none" stroke="#2e9b5f" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<rect x="10" y="130" width="150" height="70" rx="8" fill="#f0f0f0" stroke="#999"/>
<text x="85" y="160.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Laptop</text>
<text x="85" y="177.5" text-anchor="middle" font-size="11" fill="#1a1a1a">192.168.1.10 (private)</text>
<rect x="10" y="270" width="150" height="60" rx="8" fill="#f0f0f0" stroke="#999"/>
<text x="85" y="295.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Printer</text>
<text x="85" y="312.5" text-anchor="middle" font-size="11" fill="#1a1a1a">192.168.1.20 (private)</text>
<rect x="210" y="130" width="160" height="70" rx="8" fill="#e6f4ea" stroke="#3f8f5a"/>
<text x="290" y="160.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Home router + NAT</text>
<text x="290" y="177.5" text-anchor="middle" font-size="11" fill="#1a1a1a">public 203.0.113.5</text>
<rect x="430" y="130" width="110" height="70" rx="8" fill="#e8f0fe" stroke="#4a6fa5"/>
<text x="485" y="160.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Router A</text>
<text x="485" y="177.5" text-anchor="middle" font-size="11" fill="#1a1a1a">ISP</text>
<rect x="590" y="130" width="110" height="70" rx="8" fill="#e8f0fe" stroke="#4a6fa5"/>
<text x="645" y="160.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Router B</text>
<text x="645" y="177.5" text-anchor="middle" font-size="11" fill="#1a1a1a">ISP</text>
<rect x="750" y="130" width="140" height="70" rx="8" fill="#fff4e0" stroke="#b9822f"/>
<text x="820" y="160.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">example.com</text>
<text x="820" y="177.5" text-anchor="middle" font-size="11" fill="#1a1a1a">93.184.216.34</text>
<text x="485" y="245" text-anchor="middle" font-size="11" fill="#555">Each router looks at the destination IP, matches it against its routing table,</text>
<text x="485" y="262" text-anchor="middle" font-size="11" fill="#555">and sends the packet to the next hop. TTL drops by 1 at every router.</text>
<text x="88.52" y="372" text-anchor="start" font-size="11" fill="#1a1a1a">request out (source rewritten by NAT)</text>
<text x="350.44" y="372" text-anchor="start" font-size="11" fill="#1a1a1a">reply back (destination translated)</text>
<text x="600.04" y="372" text-anchor="start" font-size="11" fill="#1a1a1a">local traffic stays inside the LAN</text>
<rect x="207" y="127" width="166" height="76" rx="10" fill="none" stroke="#d9534f" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.4381;0.4881;0.6381;0.6881;1" dur="4s" repeatCount="indefinite"/></rect>
<rect x="427" y="127" width="116" height="76" rx="10" fill="none" stroke="#d9534f" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0;1;1;0;0" keyTimes="0;0.9024;0.9524;0.9524;1;1;1;1;1;1" dur="4s" repeatCount="indefinite"/></rect>
<rect x="587" y="127" width="116" height="76" rx="10" fill="none" stroke="#d9534f" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.2833;0.3333;0.4833;0.5333;1" dur="4s" repeatCount="indefinite"/></rect>
<rect x="747" y="127" width="146" height="76" rx="10" fill="none" stroke="#d9534f" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.7;0.75;0.9;0.95;1" dur="4s" repeatCount="indefinite"/></rect>
<rect x="7" y="267" width="156" height="66" rx="10" fill="none" stroke="#2e9b5f" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0;1;1;0;0" keyTimes="0;0.0787;0.2809;0.7978;1;1;1;1;1;1" dur="0.9889s" repeatCount="indefinite"/></rect>
<g opacity="0"><animateMotion dur="8s" begin="-0s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.875;1" path="M85 150 L290 150 L485 150 L645 150 L820 150"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0312;0.8438;0.875;1" dur="8s" begin="-0s" repeatCount="indefinite"/><circle r="7" fill="#d9534f" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0125;0.2315;0.244;1" dur="8s" repeatCount="indefinite"/>src 192.168.1.10:51000</text><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.244;0.2565;0.4637;0.4762;1" dur="8s" repeatCount="indefinite"/>NAT: src 203.0.113.5:40001</text><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.4762;0.4887;0.6542;0.6667;1" dur="8s" repeatCount="indefinite"/>TTL 63</text><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.6667;0.6792;0.8625;0.875;1" dur="8s" repeatCount="indefinite"/>TTL 62</text></g>
<g opacity="0"><animateMotion dur="8s" begin="-4s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.875;1" path="M85 150 L290 150 L485 150 L645 150 L820 150"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0312;0.8438;0.875;1" dur="8s" begin="-4s" repeatCount="indefinite"/><circle r="7" fill="#d9534f" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="8s" begin="-1.3s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.875;1" path="M820 185 L645 185 L485 185 L290 185 L85 185"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0312;0.8438;0.875;1" dur="8s" begin="-1.3s" repeatCount="indefinite"/><circle r="7" fill="#2f6fdd" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-1.3s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0125;0.6185;0.631;1" dur="8s" repeatCount="indefinite"/>dst 203.0.113.5:40001</text><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-1.3s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.631;0.6435;0.8625;0.875;1" dur="8s" repeatCount="indefinite"/>NAT: dst 192.168.1.10:51000</text></g>
<g opacity="0"><animateMotion dur="8s" begin="-5.3s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.875;1" path="M820 185 L645 185 L485 185 L290 185 L85 185"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0312;0.8438;0.875;1" dur="8s" begin="-5.3s" repeatCount="indefinite"/><circle r="7" fill="#2f6fdd" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="1.9778s" begin="-0.5s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.3933;1" path="M85 205 L85 275"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0315;0.3618;0.3933;1" dur="1.9778s" begin="-0.5s" repeatCount="indefinite"/><circle r="7" fill="#2e9b5f" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0.5s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0506;0.3427;0.3933;1" dur="1.9778s" repeatCount="indefinite"/>same subnet: no router</text></g>
<g opacity="0"><animateMotion dur="1.9778s" begin="-1.4889s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.3933;1" path="M85 205 L85 275"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0315;0.3618;0.3933;1" dur="1.9778s" begin="-1.4889s" repeatCount="indefinite"/><circle r="7" fill="#2e9b5f" stroke="#ffffff" stroke-width="2"/></g>
</svg>

1. **Same network or not?** Your laptop compares the destination with its
   own address and mask. If it is on the same subnet (the printer), the
   frame goes straight there. If not, it sends it to the **default
   gateway**: your router.
2. **Finding the neighbor's MAC address:** **ARP** (Address Resolution
   Protocol) asks the local network "who has 192.168.1.1?" and learns its
   MAC address, which the link layer needs to build the frame.
3. **Each router consults its routing table:** a list of
   "destination network, next hop". It picks the **most specific match**
   (the longest prefix: `/24` beats `/16` beats `0.0.0.0/0`). The default
   route `0.0.0.0/0` catches everything else.
4. **TTL (Time To Live):** a counter in every packet, reduced by 1 at each
   router. At zero the packet is dropped. This stops packets looping
   forever, and is how `traceroute` works.
5. **The packet arrives** and is handed to the right program by its port.

- **Routers do not know the whole internet.** They know their neighbors and
  learn routes from each other using routing protocols. Between big
  networks (ISPs and clouds) the protocol is **BGP** (Border Gateway
  Protocol), which is why a BGP mistake can take a company offline.
- **ICMP** (Internet Control Message Protocol) carries errors and tests:
  `ping` and `traceroute` use it. Blocking all ICMP breaks useful things,
  such as path MTU discovery.
- **Cloud route tables work the same way:** longest prefix match, with the
  default route pointing at an internet gateway or a NAT gateway. See
  [Route Tables](../../cloud-devops/aws/networking/aws-networking-vpc.md#route-tables).

## 3. "What is NAT, and why does my laptop not have a public address?"

**Answer:** NAT (Network Address Translation) lets many private devices
share one public address, by rewriting addresses and ports as packets pass
through a router.

- **Why it exists:** there were not enough IPv4 addresses. A household with
  20 devices gets one public IP from the ISP. Inside, devices use private
  addresses.
- **How it works (outbound):**
    1. The laptop sends a packet from `192.168.1.10:51000` to
       `93.184.216.34:443`.
    2. The router rewrites the source to its own public address and a new
       port, `203.0.113.5:40001`, and writes this in its **translation
       table**.
    3. The server replies to `203.0.113.5:40001`.
    4. The router looks up the table, rewrites the destination back to
       `192.168.1.10:51000`, and forwards it.
- **Why it is also called PAT** (Port Address Translation): the *port* is
  what lets one public address serve many internal devices.
- **Side effect: inbound connections do not work by default.** The router
  has no table entry for a connection nobody inside started, so the
  internet cannot reach your laptop. That is a (weak) protection, not a
  firewall. To expose a service you add **port forwarding** or a public
  address.
- **The same idea is everywhere:**
    - **AWS NAT Gateway:** lets private subnets reach the internet but not
      be reached. See
      [Subnet Types: Public vs Private](../../cloud-devops/aws/networking/aws-networking-vpc.md#subnet-types-public-vs-private).
    - **Docker's published ports** and **Kubernetes Services** use NAT rules
      (DNAT, destination NAT). See
      [Docker Networking](../../cloud-devops/docker/docker-networking.md)
      and
      [How a Service Actually Reaches a Pod](../../cloud-devops/aws/containers-and-serverless/container-orchestration-ecs-eks.md#how-a-service-actually-reaches-a-pod).
- **Limits:** a NAT device has a finite number of ports to hand out, and a
  finite translation table. Very many connections to one destination can
  exhaust them ("port exhaustion"), causing intermittent timeouts.
- **IPv6 mostly removes the need for NAT,** because every device can have a
  globally unique address. Firewalls then do the protecting.

## 4. "What are ports, and how does a packet reach the right program?"

**Answer:** The IP address finds the machine. The **port** (a number from 0
to 65,535) finds the program on it.

- **Well-known ports** (0 to 1023) are conventions: 80 HTTP, 443 HTTPS,
  22 SSH, 53 DNS, 25 SMTP, 5432 PostgreSQL, 3306 MySQL, 6379 Redis.
- **A server listens** on a fixed port. A **client** gets a temporary
  "ephemeral" port chosen by the operating system for each connection.
- **A connection is identified by five things:** protocol, source IP,
  source port, destination IP, destination port. Thousands of browsers can
  connect to port 443 because their source address and port differ.
- **Binding to `0.0.0.0` vs `127.0.0.1`:** a server bound to `127.0.0.1`
  accepts only local connections. This is the cause of "works on the
  machine, not from outside", also seen in containers. See
  [Why can I not reach my app](../../cloud-devops/docker/docker-networking.md#5-why-can-i-not-reach-my-app-even-though-the-container-is-running).
- **A firewall or security group rule** is usually "allow protocol X from
  address range Y to port Z". See
  [Security Groups](../../cloud-devops/aws/networking/vpc-security-groups-and-flow-logs.md).
- **How the kernel hands data to the right program:** the kernel keeps a
  table of open sockets. See
  [The OS Kernel](../how-programs-run/operating-system-kernel.md).

## 5. Interview Questions You're Likely to Get Asked

**Addressing**

- "What is the difference between a public and a private IP address?" —
  expects private ranges are not routable and reused everywhere (§1).
- "What does `/24` mean?" — expects 24 network bits, 256 addresses (§1).
- "What is `127.0.0.1`? And `0.0.0.0`?" — expects loopback, and "all
  interfaces" when listening (§1, §4).

**Routing and NAT**

- "How does a packet get from your laptop to a server?" — expects same
  subnet or default gateway, routers choosing the next hop by longest
  prefix, TTL (§2).
- "What is ARP for?" — expects mapping an IP address to a MAC address on the
  local network (§2).
- "What is NAT and why is it used?" — expects address sharing and the
  translation table (§3).
- "Why can't the internet connect to my laptop?" — expects no NAT entry,
  and port forwarding as the exception (§3).
- "How does `traceroute` work?" — expects increasing TTL values and the ICMP
  "time exceeded" replies (§2).

## Code Samples

No dedicated code samples for this page. On Linux or macOS:

```bash
ip route                          # your routing table; "default via ..." is the gateway
ip neigh                          # the ARP cache: IP -> MAC for neighbors
traceroute example.com            # each line is a router; TTL grows by 1 per probe
curl -s https://ifconfig.me       # the public address NAT presents to the internet
ss -tan state established | head  # connections as address:port pairs
```
