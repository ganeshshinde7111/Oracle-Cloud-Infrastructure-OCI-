# Module 11: Project structure and environments

**Level:** Intermediate · **Cost:** Free, on your own computer

Previous: [Module 10: Modules and the registry](10-modules-and-registry.md) · [Course home](README.md) · Next: [Module 12: OCI provider and network](12-oci-provider-and-network.md)

> **Before you start.** You need [Module 8](08-remote-state-locking-workspaces.md) and [Module 10](10-modules-and-registry.md).

## Learning objectives

After this module you can:

- Give a Terraform repository a clear structure
- Separate development, test and production safely
- Compare folders, workspaces and variable files
- Move a change from one environment to the next
- Use names and tags that help you later

## Time plan

**Total time.** First round: **2 h 10 min** in 2 sessions · Second round: **40 min**

| Part | Time | Round | Session |
|---|---|---|---|
| Start from zero | 10 min | First | 1 |
| 11.1 Four ways to separate environments | 20 min | First | 1 |
| 11.2 A good repository | 15 min | First | 1 |
| Lab 11A: Two environments, one module | 45 min | First | 1 |
| 11.3 Promotion: from dev to prod | 10 min | First | 2 |
| 11.4 Names and tags | 10 min | First | 2 |
| Lab 11B: Pattern B with a wrapper | 30 min | Second | – |
| 11.5 Terragrunt and Stacks | 10 min | Second | – |
| Common problems | 5 min | First | 2 |
| Key points to remember | 5 min | First | 2 |
| Skill check | 10 min | First | 2 |

The times are estimates for a first try. [How to use them](README.md#how-much-time-you-need).

## Start from zero

*Time: about 10 min*

### The problem

You have three environments. If they are copies, they become different after some weeks. If they are one configuration, a mistake in development destroys production.

### The idea

Separate two things:

| | What | Comparison |
|---|---|---|
| **Code** | The same for all: modules | The recipe |
| **State, settings, permissions** | Different for each one | Three kitchens with their own doors |

If the kitchen "development" burns, the kitchen "production" still works. The size of the possible damage is called **blast radius**. Every question of structure is a question about the blast radius.

## 11.1 Four ways to separate environments

*Time: about 20 min*

| Way | How it looks | Advantage | Disadvantage |
|---|---|---|---|
| **A. A folder for each environment** | `envs/dev`, `envs/prod`, each with its own backend | Clear. Own permissions. Environments may differ | Some lines are repeated |
| **B. One folder, one `.tfvars` file for each** | `-var-file=prod.tfvars` and `-backend-config=prod.hcl` | No repetition | You must give both files correctly each time. A wrapper script or pipeline is needed |
| **C. CLI workspaces** | `terraform workspace select prod` | Very short | Same backend and same permissions. Easy to be in the wrong one |
| **D. A branch for each environment** | `git switch prod` | Looks simple | Branches become different, and merges become dangerous. **Do not do this** |

**Recommendation:** A for most teams, and B if a pipeline always calls Terraform. HashiCorp also says that CLI workspaces are not made for environments with different access rights.

```mermaid
flowchart TD
  subgraph Code
    M1["modules/network"]
    M2["modules/app"]
  end
  D["envs/dev"] --> M1
  D --> M2
  P["envs/prod"] --> M1
  P --> M2
  D --> SD["State dev<br/>bucket A"]
  P --> SP["State prod<br/>bucket B,<br/>few people"]
```

**How to read it**

1. Both environments call the same modules.
2. Each environment has its own state, in its own bucket, with its own permissions.
3. A developer with rights for bucket A cannot damage production.

## 11.2 A good repository

*Time: about 15 min*

```text
infrastructure/
├── README.md
├── .gitignore
├── .tflint.hcl
├── modules/
│   ├── network/
│   └── app/
├── envs/
│   ├── dev/
│   │   ├── main.tf            calls the modules
│   │   ├── backend.tf         where the state lives
│   │   ├── providers.tf
│   │   ├── variables.tf
│   │   ├── outputs.tf
│   │   ├── terraform.tfvars   values for dev, no secrets
│   │   └── .terraform.lock.hcl
│   └── prod/
└── .github/workflows/
```

**One repository or many?**

| | One for all (*monorepo*) | Many |
|---|---|---|
| Good | Everything is visible. One change can touch a module and its users | Own permissions and own releases for each team |
| Bad | The pipeline must find out what changed | Versions of modules must be managed |
| Fits | One team, or a few | Many teams. Modules with versions in a registry |

Begin with one. Split when different teams need different rights.

**Split a state by three questions:**

1. How often does it change? Network: rarely. Application: daily.
2. Who may change it?
3. What happens if it breaks?

A usual split: *account and IAM*, *network*, *platform* (Kubernetes, databases), *applications*. [Module 22](22-large-estates-and-module-design.md) goes deeper.

## Lab 11A: Two environments, one module

> **Time:** about 45 min
>
> **What we do:** You build dev and prod from the same module, with own states and different sizes.
>
> **Why:** This is the structure that you will find in most companies.
>
> **How:** With the pattern A. The "application" is a file, so it is free.
>
> **You are done when:** You destroy dev, and prod does not notice.

```bash
mkdir -p ~/tf-course/lab-11a/modules/app ~/tf-course/lab-11a/envs/dev ~/tf-course/lab-11a/envs/prod && cd ~/tf-course/lab-11a
```

```hcl
# modules/app/main.tf
terraform {
  required_providers {
    local = {
      source  = "hashicorp/local"
      version = ">= 2.5"
    }
  }
}

variable "environment" {
  description = "dev, test or prod"
  type        = string
}

variable "servers" {
  description = "Number of servers"
  type        = number
  default     = 1
}

variable "output_dir" {
  description = "Folder for the result"
  type        = string
}

locals {
  name = "shop-${var.environment}"
  tags = {
    project     = "shop"
    environment = var.environment
    managed_by  = "terraform"
  }
}

resource "local_file" "server" {
  count    = var.servers
  filename = "${var.output_dir}/${local.name}-${count.index + 1}.json"
  content  = jsonencode(local.tags)
}

output "servers" {
  description = "Names of the servers"
  value       = [for f in local_file.server : basename(f.filename)]
}
```

```hcl
# envs/dev/main.tf
terraform {
  required_version = ">= 1.12"
  required_providers {
    local = {
      source  = "hashicorp/local"
      version = "~> 2.5"
    }
  }
  backend "local" {
    path = "../../states/dev.tfstate"
  }
}

module "app" {
  source      = "../../modules/app"
  environment = "dev"
  output_dir  = "${path.root}/out"
}

output "servers" {
  value = module.app.servers
}
```

```hcl
# envs/prod/main.tf
terraform {
  required_version = ">= 1.12"
  required_providers {
    local = {
      source  = "hashicorp/local"
      version = "~> 2.5"
    }
  }
  backend "local" {
    path = "../../states/prod.tfstate"
  }
}

module "app" {
  source      = "../../modules/app"
  environment = "prod"
  servers     = 3
  output_dir  = "${path.root}/out"
}

output "servers" {
  value = module.app.servers
}
```

```bash
for env in dev prod; do terraform -chdir=envs/$env init; done
for env in dev prod; do terraform -chdir=envs/$env apply -auto-approve; done
ls states
terraform -chdir=envs/dev destroy
terraform -chdir=envs/prod plan
cat envs/prod/out/shop-prod-1.json; echo
terraform -chdir=envs/prod destroy
```

```text
  "shop-dev-1.json",
  "shop-prod-3.json",
dev.tfstate
prod.tfstate
Destroy complete! Resources: 1 destroyed.
No changes. Your infrastructure matches the configuration.
{"environment":"prod","managed_by":"terraform","project":"shop"}
```

**What each line does**

- `for env in dev prod; do ...; done`: runs the same command for both environments.
- `terraform -chdir=envs/dev ...`: works in this folder, and you stay where you are. The path is always visible in the command. This is safer than `cd`.
- `destroy` in dev: production has its own state, so it is not touched.

## 11.3 Promotion: from dev to prod

*Time: about 10 min*

1. The change is tested in **dev**.
2. The **same** version of the module goes to **test**, then to **prod**.
3. Between the steps, a person or a rule decides.

With versions of modules this is only one line for each environment:

| Environment | Module version |
|---|---|
| dev | `?ref=v1.5.0` |
| test | `?ref=v1.5.0` |
| prod | `?ref=v1.4.2`, and next week `v1.5.0` |

With local modules (`../../modules/app`), a change reaches **all** environments with the next apply. So the pipeline must apply dev first, and prod only after approval.

**Differences between the environments** should be only *values*: sizes, numbers, names. If production has other *resources* than test, then test does not test production.

## 11.4 Names and tags

*Time: about 10 min*

A good name answers four questions: *what, for whom, where, which one*:

`PROJECT-ENVIRONMENT-REGION-KIND-NUMBER`, for example `shop-prod-fra-lb-1`.

Build the name in **one** place, in `locals`. Think of the rules of the cloud: maximum length, allowed characters, and names that must be unique in the world.

**Tags** are labels for search, cost and automation. The minimum:

| Tag | Example | Used for |
|---|---|---|
| `project` or `cost_center` | `shop` | Who pays? |
| `environment` | `prod` | Rules and reports |
| `owner` | `team-platform` | Who is called at night? |
| `managed_by` | `terraform` | "Do not change this by hand" |
| `repository` | `infrastructure` | Where is the code? |

In OCI, **freeform tags** are free text. **Defined tags** have a schema that an administrator controls. For cost reports you need defined tags that are marked as cost-tracking.

## Lab 11B: Pattern B with a wrapper

> **Time:** about 30 min
>
> **What we do:** You use one folder for all environments, and a script that always sets the right files.
>
> **Why:** Many companies work like this. You learn how the danger is reduced.
>
> **How:** With `-backend-config`, `-var-file`, and `TF_DATA_DIR`.
>
> **You are done when:** The script refuses an unknown environment.

```bash
mkdir -p ~/tf-course/lab-11b/config && cd ~/tf-course/lab-11b
```

```hcl
# main.tf
terraform {
  backend "local" {}
}

variable "environment" {
  type = string
}

variable "servers" {
  type = number
}

resource "terraform_data" "server" {
  count = var.servers
  input = "${var.environment}-${count.index}"
}

output "servers" {
  value = terraform_data.server[*].output
}
```

```bash
echo 'path = "states/dev.tfstate"'  > config/dev.backend.hcl
echo 'path = "states/prod.tfstate"' > config/prod.backend.hcl
printf 'environment = "dev"\nservers     = 1\n'  > config/dev.tfvars
printf 'environment = "prod"\nservers     = 3\n' > config/prod.tfvars
cat > tf.sh <<'EOF'
#!/bin/bash
set -euo pipefail
env=${1:?usage: ./tf.sh ENVIRONMENT COMMAND}; shift
[ -f "config/$env.tfvars" ] || { echo "unknown environment: $env"; exit 1; }
export TF_DATA_DIR=".terraform-$env"
terraform init -input=false -backend-config="config/$env.backend.hcl" > /dev/null
echo ">>> environment: $env"
terraform "$@" -var-file="config/$env.tfvars"
EOF
chmod +x tf.sh
./tf.sh dev apply -auto-approve
./tf.sh prod apply -auto-approve
./tf.sh production plan || echo "stopped"
ls states
./tf.sh dev destroy -auto-approve
./tf.sh prod destroy -auto-approve
```

```text
>>> environment: dev
>>> environment: prod
unknown environment: production
stopped
dev.tfstate
prod.tfstate
```

**The important lines**

- `set -euo pipefail`: the script stops at the first error, and at a missing variable.
- `${1:?...}`: the first word is needed. Otherwise it prints the help text.
- `TF_DATA_DIR`: each environment gets its own `.terraform` folder. Without it, the backend of the last environment would stay active. **This is the trap of pattern B.**
- `"$@"`: gives all other words to Terraform.

## 11.5 Terragrunt and Stacks

*Time: about 10 min*

**Terragrunt** is a free tool by Gruntwork around Terraform and OpenTofu. It writes the backend block for you, knows the order between many states, and can run them all with one command. It is useful with dozens of states. It is also one more tool to learn. Begin without it.

**Terraform Stacks** is HashiCorp's own answer, and runs in HCP Terraform. A `.tfcomponent.hcl` file describes *components* (modules), and a `.tfdeploy.hcl` file describes *deployments*, for example one for each region or environment. HCP Terraform runs them in the right order ([Module 20](20-hcp-terraform-and-opentofu.md)).

## Common problems

*Time: about 5 min*

| You see | Reason | Fix |
|---|---|---|
| The plan for prod shows names of dev | Wrong `.tfvars` file, or wrong backend | Stop. A wrapper or a folder for each environment |
| `Backend configuration changed` | One folder, several backends | `TF_DATA_DIR` for each environment, or `init -reconfigure` |
| dev and prod are different after some months | Changes by hand, or copies of code | The same modules, and a drift check every night |
| A small change needs a plan of 20 minutes | The state is too large | Split it |

## Key points to remember

*Time: about 5 min*

- Same code, separate state, separate permissions.
- A folder for each environment is the simple and safe way.
- No branches for environments. No CLI workspaces for production.
- The environments differ only in values.
- One place for names and tags.
- Every decision about structure limits the blast radius.

## Skill check

*Time: about 10 min*

1. What is a blast radius?
2. Why are Git branches a bad way to separate environments?
3. What does `terraform -chdir=envs/prod plan` do?
4. Which problem has pattern B, and how does `TF_DATA_DIR` help?
5. Name the three questions for splitting a state.
6. What is promotion?
7. Which tags would you demand from every team, and why?

<details>
<summary>Answers</summary>

1. The part of the infrastructure that one mistake can damage.
2. The branches become different, and a merge can bring values or changes of dev into prod.
3. It runs the plan in the folder `envs/prod`, while you stay in your folder.
4. Terraform remembers the last backend in `.terraform`. With its own data folder for each environment, they cannot be mixed.
5. How often does it change? Who may change it? What happens if it breaks?
6. The same tested version goes from one environment to the next.
7. For example project (cost), environment (rules), owner (contact), and managed_by (no manual changes).

</details>

## References

- [Standard module structure](https://developer.hashicorp.com/terraform/language/modules/develop/structure)
- [Workspaces: when not to use them](https://developer.hashicorp.com/terraform/cli/workspaces)
- [Terraform style guide](https://developer.hashicorp.com/terraform/language/style)
- [Tagging in OCI](https://docs.oracle.com/en-us/iaas/Content/Tagging/Concepts/taggingoverview.htm)
- [Terragrunt](https://terragrunt.gruntwork.io/)
