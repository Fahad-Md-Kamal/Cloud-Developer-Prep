---
title: "AWS Networking: VPC & Subnet Design"
---

# AWS Networking: VPC & Subnet Design

!!! tip "New to networking?"
    This page assumes the basics. Start with [IP, Routing & NAT](../../../computer-science/networking-fundamentals/ip-addressing-routing-and-nat.md), [Network Layers](../../../computer-science/networking-fundamentals/network-layers-osi-and-tcp-ip.md) in [Networking Fundamentals](../../../computer-science/networking-fundamentals/network-layers-osi-and-tcp-ip.md).

A hand-built VPC lab, worked from first principles: what a VPC actually is, the
bit-math behind CIDR notation, why subnets split into public and private, and
how route tables decide where traffic goes. Two full CIDR practice sets are
included further down — work through them on paper before checking the
answers, since mid-octet math is the part that trips people up in interviews.
Continues in [VPC Security, Gateways & the Hands-On Build](vpc-security-groups-and-flow-logs.md),
which covers Internet/NAT gateways, security groups vs. NACLs, flow logs, and
the full step-by-step build of this VPC.

## What a VPC Is

- A VPC (Virtual Private Cloud) is your own isolated network within an AWS
  region — think of it as your private data centre network in the cloud.
- Nothing can enter or leave your VPC unless you explicitly allow it.
- When you create a VPC, you define a CIDR block — the total pool of private
  IP addresses available to everything inside it.

<svg viewBox="0 0 860 470" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Live view of traffic in a VPC: user requests through a public load balancer, private server updates through a NAT Gateway, and a blocked direct connection, all at once" style="width:100%;max-width:860px;height:auto;display:block;margin:0 auto;font-family:sans-serif">
<rect x="20" y="140" width="820" height="270" rx="10" fill="#fafafa" stroke="#bbb"/>
<rect x="40" y="172" width="380" height="200" rx="8" fill="#fdf0ec" stroke="#dc4c2f"/>
<rect x="440" y="172" width="380" height="200" rx="8" fill="#eef0fe" stroke="#4f46e5"/>
<circle cx="95.36" cy="436" r="6" fill="#d9534f" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="203.28" cy="436" r="6" fill="#2e9b5f" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="317.36" cy="436" r="6" fill="#e08a1e" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="486.88" cy="436" r="6" fill="#2f6fdd" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="594.8" cy="436" r="6" fill="#8e44ad" stroke="#ffffff" stroke-width="1.5"/>
<path d="M430 50 L430 76" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M430 120 L145 210" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M430 120 L325 210" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M220 240 L250 240" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M145 270 L145 310 L545 310 L545 270" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M620 240 L650 240" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M430 28 L430 98 L145 240 L145 300 L545 300 L545 240 L725 240" fill="none" stroke="#d9534f" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M725 255 L545 255 L545 322 L145 322 L145 255 L415 108 L460 28" fill="none" stroke="#2e9b5f" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M560 270 L560 335 L325 335 L325 270 L440 125 L470 28" fill="none" stroke="#e08a1e" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M500 28 L480 108 L345 235 L335 345 L560 345 L560 270" fill="none" stroke="#2f6fdd" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M395 28 L395 98" fill="none" stroke="#8e44ad" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<rect x="360" y="6" width="140" height="44" rx="8" fill="#ffffff" stroke="#555"/>
<text x="430" y="32" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Internet</text>
<rect x="345" y="76" width="170" height="44" rx="8" fill="#eef0fe" stroke="#4f46e5"/>
<text x="430" y="102" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Internet Gateway</text>
<rect x="70" y="210" width="150" height="60" rx="8" fill="#ffffff" stroke="#dc4c2f"/>
<text x="145" y="235.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Load balancer</text>
<text x="145" y="252.5" text-anchor="middle" font-size="11" fill="#1a1a1a">ALB</text>
<rect x="250" y="210" width="150" height="60" rx="8" fill="#ffffff" stroke="#dc4c2f"/>
<text x="325" y="235.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">NAT Gateway</text>
<text x="325" y="252.5" text-anchor="middle" font-size="11" fill="#1a1a1a">outbound only</text>
<rect x="470" y="210" width="150" height="60" rx="8" fill="#ffffff" stroke="#4f46e5"/>
<text x="545" y="235.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">App server</text>
<text x="545" y="252.5" text-anchor="middle" font-size="11" fill="#1a1a1a">EC2, no public IP</text>
<rect x="650" y="210" width="150" height="60" rx="8" fill="#ffffff" stroke="#4f46e5"/>
<text x="725" y="235.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Database</text>
<text x="725" y="252.5" text-anchor="middle" font-size="11" fill="#1a1a1a">RDS</text>
<text x="34" y="160" text-anchor="start" font-size="13" font-weight="bold" fill="#3730a3">VPC 10.0.0.0/16</text>
<text x="54" y="190" text-anchor="start" font-size="12" font-weight="bold" fill="#a02622">Public subnet 10.0.1.0/24</text>
<text x="230" y="394" text-anchor="middle" font-size="11" fill="#555">route table: 0.0.0.0/0 -&gt; Internet Gateway</text>
<text x="454" y="190" text-anchor="start" font-size="12" font-weight="bold" fill="#3730a3">Private subnet 10.0.10.0/24</text>
<text x="630" y="394" text-anchor="middle" font-size="11" fill="#555">route table: 0.0.0.0/0 -&gt; NAT Gateway</text>
<text x="560" y="108" text-anchor="start" font-size="11" font-weight="bold" fill="#8e44ad">X dropped: no public IP, no route</text>
<text x="105.36" y="440" text-anchor="start" font-size="11" fill="#1a1a1a">user request</text>
<text x="213.28" y="440" text-anchor="start" font-size="11" fill="#1a1a1a">reply to user</text>
<text x="327.36" y="440" text-anchor="start" font-size="11" fill="#1a1a1a">private server updates</text>
<text x="496.88" y="440" text-anchor="start" font-size="11" fill="#1a1a1a">update reply</text>
<text x="604.8" y="440" text-anchor="start" font-size="11" fill="#1a1a1a">direct attempt (blocked)</text>
<rect x="342" y="73" width="176" height="50" rx="10" fill="none" stroke="#d9534f" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.1165;0.1773;0.3597;0.4205;1" dur="3.29s" repeatCount="indefinite"/></rect>
<rect x="67" y="207" width="156" height="66" rx="10" fill="none" stroke="#d9534f" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0;1;1;0;0" keyTimes="0;0.923;0.9838;0.9838;1;1;1;1;1;1" dur="3.29s" repeatCount="indefinite"/></rect>
<rect x="467" y="207" width="156" height="66" rx="10" fill="none" stroke="#d9534f" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.2401;0.3009;0.4833;0.5441;1" dur="3.29s" repeatCount="indefinite"/></rect>
<rect x="647" y="207" width="156" height="66" rx="10" fill="none" stroke="#d9534f" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.6961;0.7568;0.9392;1;1" dur="3.29s" repeatCount="indefinite"/></rect>
<rect x="247" y="207" width="156" height="66" rx="10" fill="none" stroke="#e08a1e" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.4329;0.4906;0.6638;0.7215;1" dur="3.465s" repeatCount="indefinite"/></rect>
<rect x="340" y="71" width="180" height="54" rx="11" fill="none" stroke="#e08a1e" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.0343;0.092;0.2652;0.3229;1" dur="3.465s" repeatCount="indefinite"/></rect>
<g opacity="0"><animateMotion dur="9.8701s" begin="-0s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.9189;1" path="M430 28 L430 98 L145 240 L145 300 L545 300 L545 240 L725 240"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0253;0.8936;0.9189;1" dur="9.8701s" begin="-0s" repeatCount="indefinite"/><circle r="7" fill="#d9534f" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0101;0.3685;0.3786;1" dur="9.8701s" repeatCount="indefinite"/>HTTPS request</text><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.3786;0.3887;0.7568;0.767;1" dur="9.8701s" repeatCount="indefinite"/>to the app</text><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.767;0.7771;0.9088;0.9189;1" dur="9.8701s" repeatCount="indefinite"/>SQL query</text></g>
<g opacity="0"><animateMotion dur="9.8701s" begin="-3.29s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.9189;1" path="M430 28 L430 98 L145 240 L145 300 L545 300 L545 240 L725 240"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0253;0.8936;0.9189;1" dur="9.8701s" begin="-3.29s" repeatCount="indefinite"/><circle r="7" fill="#d9534f" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="9.8701s" begin="-6.5801s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.9189;1" path="M430 28 L430 98 L145 240 L145 300 L545 300 L545 240 L725 240"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0253;0.8936;0.9189;1" dur="9.8701s" begin="-6.5801s" repeatCount="indefinite"/><circle r="7" fill="#d9534f" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="10.0768s" begin="-1.7s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.9206;1" path="M725 255 L545 255 L545 322 L145 322 L145 255 L415 108 L460 28"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0248;0.8958;0.9206;1" dur="10.0768s" begin="-1.7s" repeatCount="indefinite"/><circle r="7" fill="#2e9b5f" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-1.7s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0099;0.1943;0.2043;1" dur="10.0768s" repeatCount="indefinite"/>rows</text><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-1.7s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.2043;0.2142;0.8348;0.8447;1" dur="10.0768s" repeatCount="indefinite"/>page</text><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-1.7s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.8447;0.8546;0.9107;0.9206;1" dur="10.0768s" repeatCount="indefinite"/>response</text></g>
<g opacity="0"><animateMotion dur="10.0768s" begin="-5.0589s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.9206;1" path="M725 255 L545 255 L545 322 L145 322 L145 255 L415 108 L460 28"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0248;0.8958;0.9206;1" dur="10.0768s" begin="-5.0589s" repeatCount="indefinite"/><circle r="7" fill="#2e9b5f" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="10.0768s" begin="-8.4178s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.9206;1" path="M725 255 L545 255 L545 322 L145 322 L145 255 L415 108 L460 28"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0248;0.8958;0.9206;1" dur="10.0768s" begin="-8.4178s" repeatCount="indefinite"/><circle r="7" fill="#2e9b5f" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="6.93s" begin="-0.8s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.7835;1" path="M560 270 L560 335 L325 335 L325 270 L440 125 L470 28"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0361;0.7475;0.7835;1" dur="6.93s" begin="-0.8s" repeatCount="indefinite"/><circle r="7" fill="#e08a1e" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0.8s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0144;0.4245;0.4389;1" dur="6.93s" repeatCount="indefinite"/>apt update</text><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0.8s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.4389;0.4533;0.7691;0.7835;1" dur="6.93s" repeatCount="indefinite"/>src = NAT address</text></g>
<g opacity="0"><animateMotion dur="6.93s" begin="-4.265s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.7835;1" path="M560 270 L560 335 L325 335 L325 270 L440 125 L470 28"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0361;0.7475;0.7835;1" dur="6.93s" begin="-4.265s" repeatCount="indefinite"/><circle r="7" fill="#e08a1e" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="7.1522s" begin="-2.6s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.7903;1" path="M500 28 L480 108 L345 235 L335 345 L560 345 L560 270"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.035;0.7553;0.7903;1" dur="7.1522s" begin="-2.6s" repeatCount="indefinite"/><circle r="7" fill="#2f6fdd" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-2.6s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.014;0.4267;0.4407;1" dur="7.1522s" repeatCount="indefinite"/>reply</text><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-2.6s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.4407;0.4547;0.7763;0.7903;1" dur="7.1522s" repeatCount="indefinite"/>reply</text></g>
<g opacity="0"><animateMotion dur="7.1522s" begin="-6.1761s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.7903;1" path="M500 28 L480 108 L345 235 L335 345 L560 345 L560 270"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.035;0.7553;0.7903;1" dur="7.1522s" begin="-6.1761s" repeatCount="indefinite"/><circle r="7" fill="#2f6fdd" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="2s" begin="-0.3s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.5;1" path="M395 28 L395 98"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.04;0.46;0.5;1" dur="2s" begin="-0.3s" repeatCount="indefinite"/><circle r="7" fill="#8e44ad" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0.3s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.05;0.45;0.5;1" dur="2s" repeatCount="indefinite"/>to 10.0.10.5</text></g>
<g opacity="0"><animateMotion dur="2s" begin="-1.3s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.5;1" path="M395 28 L395 98"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.04;0.46;0.5;1" dur="2s" begin="-1.3s" repeatCount="indefinite"/><circle r="7" fill="#8e44ad" stroke="#ffffff" stroke-width="2"/></g>
</svg>

## CIDR Planning on Paper

CIDR (Classless Inter-Domain Routing) notation defines a range of IP
addresses. Before the mental math, here's what's actually happening under
the hood.

### An IP address is just 32 bits (ones and zeros)

You see `10.0.0.0`, but the computer sees:

```
10  .  0   .  0   .  0
↓      ↓      ↓      ↓
00001010.00000000.00000000.00000000
```

- Each of the 4 numbers (called octets) is 8 bits; 4 × 8 = **32 bits total**.
- The range of each octet is 0–255 because 8 bits can represent 2⁸ = 256
  values (`00000000` to `11111111`).

### The `/` number = how many bits are locked

- The number after `/` tells you **how many bits from the left are fixed
  (the network part)**.
- The remaining bits are yours to use for individual addresses (the host
  part).

<svg viewBox="0 0 860 360" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Live view of CIDR notation: a lock sweeps across 32 address bits for /16, /24 and /28 and the number of addresses is shown" style="width:100%;max-width:860px;height:auto;display:block;margin:0 auto;font-family:sans-serif">
<rect x="36" y="70" width="17" height="26" rx="3" fill="#ffffff" stroke="#bbb"/>
<rect x="54" y="70" width="17" height="26" rx="3" fill="#ffffff" stroke="#bbb"/>
<rect x="72" y="70" width="17" height="26" rx="3" fill="#ffffff" stroke="#bbb"/>
<rect x="90" y="70" width="17" height="26" rx="3" fill="#ffffff" stroke="#bbb"/>
<rect x="108" y="70" width="17" height="26" rx="3" fill="#ffffff" stroke="#bbb"/>
<rect x="126" y="70" width="17" height="26" rx="3" fill="#ffffff" stroke="#bbb"/>
<rect x="144" y="70" width="17" height="26" rx="3" fill="#ffffff" stroke="#bbb"/>
<rect x="162" y="70" width="17" height="26" rx="3" fill="#ffffff" stroke="#bbb"/>
<rect x="194" y="70" width="17" height="26" rx="3" fill="#ffffff" stroke="#bbb"/>
<rect x="212" y="70" width="17" height="26" rx="3" fill="#ffffff" stroke="#bbb"/>
<rect x="230" y="70" width="17" height="26" rx="3" fill="#ffffff" stroke="#bbb"/>
<rect x="248" y="70" width="17" height="26" rx="3" fill="#ffffff" stroke="#bbb"/>
<rect x="266" y="70" width="17" height="26" rx="3" fill="#ffffff" stroke="#bbb"/>
<rect x="284" y="70" width="17" height="26" rx="3" fill="#ffffff" stroke="#bbb"/>
<rect x="302" y="70" width="17" height="26" rx="3" fill="#ffffff" stroke="#bbb"/>
<rect x="320" y="70" width="17" height="26" rx="3" fill="#ffffff" stroke="#bbb"/>
<rect x="352" y="70" width="17" height="26" rx="3" fill="#eef0fe" stroke="#bbb"/>
<rect x="370" y="70" width="17" height="26" rx="3" fill="#eef0fe" stroke="#bbb"/>
<rect x="388" y="70" width="17" height="26" rx="3" fill="#eef0fe" stroke="#bbb"/>
<rect x="406" y="70" width="17" height="26" rx="3" fill="#eef0fe" stroke="#bbb"/>
<rect x="424" y="70" width="17" height="26" rx="3" fill="#eef0fe" stroke="#bbb"/>
<rect x="442" y="70" width="17" height="26" rx="3" fill="#eef0fe" stroke="#bbb"/>
<rect x="460" y="70" width="17" height="26" rx="3" fill="#eef0fe" stroke="#bbb"/>
<rect x="478" y="70" width="17" height="26" rx="3" fill="#eef0fe" stroke="#bbb"/>
<rect x="510" y="70" width="17" height="26" rx="3" fill="#eef0fe" stroke="#bbb"/>
<rect x="528" y="70" width="17" height="26" rx="3" fill="#eef0fe" stroke="#bbb"/>
<rect x="546" y="70" width="17" height="26" rx="3" fill="#eef0fe" stroke="#bbb"/>
<rect x="564" y="70" width="17" height="26" rx="3" fill="#eef0fe" stroke="#bbb"/>
<rect x="582" y="70" width="17" height="26" rx="3" fill="#eef0fe" stroke="#bbb"/>
<rect x="600" y="70" width="17" height="26" rx="3" fill="#eef0fe" stroke="#bbb"/>
<rect x="618" y="70" width="17" height="26" rx="3" fill="#eef0fe" stroke="#bbb"/>
<rect x="636" y="70" width="17" height="26" rx="3" fill="#eef0fe" stroke="#bbb"/>
<rect x="36" y="150" width="17" height="26" rx="3" fill="#ffffff" stroke="#bbb"/>
<rect x="54" y="150" width="17" height="26" rx="3" fill="#ffffff" stroke="#bbb"/>
<rect x="72" y="150" width="17" height="26" rx="3" fill="#ffffff" stroke="#bbb"/>
<rect x="90" y="150" width="17" height="26" rx="3" fill="#ffffff" stroke="#bbb"/>
<rect x="108" y="150" width="17" height="26" rx="3" fill="#ffffff" stroke="#bbb"/>
<rect x="126" y="150" width="17" height="26" rx="3" fill="#ffffff" stroke="#bbb"/>
<rect x="144" y="150" width="17" height="26" rx="3" fill="#ffffff" stroke="#bbb"/>
<rect x="162" y="150" width="17" height="26" rx="3" fill="#ffffff" stroke="#bbb"/>
<rect x="194" y="150" width="17" height="26" rx="3" fill="#ffffff" stroke="#bbb"/>
<rect x="212" y="150" width="17" height="26" rx="3" fill="#ffffff" stroke="#bbb"/>
<rect x="230" y="150" width="17" height="26" rx="3" fill="#ffffff" stroke="#bbb"/>
<rect x="248" y="150" width="17" height="26" rx="3" fill="#ffffff" stroke="#bbb"/>
<rect x="266" y="150" width="17" height="26" rx="3" fill="#ffffff" stroke="#bbb"/>
<rect x="284" y="150" width="17" height="26" rx="3" fill="#ffffff" stroke="#bbb"/>
<rect x="302" y="150" width="17" height="26" rx="3" fill="#ffffff" stroke="#bbb"/>
<rect x="320" y="150" width="17" height="26" rx="3" fill="#ffffff" stroke="#bbb"/>
<rect x="352" y="150" width="17" height="26" rx="3" fill="#ffffff" stroke="#bbb"/>
<rect x="370" y="150" width="17" height="26" rx="3" fill="#ffffff" stroke="#bbb"/>
<rect x="388" y="150" width="17" height="26" rx="3" fill="#ffffff" stroke="#bbb"/>
<rect x="406" y="150" width="17" height="26" rx="3" fill="#ffffff" stroke="#bbb"/>
<rect x="424" y="150" width="17" height="26" rx="3" fill="#ffffff" stroke="#bbb"/>
<rect x="442" y="150" width="17" height="26" rx="3" fill="#ffffff" stroke="#bbb"/>
<rect x="460" y="150" width="17" height="26" rx="3" fill="#ffffff" stroke="#bbb"/>
<rect x="478" y="150" width="17" height="26" rx="3" fill="#ffffff" stroke="#bbb"/>
<rect x="510" y="150" width="17" height="26" rx="3" fill="#eef0fe" stroke="#bbb"/>
<rect x="528" y="150" width="17" height="26" rx="3" fill="#eef0fe" stroke="#bbb"/>
<rect x="546" y="150" width="17" height="26" rx="3" fill="#eef0fe" stroke="#bbb"/>
<rect x="564" y="150" width="17" height="26" rx="3" fill="#eef0fe" stroke="#bbb"/>
<rect x="582" y="150" width="17" height="26" rx="3" fill="#eef0fe" stroke="#bbb"/>
<rect x="600" y="150" width="17" height="26" rx="3" fill="#eef0fe" stroke="#bbb"/>
<rect x="618" y="150" width="17" height="26" rx="3" fill="#eef0fe" stroke="#bbb"/>
<rect x="636" y="150" width="17" height="26" rx="3" fill="#eef0fe" stroke="#bbb"/>
<rect x="36" y="230" width="17" height="26" rx="3" fill="#ffffff" stroke="#bbb"/>
<rect x="54" y="230" width="17" height="26" rx="3" fill="#ffffff" stroke="#bbb"/>
<rect x="72" y="230" width="17" height="26" rx="3" fill="#ffffff" stroke="#bbb"/>
<rect x="90" y="230" width="17" height="26" rx="3" fill="#ffffff" stroke="#bbb"/>
<rect x="108" y="230" width="17" height="26" rx="3" fill="#ffffff" stroke="#bbb"/>
<rect x="126" y="230" width="17" height="26" rx="3" fill="#ffffff" stroke="#bbb"/>
<rect x="144" y="230" width="17" height="26" rx="3" fill="#ffffff" stroke="#bbb"/>
<rect x="162" y="230" width="17" height="26" rx="3" fill="#ffffff" stroke="#bbb"/>
<rect x="194" y="230" width="17" height="26" rx="3" fill="#ffffff" stroke="#bbb"/>
<rect x="212" y="230" width="17" height="26" rx="3" fill="#ffffff" stroke="#bbb"/>
<rect x="230" y="230" width="17" height="26" rx="3" fill="#ffffff" stroke="#bbb"/>
<rect x="248" y="230" width="17" height="26" rx="3" fill="#ffffff" stroke="#bbb"/>
<rect x="266" y="230" width="17" height="26" rx="3" fill="#ffffff" stroke="#bbb"/>
<rect x="284" y="230" width="17" height="26" rx="3" fill="#ffffff" stroke="#bbb"/>
<rect x="302" y="230" width="17" height="26" rx="3" fill="#ffffff" stroke="#bbb"/>
<rect x="320" y="230" width="17" height="26" rx="3" fill="#ffffff" stroke="#bbb"/>
<rect x="352" y="230" width="17" height="26" rx="3" fill="#ffffff" stroke="#bbb"/>
<rect x="370" y="230" width="17" height="26" rx="3" fill="#ffffff" stroke="#bbb"/>
<rect x="388" y="230" width="17" height="26" rx="3" fill="#ffffff" stroke="#bbb"/>
<rect x="406" y="230" width="17" height="26" rx="3" fill="#ffffff" stroke="#bbb"/>
<rect x="424" y="230" width="17" height="26" rx="3" fill="#ffffff" stroke="#bbb"/>
<rect x="442" y="230" width="17" height="26" rx="3" fill="#ffffff" stroke="#bbb"/>
<rect x="460" y="230" width="17" height="26" rx="3" fill="#ffffff" stroke="#bbb"/>
<rect x="478" y="230" width="17" height="26" rx="3" fill="#ffffff" stroke="#bbb"/>
<rect x="510" y="230" width="17" height="26" rx="3" fill="#ffffff" stroke="#bbb"/>
<rect x="528" y="230" width="17" height="26" rx="3" fill="#ffffff" stroke="#bbb"/>
<rect x="546" y="230" width="17" height="26" rx="3" fill="#ffffff" stroke="#bbb"/>
<rect x="564" y="230" width="17" height="26" rx="3" fill="#ffffff" stroke="#bbb"/>
<rect x="582" y="230" width="17" height="26" rx="3" fill="#eef0fe" stroke="#bbb"/>
<rect x="600" y="230" width="17" height="26" rx="3" fill="#eef0fe" stroke="#bbb"/>
<rect x="618" y="230" width="17" height="26" rx="3" fill="#eef0fe" stroke="#bbb"/>
<rect x="636" y="230" width="17" height="26" rx="3" fill="#eef0fe" stroke="#bbb"/>
<text x="430" y="24" text-anchor="middle" font-size="14" font-weight="bold" fill="#1a1a1a">The / number = how many bits are locked from the left</text>
<text x="18" y="88" text-anchor="end" font-size="14" font-weight="bold" fill="#3730a3">/16</text>
<text x="44.5" y="88" text-anchor="middle" font-size="12" fill="#1a1a1a">0</text>
<text x="62.5" y="88" text-anchor="middle" font-size="12" fill="#1a1a1a">0</text>
<text x="80.5" y="88" text-anchor="middle" font-size="12" fill="#1a1a1a">0</text>
<text x="98.5" y="88" text-anchor="middle" font-size="12" fill="#1a1a1a">0</text>
<text x="116.5" y="88" text-anchor="middle" font-size="12" fill="#1a1a1a">1</text>
<text x="134.5" y="88" text-anchor="middle" font-size="12" fill="#1a1a1a">0</text>
<text x="152.5" y="88" text-anchor="middle" font-size="12" fill="#1a1a1a">1</text>
<text x="170.5" y="88" text-anchor="middle" font-size="12" fill="#1a1a1a">0</text>
<text x="202.5" y="88" text-anchor="middle" font-size="12" fill="#1a1a1a">0</text>
<text x="220.5" y="88" text-anchor="middle" font-size="12" fill="#1a1a1a">0</text>
<text x="238.5" y="88" text-anchor="middle" font-size="12" fill="#1a1a1a">0</text>
<text x="256.5" y="88" text-anchor="middle" font-size="12" fill="#1a1a1a">0</text>
<text x="274.5" y="88" text-anchor="middle" font-size="12" fill="#1a1a1a">0</text>
<text x="292.5" y="88" text-anchor="middle" font-size="12" fill="#1a1a1a">0</text>
<text x="310.5" y="88" text-anchor="middle" font-size="12" fill="#1a1a1a">0</text>
<text x="328.5" y="88" text-anchor="middle" font-size="12" fill="#1a1a1a">0</text>
<text x="360.5" y="88" text-anchor="middle" font-size="12" fill="#1a1a1a">x</text>
<text x="378.5" y="88" text-anchor="middle" font-size="12" fill="#1a1a1a">x</text>
<text x="396.5" y="88" text-anchor="middle" font-size="12" fill="#1a1a1a">x</text>
<text x="414.5" y="88" text-anchor="middle" font-size="12" fill="#1a1a1a">x</text>
<text x="432.5" y="88" text-anchor="middle" font-size="12" fill="#1a1a1a">x</text>
<text x="450.5" y="88" text-anchor="middle" font-size="12" fill="#1a1a1a">x</text>
<text x="468.5" y="88" text-anchor="middle" font-size="12" fill="#1a1a1a">x</text>
<text x="486.5" y="88" text-anchor="middle" font-size="12" fill="#1a1a1a">x</text>
<text x="518.5" y="88" text-anchor="middle" font-size="12" fill="#1a1a1a">x</text>
<text x="536.5" y="88" text-anchor="middle" font-size="12" fill="#1a1a1a">x</text>
<text x="554.5" y="88" text-anchor="middle" font-size="12" fill="#1a1a1a">x</text>
<text x="572.5" y="88" text-anchor="middle" font-size="12" fill="#1a1a1a">x</text>
<text x="590.5" y="88" text-anchor="middle" font-size="12" fill="#1a1a1a">x</text>
<text x="608.5" y="88" text-anchor="middle" font-size="12" fill="#1a1a1a">x</text>
<text x="626.5" y="88" text-anchor="middle" font-size="12" fill="#1a1a1a">x</text>
<text x="644.5" y="88" text-anchor="middle" font-size="12" fill="#1a1a1a">x</text>
<text x="18" y="168" text-anchor="end" font-size="14" font-weight="bold" fill="#3730a3">/24</text>
<text x="44.5" y="168" text-anchor="middle" font-size="12" fill="#1a1a1a">0</text>
<text x="62.5" y="168" text-anchor="middle" font-size="12" fill="#1a1a1a">0</text>
<text x="80.5" y="168" text-anchor="middle" font-size="12" fill="#1a1a1a">0</text>
<text x="98.5" y="168" text-anchor="middle" font-size="12" fill="#1a1a1a">0</text>
<text x="116.5" y="168" text-anchor="middle" font-size="12" fill="#1a1a1a">1</text>
<text x="134.5" y="168" text-anchor="middle" font-size="12" fill="#1a1a1a">0</text>
<text x="152.5" y="168" text-anchor="middle" font-size="12" fill="#1a1a1a">1</text>
<text x="170.5" y="168" text-anchor="middle" font-size="12" fill="#1a1a1a">0</text>
<text x="202.5" y="168" text-anchor="middle" font-size="12" fill="#1a1a1a">0</text>
<text x="220.5" y="168" text-anchor="middle" font-size="12" fill="#1a1a1a">0</text>
<text x="238.5" y="168" text-anchor="middle" font-size="12" fill="#1a1a1a">0</text>
<text x="256.5" y="168" text-anchor="middle" font-size="12" fill="#1a1a1a">0</text>
<text x="274.5" y="168" text-anchor="middle" font-size="12" fill="#1a1a1a">0</text>
<text x="292.5" y="168" text-anchor="middle" font-size="12" fill="#1a1a1a">0</text>
<text x="310.5" y="168" text-anchor="middle" font-size="12" fill="#1a1a1a">0</text>
<text x="328.5" y="168" text-anchor="middle" font-size="12" fill="#1a1a1a">0</text>
<text x="360.5" y="168" text-anchor="middle" font-size="12" fill="#1a1a1a">0</text>
<text x="378.5" y="168" text-anchor="middle" font-size="12" fill="#1a1a1a">0</text>
<text x="396.5" y="168" text-anchor="middle" font-size="12" fill="#1a1a1a">0</text>
<text x="414.5" y="168" text-anchor="middle" font-size="12" fill="#1a1a1a">0</text>
<text x="432.5" y="168" text-anchor="middle" font-size="12" fill="#1a1a1a">0</text>
<text x="450.5" y="168" text-anchor="middle" font-size="12" fill="#1a1a1a">0</text>
<text x="468.5" y="168" text-anchor="middle" font-size="12" fill="#1a1a1a">0</text>
<text x="486.5" y="168" text-anchor="middle" font-size="12" fill="#1a1a1a">0</text>
<text x="518.5" y="168" text-anchor="middle" font-size="12" fill="#1a1a1a">x</text>
<text x="536.5" y="168" text-anchor="middle" font-size="12" fill="#1a1a1a">x</text>
<text x="554.5" y="168" text-anchor="middle" font-size="12" fill="#1a1a1a">x</text>
<text x="572.5" y="168" text-anchor="middle" font-size="12" fill="#1a1a1a">x</text>
<text x="590.5" y="168" text-anchor="middle" font-size="12" fill="#1a1a1a">x</text>
<text x="608.5" y="168" text-anchor="middle" font-size="12" fill="#1a1a1a">x</text>
<text x="626.5" y="168" text-anchor="middle" font-size="12" fill="#1a1a1a">x</text>
<text x="644.5" y="168" text-anchor="middle" font-size="12" fill="#1a1a1a">x</text>
<text x="18" y="248" text-anchor="end" font-size="14" font-weight="bold" fill="#3730a3">/28</text>
<text x="44.5" y="248" text-anchor="middle" font-size="12" fill="#1a1a1a">0</text>
<text x="62.5" y="248" text-anchor="middle" font-size="12" fill="#1a1a1a">0</text>
<text x="80.5" y="248" text-anchor="middle" font-size="12" fill="#1a1a1a">0</text>
<text x="98.5" y="248" text-anchor="middle" font-size="12" fill="#1a1a1a">0</text>
<text x="116.5" y="248" text-anchor="middle" font-size="12" fill="#1a1a1a">1</text>
<text x="134.5" y="248" text-anchor="middle" font-size="12" fill="#1a1a1a">0</text>
<text x="152.5" y="248" text-anchor="middle" font-size="12" fill="#1a1a1a">1</text>
<text x="170.5" y="248" text-anchor="middle" font-size="12" fill="#1a1a1a">0</text>
<text x="202.5" y="248" text-anchor="middle" font-size="12" fill="#1a1a1a">0</text>
<text x="220.5" y="248" text-anchor="middle" font-size="12" fill="#1a1a1a">0</text>
<text x="238.5" y="248" text-anchor="middle" font-size="12" fill="#1a1a1a">0</text>
<text x="256.5" y="248" text-anchor="middle" font-size="12" fill="#1a1a1a">0</text>
<text x="274.5" y="248" text-anchor="middle" font-size="12" fill="#1a1a1a">0</text>
<text x="292.5" y="248" text-anchor="middle" font-size="12" fill="#1a1a1a">0</text>
<text x="310.5" y="248" text-anchor="middle" font-size="12" fill="#1a1a1a">0</text>
<text x="328.5" y="248" text-anchor="middle" font-size="12" fill="#1a1a1a">0</text>
<text x="360.5" y="248" text-anchor="middle" font-size="12" fill="#1a1a1a">0</text>
<text x="378.5" y="248" text-anchor="middle" font-size="12" fill="#1a1a1a">0</text>
<text x="396.5" y="248" text-anchor="middle" font-size="12" fill="#1a1a1a">0</text>
<text x="414.5" y="248" text-anchor="middle" font-size="12" fill="#1a1a1a">0</text>
<text x="432.5" y="248" text-anchor="middle" font-size="12" fill="#1a1a1a">0</text>
<text x="450.5" y="248" text-anchor="middle" font-size="12" fill="#1a1a1a">0</text>
<text x="468.5" y="248" text-anchor="middle" font-size="12" fill="#1a1a1a">0</text>
<text x="486.5" y="248" text-anchor="middle" font-size="12" fill="#1a1a1a">0</text>
<text x="518.5" y="248" text-anchor="middle" font-size="12" fill="#1a1a1a">0</text>
<text x="536.5" y="248" text-anchor="middle" font-size="12" fill="#1a1a1a">0</text>
<text x="554.5" y="248" text-anchor="middle" font-size="12" fill="#1a1a1a">0</text>
<text x="572.5" y="248" text-anchor="middle" font-size="12" fill="#1a1a1a">0</text>
<text x="590.5" y="248" text-anchor="middle" font-size="12" fill="#1a1a1a">x</text>
<text x="608.5" y="248" text-anchor="middle" font-size="12" fill="#1a1a1a">x</text>
<text x="626.5" y="248" text-anchor="middle" font-size="12" fill="#1a1a1a">x</text>
<text x="644.5" y="248" text-anchor="middle" font-size="12" fill="#1a1a1a">x</text>
<text x="430" y="316" text-anchor="middle" font-size="14" font-weight="bold" fill="#3730a3">Total addresses = 2 ^ (32 - the / number)</text>
<text x="430" y="338" text-anchor="middle" font-size="12" fill="#555">Bigger / number = more bits locked = fewer addresses</text>
<text x="430" y="290" text-anchor="middle" font-size="12" font-weight="bold" fill="#a02622" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.0286;0.0357;0.2393;0.2464;1" dur="28s" repeatCount="indefinite"/>/16 locks the first 16 bits (10.0). The last 16 bits are free</text>
<text x="430" y="290" text-anchor="middle" font-size="12" font-weight="bold" fill="#a02622" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.25;0.2571;0.4893;0.4964;1" dur="28s" repeatCount="indefinite"/>/24 locks 24 bits (10.0.0). Only the last 8 bits are free</text>
<text x="430" y="290" text-anchor="middle" font-size="12" font-weight="bold" fill="#a02622" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.5;0.5071;0.7071;0.7143;1" dur="28s" repeatCount="indefinite"/>/28 locks 28 bits. Only the last 4 bits are free</text>
<rect x="36" y="70" width="0" height="26" rx="3" fill="#dc4c2f" fill-opacity="0.45"><animate attributeName="width" values="0;0;301;301;0" keyTimes="0;0.0286;0.1964;0.985;1" dur="28s" repeatCount="indefinite"/></rect>
<text x="756" y="82" text-anchor="middle" font-size="12" font-weight="bold" fill="#5c5468" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.1964;0.2018;0.9804;0.9857;1" dur="28s" repeatCount="indefinite"/>16 locked, 16 free</text>
<text x="756" y="100" text-anchor="middle" font-size="13" font-weight="bold" fill="#3730a3" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.1964;0.2018;0.9804;0.9857;1" dur="28s" repeatCount="indefinite"/>2^16 = 65,536 addresses</text>
<rect x="36" y="150" width="0" height="26" rx="3" fill="#dc4c2f" fill-opacity="0.45"><animate attributeName="width" values="0;0;459;459;0" keyTimes="0;0.25;0.4464;0.985;1" dur="28s" repeatCount="indefinite"/></rect>
<text x="756" y="162" text-anchor="middle" font-size="12" font-weight="bold" fill="#5c5468" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.4464;0.4518;0.9804;0.9857;1" dur="28s" repeatCount="indefinite"/>24 locked, 8 free</text>
<text x="756" y="180" text-anchor="middle" font-size="13" font-weight="bold" fill="#3730a3" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.4464;0.4518;0.9804;0.9857;1" dur="28s" repeatCount="indefinite"/>2^8 = 256 addresses</text>
<rect x="36" y="230" width="0" height="26" rx="3" fill="#dc4c2f" fill-opacity="0.45"><animate attributeName="width" values="0;0;545;545;0" keyTimes="0;0.5;0.6964;0.985;1" dur="28s" repeatCount="indefinite"/></rect>
<text x="756" y="242" text-anchor="middle" font-size="12" font-weight="bold" fill="#5c5468" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.6964;0.7018;0.9804;0.9857;1" dur="28s" repeatCount="indefinite"/>28 locked, 4 free</text>
<text x="756" y="260" text-anchor="middle" font-size="13" font-weight="bold" fill="#3730a3" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.6964;0.7018;0.9804;0.9857;1" dur="28s" repeatCount="indefinite"/>2^4 = 16 addresses</text>
</svg>

### How the calculation works

Each free bit can be either 0 or 1 — two choices. With multiple free bits,
you multiply the choices together:

```
/16 → 32 − 16 = 16 free bits

2 × 2 × 2 × 2 × 2 × 2 × 2 × 2 × 2 × 2 × 2 × 2 × 2 × 2 × 2 × 2
└──────────────────────── 16 times ────────────────────────────────┘
= 2¹⁶ = 65,536 addresses
```

```
/24 → 32 − 24 = 8 free bits

2 × 2 × 2 × 2 × 2 × 2 × 2 × 2
└────────── 8 times ───────────┘
= 2⁸ = 256 addresses
```

```
/28 → 32 − 28 = 4 free bits

2 × 2 × 2 × 2
└─ 4 times ──┘
= 2⁴ = 16 addresses
```

- Think of it like a combination lock: a 4-digit lock where each digit is
  0–9 has 10 × 10 × 10 × 10 = 10,000 combinations.
- Same idea here — but each "digit" is a bit (only 0 or 1), so it's 2
  instead of 10, multiplied by itself for each free bit.

### Walking through /24 step by step

`10.0.1.0/24` means:

```
10   .   0   .   1   .   0
Fixed    Fixed   Fixed   Free (this octet can be anything 0-255)
```

24 bits are locked = the first 3 octets (`10.0.1`) never change. The last
octet (8 bits) is free, so it ranges from 0 to 255:

```
First address:  10.0.1.0
                10.0.1.1
                10.0.1.2
                ...
                10.0.1.254
Last address:   10.0.1.255

Total: 256 addresses
```

### Now /16

`10.0.0.0/16` means:

```
10   .   0   .   0   .   0
Fixed    Fixed   Free     Free (last 2 octets can be anything)
```

16 bits locked = first 2 octets (`10.0`) never change. The last 2 octets
are free:

```
First address:  10.0.0.0
                10.0.0.1
                ...
                10.0.0.255
                10.0.1.0      ← third octet increments
                10.0.1.1
                ...
                10.0.255.254
Last address:   10.0.255.255

Total: 256 × 256 = 65,536 addresses
```

### And /28

`10.0.0.0/28` means 28 bits are locked — that's 3 full octets (24 bits)
plus 4 more bits into the last octet. Only 4 bits are free:

```
Last octet in binary: 0000xxxx
                           ↑ only these 4 bits change

xxxx can be: 0000 (0) to 1111 (15)

First address:  10.0.0.0
Last address:   10.0.0.15

Total: 2⁴ = 16 addresses
```

### The cheat sheet you'll actually use

Every CIDR from /16 to /32. The "third octet range" column is for
mid-octet splits — the tricky ones. Pin this somewhere visible.

| CIDR | Free bits | Total addresses | Usable (AWS) | 3rd octet: free bits | 3rd octet range | Used for |
|---|---|---|---|---|---|---|
| `/16` | 16 | 65,536 | 65,531 | 8 (fully free) | 0 – 255 | VPC level |
| `/17` | 15 | 32,768 | 32,763 | 7 | 0 – 127 | Half a VPC |
| `/18` | 14 | 16,384 | 16,379 | 6 | 0 – 63 | Large subnet |
| `/19` | 13 | 8,192 | 8,187 | 5 | 0 – 31 | Large subnet |
| `/20` | 12 | 4,096 | 4,091 | 4 | 0 – 15 | Large subnet |
| `/21` | 11 | 2,048 | 2,043 | 3 | 0 – 7 | Medium subnet |
| `/22` | 10 | 1,024 | 1,019 | 2 | 0 – 3 | Medium subnet |
| `/23` | 9 | 512 | 507 | 1 | 0 – 1 | Medium subnet |
| `/24` | 8 | 256 | 251 | 0 (locked) | — | Standard subnet (most common) |
| `/25` | 7 | 128 | 123 | 4th octet split: 0 – 127 | Small subnet |
| `/26` | 6 | 64 | 59 | 4th octet split: 0 – 63 | Small subnet |
| `/27` | 5 | 32 | 27 | 4th octet split: 0 – 31 | Small subnet |
| `/28` | 4 | 16 | 11 | 4th octet split: 0 – 15 | AWS minimum subnet |
| `/29` | 3 | 8 | 3 | 4th octet split: 0 – 7 | Tiny (only 3 usable!) |
| `/30` | 2 | 4 | — | 4th octet split: 0 – 3 | Point-to-point link |
| `/31` | 1 | 2 | — | 4th octet split: 0 – 1 | Point-to-point link (RFC 3021) |
| `/32` | 0 | 1 | — | Single IP | Security group rules, host routes |

!!! note "Pattern"

    Each step down in the CIDR number **doubles** the addresses. /24 = 256, /23 = 512, /22 = 1,024. Each step up **halves** them. /24 = 256, /25 = 128, /26 = 64.

!!! success "Mid-octet formula"

    For /17 to /23 (third octet splits): spill = /number − 16. Free bits in 3rd octet = 8 − spill. Max value = 2^free − 1.  
    For /25 to /31 (fourth octet splits): same idea but spill = /number − 24.

### AWS reserves 5 IPs in every subnet

- .0 — network address
- .1 — VPC router
- .2 — DNS server
- .3 — reserved for future use
- .255 — broadcast (not supported in VPC, but reserved)

So a /24 subnet (256 addresses) actually has 251 usable.

### How This Applies to a Real VPC Layout

```
VPC:         10.0.0.0/16      ← your entire network: 65,536 addresses
             │
             ├── 10.0.1.0/24  ← public subnet AZ-a: 256 addresses (251 usable)
             ├── 10.0.2.0/24  ← public subnet AZ-b: 256 addresses
             ├── 10.0.10.0/24 ← private app AZ-a:   256 addresses
             ├── 10.0.11.0/24 ← private app AZ-b:   256 addresses
             ├── 10.0.20.0/24 ← private DB AZ-a:    256 addresses
             └── 10.0.21.0/24 ← private DB AZ-b:    256 addresses

             6 subnets × 256 = 1,536 used out of 65,536 available
             Plenty of room to add more subnets later
```

- The VPC is /16 (a big pool), and you carve it into /24 subnets (smaller
  pools) — like dividing a large office floor into rooms: the floor is the
  VPC, each room is a subnet.

### Why This Layout

- Gaps between ranges (1–2, 10–11, 20–21) leave room for future subnets
- Two AZs for fault tolerance (if AZ-a dies, AZ-b keeps running)
- Three tiers (public, app, database) for network-level isolation
- The 10.0.x.0 numbering makes it easy to identify the tier at a glance

## Practice: CIDR & Subnetting Quiz

**Q1.** How many total IP addresses are in 10.0.0.0/24?

- **A.** 128
- **B.** 256
- **C.** 512
- **D.** 1,024

??? success "✓ Correct — B) 256"

    32 − 24 = 8 free bits. 2⁸ = 256 addresses.

    **A) 128** — This would be 2⁷, which is a /25 (32 − 7 = 25), not /24.

    **B) 256** — ✓ Correct. 32 − 24 = 8 free bits → 2⁸ = 256.

    **C) 512** — This would be 2⁹, which is a /23 (32 − 9 = 23).

    **D) 1,024** — This would be 2¹⁰, which is a /22.

**Q2.** How many **usable** IP addresses in a /24 subnet on AWS?

- **A.** 256
- **B.** 254
- **C.** 251
- **D.** 250

??? success "✓ Correct — C) 251"

    256 total − 5 reserved by AWS = 251 usable.

    **A) 256** — This is the *total* count, not usable. AWS reserves 5 IPs in every subnet.

    **B) 254** — This would be correct in traditional networking (just .0 and .255 reserved). But AWS reserves 5: .0 (network), .1 (router), .2 (DNS), .3 (future), .255 (broadcast).

    **C) 251** — ✓ Correct. 256 − 5 = 251 usable.

    **D) 250** — Off by one. Only 5 are reserved, not 6.

**Q3.** What is the IP range of 10.0.5.0/24?

- **A.** 10.0.5.0 – 10.0.5.255
- **B.** 10.0.0.0 – 10.0.5.255
- **C.** 10.0.5.0 – 10.0.6.0
- **D.** 10.0.5.0 – 10.0.5.128

??? success "✓ Correct — A) 10.0.5.0 – 10.0.5.255"

    /24 locks the first 3 octets (10.0.5). Only the last octet is free (0–255).

    **A) 10.0.5.0 – 10.0.5.255** — ✓ Correct. /24 = first 3 octets locked, last octet free (0–255).

    **B) 10.0.0.0 – 10.0.5.255** — Wrong. This starts at 10.0.0.0, but the CIDR starts at 10.0.5.0. The third octet is locked at 5, not ranging 0–5.

    **C) 10.0.5.0 – 10.0.6.0** — Wrong. This crosses into the next subnet (10.0.6.x). A /24 stays within one value of the third octet.

    **D) 10.0.5.0 – 10.0.5.128** — Wrong. This is only half the range. A /24 goes up to .255, not .128. A range ending at .128 would be closer to a /25.

**Q4.** How many addresses in a /20 subnet?

- **A.** 1,024
- **B.** 2,048
- **C.** 4,096
- **D.** 8,192

??? success "✓ Correct — C) 4,096"

    32 − 20 = 12 free bits. 2¹² = 4,096.

    **A) 1,024** — This is 2¹⁰ = /22 (32 − 10 = 22).

    **B) 2,048** — This is 2¹¹ = /21 (32 − 11 = 21).

    **C) 4,096** — ✓ Correct. 2¹² = /20.

    **D) 8,192** — This is 2¹³ = /19 (32 − 13 = 19).

**Q5.** Which CIDR gives you exactly 16 addresses?

- **A.** /26
- **B.** /27
- **C.** /28
- **D.** /30

??? success "✓ Correct — C) /28"

    16 = 2⁴. You need 4 free bits. 32 − 4 = 28.

    **A) /26** — 32 − 26 = 6 free bits → 2⁶ = 64 addresses. Too many.

    **B) /27** — 32 − 27 = 5 free bits → 2⁵ = 32 addresses. Still too many.

    **C) /28** — ✓ Correct. 32 − 28 = 4 free bits → 2⁴ = 16.

    **D) /30** — 32 − 30 = 2 free bits → 2² = 4 addresses. Too few.

**Q6.** You have 10.0.0.0/16 as your VPC. Can 10.0.3.0/24 be a subnet inside it?

- **A.** Yes — 10.0.3.0 falls within the 10.0.0.0/16 range
- **B.** No — /24 is larger than /16
- **C.** No — the third octet must be 0
- **D.** Yes — but only if it's in the same AZ

??? success "✓ Correct — A) Yes"

    This is purely a math question: does the subnet's range fit inside the VPC's range?

    **A) Yes — falls within range** — ✓ Correct. VPC range is 10.0.0.0–10.0.255.255. Subnet range is 10.0.3.0–10.0.3.255. It fits.

    **B) No — /24 is larger than /16** — Backwards. Larger / number = smaller subnet. /24 (256 IPs) is smaller than /16 (65,536 IPs), so it fits inside.

    **C) No — third octet must be 0** — Wrong. The /16 VPC covers ALL values of the third octet (0–255). 10.0.3.x, 10.0.99.x, 10.0.200.x all fit.

    **D) Yes — but only if same AZ** — The AZ part is wrong. CIDR validity is pure math — the IPs either fit or they don't, regardless of which AZ you place the subnet in. You choose the AZ after the CIDR is validated.

**Q7.** Can these two subnets coexist in the same VPC?  
`10.0.1.0/24` and `10.0.1.128/25`

- **A.** Yes — they're different CIDR blocks
- **B.** No — they overlap (10.0.1.128–255 is in both)
- **C.** Yes — /25 is smaller so it fits inside /24
- **D.** No — you can't use /25 in AWS

??? success "✓ Correct — B) No, they overlap"

    Write out both ranges — the overlap becomes obvious.

    **A) Yes — different CIDRs** — Different CIDR notation doesn't mean non-overlapping. 10.0.1.0/24 covers .0–.255; 10.0.1.128/25 covers .128–.255. The .128–.255 range exists in both — that's an overlap. AWS rejects this.

    **B) No — they overlap** — ✓ Correct. /24 = 10.0.1.0–10.0.1.255. /25 = 10.0.1.128–10.0.1.255. The second range is entirely inside the first.

    **C) Yes — /25 fits inside /24** — "Fits inside" is exactly the problem! Two subnets cannot overlap — each IP address must belong to exactly one subnet. The /25 is a subset of the /24, so they conflict.

    **D) No — can't use /25** — You can use /25 in AWS. The minimum is /28. The problem is the overlap, not the prefix length.

**Q8.** You need a subnet for 100 EC2 instances on AWS. What's the smallest CIDR that fits?

- **A.** /25 (128 addresses, 123 usable)
- **B.** /24 (256 addresses, 251 usable)
- **C.** /26 (64 addresses, 59 usable)
- **D.** /27 (32 addresses, 27 usable)

??? success "✓ Correct — A) /25"

    You need 100 instances + 5 AWS reserved = 105 minimum. Find the smallest power of 2 that's ≥ 105.

    **A) /25 — 128 total, 123 usable** — ✓ Correct. 123 usable ≥ 100 needed. This is the smallest CIDR that works.

    **B) /24 — 256 total, 251 usable** — Works, but wastes 151 addresses. /25 is sufficient and more efficient.

    **C) /26 — 64 total, 59 usable** — Too small. 59 usable < 100 needed. You'd run out of IPs.

    **D) /27 — 32 total, 27 usable** — Way too small. Only 27 usable IPs for 100 instances.

**Q9.** What is the IP range of 172.16.0.0/20?

- **A.** 172.16.0.0 – 172.16.0.255
- **B.** 172.16.0.0 – 172.16.15.255
- **C.** 172.16.0.0 – 172.16.31.255
- **D.** 172.16.0.0 – 172.16.255.255

??? success "✓ Correct — B) 172.16.0.0 – 172.16.15.255"

    /20 locks 20 bits. The first 2 octets use 16 bits, leaving 4 more locked bits in the third octet. The third octet is *split*: upper 4 bits locked, lower 4 bits free.

    **A) 172.16.0.0 – 172.16.0.255** — This is a /24 (only 256 addresses). /20 is much larger — 4,096 addresses. The third octet isn't locked at 0; it can range 0–15.

    **B) 172.16.0.0 – 172.16.15.255** — ✓ Correct. 4 free bits in the third octet → 2⁴ − 1 = 15 → range 0–15. Fourth octet fully free (0–255). Total: 16 × 256 = 4,096.

    **C) 172.16.0.0 – 172.16.31.255** — This would be /19. In /19: 32 − 19 = 13 free bits. Third octet has 5 free bits → 2⁵ − 1 = 31. Close, but one bit off from /20.

    **D) 172.16.0.0 – 172.16.255.255** — This is a /16 (entire third and fourth octets free). /20 locks 4 bits of the third octet, so it can only go up to 15, not 255.

**Q10.** Your VPC is 10.0.0.0/16. How many /24 subnets can it hold?

- **A.** 16
- **B.** 64
- **C.** 256
- **D.** 512

??? success "✓ Correct — C) 256"

    Divide the VPC's total by the subnet's size: 65,536 ÷ 256 = 256.

    **A) 16** — This would be correct if each subnet were /20 (4,096 addresses). 65,536 ÷ 4,096 = 16.

    **B) 64** — This would be /24-sized subnets in a /18 VPC. 16,384 ÷ 256 = 64.

    **C) 256** — ✓ Correct. /16 = 65,536 addresses. /24 = 256 addresses. 65,536 ÷ 256 = 256. The third octet (0–255) gives exactly 256 possible /24 blocks.

    **D) 512** — This would be /25-sized subnets (128 each) in a /16 VPC. 65,536 ÷ 128 = 512.

## Deep Practice: CIDR — Building from Basics to Mid-Octet Splits

**Q1.** How many total bits are in an IPv4 address?

- **A.** 16 bits
- **B.** 32 bits
- **C.** 64 bits
- **D.** 128 bits

??? success "✓ Correct — B) 32 bits"

    An IP address is 4 octets × 8 bits = 32 bits. This never changes for IPv4.

    **A) 16 bits** — This is only 2 octets. An IPv4 address has 4 octets.

    **B) 32 bits** — ✓ Correct. 4 octets × 8 bits = 32.

    **C) 64 bits** — This would be 8 octets. IPv4 only has 4.

    **D) 128 bits** — This is the size of an IPv6 address, not IPv4.

**Q2.** In 10.0.0.0/24, what does the /24 mean?

- **A.** The number of servers allowed
- **B.** The total number of addresses
- **C.** How many bits are locked from the left (the network part)
- **D.** The cost tier of the subnet

??? success "✓ Correct — C) Bits locked from the left"

    The / number tells you how many of the 32 bits are fixed (the network part). The remaining bits are free for host addresses.

    **A) Number of servers** — No, the / has nothing to do with server count directly. It defines the address range size.

    **B) Total addresses** — Close idea, but the / number isn't the count itself. It's the locked bits. You calculate addresses from it: 2^(32 − /number).

    **C) Bits locked from the left** — ✓ Correct. /24 = 24 bits locked, 8 bits free.

    **D) Cost tier** — No, CIDR has nothing to do with pricing.

**Q3.** If 24 bits are locked, how many bits are FREE?

- **A.** 8
- **B.** 24
- **C.** 16
- **D.** 4

??? success "✓ Correct — A) 8"

    32 total − 24 locked = 8 free bits. This subtraction is the first step of every CIDR calculation.

    **A) 8** — ✓ Correct. 32 − 24 = 8.

    **B) 24** — That's the locked bits, not the free bits. You subtracted the wrong way.

    **C) 16** — This would be 32 − 16, which is a /16, not /24.

    **D) 4** — This would be 32 − 28, which is a /28.

**Q4.** If you have 3 free bits, how many addresses? (2 × 2 × 2 = ?)

- **A.** 6
- **B.** 8
- **C.** 9
- **D.** 12

??? success "✓ Correct — B) 8"

    Each bit has 2 choices (0 or 1). You multiply: 2 × 2 × 2 = 8.

    **A) 6** — You might have added: 2 + 2 + 2 = 6. But bits multiply, not add.

    **B) 8** — ✓ Correct. 2 × 2 × 2 = 2³ = 8.

    **C) 9** — You might be thinking 3² = 9. But it's 2³, not 3².

    **D) 12** — No standard operation on 2 and 3 gives 12 here.

**Q5.** How many addresses in a /26? (Two steps: free bits, then 2^free)

- **A.** 26
- **B.** 32
- **C.** 64
- **D.** 128

??? success "✓ Correct — C) 64"

    Step 1: 32 − 26 = 6 free bits. Step 2: 2⁶ = 64.

    **A) 26** — That's the / number itself, not the address count. Don't confuse the two.

    **B) 32** — This is 2⁵ = /27. One bit off.

    **C) 64** — ✓ Correct. 2⁶ = 2×2×2×2×2×2 = 64.

    **D) 128** — This is 2⁷ = /25. You subtracted one too many.

**Q6.** How many addresses in a /25?

- **A.** 128
- **B.** 64
- **C.** 256
- **D.** 32

??? success "✓ Correct — A) 128"

    32 − 25 = 7 free bits. 2⁷ = 128.

    **A) 128** — ✓ Correct. 2⁷ = 128.

    **B) 64** — This is 2⁶ = /26. One bit too few.

    **C) 256** — This is 2⁸ = /24. One bit too many.

    **D) 32** — This is 2⁵ = /27. Two bits too few.

**Q7.** Which is SMALLER: /24 or /28?

- **A.** /28 is bigger — it has more addresses
- **B.** /28 is smaller — it has fewer addresses (16 vs 256)
- **C.** They're the same size
- **D.** It depends on the region

??? success "✓ Correct — B) /28 is smaller"

    Bigger / number = more locked bits = fewer free bits = fewer addresses = smaller subnet.

    **A) /28 is bigger** — This is the most common CIDR mistake. The / number and the size go in opposite directions. /28 locks more bits, so fewer addresses.

    **B) /28 is smaller** — ✓ Correct. /28 = 2⁴ = 16 addresses. /24 = 2⁸ = 256 addresses.

    **C) Same size** — No, different / numbers always give different sizes.

    **D) Depends on region** — CIDR is pure math. Region doesn't affect it.

**Q8.** What is the range of 10.0.5.0/24?

- **A.** 10.0.5.0 – 10.0.5.255
- **B.** 10.0.0.0 – 10.0.5.255
- **C.** 10.0.5.0 – 10.0.255.255
- **D.** 10.5.0.0 – 10.5.255.255

??? success "✓ Correct — A) 10.0.5.0 – 10.0.5.255"

    /24 locks 3 octets. The third octet is 5 and stays 5. Only the last octet is free: 0–255.

    **A) 10.0.5.0 – 10.0.5.255** — ✓ Correct. Three octets locked (10.0.5), last octet free (0–255).

    **B) 10.0.0.0 – 10.0.5.255** — Wrong start address. The CIDR starts at 10.0.5.0, not 10.0.0.0. The third octet is locked at 5.

    **C) 10.0.5.0 – 10.0.255.255** — This frees the third octet (5–255). That would be a /16 starting at 10.0.5.0, not a /24.

    **D) 10.5.0.0 – 10.5.255.255** — The 5 moved to the second octet. The original has 5 in the third octet position.

**Q9.** What is the range of 10.0.0.0/16?

- **A.** 10.0.0.0 – 10.0.0.255
- **B.** 10.0.0.0 – 10.0.16.255
- **C.** 10.0.0.0 – 10.0.255.255
- **D.** 10.0.0.0 – 10.255.255.255

??? success "✓ Correct — C) 10.0.0.0 – 10.0.255.255"

    /16 locks 2 octets (10.0). The third AND fourth octets are both free (each 0–255).

    **A) 10.0.0.0 – 10.0.0.255** — This is a /24 (only last octet free). /16 frees two octets.

    **B) 10.0.0.0 – 10.0.16.255** — The "16" doesn't go into the IP range. /16 means 16 bits locked, which frees the entire third and fourth octets.

    **C) 10.0.0.0 – 10.0.255.255** — ✓ Correct. Two octets locked (10.0), two free (0–255 each).

    **D) 10.0.0.0 – 10.255.255.255** — This frees three octets, which would be a /8, not /16.

**Q10.** /16 locks 16 bits. How many **full octets** is that?

- **A.** 1 full octet (the first)
- **B.** 2 full octets (the first two)
- **C.** 3 full octets
- **D.** 16 octets

??? success "✓ Correct — B) 2 full octets"

    16 bits ÷ 8 bits per octet = exactly 2 octets. This is a clean octet boundary — no splitting.

    **A) 1 octet** — 1 octet = 8 bits. That's a /8, not /16.

    **B) 2 octets** — ✓ Correct. 16 ÷ 8 = 2. Clean boundary.

    **C) 3 octets** — 3 octets = 24 bits. That's a /24.

    **D) 16 octets** — Octets and bits are different. 16 bits = 2 octets, not 16 octets.

**Q11.** /20 locks 20 bits. The first 2 octets use 16 bits. Where do the remaining 4 locked bits go?

- **A.** Exactly 2 full octets, nothing more
- **B.** 2 full octets + 4 bits into the third octet
- **C.** 2 full octets + the entire third octet
- **D.** 20 octets

??? success "✓ Correct — B) 2 octets + 4 bits into the third"

    20 − 16 = 4 extra bits that spill into the third octet. The third octet is now SPLIT: 4 bits locked, 4 bits free. This is what makes mid-octet CIDRs like /20 tricky.

    **A) Exactly 2 octets** — That would only be 16 bits. We have 20 to lock — 4 more bits need to go somewhere.

    **B) 2 octets + 4 bits into the third** — ✓ Correct. 16 + 4 = 20. The third octet is split in half.

    **C) 2 octets + entire third** — The entire third octet would be 8 more bits = 24 total. That's a /24, not /20.

    **D) 20 octets** — An IPv4 address only has 4 octets total.

**Q12.** In a /20, the third octet has 4 locked bits and 4 free bits. What values can the third octet be?

- **A.** Only 0 (it's fully locked)
- **B.** 0 – 3 (4 values)
- **C.** 0 – 15 (16 values)
- **D.** 0 – 255 (fully free)

??? success "✓ Correct — C) 0 – 15"

    4 free bits = 2⁴ = 16 possible values. Range: 0 to 15.

    **A) Only 0** — It's not fully locked — 4 bits are free. Zero free bits would mean a value of only 0.

    **B) 0 – 3** — 4 values = 2² = 2 free bits. But we have 4 free bits, not 2. Don't confuse the number of free bits (4) with the number of values from 2 free bits (4).

    **C) 0 – 15** — ✓ Correct. 4 free bits → 2⁴ = 16 values → 0 through 15.

    **D) 0 – 255** — That would mean all 8 bits are free, which is a /16. In /20, only 4 of the 8 bits in the third octet are free.

**Q13.** Now put it together: what is the range of 172.16.0.0/20?

- **A.** 172.16.0.0 – 172.16.0.255
- **B.** 172.16.0.0 – 172.16.15.255
- **C.** 172.16.0.0 – 172.16.31.255
- **D.** 172.16.0.0 – 172.16.255.255

??? success "✓ Correct — B) 172.16.0.0 – 172.16.15.255"

    Combine everything from the previous questions: first 2 octets locked (172.16). Third octet: 0–15 (4 free bits). Fourth octet: 0–255 (fully free).

    **A) 172.16.0.0 – 172.16.0.255** — This is a /24 (256 addresses). It only uses the fourth octet. /20 is much bigger — 4,096 addresses spread across 16 values of the third octet.

    **B) 172.16.0.0 – 172.16.15.255** — ✓ Correct. Third octet: 0–15 (from Q12). Fourth octet: 0–255. Total: 16 × 256 = 4,096.

    **C) 172.16.0.0 – 172.16.31.255** — 31 = 2⁵ − 1 = 5 free bits in third octet. That's /19 (19 locked = 16 + 3), not /20 (16 + 4). One extra free bit.

    **D) 172.16.0.0 – 172.16.255.255** — 255 means the entire third octet is free = /16. The /20 locks 4 bits of the third octet, limiting it to 0–15.

**Q14.** Same method — what is the range of 192.168.0.0/19?

- **A.** 192.168.0.0 – 192.168.15.255
- **B.** 192.168.0.0 – 192.168.19.255
- **C.** 192.168.0.0 – 192.168.31.255
- **D.** 192.168.0.0 – 192.168.63.255

??? success "✓ Correct — C) 192.168.0.0 – 192.168.31.255"

    /19: 19 − 16 = 3 bits locked in third octet. 8 − 3 = 5 free bits. 2⁵ = 32 values = 0–31.

    **A) ...15.255** — 15 = 2⁴ − 1 = 4 free bits in third octet. That's /20, not /19.

    **B) ...19.255** — 19 is the / number, not the max of the third octet. Don't put the / number into the range.

    **C) ...31.255** — ✓ Correct. 5 free bits → 2⁵ = 32 → max value = 31.

    **D) ...63.255** — 63 = 2⁶ − 1 = 6 free bits. That's /18 (16 + 2 locked in third), not /19.

**Q15.** What is the range and size of 10.1.0.0/21?

- **A.** 10.1.0.0 – 10.1.0.255 (256 addresses)
- **B.** 10.1.0.0 – 10.1.3.255 (1,024 addresses)
- **C.** 10.1.0.0 – 10.1.15.255 (4,096 addresses)
- **D.** 10.1.0.0 – 10.1.7.255 (2,048 addresses)

??? success "✓ Correct — D) 10.1.0.0 – 10.1.7.255 (2,048)"

    /21: 21 − 16 = 5 bits locked in third octet. 8 − 5 = 3 free bits. 2³ = 8 values = 0–7. Fourth octet fully free. Total: 8 × 256 = 2,048.

    **A) ...0.255 (256)** — This is a /24. Only the fourth octet is free. /21 has 3 free bits in the third octet too.

    **B) ...3.255 (1,024)** — 3 = 2² − 1 = 2 free bits in third octet = /22 (16 + 6). Close, but one bit off from /21.

    **C) ...15.255 (4,096)** — 15 = 2⁴ − 1 = 4 free bits = /20. /21 has one fewer free bit.

    **D) ...7.255 (2,048)** — ✓ Correct. 3 free bits → 2³ = 8 → max value 7. Total: 8 × 256 = 2,048.

## Subnet Types: Public vs Private

Public subnet
:   Has a route to the Internet Gateway. Instances can have public IPs and be reached from the internet (if the security group allows it). Used for load balancers, bastion hosts, NAT gateways.

Private subnet
:   No direct route to the internet. Instances can't be reached from outside; they access the internet through a NAT Gateway in a public subnet. Used for application servers, databases, anything that shouldn't be directly internet-accessible.

!!! success "Golden rule"

    Databases and application servers go in private subnets. Only load balancers and NAT gateways go in public subnets.

## Route Tables

Every subnet is associated with a route table that determines where
traffic goes.

<svg viewBox="0 0 860 330" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Live view of a route table lookup: a packet to an address inside the VPC takes the local route while a packet to the internet takes the default route, both at once" style="width:100%;max-width:860px;height:auto;display:block;margin:0 auto;font-family:sans-serif">
<rect x="270" y="56" width="300" height="196" rx="10" fill="#fafafa" stroke="#4a6fa5"/>
<circle cx="152.52" cy="286" r="6" fill="#e08a1e" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="426.76" cy="286" r="6" fill="#2f6fdd" stroke="#ffffff" stroke-width="1.5"/>
<path d="M170 155 L270 155" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M570 125 L680 90" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M570 190 L680 210" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M95 140 L280 125 L420 125 L760 90" fill="none" stroke="#e08a1e" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M95 170 L280 190 L420 190 L760 210" fill="none" stroke="#2f6fdd" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<rect x="20" y="120" width="150" height="70" rx="8" fill="#f0f0f0" stroke="#999"/>
<text x="95" y="150.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Instance</text>
<text x="95" y="167.5" text-anchor="middle" font-size="11" fill="#1a1a1a">10.0.1.25</text>
<rect x="290" y="100" width="260" height="50" rx="8" fill="#ffffff" stroke="#bbb"/>
<text x="420" y="129" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a"></text>
<rect x="290" y="165" width="260" height="50" rx="8" fill="#ffffff" stroke="#bbb"/>
<text x="420" y="194" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a"></text>
<rect x="680" y="60" width="160" height="60" rx="8" fill="#e6f4ea" stroke="#3f8f5a"/>
<text x="760" y="85.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Another instance</text>
<text x="760" y="102.5" text-anchor="middle" font-size="11" fill="#1a1a1a">10.0.20.7</text>
<rect x="680" y="175" width="160" height="70" rx="8" fill="#eef0fe" stroke="#4f46e5"/>
<text x="760" y="205.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Internet Gateway</text>
<text x="760" y="222.5" text-anchor="middle" font-size="11" fill="#1a1a1a">or NAT Gateway</text>
<text x="420" y="80" text-anchor="middle" font-size="13" font-weight="bold" fill="#3730a3">Route table</text>
<text x="420" y="130" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">10.0.0.0/16  -&gt;  local</text>
<text x="420" y="188" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">0.0.0.0/0  -&gt;  igw-xxxx</text>
<text x="420" y="206" text-anchor="middle" font-size="11" fill="#555">(private subnet: nat-xxxx)</text>
<text x="420" y="236" text-anchor="middle" font-size="11" fill="#555">most specific match wins: /16 beats /0</text>
<text x="162.52" y="290" text-anchor="start" font-size="11" fill="#1a1a1a">destination inside the VPC: local route</text>
<text x="436.76" y="290" text-anchor="start" font-size="11" fill="#1a1a1a">destination on the internet: default route</text>
<rect x="17" y="117" width="156" height="76" rx="10" fill="none" stroke="#e08a1e" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0;1;1;0;0" keyTimes="0;0;0.1143;0.3429;0.4572;0.8857;1;1;1;1" dur="1.7498s" repeatCount="indefinite"/></rect>
<rect x="287" y="97" width="266" height="56" rx="10" fill="none" stroke="#e08a1e" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.1263;0.2406;0.5835;0.6978;1" dur="1.7498s" repeatCount="indefinite"/></rect>
<rect x="677" y="57" width="166" height="66" rx="10" fill="none" stroke="#e08a1e" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0;1;1;0;0" keyTimes="0;0.4285;0.5428;0.8857;1;1;1;1;1;1" dur="1.7498s" repeatCount="indefinite"/></rect>
<rect x="287" y="162" width="266" height="56" rx="10" fill="none" stroke="#2f6fdd" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0;1;1;0;0" keyTimes="0;0.6143;0.7287;0.8856;1;1;1;1;1;1" dur="1.7481s" repeatCount="indefinite"/></rect>
<rect x="677" y="172" width="166" height="76" rx="10" fill="none" stroke="#2f6fdd" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0;1;1;0;0" keyTimes="0;0;0.1144;0.3708;0.4852;0.9131;1;1;1;1" dur="1.7481s" repeatCount="indefinite"/></rect>
<g opacity="0"><animateMotion dur="5.2494s" begin="-0s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.8476;1" path="M95 140 L280 125 L420 125 L760 90"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0476;0.8;0.8476;1" dur="5.2494s" begin="-0s" repeatCount="indefinite"/><circle r="7" fill="#e08a1e" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.019;0.8286;0.8476;1" dur="5.2494s" repeatCount="indefinite"/>to 10.0.20.7</text></g>
<g opacity="0"><animateMotion dur="5.2494s" begin="-1.7498s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.8476;1" path="M95 140 L280 125 L420 125 L760 90"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0476;0.8;0.8476;1" dur="5.2494s" begin="-1.7498s" repeatCount="indefinite"/><circle r="7" fill="#e08a1e" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="5.2494s" begin="-3.4996s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.8476;1" path="M95 140 L280 125 L420 125 L760 90"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0476;0.8;0.8476;1" dur="5.2494s" begin="-3.4996s" repeatCount="indefinite"/><circle r="7" fill="#e08a1e" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="5.2444s" begin="-0.9s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.8475;1" path="M95 170 L280 190 L420 190 L760 210"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0477;0.7998;0.8475;1" dur="5.2444s" begin="-0.9s" repeatCount="indefinite"/><circle r="7" fill="#2f6fdd" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0.9s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0191;0.8284;0.8475;1" dur="5.2444s" repeatCount="indefinite"/>to 93.184.216.34</text></g>
<g opacity="0"><animateMotion dur="5.2444s" begin="-2.6481s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.8475;1" path="M95 170 L280 190 L420 190 L760 210"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0477;0.7998;0.8475;1" dur="5.2444s" begin="-2.6481s" repeatCount="indefinite"/><circle r="7" fill="#2f6fdd" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="5.2444s" begin="-4.3963s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.8475;1" path="M95 170 L280 190 L420 190 L760 210"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0477;0.7998;0.8475;1" dur="5.2444s" begin="-4.3963s" repeatCount="indefinite"/><circle r="7" fill="#2f6fdd" stroke="#ffffff" stroke-width="2"/></g>
</svg>

### Public subnet route table

```
Destination        Target
10.0.0.0/16        local           ← traffic within the VPC stays in the VPC
0.0.0.0/0          igw-xxxxxxxx    ← everything else goes to the Internet Gateway
```

### Private subnet route table

```
Destination        Target
10.0.0.0/16        local           ← traffic within the VPC stays in the VPC
0.0.0.0/0          nat-xxxxxxxx    ← everything else goes through NAT Gateway
```

- Public subnets route to the Internet Gateway — direct and bidirectional.
- Private subnets route through a NAT Gateway — outbound only, the internet
  can't initiate connections in.

See [VPC Security, Gateways & the Hands-On Build](vpc-security-groups-and-flow-logs.md)
for the Internet Gateway, NAT Gateway, security groups, flow logs, and the
full step-by-step build of this VPC (`demo-devops-vpc`), including how EC2
instances in these subnets are launched through an
[Auto Scaling Group](../compute/auto-scaling-groups.md) across both AZs.
