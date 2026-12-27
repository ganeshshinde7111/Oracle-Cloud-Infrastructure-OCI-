# Module 9: Storage

**Level:** Intermediate · **Cost:** Volumes and file systems are billed by size, performance and time. On the free profile, two 50 GB volumes fit beside two 50 GB boot volumes · **MyLearn module covered:** 9

Previous: [Module 8: Deployments and load balancing](08-deployments-and-load-balancing.md) · [Course home](README.md) · Next: [Module 10: Administration and scaling](10-administration-and-scaling.md)

> **Before you start.** You need: the cluster from Lab 4B. The labs do not need the applications of Module 8.
>
> First load your settings with `source ~/oke-course/env.sh`. Quick check: `kubectl get nodes`. If something is missing, see [Come back after a break](00-setup-accounts-and-cost.md#08-come-back-after-a-break).

## Learning objectives

After this module you can:

- Choose between Block Volume, File Storage, Lustre and Object Storage
- Provision, expand, snapshot and clone persistent volumes
- Set performance level and file system type
- Share a file system between pods

## Time plan

**Total time.** First round: **1 h 35 min** · Second round: **+1 h 15 min** · Labs with extra cost: **+2 h 35 min**

| Part | Time | Round | Session |
|---|---|---|---|
| Start from zero | 10 min | First | 1 |
| 9.1 Which storage? | 20 min | First | 1 |
| 9.2 Lab 9A: Block volume PVC | 30 min | First | 1 |
| 9.3 Lab 9B: Expand a volume | 15 min | First | 1 |
| 9.4 Lab 9C: Performance, file system and retention | 25 min | Second |  |
| Lab 9C, part 2: Ultra High Performance | 1 h 15 min | Extra cost |  |
| 9.5 Lab 9D: Snapshots, restore and clone | 35 min | Second |  |
| 9.6 Lab 9E: File Storage, new file system | 1 h | Extra cost |  |
| 9.7 Lab 9F: File Storage, existing file system | 20 min | Extra cost |  |
| 9.8 Lab 9G: Lustre (reading) | 10 min | Second |  |
| 9.9 Choosing storage: an architect's view | 5 min | Second |  |
| Key points to remember | 5 min | First | 1 |
| Skill check | 10 min | First | 1 |
| Clean up | 5 min | First | 1 |

The times are estimates for a first try. [How to use them](README.md#how-much-time-you-need).

## Start from zero

*Time: about 10 min*

**Before this module:** pod, StatefulSet ([Module 3](03-kubernetes-basics.md)), and block, file and object storage ([Foundation 2](00-2-foundations-cloud-and-oci.md)).

### The problem

In Module 1 you wrote a file in a container, deleted the container, and the file was gone. For a web server this is fine. For a database it is a catastrophe.

### The idea: order, stock, catalogue

The data must live *outside* the pod, on a disk that survives. Kubernetes separates the wish from the real disk, so that developers do not need to know OCI:

| Object | Comparison | Meaning |
|---|---|---|
| **PersistentVolumeClaim (PVC)** | Your order: "I need 50 GB" | Written by the developer |
| **PersistentVolume (PV)** | The product in stock | The real disk, as an object in the cluster |
| **StorageClass** | The catalogue: fast, cheap, encrypted | Written by the platform team |
| **CSI driver** | The worker in the warehouse | The program that creates and connects the disk in OCI |

```mermaid
flowchart LR
  P["Pod"] -->|uses| C["PVC: 'I need 50 GB'"]
  C -->|asks| S["StorageClass"]
  S -->|calls| D["CSI driver"]
  D -->|creates| V["OCI Block Volume"]
  V -->|appears as| PV["PV"]
  PV -->|bound to| C
```

### New words

| Word | Meaning |
|---|---|
| **Mount** | Make a disk visible as a folder, for example `/data` |
| **File system** | The way files are organised on a disk: ext4, XFS |
| **ReadWriteOnce (RWO)** | One *node* can write. Block volumes |
| **ReadWriteMany (RWX)** | Many nodes can write at the same time. File Storage |
| **Dynamic provisioning** | The disk is created when it is ordered |
| **Reclaim policy** | What happens to the disk when the order is deleted: `Delete` or `Retain` |
| **Snapshot, backup** | A copy of the disk at one moment |
| **IOPS, throughput** | How many small operations in a second, and how much data in a second |
| **NFS** | A protocol for shared folders in a network |

**Think before you use storage in Kubernetes:** a managed database service is often safer, because backups, patches and failover are included.

## 9.1 Which storage?

*Time: about 20 min*

| | Block Volume | File Storage (FSS) | Managed Lustre | Object Storage |
|---|---|---|---|---|
| Access | One node (`ReadWriteOnce`) | Many nodes (`ReadWriteMany`) | Many nodes | HTTP API, not a normal volume |
| CSI provisioner | `blockvolume.csi.oraclecloud.com` | `fss.csi.oraclecloud.com` | `lustre.csi.oraclecloud.com` | Use an SDK with workload identity |
| Best for | Databases | Shared content, legacy apps | AI and HPC training data | Backups, media, data lakes |
| Minimum size | **50 GB** | Grows with use | Large | None |
| Location | One availability domain | One availability domain | One availability domain | Regional |
| Virtual nodes | No | Yes | No | Yes, by SDK |

### The objects, and how they work together

| Object | Meaning | Written by |
|---|---|---|
| **StorageClass** | A recipe: which driver, which performance, which key | Platform team |
| **PersistentVolumeClaim (PVC)** | "I need 50 GB of this class" | Application team |
| **PersistentVolume (PV)** | The real disk or file system in Kubernetes | The driver, or an administrator |

*Dynamic* provisioning creates the disk when a claim appears. *Static* provisioning describes a disk that already exists.

**What the Container Storage Interface (CSI) driver does.** The controller part runs in the control plane that Oracle manages. It calls the OCI API to create, attach, expand and snapshot volumes. The node part runs as the DaemonSet `csi-oci-node` on your nodes. It formats and mounts them.

```mermaid
sequenceDiagram
  participant P as PVC and pod
  participant S as Scheduler
  participant C as CSI controller
  participant N as CSI node driver
  P->>S: Pod needs the claim
  S->>C: Node chosen, in AD 2
  C->>C: Create volume in AD 2, attach to node
  C->>N: Volume is attached
  N->>N: Format, mount, start the pod
```

**Access modes**

| Mode | Meaning | Block Volume | File Storage |
|---|---|---|---|
| `ReadWriteOnce` | One **node** | Yes | Yes |
| `ReadWriteOncePod` | One **pod** | Yes | Yes |
| `ReadOnlyMany` | Many nodes read | No | Yes |
| `ReadWriteMany` | Many nodes write | Only raw block, see 9.4 | Yes |

**Life cycle.** A claim is `Pending`, then `Bound`. When you delete it, the reclaim policy decides: `Delete` removes the disk, and `Retain` leaves a `Released` volume. In-tree and FlexVolume drivers from older courses are retired. Volumes made with them must be [migrated to CSI](https://docs.oracle.com/en-us/iaas/Content/ContEng/Tasks/contengcreatingpersistentvolumeclaim_topic-Provisioning_PVCs_on_BV-PV_Migrating-from-FlexVolume.htm).

A block volume lives in **one availability domain**. The pod can run only on nodes in that domain. The default class uses `WaitForFirstConsumer`, so the volume is created where the pod is scheduled.

```bash
source ~/oke-course/env.sh
kubectl get storageclass
kubectl get csidriver
kubectl create namespace storage
```

**What each line does**

- `source ~/oke-course/env.sh`: loads your settings.
- `kubectl get storageclass`: the menu of disk types in this cluster.
- `kubectl get csidriver`: the drivers that create disks and file systems at OCI.
- `kubectl create namespace storage`: the place for these labs.

`oci-bv` is the class to use. The older `oci` class used the retired FlexVolume plugin.

**Picture: why a volume holds a pod in one place**

```mermaid
flowchart LR
  subgraph A1["AD 1"]
    N1["Node 1"] --- V[("Block volume")]
    N2["Node 2"]
  end
  subgraph A2["AD 2"]
    N3["Node 3"]
  end
  P["Database pod"] --> N1
  P -.->|"node 1 fails: possible"| N2
  P -.-x|"not possible, disk is in AD 1"| N3
```

**How to read it**

1. The volume was created in AD 1, and it stays there forever.
2. If node 1 fails, the pod can move to node 2 in the same building.
3. It cannot move to node 3, although this node may be completely free.
4. So have at least two nodes in each AD where databases run, or copy the data at the level of the database.

**Animation: a pod gets a disk**

From the order to the finished disk.

![Animation: A pod gets a disk](images/storage.gif)

<details>
<summary>The steps as text</summary>

1. You order a disk with a PVC: 50 GB please. A pod wants to use it.
2. The StorageClass says which kind of disk. With oci-bv it waits until the pod has a node.
3. Now the availability domain is known. The CSI driver starts its work.
4. The driver creates a real block volume in OCI.
5. Kubernetes writes it down as a PV and connects it to your PVC: Bound.
6. The disk is attached to the node, and the pod starts.

</details>

## 9.2 Lab 9A: Block volume PVC

> **Time:** about 30 min, and 5 min of it is waiting
>
> **What we do:** You give a program a real disk, and prove that the data survives when the pod is deleted.
>
> **Why:** Everything inside a container is lost at a restart. A database cannot live with that.
>
> **How:** You write a request for storage (*PVC*). The driver creates an OCI block volume and connects it to the node.
>
> **You are done when:** After the pod was replaced, the first lines of the old log are still there.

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

**The important lines**

- `kind: PersistentVolumeClaim`: the order form: 50 GB, of the class `oci-bv`.
- `accessModes: [ReadWriteOnce]`: one node at a time may use it.
- `command: ... date >> /data/log.txt`: writes the time to the disk every five seconds, so you can see later if old lines are still there.
- `volumeMounts`, `volumes ... claimName: data`: connects the order to the folder `/data` in the container.

```bash
kubectl apply -f bv.yaml
kubectl -n storage rollout status deploy/writer --timeout=5m
kubectl -n storage get pvc,pv,pod -o wide
kubectl -n storage exec deploy/writer -- df -h /data
# Prove that data survives the pod
kubectl -n storage delete pod -l app=writer
kubectl -n storage wait pod -l app=writer --for=condition=Ready --timeout=180s
kubectl -n storage exec deploy/writer -- head -2 /data/log.txt
```

**What each line does**

- `kubectl apply -f bv.yaml`, `kubectl ... rollout status ...`: creates both and waits. OCI has to make the disk and attach it, which takes a minute or two.
- `kubectl -n storage get pvc,pv,pod -o wide`: the claim is `Bound`, and `pv` is the real disk behind it.
- `kubectl ... exec deploy/writer -- df -h /data`: asks inside the container how big the disk is.
- `kubectl -n storage delete pod -l app=writer`: deletes the pod. The Deployment makes a new one.
- `kubectl -n storage wait pod ... --for=condition=Ready`: waits for the new one.
- `kubectl ... exec deploy/writer -- head -2 /data/log.txt`: the first two lines are **older** than the new pod. So the disk has kept them.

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

### Limits and permissions

- A block volume is 50 GB to 32 TB. A smaller request is rounded up.
- The driver allows **32 volumes per node**. From Kubernetes 1.34 you can change this number with the node label `oci.oraclecloud.com/volume-attachment-limit-override`. This does not change the OCI limit of the shape.
- The cluster creates volumes in its own compartment. If nodes and cluster are in **different** compartments, the cluster needs an extra policy that lets `any-user` `manage volumes` and `manage volume-attachments` where `request.principal.type = 'cluster'`.
- Volumes receive the cluster's *initial block volume tags*, so you can report cost per team.

**Attach a volume that already exists** (static provisioning), for example after a restore:

```yaml
# bv-static.yaml
apiVersion: v1
kind: PersistentVolume
metadata: {name: legacy-data}
spec:
  capacity: {storage: 50Gi}
  accessModes: [ReadWriteOnce]
  persistentVolumeReclaimPolicy: Retain
  storageClassName: oci-bv
  csi:
    driver: blockvolume.csi.oraclecloud.com
    volumeHandle: "<volume-ocid>"
    fsType: ext4
  nodeAffinity:
    required:
      nodeSelectorTerms:
        - matchExpressions:
            - {key: topology.kubernetes.io/zone, operator: In, values: ["<short-ad-name>"]}
```

**The important lines**

- `volumeHandle: "<volume-ocid>"`: the OCID of the disk that already exists.
- `persistentVolumeReclaimPolicy: Retain`: Kubernetes never deletes this disk, even if you delete the claim.
- `nodeAffinity`: the disk is in one availability domain, so the pod must go there too.

The `nodeAffinity` part tells the scheduler in which availability domain the volume is. Then create a claim with `volumeName: legacy-data`.

## 9.3 Lab 9B: Expand a volume

> **Time:** about 15 min, and 5 min of it is waiting
>
> **What we do:** You make a disk bigger while the program runs.
>
> **Why:** A full disk is one of the most common faults in production.
>
> **How:** You change one number in the request. The driver and the node do the rest.
>
> **You are done when:** `df -h` shows about 60 GB.

Growing is online. Shrinking is impossible.

```bash
kubectl -n storage patch pvc data -p '{"spec":{"resources":{"requests":{"storage":"60Gi"}}}}'
kubectl -n storage get pvc data -w                         # Ctrl+C when the size is 60Gi
kubectl -n storage exec deploy/writer -- df -h /data      # can take a few minutes
```

**What each line does**

- `kubectl -n storage patch pvc data -p '...60Gi...'`: changes the size in the order form.
- `kubectl -n storage get pvc data -w`: watch until `CAPACITY` shows the new size.
- `kubectl ... exec deploy/writer -- df -h /data`: checks that the program sees it too.

This needs `allowVolumeExpansion: true` in the storage class, which `oci-bv` has. Take a backup first in production.

**What happens inside:** the driver first makes the OCI volume bigger, then grows the file system on the node. The claim shows the condition `FileSystemResizePending` between these steps. If no pod uses the volume, the second step waits for the next pod.

For a StatefulSet, change every claim, for example `data-mysql-0`. The `volumeClaimTemplates` field itself cannot be changed.

## 9.4 Lab 9C: Performance, file system and retention

> **Time:** about 25 min
>
> **What we do:** You define your own class of disk and measure how fast a disk is.
>
> **Why:** A slow database is often only a slow disk. You should measure, and not guess.
>
> **How:** A StorageClass sets speed and file system. `fio` creates load and prints numbers.
>
> **You are done when:** You can read the IOPS value in the output of `fio`.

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

**The important lines**

- `vpusPerGB: "20"`: the speed. More units for each GB are faster and cost more.
- `csi.storage.k8s.io/fstype: xfs`: the file system on the disk.
- `reclaimPolicy: Retain`: the disk stays when the claim is deleted. Good for important data, but it keeps costing money.
- `volumeBindingMode: WaitForFirstConsumer`: create the disk only when a pod needs it, in the domain of this pod.

| Setting | Options |
|---|---|
| `vpusPerGB` | `"0"` Lower Cost, `"10"` Balanced (default), `"20"` Higher Performance, `"30"` to `"120"` Ultra High Performance |
| `csi.storage.k8s.io/fstype` | `ext4` (default), `ext3`, `xfs` |
| `attachment-type` | `paravirtualized` or `iscsi` |
| `kms-key-id` | Your own Vault key ([Module 14](14-security-images-encryption.md)) |
| `reclaimPolicy` | `Delete` (default) removes the volume with the PVC. `Retain` keeps it |

### Performance levels

| Level | `vpusPerGB` | IOPS per GB | Maximum IOPS per volume | Use |
|---|---|---|---|---|
| Lower Cost | 0 | 2 | 3,000 | Backups, logs, large sequential reads |
| Balanced | 10 | 60 | 25,000 | Default for most applications |
| Higher Performance | 20 | 75 | 50,000 | Databases |
| Ultra High Performance | 30 to 120 | 90 to 225 | 75,000 to 300,000 | Very busy databases |

IOPS grow with size, so a 50 GB Balanced volume gives only 3,000 IOPS. Sometimes a **larger** volume is the cheapest way to more speed. The shape is a second limit: network bandwidth depends on the number of OCPUs.

You cannot change `vpusPerGB` in an existing StorageClass. Create another class. The performance of an existing volume can be changed in the Block Volume service.

### File system types

| Type | Choose when |
|---|---|
| `ext4` | Default. Good for general use and many small files |
| `xfs` | Large files and many parallel writers, for example databases and media |
| `ext3` | Only for old software |

The type is set when the volume is first formatted. To change it, create a new volume and copy the data.

### Attachment types

| Type | Meaning |
|---|---|
| `paravirtualized` | Simple, for virtual machines. Needed for in-transit encryption |
| `iscsi` | Default. More direct, and used for the highest performance |

### Raw block volumes

With `volumeMode: Block`, a pod gets the disk as a device, without a file system. Some databases and clustered file systems want this. A raw volume can be used with `ReadWriteMany` by several nodes, but **your software** must coordinate the writes. It does not work with Ultra High Performance.

Performance also depends on volume size and on the node's shape. Measure it yourself with `fio`:

```bash
kubectl -n storage run fio --image=docker.io/library/alpine:3.22 --restart=Never -- sleep 3600
kubectl -n storage wait --for=condition=Ready pod/fio --timeout=90s
kubectl -n storage exec fio -- sh -c "apk add -q fio && fio --name=t --size=256m --rw=randread --bs=4k --iodepth=32 --direct=1 --ioengine=libaio --runtime=20 --time_based --filename=/tmp/t"
kubectl -n storage delete pod fio
```

**What each line does**

- `kubectl ... exec fio -- sh -c "..."`: runs the next two commands inside this pod.
- `kubectl ... run fio --image=.../alpine ... -- sleep 3600`, `kubectl ... wait ...`: starts an empty test pod and waits for it.
- `apk add -q fio`: installs the measuring program in the pod.
- `fio --rw=randread --bs=4k --iodepth=32 --direct=1 ...`: reads small blocks at random places for 20 seconds. `--direct=1` goes past the memory cache, otherwise you would measure the memory.
- `kubectl -n storage delete pod fio`: removes the test pod.

That example tests the boot volume. Mount a PVC and point `--filename` at it to compare storage classes.

> With `Retain`, deleting the PVC leaves a `Released` PV and a volume you still pay for. Delete it with `oci bv volume delete`.

### Lab 9C, part 2: Ultra High Performance (paid)

> **Time:** about 1 h 15 min, and 20 min of it is waiting

This level needs a *multipath* attachment: several network paths to one volume. You need a suitable shape, the Block Volume Management plugin of the Oracle Cloud Agent, and permission for the nodes.

**1. Check the shape.** Flexible shapes such as E4, E5, E6 and A1 need **16 OCPUs or more**. For others, look for *Yes* in the column *Supports Ultra High Performance* in [Oracle's performance table](https://docs.oracle.com/en-us/iaas/Content/Block/Concepts/blockvolumeperformance.htm).

**2. Let the nodes manage their own plugin:**

```bash
oci iam dynamic-group create -c "$TENANCY_ID" --name oke-uhp-nodes --description "UHP nodes" \
  --matching-rule "ALL {instance.compartment.id = '$COMPARTMENT_ID'}"
oci iam policy create -c "$COMPARTMENT_ID" --name oke-uhp --description "Block Volume Management plugin" --statements \
  '["Allow dynamic-group oke-uhp-nodes to use instances in compartment oke-course","Allow dynamic-group oke-uhp-nodes to use volume-attachments in compartment oke-course"]'
```

**What each line does**

- `oci iam dynamic-group create ...`: makes your nodes a group.
- `oci iam policy create ...`: this group may change its own instance and its disk connections. The plugin needs this.

**3. Create a node pool that turns on the plugin at boot:**

```bash
cat > uhp-init.sh <<'INIT'
#!/bin/bash
curl --fail -H "Authorization: Bearer Oracle" -L0 \
  http://169.254.169.254/opc/v2/instance/metadata/oke_init_script | base64 --decode >/var/run/oke-init.sh
bash /var/run/oke-init.sh
yum install -y python36-oci-cli
ID=$(curl -s -H "Authorization: Bearer Oracle" -L http://169.254.169.254/opc/v2/instance/id)
oci compute instance update --instance-id "$ID" --force --auth instance_principal --agent-config \
  '{"is-agent-disabled": false, "plugins-config": [{"name": "Block Volume Management", "desiredState": "ENABLED"}]}'
INIT
AD=$(oci iam availability-domain list -c "$TENANCY_ID" --query 'data[0].name' --raw-output)
oci ce node-pool create -c "$COMPARTMENT_ID" --cluster-id "$CLUSTER_ID" --name pool-uhp \
  --kubernetes-version "$K8S_VERSION" --node-shape VM.Standard.E5.Flex --node-shape-config '{"ocpus":16,"memoryInGBs":64}' \
  --node-image-id "$(oke_image "$K8S_VERSION" amd64)" --size 1 \
  --placement-configs "[{\"availabilityDomain\":\"$AD\",\"subnetId\":\"$WRK_SUBNET\"}]" \
  --cni-type OCI_VCN_IP_NATIVE --pod-subnet-ids "[\"$POD_SUBNET\"]" --max-pods-per-node 31 \
  --initial-node-labels '[{"key":"uhp","value":"supported"}]' \
  --node-metadata "{\"user_data\":\"$(base64 < uhp-init.sh | tr -d '\n')\"}" \
  --wait-for-state SUCCEEDED --wait-for-state FAILED
```

**What each line does**

- `cat > uhp-init.sh <<'INIT'`: a start script for the nodes. The first part is the normal OKE start. The second part switches on the plugin "Block Volume Management".
- `http://169.254.169.254/...`: an address that exists only inside an OCI machine. There, the machine can ask about itself.
- `AD=$(...)`: the first availability domain.
- `oci ce node-pool create ... "ocpus":16 ... --node-metadata "{\"user_data\":...}"`: a pool with one big machine that runs this script. `base64` packs the script into one line.

**4. Use it.** The node selector keeps the pod on suitable nodes:

```yaml
# uhp.yaml
apiVersion: storage.k8s.io/v1
kind: StorageClass
metadata: {name: oci-uhp}
provisioner: blockvolume.csi.oraclecloud.com
parameters: {vpusPerGB: "30", attachment-type: "iscsi"}
reclaimPolicy: Delete
volumeBindingMode: WaitForFirstConsumer
allowVolumeExpansion: true
---
apiVersion: v1
kind: PersistentVolumeClaim
metadata: {name: uhp, namespace: storage}
spec:
  storageClassName: oci-uhp
  accessModes: [ReadWriteOnce]
  resources:
    requests: {storage: 100Gi}
---
apiVersion: v1
kind: Pod
metadata: {name: uhp-fio, namespace: storage}
spec:
  restartPolicy: Never
  nodeSelector: {uhp: supported}
  containers:
    - name: fio
      image: docker.io/library/alpine:3.22
      command: ["sh", "-c", "apk add -q fio && fio --name=t --size=10g --rw=randread --bs=4k --iodepth=64 --numjobs=4 --direct=1 --ioengine=libaio --runtime=60 --time_based --group_reporting --filename=/data/t"]
      volumeMounts: [{name: d, mountPath: /data}]
  volumes:
    - name: d
      persistentVolumeClaim: {claimName: uhp}
```

**The important lines**

- `vpusPerGB: "30", attachment-type: "iscsi"`: this speed needs the iSCSI connection.
- `storage: 100Gi`: a disk is faster when it is bigger.
- `nodeSelector: {uhp: supported}`: only the new pool can do it.
- `fio ... --numjobs=4 --runtime=60`: four readers at once, for one minute.

```bash
kubectl apply -f uhp.yaml && kubectl -n storage logs -f uhp-fio
```

**What each line does**

- `kubectl apply -f uhp.yaml && kubectl -n storage logs -f uhp-fio`: starts the test and follows its output. If the log is not there yet, wait a moment and run only the second part again.

In the Console, open the instance, then **Attached block volumes**, and check that *Multipath* says *Yes*. Compare the IOPS with a volume of class `oci-bv` and the same size. Then delete the pod, the claim and the node pool `pool-uhp`.

## 9.5 Lab 9D: Snapshots, restore and clone

> **Time:** about 35 min, and 10 min of it is waiting
>
> **What we do:** You take a snapshot of a disk and make a new disk from it.
>
> **Why:** Before each risky change, you want a way back.
>
> **How:** A `VolumeSnapshot` object makes an OCI backup. A new PVC names it as its source.
>
> **You are done when:** The snapshot shows `READYTOUSE` = `true`.

Snapshots become OCI block volume backups.

```bash
B=https://raw.githubusercontent.com/kubernetes-csi/external-snapshotter/master/client/config/crd
for f in volumesnapshotclasses volumesnapshotcontents volumesnapshots; do
  kubectl apply -f $B/snapshot.storage.k8s.io_$f.yaml
done
```

**What each line does**

- `B=https://...`: the address of the folder with the definitions, stored once.
- `for f in ...; do kubectl apply -f ...; done`: teaches the cluster three new kinds of objects for snapshots.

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

**The important lines**

- `kind: VolumeSnapshotClass ... backupType: full`: how snapshots are made: as full OCI backups.
- `deletionPolicy: Delete`: if you delete the snapshot object, the backup goes too.
- `kind: VolumeSnapshot ... persistentVolumeClaimName: data`: "take a picture of this disk now".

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

**The important lines**

- `dataSource`: the new disk starts with the content of the snapshot and not empty.
- `storage: 60Gi`: not smaller than the original.

```bash
kubectl apply -f snapshot.yaml
kubectl -n storage get volumesnapshot -w         # wait for READYTOUSE true
kubectl apply -f restore.yaml                    # stays Pending until a pod uses it
```

**What each line does**

- `kubectl apply -f snapshot.yaml`, `kubectl ... get volumesnapshot -w`: makes the snapshot and waits until it is usable.
- `kubectl apply -f restore.yaml`: orders the new disk. `Pending` is correct here, because no pod has asked for it yet.

| Rule | Detail |
|---|---|
| `backupType` | `full` or `incremental` |
| Restore | Always into a **new** claim. You cannot overwrite an existing volume |
| Size | The new claim must be as large as the source, or larger |
| Place | A backup is regional, so a restored volume can be in another availability domain. This is how you **move** a volume between domains |
| Clone | Fast copy in the **same** availability domain. No backup is created |
| Existing backups | Make a static `VolumeSnapshotContent` with the backup's OCID, then restore from it |

To **clone** without a snapshot, use `dataSource: {kind: PersistentVolumeClaim, name: data}`.

A snapshot is crash-consistent. For databases, also use the database's own backup tool, and copy backups to another region.

**Picture: snapshot, restore and clone**

```mermaid
flowchart LR
  P["PVC data"] -->|"snapshot"| S["VolumeSnapshot<br/>= backup in OCI"]
  S -->|"restore"| N["New PVC with the<br/>state of that time"]
  P -->|"clone"| C["New PVC with the<br/>state of now"]
  P -->|"mistake: DELETE"| X["Data lost here"]
  X -.->|"use the restore"| N
```

**How to read it**

1. A snapshot is a photo of the disk at one moment.
2. The restore does **not** repair the old disk. It creates a *new* one from the photo.
3. So your pod must then use the new PVC.
4. A clone makes a copy without the way over a backup. Use it for a quick test with real data.

## 9.6 Lab 9E: File Storage, new file system

> **Time:** about 1 h, and 10 min of it is waiting
>
> **What we do:** You create storage that many pods on many nodes use at the same time.
>
> **Why:** A block volume belongs to one node. Shared uploads or reports need a network file system.
>
> **How:** A small network for File Storage, firewall rules, a StorageClass, a PVC and two pods.
>
> **You are done when:** The file contains lines from both pods.

FSS uses a **mount target**, which is an NFS endpoint in your subnet.

| Term | Meaning |
|---|---|
| **File system** | The data. It has no fixed size, and you pay for what you store |
| **Mount target** | The network address of the service, in one of your subnets |
| **Export** | Connects a file system to a mount target under a path, with access options |

`ReadWriteMany` means that pods on different nodes read and write the same files at the same time. Small files over a network are slower than on a block volume, so do not put a database here.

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

Workers need matching egress.

**Create this network.** A separate subnet for mount targets keeps the rules clear:

```bash
source ~/oke-course/env.sh; cd ~/oke-course
r() { echo "{\"$1\":\"$2\",\"protocol\":\"$3\",\"isStateless\":false,\"$4\":{\"$5\":{\"min\":$6,\"max\":$7}}}"; }
IN="[$(r source 10.0.1.0/24 6 tcpOptions destinationPortRange 111 111),$(r source 10.0.1.0/24 6 tcpOptions destinationPortRange 2048 2051)"
IN="$IN,$(r source 10.0.1.0/24 17 udpOptions destinationPortRange 111 111),$(r source 10.0.1.0/24 17 udpOptions destinationPortRange 2048 2048)]"
OUT="[$(r destination 10.0.1.0/24 6 tcpOptions sourcePortRange 111 111),$(r destination 10.0.1.0/24 6 tcpOptions sourcePortRange 2048 2051)"
OUT="$OUT,$(r destination 10.0.1.0/24 17 udpOptions sourcePortRange 111 111)]"
FSS_SL=$(oci network security-list create -c "$COMPARTMENT_ID" --vcn-id "$VCN_ID" --display-name sl-fss \
  --ingress-security-rules "$IN" --egress-security-rules "$OUT" --query data.id --raw-output)
FSS_SUBNET=$(oci network subnet create -c "$COMPARTMENT_ID" --vcn-id "$VCN_ID" --display-name fss --dns-label fss \
  --cidr-block 10.0.5.0/24 --security-list-ids "[\"$FSS_SL\"]" --prohibit-public-ip-on-vnic true --query data.id --raw-output)
echo "export FSS_SUBNET=$FSS_SUBNET" >> env.sh

# Let the workers reach the mount targets
SL_WRK=$(oci network security-list list -c "$COMPARTMENT_ID" --vcn-id "$VCN_ID" --display-name sl-workers --query 'data[0].id' --raw-output)
oci network security-list get --security-list-id "$SL_WRK" | jq '.data["egress-security-rules"] | del(..|nulls) +
  [{destination: "10.0.5.0/24", "destination-type": "CIDR_BLOCK", protocol: "all", "is-stateless": false}]' > wrk-out.json
oci network security-list update --security-list-id "$SL_WRK" --egress-security-rules file://wrk-out.json --force
```

**What each line does**

- `source ~/oke-course/env.sh; cd ~/oke-course`: loads your settings.
- `r() { ... }`: a helper that prints one firewall rule, like in Lab 4B.
- `IN=...`, `OUT=...`: the ports that NFS needs: 111 and 2048 to 2050, and 2051 for encryption. Only the worker subnet may use them.
- `FSS_SL=$(oci network security-list create ...)`, `FSS_SUBNET=$(oci network subnet create ...)`: makes the firewall list and the private subnet, and stores the OCIDs.
- `echo "export FSS_SUBNET=..." >> env.sh`: saves it. Module 14 needs it.
- `SL_WRK=$(...)`, `oci network security-list get ... | jq ... > wrk-out.json`: reads the outgoing rules of the workers and adds one: "to the new subnet".
- `oci network security-list update ...`: writes the whole list back.

Nodes mount File Storage for the pods, so the rules use the **worker** subnet. Virtual nodes mount it from the pod subnet.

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
  mountTargetSubnetOcid: $FSS_SUBNET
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
kubectl -n storage rollout status deploy/shared-writers --timeout=10m    # creating the file system takes minutes
kubectl -n storage get pvc shared
kubectl -n storage exec deploy/shared-writers -- sh -c 'sort /shared/log.txt | uniq -c'    # both pods write
```

**What each line does**

- `AD_SHORT=$(kubectl get nodes -o jsonpath='...')`: the domain of the first node. The dots in the label name need a `\`.
- `cat > fss.yaml <<YAML`: three objects: the class (how to create the file system), the claim (`ReadWriteMany`, so many nodes), and a Deployment with two writers.
- `\$(hostname)`: the backslash stops your shell from filling it in. The *container* must do it, so each pod writes its own name.
- `kubectl apply -f fss.yaml`, `kubectl ... rollout status ... --timeout=10m`: creates it all and waits.
- `kubectl -n storage get pvc shared`: must be `Bound`.
- `kubectl ... exec ... 'sort /shared/log.txt | uniq -c'`: counts the lines of each pod. Two names prove that both use the same file.

Each storage class with `mountTargetSubnetOcid` creates a new mount target per file system. Mount targets have limits. For many PVCs, create one mount target and use `mountTargetOcid`.

### Storage class parameters

| Parameter | Meaning |
|---|---|
| `availabilityDomain` | Required. Where the file system is created |
| `mountTargetSubnetOcid` **or** `mountTargetOcid` | Create a mount target, or use an existing one. Exactly one of them |
| `compartmentOcid` | Compartment of the new resources |
| `exportPath`, `exportOptions` | Path and access rules of the export |
| `encryptInTransit` | `"true"` or `"false"` ([Lab 14G](14-security-images-encryption.md)) |
| `kmsKeyOcid` | Your own key for data at rest |

**What gets created and deleted.** Dynamic resources have names that start with `csi-fss-`. Do not change them in the Console. When you delete the claim, the file system is deleted **with all its data**. A mount target that the driver created is deleted too. Use `reclaimPolicy: Retain` for important data.

**Permission denied inside the pod?** A new file system belongs to root. If your container runs as another user, set `fsGroup` in the pod's `securityContext`. For a big file system also set `fsGroupChangePolicy: OnRootMismatch`, or Kubernetes changes the owner of every file at each start.

## 9.7 Lab 9F: File Storage, existing file system

> **Time:** about 20 min
>
> **What we do:** You connect a file system that already exists.
>
> **Why:** Often the data is older than the cluster.
>
> **How:** You describe it yourself with a PersistentVolume, and a claim points to it by name.
>
> **You are done when:** The claim `fss-existing` is `Bound`.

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

**The important lines**

- `volumeHandle: "<FILE_SYSTEM_OCID>:<MOUNT_TARGET_IP>:/<export-path>"`: three parts with a colon between: which file system, at which address, which folder.
- `storageClassName: ""`: the empty text means "create nothing, use what exists".
- `volumeName: fss-existing`: the name of the volume for this claim.

The size is required by Kubernetes, but FSS does not enforce it.

**When to choose static:** the file system existed before the cluster, several clusters share it, or its life must not depend on a Kubernetes object. Mount options such as `mountOptions: [nosuid]` can be added to the PV.

## 9.8 Lab 9G: Lustre (reading)

> **Time:** about 10 min
>
> **What we do:** You read how the fastest file system is connected. No need to create it.
>
> **Why:** It is expensive and large. But you should know that it exists, and for what.
>
> **How:** Read the example and the table.
>
> **You are done when:** You can say when Lustre is the right choice.

OCI File Storage with Lustre gives very high throughput for AI and HPC. Dynamic provisioning needs Kubernetes 1.32 or later, and nodes need the Lustre client. The minimum size is large, so check the price first and follow the [guide](https://docs.oracle.com/en-us/iaas/Content/ContEng/Tasks/contengcreatingpersistentvolumeclaim_Provisioning_PVCs_on_Lustre.htm) if you need it.

```yaml
# lustre.yaml: large and expensive, read before you apply
apiVersion: storage.k8s.io/v1
kind: StorageClass
metadata: {name: lustre-dyn}
provisioner: lustre.csi.oraclecloud.com
parameters:
  availabilityDomain: "<ad-name>"
  subnetId: "<subnet-ocid>"
  performanceTier: MBPS_PER_TB_250
  setupLnet: "true"
```

**The important lines**

- `availabilityDomain`, `subnetId`: where the file system is created.
- `performanceTier: MBPS_PER_TB_250`: speed for each TB of size. More speed costs more.

| Point | Detail |
|---|---|
| Why it is fast | Files are split over many storage servers, and clients read from all of them in parallel |
| Performance tier | Megabytes per second for each terabyte. Throughput grows with size |
| Nodes | The Lustre client package must be installed: Oracle Linux 8 or Ubuntu 22.04, x86 only. Use a custom image or cloud-init |
| Existing file system | Static PV, from Kubernetes 1.29 |
| Not for | Virtual nodes, small files, general sharing. Use File Storage |

### Two more options

| Option | What it does | When |
|---|---|---|
| **CSI Driver SMB add-on** | Mounts SMB/CIFS file shares as persistent volumes, also for several nodes | Windows file servers and shares that already exist |
| **Block volumes in a cluster placement group** | The StorageClass parameter `clusterPlacementGroupId` puts the disk physically near the nodes. The pods must run on nodes of the same group | Databases that need very short delays |

Both came in 2026. The [add-on overview](https://docs.oracle.com/en-us/iaas/Content/ContEng/Tasks/contengintroducingclusteraddons.htm) and the page about [block volume PVCs](https://docs.oracle.com/en-us/iaas/Content/ContEng/Tasks/contengcreatingpersistentvolumeclaim_topic-Provisioning_PVCs_on_BV.htm) have the details.

## 9.9 Choosing storage: an architect's view

*Time: about 5 min*

| Requirement | Choice |
|---|---|
| Database in the cluster | Block volume, StatefulSet, Higher Performance, backups |
| Production database | A managed database, not a pod |
| Uploads shared by web servers | File Storage, or better, Object Storage by API |
| Model weights and training data | Lustre, or Object Storage with a local cache |
| Cache and scratch files | `emptyDir`, or local NVMe on DenseIO shapes |
| Survive the loss of an availability domain | Replicate in the application. Block volumes and File Storage live in **one** domain |
| Survive the loss of a region | Cross-region backup copies or replication, and a tested restore ([Module 16](16-architect-design.md)) |

## Common problems

| Symptom | Cause |
|---|---|
| PVC is `Pending` with `waiting for first consumer` | Normal. Create a pod that uses it |
| `volume node affinity conflict` | The volume is in another availability domain from the available nodes |
| `Multi-Attach error` | The old pod still holds the volume. Use `Recreate`, or wait for the failed node to be removed |
| `LimitExceeded` | Block storage service limit or free allowance reached |
| FSS mount times out | NFS ports are blocked between nodes and the mount target |
| FSS PVC pending with `NotAuthorized` | The cluster principal policy is missing |

## Key points to remember

*Time: about 5 min*

- Pods come and go. Data lives in volumes.
- PVC is the order, PV the disk, StorageClass the catalogue.
- A block volume belongs to one node at a time and to one availability domain.
- Use File Storage when many pods must write to the same files.
- The default reclaim policy deletes the disk together with the claim. Use `Retain` for important data.
- You can make a volume bigger, never smaller.
- A snapshot is only a backup if you have tested the restore.

## Skill check

*Time: about 10 min*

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

*Time: about 5 min*

```bash
kubectl delete namespace storage
kubectl delete sc fss-dyn oci-bv-fast-xfs oci-uhp --ignore-not-found
# Delete the node pool pool-uhp if you created it
kubectl get pv
```

**What each line does**

- `kubectl delete namespace storage`: deletes pods and claims. Disks of the class with `Delete` go too.
- `kubectl delete sc ... --ignore-not-found`: removes your classes. No error if you skipped a lab.
- `kubectl get pv`: what is left over. A volume with the status `Released` still costs money.

## References

- [Setting up storage for clusters](https://docs.oracle.com/en-us/iaas/Content/ContEng/Tasks/contengcreatingpersistentvolumeclaim.htm)
- [PVCs on Block Volume](https://docs.oracle.com/en-us/iaas/Content/ContEng/Tasks/contengcreatingpersistentvolumeclaim_topic-Provisioning_PVCs_on_BV.htm)
- [PVCs on File Storage](https://docs.oracle.com/en-us/iaas/Content/ContEng/Tasks/contengcreatingpersistentvolumeclaim_Provisioning_PVCs_on_FSS.htm)
