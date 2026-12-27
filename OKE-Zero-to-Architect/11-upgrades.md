# Module 11: Upgrades and Life Cycle

**Level:** Advanced · **Cost:** Works on a basic cluster. Node cycling needs an enhanced cluster · **MyLearn module covered:** 10 (upgrading control plane and worker nodes)

Previous: [Module 10: Administration and scaling](10-administration-and-scaling.md) · [Course home](README.md) · Next: [Module 12: Observability](12-observability.md)

> **Before you start.** You need: a cluster that is **not** on the newest version, so that there is something to upgrade. Best with the application `demo` from Lab 8B, so that you can see that it keeps running.
>
> First load your settings with `source ~/oke-course/env.sh`. Quick check: `kubectl version`. If something is missing, see [Come back after a break](00-setup-accounts-and-cost.md#08-come-back-after-a-break).

## Learning objectives

After this module you can:

- Plan and run a Kubernetes upgrade with no downtime
- Choose between the worker upgrade methods
- Patch node images, roll back workers and rotate cluster credentials

## Time plan

**Total time.** First round: **2 h 25 min** in 2 sessions · Second round: **+2 h 10 min**

| Part | Time | Round | Session |
|---|---|---|---|
| Start from zero | 10 min | First | 1 |
| 11.1 Rules | 5 min | First | 1 |
| 11.2 Pre-upgrade checklist | 10 min | First | 1 |
| 11.3 Lab 11A: Upgrade the control plane | 40 min | First | 1 |
| 11.4 Worker upgrade methods | 5 min | First | 1 |
| 11.5 Lab 11B: Out of place (any cluster, recommended to learn first) | 1 h | First | 2 |
| 11.6 Lab 11C: Node cycling (enhanced) | 50 min | Second |  |
| 11.7 Lab 11D: In place, manual (basic cluster) | 1 h | Second |  |
| 11.8 Patching node images | 5 min | Second |  |
| 11.9 Rolling back workers | 5 min | Second |  |
| 11.10 Rotating cluster credentials | 5 min | Second |  |
| 11.11 Blue/green clusters | 5 min | Second |  |
| Key points to remember | 5 min | First | 2 |
| Skill check | 10 min | First | 2 |

The times are estimates for a first try. [How to use them](README.md#how-much-time-you-need).

## Start from zero

*Time: about 10 min*

**Before this module:** drain and PDB ([Module 10](10-administration-and-scaling.md)), control plane and nodes ([Module 3](03-kubernetes-basics.md)).

### The problem

Kubernetes brings out a new version about three times a year, and support for old versions ends. A cluster that is never upgraded gets no security fixes. But you cannot close the shop for the upgrade.

### How to read a version

```text
v1 . 36 . 1
|    |    patch: corrections, low risk
|    minor: new functions, and old ones may disappear
major
```

### The idea: repair the plane while flying

You do not change everything at once. First the brain (control plane), then the machines one by one. While one machine is replaced, its pods run on others. This only works if:

- each application has at least two copies,
- they are on different nodes,
- a PDB says how many must stay,
- the readiness probe tells the truth.

**Picture: the order of an upgrade**

```mermaid
flowchart LR
  A["Check: APIs,<br/>PDBs, backups"] --> B["Test cluster"] --> C["Control plane<br/>1.36 to 1.37"] --> D["Add-ons"] --> E["Node pool 1"] --> F{"Everything<br/>healthy?"}
  F -->|yes| G["Other pools"]
  F -->|no| H["Stop. Workers can<br/>go back to 1.36"]
```

**How to read it**

1. More than half of the work is before the upgrade itself.
2. The control plane is a door in one direction: there is no arrow back to 1.36.
3. The workers follow later. The mixed state is permitted, so you have time to look.
4. One pool goes first. If something is wrong, it concerns only a part of the applications.

### New words

| Word | Meaning |
|---|---|
| **Version skew** | The permitted difference between the control plane and the nodes |
| **Deprecated API** | An old object version that will be removed. Your YAML must be changed first |
| **In place** | The same node pool gets new nodes or disks |
| **Out of place** | You make a new pool, move the pods, and delete the old one |
| **Node cycling** | OKE replaces the nodes automatically, one after the other |
| **Rollback** | Go back to the version before. Not possible for the control plane |
| **Blue/green** | Two complete clusters. You switch the traffic from the old to the new |

## 11.1 Rules

*Time: about 5 min*

1. **Control plane first**, then workers.
2. Upgrade one minor version at a time: 1.35 → 1.36 → 1.37.
3. A control plane upgrade **cannot be undone**. Test elsewhere first.
4. Workers may be up to three minor versions behind the control plane, but never ahead.
5. An unsupported version gets no fixes. Three minors are supported, so plan **two or three upgrades every year**.

### How versions work

A version such as `v1.36.6` has a major (1), minor (36) and patch (6) number. Patch releases contain only fixes. Minor releases add features and remove old APIs. In OKE a version that ends in `.0` is a **preview** and is not for production.

OKE supports the three newest minor versions. When a new one arrives, the oldest stays supported for at least 30 more days. An unsupported cluster keeps running, but you get no fixes, and you may have to upgrade before Oracle can help you. Do not plan with this grace time.

**What the control plane upgrade checks.** Before it starts, OKE compares the new version with the nodes **and with the version configured on each node pool**. A forgotten empty pool with an old version can block the upgrade.

There are two different jobs:

| Job | Changes |
|---|---|
| **Upgrade** | Kubernetes version |
| **Update** | Node image, shape or settings at the same version. This is how you patch the OS |

## 11.2 Pre-upgrade checklist

*Time: about 10 min*

- [ ] Read the [OKE version notes](https://docs.oracle.com/en-us/iaas/Content/ContEng/Concepts/contengaboutk8sversions.htm) and the Kubernetes changelog
- [ ] Find deprecated APIs (see below)
- [ ] Check compatibility: ingress controller, CNI, cert-manager, operators, Karpenter, admission webhooks
- [ ] Every important workload has two or more replicas, a readiness probe and a sensible PodDisruptionBudget
- [ ] All nodes are `Ready`
- [ ] Spare capacity and service limits allow extra nodes
- [ ] Backups of data and manifests exist and have been restored at least once
- [ ] The same upgrade already worked in a test cluster

```bash
source ~/oke-course/env.sh
oci ce cluster get --cluster-id "$CLUSTER_ID" --query 'data.{current:"kubernetes-version",available:"available-kubernetes-upgrades"}'
kubectl get --raw /metrics | grep apiserver_requested_deprecated_apis
kubectl get validatingwebhookconfigurations,mutatingwebhookconfigurations
kubectl get pdb -A
```

**What each line does**

- `source ~/oke-course/env.sh`: loads your settings.
- `oci ce cluster get ... "available-kubernetes-upgrades"`: your version, and those you can go to next.
- `kubectl get --raw /metrics | grep apiserver_requested_deprecated_apis`: has any program used an API that will be removed? The API server counts it. **No line is good news**.
- `kubectl get validatingwebhookconfigurations,mutatingwebhookconfigurations`: programs that are asked before each change. If one of them is down, it can block the upgrade.
- `kubectl get pdb -A`: look at `ALLOWED DISRUPTIONS`. A `0` will stop the drain of a node.

Also try [pluto](https://github.com/FairwindsOps/pluto) or [kubent](https://github.com/doitintl/kube-no-trouble) on your manifests.

## 11.3 Lab 11A: Upgrade the control plane

> **Time:** about 40 min, and 20 min of it is waiting
>
> **What we do:** You give the control plane a new Kubernetes version.
>
> **Why:** Old versions get no more security fixes, and OKE supports each one only for a limited time.
>
> **How:** One command. Oracle replaces its own machines one after the other.
>
> **You are done when:** `kubectl version` shows the new server version, and your application never stopped.

Your `env.sh` from Module 0 starts one version behind the newest, so there is something to upgrade. If the list in 11.2 shows no available upgrade, your cluster is already on the newest version. Then read the labs now, and do them when OKE releases the next one, or build a test cluster with an older `K8S_VERSION`.

```bash
export NEW=<one-of-the-available-upgrades>     # for example v1.37.1
oci ce cluster update --cluster-id "$CLUSTER_ID" --kubernetes-version "$NEW" \
  --wait-for-state SUCCEEDED --wait-for-state FAILED
kubectl version
kubectl get nodes      # workers still run the old version, and applications keep running
```

**What each line does**

- `export NEW=<...>`: one version from the list above. You can only go up, and one minor version at a time.
- `oci ce cluster update ... --kubernetes-version "$NEW"`: starts the upgrade of the control plane. **There is no way back**.
- `kubectl version`: the server has the new version.
- `kubectl get nodes`: the workers still have the old one. This is allowed, and the next labs change it.

Watch your application during this step with a loop such as `while sleep 1; do curl -so /dev/null -w '%{http_code}\n' http://<lb-ip>; done`.

## 11.4 Worker upgrade methods

*Time: about 5 min*

| Method | How | Cluster | Good | Bad |
|---|---|---|---|---|
| **Cycle: replace boot volume** | OKE replaces the boot volume of each node | Enhanced | Keeps the instance and its IP. Useful for bare metal and scarce capacity | Capacity drops during work |
| **Cycle: replace nodes** | OKE adds new nodes and removes old ones | Enhanced | Automated, with surge capacity | Needs spare capacity |
| **In place, manual** | Update the pool, then remove nodes one by one | Any | Works on basic clusters | Manual |
| **Out of place** | New pool, move pods, delete old pool | Any | Easiest rollback | Double capacity for a while |
| Virtual nodes | Automatic with the control plane. For changed pool settings: cycling ([Module 6](06-virtual-nodes.md)) | Enhanced | No work | Less control |
| Self-managed | Replace instances yourself | Enhanced | | Manual |

## 11.5 Lab 11B: Out of place (any cluster, recommended to learn first)

> **Time:** about 1 h, and 25 min of it is waiting
>
> **What we do:** You build new nodes next to the old ones, and move the work over.
>
> **Why:** It is the safest way: until the end you can go back.
>
> **How:** New pool, close the old nodes, move the pods, check, delete the old pool.
>
> **You are done when:** All pods run on nodes with the new version.

```bash
IMG=$(oke_image "$NEW")
```

**What each line does**

- `IMG=$(oke_image "$NEW")`: finds the node image for the new version.

1. Create `pool-new` with the Lab 4B node pool command, using `--kubernetes-version "$NEW"` and the new image. On the free profile, first scale the old pool to 1 and create the new one with size 1.
2. Move the workloads:

```bash
OLD_NODES=$(kubectl get nodes -l pool=main -o json | \
  jq -r --arg v "$NEW" '.items[] | select(.status.nodeInfo.kubeletVersion != $v) | .metadata.name')
for n in $OLD_NODES; do kubectl cordon "$n"; done
for n in $OLD_NODES; do kubectl drain "$n" --ignore-daemonsets --delete-emptydir-data --timeout=10m; done
kubectl get pods -A -o wide
```

**What each line does**

- `OLD_NODES=$(kubectl get nodes ... | jq -r --arg v "$NEW" ...)`: a list of all nodes that do *not* have the new version.
- `for n in $OLD_NODES; do kubectl cordon "$n"; done`: closes **all** old nodes first. Otherwise pods would move from one old node to the next old one.
- `for n in $OLD_NODES; do kubectl drain "$n" ...; done`: empties them one after the other.
- `kubectl get pods -A -o wide`: check: the pods are on the new nodes.

If drain reports pods "that declare no controller", see [Module 10](10-administration-and-scaling.md): delete those standalone lab pods first.

3. Check the application, then delete the old pool: `oci ce node-pool delete --node-pool-id <old-pool-ocid> --force`.

**Rollback:** until step 3, uncordon the old nodes and drain the new ones.

## 11.6 Lab 11C: Node cycling (enhanced)

> **Time:** about 50 min, and 25 min of it is waiting
>
> **What we do:** You let OKE replace the nodes by itself.
>
> **Why:** With 50 nodes nobody wants to do it by hand.
>
> **How:** You set the goal and how many nodes may be replaced at once.
>
> **You are done when:** `kubectl get nodes` shows only the new version.

First set the target, then cycle. `NODE_POOL_ID` must be the pool you want to change:

```bash
IMG=$(oke_image "$NEW")
oci ce node-pool update --node-pool-id "$NODE_POOL_ID" --force \
  --kubernetes-version "$NEW" \
  --node-source-details "{\"sourceType\":\"IMAGE\",\"imageId\":\"$IMG\"}" \
  --node-pool-cycling-details '{"isNodeCyclingEnabled":true,"cycleModes":["INSTANCE_REPLACE"],"maximumSurge":"1","maximumUnavailable":"0"}' \
  --wait-for-state SUCCEEDED --wait-for-state FAILED
kubectl get nodes -w
```

**What each line does**

- `IMG=$(oke_image "$NEW")`: the image for the new version.
- `oci ce node-pool update ... --kubernetes-version ... --node-source-details ...`: the goal: new version and new image.
- `--node-pool-cycling-details '{...}'`: the way: replace instances, one extra node, and never one missing.
- `kubectl get nodes -w`: watch it. New nodes come, old ones go.

| Setting | Meaning |
|---|---|
| `maximumSurge` | Extra nodes allowed during the work. Higher is faster but needs capacity |
| `maximumUnavailable` | Nodes that can be out of service at once. Higher is faster but riskier |

| Rule | `INSTANCE_REPLACE` | `BOOT_VOLUME_REPLACE` |
|---|---|---|
| Default | Surge 1, unavailable 0 | Unavailable 1 |
| Not allowed | Both values 0 | Unavailable 0 |
| Percentages | Rounded up | Rounded up |
| Node name, address and OCID | New | **The same** |
| Data on the boot volume | Lost | Lost |
| Can change the shape | Yes | No |

**Work through one cycle.** With 3 nodes, surge 1 and unavailable 0, OKE adds node 4, waits until it is ready, drains node 1, deletes it, and repeats. The capacity never falls below 3. With surge 0 and unavailable 1, no extra node is needed, but capacity falls to 2.

**Picture: node cycling with surge 1**

```mermaid
flowchart LR
  A["old 1<br/>old 2<br/>old 3"] --> B["old 1<br/>old 2<br/>old 3<br/>+ new 4"] --> C["drain old 1<br/>old 2<br/>old 3<br/>new 4"] --> D["old 2<br/>old 3<br/>new 4"] --> E["... repeat ..."] --> F["new 4<br/>new 5<br/>new 6"]
```

**How to read it**

1. Each box is a moment. Count the working nodes in it.
2. There are never fewer than three. The new node comes **before** an old one leaves.
3. For this, a fourth node must be possible: service limit, capacity and addresses.
4. At the end all nodes are new. Their names have changed, too.

**Animation: node cycling, surge 1**

Compare the old nodes above and the new nodes below.

![Animation: Node cycling, surge 1](images/cycling.gif)

<details>
<summary>The steps as text</summary>

1. Three old nodes. The number of working nodes must not fall below three.
2. A new node starts first, with the new version.
3. It is Ready. For a moment there are four working nodes.
4. Node 1 is drained: its pods move to nodes with free space.
5. The empty node 1 is deleted. Then it is the turn of node 2.
6. At the end node 3 is replaced as well. All nodes are new, and the shop stayed open.

</details>

**If a cycle fails,** the usual reason is a PodDisruptionBudget. The pool then has a mix of old and new nodes, which is safe. Repair the reason and start again. Only the remaining old nodes are replaced.

Use `"cycleModes":["BOOT_VOLUME_REPLACE"]` with `maximumUnavailable` of at least 1 to keep the same instances.

**Single node actions:**

```bash
oci ce cluster replace-boot-volume-cluster-node --cluster-id "$CLUSTER_ID" --node-id <instance-ocid>
oci ce cluster reboot-cluster-node --cluster-id "$CLUSTER_ID" --node-id <instance-ocid>
```

**What each line does**

- `oci ce cluster replace-boot-volume-cluster-node ...`: the same machine gets a fresh system disk.
- `oci ce cluster reboot-cluster-node ...`: only a restart. OKE empties the node first.

## 11.7 Lab 11D: In place, manual (basic cluster)

> **Time:** about 1 h, and 25 min of it is waiting
>
> **What we do:** You replace the nodes one by one in the same pool.
>
> **Why:** A basic cluster has no automatic way. And you see what the automatic way does inside.
>
> **How:** Change the pool first, then empty and delete each old node. The pool makes a new one.
>
> **You are done when:** The same as above, and never more than one node was missing.

```bash
IMG=$(oke_image "$NEW")
oci ce node-pool update --node-pool-id "$NODE_POOL_ID" --force --kubernetes-version "$NEW" \
  --node-source-details "{\"sourceType\":\"IMAGE\",\"imageId\":\"$IMG\"}"
# For each old node, one at a time:
kubectl drain <node> --ignore-daemonsets --delete-emptydir-data
oci ce node-pool delete-node --node-pool-id "$NODE_POOL_ID" --node-id <instance-ocid> --is-decrement-size false --force
kubectl get nodes -w     # wait for the replacement to be Ready before the next one
```

**What each line does**

- `IMG=$(oke_image "$NEW")`, `oci ce node-pool update ...`: tells the pool the new version. Existing nodes stay as they are.
- `kubectl drain <node> ...`: empties one old node.
- `oci ce node-pool delete-node ... --is-decrement-size false`: deletes it. `false` keeps the size, so the pool makes a new node with the **new** version.
- `kubectl get nodes -w`: wait for `Ready` before you take the next one.

### After the upgrade: update your settings

`env.sh` still holds the old version, and after Lab 11B also the OCID of the deleted pool. Later labs read both. The last line of a variable wins, so add the new values:

```bash
echo "export K8S_VERSION=\"$NEW\"" >> ~/oke-course/env.sh
# Only after Lab 11B:
NODE_POOL_ID=$(oci ce node-pool list -c "$COMPARTMENT_ID" --cluster-id "$CLUSTER_ID" --name pool-new --query 'data[0].id' --raw-output)
echo "export NODE_POOL_ID=\"$NODE_POOL_ID\"" >> ~/oke-course/env.sh
source ~/oke-course/env.sh && echo "$K8S_VERSION $NODE_POOL_ID"
```

**What each line does**

- `echo "export K8S_VERSION=..." >> ~/oke-course/env.sh`: adds the new version at the end of the file.
- `NODE_POOL_ID=$(oci ce node-pool list ... --name pool-new ...)`, `echo ... >> env.sh`: finds and saves the new pool.
- `source ~/oke-course/env.sh && echo ...`: loads the file and shows both values, as a check.

## 11.8 Patching node images

*Time: about 5 min*

Oracle publishes new OKE images regularly with security fixes. Do not run `dnf update` on nodes as your normal process, because the change is lost when a node is replaced. Point the pool at the newest image and cycle it. Do this monthly, and faster for critical vulnerabilities.

## 11.9 Rolling back workers

*Time: about 5 min*

If the new version causes problems, a managed node pool can return to a version that is still supported and within the skew rule. Set the older version and image, then replace nodes with the same methods. The control plane stays on its new version.

## 11.10 Rotating cluster credentials

*Time: about 5 min*

Cluster root certificates **expire after five years**. Rotation issues new ones, and has a period in which both old and new work.

```bash
oci ce cluster start-credential-rotation --cluster-id "$CLUSTER_ID" --auto-completion-delay-duration P5D
# During the 5 days: replace or cycle ALL nodes, and regenerate every kubeconfig and CI token
oci ce cluster complete-credential-rotation --cluster-id "$CLUSTER_ID"
```

**What each line does**

- `oci ce cluster start-credential-rotation ... P5D`: creates new certificates. For 5 days (`P5D`) old and new ones work.
- `oci ce cluster complete-credential-rotation ...`: ends it early. The old ones are then invalid at once, so do it only when all nodes and access files are new.

| Point | Detail |
|---|---|
| When | Any time. OKE also tries it by itself when 90 days remain |
| Condition | All nodes are `Ready` |
| Delay | You choose 1 to 90 days for the period with both certificates |
| Affected | Nodes, kubeconfig files, CI tokens, monitoring systems and everything that has stored the CA certificate |

If nodes or clients still use the old CA when rotation completes, they lose access. Record the creation date of each cluster and plan this years ahead.

## 11.11 Blue/green clusters

*Time: about 5 min*

For large jumps or risky changes, build a new cluster from code, deploy with GitOps, shift traffic with DNS, and delete the old cluster. This is the only way to undo a control plane upgrade. It needs stateless clusters or replicated data ([Module 16](16-architect-design.md)).

**Picture: blue/green clusters**

```mermaid
flowchart TB
  U["Users"] --> D["DNS or load balancer<br/>with weights"]
  D -->|"100%, later 0%"| B["Blue cluster<br/>1.36, old"]
  D -->|"0%, later 100%"| G["Green cluster<br/>1.37, new"]
  B --> DB[("Same database")]
  G --> DB
  GIT["Git: the same<br/>applications"] --> B
  GIT --> G
```

**How to read it**

1. Both clusters run the same applications from the same Git repository.
2. The switch at the top decides who gets the users. Move it in small steps.
3. If green has a problem, turn the switch back. Nothing had to be repaired.
4. The database is outside both clusters. Without this, blue/green becomes very difficult.

## Common problems

| Symptom | Fix |
|---|---|
| Upgrade refuses to start | Nodes are not `Ready`, or more than one minor version was skipped |
| Node pool shows **Needs attention** | A PodDisruptionBudget blocks eviction |
| Pods fail with `no matches for kind` | An API was removed. Update the manifest or chart |
| `ErrImagePull` only on new nodes | Short image names (1.34 and later) or a missing pull secret |
| Applications crash only on 1.35 and later nodes | Old runtime without cgroups v2 support, such as an old Java version |

## Key points to remember

*Time: about 5 min*

- Control plane first, one minor version at a time. It cannot go back.
- Workers may be older than the control plane, never newer.
- Test in a non-production cluster first, and check for removed APIs.
- Replace nodes, do not repair them.
- An upgrade shows whether your applications are really highly available.

## Skill check

*Time: about 10 min*

1. What is upgraded first?
2. Can you downgrade the control plane?
3. Which method keeps the instance and its IP address?
4. How do you patch the node OS correctly?
5. What is the risk of `maximumUnavailable: 0` and `maximumSurge: 1` on a full tenancy?
6. When do cluster root certificates expire?

<details>
<summary>Answers</summary>

1. The control plane.
2. No.
3. Boot volume replacement.
4. Select a newer OKE image, then cycle or replace nodes.
5. It cannot create the extra node, so the operation stalls or fails.
6. After five years.

</details>

## References

- [About upgrading clusters](https://docs.oracle.com/en-us/iaas/Content/ContEng/Concepts/contengaboutupgradingclusters.htm)
- [Upgrading the control plane](https://docs.oracle.com/en-us/iaas/Content/ContEng/Tasks/contengupgradingk8smasternode.htm)
- [Upgrading worker nodes](https://docs.oracle.com/en-us/iaas/Content/ContEng/Tasks/contengupgradingk8sworkernode.htm)
- [Rotating credentials](https://docs.oracle.com/en-us/iaas/Content/ContEng/Tasks/contengrotatingcredentials.htm)
