# Module 4: Introduction to OKE and Managed Nodes

**Level:** Beginner to intermediate · **Cost:** Paid with the `standard` profile. Fits Always Free with `LAB_PROFILE=free` · **MyLearn module covered:** 4

Previous: [Module 3: Kubernetes basics](03-kubernetes-basics.md) · [Course home](README.md) · Next: [Module 5: Cluster access](05-cluster-access.md)

## Learning objectives

After this module you can:

- Explain what Oracle manages and what you manage
- Choose between basic and enhanced clusters, node types and pod networking options
- Write the IAM policies and design the network
- Create a cluster with Quick Create, and with full control using your own VCN

## Time plan

**Total time.** First round: **3 h 15 min** in 2 sessions · Second round: **+1 h**

| Part | Time | Round | Session |
|---|---|---|---|
| Start from zero | 10 min | First | 1 |
| 4.1 What OKE is | 10 min | First | 1 |
| 4.2 Basic and enhanced clusters | 10 min | First | 1 |
| 4.3 Node types | 10 min | First | 1 |
| 4.4 Kubernetes versions | 5 min | Second |  |
| 4.5 IAM policies | 5 min | First | 1 |
| 4.6 Pod networking: VCN-native or flannel | 10 min | Second |  |
| 4.7 Network design | 15 min | First | 1 |
| 4.8 Lab 4A: Quick Create in the Console | 40 min | Second |  |
| 4.9 Lab 4B: Custom cluster with your own network (CLI) | 2 h | First | 2 |
| 4.10 After creation: a production checklist | 5 min | Second |  |
| Key points to remember | 5 min | First | 2 |
| Skill check | 10 min | First | 2 |

The times are estimates for a first try. [How to use them](README.md#how-much-time-you-need).

## Start from zero

*Time: about 10 min*

**Before this module:** [Module 3](03-kubernetes-basics.md) (control plane, node, pod, Service) and [Foundation 2](00-2-foundations-cloud-and-oci.md) (VCN, subnet, gateway, policy).

### The problem

In Module 3 the cluster ran on your laptop. A real one must run day and night. If you build it alone, you must install three or more control plane servers, back up etcd, renew certificates, connect load balancers and disks, and upgrade everything several times a year. This is a full-time job before the first customer sees anything.

### The idea

**OKE** is like renting a flat in a managed building. The owner takes care of the lift, the roof and the water pipes (the control plane). You furnish your flat and lock your door (nodes, applications, rights).

| Word | Meaning |
|---|---|
| **Managed control plane** | Oracle runs API server, etcd, scheduler and controllers |
| **Worker node** | A compute instance in *your* tenancy that runs your pods |
| **Node pool** | A group of equal nodes. You say how many, and OKE creates them |
| **Basic / enhanced cluster** | Two product levels. Enhanced has more features and an hourly fee |
| **CNI plugin** | The part that gives each pod its network address |
| **API endpoint** | The address where `kubectl` reaches the cluster |

### From your laptop to OKE

| On your laptop (kind) | On OKE |
|---|---|
| "Nodes" are Docker containers | Nodes are VMs, spread over data centres |
| Everything on one network | Separate subnets for API, nodes, pods and load balancers |
| You are the administrator automatically | IAM policies decide who may do what |
| `LoadBalancer` stays *pending* | A real OCI load balancer is created |
| Free | You pay for nodes, disks and load balancers |

Your manifests from Module 3 stay the same. That is the great advantage of a standard.

### The order of the work

```mermaid
flowchart LR
  A["1. Permission<br/>IAM policies"] --> B["2. Network<br/>VCN, subnets, rules"]
  B --> C["3. Cluster<br/>control plane"]
  C --> D["4. Node pool<br/>workers"]
  D --> E["5. kubectl<br/>deploy"]
```

*Quick Create* does steps 2 to 4 for you. *Custom Create* and the CLI let you decide each detail. Do Quick Create first and look at what it made. Then build it yourself.

## 4.1 What OKE is

*Time: about 10 min*

OCI Kubernetes Engine (OKE) is Oracle's managed Kubernetes service. Older material calls it *Container Engine for Kubernetes*. The Kubernetes itself is standard, so your manifests and skills are portable.

```mermaid
flowchart LR
  subgraph O["Oracle manages"]
    CP["Control plane: API server, etcd, scheduler, controllers<br/>highly available"]
  end
  subgraph T["Your tenancy"]
    EP["Kubernetes API endpoint<br/>(private IP in your subnet, optional public IP)"]
    NP["Node pools"]
    LB["OCI load balancers"]
    ST["Block / File storage"]
  end
  CP --- EP
  EP --- NP
  LB --> NP
  NP --- ST
```

| Responsibility | Managed nodes | Virtual nodes | Self-managed nodes |
|---|---|---|---|
| Control plane | Oracle | Oracle | Oracle |
| Worker OS patching | You (OKE provides images and node cycling) | Oracle | You |
| Kubernetes version on workers | You start the upgrade | Upgraded with the control plane | You replace the node |
| Capacity | You | Oracle | You |
| Applications, RBAC, images, data | You | You | You |

### The control plane

The control plane runs on instances in **Oracle's** tenancy, not in yours. You cannot log in to them, and you do not see them in your list of instances. Oracle runs several copies, spread over availability domains where the region has them, so that a control plane upgrade causes no downtime of the API.

| Process | Job |
|---|---|
| `kube-apiserver` | The Kubernetes API, including the admission controllers that belong to the version |
| `etcd` | Stores the cluster state |
| `kube-scheduler` | Places pods |
| `kube-controller-manager` | Standard Kubernetes controllers |
| `cloud-controller-manager` | Oracle's controllers: nodes, load balancers, routes, and the storage drivers |

### The API endpoint

You reach the control plane through a **Kubernetes API endpoint** in a subnet of **your** VCN. Such a cluster is called *VCN-native*. The endpoint always has a private address. If its subnet is public, you can add a public address.

> Do not confuse two terms. A **VCN-native cluster** has its API endpoint in your VCN. **VCN-native pod networking** gives pods addresses from your VCN. Every enhanced cluster is the first. The second is your choice.

Very old clusters have an endpoint outside your VCN. They cannot become enhanced until they are [migrated](https://docs.oracle.com/en-us/iaas/Content/ContEng/Tasks/contengmigratingclusters.htm).

### Node pools and the data plane

Worker nodes form the **data plane**. Each runs `kubelet`, `kube-proxy`, a container runtime and the CNI plugin. A **node pool** is a group of nodes with the same configuration. A cluster can have many pools, and a pool can be empty.

A pool is a promise about the *number* of nodes. If you terminate an instance yourself, OKE creates another one. Self-managed nodes belong to no pool, so nothing replaces them.

### Work requests

Creating a cluster or a pool takes minutes, so OKE answers at once and works in the background. The progress is a **work request** with the status *Accepted*, *In Progress*, *Succeeded*, *Failed*, *Canceling* or *Canceled*.

- A resource can handle **one work request at a time**. A second change to the same pool fails with a conflict (`409`). Scripts must wait, which is what `--wait-for-state` does in the labs.
- When something fails, the work request's log and error list contain the real reason. Always look there first.

### Status values

| Cluster | Node pool | Node |
|---|---|---|
| Creating | Creating | Creating |
| Active | Active | Active |
| Updating: the control plane version is changing | Needs attention: a node could not be drained or removed | Updating |
| Failed: an unrecoverable error, for example a network conflict | Deleted | Inactive: the instance is stopped or down for maintenance |
| Deleting, Deleted | | Deleting, Deleted |

A cluster can be *Active* while all its nodes are broken. The status describes the control plane only.

## 4.2 Basic and enhanced clusters

*Time: about 10 min*

| | Basic | Enhanced |
|---|---|---|
| Core Kubernetes, managed nodes | Yes | Yes |
| Virtual nodes | No | Yes |
| Self-managed nodes | No | Yes |
| Cluster add-on management | No | Yes |
| Workload identity | No | Yes |
| Node cycling for updates and upgrades | No | Yes |
| OIDC discovery | No | Yes |
| Managed nodes per cluster | Up to 1,000 | Up to 5,000 with flannel, 2,000 with VCN-native (more on request) |
| Availability commitment | Service level objective | Financially backed SLA |
| Cluster fee | None | Hourly |

**Picture: basic or enhanced?**

```mermaid
flowchart TD
  A["New cluster"] --> B{"Production, or an<br/>SLA needed?"}
  B -->|yes| E["Enhanced"]
  B -->|no| C{"Virtual nodes, workload identity,<br/>node cycling or own add-on versions?"}
  C -->|yes| E
  C -->|no| D["Basic is enough"]
  D -->|"upgrade possible"| E
```

**How to read it**

1. One "yes" is enough to need an enhanced cluster.
2. The arrow at the bottom goes only in one direction. A basic cluster can become enhanced, but never back.
3. For learning, a basic cluster is fine until a lab needs an enhanced feature.

### What each enhanced feature gives you

| Feature | Why it matters |
|---|---|
| **Virtual nodes** | Run pods without managing nodes ([Module 6](06-virtual-nodes.md)) |
| **Self-managed nodes** | Bring special instances, for example for RDMA ([Module 7](07-self-managed-nodes.md)) |
| **Add-on management** | Oracle installs and updates components, or you pin a version. On a basic cluster the essential add-ons exist too, but you must update them yourself |
| **Workload identity** | Gives one application an OCI permission. On a basic cluster you must use instance principals, which give the permission to every pod on the node |
| **Node cycling** | Automatic cordon, drain and replacement for updates and upgrades ([Module 11](11-upgrades.md)) |
| **OIDC discovery** | Pods can sign in to other clouds and systems without stored keys |
| **Compute clusters for managed pools** | RDMA networking with normal node pool operations |
| **Container Security Config** in Cloud Guard | Finds risky settings in the cluster |
| **SLA** | Oracle pays credits if the API is not available as promised. A basic cluster has only an objective |

**Decision:** on a paid account, use enhanced for everything that is not a short test. The fee is small compared with the nodes, and you avoid a one-way upgrade later. A basic cluster is right for learning on a budget and for simple development clusters.

You can upgrade basic to enhanced. **You cannot go back.** Use basic to learn cheaply, and enhanced for production.

On the free profile, create an enhanced cluster only for the modules that need it (6, 7 and parts of 8 and 10 to 14), and delete it when you finish.

## 4.3 Node types

*Time: about 10 min*

| Type | Best for |
|---|---|
| **Managed nodes** | Most workloads. Full Kubernetes features |
| **Virtual nodes** | Serverless, spiky, stateless workloads. Several Kubernetes features are missing ([Module 6](06-virtual-nodes.md)) |
| **Self-managed nodes** | Special needs such as RDMA cluster networks ([Module 7](07-self-managed-nodes.md)) |

One enhanced cluster can mix them.

**Placement.** For each pool you list one or more *placement configurations*: an availability domain, a subnet, and optionally fault domains and a capacity type. OKE spreads nodes evenly over them. In a region with three domains, a pool of three nodes gets one in each.

**Picture: which node type?**

```mermaid
flowchart TD
  A["Which nodes?"] --> B{"Special hardware, RDMA<br/>or own OS build?"}
  B -->|yes| S["Self-managed nodes"]
  B -->|no| C{"GPU, DaemonSets or<br/>block volumes needed?"}
  C -->|yes| M["Managed nodes"]
  C -->|no| D{"Do you want to<br/>look after servers?"}
  D -->|"yes, or no matter"| M
  D -->|no| V["Virtual nodes"]
```

**How to read it**

1. The first question filters out the rare special cases.
2. The second asks for things that virtual nodes cannot do.
3. Only then is it a matter of taste and cost.
4. Most teams end at managed nodes. A cluster can also use several types at the same time.

### Images and shapes

| Image type | Meaning |
|---|---|
| **OKE image** (recommended) | Oracle Linux with Kubernetes components preinstalled. Boots fastest. The version in the image name must match the node pool version |
| Platform image | Plain Oracle Linux. Installs components at first boot. Not recommended from Kubernetes 1.35 |
| Custom image | Your own, ideally built from an OKE image. Chosen with the CLI or API |

From Kubernetes 1.35, nodes need cgroups v2. Ubuntu is documented separately and has extra steps.

### Reading an image name

```text
Oracle-Linux-8.10-aarch64-2025.06.17-0-OKE-1.33.1-878
└── platform image ─────────────────┘ └ OKE ┘└version┘└ build
```

- `aarch64` means Arm. No architecture in the name means x86.
- `GPU` means that NVIDIA drivers are included.
- The Kubernetes version in the image must be **the same** as the version of the node pool.
- List all images with `oci ce node-pool-options get --node-pool-option-id all`.

**Boot time.** With an OKE image, everything is already installed, so a node joins quickly. With a platform image, OKE downloads and installs Kubernetes at first boot, which is slower and needs a yum repository.

**When to build a custom image:** company agents, hardening, or an urgent security patch before the next OKE image. Start an instance from an OKE image, change it, create an image, and give its OCID to the node pool. You must then rebuild it for every Kubernetes version. If a small cloud-init script can do the job, prefer the script.

**Boot volumes** can be 50 GB to 32 TB. The operating system does not use the extra space until you grow the file system ([Module 10](10-administration-and-scaling.md)). Large container images and `emptyDir` data are stored here, so 100 GB or more is a sensible production size.

| Shape family | Notes |
|---|---|
| `VM.Standard.A1.Flex` | Ampere Arm. Always Free allowance. Images must be Arm |
| `VM.Standard.E4.Flex`, `E5.Flex` | AMD x86, general purpose. You choose OCPU and memory |
| `VM.Optimized3.Flex` | High clock speed |
| `VM.GPU.*`, `BM.GPU.*` | GPUs |
| `BM.*` | Bare metal |

On x86, 1 OCPU is 2 vCPUs. On Ampere A1, 1 OCPU is one core.

## 4.4 Kubernetes versions

*Time: about 5 min*

OKE supports three minor versions for new clusters, and keeps a fourth for at least 30 days after a new release. In December 2026 these are 1.37, 1.36 and 1.35. Versions ending in `.0` are previews and not for production.

```bash
oci ce cluster-options get --cluster-option-id all --query 'data."kubernetes-versions"'
```

**What each line does**

- `oci ce cluster-options get --cluster-option-id all`: `ce` stands for Container Engine. The command asks which settings are possible, and `--query` keeps only the Kubernetes versions.

Always check the [release calendar](https://docs.oracle.com/en-us/iaas/Content/ContEng/Concepts/contengaboutk8sversions.htm). Notable recent changes:

- **1.34:** CRI-O requires **fully qualified image names**. `nginx` fails, `docker.io/library/nginx:alpine` works. All OKE labs here use full names.
- **1.35:** nodes need cgroups v2. Oracle Linux 7 does not have it, so use OKE images for Oracle Linux 8 with build number 1367 or higher. Platform images are not recommended.
- **1.36.1:** customer-managed encryption of Secrets uses KMS provider v2.
- **1.37:** default load balancers are flexible at 100 Mbps, and a `LoadBalancer` service can only use a TLS secret from its own namespace.

**Version with or without the patch number?** You can write `v1.37.1`, or only `1.37`. With the short form, OKE takes the newest supported patch version, and Oracle recommends this. The labs write the full number, so that you always see which version you run and which image belongs to it.

## 4.5 IAM policies

*Time: about 5 min*

Administrators need no extra policy. For everyone else, create a group such as `oke-admins`:

```text
Allow group oke-admins to manage cluster-family in compartment oke-course
Allow group oke-admins to manage instance-family in compartment oke-course
Allow group oke-admins to manage virtual-network-family in compartment oke-course
Allow group oke-admins to manage volume-family in compartment oke-course
Allow group oke-admins to use subnets in compartment oke-course
Allow group oke-admins to use vnics in compartment oke-course
Allow group oke-admins to use network-security-groups in compartment oke-course
Allow group oke-admins to use private-ips in compartment oke-course
Allow group oke-admins to manage public-ips in compartment oke-course
Allow group oke-admins to inspect compartments in compartment oke-course
```

### Why each statement is needed

| Statement | Reason |
|---|---|
| `manage cluster-family` | Clusters, node pools and work requests |
| `manage instance-family` | OKE creates instances **on your behalf** |
| `manage virtual-network-family`, `use subnets`, `use vnics`, `use private-ips` | Attach nodes and the endpoint to your network |
| `use network-security-groups` | Apply NSGs to nodes and the endpoint |
| `manage public-ips` | Only if the endpoint has a public address |
| `manage volume-family` | Boot volumes and block volumes |
| `inspect compartments` | Choose a compartment in the Console |

For **Quick Create**, the group must also create network resources: `manage` on `vcns`, `subnets`, `internet-gateways`, `nat-gateways`, `route-tables` and `security-lists`. The statement `manage virtual-network-family` above already includes these.

### Smaller roles

| Role | Statement |
|---|---|
| See that clusters exist | `inspect clusters` |
| Use kubectl | `use clusters` |
| Scale and change node pools | `use cluster-node-pools` |
| Audit operations | `read cluster-work-requests` |

**Three rules about OKE policies**

1. A policy with a *network source* condition does not work for `kubectl`. Limit API access with NSGs or security lists instead.
2. If the group is not in the default identity domain, write `'<domain>'/'<group>'`. A missing domain name is a very common mistake.
3. Policies in a parent compartment also apply to its children. Create them as low in the tree as possible.

People who only *use* a cluster need much less:

```text
Allow group oke-users to use clusters in compartment oke-course
```

`use clusters` lets them generate a kubeconfig and connect. Kubernetes RBAC then decides what they can do inside ([Module 13](13-security-access-control.md)).

If the cluster and its network or nodes are in **different compartments** and you use VCN-native pod networking, the cluster itself needs permission:

```text
Allow any-user to manage instances in compartment <nodes-compartment> where all { request.principal.id = '<cluster-ocid>' }
Allow any-user to use private-ips in compartment <network-compartment> where all { request.principal.id = '<cluster-ocid>' }
Allow any-user to use network-security-groups in compartment <network-compartment> where all { request.principal.id = '<cluster-ocid>' }
```

## 4.6 Pod networking: VCN-native or flannel

*Time: about 10 min*

| | OCI VCN-native (NPN) | Flannel overlay |
|---|---|---|
| Pod IPs | Real IPs from your VCN | Private overlay (default `10.244.0.0/16`) |
| Reachable from VCN, peered VCNs, on-premises | Yes | No |
| Security rules on pods | NSGs, security lists, flow logs | Node level only |
| Virtual nodes | Required | Not supported |
| VCN IP usage | High. Plan it | Low |
| Pods per node | `MIN((VNICs − 1) × 31, 256)` in the standard setup | Up to 110 |
| Can the cluster's type change later? | No. Choose carefully | No |

**Example:** a shape with 2 VNICs supports (2 − 1) × 31 = **31 pods**, including system pods. Flexible shapes get about one VNIC per OCPU, with a minimum of two, so a 2-OCPU node stops at 31 pods and a 4-OCPU node at 93. Size nodes by pod count as well as by CPU.

### How VCN-native pod networking works

Each node has a **primary VNIC** in the worker subnet, for its own traffic. For pods, OKE attaches one or more **secondary VNICs** in the *pod subnet* and reserves addresses on them in advance. When a pod starts, the CNI plugin gives it one of these addresses. No packet is wrapped, so pod traffic runs at normal VCN speed, and VCN flow logs show real pod addresses.

| Property | Detail |
|---|---|
| Pod subnet | Must be **private** and **regional**, in the same VCN as the workers |
| One or several | Each node pool has its own setting, so different pools can use different pod subnets and NSGs |
| Address use | Reserved per node, whether pods exist or not. `--max-pods-per-node` lowers the number |
| Pod address | Changes when the pod is recreated. Never put it in a firewall rule. Use the subnet or NSG |
| Plugin updates | From version 2.3.0, OKE never replaces the plugin on running nodes. New nodes get the new version, so replacing nodes is the clean way to update it |

**The formula explained.** One VNIC can carry 32 addresses, and one of them belongs to the VNIC itself. That leaves 31 for pods. One VNIC is the node's own. The result is `(VNICs − 1) × 31`, with a maximum of 256.

| Shape | VNICs | Pods per node |
|---|---|---|
| E5.Flex or A1.Flex, 1 or 2 OCPUs | 2 | 31 |
| E5.Flex or A1.Flex, 4 OCPUs | 4 | 93 |
| E5.Flex or A1.Flex, 8 OCPUs | 8 | 217 |
| 10 OCPUs or more | 10+ | 256 |

Newer clusters can also define **secondary VNIC profiles** with an `ipCount` for each VNIC, up to 256 addresses per node in total. Two extra uses exist: *application resources* pin a pod to one VNIC, and *Multus* gives a pod several interfaces. You need these only for special network designs.

### How flannel works

Flannel gives each node its own small network, a `/25`, from the cluster's pod CIDR. When a pod talks to a pod on another node, flannel wraps the packet inside a normal packet between the two nodes. The VCN sees only node addresses.

- The pod CIDR can be the same in many clusters, because it never leaves the cluster. This saves VCN addresses.
- The default `/16` is enough for 512 nodes. Choose `/14` for 2,000 nodes and `/12` for 5,000. **You cannot change it later.**
- When a pod calls something outside the cluster, the source address is the node's.

**Picture: where do pod addresses come from?**

```mermaid
flowchart TB
  subgraph N["VCN-native"]
    direction LR
    N1["Node<br/>10.0.1.10"] --- V1["Second VNIC in<br/>the pod subnet"] --- P1["Pods 10.0.32.5,<br/>10.0.32.6 ..."]
  end
  subgraph F["Flannel"]
    direction LR
    F1["Node<br/>10.0.1.10"] --- V2["Bridge inside<br/>the node"] --- P2["Pods 10.244.1.2,<br/>10.244.1.3 ..."]
  end
  N ~~~ F
```

**How to read it**

1. **Above:** the node gets additional network cards in the pod subnet. Every pod takes an address of your VCN.
2. So the number of cards limits the number of pods on the node.
3. **Below:** pod addresses exist only inside the cluster. Outside, everything looks as if it came from the node.
4. If another system in the VCN must reach a pod directly, only the upper way works.

### Choosing

**Choose NPN** when pods must be reached directly, for virtual nodes, or for fine-grained network security. **Choose flannel** when VCN IP space is scarce or you want more pods on small shapes.

NPN and flannel do not enforce Kubernetes `NetworkPolicy`. For that you add Calico ([Module 13](13-security-access-control.md)).

## 4.7 Network design

*Time: about 15 min*

Plan these subnets. Regional subnets are recommended.

| Subnet | Type | Example CIDR | Size guide |
|---|---|---|---|
| Kubernetes API endpoint | Public (labs) or private (production) | 10.0.0.0/29 | One IP per cluster |
| Worker nodes | Private | 10.0.1.0/24 | One IP per node |
| Load balancers | Public or private | 10.0.2.0/24 | |
| Bastion | Private | 10.0.3.0/24 | |
| Pods (NPN only) | Private | 10.0.32.0/19 | One IP per pod, pre-allocated |

### Address planning, worked example

*Expected: 3 node pools, up to 20 nodes each, 31 pods per node, one extra node per pool during upgrades.*

| Item | Calculation | Choose |
|---|---|---|
| Workers | 3 × 21 = 63 addresses | `/25` (126 usable), or `/24` for growth |
| Pods | 63 × 31 = 1,953 addresses | `/20` (4,093 usable) for double growth |
| API endpoint | 1 | `/29` |
| Load balancers | Each load balancer uses more than one address | `/24` |

OCI reserves three addresses in every subnet. Oracle's own advice is that a `/19` pod subnet is enough for most clusters, and `/16` for very large ones. If the pod subnet becomes full, you can extend it when the next range is free, or add a **second CIDR block** to it. New pods then use the new range.

Kubernetes service CIDR (default `10.96.0.0/16`) must not overlap with the VCN, peered VCNs or on-premises ranges.

### Gateways

| Gateway | Used by |
|---|---|
| Internet gateway | Public subnets |
| NAT gateway | Private nodes and pods calling the internet |
| Service gateway | Private nodes and pods calling OCI services such as OCIR, without internet |

**Route table rules**

- A **public** subnet has a route to the internet gateway. Do not add a service gateway route to the same table, because replies can then take another path than requests and get lost.
- A **private** subnet has a route to the service gateway for *All Services in Oracle Services Network*, and to the NAT gateway for `0.0.0.0/0` if internet access is needed.
- A private load balancer subnet can have an empty table.
- Keep DNS resolution on in the VCN, with the default *Internet and VCN Resolver*.

**Public and private load balancers.** From Kubernetes 1.34, a cluster can have separate default subnets for public and for private load balancers. Without a default subnet, every `LoadBalancer` service must name its subnet in an annotation, or its creation fails.

**IPv6.** From Kubernetes 1.29 a cluster can be created for IPv4 only, or for IPv4 and IPv6 together (dual stack). You decide this at creation, and the VCN and subnets must have IPv6 prefixes.

### Required rules (VCN-native example, from Oracle's docs)

| Subnet | Direction | Peer | Port | Why |
|---|---|---|---|---|
| API endpoint | In | Workers, pods | TCP 6443 | Kubernetes API |
| API endpoint | In | Workers, pods | TCP 12250 | Node to control plane |
| API endpoint | In | Workers | ICMP 3,4 | Path MTU discovery |
| API endpoint | In | Your IP or bastion subnet | TCP 6443 | kubectl |
| API endpoint | Out | Oracle Services Network | TCP all, ICMP 3,4 | OKE service |
| API endpoint | Out | Workers | TCP 10250, ICMP 3,4 | kubelet |
| API endpoint | Out | Pods | All | Webhooks, API to pods |
| Workers | In | API endpoint | TCP 10250 | kubelet |
| Workers | In | Load balancers | 30000-32767, 10256 | NodePorts and health checks |
| Workers | In | Anywhere | ICMP 3,4 | Path MTU discovery |
| Workers | Out | API endpoint | TCP 6443, 12250 | Join the cluster |
| Workers | Out | Pods | All | |
| Workers | Out | Oracle Services Network | TCP all | OCIR and OKE |
| Pods | In/Out | Workers, API endpoint, pods | All / as above | Pod traffic |
| Load balancers | In | Clients | Listener ports | Your application |
| Load balancers | Out | Workers | 30000-32767, 10256 | Backends |

Three ports to remember: **6443** (API), **12250** (node to control plane), **10250** (kubelet).

> **A trap in Oracle's example.** It gives worker nodes only a service gateway route, which is enough to pull from OCIR. Images from Docker Hub are pulled by the *node*, not by the pod. If you use public images, workers also need a NAT gateway route and TCP 443 egress. The lab below adds both.

Network security groups (NSGs) are recommended over security lists in production because rules follow the resource, not the whole subnet. The lab uses security lists to keep the commands short. [Module 15](15-terraform-cicd-gitops.md) uses NSGs.

**Picture: the network of the course cluster with its ports**

```mermaid
flowchart TB
  U["Users"] -->|"80, 443"| LB["Load balancer subnet<br/>10.0.2.0/24, public"]
  A["You, kubectl"] -->|"6443"| API["API endpoint subnet<br/>10.0.0.0/29"]
  LB -->|"30000-32767, 10256"| W["Worker subnet<br/>10.0.1.0/24, private"]
  W -->|"6443, 12250"| API
  API -->|"10250"| W
  W <--> P["Pod subnet<br/>10.0.32.0/19, private"]
  P -->|"6443, 12250"| API
  W -->|"service gateway"| O["OCIR and other<br/>OCI services"]
  W -->|"NAT gateway"| I["Internet, outgoing only"]
```

**How to read it**

1. Each box is a subnet, and each arrow is a rule that you must permit. The number is the port.
2. Users only touch the load balancer. They never reach a worker directly.
3. Look at the two arrows between workers and API endpoint. They go in **both** directions, with different ports.
4. If the arrow with 10250 is missing, `kubectl get` works, but `kubectl logs` does not.
5. Workers have no public address. They go out through the two gateways.

**Remember:** for each fault in the network, find the arrow that is missing.

### Example layouts

Oracle documents four typical networks. They differ only in what is public.

| Example | Pod network | API endpoint | Workers | Load balancers | Use |
|---|---|---|---|---|---|
| 1 | Flannel | Public | Private | Public | Tests, small teams |
| 2 | Flannel | Private | Private | Public | Production with few VCN addresses |
| 3 | VCN-native | Public | Private | Public | These labs |
| 4 | VCN-native | Private | Private | Public | **Recommended for production.** Access through a bastion, VPN or FastConnect |

See the [full rule lists](https://docs.oracle.com/en-us/iaas/Content/ContEng/Concepts/contengnetworkconfigexample.htm) for each example.

### Stateful or stateless rules, and path MTU

The labs use **stateful** rules: the reply to an allowed connection is allowed automatically. The rule for **ICMP type 3, code 4** looks strange, but is important. It carries the message "packet too big". Without it, small requests work and large responses hang, which is very hard to find.

## 4.8 Lab 4A: Quick Create in the Console

> **Time:** about 40 min, and 15 min of it is waiting
>
> **What we do:** You create a cluster with the wizard of the Console.
>
> **Why:** You see the result first. In Lab 4B you build the same by hand and understand each part.
>
> **How:** The wizard asks a few questions and creates network, cluster and nodes.
>
> **You are done when:** The cluster is *Active*, and you have deleted it again, because it costs money.

1. Developer Services > Containers & Artifacts > Kubernetes Clusters (OKE) > **Create cluster** > **Quick create**.
2. Name `oke-quick`, compartment `oke-course`, the latest non-preview version.
3. API endpoint: **Public** for this lab. Node type: **Managed**. Workers: **Private**.
4. Shape `VM.Standard.E5.Flex`, **2 OCPUs, 16 GB**, node count **3**. (Free profile: `VM.Standard.A1.Flex`, 1 OCPU, 6 GB, 2 nodes.)
5. Boot volume: 50 GB. Add your SSH public key under advanced options.
6. On the review page, keep the **enhanced** cluster. (Free profile: choose **Create a Basic cluster** to avoid the cluster fee.)
7. Create, then watch the **Work requests** tab.

### Every Quick Create field explained

| Field | Meaning and advice |
|---|---|
| Name, compartment | The new network goes into the same compartment |
| Kubernetes version | Take the newest. Versions ending in `.0` are previews |
| API endpoint | *Private* creates a private endpoint subnet. *Public* also gives a public address |
| Node type | Managed or virtual |
| Worker nodes | Private is recommended. The load balancer subnet is always public |
| Shape and image | Only shapes that your tenancy can use are shown. Keep the OKE image |
| Node count | Spread over availability domains, or fault domains |
| Boot volume | Size, in-transit encryption, and your own Vault key (AES only) |
| Image verification | Allow only signed images ([Module 14](14-security-images-encryption.md)) |
| SSH key | Without it you can never sign in to these nodes. It can be added later only for new nodes |
| Kubernetes labels | Extra labels for scheduling |

**Quick or Custom?**

| | Quick Create | Custom Create |
|---|---|---|
| Network | New, with default rules | Existing, chosen by you |
| Pod network | VCN-native | VCN-native or flannel |
| Your own key for etcd | **No** | Yes |
| Capacity type | On-demand only | All types |
| Several node pools | Later | At creation |
| NSGs, cloud-init, tags, service CIDR | No | Yes |
| Use for | First look, demos | Everything else |

Quick Create builds a VCN, subnets, gateways and rules for you. Open each one and compare it with section 4.7. When you have finished, you can keep this cluster for Module 5, or delete it and build Lab 4B. Trial and pay-as-you-go accounts start with **one basic and one enhanced** cluster per region. You can ask Oracle for more enhanced clusters, but not for more basic ones.

## 4.9 Lab 4B: Custom cluster with your own network (CLI)

> **Time:** about 2 h, and 25 min of it is waiting
>
> **What we do:** You build network, firewall rules, cluster and nodes yourself, step by step.
>
> **Why:** In real projects the wizard is not enough. Most OKE faults are network faults, and you can only find them if you know each rule.
>
> **How:** Seven steps. Each one saves an OCID, and the next one uses it.
>
> **You are done when:** `kubectl get nodes` shows your nodes as `Ready`, and the pods have addresses from `10.0.32.0/19`.

This lab builds everything explicitly. It is the best way to understand OKE networking. The Console equivalent is **Custom create**.

### The same in the Console: Custom Create, page by page

| Page | Important fields |
|---|---|
| **Cluster** | Name, version. Advanced: image verification, **etcd encryption key (only now, never later)**, add-ons, OIDC discovery, tags for the cluster, and initial tags for load balancers and block volumes |
| **Network setup** | Network type (**cannot change later**), VCN, endpoint subnet, public address, endpoint NSGs, default load balancer subnets. Advanced: services CIDR, pods CIDR for flannel, ZPR attributes |
| **Node pools** | Name, managed or virtual, version, shape, image, node count, placement with availability domain, subnet, fault domains and capacity type, pod subnet and pod NSGs. Advanced: cordon and drain settings, boot volume, cloud-init script, labels, SSH key, pods per node |
| **Review** | Basic or enhanced. **Save as stack** creates Terraform code from your choices |

Do the CLI lab first, then walk through these pages without pressing *Create*. You will recognise every field.

### Step 1: VCN and gateways

```bash
source ~/oke-course/env.sh; cd ~/oke-course
MY_IP="$(curl -s https://ifconfig.me)/32"; echo "$MY_IP"

VCN_ID=$(oci network vcn create -c "$COMPARTMENT_ID" --cidr-blocks '["10.0.0.0/16"]' \
  --display-name oke-vcn --dns-label okevcn --wait-for-state AVAILABLE --query data.id --raw-output)
IGW_ID=$(oci network internet-gateway create -c "$COMPARTMENT_ID" --vcn-id "$VCN_ID" --is-enabled true \
  --display-name oke-igw --wait-for-state AVAILABLE --query data.id --raw-output)
NAT_ID=$(oci network nat-gateway create -c "$COMPARTMENT_ID" --vcn-id "$VCN_ID" \
  --display-name oke-nat --wait-for-state AVAILABLE --query data.id --raw-output)

# The "All <region> Services in Oracle Services Network" entry
OSN_ID=$(oci network service list --query "data[?starts_with(name,'All')].id | [0]" --raw-output)
OSN_CIDR=$(oci network service list --query "data[?starts_with(name,'All')].\"cidr-block\" | [0]" --raw-output)
SGW_ID=$(oci network service-gateway create -c "$COMPARTMENT_ID" --vcn-id "$VCN_ID" \
  --services "[{\"serviceId\":\"$OSN_ID\"}]" \
  --display-name oke-sgw --wait-for-state AVAILABLE --query data.id --raw-output)
```

**What each line does**

- `source ~/oke-course/env.sh; cd ~/oke-course`: loads your settings.
- `MY_IP="$(curl -s https://ifconfig.me)/32"`: asks a web service for your public address. `/32` means "only this one address". Later, only you may reach the API.
- `oci network vcn create ...`: your private network with 65,536 addresses. `--wait-for-state AVAILABLE` waits, and `--query data.id --raw-output` gives only the OCID, which goes into `VCN_ID`.
- `oci network internet-gateway create ...`: the door to the internet, in both directions. Only public subnets use it.
- `oci network nat-gateway create ...`: a door that opens only from inside. Private nodes can download, but nobody can call them.
- `oci network service list ...`: finds the entry for "all Oracle services in this region" and its address name.
- `oci network service-gateway create ...`: a private way to Oracle services such as OCIR, without the internet.

If you run this in Cloud Shell, `MY_IP` is Cloud Shell's address and can change between sessions. Update the rule if you lose access.

### Step 2: Route tables

```bash
RT_PUB=$(oci network route-table create -c "$COMPARTMENT_ID" --vcn-id "$VCN_ID" --display-name rt-public \
  --route-rules "[{\"destination\":\"0.0.0.0/0\",\"destinationType\":\"CIDR_BLOCK\",\"networkEntityId\":\"$IGW_ID\"}]" \
  --wait-for-state AVAILABLE --query data.id --raw-output)
RT_PRIV=$(oci network route-table create -c "$COMPARTMENT_ID" --vcn-id "$VCN_ID" --display-name rt-private \
  --route-rules "[{\"destination\":\"0.0.0.0/0\",\"destinationType\":\"CIDR_BLOCK\",\"networkEntityId\":\"$NAT_ID\"},
                  {\"destination\":\"$OSN_CIDR\",\"destinationType\":\"SERVICE_CIDR_BLOCK\",\"networkEntityId\":\"$SGW_ID\"}]" \
  --wait-for-state AVAILABLE --query data.id --raw-output)
```

**What each line does**

- `oci network route-table create ... rt-public`: one rule: everything unknown (`0.0.0.0/0`) goes to the internet gateway.
- `oci network route-table create ... rt-private`: two rules: unknown addresses go to the NAT gateway, and Oracle services go to the service gateway. The more exact rule wins.

### Step 3: Security lists

Two small helper functions keep the rules readable.

```bash
API=10.0.0.0/29; WRK=10.0.1.0/24; LBS=10.0.2.0/24; BAS=10.0.3.0/24; POD=10.0.32.0/19; ANY=0.0.0.0/0

# rule <in|out> <peer> <tcp|all|icmp> [min] [max]
rule() {
  local key=source type=sourceType kind=CIDR_BLOCK
  [ "$1" = out ] && { key=destination; type=destinationType; }
  [ "$2" = "$OSN_CIDR" ] && kind=SERVICE_CIDR_BLOCK
  local base="\"$key\":\"$2\",\"$type\":\"$kind\",\"isStateless\":false"
  case $3 in
    tcp)  if [ -n "${4:-}" ]; then
            echo "{$base,\"protocol\":\"6\",\"tcpOptions\":{\"destinationPortRange\":{\"min\":$4,\"max\":${5:-$4}}}}"
          else echo "{$base,\"protocol\":\"6\"}"; fi ;;
    all)  echo "{$base,\"protocol\":\"all\"}" ;;
    icmp) echo "{$base,\"protocol\":\"1\",\"icmpOptions\":{\"type\":3,\"code\":4}}" ;;
  esac
}
join() { local IFS=,; echo "[$*]"; }
seclist() { # name ingress egress
  oci network security-list create -c "$COMPARTMENT_ID" --vcn-id "$VCN_ID" --display-name "$1" \
    --ingress-security-rules "$2" --egress-security-rules "$3" \
    --wait-for-state AVAILABLE --query data.id --raw-output
}

SL_API=$(seclist sl-api \
  "$(join "$(rule in $WRK tcp 6443)" "$(rule in $WRK tcp 12250)" "$(rule in $WRK icmp)" \
          "$(rule in $POD tcp 6443)" "$(rule in $POD tcp 12250)" \
          "$(rule in $BAS tcp 6443)" "$(rule in "$MY_IP" tcp 6443)")" \
  "$(join "$(rule out "$OSN_CIDR" tcp)" "$(rule out "$OSN_CIDR" icmp)" "$(rule out $WRK tcp 10250)" \
          "$(rule out $WRK icmp)" "$(rule out $POD all)")")

SL_WRK=$(seclist sl-workers \
  "$(join "$(rule in $API tcp 10250)" "$(rule in $ANY icmp)" "$(rule in $BAS tcp 22)" "$(rule in $POD all)" \
          "$(rule in $LBS tcp 30000 32767)" "$(rule in $LBS tcp 10256)")" \
  "$(join "$(rule out $POD all)" "$(rule out $ANY icmp)" "$(rule out "$OSN_CIDR" tcp)" \
          "$(rule out $API tcp 6443)" "$(rule out $API tcp 12250)" "$(rule out $ANY tcp 443)")")

SL_POD=$(seclist sl-pods \
  "$(join "$(rule in $WRK all)" "$(rule in $API all)" "$(rule in $POD all)" "$(rule in $LBS all)")" \
  "$(join "$(rule out $POD all)" "$(rule out $WRK all)" "$(rule out "$OSN_CIDR" icmp)" "$(rule out "$OSN_CIDR" tcp)" \
          "$(rule out $ANY tcp 443)" "$(rule out $API tcp 6443)" "$(rule out $API tcp 12250)")")

SL_LB=$(seclist sl-lb \
  "$(join "$(rule in $ANY tcp 80)" "$(rule in $ANY tcp 443)")" \
  "$(join "$(rule out $WRK tcp 30000 32767)" "$(rule out $WRK tcp 10256)" "$(rule out $POD all)")")

SL_BAS=$(seclist sl-bastion "[]" "$(join "$(rule out $API tcp 6443)" "$(rule out $WRK tcp 22)")")
```

**What each line does**

- `API=...; WRK=...; LBS=...; BAS=...; POD=...; ANY=...`: short names for the address ranges of the five subnets. `ANY` is everybody.
- `rule() { ... }`: a helper that prints **one** firewall rule as JSON. `rule in $WRK tcp 6443` reads as: "allow TCP from the workers to port 6443".
- `join() { ... }`: puts several rules into one list with commas and `[ ]`.
- `seclist() { ... }`: creates a security list from a name, the rules for incoming and the rules for outgoing traffic.
- `SL_API=$(seclist sl-api ...)`: the control plane. Workers and pods may call 6443 (Kubernetes API) and 12250 (node check-in). The control plane may call the kubelet on 10250.
- `SL_WRK=$(seclist sl-workers ...)`: the workers. The load balancer may reach the node ports 30000 to 32767 and the health check 10256. The bastion may use SSH.
- `SL_POD=$(seclist sl-pods ...)`: the pods. They may talk to each other, to the API, to Oracle services and to web pages with HTTPS.
- `SL_LB=$(seclist sl-lb ...)`: the load balancer. This is the only list that lets *everybody* in, and only on 80 and 443.
- `SL_BAS=$(seclist sl-bastion ...)`: the bastion. Nothing comes in here, and out it may only reach the API and SSH on the workers.
- `rule in ... icmp`: small network messages of the kind "this packet is too big". Without them, large transfers can hang.

The pod list also allows traffic from the load balancer subnet, and the load balancer list allows traffic to pods. The OCI native ingress controller needs this because it sends traffic straight to pod IPs.

### Step 4: Subnets

```bash
subnet() { # name label cidr routetable seclist private?
  oci network subnet create -c "$COMPARTMENT_ID" --vcn-id "$VCN_ID" --display-name "$1" --dns-label "$2" \
    --cidr-block "$3" --route-table-id "$4" --security-list-ids "[\"$5\"]" --prohibit-public-ip-on-vnic "$6" \
    --wait-for-state AVAILABLE --query data.id --raw-output
}
API_SUBNET=$(subnet api api $API "$RT_PUB"  "$SL_API" false)
WRK_SUBNET=$(subnet workers workers $WRK "$RT_PRIV" "$SL_WRK" true)
LB_SUBNET=$(subnet loadbalancers lbs $LBS "$RT_PUB"  "$SL_LB"  false)
BAS_SUBNET=$(subnet bastion bastion $BAS "$RT_PRIV" "$SL_BAS" true)
POD_SUBNET=$(subnet pods pods $POD "$RT_PRIV" "$SL_POD" true)

cat >> ~/oke-course/env.sh <<ENV
export VCN_ID="$VCN_ID"
export API_SUBNET="$API_SUBNET"
export WRK_SUBNET="$WRK_SUBNET"
export LB_SUBNET="$LB_SUBNET"
export BAS_SUBNET="$BAS_SUBNET"
export POD_SUBNET="$POD_SUBNET"
ENV
```

**What each line does**

- `subnet() { ... }`: a helper with six inputs, so that you do not write the long command five times.
- `API_SUBNET=...`, `LB_SUBNET=...`: public subnets: they use `RT_PUB`, and `false` at the end means that public addresses are allowed.
- `WRK_SUBNET=...`, `BAS_SUBNET=...`, `POD_SUBNET=...`: private subnets: they use `RT_PRIV`, and `true` *forbids* public addresses.
- `cat >> ~/oke-course/env.sh <<ENV`: saves the OCIDs. Almost every later module needs them.

### Step 5: The cluster

```bash
echo "$LAB_PROFILE: $CLUSTER_TYPE"      # set in env.sh, Module 0
oci ce cluster create --name oke-lab -c "$COMPARTMENT_ID" --vcn-id "$VCN_ID" \
  --kubernetes-version "$K8S_VERSION" --type "$CLUSTER_TYPE" \
  --endpoint-subnet-id "$API_SUBNET" --endpoint-public-ip-enabled true \
  --service-lb-subnet-ids "[\"$LB_SUBNET\"]" \
  --cluster-pod-network-options '[{"cniType":"OCI_VCN_IP_NATIVE"}]' \
  --services-cidr 10.96.0.0/16 \
  --wait-for-state SUCCEEDED --wait-for-state FAILED

export CLUSTER_ID=$(oci ce cluster list -c "$COMPARTMENT_ID" --name oke-lab --lifecycle-state ACTIVE \
  --query 'data[0].id' --raw-output)
echo "export CLUSTER_ID=\"$CLUSTER_ID\"" >> ~/oke-course/env.sh
```

**What each line does**

- `echo "$LAB_PROFILE: $CLUSTER_TYPE"`: a last check before you create something that costs money.
- `oci ce cluster create`: orders the control plane. It takes several minutes.
- `--endpoint-subnet-id`, `--endpoint-public-ip-enabled true`: where the API server is, and that it has a public address.
- `--service-lb-subnet-ids`: where Kubernetes puts new load balancers.
- `--cluster-pod-network-options ... OCI_VCN_IP_NATIVE`: each pod gets a real address from your network. This cannot be changed later.
- `--services-cidr 10.96.0.0/16`: addresses for Services. They exist only inside the cluster and must not overlap with your network.
- `--wait-for-state SUCCEEDED --wait-for-state FAILED`: wait until the work has ended, in success *or* in failure. With only `SUCCEEDED` you would wait for a long time after an error.
- `oci ce cluster list ... --lifecycle-state ACTIVE`: finds the OCID of the new cluster by its name.
- `echo "export CLUSTER_ID=..." >> ~/oke-course/env.sh`: saves it.

### Step 6: The node pool

```bash
# Newest OKE image for your node architecture and this Kubernetes version
IMG=$(oke_image "$K8S_VERSION")
echo "$IMG"     # must be an image OCID, not empty

[ -f ~/.ssh/id_rsa.pub ] || ssh-keygen -t rsa -b 4096 -N '' -f ~/.ssh/id_rsa
# One placement for every availability domain in the region
PLACEMENT=$(oci iam availability-domain list -c "$TENANCY_ID" | \
  jq -c --arg s "$WRK_SUBNET" '[.data[] | {availabilityDomain: .name, subnetId: $s}]')

oci ce node-pool create --cluster-id "$CLUSTER_ID" -c "$COMPARTMENT_ID" --name pool-main \
  --kubernetes-version "$K8S_VERSION" \
  --node-shape "$NODE_SHAPE" --node-shape-config "{\"ocpus\":$NODE_OCPUS,\"memoryInGBs\":$NODE_MEM}" \
  --node-source-details "{\"sourceType\":\"IMAGE\",\"imageId\":\"$IMG\",\"bootVolumeSizeInGBs\":50}" \
  --size "$NODE_COUNT" --placement-configs "$PLACEMENT" \
  --cni-type OCI_VCN_IP_NATIVE --pod-subnet-ids "[\"$POD_SUBNET\"]" --max-pods-per-node 31 \
  --initial-node-labels '[{"key":"pool","value":"main"}]' \
  --ssh-public-key "$(cat ~/.ssh/id_rsa.pub)" \
  --wait-for-state SUCCEEDED --wait-for-state FAILED

export NODE_POOL_ID=$(oci ce node-pool list -c "$COMPARTMENT_ID" --cluster-id "$CLUSTER_ID" --name pool-main \
  --query 'data[0].id' --raw-output)
echo "export NODE_POOL_ID=\"$NODE_POOL_ID\"" >> ~/oke-course/env.sh
```

**What each line does**

- `IMG=$(oke_image "$K8S_VERSION")`, `echo "$IMG"`: your function from Module 0 finds the newest node image. If the output is empty, stop here: version or processor is wrong.
- `[ -f ~/.ssh/id_rsa.pub ] || ssh-keygen ...`: makes an SSH key only if you have none.
- `PLACEMENT=$(oci iam availability-domain list ... | jq ...)`: makes one entry for each availability domain, so that the nodes are spread. `jq` builds JSON from JSON.
- `oci ce node-pool create`: orders the machines.
- `--node-shape`, `--node-shape-config`: the kind of machine, and how much CPU and memory.
- `--node-source-details`: the image and a system disk of 50 GB.
- `--size`, `--placement-configs`: how many, and where.
- `--pod-subnet-ids`, `--max-pods-per-node 31`: where the pods get addresses, and how many pods fit on one node.
- `--initial-node-labels`, `--ssh-public-key`: a label `pool=main` for later selections, and your key for Module 5.
- `export NODE_POOL_ID=...`, `echo ... >> env.sh`: finds and saves the OCID of the pool.


**High availability:** the placement list spreads three nodes over three availability domains. In a region with one domain, OKE spreads them over fault domains.

### Step 7: Verify

```bash
oci ce cluster create-kubeconfig --cluster-id "$CLUSTER_ID" --file ~/.kube/config \
  --region "$REGION" --token-version 2.0.0 --kube-endpoint PUBLIC_ENDPOINT
kubectl get nodes -o wide
kubectl get pods -n kube-system -o wide
kubectl create deployment hello --image=docker.io/library/nginx:alpine --replicas=2
kubectl get pods -o wide        # pod IPs come from 10.0.32.0/19
kubectl delete deployment hello
```

**What each line does**

- `oci ce cluster create-kubeconfig ...`: writes the access data to `~/.kube/config`. `PUBLIC_ENDPOINT` means: use the public address.
- `kubectl get nodes -o wide`: the most important check. `NotReady` in the first minutes is normal.
- `kubectl get pods -n kube-system -o wide`: the helpers on your nodes: DNS, network, proxy. All must be `Running`.
- `kubectl create deployment hello --image=... --replicas=2`: a quick test program, without a file.
- `kubectl get pods -o wide`: look at the column `IP`: these are real addresses of your pod subnet.
- `kubectl delete deployment hello`: removes the test.

## 4.10 After creation: a production checklist

*Time: about 5 min*

The lab uses a public API endpoint so you can start quickly. For real workloads, compare with this list:

| Item | Lab 4B | Production |
|---|---|---|
| Cluster type | Enhanced | Enhanced |
| API endpoint | Public, limited to your address | Private, reached by bastion or VPN |
| Rules | Security lists | NSGs, one for each role |
| Node pools | One | A system pool with 3 nodes, and separate application pools |
| Node size | 2 OCPUs, 16 GB | 4 to 16 OCPUs. Very small nodes waste capacity on system pods |
| Boot volume | 50 GB | 100 GB or more, own key if required |
| etcd key | Oracle | Your own, if your rules demand it. **Decide before creation** |
| Access | Administrator | Groups with `use clusters` and RBAC |
| Created by | Commands | Terraform ([Module 15](15-terraform-cicd-gitops.md)) |

## Common problems

| Symptom | Likely cause |
|---|---|
| `Out of host capacity` | No capacity for the shape in that availability domain. Remove that domain from the placement, use another shape, or retry |
| Nodes stay `Creating`, then fail to register | Rules for 6443 or 12250 are missing, or there is no service gateway or NAT route |
| Nodes are `NotReady` | The CNI cannot get IPs: pod subnet missing, full or blocked |
| Node pool creation says the image is invalid | The image version or architecture does not match |
| `NotAuthorizedOrNotFound` | An IAM policy is missing, or the compartment or region is wrong |
| `short name mode is enforcing` | Use the full image name, such as `docker.io/library/nginx:alpine` |
| `kubectl` times out | Your IP is not allowed on 6443 |

See the errors for a failed operation:

```bash
oci ce work-request list -c "$COMPARTMENT_ID" --resource-id "$CLUSTER_ID" --query 'data[].{op:"operation-type",status:status,id:id}' --output table
oci ce work-request-error list -c "$COMPARTMENT_ID" --work-request-id <work-request-ocid>
```

**What each line does**

- `oci ce work-request list ...`: every larger action in OCI is a *work request*. This lists them with their status.
- `oci ce work-request-error list --work-request-id ...`: prints the reason for a failure, often a limit, a right or missing capacity.

## Key points to remember

*Time: about 5 min*

- Oracle runs the control plane. You run nodes, applications, rights and network.
- Production uses an enhanced cluster, and nodes in private subnets.
- A node pool is a promise about the number of nodes.
- VCN-native pods get VCN addresses, so plan enough. Flannel hides them behind the node.
- The network plugin and the ranges cannot be changed later. Plan first.
- If creation fails, read the errors of the work request.

## Skill check

*Time: about 10 min*

1. Who patches the control plane, and who patches managed worker nodes?
2. Name four features that need an enhanced cluster.
3. Can you change an enhanced cluster back to basic?
4. What are ports 6443, 12250 and 10250 for?
5. A shape has 4 VNICs. How many pods per node can it run in a standard VCN-native setup?
6. Private workers can pull from OCIR but not from Docker Hub. What is missing?
7. Which pod network do virtual nodes require?
8. Your on-premises network uses 10.96.0.0/16. What must you change when creating the cluster?

<details>
<summary>Answers</summary>

1. Oracle patches the control plane. You update worker nodes, using OKE images and node cycling.
2. Any four of: virtual nodes, self-managed nodes, workload identity, add-on management, node cycling, OIDC discovery, higher node limits, SLA.
3. No.
4. Kubernetes API, node to control plane communication, and kubelet.
5. (4 − 1) × 31 = 93.
6. A NAT gateway route and TCP 443 egress on the worker subnet.
7. VCN-native pod networking.
8. The Kubernetes services CIDR, because the default overlaps.

</details>

## References

- [OKE overview](https://docs.oracle.com/en-us/iaas/Content/ContEng/Concepts/contengoverview.htm)
- [Comparing enhanced and basic clusters](https://docs.oracle.com/en-us/iaas/Content/ContEng/Tasks/contengcomparingenhancedwithbasicclusters_topic.htm)
- [Policy configuration](https://docs.oracle.com/en-us/iaas/Content/ContEng/Concepts/contengpolicyconfig.htm)
- [Network resource configuration](https://docs.oracle.com/en-us/iaas/Content/ContEng/Concepts/contengnetworkconfig.htm) and [examples](https://docs.oracle.com/en-us/iaas/Content/ContEng/Concepts/contengnetworkconfigexample.htm)
- [Pod networking](https://docs.oracle.com/en-us/iaas/Content/ContEng/Concepts/contengpodnetworking.htm)
- [CIDR block planning](https://docs.oracle.com/en-us/iaas/Content/ContEng/Concepts/contengcidrblocks.htm)
- [Supported images and shapes](https://docs.oracle.com/en-us/iaas/Content/ContEng/Reference/contengimagesshapes.htm)
