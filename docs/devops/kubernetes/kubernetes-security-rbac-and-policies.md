---
title: "Kubernetes Security: API Access, RBAC, Pod Security & Admission Policy"
---

# Kubernetes Security: API Access, RBAC, Pod Security & Admission Policy

Who can do what in a cluster, what a Pod is allowed to be, and how to
enforce rules automatically. Builds on
[Kubernetes Architecture](kubernetes-architecture.md) (the API server is
the front door) and [Container Security Hardening](../docker/container-security-hardening.md)
(capabilities, seccomp, read-only filesystems).

## 1. "What happens to a request before it changes anything?"

<svg viewBox="0 0 900 330" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Live view of Kubernetes API requests: a valid request passes all four gates while rejected requests stop at authentication, authorization or admission and the error returns to the client, all at once" style="width:100%;max-width:900px;height:auto;display:block;margin:0 auto;font-family:sans-serif">
<circle cx="138.52" cy="278" r="6" fill="#2e9b5f" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="345" cy="278" r="6" fill="#d9534f" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="483.72" cy="278" r="6" fill="#e08a1e" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="634.76" cy="278" r="6" fill="#8e44ad" stroke="#ffffff" stroke-width="1.5"/>
<path d="M110 172 L140 172" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M280 172 L300 172" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M440 172 L460 172" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M600 172 L620 172" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M760 172 L790 172" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M210 140 L210 118 L60 118 L60 140" fill="none" stroke="#d9534f" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M370 140 L370 98 L60 98 L60 140" fill="none" stroke="#e08a1e" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M690 140 L690 78 L60 78 L60 140" fill="none" stroke="#8e44ad" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M60 172 L210 172 L370 172 L530 172 L690 172 L840 172" fill="none" stroke="#2e9b5f" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M60 158 L210 158 L210 118 L60 118 L60 140" fill="none" stroke="#d9534f" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M60 165 L210 165 L370 165 L370 98 L60 98 L60 140" fill="none" stroke="#e08a1e" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M60 186 L210 186 L370 186 L530 186 L690 186 L690 78 L60 78 L60 140" fill="none" stroke="#8e44ad" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<rect x="10" y="140" width="100" height="64" rx="8" fill="#f0f0f0" stroke="#999"/>
<text x="60" y="167.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Client</text>
<text x="60" y="184.5" text-anchor="middle" font-size="11" fill="#1a1a1a">kubectl, a Pod</text>
<rect x="140" y="140" width="140" height="64" rx="8" fill="#e8f0fe" stroke="#4a6fa5"/>
<text x="210" y="167.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">1. Authentication</text>
<text x="210" y="184.5" text-anchor="middle" font-size="11" fill="#1a1a1a">who are you?</text>
<rect x="300" y="140" width="140" height="64" rx="8" fill="#e8f0fe" stroke="#4a6fa5"/>
<text x="370" y="167.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">2. Authorization</text>
<text x="370" y="184.5" text-anchor="middle" font-size="11" fill="#1a1a1a">RBAC: may you?</text>
<rect x="460" y="140" width="140" height="64" rx="8" fill="#e8f0fe" stroke="#4a6fa5"/>
<text x="530" y="167.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">3. Mutating</text>
<text x="530" y="184.5" text-anchor="middle" font-size="11" fill="#1a1a1a">admission</text>
<rect x="620" y="140" width="140" height="64" rx="8" fill="#e8f0fe" stroke="#4a6fa5"/>
<text x="690" y="167.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">4. Validating</text>
<text x="690" y="184.5" text-anchor="middle" font-size="11" fill="#1a1a1a">admission, policy</text>
<rect x="790" y="140" width="100" height="64" rx="8" fill="#fff4e0" stroke="#b9822f"/>
<text x="840" y="167.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">etcd</text>
<text x="840" y="184.5" text-anchor="middle" font-size="11" fill="#1a1a1a">stored</text>
<text x="450" y="24" text-anchor="middle" font-size="12" font-weight="bold" fill="#555">Rejected requests send an error back to the client along the colored return lanes</text>
<text x="218" y="113" text-anchor="start" font-size="11" font-weight="bold" fill="#a02622">401</text>
<text x="378" y="93" text-anchor="start" font-size="11" font-weight="bold" fill="#a8610d">403 no RBAC rule</text>
<text x="698" y="73" text-anchor="start" font-size="11" font-weight="bold" fill="#6c2e85">403 blocked by policy</text>
<text x="210" y="232" text-anchor="middle" font-size="11" font-weight="bold" fill="#a02622">401 stops here</text>
<text x="370" y="232" text-anchor="middle" font-size="11" font-weight="bold" fill="#a8610d">403 stops here</text>
<text x="690" y="232" text-anchor="middle" font-size="11" font-weight="bold" fill="#6c2e85">403 stops here</text>
<text x="148.52" y="282" text-anchor="start" font-size="11" fill="#1a1a1a">valid request (reaches etcd)</text>
<text x="355" y="282" text-anchor="start" font-size="11" fill="#1a1a1a">no valid identity</text>
<text x="493.72" y="282" text-anchor="start" font-size="11" fill="#1a1a1a">not allowed by RBAC</text>
<text x="644.76" y="282" text-anchor="start" font-size="11" fill="#1a1a1a">blocked by policy</text>
<rect x="137" y="137" width="146" height="70" rx="10" fill="none" stroke="#2e9b5f" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.4208;0.509;0.7738;0.862;1" dur="2.2667s" repeatCount="indefinite"/></rect>
<rect x="297" y="137" width="146" height="70" rx="10" fill="none" stroke="#2e9b5f" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0;1;1;0;0" keyTimes="0;0;0.0882;0.3167;0.405;0.9638;1;1;1;1" dur="2.2667s" repeatCount="indefinite"/></rect>
<rect x="457" y="137" width="146" height="70" rx="10" fill="none" stroke="#2e9b5f" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.5068;0.595;0.8597;0.948;1" dur="2.2667s" repeatCount="indefinite"/></rect>
<rect x="617" y="137" width="146" height="70" rx="10" fill="none" stroke="#2e9b5f" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.0498;0.138;0.4027;0.491;1" dur="2.2667s" repeatCount="indefinite"/></rect>
<rect x="787" y="137" width="106" height="70" rx="10" fill="none" stroke="#2e9b5f" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.5588;0.6471;0.9118;1;1" dur="2.2667s" repeatCount="indefinite"/></rect>
<g opacity="0"><animateMotion dur="6.8s" begin="-0s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.8824;1" path="M60 172 L210 172 L370 172 L530 172 L690 172 L840 172"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0368;0.8456;0.8824;1" dur="6.8s" begin="-0s" repeatCount="indefinite"/><circle r="7" fill="#2e9b5f" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0147;0.8676;0.8824;1" dur="6.8s" repeatCount="indefinite"/>create Pod (valid)</text></g>
<g opacity="0"><animateMotion dur="6.8s" begin="-2.2667s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.8824;1" path="M60 172 L210 172 L370 172 L530 172 L690 172 L840 172"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0368;0.8456;0.8824;1" dur="6.8s" begin="-2.2667s" repeatCount="indefinite"/><circle r="7" fill="#2e9b5f" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="6.8s" begin="-4.5333s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.8824;1" path="M60 172 L210 172 L370 172 L530 172 L690 172 L840 172"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0368;0.8456;0.8824;1" dur="6.8s" begin="-4.5333s" repeatCount="indefinite"/><circle r="7" fill="#2e9b5f" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="4.1846s" begin="-0.4s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.6654;1" path="M60 158 L210 158 L210 118 L60 118 L60 140"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0532;0.6122;0.6654;1" dur="4.1846s" begin="-0.4s" repeatCount="indefinite"/><circle r="7" fill="#d9534f" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0.4s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0239;0.3254;0.3493;1" dur="4.1846s" repeatCount="indefinite"/>no token</text><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0.4s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.3493;0.3732;0.6415;0.6654;1" dur="4.1846s" repeatCount="indefinite"/>401</text></g>
<g opacity="0"><animateMotion dur="4.1846s" begin="-2.4923s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.6654;1" path="M60 158 L210 158 L210 118 L60 118 L60 140"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0532;0.6122;0.6654;1" dur="4.1846s" begin="-2.4923s" repeatCount="indefinite"/><circle r="7" fill="#d9534f" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="7.0077s" begin="-1s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.8002;1" path="M60 165 L210 165 L370 165 L370 98 L60 98 L60 140"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0357;0.7645;0.8002;1" dur="7.0077s" begin="-1s" repeatCount="indefinite"/><circle r="7" fill="#e08a1e" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-1s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0143;0.3996;0.4138;1" dur="7.0077s" repeatCount="indefinite"/>alice: delete Secret</text><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-1s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.4138;0.4281;0.7859;0.8002;1" dur="7.0077s" repeatCount="indefinite"/>403</text></g>
<g opacity="0"><animateMotion dur="7.0077s" begin="-4.5038s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.8002;1" path="M60 165 L210 165 L370 165 L370 98 L60 98 L60 140"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0357;0.7645;0.8002;1" dur="7.0077s" begin="-4.5038s" repeatCount="indefinite"/><circle r="7" fill="#e08a1e" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="12.4s" begin="-1.6s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.8871;1" path="M60 186 L210 186 L370 186 L530 186 L690 186 L690 78 L60 78 L60 140"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0202;0.8669;0.8871;1" dur="12.4s" begin="-1.6s" repeatCount="indefinite"/><circle r="7" fill="#8e44ad" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-1.6s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0081;0.4498;0.4578;1" dur="12.4s" repeatCount="indefinite"/>privileged Pod</text><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-1.6s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.4578;0.4659;0.879;0.8871;1" dur="12.4s" repeatCount="indefinite"/>403</text></g>
<g opacity="0"><animateMotion dur="12.4s" begin="-7.8s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.8871;1" path="M60 186 L210 186 L370 186 L530 186 L690 186 L690 78 L60 78 L60 140"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0202;0.8669;0.8871;1" dur="12.4s" begin="-7.8s" repeatCount="indefinite"/><circle r="7" fill="#8e44ad" stroke="#ffffff" stroke-width="2"/></g>
</svg>

**Answer:** Every request to the API server passes four gates, in order.

1. **Authentication:** *who are you?* Client certificates, OIDC (OpenID
   Connect) tokens, or service account tokens. No valid identity → `401`.
2. **Authorization:** *are you allowed to do this?* Almost always RBAC
   (Role-Based Access Control). Not allowed → `403`.
3. **Mutating admission:** controllers may *change* the object (inject a
   sidecar, add default values).
4. **Validating admission:** policies may *reject* the object (a
   privileged Pod, an image from the wrong registry) → `403`.

- Only then is the object stored in etcd.
- **Why this matters:** security rules belong at these gates. They apply
  to everyone, including tools and CI, and no one has to remember to run
  them.
- **On EKS:** AWS IAM identities are mapped to Kubernetes users and
  groups through **access entries** (the older way is the `aws-auth`
  ConfigMap). RBAC then decides what they can do.

## 2. "How does RBAC work?"

**Answer:** You define roles (sets of allowed actions) and bind them to
people or programs.

- **Role:** rules inside one namespace. **ClusterRole:** rules for the
  whole cluster, or for cluster-wide objects such as nodes.
- **RoleBinding / ClusterRoleBinding:** attach a role to a **subject**: a
  user, a group, or a **ServiceAccount**.
- **A rule** lists API groups, resources and **verbs** (`get`, `list`,
  `watch`, `create`, `update`, `patch`, `delete`).
- **Additive only:** there are no deny rules. No matching allow means
  denied.

```yaml
apiVersion: rbac.authorization.k8s.io/v1
kind: Role
metadata: { name: pod-reader, namespace: shop }
rules:
  - apiGroups: [""]               # "" is the core group (Pods, Services, Secrets)
    resources: ["pods", "pods/log"]
    verbs: ["get", "list", "watch"]
---
apiVersion: rbac.authorization.k8s.io/v1
kind: RoleBinding
metadata: { name: dev-team-read-pods, namespace: shop }
subjects: [{ kind: Group, name: dev-team, apiGroup: rbac.authorization.k8s.io }]
roleRef: { kind: Role, name: pod-reader, apiGroup: rbac.authorization.k8s.io }
```

- **Check effective access:** `kubectl auth can-i delete secrets -n shop
  --as alice`.
- **Least privilege:**
    - Avoid `cluster-admin` and wildcards (`*`).
    - Be careful with `secrets` (read access exposes credentials),
      `pods/exec` (a shell in any Pod), and anything that can create
      Pods (a Pod can mount secrets and run as root).
    - Prefer namespace-scoped roles to cluster-wide ones.
- **Audit:** review bindings regularly. A forgotten admin binding is a
  standing risk.

## 3. "How do Pods themselves get permissions?"

**Answer:** Through a ServiceAccount, and on AWS through a mapped IAM
role.

- **ServiceAccount:** the identity of a Pod to the Kubernetes API. Every
  namespace has a `default` one. Give each app its own, with only the
  RBAC it needs.
- **Tokens are short-lived and bound** to the Pod in current Kubernetes,
  not permanent secrets.
- **Most apps never call the Kubernetes API.** Set
  `automountServiceAccountToken: false` so the token is not mounted at
  all.
- **Talking to AWS:** use **IRSA** (IAM Roles for Service Accounts) so
  each Pod gets its own short-lived IAM credentials, instead of
  inheriting the node's broad role. See
  [IRSA](../../cloud/aws/containers-and-serverless/container-orchestration-ecs-eks.md#irsa-iam-roles-for-service-accounts).
  EKS Pod Identity is a newer alternative that avoids per-cluster OIDC
  setup.
- **Never put cloud access keys in a Secret** when a role can do the job.

## 4. "What stops a Pod from running as root or mounting the host?"

**Answer:** The Pod's `securityContext`, enforced by Pod Security
Admission.

- **securityContext** sets the same controls covered in
  [Container Security Hardening](../docker/container-security-hardening.md):
  non-root user, dropped capabilities, read-only root filesystem, seccomp.

```yaml
spec:
  securityContext:                       # Pod level
    runAsNonRoot: true
    runAsUser: 10001
    fsGroup: 10001                       # group that owns mounted volumes
    seccompProfile: { type: RuntimeDefault }
  containers:
    - name: api
      image: registry.example.com/orders:1.4.2
      securityContext:                   # container level
        allowPrivilegeEscalation: false
        readOnlyRootFilesystem: true
        capabilities: { drop: ["ALL"] }
      resources:
        requests: { cpu: 250m, memory: 256Mi }
        limits:   { memory: 256Mi }
```

- **Pod Security Standards** define three levels:

| Level | Meaning |
|---|---|
| **Privileged** | No restrictions |
| **Baseline** | Blocks known dangerous settings (privileged mode, host namespaces, host paths) |
| **Restricted** | Current hardening best practice (non-root, dropped capabilities, seccomp) |

- **Pod Security Admission** is built in. You turn it on per namespace
  with labels, in one of three modes (`enforce`, `audit`, `warn`):
  `pod-security.kubernetes.io/enforce: restricted`. Start with `warn` to
  see what would break, then enforce.
- **PodSecurityPolicy was removed** (in 1.25). Do not follow old guides
  that use it.

## 5. "How do I enforce custom rules, like allowed registries or required labels?"

**Answer:** With an admission policy engine.

- **ValidatingAdmissionPolicy:** built into Kubernetes. Rules are written
  in CEL (Common Expression Language) and run inside the API server, with
  no extra webhook to run.
- **Kyverno** and **OPA Gatekeeper:** policy engines that run as
  admission webhooks. Kyverno uses YAML. Gatekeeper uses the Rego
  language. Both can also *mutate* and *generate* objects.
- **Typical rules:**
    - Images must come from the approved registry, and not use `:latest`.
    - Every Pod must set resource requests and a non-root user.
    - No `hostPath` volumes, no privileged containers.
    - Required labels (owner, cost center) on every Deployment.
- **Fail closed or open?** A webhook that is down can block all
  deployments (fail closed) or let anything through (fail open). Decide
  deliberately, and run the policy engine highly available.
- **AI-assisted manifests:** generated YAML often omits `securityContext`,
  requests, and probes, or uses `:latest`. A policy at the gate catches
  this no matter who wrote the file.

## 6. "What else belongs in a security review?"

- **Secrets:** encrypt at rest, restrict `get secrets`, keep real values
  in an external manager. See
  [Config & Storage §2](kubernetes-config-and-storage.md#2-is-a-kubernetes-secret-actually-secret).
- **NetworkPolicy:** default deny between namespaces. See
  [Networking §5](kubernetes-services-ingress-and-dns.md#5-how-do-i-restrict-which-pods-can-talk-to-which).
- **Control plane access:** limit who can reach the API server endpoint,
  and enable audit logging (on EKS, control plane logs to CloudWatch).
- **Images:** scan, pin by digest, sign, and verify at admission. See
  [Container Security Hardening §8](../docker/container-security-hardening.md#8-how-do-you-secure-the-image-supply-chain).
- **Nodes:** keep them patched, use a minimal OS, and block direct SSH
  where possible (Systems Manager Session Manager instead).
  See [AWS Systems Manager](../../cloud/aws/security-and-governance/aws-systems-manager.md).
- **Namespaces are not hard isolation.** For untrusted tenants, use
  separate clusters or sandboxed runtimes.

## 7. Interview Questions You're Likely to Get Asked

**Access**

- "What happens between `kubectl apply` and the object being stored?" —
  expects authentication, authorization, mutating, validating admission
  (§1).
- "Role vs ClusterRole, RoleBinding vs ClusterRoleBinding?" — expects
  namespace vs cluster scope (§2).
- "How does a Pod get AWS permissions safely?" — expects IRSA or Pod
  Identity, not node roles or stored keys (§3).

**Hardening**

- "How do you prevent privileged containers?" — expects Pod Security
  Admission (`restricted`) or an admission policy (§4, §5).
- "Why set `automountServiceAccountToken: false`?" — expects removing an
  unneeded credential from every Pod (§3).
- "Can RBAC deny access?" — expects no, it is additive only (§2).

## Code Samples

No dedicated code samples for this page. Useful commands:

```bash
kubectl auth can-i --list -n shop --as system:serviceaccount:shop:orders
kubectl get rolebindings,clusterrolebindings -A | grep -i admin
kubectl label namespace shop pod-security.kubernetes.io/warn=restricted
kubectl get events -A --field-selector reason=FailedCreate   # admission rejections show here
```
