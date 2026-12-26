# Module 9: Storage

**Level:** Intermediate · **Cost:** Two 50 GB volumes fit beside two 50 GB boot volumes in Always Free. File Storage and high-performance volumes are paid · **MyLearn module covered:** 9

Previous: [Module 8: Deployments and load balancing](08-deployments-and-load-balancing.md) · [Course home](README.md) · Next: [Module 10: Administration and scaling](10-administration-and-scaling.md)

## What you will be able to do

- Choose between Block Volume, File Storage, Lustre and Object Storage
- Provision, expand, snapshot and clone persistent volumes
- Set performance level and file system type
- Share a file system between pods

## 9.1 Which storage?

| | Block Volume | File Storage (FSS) | Managed Lustre | Object Storage |
|---|---|---|---|---|
| Access | One node (`ReadWriteOnce`) | Many nodes (`ReadWriteMany`) | Many nodes | HTTP API, not a normal volume |
| CSI provisioner | `blockvolume.csi.oraclecloud.com` | `fss.csi.oraclecloud.com` | `lustre.csi.oraclecloud.com` | Use an SDK with workload identity |
| Best for | Databases | Shared content, legacy apps | AI and HPC training data | Backups, media, data lakes |
| Minimum size | **50 GB** | Grows with use | Large | None |
| Location | One availability domain | One availability domain | One availability domain | Regional |
| Virtual nodes | No | Yes | No | Yes, by SDK |

A block volume lives in **one availability domain**. The pod can run only on nodes in that domain. The default class uses `WaitForFirstConsumer`, so the volume is created where the pod is scheduled.

```bash
source ~/oke-course/env.sh
kubectl get storageclass
kubectl get csidriver
kubectl create namespace storage
```

`oci-bv` is the class to use. The older `oci` class used the retired FlexVolume plugin.

## 9.2 Lab 9A: Block volume PVC

```yaml
# bv.yaml
apiVersion: v1
kind: PersistentVolumeClaim
metadata: {name: data, namespace: storage}
spec:
  storageClassName: oci-bv
  accessModes: [ReadWriteOnce]
  resources:
    requests: {storage: 50Gi}
---
apiVersion: apps/v1
kind: Deployment
metadata: {name: writer, namespace: storage}
spec:
  replicas: 1
  strategy: {type: Recreate}
  selector:
    matchLabels: {app: writer}
  template:
    metadata:
      labels: {app: writer}
    spec:
      containers:
        - name: writer
          image: docker.io/library/busybox:1.37
          command: ["sh", "-c", "while true; do date >> /data/log.txt; sleep 5; done"]
          volumeMounts: [{name: data, mountPath: /data}]
      volumes:
        - name: data
          persistentVolumeClaim: {claimName: data}
```

```bash
kubectl apply -f bv.yaml
kubectl -n storage get pvc,pv,pod -o wide -w
kubectl -n storage exec deploy/writer -- df -h /data
# Prove that data survives the pod
kubectl -n storage delete pod -l app=writer
kubectl -n storage wait pod -l app=writer --for=condition=Ready --timeout=180s
kubectl -n storage exec deploy/writer -- head -2 /data/log.txt
```

`strategy: Recreate` matters. A rolling update would start the second pod before the first releases the volume, and it could wait forever on another node.

**Now fix the shop from Lab 8A.** In `shop.yaml`, delete the `volumes` line with `emptyDir` from the MySQL StatefulSet and add this at the same level as `template`. StatefulSet claim templates cannot be added in place, so delete the StatefulSet and apply again. New volumes contain a `lost+found` directory, so mount a subdirectory with `subPath: mysql`.

```yaml
# fragment
volumeClaimTemplates:
  - metadata: {name: data}
    spec:
      storageClassName: oci-bv
      accessModes: [ReadWriteOnce]
      resources:
        requests: {storage: 50Gi}
```

## 9.3 Lab 9B: Expand a volume

Growing is online. Shrinking is impossible.

```bash
kubectl -n storage patch pvc data -p '{"spec":{"resources":{"requests":{"storage":"60Gi"}}}}'
kubectl -n storage get pvc data -w
kubectl -n storage exec deploy/writer -- df -h /data      # can take a few minutes
```

This needs `allowVolumeExpansion: true` in the storage class, which `oci-bv` has. Take a backup first in production.

## 9.4 Lab 9C: Performance, file system and retention

```yaml
# sc-fast.yaml
apiVersion: storage.k8s.io/v1
kind: StorageClass
metadata: {name: oci-bv-fast-xfs}
provisioner: blockvolume.csi.oraclecloud.com
parameters:
  vpusPerGB: "20"
  attachment-type: "paravirtualized"
  csi.storage.k8s.io/fstype: xfs
reclaimPolicy: Retain
volumeBindingMode: WaitForFirstConsumer
allowVolumeExpansion: true
```

| Setting | Options |
|---|---|
| `vpusPerGB` | `"0"` Lower Cost, `"10"` Balanced (default), `"20"` Higher Performance, `"30"` to `"120"` Ultra High Performance |
| `csi.storage.k8s.io/fstype` | `ext4` (default), `ext3`, `xfs` |
| `attachment-type` | `paravirtualized` or `iscsi` |
| `kms-key-id` | Your own Vault key ([Module 14](14-security-images-encryption.md)) |
| `reclaimPolicy` | `Delete` (default) removes the volume with the PVC. `Retain` keeps it |

Performance also depends on volume size and on the node's shape. Ultra High Performance needs a shape that supports multipath, and extra setup described in the docs. Measure it yourself with `fio`:

```bash
kubectl -n storage run fio --image=docker.io/library/alpine:3.22 --restart=Never -- sleep 3600
kubectl -n storage exec fio -- sh -c "apk add -q fio && fio --name=t --size=256m --rw=randread --bs=4k --iodepth=32 --direct=1 --ioengine=libaio --runtime=20 --time_based --filename=/tmp/t"
kubectl -n storage delete pod fio
```

That example tests the boot volume. Mount a PVC and point `--filename` at it to compare storage classes.

> With `Retain`, deleting the PVC leaves a `Released` PV and a volume you still pay for. Delete it with `oci bv volume delete`.

## 9.5 Lab 9D: Snapshots, restore and clone

Snapshots become OCI block volume backups.

```bash
B=https://raw.githubusercontent.com/kubernetes-csi/external-snapshotter/master/client/config/crd
for f in volumesnapshotclasses volumesnapshotcontents volumesnapshots; do
  kubectl apply -f $B/snapshot.storage.k8s.io_$f.yaml
done
```

```yaml
# snapshot.yaml
apiVersion: snapshot.storage.k8s.io/v1
kind: VolumeSnapshotClass
metadata: {name: oci-bv-snap}
driver: blockvolume.csi.oraclecloud.com
parameters: {backupType: full}
deletionPolicy: Delete
---
apiVersion: snapshot.storage.k8s.io/v1
kind: VolumeSnapshot
metadata: {name: data-snap, namespace: storage}
spec:
  volumeSnapshotClassName: oci-bv-snap
  source: {persistentVolumeClaimName: data}
```

```yaml
# restore.yaml
apiVersion: v1
kind: PersistentVolumeClaim
metadata: {name: data-restored, namespace: storage}
spec:
  storageClassName: oci-bv
  accessModes: [ReadWriteOnce]
  dataSource:
    apiGroup: snapshot.storage.k8s.io
    kind: VolumeSnapshot
    name: data-snap
  resources:
    requests: {storage: 60Gi}
```

```bash
kubectl apply -f snapshot.yaml
kubectl -n storage get volumesnapshot -w         # wait for READYTOUSE true
kubectl apply -f restore.yaml                    # stays Pending until a pod uses it
```

To **clone** without a snapshot, use `dataSource: {kind: PersistentVolumeClaim, name: data}`.

A snapshot is crash-consistent. For databases, also use the database's own backup tool, and copy backups to another region.

## 9.6 Lab 9E: File Storage, new file system

FSS uses a **mount target**, which is an NFS endpoint in your subnet.

**1. Policy** for the cluster to create file systems:

```text
Allow any-user to manage file-family in compartment oke-course where request.principal.type = 'cluster'
Allow any-user to use virtual-network-family in compartment oke-course where request.principal.type = 'cluster'
```

Tighten this in production by adding `request.principal.id = '<cluster-ocid>'`.

**2. Security rules** between worker nodes and the mount target subnet:

| Direction at the mount target | Ports |
|---|---|
| Ingress from workers | TCP 111, 2048-2050 and UDP 111, 2048 |
| In-transit encryption | TCP 2051 |

Workers need matching egress. The simplest lab setup puts the mount target in the worker subnet, and adds rules to `sl-workers` that allow these ports from and to `10.0.1.0/24`.

**3. Storage class and PVC:**

```bash
AD_SHORT=$(kubectl get nodes -o jsonpath='{.items[0].metadata.labels.topology\.kubernetes\.io/zone}')
cat > fss.yaml <<YAML
apiVersion: storage.k8s.io/v1
kind: StorageClass
metadata: {name: fss-dyn}
provisioner: fss.csi.oraclecloud.com
parameters:
  availabilityDomain: $AD_SHORT
  mountTargetSubnetOcid: $WRK_SUBNET
  compartmentOcid: $COMPARTMENT_ID
  encryptInTransit: "false"
---
apiVersion: v1
kind: PersistentVolumeClaim
metadata: {name: shared, namespace: storage}
spec:
  storageClassName: fss-dyn
  accessModes: [ReadWriteMany]
  resources:
    requests: {storage: 50Gi}
---
apiVersion: apps/v1
kind: Deployment
metadata: {name: shared-writers, namespace: storage}
spec:
  replicas: 2
  selector:
    matchLabels: {app: shared}
  template:
    metadata:
      labels: {app: shared}
    spec:
      containers:
        - name: w
          image: docker.io/library/busybox:1.37
          command: ["sh", "-c", "while true; do echo \$(hostname) >> /shared/log.txt; sleep 5; done"]
          volumeMounts: [{name: s, mountPath: /shared}]
      volumes:
        - name: s
          persistentVolumeClaim: {claimName: shared}
YAML
kubectl apply -f fss.yaml
kubectl -n storage get pvc shared -w
kubectl -n storage exec deploy/shared-writers -- sh -c 'sort /shared/log.txt | uniq -c'    # both pods write
```

Each storage class with `mountTargetSubnetOcid` creates a new mount target per file system. Mount targets have limits. For many PVCs, create one mount target and use `mountTargetOcid`.

## 9.7 Lab 9F: File Storage, existing file system

Create the file system and export in the Console, then describe it with a static PV:

```yaml
# fss-static.yaml
apiVersion: v1
kind: PersistentVolume
metadata: {name: fss-existing}
spec:
  capacity: {storage: 50Gi}
  accessModes: [ReadWriteMany]
  persistentVolumeReclaimPolicy: Retain
  csi:
    driver: fss.csi.oraclecloud.com
    volumeHandle: "<FILE_SYSTEM_OCID>:<MOUNT_TARGET_IP>:/<export-path>"
---
apiVersion: v1
kind: PersistentVolumeClaim
metadata: {name: fss-existing, namespace: storage}
spec:
  storageClassName: ""
  volumeName: fss-existing
  accessModes: [ReadWriteMany]
  resources:
    requests: {storage: 50Gi}
```

The size is required by Kubernetes, but FSS does not enforce it.

## 9.8 Lustre (reading)

OCI File Storage with Lustre gives very high throughput for AI and HPC. Dynamic provisioning needs Kubernetes 1.32 or later, and nodes need the Lustre client. The minimum size is large, so read the [guide](https://docs.oracle.com/en-us/iaas/Content/ContEng/Tasks/contengcreatingpersistentvolumeclaim_Provisioning_PVCs_on_Lustre.htm) instead of practising on a trial account.

## Common problems

| Symptom | Cause |
|---|---|
| PVC is `Pending` with `waiting for first consumer` | Normal. Create a pod that uses it |
| `volume node affinity conflict` | The volume is in another availability domain from the available nodes |
| `Multi-Attach error` | The old pod still holds the volume. Use `Recreate`, or wait for the failed node to be removed |
| `LimitExceeded` | Block storage service limit or free allowance reached |
| FSS mount times out | NFS ports are blocked between nodes and the mount target |
| FSS PVC pending with `NotAuthorized` | The cluster principal policy is missing |

## Skill check

1. Which storage supports `ReadWriteMany` with file access?
2. You request 10 Gi from `oci-bv`. How big is the volume?
3. Can you shrink a PVC?
4. What does `WaitForFirstConsumer` prevent?
5. Which parameter gives Higher Performance?
6. What happens to a `Retain` volume when its PVC is deleted?

<details>
<summary>Answers</summary>

1. File Storage (and Lustre).
2. 50 GB, the minimum.
3. No.
4. Creating a volume in an availability domain where the pod cannot run.
5. `vpusPerGB: "20"`.
6. It stays, with its data and its cost, until you delete it.

</details>

## Clean up

```bash
kubectl delete namespace storage
kubectl delete sc fss-dyn oci-bv-fast-xfs --ignore-not-found
kubectl get pv
```

## References

- [Setting up storage for clusters](https://docs.oracle.com/en-us/iaas/Content/ContEng/Tasks/contengcreatingpersistentvolumeclaim.htm)
- [PVCs on Block Volume](https://docs.oracle.com/en-us/iaas/Content/ContEng/Tasks/contengcreatingpersistentvolumeclaim_topic-Provisioning_PVCs_on_BV.htm)
- [PVCs on File Storage](https://docs.oracle.com/en-us/iaas/Content/ContEng/Tasks/contengcreatingpersistentvolumeclaim_Provisioning_PVCs_on_FSS.htm)
