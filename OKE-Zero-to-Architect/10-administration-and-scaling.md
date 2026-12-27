# Module 10: Cluster Administration and Scaling

**Level:** Intermediate to advanced · **Cost:** Extra nodes created by the scaling labs are billed. Add-on, autoscaler and Karpenter labs need an enhanced cluster · **MyLearn module covered:** 10 (administration, capacity, scaling, DNS)

Previous: [Module 9: Storage](09-storage.md) · [Course home](README.md) · Next: [Module 11: Upgrades](11-upgrades.md)

> **Before you start.** You need: the cluster from Lab 4B, and the application `demo` from Lab 8B for the autoscaling and quota labs.
>
> First load your settings with `source ~/oke-course/env.sh`. Quick check: `kubectl -n demo get deploy demo`. If something is missing, see [Come back after a break](00-setup-accounts-and-cost.md#08-come-back-after-a-break).

## Learning objectives

After this module you can:

- Change clusters, node pools and nodes safely
- Use capacity types, reservations and custom cloud-init
- Autoscale pods and nodes
- Manage add-ons and DNS

```bash
source ~/oke-course/env.sh && kubectl config current-context
```

**What each line does**

- `source ~/oke-course/env.sh && kubectl config current-context`: loads the settings and shows which cluster you will change. Read it before each lab of this module.

## Time plan

**Total time.** First round: **3 h 10 min** in 3 sessions · Second round: **+1 h 40 min** · Labs with extra cost: **+1 h 35 min**

| Part | Time | Round | Session |
|---|---|---|---|
| Start from zero | 5 min | First | 1 |
| 10.1 What you can change later | 10 min | First | 1 |
| 10.2 Lab 10A: Node pools and nodes | 40 min | First | 1 |
| 10.3 Capacity types | 15 min | Second |  |
| Lab 10B: Preemptible pool | 20 min | Extra cost |  |
| 10.4 Lab 10C: Custom cloud-init | 30 min | Second |  |
| 10.5 Scaling overview | 10 min | First | 1 |
| 10.6 Lab 10D: Metrics Server and HPA | 40 min | First | 2 |
| 10.7 Lab 10E: Vertical Pod Autoscaler | 25 min | Second |  |
| 10.8 Lab 10F: Cluster Autoscaler add-on (enhanced cluster) | 50 min | First | 2 |
| 10.9 Lab 10G: Karpenter Provider for OCI (paid, advanced) | 1 h 15 min | Extra cost |  |
| 10.10 Add-ons | 10 min | Second |  |
| 10.11 Lab 10H: DNS | 20 min | Second |  |
| 10.12 Namespaces, quotas and defaults | 5 min | First | 3 |
| Key points to remember | 5 min | First | 3 |
| Skill check | 10 min | First | 3 |
| Clean up | 15 min | First | 3 |

The times are estimates for a first try. [How to use them](README.md#how-much-time-you-need).

## Start from zero

*Time: about 5 min*

**Before this module:** node pool ([Module 4](04-oke-introduction-managed-nodes.md)), requests and limits ([Module 3](03-kubernetes-basics.md)).

### The problem

On Monday morning you have 100 visitors, on the day of the sale 10,000. With capacity for 10,000 all year, you waste money. With capacity for 100, the shop fails on its best day.

### The idea: scale in two levels

| Level | Question | Tool |
|---|---|---|
| **Pods** | Are there enough copies of the application? | **HPA** (horizontal): more or fewer pods. **VPA** (vertical): bigger or smaller pods |
| **Nodes** | Is there enough space for the pods? | **Cluster Autoscaler** or **Karpenter**: more or fewer machines |

In a restaurant, the first level is more waiters, and the second is more rooms. More waiters do not help without rooms, so you normally need both.

```mermaid
flowchart LR
  A["More visitors"] --> B["CPU of the pods rises"] --> C["HPA: more pods"] --> D["No space: pods are Pending"] --> E["Autoscaler: new node"] --> F["Pods start"]
```

A new node needs minutes. For sudden peaks keep some free space, or scale before the event.

### New words

| Word | Meaning |
|---|---|
| **Cordon** | Close a node for new pods |
| **Drain** | Move all pods away from a node, politely |
| **PodDisruptionBudget (PDB)** | "At least two copies must always stay". A drain respects it |
| **On-demand capacity** | Normal machines at the normal price |
| **Preemptible capacity** | Cheaper machines that OCI may take back at any time |
| **Reservation** | Capacity that is kept for you, so that it is there when you need it |
| **Add-on** | Extra software in the cluster, such as DNS or the autoscaler, that OKE can install and update |
| **CoreDNS** | The phone book inside the cluster |
| **ResourceQuota, LimitRange** | How much a namespace may use in total, and the default values for each container |

## 10.1 What you can change later

*Time: about 10 min*

| Can change | Cannot change |
|---|---|
| Name, tags, public API endpoint, endpoint NSGs | VCN, pod network type, pod and service CIDRs |
| Kubernetes version (up only) | Enhanced back to basic |
| Basic to enhanced | GPU pool to non-GPU, or the reverse |
| Node pool size, image, shape, cloud-init, labels | |

### Update a cluster

```bash
oci ce cluster update --cluster-id "$CLUSTER_ID" --name oke-course-renamed --wait-for-state SUCCEEDED
oci ce cluster update-endpoint-config --cluster-id "$CLUSTER_ID" --is-public-ip-enabled false   # private endpoint. Connect by bastion first
oci ce cluster list -c "$COMPARTMENT_ID" --lifecycle-state ACTIVE --query 'data[].{name:name,type:type,version:"kubernetes-version"}' --output table
```

**What each line does**

- `oci ce cluster update ... --name ...`: changes the name. Applications do not notice it.
- `oci ce cluster update-endpoint-config ... false`: removes the public address. **Do this only when you have the private way from Lab 5C**.
- `oci ce cluster list ... --output table`: name, type and version of all your clusters.

**Tags** help you find owners and cost. You can set tags on the cluster, on node pools and nodes, and *initial tags* for the load balancers and volumes that the cluster creates. Changing the initial tags does not change resources that already exist.

**Delete a cluster in the right order.** First delete `LoadBalancer` services, Ingress objects and volume claims **with kubectl**. Then delete node pools and the cluster. If you delete the cluster first, load balancers, volumes and file systems remain, and nobody removes them for you.

> **The most important rule of node pools:** changes to image, shape, SSH key, cloud-init or labels apply only to **new nodes**. Existing nodes keep the old settings until you replace or cycle them.

## 10.2 Lab 10A: Node pools and nodes

> **Time:** about 40 min, and 15 min of it is waiting
>
> **What we do:** You add a node, remove it again, and take one node out of service in the right way.
>
> **Why:** Machines are repaired and replaced all the time. If you do it wrong, users notice it.
>
> **How:** First close the node, then move the pods, and only then delete it through the pool.
>
> **You are done when:** The pool has the old size again, and the applications never stopped.

```bash
oci ce node-pool get --node-pool-id "$NODE_POOL_ID" \
  --query 'data.{name:name,version:"kubernetes-version",shape:"node-shape",size:"node-config-details".size}'
oci ce node-pool update --node-pool-id "$NODE_POOL_ID" --size $((NODE_COUNT + 1)) --force --wait-for-state SUCCEEDED --wait-for-state FAILED
kubectl get nodes
oci ce node-pool update --node-pool-id "$NODE_POOL_ID" --size "$NODE_COUNT" --force --wait-for-state SUCCEEDED --wait-for-state FAILED
```

**What each line does**

- `oci ce node-pool get ... --query 'data.{...}'`: shows the four most important settings of the pool.
- `oci ce node-pool update ... --size $((NODE_COUNT + 1))`: one more node. `$(( ))` calculates.
- `kubectl get nodes`: the new node is in the list.
- `oci ce node-pool update ... --size "$NODE_COUNT"`: back to the old size. OKE chooses the node, moves its pods and deletes it.

Never delete a pool node with `oci compute instance terminate`. The node pool will replace it. Use:

```bash
NODE=<node-name>
kubectl cordon "$NODE"
kubectl drain "$NODE" --ignore-daemonsets --delete-emptydir-data
oci ce node-pool delete-node --node-pool-id "$NODE_POOL_ID" --node-id <instance-ocid> --is-decrement-size true --force
```

**What each line does**

- `NODE=<node-name>`: put in a name from `kubectl get nodes`.
- `kubectl cordon "$NODE"`: no new pods on this node.
- `kubectl drain "$NODE" ...`: moves the pods to other nodes, and respects each PodDisruptionBudget.
- `oci ce node-pool delete-node ... --is-decrement-size true`: deletes this machine and makes the pool one smaller. With `false` you would get a new one.

**If drain says `cannot delete Pods that declare no controller`:** a standalone pod is on the node, for example `pinned` or `vault-app` from an earlier lab. Nothing would recreate it, so `kubectl` refuses. List all such pods, then delete the ones you do not need:

```bash
kubectl get pods -A -o json | jq -r '.items[] | select(.metadata.ownerReferences==null) | "\(.metadata.namespace)/\(.metadata.name)"'
```

**What each line does**

- `kubectl get pods -A -o json | jq -r 'select(.metadata.ownerReferences==null) ...'`: lists the pods that have no owner. An owner is, for example, a ReplicaSet that would make a new one.

The option `--force` deletes them for you, but they do not come back.

OKE itself also cordons and drains nodes, waiting up to 60 minutes by default. A strict PodDisruptionBudget can block it, and then the pool shows **Needs attention**. Fix the budget, or repeat the action with *force terminate after grace period*.

### What happens when OKE removes a node

1. **Cordon:** the node accepts no new pods.
2. **Drain:** OKE asks each pod to leave with the Eviction API, which respects every PodDisruptionBudget. DaemonSet pods are ignored.
3. **Terminate:** the instance is deleted.

| Setting on the node pool | Meaning |
|---|---|
| Eviction grace period | Time for the drain, 0 to 60 minutes. The default is 60 |
| Force terminate after grace period | *On:* the node is deleted when time is over, although pods still run. *Off:* the node stays, and the pool shows **Needs attention** |

```bash
oci ce node-pool update --node-pool-id "$NODE_POOL_ID" --force \
  --node-eviction-node-pool-settings '{"evictionGraceDuration":"PT20M","isForceDeleteAfterGraceDuration":false}'
oci ce node-pool get --node-pool-id "$NODE_POOL_ID" --query 'data.nodes[].{name:name,state:"lifecycle-state",error:"node-error"}'
```

**What each line does**

- `--node-eviction-node-pool-settings '{...}'`: how long a node may take to empty itself. `PT20M` is a standard way to write 20 minutes.
- `isForceDeleteAfterGraceDuration: false`: if time is over and pods still run, do *not* delete the node.
- `oci ce node-pool update`, `oci ce node-pool get ... "node-error"`: sets it, and then shows status and error of each node.

The last command shows the reason for *Needs attention*.

**Picture: a node leaves in order**

```mermaid
flowchart LR
  A["Node with<br/>5 pods"] --> B["Cordon:<br/>no new pods"] --> C["Drain: move<br/>the pods"] --> D{"PDB permits<br/>the next one?"}
  D -->|yes| E["Evict one pod.<br/>It starts elsewhere"] --> F{"Node<br/>empty?"}
  F -->|no| D
  F -->|yes| G["Delete the node"]
  D -->|no| W["Wait"] --> D
```

**How to read it**

1. Cordon closes the door, but the guests inside may stay.
2. Drain asks them to leave, one after the other.
3. Before each one, the PDB is asked: are there enough copies elsewhere?
4. If a PDB never says yes, the loop with *Wait* lasts until the grace period of the node pool ends. This is a very common reason for a stuck upgrade.

### Node conditions and automatic repair

A managed node pool keeps the number of instances. If you terminate an instance, a new one appears. If an instance runs but Kubernetes reports `NotReady`, the pool does **not** always replace it. Look at the node conditions, run Node Doctor ([Module 12](12-observability.md)), and then delete the node with the command above.

### Protect applications during maintenance

```yaml
# pdb.yaml
apiVersion: policy/v1
kind: PodDisruptionBudget
metadata: {name: demo, namespace: demo}
spec:
  minAvailable: 1
  selector:
    matchLabels: {app: demo}
```

**The important lines**

- `minAvailable: 1`: planned work may never leave fewer than one pod. It does not help against a crash.
- `selector`: for which pods the rule is.

Apply it with `kubectl apply -f pdb.yaml`.

With one replica and `minAvailable: 1`, a drain can never finish. Run at least two replicas.

### How many node pools?

Make a new pool when nodes must differ: shape, CPU architecture, capacity type, taints, or team. A good production start is a small on-demand **system** pool and one or more **application** pools.

## 10.3 Capacity types

*Time: about 15 min*

| Type | Meaning | Use |
|---|---|---|
| On-demand | Default | Most workloads |
| Preemptible | Cheaper, but OCI can take it back at any time | Batch, CI, stateless extra replicas |
| Capacity reservation | You pay to guarantee capacity | Critical or seasonal workloads |
| Compute host group | A group of bare metal hosts that is yours. A replaced node returns to the same hosts quickly | Large bare metal or GPU clusters |

**Rules**

- Quick Create uses only on-demand capacity.
- One pool should have one capacity type. Make separate pools for on-demand and preemptible nodes.
- When a preemptible instance is taken back, OKE cordons and drains it, and tries to create a new one when capacity is available. Your application gets only a short warning.
- Preemptible capacity is not available for bare metal shapes.
- Bare metal, GPU and very large shapes are often short in supply. A reservation is the only guarantee.

### Lab 10B: Preemptible pool (paid)

> **Time:** about 20 min, and 10 min of it is waiting
>
> **What we do:** You create a pool with cheap machines that OCI may take back at any time.
>
> **Why:** It saves much money for work that can start again.
>
> **How:** A normal pool with one extra setting in the placement.
>
> **You are done when:** The new node carries the label `oke-is-preemptible=true`.

```bash
AD=$(oci iam availability-domain list -c "$TENANCY_ID" --query 'data[0].name' --raw-output)
X86=$(oke_image "$K8S_VERSION" amd64)
oci ce node-pool create --cluster-id "$CLUSTER_ID" -c "$COMPARTMENT_ID" --name pool-spot \
  --kubernetes-version "$K8S_VERSION" --node-shape VM.Standard.E4.Flex --node-shape-config '{"ocpus":1,"memoryInGBs":8}' \
  --node-image-id "$X86" --size 1 --cni-type OCI_VCN_IP_NATIVE --pod-subnet-ids "[\"$POD_SUBNET\"]" \
  --placement-configs "[{\"availabilityDomain\":\"$AD\",\"subnetId\":\"$WRK_SUBNET\",\"preemptibleNodeConfig\":{\"preemptionAction\":{\"type\":\"TERMINATE\",\"isPreserveBootVolume\":false}}}]" \
  --wait-for-state SUCCEEDED --wait-for-state FAILED
```

**What each line does**

- `AD=$(...)`, `X86=$(oke_image "$K8S_VERSION" amd64)`: place and image.
- `oci ce node-pool create ... --name pool-spot`: a normal pool with one node.
- `preemptibleNodeConfig ... TERMINATE`: this makes it cheap: OCI may take the machine back at any time. Its disk is deleted too.

OKE adds the label `oci.oraclecloud.com/oke-is-preemptible=true` and a taint with the same key. A workload must opt in:

```yaml
# fragment
nodeSelector:
  oci.oraclecloud.com/oke-is-preemptible: "true"
tolerations:
  - {key: oci.oraclecloud.com/oke-is-preemptible, operator: Exists}
```

Never make your only pool preemptible.

### Capacity reservations

Create the reservation in Compute, allow OKE to use it, then add `capacityReservationId` to the placement configuration.

```text
Allow service oke to use compute-capacity-reservations in tenancy
Allow any-user to use compute-capacity-reservations in tenancy where request.principal.type = 'nodepool'
```

| Rule | Detail |
|---|---|
| Match | Shape, availability domain and fault domain of the pool must match the reservation |
| One per domain | Each placement configuration can use one reservation |
| Default reservation | If the tenancy has one for that domain, nodes use it unless you opt out |
| Change | Only new nodes use a changed setting |

**Lab (paid):** reserve one instance and use it for a pool.

```bash
AD=$(oci iam availability-domain list -c "$TENANCY_ID" --query 'data[0].name' --raw-output)
RES=$(oci compute capacity-reservation create -c "$COMPARTMENT_ID" --availability-domain "$AD" --display-name oke-res \
  --instance-reservation-configs '[{"instanceShape":"VM.Standard.E5.Flex","instanceShapeConfig":{"ocpus":2,"memoryInGBs":16},"reservedCount":1}]' \
  --wait-for-state ACTIVE --query data.id --raw-output)
oci ce node-pool create --cluster-id "$CLUSTER_ID" -c "$COMPARTMENT_ID" --name pool-reserved \
  --kubernetes-version "$K8S_VERSION" --node-shape VM.Standard.E5.Flex --node-shape-config '{"ocpus":2,"memoryInGBs":16}' \
  --node-image-id "$(oke_image "$K8S_VERSION" amd64)" --size 1 --cni-type OCI_VCN_IP_NATIVE --pod-subnet-ids "[\"$POD_SUBNET\"]" \
  --placement-configs "[{\"availabilityDomain\":\"$AD\",\"subnetId\":\"$WRK_SUBNET\",\"capacityReservationId\":\"$RES\"}]" \
  --wait-for-state SUCCEEDED --wait-for-state FAILED
oci compute capacity-reservation get --capacity-reservation-id "$RES" --query 'data."used-instance-count"'     # 1
```

**What each line does**

- `AD=$(...)`: the place of the reservation.
- `oci compute capacity-reservation create ... "reservedCount":1`: reserves one machine of this size. You pay from now on.
- `oci ce node-pool create ... "capacityReservationId" ...`: a pool that takes its machine from the reservation.
- `oci compute capacity-reservation get ... "used-instance-count"`: `1` proves that the pool really uses it.

Delete the pool first, then `oci compute capacity-reservation delete --capacity-reservation-id "$RES" --force`.

You pay for reserved capacity even when it is unused.

## 10.4 Lab 10C: Custom cloud-init

> **Time:** about 30 min, and 10 min of it is waiting
>
> **What we do:** You run your own script when a node starts.
>
> **Why:** Some companies need an extra package or setting on each node.
>
> **How:** The script goes to the machine as *user data*. It must also call the OKE start script.
>
> **You are done when:** A **new** node of the pool shows the taint `dedicated=batch`.

Your script **must** run the OKE bootstrap, or the node never joins.

```bash
cat > cloud-init.sh <<'INIT'
#!/bin/bash
curl --fail -H "Authorization: Bearer Oracle" -L0 \
  http://169.254.169.254/opc/v2/instance/metadata/oke_init_script | base64 --decode >/var/run/oke-init.sh
bash /var/run/oke-init.sh --kubelet-extra-args "--register-with-taints=dedicated=batch:NoSchedule"
# Use all of a boot volume larger than the image default
/usr/libexec/oci-growfs -y
INIT
oci ce node-pool update --node-pool-id "$NODE_POOL_ID" --force \
  --node-metadata "{\"user_data\":\"$(base64 < cloud-init.sh | tr -d '\n')\"}"
```

**What each line does**

- `curl ... oke_init_script | base64 --decode > ...`, `bash /var/run/oke-init.sh`: fetches the OKE start script from the machine's own data and runs it. **Without it, the node never joins**.
- `--kubelet-extra-args "--register-with-taints=..."`: the node has the taint from its first second.
- `/usr/libexec/oci-growfs -y`: makes the file system as big as the disk.
- `cat > cloud-init.sh <<'INIT'`: saves these lines as a file.
- `oci ce node-pool update ... --node-metadata ...`: stores the script in the pool. Only new nodes run it.

> **Warning:** new nodes in this pool now have a taint. Use this on a separate pool, or restore the metadata after the lab.

**What OKE does by default.** Without your script, the node runs only the `oke_init_script` from the instance metadata. It contains the cluster's address, its certificate and the join parameters. Your script replaces the default, so it has to call this one.

| Good uses | Bad uses |
|---|---|
| Kubelet arguments, taints | Installing a large application |
| Install a small package, such as `oci-fss-utils` | Secrets. Anyone on the node can read the metadata |
| Grow the file system | Changing CNI or kubelet files by hand |
| Company certificates or a proxy | Steps that need a person |

**If a node does not join:** sign in by bastion and read `/var/log/cloud-init-output.log`.

Keep cloud-init small. For large changes, build a custom image. For cluster-wide agents, use a DaemonSet.

On managed nodes, larger boot volumes are not used until you grow the file system. `oci-growfs` above does that.

## 10.5 Scaling overview

*Time: about 10 min*

```mermaid
flowchart LR
  L["More load"] --> H["HPA: more pods"]
  H --> P{"Pods fit on nodes?"}
  P -->|Yes| D["Done"]
  P -->|No, pods Pending| C["Cluster Autoscaler or Karpenter: more nodes"]
  V["VPA: better requests per pod"] -.-> H
```

| Tool | Changes | Note |
|---|---|---|
| HPA | Number of pods | Needs Metrics Server and resource **requests** |
| VPA | CPU and memory requests | Do not use on the same metric as HPA |
| Cluster Autoscaler | Size of existing node pools | Simple. Works with node pools |
| Karpenter (KPO) | Creates right-sized nodes directly | Flexible shapes, fast, enhanced clusters |

**Three questions for any scaling design**

1. *What is the limit?* Set a maximum for pods **and** for nodes, or an error or attack can create a huge bill.
2. *How fast?* New pods start in seconds. New nodes take minutes. For sudden peaks keep some spare capacity, for example with low-priority placeholder pods.
3. *What else must scale?* Database connections, pod addresses, load balancer bandwidth and service limits.

Virtual nodes need no node autoscaler. HPA alone is enough there.

**Animation: scaling on two levels**

See how the two levels work together.

![Animation: Scaling on two levels](images/scaling.gif)

<details>
<summary>The steps as text</summary>

1. It is quiet. Two pods on one node are enough.
2. Many users arrive. The CPU of the pods rises above the target.
3. The HPA asks for five pods. Two more fit on node 1.
4. Pod 5 finds no place. It stays Pending.
5. The Cluster Autoscaler sees the Pending pod and orders a new node. This takes minutes.
6. The node is ready, and pod 5 starts there. Later, both levels shrink again.

</details>

## 10.6 Lab 10D: Metrics Server and HPA

> **Time:** about 40 min, and 10 min of it is waiting
>
> **What we do:** You let Kubernetes choose the number of pods by itself.
>
> **Why:** At night you need two copies, and at noon eight. Nobody wants to do this by hand.
>
> **How:** The Metrics Server measures. The autoscaler compares with your goal and changes the number.
>
> **You are done when:** Under load, `REPLICAS` goes up, and later down again.

On a basic cluster:

```bash
kubectl apply -f https://github.com/kubernetes-sigs/metrics-server/releases/latest/download/components.yaml
kubectl -n kube-system rollout status deploy/metrics-server
kubectl top nodes; kubectl top pods -A
```

**What each line does**

- `kubectl apply -f https://.../components.yaml`: installs the Metrics Server. It collects CPU and memory from all nodes.
- `kubectl -n kube-system rollout status deploy/metrics-server`: waits until it runs.
- `kubectl top nodes; kubectl top pods -A`: shows the current use. It needs a minute after the installation.

On an enhanced cluster, use the `KubernetesMetricsServer` add-on instead (section 10.10). It needs cert-manager.

```yaml
# hpa.yaml
apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata: {name: demo, namespace: demo}
spec:
  scaleTargetRef: {apiVersion: apps/v1, kind: Deployment, name: demo}
  minReplicas: 2
  maxReplicas: 8
  metrics:
    - type: Resource
      resource:
        name: cpu
        target: {type: Utilization, averageUtilization: 50}
  behavior:
    scaleDown: {stabilizationWindowSeconds: 120}
```

**The important lines**

- `minReplicas: 2`, `maxReplicas: 8`: the borders.
- `averageUtilization: 50`: the goal: half of the requested CPU.
- `stabilizationWindowSeconds: 120`: wait two minutes before removing pods, so that the number does not jump up and down.

```bash
kubectl apply -f hpa.yaml
kubectl -n demo run load --image=docker.io/library/busybox:1.37 --restart=Never -- \
  sh -c 'for i in 1 2 3 4 5 6; do (while true; do wget -qO- http://demo >/dev/null; done) & done; wait'
kubectl -n demo get hpa demo -w
kubectl -n demo delete pod load
```

**What each line does**

- `kubectl apply -f hpa.yaml`: creates the autoscaler.
- `kubectl -n demo run load ... 'for i in 1 2 3 4 5 6; do (while true; ...) & done; wait'`: a pod with six callers at the same time.
- `kubectl -n demo get hpa demo -w`: watch for some minutes. `TARGETS` shows measured value and goal.
- `kubectl -n demo delete pod load`: ends the load. After two to three minutes the number goes down.

The target is a percentage of the **request**, not of the node. For queue length or custom metrics, look at [KEDA](https://keda.sh/).

### How HPA decides

Every 15 seconds the controller compares the current value with the target:

```text
desired replicas = ceil( current replicas × current value ÷ target value )
```

*Example:* 3 pods use 90% of their CPU **request**, and the target is 60%. Then `ceil(3 × 90 ÷ 60) = 5` pods.

| Detail | Why it matters |
|---|---|
| Percentages are of the **request** | A request that is too small makes HPA scale too early |
| Small differences (10%) are ignored | Prevents constant changes |
| Scale down waits 5 minutes by default | `behavior.scaleDown.stabilizationWindowSeconds` changes it |
| Several metrics | The one that gives the most pods wins |
| Memory | Rarely a good metric. Many applications never give memory back |

CPU is often the wrong signal. For queues and requests per second, use **KEDA** or a metrics adapter with Prometheus.

**Metrics Server** only holds the latest CPU and memory values. It is needed for `kubectl top`, HPA and VPA, and is not a monitoring system. As an add-on it depends on `CertManager`.

**Picture: the HPA calculates**

```mermaid
flowchart LR
  M["Metrics Server:<br/>average 90%"] --> H["HPA<br/>target 60%"]
  R["Now: 4 pods"] --> H
  H --> C["4 x 90 / 60 = 6"] --> D["Wish: 6 pods"] --> N["Average falls<br/>to about 60%"] --> M
```

**How to read it**

1. The HPA reads two numbers: the current load and the current number of pods.
2. The formula is a simple rule of three. With more load than wanted, the result is larger.
3. With six pods the same work is shared by more, so the average falls to the target.
4. It is a circle: the next measurement checks if the decision was right.
5. 90% means 90% of the **request**. Without a request there is no percentage.

## 10.7 Lab 10E: Vertical Pod Autoscaler

> **Time:** about 25 min, and 10 min of it is waiting
>
> **What we do:** You ask Kubernetes how much CPU and memory a program really needs.
>
> **Why:** Most requests are guesses. Too much costs money, and too little makes programs slow.
>
> **How:** The autoscaler only watches and gives advice (`Off`).
>
> **You are done when:** `describe vpa` shows a recommendation.

```bash
git clone --depth 1 https://github.com/kubernetes/autoscaler.git
(cd autoscaler/vertical-pod-autoscaler && ./hack/vpa-up.sh)
```

**What each line does**

- `git clone --depth 1 https://...`: downloads the project. `--depth 1` leaves out the old history.
- `(cd ... && ./hack/vpa-up.sh)`: runs the installer. The brackets keep the `cd` inside, so you stay in your folder.

```yaml
# vpa.yaml
apiVersion: autoscaling.k8s.io/v1
kind: VerticalPodAutoscaler
metadata: {name: demo, namespace: demo}
spec:
  targetRef: {apiVersion: apps/v1, kind: Deployment, name: demo}
  updatePolicy: {updateMode: "Off"}
```

**The important lines**

- `targetRef`: which Deployment is watched.
- `updateMode: "Off"`: only advice. Nothing is changed.

```bash
kubectl apply -f vpa.yaml
kubectl -n demo describe vpa demo        # read the recommendations after a few minutes
```

**What each line does**

- `kubectl apply -f vpa.yaml`: starts the watching.
- `kubectl -n demo describe vpa demo`: look for `Target`: this is the advice for the request. `Lower Bound` and `Upper Bound` are the range.

`"Off"` only recommends. This is the safest and most common use: read the advice, then set requests yourself. The Oracle page shows an old branch (0.8). Use a release that matches your Kubernetes version.

### The three parts of VPA

| Part | Job |
|---|---|
| **Recommender** | Watches usage and calculates better requests |
| **Updater** | Evicts pods whose requests are far from the recommendation |
| **Admission controller** | Writes the new requests into pods when they are created |

The recommendation has four values: *lower bound*, *target*, *upper bound* and *uncapped target*. Use **target** for your manifest. VPA does not support virtual nodes. Do not combine VPA and HPA on CPU or memory for one workload.

## 10.8 Lab 10F: Cluster Autoscaler add-on (enhanced cluster)

> **Time:** about 50 min, and 15 min of it is waiting
>
> **What we do:** You let the cluster order and return machines by itself.
>
> **Why:** More pods do not help when all nodes are full.
>
> **How:** The add-on sees pods that wait and makes the pool bigger.
>
> **You are done when:** A new node appears for the waiting pods, and goes away after you delete them.

Keep one pool that the autoscaler does **not** manage, for critical pods.

### How it decides

Every 10 seconds it asks two questions:

- **Scale up:** is a pod `Pending` because no node has enough free *requests*? Then it simulates which node pool would help and adds a node.
- **Scale down:** is a node's sum of *requests* below 50% for 10 minutes, and can its pods move elsewhere? Then it drains and removes the node.

It looks at **requests, never at real usage**. A cluster with wrong requests scales wrongly.

| Key | Default | Meaning |
|---|---|---|
| `nodes` | | `min:max:pool-ocid`. Several, separated by commas |
| `nodeGroupAutoDiscovery` | | Find pools by tag, instead of a fixed list |
| `expander` | `random` | How to choose between pools: `random`, `most-pods`, `least-waste`, `priority`. `price` is not supported |
| `balanceSimilarNodeGroups` | `false` | Keep equal pools equally large, for example one per availability domain |
| `scaleDownUnneededTime` | `10m` | How long a node must be unneeded |
| `scaleDownDelayAfterAdd` | `10m` | Wait after a scale up |
| `scaleDownUtilizationThreshold` | `0.5` | Below this, a node is a candidate for removal |
| `maxNodeProvisionTime` | `15m` | Then it gives up on the new node and tries another pool |
| `maxNodesTotal`, `coresTotal`, `memoryTotal` | | Hard limits for the whole cluster |
| `skipNodesWithLocalStorage`, `skipNodesWithSystemPods` | `true` | Such nodes are never removed |

**Protect a pod** from being moved with the annotation `cluster-autoscaler.kubernetes.io/safe-to-evict: "false"`.

**Good practice:** run more than one replica of the autoscaler, keep it on the pool that it does not manage, use the add-on version for your Kubernetes version, and give each managed pool only one shape.

**1. Policy with workload identity:**

```bash
python3 - > ca-policy.json <<PY
import json
grants = ["manage cluster-node-pools", "manage instance-family", "use subnets",
          "read virtual-network-family", "use vnics", "inspect compartments"]
where = ("where ALL {request.principal.type='workload', request.principal.namespace='kube-system', "
         "request.principal.service_account='cluster-autoscaler', request.principal.cluster_id='$CLUSTER_ID'}")
print(json.dumps([f"Allow any-user to {g} in compartment oke-course {where}" for g in grants]))
PY
oci iam policy create -c "$COMPARTMENT_ID" --name oke-cluster-autoscaler --description "Cluster Autoscaler" \
  --statements file://ca-policy.json
```

**What each line does**

- `python3 - > ca-policy.json <<PY`: a small program writes the policy lines. Each is valid only for the service account of the autoscaler in this cluster.
- `oci iam policy create ... file://ca-policy.json`: creates the policy.

**2. Add-on.** The value is `min:max:node-pool-ocid`.

```bash
cat > ca.json <<JSON
{"addonName": "ClusterAutoscaler",
 "configurations": [
   {"key": "nodes", "value": "$NODE_COUNT:$((NODE_COUNT + 2)):$NODE_POOL_ID"},
   {"key": "authType", "value": "workload"}]}
JSON
oci ce cluster install-addon --cluster-id "$CLUSTER_ID" --addon-name ClusterAutoscaler \
  --from-json file://ca.json --wait-for-state SUCCEEDED --wait-for-state FAILED
kubectl -n kube-system get pods | grep autoscaler
```

**What each line does**

- `cat > ca.json <<JSON`: the settings. `nodes` says: between `NODE_COUNT` and two more, in this pool.
- `oci ce cluster install-addon ... ClusterAutoscaler --from-json ...`: installs the add-on.
- `kubectl -n kube-system get pods | grep autoscaler`: it must be `Running`.

**3. Test** (the extra nodes are billed while they run):

```bash
kubectl create deployment big --image=registry.k8s.io/pause:3.10 --replicas=12
kubectl set resources deployment big --requests=cpu=1
kubectl get pods -w            # some are Pending, then a node is added
kubectl delete deployment big  # nodes are removed after a quiet period
```

**What each line does**

- `kubectl create deployment big --image=.../pause:3.10 --replicas=12`: twelve pods that do nothing.
- `kubectl set resources deployment big --requests=cpu=1`: each one reserves a whole CPU, so the nodes are full. The autoscaler counts reservations, and not real use.
- `kubectl get pods -w`: some pods are `Pending`. After some minutes a new node takes them.
- `kubectl delete deployment big`: the nodes are empty again. The autoscaler returns them later.

Common reasons for no scale-up: pods without requests, the maximum is reached, a service limit, or a node selector that no managed pool satisfies. Do not change the pool size by hand while the autoscaler manages it.

**Picture: when does a node come or go?**

```mermaid
flowchart TD
  A["Every few seconds"] --> B{"Pods Pending because<br/>of missing space?"}
  B -->|yes| C{"Would a new node of a<br/>pool help, and is the<br/>maximum not reached?"}
  C -->|yes| D["Add a node"]
  C -->|no| E["Do nothing.<br/>Pod stays Pending"]
  B -->|no| F{"Node little used for a while,<br/>and its pods fit elsewhere?"}
  F -->|yes| G["Drain and remove it"]
  F -->|no| H["Do nothing"]
```

**How to read it**

1. The autoscaler does not look at the CPU load. It looks at pods that find **no place**.
2. It first simulates if a new node would really help. A pod with a wrong label never fits, however many nodes you add.
3. Removing is careful: only after some time, and only if all pods find another place.
4. A high CPU load without Pending pods is the work of the HPA, not of this tool.

## 10.9 Lab 10G: Karpenter Provider for OCI (paid, advanced)

> **Time:** about 1 h 15 min, and 15 min of it is waiting
>
> **What we do:** You try the newer way: nodes without node pools.
>
> **Why:** Karpenter picks the right machine for the waiting pods, and not only one more of the same.
>
> **How:** Rights, a Helm chart, and two objects that say which machines are allowed.
>
> **You are done when:** A waiting pod leads to a new instance that belongs to no pool.

Karpenter creates the nodes your pods need without node pools. The OCI provider (KPO) became generally available in 2026.

1. Grant the Karpenter service account these permissions with the workload policy pattern above: `manage instance-family`, `manage volumes`, `manage volume-attachments`, `manage virtual-network-family`, `inspect compartments`.
2. Create the dynamic group and `CLUSTER_JOIN` policy from [Module 7](07-self-managed-nodes.md).
3. Install the chart. Pick a chart version that supports your Kubernetes version.

```bash
helm repo add karpenter-provider-oci https://oracle.github.io/karpenter-provider-oci/charts && helm repo update
helm search repo karpenter-provider-oci/karpenter --versions
API_IP=$(oci ce cluster get --cluster-id "$CLUSTER_ID" --query 'data.endpoints."private-endpoint"' --raw-output | cut -d: -f1)
helm install karpenter karpenter-provider-oci/karpenter --namespace karpenter --create-namespace \
  --version <chart-version> \
  --set settings.clusterCompartmentId="$COMPARTMENT_ID" --set settings.vcnCompartmentId="$COMPARTMENT_ID" \
  --set settings.apiserverEndpoint="$API_IP" --set settings.ociVcnIpNative=true
```

**What each line does**

- `helm repo add ... && helm repo update`: tells Helm where the chart is.
- `helm search repo ... --versions`: lists the versions. Choose one for the next command.
- `API_IP=$(...)`: the private address of the API server. New nodes must find it.
- `helm install karpenter ... --set ...`: installs it. The settings say in which compartment and network it may create machines.

```yaml
# karpenter.yaml
apiVersion: karpenter.sh/v1
kind: NodePool
metadata: {name: general}
spec:
  template:
    spec:
      expireAfter: 720h
      nodeClassRef: {group: oci.oraclecloud.com, kind: OCINodeClass, name: general}
      requirements:
        - {key: karpenter.sh/capacity-type, operator: In, values: [on-demand]}
        - {key: oci.oraclecloud.com/instance-shape, operator: In, values: [VM.Standard.E4.Flex, VM.Standard.E5.Flex]}
  disruption:
    consolidationPolicy: WhenEmpty
    consolidateAfter: 10m
  limits: {cpu: 16, memory: 64Gi}
---
apiVersion: oci.oraclecloud.com/v1beta1
kind: OCINodeClass
metadata: {name: general}
spec:
  shapeConfigs:
    - {ocpus: 1, memoryInGbs: 8}
    - {ocpus: 2, memoryInGbs: 16}
  volumeConfig:
    bootVolumeConfig:
      imageConfig:
        imageType: OKEImage
        imageFilter: {osFilter: "Oracle Linux", osVersionFilter: "8"}
  networkConfig:
    primaryVnicConfig:
      subnetConfig: {subnetId: "<worker-subnet-ocid>"}
    secondaryVnicConfigs:
      - subnetConfig: {subnetId: "<pod-subnet-ocid>"}
        ipCount: 16
```

**The important lines**

- `kind: NodePool ... requirements`: which machines are allowed. Karpenter chooses from this list.
- `expireAfter: 720h`: each node is replaced after 30 days, so it never gets old.
- `consolidationPolicy: WhenEmpty`: removes nodes without pods after 10 minutes.
- `limits: {cpu: 16, memory: 64Gi}`: the most it may create in total. This protects your budget.
- `kind: OCINodeClass`: the OCI part: sizes, image and subnets.

`secondaryVnicConfigs` describes the pod network of VCN-native clusters. `ipCount` is the number of pod addresses on that VNIC. Leave the whole block out for flannel, and set `settings.ociVcnIpNative=false`. The image filter always selects a current OKE image. For production, use a fixed `imageId`, so a new image does not replace all nodes by surprise. See the [OCINodeClass guide](https://github.com/oracle/karpenter-provider-oci/blob/main/docs/guide/ocinodeclass.md). Always set `limits`, because without them a bug in a deployment can create an unlimited bill.

| | Cluster Autoscaler | Karpenter |
|---|---|---|
| Works with | Node pools that you define | No pools. Creates single instances |
| Chooses the shape | No, the pool decides | Yes, from your allowed list |
| Removes waste | Removes empty or little used nodes | Also replaces nodes with cheaper ones (*consolidation*) |
| Node upgrades | By node pool | *Drift*: replaces nodes that no longer match the class |
| Node type in OKE | Managed | Self-managed |

**Choosing:** use Cluster Autoscaler for a few predictable pools. Use Karpenter for varied workloads, many shapes, or cost optimization. Do not let both manage the same nodes.

## 10.10 Add-ons

*Time: about 10 min*

| Type | Examples |
|---|---|
| Essential | CoreDNS, kube-proxy, the CNI plugin, ObservabilityAgent, NodeProblemDetector |
| Optional | Certificate Manager, Cluster Autoscaler, Istio, Metrics Server, Native Ingress Controller, NVIDIA and AMD GPU components, Database Operator, WebLogic Operator |

On enhanced clusters Oracle can **update add-ons automatically**, or you can pin a version. On basic clusters you cannot manage them in this way.

```bash
oci ce addon-option list --kubernetes-version "$K8S_VERSION" --query 'data[].name'
oci ce cluster list-addons --cluster-id "$CLUSTER_ID" --query 'data[].{name:name,state:"lifecycle-state",version:"current-installed-version"}' --output table
oci ce cluster install-addon --cluster-id "$CLUSTER_ID" --addon-name CertManager      # not needed again if you did Lab 8G
oci ce cluster disable-addon --cluster-id "$CLUSTER_ID" --addon-name ClusterAutoscaler --is-remove-existing-add-on true --force
```

**What each line does**

- `oci ce addon-option list ...`: which add-ons exist for your version.
- `oci ce cluster list-addons ...`: which ones are installed, with status and version.
- `oci ce cluster install-addon ... CertManager`: installs one.
- `oci ce cluster disable-addon ... --is-remove-existing-add-on true`: switches one off **and** removes its programs.

| Method | Good | Bad |
|---|---|---|
| **Automatic updates** | Always supported, no work | A change can come at any time |
| **Chosen version** | You test first | You must update before support ends |

**Configuration.** An add-on accepts only the documented key and value pairs, given as JSON as in the autoscaler lab. Settings that almost all add-ons share are `nodeSelectors`, `tolerations`, `affinity`, `numOfReplicas`, `rollingUpdate` and container resources. Do not edit an add-on's Deployment with `kubectl`, because OKE restores it.

**Some add-ons need others.** Metrics Server and the native ingress controller need cert-manager. If you installed cert-manager yourself, the add-on's `skipAddonDependenciesCheck` setting tells OKE not to look for its own.

**Disable or remove?** With `--is-remove-existing-add-on false`, OKE stops managing the component but leaves it running. With `true`, it deletes it.

Pinning gives control, but the version falls out of support. Put a calendar reminder on every pinned add-on. Check add-on names with the first command, since the CLI is case-sensitive.

## 10.11 Lab 10H: DNS

> **Time:** about 20 min
>
> **What we do:** You send questions for a company domain to the company's own DNS server.
>
> **Why:** Programs in the cluster often need names that only the company network knows.
>
> **How:** You add a small file to the settings of CoreDNS and restart it.
>
> **You are done when:** `nslookup` of a cluster name still works after the change.

### How names are resolved

1. A pod sends every query to the `kube-dns` service address.
2. CoreDNS answers names under `cluster.local` itself.
3. It forwards all other names to the resolver of the node, which is the **VCN resolver**. Private DNS zones and VCN host names therefore work in pods.

**The `ndots` effect.** Pods have the setting `ndots:5`. For a name with fewer than five dots, such as `api.example.com`, the pod first tries `api.example.com.demo.svc.cluster.local` and other endings. One call can become several queries. For busy external calls, end the name with a dot (`api.example.com.`), or set `dnsConfig` with `ndots: "2"`.

**For company DNS** you have two choices: forward in CoreDNS, as below, which affects only this cluster, or create a *forwarding endpoint* in the VCN resolver, which serves the whole VCN.

**Forward a private domain** to your own DNS server:

```yaml
# coredns-custom.yaml
apiVersion: v1
kind: ConfigMap
metadata: {name: coredns-custom, namespace: kube-system}
data:
  corp.server: |
    corp.example.com {
        forward . 10.1.0.53
    }
```

**The important lines**

- `name: coredns-custom, namespace: kube-system`: CoreDNS reads exactly this name.
- `corp.example.com { forward . 10.1.0.53 }`: "send all questions about this domain to that server." All others go the normal way.

```bash
kubectl apply -f coredns-custom.yaml
kubectl delete pod -n kube-system -l k8s-app=kube-dns
kubectl run dns --rm -it --restart=Never --image=docker.io/library/busybox:1.37 -- nslookup kubernetes.default.svc.cluster.local
```

**What each line does**

- `kubectl apply -f coredns-custom.yaml`: stores the setting.
- `kubectl delete pod -n kube-system -l k8s-app=kube-dns`: starts CoreDNS again, so that it reads the setting. New pods come by themselves.
- `kubectl run dns --rm -it ... nslookup kubernetes.default...`: checks that normal names still work.

Do not edit the main `coredns` ConfigMap. OKE overwrites it. Keys must end in `.server`.

**ExternalDNS** creates records in OCI DNS from Services and Ingresses. **NodeLocal DNSCache** reduces latency and CoreDNS load in big clusters.

In big clusters, scale CoreDNS with the add-on settings `nodesPerReplica` and `minReplica`, and spread its pods over failure domains. Slow DNS looks like a slow application, so check it early.

**Picture: two kinds of names**

```mermaid
flowchart LR
  P["Pod asks for a name"] --> C["CoreDNS"]
  C -->|"web.shop.svc.cluster.local"| K["Answer from<br/>Kubernetes data"]
  C -->|"example.com"| V["VCN resolver"] --> I["Internet DNS"]
  C -->|"db.corp.local,<br/>if you set it up"| O["DNS server of<br/>your company"]
```

**How to read it**

1. Every question goes to CoreDNS first.
2. It knows names inside the cluster itself. The answer comes from the list of Services.
3. Other names go to the resolver of the VCN, and from there to the internet.
4. For names of your company you add the third way in the ConfigMap `coredns-custom`.
5. Test both kinds. If only external names fail, CoreDNS works, and the problem is behind it.

## 10.12 Namespaces, quotas and defaults

*Time: about 5 min*

> **What we do:** You limit what one team can use in the cluster.
>
> **Why:** One wrong number, such as 100 replicas, could take the space of all others or create ten paid load balancers.
>
> **How:** A *quota* limits the whole namespace. A *limit range* gives default values to each container.
>
> **You are done when:** `describe quota` shows used and allowed values.

Shared clusters need limits, or one team can use everything.

```yaml
# quota.yaml
apiVersion: v1
kind: ResourceQuota
metadata: {name: team, namespace: demo}
spec:
  hard: {requests.cpu: "2", requests.memory: 4Gi, limits.memory: 8Gi, pods: "20", services.loadbalancers: "1", persistentvolumeclaims: "2"}
---
apiVersion: v1
kind: LimitRange
metadata: {name: defaults, namespace: demo}
spec:
  limits:
    - type: Container
      defaultRequest: {cpu: 50m, memory: 64Mi}
      default: {memory: 256Mi}
```

**The important lines**

- `kind: ResourceQuota`: the limit for the **whole** namespace, for example at most one load balancer.
- `kind: LimitRange`: default values for each container that sets none itself.

```bash
kubectl apply -f quota.yaml
kubectl -n demo describe quota team
```

**What each line does**

- `kubectl apply -f quota.yaml`: switches both on. Running pods are not touched.
- `kubectl -n demo describe quota team`: `Used` and `Hard` side by side.

`services.loadbalancers` is a simple and effective cost control.

### Admission controllers

After RBAC allows a request, **admission controllers** can change or refuse it. `ResourceQuota` and `LimitRange` above are two of them. OKE selects the built-in set for each Kubernetes version, and you cannot change it. You can add your own rules with webhooks or `ValidatingAdmissionPolicy`. Never let your rules match `kube-system`, because they could block OKE's own components and stop a cluster upgrade.

### Protection against too many objects

A script with an error can create thousands of pods or Secrets and overload the control plane. In clusters with **ten or fewer worker nodes**, OKE therefore installs the webhook `oke-resource-leak-protection.cluster.com`. It refuses new objects above 10,000 pods or 2,000 Secrets. The error message begins with `OKE resource leak protection was engaged`. Normally, look for the program that creates the objects. If you really need so many, the [documentation](https://docs.oracle.com/en-us/iaas/Content/ContEng/Tasks/contengprotectingclustersfromresourceleaks.htm) shows how to turn it off.

## Common problems

| Symptom | Fix |
|---|---|
| HPA shows `<unknown>` | Install Metrics Server, and give the containers a CPU request |
| The Cluster Autoscaler adds no node | Pods without requests, maximum reached, service limit, or a selector that no pool satisfies |
| `exceeded quota` when you create a Service or pod | A `ResourceQuota` in the namespace. See it with `kubectl -n demo describe quota` |
| Node pool shows **Needs attention** | A PDB blocks the drain, or a node could not be created. Read `node-error` |
| Nodes with a custom cloud-init script never join | The script does not run the OKE init script |

## Key points to remember

*Time: about 5 min*

- HPA changes the number of pods, VPA their size, and the node autoscaler the number of machines.
- Without correct requests, no autoscaler works well.
- Cordon, drain, then remove. Never just terminate a node.
- A PDB protects against planned work, not against a crash.
- Preemptible nodes only for work that can be interrupted.
- Changes to a node pool usually affect only **new** nodes.
- Leave pools that an autoscaler manages to the autoscaler.

## Skill check

*Time: about 10 min*

1. You update the image of a node pool. What happens to running nodes?
2. HPA shows `<unknown>` for CPU. Name two causes.
3. Why keep a node pool outside the Cluster Autoscaler?
4. What must every custom cloud-init script do?
5. A drain never completes. What do you check?
6. Which ConfigMap do you use to customize CoreDNS?
7. Which capacity type can be taken away at any time?

<details>
<summary>Answers</summary>

1. Nothing. Only new or cycled nodes use the new image.
2. Metrics Server is missing, or the containers have no CPU request.
3. So critical pods, including the autoscaler, always have a place to run.
4. Fetch and run the OKE init script.
5. PodDisruptionBudgets, pods without a controller, and pods with local data.
6. `coredns-custom`.
7. Preemptible.

</details>

## Clean up

*Time: about 15 min*

Do this before Module 11. The quota would block later labs, and the extra pools cost money.

```bash
source ~/oke-course/env.sh && cd ~/oke-course
for F in quota.yaml hpa.yaml vpa.yaml coredns-custom.yaml; do
  if [ -f "$F" ]; then kubectl delete -f "$F" --ignore-not-found; fi
done
# The pools from Lab 10B, if you created them
for P in pool-spot pool-reserved; do
  ID=$(oci ce node-pool list -c "$COMPARTMENT_ID" --cluster-id "$CLUSTER_ID" --name "$P" --query 'data[0].id' --raw-output)
  if [ -n "$ID" ] && [ "$ID" != "null" ]; then oci ce node-pool delete --node-pool-id "$ID" --force --wait-for-state SUCCEEDED --wait-for-state FAILED; fi
done
oci compute capacity-reservation list -c "$COMPARTMENT_ID" --query 'data[].{name:"display-name",id:id}' --output table
# Only if you did Lab 10F: the upgrade labs change the pool, so remove the autoscaler first
oci ce cluster disable-addon --cluster-id "$CLUSTER_ID" --addon-name ClusterAutoscaler --is-remove-existing-add-on true --force
```

**What each line does**

- `source ~/oke-course/env.sh && cd ~/oke-course`: loads your settings.
- `for F in ...; do if [ -f "$F" ]; ... done`: deletes the objects of each file that exists.
- `for P in pool-spot pool-reserved; do ... done`: looks for each extra pool and deletes it, if it is there.
- `oci compute capacity-reservation list ...`: shows a reservation that would still cost money.
- `oci ce cluster disable-addon ... ClusterAutoscaler ...`: removes the autoscaler, so that it does not work against the upgrade labs.

- **Reservation:** you pay for it also when nothing uses it. If the list shows one, delete it with the command from Lab 10B.
- **Karpenter:** first run `kubectl delete -f karpenter.yaml` and wait until its instances have gone in the Console. Only then run `helm uninstall karpenter -n karpenter`. In the other order, the instances stay and cost money.
- **Vertical Pod Autoscaler:** `(cd autoscaler/vertical-pod-autoscaler && ./hack/vpa-down.sh)`.
- **Keep** the Metrics Server and the namespace `demo`.

## References

- [Modifying node pools](https://docs.oracle.com/en-us/iaas/Content/ContEng/Tasks/contengmodifyingnodepool.htm)
- [Cloud-init scripts](https://docs.oracle.com/en-us/iaas/Content/ContEng/Tasks/contengusingcustomcloudinitscripts.htm)
- [Capacity types](https://docs.oracle.com/en-us/iaas/Content/ContEng/Tasks/contengmanagingcapacitytypes.htm)
- [Cluster Autoscaler](https://docs.oracle.com/en-us/iaas/Content/ContEng/Tasks/contengusingclusterautoscaler.htm)
- [Karpenter Provider for OCI](https://docs.oracle.com/en-us/iaas/Content/ContEng/Tasks/conteng-kpo.htm)
- [Cluster add-ons](https://docs.oracle.com/en-us/iaas/Content/ContEng/Tasks/contengintroducingclusteraddons.htm)
- [Configuring DNS](https://docs.oracle.com/en-us/iaas/Content/ContEng/Tasks/contengconfiguringdnsserver.htm)
