# Module 21: Troubleshooting and break/fix labs

**Level:** All levels · **Cost:** Free, on your own computer

Previous: [Module 20: HCP Terraform and OpenTofu](20-hcp-terraform-and-opentofu.md) · [Course home](README.md) · Next: [Module 22: Large estates and module design](22-large-estates-and-module-design.md)

> **Before you start.** You need modules 1 to 11. Each lab takes a broken configuration. **Try it yourself first.** The solution is hidden.

## Learning objectives

After this module you can:

- Find the cause of an error with a fixed method
- Read error messages from top to bottom
- Use `TF_LOG` and know what it shows
- Repair 12 typical faults

## Time plan

**Total time.** First round: **3 h 10 min** in 3 sessions · Second round: **10 min**

| Part | Time | Round | Session |
|---|---|---|---|
| Start from zero | 10 min | First | 1 |
| 21.1 How to read an error | 10 min | First | 1 |
| 21.2 Logs | 10 min | First | 1 |
| Lab 21A: Five faults in the code | 40 min | First | 1 |
| Lab 21B: Unknown keys and a cycle | 30 min | First | 2 |
| Lab 21C: The plan that never becomes empty | 25 min | First | 2 |
| Lab 21D: The broken state | 30 min | First | 2 |
| 21.3 The large table of faults | 15 min | First | 3 |
| 21.4 Slow Terraform | 10 min | Second | – |
| Common problems | 5 min | First | 3 |
| Key points to remember | 5 min | First | 3 |
| Skill check | 10 min | First | 3 |

The times are estimates for a first try. [How to use them](README.md#how-much-time-you-need).

## Start from zero

*Time: about 10 min*

### The problem

A red text of 30 lines appears. Beginners change something and hope. Then they have two faults.

### The idea

Work like a **doctor**: first ask, then examine, then treat **one** thing, and look again.

**The method in six steps**

1. **Read** the first line after `Error:`, and the file with the line number.
2. **In which phase?** init, validate, plan or apply. Each phase has its own causes.
3. **What changed?** `git diff`, a new version, another person.
4. **Make it small.** `terraform console`, `state show`, one resource.
5. **Change one thing.** Then test again.
6. **Write it down.** Cause and repair, for the next time.

```mermaid
flowchart TD
  E["Error"] --> P{"Which phase?"}
  P -->|init| I["Network, versions,<br/>backend, module source"]
  P -->|validate| V["Syntax, names,<br/>types"]
  P -->|plan| L["Login, variables,<br/>unknown keys, state lock"]
  P -->|apply| A["Permissions, limits,<br/>conflicts in the cloud"]
  P -->|"no error, but<br/>a strange plan"| S["State, drift,<br/>workspace, version"]
```

**How to read it**

1. The phase tells you where to look.
2. A strange plan without an error is the most dangerous case. Do not apply.

## 21.1 How to read an error

*Time: about 10 min*

```text
Error: Unsupported attribute

  on main.tf line 14, in output "name":
  14:   value = local_file.app.name

This object has no argument, nested block, or exported attribute named "name".
```

| Part | Question |
|---|---|
| Line 1 | **What** is wrong? |
| `on main.tf line 14` | **Where?** |
| The code line | Which expression? The part with the problem is underlined |
| The last paragraph | **Why?** Often with a proposal: `Did you mean "content"?` |

If there are several errors, repair the **first** one. The others are often only its consequences. Errors of a cloud contain a status (400 wrong value, 401 login, 404 not found or not allowed, 409 conflict, 429 too many calls, 500 fault of the provider) and a request ID for the support.

## 21.2 Logs

*Time: about 10 min*

```bash
# fragment
TF_LOG=DEBUG TF_LOG_PATH=tf.log terraform plan
TF_LOG_PROVIDER=TRACE terraform apply
```

| Setting | Meaning |
|---|---|
| `TF_LOG` | `TRACE` (everything), `DEBUG`, `INFO`, `WARN`, `ERROR`. Or `JSON` |
| `TF_LOG_CORE`, `TF_LOG_PROVIDER` | Only Terraform itself, or only the providers |
| `TF_LOG_PATH` | Writes into a file. It works only together with `TF_LOG` |

For the OCI provider, `OCI_GO_SDK_DEBUG=v` also shows the calls to the API.

**Logs can contain secrets.** Look through them before you give them to somebody, and delete them afterwards. Switch the logs off with `unset TF_LOG`.

If Terraform itself crashes (*panic*), there is a file or text with a stack. Report it to the project, together with the smallest example that shows the fault.

## Lab 21A: Five faults in the code

> **Time:** about 40 min
>
> **What we do:** A colleague gives you a file with five faults. Repair it with the error messages only.
>
> **Why:** You practise reading, not guessing.
>
> **How:** `init`, `validate`, repair one, again.
>
> **You are done when:** `terraform apply` creates two files.

```bash
mkdir -p ~/tf-course/lab-21a && cd ~/tf-course/lab-21a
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

variable "servers" {
  type    = map(number)
  default = { web = 2, db = "eight" }
}

resource "local_file" "server" {
  for_each = var.servers
  filename = "${path.module}/${each.name}.txt"
  contents = "CPUs: ${each.value}\n"
}

output "files" {
  value = local_file.server.filename
}

output "first" {
  value = var.server["web"]
}
```

```bash
terraform init
```

```text
Error: Terraform encountered problems during initialisation
Error: Invalid default value for variable
```

`init` reads the code too. So this first fault stops you already there. Repair it, run `init` again, and then find the others with `terraform validate`.

<details>
<summary>Solution</summary>

1. `db = "eight"`: the type is `map(number)`. Write `8`. This fault stops `init`, so you see it alone.
2. `each.name` does not exist. The key is `each.key`.
3. `contents` is not an argument. It is called `content`. Terraform proposes it.
4. `local_file.server.filename`: the resource has `for_each`, so it is a map. Write `[for f in local_file.server : f.filename]`.
5. `var.server`: the variable is called `servers`.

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

variable "servers" {
  type    = map(number)
  default = { web = 2, db = 8 }
}

resource "local_file" "server" {
  for_each = var.servers
  filename = "${path.module}/${each.key}.txt"
  content  = "CPUs: ${each.value}\n"
}

output "files" {
  value = [for f in local_file.server : f.filename]
}

output "first" {
  value = var.servers["web"]
}
```

```bash
terraform init
terraform validate
terraform apply
terraform destroy
```

```text
Success! The configuration is valid.
Apply complete! Resources: 2 added, 0 changed, 0 destroyed.
```

</details>

## Lab 21B: Unknown keys and a cycle

> **Time:** about 30 min
>
> **What we do:** Two classic faults of the dependency graph.
>
> **Why:** The messages are long, and the reason is always the same.
>
> **How:** Repair each file until the plan works.
>
> **You are done when:** You can explain both messages in your own words.

```bash
mkdir -p ~/tf-course/lab-21b && cd ~/tf-course/lab-21b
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

resource "random_pet" "name" {
  count = 2
}

resource "terraform_data" "server" {
  for_each = toset(random_pet.name[*].id)
  input    = each.key
}
```

```hcl
# cycle.tf
resource "terraform_data" "a" {
  input = terraform_data.b.id
}

resource "terraform_data" "b" {
  input = terraform_data.a.id
}
```

```bash
terraform init
terraform validate
mv cycle.tf cycle.txt
terraform plan
```

```text
Error: Cycle:
terraform_data.a
terraform_data.b
Error: Invalid for_each argument
```

<details>
<summary>Solution</summary>

**The cycle:** `a` needs the ID of `b`, and `b` needs the ID of `a`. Neither can be first. Remove one reference. In a cloud this happens often with two security groups that mention each other. There, take the rules out of the groups into resources of their own.

**The unknown keys:** `for_each` needs its keys during the plan, but the names are made during apply. Use keys that **you** know, and the unknown values only as values:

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

locals {
  servers = toset(["one", "two"])
}

resource "random_pet" "name" {
  for_each = local.servers
}

resource "terraform_data" "server" {
  for_each = local.servers
  input    = random_pet.name[each.key].id
}
```

```bash
terraform plan
rm cycle.txt
```

```text
Plan: 4 to add, 0 to change, 0 to destroy.
```

</details>

## Lab 21C: The plan that never becomes empty

> **Time:** about 25 min
>
> **What we do:** Each run shows a change, although nobody changed anything.
>
> **Why:** It hides real changes, and people stop reading plans.
>
> **How:** Find the two reasons.
>
> **You are done when:** The second `plan` says *No changes*.

```bash
mkdir -p ~/tf-course/lab-21c && cd ~/tf-course/lab-21c
```

```hcl
# main.tf
resource "terraform_data" "release" {
  input = {
    created = timestamp()
    owner   = "team"
  }
}

resource "terraform_data" "job" {
  triggers_replace = uuid()
}
```

```bash
terraform init
terraform apply
terraform plan
```

```text
Plan: 1 to add, 1 to change, 1 to destroy.
```

<details>
<summary>Solution</summary>

`timestamp()` and `uuid()` give a new value at every run. So there is always a difference. Store the value once, in a resource:

```hcl
# main.tf
terraform {
  required_providers {
    time = {
      source  = "hashicorp/time"
      version = "~> 0.12"
    }
    random = {
      source  = "hashicorp/random"
      version = "~> 3.6"
    }
  }
}

resource "time_static" "created" {}

resource "random_uuid" "job" {}

resource "terraform_data" "release" {
  input = {
    created = time_static.created.rfc3339
    owner   = "team"
  }
}

resource "terraform_data" "job" {
  triggers_replace = random_uuid.job.result
}
```

```bash
terraform init
terraform apply
terraform plan
terraform destroy
```

```text
No changes. Your infrastructure matches the configuration.
```

**Other reasons for the same picture:** the API changes your text (large and small letters, order of a list, JSON with other spaces), a default value is filled in by the cloud, or a second tool changes the resource. Then write the value exactly as the API returns it, use `jsonencode`, or `ignore_changes` with a reason.

</details>

## Lab 21D: The broken state

> **Time:** about 30 min
>
> **What we do:** Somebody deleted an entry from the state. Now `apply` fails.
>
> **Why:** It is the typical fault after a crash or a wrong command.
>
> **How:** With Docker, because it refuses a second container with the same name.
>
> **You are done when:** The plan is empty, and the container was never stopped.

```bash
mkdir -p ~/tf-course/lab-21d && cd ~/tf-course/lab-21d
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

resource "docker_network" "app" {
  name = "tf-course-21d"
}

resource "docker_volume" "data" {
  name = "tf-course-21d"
}
```

```bash
terraform init
terraform apply
terraform state rm docker_network.app
terraform apply
```

```text
Error: Unable to create network
network with name tf-course-21d already exists
```

<details>
<summary>Solution</summary>

The network exists, but the state does not know it. Bring it back with an import:

```bash
cat > import.tf <<EOF
import {
  to = docker_network.app
  id = "$(docker network inspect tf-course-21d --format '{{.Id}}')"
}
EOF
terraform plan
terraform apply
rm import.tf
terraform plan
terraform destroy
```

```text
Plan: 1 to import, 0 to add, 0 to change, 0 to destroy.
No changes. Your infrastructure matches the configuration.
```

The wrong answer would be: delete the network by hand and create it again. In a cloud, that is an interruption for everybody who uses it.

</details>

## 21.3 The large table of faults

*Time: about 15 min*

| Message or sign | Phase | Usual reason | First step |
|---|---|---|---|
| `Failed to query available provider packages` | init | Network, proxy, wrong source, version rule | `terraform providers`, look at `source` |
| `Inconsistent dependency lock file` | plan | Lock file and code do not fit | `terraform init` |
| `Backend configuration changed` | init | The backend block is different | `-migrate-state` or `-reconfigure` |
| `Reference to undeclared resource` | validate | Spelling, or `data.` is missing | Compare the names |
| `Missing required argument` | validate | See the provider page | Add it |
| `Error acquiring the state lock` | plan | Another run | Ask, then `force-unlock` |
| `Invalid for_each argument` | plan | Unknown keys | Own names as keys |
| `Provider produced inconsistent final plan` or `result after apply` | apply | A fault in the provider | Run again, update the provider, report it |
| `Error: Cycle` | plan | Two things need each other | `terraform graph`, cut one arrow |
| `409` or `already exists` | apply | It exists outside the state | `import` |
| `404-NotAuthorizedOrNotFound` | apply | Right or ID | Try the same call with the OCI CLI |
| `429 TooManyRequests` | apply | Too many calls | `-parallelism=5` |
| `timeout while waiting for state` | apply | It takes longer, or it hangs | Look into the Console, then `timeouts` |
| `context deadline exceeded` | any | Network | Proxy, VPN, DNS |
| The plan wants to create everything | plan | Wrong folder, workspace, backend or a lost state | **Stop.** `terraform state list` |
| The plan wants to replace something that you did not touch | plan | New provider version, new image, renamed resource | Find `# forces replacement` |

## 21.4 Slow Terraform

*Time: about 10 min*

| Reason | Help |
|---|---|
| Too many resources in one state | Split it. More than some hundred become slow |
| A data source in each module asks the same question | Ask once in the root, and pass the value |
| `depends_on` on modules | Remove it if a reference is enough |
| Slow API | `-parallelism=20`, if the API accepts it |
| Only one small change in a huge state | `-minimal-refresh` (from 1.17) while you develop. For production make a complete plan |
| Provider download at each run | A plug-in cache |

## Common problems

*Time: about 5 min*

| Reaction under stress | Better |
|---|---|
| `-target` until it works | Find the reason. Afterwards a complete plan |
| `force-unlock` without asking | Ask first |
| Delete the state and "start new" | Keep it. Make a copy first |
| `-auto-approve` because it is urgent | Especially now, read the plan |

## Key points to remember

*Time: about 5 min*

- Phase first, then the reason.
- Repair the first error only.
- A strange plan without an error: stop.
- `already exists` means import, not delete.
- `timestamp()` and `uuid()` make endless changes.
- Logs can contain secrets.

## Skill check

*Time: about 10 min*

1. Which information is in the second part of an error message?
2. `validate` is fine, `apply` says `409`. In which direction do you look?
3. How do you write a debug log to a file?
4. Every plan shows a change of a tag with the time. What do you do?
5. The plan wants to create 60 resources that already exist. Name three possible reasons.
6. What is a cycle, and how do you break it?
7. Why do you look for the first error only?

<details>
<summary>Answers</summary>

1. The file and the line.
2. Something with this name or address exists already outside the state.
3. `TF_LOG=DEBUG TF_LOG_PATH=tf.log terraform plan`
4. Replace `timestamp()` with `time_static`, or ignore this tag.
5. Wrong folder, wrong workspace, wrong or new backend, lost state.
6. Two resources need each other. Take one of the settings into its own resource.
7. Others are often consequences and disappear with it.

</details>

## References

- [Debugging Terraform](https://developer.hashicorp.com/terraform/internals/debugging)
- [Troubleshoot Terraform (tutorial)](https://developer.hashicorp.com/terraform/tutorials/configuration-language/troubleshooting-workflow)
- [OCI API errors](https://docs.oracle.com/en-us/iaas/Content/API/References/apierrors.htm)
