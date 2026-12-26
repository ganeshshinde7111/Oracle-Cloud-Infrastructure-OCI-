# Module 5: Setting Up Cluster Access

**Level:** Intermediate · **Cost:** Bastion is free · **MyLearn module covered:** 5

Previous: [Module 4: OKE and managed nodes](04-oke-introduction-managed-nodes.md) · [Course home](README.md) · Next: [Module 6: Virtual nodes](06-virtual-nodes.md)

## Learning objectives

After this module you can:

- Explain how `kubectl` authenticates to OKE
- Connect from Cloud Shell, from your laptop, and through a bastion to a private endpoint
- Reach worker nodes by SSH safely

## Start from zero

**Before this module:** a running cluster from [Module 4](04-oke-introduction-managed-nodes.md), and SSH keys from [Foundation 1](00-1-foundations-computers-linux-networks.md).

### The problem

The cluster is somewhere in the cloud. `kubectl` is on your laptop. It must know three things: **where** the cluster is, **who** you are, and how to be **sure** that it talks to the right server.

### The idea

All three are in one file, the **kubeconfig** (`~/.kube/config`). It is like a contact card with an entrance badge.

| Word | Meaning |
|---|---|
| **Token** | A temporary ticket that proves who you are. OKE's tickets are made by the `oci` command and are valid only for a few minutes |
| **Public endpoint** | The API has an address on the internet, protected by firewall rules and login |
| **Private endpoint** | The API can only be reached from inside your network |
| **Bastion** | A guarded entrance. You go through it to reach private machines, for a limited time |
| **Tunnel** | A protected pipe through SSH. Your laptop talks to `localhost`, and the other end comes out in the private network |

```mermaid
flowchart LR
  L["Laptop<br/>kubectl to localhost:6443"] ==>|SSH tunnel| B["OCI Bastion"]
  B --> A["Private API endpoint"]
```

**Why so careful?** Whoever controls the Kubernetes API controls all applications and their secrets. It is the main key of the house.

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

**What the server checks.** The CLI signs a request to OCI with your API key, session token or instance principal, and encodes it as the token. The API server asks IAM who signed it. The token is valid for a few minutes only, so kubectl asks for a new one when needed. A copied token quickly becomes useless, which is the reason for this design.

`--token-version 2.0.0` selects the current token format. Older tutorials with `1.0.0` or with a certificate in the kubeconfig are out of date.

**Ways to give the CLI an identity:**

| Method | Option | Use |
|---|---|---|
| API key in `~/.oci/config` | Default | Your laptop |
| Browser session token | `--auth security_token` | Users from a company sign-in system, without a permanent key |
| Instance principal | `--auth instance_principal` | An operator VM in OCI |
| Cloud Shell | Automatic | Quick access |

For an instance principal, create a dynamic group with the VM and allow it to `use clusters`. For all of them, IAM must allow `use clusters`, or kubectl returns `Unauthorized` or `Forbidden`.

**Animation: kubectl signs in to OKE**

One `kubectl` command, from the token to the answer.

![Animation: kubectl signs in to OKE](images/access.gif)

<details>
<summary>The steps as text</summary>

1. You type kubectl get pods. The kubeconfig says: ask the OCI CLI for a token.
2. The OCI CLI creates a short-lived token with your OCI identity.
3. kubectl sends the request together with the token.
4. The API server asks IAM: who is this, and which rights do the policies give?
5. It also looks at RBAC. One "yes" from IAM or RBAC is enough.
6. You get the list of pods. Without any "yes" you would see: Forbidden.

</details>

### Users from another identity provider

OCI IAM is the normal way to sign in, and it is always active. An **enhanced** cluster can *also* accept users from an external **OpenID Connect (OIDC)** provider, for example Keycloak.

| | OCI IAM user | External OIDC user |
|---|---|---|
| Account is in | OCI | Your identity provider |
| Can use other OCI resources | Yes, by policy | **No**, only the cluster |
| Rights inside the cluster | IAM or RBAC | RBAC only |
| Name in a RoleBinding | OCID of the user or group | Name of the user or group at the provider |
| Token for `kubectl` | Made by the OCI CLI | You get it from the provider yourself |

**When?** If many developers need the cluster but no OCI account. The endpoint subnet needs an egress rule to the provider. Do not confuse this with *OIDC discovery*, where **pods** sign in to other systems. See [external OIDC provider](https://docs.oracle.com/en-us/iaas/Content/ContEng/Tasks/contengOpenIDConnect-Authentication.htm).

### Which endpoint?

| `--kube-endpoint` | Use when |
|---|---|
| `PUBLIC_ENDPOINT` | The cluster has a public IP and you are on the internet |
| `PRIVATE_ENDPOINT` | You are inside the VCN, or connected by VPN, FastConnect or bastion |

### Five ways to reach a private endpoint

| Way | Good for | Note |
|---|---|---|
| **OCI Bastion** | People, small teams | Free, time-limited, audited |
| **Cloud Shell with private network** | Quick administration | Connect Cloud Shell to a subnet of the VCN |
| **Operator VM** | Automation inside the VCN | You must patch it. Use an instance principal |
| **Site-to-Site VPN or FastConnect** | Company networks | Traffic arrives from on-premises addresses. Allow them on 6443 |
| **Peered VCN through a DRG** | Shared CI or management VCN | Routes and rules on both sides |

**Picture: how do I get to the API?**

```mermaid
flowchart TD
  A{"Is the endpoint<br/>public?"} -->|yes| B{"Is my address<br/>permitted in the NSG?"}
  B -->|yes| B1["Use kubectl directly"]
  B -->|no| B2["Add my address"]
  A -->|"no, private"| C{"Is my network connected<br/>by VPN or FastConnect?"}
  C -->|yes| C1["Use kubectl directly"]
  C -->|no| D{"How long do<br/>I need it?"}
  D -->|"a short task"| D1["Bastion session or<br/>Cloud Shell in the VCN"]
  D -->|"every day"| D2["VPN, or a machine<br/>inside the VCN"]
```

**How to read it**

1. The first question separates two worlds: public and private.
2. A public endpoint still needs a rule for your address. A timeout often means that your address has changed.
3. With a private endpoint you need a way **into** the network.
4. For daily work a bastion session is tiring, because it ends after some hours. Then a VPN is better.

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

### Bastion concepts

| Term | Meaning |
|---|---|
| **Bastion** | A managed entry point, connected to one target subnet |
| **CIDR allowlist** | The client addresses that may connect. Never use `0.0.0.0/0` in production |
| **Session** | A time-limited permission with one SSH public key and one target. At most 3 hours |
| **Port forwarding session** | A tunnel to one address and port. Needs nothing on the target. Use it for the API endpoint, and also for SSH |
| **Managed SSH session** | Signs in to an instance. Needs the Bastion plugin of the Oracle Cloud Agent and OpenSSH |
| **Dynamic port forwarding (SOCKS5) session** | A proxy to every address that the bastion's subnet can reach |

**Three roles, three sets of rights.** A network administrator creates the subnet and rules. A cluster administrator creates the bastion. A cluster user only creates sessions. Suitable policies are:

```text
Allow group oke-admins to manage bastion-family in compartment oke-course
Allow group oke-users to use bastions in compartment oke-course
Allow group oke-users to manage bastion-session in compartment oke-course
Allow group oke-users to read instances in compartment oke-course
Allow group oke-users to read vcn in compartment oke-course
Allow group oke-users to read subnets in compartment oke-course
Allow group oke-users to read vnics in compartment oke-course
Allow group oke-users to read vnic-attachments in compartment oke-course
Allow group oke-users to read instance-agent-plugins in compartment oke-course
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

### When should you sign in to a node at all?

Almost never. Treat nodes as replaceable. A change made by hand on one node disappears with it, and no one remembers it. Good reasons are reading a kubelet log when a node does not join, running Node Doctor, and learning. If a node behaves strangely in production, drain and replace it, and study the old one afterwards.

If you created the pool without an SSH key, you cannot add one to existing nodes. Set the key on the pool, then replace the nodes.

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

**The old Dashboard, for the exam.** In the MyLearn course you enable the Dashboard as an add-on, create a service account with a role, create a token with `kubectl create token`, run `kubectl proxy`, and sign in with the token at `localhost:8001`. Three ideas remain useful for every tool:

- The tool has the rights of the token that you give it. With a `cluster-admin` token, everybody who opens it is an administrator.
- Never put such a tool behind a public load balancer. Use `kubectl proxy` or `port-forward`.
- Prefer a tool that uses the rights of each person, as Headlamp does.

The MyLearn course still demonstrates the old Dashboard. Learn the idea there, but use Headlamp in practice. Other good tools are `k9s` (terminal) and the OKE pages in the OCI Console.

## Common problems

| Error | Meaning |
|---|---|
| `Unable to connect ... i/o timeout` | Network path: security rule, wrong endpoint type, or tunnel is down |
| `You must be logged in to the server (Unauthorized)` | Token problem: wrong CLI profile or region, or the computer's clock is wrong |
| `Forbidden` | You are authenticated but have no permission. Fix IAM or RBAC |
| `exec: "oci": executable file not found` | The OCI CLI is not in `PATH` for this shell |

## Key points to remember

- A kubeconfig has a cluster, a user and a context. The context decides where your command goes, so check it first.
- OKE makes a fresh, short token through the OCI CLI each time.
- *Unauthorized* (401) means the login failed. *Forbidden* (403) means you are known, but not allowed. A timeout is the network.
- Production uses a private endpoint, reached by bastion, VPN or a machine in the VCN.
- Do not repair nodes by SSH. Replace them.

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
