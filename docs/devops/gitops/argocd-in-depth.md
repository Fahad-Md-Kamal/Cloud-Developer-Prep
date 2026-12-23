---
title: "ArgoCD In Depth"
---

# ArgoCD In Depth

**ArgoCD** is a GitOps controller for Kubernetes, packaged as a full
platform — a set of in-cluster services plus a web UI and CLI — built
around one custom resource, the **`Application`**, that maps a Git
repo/path to a destination cluster and namespace. See
[GitOps Fundamentals](gitops-fundamentals.md) for the pull-based
reconciliation idea this implements, and
[Flux In Depth](flux-in-depth.md) for the alternative.

!!! note "Version"
    Updated for Argo CD 3.x. Version 3.0 changed several defaults
    (resource tracking, RBAC, resource exclusions), and the official
    upgrade guides cover releases up to at least 3.6. The core resource
    shapes (`Application`, `AppProject`, `ApplicationSet`) are the same as
    in 2.x. Argo CD releases often, so check the
    [releases page](https://github.com/argoproj/argo-cd/releases) for
    the current version before quoting one. What changed from 2.x is in
    [§14](#14-upgrading-from-2x-to-3x-what-to-check).

## 1. Architecture: What's Actually Running in the Cluster

<svg viewBox="0 0 900 440" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Live view of Argo CD: Git is fetched and rendered by the repo-server, the application controller diffs it against the live cluster and applies changes, while users, the cache and notifications run alongside" style="width:100%;max-width:900px;height:auto;display:block;margin:0 auto;font-family:sans-serif">
<circle cx="79.88" cy="416" r="6" fill="#2f6fdd" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="200.12" cy="416" r="6" fill="#17a2b8" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="345" cy="416" r="6" fill="#e08a1e" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="477.56" cy="416" r="6" fill="#2e9b5f" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="610.12" cy="416" r="6" fill="#d9534f" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="767.32" cy="416" r="6" fill="#8e44ad" stroke="#ffffff" stroke-width="1.5"/>
<path d="M130 190 L190 120" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M360 105 L430 190" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M360 312 L430 230" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M620 210 L700 210" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M525 320 L525 250" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M620 355 L700 355" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M620 175 L700 100" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M70 190 L275 105" fill="none" stroke="#2f6fdd" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M275 120 L525 195" fill="none" stroke="#17a2b8" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M525 225 L795 225" fill="none" stroke="#e08a1e" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M795 195 L525 205" fill="none" stroke="#2e9b5f" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M500 250 L300 312" fill="none" stroke="#8e44ad" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M795 358 L525 358 L525 250" fill="none" stroke="#d9534f" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M580 180 L795 85" fill="none" stroke="#c0392b" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<rect x="10" y="170" width="120" height="70" rx="8" fill="#f0f0f0" stroke="#999"/>
<text x="70" y="200.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Git repo</text>
<text x="70" y="217.5" text-anchor="middle" font-size="11" fill="#1a1a1a">desired state</text>
<rect x="190" y="70" width="170" height="70" rx="8" fill="#e8f0fe" stroke="#4a6fa5"/>
<text x="275" y="92" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">repo-server</text>
<text x="275" y="109" text-anchor="middle" font-size="11" fill="#1a1a1a">renders manifests</text>
<text x="275" y="126" text-anchor="middle" font-size="11" fill="#1a1a1a">helm, kustomize, plain</text>
<rect x="190" y="280" width="170" height="64" rx="8" fill="#fff4e0" stroke="#b9822f"/>
<text x="275" y="307.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Redis</text>
<text x="275" y="324.5" text-anchor="middle" font-size="11" fill="#1a1a1a">caches renders + state</text>
<rect x="430" y="170" width="190" height="80" rx="8" fill="#e6f4ea" stroke="#3f8f5a"/>
<text x="525" y="197" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">application-controller</text>
<text x="525" y="214" text-anchor="middle" font-size="11" fill="#1a1a1a">diff Git vs live,</text>
<text x="525" y="231" text-anchor="middle" font-size="11" fill="#1a1a1a">apply on sync</text>
<rect x="700" y="170" width="190" height="80" rx="8" fill="#ffffff" stroke="#555"/>
<text x="795" y="205.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Kubernetes cluster</text>
<text x="795" y="222.5" text-anchor="middle" font-size="11" fill="#1a1a1a">live state</text>
<rect x="430" y="320" width="190" height="70" rx="8" fill="#e8f0fe" stroke="#4a6fa5"/>
<text x="525" y="350.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">argocd-server</text>
<text x="525" y="367.5" text-anchor="middle" font-size="11" fill="#1a1a1a">API for the UI and CLI</text>
<rect x="700" y="330" width="190" height="56" rx="8" fill="#f0f0f0" stroke="#999"/>
<text x="795" y="353.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">You</text>
<text x="795" y="370.5" text-anchor="middle" font-size="11" fill="#1a1a1a">UI, CLI, SSO login</text>
<rect x="700" y="50" width="190" height="64" rx="8" fill="#fdecea" stroke="#d9534f"/>
<text x="795" y="77.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Notifications</text>
<text x="795" y="94.5" text-anchor="middle" font-size="11" fill="#1a1a1a">Slack, webhook, email</text>
<text x="89.88" y="420" text-anchor="start" font-size="11" fill="#1a1a1a">fetch from Git</text>
<text x="210.12" y="420" text-anchor="start" font-size="11" fill="#1a1a1a">rendered manifests</text>
<text x="355" y="420" text-anchor="start" font-size="11" fill="#1a1a1a">apply to cluster</text>
<text x="487.56" y="420" text-anchor="start" font-size="11" fill="#1a1a1a">watch live state</text>
<text x="620.12" y="420" text-anchor="start" font-size="11" fill="#1a1a1a">user triggers a sync</text>
<text x="777.32" y="420" text-anchor="start" font-size="11" fill="#1a1a1a">cache</text>
<rect x="187" y="67" width="176" height="76" rx="10" fill="none" stroke="#2f6fdd" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.1158;0.2264;0.5579;0.6684;1" dur="1.8096s" repeatCount="indefinite"/></rect>
<rect x="427" y="167" width="196" height="86" rx="10" fill="none" stroke="#17a2b8" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0;1;1;0;0" keyTimes="0;0.8529;0.9526;0.9526;1;1;1;1;1;1" dur="2.005s" repeatCount="indefinite"/></rect>
<rect x="697" y="167" width="196" height="86" rx="10" fill="none" stroke="#e08a1e" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0;1;1;0;0" keyTimes="0;0.6047;0.6977;0.907;1;1;1;1;1;1" dur="2.15s" repeatCount="indefinite"/></rect>
<rect x="187" y="277" width="176" height="70" rx="10" fill="none" stroke="#8e44ad" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.3066;0.3528;0.4915;0.5377;1" dur="4.3266s" repeatCount="indefinite"/></rect>
<rect x="427" y="317" width="196" height="76" rx="10" fill="none" stroke="#d9534f" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.5948;0.6691;0.8922;0.9665;1" dur="2.69s" repeatCount="indefinite"/></rect>
<rect x="425" y="165" width="200" height="90" rx="11" fill="none" stroke="#d9534f" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0;1;1;0;0" keyTimes="0;0;0.0743;0.2937;0.368;0.9963;1;1;1;1" dur="2.69s" repeatCount="indefinite"/></rect>
<rect x="697" y="47" width="196" height="70" rx="10" fill="none" stroke="#c0392b" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.0377;0.0734;0.1803;0.2159;1" dur="5.6117s" repeatCount="indefinite"/></rect>
<g opacity="0"><animateMotion dur="3.6192s" begin="-0s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.6132;1" path="M70 190 L275 105"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0491;0.5641;0.6132;1" dur="3.6192s" begin="-0s" repeatCount="indefinite"/><circle r="7" fill="#2f6fdd" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0276;0.5855;0.6132;1" dur="3.6192s" repeatCount="indefinite"/>git fetch (poll or webhook)</text></g>
<g opacity="0"><animateMotion dur="3.6192s" begin="-1.8096s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.6132;1" path="M70 190 L275 105"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0491;0.5641;0.6132;1" dur="3.6192s" begin="-1.8096s" repeatCount="indefinite"/><circle r="7" fill="#2f6fdd" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="4.0101s" begin="-0.7s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.6509;1" path="M275 120 L525 195"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0521;0.5988;0.6509;1" dur="4.0101s" begin="-0.7s" repeatCount="indefinite"/><circle r="7" fill="#17a2b8" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0.7s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0249;0.6259;0.6509;1" dur="4.0101s" repeatCount="indefinite"/>rendered manifests</text></g>
<g opacity="0"><animateMotion dur="4.0101s" begin="-2.705s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.6509;1" path="M275 120 L525 195"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0521;0.5988;0.6509;1" dur="4.0101s" begin="-2.705s" repeatCount="indefinite"/><circle r="7" fill="#17a2b8" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="4.3s" begin="-1.2s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.6279;1" path="M525 225 L795 225"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0502;0.5777;0.6279;1" dur="4.3s" begin="-1.2s" repeatCount="indefinite"/><circle r="7" fill="#e08a1e" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-1.2s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0233;0.6047;0.6279;1" dur="4.3s" repeatCount="indefinite"/>apply (sync)</text></g>
<g opacity="0"><animateMotion dur="4.3s" begin="-3.35s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.6279;1" path="M525 225 L795 225"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0502;0.5777;0.6279;1" dur="4.3s" begin="-3.35s" repeatCount="indefinite"/><circle r="7" fill="#e08a1e" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="3.9019s" begin="-0.3s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.6925;1" path="M795 195 L525 205"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0554;0.6371;0.6925;1" dur="3.9019s" begin="-0.3s" repeatCount="indefinite"/><circle r="7" fill="#2e9b5f" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0.3s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0256;0.6668;0.6925;1" dur="3.9019s" repeatCount="indefinite"/>watch: live state</text></g>
<g opacity="0"><animateMotion dur="3.9019s" begin="-2.2509s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.6925;1" path="M795 195 L525 205"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0554;0.6371;0.6925;1" dur="3.9019s" begin="-2.2509s" repeatCount="indefinite"/><circle r="7" fill="#2e9b5f" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="4.3266s" begin="-0.8s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.5377;1" path="M500 250 L300 312"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.043;0.4947;0.5377;1" dur="4.3266s" begin="-0.8s" repeatCount="indefinite"/><circle r="7" fill="#8e44ad" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0.8s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0231;0.5146;0.5377;1" dur="4.3266s" repeatCount="indefinite"/>cache read / write</text></g>
<g opacity="0"><animateMotion dur="5.38s" begin="-0.9s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.7026;1" path="M795 358 L525 358 L525 250"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0465;0.6561;0.7026;1" dur="5.38s" begin="-0.9s" repeatCount="indefinite"/><circle r="7" fill="#d9534f" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0.9s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0186;0.4833;0.5019;1" dur="5.38s" repeatCount="indefinite"/>argocd app sync</text><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0.9s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.5019;0.5204;0.684;0.7026;1" dur="5.38s" repeatCount="indefinite"/>sync request</text></g>
<g opacity="0"><animateMotion dur="5.38s" begin="-3.59s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.7026;1" path="M795 358 L525 358 L525 250"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0465;0.6561;0.7026;1" dur="5.38s" begin="-3.59s" repeatCount="indefinite"/><circle r="7" fill="#d9534f" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="5.6117s" begin="-2.2s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.4654;1" path="M580 180 L795 85"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0372;0.4282;0.4654;1" dur="5.6117s" begin="-2.2s" repeatCount="indefinite"/><circle r="7" fill="#c0392b" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-2.2s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0178;0.4476;0.4654;1" dur="5.6117s" repeatCount="indefinite"/>on-sync-failed</text></g>
</svg>

**Answer:**

- **`argocd-server`** — the API server and the backend for the web UI
  and CLI; the only component that needs to be reachable from outside
  the cluster.
- **`argocd-repo-server`** — clones the Git repo (or pulls the Helm
  chart/OCI artifact) and renders the manifests that *should* exist
  (running `helm template`, `kustomize build`, or just reading plain
  YAML, depending on what the `Application` points at). It never talks
  to the Kubernetes API directly — it only produces rendered manifests.
- **`argocd-application-controller`** — the actual reconciliation
  loop: takes what `repo-server` rendered, diffs it against live
  cluster state, and applies the diff when a sync is triggered. This
  is the component implementing the core loop from
  [GitOps Fundamentals §1](gitops-fundamentals.md#1-what-is-gitops-and-how-is-it-actually-different-from-a-normal-cicd-pipeline).
- **Redis** — caches rendered manifests and live cluster state so the
  controller doesn't re-render/re-list on every reconcile tick.
- **Dex** (optional) — an identity broker for SSO, letting ArgoCD
  delegate login to an existing OIDC/SAML/LDAP provider instead of
  managing its own user database. Since 3.0, RBAC identifies Dex users
  by `federated_claims.user_id` instead of Dex's `sub` claim, so check
  your `argocd-rbac-cm` policies after upgrading.

## 2. The `Application` Resource

```yaml
apiVersion: argoproj.io/v1alpha1
kind: Application
metadata:
  name: my-app-prod
  namespace: argocd
spec:
  project: default
  source:
    repoURL: https://github.com/org/my-app-deploy.git
    targetRevision: main
    path: overlays/prod
  destination:
    server: https://kubernetes.default.svc
    namespace: my-app
  syncPolicy:
    automated:
      prune: true
      selfHeal: true
    syncOptions:
      - CreateNamespace=true
```

**Answer:**

- **`source`** names the Git repo, the revision (a branch, tag, or
  commit SHA — not just always `HEAD` of a branch), and the path
  within it. ArgoCD supports plain manifests, a Kustomize overlay, or
  a Helm chart (with `source.helm.valueFiles`) in that same field —
  the repo-server (§1) figures out which based on what it finds at
  that path.
- **`destination`** is the target cluster (ArgoCD can manage clusters
  other than its own) and namespace.
- **`syncPolicy.automated`** turns on auto-sync — `prune: true` means
  ArgoCD also **deletes** resources that exist in the cluster but are
  no longer in Git (without it, removing a resource from Git leaves
  the orphaned object running forever); `selfHeal: true` is what
  actually reverts a manual `kubectl edit` back to match Git, not just
  flag it as drifted.
- Leaving `syncPolicy` empty means **manual sync** — the
  `Application` still shows drift/health status, but nothing is
  applied until someone runs `argocd app sync my-app-prod` or clicks
  Sync in the UI.
- **Resource tracking:** ArgoCD must know which live objects belong to
  which `Application`. Since 3.0 the default is **annotation-based
  tracking** (an annotation on each object), not the old label. The
  setting is `application.resourceTrackingMethod` in `argocd-cm`, and
  `label` restores the old behavior. Why it matters: a label can be
  overwritten or collide with other tools, an annotation is safer.
- **`ServerSideApply=true`** (a sync option) makes the Kubernetes API
  server merge the change instead of ArgoCD sending a full replacement,
  which is needed for very large objects (such as big CRDs) and shared
  ownership of fields. In 3.6 it also uses server-side diffing, which can
  be turned off per Application with the annotation
  `argocd.argoproj.io/compare-options: ServerSideDiff=false`.
- **Source Hydrator** (configured under `spec.sourceHydrator`): a newer
  feature where ArgoCD renders the manifests and stores the result in Git,
  so you can review exactly what will be deployed. The hydrated `path`
  must not be the repository root. Setup details are in the official docs.
- **Sync windows** (configured on the `AppProject`, §5) restrict
  *when* automated sync is allowed to run at all — a real production
  need: "never auto-deploy during the Friday afternoon change freeze"
  without disabling automation entirely.

## 3. Sync Waves and Hooks: Controlling Apply Order

<svg viewBox="0 0 860 420" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Live view of an Argo CD sync: a PreSync hook runs first, then resources apply in waves with each wave waiting until the previous is healthy, then the PostSync hook runs" style="width:100%;max-width:860px;height:auto;display:block;margin:0 auto;font-family:sans-serif">
<text x="190" y="56" text-anchor="end" font-size="12" font-weight="bold" fill="#1a1a1a">PreSync hook</text><text x="190" y="70" text-anchor="end" font-size="10" fill="#555">Job: db-migrate</text>
<rect x="200" y="40" width="640" height="34" rx="4" fill="#fafafa" stroke="#e2e2e2"/>
<rect x="200" y="40" width="126" height="34" rx="4" fill="#f3e8fa" stroke="#8e44ad"/>
<text x="263" y="61" text-anchor="middle" font-size="11" font-weight="bold" fill="#1a1a1a">run, must succeed</text>
<text x="190" y="110" text-anchor="end" font-size="12" font-weight="bold" fill="#1a1a1a">Wave 0</text><text x="190" y="124" text-anchor="end" font-size="10" fill="#555">ConfigMap, Secret</text>
<rect x="200" y="94" width="640" height="34" rx="4" fill="#fafafa" stroke="#e2e2e2"/>
<rect x="328" y="94" width="74.8" height="34" rx="4" fill="#e8f0fe" stroke="#4a6fa5"/>
<text x="365.4" y="115" text-anchor="middle" font-size="11" font-weight="bold" fill="#1a1a1a">apply + healthy</text>
<text x="190" y="164" text-anchor="end" font-size="12" font-weight="bold" fill="#1a1a1a">Wave 1</text><text x="190" y="178" text-anchor="end" font-size="10" fill="#555">Deployment</text>
<rect x="200" y="148" width="640" height="34" rx="4" fill="#fafafa" stroke="#e2e2e2"/>
<rect x="404.8" y="148" width="177.2" height="34" rx="4" fill="#e6f4ea" stroke="#3f8f5a"/>
<text x="493.4" y="169" text-anchor="middle" font-size="11" font-weight="bold" fill="#1a1a1a">apply, wait for healthy</text>
<text x="190" y="218" text-anchor="end" font-size="12" font-weight="bold" fill="#1a1a1a">Wave 2</text><text x="190" y="232" text-anchor="end" font-size="10" fill="#555">Service, Ingress</text>
<rect x="200" y="202" width="640" height="34" rx="4" fill="#fafafa" stroke="#e2e2e2"/>
<rect x="584" y="202" width="74.8" height="34" rx="4" fill="#e8f0fe" stroke="#4a6fa5"/>
<text x="621.4" y="223" text-anchor="middle" font-size="11" font-weight="bold" fill="#1a1a1a">apply + healthy</text>
<text x="190" y="272" text-anchor="end" font-size="12" font-weight="bold" fill="#1a1a1a">PostSync hook</text><text x="190" y="286" text-anchor="end" font-size="10" fill="#555">Job: smoke-test</text>
<rect x="200" y="256" width="640" height="34" rx="4" fill="#fafafa" stroke="#e2e2e2"/>
<rect x="660.8" y="256" width="113.2" height="34" rx="4" fill="#fff4e0" stroke="#b9822f"/>
<text x="717.4" y="277" text-anchor="middle" font-size="11" font-weight="bold" fill="#1a1a1a">runs after all healthy</text>
<text x="520" y="30" text-anchor="middle" font-size="12" font-weight="bold" fill="#555">One sync, in order. Each step waits for the one before to finish and be healthy.</text>
<line x1="200" y1="34" x2="200" y2="296" stroke="#d9534f" stroke-width="3"><animateTransform attributeName="transform" type="translate" values="0,0;640,0;640,0" keyTimes="0;0.9;1" dur="14s" repeatCount="indefinite"/></line>
<text x="520" y="328" text-anchor="middle" font-size="12" font-weight="bold" fill="#1a1a1a">If the PreSync hook fails, nothing else is applied. If the sync fails, SyncFail hooks run.</text>
<text x="520" y="350" text-anchor="middle" font-size="11" fill="#555">Resources without a wave annotation are wave 0. Lower numbers go first.</text>
</svg>

```yaml
apiVersion: batch/v1
kind: Job
metadata:
  name: db-migrate
  annotations:
    argocd.argoproj.io/hook: PreSync
---
apiVersion: apps/v1
kind: Deployment
metadata:
  name: my-app
  annotations:
    argocd.argoproj.io/sync-wave: "1"
```

**Answer:**

- By default, ArgoCD applies every resource in an `Application`
  together, in one pass — fine until something genuinely needs to
  happen **before** something else (a database migration before the
  new app version starts expecting the new schema).
- **`argocd.argoproj.io/sync-wave`** orders plain resources —
  lower numbers apply first, ArgoCD waits for each wave's resources to
  be healthy before starting the next wave.
- **Hooks** (`PreSync`, `Sync`, `PostSync`, `SyncFail`) are a separate
  mechanism specifically for one-shot operations like a migration
  `Job` — a `PreSync` hook resource runs and must complete
  successfully *before* the main sync proceeds at all; `PostSync` runs
  after everything else is healthy (smoke tests, a Slack notification);
  `SyncFail` runs cleanup if the sync failed partway through.
- **Interview point**: "how do you make sure a DB migration runs
  before the new app version starts, in a GitOps-managed deploy?" —
  expects naming a `PreSync` hook specifically, not just "add it to
  the same manifests and hope for the best."

## 4. App of Apps and ApplicationSets

<svg viewBox="0 0 900 400" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Live view of an ApplicationSet: one template and generator creates an Application per cluster, and each Application deploys to its own cluster, with a new cluster adding another automatically" style="width:100%;max-width:900px;height:auto;display:block;margin:0 auto;font-family:sans-serif">
<circle cx="252.48" cy="374" r="6" fill="#d9534f" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="329.6" cy="374" r="6" fill="#2f6fdd" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="406.72" cy="374" r="6" fill="#2e9b5f" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="483.84" cy="374" r="6" fill="#e08a1e" stroke="#ffffff" stroke-width="1.5"/>
<path d="M200 210 L330 75" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M520 75 L680 75" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M200 210 L330 185" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M520 185 L680 185" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M200 210 L330 295" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M520 295 L680 295" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M105 120 L105 170" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M105 210 L425 75 L780 75" fill="none" stroke="#d9534f" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M105 210 L425 185 L780 185" fill="none" stroke="#2f6fdd" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M105 210 L425 295 L780 295" fill="none" stroke="#2e9b5f" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M105 80 L105 190" fill="none" stroke="#e08a1e" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<rect x="10" y="50" width="190" height="70" rx="8" fill="#fff4e0" stroke="#b9822f"/>
<text x="105" y="72" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Generator</text>
<text x="105" y="89" text-anchor="middle" font-size="11" fill="#1a1a1a">clusters, Git dirs,</text>
<text x="105" y="106" text-anchor="middle" font-size="11" fill="#1a1a1a">pull requests</text>
<rect x="10" y="170" width="190" height="80" rx="8" fill="#e8f0fe" stroke="#4a6fa5"/>
<text x="105" y="197" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">ApplicationSet</text>
<text x="105" y="214" text-anchor="middle" font-size="11" fill="#1a1a1a">one template</text>
<text x="105" y="231" text-anchor="middle" font-size="11" fill="#1a1a1a">many Applications</text>
<rect x="330" y="40" width="190" height="70" rx="8" fill="#e6f4ea" stroke="#3f8f5a"/>
<text x="425" y="70.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Application prod-eu</text>
<text x="425" y="87.5" text-anchor="middle" font-size="11" fill="#1a1a1a">my-app-prod-eu</text>
<rect x="680" y="40" width="200" height="70" rx="8" fill="#ffffff" stroke="#555"/>
<text x="780" y="70.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Cluster prod-eu</text>
<text x="780" y="87.5" text-anchor="middle" font-size="11" fill="#1a1a1a">my-app deployed</text>
<rect x="330" y="150" width="190" height="70" rx="8" fill="#e6f4ea" stroke="#3f8f5a"/>
<text x="425" y="180.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Application prod-us</text>
<text x="425" y="197.5" text-anchor="middle" font-size="11" fill="#1a1a1a">my-app-prod-us</text>
<rect x="680" y="150" width="200" height="70" rx="8" fill="#ffffff" stroke="#555"/>
<text x="780" y="180.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Cluster prod-us</text>
<text x="780" y="197.5" text-anchor="middle" font-size="11" fill="#1a1a1a">my-app deployed</text>
<rect x="330" y="260" width="190" height="70" rx="8" fill="#e6f4ea" stroke="#3f8f5a"/>
<text x="425" y="290.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Application staging</text>
<text x="425" y="307.5" text-anchor="middle" font-size="11" fill="#1a1a1a">my-app-staging</text>
<rect x="680" y="260" width="200" height="70" rx="8" fill="#ffffff" stroke="#555"/>
<text x="780" y="290.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Cluster staging</text>
<text x="780" y="307.5" text-anchor="middle" font-size="11" fill="#1a1a1a">my-app deployed</text>
<text x="430" y="350" text-anchor="middle" font-size="12" font-weight="bold" fill="#555">Add a cluster or a directory: the generator notices, and a new Application appears with no manual edit.</text>
<text x="262.48" y="378" text-anchor="start" font-size="11" fill="#1a1a1a">prod-eu</text>
<text x="339.6" y="378" text-anchor="start" font-size="11" fill="#1a1a1a">prod-us</text>
<text x="416.72" y="378" text-anchor="start" font-size="11" fill="#1a1a1a">staging</text>
<text x="493.84" y="378" text-anchor="start" font-size="11" fill="#1a1a1a">generator input changed</text>
<rect x="327" y="37" width="196" height="76" rx="10" fill="none" stroke="#d9534f" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0;1;1;0;0" keyTimes="0;0.8159;0.8658;0.9501;1;1;1;1;1;1" dur="4.0116s" repeatCount="indefinite"/></rect>
<rect x="677" y="37" width="206" height="76" rx="10" fill="none" stroke="#d9534f" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.7009;0.7507;0.9003;0.9501;1" dur="4.0116s" repeatCount="indefinite"/></rect>
<rect x="327" y="147" width="196" height="76" rx="10" fill="none" stroke="#2f6fdd" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.6469;0.6984;0.8531;0.9046;1" dur="3.8799s" repeatCount="indefinite"/></rect>
<rect x="677" y="147" width="206" height="76" rx="10" fill="none" stroke="#2f6fdd" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.5618;0.6134;0.768;0.8196;1" dur="3.8799s" repeatCount="indefinite"/></rect>
<rect x="327" y="257" width="196" height="76" rx="10" fill="none" stroke="#2e9b5f" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.5371;0.588;0.7406;0.7915;1" dur="3.9305s" repeatCount="indefinite"/></rect>
<rect x="677" y="257" width="206" height="76" rx="10" fill="none" stroke="#2e9b5f" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.4403;0.4912;0.6438;0.6947;1" dur="3.9305s" repeatCount="indefinite"/></rect>
<rect x="7" y="167" width="196" height="86" rx="10" fill="none" stroke="#e08a1e" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.2446;0.295;0.446;0.4964;1" dur="3.9714s" repeatCount="indefinite"/></rect>
<g opacity="0"><animateMotion dur="8.0231s" begin="-0s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.8754;1" path="M105 210 L425 75 L780 75"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0312;0.8442;0.8754;1" dur="8.0231s" begin="-0s" repeatCount="indefinite"/><circle r="7" fill="#d9534f" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0125;0.4204;0.4329;1" dur="8.0231s" repeatCount="indefinite"/>template + params</text><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.4329;0.4454;0.8629;0.8754;1" dur="8.0231s" repeatCount="indefinite"/>create Application</text><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.8754;0.8754;0.8754;0.8754;1" dur="8.0231s" repeatCount="indefinite"/>synced</text></g>
<g opacity="0"><animateMotion dur="8.0231s" begin="-4.0116s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.8754;1" path="M105 210 L425 75 L780 75"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0312;0.8442;0.8754;1" dur="8.0231s" begin="-4.0116s" repeatCount="indefinite"/><circle r="7" fill="#d9534f" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="7.7598s" begin="-0.5s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.8711;1" path="M105 210 L425 185 L780 185"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0322;0.8389;0.8711;1" dur="7.7598s" begin="-0.5s" repeatCount="indefinite"/><circle r="7" fill="#2f6fdd" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="7.7598s" begin="-4.3799s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.8711;1" path="M105 210 L425 185 L780 185"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0322;0.8389;0.8711;1" dur="7.7598s" begin="-4.3799s" repeatCount="indefinite"/><circle r="7" fill="#2f6fdd" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="7.861s" begin="-1s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.8728;1" path="M105 210 L425 295 L780 295"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0318;0.841;0.8728;1" dur="7.861s" begin="-1s" repeatCount="indefinite"/><circle r="7" fill="#2e9b5f" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="7.861s" begin="-4.9305s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.8728;1" path="M105 210 L425 295 L780 295"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0318;0.841;0.8728;1" dur="7.861s" begin="-4.9305s" repeatCount="indefinite"/><circle r="7" fill="#2e9b5f" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="3.9714s" begin="-0.4s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.3957;1" path="M105 80 L105 190"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0317;0.364;0.3957;1" dur="3.9714s" begin="-0.4s" repeatCount="indefinite"/><circle r="7" fill="#e08a1e" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0.4s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0252;0.3705;0.3957;1" dur="3.9714s" repeatCount="indefinite"/>new cluster found</text></g>
</svg>

```yaml
apiVersion: argoproj.io/v1alpha1
kind: ApplicationSet
metadata:
  name: my-app-all-clusters
spec:
  generators:
    - clusters: {}   # one Application per registered cluster
  template:
    metadata:
      name: '{{name}}-my-app'
    spec:
      project: default
      source:
        repoURL: https://github.com/org/my-app-deploy.git
        targetRevision: main
        path: overlays/{{name}}
      destination:
        server: '{{server}}'
        namespace: my-app
```

**Answer:**

- **App of Apps** — an `Application` whose own Git path contains the
  manifests for *other* `Application` resources, not a workload
  directly. This is the original pattern for managing many
  applications from one root: one `git push` to the parent repo can
  add, remove, or reconfigure an entire set of child applications.
- **ApplicationSets** generate `Application` resources from a
  **template** plus a **generator** — the more modern, more flexible
  evolution of the same idea:
    - **List generator** — a fixed, hand-written list of parameter
      sets (e.g. one entry per environment).
    - **Cluster generator** — one `Application` per cluster ArgoCD
      already knows about, automatically, as shown above — adding a
      new cluster to ArgoCD is enough to deploy this app to it, no
      `ApplicationSet` edit needed.
    - **Git generator** — one `Application` per directory (or per file
      matching a glob) found in a Git repo — the mechanism behind
      "add a new overlay directory to add a new environment," named in
      [GitOps Fundamentals §4](gitops-fundamentals.md#4-how-do-you-promote-a-change-from-dev-to-staging-to-production-with-gitops).
    - **Matrix generator** — combines two other generators (e.g.
      clusters × Git directories) for "every app, on every cluster."
    - **Pull Request generator** — one `Application` per *open* PR
      against a repo, the mechanism behind automatic per-PR preview
      environments.
- **Things that changed in 3.x:** `spec.applyNestedSelectors` is now
  ignored (nested selectors always apply, so remove any you do not
  want), an `ApplicationSet`'s `status.resources` list is capped (5,000
  by default, `applicationsetcontroller.status.max.resources.count`),
  and the `ApplicationSet` CRD is too large for client-side apply, so
  upgrade it with Server-Side Apply (§7).
- **Interview point**: "the same app needs to deploy identically
  across 40 clusters — how?" — expects an `ApplicationSet` with a
  cluster generator, not 40 hand-written `Application` manifests.

## 5. Projects: Multi-Tenancy and RBAC

```yaml
apiVersion: argoproj.io/v1alpha1
kind: AppProject
metadata:
  name: team-payments
  namespace: argocd
spec:
  sourceRepos:
    - https://github.com/org/payments-*
  destinations:
    - server: https://kubernetes.default.svc
      namespace: payments-*
  clusterResourceWhitelist: []   # no cluster-scoped resources allowed
```

**Answer:**

- By default every `Application` lives in the `default` `AppProject`,
  which places no real restriction on what it can do. A real
  multi-team ArgoCD installation creates one **`AppProject`** per
  team, restricting:
    - **`sourceRepos`** — which Git repos this project's applications
      are even allowed to point at.
    - **`destinations`** — which clusters/namespaces this project's
      applications are allowed to deploy into.
    - **`clusterResourceWhitelist`** — whether cluster-scoped
      resources (a `ClusterRole`, a `CustomResourceDefinition`) can be
      managed at all, separate from namespaced ones — the real control
      stopping one team's `Application` from quietly granting itself
      cluster-admin-adjacent permissions.
- RBAC on top of this (ArgoCD's own `argocd-rbac-cm` policy, usually
  tied to the SSO groups Dex provides, §1) controls which **users**
  can create/sync/delete `Application`s inside a given project — the
  combination of project restrictions (what an app *can* do) and RBAC
  (who can *act* on it) is ArgoCD's actual multi-tenancy model.
- **RBAC changes in 3.x worth knowing:**
    - A fine-grained `update` or `delete` permission on an `Application`
      no longer covers its sub-resources. Grant `update/*` or `delete/*`
      explicitly (or set `server.rbac.disableApplicationFineGrainedRBACInheritance`
      to `false` in `argocd-cm` to restore the 2.x behavior).
    - Viewing pod logs is always checked against RBAC now, so users need
      `logs, get` (the old `server.rbac.log.enforce.enable` flag is gone).
      The built-in `role:readonly` and `role:admin` defaults are
      unaffected.
    - Impersonation (3.5) covers all API operations, not only sync, so the
      impersonated account needs the matching Kubernetes permissions.
    - Signature checking moved from GnuPG to **Source Integrity** (3.5):
      `spec.signatureKeys` and `argocd proj add-signature-key` are
      deprecated.

## 6. Keeping Images Current and Getting Notified

**Answer:**

- **ArgoCD Image Updater** watches configured container registries
  for new tags matching a policy (semver constraint, a `latest`-style
  tag, or a digest), and writes the new tag back — either as a direct
  Git commit to the deploy repo, or as an ArgoCD-internal parameter
  override — closing the loop from "new image built" to "deployed"
  without a human editing `values.yaml` by hand.
- **Notifications** (the `argocd-notifications` controller) fire on
  `Application` state changes — defining a trigger (`on-sync-failed`,
  `on-deployed`) plus a template and a destination (Slack, a generic
  webhook, email) — the standard way a team actually finds out a sync
  failed without someone having to keep the UI open.
- **CLI vs. UI vs. declarative**: `argocd app create`/`argocd app
  sync` from the CLI, clicking through the UI, and committing an
  `Application` YAML directly (as shown throughout this page) are
  three ways to reach the same API — in a real GitOps-mature setup,
  even the `Application` resources themselves are usually managed
  declaratively (an "app of `Application`s"), so the CLI/UI stay
  read-mostly, used for day-to-day visibility and manual sync
  triggers rather than as the primary way applications get defined.

## 7. What a Sync Is and What Happens During One

<svg viewBox="0 0 900 360" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Live view of one Argo CD sync from trigger to history: the manifests are rendered and compared, a dry run validates them, PreSync hooks run, resources apply wave by wave, PostSync hooks run, and a failure runs SyncFail hooks" style="width:100%;max-width:900px;height:auto;display:block;margin:0 auto;font-family:sans-serif">
<path d="M110 100 L120 100" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M220 100 L230 100" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M330 100 L340 100" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M440 100 L450 100" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M550 100 L560 100" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M660 100 L670 100" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M770 100 L780 100" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M500 140 L475 230" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M610 140 L475 230" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M720 140 L475 230" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<rect x="10" y="60" width="100" height="80" rx="8" fill="#f0f0f0" stroke="#999"/>
<text x="60" y="95.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Trigger</text>
<text x="60" y="112.5" text-anchor="middle" font-size="11" fill="#1a1a1a">manual or auto-sync</text>
<rect x="120" y="60" width="100" height="80" rx="8" fill="#e8f0fe" stroke="#4a6fa5"/>
<text x="170" y="95.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Render</text>
<text x="170" y="112.5" text-anchor="middle" font-size="11" fill="#1a1a1a">repo-server</text>
<rect x="230" y="60" width="100" height="80" rx="8" fill="#e8f0fe" stroke="#4a6fa5"/>
<text x="280" y="95.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Compare</text>
<text x="280" y="112.5" text-anchor="middle" font-size="11" fill="#1a1a1a">Git vs live</text>
<rect x="340" y="60" width="100" height="80" rx="8" fill="#e8f0fe" stroke="#4a6fa5"/>
<text x="390" y="95.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Dry run</text>
<text x="390" y="112.5" text-anchor="middle" font-size="11" fill="#1a1a1a">validate first</text>
<rect x="450" y="60" width="100" height="80" rx="8" fill="#f3e8fa" stroke="#8e44ad"/>
<text x="500" y="95.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">PreSync</text>
<text x="500" y="112.5" text-anchor="middle" font-size="11" fill="#1a1a1a">hooks</text>
<rect x="560" y="60" width="100" height="80" rx="8" fill="#e6f4ea" stroke="#3f8f5a"/>
<text x="610" y="95.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Sync</text>
<text x="610" y="112.5" text-anchor="middle" font-size="11" fill="#1a1a1a">waves, in order</text>
<rect x="670" y="60" width="100" height="80" rx="8" fill="#fff4e0" stroke="#b9822f"/>
<text x="720" y="95.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">PostSync</text>
<text x="720" y="112.5" text-anchor="middle" font-size="11" fill="#1a1a1a">hooks</text>
<rect x="780" y="60" width="100" height="80" rx="8" fill="#d6f1e1" stroke="#3f8f5a"/>
<text x="830" y="95.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">History</text>
<text x="830" y="112.5" text-anchor="middle" font-size="11" fill="#1a1a1a">record result</text>
<rect x="380" y="230" width="190" height="70" rx="8" fill="#fdecea" stroke="#d9534f"/>
<text x="475" y="260.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">SyncFail hooks</text>
<text x="475" y="277.5" text-anchor="middle" font-size="11" fill="#1a1a1a">run only if a phase fails</text>
<rect x="7" y="57" width="106" height="86" rx="10" fill="none" stroke="#f5a623" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.0121;0.0182;0.0909;0.097;1" dur="33s" repeatCount="indefinite"/></rect>
<rect x="117" y="57" width="106" height="86" rx="10" fill="none" stroke="#f5a623" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.1238;0.1299;0.1511;0.1571;1" dur="33s" repeatCount="indefinite"/></rect>
<rect x="227" y="57" width="106" height="86" rx="10" fill="none" stroke="#f5a623" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.2147;0.2208;0.242;0.2481;1" dur="33s" repeatCount="indefinite"/></rect>
<rect x="337" y="57" width="106" height="86" rx="10" fill="none" stroke="#f5a623" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.3056;0.3117;0.3329;0.339;1" dur="33s" repeatCount="indefinite"/></rect>
<rect x="447" y="57" width="106" height="86" rx="10" fill="none" stroke="#f5a623" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.3965;0.4026;0.4238;0.4299;1" dur="33s" repeatCount="indefinite"/></rect>
<rect x="557" y="57" width="106" height="86" rx="10" fill="none" stroke="#f5a623" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.4874;0.4935;0.5147;0.5208;1" dur="33s" repeatCount="indefinite"/></rect>
<rect x="667" y="57" width="106" height="86" rx="10" fill="none" stroke="#f5a623" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.5784;0.5844;0.6056;0.6117;1" dur="33s" repeatCount="indefinite"/></rect>
<rect x="777" y="57" width="106" height="86" rx="10" fill="none" stroke="#f5a623" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.6693;0.6753;0.6965;0.7026;1" dur="33s" repeatCount="indefinite"/></rect>
<rect x="377" y="227" width="196" height="76" rx="10" fill="none" stroke="#f5a623" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.8139;0.82;0.8412;0.8472;1" dur="33s" repeatCount="indefinite"/></rect>
<text x="450" y="330" text-anchor="middle" font-size="12" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.0182;0.0242;0.103;0.1091;1" dur="33s" repeatCount="indefinite"/>1. Trigger: someone clicks Sync, or auto-sync fires because the app is OutOfSync</text>
<text x="450" y="330" text-anchor="middle" font-size="12" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.1091;0.1152;0.1939;0.2;1" dur="33s" repeatCount="indefinite"/>2. The repo-server renders the desired manifests from Git (Helm, Kustomize or plain YAML)</text>
<text x="450" y="330" text-anchor="middle" font-size="12" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.2;0.2061;0.2848;0.2909;1" dur="33s" repeatCount="indefinite"/>3. The controller compares desired with live state and decides what to apply, prune or skip</text>
<text x="450" y="330" text-anchor="middle" font-size="12" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.2909;0.297;0.3758;0.3818;1" dur="33s" repeatCount="indefinite"/>4. A dry run checks the changes against the Kubernetes API before anything is applied</text>
<text x="450" y="330" text-anchor="middle" font-size="12" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.3818;0.3879;0.4667;0.4727;1" dur="33s" repeatCount="indefinite"/>5. PreSync hooks run first, such as a database migration Job. If one fails, the sync stops here</text>
<text x="450" y="330" text-anchor="middle" font-size="12" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.4727;0.4788;0.5576;0.5636;1" dur="33s" repeatCount="indefinite"/>6. Sync phase: resources apply wave by wave (by wave, then kind, then name), waiting for Healthy between waves</text>
<text x="450" y="330" text-anchor="middle" font-size="12" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.5636;0.5697;0.6485;0.6545;1" dur="33s" repeatCount="indefinite"/>7. PostSync hooks run after everything is Healthy: smoke tests, notifications</text>
<text x="450" y="330" text-anchor="middle" font-size="12" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.6545;0.6606;0.7394;0.7455;1" dur="33s" repeatCount="indefinite"/>8. The result is recorded in the app's history and the operation ends as Succeeded</text>
<text x="450" y="330" text-anchor="middle" font-size="12" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.7606;0.7667;0.9109;0.9169;1" dur="33s" repeatCount="indefinite"/>If any phase fails, the sync is marked Failed and SyncFail hooks run. Argo CD does nothing further if a SyncFail hook fails too</text>
<g opacity="0"><animateMotion dur="33s" repeatCount="indefinite" calcMode="linear" keyPoints="0;0;1;1" keyTimes="0;0.1061;0.1299;1" path="M60 100 L170 100"/><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.1061;0.1106;0.1253;0.1299;1" dur="33s" repeatCount="indefinite"/><circle r="7" fill="#2e9b5f" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="33s" repeatCount="indefinite" calcMode="linear" keyPoints="0;0;1;1" keyTimes="0;0.197;0.2208;1" path="M170 100 L280 100"/><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.197;0.2015;0.2162;0.2208;1" dur="33s" repeatCount="indefinite"/><circle r="7" fill="#2e9b5f" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="33s" repeatCount="indefinite" calcMode="linear" keyPoints="0;0;1;1" keyTimes="0;0.2879;0.3117;1" path="M280 100 L390 100"/><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.2879;0.2924;0.3071;0.3117;1" dur="33s" repeatCount="indefinite"/><circle r="7" fill="#2e9b5f" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="33s" repeatCount="indefinite" calcMode="linear" keyPoints="0;0;1;1" keyTimes="0;0.3788;0.4026;1" path="M390 100 L500 100"/><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.3788;0.3833;0.3981;0.4026;1" dur="33s" repeatCount="indefinite"/><circle r="7" fill="#2e9b5f" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="33s" repeatCount="indefinite" calcMode="linear" keyPoints="0;0;1;1" keyTimes="0;0.4697;0.4935;1" path="M500 100 L610 100"/><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.4697;0.4742;0.489;0.4935;1" dur="33s" repeatCount="indefinite"/><circle r="7" fill="#2e9b5f" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="33s" repeatCount="indefinite" calcMode="linear" keyPoints="0;0;1;1" keyTimes="0;0.5606;0.5844;1" path="M610 100 L720 100"/><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.5606;0.5652;0.5799;0.5844;1" dur="33s" repeatCount="indefinite"/><circle r="7" fill="#2e9b5f" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="33s" repeatCount="indefinite" calcMode="linear" keyPoints="0;0;1;1" keyTimes="0;0.6515;0.6753;1" path="M720 100 L830 100"/><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.6515;0.6561;0.6708;0.6753;1" dur="33s" repeatCount="indefinite"/><circle r="7" fill="#2e9b5f" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="33s" repeatCount="indefinite" calcMode="linear" keyPoints="0;0;1;1" keyTimes="0;0.7606;0.82;1" path="M610 100 L610 135 L475 230 L475 265"/><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.7606;0.7652;0.8154;0.82;1" dur="33s" repeatCount="indefinite"/><circle r="7" fill="#d9534f" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke">wave 2 fails</text></g>
</svg>

**Answer:**

- **Desired state vs live state:** Argo CD keeps comparing the manifests
  rendered from Git (desired) with what is running in the cluster (live).
  A difference makes the app **OutOfSync**.
- **A sync is the operation that applies the desired state to the
  cluster.** Detecting a difference and fixing it are two separate steps.
  Argo CD always does the first. The second happens only when someone (or
  auto-sync) starts a sync.
- **What one sync does, in order:**
    1. **Trigger:** a manual sync (UI, CLI, API) or auto-sync.
    2. **Render:** the repo-server produces the target manifests for the
       chosen revision.
    3. **Compare:** the controller works out what to create, change, prune,
       or leave alone.
    4. **Dry run:** the changes are validated against the Kubernetes API
       first. A resource type whose CRD does not exist yet can be exempted
       with `SkipDryRunOnMissingResource=true`.
    5. **Hooks and waves:** `PreSync` hooks, then the `Sync` phase (hooks and
       resources, wave by wave), then `PostSync` hooks (§3 covers the YAML).
    6. **Prune:** resources no longer in Git are deleted if pruning is on.
    7. **Record:** the result goes into the application's history.
- **The phases:**

| Phase | When it runs |
|---|---|
| `PreSync` | Before the manifests are applied. If a `PreSync` hook fails, the whole sync stops and is marked failed |
| `Sync` | After all `PreSync` hooks succeeded, together with the manifests |
| `PostSync` | After the `Sync` phase succeeded and all resources are Healthy |
| `SyncFail` | Only when the sync fails. If a `SyncFail` hook itself fails, Argo CD only marks the operation failed |
| `PreDelete` / `PostDelete` | Not part of a normal sync. They run when the Application is being deleted (§11) |
| `Skip` | A manifest marked `Skip` is not applied at all |

- **The order inside a sync** is decided by, in this precedence: **phase**,
  then **wave** (lower first; the default wave is `0`, and negative waves
  run before everything else), then **kind** (namespaces first, then other
  Kubernetes resources, then custom resources), then **name**.
- **Between waves** Argo CD waits for the applied resources to be Healthy,
  and adds a short pause (2 seconds by default, `ARGOCD_SYNC_WAVE_DELAY`)
  so controllers can react before health is checked. A resource that never
  becomes Healthy blocks later waves.
- **Pruning runs in reverse wave order:** resources in higher waves are
  deleted first. `PruneLast=true` moves pruning to a final step after
  everything else is Healthy.
- **Hook cleanup** is set with `argocd.argoproj.io/hook-delete-policy`:
  `HookSucceeded`, `HookFailed`, or `BeforeHookCreation` (the default when
  nothing is set). Do not put `ttlSecondsAfterFinished` on a hook Job,
  because Argo CD needs the Job to read its result.
- **Hooks run on every sync,** and Argo CD only checks the hook resource
  itself (a Job succeeds when it exits with code 0). Hooks do **not** run in
  a selective sync (§11).
- **A sync can fail and still change things.** Resources applied in earlier
  waves stay applied. Argo CD does not roll the cluster back by itself.
  That is a good reason to keep each wave small and idempotent.

## 8. Refresh vs. Sync: How Argo CD Notices Changes

<svg viewBox="0 0 900 440" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Live view of Argo CD refresh versus sync: timers, webhooks and cluster changes trigger a refresh that re-reads and compares, which only updates the status, while a sync is a separate operation that applies changes to the cluster" style="width:100%;max-width:900px;height:auto;display:block;margin:0 auto;font-family:sans-serif">
<circle cx="119.92" cy="421" r="6" fill="#2f6fdd" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="184.72" cy="421" r="6" fill="#17a2b8" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="261.84" cy="421" r="6" fill="#2e9b5f" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="375.92" cy="421" r="6" fill="#e08a1e" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="446.88" cy="421" r="6" fill="#7a7a7a" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="604.08" cy="421" r="6" fill="#d9534f" stroke="#ffffff" stroke-width="1.5"/>
<path d="M200 72 L330 170" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M200 182 L330 195" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M200 292 L330 225" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M540 160 L640 90" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M540 195 L640 195" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M540 365 L640 365" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M435 250 L435 330" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M105 72 L435 170" fill="none" stroke="#2f6fdd" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M105 182 L435 195" fill="none" stroke="#17a2b8" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M105 292 L435 225" fill="none" stroke="#2e9b5f" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M540 150 L760 85" fill="none" stroke="#e08a1e" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M760 110 L540 175" fill="none" stroke="#8e44ad" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M540 200 L760 195" fill="none" stroke="#7a7a7a" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M435 250 L435 330" fill="none" stroke="#d9534f" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M540 365 L760 365" fill="none" stroke="#d9534f" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<rect x="10" y="40" width="190" height="64" rx="8" fill="#f0f0f0" stroke="#999"/>
<text x="105" y="67.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Timer</text>
<text x="105" y="84.5" text-anchor="middle" font-size="11" fill="#1a1a1a">every 120s + up to 60s jitter</text>
<rect x="10" y="150" width="190" height="64" rx="8" fill="#f0f0f0" stroke="#999"/>
<text x="105" y="177.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Git webhook</text>
<text x="105" y="194.5" text-anchor="middle" font-size="11" fill="#1a1a1a">on push, if configured</text>
<rect x="10" y="260" width="190" height="64" rx="8" fill="#f0f0f0" stroke="#999"/>
<text x="105" y="287.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Cluster change</text>
<text x="105" y="304.5" text-anchor="middle" font-size="11" fill="#1a1a1a">a watched resource changed</text>
<rect x="330" y="140" width="210" height="110" rx="8" fill="#e6f4ea" stroke="#3f8f5a"/>
<text x="435" y="182" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">application-controller</text>
<text x="435" y="199" text-anchor="middle" font-size="11" fill="#1a1a1a">REFRESH: get the latest</text>
<text x="435" y="216" text-anchor="middle" font-size="11" fill="#1a1a1a">desired state and compare</text>
<rect x="640" y="40" width="240" height="80" rx="8" fill="#e8f0fe" stroke="#4a6fa5"/>
<text x="760" y="67" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">repo-server</text>
<text x="760" y="84" text-anchor="middle" font-size="11" fill="#1a1a1a">renders manifests, caches them</text>
<text x="760" y="101" text-anchor="middle" font-size="11" fill="#1a1a1a">hard refresh bypasses the cache</text>
<rect x="640" y="160" width="240" height="70" rx="8" fill="#fff4e0" stroke="#b9822f"/>
<text x="760" y="190.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Application status</text>
<text x="760" y="207.5" text-anchor="middle" font-size="11" fill="#1a1a1a">Synced or OutOfSync, + health</text>
<rect x="330" y="330" width="210" height="70" rx="8" fill="#fdecea" stroke="#d9534f"/>
<text x="435" y="360.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">SYNC operation</text>
<text x="435" y="377.5" text-anchor="middle" font-size="11" fill="#1a1a1a">apply, prune, run hooks</text>
<rect x="640" y="330" width="240" height="70" rx="8" fill="#ffffff" stroke="#555"/>
<text x="760" y="360.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Kubernetes cluster</text>
<text x="760" y="377.5" text-anchor="middle" font-size="11" fill="#1a1a1a">live state changes here</text>
<text x="129.92" y="425" text-anchor="start" font-size="11" fill="#1a1a1a">timer</text>
<text x="194.72" y="425" text-anchor="start" font-size="11" fill="#1a1a1a">webhook</text>
<text x="271.84" y="425" text-anchor="start" font-size="11" fill="#1a1a1a">cluster event</text>
<text x="385.92" y="425" text-anchor="start" font-size="11" fill="#1a1a1a">render</text>
<text x="456.88" y="425" text-anchor="start" font-size="11" fill="#1a1a1a">refresh: status only</text>
<text x="614.08" y="425" text-anchor="start" font-size="11" fill="#1a1a1a">sync: changes the cluster</text>
<text x="450" y="405" text-anchor="middle" font-size="12" font-weight="bold" fill="#555">A refresh never changes the cluster. Only a sync does.</text>
<rect x="327" y="137" width="216" height="116" rx="10" fill="none" stroke="#2f6fdd" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.5366;0.5697;0.669;0.7021;1" dur="6.0424s" repeatCount="indefinite"/></rect>
<rect x="637" y="37" width="246" height="86" rx="10" fill="none" stroke="#e08a1e" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.0841;0.1986;0.5421;0.6566;1" dur="1.747s" repeatCount="indefinite"/></rect>
<rect x="637" y="157" width="246" height="76" rx="10" fill="none" stroke="#7a7a7a" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0;1;1;0;0" keyTimes="0;0.4447;0.5558;0.8889;1;1;1;1;1;1" dur="1.8003s" repeatCount="indefinite"/></rect>
<rect x="327" y="327" width="216" height="76" rx="10" fill="none" stroke="#d9534f" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0;1;1;0;0" keyTimes="0;0.8414;0.8897;0.9517;1;1;1;1;1;1" dur="4.1429s" repeatCount="indefinite"/></rect>
<rect x="637" y="327" width="246" height="76" rx="10" fill="none" stroke="#d9534f" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0;1;1;0;0" keyTimes="0;0.7778;0.8889;0.8889;1;1;1;1;1;1" dur="1.8s" repeatCount="indefinite"/></rect>
<g opacity="0"><animateMotion dur="6.0424s" begin="-0s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.5697;1" path="M105 72 L435 170"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0414;0.5283;0.5697;1" dur="6.0424s" begin="-0s" repeatCount="indefinite"/><circle r="7" fill="#2f6fdd" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0165;0.5532;0.5697;1" dur="6.0424s" repeatCount="indefinite"/>poll Git</text></g>
<g opacity="0"><animateMotion dur="6.3026s" begin="-1s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.524;1" path="M105 182 L435 195"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0397;0.4843;0.524;1" dur="6.3026s" begin="-1s" repeatCount="indefinite"/><circle r="7" fill="#17a2b8" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-1s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0159;0.5081;0.524;1" dur="6.3026s" repeatCount="indefinite"/>push event: refresh now</text></g>
<g opacity="0"><animateMotion dur="5.7673s" begin="-0.5s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.5839;1" path="M105 292 L435 225"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0433;0.5405;0.5839;1" dur="5.7673s" begin="-0.5s" repeatCount="indefinite"/><circle r="7" fill="#2e9b5f" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0.5s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0173;0.5665;0.5839;1" dur="5.7673s" repeatCount="indefinite"/>live state changed</text></g>
<g opacity="0"><animateMotion dur="3.494s" begin="-0.2s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.6566;1" path="M540 150 L760 85"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0525;0.604;0.6566;1" dur="3.494s" begin="-0.2s" repeatCount="indefinite"/><circle r="7" fill="#e08a1e" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0.2s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0286;0.6279;0.6566;1" dur="3.494s" repeatCount="indefinite"/>render this commit</text></g>
<g opacity="0"><animateMotion dur="3.494s" begin="-1.947s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.6566;1" path="M540 150 L760 85"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0525;0.604;0.6566;1" dur="3.494s" begin="-1.947s" repeatCount="indefinite"/><circle r="7" fill="#e08a1e" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="3.494s" begin="-0.9s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.6566;1" path="M760 110 L540 175"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0525;0.604;0.6566;1" dur="3.494s" begin="-0.9s" repeatCount="indefinite"/><circle r="7" fill="#8e44ad" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0.9s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0286;0.6279;0.6566;1" dur="3.494s" repeatCount="indefinite"/>manifests</text></g>
<g opacity="0"><animateMotion dur="3.494s" begin="-2.647s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.6566;1" path="M760 110 L540 175"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0525;0.604;0.6566;1" dur="3.494s" begin="-2.647s" repeatCount="indefinite"/><circle r="7" fill="#8e44ad" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="3.6006s" begin="-1.2s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.6112;1" path="M540 200 L760 195"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0489;0.5623;0.6112;1" dur="3.6006s" begin="-1.2s" repeatCount="indefinite"/><circle r="7" fill="#7a7a7a" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-1.2s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0278;0.5834;0.6112;1" dur="3.6006s" repeatCount="indefinite"/>update status only</text></g>
<g opacity="0"><animateMotion dur="3.6006s" begin="-3.0003s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.6112;1" path="M540 200 L760 195"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0489;0.5623;0.6112;1" dur="3.6006s" begin="-3.0003s" repeatCount="indefinite"/><circle r="7" fill="#7a7a7a" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="4.1429s" begin="-1.6s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.2759;1" path="M435 250 L435 330"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0221;0.2538;0.2759;1" dur="4.1429s" begin="-1.6s" repeatCount="indefinite"/><circle r="7" fill="#d9534f" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-1.6s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0241;0.2517;0.2759;1" dur="4.1429s" repeatCount="indefinite"/>you click Sync, or auto-sync</text></g>
<g opacity="0"><animateMotion dur="3.6s" begin="-2.4s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.6111;1" path="M540 365 L760 365"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0489;0.5622;0.6111;1" dur="3.6s" begin="-2.4s" repeatCount="indefinite"/><circle r="7" fill="#d9534f" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-2.4s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0278;0.5833;0.6111;1" dur="3.6s" repeatCount="indefinite"/>kubectl apply, delete, hooks</text></g>
<g opacity="0"><animateMotion dur="3.6s" begin="-4.2s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.6111;1" path="M540 365 L760 365"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0489;0.5622;0.6111;1" dur="3.6s" begin="-4.2s" repeatCount="indefinite"/><circle r="7" fill="#d9534f" stroke="#ffffff" stroke-width="2"/></g>
</svg>

**Answer:**

- **Refresh** means "re-read the desired state, compare it with live, and
  update the status". It never changes the cluster.
- **Sync** means "make live match desired". Only a sync changes the
  cluster.
- **What triggers a refresh:**
    - **A timer:** the default reconciliation interval is 120 seconds plus
      up to 60 seconds of random jitter, so a new commit is noticed within
      about 3 minutes (`timeout.reconciliation` and
      `timeout.reconciliation.jitter` in `argocd-cm`; set `0` to disable the
      timer). Restart the controller after changing it.
    - **A Git webhook:** a push event makes Argo CD refresh at once instead
      of waiting. Optional jitter settings spread out many refreshes after
      one push to a busy monorepo.
    - **A cluster change:** by default an Application is refreshed when a
      resource that belongs to it changes. Changes that touch only noisy
      fields can be ignored with `resource.customizations.ignoreResourceUpdates`.
- **Normal refresh vs hard refresh:** a normal refresh may use cached
  manifests (the cache key includes the Git commit). A **hard refresh** also
  clears the cached target manifests, so the repo-server renders again from
  scratch. Use it when a Helm dependency, a remote base, or a plugin changed
  without a new commit. CLI: `argocd app get my-app --refresh` or
  `--hard-refresh`.
- **Monorepo tip:** the `argocd.argoproj.io/manifest-generate-paths`
  annotation limits which changed paths make an Application re-render, so a
  push to another folder does not trigger every app.
- **Rule of thumb:** "my change is not showing up" is a refresh problem
  (wait, use a webhook, or hard-refresh). "It shows up as OutOfSync but is
  not applied" is a sync problem (manual sync, or enable auto-sync).

## 9. Auto-Sync in Detail: When It Fires, Retries, and Self-Heal

**Answer:**

- **Turn it on** with `spec.syncPolicy.automated` (or
  `argocd app set my-app --sync-policy automated`). The fields:
    - **`prune`**: delete resources removed from Git. Off by default, as a
      safety measure.
    - **`selfHeal`**: re-sync when live state drifts from Git, for example
      after a manual `kubectl edit`. Off by default.
    - **`allowEmpty`**: allow an app that renders to zero resources (needed
      with pruning, otherwise an empty render is treated as a mistake).
    - **`enabled: false`** switches auto-sync off while keeping the other
      settings.
- **When it fires:** only when the app is **OutOfSync**. A Synced app, or one
  in an error state, does not attempt it.
- **One attempt per commit and parameters:** auto-sync tries once for each
  unique combination of Git commit and app parameters. If the last successful
  sync used the same commit and parameters, it does not run again, **unless
  `selfHeal` is on**.
- **Self-heal timing:** after drift, Argo CD waits for the self-heal timeout
  (5 seconds by default, the controller flag `--self-heal-timeout-seconds`)
  before re-applying, so it does not fight a deployment that is rolling out.
- **A failed sync is not retried automatically on the same commit.** Add
  `syncPolicy.retry` to retry:

```yaml
syncPolicy:
  automated: { prune: true, selfHeal: true }
  retry:
    limit: 5                 # -1 means retry forever
    backoff:
      duration: 5s           # wait before the first retry
      factor: 2              # multiply the wait after each failure
      maxDuration: 3m        # never wait longer than this
    refresh: true            # on a retry, use the latest revision, not the original one
```

- **Auto-sync and rollback do not mix:** a rollback is refused while
  auto-sync is enabled (§11).
- **ApplicationSet-generated apps:** editing `syncPolicy.automated` on the
  generated Application does not stick. Set it in the ApplicationSet template.
- **Prune with care.** A mistake in Git (a deleted folder, a wrong path) can
  make auto-prune delete real resources. Use `Prune=confirm` or
  `Prune=false` on critical objects (§10), and a project sync window for
  freezes (§13).

## 10. Sync Options: The Full Reference

**Answer:** Sync options change *how* resources are applied. Set them
for the whole app in `spec.syncPolicy.syncOptions`, or per resource with
the annotation `argocd.argoproj.io/sync-options`. A resource annotation wins
over the app setting.

```yaml
spec:
  syncPolicy:
    syncOptions:
      - CreateNamespace=true
      - ServerSideApply=true
      - PruneLast=true
```

```yaml
metadata:
  annotations:
    argocd.argoproj.io/sync-options: Prune=false,Delete=false   # comma separated
```

| Option | What it does | Notes |
|---|---|---|
| `CreateNamespace=true` | Creates the destination namespace if missing | Without it, the sync fails when the namespace does not exist. Labels and annotations for the new namespace: `managedNamespaceMetadata` |
| `Prune=false` | Never prune this resource | Per resource. The app can still show OutOfSync while it waits to be pruned |
| `Prune=confirm` / `Delete=confirm` | Pause until a person approves the deletion | Approve in the UI or CLI, or with the annotation `argocd.argoproj.io/deletion-approved` (an ISO timestamp) on the Application |
| `PruneLast=true` | Prune after all waves are done and Healthy | Also works per resource |
| `PrunePropagationPolicy=` | `foreground` (default), `background`, or `orphan` | How Kubernetes deletes the children of a pruned object |
| `Delete=false` | Keep this resource when the Application is deleted | For things like PersistentVolumeClaims |
| `Validate=false` | Skip `kubectl` schema validation | For unusual types such as `RawExtension` |
| `SkipDryRunOnMissingResource=true` | Skip the dry run when the resource's CRD is not installed yet | Fixes "CRD and its resources in one sync" |
| `ApplyOutOfSyncOnly=true` | Apply only resources that are OutOfSync | Faster on big apps. Hooks still run and the sync is recorded in history |
| `ServerSideApply=true` | Use server-side apply | For huge objects (the 262,144-byte annotation limit), shared field ownership. Can be turned off per resource with `ServerSideApply=false` |
| `Replace=true` | Use `kubectl replace` (or create) instead of apply | **Destructive:** may recreate resources. Takes precedence over server-side apply |
| `Force=true` | Delete and recreate the resource | Use with `Replace=true`. **Destructive.** Ignored on its own with server-side apply |
| `RespectIgnoreDifferences=true` | Also honor `ignoreDifferences` while applying | Only works for resources that already exist |
| `FailOnSharedResource=true` | Fail if another Application already manages this resource | Catches two apps fighting over one object |
| `ClientSideApplyMigration=false` | Turn off the automatic migration of field ownership to server-side apply | Default is on |

- **Per-resource compare option:** `argocd.argoproj.io/compare-options:
  IgnoreExtraneous` leaves a resource out of the app's sync status (useful
  for objects generated by tools). It affects sync status only: a Degraded
  resource still makes the app Degraded. Pair it with `Prune=false`.
- **`Replace` and `Force` are last resorts,** for objects that cannot be
  patched (such as immutable fields). Prefer fixing the manifest.
- **`ApplyOutOfSyncOnly` is not selective sync** (§11): it still runs hooks
  and records history.

## 11. All the Other Operations: Diff, Rollback, Terminate, Delete and More

**Answer:** An Application supports a handful of operations. Sync is only one.

| Operation | CLI | What it does |
|---|---|---|
| **Sync** | `argocd app sync my-app` | Applies desired state. Useful flags: `--prune`, `--dry-run`, `--preview-changes` (show the diff and wait for confirmation), `--resource GROUP:KIND:NAME`, `--revision`, `--local` (sync local manifests), `--force`, `--replace`, `--server-side`, `--apply-out-of-sync-only`, `--async`, `--timeout` |
| **Refresh / hard refresh** | `argocd app get my-app --refresh` / `--hard-refresh` | Re-read and re-compare. No change to the cluster (§8) |
| **Diff** | `argocd app diff my-app` | Shows live vs target. `--local` compares your working copy, `--revision` a specific commit. Exit code `1` when a diff is found, `0` when none, `2` on error, which makes it usable in CI. Secrets are excluded from the output |
| **History** | `argocd app history my-app` | Lists past deployments with their History IDs |
| **Rollback** | `argocd app rollback my-app [ID]` | Re-deploys a previous history entry. With no ID it goes back one version |
| **Terminate** | `argocd app terminate-op my-app` | Stops the running operation |
| **Wait** | `argocd app wait my-app --health --sync` | Blocks until the app reaches the given state (for scripts) |
| **Selective sync** | `argocd app sync my-app --resource ...` or the UI | Syncs only chosen resources |
| **Delete** | `argocd app delete my-app` | Removes the Application, and optionally its resources |
| **Get / set** | `argocd app get`, `argocd app set` | Read or change an Application's settings |

- **Rollback, precisely:**
    - It re-applies an *earlier sync's* revision. It does not reset Git, so
      the next refresh shows the app as OutOfSync from Git's point of view.
      The real fix is a `git revert` and a normal sync.
    - **It is refused while auto-sync is enabled.** You disable auto-sync
      first, which is another reason GitOps teams prefer reverting in Git.
    - A rollback is only possible to a sync that was **recorded in history**.
      Selective syncs are not recorded.
    - RBAC: by default rollback uses the `sync` permission. Set
      `server.rbac.rollback.enforce.enable` to `"true"` to require a separate
      `rollback` permission.
- **Selective sync, precisely:** sync a subset of resources (for example
  just one Deployment). Hooks do **not** run, and the sync is **not**
  recorded in history, so it cannot be rolled back. Use it for emergencies,
  not as a routine.
- **Dry run and preview:** `--dry-run` previews the apply without touching
  the cluster. `--preview-changes` shows the difference and waits for a
  yes.
- **Terminate:** stops the *operation* (the running sync). It does not undo
  what was already applied, and work that already started (a running hook
  Job) is not stopped.
- **Delete, precisely:** deleting an Application can leave its resources
  running, or delete them too.
    - **Cascading delete** removes the Application and everything it
      manages. It works through the finalizer
      `resources-finalizer.argocd.argoproj.io` on the Application.
      `argocd app delete my-app --cascade` adds the finalizer for you, and
      `--propagation-policy foreground|background` chooses how.
    - **Foreground** (the default) waits for the managed resources to be
      deleted before the Application disappears. **Background** removes the
      Application immediately and deletes resources afterwards (finalizer
      `resources-finalizer.argocd.argoproj.io/background`).
    - **Non-cascading (orphan)** removes only the Application and leaves the
      resources running (`--cascade=false`, or remove the finalizer).
    - Exempt single resources from cascading deletion with the sync option
      `Delete=false`.
    - **Delete hooks:** `PreDelete` hooks run before the app's resources are
      deleted, and `PostDelete` hooks after (the docs list `PostDelete` from
      v2.10). A failing delete hook blocks the deletion with a
      `DeletionError` condition until fixed.
    - **Safety:** an app-of-apps parent deleted with cascade can remove all
      its children and their resources. Protect critical apps with
      `Prune=false`/`Delete=false` and project RBAC.
- **Operation states** (what the *operation* is doing, separate from sync and
  health): Running, Succeeded, Failed, Error, and Terminating. `argocd app
  get my-app --show-operation` shows the last one.

## 12. Sync Status, Health Status and Why an App Is OutOfSync

<svg viewBox="0 0 900 400" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Live view of Argo CD's two independent status values: sync status says whether live matches Git, health status says whether the resources work, giving four combinations" style="width:100%;max-width:900px;height:auto;display:block;margin:0 auto;font-family:sans-serif">
<rect x="130" y="75" width="310" height="120" rx="8" fill="#d6f1e1" stroke="#3f8f5a"/>
<text x="285" y="130.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Synced + Healthy</text>
<text x="285" y="147.5" text-anchor="middle" font-size="11" fill="#1a1a1a">the goal: applied and working</text>
<rect x="480" y="75" width="310" height="120" rx="8" fill="#fdecea" stroke="#d9534f"/>
<text x="635" y="122" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Synced + Degraded</text>
<text x="635" y="139" text-anchor="middle" font-size="11" fill="#1a1a1a">applied exactly as written,</text>
<text x="635" y="156" text-anchor="middle" font-size="11" fill="#1a1a1a">but the app is crashing</text>
<rect x="130" y="225" width="310" height="120" rx="8" fill="#fff4e0" stroke="#b9822f"/>
<text x="285" y="272" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">OutOfSync + Healthy</text>
<text x="285" y="289" text-anchor="middle" font-size="11" fill="#1a1a1a">a new commit not applied yet,</text>
<text x="285" y="306" text-anchor="middle" font-size="11" fill="#1a1a1a">or someone edited the cluster</text>
<rect x="480" y="225" width="310" height="120" rx="8" fill="#fbd6d3" stroke="#d9534f"/>
<text x="635" y="272" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">OutOfSync + Degraded</text>
<text x="635" y="289" text-anchor="middle" font-size="11" fill="#1a1a1a">drift or a bad change,</text>
<text x="635" y="306" text-anchor="middle" font-size="11" fill="#1a1a1a">and it is also unhealthy</text>
<text x="450" y="24" text-anchor="middle" font-size="14" font-weight="bold" fill="#1a1a1a">Sync status and health status answer different questions</text>
<text x="285" y="62" text-anchor="middle" font-size="14" font-weight="bold" fill="#2e7d4f">Healthy</text>
<text x="655" y="62" text-anchor="middle" font-size="14" font-weight="bold" fill="#a02622">Degraded</text>
<text x="60" y="150" text-anchor="middle" font-size="14" font-weight="bold" fill="#2e7d4f">Synced</text>
<text x="60" y="175" text-anchor="middle" font-size="11" fill="#555">live matches Git</text>
<text x="60" y="290" text-anchor="middle" font-size="14" font-weight="bold" fill="#a8610d">OutOfSync</text>
<text x="60" y="315" text-anchor="middle" font-size="11" fill="#555">live differs from Git</text>
<rect x="127" y="72" width="316" height="126" rx="10" fill="none" stroke="#f5a623" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.0152;0.0253;0.2172;0.2273;1" dur="19.8s" repeatCount="indefinite"/></rect>
<rect x="477" y="72" width="316" height="126" rx="10" fill="none" stroke="#f5a623" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.4394;0.4495;0.6414;0.6515;1" dur="19.8s" repeatCount="indefinite"/></rect>
<rect x="127" y="222" width="316" height="126" rx="10" fill="none" stroke="#f5a623" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.2273;0.2374;0.4293;0.4394;1" dur="19.8s" repeatCount="indefinite"/></rect>
<rect x="477" y="222" width="316" height="126" rx="10" fill="none" stroke="#f5a623" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.6515;0.6616;0.8535;0.8636;1" dur="19.8s" repeatCount="indefinite"/></rect>
<text x="450" y="380" text-anchor="middle" font-size="12" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.0253;0.0354;0.2172;0.2273;1" dur="19.8s" repeatCount="indefinite"/>Normal steady state. Nothing to do</text>
<text x="450" y="380" text-anchor="middle" font-size="12" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.2374;0.2475;0.4293;0.4394;1" dur="19.8s" repeatCount="indefinite"/>Waiting for a sync (manual) or about to auto-sync. Or drift: selfHeal reverts it, otherwise review it</text>
<text x="450" y="380" text-anchor="middle" font-size="12" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.4495;0.4596;0.6414;0.6515;1" dur="19.8s" repeatCount="indefinite"/>A sync cannot fix this. Roll the code back or fix the image: Git matches but the app fails</text>
<text x="450" y="380" text-anchor="middle" font-size="12" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.6616;0.6717;0.8535;0.8636;1" dur="19.8s" repeatCount="indefinite"/>Often the moment after a bad change was applied. Check events, logs, and the last good revision</text>
</svg>

**Answer:** Two independent statuses describe an Application.

- **Sync status** compares Git with live:
    - **Synced:** live state matches the desired state.
    - **OutOfSync:** they differ.
    - **Unknown:** Argo CD could not make the comparison (for example, it
      could not render or reach the cluster).
- **Health status** says whether the resources *work*:
    - **Healthy**, **Progressing** (still rolling out), **Degraded** (failing),
      **Suspended** (paused, such as a suspended CronJob), **Missing**,
      **Unknown**.
- **Health of the whole app is the worst of its children,** with this order
  from best to worst: Healthy, Suspended, Progressing, Missing, Degraded,
  Unknown. One Degraded resource makes the app Degraded.
- **Built-in health checks** exist for the common kinds: a Deployment, a
  StatefulSet and a DaemonSet are Healthy when the rollout has completed; a
  Service of type LoadBalancer when it has an address; a PersistentVolumeClaim
  when Bound; a Pod by its phase and restart behavior (CrashLoopBackOff is
  Degraded); a Job when it completes.
- **Custom health checks** for CRDs are Lua scripts in `argocd-cm`
  (`resource.customizations.health.<group>_<kind>`) that return a status and
  message. Without one, many custom resources are simply treated as Healthy
  or Progressing.
- **Exclude a noisy child from app health** with the annotation
  `argocd.argoproj.io/ignore-healthcheck: "true"`.
- **Why is the app OutOfSync right after a sync?** Something changes the live
  object after Argo CD applies it:
    - A mutating admission webhook or controller adds fields.
    - An HPA changes `spec.replicas`, or reorders `spec.metrics`.
    - Helm templates with random values (`randAlphaNum`) differ on every
      render.
    - Defaults the API server fills in that are absent from Git.
- **Fix it by telling Argo CD what to ignore:**

```yaml
spec:
  ignoreDifferences:
    - group: apps
      kind: Deployment
      jsonPointers: [/spec/replicas]                  # the HPA owns this field
    - group: admissionregistration.k8s.io
      kind: MutatingWebhookConfiguration
      jqPathExpressions: ['.webhooks[]?.clientConfig.caBundle']
    - group: apps
      kind: Deployment
      managedFieldsManagers: [kube-controller-manager]
  syncPolicy:
    syncOptions: [RespectIgnoreDifferences=true]      # also honor it while applying
```

- **System-wide**, use `resource.customizations.ignoreDifferences.<group>_<Kind>`
  in `argocd-cm`. A per-resource annotation `argocd.argoproj.io/ignore-differences`
  (JSON pointers only) also works. By default the `status` field of resources is
  ignored when comparing (`resource.compareoptions`).

## 13. Sync Windows: When Syncing Is Allowed or Blocked

**Answer:** A sync window is a recurring time slot, defined on an
`AppProject`, that **allows** or **denies** syncs for the applications,
namespaces or clusters it selects.

```yaml
spec:                              # on the AppProject
  syncWindows:
    - kind: deny
      schedule: "0 14 * * 5"       # cron: Fridays at 14:00
      duration: 66h                # until Monday 08:00
      applications: ["*"]
      manualSync: false
    - kind: allow
      schedule: "0 2 * * *"
      duration: 3h
      namespaces: ["batch-*"]
      timeZone: "Europe/Amsterdam"
```

- **The rules:**
    - No window matches the app: syncs are allowed at any time.
    - A matching **allow** window exists: syncs are allowed *only* while an
      allow window is active.
    - A matching **deny** window is active: syncs are blocked. **Deny wins**
      over allow.
- **It blocks automated syncs *and* manual syncs.** Set `manualSync: true` on
  a window to let a person sync manually during it (for an emergency fix).
  CLI: `argocd proj windows enable-manual-sync PROJECT ID`.
- **`syncOverrun`** lets a sync that started before a window closes finish
  instead of being cut off.
- **Selectors:** by application name, destination namespace, or cluster,
  with wildcards. Several selectors on one window are OR-ed by default.
- **Manage them** with `argocd proj windows add|list|update|delete`. The UI
  and `argocd app get` show "Sync Denied" while a deny window is active.
- **Typical uses:** change freezes, business-hours-only deploys, and keeping
  heavy syncs out of peak traffic.

## 14. Upgrading from 2.x to 3.x: What to Check

**Answer:** Read the official upgrade guide for every minor version
between yours and the target. These are the changes most likely to
affect a running installation.

| Area | What changed | What to do |
|---|---|---|
| **Resource tracking** (3.0) | Default is annotation-based, not label-based | Sync applications after upgrading so annotations are written. Set `application.resourceTrackingMethod: label` to keep the old method |
| **RBAC** (3.0) | `update`/`delete` no longer cover sub-resources. Logs always need `logs, get`. Dex subject changed | Review `argocd-rbac-cm`; add `update/*`, `delete/*`, `logs, get` where needed |
| **Resource exclusions** (3.0) | A default `resource.exclusions` now ships (Endpoints, EndpointSlice, Lease, review kinds, some Kyverno and Cilium kinds) | Override or remove it if you need to manage those kinds |
| **Status ignoring** (3.0) | `ignoreResourceStatusField` default changed from `crd` to `all`. Resource status updates are ignored by default | Set `ignoreResourceStatusField: crd` in `resource.compareoptions` to keep the old behavior |
| **Repository config** (3.0) | Repositories defined inside `argocd-cm` are no longer supported | Move them to Kubernetes Secrets |
| **Metrics** (3.0) | `argocd_app_sync_status`, `argocd_app_health_status`, `argocd_app_created_time` removed | Use the labels on `argocd_app_info` |
| **ApplicationSet CRD** (3.3) | Too large for client-side apply | Upgrade with Server-Side Apply (`--force-conflicts`), or add `ServerSideApply=true` if Argo CD manages itself |
| **OCI and SSH** (3.5) | Plain-HTTP OCI repos need `--insecure-oci-force-http`. Repositories without credentials now use `argocd-ssh-known-hosts-cm` for SSH host keys | Update repo settings and known hosts |
| **Telemetry** (3.6) | The repo-server OTLP header variable was renamed (`ARGOCD_REPO_SERVER_OTLP_HEADERS`) | Update the environment variable |

- **Upgrade one minor version at a time,** reading each guide, and test in
  a non-production instance first.
- **After 3.0 there are no new 2.x minor releases,** and patches continue
  only for the most recent minor versions, so staying on 2.x means no
  further fixes.
- **Back up** the `Application` and `AppProject` resources and
  `argocd-cm` before upgrading. With GitOps, most of them already live in
  Git.
- **Helm and Kustomize are bumped between releases** (Helm 4 arrived in
  3.5). Re-render a few important applications and compare before
  trusting the new version.
- I could not confirm the newest release number from the docs. Check the
  releases page for it.

## 15. Interview Questions You're Likely to Get Asked

**Architecture**

- "Which ArgoCD component actually talks to the Kubernetes API to
  apply changes?" — expects `argocd-application-controller`, not
  `repo-server` (which only renders manifests),
  [§1](#1-architecture-whats-actually-running-in-the-cluster).
- "What does `prune: true` actually do that a plain automated sync
  doesn't?" — expects deleting resources removed from Git, not just
  applying additions/changes,
  [§2](#2-the-application-resource).

**Depth**

- "How do you guarantee a database migration runs before the new app
  version is deployed, in ArgoCD?" — expects a `PreSync` hook,
  [§3](#3-sync-waves-and-hooks-controlling-apply-order).
- "How would you deploy the same application to 40 clusters without
  writing 40 manifests?" — expects an `ApplicationSet` with a cluster
  generator, [§4](#4-app-of-apps-and-applicationsets).

**Sync and operations**

- "What is a sync, and what exactly happens during one?" — expects render,
  compare, dry run, PreSync hooks, waves, PostSync, history,
  [§7](#7-what-a-sync-is-and-what-happens-during-one).
- "Refresh vs sync vs hard refresh?" — expects refresh only re-reads and
  compares, sync changes the cluster, hard refresh clears the manifest cache,
  [§8](#8-refresh-vs-sync-how-argo-cd-notices-changes).
- "Auto-sync is on and a sync failed. Why does it not try again?" — expects
  one attempt per commit and parameters, use `syncPolicy.retry` with backoff,
  [§9](#9-auto-sync-in-detail-when-it-fires-retries-and-self-heal).
- "When would you use `Replace`, `Force`, `ServerSideApply` or
  `ApplyOutOfSyncOnly`?" — expects the reference table and the destructive
  warnings, [§10](#10-sync-options-the-full-reference).
- "Why can't you roll back with auto-sync on, and what do you do instead?" —
  expects auto-sync would re-apply Git, so revert in Git,
  [§11](#11-all-the-other-operations-diff-rollback-terminate-delete-and-more).
- "What is the difference between a cascading and a non-cascading delete?" —
  expects the finalizer, foreground vs background, orphaning,
  [§11](#11-all-the-other-operations-diff-rollback-terminate-delete-and-more).
- "An app is Synced but Degraded. What does that tell you?" — expects Git
  matches, the workload is failing, a sync will not fix it,
  [§12](#12-sync-status-health-status-and-why-an-app-is-outofsync).
- "Why is an app OutOfSync immediately after syncing, and how do you fix it?" —
  expects mutating webhooks or controllers changing fields, then
  `ignoreDifferences` with `RespectIgnoreDifferences`,
  [§12](#12-sync-status-health-status-and-why-an-app-is-outofsync).
- "How would you freeze deployments on Fridays?" — expects an `AppProject`
  deny sync window, with `manualSync` for emergencies,
  [§13](#13-sync-windows-when-syncing-is-allowed-or-blocked).

**Operations and upgrades**

- "How does ArgoCD know which cluster objects belong to an
  `Application`?" — expects resource tracking, annotation-based by
  default since 3.0, [§2](#2-the-application-resource).
- "What would you check before upgrading from ArgoCD 2.x to 3.x?" —
  expects tracking, RBAC for sub-resources and logs, default resource
  exclusions, and moving repositories to Secrets,
  [§14](#14-upgrading-from-2x-to-3x-what-to-check).
- "Why might users suddenly lose access to pod logs after an upgrade?" —
  expects logs RBAC now always enforced, add `logs, get`,
  [§5](#5-projects-multi-tenancy-and-rbac).

**Design**

- "How do you stop one team's ArgoCD `Application` from deploying into
  another team's namespace?" — expects an `AppProject` restricting
  `destinations`, not relying on convention,
  [§5](#5-projects-multi-tenancy-and-rbac).

---

## Code Samples

No dedicated code samples for this page — the YAML throughout is
complete and intended to be adapted directly; see
[EKS Fundamentals](../../cloud/aws/containers-and-serverless/container-orchestration-ecs-eks.md#eks-fundamentals)
for the underlying Kubernetes reconciliation mechanics ArgoCD itself
builds on.
