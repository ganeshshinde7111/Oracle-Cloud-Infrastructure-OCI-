# Module 7: Self-Managed Nodes

**Level:** Advanced · **Cost:** Paid (enhanced cluster), plus a compute instance · **MyLearn module covered:** 7

Previous: [Module 6: Virtual nodes](06-virtual-nodes.md) · [Course home](README.md) · Next: [Module 8: Deployments and load balancing](08-deployments-and-load-balancing.md)

> **Before you start.** You need: an *enhanced* cluster from Lab 4B, and your SSH key.
>
> First load your settings with `source ~/oke-course/env.sh`. Quick check: `kubectl get nodes`. If something is missing, see [Come back after a break](00-setup-accounts-and-cost.md#08-come-back-after-a-break).

## Learning objectives

After this module you can:

- Explain when to bring your own compute instance to OKE
- Join an instance to a cluster and verify it
- Plan upgrades and removal

## Time plan

**Total time.** First round: **skip this module** · Second round: **+50 min** · Labs with extra cost: **+45 min**

| Part | Time | Round | Session |
|---|---|---|---|
| Start from zero | 5 min | Second |  |
| 7.1 Why use them | 10 min | Second |  |
| 7.2 Prerequisites | 5 min | Second |  |
| 7.3 Lab 7A: Join a node | 45 min | Extra cost |  |
| 7.4 Upgrade and remove | 10 min | Second |  |
| 7.5 RDMA cluster networks (reading) | 5 min | Second |  |
| Key points to remember | 5 min | Second |  |
| Skill check | 10 min | Second |  |

The times are estimates for a first try. [How to use them](README.md#how-much-time-you-need).

## Start from zero

*Time: about 5 min*

**Before this module:** [Module 4](04-oke-introduction-managed-nodes.md) and [Module 6](06-virtual-nodes.md).

### The problem

Sometimes the node pool cannot give you what you need: a very special machine, your own OS preparation, or hundreds of GPU servers connected with a very fast network.

### The idea

You build the server yourself and bring it to the cluster. In restaurant words: you bring your own stove. The kitchen will use it, but you must also clean and repair it.

| Type | Who creates it? | Who maintains it? |
|---|---|---|
| Virtual | Oracle | Oracle |
| Managed | OKE, for you | You decide, OKE does it |
| **Self-managed** | You | You |

**How does a server "join"?** It needs three things: the address of the API server, the certificate of the cluster to trust it, and permission. A small script at the first start (*cloud-init*) gives this data to the kubelet, and the kubelet registers the node.

**RDMA** is a network technology in which one server writes directly into the memory of another, without work for the CPU. Large AI training needs it, because hundreds of GPUs must exchange data all the time.

## 7.1 Why use them

*Time: about 10 min*

A self-managed node is a normal compute instance (or a member of an instance pool or cluster network) that you create and join to an enhanced cluster. Kubernetes uses it like any node, but OKE does not manage its life cycle.

| Use it for | Example |
|---|---|
| RDMA cluster networks | Distributed AI training on `BM.GPU` shapes |
| Compute features that node pools do not offer | Special host options or image configuration |
| Your own instance automation | Existing instance pool tooling |

You give up node pool scaling, node cycling and automatic replacement. If a managed node pool can do the job, use that.

### Who does what

| Task | Managed node | Self-managed node |
|---|---|---|
| Create the instance | OKE | You, with the Compute service |
| Join the cluster | Automatic | Your cloud-init script and a policy |
| Group | Node pool | None in OKE. Use a Compute **instance pool** if you want one |
| Replace a failed node | Automatic | You, or your instance pool |
| Upgrade | Update the pool and cycle | Replace the instance |
| Node Doctor, cordon and drain by OKE | Yes | You run the drain |
| Console | Full details | Shown as a node, managed in Compute |

**Today you need self-managed nodes less often.** Managed node pools now support compute clusters for RDMA, host groups and capacity reservations. Check these first, because every self-managed node is operational work that you keep forever.

### What happens when a node joins

1. The instance boots, and cloud-init runs `/etc/oke/oke-install.sh` from the OKE image with your two parameters.
2. The kubelet uses the **instance principal** of the machine to ask for a certificate. IAM checks the dynamic group and the `CLUSTER_JOIN` permission.
3. The API server accepts the node. The cloud controller adds labels, including `oci.oraclecloud.com/node.info.byon=true`.
4. The CNI plugin prepares pod networking. With VCN-native networking it reads the instance metadata to find the pod subnet. Then the node becomes `Ready`.

If a node does not appear, find out which of these four steps failed.

**Picture: a server joins the cluster**

```mermaid
sequenceDiagram
  participant Y as You
  participant I as Compute instance
  participant M as OCI IAM
  participant A as API server
  Y->>M: Dynamic group and policy
  Y->>I: Start with an OKE image and cloud-init
  I->>I: cloud-init gives API address and CA to the kubelet
  I->>A: I want to join
  A->>M: Is this instance permitted?
  M-->>A: Yes
  A-->>I: Accepted
  I->>A: Node is Ready
```

**How to read it**

1. You prepare the permission **before** you start the instance.
2. cloud-init is the letter in the pocket of the new server: address and certificate of the cluster.
3. The API server does not trust the server only because it calls. It asks IAM.
4. If the node does not appear, go through the steps: did cloud-init run, is port 6443 open, does the policy fit?

## 7.2 Prerequisites

*Time: about 5 min*

- An **enhanced** cluster. VCN-native networking on self-managed nodes needs the CLI or API, not the Console.
- An **OKE image** whose Kubernetes version is allowed by the version skew policy.
- The same network access as managed nodes: 6443 and 12250 to the API endpoint, and 10250 from it.
- An identity for the node, using a dynamic group and policy.

```text
# Dynamic group: oke-self-managed
ALL {instance.compartment.id = '<compartment-ocid>'}

# Policy
Allow dynamic-group oke-self-managed to {CLUSTER_JOIN} in compartment oke-course
```

> This rule lets **any** instance in the compartment join the cluster. In production, put self-managed nodes in their own compartment or match on a defined tag.

**Limits of images.** Use an OKE image for Oracle Linux 8. Oracle's page still lists Oracle Linux 7, but it has no cgroups v2, and Kubernetes 1.35 and later need this. So all versions in this course need Oracle Linux 8. OKE does not check the version of a self-managed image. You must keep to the skew rule yourself: never newer than the control plane, and not more than three minor versions older.

## 7.3 Lab 7A: Join a node

> **Time:** about 45 min, and 10 min of it is waiting
>
> **What we do:** You start a normal Compute instance and let it join the cluster as a node.
>
> **Why:** Some machines, such as RDMA clusters, cannot be made with a node pool.
>
> **How:** Three things are needed: the right to join, a start script with the address of the cluster, and an OKE image.
>
> **You are done when:** The new node appears as `Ready` in `kubectl get nodes`.

### Step 1: Dynamic group and policy

```bash
source ~/oke-course/env.sh; cd ~/oke-course
oci iam dynamic-group create -c "$TENANCY_ID" --name oke-self-managed --description "OKE self-managed nodes" \
  --matching-rule "ALL {instance.compartment.id = '$COMPARTMENT_ID'}"
oci iam policy create -c "$COMPARTMENT_ID" --name oke-self-managed-join --description "Allow nodes to join OKE" \
  --statements '["Allow dynamic-group oke-self-managed to {CLUSTER_JOIN} in compartment oke-course"]'
```

**What each line does**

- `source ~/oke-course/env.sh; cd ~/oke-course`: loads your settings.
- `oci iam dynamic-group create ... --matching-rule`: a group of *machines*, not of people. Every instance in your compartment becomes a member.
- `oci iam policy create ... {CLUSTER_JOIN}`: gives this group one single right: to join a cluster as a node.

### Step 2: Cloud-init script

The node needs the private API address and the cluster CA certificate.

```bash
KC=$(oci ce cluster create-kubeconfig --cluster-id "$CLUSTER_ID" --kube-endpoint PRIVATE_ENDPOINT --file -)
ENDPOINT=$(echo "$KC" | grep -oE 'https://[0-9.]+:6443' | grep -oE '[0-9.]+' | head -1)
CA=$(echo "$KC" | grep -oE 'LS0t.*')
echo "$ENDPOINT"; echo "${CA:0:20}..."

cat > self-managed-init.sh <<INIT
#!/usr/bin/env bash
bash /etc/oke/oke-install.sh \\
  --apiserver-endpoint "$ENDPOINT" \\
  --kubelet-ca-cert "$CA"
INIT
```

**What each line does**

- `KC=$(oci ce cluster create-kubeconfig ... --file -)`: makes a kubeconfig, but `--file -` prints it instead of saving it.
- `ENDPOINT=$(echo "$KC" | grep -oE ... | head -1)`: cuts the private address out of it. `grep -o` prints only the part that matches.
- `CA=$(echo "$KC" | grep -oE 'LS0t.*')`: cuts out the certificate. `LS0t` is how every certificate begins in base64.
- `echo "$ENDPOINT"; echo "${CA:0:20}..."`: a check: both must have a value. Only the first 20 letters of the certificate are shown.
- `cat > self-managed-init.sh <<INIT`: a script that runs at the first start of the machine. It calls the OKE installer with address and certificate. `\\` becomes one `\` in the file.

### Step 3: Launch the instance

```bash
IMG=$(oke_image "$K8S_VERSION")
AD=$(oci iam availability-domain list -c "$TENANCY_ID" --query 'data[0].name' --raw-output)

oci compute instance launch -c "$COMPARTMENT_ID" --availability-domain "$AD" \
  --display-name self-managed-1 --subnet-id "$WRK_SUBNET" --assign-public-ip false \
  --shape "$NODE_SHAPE" --shape-config "{\"ocpus\":$NODE_OCPUS,\"memoryInGBs\":$NODE_MEM}" \
  --image-id "$IMG" --user-data-file self-managed-init.sh \
  --ssh-authorized-keys-file ~/.ssh/id_rsa.pub \
  --metadata "{\"oke-native-pod-networking\":\"true\",\"oke-max-pods\":\"31\",\"pod-subnets\":\"$POD_SUBNET\"}" \
  --wait-for-state RUNNING
```

**What each line does**

- `IMG=$(oke_image "$K8S_VERSION")`, `AD=$(...)`: the right node image and the first availability domain.
- `oci compute instance launch`: starts a normal virtual machine.
- `--subnet-id "$WRK_SUBNET" --assign-public-ip false`: in the worker subnet, without a public address.
- `--user-data-file self-managed-init.sh`: gives the machine your start script.
- `--metadata "{...}"`: settings for VCN-native pod networking: switch it on, 31 pods, and the pod subnet.
- `--ssh-authorized-keys-file`: your key, so that you can read the log if it does not join.

If the cluster uses flannel, leave out `--metadata`.

### Step 4: Verify

```bash
kubectl get nodes -w
kubectl get nodes -l oci.oraclecloud.com/node.info.byon=true
```

**What each line does**

- `kubectl get nodes -w`: wait some minutes until the new name appears. Ctrl+C to stop.
- `kubectl get nodes -l oci.oraclecloud.com/node.info.byon=true`: shows only self-managed nodes. *BYON* means "bring your own node".

## 7.4 Upgrade and remove

*Time: about 10 min*

There is no in-place upgrade. Launch a new instance with a newer OKE image, then drain and terminate the old one:

```bash
NODE=$(kubectl get nodes -l oci.oraclecloud.com/node.info.byon=true -o jsonpath='{.items[0].metadata.name}')
kubectl cordon "$NODE"
kubectl drain "$NODE" --ignore-daemonsets --delete-emptydir-data
kubectl delete node "$NODE"
oci compute instance terminate --instance-id <instance-ocid> --force
```

**What each line does**

- `NODE=$(kubectl get nodes -l ... -o jsonpath='...')`: the name of the self-managed node.
- `kubectl cordon "$NODE"`: closes it for new pods. Running pods stay.
- `kubectl drain "$NODE" --ignore-daemonsets --delete-emptydir-data`: moves the pods away. DaemonSet pods are left alone, and temporary data may be lost.
- `kubectl delete node "$NODE"`: removes its name from the cluster. The machine still runs and costs money.
- `oci compute instance terminate ...`: deletes the machine.

## 7.5 RDMA cluster networks (reading)

*Time: about 5 min*

For multi-node GPU training, instances sit in a **cluster network** or **compute cluster** with RDMA. Oracle maintains the [oci-hpc-oke](https://github.com/oracle-quickstart/oci-hpc-oke) quickstart, with images, Terraform and sample manifests. Study it before you design an AI platform. These shapes are expensive and need an approved service limit.

## Common problems

| Symptom | Check |
|---|---|
| The node never appears | `sudo journalctl -u cloud-final` and `sudo journalctl -u kubelet` on the instance |
| `401` in the kubelet log | Dynamic group rule or `CLUSTER_JOIN` policy. Wait a few minutes after creating them |
| Timeout in the kubelet log | Security rules for 6443 and 12250 |
| Node is `NotReady` with VCN-native networking | The `--metadata` values for pod networking are missing |

## Key points to remember

*Time: about 5 min*

- Use self-managed nodes only when node pools cannot do the work.
- A dynamic group and a policy give the instance the right to join.
- cloud-init passes the API address and the CA certificate.
- Nobody replaces or upgrades these nodes for you.
- Drain and delete the node in Kubernetes before you terminate the instance.

## Skill check

*Time: about 10 min*

1. Which cluster type is needed?
2. Which IAM permission lets a node join?
3. Which two values does the cloud-init script pass?
4. How do you upgrade a self-managed node?

<details>
<summary>Answers</summary>

1. Enhanced.
2. `CLUSTER_JOIN`, granted to a dynamic group.
3. The private API endpoint IP and the base64 CA certificate.
4. Create a replacement with a newer image, drain the old one and terminate it.

</details>

## References

- [Working with self-managed nodes](https://docs.oracle.com/en-us/iaas/Content/ContEng/Tasks/contengworkingwithselfmanagednodes.htm)
- [Creating self-managed nodes](https://docs.oracle.com/en-us/iaas/Content/ContEng/Tasks/contengcreatingselfmanagednodes.htm)
- [Cloud-init scripts for self-managed nodes](https://docs.oracle.com/en-us/iaas/Content/ContEng/Tasks/contengcloudinitforselfmanagednodes.htm)
