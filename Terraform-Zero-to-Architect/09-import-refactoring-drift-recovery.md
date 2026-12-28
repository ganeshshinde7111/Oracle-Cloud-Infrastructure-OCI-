# Module 9: Import, refactoring, drift and recovery

**Level:** Intermediate to advanced · **Cost:** Free, on your own computer

Previous: [Module 8: Remote state, locking and workspaces](08-remote-state-locking-workspaces.md) · [Course home](README.md) · Next: [Module 10: Modules and the registry](10-modules-and-registry.md)

> **Before you start.** You need [Module 7](07-state.md) and [Module 8](08-remote-state-locking-workspaces.md). The labs need Docker.

## Learning objectives

After this module you can:

- Bring existing infrastructure under Terraform, with generated code
- Rename, move and split code without rebuilding anything
- Give a resource away with a `removed` block
- Find drift, and choose the right answer
- Repair a broken or lost state

## Time plan

**Total time.** First round: **3 h 5 min** in 3 sessions · Second round: **15 min**

| Part | Time | Round | Session |
|---|---|---|---|
| Start from zero | 10 min | First | 1 |
| 9.1 Import | 15 min | First | 1 |
| Lab 9A: Adopt a running container | 40 min | First | 1 |
| 9.2 Import many things | 15 min | Second | – |
| Lab 9B: Refactor without damage | 35 min | First | 2 |
| 9.3 The removed block | 10 min | First | 2 |
| 9.4 Drift | 15 min | First | 2 |
| Lab 9C: Drift detective | 25 min | First | 2 |
| 9.5 Recovery | 15 min | First | 3 |
| Common problems | 5 min | First | 3 |
| Key points to remember | 5 min | First | 3 |
| Skill check | 10 min | First | 3 |

The times are estimates for a first try. [How to use them](README.md#how-much-time-you-need).

## Start from zero

*Time: about 10 min*

### The problem

Real life does not begin with an empty cloud. There are 300 things that somebody clicked together. Your code from last year has bad names. And last night, a colleague changed a firewall by hand to repair an incident.

### The idea

Three blocks tell Terraform about things that **are already there**. They change the notebook, not the infrastructure:

| Block | In words | Comparison |
|---|---|---|
| `import` | "This server exists. Take it into the notebook." | Adopting a child |
| `moved` | "This is the same thing with a new name." | A new surname after a wedding |
| `removed` | "Forget it, but let it live." | A grown-up child moves out |

All three are in the code. So you see them in the plan and in the pull request **before** anything happens.

## 9.1 Import

*Time: about 15 min*

**The old command:** `terraform import ADDRESS ID`. You write the resource block yourself first. The command changes the state at once, one resource at a time, without a plan.

**The new block:**

```hcl
# fragment
import {
  to = docker_container.web
  id = "1a2b3c..."
}
```

It is shown in the plan, works for many resources with `for_each`, and Terraform can **write the resource block for you** with `-generate-config-out=FILE`.

**Which ID?** Each resource type decides. Look at the end of its documentation page, in the part *Import*. In OCI it is usually the OCID. For some types it is a combination, such as `n/NAMESPACE/b/BUCKET`.

**The steps**

```mermaid
flowchart LR
  A["Find the thing<br/>and its ID"] --> B["Write an<br/>import block"] --> C["plan with<br/>-generate-config-out"] --> D["Clean the<br/>generated code"] --> E{"Plan says only<br/>'1 to import'?"}
  E -->|No| D
  E -->|Yes| F["apply, then remove<br/>the import block"]
```

**How to read it**

1. The generated code is a first draft. It contains also values that you should not set.
2. Correct it until the plan has **0 to add, 0 to change, 0 to destroy**.
3. Only then apply. After this, the import block has done its job.

## Lab 9A: Adopt a running container

> **Time:** about 40 min
>
> **What we do:** You start a container by hand, and then take it under Terraform without stopping it.
>
> **Why:** This is the most frequent task when a company begins with Terraform.
>
> **How:** With an `import` block and generated code.
>
> **You are done when:** The plan says `1 to import, 0 to add, 0 to change, 0 to destroy`.

```bash
mkdir -p ~/tf-course/lab-9a && cd ~/tf-course/lab-9a
docker network create tf-course-legacy
docker network inspect tf-course-legacy --format '{{.Id}}'
```

- `docker network create`: plays the role of the colleague who builds by hand.
- `docker network inspect ... '{{.Id}}'`: prints the ID that the import needs.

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

variable "legacy_id" {
  type = string
}

import {
  to = docker_network.legacy
  id = var.legacy_id
}
```

```bash
terraform init
export TF_VAR_legacy_id=$(docker network inspect tf-course-legacy --format '{{.Id}}')
terraform plan -generate-config-out=generated.tf
cat generated.tf
```

```text
# __generated__ by Terraform
resource "docker_network" "legacy" {
  name            = "tf-course-legacy"
Plan: 1 to import, 0 to add, 0 to change, 0 to destroy.
```

**Now clean the code.** Most lines are default values. Write your own short version, and delete the generated file:

```hcl
# network.tf
resource "docker_network" "legacy" {
  name = "tf-course-legacy"
}
```

```bash
rm generated.tf
terraform plan
terraform apply
terraform state list
terraform plan
```

```text
docker_network.legacy: Importing... [id=
Apply complete! Resources: 1 imported, 0 added, 0 changed, 0 destroyed.
No changes. Your infrastructure matches the configuration.
```

**If the plan shows a change,** your code is different from reality. Decide each time: does the code follow reality, or should reality change? During an import, the code should follow.

Now the import block can go. It does no harm if it stays, and some teams keep it as a history. Then clean up:

```bash
sed -i.bak '/^import {/,/^}/d' main.tf && rm main.tf.bak
terraform plan
terraform destroy
```

- `sed '/^import {/,/^}/d'`: deletes the lines from `import {` to the next `}`.

## 9.2 Import many things

*Time: about 15 min*

**With `for_each`:**

```hcl
# fragment
locals {
  networks = {
    dev  = "ocid1.vcn.oc1..aaa"
    prod = "ocid1.vcn.oc1..bbb"
  }
}

import {
  for_each = local.networks
  to       = oci_core_vcn.this[each.key]
  id       = each.value
}
```

Code generation does not work together with `for_each`, so you write the resource blocks yourself. From 1.16, import blocks are also allowed inside modules.

**Search with `terraform query`.** Since version 1.14, Terraform can look for existing things itself. You write a file `find.tfquery.hcl`:

```hcl
# fragment
list "aws_instance" "all" {
  provider = aws
  limit    = 50
}
```

`terraform query` prints the list, and `terraform query -generate-config-out=found.tf` writes resource and import blocks for all of them. The **provider must support it** for this resource type. The AWS provider does it for many types. OCI provider 10.1.0 has no list resources.

**For OCI there are two other ways:**

| Tool | What it does |
|---|---|
| **Resource discovery** in the OCI provider | The provider program itself can export a compartment: `terraform-provider-oci -command=export -compartment_id=... -output_path=...`. It writes `.tf` files, and can also write a state |
| **Resource Manager** | In the Console: *Create stack from an existing compartment* ([Module 15](15-oke-and-resource-manager.md)) |

The result is a raw list of resources with fixed OCIDs. Use it as material, not as finished code. [Module 24](24-migration-and-upgrades.md) has the complete plan for a migration.

## Lab 9B: Refactor without damage

> **Time:** about 35 min
>
> **What we do:** You rename a resource, change `count` to `for_each`, and move resources into a module. Nothing is rebuilt.
>
> **Why:** Code gets better only if you can change it without fear.
>
> **How:** With `moved` blocks.
>
> **You are done when:** Each plan says `0 to add, 0 to change, 0 to destroy`.

```bash
mkdir -p ~/tf-course/lab-9b/modules/team && cd ~/tf-course/lab-9b
```

```hcl
# main.tf
terraform {
  required_providers {
    random = {
      source  = "hashicorp/random"
      version = "~> 3.6"
    }
  }
}

resource "random_pet" "x" {}

resource "random_id" "server" {
  count       = 2
  byte_length = 4
}
```

```bash
terraform init
terraform apply
```

**Step 1: better names, and `for_each`.** Replace the content of `main.tf`:

```hcl
# main.tf
terraform {
  required_providers {
    random = {
      source  = "hashicorp/random"
      version = "~> 3.6"
    }
  }
}

resource "random_pet" "project" {}

moved {
  from = random_pet.x
  to   = random_pet.project
}

resource "random_id" "server" {
  for_each    = toset(["web", "db"])
  byte_length = 4
}

moved {
  from = random_id.server[0]
  to   = random_id.server["web"]
}

moved {
  from = random_id.server[1]
  to   = random_id.server["db"]
}
```

```bash
terraform plan
terraform apply
```

```text
  # random_pet.x has moved to random_pet.project
  # random_id.server[0] has moved to random_id.server["web"]
Plan: 0 to add, 0 to change, 0 to destroy.
```

**Step 2: into a module.**

```hcl
# modules/team/main.tf
terraform {
  required_providers {
    random = {
      source  = "hashicorp/random"
      version = ">= 3.6"
    }
  }
}

resource "random_id" "server" {
  for_each    = toset(["web", "db"])
  byte_length = 4
}
```

```hcl
# main.tf
terraform {
  required_providers {
    random = {
      source  = "hashicorp/random"
      version = "~> 3.6"
    }
  }
}

resource "random_pet" "project" {}

module "team" {
  source = "./modules/team"
}

moved {
  from = random_id.server
  to   = module.team.random_id.server
}
```

```bash
terraform init
terraform plan
terraform apply
terraform state list
terraform destroy
```

```text
  # random_id.server["db"] has moved to module.team.random_id.server["db"]
module.team.random_id.server["web"]
random_pet.project
```

- `from = random_id.server` without a key: moves **all** instances together.
- `terraform init` was needed, because a module is new.
- You removed the first `moved` blocks. That is right only if **every** environment has already applied them. In a shared module, keep them for a long time.

A `moved` block cannot move something to **another state**. For that, use `removed` in the old project and `import` in the new one.

## 9.3 The removed block

*Time: about 10 min*

If you simply delete a resource block, Terraform destroys the real thing. If it must live on:

```hcl
# fragment
removed {
  from = oci_database_autonomous_database.sales

  lifecycle {
    destroy = false
  }
}
```

- Delete the resource block, and write this block instead.
- The plan says `will no longer be managed by Terraform, but will not be destroyed`.
- With `destroy = true`, the thing is deleted. Then the block is only documentation.

It is the same idea as `terraform state rm`, but visible for everybody.

## 9.4 Drift

*Time: about 15 min*

**Where does drift come from?** Emergency repairs in the Console, other tools such as autoscaling, new defaults of the cloud, or an attacker.

| Command | Shows |
|---|---|
| `terraform plan` | Drift **and** changes in your code, together |
| `terraform plan -refresh-only` | Only drift |
| `terraform plan -detailed-exitcode` | Exit code 2 if there is a difference. For scripts |

**Three possible answers**

```mermaid
flowchart TD
  D["Drift found"] --> Q{"Was the change<br/>right?"}
  Q -->|No| R["apply: Terraform<br/>puts it back"]
  Q -->|Yes| C["Write it into the code,<br/>then plan: no changes"]
  Q -->|"Another system<br/>owns this value"| I["ignore_changes<br/>for this argument"]
```

**How to read it**

1. The change was wrong: `apply` restores your code.
2. The change was right, for example the repair of last night: put it into the code. If you do not, the next `apply` brings the problem back.
3. The value belongs to somebody else, such as an autoscaler: ignore it on purpose.

**Things that Terraform does not see:** resources that are not in the state, and arguments that you did not write and the provider does not report. A new server that somebody created by hand is **invisible** for Terraform. For this you need a cloud inventory, for example a search in OCI, or Cloud Guard.

**Find drift every night:** a pipeline runs `terraform plan -detailed-exitcode`, and sends a message when the code is 2 ([Module 19](19-cicd-and-gitops.md)).

## Lab 9C: Drift detective

> **Time:** about 25 min
>
> **What we do:** You change a container by hand, find the difference, and answer in two ways.
>
> **Why:** You practise the decision, not only the command.
>
> **How:** With a small script that could run every night.
>
> **You are done when:** The script reports drift, and later *no drift*.

```bash
mkdir -p ~/tf-course/lab-9c && cd ~/tf-course/lab-9c
```

```hcl
# main.tf
terraform {
  required_providers {
    local = {
      source  = "hashicorp/local"
      version = "~> 2.5"
    }
  }
}

resource "local_file" "firewall" {
  filename = "${path.module}/firewall.txt"
  content  = "allow 443\n"
}
```

```bash
cat > check-drift.sh <<'EOF'
#!/bin/bash
terraform plan -refresh-only -detailed-exitcode -input=false > drift.log 2>&1
case $? in
  0) echo "no drift" ;;
  2) echo "DRIFT FOUND" ;;
  *) echo "the check itself failed"; tail -5 drift.log ;;
esac
EOF
chmod +x check-drift.sh
terraform init
terraform apply
./check-drift.sh
printf 'allow 443\nallow 22\n' > firewall.txt
./check-drift.sh
terraform plan
terraform apply
./check-drift.sh
cat firewall.txt
terraform destroy
```

```text
no drift
DRIFT FOUND
Plan: 1 to add, 0 to change, 0 to destroy.
allow 443
```

**What each line does**

- `case $? in`: decides with the exit code. 0 is *equal*, 2 is *different*, and everything else is an error.
- `printf ... > firewall.txt`: somebody opens port 22 by hand.
- `terraform apply`: answer number 1. The open port is gone again.

The provider `local` treats a changed file as *missing*, so the plan says *create*. A cloud provider would show `~`, an update of the changed value.

**Now you:** open port 22 again, and give answer number 2. Which file do you change, and what must the plan say?

## 9.5 Recovery

*Time: about 15 min*

| Damage | What to do |
|---|---|
| Apply stopped in the middle | Run `plan` again. Finished resources are in the state |
| `errored.tfstate` appears | Terraform could not save the state to the backend. Repair the connection, then `terraform state push errored.tfstate`. **Do not delete this file** |
| A resource exists, but is not in the state (`already exists`) | `import` block |
| The state has a resource that is gone | `plan` finds it, and creates it again. If that is wrong: `state rm`, or a `removed` block |
| State damaged or overwritten | Take the last good **version** from the bucket, check it with `terraform show`, and `state push` |
| State completely lost | Import everything again. Begin with the network. Tags such as `managed_by = terraform` help you to find the things |
| A deposed object remains | `terraform apply` deletes it |

**After each recovery:** the plan must say *No changes*, or show only what you expect. Not before.

## Common problems

*Time: about 5 min*

| You see | Reason | Fix |
|---|---|---|
| `Cannot import non-existent remote object` | Wrong ID, region or permission | Check the ID with the CLI |
| `Resource already managed by Terraform` | It is in the state already | `terraform state list` |
| The import plan wants to replace | An argument is different | Copy the value from the generated code |
| `Conflicting configuration arguments` in generated code | Generated code has more than allowed | Delete one of the two |
| `Moved object still exists` | The old block is still in the code | Delete the old block |

## Key points to remember

*Time: about 5 min*

- `import`, `moved`, `removed`: change the notebook, not the world.
- An import is ready when the plan shows 0 to add, change and destroy.
- Generated code is a draft.
- Drift: put it back, take it over, or ignore it on purpose.
- Terraform does not see what it does not manage.
- `errored.tfstate` is valuable.

## Skill check

*Time: about 10 min*

1. What are the advantages of the `import` block over the command?
2. The import plan says `1 to import, 1 to change`. Do you apply?
3. How do you rename a resource without a rebuild?
4. What is the difference between deleting a block and a `removed` block with `destroy = false`?
5. Which command shows only drift?
6. A colleague repaired an incident by hand. What do you do on the next morning?
7. A server was created by hand in the Console. Does `terraform plan` show it?
8. After a network failure you find `errored.tfstate`. What is it?
9. How do you move a resource to another project with its own state?

<details>
<summary>Answers</summary>

1. You see it in the plan and in the review, it works for many resources, and Terraform can generate the code.
2. Not yet. First find out what would change, and correct the code.
3. With a `moved` block, or with `terraform state mv`.
4. Deleting the block destroys the real thing. With the `removed` block, Terraform only forgets it.
5. `terraform plan -refresh-only`.
6. Put the change into the code, so that the next apply does not undo it. Then check that the plan is empty.
7. No. It is not in the state.
8. The state that Terraform could not save. Push it with `terraform state push errored.tfstate`.
9. A `removed` block in the old project, and an `import` block in the new one.

</details>

## References

- [Import](https://developer.hashicorp.com/terraform/language/import)
- [Import in bulk](https://developer.hashicorp.com/terraform/language/import/bulk)
- [Refactoring with moved blocks](https://developer.hashicorp.com/terraform/language/modules/develop/refactoring)
- [Remove a resource from state](https://developer.hashicorp.com/terraform/language/state/remove)
- [Resource discovery (Oracle)](https://docs.oracle.com/en-us/iaas/Content/dev/terraform/resource-discovery.htm)
