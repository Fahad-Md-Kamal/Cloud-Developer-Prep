---
title: "Load Balancing & DNS"
---

# Load Balancing & DNS

!!! tip "New to networking?"
    This page assumes the basics. Start with [Network Layers](../../../computer-science/networking-fundamentals/network-layers-osi-and-tcp-ip.md), [DNS Fundamentals](../../../computer-science/networking-fundamentals/dns-fundamentals.md), [HTTP & TLS](../../../computer-science/networking-fundamentals/http-and-tls.md) in [Networking Fundamentals](../../../computer-science/networking-fundamentals/network-layers-osi-and-tcp-ip.md).

The Application Load Balancer and Network Load Balancer in depth — routing, health checks, TLS termination via ACM — plus Route 53 DNS records and routing policies. Heavy on the actual `aws elbv2`/`aws acm`/`aws route53` CLI workflows and the failure modes (502s, 503s, timeouts) you actually hit wiring these together, not just the conceptual comparison.

## Application Load Balancer (ALB) Deep Dive

- The ALB operates at Layer 7 (HTTP/HTTPS).
- Think of it as a smart receptionist — every request arrives at the front desk, the receptionist checks what's needed (path, host, headers) and sends the guest to the right team (target group).
- It also checks which team members are healthy — if someone failed their health check, no traffic goes their way.

#### Where the ALB sits in the network

```
Internet
   │
   │  HTTPS :443 — TLS terminates here (cert from ACM, see below)
   ▼
Internet Gateway  (demo-igw)
   │
   ▼
┌─────────────────────────────────────────────────┐
│  ALB — public subnets, both AZs                  │
│  demo-public-a (10.0.1.0/24)                    │
│  demo-public-b (10.0.2.0/24)                    │
└─────────────────────┬─────────────────────────────┘
                       │  HTTP :80 — plain, never leaves the VPC
                       ▼
┌─────────────────────────────────────────────────┐
│  Target group → EC2 (Auto Scaling Group)         │
│  demo-private-app-a (10.0.10.0/24)              │
│  demo-private-app-b (10.0.11.0/24)              │
└─────────────────────┬─────────────────────────────┘
                       │  :5432
                       ▼
┌─────────────────────────────────────────────────┐
│  RDS — private DB subnets                        │
│  demo-private-db-a (10.0.20.0/24)               │
│  demo-private-db-b (10.0.21.0/24)               │
└─────────────────────────────────────────────────┘
```

- Standard three-tier VPC pattern — a public tier for the ALB, a private tier for the app instances, a private tier for the database — the ALB is the only new resource sitting in the public tier.
- Everything below it, including the instances it forwards to, stays in private subnets with no route to the internet.

#### Key components

```
Listener → Rule → Target Group → Instances

Listener:      "I'm listening on port 443 for HTTPS traffic"
Rule:          "If the path starts with /api, forward to target group A"
Target group:  "Here are 2 healthy EC2 instances that can handle this"
```

Listener
:   Listens on a port (80 for HTTP, 443 for HTTPS). Each listener has rules that determine where to send traffic.

Rule
:   Conditions (path, host, headers) + an action (forward to target group, redirect, fixed response).

Target group
:   A group of instances (or IPs, or Lambda functions) that receive traffic. Each has its own health check. **You cannot change a target group's traffic port after creation** — if you need a different port, create a new target group.

#### Path-based routing

```
ALB :443
├── /api/*      → target-group-api (EC2 instances running Django)
├── /static/*   → target-group-static (S3 via redirect)
├── /health     → fixed response: 200 "OK"
└── default     → target-group-web (EC2 instances running Nginx)
```

- One ALB replaces what would otherwise be multiple Nginx reverse proxy configurations.
- You define the routing in the AWS console or CLI, not in config files.

#### ALB + target group for an ECS Fargate service, from the console

- The fastest way to see an ALB actually work is through the console, before ever touching the CLI — build it by hand first, then automate.
- This version targets an ECS Fargate service; the CLI-based lab right below covers the EC2-instance-target version in full, with the exact same underlying concepts, just a different registration mechanism.
- Three parts, done through the console, in this order, since each one needs the previous to already exist.

**Part A — create the target group first**

- **EC2 console → Target Groups → Create target group**
- Target type: **IP addresses** — not "Instances." A Fargate task has no instance ID to register by, only an IP — the one setting that differs from the EC2-instance target group in the lab below.
- Name it, protocol HTTP, port matching whatever the container listens on, health check path `/`.
- Skip "Register targets" on this screen — leave it empty. An ECS service registers and deregisters targets automatically once it's attached in Part C; nothing needs to be added here by hand.

**Part B — create the ALB**

- **EC2 console → Load Balancers → Create load balancer → Application Load Balancer**
- Scheme **Internet-facing**, same VPC, at least two **public** subnets (an ALB requires subnets in at least two Availability Zones).
- Security group: one that allows inbound traffic on whatever port the listener below uses.
- Listener: HTTP on the port the app expects → forward to the target group from Part A.
- Create it. It takes a minute or two to reach the **Active** state — that's normal, not a failure.

**Part C — attach it to the ECS service**

- Once the ALB shows **Active**, go to **ECS console → (the service) → Update service**.
- Under **Load balancing**, attach the ALB's listener and the target group from Part A, mapping the container name to the port it listens on.
- Update the service, then wait for its tasks to show **healthy** in the target group (EC2 console → Target Groups → the target group → Targets tab) — the `initial` / `healthy` / `unhealthy` / `draining` states covered in full below, in the CLI lab's own target-health table.
- Open the ALB's own DNS name (EC2 console → Load Balancers → the ALB → copy the DNS name) in a browser — that's the stable URL to use from now on, not any one task's own IP.

!!! note "Only the target type actually changes"

    - Everything else about the ALB — the listener, the health check states, the ALB-vs-NLB distinction, weighted target groups for canary — is identical to the EC2-instance version covered next.
    - The one real difference is registration: an EC2 target group is registered manually (or by an ASG on launch), while a Fargate service registers and deregisters its own IP targets automatically as tasks start and stop.

#### Lab: build the ALB step by step

**Step 1: Create the ALB** — must be in public subnets (both AZs) with the ALB security group. AWS requires at least 2 AZs for redundancy.

``` bash
aws elbv2 create-load-balancer \
  --name demo-web-alb \
  --subnets subnet-0aaa1111aaaa11111 subnet-0bbb2222bbbb22222 \
  --security-groups sg-0aaa1111aaaa11111 \
  --scheme internet-facing \
  --type application \
  --query "LoadBalancers[0].{ARN:LoadBalancerArn,DNS:DNSName,State:State.Code}" \
  --output table \
  --profile demo
```

Save the **ALB ARN** and **DNS name** from the output. The DNS name is what users hit in their browser.

**Step 2: Create a target group** — tells the ALB where to forward traffic.

``` bash
aws elbv2 create-target-group \
  --name demo-web-tg \
  --protocol HTTP \
  --port 80 \
  --vpc-id vpc-0123456789abcdef0 \
  --target-type instance \
  --health-check-path / \
  --health-check-port 80 \
  --health-check-interval-seconds 30 \
  --healthy-threshold-count 2 \
  --unhealthy-threshold-count 3 \
  --query "TargetGroups[0].TargetGroupArn" \
  --output text \
  --profile demo
```

!!! danger "Port must match"

    The target group port must match what your app actually listens on. If Nginx listens on port 80, use port 80. If Django listens on 8080, use 8080. The health check port should also match — a mismatch is the #1 cause of "unhealthy" targets.

**Step 3: Create a listener** — connects the ALB to the target group.

``` bash
aws elbv2 create-listener \
  --load-balancer-arn <ALB_ARN> \
  --protocol HTTP \
  --port 80 \
  --default-actions Type=forward,TargetGroupArn=<TARGET_GROUP_ARN> \
  --profile demo
```

!!! danger "Gotcha: swapped ARNs"

    The ALB ARN and target group ARN look similar. Putting the wrong one in `--load-balancer-arn` gives: *"is not a valid load balancer ARN"*. Tell them apart by the middle of the string: `.../loadbalancer/app/...` = ALB, `.../targetgroup/...` = target group.

**Step 4: Attach the ASG to the target group**

``` bash
aws autoscaling attach-load-balancer-target-groups \
  --auto-scaling-group-name demo-web-asg \
  --target-group-arns <TARGET_GROUP_ARN> \
  --profile demo
```

!!! danger "Existing instances don't auto-register"

    Attaching a target group to an ASG only affects **future launches**. Instances already running must be registered manually:

``` bash
# Manually register an existing instance
aws elbv2 register-targets \
  --target-group-arn <TARGET_GROUP_ARN> \
  --targets Id=i-0aaa1111aaaa11111 \
  --profile demo

# Or force the ASG to replace all instances (rolling update)
aws autoscaling start-instance-refresh \
  --auto-scaling-group-name demo-web-asg \
  --profile demo
```

**Step 5: Verify target health**

``` bash
aws elbv2 describe-target-health \
  --target-group-arn <TARGET_GROUP_ARN> \
  --query "TargetHealthDescriptions[].{ID:Target.Id,Health:TargetHealth.State,Reason:TargetHealth.Reason}" \
  --output table \
  --profile demo
```

| State | What it means | Action |
|---|---|---|
| `initial` | Just registered, first health checks running | Wait 30–60 seconds |
| `healthy` | Health checks passing, ALB sends traffic here | You're good — try the browser |
| `unhealthy` | Health checks failing, ALB stops sending traffic | Check the Reason field — see troubleshooting below |
| `draining` | Instance being removed, finishing in-flight requests | Normal during scale-in or deregistration |

**Step 6: Test in browser**

```
http://demo-web-alb-XXXXXXXXXX.ap-south-1.elb.amazonaws.com

Expected results:
  ✓ Nginx welcome page  → full path working (internet → ALB → EC2 → Nginx)
  ✗ 502 Bad Gateway     → target unhealthy or traffic port mismatch
  ✗ 503 Service Unavail → no healthy targets registered in the target group
```

#### Weighted target groups (canary deployments)

One rule, two target groups, adjustable weights:

``` bash
aws elbv2 modify-rule \
  --rule-arn <RULE_ARN> \
  --actions '[{
    "Type": "forward",
    "ForwardConfig": {
      "TargetGroups": [
        {"TargetGroupArn": "<TG_V1_ARN>", "Weight": 90},
        {"TargetGroupArn": "<TG_V2_ARN>", "Weight": 10}
      ]
    }
  }]' \
  --profile demo
```

90% of traffic to v1, 10% to v2. Change weights to shift traffic during canary deploys — no server restart needed.

#### Manage ALB

``` bash
# List all ALBs
aws elbv2 describe-load-balancers \
  --query "LoadBalancers[].{Name:LoadBalancerName,DNS:DNSName,State:State.Code}" \
  --output table \
  --profile demo

# List all target groups
aws elbv2 describe-target-groups \
  --query "TargetGroups[].{Name:TargetGroupName,Port:Port,HealthPort:HealthCheckPort,HealthPath:HealthCheckPath}" \
  --output table \
  --profile demo

# List listeners on an ALB
aws elbv2 describe-listeners \
  --load-balancer-arn <ALB_ARN> \
  --query "Listeners[].{Port:Port,Protocol:Protocol}" \
  --output table \
  --profile demo
```

#### End-of-session cleanup

!!! danger "ALB costs ~$16/month"

    Delete the ALB and target groups at the end of each study session. Recreating takes 3 commands.

``` bash
# Delete ALB (stops the charge)
aws elbv2 delete-load-balancer \
  --load-balancer-arn <ALB_ARN> \
  --profile demo

# Delete target groups (free, but cleanup)
aws elbv2 delete-target-group \
  --target-group-arn <TG_ARN> \
  --profile demo

# Delete ASG (stops extra EC2 charge)
aws autoscaling delete-auto-scaling-group \
  --auto-scaling-group-name demo-web-asg \
  --force-delete \
  --profile demo
```

## Health Checks — Debugging Guide

- The ALB periodically sends an HTTP request to each target.
- If the response is healthy, traffic flows; if unhealthy, the target is removed from rotation.

| Setting | What it does | Recommended |
|---|---|---|
| **Path** | URL the ALB hits | `/health` — a lightweight endpoint that checks DB connectivity |
| **Port** | Which port to check on | Same as traffic port (avoid mismatches) |
| **Interval** | How often to check | 30 seconds |
| **Timeout** | How long to wait for a response | 5 seconds |
| **Healthy threshold** | Consecutive successes to mark healthy | 2 |
| **Unhealthy threshold** | Consecutive failures to mark unhealthy | 3 |
| **Success codes** | Which HTTP status codes count as healthy | `200` (or `200-299`) |

``` bash
# Modify health check settings on an existing target group
aws elbv2 modify-target-group \
  --target-group-arn <TARGET_GROUP_ARN> \
  --health-check-path /health \
  --health-check-port 80 \
  --health-check-interval-seconds 30 \
  --healthy-threshold-count 2 \
  --unhealthy-threshold-count 3 \
  --profile demo
```

#### Troubleshooting by error reason

**Reason: `Target.FailedHealthChecks`**

The ALB reached the instance but got an unexpected HTTP response (not 200).

- Health check path (`/health`) doesn't exist — app returns 404
- App redirects the path (e.g. `/` → `/login` returns 302, not 200)
- Nothing listening on the health check port — app crashed or wrong port

``` bash
# Fix: change health check to a path that returns 200
aws elbv2 modify-target-group \
  --target-group-arn <TARGET_GROUP_ARN> \
  --health-check-path / \
  --profile demo
```

**Reason: `Target.Timeout`**

- The ALB sent the health check but got **no response at all** — packets were silently dropped.
- Almost always a security group issue.

```
What we experienced:
  ALB health check → port 80 → App-sg → BLOCKED (only port 8080 was allowed)
  Result: Target.Timeout

  The security group had:
    ✓ port 8080 from ALB-sg    (traffic port)
    ✗ port 80 from ALB-sg      (health check port — MISSING)
  
  The health check packets arrived at the instance but the security group
  silently dropped them → ALB never got a response → timeout
```

``` bash
# Check what the security group allows
aws ec2 describe-security-groups \
  --group-ids <APP_SG_ID> \
  --query "SecurityGroups[0].IpPermissions[].{Port:FromPort,Source:UserIdGroupPairs[0].GroupId}" \
  --output table \
  --profile demo

# If the health check port isn't listed, add it
aws ec2 authorize-security-group-ingress \
  --group-id <APP_SG_ID> \
  --protocol tcp --port 80 \
  --source-group <ALB_SG_ID> \
  --profile demo
```

!!! note "Rule"

    The health check port must be explicitly allowed in the target's security group with the ALB security group as the source. Same VPC doesn't matter — security groups still apply.

**Reason: `Elb.RegistrationInProgress`**

The target was just registered. Wait 30–60 seconds for the first health checks to complete.

**Reason: `Elb.InternalError`**

ALB internal error. Rare and usually transient. Wait a few minutes and check again.

#### Troubleshooting: 502 Bad Gateway (healthy target, wrong port)

- Health check passes but browser shows 502.
- This means the health check port and traffic port are different:

```
What we experienced:
  Target group created on port 8080 (nothing listening there)
  Health check changed to port 80 (Nginx responds → target shows "healthy")
  
  Browser → ALB forwards to port 8080 → connection refused → 502

  The fix: can't change a target group's traffic port after creation.
  Must create a new target group on port 80.
```

``` bash
# Create new target group on the correct port
aws elbv2 create-target-group \
  --name demo-web-tg-80 \
  --protocol HTTP \
  --port 80 \
  --vpc-id vpc-0123456789abcdef0 \
  --target-type instance \
  --health-check-path / \
  --health-check-port 80 \
  --query "TargetGroups[0].TargetGroupArn" \
  --output text \
  --profile demo

# Update the listener to use the new target group
aws elbv2 modify-listener \
  --listener-arn <LISTENER_ARN> \
  --default-actions Type=forward,TargetGroupArn=<NEW_TG_ARN> \
  --profile demo

# Swap ASG attachment
aws autoscaling detach-load-balancer-target-groups \
  --auto-scaling-group-name demo-web-asg \
  --target-group-arns <OLD_TG_ARN> \
  --profile demo

aws autoscaling attach-load-balancer-target-groups \
  --auto-scaling-group-name demo-web-asg \
  --target-group-arns <NEW_TG_ARN> \
  --profile demo

# Register existing instances (attach only affects future launches)
aws elbv2 register-targets \
  --target-group-arn <NEW_TG_ARN> \
  --targets Id=i-0aaa1111aaaa11111 \
  --profile demo

# Clean up old target group
aws elbv2 delete-target-group \
  --target-group-arn <OLD_TG_ARN> \
  --profile demo
```

#### Troubleshooting: 503 Service Unavailable

The ALB has no healthy targets at all.

``` bash
# Check if any targets are registered
aws elbv2 describe-target-health \
  --target-group-arn <TARGET_GROUP_ARN> \
  --profile demo

# Empty = no targets registered → attach ASG + register instances (see the ALB lab above)
# All unhealthy = follow the debugging steps above
```

#### Summary: the debugging decision tree

```
Browser shows error
├── 502 Bad Gateway
│   ├── Target unhealthy? → check Reason field (FailedHealthChecks / Timeout)
│   └── Target healthy but 502? → traffic port ≠ health check port → new TG
├── 503 Service Unavailable
│   ├── No targets? → register-targets or attach ASG
│   └── All unhealthy? → fix the health check (see above)
└── Timeout (page never loads)
    └── ALB in wrong subnets (private instead of public) or SG missing 80/443
```

!!! danger "Django tip"

    Don't set the health check path to `/` on a Django app that redirects `/` to `/login` (302). The ALB sees a 302, not a 200, and marks the target unhealthy. Always create a dedicated `/health` endpoint that returns 200 directly.

## TLS Termination with ACM

- **ACM (AWS Certificate Manager)** provides free, auto-renewing TLS/SSL certificates.
- The ALB terminates TLS — meaning it handles encryption/decryption, and forwards plain HTTP to your backend instances.

```
User → HTTPS (encrypted) → ALB → HTTP (plain) → EC2 instances
                                    ↑ TLS terminates here
                                    Certificate from ACM
```

- Your EC2 instances don't need to handle TLS certificates, reducing complexity and CPU overhead.
- The certificate auto-renews — no more expired cert emergencies.

#### Key concepts

Certificate
:   A public/private key pair issued by ACM for a domain name (or a wildcard like `*.example.com`). ACM holds the private key — you never download it, which is exactly why the ALB can use it without you handling key files.

Domain validation
:   **DNS validation** (recommended): ACM gives you a CNAME record to add to your DNS zone, proving you control the domain. **Email validation**: ACM emails the domain's registered contacts — slower, and breaks auto-renewal if no one clicks the link next time. Always use DNS validation.

Region requirement
:   An ACM certificate can only be attached to resources **in the same region it was issued in**. A cert for an ALB in `ap-south-1` must be requested in `ap-south-1` — this is the single most common ACM mistake. (CloudFront is the one exception: it always needs its certs in `us-east-1`, regardless of where your other resources live.)

Certificate ARN
:   What you actually reference when creating the HTTPS listener — not the domain name, not the certificate ID by itself.

SSL security policy
:   A named bundle of allowed TLS versions and cipher suites, attached to the HTTPS listener (not the certificate). Older policies still allow TLS 1.0/1.1; pick a modern one (`ELBSecurityPolicy-TLS13-1-2-2021-06`) unless you have a legacy client that genuinely needs an older protocol.

#### The lifecycle

```
1. Request certificate (ACM)              — status: PENDING_VALIDATION
2. Add CNAME validation record (Route 53) — proves you own the domain
3. ACM validates the record               — status: ISSUED (few minutes)
4. Attach cert ARN to ALB HTTPS listener  — port 443 now serves HTTPS
5. Redirect HTTP → HTTPS on port 80       — no unencrypted path left
6. ACM auto-renews ~60 days before expiry — as long as the CNAME still exists
```

#### Lab: request a certificate and wire it to the ALB

**Step 1: Request the certificate — DNS validation, same region as the ALB**

``` bash
aws acm request-certificate \
  --domain-name app.example.com \
  --validation-method DNS \
  --tags Key=Name,Value=demo-app-cert Key=Owner,Value=demo \
  --query "CertificateArn" \
  --output text \
  --profile demo
```

!!! danger "Wrong region = invisible certificate"

    ACM certificates don't show up across regions in the console or CLI by default. If `describe-certificates` comes back empty, check `--region` matches where you actually requested it — this alone accounts for most "my certificate disappeared" moments.

**Step 2: Get the DNS validation record ACM wants**

``` bash
aws acm describe-certificate \
  --certificate-arn <CERT_ARN> \
  --query "Certificate.DomainValidationOptions[0].ResourceRecord" \
  --output table \
  --profile demo
# Returns a Name (CNAME record name), Type (CNAME), and Value (the target)
```

**Step 3: Add that record to Route 53**

``` bash
aws route53 change-resource-record-sets \
  --hosted-zone-id <HOSTED_ZONE_ID> \
  --change-batch '{
    "Changes": [{
      "Action": "UPSERT",
      "ResourceRecordSet": {
        "Name": "<VALIDATION_RECORD_NAME>",
        "Type": "CNAME",
        "TTL": 300,
        "ResourceRecords": [{"Value": "<VALIDATION_RECORD_VALUE>"}]
      }
    }]
  }' \
  --profile demo
```

!!! note "Don't delete this record later"

    ACM re-checks this CNAME every time it auto-renews. Deleting it after issuance "to tidy up" is what silently breaks renewal 13 months later — leave it in place for the life of the certificate.

**Step 4: Wait for validation, then confirm ISSUED**

``` bash
aws acm wait certificate-validated --certificate-arn <CERT_ARN> --profile demo

aws acm describe-certificate \
  --certificate-arn <CERT_ARN> \
  --query "Certificate.Status" \
  --output text \
  --profile demo
# PENDING_VALIDATION → ISSUED, usually within a few minutes once DNS propagates
```

**Step 5: Create the HTTPS listener on the ALB**

``` bash
aws elbv2 create-listener \
  --load-balancer-arn <ALB_ARN> \
  --protocol HTTPS \
  --port 443 \
  --certificates CertificateArn=<CERT_ARN> \
  --ssl-policy ELBSecurityPolicy-TLS13-1-2-2021-06 \
  --default-actions Type=forward,TargetGroupArn=<TARGET_GROUP_ARN> \
  --profile demo
```

**Step 6: Redirect the existing HTTP listener to HTTPS**

``` bash
# Modify the port-80 listener's default action from "forward" to "redirect"
aws elbv2 modify-listener \
  --listener-arn <HTTP_LISTENER_ARN> \
  --default-actions '[{
    "Type": "redirect",
    "RedirectConfig": {
      "Protocol": "HTTPS",
      "Port": "443",
      "StatusCode": "HTTP_301"
    }
  }]' \
  --profile demo
```

!!! success "Best practice"

    Every HTTP request now gets a 301 straight to HTTPS instead of being forwarded to a target group. Nobody can reach your app unencrypted, even by typing `http://` by hand.

**Step 7: Point DNS at the ALB, then test**

``` bash
# Alias record — same ALB, now serving HTTPS
aws route53 change-resource-record-sets \
  --hosted-zone-id <HOSTED_ZONE_ID> \
  --change-batch '{
    "Changes": [{
      "Action": "UPSERT",
      "ResourceRecordSet": {
        "Name": "app.example.com",
        "Type": "A",
        "AliasTarget": {
          "HostedZoneId": "<ALB_HOSTED_ZONE_ID>",
          "DNSName": "<ALB_DNS_NAME>",
          "EvaluateTargetHealth": true
        }
      }
    }]
  }' \
  --profile demo

# Inspect the handshake and certificate chain directly
curl -vI https://app.example.com 2>&1 | grep -A5 "Server certificate"
```

| Symptom | Likely cause |
|---|---|
| Certificate stuck at `PENDING_VALIDATION` | CNAME record missing, in the wrong hosted zone, or not yet propagated — re-check Step 3 |
| `describe-certificates` returns nothing | Wrong `--region` — certificate was requested somewhere else |
| Browser shows `NET::ERR_CERT_COMMON_NAME_INVALID` | Requested domain doesn't match the URL — a cert for `example.com` doesn't cover `app.example.com` unless requested as a SAN or wildcard |
| Renewal fails after ~13 months | The validation CNAME was deleted from Route 53 after issuance |

#### Manage certificates

``` bash
# List all certificates in this region
aws acm list-certificates \
  --query "CertificateSummaryList[].{Domain:DomainName,ARN:CertificateArn,Status:Status}" \
  --output table \
  --profile demo

# Full detail on one certificate (validation status, expiry, in-use resources)
aws acm describe-certificate \
  --certificate-arn <CERT_ARN> \
  --query "Certificate.{Domain:DomainName,Status:Status,NotAfter:NotAfter,InUseBy:InUseBy}" \
  --output table \
  --profile demo
```

!!! success "Cleanup note"

    Unlike the ALB or NAT Gateway, an ACM certificate costs nothing to leave alone — there's no per-hour charge. You only need to delete one if it's actually `InUseBy` nothing and you're tidying up; leaving it (and its validation CNAME) in place between study sessions is fine and saves you re-validating next time.

## Network Load Balancer (NLB)

- The NLB operates at Layer 4 (TCP/UDP).
- It doesn't inspect HTTP headers or paths — it just forwards TCP connections extremely fast.

| Feature | ALB | NLB |
|---|---|---|
| **Layer** | 7 (HTTP/HTTPS) | 4 (TCP/UDP) |
| **Routing** | Path, host, header, query string | Port-based only |
| **Performance** | Good (thousands of req/sec) | Extreme (millions of req/sec) |
| **Static IP** | No (DNS name only) | Yes (Elastic IP per AZ) |
| **TLS termination** | Yes | Yes (TLS listener) |
| **Use when** | HTTP APIs, web apps | Non-HTTP protocols, extreme perf, static IPs needed |

- Use ALB for everything HTTP.
- NLB is for when you need TCP pass-through (database proxies, gRPC, gaming servers) or static IPs for firewall allowlisting.

#### Two behaviors that surprise people coming from ALB

Client IP is preserved by default
:   An ALB always shows your instance its own IP as the source (you read the real client IP from the `X-Forwarded-For` header). An NLB, by default, preserves the original client IP at the TCP layer — your instance sees the actual visitor IP directly, which matters if your app does IP-based logic (rate limiting, geo-blocking) without an HTTP layer to read headers from.

Cross-zone load balancing is off by default
:   An ALB always balances evenly across every AZ's targets. An NLB defaults to keeping traffic *within* the AZ it arrived in — if AZ-a has 1 healthy target and AZ-b has 5, an NLB won't rebalance across zones unless you explicitly enable cross-zone load balancing (which then also starts charging inter-AZ data transfer).

#### Lab: create an NLB with a TCP listener

``` bash
# 1. Allocate a static Elastic IP per AZ (this is what gives the NLB a fixed IP)
aws ec2 allocate-address --domain vpc --profile demo

# 2. Create the NLB, one EIP per public subnet
aws elbv2 create-load-balancer \
  --name demo-tcp-nlb \
  --type network \
  --scheme internet-facing \
  --subnet-mappings SubnetId=subnet-0aaa1111aaaa11111,AllocationId=<EIP_ALLOC_A> \
                     SubnetId=subnet-0bbb2222bbbb22222,AllocationId=<EIP_ALLOC_B> \
  --query "LoadBalancers[0].{ARN:LoadBalancerArn,DNS:DNSName}" \
  --output table \
  --profile demo

# 3. Target group — note the protocol is TCP, not HTTP
aws elbv2 create-target-group \
  --name demo-tcp-tg \
  --protocol TCP \
  --port 5432 \
  --vpc-id vpc-0123456789abcdef0 \
  --target-type instance \
  --health-check-protocol TCP \
  --query "TargetGroups[0].TargetGroupArn" \
  --output text \
  --profile demo

# 4. Listener — forwards raw TCP, no path/header awareness at all
aws elbv2 create-listener \
  --load-balancer-arn <NLB_ARN> \
  --protocol TCP \
  --port 5432 \
  --default-actions Type=forward,TargetGroupArn=<TARGET_GROUP_ARN> \
  --profile demo
```

!!! note "TCP health checks are shallower"

    A TCP health check only confirms the port accepts a connection — it can't tell you the app behind it is actually healthy (a hung process still accepts TCP connections). For anything where that distinction matters, add an HTTP health check on a different port even though the listener itself stays TCP.

#### Manage & cleanup

``` bash
# List NLBs
aws elbv2 describe-load-balancers --query "LoadBalancers[?Type=='network']" --profile demo

# Delete — same commands as ALB cleanup
aws elbv2 delete-load-balancer --load-balancer-arn <NLB_ARN> --profile demo
aws ec2 release-address --allocation-id <EIP_ALLOC_A> --profile demo
aws ec2 release-address --allocation-id <EIP_ALLOC_B> --profile demo
```

!!! danger "Elastic IPs cost money when idle"

    An unattached Elastic IP is billed hourly. Release both EIPs right after deleting the NLB — it's easy to delete the load balancer and forget the IPs are still sitting there charging.

## Gateway Load Balancer (GWLB)

Solves a different problem than ALB or NLB entirely: instead of
distributing *your application's* traffic, it distributes traffic
through a fleet of **third-party virtual security appliances** —
firewalls, intrusion detection/prevention systems — transparently
inserted into the path.

- Operates at **layer 3** (network layer), using the **GENEVE**
  protocol to pass the original packet to an appliance and back.
- Combines a load balancer and a **Gateway Load Balancer Endpoint**
  (a VPC endpoint) — traffic is routed to the GWLB endpoint via a route
  table entry, inspected by the appliance fleet behind the GWLB, then
  forwarded on to its real destination.
- Scales the appliance fleet itself with an Auto Scaling Group, the same
  way an ALB scales target instances — so the security layer scales
  with traffic instead of becoming the bottleneck.

|  | ALB | NLB | GWLB |
|---|---|---|---|
| Layer | 7 (HTTP/HTTPS) | 4 (TCP/UDP) | 3 (IP packets) |
| Routes based on | Path, host, headers | Port, protocol | Nothing — transparently passes traffic through |
| Typical use | Web applications | Extreme throughput, static IP, non-HTTP TCP/UDP | Inserting a fleet of firewalls/IDS/IPS appliances into the traffic path |

!!! success "The exam signal"

    "Insert a third-party firewall/intrusion-detection appliance
    transparently in front of a VPC's traffic, and scale that appliance
    fleet" → GWLB. Anything about routing HTTP paths → ALB. Anything
    about raw TCP/UDP throughput or a static IP → NLB.

## How DNS Resolution Actually Works

Route 53 is one specific link in a chain — knowing the chain is what
lets you reason about "why did my DNS change not show up yet" or
"why is `nslookup` giving my coworker a different answer than me,"
neither of which a list of Route 53 record types explains on its own.

`Stub resolver`
:   The tiny resolver built into your OS. It doesn't know how to find
    anything itself — it just forwards the question to a recursive
    resolver and waits.

`Recursive resolver`
:   Your ISP's resolver, a public one like `8.8.8.8`, or Route 53
    Resolver — this is the one that actually does the work, walking the
    chain below on the stub resolver's behalf, and **caching the answer**
    for as long as the record's TTL says to.

`Root servers`
:   Know nothing about `example.com` directly — they only know which
    servers are authoritative for `.com`, `.org`, and every other
    top-level domain, and point the recursive resolver there.

`TLD servers`
:   Know which servers are authoritative for a specific domain within
    their TLD (who's authoritative for `example.com` within `.com`) —
    and point the recursive resolver there next.

`Authoritative nameserver`
:   The server that actually holds the real answer. **This is the role
    Route 53 plays** — it has no idea what a recursive resolver is or
    where the query originally came from; it just answers "here's the
    record for this name" when asked.

<svg viewBox="0 0 900 460" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Animated diagram of a DNS query walking the resolution chain on a cache miss, then taking a cached shortcut on a repeat lookup" style="width:100%;height:auto;max-width:900px;display:block;margin:0 auto;font-family:inherit;">
<rect x="0" y="0" width="900" height="460" fill="#ffffff" stroke="#d0d5dd" stroke-width="1"></rect>
<defs><marker id="dns-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#9aa5b3"></path></marker></defs>
<line x1="94" y1="110" x2="806" y2="110" stroke="#c7cedb" stroke-width="3"></line>
<rect x="16" y="60" width="155" height="100" rx="8" fill="#eef1f5" stroke="#434d5c" stroke-width="2"></rect>
<text x="94" y="100" font-size="15" font-weight="600" text-anchor="middle" fill="#2b313b">Your Computer</text>
<text x="94" y="122" font-size="13" text-anchor="middle" fill="#5b6472">(stub resolver)</text>
<rect x="194" y="60" width="155" height="100" rx="8" fill="#eaf2fb" stroke="#2f6fb3" stroke-width="2"></rect>
<text x="272" y="94" font-size="14" font-weight="600" text-anchor="middle" fill="#1d4a78">Recursive</text>
<text x="272" y="112" font-size="14" font-weight="600" text-anchor="middle" fill="#1d4a78">Resolver</text>
<text x="272" y="134" font-size="12" text-anchor="middle" fill="#3d699a">(ISP / 8.8.8.8)</text>
<rect x="372" y="60" width="155" height="100" rx="8" fill="#eef1f5" stroke="#8a98ab" stroke-width="2"><animate attributeName="opacity" values="1;1;0.3;0.3;1;1" keyTimes="0;0.53;0.55;0.78;0.80;1" dur="13s" repeatCount="indefinite"></animate></rect>
<text x="450" y="104" font-size="15" font-weight="600" text-anchor="middle" fill="#434d5c"><animate attributeName="opacity" values="1;1;0.3;0.3;1;1" keyTimes="0;0.53;0.55;0.78;0.80;1" dur="13s" repeatCount="indefinite"></animate>Root Server</text>
<text x="450" y="126" font-size="13" text-anchor="middle" fill="#5b6472"><animate attributeName="opacity" values="1;1;0.3;0.3;1;1" keyTimes="0;0.53;0.55;0.78;0.80;1" dur="13s" repeatCount="indefinite"></animate>( . )</text>
<rect x="550" y="60" width="155" height="100" rx="8" fill="#eef1f5" stroke="#8a98ab" stroke-width="2"><animate attributeName="opacity" values="1;1;0.3;0.3;1;1" keyTimes="0;0.53;0.55;0.78;0.80;1" dur="13s" repeatCount="indefinite"></animate></rect>
<text x="628" y="104" font-size="15" font-weight="600" text-anchor="middle" fill="#434d5c"><animate attributeName="opacity" values="1;1;0.3;0.3;1;1" keyTimes="0;0.53;0.55;0.78;0.80;1" dur="13s" repeatCount="indefinite"></animate>TLD Server</text>
<text x="628" y="126" font-size="13" text-anchor="middle" fill="#5b6472"><animate attributeName="opacity" values="1;1;0.3;0.3;1;1" keyTimes="0;0.53;0.55;0.78;0.80;1" dur="13s" repeatCount="indefinite"></animate>(.com)</text>
<rect x="728" y="60" width="155" height="100" rx="8" fill="#e8f7f0" stroke="#1f9d6b" stroke-width="2"><animate attributeName="opacity" values="1;1;0.3;0.3;1;1" keyTimes="0;0.53;0.55;0.78;0.80;1" dur="13s" repeatCount="indefinite"></animate></rect>
<text x="806" y="94" font-size="14" font-weight="600" text-anchor="middle" fill="#0f6b45"><animate attributeName="opacity" values="1;1;0.3;0.3;1;1" keyTimes="0;0.53;0.55;0.78;0.80;1" dur="13s" repeatCount="indefinite"></animate>Authoritative NS</text>
<text x="806" y="112" font-size="14" font-weight="600" text-anchor="middle" fill="#0f6b45"><animate attributeName="opacity" values="1;1;0.3;0.3;1;1" keyTimes="0;0.53;0.55;0.78;0.80;1" dur="13s" repeatCount="indefinite"></animate>(Route 53)</text>
<text x="806" y="134" font-size="12" text-anchor="middle" fill="#3d9a73"><animate attributeName="opacity" values="1;1;0.3;0.3;1;1" keyTimes="0;0.53;0.55;0.78;0.80;1" dur="13s" repeatCount="indefinite"></animate>knows example.com</text>
<circle r="10" fill="#d9822b" cy="110"><animate attributeName="cx" values="94;272;450;628;806;272;94;94;272;272;94;94" keyTimes="0;0.08;0.16;0.24;0.32;0.42;0.50;0.55;0.63;0.70;0.78;1.00" dur="13s" repeatCount="indefinite"></animate></circle>
<text x="450" y="200" font-size="20" text-anchor="middle" fill="#1f2a3a"><animate attributeName="opacity" values="1;1;0;0" keyTimes="0;0.48;0.50;1" dur="13s" repeatCount="indefinite"></animate>First lookup: nobody has it cached yet — walks the full chain, computer → resolver → root → .com → Route 53.</text>
<text x="450" y="200" font-size="20" text-anchor="middle" fill="#1f2a3a"><animate attributeName="opacity" values="0;0;1;1" keyTimes="0;0.52;0.55;1" dur="13s" repeatCount="indefinite"></animate>Second lookup, within the TTL: the resolver already cached the answer — root, .com, and Route 53 are never contacted.</text>
</svg>

!!! danger "This is why a DNS change isn't instant, and why two people can see different answers"

    A **recursive resolver** you don't control — your ISP's, a public
    one, a coworker's laptop's — decides how long it keeps serving its
    *own* cached answer, based on the TTL the record had the moment it
    cached it. Lowering the TTL in Route 53 only changes what a resolver
    caches on its *next* fresh lookup — it does nothing for a resolver
    that already has the old answer cached with the old, longer TTL
    still ticking down. This is exactly why dropping the TTL **before** a
    planned cutover (below) has to happen well in advance, not minutes
    before — every resolver needs a chance to do one more fresh lookup
    and pick up the shorter TTL first.

## Route 53 — DNS Records & Routing

#### Record types

| Type | Points to | Example |
|---|---|---|
| **A** | IPv4 address | `api.example.com → 203.0.113.10` |
| **AAAA** | IPv6 address | `api.example.com → 2600:1f18:...` |
| **CNAME** | Another domain name | `www.example.com → example.com` |
| **Alias** | AWS resource (ALB, S3, CloudFront) | `api.example.com → my-alb-123.elb.amazonaws.com` |

!!! success "Use Alias"

    - Alias records are free (no query charge).
    - They support zone apex (`example.com`, not just subdomains).
    - They automatically resolve to the current IP of the AWS resource.
    - Always use Alias over CNAME for AWS resources.

#### Routing policies

| Policy | How it routes | Use for |
|---|---|---|
| **Simple** | One record, one answer | Single-region, single endpoint |
| **Weighted** | Split traffic by percentage | Canary at DNS level, gradual migration |
| **Latency** | Route to lowest-latency region | Active-active multi-region |
| **Failover** | Primary + secondary, auto-switch on health check failure | Active-passive DR |
| **Geolocation** | Route by user's country/continent | Data residency compliance, localized content |

#### Public vs private hosted zones

Public hosted zone
:   Resolvable from the internet. This is what you use for a real domain — `example.com`, delegated to Route 53's name servers at your registrar.

Private hosted zone
:   Only resolvable from inside VPCs you attach it to. Useful for internal service discovery (`db.internal`) without exposing internal names publicly.

#### Lab: create a hosted zone and point it at the ALB

``` bash
# 1. Create the public hosted zone
aws route53 create-hosted-zone \
  --name example.com \
  --caller-reference "demo-$(date +%s)" \
  --query "HostedZone.Id" \
  --output text \
  --profile demo

# 2. Get the 4 name servers Route 53 assigned — these go at your domain registrar
aws route53 get-hosted-zone \
  --id <HOSTED_ZONE_ID> \
  --query "DelegationSet.NameServers" \
  --output table \
  --profile demo

# 3. Alias record pointing the apex domain straight at the ALB (no CNAME needed)
aws route53 change-resource-record-sets \
  --hosted-zone-id <HOSTED_ZONE_ID> \
  --change-batch '{
    "Changes": [{
      "Action": "UPSERT",
      "ResourceRecordSet": {
        "Name": "example.com",
        "Type": "A",
        "AliasTarget": {
          "HostedZoneId": "<ALB_HOSTED_ZONE_ID>",
          "DNSName": "<ALB_DNS_NAME>",
          "EvaluateTargetHealth": true
        }
      }
    }]
  }' \
  --profile demo

# 4. Verify resolution
dig example.com +short
nslookup example.com
```

!!! danger "NS delegation is the step people skip"

    Creating the hosted zone alone does nothing for a live domain — until you copy Route 53's 4 name servers into your registrar's NS records, the internet has no idea Route 53 is authoritative for your domain. This is the single most common "why doesn't my domain resolve" cause, and it can take up to 48 hours to propagate (usually much faster).

#### TTL — the trade-off you're actually making

- Time-to-live controls how long [recursive resolvers](#how-dns-resolution-actually-works)
  cache a record before re-checking.
- Low TTL (60s) means changes propagate fast but you pay more DNS query volume and clients feel any Route 53 blip.
- High TTL (3600s+) is cheaper and steadier but a bad record takes longer to fix everywhere.
- **Drop the TTL to 60 seconds before a planned cutover** (like switching to a new ALB), then raise it back afterward.

#### Manage & cleanup

``` bash
# List all hosted zones
aws route53 list-hosted-zones --query "HostedZones[].{Name:Name,Id:Id}" --output table --profile demo

# List records in a zone
aws route53 list-resource-record-sets --hosted-zone-id <HOSTED_ZONE_ID> --output table --profile demo

# Delete the hosted zone (all records must be removed first, except the default NS/SOA)
aws route53 delete-hosted-zone --id <HOSTED_ZONE_ID> --profile demo
```

!!! success "Cost"

    A hosted zone is $0.50/month regardless of traffic — the one thing in this whole lab that isn't free to leave idle, though it's small enough that most people just keep the zone and delete the records pointing at expensive resources (ALB, NLB) instead.
