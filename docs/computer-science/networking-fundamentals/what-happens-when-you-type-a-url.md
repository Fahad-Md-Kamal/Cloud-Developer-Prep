---
title: "What Happens When You Type a URL: Every Layer Working Together"
---

# What Happens When You Type a URL: Every Layer Working Together

The classic interview question, and the best summary of everything in this
section. It walks one page load from the keyboard to the pixels, and points
to the page that explains each step. Read the earlier pages first:
[Network Layers](network-layers-osi-and-tcp-ip.md),
[IP, Routing & NAT](ip-addressing-routing-and-nat.md),
[TCP & UDP](tcp-and-udp.md), [DNS](dns-fundamentals.md) and
[HTTP & TLS](http-and-tls.md).

## 1. "What happens when you type `https://shop.example.com/orders` and press Enter?"

<svg viewBox="0 0 900 400" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Live view of what happens when you type a URL: DNS lookup, TCP and TLS connection, an HTTP request through a load balancer to the app and database, and the response rendered" style="width:100%;max-width:900px;height:auto;display:block;margin:0 auto;font-family:sans-serif">
<path d="M130 160 L170 70" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M130 175 L350 175" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M490 175 L540 175" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M670 175 L720 175" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<rect x="10" y="140" width="120" height="70" rx="8" fill="#f0f0f0" stroke="#999"/>
<text x="70" y="170.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Browser</text>
<text x="70" y="187.5" text-anchor="middle" font-size="11" fill="#1a1a1a">types the URL</text>
<rect x="170" y="30" width="130" height="60" rx="8" fill="#fff4e0" stroke="#b9822f"/>
<text x="235" y="55.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">DNS</text>
<text x="235" y="72.5" text-anchor="middle" font-size="11" fill="#1a1a1a">name to address</text>
<rect x="350" y="140" width="140" height="70" rx="8" fill="#e8f0fe" stroke="#4a6fa5"/>
<text x="420" y="170.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Load balancer</text>
<text x="420" y="187.5" text-anchor="middle" font-size="11" fill="#1a1a1a">TLS ends here</text>
<rect x="540" y="140" width="130" height="70" rx="8" fill="#e6f4ea" stroke="#3f8f5a"/>
<text x="605" y="170.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">App server</text>
<text x="605" y="187.5" text-anchor="middle" font-size="11" fill="#1a1a1a">your code</text>
<rect x="720" y="140" width="130" height="70" rx="8" fill="#fff4e0" stroke="#b9822f"/>
<text x="785" y="170.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Database</text>
<text x="785" y="187.5" text-anchor="middle" font-size="11" fill="#1a1a1a">the data</text>
<rect x="7" y="137" width="126" height="76" rx="10" fill="none" stroke="#f5a623" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0;1;1;0;0" keyTimes="0;0.1296;0.1382;0.1684;0.177;0.7057;0.7143;0.7445;0.7531;1" dur="23.2s" repeatCount="indefinite"/></rect>
<rect x="167" y="27" width="136" height="66" rx="10" fill="none" stroke="#f5a623" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.0626;0.0712;0.1014;0.11;1" dur="23.2s" repeatCount="indefinite"/></rect>
<rect x="347" y="137" width="146" height="76" rx="10" fill="none" stroke="#f5a623" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.2431;0.2517;0.2819;0.2905;1" dur="23.2s" repeatCount="indefinite"/></rect>
<rect x="537" y="137" width="136" height="76" rx="10" fill="none" stroke="#f5a623" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0;1;1;0;0;1;1;0;0" keyTimes="0;0.4097;0.4184;0.4485;0.4572;0.5391;0.5477;0.5778;0.5865;0.8724;0.881;0.9112;0.9198;1" dur="23.2s" repeatCount="indefinite"/></rect>
<rect x="717" y="137" width="136" height="76" rx="10" fill="none" stroke="#f5a623" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.4744;0.483;0.5132;0.5218;1" dur="23.2s" repeatCount="indefinite"/></rect>
<text x="450" y="360" text-anchor="middle" font-size="12" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.0172;0.0259;0.123;0.1316;1" dur="23.2s" repeatCount="indefinite"/>1. DNS: the browser looks up the server's IP address</text>
<text x="450" y="360" text-anchor="middle" font-size="12" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.1511;0.1597;0.256;0.2646;1" dur="23.2s" repeatCount="indefinite"/>2. Connect: a TCP handshake, then a TLS handshake to agree on encryption</text>
<text x="450" y="360" text-anchor="middle" font-size="12" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.2646;0.2732;0.4227;0.4313;1" dur="23.2s" repeatCount="indefinite"/>3. The HTTP request goes through the load balancer to an app server</text>
<text x="450" y="360" text-anchor="middle" font-size="12" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.4313;0.4399;0.5347;0.5434;1" dur="23.2s" repeatCount="indefinite"/>4. The app queries the database</text>
<text x="450" y="360" text-anchor="middle" font-size="12" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.5606;0.5692;0.7186;0.7273;1" dur="23.2s" repeatCount="indefinite"/>5. The response travels back to the browser</text>
<text x="450" y="360" text-anchor="middle" font-size="12" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.7273;0.7359;0.9327;0.9414;1" dur="23.2s" repeatCount="indefinite"/>6. The browser renders the page, and fetches the files it refers to</text>
<g opacity="0"><animateMotion dur="23.2s" repeatCount="indefinite" calcMode="linear" keyPoints="0;0;1;1" keyTimes="0;0.0172;0.0712;1" path="M70 150 L235 60"/><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.0172;0.0237;0.0648;0.0712;1" dur="23.2s" repeatCount="indefinite"/><circle r="7" fill="#e08a1e" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke">example.com ?</text></g>
<g opacity="0"><animateMotion dur="23.2s" repeatCount="indefinite" calcMode="linear" keyPoints="0;0;1;1" keyTimes="0;0.0842;0.1382;1" path="M235 70 L70 160"/><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.0842;0.0906;0.1317;0.1382;1" dur="23.2s" repeatCount="indefinite"/><circle r="7" fill="#e08a1e" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke">93.184.216.34</text></g>
<g opacity="0"><animateMotion dur="23.2s" repeatCount="indefinite" calcMode="linear" keyPoints="0;0;1;1" keyTimes="0;0.1511;0.2517;1" path="M70 175 L420 175"/><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.1511;0.1576;0.2452;0.2517;1" dur="23.2s" repeatCount="indefinite"/><circle r="7" fill="#8e44ad" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke">TCP handshake + TLS handshake</text></g>
<g opacity="0"><animateMotion dur="23.2s" repeatCount="indefinite" calcMode="linear" keyPoints="0;0;1;1" keyTimes="0;0.2646;0.4184;1" path="M70 195 L420 195 L605 195"/><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.2646;0.2711;0.4119;0.4184;1" dur="23.2s" repeatCount="indefinite"/><circle r="7" fill="#d9534f" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke">GET /orders (HTTP)</text></g>
<g opacity="0"><animateMotion dur="23.2s" repeatCount="indefinite" calcMode="linear" keyPoints="0;0;1;1" keyTimes="0;0.4313;0.483;1" path="M605 175 L785 175"/><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.4313;0.4378;0.4766;0.483;1" dur="23.2s" repeatCount="indefinite"/><circle r="7" fill="#2f6fdd" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke">SELECT ...</text></g>
<g opacity="0"><animateMotion dur="23.2s" repeatCount="indefinite" calcMode="linear" keyPoints="0;0;1;1" keyTimes="0;0.4959;0.5477;1" path="M785 195 L605 195"/><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.4959;0.5024;0.5412;0.5477;1" dur="23.2s" repeatCount="indefinite"/><circle r="7" fill="#2f6fdd" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke">rows</text></g>
<g opacity="0"><animateMotion dur="23.2s" repeatCount="indefinite" calcMode="linear" keyPoints="0;0;1;1" keyTimes="0;0.5606;0.7143;1" path="M605 215 L420 215 L70 215"/><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.5606;0.5671;0.7079;0.7143;1" dur="23.2s" repeatCount="indefinite"/><circle r="7" fill="#2e9b5f" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke">200 OK + HTML</text></g>
<g opacity="0"><animateMotion dur="23.2s" repeatCount="indefinite" calcMode="linear" keyPoints="0;0;1;1" keyTimes="0;0.7273;0.881;1" path="M70 230 L420 230 L605 230"/><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.7273;0.7337;0.8745;0.881;1" dur="23.2s" repeatCount="indefinite"/><circle r="7" fill="#17a2b8" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke">CSS, JS, images (more requests)</text></g>
</svg>

**Answer:** The browser finds the server's address, opens a secure
connection, sends a request, and renders the response. Eight stages, each
solved by a layer you have already met.

1. **Parse the URL.** Scheme `https` (so port 443 and TLS), host
   `shop.example.com`, path `/orders`. The browser checks its caches first
   (a cached page, HSTS knowledge that this site is HTTPS-only).
2. **DNS lookup** (Application layer). Browser cache, OS cache, then the
   recursive resolver, which walks root, `.com`, and the authoritative
   servers if needed. Result: an IP address and a TTL. See
   [DNS](dns-fundamentals.md).
3. **Route to the address** (Internet layer). Is it on my subnet? No, so
   send it to the default gateway. Routers forward it hop by hop. Your home
   router **NATs** it. See [IP, Routing & NAT](ip-addressing-routing-and-nat.md).
4. **TCP handshake** (Transport layer). SYN, SYN-ACK, ACK to port 443:
   one round trip. See [TCP & UDP](tcp-and-udp.md). (HTTP/3 uses QUIC over
   UDP and combines this with step 5.)
5. **TLS handshake.** ClientHello, the server's certificate is checked,
   keys are agreed: one more round trip. From here everything is encrypted.
   See [HTTP & TLS](http-and-tls.md).
6. **HTTP request.** `GET /orders` with headers and cookies, sent through
   the layers (wrapped as segments, packets and frames). See
   [Network Layers §3](network-layers-osi-and-tcp-ip.md#3-what-is-encapsulation-how-does-data-travel-through-the-layers).
7. **The server side.** A CDN or load balancer terminates TLS and picks a
   server (L4 or L7 balancing). A gateway may check authentication and
   rate limits. The app runs your code, queries a database or cache, and
   builds the response. See
   [API Gateway Request Lifecycle](../../distributed-systems/api-gateway-request-lifecycle-and-patterns.md#3-walk-me-through-what-happens-to-a-request-inside-an-api-gateway)
   and [Django Request Lifecycle](../../python/web-frameworks/django/django-request-lifecycle-and-middleware.md)
   (a framework example).
8. **Response and rendering.** The `200 OK` with HTML comes back along the
   same connection. The browser parses the HTML, finds CSS, JavaScript and
   images, and requests those too (often over the already-open HTTP/2 or
   HTTP/3 connection). It builds the page tree, applies styles, runs
   scripts, and paints pixels.

- **Inside the machine,** every step that sends bytes is a **system call**
  to the kernel, which runs the TCP/IP code and drives the network card.
  See [The OS Kernel](../how-programs-run/operating-system-kernel.md).
- **Where the time goes:** DNS (a few ms if cached, tens if not), TCP
  and TLS (a round trip each), the server's own work, then transferring and
  rendering. For a user far from the server, *round trips* dominate, which is
  why CDNs, connection reuse, HTTP/3 and caching matter so much.
- **What can be cached along the way:** DNS answers (browser, OS, resolver),
  the connection itself (keep-alive), the TLS session, and the response
  (browser cache, CDN, reverse proxy). Each cache removes a step.
- **What can go wrong, and where:**

| Symptom | Layer and cause | First tool |
|---|---|---|
| "Server not found" | DNS: name does not resolve | `dig` |
| Long hang, then timeout | Network: packets dropped, firewall, wrong route | `ping`, `traceroute`, `nc -vz host 443` |
| "Connection refused" | Transport: nothing listening on the port | `ss -ltnp`, `nc` |
| Certificate warning | TLS: expired, wrong name, untrusted | `openssl s_client`, `curl -v` |
| `502` / `504` | Gateway or load balancer cannot reach, or times out waiting for, the app | gateway and app logs |
| `500` | The app crashed or raised an error | app logs and traces |
| Slow only the first time | DNS, TCP and TLS setup | browser Network tab timings |

## 2. "How would you answer this in an interview?"

**Answer:** Go in order, name the layer at each step, and mention caching.

- **Start with one sentence:** "The browser resolves the name to an IP,
  opens a TCP and TLS connection to the server, sends an HTTP request, and
  renders the response."
- **Then walk the stages** from §1, naming the protocol and the layer.
- **Show depth** where the interviewer leans: DNS caching and TTL, the TCP
  handshake and why it costs a round trip, how TLS verifies a certificate,
  what a load balancer and a CDN do, and HTTP/2 or HTTP/3 multiplexing.
- **Mention failure modes and measurement:** where it can fail, and how
  you would find the slow step (browser timings, `curl -w`, traces). See
  [Distributed Tracing](../../distributed-systems/distributed-tracing.md).
- **Adapt to the role:** a backend candidate goes deep on step 7, a
  front-end candidate on step 8, and an infrastructure candidate on steps
  3 to 5.

## 3. Interview Questions You're Likely to Get Asked

**The classic and its variations**

- "What happens when you type a URL into the browser?" — expects the
  eight stages (§1).
- "What happens differently the second time?" — expects caches: DNS,
  connection reuse, TLS resumption, HTTP cache (§1).
- "Which steps need a round trip, and how do you reduce them?" — expects
  DNS, TCP, TLS; remedies: caching, keep-alive, HTTP/3, CDN, closer servers
  (§1).
- "Where does the load balancer sit, and what does it do?" — expects after
  TLS or at the edge, spreading connections or requests (§1, step 7).

**Debugging**

- "A page loads slowly. How do you find out why?" — expects the browser
  Network timings split into DNS, connect, TLS, waiting, download (§1).
- "A user in another country sees timeouts. What do you check?" — expects
  DNS answer for that region, routing and packet loss, CDN coverage, and
  TCP/TLS round trips (§1).

## Code Samples

No dedicated code samples for this page. Time each stage of a real request:

```bash
curl -s -o /dev/null -w "dns %{time_namelookup}s | tcp %{time_connect}s | tls %{time_appconnect}s | first byte %{time_starttransfer}s | total %{time_total}s\n" https://example.com
```
