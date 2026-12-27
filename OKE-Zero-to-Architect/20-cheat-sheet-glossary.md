# Module 20: Cheat Sheet and Glossary

Previous: [Module 19: Practice exam](19-practice-exam.md) · [Course home](README.md) · Next: [Module 21: MyLearn map and references](21-mylearn-map-and-references.md)

## OKE with the OCI CLI

```bash
# Versions, images and add-ons
oci ce cluster-options get --cluster-option-id all --query 'data."kubernetes-versions"'
oci ce node-pool-options get --node-pool-option-id all --query 'data.sources[]."source-name"'
oci ce addon-option list --kubernetes-version v1.37.1 --query 'data[].name'
# Clusters
oci ce cluster list -c "$COMPARTMENT_ID" --output table --query 'data[].{name:name,state:"lifecycle-state",type:type,id:id}'
oci ce cluster create-kubeconfig --cluster-id "$CLUSTER_ID" --file ~/.kube/config --region "$REGION" --token-version 2.0.0 --kube-endpoint PUBLIC_ENDPOINT
oci ce cluster update --cluster-id "$CLUSTER_ID" --kubernetes-version <version>
# Node pools
oci ce node-pool list -c "$COMPARTMENT_ID" --cluster-id "$CLUSTER_ID"
oci ce node-pool update --node-pool-id "$NODE_POOL_ID" --size 3
oci ce node-pool delete-node --node-pool-id "$NODE_POOL_ID" --node-id <instance-ocid> --is-decrement-size true
# Failures
oci ce work-request list -c "$COMPARTMENT_ID" --cluster-id "$CLUSTER_ID"
oci ce work-request-error list -c "$COMPARTMENT_ID" --work-request-id <id>
```

**What each line does**

- `oci ce cluster-options get`, `oci ce node-pool-options get`, `oci ce addon-option list`: what is possible: versions, images, add-ons.
- `oci ce cluster list`, `oci ce cluster create-kubeconfig`, `oci ce cluster update`: find a cluster, get access to it, change it.
- `oci ce node-pool list`, `oci ce node-pool update --size`, `oci ce node-pool delete-node`: find a pool, change the number of nodes, remove one certain node.
- `oci ce work-request list`, `oci ce work-request-error list`: what failed, and why.

## kubectl

```bash
kubectl get pods -A -o wide                         kubectl describe pod <pod>
kubectl logs <pod> -c <container> --previous        kubectl exec -it <pod> -- sh
kubectl rollout status|history|undo deploy/<name>   kubectl scale deploy/<name> --replicas=3
kubectl top nodes|pods                              kubectl auth can-i <verb> <resource>
kubectl cordon|uncordon <node>                      kubectl drain <node> --ignore-daemonsets --delete-emptydir-data
kubectl explain deployment.spec.strategy            kubectl diff -f file.yaml
kubectl create deploy x --image=y --dry-run=client -o yaml
```

**What each line does**

- `kubectl get`, `kubectl describe`, `kubectl logs`, `kubectl exec`: look: a list, all details with events, the output, a command inside.
- `kubectl rollout`, `kubectl scale`: updates and going back, number of copies.
- `kubectl top`, `kubectl auth can-i`: current use, and "may I do this?".
- `kubectl cordon`, `kubectl drain`: close a node, empty a node.
- `kubectl explain`, `kubectl diff`, `--dry-run=client -o yaml`: manual, "what would change?", and make YAML without creating anything.

## Ports

| Port | Use |
|---|---|
| 6443 | Kubernetes API |
| 12250 | Workers and pods to control plane |
| 10250 | API to kubelet |
| 10256 | kube-proxy health, used by load balancers |
| 30000-32767 | NodePorts |
| 22 | SSH |
| 111, 2048-2050, 2051 | File Storage NFS, and encrypted FSS |
| 53 | DNS |

## Numbers

| Item | Value (December 2026) |
|---|---|
| Always Free Arm | 2 OCPUs, 12 GB |
| Always Free block storage | 200 GB with boot volumes |
| Smallest block volume PVC | 50 GB |
| Largest block volume | 32 TB |
| Volumes per node (driver default) | 32 |
| Smallest shape for Ultra High Performance (E4, E5, E6, A1) | 16 OCPUs |
| Clusters per region, pay-as-you-go | 1 basic and 1 enhanced to start |
| Clusters per region, Universal Credits | 15 basic and 15 enhanced |
| Pods as load balancer backends | 512 |
| Pods per managed node | 110 with flannel. `MIN((VNICs−1)×31, 256)` with VCN-native |
| Managed nodes per basic cluster | 1,000 |
| Version skew | Workers up to 3 minor versions behind |
| Certificate life | 5 years |
| Backend sets per OCI Load Balancer | 16 |

## Annotations and labels

| Purpose | Key |
|---|---|
| LB or NLB | `oci.oraclecloud.com/load-balancer-type` |
| LB bandwidth | `service.beta.kubernetes.io/oci-load-balancer-shape`, `-shape-flex-min`, `-shape-flex-max` |
| Internal LB | `service.beta.kubernetes.io/oci-load-balancer-internal` |
| TLS | `service.beta.kubernetes.io/oci-load-balancer-ssl-ports`, `-tls-secret` |
| Rule management | `oci.oraclecloud.com/security-rule-management-mode` |
| Internal NLB | `oci-network-load-balancer.oraclecloud.com/internal` |
| Availability domain | `topology.kubernetes.io/zone` |
| Fault domain | `oci.oraclecloud.com/fault-domain` |
| Preemptible node | `oci.oraclecloud.com/oke-is-preemptible` |
| Break glass | `oracle.image-policy.k8s.io/break-glass` |

## Glossary

| Term | Meaning |
|---|---|
| **API** | Interface through which programs talk to each other, usually over HTTP |
| **Availability domain (AD)** | One or more isolated data centres in a region |
| **Add-on** | Cluster software such as CoreDNS that OKE installs and can update |
| **Bastion** | OCI service for time-limited SSH access to private resources |
| **CCM** | Cloud controller manager. Connects Kubernetes to OCI, for example to create load balancers |
| **CNI** | Container Network Interface. Plugin that gives pods their network |
| **Compartment** | Logical container for OCI resources, used for access and cost |
| **Container** | Running copy of an image: an isolated process on a shared kernel |
| **Control plane** | The brain of a cluster: API server, etcd, scheduler, controllers |
| **CIDR** | Notation for a range of addresses, such as `10.0.1.0/24` |
| **CRD** | Custom resource definition. Adds a new object type to Kubernetes |
| **CSI** | Container Storage Interface. Plugin that provides volumes |
| **DaemonSet** | One pod on every node |
| **Deployment** | Keeps a number of equal pods running and updates them |
| **DRG** | Dynamic routing gateway. Connects VCNs, regions and on-premises networks |
| **Dynamic group** | IAM group whose members are OCI resources, such as instances |
| **Fault domain (FD)** | Separate hardware group inside an AD. Each AD has three |
| **Gateway API** | Newer Kubernetes standard for routing traffic. Successor to Ingress |
| **Helm chart** | Package of Kubernetes manifests with settings |
| **HPA / VPA** | Autoscaling of the number of pods / of their CPU and memory |
| **Image** | Packed application with everything it needs. Never changes |
| **Ingress** | Rules that send web traffic to services by host name and path |
| **kubelet** | Agent on each node that starts containers |
| **Kubernetes** | System that runs containers on many machines and keeps the desired state |
| **KMS / Vault** | OCI services for keys and secrets |
| **Label / selector** | Name-value sticker on an object / search for objects by sticker |
| **Manifest** | YAML file that describes a Kubernetes object |
| **Namespace** | Folder in a cluster that separates teams or environments |
| **Node** | Machine that runs pods |
| **Node cycling** | OKE feature that replaces nodes or boot volumes step by step |
| **NPN** | VCN-native pod networking |
| **NSG** | Network security group. Firewall rules attached to resources |
| **OCID** | Unique identifier of an OCI resource |
| **OCIR** | OCI Container Registry |
| **OCPU** | Oracle's CPU unit. On x86 it equals 2 vCPUs |
| **OSOK** | OCI Service Operator for Kubernetes |
| **Pod** | Smallest unit in Kubernetes: one or more containers with a shared address |
| **Probe** | Health question from the kubelet: ready, alive or started? |
| **PDB** | PodDisruptionBudget. Limits voluntary interruptions |
| **PV / PVC** | A piece of storage / a request for storage |
| **Reconciliation** | Loop that compares desired and actual state and corrects the difference |
| **Registry** | Server that stores images |
| **Request / limit** | Reserved amount / maximum of CPU and memory for a container |
| **RBAC** | Role-based access control inside Kubernetes |
| **RPO / RTO** | Acceptable data loss / acceptable time to recover |
| **Service** | One stable name and address for a group of pods |
| **Service gateway** | Private path from a VCN to Oracle services |
| **Taint / toleration** | Node repels pods / pod is allowed anyway |
| **TLS** | Encryption for network connections, used by HTTPS |
| **VCN** | Virtual cloud network |
| **VNIC** | Virtual network card. Limits pods per node with NPN |
| **Workload identity** | OCI permissions for a Kubernetes service account, without keys |
| **ZPR** | Zero Trust Packet Routing. Intent-based network rules |
