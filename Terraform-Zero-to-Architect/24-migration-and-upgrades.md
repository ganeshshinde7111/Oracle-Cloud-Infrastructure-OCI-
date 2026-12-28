# Module 24: Migration and upgrades

**Level:** Architect · **Cost:** Free, on your own computer

Previous: [Module 23: Landing zones, regions and disaster recovery](23-landing-zones-regions-disaster-recovery.md) · [Course home](README.md) · Next: [Module 25: Terraform on AWS, Azure and Google Cloud](25-aws-azure-google-cloud.md)

> **Before you start.** You need [Module 9](09-import-refactoring-drift-recovery.md) and [Module 22](22-large-estates-and-module-design.md). Lab 24B needs Docker.

## Learning objectives

After this module you can:

- Plan the way from hand-made infrastructure to code
- Choose between import, rebuild and replacement
- Upgrade Terraform, providers and modules without surprises
- Move from CloudFormation, Resource Manager or OpenTofu
- Explain the plan and the risk to managers

## Time plan

**Total time.** First round: **3 h** in 2 sessions

| Part | Time | Round | Session |
|---|---|---|---|
| Start from zero | 10 min | First | 1 |
| 24.1 Migration in seven steps | 25 min | First | 1 |
| Lab 24A: Move 12 resources with a script | 40 min | First | 1 |
| 24.2 From other tools | 15 min | First | 1 |
| 24.3 Upgrades | 20 min | First | 2 |
| Lab 24B: A major upgrade of a provider | 40 min | First | 2 |
| 24.4 The conversation with managers | 10 min | First | 2 |
| Common problems | 5 min | First | 2 |
| Key points to remember | 5 min | First | 2 |
| Skill check | 10 min | First | 2 |

The times are estimates for a first try. [How to use them](README.md#how-much-time-you-need).

## Start from zero

*Time: about 10 min*

### The problem

"We have 600 resources, made by hand in five years. From January, everything must be code." Where do you begin?

### The idea

You do not renovate a house in which people live by tearing it down. You go **room by room**, and the water keeps running.

Two different tasks have the same name:

| Task | Meaning |
|---|---|
| **Migration** | Existing things come under Terraform, or go from one tool to another |
| **Upgrade** | Terraform, a provider or a module gets a new version |

Both follow the same rule: **the plan before and after must be empty.** Never change the tool **and** the infrastructure in the same step.

## 24.1 Migration in seven steps

*Time: about 25 min*

1. **Inventory.** What exists? In OCI: `oci search resource`, cost reports, the Console. Note owner, data, and how critical it is.
2. **Decide for each group:**

| Decision | When |
|---|---|
| **Import** | It has data or must not stop |
| **Build new and switch** | It can be replaced easily, such as web servers behind a load balancer |
| **Leave it** | It will be switched off soon |
| **Delete** | Nobody knows it any more, after a check |

3. **Structure first.** Design states and modules before you import. Otherwise you get one large heap.
4. **A pilot.** Something small with low risk, but real: a bucket, a DNS zone.
5. **In waves.** From below to above: IAM and network, then platform, then applications. Small pull requests, each with an empty plan.
6. **Close the door.** After a wave: only reading rights in the Console for this part. Otherwise, new drift appears every day.
7. **Improve afterwards.** Better names, modules, new settings: only when everything is imported.

```mermaid
flowchart LR
  A["Inventory"] --> B["Decide:<br/>import, new,<br/>leave, delete"] --> C["Structure"] --> D["Pilot"] --> E["Waves with<br/>empty plans"] --> F["Close the<br/>Console"] --> G["Improve"]
  F -.->|next wave| E
```

**How to read it**

1. The dotted arrow is the longest part. It goes round for each group.
2. Improving comes last. Who improves during the import never knows if a difference is a mistake or a wish.

**A rough calculation for your manager:** if a trained person imports 10 to 20 resources a day with clean code and review, 600 resources are 30 to 60 days of work. This is an assumption for planning. Measure your own speed in the pilot, and correct the plan.

## Lab 24A: Move 12 resources with a script

> **Time:** about 40 min
>
> **What we do:** You import twelve existing Docker volumes in one go.
>
> **Why:** By hand, you make mistakes after the fifth resource.
>
> **How:** A script writes a map from the inventory, and `import` with `for_each` does the rest.
>
> **You are done when:** The plan says `12 to import, 0 to add, 0 to change, 0 to destroy`.

```bash
mkdir -p ~/tf-course/lab-24a && cd ~/tf-course/lab-24a
for team in blue green red; do for env in dev test int prod; do
  docker volume create --label team=$team "tf-course-$team-$env" > /dev/null
done; done
docker volume ls --filter name=tf-course- --format '{{.Name}}' | wc -l
```

This is the "old world": twelve volumes that somebody made by hand. Now the inventory as JSON:

```bash
docker volume ls --filter name=tf-course- --format '{{.Name}}' \
  | xargs docker volume inspect \
  | jq 'map({key: (.Name | ltrimstr("tf-course-")), value: {name: .Name, team: .Labels.team}}) | from_entries' > inventory.json
jq 'length, ."blue-dev"' inventory.json
```

```text
12
  "name": "tf-course-blue-dev",
  "team": "blue"
```

- `xargs docker volume inspect`: gets the details of all volumes.
- `jq 'map({key, value}) | from_entries'`: makes a map with a short key for each one. In OCI, you do the same with the output of `oci search resource`.

```hcl
# main.tf
terraform {
  required_version = ">= 1.12"
  required_providers {
    docker = {
      source  = "kreuzwerker/docker"
      version = "~> 4.0"
    }
  }
}

locals {
  volumes = jsondecode(file("${path.module}/inventory.json"))
}

import {
  for_each = local.volumes
  to       = docker_volume.this[each.key]
  id       = each.value.name
}

resource "docker_volume" "this" {
  for_each = local.volumes
  name     = each.value.name

  labels {
    label = "team"
    value = each.value.team
  }
}
```

```bash
terraform init
terraform plan
terraform apply
terraform plan
terraform state list | wc -l
terraform destroy
```

```text
Plan: 12 to import, 0 to add, 0 to change, 0 to destroy.
Apply complete! Resources: 12 imported, 0 added, 0 changed, 0 destroyed.
No changes. Your infrastructure matches the configuration.
```

The inventory is now the data of the project. A new volume is a new line in the JSON file.

## 24.2 From other tools

*Time: about 15 min*

| From | Way |
|---|---|
| **By hand** | `import`, generated code, `terraform query` if the provider supports it |
| **OCI Resource Manager** | Download the configuration and the state of the stack: `oci resource-manager stack get-stack-tf-config` and `get-stack-tf-state`. Then `terraform init` with your backend and `terraform state push`. After that, no more jobs in the stack. **Do not** run a destroy job. Delete the stack only |
| **To Resource Manager** | An import job takes your state file. The code must work with 1.5.x |
| **CloudFormation** | Set `DeletionPolicy: Retain` for the resources, import them into Terraform, then delete the stack. So the resources stay |
| **Azure** | The tool *Azure Export for Terraform* (`aztfexport`) writes code and state |
| **Google Cloud** | `gcloud beta resource-config bulk-export --resource-format=terraform` |
| **CDK for Terraform** | HashiCorp ended this project in December 2025. `cdktf synth --hcl` writes normal HCL files, and the state stays valid |
| **OpenTofu** | [Module 20](20-hcp-terraform-and-opentofu.md#206-change-from-one-to-the-other) |

**One owner at a time.** The most dangerous moment is when two tools manage the same thing. Stop the old one before the new one makes its first change.

## 24.3 Upgrades

*Time: about 20 min*

**Three things have versions, and you upgrade them one after the other:**

| What | How | Risk |
|---|---|---|
| **Terraform itself** | Install a new version, `init`, `plan` | Low inside 1.x. HashiCorp promises that 1.x reads the code of older 1.x versions. The state goes only forward |
| **Provider, minor** | `terraform init -upgrade` | Low. New arguments, sometimes new default values |
| **Provider, major** | Read the upgrade guide, change the code | **High.** Arguments disappear, resources are divided |
| **Module** | Change `version` or `ref`, `init` | Depends on the module |

**The steps**

1. The plan is empty **before** you begin. Otherwise, you cannot see what the upgrade does.
2. Read the changelog and the upgrade guide of **each** version between old and new.
3. Major versions one by one: from 8 to 9, apply, then from 9 to 10.
4. In dev first. Wait some days. Then test, then prod.
5. Compare the plan. An empty plan is the goal. For each difference, find the line in the changelog.
6. Commit the new lock file together with the code.

> **The one-way street:** when a newer Terraform has written the state, an older version refuses to read it. So all people and the pipeline change **together**. `required_version` helps: everybody with an old version gets a clear message.

**Old code: from 0.11 or 0.12 to today.** Go step by step: 0.11, 0.12 (`terraform 0.12upgrade`), 0.13 (`0.13upgrade`, new provider addresses), 0.14, 1.0, and then directly to the newest 1.x. Do not jump over 0.12 and 0.13, because only they contain the upgrade commands.

**Small and often.** Four small upgrades in a year are easier than one large one after four years. Tools such as **Renovate** or **Dependabot** open a pull request for each new version, and your pipeline shows the plan. After the events of December 2026, one more rule is useful: let a new version rest for some days before you take it, unless it repairs a security hole.

## Lab 24B: A major upgrade of a provider

> **Time:** about 40 min
>
> **What we do:** You upgrade the Docker provider from version 3 to version 4, with all steps above.
>
> **Why:** The first major upgrade is the most frightening one. Here it is free.
>
> **How:** With the lock file, a plan before, and a plan after.
>
> **You are done when:** The plan with version 4 is empty, and you saw how to go back.

```bash
mkdir -p ~/tf-course/lab-24b && cd ~/tf-course/lab-24b
git init -q
printf '.terraform/\n*.tfstate*\n' > .gitignore
```

```hcl
# main.tf
terraform {
  required_providers {
    docker = {
      source  = "kreuzwerker/docker"
      version = "~> 3.0"
    }
  }
}

resource "docker_network" "app" {
  name = "tf-course-24b"
}

resource "docker_volume" "data" {
  name = "tf-course-24b"
}
```

```bash
terraform init
terraform apply
terraform plan -detailed-exitcode > /dev/null; echo "before: $?"
git add . && git commit -q -m "Works with provider 3"
cp terraform.tfstate before-upgrade.tfstate
sed -i.bak 's/~> 3.0/~> 4.0/' main.tf && rm main.tf.bak
terraform init -upgrade
git diff .terraform.lock.hcl | grep version
terraform plan -detailed-exitcode > /dev/null; echo "after: $?"
terraform apply
git commit -q -am "Provider 4"
terraform destroy
rm before-upgrade.tfstate
```

```text
before: 0
+  version     = "4.
after: 0
```

- `before: 0`: the plan is empty. Only now may you start.
- `git diff`: the lock file shows the old and the new version.
- `after: 0`: still empty. If it were 2, you would read the plan line by line.
- **The way back:** `git revert`, `terraform init`, and the state from the backup, if the new provider changed its format. This is why we made a copy.

## 24.4 The conversation with managers

*Time: about 10 min*

They do not ask "how", but "why, how long, how dangerous". Prepare one page:

| Question | Example of an answer |
|---|---|
| Why? | "Last year we had three incidents after manual changes. A new environment takes two weeks." |
| What do we get? | "One day instead of two weeks. A history for the audit." |
| How long? | "Pilot three weeks. After it, a plan with real numbers." |
| Risk? | "We change nothing in the systems during the import. Each step has an empty plan and a backup." |
| Cost? | "Two people at 50% for four months. No new licence." |
| How do we measure it? | "Share of resources in code, number of manual changes, time for a new environment." |

## Common problems

*Time: about 5 min*

| Sign | Reason | Way out |
|---|---|---|
| The import never ends | New things are made by hand at the same time | Close the Console for finished parts |
| `Resource instance managed by newer provider version` | Somebody used a newer provider | Same lock file for all |
| The plan after the upgrade is full of changes | New defaults in the provider | Write the old value into the code, or accept the change on purpose |
| Two tools change the same thing | No clear cut | One owner at a time, with a date |

## Key points to remember

*Time: about 5 min*

- Do not change the tool and the infrastructure in one step.
- Structure first, then import in waves.
- An empty plan before, an empty plan after.
- Terraform 1.x: low risk. Major versions of providers: read the guide.
- The state does not go back.
- Small upgrades, often.

## Skill check

*Time: about 10 min*

1. Which four decisions are possible for an existing resource?
2. Why do you not improve things during the import?
3. The plan has five changes before the upgrade. Do you begin?
4. Why must the whole team upgrade Terraform at the same time?
5. In which order do you go from provider 8 to 10?
6. How do you take resources from CloudFormation without deleting them?
7. What do you say to a manager who asks about the risk?

<details>
<summary>Answers</summary>

1. Import, build new and switch, leave, delete.
2. You could not tell if a difference in the plan is a mistake or your improvement.
3. No. First make the plan empty. Otherwise you cannot see the effect of the upgrade.
4. The state is written by the newest version, and older versions refuse to read it.
5. From 8 to 9, apply and check, then from 9 to 10.
6. `DeletionPolicy: Retain`, import into Terraform, and then delete the stack.
7. No change in the systems during the import, a backup and an empty plan at each step, and a pilot with low risk.

</details>

## References

- [Upgrade guides](https://developer.hashicorp.com/terraform/language/upgrade-guides)
- [Terraform 1.x compatibility promises](https://developer.hashicorp.com/terraform/language/v1-compatibility-promises)
- [Import resources](https://developer.hashicorp.com/terraform/language/import)
- [OCI provider: changelog and releases](https://github.com/oracle/terraform-provider-oci/releases)
