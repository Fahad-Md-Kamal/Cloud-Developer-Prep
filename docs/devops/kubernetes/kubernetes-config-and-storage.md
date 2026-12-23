---
title: "Kubernetes Configuration & Storage: ConfigMaps, Secrets, Volumes, PV/PVC & CSI"
---

# Kubernetes Configuration & Storage: ConfigMaps, Secrets, Volumes, PV/PVC & CSI

How to give a Pod its settings and its data, and why storage has three
layers (claim, class, volume). Builds on
[Workloads](kubernetes-workloads-and-probes.md). The cloud storage
underneath is explained in
[Block, File & Object Storage](../../cloud/aws/storage/storage-block-file-object-ebs-efs-s3.md).

## 1. "How do I give a Pod its configuration?"

**Answer:** Keep configuration out of the image. Put it in a ConfigMap
(or Secret) and attach it to the Pod.

- **ConfigMap:** non-sensitive settings (URLs, feature flags, config
  files). **Secret:** sensitive values (passwords, tokens). They are used
  the same way.
- **Three ways to consume:** one variable (`env` with `valueFrom`), all
  keys as variables (`envFrom`), or as **files** in a mounted volume.
- **Why not bake it into the image:** one image can then run in every
  environment. See
  [Configuration Through the Environment](../docker/docker-production-images.md#configuration-through-the-environment-not-baked-into-the-image).

```yaml
containers:
  - name: api
    image: registry.example.com/orders:1.4.2
    envFrom:
      - configMapRef: { name: orders-config }       # every key becomes a variable
    env:
      - name: DB_PASSWORD
        valueFrom: { secretKeyRef: { name: orders-db, key: password } }
    volumeMounts:
      - { name: settings, mountPath: /etc/orders, readOnly: true }
volumes:
  - name: settings
    configMap: { name: orders-files }               # keys become files
```

| How consumed | Updates when the ConfigMap changes? |
|---|---|
| Environment variable | **No.** Fixed when the container starts. Restart the Pod to pick up changes |
| Mounted volume | Yes, after a short delay (kubelet sync, up to about a minute). The app must re-read the file |
| Volume with `subPath` | **No.** Subpath mounts never update |

- **Common pattern:** put a hash of the config in the Pod template (Helm
  does this with a checksum annotation) so a config change triggers a
  rolling restart. See [Helm](helm-packaging-kubernetes-apps.md).
- **`immutable: true`** on a ConfigMap or Secret stops accidental edits
  and reduces load on the API server.
- **Size limit:** 1 MiB per object.

## 2. "Is a Kubernetes Secret actually secret?"

**Answer:** Not by itself. It is base64-encoded, which is not
encryption.

- **Anyone who can read the Secret object, or etcd, can decode it.**
  Details and the encryption-at-rest fix are in the
  [EKS Fundamentals warning](../../cloud/aws/containers-and-serverless/container-orchestration-ecs-eks.md#configmaps-secrets).
- **Protect them with layers:** encryption at rest (with a KMS key),
  tight RBAC on `secrets`, and no secrets in Git. See
  [Security](kubernetes-security-rbac-and-policies.md).
- **Keep the real secret outside the cluster:** use a secrets service
  (AWS Secrets Manager) and sync or mount it. Two common tools:
  **External Secrets Operator** (creates a Kubernetes Secret from the
  external one) and the **Secrets Store CSI driver** (mounts it as files,
  without a Secret object). See
  [Encryption, Secrets & Identity Federation](../../cloud/aws/security-and-governance/kms-secrets-and-cognito.md).
- **GitOps teams** encrypt secrets before committing (Sealed Secrets,
  SOPS) or reference an external store. See
  [GitOps Fundamentals](../gitops/gitops-fundamentals.md).

## 3. "What kinds of volumes can a Pod use?"

**Answer:** A volume is a directory mounted into containers. Its
lifetime depends on its type.

| Type | Lifetime | Use for |
|---|---|---|
| **emptyDir** | Lives with the Pod | Scratch space, sharing files between containers in a Pod |
| **configMap / secret / projected** | Mirrors an object | Config files, credentials, tokens |
| **persistentVolumeClaim** | Outlives the Pod | Databases, uploads, anything that must survive |
| **hostPath** | The node's disk | Node agents only. **Avoid:** it exposes the node and ties the Pod to it |
| **Generic ephemeral volume** | Lives with the Pod, but backed by a real storage class | Large scratch space |

- **A container's own filesystem is temporary,** the same as in Docker.
  See [Data Persistence](../docker/docker-production-images.md#data-persistence-volumes-vs-container-lifecycle).

## 4. "What are PersistentVolumes, claims and StorageClasses, and why three objects?"

<svg viewBox="0 0 900 400" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Live view of storage in Kubernetes: scheduling, volume provisioning, binding, attaching and mounting happening together" style="width:100%;max-width:900px;height:auto;display:block;margin:0 auto;font-family:sans-serif">
<circle cx="81.48" cy="306" r="6" fill="#e08a1e" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="238.68" cy="306" r="6" fill="#d9534f" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="395.88" cy="306" r="6" fill="#2e9b5f" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="528.44" cy="306" r="6" fill="#2f6fdd" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="673.32" cy="306" r="6" fill="#8e44ad" stroke="#ffffff" stroke-width="1.5"/>
<path d="M160 102 L330 102" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M90 134 L90 190" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M160 222 L200 222" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M350 222 L390 222" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M550 222 L590 222" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M730 222 L770 222" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M570 102 L700 102" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M450 134 L660 190" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M90 102 L450 102" fill="none" stroke="#e08a1e" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M90 134 L90 222 L275 222 L470 222 L660 222" fill="none" stroke="#d9534f" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M660 245 L825 245" fill="none" stroke="#2e9b5f" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M450 134 L660 210" fill="none" stroke="#2f6fdd" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M570 90 L790 90" fill="none" stroke="#8e44ad" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<rect x="20" y="70" width="140" height="64" rx="8" fill="#fff4e0" stroke="#b9822f"/>
<text x="90" y="97.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Pod</text>
<text x="90" y="114.5" text-anchor="middle" font-size="11" fill="#1a1a1a">uses claim data</text>
<rect x="20" y="190" width="140" height="64" rx="8" fill="#e8f0fe" stroke="#4a6fa5"/>
<text x="90" y="217.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">PVC</text>
<text x="90" y="234.5" text-anchor="middle" font-size="11" fill="#1a1a1a">claim: 10Gi, RWO</text>
<rect x="200" y="190" width="150" height="64" rx="8" fill="#e8f0fe" stroke="#4a6fa5"/>
<text x="275" y="217.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">StorageClass</text>
<text x="275" y="234.5" text-anchor="middle" font-size="11" fill="#1a1a1a">ebs.csi.aws.com</text>
<rect x="390" y="190" width="160" height="64" rx="8" fill="#e6f4ea" stroke="#3f8f5a"/>
<text x="470" y="217.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">CSI controller</text>
<text x="470" y="234.5" text-anchor="middle" font-size="11" fill="#1a1a1a">EBS CSI driver</text>
<rect x="590" y="190" width="140" height="64" rx="8" fill="#fff4e0" stroke="#b9822f"/>
<text x="660" y="217.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">EBS volume</text>
<text x="660" y="234.5" text-anchor="middle" font-size="11" fill="#1a1a1a">created in AZ-a</text>
<rect x="770" y="190" width="110" height="64" rx="8" fill="#e8f0fe" stroke="#4a6fa5"/>
<text x="825" y="217.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">PV</text>
<text x="825" y="234.5" text-anchor="middle" font-size="11" fill="#1a1a1a">bound to PVC</text>
<rect x="330" y="70" width="240" height="64" rx="8" fill="#e6f4ea" stroke="#3f8f5a"/>
<text x="450" y="97.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Node in AZ-a</text>
<text x="450" y="114.5" text-anchor="middle" font-size="11" fill="#1a1a1a">kubelet + CSI node plugin</text>
<rect x="700" y="70" width="180" height="64" rx="8" fill="#fff4e0" stroke="#b9822f"/>
<text x="790" y="97.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Container</text>
<text x="790" y="114.5" text-anchor="middle" font-size="11" fill="#1a1a1a">/data is the volume</text>
<text x="91.48" y="310" text-anchor="start" font-size="11" fill="#1a1a1a">Pod placed on a node</text>
<text x="248.68" y="310" text-anchor="start" font-size="11" fill="#1a1a1a">provision the volume</text>
<text x="405.88" y="310" text-anchor="start" font-size="11" fill="#1a1a1a">bind PV to claim</text>
<text x="538.44" y="310" text-anchor="start" font-size="11" fill="#1a1a1a">attach to instance</text>
<text x="683.32" y="310" text-anchor="start" font-size="11" fill="#1a1a1a">mount into container</text>
<text x="450" y="340" text-anchor="middle" font-size="11" fill="#555">StorageClass uses WaitForFirstConsumer: the volume is created in the same zone as the Pod.</text>
<rect x="327" y="67" width="246" height="70" rx="10" fill="none" stroke="#e08a1e" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.4783;0.5652;0.8261;0.913;1" dur="2.3s" repeatCount="indefinite"/></rect>
<rect x="197" y="187" width="156" height="70" rx="10" fill="none" stroke="#d9534f" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.5092;0.562;0.7203;0.7731;1" dur="3.79s" repeatCount="indefinite"/></rect>
<rect x="387" y="187" width="166" height="70" rx="10" fill="none" stroke="#d9534f" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.0237;0.0765;0.2348;0.2876;1" dur="3.79s" repeatCount="indefinite"/></rect>
<rect x="587" y="187" width="146" height="70" rx="10" fill="none" stroke="#d9534f" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.5251;0.5778;0.7361;0.7889;1" dur="3.79s" repeatCount="indefinite"/></rect>
<rect x="767" y="187" width="116" height="70" rx="10" fill="none" stroke="#2e9b5f" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0;1;1;0;0" keyTimes="0;0.4327;0.5633;0.8694;1;1;1;1;1;1" dur="1.5312s" repeatCount="indefinite"/></rect>
<rect x="697" y="67" width="186" height="70" rx="10" fill="none" stroke="#8e44ad" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0;1;1;0;0" keyTimes="0;0.6875;0.8125;0.875;1;1;1;1;1;1" dur="1.6s" repeatCount="indefinite"/></rect>
<g opacity="0"><animateMotion dur="4.6s" begin="-0s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.7826;1" path="M90 102 L450 102"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0543;0.7283;0.7826;1" dur="4.6s" begin="-0s" repeatCount="indefinite"/><circle r="7" fill="#e08a1e" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0217;0.7609;0.7826;1" dur="4.6s" repeatCount="indefinite"/>scheduled to AZ-a</text></g>
<g opacity="0"><animateMotion dur="4.6s" begin="-2.3s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.7826;1" path="M90 102 L450 102"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0543;0.7283;0.7826;1" dur="4.6s" begin="-2.3s" repeatCount="indefinite"/><circle r="7" fill="#e08a1e" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="7.58s" begin="-0.6s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.8681;1" path="M90 134 L90 222 L275 222 L470 222 L660 222"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.033;0.8351;0.8681;1" dur="7.58s" begin="-0.6s" repeatCount="indefinite"/><circle r="7" fill="#d9534f" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0.6s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0132;0.347;0.3602;1" dur="7.58s" repeatCount="indefinite"/>claim</text><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0.6s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.3602;0.3734;0.6042;0.6174;1" dur="7.58s" repeatCount="indefinite"/>CreateVolume</text><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0.6s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.6174;0.6306;0.8549;0.8681;1" dur="7.58s" repeatCount="indefinite"/>AWS API call</text></g>
<g opacity="0"><animateMotion dur="7.58s" begin="-4.39s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.8681;1" path="M90 134 L90 222 L275 222 L470 222 L660 222"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.033;0.8351;0.8681;1" dur="7.58s" begin="-4.39s" repeatCount="indefinite"/><circle r="7" fill="#d9534f" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="3.0625s" begin="-1.2s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.6735;1" path="M660 245 L825 245"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0539;0.6196;0.6735;1" dur="3.0625s" begin="-1.2s" repeatCount="indefinite"/><circle r="7" fill="#2e9b5f" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-1.2s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0327;0.6408;0.6735;1" dur="3.0625s" repeatCount="indefinite"/>PV created, bound</text></g>
<g opacity="0"><animateMotion dur="3.0625s" begin="-2.7313s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.6735;1" path="M660 245 L825 245"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0539;0.6196;0.6735;1" dur="3.0625s" begin="-2.7313s" repeatCount="indefinite"/><circle r="7" fill="#2e9b5f" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="3.2333s" begin="-0.3s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.6907;1" path="M450 134 L660 210"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0553;0.6355;0.6907;1" dur="3.2333s" begin="-0.3s" repeatCount="indefinite"/><circle r="7" fill="#2f6fdd" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0.3s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0309;0.6598;0.6907;1" dur="3.2333s" repeatCount="indefinite"/>attach volume</text></g>
<g opacity="0"><animateMotion dur="3.2333s" begin="-1.9166s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.6907;1" path="M450 134 L660 210"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0553;0.6355;0.6907;1" dur="3.2333s" begin="-1.9166s" repeatCount="indefinite"/><circle r="7" fill="#2f6fdd" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="3.2s" begin="-0.9s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.6875;1" path="M570 90 L790 90"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.055;0.6325;0.6875;1" dur="3.2s" begin="-0.9s" repeatCount="indefinite"/><circle r="7" fill="#8e44ad" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0.9s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0312;0.6562;0.6875;1" dur="3.2s" repeatCount="indefinite"/>format + mount</text></g>
<g opacity="0"><animateMotion dur="3.2s" begin="-2.5s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.6875;1" path="M570 90 L790 90"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.055;0.6325;0.6875;1" dur="3.2s" begin="-2.5s" repeatCount="indefinite"/><circle r="7" fill="#8e44ad" stroke="#ffffff" stroke-width="2"/></g>
</svg>

**Answer:** They separate *who needs storage* from *who provides it*.

- **PersistentVolumeClaim (PVC):** a developer's request: "I need 10 GiB,
  read-write by one node." It says nothing about disks or clouds.
- **StorageClass:** an administrator's menu entry: which driver to use
  and with what settings (for example "gp3 SSD, encrypted").
- **PersistentVolume (PV):** the real storage object. Usually created
  automatically (**dynamic provisioning**) when a claim names a class.
- **CSI (Container Storage Interface):** the standard plugin interface
  storage drivers implement. On EKS, the **EBS CSI driver** provides EBS
  disks and the **EFS CSI driver** provides shared file systems. Both are
  installed as add-ons.
- **Result:** the same PVC YAML works on any cloud. Only the StorageClass
  differs.

```yaml
apiVersion: storage.k8s.io/v1
kind: StorageClass
metadata: { name: ebs-gp3 }
provisioner: ebs.csi.aws.com
parameters: { type: gp3, encrypted: "true" }
volumeBindingMode: WaitForFirstConsumer     # create the disk only after the Pod is placed
allowVolumeExpansion: true
reclaimPolicy: Delete                       # Retain keeps the disk when the claim is deleted
---
apiVersion: v1
kind: PersistentVolumeClaim
metadata: { name: orders-data, namespace: shop }
spec:
  accessModes: [ReadWriteOnce]
  storageClassName: ebs-gp3
  resources: { requests: { storage: 10Gi } }
```

- **`WaitForFirstConsumer` matters for zones.** An EBS volume lives in
  **one availability zone** and can only attach to instances in that
  zone. Waiting lets the scheduler pick the node first, then the volume
  is created in the same zone. Without it, a disk can be created in a
  zone where the Pod cannot run. See
  [EBS](../../cloud/aws/storage/storage-block-file-object-ebs-efs-s3.md#2-what-is-ebs-why-does-it-exist-and-what-are-its-trade-offs).
- **Access modes:**

| Mode | Meaning | Typical backing |
|---|---|---|
| `ReadWriteOnce` (RWO) | Mounted read-write by one node | EBS |
| `ReadWriteMany` (RWX) | Many nodes read-write at once | EFS |
| `ReadOnlyMany` (ROX) | Many nodes, read-only | EFS, others |
| `ReadWriteOncePod` (RWOP) | Exactly one Pod | CSI drivers that support it |

- **`reclaimPolicy`:** `Delete` removes the disk (and the data) when the
  claim goes. Use `Retain` for data you cannot lose.
- **Resize:** with `allowVolumeExpansion`, edit the claim to a larger size.
  Shrinking is not possible.
- **Snapshots:** `VolumeSnapshot` objects back up a volume through the
  CSI driver. They are a building block for backups, not a full plan. See
  [Disaster Recovery Strategies](../../cloud/aws/operations-and-cost/disaster-recovery-strategies.md).
- **Costs and cleanup:** an unclaimed PV or a StatefulSet's leftover PVCs
  keep billing. Review them.

## 5. "A Pod is stuck because of its volume. What are the usual causes?"

- **PVC stays `Pending`:** no matching StorageClass, a missing CSI driver,
  or `WaitForFirstConsumer` with no Pod using it yet.
- **Pod stuck `ContainerCreating` with a volume event:** the volume is in
  another zone than the node, or still attached to a dead node (EBS
  can take minutes to detach).
- **Multi-Attach error:** an RWO volume is still mounted on another node,
  for example during a rolling update that places the new Pod elsewhere.
  Use `strategy: Recreate`, a StatefulSet, or RWX storage.
- **Out of space:** expand the claim (§4).
- **Permission denied on the mount:** the container user does not own the
  files. Set `fsGroup` in the Pod's `securityContext`. See
  [Security](kubernetes-security-rbac-and-policies.md).

## 6. Interview Questions You're Likely to Get Asked

**Config**

- "How do you change config without rebuilding the image?" — expects a
  ConfigMap, and knowing environment variables need a restart (§1).
- "Is a Kubernetes Secret secure?" — expects base64 is not encryption;
  encryption at rest, RBAC and an external store (§2).

**Storage**

- "PV vs PVC vs StorageClass?" — expects the separation of request,
  menu and real volume (§4).
- "Why does `WaitForFirstConsumer` matter on AWS?" — expects EBS is
  zone-bound (§4).
- "Many Pods on different nodes need the same files. What do you use?"
  — expects RWX storage, such as EFS (§4).
- "What happens to the data when you delete a StatefulSet?" — expects
  the PVCs and disks remain (see
  [Workloads §4](kubernetes-workloads-and-probes.md#4-how-is-a-statefulset-different-from-a-deployment)).

## Code Samples

No dedicated code samples for this page. Useful commands:

```bash
kubectl get pvc,pv -n shop
kubectl describe pvc orders-data -n shop      # events show why it is Pending
kubectl get storageclass
kubectl patch pvc orders-data -n shop -p '{"spec":{"resources":{"requests":{"storage":"20Gi"}}}}'
```
