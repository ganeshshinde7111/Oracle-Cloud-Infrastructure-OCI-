# Module 21: MyLearn Map and References

Previous: [Module 20: Cheat sheet and glossary](20-cheat-sheet-glossary.md) · [Course home](README.md) · Next: [Module 22: Interview question bank](22-interview-question-bank.md)

This course is independent. It follows the public outline of Oracle's OKE Specialist course, but all text and labs were written separately. It is not an Oracle product.

## Coverage of the OKE Specialist outline

Every topic in the public outline of the MyLearn course has a place here. Each of the 11 modules also has a skill check, and [Module 19](19-practice-exam.md) is a complete practice exam.

This course is **not** a copy of the videos. The order of ideas, the examples and the questions are different, and passing the skill checks here does not give you an Oracle badge.

### 1. Containerization

| Topic in the outline | Module | Section |
|---|---|---|
| Introduction to containerization | [1](01-containerization.md) | 1.1 |
| Docker components | [1](01-containerization.md) | 1.2 |
| Basic Docker commands (demo) | [1](01-containerization.md) | Lab 1A |
| Images and repositories | [1](01-containerization.md) | 1.4, Labs 1B and 1C |

### 2. OCI Container Registry

| Topic in the outline | Module | Section |
|---|---|---|
| Introduction to OCIR | [2](02-container-registry-ocir.md) | 2.1 |
| Managing OCIR, permissions | [2](02-container-registry-ocir.md) | 2.1 and 2.2 |
| Image concepts | [2](02-container-registry-ocir.md) | 2.1, and 1.4 in Module 1 |
| Demo: create a repository | [2](02-container-registry-ocir.md) | Lab 2A |
| Demo: push an image | [2](02-container-registry-ocir.md) | Lab 2B |
| Demo: pull an image | [2](02-container-registry-ocir.md) | Lab 2C |
| Demo: image management, retention | [2](02-container-registry-ocir.md) | Lab 2D |

### 3. Kubernetes basics

| Topic in the outline | Module | Section |
|---|---|---|
| Kubernetes architecture and components | [3](03-kubernetes-basics.md) | 3.1 to 3.3 |
| All kubectl demos: pods, deployments, services, scaling, updates, configuration, jobs | [3](03-kubernetes-basics.md) | Labs 3A to 3I |

### 4. OKE and managed nodes

| Topic in the outline | Module | Section |
|---|---|---|
| Introduction to OKE, control plane, node pools | [4](04-oke-introduction-managed-nodes.md) | 4.1 |
| Basic and enhanced clusters | [4](04-oke-introduction-managed-nodes.md) | 4.2 |
| Virtual nodes overview | [4](04-oke-introduction-managed-nodes.md) | 4.3 |
| Supported images and shapes | [4](04-oke-introduction-managed-nodes.md) | 4.3 |
| Prerequisites, limits | [4](04-oke-introduction-managed-nodes.md) | Module 0, sections 0.1 and 0.3, and 4.4 |
| Policy configuration | [4](04-oke-introduction-managed-nodes.md) | 4.5 |
| Console workflows | [4](04-oke-introduction-managed-nodes.md) | 4.8, Quick or Custom |
| Network resource configuration | [4](04-oke-introduction-managed-nodes.md) | 4.7 |
| Pod networking I and II | [4](04-oke-introduction-managed-nodes.md) | 4.6 |
| Example network configurations | [4](04-oke-introduction-managed-nodes.md) | 4.7, Example layouts |
| Quick Create (demo) | [4](04-oke-introduction-managed-nodes.md) | Lab 4A |
| Custom Create I to III (demos) | [4](04-oke-introduction-managed-nodes.md) | Lab 4B |

### 5. Cluster access

| Topic in the outline | Module | Section |
|---|---|---|
| Access with kubectl, kubeconfig | [5](05-cluster-access.md) | 5.1 |
| Cloud Shell access (demo) | [5](05-cluster-access.md) | Lab 5A |
| Local access (demo) | [5](05-cluster-access.md) | Lab 5B |
| SSH to nodes, bastion for managed nodes | [5](05-cluster-access.md) | Lab 5D |
| Bastion for the API endpoint | [5](05-cluster-access.md) | Lab 5C |

### 6. Virtual nodes

| Topic in the outline | Module | Section |
|---|---|---|
| Comparing virtual and managed nodes | [6](06-virtual-nodes.md) | 6.1 |
| Prerequisites and policies | [6](06-virtual-nodes.md) | 6.2 to 6.4 |
| Resource allocation | [6](06-virtual-nodes.md) | 6.3 |
| Creation (demo) | [6](06-virtual-nodes.md) | Labs 6A and 6B |
| Managing virtual node pools | [6](06-virtual-nodes.md) | Lab 6D and 6.9 |

### 7. Self-managed nodes

| Topic in the outline | Module | Section |
|---|---|---|
| Concept, prerequisites, creating, managing | [7](07-self-managed-nodes.md) | 7.1 to 7.5, Lab 7A |

### 8. Deployments

| Topic in the outline | Module | Section |
|---|---|---|
| Multi-tier application | [8](08-deployments-and-load-balancing.md) | Lab 8A |
| Pulling images from a registry | [8](08-deployments-and-load-balancing.md) | Lab 8B |
| Supported labels, use cases I to III | [8](08-deployments-and-load-balancing.md) | Lab 8C |
| OCI Service Operator, MySQL DB System | [8](08-deployments-and-load-balancing.md) | Lab 8I |
| LoadBalancer services I to V | [8](08-deployments-and-load-balancing.md) | 8.4, Labs 8D to 8F |
| Ingress controllers | [8](08-deployments-and-load-balancing.md) | 8.4 and 8.8 |
| OCI Native Ingress Controller I to V | [8](08-deployments-and-load-balancing.md) | Lab 8G |
| Arm-based nodes | [8](08-deployments-and-load-balancing.md) | 8.11 |
| GPU-based nodes | [8](08-deployments-and-load-balancing.md) | Lab 8J |

### 9. Storage

| Topic in the outline | Module | Section |
|---|---|---|
| Storage concepts, CSI | [9](09-storage.md) | 9.1 |
| PVC on Block Volume | [9](09-storage.md) | Lab 9A |
| Expanding a volume | [9](09-storage.md) | Lab 9B |
| Performance levels | [9](09-storage.md) | Lab 9C |
| File system types | [9](09-storage.md) | 9.4 |
| File Storage, new file system | [9](09-storage.md) | Lab 9E |
| File Storage, existing file system | [9](09-storage.md) | Lab 9F |

### 10. Administration

| Topic in the outline | Module | Section |
|---|---|---|
| Kubernetes Dashboard | [5](05-cluster-access.md) | 5.6 |
| Modifying a cluster | [10](10-administration-and-scaling.md) | 10.1 |
| Modifying node pools and worker nodes | [10](10-administration-and-scaling.md) | Lab 10A |
| Capacity types | [10](10-administration-and-scaling.md) | 10.3, Lab 10B |
| Capacity reservations | [10](10-administration-and-scaling.md) | 10.3, Capacity reservations |
| Custom cloud-init | [10](10-administration-and-scaling.md) | Lab 10C |
| Scaling clusters and node pools | [10](10-administration-and-scaling.md) | 10.2 and 10.5 |
| Metrics Server, Horizontal Pod Autoscaler | [10](10-administration-and-scaling.md) | Lab 10D |
| Vertical Pod Autoscaler | [10](10-administration-and-scaling.md) | Lab 10E |
| Cluster Autoscaler | [10](10-administration-and-scaling.md) | Lab 10F |
| Upgrading the control plane | [11](11-upgrades.md) | Lab 11A |
| Upgrading worker nodes | [11](11-upgrades.md) | Labs 11B to 11D |
| Configuring DNS servers | [10](10-administration-and-scaling.md) | Lab 10H |
| Observing clusters I to VI: metrics, status, logs, audit, work requests, node health | [12](12-observability.md) | All sections. Status values are in 4.1 |

### 11. Security

| Topic in the outline | Module | Section |
|---|---|---|
| Service account token in kubeconfig | [13](13-security-access-control.md) | Lab 13D |
| About access control | [13](13-security-access-control.md) | 13.2 |
| RBAC: cluster administrator | [13](13-security-access-control.md) | Lab 13A |
| RBAC: Role and RoleBinding | [13](13-security-access-control.md) | Lab 13B |
| RBAC: ClusterRole that lists secrets | [13](13-security-access-control.md) | Lab 13C |
| Secrets management | [14](14-security-images-encryption.md) | Labs 14A, 14B and 14E |
| Image security | [14](14-security-images-encryption.md) | 14.4 |
| Scanning images | [14](14-security-images-encryption.md) | Lab 14C |
| Signing and verifying images | [14](14-security-images-encryption.md) | Lab 14D |
| Enforcing signed images | [14](14-security-images-encryption.md) | Lab 14D |
| Block volume encryption | [14](14-security-images-encryption.md) | Lab 14F |
| File Storage encryption I to III | [14](14-security-images-encryption.md) | Lab 14G, parts 1 to 3 |

**Added beyond the outline:** add-ons, Karpenter, Gateway API, node cycling, credential rotation, workload identity, Pod Security, network policies, ZPR, Vault with CSI, Terraform, CI/CD, GitOps, architecture, disaster recovery, cost, break/fix labs, capstones and a practice exam.

## Where older material is out of date

| Older material says | Now (December 2026) |
|---|---|
| Clusters cost nothing extra | True for basic clusters only. Enhanced clusters have an hourly fee |
| Fixed load balancer shapes such as `100Mbps` | End of life for new load balancers. Use `flexible` |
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
