# Module 36: Topic map and references

**Level:** All levels · **Cost:** Free

Previous: [Module 35: Cheat sheet and glossary](35-cheat-sheet-glossary.md) · [Course home](README.md)

## Learning objectives

After this module you can:

- Find the right module for a topic
- Know the official sources, and check them yourself

## Where is ...?

| Topic | Module |
|---|---|
| Access without keys (instance principal, OIDC) | 12, 14, 19 |
| Actions | 6 |
| Backends | 8 |
| Budgets and quotas | 14 |
| CI/CD | 19 |
| `check`, preconditions, postconditions | 16 |
| `count`, `for_each`, `dynamic` | 5 |
| Data sources | 4 |
| Disaster recovery | 23 |
| Drift | 9, 19 |
| Environments | 11 |
| Ephemeral values, write-only arguments | 6 |
| Functions | 5 |
| Git | F3 |
| HCP Terraform | 20 |
| Import, `moved`, `removed`, `terraform query` | 9, 24 |
| Kubernetes and OKE | 15 |
| Landing zones | 23 |
| Lifecycle rules | 6 |
| Locking | 8 |
| Modules and versions | 10, 22 |
| Networks in OCI | F2, 12 |
| OpenTofu | 20 |
| Policy as code | 18 |
| Provider versions, lock file | 4, 24 |
| Provisioners | 6 |
| Resource Manager | 15 |
| Secrets | 3, 6, 14 |
| State | 7, 8, 9 |
| Tests | 17 |
| Troubleshooting | 21, 30 |
| Upgrades | 24 |
| Variables | 3 |
| Vault | 14, 27 |
| Workspaces | 8, 11, 20 |

## Map of the exam objectives

The complete table for the Associate exam is in [Module 27](27-exam-guide.md#objectives-and-where-to-learn-them).

## Official sources

**Terraform**

- [Language](https://developer.hashicorp.com/terraform/language)
- [Command line](https://developer.hashicorp.com/terraform/cli)
- [Tutorials](https://developer.hashicorp.com/terraform/tutorials)
- [Registry](https://registry.terraform.io/)
- [Changelog](https://github.com/hashicorp/terraform/blob/main/CHANGELOG.md)
- [HCP Terraform](https://developer.hashicorp.com/terraform/cloud-docs)
- [Certifications](https://developer.hashicorp.com/certifications)
- [Security bulletins](https://discuss.hashicorp.com/c/security)

**Oracle Cloud**

- [Terraform provider for OCI](https://docs.oracle.com/en-us/iaas/Content/dev/terraform/home.htm)
- [Provider reference](https://registry.terraform.io/providers/oracle/oci/latest/docs)
- [Resource Manager](https://docs.oracle.com/en-us/iaas/Content/ResourceManager/home.htm)
- [Always Free resources](https://docs.oracle.com/en-us/iaas/Content/FreeTier/freetier_topic-Always_Free_Resources.htm)
- [OCI Architecture Center](https://docs.oracle.com/solutions/)

**OpenTofu and tools**

- [OpenTofu](https://opentofu.org/docs/)
- [TFLint](https://github.com/terraform-linters/tflint)
- [Checkov](https://www.checkov.io/)
- [Conftest](https://www.conftest.dev/)
- [terraform-docs](https://terraform-docs.io/)

## Versions used in this course

| Tool | Version | Checked |
|---|---|---|
| Terraform | 1.17.3 | December 2026 |
| OpenTofu | 1.13.13, built from the published source code | December 2026 |
| Provider `oracle/oci` | 10.1.0 | December 2026 |
| Provider `kreuzwerker/docker` | 4.7.0 | December 2026 |
| Providers `local`, `random`, `time`, `http`, `archive`, `external` | 2.9, 3.9, 0.14, 3.6, 2.8, 2.4 | December 2026 |
| Providers `aws`, `azurerm`, `google` | 6.75, 5.16, 8.12 | December 2026 |
| TFLint, Conftest, `tfpolicy` | 0.66, 0.71, 0.5 | December 2026 |

## How to check a fact yourself

1. Which version do you use? `terraform version`.
2. Open the documentation **for this version**. The page has a list of versions at the top.
3. Try it in an empty folder with `terraform console` or a small resource.
4. When this course and the official documentation disagree, follow the documentation, and report the difference.
