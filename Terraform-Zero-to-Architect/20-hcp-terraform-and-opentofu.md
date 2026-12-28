# Module 20: HCP Terraform and OpenTofu

**Level:** Intermediate to advanced · **Cost:** Free. Lab 20A needs a free HCP Terraform account

Previous: [Module 19: CI/CD, GitHub Actions and GitOps](19-cicd-and-gitops.md) · [Course home](README.md) · Next: [Module 21: Troubleshooting and break/fix labs](21-troubleshooting.md)

> **Before you start.** You need [Module 8](08-remote-state-locking-workspaces.md) and [Module 11](11-project-structure-and-environments.md). HCP Terraform is part 8 of the Associate exam, so read 20.2 to 20.4 even if you never use it.

## Learning objectives

After this module you can:

- Explain what HCP Terraform adds to the free program
- Connect a project to a workspace, and run it remotely
- Use projects, variable sets, teams and run triggers in the right place
- Compare Terraform and OpenTofu without prejudice
- Move a project from Terraform to OpenTofu, and back

## Time plan

**Total time.** First round: **2 h 50 min** in 2 sessions · Second round: **10 min**

| Part | Time | Round | Session |
|---|---|---|---|
| Start from zero | 10 min | First | 1 |
| 20.1 First: the security news | 5 min | First | 1 |
| 20.2 What HCP Terraform offers | 20 min | First | 1 |
| 20.3 Workspaces and projects in practice | 10 min | First | 1 |
| Lab 20A: Your first remote run | 45 min | First | 1 |
| 20.4 Stacks | 10 min | Second | – |
| 20.5 OpenTofu: the story | 10 min | First | 2 |
| Lab 20B: The same project with OpenTofu | 40 min | First | 2 |
| 20.6 Change from one to the other | 10 min | First | 2 |
| Common problems | 5 min | First | 2 |
| Key points to remember | 5 min | First | 2 |
| Skill check | 10 min | First | 2 |

The times are estimates for a first try. [How to use them](README.md#how-much-time-you-need).

## Start from zero

*Time: about 10 min*

### The problem

A team needs more than a program: a place for the state, a place where it runs, permissions, a history, rules, a private shop for modules. You can build all of this yourself with buckets and pipelines. Or you use a finished platform.

### The idea

| Name | What it is |
|---|---|
| **Terraform CLI**, or *Community Edition* | The program on your computer |
| **HCP Terraform** | The platform of HashiCorp in the internet. It was called *Terraform Cloud* before |
| **Terraform Enterprise** | The same platform in your own data centre |
| **OpenTofu** | A free copy of Terraform that develops on its own, under the Linux Foundation |

Comparison: the CLI is a **car**. HCP Terraform is a **car with driver, garage, logbook and insurance**. OpenTofu is a **car of another brand that was built from the same plans**.

## 20.1 First: the security news

*Time: about 5 min*

In December 2026, HashiCorp reported two connected subjects in its bulletin **HCSEC-2026-64**: unauthorised access to its **build systems** (found on 5 December, published on 7 December), and unauthorised activity in **HCP Terraform**. HashiCorp switched the service off for some days to stop it. News reports say that customers should change all credentials that were stored there: cloud keys, API tokens and tokens for Git. One source says that the service came back on 15 December. We could not check this in the official status page.

**What it means for you**

1. Read the [current bulletin](https://discuss.hashicorp.com/t/hcsec-2026-64-security-update-regarding-hashicorp-ci-systems-updated-december-17-2026/78844) before you create an account or do Lab 20A.
2. In a lab, never store a key with real rights on **any** platform.
3. It is a good lesson for every platform, whatever its name: short-lived logins (dynamic credentials) instead of stored keys, a copy of your state outside, a plan for the day when the platform is not there, fixed versions, and no automatic upgrades.

Did a company use HCP Terraform at that time? "What did you do in December 2026?" may become an interview question.

## 20.2 What HCP Terraform offers

*Time: about 20 min*

| Part | What it is | Exam word |
|---|---|---|
| **Organization** | Your company | |
| **Project** | A folder for workspaces, with permissions | 8c |
| **Workspace** | One state with variables, runs, permissions | 8c |
| **Run** | One plan and apply, in a queue | 8a |
| **Variable set** | Variables for many workspaces | 8b |
| **Run trigger** | Workspace B starts when A is finished | 8c |
| **Private registry** | Your own modules and providers | 8b |
| **Policy set** | Rules: Terraform policy, Sentinel or OPA | 8b |
| **Run task** | Sends the plan to another tool, for example a scanner | 8d |
| **Health** | Drift detection and regular checks | 8b |
| **Change request** | A task for the owner of a workspace | 8b |
| **Explorer** | A search over all workspaces | 8b |
| **Teams, SSO** | Who may do what | 8b |
| **Agents** | Programs in your own network that do the runs | 8d |
| **Stacks** | Several components with their dependencies, in several deployments | |

**Three ways to work (the exam asks for them)**

| Workflow | How a run starts |
|---|---|
| **VCS-driven** | A commit in Git. A pull request gives a *speculative plan* that cannot be applied |
| **CLI-driven** | `terraform plan` on your computer, executed in the platform |
| **API-driven** | Your own pipeline calls the API |

**Execution mode**

| Mode | Where does it run? | Where is the state? |
|---|---|---|
| **Remote** | On machines of HashiCorp | In the platform |
| **Local** | On your computer | In the platform |
| **Agent** | In your own network | In the platform |

**Variables in a workspace** are of two kinds: *Terraform variables* (for `var.x`) and *environment variables* (for example for a login). Both can be *sensitive*: then nobody can read them again, only overwrite.

**Dynamic provider credentials:** the platform logs in to the cloud with OIDC, so no key is stored. This is available for AWS, Azure, Google Cloud, Vault and others.

**Plans and limits** (checked in December 2026)

| | Free | Essentials | Standard | Premium |
|---|---|---|---|---|
| Managed resources | up to 500 | no limit | no limit | no limit |
| Price for each resource and month | 0 | from 0.10 USD | from 0.47 USD | from 0.99 USD |
| Runs at the same time (remote) | 1 | 3 | 10 | 200 |
| Policy and cost estimation in the comparison table | – | – | Yes | Yes |
| Audit log | – | – | Yes | Yes |

The text of the same page says that the free plan also has policy enforcement. So look at the [current page](https://developer.hashicorp.com/terraform/cloud-docs/overview) before you decide. The older free plan ended on 31 March 2026.

## 20.3 Workspaces and projects in practice

*Time: about 10 min*

- **One workspace for each state**, so for each component and environment: `shop-network-prod`, `shop-app-prod`, `shop-app-dev`.
- **One project for each team or product.** Permissions are given to the project.
- **Workspace in HCP and workspace in the CLI are not the same.** In HCP it is a complete unit. In the CLI it is only a second state.
- Give values from one workspace to another with the data source `tfe_outputs`. It needs only the right to read outputs, not the whole state. This is safer than `terraform_remote_state`.
- The provider `hashicorp/tfe` can manage the platform itself with Terraform.

## Lab 20A: Your first remote run

> **Time:** about 45 min
>
> **What we do:** You connect a small project to HCP Terraform, and run it there from your command line.
>
> **Why:** This is exam objective 8a and 8d, and it is easier to remember if you did it once.
>
> **How:** With the CLI-driven workflow and the free plan.
>
> **You are done when:** You see the run in the browser, and the state is not on your computer.

Read 20.1 first. **No cloud key is needed**, because the resources are only names.

1. Create an account at [app.terraform.io](https://app.terraform.io/), and an organization with a unique name.
2. Log in on the command line:

```bash
# fragment: opens a browser and asks for a token
terraform login
```

It creates a token and stores it in `~/.terraform.d/credentials.tfrc.json`. This file is a password.

3. Create the project:

```bash
mkdir -p ~/tf-course/lab-20a && cd ~/tf-course/lab-20a
```

```hcl
# main.tf
terraform {
  required_version = ">= 1.12"
  cloud {
    organization = "REPLACE_WITH_YOUR_ORGANIZATION"
    workspaces {
      name    = "course-hello"
      project = "Default Project"
    }
  }
  required_providers {
    random = {
      source  = "hashicorp/random"
      version = "~> 3.6"
    }
  }
}

variable "length" {
  type    = number
  default = 2
}

resource "random_pet" "server" {
  length = var.length
}

output "name" {
  value = random_pet.server.id
}
```

- `cloud { ... }`: replaces the `backend` block. Only one of them is allowed.
- `workspaces { name = ... }`: one workspace. With `tags = [...]` instead, the folder is connected to several, and you choose with `terraform workspace select`.

```bash
# fragment: needs your account
terraform init
terraform apply
ls terraform.tfstate
terraform destroy
```

- `init` creates the workspace.
- `apply` prints a link. Open it: this is the same run in the browser. The text on your screen comes from there.
- `ls` finds nothing. The state is in the platform: *Workspace*, *States*.

**Try more:** set the variable `length` to 3 in the browser under *Variables*, and apply again. Lock the workspace, and see what `apply` says. At the end: `terraform destroy`, delete the workspace, and `terraform logout`.

**From another backend to HCP Terraform:** replace the `backend` block with `cloud`, and run `terraform init`. Terraform asks if it may copy the state.

## 20.4 Stacks

*Time: about 10 min*

A **Stack** describes several modules together and rolls them out several times:

```hcl
# fragment: components.tfcomponent.hcl
component "network" {
  source = "./modules/network"
  inputs = {
    region = var.region
  }
  providers = {
    oci = provider.oci.this
  }
}

component "app" {
  source = "./modules/app"
  inputs = {
    subnet_id = component.network.subnet_id
  }
  providers = {
    oci = provider.oci.this
  }
}
```

A second file, `deployments.tfdeploy.hcl`, says how often: `deployment "dev" { inputs = {...} }`, `deployment "prod" { ... }`. The platform knows the order, and shows all deployments in one place. Stacks run **only** in HCP Terraform. Without it, separate states and a pipeline do the same work.

## 20.5 OpenTofu: the story

*Time: about 10 min*

In August 2023, HashiCorp changed the licence of Terraform from MPL to BSL. Several companies wanted a version with a free licence. They copied version 1.5, and gave the project to the Linux Foundation. The first stable version was 1.6 in January 2024. Since then, both projects have gone their own way.

| | Terraform | OpenTofu |
|---|---|---|
| Owner | HashiCorp (IBM) | A community in the Linux Foundation |
| Licence | BSL 1.1 | MPL 2.0, open source |
| Version checked in December 2026 | 1.17.3 | 1.13.13 |
| Command | `terraform` | `tofu` |
| Language, providers, state | The same base | The same base |
| Platform | HCP Terraform, Terraform Enterprise | Spacelift, env0, Scalr, own pipelines |
| Exam | Yes | No own exam |

**The versions cannot be compared.** OpenTofu 1.10 is not the same as Terraform 1.10.

**What only one of them has**

| Function | Terraform | OpenTofu |
|---|---|---|
| Encrypt state and plan on the client side | No | Yes, since 1.7 |
| `for_each` for providers | No | Yes, since 1.9 |
| `-exclude`: everything except this | No | Yes, since 1.9 |
| `enabled` in `lifecycle`, instead of `count = x ? 1 : 0` | No | Yes, since 1.11 |
| `prevent_destroy` with a variable | No | Yes, since 1.12 |
| Variables in a module source | Since 1.15, with `const` | Since 1.8 |
| Ephemeral values and write-only arguments | Since 1.10 and 1.11 | Since 1.11 |
| `destroy = false` in `lifecycle` | Since 1.16 | Since 1.12 |
| `terraform query` and list blocks | Since 1.14 | No |
| Actions | Since 1.14 | No |
| Terraform policy, Stacks | Yes | No |
| Backend `oci` for Oracle Object Storage | Since 1.12 | No. There, the backend `s3` can use the S3-compatible address of Object Storage |

> **Attention, double meaning:** when OpenTofu writes "OCI registry", it means *Open Container Initiative*, so container registries. It does not mean Oracle Cloud Infrastructure.

**Which one should I learn?** Both, because it is nearly the same. For the exam and most job adverts: Terraform. For a company with an open source rule, or with a need for encrypted state: look at OpenTofu.

## Lab 20B: The same project with OpenTofu

> **Time:** about 40 min
>
> **What we do:** You build a project with Terraform, take it over with OpenTofu, and encrypt the state.
>
> **Why:** You see with your own eyes how small the difference is, and what the encryption does.
>
> **How:** Both programs work on the same folder, one after the other.
>
> **You are done when:** The state is unreadable without the passphrase.

**Install it:** [OpenTofu installation](https://opentofu.org/docs/intro/install/). On a Mac `brew install opentofu`. On Linux there is a package or an install script.

```bash
mkdir -p ~/tf-course/lab-20b && cd ~/tf-course/lab-20b
```

```hcl
# main.tf
variable "secret_name" {
  type    = string
  default = "blue-elephant"
}

resource "terraform_data" "server" {
  input = var.secret_name
}
```

```bash
terraform init
terraform apply
grep -c blue-elephant terraform.tfstate
cp terraform.tfstate before-tofu.tfstate
tofu init
tofu plan
```

```text
No changes. Your infrastructure matches the configuration.
```

- `grep -c`: the value is in the state in plain text.
- `cp`: a backup before the change. **Always.**
- `tofu plan`: the same folder, the same state, and no change.

Now the encryption. OpenTofu reads files with the ending `.tofu`, and Terraform ignores them:

```hcl
# encryption.tofu
variable "passphrase" {
  type      = string
  sensitive = true
}

terraform {
  encryption {
    method "unencrypted" "migrate" {}

    key_provider "pbkdf2" "from_passphrase" {
      passphrase = var.passphrase
    }

    method "aes_gcm" "strong" {
      keys = key_provider.pbkdf2.from_passphrase
    }

    state {
      method = method.aes_gcm.strong
      fallback {
        method = method.unencrypted.migrate
      }
    }
  }
}
```

**The important lines**

- `key_provider "pbkdf2"`: makes a key from a passphrase. In a company you use a key service instead.
- `method "aes_gcm"`: the way of encryption.
- `fallback`: the old state is not encrypted yet. This allows reading it once. Remove the fallback after the first `apply`.

```bash
export TF_VAR_passphrase="a-long-passphrase-only-for-this-lab"
tofu init
tofu apply -auto-approve
grep -c blue-elephant terraform.tfstate || echo "not readable"
head -c 120 terraform.tfstate; echo
tofu state list
terraform plan 2>&1 | head -5
tofu destroy -auto-approve
rm before-tofu.tfstate terraform.tfstate.backup
```

```text
not readable
{"serial":
"meta":{"key_provider.pbkdf2.from_passphrase"
terraform_data.server
```

- `tofu state list`: with the passphrase, everything works.
- `terraform plan`: says `Unsupported state file format`. Terraform cannot read the encrypted state. So after encryption, the way back needs one more step: decrypt first.
- `rm`: the backups from before still contain the plain text. An encryption with an open copy beside it is worth nothing.

> **If you lose the passphrase, the state is lost.** Store it in a vault, not only in a head.

## 20.6 Change from one to the other

*Time: about 10 min*

**Terraform to OpenTofu**

1. Backup of the state, and a plan without changes.
2. Look for functions that OpenTofu does not have (table above).
3. Install `tofu`, run `tofu init` and `tofu plan`. The plan must be empty.
4. Change the pipeline: other command, other action.
5. Begin with a small, unimportant project.

**Back to Terraform:** the same steps in the other direction, as long as you use no functions that only OpenTofu has. The lock file changes, because OpenTofu gets providers from its own registry. Never let both programs work on the same state for a longer time.

**Questions for the decision in a company**

- Do our lawyers accept the BSL? For normal internal use the licence allows it.
- Do we use HCP Terraform or Sentinel?
- Do our tools and our consultants support OpenTofu?
- Which function do we really need?
- What does the change cost, and what do we gain?

## Common problems

*Time: about 5 min*

| You see | Reason | Fix |
|---|---|---|
| `Required token could not be found` | Not logged in | `terraform login`, or the variable `TF_TOKEN_app_terraform_io` |
| `Conflicting configuration`: `backend` and `cloud` | Both blocks | Remove one |
| The remote run does not find a file | Files outside the folder are not uploaded | Set the working directory in the workspace |
| A local environment variable has no effect | The run is remote | Set it in the workspace |
| `tofu`: `Unsupported block type` | A function that exists only in Terraform | Rewrite it |

## Key points to remember

*Time: about 5 min*

- HCP Terraform: state, runs, permissions, rules, registry.
- VCS-driven, CLI-driven, API-driven. Remote, local, agent.
- Workspaces hold the state, projects group workspaces.
- Dynamic credentials instead of stored keys.
- OpenTofu: same base, free licence, own development.
- Encrypted state: do not lose the key.

## Skill check

*Time: about 10 min*

1. What is the difference between HCP Terraform and Terraform Enterprise?
2. Name the three workflows.
3. What is a speculative plan?
4. You need the same variable in 20 workspaces. What do you use?
5. What does the execution mode *agent* mean?
6. When does workspace B start automatically after workspace A?
7. What is the difference between a CLI workspace and an HCP workspace?
8. Under which licence is OpenTofu?
9. A company needs a state that nobody can read in the bucket. What are two possible ways?

<details>
<summary>Answers</summary>

1. The platform runs at HashiCorp, or in your own data centre.
2. VCS-driven, CLI-driven, API-driven.
3. A plan that only shows, and cannot be applied. For example in a pull request.
4. A variable set.
5. The runs happen on a program in your own network, for example to reach private systems.
6. With a run trigger.
7. In the CLI, it is only another state for the same folder. In HCP, it is a complete unit with state, variables, runs and permissions.
8. MPL 2.0.
9. OpenTofu with state encryption, or strict rights and an own key for the bucket. The second way does not protect from people who may read the bucket and the key.

</details>

## References

- [HCP Terraform overview and plans](https://developer.hashicorp.com/terraform/cloud-docs/overview)
- [HCP Terraform workflows](https://developer.hashicorp.com/terraform/cloud-docs/run/remote-operations)
- [Terraform Stacks](https://developer.hashicorp.com/terraform/language/stacks)
- [OpenTofu documentation](https://opentofu.org/docs/)
- [OpenTofu: state and plan encryption](https://opentofu.org/docs/language/state/encryption/)
- [OpenTofu migration guide](https://opentofu.org/docs/intro/migration/)
