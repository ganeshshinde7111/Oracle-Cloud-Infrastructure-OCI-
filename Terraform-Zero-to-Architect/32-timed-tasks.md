# Module 32: Timed hands-on tasks

**Level:** Beginner to advanced · **Cost:** Free, on your own computer

Previous: [Module 31: Design interviews](31-design-interviews.md) · [Course home](README.md) · Next: [Module 33: Career kit and mock interviews](33-career-kit-and-mock-interviews.md)

> **Before you start.** You need the modules of each task. Tasks 11 and 15 need Docker. Many companies give such a task in the interview, for 20 to 60 minutes.

## Learning objectives

After this module you can:

- Solve small tasks against the clock
- Check your own result
- Find the documentation quickly

## Time plan

**Total time.** First round: **5 h 55 min** in 5 sessions

| Part | Time | Round | Session |
|---|---|---|---|
| The rules | 10 min | First | 1 |
| Level 1: Beginner | 1 h | First | 1 |
| Level 2: Intermediate | 1 h 30 min | First | 2 |
| Level 3: Advanced | 1 h 40 min | First | 3 |
| Level 4: The take-home task | 1 h 30 min | First | 4 |
| Key points to remember | 5 min | First | 5 |

The times are estimates for a first try. [How to use them](README.md#how-much-time-you-need).

## The rules

*Time: about 10 min*

1. Read the task, start a clock, and solve it. The provider documentation is allowed, solutions from the internet are not.
2. Each task has its own folder: `mkdir -p ~/tf-course/task-1 && cd ~/tf-course/task-1`.
3. Check your result with the line **Check**.
4. Only then open the solution. There is often more than one good way.
5. Clean up with `terraform destroy`.

| Your time | Meaning |
|---|---|
| Below the goal | Ready for an interview |
| Up to double | Normal. Repeat it after three days |
| Longer | Go back to the module |

## Level 1: Beginner

*Time: about 1 h*

### Task 1: Three files (5 minutes)

Create the files `red.txt`, `green.txt` and `blue.txt` with `for_each`. The content is the name of the colour in large letters.

**Check:** `cat red.txt` prints `RED`, and `terraform state list` has three lines.

<details>
<summary>Solution</summary>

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

resource "local_file" "colour" {
  for_each = toset(["red", "green", "blue"])
  filename = "${path.module}/${each.key}.txt"
  content  = "${upper(each.key)}\n"
}
```

```bash
terraform init && terraform apply
cat red.txt
terraform state list | wc -l
```

```text
RED
3
```

</details>

### Task 2: A safe variable (6 minutes)

Write a variable `size` that accepts only `small`, `medium` or `large`, with the default `small`. An output `cpus` gives 1, 2 or 4.

**Check:** `terraform plan -var=size=huge` is refused with your message.

<details>
<summary>Solution</summary>

```hcl
# main.tf
variable "size" {
  description = "Size of the server"
  type        = string
  default     = "small"
  validation {
    condition     = contains(["small", "medium", "large"], var.size)
    error_message = "Use small, medium or large."
  }
}

output "cpus" {
  value = { small = 1, medium = 2, large = 4 }[var.size]
}
```

```bash
terraform init
terraform apply -var=size=medium
terraform plan -var=size=huge
```

```text
cpus = 2
Use small, medium or large.
```

A map with an index is shorter and clearer than nested `? :`.

</details>

### Task 3: Random name with a prefix (6 minutes)

The output `name` is `web-` and two random words. The name must stay the same at the next apply. With `-var=generation=2`, it must be a new one.

**Check:** two applies give the same name. With generation 2 it changes.

<details>
<summary>Solution</summary>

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

variable "generation" {
  type    = number
  default = 1
}

resource "random_pet" "name" {
  prefix  = "web"
  length  = 2
  keepers = { generation = var.generation }
}

output "name" {
  value = random_pet.name.id
}
```

```bash
terraform init
terraform apply
terraform apply
terraform apply -var=generation=2
```

```text
No changes. Your infrastructure matches the configuration.
random_pet.name must be replaced
```

</details>

### Task 4: Optional resource (7 minutes)

A variable `debug` (true or false, default false). Only with `true` there is a file `debug.log`. The output `log` gives the path, or `null`.

**Check:** without `debug`, `terraform output -json log` prints `null`, and there is no error.

<details>
<summary>Solution</summary>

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

variable "debug" {
  type    = bool
  default = false
}

resource "local_file" "debug" {
  count    = var.debug ? 1 : 0
  filename = "${path.module}/debug.log"
  content  = "on\n"
}

output "log" {
  value = one(local_file.debug[*].filename)
}
```

```bash
terraform init
terraform apply -var=debug=true
terraform apply
```

```text
log = "./debug.log"
0 added, 0 changed, 1 destroyed.
```

</details>

## Level 2: Intermediate

*Time: about 1 h 30 min*

### Task 5: Subnets from one network (8 minutes)

From `10.20.0.0/16`, make subnets of the size `/24` for `web` (number 1), `app` (number 2) and `db` (number 10). The output is a map from the name to the network.

**Check:** `db` is `10.20.10.0/24`.

<details>
<summary>Solution</summary>

```hcl
# main.tf
variable "network" {
  type    = string
  default = "10.20.0.0/16"
}

locals {
  numbers = { web = 1, app = 2, db = 10 }
}

output "subnets" {
  value = { for name, n in local.numbers : name => cidrsubnet(var.network, 8, n) }
}
```

```bash
terraform init
terraform apply
```

```text
"db"  = "10.20.10.0/24"
"web" = "10.20.1.0/24"
```

</details>

### Task 6: Users and groups (12 minutes)

Given: `{ anna = ["dev", "ops"], ben = ["dev"] }`. Create one `terraform_data` for each pair of user and group, with the key `anna-dev` and so on. The output `by_group` shows the users of each group.

**Check:** three resources. `by_group.dev` is `["anna", "ben"]`.

<details>
<summary>Solution</summary>

```hcl
# main.tf
locals {
  users = { anna = ["dev", "ops"], ben = ["dev"] }

  pairs = flatten([
    for user, groups in local.users : [
      for group in groups : { user = user, group = group }
    ]
  ])
}

resource "terraform_data" "member" {
  for_each = { for p in local.pairs : "${p.user}-${p.group}" => p }
  input    = each.value
}

output "by_group" {
  value = { for p in local.pairs : p.group => p.user... }
}
```

```bash
terraform init
terraform apply
terraform state list
```

```text
terraform_data.member["anna-ops"]
"dev" = [
"anna",
"ben",
```

</details>

### Task 7: Rename without damage (10 minutes)

Start with this code and apply it:

```hcl
# main.tf
resource "terraform_data" "server" {
  count = 2
  input = "server ${count.index}"
}
```

Now change it to `for_each` with the names `web` and `db`. `server[0]` becomes `web`. The IDs must stay.

**Check:** the plan has `0 to add` and `0 to destroy`.

<details>
<summary>Solution</summary>

```bash
terraform init && terraform apply
```

```hcl
# main.tf
resource "terraform_data" "server" {
  for_each = { web = "server 0", db = "server 1" }
  input    = each.value
}

moved {
  from = terraform_data.server[0]
  to   = terraform_data.server["web"]
}

moved {
  from = terraform_data.server[1]
  to   = terraform_data.server["db"]
}
```

```bash
terraform plan
terraform apply
```

```text
terraform_data.server[0] has moved to terraform_data.server["web"]
Plan: 0 to add, 0 to change, 0 to destroy.
```

</details>

### Task 8: A module with a test (15 minutes)

Write a module `modules/label` with the inputs `project` and `environment`, and the output `id` in the form `project-environment`, always in small letters. Write a test that proves the small letters.

**Check:** `terraform test` says `1 passed`.

<details>
<summary>Solution</summary>

```hcl
# modules/label/main.tf
variable "project" {
  type = string
}

variable "environment" {
  type = string
}

output "id" {
  value = lower("${var.project}-${var.environment}")
}
```

```hcl
# main.tf
module "label" {
  source      = "./modules/label"
  project     = "Shop"
  environment = "PROD"
}

output "id" {
  value = module.label.id
}
```

```hcl
# tests/label.tftest.hcl
run "small_letters" {
  command = plan
  assert {
    condition     = output.id == "shop-prod"
    error_message = "Got ${output.id}"
  }
}
```

```bash
terraform init
terraform test
```

```text
Success! 1 passed, 0 failed.
```

</details>

### Task 9: Read JSON, write a report (12 minutes)

Create `servers.json` with `[{"name":"web","cpus":2},{"name":"db","cpus":8},{"name":"old","cpus":0}]`. Write a file `report.txt` with one line for each server with more than 0 CPUs, sorted by name, and a last line with the sum.

**Check:** the file has three lines, and the last one is `total 10`.

<details>
<summary>Solution</summary>

```bash
echo '[{"name":"web","cpus":2},{"name":"db","cpus":8},{"name":"old","cpus":0}]' > servers.json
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

locals {
  all    = jsondecode(file("${path.module}/servers.json"))
  active = { for s in local.all : s.name => s.cpus if s.cpus > 0 }
}

resource "local_file" "report" {
  filename = "${path.module}/report.txt"
  content = join("\n", concat(
    [for name, cpus in local.active : "${name} ${cpus}"],
    ["total ${sum(values(local.active))}", ""],
  ))
}
```

```bash
terraform init && terraform apply
cat report.txt
```

```text
db 8
web 2
total 10
```

A map is always sorted by its keys, so no `sort()` is needed.

</details>

## Level 3: Advanced

*Time: about 1 h 40 min*

### Task 10: Two environments (20 minutes)

One module, two folders `envs/dev` and `envs/prod`, own state files, one server in dev and three in prod. A server is a `terraform_data`.

**Check:** after `destroy` in dev, prod still has three.

<details>
<summary>Solution</summary>

```hcl
# modules/app/main.tf
variable "environment" {
  type = string
}

variable "servers" {
  type = number
}

resource "terraform_data" "server" {
  count = var.servers
  input = "${var.environment}-${count.index + 1}"
}

output "names" {
  value = terraform_data.server[*].output
}
```

```hcl
# envs/dev/main.tf
module "app" {
  source      = "../../modules/app"
  environment = "dev"
  servers     = 1
}
```

```hcl
# envs/prod/main.tf
module "app" {
  source      = "../../modules/app"
  environment = "prod"
  servers     = 3
}

output "names" {
  value = module.app.names
}
```

```bash
for e in dev prod; do terraform -chdir=envs/$e init && terraform -chdir=envs/$e apply -auto-approve; done
terraform -chdir=envs/dev destroy -auto-approve
terraform -chdir=envs/prod state list | wc -l
terraform -chdir=envs/prod destroy -auto-approve
```

```text
"prod-3",
3
```

</details>

### Task 11: Import (15 minutes)

Run `docker volume create task-11`. Bring the volume under Terraform with generated code, and clean the code.

**Check:** the plan before the apply says `1 to import, 0 to add, 0 to change, 0 to destroy`, and the plan after it is empty.

<details>
<summary>Solution</summary>

```bash
docker volume create task-11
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
  id = "task-11"
}
```

```bash
terraform init
terraform plan -generate-config-out=generated.tf
rm generated.tf
cat > volume.tf <<'EOF'
resource "docker_volume" "data" {
  name = "task-11"
}
EOF
terraform plan
terraform apply
terraform plan
terraform destroy
```

```text
Plan: 1 to import, 0 to add, 0 to change, 0 to destroy.
No changes. Your infrastructure matches the configuration.
```

</details>

### Task 12: Policy in the pipeline (20 minutes)

Write a script `gate.sh` that makes a plan and ends with the code 1 if anything is destroyed or replaced. Otherwise it prints `ok`.

**Check:** a new resource gives `ok`. Removing one gives code 1.

<details>
<summary>Solution</summary>

```hcl
# main.tf
variable "names" {
  type    = set(string)
  default = ["a", "b"]
}

resource "terraform_data" "x" {
  for_each = var.names
}
```

```bash
cat > gate.sh <<'EOF'
#!/bin/bash
set -euo pipefail
terraform plan -input=false -out=gate.tfplan "$@" > /dev/null
bad=$(terraform show -json gate.tfplan | jq -r '.resource_changes[] | select(.change.actions | index("delete")) | .address')
rm gate.tfplan
[ -z "$bad" ] && { echo ok; exit 0; }
echo "destroys: $bad"; exit 1
EOF
chmod +x gate.sh
terraform init
./gate.sh
terraform apply
./gate.sh -var='names=["a"]' || echo "code $?"
terraform destroy
```

```text
ok
destroys: terraform_data.x["b"]
code 1
```

`index("delete")` finds a deletion and also a replacement, because a replacement has both actions.

</details>

### Task 13: Fix the slow start (10 minutes)

Resource B must wait 5 seconds after A, because A needs time to become ready. A gives no signal. Do it without a provisioner.

**Check:** in the output of `apply`, B begins at least 5 seconds after A is complete.

<details>
<summary>Solution</summary>

```hcl
# main.tf
terraform {
  required_providers {
    time = {
      source  = "hashicorp/time"
      version = "~> 0.12"
    }
  }
}

resource "terraform_data" "a" {}

resource "time_sleep" "a_is_ready" {
  create_duration = "5s"
  triggers        = { a = terraform_data.a.id }
}

resource "terraform_data" "b" {
  input = time_sleep.a_is_ready.triggers["a"]
}
```

```bash
terraform init && terraform apply
terraform destroy
```

```text
time_sleep.a_is_ready: Creation complete after 5s
terraform_data.b: Creating...
```

A fixed time is a crutch. If the system has a way to ask "are you ready?", use this.

</details>

### Task 14: Secret without a trace (15 minutes)

Create an ephemeral password with 24 characters, and write its SHA-256 checksum into `checksum.txt` with a script. Neither the password nor any part of it may be in the state.

**Check:** the file has 64 characters. The word `result` with a value is not in the state.

<details>
<summary>Solution</summary>

```hcl
# main.tf
terraform {
  required_version = ">= 1.11"
  required_providers {
    random = {
      source  = "hashicorp/random"
      version = "~> 3.7"
    }
  }
}

ephemeral "random_password" "x" {
  length  = 24
  special = false
}

resource "terraform_data" "checksum" {
  provisioner "local-exec" {
    command     = "printf '%s' \"$SECRET\" | sha256sum | cut -d' ' -f1 | tr -d '\\n' > checksum.txt"
    environment = { SECRET = ephemeral.random_password.x.result }
  }
}
```

```bash
terraform init && terraform apply
wc -c < checksum.txt
grep -c '"result"' terraform.tfstate || echo "nothing found"
terraform destroy
```

```text
64
nothing found
```

On a Mac, write `shasum -a 256` instead of `sha256sum`.

</details>

## Level 4: The take-home task

*Time: about 1 h 30 min*

### Task 15: A small platform (60 to 90 minutes)

A typical task that companies send home:

> "Write Terraform code that runs a web server with a configurable page in Docker, for two environments. Show structure, validation, tests and documentation. We are interested in your decisions."

**What they look at**

| Point | Weight |
|---|---|
| It works at the first try with the README | High |
| Structure: module, environments, variables with types and descriptions | High |
| Safe defaults, no secrets, fixed versions, lock file | High |
| Tests and formatting | Medium |
| A short list of decisions and of things that you left out | High |
| Many functions | Low. Too much is a minus |

**Your list before you send it**

- [ ] Fresh clone into an empty folder, and follow the README
- [ ] `fmt`, `validate`, `tflint`, `test` are green
- [ ] Second plan is empty, `destroy` works
- [ ] No state, no `.terraform/`, no key in Git
- [ ] README: start, stop, decisions, "with more time I would..."

There is no solution here on purpose. Lab 10A, Lab 16B and Lab 17C contain everything that you need. Compare your work with them.

## Key points to remember

*Time: about 5 min*

- Read the task twice, then write.
- Test after each step, not at the end.
- A small finished solution is better than a large open one.
- Say what you would do with more time.

## References

- [Built-in functions](https://developer.hashicorp.com/terraform/language/functions)
- [Tests](https://developer.hashicorp.com/terraform/language/tests)
