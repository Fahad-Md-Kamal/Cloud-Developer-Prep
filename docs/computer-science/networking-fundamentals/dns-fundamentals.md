---
title: "DNS Fundamentals: Resolution, Caching, Record Types & Troubleshooting"
---

# DNS Fundamentals: Resolution, Caching, Record Types & Troubleshooting

How a name like `example.com` becomes an IP address, who answers at each
step, and why "it's always DNS" is a joke with a real basis. This is the
vendor-neutral foundation. The AWS service (Route 53 records and routing
policies) is in
[Load Balancing & DNS](../../cloud-devops/aws/compute/load-balancing-and-dns.md#how-dns-resolution-actually-works).
Builds on [TCP & UDP](tcp-and-udp.md) (DNS mostly uses UDP). Next:
[HTTP & TLS](http-and-tls.md).

## 1. "What is DNS and why do we need it?"

**Answer:** DNS (the Domain Name System) is the internet's phone book. It
turns human-friendly names into IP addresses, and back.

- **Why:** people remember `example.com`. Networks route to `93.184.216.34`.
- **It also lets operators move things:** point the name at a new server
  and users never notice.
- **It is a distributed database,** not one server. No single machine knows
  every name. Responsibility is split into a hierarchy (§2), and answers
  are cached everywhere.
- **Nearly everything starts with a DNS lookup:** web, email, API calls,
  service-to-service calls. When DNS is slow or down, everything looks
  broken.

## 2. "How does a lookup actually work?"

<svg viewBox="0 0 900 420" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Live view of DNS resolution: a browser asks a resolver, which walks root, top-level domain and authoritative servers to find the address, then caches it so the next lookup is instant" style="width:100%;max-width:900px;height:auto;display:block;margin:0 auto;font-family:sans-serif">
<circle cx="116.96" cy="368" r="6" fill="#d9534f" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="200.24" cy="368" r="6" fill="#e08a1e" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="406.72" cy="368" r="6" fill="#2e9b5f" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="563.92" cy="368" r="6" fill="#17a2b8" stroke="#ffffff" stroke-width="1.5"/>
<path d="M150 197 L230 197" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M400 175 L580 62" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M400 197 L580 182" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M400 220 L580 302" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M80 180 L315 180" fill="none" stroke="#d9534f" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M315 172 L680 62 L320 180 L680 182 L320 195 L680 302 L320 212" fill="none" stroke="#e08a1e" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M315 222 L80 222" fill="none" stroke="#2e9b5f" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M80 205 L315 205 L315 240 L80 240" fill="none" stroke="#17a2b8" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<rect x="10" y="160" width="140" height="74" rx="8" fill="#f0f0f0" stroke="#999"/>
<text x="80" y="192.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Browser + OS</text>
<text x="80" y="209.5" text-anchor="middle" font-size="11" fill="#1a1a1a">cache first</text>
<rect x="230" y="160" width="170" height="74" rx="8" fill="#e8f0fe" stroke="#4a6fa5"/>
<text x="315" y="184" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Recursive resolver</text>
<text x="315" y="201" text-anchor="middle" font-size="11" fill="#1a1a1a">ISP or 8.8.8.8</text>
<text x="315" y="218" text-anchor="middle" font-size="11" fill="#1a1a1a">caches answers</text>
<rect x="580" y="30" width="200" height="64" rx="8" fill="#fff4e0" stroke="#b9822f"/>
<text x="680" y="57.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Root servers</text>
<text x="680" y="74.5" text-anchor="middle" font-size="11" fill="#1a1a1a">who runs .com?</text>
<rect x="580" y="150" width="200" height="64" rx="8" fill="#fff4e0" stroke="#b9822f"/>
<text x="680" y="177.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">.com servers</text>
<text x="680" y="194.5" text-anchor="middle" font-size="11" fill="#1a1a1a">who runs example.com?</text>
<rect x="580" y="270" width="200" height="64" rx="8" fill="#e6f4ea" stroke="#3f8f5a"/>
<text x="680" y="297.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">example.com name servers</text>
<text x="680" y="314.5" text-anchor="middle" font-size="11" fill="#1a1a1a">the real answer</text>
<text x="126.96" y="372" text-anchor="start" font-size="11" fill="#1a1a1a">question</text>
<text x="210.24" y="372" text-anchor="start" font-size="11" fill="#1a1a1a">resolver walks the hierarchy</text>
<text x="416.72" y="372" text-anchor="start" font-size="11" fill="#1a1a1a">answer to the client</text>
<text x="573.92" y="372" text-anchor="start" font-size="11" fill="#1a1a1a">second lookup: served from cache</text>
<text x="450" y="398" text-anchor="middle" font-size="11" fill="#555">The first lookup walks the chain. Later lookups for the same name skip it until the TTL expires.</text>
<rect x="227" y="157" width="176" height="80" rx="10" fill="none" stroke="#d9534f" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.3498;0.3859;0.4943;0.5304;1" dur="5.5364s" repeatCount="indefinite"/></rect>
<rect x="577" y="27" width="206" height="70" rx="10" fill="none" stroke="#e08a1e" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.1267;0.1362;0.1647;0.1742;1" dur="21.045s" repeatCount="indefinite"/></rect>
<rect x="577" y="147" width="206" height="70" rx="10" fill="none" stroke="#e08a1e" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.4458;0.4553;0.4838;0.4933;1" dur="21.045s" repeatCount="indefinite"/></rect>
<rect x="577" y="267" width="206" height="70" rx="10" fill="none" stroke="#e08a1e" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.7637;0.7732;0.8017;0.8112;1" dur="21.045s" repeatCount="indefinite"/></rect>
<rect x="7" y="157" width="146" height="80" rx="10" fill="none" stroke="#2e9b5f" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0;1;1;0;0" keyTimes="0;0.8843;0.9192;0.9651;1;1;1;1;1;1" dur="5.7364s" repeatCount="indefinite"/></rect>
<rect x="225" y="155" width="180" height="84" rx="11" fill="none" stroke="#17a2b8" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.1455;0.2349;0.5028;0.5921;1" dur="2.2396s" repeatCount="indefinite"/></rect>
<g opacity="0"><animateMotion dur="5.5364s" begin="-0s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.3859;1" path="M80 180 L315 180"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0309;0.355;0.3859;1" dur="5.5364s" begin="-0s" repeatCount="indefinite"/><circle r="7" fill="#d9534f" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0181;0.3678;0.3859;1" dur="5.5364s" repeatCount="indefinite"/>example.com ?</text></g>
<g opacity="0"><animateMotion dur="21.045s" begin="-0.6s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.962;1" path="M315 172 L680 62 L320 180 L680 182 L320 195 L680 302 L320 212"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0119;0.9501;0.962;1" dur="21.045s" begin="-0.6s" repeatCount="indefinite"/><circle r="7" fill="#e08a1e" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0.6s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0048;0.1599;0.1647;1" dur="21.045s" repeatCount="indefinite"/>ask a root server</text><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0.6s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.1647;0.1694;0.3236;0.3283;1" dur="21.045s" repeatCount="indefinite"/>root: ask the .com servers</text><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0.6s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.3283;0.3331;0.4791;0.4838;1" dur="21.045s" repeatCount="indefinite"/>ask a .com server</text><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0.6s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.4838;0.4886;0.6347;0.6395;1" dur="21.045s" repeatCount="indefinite"/>ask example.com's servers</text><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0.6s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.6395;0.6442;0.7969;0.8017;1" dur="21.045s" repeatCount="indefinite"/>ask the name server</text><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0.6s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.8017;0.8064;0.9572;0.962;1" dur="21.045s" repeatCount="indefinite"/>93.184.216.34, TTL 300</text></g>
<g opacity="0"><animateMotion dur="5.7364s" begin="-2.6s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.3724;1" path="M315 222 L80 222"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0298;0.3426;0.3724;1" dur="5.7364s" begin="-2.6s" repeatCount="indefinite"/><circle r="7" fill="#2e9b5f" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-2.6s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0174;0.355;0.3724;1" dur="5.7364s" repeatCount="indefinite"/>answer 93.184.216.34</text></g>
<g opacity="0"><animateMotion dur="4.4792s" begin="-1s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.7321;1" path="M80 205 L315 205 L315 240 L80 240"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0558;0.6763;0.7321;1" dur="4.4792s" begin="-1s" repeatCount="indefinite"/><circle r="7" fill="#17a2b8" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-1s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0223;0.3184;0.3407;1" dur="4.4792s" repeatCount="indefinite"/>example.com ?</text><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-1s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.3407;0.363;0.3691;0.3914;1" dur="4.4792s" repeatCount="indefinite"/>cache hit</text><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-1s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.3914;0.4137;0.7098;0.7321;1" dur="4.4792s" repeatCount="indefinite"/>answer in under a millisecond</text></g>
<g opacity="0"><animateMotion dur="4.4792s" begin="-3.2396s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.7321;1" path="M80 205 L315 205 L315 240 L80 240"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0558;0.6763;0.7321;1" dur="4.4792s" begin="-3.2396s" repeatCount="indefinite"/><circle r="7" fill="#17a2b8" stroke="#ffffff" stroke-width="2"/></g>
</svg>

**Answer:** A resolver asks a chain of servers, each pointing closer to the
answer, then caches the result.

- **The roles:**
    - **Stub resolver:** the small client built into your operating system
      and browser. It asks the next one and caches answers.
    - **Recursive resolver:** a server that does the work for you, usually
      run by your ISP, company, or a public service (such as 8.8.8.8 or
      1.1.1.1). It walks the hierarchy and caches.
    - **Authoritative name servers:** the servers that hold the real records
      for a domain. The owner of `example.com` runs or rents these.
- **The hierarchy**, read right to left: `www . example . com .`
    1. **Root servers** know who runs each top-level domain (`.com`,
       `.org`, `.uk`).
    2. **TLD (top-level domain) servers** for `.com` know who runs
       `example.com`.
    3. **Authoritative servers** for `example.com` know `www.example.com`'s
       address.
- **The steps for an uncached name:**
    1. The browser checks its own cache and the OS cache, then asks the
       recursive resolver.
    2. The resolver asks a root server, which says "ask the .com servers".
    3. It asks a .com server, which says "ask example.com's name servers".
    4. It asks those, which return the address and a **TTL**.
    5. The resolver caches the answer, and replies to your computer.
- **Caching is why DNS is fast.** The second lookup is answered from a cache
  in well under a millisecond. Each record has a **TTL** (Time To Live):
  how many seconds anyone may keep it.
- **Transport:** DNS normally uses **UDP port 53**: one small question, one
  small answer. It falls back to TCP for large answers. Encrypted variants
  (DNS over TLS on 853, DNS over HTTPS on 443) hide the questions from the
  network.

## 3. "What are the common record types?"

**Answer:** Each record type answers a different question about a name.

| Record | Meaning | Example |
|---|---|---|
| **A** | Name to an IPv4 address | `api.example.com A 93.184.216.34` |
| **AAAA** | Name to an IPv6 address | `api.example.com AAAA 2606:2800::1` |
| **CNAME** | Name is an alias of another name | `www.example.com CNAME example.com` |
| **MX** | Where to deliver email for the domain | `example.com MX 10 mail.example.com` |
| **TXT** | Free text: email security (SPF, DKIM), domain ownership proofs | `"v=spf1 include:_spf.example.com ~all"` |
| **NS** | Which name servers are authoritative for the domain | `example.com NS ns1.example.com` |
| **SOA** | Zone details: serial number, timers, contact | |
| **PTR** | Reverse lookup: address to name | used in logs and email checks |
| **SRV** | Host and port for a service | service discovery |
| **CAA** | Which certificate authorities may issue certificates | security control |

- **CNAME rules:** a CNAME cannot sit at the bare domain (`example.com`),
  because that name must also hold NS and SOA records. Providers offer an
  "alias" record type for this case (Route 53 has Alias records). See
  [Route 53 records](../../cloud-devops/aws/compute/load-balancing-and-dns.md#route-53-dns-records-routing).
- **Negative answers are cached too:** `NXDOMAIN` ("this name does not
  exist") is remembered for a while.
- **One name, several A records:** the resolver returns them in rotating
  order, a crude form of load distribution ("round-robin DNS").

## 4. "Why do DNS changes seem slow? (TTL and 'propagation')"

**Answer:** Nothing is pushed out. Old answers simply stay in caches until
their TTL runs out.

- **"Propagation" is cache expiry.** If a record had a TTL of 3600 seconds,
  some resolvers may serve the old value for up to an hour after you change
  it.
- **Plan migrations:** lower the TTL (to 60 or 300 seconds) a day or more
  *before* the change, make the change, verify, and raise the TTL again.
- **A low TTL costs more queries.** A high TTL means slow failover. Choose
  by how quickly you need to move traffic.
- **Some software caches DNS longer than the TTL** (a long-running Java
  process, a connection pool, a misconfigured proxy). A service that
  resolves a name once at startup will keep using the old address. This
  matters with load balancers that change IPs. See
  [Load Balancing & DNS](../../cloud-devops/aws/compute/load-balancing-and-dns.md).
- **DNS-based failover and routing** (health-checked records, geographic or
  weighted answers) depend on TTLs being short enough to matter.

## 5. "How do I troubleshoot DNS?"

**Answer:** Ask the resolver directly and look at the whole answer.

```bash
dig example.com                 # the full answer: records, TTL, which server answered
dig +short example.com A        # just the addresses
dig @8.8.8.8 example.com        # ask a specific resolver, to compare with yours
dig +trace example.com          # walk the hierarchy yourself: root -> .com -> authoritative
dig example.com MX              # a different record type
nslookup example.com            # the older, simpler tool
cat /etc/resolv.conf            # which resolver this machine uses
```

| Symptom | Likely cause |
|---|---|
| `NXDOMAIN` | The name does not exist: typo, missing record, wrong zone |
| `SERVFAIL` | The resolver could not get a valid answer: broken authoritative server, DNSSEC failure |
| Timeout | The resolver is unreachable or a firewall blocks port 53 |
| Works on one machine, not another | A different resolver, or a stale cache, or `/etc/hosts` overriding |
| Intermittent slowness | Resolver overloaded, or the `ndots` search-list effect in Kubernetes |

- **`/etc/hosts`** is checked before DNS, and overrides it. It is a common
  hidden cause of "wrong server" mysteries.
- **Kubernetes:** names like `orders.shop.svc.cluster.local` are answered by
  CoreDNS inside the cluster. See
  [DNS in Kubernetes](../../cloud-devops/kubernetes/kubernetes-services-ingress-and-dns.md#3-how-does-service-discovery-and-dns-work).
- **Never assume DNS is "just working."** Set timeouts on lookups, and
  consider what your service does when DNS is slow.

## 6. "What are the security issues with DNS?"

- **Spoofing and cache poisoning:** an attacker tricks a resolver into
  caching a wrong address, sending users to a fake server. See
  [ARP and DNS spoofing](../../security/network-security-fundamentals.md#3-whats-actually-happening-in-arp-spoofing-and-dns-spoofing-why-do-these-attacks-work-at-all).
- **DNSSEC** adds signatures to records so resolvers can verify they are
  genuine. It protects authenticity, not privacy.
- **DNS over HTTPS/TLS** encrypts the questions, for privacy.
- **Domain hijacking and dangling records:** an old CNAME pointing at a
  deleted cloud resource can be claimed by an attacker ("subdomain
  takeover"). Remove records when you remove the thing they point at.
- **DNS as an attack tool:** large amplified responses are used in DDoS
  attacks, and malware can hide data in DNS queries. Monitoring DNS is a
  common security practice.

## 7. Interview Questions You're Likely to Get Asked

**Concepts**

- "What happens when you type a domain name into a browser, as far as DNS
  is concerned?" — expects the stub, recursive resolver, root, TLD,
  authoritative chain, and caching (§2).
- "Recursive resolver vs authoritative server?" — expects who does the
  walking vs who holds the real data (§2).
- "What is a TTL and why does it matter?" — expects cache lifetime, and the
  trade-off between speed of change and load (§2, §4).

**Practice**

- "A vs CNAME vs ALIAS?" — expects address vs name alias, and the apex
  restriction (§3).
- "You changed a DNS record, but some users still see the old site. Why?"
  — expects cached answers until the TTL expires, not propagation (§4).
- "How would you migrate a service to a new IP with no downtime?" —
  expects lowering the TTL first (§4).
- "How do you debug a name that will not resolve?" — expects `dig`,
  comparing resolvers, `+trace`, and `/etc/hosts` (§5).

## Code Samples

No dedicated code samples for this page. See DNS from code:

```python
import socket
print(socket.getaddrinfo("example.com", 443, type=socket.SOCK_STREAM))   # what the OS resolver returns

# Note: this uses the system resolver and its cache. For raw DNS queries use the dnspython package.
```
