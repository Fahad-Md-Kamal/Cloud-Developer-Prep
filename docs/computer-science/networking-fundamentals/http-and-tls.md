---
title: "HTTP & TLS: Requests, Versions 1.1 to 3, HTTPS Handshake & Certificates"
---

# HTTP & TLS: Requests, Versions 1.1 to 3, HTTPS Handshake & Certificates

What a web request looks like, how HTTP evolved to move data faster, and how
TLS makes the connection private and trustworthy. Builds on
[TCP & UDP](tcp-and-udp.md) and [DNS](dns-fundamentals.md). The mechanics of
uploads and downloads are in
[How the Internet Moves Files](how-the-internet-moves-files.md). Next:
[What Happens When You Type a URL](what-happens-when-you-type-a-url.md).

## 1. "What is HTTP, and what does a request look like?"

**Answer:** HTTP (HyperText Transfer Protocol) is the application-layer
protocol of the web. A client sends a request, the server sends a response.
Each is plain structured text (in HTTP/1.1).

```text
GET /orders/42 HTTP/1.1                  <- method, path, version
Host: shop.example.com                   <- headers: metadata, one per line
Accept: application/json
Authorization: Bearer eyJhbGciOi...
                                         <- blank line, then an optional body

HTTP/1.1 200 OK                          <- status line
Content-Type: application/json
Cache-Control: max-age=60
Content-Length: 87

{"id": 42, "status": "paid"}             <- body
```

- **Methods** say what you want:

| Method | Meaning | Safe (no change)? | Idempotent (repeat is harmless)? |
|---|---|---|---|
| `GET` | Read | Yes | Yes |
| `POST` | Create or run an action | No | **No** |
| `PUT` | Replace | No | Yes |
| `PATCH` | Partial update | No | Not guaranteed |
| `DELETE` | Remove | No | Yes |

- **Status code classes:** `2xx` success (200 OK, 201 Created, 204 No
  Content), `3xx` redirect (301, 302, 304 Not Modified), `4xx` the client
  is wrong (400, 401 unauthenticated, 403 forbidden, 404, 429 too many
  requests), `5xx` the server failed (500, 502 bad gateway, 503, 504 gateway
  timeout).
- **HTTP is stateless:** each request stands alone. Servers remember users
  with cookies or tokens in headers. See
  [Authentication Patterns](../../architecture/authentication-patterns.md).
- **Idempotency matters for retries:** only retry `POST` if the operation is
  designed to be safe to repeat (an idempotency key). See
  [API Production Readiness](../../architecture/api-production-readiness.md).
- **Caching** is controlled by headers (`Cache-Control`, `ETag`). See
  [Caching](../../python/web-frameworks/django/django-caching-async-and-tasks.md#2-which-cache-levels-does-django-give-me).

## 2. "How did HTTP get faster? HTTP/1.1, 2 and 3"

**Answer:** Each version carries the same request-and-response ideas but
moves them over the network more efficiently.

| | **HTTP/1.1** | **HTTP/2** | **HTTP/3** |
|---|---|---|---|
| Format | Text | Binary frames | Binary frames |
| Runs over | TCP | TCP (usually with TLS) | **QUIC over UDP**, with TLS 1.3 built in |
| Requests at once | One per connection at a time, so browsers open several connections | **Many multiplexed streams on one connection** | Many independent streams on one connection |
| Header size | Repeated in full | Compressed (HPACK) | Compressed (QPACK) |
| Main weakness | Slow pages waste connections | **TCP head-of-line blocking**: one lost packet stalls all streams | Newer, UDP sometimes blocked on networks |

- **Persistent connections (keep-alive)** came with 1.1: reuse the TCP
  connection for more requests, saving handshakes.
- **HTTP/2 multiplexing** removes the need for many connections and tricks
  such as bundling files, but a single lost TCP packet still delays every
  stream.
- **HTTP/3** fixes that by giving each stream its own loss recovery, joins
  the transport and TLS handshakes to save round trips, and survives a
  device changing networks.
- **Negotiation is automatic:** during TLS, client and server agree on the
  version using **ALPN** (Application-Layer Protocol Negotiation). A server
  may advertise HTTP/3 with an `Alt-Svc` header.
- **For your code:** you rarely choose. Use a modern client or server and
  load balancer, reuse connections, and let the stack negotiate. gRPC is
  built on HTTP/2. See [gRPC Deep Dive](../../architecture/grpc-deep-dive.md).

## 3. "What does TLS do, and what does HTTPS add?"

**Answer:** TLS (Transport Layer Security) wraps a connection so it is
private, tamper-proof and authenticated. **HTTPS is simply HTTP carried
inside TLS.**

- **Three guarantees:**
    - **Confidentiality:** nobody on the path can read the data.
    - **Integrity:** nobody can change it without being detected.
    - **Authentication:** you are really talking to `shop.example.com`, not
      an impostor. (This relies on certificates, §4.)
- **How it works, in one idea:** use slow **asymmetric cryptography**
  (public and private keys) to *agree on a shared secret*, then use fast
  **symmetric encryption** with that secret for all the data. See
  [Cryptography Fundamentals](../../security/cryptography-fundamentals.md).
- **Where TLS sits:** between TCP and HTTP. It is why "TLS termination" is a
  job for load balancers and gateways: they decrypt at the edge. See
  [TLS Termination with ACM](../../cloud-devops/aws/compute/load-balancing-and-dns.md#tls-termination-with-acm)
  and [API Gateway Request Lifecycle](../../distributed-systems/api-gateway-request-lifecycle-and-patterns.md#3-walk-me-through-what-happens-to-a-request-inside-an-api-gateway).
- **Versions:** use TLS 1.2 or 1.3. SSL and TLS 1.0/1.1 are obsolete and
  insecure. People still say "SSL certificate", but it is TLS.

## 4. "What is the TLS handshake?"

<svg viewBox="0 0 860 470" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Live view of a TLS 1.3 handshake and the encrypted HTTP request that follows: hello messages exchange keys, the client checks the certificate, then both sides encrypt everything" style="width:100%;max-width:860px;height:auto;display:block;margin:0 auto;font-family:sans-serif">
<rect x="83" y="66" width="4" height="340" rx="2" fill="#bbb" stroke="#bbb"/>
<rect x="773" y="66" width="4" height="340" rx="2" fill="#bbb" stroke="#bbb"/>
<rect x="10" y="20" width="150" height="46" rx="8" fill="#e8f0fe" stroke="#4a6fa5"/>
<text x="85" y="47" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Browser</text>
<rect x="700" y="20" width="150" height="46" rx="8" fill="#e6f4ea" stroke="#3f8f5a"/>
<text x="775" y="47" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Server</text>
<text x="430" y="86" text-anchor="middle" font-size="11" fill="#555">TCP is already connected. Time flows downward.</text>
<rect x="7" y="17" width="156" height="52" rx="10" fill="none" stroke="#f5a623" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0;1;1;0;0" keyTimes="0;0.2847;0.2935;0.4124;0.4212;0.8591;0.8679;0.8987;0.9075;1" dur="22.7s" repeatCount="indefinite"/></rect>
<rect x="697" y="17" width="156" height="52" rx="10" fill="none" stroke="#f5a623" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0;1;1;0;0;1;1;0;0" keyTimes="0;0.1357;0.1445;0.1753;0.1841;0.5613;0.5701;0.601;0.6098;0.7102;0.719;0.7498;0.7586;1" dur="22.7s" repeatCount="indefinite"/></rect>
<text x="430" y="448" text-anchor="middle" font-size="12" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.0176;0.0264;0.1577;0.1665;1" dur="22.7s" repeatCount="indefinite"/>1. ClientHello: supported ciphers, and the client's half of a key exchange</text>
<text x="430" y="448" text-anchor="middle" font-size="12" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.1665;0.1753;0.3067;0.3155;1" dur="22.7s" repeatCount="indefinite"/>2. The server replies with its key half, its certificate, and a signed Finished message</text>
<text x="430" y="448" text-anchor="middle" font-size="12" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.3155;0.3243;0.4124;0.4212;1" dur="22.7s" repeatCount="indefinite"/>3. The browser checks the certificate: signed by a trusted authority, right name, not expired</text>
<text x="430" y="448" text-anchor="middle" font-size="12" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.4433;0.4521;0.5834;0.5922;1" dur="22.7s" repeatCount="indefinite"/>4. Both sides now share a secret key. Everything after this is encrypted</text>
<text x="430" y="448" text-anchor="middle" font-size="12" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.5922;0.601;0.7322;0.741;1" dur="22.7s" repeatCount="indefinite"/>5. The HTTP request is sent encrypted. Nobody on the path can read it</text>
<text x="430" y="448" text-anchor="middle" font-size="12" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.741;0.7498;0.9384;0.9472;1" dur="22.7s" repeatCount="indefinite"/>6. The response comes back encrypted. TLS 1.3 needed one round trip before data</text>
<g opacity="0"><animateMotion dur="22.7s" repeatCount="indefinite" calcMode="linear" keyPoints="0;0;1;1" keyTimes="0;0.0176;0.1445;1" path="M85 100 L775 140"/><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.0176;0.0242;0.1379;0.1445;1" dur="22.7s" repeatCount="indefinite"/><circle r="7" fill="#d9534f" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke">ClientHello</text></g>
<g opacity="0"><animateMotion dur="22.7s" repeatCount="indefinite" calcMode="linear" keyPoints="0;0;1;1" keyTimes="0;0.1665;0.2935;1" path="M775 150 L85 200"/><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.1665;0.1731;0.2869;0.2935;1" dur="22.7s" repeatCount="indefinite"/><circle r="7" fill="#e08a1e" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke">ServerHello + certificate + Finished</text></g>
<g opacity="0"><animateMotion dur="22.7s" repeatCount="indefinite" calcMode="linear" keyPoints="0;0;1;1" keyTimes="0;0.4433;0.5701;1" path="M85 240 L775 280"/><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.4433;0.4499;0.5635;0.5701;1" dur="22.7s" repeatCount="indefinite"/><circle r="7" fill="#2e9b5f" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke">Finished (encrypted from here)</text></g>
<g opacity="0"><animateMotion dur="22.7s" repeatCount="indefinite" calcMode="linear" keyPoints="0;0;1;1" keyTimes="0;0.5922;0.719;1" path="M85 300 L775 335"/><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.5922;0.5988;0.7124;0.719;1" dur="22.7s" repeatCount="indefinite"/><circle r="7" fill="#2f6fdd" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke">GET /orders (encrypted)</text></g>
<g opacity="0"><animateMotion dur="22.7s" repeatCount="indefinite" calcMode="linear" keyPoints="0;0;1;1" keyTimes="0;0.741;0.8679;1" path="M775 345 L85 385"/><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.741;0.7476;0.8613;0.8679;1" dur="22.7s" repeatCount="indefinite"/><circle r="7" fill="#2f6fdd" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke">200 OK (encrypted)</text></g>
</svg>

**Answer:** A short exchange that proves the server's identity and creates
a shared key. In TLS 1.3 it takes **one round trip** after the TCP
connection is open.

1. **ClientHello:** the browser lists the encryption methods it supports and
   sends its half of a key exchange, plus the server name it wants (**SNI**,
   Server Name Indication, so one IP can host many sites).
2. **ServerHello:** the server picks the methods, sends its half of the
   key exchange and its **certificate**, and a signed "Finished" message.
3. **The browser verifies the certificate** (§5). If it fails, you see a
   browser warning.
4. **Both sides compute the same secret key.** Everything after this is
   encrypted: the HTTP request and response.
- **Cost:** the TCP handshake (1 round trip) plus the TLS handshake (1 round
  trip) before the first HTTP byte. Connection reuse and **session
  resumption** avoid repeating it. TLS 1.3 can even send data with the
  first message when resuming ("0-RTT"), with a replay-attack caveat.
- **Forward secrecy:** each session uses fresh temporary keys, so recorded
  traffic cannot be decrypted later even if the server's private key leaks.

## 5. "What is a certificate, and how is it trusted?"

**Answer:** A certificate is a signed statement: "this public key belongs to
`shop.example.com`". Your device trusts it because a trusted authority
signed it.

- **Contents:** the domain names it covers (SAN, Subject Alternative Name),
  the server's **public key**, who issued it, and the dates it is valid.
- **Chain of trust:** the server's certificate is signed by an
  *intermediate* CA (Certificate Authority), which is signed by a *root* CA.
  Your operating system and browser ship with a list of trusted roots. The
  server sends its certificate and the intermediates, and the client checks
  the chain up to a root it already trusts.
- **What the client checks:**
    1. The chain leads to a trusted root.
    2. The certificate has not expired.
    3. The name in the certificate matches the host you asked for.
    4. It has not been revoked.
- **Getting one:** a CA verifies you control the domain (for example by a
  DNS record or a file on the site). **Let's Encrypt** provides free
  certificates through the ACME protocol, with automatic renewal (they are
  short-lived, so automation is essential). Cloud providers offer managed
  certificates that renew themselves (AWS Certificate Manager).
- **Common failures and what they mean:**

| Error | Cause |
|---|---|
| Certificate expired | Renewal failed. The most common outage |
| Name mismatch | Certificate does not list this hostname |
| Untrusted issuer / unknown CA | Self-signed certificate, or a missing intermediate |
| Handshake failure | No TLS version or cipher in common |
| Clock skew | A device with a wrong date thinks it is expired |

- **Mutual TLS (mTLS):** the *client* also presents a certificate, so both
  sides are authenticated. Used between services (service meshes) and for
  machine-to-machine security. See
  [Service Boundaries & Architecture](../../distributed-systems/service-boundaries-and-architecture.md#2-api-gateway-vs-service-mesh).
- **HSTS** (HTTP Strict Transport Security) tells browsers to always use
  HTTPS for your site, preventing downgrade attacks.

## 6. "How do I look at HTTP and TLS myself?"

```bash
curl -v https://example.com -o /dev/null         # the TLS handshake and the HTTP request and response
curl -sI https://example.com                     # only the response headers
curl --http2 -sI https://example.com | head -1   # force HTTP/2
curl --http3 -sI https://example.com | head -1   # HTTP/3 (needs a curl built with it)
openssl s_client -connect example.com:443 -servername example.com </dev/null | openssl x509 -noout -dates -subject -issuer
```

- **Browser developer tools** (Network tab) show the protocol version
  (`h2` or `h3`), timings split into DNS, connect, TLS and waiting, and
  every header.
- **`Timing`:** a slow first request is often DNS plus TCP plus TLS. A slow
  later request is the server.

## 7. Interview Questions You're Likely to Get Asked

**HTTP**

- "GET vs POST? Which are idempotent?" — expects safe and idempotent
  definitions (§1).
- "What is the difference between 401 and 403? 502 and 504?" — expects
  unauthenticated vs forbidden, bad upstream response vs upstream timeout
  (§1).
- "What changed in HTTP/2 and HTTP/3?" — expects multiplexing, header
  compression, QUIC removing TCP head-of-line blocking (§2).
- "What does HTTP being stateless mean?" — expects each request independent,
  state carried by cookies or tokens (§1).

**TLS**

- "What happens during a TLS handshake?" — expects hello messages, key
  exchange, certificate verification, shared key (§4).
- "Why use both asymmetric and symmetric encryption?" — expects asymmetric
  to agree on a secret, symmetric for fast bulk encryption (§3).
- "How does a browser decide to trust a certificate?" — expects the chain
  to a trusted root, name, dates, revocation (§5).
- "Why did my HTTPS site suddenly show an error?" — expects expired
  certificate as the first suspect (§5).
- "What is mTLS?" — expects both sides present certificates (§5).

## Code Samples

No dedicated code samples for this page. Use the `curl` and `openssl`
commands in §6, or from Python:

```python
import ssl, socket
ctx = ssl.create_default_context()                       # verifies the chain and the hostname
with socket.create_connection(("example.com", 443)) as sock:
    with ctx.wrap_socket(sock, server_hostname="example.com") as tls:
        print(tls.version(), tls.cipher())               # e.g. TLSv1.3 and the cipher suite
        print(tls.getpeercert()["notAfter"])             # when the certificate expires
```
