# Module 30: OKE Compared with EKS, AKS and GKE

**Level:** Intermediate to architect · **Cost:** Free

Previous: [Module 29: Kubernetes certifications](29-kubernetes-certifications.md) · [Course home](README.md) · Next: [Module 31: Incident stories and runbooks](31-incidents-and-runbooks.md)

Interviewers ask this often: "You know OKE. We use AWS. Can you work with it?" Yes. Kubernetes itself is the same. What changes is everything around it.

## Learning objectives

After this module you can:

- Translate OCI words into AWS, Azure and Google words
- Explain the important differences without advertising
- Name what must change when a workload moves

## Time plan

**Total time.** First round: **40 min**

| Part | Time | Round | Session |
|---|---|---|---|
| 30.1 What is the same everywhere | 5 min | First | 1 |
| 30.2 The dictionary | 5 min | First | 1 |
| 30.3 Important differences | 5 min | First | 1 |
| 30.4 A fair comparison | 5 min | First | 1 |
| 30.5 What changes when a workload moves? | 5 min | First | 1 |
| 30.6 Interview questions | 5 min | First | 1 |
| Skill check | 10 min | First | 1 |

The times are estimates for a first try. [How to use them](README.md#how-much-time-you-need).

## 30.1 What is the same everywhere

*Time: about 5 min*

Pods, Deployments, Services, RBAC, Helm, `kubectl`, probes, autoscaling with HPA, network policies as an API. The provider runs the control plane, and you run applications. Most of your daily Kubernetes work moves with you.

## 30.2 The dictionary

*Time: about 5 min*

| Topic | OCI | AWS | Azure | Google Cloud |
|---|---|---|---|---|
| Managed Kubernetes | OKE | EKS | AKS | GKE |
| Account structure | Tenancy, compartment | Organization, account | Tenant, subscription, resource group | Organization, project |
| Private network | VCN | VPC | VNet | VPC (global) |
| Firewall at the resource | NSG | Security group | Network security group | Firewall rules |
| Data centre group | Availability domain | Availability zone | Availability zone | Zone |
| Virtual machine | Compute instance | EC2 | Virtual machine | Compute Engine |
| Group of nodes | Node pool | Managed node group | Node pool | Node pool |
| Without managing nodes | Virtual nodes | Fargate, Auto Mode | Virtual nodes, AKS Automatic | Autopilot |
| Registry | OCIR | ECR | ACR | Artifact Registry |
| Block storage | Block Volume | EBS | Managed Disks | Persistent Disk, Hyperdisk |
| Shared files | File Storage | EFS | Azure Files | Filestore |
| Objects | Object Storage | S3 | Blob Storage | Cloud Storage |
| Keys and secrets | Vault | KMS, Secrets Manager | Key Vault | Cloud KMS, Secret Manager |
| Identity for pods | Workload identity | IRSA, Pod Identity | Microsoft Entra Workload ID | Workload Identity Federation for GKE |
| Load balancers | Load Balancer, NLB | ALB, NLB | Application Gateway, Load Balancer | Cloud Load Balancing |
| Private line | FastConnect | Direct Connect | ExpressRoute | Cloud Interconnect |
| Logs and metrics | Logging, Monitoring | CloudWatch | Azure Monitor | Cloud Logging, Cloud Monitoring |
| Audit | Audit | CloudTrail | Activity Log | Cloud Audit Logs |

## 30.3 Important differences

*Time: about 5 min*

| Question | OKE | EKS | AKS | GKE |
|---|---|---|---|---|
| **Fee for the control plane** | Basic: none. Enhanced: hourly fee | Hourly fee for each cluster, higher in extended support | Free tier without fee. Standard and Premium with fee | Hourly fee for each cluster |
| **Financial SLA** | With enhanced clusters | Yes | Only in Standard and Premium | Yes. Check the details for zonal and regional clusters |
| **Versions** | Three newest minor versions, with a short transition | 14 months standard, then up to 12 months extended | Community support. Long-term support in Premium | Release channels, with an extended channel |
| **Login of people** | OCI IAM, plus RBAC | AWS IAM through access entries, plus RBAC | Microsoft Entra ID, plus RBAC or Azure RBAC | Google IAM, plus RBAC |
| **Pod network** | VCN-native or flannel | Amazon VPC CNI: pods get VPC addresses | Azure CNI, also as overlay | VPC-native with alias addresses. Dataplane V2 with Cilium |
| **Node autoscaling** | Cluster Autoscaler, Karpenter | Karpenter, Cluster Autoscaler, Auto Mode | Cluster autoscaler, node autoprovisioning | Cluster autoscaler, node auto-provisioning, Autopilot |

Prices, limits and versions change often, so this table has no amounts. Check on the day you need them:
[OKE](https://www.oracle.com/cloud/price-list/) ·
[EKS prices](https://aws.amazon.com/eks/pricing/) and [versions](https://docs.aws.amazon.com/eks/latest/userguide/kubernetes-versions.html) ·
[AKS tiers](https://learn.microsoft.com/en-us/azure/aks/free-standard-pricing-tiers) ·
[GKE prices](https://cloud.google.com/kubernetes-engine/pricing)

## 30.4 A fair comparison

*Time: about 5 min*

**Good reasons for OKE:** the company already uses Oracle Database or Oracle applications; bare metal and RDMA networks are needed; the free basic control plane suits many small clusters; the price model fits.

**Good reasons for another provider:** the team knows it well; other data and services are already there; a needed region, service or partner exists only there; the job market in your area.

**What decides in reality:** where the data is, what the team can do, existing contracts, and compliance. Not a feature table.

> *In an interview:* "It depends on where your data and your team are. If your orders are in an Oracle database on OCI, OKE saves network cost and latency. If everything is in AWS, I would need a strong reason to leave." This is more convincing than praise for one provider.

## 30.5 What changes when a workload moves?

*Time: about 5 min*

| Part | Moves easily? | Work |
|---|---|---|
| Deployments, ConfigMaps, Services (ClusterIP) | Yes | Almost none |
| Images | Yes | Copy to the new registry, check the CPU architecture |
| `LoadBalancer` annotations | No | Each provider has its own |
| Ingress | Partly | Class and annotations. Gateway API moves better |
| StorageClass | No | New name and parameters. **Copy the data** |
| Identity of pods | No | New policies, other annotations or SDK settings |
| Network policies | Mostly | Check that something enforces them |
| Autoscaling of nodes | No | New configuration |
| Secrets from a vault | Partly | Same tool, other provider settings |
| Monitoring | Partly | Prometheus moves, provider services do not |

**Picture: what moves, and what must be built again**

```mermaid
flowchart LR
  subgraph S["Moves almost unchanged"]
    A["Images"]
    B["Deployments,<br/>Services"]
    C["Helm charts,<br/>GitOps"]
  end
  subgraph M["Must be adapted"]
    D["StorageClass"]
    E["Load balancer<br/>annotations"]
    F["Identity of pods"]
  end
  subgraph N["Must be planned"]
    G["Data"]
    H["Network, IAM"]
    I["Knowledge of<br/>the team"]
  end
  S ~~~ M ~~~ N
```

**How to read it**

1. The effort grows from left to right.
2. Many people only talk about the left group, because it looks so easy.
3. Projects usually fail at the right group. In an interview, start there.

**How to prepare for a move:** separate cloud-specific values in the Helm chart or Kustomize overlay, and keep data in standard formats.

### Exercise

Take your application from [Module 8](08-deployments-and-load-balancing.md). Mark each line in the manifests that works only on OCI. Write next to it what it would be on *one* other cloud. This list is good material for an interview.

## 30.6 Interview questions

*Time: about 5 min*

1. *You know only OKE. How long do you need for EKS?* "The Kubernetes part stays. I need to learn IAM, VPC and load balancer details. I already compared them, and would rebuild my project there first." Do not promise a number of days.
2. *Which provider is the best?* Name criteria, not a winner.
3. *What is the largest difference in the network?* How pods get addresses, how many fit on a node, and how load balancers reach them.
4. *Should we run on several clouds?* Only with a strong reason. It doubles knowledge, security work and data transfer.
5. *What do you check before you compare prices?* Same size, region, traffic, storage, support and discounts. Traffic between regions and to the internet is often forgotten.

## Skill check

*Time: about 10 min*

1. What is called "compartment" in OCI, and what is the closest in Google Cloud?
2. Which services in AWS correspond to OCI Vault?
3. Which parts of a manifest almost never move without change?
4. Why does the Gateway API make a move easier than Ingress annotations?

<details>
<summary>Answers</summary>

1. A logical container for resources, rights and cost. The closest is a project.
2. KMS for keys and Secrets Manager for secrets.
3. Load balancer annotations, storage classes, pod identity and node autoscaling.
4. More functions are part of the standard, so fewer provider annotations are needed.

</details>

## References

- [EKS user guide](https://docs.aws.amazon.com/eks/latest/userguide/what-is-eks.html)
- [AKS documentation](https://learn.microsoft.com/en-us/azure/aks/)
- [GKE documentation](https://cloud.google.com/kubernetes-engine/docs)
- [Migrate from AKS or EKS to OKE with Velero (Oracle)](https://docs.oracle.com/en/learn/aks-eks-to-oke-migration-velero/)
