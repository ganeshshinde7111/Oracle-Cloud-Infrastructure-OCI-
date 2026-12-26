# OKE: Zero to Architect

A free, hands-on course for **Oracle Cloud Infrastructure Kubernetes Engine (OKE)**, from your first container to architect-level design. It covers every topic in the outline of Oracle's OKE Specialist course and adds what real jobs need: Terraform, GitOps, disaster recovery, cost and troubleshooting.

You need no paid subscription. Many labs run on your own computer or inside Oracle's Always Free limits, and paid labs are marked.

> **Start with [Module 0](00-setup-accounts-and-cost.md).** It explains the free limits and how to avoid a bill.

## Modules

| # | Module | Level | Needs a paid feature? |
|---|---|---|---|
| 0 | [Set up your free lab and control cost](00-setup-accounts-and-cost.md) | Beginner | No |
| 1 | [Containerization](01-containerization.md) | Beginner | No, runs locally |
| 2 | [OCI Container Registry](02-container-registry-ocir.md) | Beginner | No |
| 3 | [Kubernetes basics](03-kubernetes-basics.md) | Beginner | No, runs locally |
| 4 | [Introduction to OKE and managed nodes](04-oke-introduction-managed-nodes.md) | Beginner to intermediate | No |
| 5 | [Cluster access](05-cluster-access.md) | Intermediate | No |
| 6 | [Virtual nodes](06-virtual-nodes.md) | Intermediate | Yes |
| 7 | [Self-managed nodes](07-self-managed-nodes.md) | Advanced | Yes |
| 8 | [Deployments and load balancing](08-deployments-and-load-balancing.md) | Intermediate | Some labs |
| 9 | [Storage](09-storage.md) | Intermediate | Some labs |
| 10 | [Administration and scaling](10-administration-and-scaling.md) | Advanced | Some labs |
| 11 | [Upgrades and life cycle](11-upgrades.md) | Advanced | Some labs |
| 12 | [Observability](12-observability.md) | Advanced | No |
| 13 | [Security I: identity and network policy](13-security-access-control.md) | Advanced | Some labs |
| 14 | [Security II: secrets, images, encryption](14-security-images-encryption.md) | Advanced | Some labs |
| 15 | [Terraform, CI/CD and GitOps](15-terraform-cicd-gitops.md) | Advanced | No |
| 16 | [Architect design](16-architect-design.md) | Architect | No |
| 17 | [Troubleshooting and break/fix labs](17-troubleshooting.md) | All | No |
| 18 | [Capstone projects](18-capstone-projects.md) | All | Some projects |
| 19 | [Practice exam](19-practice-exam.md) | All | No |
| 20 | [Cheat sheet and glossary](20-cheat-sheet-glossary.md) | All | No |
| 21 | [MyLearn map and references](21-mylearn-map-and-references.md) | All | No |

"No" means the labs can fit the free limits if you follow the sizes shown and clean up. It is not a guarantee of zero cost.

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
