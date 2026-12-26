# OKE: Zero to Architect

A free, hands-on course for **Oracle Cloud Infrastructure Kubernetes Engine (OKE)**, from your first container to architect-level design. It covers every topic in the outline of Oracle's OKE Specialist course ([see the topic map](21-mylearn-map-and-references.md)) and adds what real jobs need: Terraform, GitOps, disaster recovery, cost and troubleshooting.

You need no paid learning subscription. The labs are written for a **normal paid OCI account** with production-style sizes: an enhanced cluster and three x86 nodes. If you have no budget, one setting switches the core labs to an Always Free size.

> **Start with [Module 0](00-setup-accounts-and-cost.md).** It sets the lab size, the service limits, a budget and the clean-up routine.

## Modules

| # | Module | Level | Possible with the free profile? |
|---|---|---|---|
| 0 | [Set up your account, lab size and cost control](00-setup-accounts-and-cost.md) | Beginner | Yes |
| 1 | [Containerization](01-containerization.md) | Beginner | Yes, runs locally |
| 2 | [OCI Container Registry](02-container-registry-ocir.md) | Beginner | Yes |
| 3 | [Kubernetes basics](03-kubernetes-basics.md) | Beginner | Yes, runs locally |
| 4 | [Introduction to OKE and managed nodes](04-oke-introduction-managed-nodes.md) | Beginner to intermediate | Yes |
| 5 | [Cluster access](05-cluster-access.md) | Intermediate | Yes |
| 6 | [Virtual nodes](06-virtual-nodes.md) | Intermediate | No, enhanced cluster and virtual nodes |
| 7 | [Self-managed nodes](07-self-managed-nodes.md) | Advanced | No, enhanced cluster |
| 8 | [Deployments and load balancing](08-deployments-and-load-balancing.md) | Intermediate | Partly. Add-on, MySQL and GPU labs are paid |
| 9 | [Storage](09-storage.md) | Intermediate | Partly. File Storage and Ultra High Performance labs are paid |
| 10 | [Administration and scaling](10-administration-and-scaling.md) | Advanced | Partly. Add-on, autoscaler and Karpenter labs are paid |
| 11 | [Upgrades and life cycle](11-upgrades.md) | Advanced | Partly. Node cycling is paid |
| 12 | [Observability](12-observability.md) | Advanced | Yes, but Prometheus is tight |
| 13 | [Security I: identity and network policy](13-security-access-control.md) | Advanced | Partly. Workload identity is paid |
| 14 | [Security II: secrets, images, encryption](14-security-images-encryption.md) | Advanced | Partly. Vault CSI and File Storage labs are paid |
| 15 | [Terraform, CI/CD and GitOps](15-terraform-cicd-gitops.md) | Advanced | Yes |
| 16 | [Architect design](16-architect-design.md) | Architect | Design work |
| 17 | [Troubleshooting and break/fix labs](17-troubleshooting.md) | All | Yes |
| 18 | [Capstone projects](18-capstone-projects.md) | All | Partly |
| 19 | [Practice exam](19-practice-exam.md) | All | Yes |
| 20 | [Cheat sheet and glossary](20-cheat-sheet-glossary.md) | All | Yes |
| 21 | [MyLearn map and references](21-mylearn-map-and-references.md) | All | Yes |

"Yes" means the labs can fit the Always Free limits with `LAB_PROFILE=free` if you clean up. It is not a guarantee of zero cost.

## How each module is built

1. **Theory**: what the feature is, how it works inside, its limits, and when to choose it. It explains the main points of Oracle's documentation in plain words. For every single parameter, use the linked pages.
2. **Labs**: numbered by module, such as Lab 8D, with commands you can copy.
3. **Common problems**, a **skill check** and links to the official pages.

## Choose your path

| You are | Take these modules |
|---|---|
| New to containers | 0, 1, 2, 3, 4, 5, 8, 9, then capstone 1 |
| A Kubernetes user, new to OCI | 0, 2, 4, 5, 8, 9, 10, 13 |
| A platform or DevOps engineer | 4 to 15, 17, then capstones 2 and 5 |
| A security engineer | 4, 5, 12, 13, 14, then capstone 3 |
| An architect | 4, 6, 7, 10, 11, 13, 14, 16, then capstone 4 |
| Checking your knowledge | 19, then the modules you missed |

## How to study

1. Read the module, then type the commands yourself. Change something and see what breaks.
2. Answer the skill check **before** opening the answers. Move on at 80% or more.
3. Write down each problem and its fix. These notes become your best interview material.
4. Run the clean-up routine after every session.

## Before you start

- You need basic Linux command line skills and a computer with internet access.
- Commands are written for Bash. On Windows, use WSL or OCI Cloud Shell.
- Values in `<angle brackets>` and names such as `REPLACE_WITH_...` are for you to fill in.
- Blocks marked `# fragment` are parts of a larger manifest and cannot be applied alone.
- Never commit auth tokens, passwords, private keys, kubeconfig files or Terraform state to Git.

## Accuracy

Facts were checked against Oracle's documentation in **December 2026**. Standard Kubernetes manifests were checked against the Kubernetes schemas (custom resources only for valid YAML), CLI command names and options against OCI CLI 3.99.1, and the Terraform code with `terraform validate`. The labs were **not** run end to end on a live OCI tenancy, so expect small differences and please report them. Cloud services change often. When this course and [Oracle's documentation](https://docs.oracle.com/en-us/iaas/Content/ContEng/home.htm) disagree, follow Oracle.

This is an independent community course. It is not affiliated with or endorsed by Oracle. Oracle, MyLearn and OCI are trademarks of Oracle.
