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
    [§7](#7-upgrading-from-2x-to-3x-what-to-check).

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

## 7. Upgrading from 2.x to 3.x: What to Check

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

## 8. Interview Questions You're Likely to Get Asked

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

**Operations and upgrades**

- "How does ArgoCD know which cluster objects belong to an
  `Application`?" — expects resource tracking, annotation-based by
  default since 3.0, [§2](#2-the-application-resource).
- "What would you check before upgrading from ArgoCD 2.x to 3.x?" —
  expects tracking, RBAC for sub-resources and logs, default resource
  exclusions, and moving repositories to Secrets,
  [§7](#7-upgrading-from-2x-to-3x-what-to-check).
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
[EKS Fundamentals](../aws/containers-and-serverless/container-orchestration-ecs-eks.md#eks-fundamentals)
for the underlying Kubernetes reconciliation mechanics ArgoCD itself
builds on.
