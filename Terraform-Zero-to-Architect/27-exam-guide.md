# Module 27: Exam guide for the Terraform certifications

**Level:** All levels · **Cost:** Free. The Associate exam costs 70.50 USD plus tax

Previous: [Module 26: Capstone projects](26-capstone-projects.md) · [Course home](README.md) · Next: [Module 28: Practice exams](28-practice-exams.md)

> **Before you start.** You need modules 1 to 11, 16 and 20 for the Associate exam. Read the official pages again before you book. Facts here were checked in December 2026.

## Learning objectives

After this module you can:

- Know the certifications and choose the right one
- Find each exam objective in this course
- Know the traps of the exam
- Prepare in two weeks

## Time plan

**Total time.** First round: **1 h 40 min** in 2 sessions

| Part | Time | Round | Session |
|---|---|---|---|
| The three certifications | 15 min | First | 1 |
| Objectives and where to learn them | 20 min | First | 1 |
| Two subjects that are only here | 15 min | First | 1 |
| The traps of the exam | 15 min | First | 1 |
| How to answer | 10 min | First | 1 |
| The plan for two weeks | 15 min | First | 1 |
| After the exam | 5 min | First | 2 |
| Key points to remember | 5 min | First | 2 |

The times are estimates for a first try. [How to use them](README.md#how-much-time-you-need).

## The three certifications

*Time: about 15 min*

| | Associate (004) | Infrastructure Engineer Professional (002) | Authoring and Operations Advanced |
|---|---|---|---|
| For | First proof of knowledge | People who run Terraform in production | People who want to show it with their hands |
| Kind | Multiple choice, online with supervision | Multiple choice, online with supervision | Labs and multiple choice, online with supervision |
| Time | 1 hour | 90 minutes | 4 hours, with a break of 15 minutes |
| Price | 70.50 USD, plus tax | 200 USD, plus tax | 295 USD, plus tax |
| Second try | Not included | Not included | Included once |
| Valid | 2 years | 2 years | 2 years |
| Tests on version | 1.12 | 1.15 | 1.6 |
| Language | English | English | English |

**Important:** the Associate exam tests on **version 1.12**. New functions such as `terraform query` (1.14) or `-minimal-refresh` (1.17) are not in it. This course marks from which version a function exists.

HashiCorp does not publish the number of questions or the points that you need. Numbers in forums are guesses.

**Is it worth it?** For the first job, a certificate opens the door to the interview. In the interview, your project counts. With several years of practice, it is a nice addition.

## Objectives and where to learn them

*Time: about 20 min*

The official objectives of the Associate exam (004):

| Nr. | Objective | Learn it in |
|---|---|---|
| **1** | **Infrastructure as Code with Terraform** | |
| 1a | Explain what IaC is | F3 |
| 1b | Describe the advantages of IaC patterns | F3 |
| 1c | Explain how Terraform manages multi-cloud, hybrid cloud, and service-agnostic workflows | F3, 4, 25 |
| **2** | **Terraform fundamentals** | |
| 2a | Install and version Terraform providers | 4 |
| 2b | Describe how Terraform uses providers | 4 |
| 2c | Write Terraform configuration using multiple providers | 4 |
| 2d | Explain how Terraform uses and manages state | 7 |
| **3** | **Core Terraform workflow** | |
| 3a | Describe the Terraform workflow | 1 |
| 3b | Initialize a Terraform working directory | 1 |
| 3c | Validate a Terraform configuration | 1, 16 |
| 3d | Generate and review an execution plan for Terraform | 1 |
| 3e | Apply changes to infrastructure with Terraform | 1 |
| 3f | Destroy Terraform-managed infrastructure | 1 |
| 3g | Apply formatting and style adjustments to a configuration | 2, 16 |
| **4** | **Terraform configuration** | |
| 4a | Use and differentiate resource and data blocks | 1, 4 |
| 4b | Refer to resource attributes and create cross-resource references | 1, 6 |
| 4c | Use variables and outputs | 3 |
| 4d | Understand and use complex types | 2, 3 |
| 4e | Write dynamic configuration using expressions and functions | 2, 5 |
| 4f | Define resource dependencies in configuration | 6 |
| 4g | Validate configuration using custom conditions | 3, 16 |
| 4h | Understand best practices for managing sensitive data, including secrets management with Vault | 3, 6, 14, below |
| **5** | **Terraform modules** | |
| 5a | Explain how Terraform sources modules | 10 |
| 5b | Describe variable scope within modules | 10 |
| 5c | Use modules in configuration | 10 |
| 5d | Manage module versions | 10 |
| **6** | **Terraform state management** | |
| 6a | Describe the local backend | 7, 8 |
| 6b | Describe state locking | 8 |
| 6c | Configure remote state using the backend block | 8 |
| 6d | Manage resource drift and Terraform state | 7, 9 |
| **7** | **Maintain infrastructure with Terraform** | |
| 7a | Import existing infrastructure into your Terraform workspace | 9 |
| 7b | Use the CLI to inspect state | 7 |
| 7c | Describe when and how to use verbose logging | 21 |
| **8** | **HCP Terraform** | |
| 8a | Use HCP Terraform to create infrastructure | 20 |
| 8b | Describe HCP Terraform collaboration and governance features | 20 |
| 8c | Describe how to organize and use HCP Terraform workspaces and projects | 20 |
| 8d | Configure and use HCP Terraform integration | 20 |

**The Professional exam (002)** has seven parts:

| Part | Learn it in |
|---|---|
| 1. Scalable configuration design. Also the Terraform MCP server for AI tools | 2, 3, 5, 22, below |
| 2. State and backend operations | 7, 8, 9, 24 |
| 3. Infrastructure lifecycle and operations | 6, 9, 11, 21 |
| 4. CI/CD and automation. Also dynamic provider credentials | 19, 20 |
| 5. Security and governance | 14, 18 |
| 6. Advanced modules and registry | 10, 17, 22 |
| 7. HCP Terraform and Enterprise operations | 20 |

## Two subjects that are only here

*Time: about 15 min*

### Vault

**HashiCorp Vault** is a safe for secrets with an API. The exam wants you to know the idea:

- Terraform can read a secret from Vault with the provider `vault`. With a normal **data source**, the value lands in the **state**. With an **ephemeral** resource, it does not.
- Vault can create **dynamic** secrets: a login for the cloud that is valid for 20 minutes, only for this run.
- So the long-lived key is in Vault, and Terraform gets a short-lived one.

```hcl
# fragment
ephemeral "vault_kv_secret_v2" "db" {
  mount = "secret"
  name  = "shop/db"
}

resource "aws_db_instance" "shop" {
  # ...
  password_wo         = ephemeral.vault_kv_secret_v2.db.data["password"]
  password_wo_version = 1
}
```

### The Terraform MCP server

**MCP** (Model Context Protocol) is a standard that lets AI assistants use tools. The **Terraform MCP server** by HashiCorp gives an assistant current knowledge from the registry: provider arguments, modules, policies. So it guesses less.

**Good practice with AI tools:** the assistant writes a proposal, and the same gates check it as for a person: `validate`, tests, scan, plan, review. Never give it rights for production, and never paste state files or secrets into a chat. You are responsible for each line that you merge.

## The traps of the exam

*Time: about 15 min*

| Trap | Right |
|---|---|
| "`terraform validate` checks the login" | No. It asks no API |
| "`terraform plan` changes the state file" | A plan does not change your infrastructure, and does not save the refreshed state |
| "Providers are part of Terraform" | They are separate programs, and `init` downloads them |
| "`terraform fmt` repairs mistakes" | Only the format |
| "`sensitive` encrypts" | It only hides on the screen |
| "The state is always in a file" | Only with the local backend |
| "`~> 1.2` means 1.2.x" | It means 1.2 up to below 2.0. `~> 1.2.0` means 1.2.x |
| "`count` and `for_each` in one block" | Not possible |
| "`version` for a Git module" | Only for registries. Git uses `?ref=` |
| "`terraform import` writes code" | The command does not. The `import` block with `-generate-config-out` does |
| "`terraform state rm` deletes the server" | It only forgets it |
| "`taint` is the way to replace" | It is deprecated. Use `-replace` |
| "`terraform refresh`" | Deprecated. Use `-refresh-only` |
| "CLI workspace equals HCP workspace" | Two different things |
| "Order of the blocks matters" | No |
| "Environment variables are stronger than `.tfvars`" | No, they are weaker |
| "Every backend supports locking" | Most do, but not all in every setting |

**Words that need attention:** *most, least, always, never, only, first, select two*.

## How to answer

*Time: about 10 min*

1. Read the **last** sentence of the question first. What do they really ask?
2. Remove two wrong answers. Usually this is easy.
3. *Select two*: exactly two. Not one, not three.
4. No idea: mark it, guess, go on. There is no reason to leave it empty.
5. With one hour, each question has about one minute.
6. Change an answer only if you find a real reason.

## The plan for two weeks

*Time: about 15 min*

You finished the first round of this course. One to two hours each day:

| Day | Do this |
|---|---|
| 1 | [Exam 1](28-practice-exams.md) as a test. Write down the weak objectives |
| 2 | Objectives 1 and 2: modules F3 and 4. Lab 4A again |
| 3 | Objective 3: Module 1. Repeat all commands without looking |
| 4 | Objective 4, first half: modules 2 and 3 |
| 5 | Objective 4, second half: modules 5, 6 and 16 |
| 6 | Objective 5: Module 10 |
| 7 | Rest, or repeat the revision cards |
| 8 | Objective 6: modules 7 and 8. Lab 8B again |
| 9 | Objective 7: Module 9, logs in Module 21 |
| 10 | Objective 8: Module 20. Lab 20A in the browser |
| 11 | The official sample questions, and the traps above |
| 12 | [Exam 2](28-practice-exams.md) with a clock |
| 13 | Only the weak points |
| 14 | One hour of cards. Check room, camera and identity card. Sleep |

**On the day of the exam:** an empty desk, a quiet room, a passport or identity card, a stable connection. Start the check-in early.

**The booking** goes through the certification page of HashiCorp. Read its rules for a change of the date and for a second try.

## After the exam

*Time: about 5 min*

- **Passed:** put the badge into your CV and profile. Plan the renewal: it is valid for 2 years. The Professional exam also renews the Associate.
- **Not passed:** the report shows the weak parts. Learn only these, and try again. Most employers never ask how many tries you needed.

## Key points to remember

*Time: about 5 min*

- Associate 004: one hour, multiple choice, version 1.12, valid for 2 years.
- Practice in the console is worth more than reading.
- Eight objectives. HCP Terraform is one of them.
- No question stays empty.

## References

- [Terraform Associate (004), official page](https://developer.hashicorp.com/certifications/terraform-associate)
- [Exam content list](https://developer.hashicorp.com/terraform/tutorials/certification-004/associate-review-004)
- [Sample questions](https://developer.hashicorp.com/terraform/tutorials/certification-004/associate-questions-004)
- [Professional exam (002), official page](https://developer.hashicorp.com/certifications/terraform-infrastructure-engineer-professional)
- [Authoring and Operations Advanced exam, official page](https://developer.hashicorp.com/certifications/terraform-advanced)
- [Terraform MCP server](https://developer.hashicorp.com/terraform/mcp-server)
