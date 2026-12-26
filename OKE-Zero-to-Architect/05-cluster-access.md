# Module 5: Setting Up Cluster Access

**Level:** Intermediate · **Cost:** Bastion is free · **MyLearn module covered:** 5

Previous: [Module 4: OKE and managed nodes](04-oke-introduction-managed-nodes.md) · [Course home](README.md) · Next: [Module 6: Virtual nodes](06-virtual-nodes.md)

## What you will be able to do

- Explain how `kubectl` authenticates to OKE
- Connect from Cloud Shell, from your laptop, and through a bastion to a private endpoint
- Reach worker nodes by SSH safely

## 5.1 How kubectl authentication works

A kubeconfig file has three parts: **cluster** (address and CA certificate), **user** (how to get credentials) and **context** (which user on which cluster).

For OKE, the user section contains no password. It runs the OCI CLI to get a short-lived token:

```yaml
users:
  - name: user-abc
    user:
      exec:
        apiVersion: client.authentication.k8s.io/v1beta1
        command: oci
        args: ["ce", "cluster", "generate-token", "--cluster-id", "ocid1.cluster.oc1...", "--region", "ap-mumbai-1"]
```

```mermaid
sequenceDiagram
  participant K as kubectl
  participant O as oci CLI
  participant A as OKE API server
  participant I as OCI IAM
  K->>O: generate-token
  O-->>K: short-lived signed token
  K->>A: request + token
  A->>I: who is this, and what may they do?
  I-->>A: user, groups, policy result
  A-->>K: allowed by IAM or by RBAC, otherwise Forbidden
```

This is why you **cannot share a kubeconfig**: it acts as whoever runs the CLI. Everyone creates their own.

### Which endpoint?

| `--kube-endpoint` | Use when |
|---|---|
| `PUBLIC_ENDPOINT` | The cluster has a public IP and you are on the internet |
| `PRIVATE_ENDPOINT` | You are inside the VCN, or connected by VPN, FastConnect or bastion |

## 5.2 Lab 5A: Cloud Shell access

```bash
source ~/oke-course/env.sh
oci ce cluster create-kubeconfig --cluster-id "$CLUSTER_ID" --file $HOME/.kube/config \
  --region "$REGION" --token-version 2.0.0 --kube-endpoint PUBLIC_ENDPOINT
kubectl get nodes
```

You can also copy this command from the Console: open the cluster > Actions > **Access cluster**.

## 5.3 Lab 5B: Local access

1. Install and configure the OCI CLI ([Module 0](00-setup-accounts-and-cost.md)).
2. Run the same `create-kubeconfig` command on your computer. A new cluster is *added* to an existing file as another context.
3. Protect and test it:

```bash
chmod 600 ~/.kube/config
kubectl config get-contexts
kubectl config rename-context "$(kubectl config current-context)" oke-lab
kubectl get nodes
```

With several OCI CLI profiles, add `--with-auth-context` together with `--profile <name>`, so the generated file remembers the profile.

### Switching clusters safely

```bash
kubectl config use-context oke-lab
export KUBECONFIG=~/.kube/config:~/.kube/other-cluster     # merge several files
```

Running a command against the wrong cluster is a classic production accident. Show the current context in your shell prompt.

## 5.4 Lab 5C: Private endpoint through OCI Bastion

Production clusters should have a private API endpoint. The OCI Bastion service gives time-limited SSH port forwarding without a jump server to maintain.

```mermaid
flowchart LR
  L["Your laptop<br/>kubectl → 127.0.0.1:6443"] -->|SSH tunnel| B["OCI Bastion<br/>bastion subnet"]
  B -->|TCP 6443| A["Private API endpoint"]
```

**Rules needed** (created in Lab 4B): bastion subnet egress to the API subnet on 6443, and API subnet ingress from the bastion subnet on 6443.

```bash
source ~/oke-course/env.sh
MY_IP="$(curl -s https://ifconfig.me)/32"
BASTION_ID=$(oci bastion bastion create --bastion-type STANDARD -c "$COMPARTMENT_ID" \
  --target-subnet-id "$BAS_SUBNET" --name okebastion \
  --client-cidr-list "[\"$MY_IP\"]" --max-session-ttl 10800 \
  --wait-for-state SUCCEEDED --query 'data.resources[0].identifier' --raw-output)
echo "export BASTION_ID=\"$BASTION_ID\"" >> ~/oke-course/env.sh

# Private address of the API endpoint, without the port
API_IP=$(oci ce cluster get --cluster-id "$CLUSTER_ID" \
  --query 'data.endpoints."private-endpoint"' --raw-output | cut -d: -f1)

SESSION_ID=$(oci bastion session create-port-forwarding --bastion-id "$BASTION_ID" \
  --display-name k8s-api --ssh-public-key-file ~/.ssh/id_rsa.pub --key-type PUB \
  --target-private-ip "$API_IP" --target-port 6443 --session-ttl 10800 \
  --wait-for-state SUCCEEDED --query 'data.resources[0].identifier' --raw-output)

# Open the tunnel. Leave it running in its own terminal
ssh -i ~/.ssh/id_rsa -N -L 6443:"$API_IP":6443 -p 22 \
  "$SESSION_ID@host.bastion.$REGION.oci.oraclecloud.com"
```

In a second terminal, create a kubeconfig that points at the tunnel:

```bash
source ~/oke-course/env.sh
oci ce cluster create-kubeconfig --cluster-id "$CLUSTER_ID" --file ~/.kube/oke-private \
  --region "$REGION" --token-version 2.0.0 --kube-endpoint PRIVATE_ENDPOINT
CL=$(kubectl --kubeconfig ~/.kube/oke-private config view -o jsonpath='{.clusters[0].name}')
kubectl --kubeconfig ~/.kube/oke-private config set-cluster "$CL" --server=https://127.0.0.1:6443
kubectl --kubeconfig ~/.kube/oke-private get nodes
```

Now that the private path works, you can remove the public IP:

```bash
oci ce cluster update-endpoint-config --cluster-id "$CLUSTER_ID" --is-public-ip-enabled false
```

> Later labs assume that `kubectl` works. If you turn the public IP off, keep using the tunnel, or turn it on again with `--is-public-ip-enabled true`.

If the session is `ACTIVE` but SSH is refused, wait half a minute. If the bastion command output does not contain the OCID, find it with `oci bastion bastion list -c "$COMPARTMENT_ID" --all`.

## 5.5 Lab 5D: SSH to worker nodes

Managed nodes accept the SSH key given at node pool creation. The user is `opc` on Oracle Linux.

**Private nodes (recommended), using a port-forwarding session:**

```bash
NODE_IP=$(kubectl get nodes -o jsonpath='{.items[0].status.addresses[?(@.type=="InternalIP")].address}')
SSH_SESSION=$(oci bastion session create-port-forwarding --bastion-id "$BASTION_ID" \
  --display-name node-ssh --ssh-public-key-file ~/.ssh/id_rsa.pub --key-type PUB \
  --target-private-ip "$NODE_IP" --target-port 22 --session-ttl 3600 \
  --wait-for-state SUCCEEDED --query 'data.resources[0].identifier' --raw-output)
ssh -i ~/.ssh/id_rsa -N -f -L 2222:"$NODE_IP":22 "$SSH_SESSION@host.bastion.$REGION.oci.oraclecloud.com"
ssh -i ~/.ssh/id_rsa -p 2222 opc@127.0.0.1
```

A **managed SSH** session is the alternative. It needs the Bastion plugin enabled in the Oracle Cloud Agent on the node.

**Public nodes** can be reached directly with `ssh opc@<public-ip>` once port 22 is open. Avoid this. Never open port 22 to `0.0.0.0/0`.

Useful commands on a node:

```bash
sudo crictl ps                          # containers (CRI-O, not Docker)
sudo journalctl -u kubelet -n 100
sudo journalctl -u crio -n 50
df -h; free -m
```

**Without SSH:** `kubectl debug node/<node-name> -it --image=docker.io/library/busybox:1.37` starts a pod on the node with its filesystem at `/host`.

## 5.6 Graphical access

The upstream Kubernetes Dashboard project is archived, and Oracle no longer recommends that add-on. Use **Headlamp**, which reads your kubeconfig and respects RBAC:

```bash
brew install --cask headlamp      # macOS. See headlamp.dev for Windows and Linux
```

The MyLearn course still demonstrates the old Dashboard. Learn the idea there, but use Headlamp in practice. Other good tools are `k9s` (terminal) and the OKE pages in the OCI Console.

## Common problems

| Error | Meaning |
|---|---|
| `Unable to connect ... i/o timeout` | Network path: security rule, wrong endpoint type, or tunnel is down |
| `You must be logged in to the server (Unauthorized)` | Token problem: wrong CLI profile or region, or the computer's clock is wrong |
| `Forbidden` | You are authenticated but have no permission. Fix IAM or RBAC |
| `exec: "oci": executable file not found` | The OCI CLI is not in `PATH` for this shell |

## Skill check

1. Why can you not email your kubeconfig to a colleague?
2. What is the difference between `Unauthorized` and `Forbidden`?
3. Which endpoint type do you use through a bastion tunnel?
4. Which SSH user do you use on Oracle Linux nodes?
5. Name two security rules needed for bastion access to the API.

<details>
<summary>Answers</summary>

1. It runs the OCI CLI as the local user, so it authenticates as them, not you. Each person generates their own.
2. Unauthorized means your identity was not accepted. Forbidden means it was, but you lack permission.
3. The private endpoint, with the server address changed to 127.0.0.1.
4. `opc`.
5. Bastion subnet egress to the API subnet on TCP 6443, and API subnet ingress from the bastion subnet on TCP 6443.

</details>

## Clean up

```bash
oci bastion bastion delete --bastion-id "$BASTION_ID" --force
```

## References

- [Setting up cluster access](https://docs.oracle.com/en-us/iaas/Content/ContEng/Tasks/contengdownloadkubeconfigfile.htm)
- [Setting up a bastion](https://docs.oracle.com/en-us/iaas/Content/ContEng/Tasks/contengsettingupbastion.htm)
- [Connecting to managed nodes using SSH](https://docs.oracle.com/en-us/iaas/Content/ContEng/Tasks/contengconnectingworkernodesusingssh.htm)
- [Accessing a cluster using Headlamp](https://docs.oracle.com/en-us/iaas/Content/ContEng/Tasks/contengaccessingclusterusingheadlamp.htm)
