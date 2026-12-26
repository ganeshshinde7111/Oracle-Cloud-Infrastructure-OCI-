# Module 7: Self-Managed Nodes

**Level:** Advanced · **Cost:** Paid (enhanced cluster), plus a compute instance · **MyLearn module covered:** 7

Previous: [Module 6: Virtual nodes](06-virtual-nodes.md) · [Course home](README.md) · Next: [Module 8: Deployments and load balancing](08-deployments-and-load-balancing.md)

## What you will be able to do

- Explain when to bring your own compute instance to OKE
- Join an instance to a cluster and verify it
- Plan upgrades and removal

## 7.1 Why use them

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

## 7.2 Prerequisites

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

**Limits of images.** Oracle supports OKE images for Oracle Linux 7 and 8 here. OKE does not check the version of a self-managed image. You must keep to the skew rule yourself: never newer than the control plane, and not more than three minor versions older.

## 7.3 Lab 7A: Join a node

### Step 1: Dynamic group and policy

```bash
source ~/oke-course/env.sh; cd ~/oke-course
oci iam dynamic-group create -c "$TENANCY_ID" --name oke-self-managed --description "OKE self-managed nodes" \
  --matching-rule "ALL {instance.compartment.id = '$COMPARTMENT_ID'}"
oci iam policy create -c "$COMPARTMENT_ID" --name oke-self-managed-join --description "Allow nodes to join OKE" \
  --statements '["Allow dynamic-group oke-self-managed to {CLUSTER_JOIN} in compartment oke-course"]'
```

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

If the cluster uses flannel, leave out `--metadata`.

### Step 4: Verify

```bash
kubectl get nodes -w
kubectl get nodes -l oci.oraclecloud.com/node.info.byon=true
```

## 7.4 Upgrade and remove

There is no in-place upgrade. Launch a new instance with a newer OKE image, then drain and terminate the old one:

```bash
NODE=$(kubectl get nodes -l oci.oraclecloud.com/node.info.byon=true -o jsonpath='{.items[0].metadata.name}')
kubectl cordon "$NODE"
kubectl drain "$NODE" --ignore-daemonsets --delete-emptydir-data
kubectl delete node "$NODE"
oci compute instance terminate --instance-id <instance-ocid> --force
```

## 7.5 RDMA cluster networks (reading)

For multi-node GPU training, instances sit in a **cluster network** or **compute cluster** with RDMA. Oracle maintains the [oci-hpc-oke](https://github.com/oracle-quickstart/oci-hpc-oke) quickstart, with images, Terraform and sample manifests. Study it before you design an AI platform. These shapes are expensive and need an approved service limit.

## Common problems

| Symptom | Check |
|---|---|
| The node never appears | `sudo journalctl -u cloud-final` and `sudo journalctl -u kubelet` on the instance |
| `401` in the kubelet log | Dynamic group rule or `CLUSTER_JOIN` policy. Wait a few minutes after creating them |
| Timeout in the kubelet log | Security rules for 6443 and 12250 |
| Node is `NotReady` with VCN-native networking | The `--metadata` values for pod networking are missing |

## Skill check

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
