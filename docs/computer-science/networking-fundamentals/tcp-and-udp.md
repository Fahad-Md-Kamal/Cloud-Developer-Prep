---
title: "TCP & UDP: Reliable Streams, Handshakes, Congestion Control & When to Use Each"
---

# TCP & UDP: Reliable Streams, Handshakes, Congestion Control & When to Use Each

IP delivers packets on a best-effort basis. The Transport layer decides
what guarantees your program gets on top. TCP gives a reliable, ordered
stream. UDP gives almost nothing, on purpose. Builds on
[IP Addressing, Routing & NAT](ip-addressing-routing-and-nat.md). The
application-level view (uploads, downloads) is in
[How the Internet Moves Files](how-the-internet-moves-files.md). Next:
[DNS](dns-fundamentals.md).

## 1. "What do TCP and UDP each promise?"

**Answer:** TCP promises that bytes arrive complete and in order, or you are
told the connection failed. UDP promises nothing beyond "I sent a datagram".

| | **TCP** (Transmission Control Protocol) | **UDP** (User Datagram Protocol) |
|---|---|---|
| Connection | Yes: set up and torn down | None: just send |
| Delivery | Reliable: lost data is resent | Best effort: may be lost |
| Order | In order | May arrive out of order |
| Shape of data | A continuous **byte stream** (no message boundaries) | Separate **datagrams** (message boundaries kept) |
| Speed and overhead | More: handshakes, acknowledgements, waiting | Less: tiny header, no waiting |
| Controls the sending speed | Yes: flow and congestion control | No: you can send as fast as you like |
| Used for | Web (HTTP/1.1 and 2), email, SSH, databases, file transfer | DNS, video and voice calls, games, streaming, QUIC (HTTP/3) |

- **Choosing:** use TCP when correctness matters and a delay is fine. Use UDP
  when *old data is useless* (a lost video frame is not worth resending) or
  when you want to build your own rules on top, as QUIC does.
- **TCP is a stream, not messages.** Sending 10 bytes then 20 bytes may
  arrive as one read of 30 bytes, or three smaller reads. Your protocol must
  mark its own boundaries (a length prefix, a newline, HTTP's
  `Content-Length`). This trips up everyone once.

## 2. "How does a TCP connection start, work and end?"

<svg viewBox="0 0 860 470" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Live view of a TCP connection over time: the three-way handshake, data segments with acknowledgements, one lost segment that is retransmitted, and closing the connection" style="width:100%;max-width:860px;height:auto;display:block;margin:0 auto;font-family:sans-serif">
<rect x="83" y="66" width="4" height="330" rx="2" fill="#bbb" stroke="#bbb"/>
<rect x="773" y="66" width="4" height="330" rx="2" fill="#bbb" stroke="#bbb"/>
<rect x="10" y="20" width="150" height="46" rx="8" fill="#e8f0fe" stroke="#4a6fa5"/>
<text x="85" y="47" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Client</text>
<rect x="700" y="20" width="150" height="46" rx="8" fill="#e6f4ea" stroke="#3f8f5a"/>
<text x="775" y="47" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Server</text>
<text x="430" y="86" text-anchor="middle" font-size="11" fill="#555">time flows downward</text>
<rect x="7" y="17" width="156" height="52" rx="10" fill="none" stroke="#f5a623" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0;1;1;0;0;1;1;0;0" keyTimes="0;0.1846;0.1903;0.2105;0.2163;0.6226;0.6284;0.6485;0.6543;0.8144;0.8201;0.8403;0.8461;1" dur="34.7s" repeatCount="indefinite"/></rect>
<rect x="697" y="17" width="156" height="52" rx="10" fill="none" stroke="#f5a623" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0;1;1;0;0;1;1;0;0;1;1;0;0;1;1;0;0;1;1;0;0" keyTimes="0;0.0887;0.0944;0.1146;0.1204;0.2805;0.2862;0.3064;0.3122;0.3764;0.3821;0.4023;0.4081;0.4722;0.478;0.4982;0.5039;0.7185;0.7243;0.7444;0.7502;0.9103;0.916;0.9362;0.942;1" dur="34.7s" repeatCount="indefinite"/></rect>
<text x="430" y="448" text-anchor="middle" font-size="12" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.0115;0.0173;0.1017;0.1074;1" dur="34.7s" repeatCount="indefinite"/>1. SYN: the client asks to open a connection</text>
<text x="430" y="448" text-anchor="middle" font-size="12" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.1074;0.1132;0.1975;0.2033;1" dur="34.7s" repeatCount="indefinite"/>2. SYN-ACK: the server agrees and sends its own number</text>
<text x="430" y="448" text-anchor="middle" font-size="12" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.2033;0.2091;0.2934;0.2992;1" dur="34.7s" repeatCount="indefinite"/>3. ACK: the connection is open. Both sides know each other's numbers</text>
<text x="430" y="448" text-anchor="middle" font-size="12" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.2992;0.305;0.4225;0.4282;1" dur="34.7s" repeatCount="indefinite"/>4. The client sends data in numbered segments</text>
<text x="430" y="448" text-anchor="middle" font-size="12" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.491;0.4967;0.5397;0.5454;1" dur="34.7s" repeatCount="indefinite"/>5. Segment 3 is lost on the network. The server never sees it</text>
<text x="430" y="448" text-anchor="middle" font-size="12" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.5454;0.5512;0.6356;0.6413;1" dur="34.7s" repeatCount="indefinite"/>6. The server acknowledges only what arrived: 'next I expect segment 3'</text>
<text x="430" y="448" text-anchor="middle" font-size="12" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.6413;0.6471;0.7315;0.7372;1" dur="34.7s" repeatCount="indefinite"/>7. No ACK for segment 3 arrived in time, so the client retransmits it</text>
<text x="430" y="448" text-anchor="middle" font-size="12" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.7372;0.743;0.8273;0.8331;1" dur="34.7s" repeatCount="indefinite"/>8. ACK 4: everything up to 3 has arrived, in order</text>
<text x="430" y="448" text-anchor="middle" font-size="12" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.8331;0.8389;0.9564;0.9621;1" dur="34.7s" repeatCount="indefinite"/>9. FIN: the client is done sending. The connection closes in an orderly way</text>
<text x="430" y="282" text-anchor="middle" font-size="14" font-weight="bold" fill="#a02622" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.5054;0.5097;0.5973;0.6016;1" dur="34.7s" repeatCount="indefinite"/>X lost</text>
<g opacity="0"><animateMotion dur="34.7s" repeatCount="indefinite" calcMode="linear" keyPoints="0;0;1;1" keyTimes="0;0.0115;0.0944;1" path="M85 100 L775 128"/><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.0115;0.0159;0.0901;0.0944;1" dur="34.7s" repeatCount="indefinite"/><circle r="7" fill="#d9534f" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke">SYN (seq 100)</text></g>
<g opacity="0"><animateMotion dur="34.7s" repeatCount="indefinite" calcMode="linear" keyPoints="0;0;1;1" keyTimes="0;0.1074;0.1903;1" path="M775 132 L85 160"/><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.1074;0.1117;0.186;0.1903;1" dur="34.7s" repeatCount="indefinite"/><circle r="7" fill="#e08a1e" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke">SYN-ACK</text></g>
<g opacity="0"><animateMotion dur="34.7s" repeatCount="indefinite" calcMode="linear" keyPoints="0;0;1;1" keyTimes="0;0.2033;0.2862;1" path="M85 164 L775 192"/><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.2033;0.2076;0.2819;0.2862;1" dur="34.7s" repeatCount="indefinite"/><circle r="7" fill="#2e9b5f" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke">ACK</text></g>
<g opacity="0"><animateMotion dur="34.7s" repeatCount="indefinite" calcMode="linear" keyPoints="0;0;1;1" keyTimes="0;0.2992;0.3821;1" path="M85 205 L775 233"/><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.2992;0.3035;0.3778;0.3821;1" dur="34.7s" repeatCount="indefinite"/><circle r="7" fill="#2f6fdd" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke">data 1</text></g>
<g opacity="0"><animateMotion dur="34.7s" repeatCount="indefinite" calcMode="linear" keyPoints="0;0;1;1" keyTimes="0;0.3951;0.478;1" path="M85 220 L775 248"/><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.3951;0.3994;0.4737;0.478;1" dur="34.7s" repeatCount="indefinite"/><circle r="7" fill="#2f6fdd" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke">data 2</text></g>
<g opacity="0"><animateMotion dur="34.7s" repeatCount="indefinite" calcMode="linear" keyPoints="0;0;1;1" keyTimes="0;0.491;0.5325;1" path="M85 235 L430 255"/><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.491;0.4953;0.5281;0.5325;1" dur="34.7s" repeatCount="indefinite"/><circle r="7" fill="#8e44ad" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke">data 3</text></g>
<g opacity="0"><animateMotion dur="34.7s" repeatCount="indefinite" calcMode="linear" keyPoints="0;0;1;1" keyTimes="0;0.5454;0.6284;1" path="M775 262 L85 290"/><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.5454;0.5498;0.624;0.6284;1" dur="34.7s" repeatCount="indefinite"/><circle r="7" fill="#2e9b5f" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke">ACK 3 (got 1 and 2)</text></g>
<g opacity="0"><animateMotion dur="34.7s" repeatCount="indefinite" calcMode="linear" keyPoints="0;0;1;1" keyTimes="0;0.6413;0.7243;1" path="M85 305 L775 333"/><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.6413;0.6457;0.7199;0.7243;1" dur="34.7s" repeatCount="indefinite"/><circle r="7" fill="#8e44ad" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke">data 3 again</text></g>
<g opacity="0"><animateMotion dur="34.7s" repeatCount="indefinite" calcMode="linear" keyPoints="0;0;1;1" keyTimes="0;0.7372;0.8201;1" path="M775 340 L85 368"/><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.7372;0.7415;0.8158;0.8201;1" dur="34.7s" repeatCount="indefinite"/><circle r="7" fill="#2e9b5f" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke">ACK 4</text></g>
<g opacity="0"><animateMotion dur="34.7s" repeatCount="indefinite" calcMode="linear" keyPoints="0;0;1;1" keyTimes="0;0.8331;0.916;1" path="M85 380 L775 408"/><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.8331;0.8374;0.9117;0.916;1" dur="34.7s" repeatCount="indefinite"/><circle r="7" fill="#e08a1e" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke">FIN</text></g>
</svg>

**Answer:** A three-step handshake opens it. Numbered segments and
acknowledgements keep it reliable. A close exchange ends it.

- **Three-way handshake:**
    1. **SYN:** the client says "I want to connect, my starting number is X".
    2. **SYN-ACK:** the server says "agreed, here is my starting number Y,
       and I got X".
    3. **ACK:** the client confirms. Now data can flow.
- **The cost is one network round trip** before any data. Reusing
  connections (HTTP keep-alive, connection pools) avoids paying it again.
  This is why a first request is slower than later ones.
- **Sequence numbers and ACKs:** every byte has a number. The receiver
  acknowledges "I have everything up to N". The sender knows what to resend.
- **Loss recovery:**
    - **Timeout:** if no ACK arrives in time, resend.
    - **Fast retransmit:** three duplicate ACKs for the same number mean a
      later segment arrived but one is missing, so resend now without
      waiting.
- **Close:** each side sends **FIN** when done sending (the diagram's last
  step). A **RST** (reset) ends a connection abruptly, for example when
  nothing is listening on the port ("connection refused").
- **TIME_WAIT:** after closing, the side that closed first keeps the
  connection in a waiting state for a short time (about a minute) in case
  stray packets arrive. A server that makes huge numbers of short
  connections can run short of ports. Connection reuse fixes it.
- **Connection states** appear in `ss -tan`: `LISTEN`, `ESTABLISHED`,
  `TIME_WAIT`, `CLOSE_WAIT` (a program that never closed its socket).

## 3. "How does TCP avoid overloading the receiver and the network?"

**Answer:** Two controls limit how much data may be in flight.

- **Flow control:** the receiver advertises a **window**: how many more
  bytes it can buffer. The sender never exceeds it. A slow reader slows the
  sender (backpressure). See
  [Worker Pools & Backpressure](../../python/concurrency/worker-pools-and-backpressure.md)
  for the same idea in code.
- **Congestion control:** the sender also guesses how much the *network*
  can carry, and adjusts it.
    - **Slow start:** begin with a small amount, and roughly double every
      round trip while all goes well.
    - **Congestion avoidance:** grow more gently near the limit.
    - **On loss:** cut the rate sharply, then rebuild.
    - Algorithms differ (**CUBIC** is common on Linux, **BBR** estimates
      bandwidth and delay instead of reacting to loss).
- **Consequences you can observe:**
    - A new connection starts slow, so small files over a long-distance link
      are dominated by round trips, not bandwidth.
    - A *distance* (latency) problem cannot be fixed by buying bandwidth.
      That is why CDNs put content near users. See
      [CloudFront](../../cloud-devops/aws/networking/cloudfront-cdn.md).
- **Nagle's algorithm** batches tiny writes to save packets, at the cost of
  latency. Latency-sensitive programs set `TCP_NODELAY`.
- **Head-of-line blocking:** TCP delivers in order, so one lost segment
  holds back everything behind it until it is resent. HTTP/3 avoids this by
  using UDP-based QUIC with independent streams. See
  [HTTP & TLS](http-and-tls.md).

## 4. "Where does a program meet TCP and UDP?" (Sockets)

**Answer:** Through *sockets*, a kernel feature that looks like a file.

```python
import socket

# TCP server: bind, listen, accept
srv = socket.socket(socket.AF_INET, socket.SOCK_STREAM)      # SOCK_STREAM = TCP
srv.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
srv.bind(("0.0.0.0", 9000)); srv.listen()
conn, addr = srv.accept()                                    # a new socket per client
data = conn.recv(4096)                                       # may return fewer bytes than were sent!
conn.sendall(b"hello\n")

# UDP: no connection
u = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)         # SOCK_DGRAM = UDP
u.sendto(b"ping", ("127.0.0.1", 9001))
```

- **The kernel does the work:** your `send()` copies bytes into a kernel
  buffer. The kernel's TCP code segments them, sends, waits for ACKs,
  and resends. See [The OS Kernel](../how-programs-run/operating-system-kernel.md).
- **Many connections, one thread:** `asyncio` and web servers use
  `epoll` (the kernel tells you which sockets are ready) instead of one
  thread per connection. See
  [AsyncIO Internals](../../python/concurrency/asyncio-internals.md).
- **Timeouts are essential.** A TCP connection can sit silent for a very long
  time if the other side vanished. Always set connect and read timeouts, and
  consider TCP keep-alive. See
  [Circuit Breakers, Retries & Bulkheads](../../distributed-systems/circuit-breakers-retries-and-bulkheads.md).
- **Common errors:**
    - `Connection refused`: nothing is listening on that port.
    - `Connection timed out`: packets are being dropped (a firewall or a
      security group), or the host is unreachable.
    - `Connection reset by peer`: the other side closed abruptly.
    - `Broken pipe`: writing to a connection the other side closed.

## 5. "Why does QUIC exist, and how does it relate?"

**Answer:** QUIC builds a reliable, encrypted, multiplexed transport *on top
of UDP*, avoiding limits baked into TCP.

- **Why not just change TCP?** TCP is implemented in operating system
  kernels and in network devices across the world, so it is very slow to
  change. UDP passes through almost everything, so QUIC can be updated in
  application libraries.
- **What it improves:** faster connection setup (the transport and TLS
  handshakes are combined), independent streams (one lost packet does not
  block the others), and connections that survive a change of network (Wi-Fi
  to mobile). It is the foundation of HTTP/3.
- Details: [HTTP & TLS](http-and-tls.md).

## 6. Interview Questions You're Likely to Get Asked

**Basics**

- "TCP vs UDP: differences and use cases?" — expects the table in §1 and
  real examples.
- "Why would a video call use UDP?" — expects stale data is useless, so
  resending is wasteful (§1).
- "Does TCP preserve message boundaries?" — expects no, it is a stream (§1).

**Mechanics**

- "Explain the TCP three-way handshake." — expects SYN, SYN-ACK, ACK, and
  the one round trip cost (§2).
- "How does TCP provide reliability?" — expects sequence numbers, ACKs,
  retransmission on timeout or duplicate ACKs (§2).
- "Flow control vs congestion control?" — expects receiver window vs
  network capacity estimate (§3).
- "What is TIME_WAIT and why can it cause trouble?" — expects delayed close
  state and port exhaustion with many short connections (§2).
- "What does 'connection refused' vs 'timed out' tell you?" — expects
  nothing listening vs packets dropped (§4).

## Code Samples

No dedicated code samples for this page. The socket snippet in §4 runs as
written (run the server in one terminal, connect with
`nc 127.0.0.1 9000` in another). Watch the handshake yourself (needs
permission):

```bash
sudo tcpdump -i any -nn 'tcp port 9000' -c 10     # you will see [S], [S.], [.] then data
ss -tan | grep 9000                                # connection states
```
