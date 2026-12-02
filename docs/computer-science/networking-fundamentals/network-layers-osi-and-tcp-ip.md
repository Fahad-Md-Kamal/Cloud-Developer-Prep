---
title: "Network Layers: The OSI and TCP/IP Models, Encapsulation & What L4 vs L7 Mean"
---

# Network Layers: The OSI and TCP/IP Models, Encapsulation & What L4 vs L7 Mean

Networking is built as a stack of layers, each doing one job and trusting
the one below it. This page explains the layers, how data is wrapped as it
travels, and the vocabulary ("L4", "L7", "packet", "frame") that every other
networking page assumes. Read it first. Next:
[IP Addressing, Routing & NAT](ip-addressing-routing-and-nat.md).
The computer side (how a program asks the kernel to send data) is in
[The OS Kernel](../how-programs-run/operating-system-kernel.md).

## 1. "Why is networking split into layers?"

**Answer:** So each problem is solved once, and each layer can change
without breaking the others.

- **The problems are different:** getting bits across a cable, finding a
  path across the world, making delivery reliable, and speaking HTTP are
  four separate jobs.
- **Each layer offers a simple service to the one above.** HTTP does not
  care whether the bytes cross Wi-Fi, fiber or a mobile network. Your
  browser did not change when your home moved from cable to Wi-Fi.
- **Each layer talks to the *same* layer on the other machine** through a
  *protocol* (an agreed set of rules and message formats).
- **Layers make it easy to swap parts:** replace Ethernet with Wi-Fi, TCP
  with QUIC, or IPv4 with IPv6, and the other layers mostly stay the same.

## 2. "What are the layers? OSI and TCP/IP"

**Answer:** Two models describe the same thing. OSI has 7 layers and is the
teaching vocabulary. TCP/IP has 4 and is what the internet actually uses.

| OSI layer | TCP/IP layer | Job | Examples | Unit of data |
|---|---|---|---|---|
| 7 Application | **Application** | What programs say to each other | HTTP, DNS, SSH, SMTP | message / data |
| 6 Presentation | (part of Application) | Encoding, encryption | TLS, JSON, compression | |
| 5 Session | (part of Application) | Keeping a conversation open | Sessions, RPC | |
| 4 Transport | **Transport** | Delivery between *programs* on two machines | TCP, UDP, QUIC | segment (TCP) or datagram (UDP) |
| 3 Network | **Internet** | Delivery between *machines*, across networks | IP, ICMP | packet |
| 2 Data link | **Link** | Delivery between neighbors on one network | Ethernet, Wi-Fi, ARP | frame |
| 1 Physical | (part of Link) | Bits on a wire or radio | Cable, fiber, radio | bits |

- **The addresses differ per layer:**
    - **MAC address** (Link, Media Access Control): identifies a network
      card on the *local* network, for example `a4:5e:60:c1:2b:09`.
    - **IP address** (Internet): identifies a machine across networks, for
      example `93.184.216.34`.
    - **Port** (Transport): identifies a *program* on that machine, for
      example 443 for HTTPS.
- **A "socket"** is the pair of an IP address and a port. A connection is
  identified by both ends' sockets.
- **Memory aid for OSI** (7 to 1): "All People Seem To Need Data
  Processing" (Application, Presentation, Session, Transport, Network, Data
  link, Physical). In practice people mostly use the numbers L2, L3, L4, L7.

## 3. "What is encapsulation? How does data travel through the layers?"

<svg viewBox="0 0 900 440" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Live view of network layers: data is wrapped with a new header at each layer going down the sender's stack, a router reads only the IP header, and the receiver unwraps the headers going up" style="width:100%;max-width:900px;height:auto;display:block;margin:0 auto;font-family:sans-serif">
<circle cx="231.04" cy="396" r="6" fill="#d9534f" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="517.6" cy="396" r="6" fill="#2f6fdd" stroke="#ffffff" stroke-width="1.5"/>
<path d="M125 124 L125 140" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M775 124 L775 140" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M125 194 L125 210" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M775 194 L775 210" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M125 264 L125 280" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M775 264 L775 280" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M450 264 L450 280" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M240 307 L335 307" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M565 307 L660 307" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M105 97 L105 167 L105 237 L105 307 L420 300 L420 237 L470 300 L755 307 L755 237 L755 167 L755 97" fill="none" stroke="#d9534f" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M145 97 L145 307 L440 330 L775 330 L795 97" fill="none" stroke="#2f6fdd" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<rect x="10" y="70" width="230" height="54" rx="8" fill="#e8f0fe" stroke="#4a6fa5"/>
<text x="125" y="92.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Application</text>
<text x="125" y="109.5" text-anchor="middle" font-size="11" fill="#1a1a1a">HTTP, DNS, TLS</text>
<rect x="660" y="70" width="230" height="54" rx="8" fill="#e8f0fe" stroke="#4a6fa5"/>
<text x="775" y="92.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Application</text>
<text x="775" y="109.5" text-anchor="middle" font-size="11" fill="#1a1a1a">HTTP, DNS, TLS</text>
<rect x="10" y="140" width="230" height="54" rx="8" fill="#e8f0fe" stroke="#4a6fa5"/>
<text x="125" y="162.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Transport</text>
<text x="125" y="179.5" text-anchor="middle" font-size="11" fill="#1a1a1a">TCP, UDP: ports</text>
<rect x="660" y="140" width="230" height="54" rx="8" fill="#e8f0fe" stroke="#4a6fa5"/>
<text x="775" y="162.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Transport</text>
<text x="775" y="179.5" text-anchor="middle" font-size="11" fill="#1a1a1a">TCP, UDP: ports</text>
<rect x="10" y="210" width="230" height="54" rx="8" fill="#e8f0fe" stroke="#4a6fa5"/>
<text x="125" y="232.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Internet</text>
<text x="125" y="249.5" text-anchor="middle" font-size="11" fill="#1a1a1a">IP: addresses</text>
<rect x="660" y="210" width="230" height="54" rx="8" fill="#e8f0fe" stroke="#4a6fa5"/>
<text x="775" y="232.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Internet</text>
<text x="775" y="249.5" text-anchor="middle" font-size="11" fill="#1a1a1a">IP: addresses</text>
<rect x="10" y="280" width="230" height="54" rx="8" fill="#f0f0f0" stroke="#999"/>
<text x="125" y="302.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Link</text>
<text x="125" y="319.5" text-anchor="middle" font-size="11" fill="#1a1a1a">Ethernet, Wi-Fi: MAC</text>
<rect x="660" y="280" width="230" height="54" rx="8" fill="#f0f0f0" stroke="#999"/>
<text x="775" y="302.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Link</text>
<text x="775" y="319.5" text-anchor="middle" font-size="11" fill="#1a1a1a">Ethernet, Wi-Fi: MAC</text>
<rect x="335" y="210" width="230" height="54" rx="8" fill="#e6f4ea" stroke="#3f8f5a"/>
<text x="450" y="232.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Internet</text>
<text x="450" y="249.5" text-anchor="middle" font-size="11" fill="#1a1a1a">reads the IP header, picks the next hop</text>
<rect x="335" y="280" width="230" height="54" rx="8" fill="#f0f0f0" stroke="#999"/>
<text x="450" y="302.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Link</text>
<text x="450" y="319.5" text-anchor="middle" font-size="11" fill="#1a1a1a">receives and re-sends the frame</text>
<text x="125" y="36" text-anchor="middle" font-size="14" font-weight="bold" fill="#1a1a1a">Sender</text>
<text x="450" y="36" text-anchor="middle" font-size="14" font-weight="bold" fill="#1a1a1a">Router</text>
<text x="775" y="36" text-anchor="middle" font-size="14" font-weight="bold" fill="#1a1a1a">Receiver</text>
<text x="288" y="350" text-anchor="middle" font-size="10" fill="#555">cable / Wi-Fi</text>
<text x="612" y="350" text-anchor="middle" font-size="10" fill="#555">cable / fiber</text>
<text x="241.04" y="400" text-anchor="start" font-size="11" fill="#1a1a1a">request: wrap going down, unwrap going up</text>
<text x="527.6" y="400" text-anchor="start" font-size="11" fill="#1a1a1a">response travels back</text>
<text x="450" y="424" text-anchor="middle" font-size="11" fill="#555">Each layer only talks to the same layer on the other side, and adds or removes its own header.</text>
<rect x="7" y="137" width="236" height="60" rx="10" fill="none" stroke="#d9534f" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.0798;0.1096;0.1988;0.2286;1" dur="6.7242s" repeatCount="indefinite"/></rect>
<rect x="7" y="207" width="236" height="60" rx="10" fill="none" stroke="#d9534f" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.1894;0.2192;0.3084;0.3381;1" dur="6.7242s" repeatCount="indefinite"/></rect>
<rect x="7" y="277" width="236" height="60" rx="10" fill="none" stroke="#d9534f" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.299;0.3287;0.418;0.4477;1" dur="6.7242s" repeatCount="indefinite"/></rect>
<rect x="332" y="207" width="236" height="60" rx="10" fill="none" stroke="#d9534f" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0;1;1;0;0" keyTimes="0;0.8909;0.9206;0.9703;1;1;1;1;1;1" dur="6.7242s" repeatCount="indefinite"/></rect>
<rect x="332" y="277" width="236" height="60" rx="10" fill="none" stroke="#d9534f" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.7922;0.822;0.9112;0.941;1" dur="6.7242s" repeatCount="indefinite"/></rect>
<rect x="657" y="207" width="236" height="60" rx="10" fill="none" stroke="#d9534f" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.5726;0.6024;0.6916;0.7214;1" dur="6.7242s" repeatCount="indefinite"/></rect>
<rect x="657" y="137" width="236" height="60" rx="10" fill="none" stroke="#d9534f" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.6822;0.712;0.8012;0.8309;1" dur="6.7242s" repeatCount="indefinite"/></rect>
<rect x="657" y="67" width="236" height="60" rx="10" fill="none" stroke="#d9534f" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.7918;0.8215;0.9108;0.9405;1" dur="6.7242s" repeatCount="indefinite"/></rect>
<g opacity="0"><animateMotion dur="13.4484s" begin="-0s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.9108;1" path="M105 97 L105 167 L105 237 L105 307 L420 300 L420 237 L470 300 L755 307 L755 237 L755 167 L755 97"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0186;0.8922;0.9108;1" dur="13.4484s" begin="-0s" repeatCount="indefinite"/><circle r="7" fill="#d9534f" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0074;0.0474;0.0548;1" dur="13.4484s" repeatCount="indefinite"/>HTTP data</text><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.0548;0.0622;0.1021;0.1096;1" dur="13.4484s" repeatCount="indefinite"/>+ TCP header (ports)</text><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.1096;0.117;0.1569;0.1644;1" dur="13.4484s" repeatCount="indefinite"/>+ IP header (addresses)</text><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.1644;0.1718;0.4529;0.4603;1" dur="13.4484s" repeatCount="indefinite"/>+ Ethernet header (MAC)</text><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.4603;0.4677;0.739;0.7464;1" dur="13.4484s" repeatCount="indefinite"/>router reads only the IP header</text><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.7464;0.7538;0.7938;0.8012;1" dur="13.4484s" repeatCount="indefinite"/>frame in</text><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.8012;0.8086;0.8485;0.856;1" dur="13.4484s" repeatCount="indefinite"/>IP header removed</text><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.856;0.8634;0.9033;0.9108;1" dur="13.4484s" repeatCount="indefinite"/>TCP header removed</text><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.9108;0.9108;0.9108;0.9108;1" dur="13.4484s" repeatCount="indefinite"/>HTTP data</text></g>
<g opacity="0"><animateMotion dur="13.4484s" begin="-6.7242s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.9108;1" path="M105 97 L105 167 L105 237 L105 307 L420 300 L420 237 L470 300 L755 307 L755 237 L755 167 L755 97"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0186;0.8922;0.9108;1" dur="13.4484s" begin="-6.7242s" repeatCount="indefinite"/><circle r="7" fill="#d9534f" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="13.7132s" begin="-3s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.825;1" path="M145 97 L145 307 L440 330 L775 330 L795 97"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0182;0.8068;0.825;1" dur="13.7132s" begin="-3s" repeatCount="indefinite"/><circle r="7" fill="#2f6fdd" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-3s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0073;0.381;0.3883;1" dur="13.7132s" repeatCount="indefinite"/>HTTP response</text><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-3s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.3883;0.3956;0.8177;0.825;1" dur="13.7132s" repeatCount="indefinite"/>same wrapping in reverse</text></g>
</svg>

**Answer:** Each layer wraps the data from the layer above with its own
header. The receiver unwraps them in reverse order.

- **Going down the sender's stack:**
    1. **Application:** your browser creates the HTTP request (the data).
    2. **Transport:** TCP cuts the data into pieces and adds a header with
       source and destination **ports**, sequence numbers and checksums.
       Each piece is a **segment**.
    3. **Internet:** IP adds a header with the source and destination **IP
       addresses**. This is a **packet**.
    4. **Link:** Ethernet or Wi-Fi adds a header with the **MAC addresses**
       of the *next* device only, plus a trailer. This is a **frame**.
    5. **Physical:** the frame becomes electrical, light or radio signals.
- **A router** receives the frame, removes the link header, reads the **IP
  header** to decide where to send the packet next, then wraps it in a *new*
  link header for the next hop. It does not look at ports or HTTP.
- **At the receiver** each layer reads and removes its own header, and
  passes the rest up. The application finally gets the original HTTP data.
- **The IP addresses stay the same end to end. The MAC addresses change at
  every hop.** This is the single most useful fact to remember.
- **MTU (Maximum Transmission Unit):** the largest frame payload a link
  carries, typically 1,500 bytes on Ethernet. Larger data is split into
  several packets. Wrong MTU settings (common with VPNs and tunnels) cause
  strange "small requests work, big ones hang" problems.

## 4. "What do L2, L3, L4 and L7 mean in real tools?"

**Answer:** They name the layer a device or rule works at, which tells you
what information it can see.

| Layer | Devices and rules | What it can see |
|---|---|---|
| **L2** | Switch, Wi-Fi access point | MAC addresses |
| **L3** | Router, firewall rule on an IP range, VPC route table, security group on a CIDR | IP addresses |
| **L4** | Network load balancer, firewall rule on a port, NAT | IP addresses and ports |
| **L7** | Application load balancer, API gateway, web application firewall (WAF), reverse proxy | The full HTTP request: path, headers, cookies |

- **An L4 load balancer** forwards connections by address and port without
  reading the content. It is very fast. An **L7** load balancer reads the
  request and can route by path or header, terminate TLS, and rewrite
  things, at a higher cost. See
  [Load Balancing & DNS](../../cloud-devops/aws/compute/load-balancing-and-dns.md)
  and [API Gateway Request Lifecycle](../../distributed-systems/api-gateway-request-lifecycle-and-patterns.md#2-what-is-the-difference-between-north-south-and-east-west-traffic-and-which-tool-handles-each).
- **A firewall's power depends on its layer:** it cannot block "this URL"
  at L4 because it never sees URLs. See
  [Network Security Fundamentals](../../security/network-security-fundamentals.md)
  and [Security Groups, Gateways & Flow Logs](../../cloud-devops/aws/networking/vpc-security-groups-and-flow-logs.md).
- **Containers and clusters reuse the same layers:** a Docker bridge is L2,
  a Kubernetes Service is L4, an Ingress is L7. See
  [Docker Networking](../../cloud-devops/docker/docker-networking.md) and
  [Kubernetes Services, Ingress & DNS](../../cloud-devops/kubernetes/kubernetes-services-ingress-and-dns.md).

## 5. "How do I use the layers to troubleshoot?"

**Answer:** Test from the bottom up, and the first layer that fails is the
problem.

| Question | Layer | Tool |
|---|---|---|
| Is the cable or Wi-Fi connected? Do I have an address? | 1 to 2 | `ip addr`, `ip link`, the Wi-Fi icon |
| Can I reach the router and the internet by IP? | 3 | `ping 8.8.8.8`, `traceroute`, `ip route` |
| Does the name resolve? | 7 (DNS) | `dig example.com` |
| Is the port open, and is something listening? | 4 | `nc -vz host 443`, `ss -ltnp` |
| Does the web service answer correctly? | 7 | `curl -v https://host/` |

- **Example:** `ping 8.8.8.8` works but `ping example.com` fails, so IP
  works and **DNS** is the problem. See [DNS](dns-fundamentals.md).
- **`ping` works but the website does not:** the port is blocked (L4), or
  the app is down (L7). Check the security group or firewall, then the app.
- **Cloud networking works the same way,** just with managed parts. See
  [VPC & Subnet Design](../../cloud-devops/aws/networking/aws-networking-vpc.md).

## 6. Interview Questions You're Likely to Get Asked

**Models**

- "Explain the OSI model and the TCP/IP model." — expects the table in §2
  and that TCP/IP is what is actually used.
- "What is encapsulation?" — expects each layer adding its header, and the
  segment, packet and frame names (§3).
- "Which addresses change at each hop and which do not?" — expects MAC
  changes, IP stays (§3).

**Practice**

- "What does L4 vs L7 load balancing mean?" — expects ports and addresses
  vs full HTTP content (§4).
- "At which layer does a router work? A switch?" — expects L3 and L2 (§4).
- "A site is down. How do you work out which layer is broken?" — expects the
  bottom-up checks in §5.
- "Why can a firewall not block a URL?" — expects it works at L3/L4 and
  never sees HTTP (§4).

## Code Samples

No dedicated code samples for this page. Look at your own layers (Linux):

```bash
ip addr                    # Link and Internet: your MAC (link/ether) and IP (inet)
ip route                   # Internet: where packets go; the default gateway
ping -c 3 8.8.8.8          # Internet: can I reach a machine by IP?
ss -tan | head             # Transport: TCP connections (address:port pairs) and their states
curl -sv https://example.com -o /dev/null   # Application: the HTTP exchange, with TLS details
```
