# Module 4: Introduction to OKE and Managed Nodes

**Level:** Beginner to intermediate · **Cost:** Fits Always Free if you follow the sizes shown · **MyLearn module covered:** 4

Previous: [Module 3: Kubernetes basics](03-kubernetes-basics.md) · [Course home](README.md) · Next: [Module 5: Cluster access](05-cluster-access.md)

## What you will be able to do

- Explain what Oracle manages and what you manage
- Choose between basic and enhanced clusters, node types and pod networking options
- Write the IAM policies and design the network
- Create a cluster with Quick Create, and with full control using your own VCN

## 4.1 What OKE is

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

## 4.2 Basic and enhanced clusters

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

You can upgrade basic to enhanced. **You cannot go back.** Use basic to learn cheaply, and enhanced for production.

Create the enhanced cluster only when you reach the modules that need it (6, 7 and parts of 11 to 14), and delete it when you finish.

## 4.3 Node types

| Type | Best for |
|---|---|
| **Managed nodes** | Most workloads. Full Kubernetes features |
| **Virtual nodes** | Serverless, spiky, stateless workloads. Several Kubernetes features are missing ([Module 6](06-virtual-nodes.md)) |
| **Self-managed nodes** | Special needs such as RDMA cluster networks ([Module 7](07-self-managed-nodes.md)) |

One enhanced cluster can mix them.

### Images and shapes

| Image type | Meaning |
|---|---|
| **OKE image** (recommended) | Oracle Linux with Kubernetes components preinstalled. Boots fastest. The version in the image name must match the node pool version |
| Platform image | Plain Oracle Linux. Installs components at first boot. Not recommended from Kubernetes 1.35 |
| Custom image | Your own, ideally built from an OKE image. Chosen with the CLI or API |

From Kubernetes 1.35, nodes need cgroups v2. Ubuntu is documented separately and has extra steps.

| Shape family | Notes |
|---|---|
| `VM.Standard.A1.Flex` | Ampere Arm. Always Free allowance. Images must be Arm |
| `VM.Standard.E4.Flex`, `E5.Flex` | AMD x86, general purpose. You choose OCPU and memory |
| `VM.Optimized3.Flex` | High clock speed |
| `VM.GPU.*`, `BM.GPU.*` | GPUs |
| `BM.*` | Bare metal |

On x86, 1 OCPU is 2 vCPUs. On Ampere A1, 1 OCPU is one core.

## 4.4 Kubernetes versions

OKE supports three minor versions for new clusters, and keeps a fourth for at least 30 days after a new release. In December 2026 these are 1.37, 1.36 and 1.35. Versions ending in `.0` are previews and not for production.

```bash
oci ce cluster-options get --cluster-option-id all --query 'data."kubernetes-versions"'
```

Always check the [release calendar](https://docs.oracle.com/en-us/iaas/Content/ContEng/Concepts/contengaboutk8sversions.htm). Notable recent changes:

- **1.34:** CRI-O requires **fully qualified image names**. `nginx` fails, `docker.io/library/nginx:alpine` works. All OKE labs here use full names.
- **1.35:** nodes need cgroups v2, and platform images are not recommended.
- **1.36.1:** customer-managed encryption of Secrets uses KMS provider v2.
- **1.37:** default load balancers are flexible at 100 Mbps, and a `LoadBalancer` service can only use a TLS secret from its own namespace.

## 4.5 IAM policies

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

| | OCI VCN-native (NPN) | Flannel overlay |
|---|---|---|
| Pod IPs | Real IPs from your VCN | Private overlay (default `10.244.0.0/16`) |
| Reachable from VCN, peered VCNs, on-premises | Yes | No |
| Security rules on pods | NSGs, security lists, flow logs | Node level only |
| Virtual nodes | Required | Not supported |
| VCN IP usage | High. Plan it | Low |
| Pods per node | `MIN((VNICs − 1) × 31, 256)` in the standard setup | Up to 110 |
| Can the cluster's type change later? | No. Choose carefully | No |

**Example:** a shape with 2 VNICs supports (2 − 1) × 31 = **31 pods**, including system pods. A small free-tier Arm node therefore fills up on pod count or CPU quickly.

**Choose NPN** when pods must be reached directly, for virtual nodes, or for fine-grained network security. **Choose flannel** when VCN IP space is scarce or you want more pods on small shapes.

NPN and flannel do not enforce Kubernetes `NetworkPolicy`. For that you add Calico ([Module 13](13-security-access-control.md)).

## 4.7 Network design

Plan these subnets. Regional subnets are recommended.

| Subnet | Type | Example CIDR | Size guide |
|---|---|---|---|
| Kubernetes API endpoint | Public (labs) or private (production) | 10.0.0.0/29 | One IP per cluster |
| Worker nodes | Private | 10.0.1.0/24 | One IP per node |
| Load balancers | Public or private | 10.0.2.0/24 | |
| Bastion | Private | 10.0.3.0/24 | |
| Pods (NPN only) | Private | 10.0.32.0/19 | One IP per pod, pre-allocated |

Kubernetes service CIDR (default `10.96.0.0/16`) must not overlap with the VCN, peered VCNs or on-premises ranges.

### Gateways

| Gateway | Used by |
|---|---|
| Internet gateway | Public subnets |
| NAT gateway | Private nodes and pods calling the internet |
| Service gateway | Private nodes and pods calling OCI services such as OCIR, without internet |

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

## 4.8 Lab 4A: Quick Create in the Console

1. Developer Services > Containers & Artifacts > Kubernetes Clusters (OKE) > **Create cluster** > **Quick create**.
2. Name `oke-quick`, compartment `oke-course`, the latest non-preview version.
3. API endpoint: **Public** for this lab. Node type: **Managed**. Workers: **Private**.
4. Shape `VM.Standard.A1.Flex`, **1 OCPU, 6 GB**, node count **2**.
5. Boot volume: 50 GB. Add your SSH public key under advanced options.
6. On the review page, choose **Create a Basic cluster** to avoid the cluster fee.
7. Create, then watch the **Work requests** tab.

Quick Create builds a VCN, subnets, gateways and rules for you. Open each one and compare it with section 4.7. When you have finished, you can keep this cluster for Module 5, or delete it and build Lab 4B. Trial and pay-as-you-go accounts can have only one basic cluster per region.

## 4.9 Lab 4B: Custom cluster with your own network (CLI)

This lab builds everything explicitly. It is the best way to understand OKE networking. The Console equivalent is **Custom create**.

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

### Step 5: The cluster

```bash
export CLUSTER_TYPE=BASIC_CLUSTER        # use ENHANCED_CLUSTER for modules 6 and 7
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

### Step 6: The node pool

```bash
VER="${K8S_VERSION#v}"
# Newest OKE image for Arm and this Kubernetes version
IMG=$(oci ce node-pool-options get --node-pool-option-id "$CLUSTER_ID" \
  --query "data.sources[?contains(\"source-name\",'aarch64') && contains(\"source-name\",'OKE-$VER')].\"image-id\" | [0]" --raw-output)
echo "$IMG"     # must be an image OCID, not empty

[ -f ~/.ssh/id_rsa.pub ] || ssh-keygen -t rsa -b 4096 -N '' -f ~/.ssh/id_rsa
AD=$(oci iam availability-domain list -c "$TENANCY_ID" --query 'data[0].name' --raw-output)

oci ce node-pool create --cluster-id "$CLUSTER_ID" -c "$COMPARTMENT_ID" --name pool-arm \
  --kubernetes-version "$K8S_VERSION" \
  --node-shape VM.Standard.A1.Flex --node-shape-config '{"ocpus":1,"memoryInGBs":6}' \
  --node-source-details "{\"sourceType\":\"IMAGE\",\"imageId\":\"$IMG\",\"bootVolumeSizeInGBs\":50}" \
  --size 2 --placement-configs "[{\"availabilityDomain\":\"$AD\",\"subnetId\":\"$WRK_SUBNET\"}]" \
  --cni-type OCI_VCN_IP_NATIVE --pod-subnet-ids "[\"$POD_SUBNET\"]" --max-pods-per-node 31 \
  --initial-node-labels '[{"key":"pool","value":"arm"}]' \
  --ssh-public-key "$(cat ~/.ssh/id_rsa.pub)" \
  --wait-for-state SUCCEEDED --wait-for-state FAILED

export NODE_POOL_ID=$(oci ce node-pool list -c "$COMPARTMENT_ID" --cluster-id "$CLUSTER_ID" --name pool-arm \
  --query 'data[0].id' --raw-output)
echo "export NODE_POOL_ID=\"$NODE_POOL_ID\"" >> ~/oke-course/env.sh
```

For x86, change the shape to `VM.Standard.E4.Flex` and select images whose name does **not** contain `aarch64` or `GPU`.

**High availability:** in a region with three availability domains, list one placement per domain. In a single-domain region, OKE spreads nodes across fault domains.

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

## Common problems

| Symptom | Likely cause |
|---|---|
| `Out of host capacity` | No free Arm capacity in that availability domain. Change the AD or retry |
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

## Skill check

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
