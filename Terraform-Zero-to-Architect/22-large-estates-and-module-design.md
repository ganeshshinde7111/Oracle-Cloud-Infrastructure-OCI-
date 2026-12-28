# Module 22: Large estates and module design

**Level:** Architect · **Cost:** Free, on your own computer

Previous: [Module 21: Troubleshooting and break/fix labs](21-troubleshooting.md) · [Course home](README.md) · Next: [Module 23: Landing zones, regions and disaster recovery](23-landing-zones-regions-disaster-recovery.md)

> **Before you start.** You need [Module 11](11-project-structure-and-environments.md) and [Module 19](19-cicd-and-gitops.md). An *estate* is everything that a company manages with Terraform.

## Learning objectives

After this module you can:

- Cut a large project into states with clear borders
- Connect the parts without tight coupling
- Design modules as products with a contract
- Choose an operating model for a platform team
- Write a decision so that others understand it in two years

## Time plan

**Total time.** First round: **2 h 35 min** in 2 sessions

| Part | Time | Round | Session |
|---|---|---|---|
| Start from zero | 10 min | First | 1 |
| 22.1 Where to cut | 20 min | First | 1 |
| 22.2 How the parts talk | 15 min | First | 1 |
| Lab 22A: Cut a state into two | 45 min | First | 1 |
| 22.3 Modules as products | 20 min | First | 2 |
| 22.4 Operating models | 15 min | First | 2 |
| 22.5 Write down decisions | 10 min | First | 2 |
| Common problems | 5 min | First | 2 |
| Key points to remember | 5 min | First | 2 |
| Skill check | 10 min | First | 2 |

The times are estimates for a first try. [How to use them](README.md#how-much-time-you-need).

## Start from zero

*Time: about 10 min*

### The problem

One company, 4,000 resources, **one** state. A plan takes 25 minutes. Only one person can work at a time. Last month, somebody changed a tag and almost deleted the network of everybody.

### The idea

Think of a **ship**. It has walls below the deck. If one room has a leak, the others stay dry. A state is such a room. The architect decides where the walls are.

| Word | Meaning |
|---|---|
| **Blast radius** | What can one mistake destroy? |
| **Coupling** | How much does one part need the others? |
| **Contract** | What a part promises to the others: inputs, outputs, behaviour |
| **Platform team** | Builds roads for the other teams |
| **Golden path** | The recommended, comfortable way |
| **ADR**, architecture decision record | One page: situation, decision, consequences |

## 22.1 Where to cut

*Time: about 20 min*

**Two directions**

```mermaid
flowchart TD
  subgraph L["Layers: from slow to fast"]
    A["Account: IAM, tags, budgets<br/>changes each quarter"] --> B["Network<br/>changes each month"] --> C["Platform: OKE, databases<br/>changes each week"] --> D["Applications<br/>change each day"]
  end
```

**How to read it**

1. **Layers:** on the left are the things that change rarely and carry everything. On the right are the quick ones.
2. A layer may use outputs of the layers to its left, never of those to its right.
3. The second direction is not in the picture: each layer is divided again by **environment**, **region** and **team**.

A state is then one crossing: `network / prod / frankfurt`.

**Good size.** There is no fixed number. These signs say "too large":

- A plan takes longer than about two or three minutes.
- Two teams wait for each other's lock.
- The review has changes that the reviewer does not understand.
- People begin to use `-target`.

These signs say "too small":

- One change needs five pull requests in the right order.
- Most states have only one or two resources.

| Question | Together | Apart |
|---|---|---|
| Is it created and deleted together? | ✓ | |
| Do different people decide about it? | | ✓ |
| Does it hold data? | | ✓ Data away from things that are often rebuilt |
| Is it in another region? | | ✓ If one region fails, the state of the other must still work |

## 22.2 How the parts talk

*Time: about 15 min*

| Way | Coupling | Use it |
|---|---|---|
| `terraform_remote_state` | Strong. The reader needs access to the file, and knows its name | Inside one team |
| `tfe_outputs` in HCP Terraform | Medium. Only outputs | With HCP Terraform |
| Data source with a name or tag | Weak | Between teams |
| A small published value: parameter store, a JSON file in a bucket | Weak, with a clear contract | Many readers |

**A good pattern: publish on purpose.** The network team writes one small JSON file with exactly the values that others may use. It is their contract:

```hcl
# fragment
resource "oci_objectstorage_object" "contract" {
  namespace    = local.namespace
  bucket       = "platform-contracts"
  object       = "network/prod/v1.json"
  content_type = "application/json"
  content = jsonencode({
    vcn_id     = module.network.vcn_id
    subnet_ids = module.network.subnet_ids
  })
}
```

- `v1.json`: the version is in the name. If the form changes, there is a `v2.json`, and both live for some time.
- The readers get no access to the state.

**The order of the states** is not known to Terraform. Write it down, or use a tool: run triggers or Stacks in HCP Terraform, Terragrunt, or a pipeline with stages.

## Lab 22A: Cut a state into two

> **Time:** about 45 min
>
> **What we do:** You take one state with network and application, and move the application into its own state. Nothing is rebuilt.
>
> **Why:** Sooner or later, each growing project needs this operation.
>
> **How:** `removed` in the old project, `import` in the new one.
>
> **You are done when:** Both plans say that nothing is created or destroyed.

```bash
mkdir -p ~/tf-course/lab-22a/all ~/tf-course/lab-22a/app && cd ~/tf-course/lab-22a/all
```

```hcl
# main.tf
terraform {
  required_providers {
    docker = {
      source  = "kreuzwerker/docker"
      version = "~> 4.0"
    }
  }
}

resource "docker_network" "main" {
  name = "tf-course-22a"
}

resource "docker_volume" "app_data" {
  name = "tf-course-22a-data"
}

output "network_name" {
  value = docker_network.main.name
}
```

```bash
terraform init
terraform apply
cp terraform.tfstate ../backup.tfstate
```

**Step 1: the new project takes the volume.**

```bash
cd ../app
```

```hcl
# main.tf
terraform {
  required_providers {
    docker = {
      source  = "kreuzwerker/docker"
      version = "~> 4.0"
    }
  }
}

import {
  to = docker_volume.data
  id = "tf-course-22a-data"
}

resource "docker_volume" "data" {
  name = "tf-course-22a-data"
}

# The network belongs to another team. We only read it.
data "docker_network" "main" {
  name = "tf-course-22a"
}

output "network_driver" {
  value = data.docker_network.main.driver
}
```

```bash
terraform init
terraform plan
terraform apply
```

**Step 2: the old project lets it go.**

```bash
cd ../all
```

```hcl
# main.tf
terraform {
  required_providers {
    docker = {
      source  = "kreuzwerker/docker"
      version = "~> 4.0"
    }
  }
}

resource "docker_network" "main" {
  name = "tf-course-22a"
}

removed {
  from = docker_volume.app_data
  lifecycle {
    destroy = false
  }
}

output "network_name" {
  value = docker_network.main.name
}
```

```bash
terraform plan
terraform apply
terraform state list
cd ../app && terraform state list && terraform plan
terraform destroy
cd ../all && terraform destroy
rm ../backup.tfstate
```

```text
Plan: 1 to import, 0 to add, 0 to change, 0 to destroy.
will no longer be managed by Terraform, but will not be destroyed
Plan: 0 to add, 0 to change, 0 to destroy.
docker_network.main
docker_volume.data
No changes. Your infrastructure matches the configuration.
```

**Why this order?** For a moment, both states know the volume. This is safe, as long as nobody runs `destroy`. The other order leaves a moment in which **nobody** knows it. In a team: stop both pipelines, make a backup of both states, do it, check both plans, start the pipelines again.

For 200 resources, write the import blocks with a script from `terraform state list` and `terraform show -json`.

## 22.3 Modules as products

*Time: about 20 min*

In a large company, a module has users who do not know you. Treat it like a product:

| Question | Good answer |
|---|---|
| Who is it for? | "Teams that need a PostgreSQL with our security rules" |
| What is the **contract**? | Inputs, outputs, and promises such as "always encrypted, backup for 14 days" |
| How does it change? | Semantic versions, a changelog, a guide for major versions |
| How do I know that it works? | Tests, and a working example |
| Who helps me? | A channel, and an owner |
| How does it end? | An announcement, `deprecated` on variables, a date |

**Three levels of modules**

| Level | Example | Who writes it |
|---|---|---|
| **Building block** | `bucket`, `network` | Platform team |
| **Pattern** | `web-application`: load balancer, servers, database, monitoring | Platform team with others |
| **Root module** | `shop-prod` | The product team. It only connects modules, and has almost no own resources |

**Design of the inputs**

```hcl
# fragment
variable "database" {
  description = "Settings of the database. Leave out what you do not need."
  type = object({
    size             = optional(string, "small")
    high_available   = optional(bool, false)
    backup_retention = optional(number, 14)
  })
  default = {}
  validation {
    condition     = contains(["small", "medium", "large"], var.database.size)
    error_message = "Use small, medium or large."
  }
}
```

- `small`, `medium`, `large` instead of shape names: the module knows which shape is right today. Next year it can choose a newer one, and the users change nothing.
- Good defaults: the shortest call is also the safest.
- Few switches. Each `bool` doubles the number of cases that you must test.

**Outputs:** give complete and stable values: IDs, names, addresses. An output that you remove is a **major** change.

**What the module must refuse:** a public database, no matter how much somebody wants it. If there is a real exception, let it be visible: an input `i_accept_public_access_reason = "..."`.

## 22.4 Operating models

*Time: about 15 min*

| Model | How it works | Good | Bad |
|---|---|---|---|
| **Central team does everything** | Tickets | Control | Slow. The team becomes the bottleneck |
| **Everybody for themselves** | Each team writes everything | Quick | 40 different networks, no security |
| **Platform with self-service** | The platform team offers modules, pipelines and rules. The product teams use them | Quick and safe | Needs a product mind in the platform team |

**A golden path contains:** a template for a new repository, tested modules, a finished pipeline, policies with good messages, dashboards, and documentation for the first hour. People may leave the path. Then they carry the work and the responsibility.

**Numbers that show if it works**

- Time from the idea to a running environment
- Share of changes without a problem
- Share of resources that are managed by code
- Number of states with drift
- How many teams use the current major version of a module

## 22.5 Write down decisions

*Time: about 10 min*

An **ADR** fits on one page:

```text
ADR 7: Separate state for each region
Status: accepted, 12 May 2026
Situation: Frankfurt and London are in one state. If Frankfurt fails, we cannot
           change London, because the state is stored in Frankfurt.
Decision:  Each region gets its own state in a bucket in the same region.
           Global things (IAM, DNS) get a third state.
Other options: one state with copies of the bucket. Rejected, because the
           switch would be done by hand during an incident.
Consequences: More states (from 4 to 9). The pipeline needs a list of regions.
           We must publish the network values for each region.
```

In two years, nobody asks "why did they do this?". And if the situation changes, you can change the decision with a good feeling.

## Common problems

*Time: about 5 min*

| Sign | Reason | Way out |
|---|---|---|
| Nobody dares to touch the network state | Too large, no tests | Cut it into parts, `prevent_destroy`, tests for the module |
| 14 versions of the same module in use | No help for upgrades | Small steps, a guide, automatic pull requests (Renovate, Dependabot) |
| The module has 80 inputs | It wants to please everybody | Two modules, or fewer choices |
| Teams go around the platform | The path is slower than the detour | Ask them, and improve the path |

## Key points to remember

*Time: about 5 min*

- A state is a wall against damage.
- Cut by speed of change, owner, data, region.
- Weak coupling: publish a few values with a version.
- `import` first, then `removed`.
- A module is a product with a contract.
- The safe way must be the easy way.

## Skill check

*Time: about 10 min*

1. Name four reasons to separate two groups of resources.
2. How do you see that a state is too large?
3. Why is a published JSON file better between teams than `terraform_remote_state`?
4. In which order do you move a resource to another state, and why?
5. Why `size = "small"` instead of the name of a shape?
6. Removing an output: which version number changes?
7. What is a golden path?
8. What stands in an ADR?

<details>
<summary>Answers</summary>

1. Different speed, different owners, data against things without data, different regions. Also different permissions.
2. Long plans, waiting for the lock, unclear reviews, and the use of `-target`.
3. The readers need no access to the state with its secrets, and the form is a clear contract with a version.
4. First import into the new state, then remove from the old one. So there is no moment without an owner.
5. The user says what they need. The module can change the technology later.
6. The major number.
7. The recommended way with templates, modules, a pipeline and help.
8. Situation, decision, other options and consequences.

</details>

## References

- [Module composition](https://developer.hashicorp.com/terraform/language/modules/develop/composition)
- [Refactor modules](https://developer.hashicorp.com/terraform/language/modules/develop/refactoring)
- [HashiCorp Well-Architected Framework](https://developer.hashicorp.com/well-architected-framework)
- [Architecture decision records](https://adr.github.io/)
