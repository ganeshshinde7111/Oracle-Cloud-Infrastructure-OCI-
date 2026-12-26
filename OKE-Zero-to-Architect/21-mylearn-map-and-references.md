# Module 21: MyLearn Map and References

Previous: [Module 20: Cheat sheet and glossary](20-cheat-sheet-glossary.md) · [Course home](README.md)

This course is independent. It follows the public outline of Oracle's OKE Specialist course, but all text and labs were written separately. It is not an Oracle product.

## Topic map

| MyLearn module | MyLearn topic | Where in this course |
|---|---|---|
| 1 Containerization | Introduction, Docker components, basic commands, images and repository | [1](01-containerization.md) |
| 2 OCIR | Introduction, managing, image concepts | [2](02-container-registry-ocir.md), sections 2.1 and 2.2 |
| | Demos: create repository, push, pull, manage images | [2](02-container-registry-ocir.md), Labs 2A to 2D |
| 3 Kubernetes basics | Architecture, components and all command demos | [3](03-kubernetes-basics.md) |
| 4 OKE and managed nodes | Introduction, basic and enhanced, virtual nodes overview | [4](04-oke-introduction-managed-nodes.md), 4.1 to 4.3 |
| | Images and shapes, prerequisites | [4](04-oke-introduction-managed-nodes.md), 4.3 and [0](00-setup-accounts-and-cost.md) |
| | Policy configuration | [4](04-oke-introduction-managed-nodes.md), 4.5 |
| | Network configuration, pod networking, network examples | [4](04-oke-introduction-managed-nodes.md), 4.6 and 4.7 |
| | Console workflows, Quick Create, Custom Create | [4](04-oke-introduction-managed-nodes.md), Labs 4A and 4B |
| 5 Cluster access | kubectl, Cloud Shell, local access | [5](05-cluster-access.md), 5.1 to 5.3 |
| | SSH to nodes, bastion for the API endpoint and nodes | [5](05-cluster-access.md), Labs 5C and 5D |
| 6 Virtual nodes | Comparison, prerequisites, resource allocation, creation, management | [6](06-virtual-nodes.md) |
| 7 Self-managed nodes | All topics | [7](07-self-managed-nodes.md) |
| 8 Deployments | Multi-tier application | [8](08-deployments-and-load-balancing.md), Lab 8A |
| | Pulling images from a registry | Lab 8B |
| | Supported labels, use cases 1 to 3 | Lab 8C |
| | LoadBalancer services | Labs 8D to 8F |
| | Ingress controllers, native ingress controller | Lab 8G, and Gateway API in Lab 8H |
| | OCI Service Operator and MySQL DB System | Lab 8I |
| | Arm and GPU | 8.11 and 8.12 |
| 9 Storage | Block volume PVC, expansion, performance, file system types | [9](09-storage.md), Labs 9A to 9D |
| | File Storage, new and existing | Labs 9E and 9F |
| 10 Administration | Dashboard | [5](05-cluster-access.md), 5.6 (Headlamp) |
| | Modify cluster, node pools and nodes | [10](10-administration-and-scaling.md), 10.1 and 10.2 |
| | Capacity types and reservations, cloud-init | 10.3 and 10.4 |
| | Scaling, Cluster Autoscaler, Metrics Server, HPA, VPA | 10.5 to 10.9 |
| | DNS servers | 10.11 |
| | Upgrading control plane and workers | [11](11-upgrades.md) |
| | Observing clusters | [12](12-observability.md) |
| 11 Security | Service account token in kubeconfig | [13](13-security-access-control.md), Lab 13D |
| | Access control, RBAC administrator, roles, listing secrets | Labs 13A to 13C |
| | Secrets management | [14](14-security-images-encryption.md), 14.2, 14.3 and 14.6 |
| | Image security, scan, sign, verify, enforce | Labs 14C and 14D |
| | Block volume and file system encryption | Labs 14F and 14G |

**Added beyond the outline:** add-ons, Karpenter, Gateway API, node cycling, credential rotation, workload identity, Pod Security, network policies, ZPR, Vault with CSI, Terraform, CI/CD, GitOps, architecture, disaster recovery, cost, break/fix labs, capstones and a practice exam.

## Where older material is out of date

| Older material says | Now (December 2026) |
|---|---|
| Always Free Arm is 4 OCPUs and 24 GB | 2 OCPUs and 12 GB |
| Use ingress-nginx | Retired in March 2026. Use the native ingress controller or Gateway API |
| Use the Kubernetes Dashboard | Archived. Use Headlamp |
| `image: nginx` works | Full image names from Kubernetes 1.34 |
| Pod Security Policies | Pod Security Admission |
| FlexVolume and the `oci` storage class | CSI and `oci-bv` |
| Virtual nodes need an `endorse` policy | Not in Oracle's current policy page |
| Install OSOK as one operator | Version 2 has one bundle per service, in preview |

## Free learning sources

**Oracle**
- [OKE documentation home](https://docs.oracle.com/en-us/iaas/Content/ContEng/home.htm)
- [OKE overview](https://docs.oracle.com/en-us/iaas/Content/ContEng/Concepts/contengoverview.htm)
- [OKE frequently asked questions](https://docs.oracle.com/en-us/iaas/Content/ContEng/Tasks/contengfaqs.htm)
- [Service change announcements](https://docs.oracle.com/en-us/iaas/Content/servicechanges.htm)
- [Oracle MyLearn](https://mylearn.oracle.com/). Some OCI courses are free with an Oracle account
- [Oracle LiveLabs](https://livelabs.oracle.com/). Free guided workshops
- [OCI Architecture Center](https://docs.oracle.com/solutions/)
- [OKE Specialist course announcement](https://blogs.oracle.com/developers/announcing-the-2024-oci-container-engine-for-kubernetes-specialist-course)

**Blogs**
- [Oracle Cloud Infrastructure blog](https://blogs.oracle.com/cloud-infrastructure/)
- [Kubernetes 1.37 on OKE](https://blogs.oracle.com/cloud-infrastructure/kubernetes-v1-37-is-now-available-on-oke)
- [Oracle Linux 9 on OKE](https://blogs.oracle.com/cloud-infrastructure/oracle-kubernetes-engine-oke-now-supports-oracle-linux-9)
- [Oracle A-Team Chronicles](https://www.ateam-oracle.com/)
- [ingress-nginx retirement](https://kubernetes.io/blog/2025/11/11/ingress-nginx-retirement/)

**Source code**
- [Cloud controller manager and CSI](https://github.com/oracle/oci-cloud-controller-manager)
- [Native ingress controller](https://github.com/oracle/oci-native-ingress-controller)
- [Karpenter Provider for OCI](https://github.com/oracle/karpenter-provider-oci)
- [Service Operator](https://github.com/oracle/oci-service-operator)
- [Terraform OKE module](https://github.com/oracle-terraform-modules/terraform-oci-oke)
- [Sample microservices application](https://github.com/oracle-quickstart/oci-cloudnative)

**Kubernetes**
- [Kubernetes documentation](https://kubernetes.io/docs/home/)
- [Kubernetes the Hard Way](https://github.com/kelseyhightower/kubernetes-the-hard-way)
- [Gateway API](https://gateway-api.sigs.k8s.io/)
- [CNCF landscape](https://landscape.cncf.io/)

## Keeping this course current

OKE changes several times a year. Before each study session check the supported versions, the Always Free page and the service changes page. If you find something outdated, open an issue or a pull request with a link to the source.
