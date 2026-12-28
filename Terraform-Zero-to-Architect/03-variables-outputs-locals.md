# Module 3: Variables, outputs and locals

**Level:** Beginner · **Cost:** Free, on your own computer

Previous: [Module 2: The HCL language, types and expressions](02-hcl-language-and-types.md) · [Course home](README.md) · Next: [Module 4: Providers and data sources](04-providers-and-data-sources.md)

> **Before you start.** You need [Module 2](02-hcl-language-and-types.md): types and maps.

## Learning objectives

After this module you can:

- Make one configuration work for many situations with variables
- Know every way to give a value, and which one wins
- Check input with your own rules
- Return results with outputs, and hide sensitive values
- Say when to use a variable and when a local value

## Time plan

**Total time.** First round: **2 h 30 min** in 2 sessions

| Part | Time | Round | Session |
|---|---|---|---|
| Start from zero | 10 min | First | 1 |
| 3.1 The variable block | 15 min | First | 1 |
| 3.2 Which value wins? | 10 min | First | 1 |
| Lab 3A: One configuration, many answers | 40 min | First | 1 |
| 3.3 Outputs | 10 min | First | 1 |
| 3.4 Sensitive is not secret | 10 min | First | 2 |
| Lab 3B: Look for the password | 25 min | First | 2 |
| 3.5 Locals: when and when not | 10 min | First | 2 |
| Common problems | 5 min | First | 2 |
| Key points to remember | 5 min | First | 2 |
| Skill check | 10 min | First | 2 |

The times are estimates for a first try. [How to use them](README.md#how-much-time-you-need).

## Start from zero

*Time: about 10 min*

### The problem

Your code creates a network called `test` with 2 servers. Now you need the same with the name `prod` and 5 servers. If you copy the folder and change the text, you have two copies to repair forever.

### The idea

Think of a **coffee machine**:

| Machine | Terraform | Direction |
|---|---|---|
| Buttons: size, sugar | **variable**: questions that the user answers | In |
| The recipe inside | **locals**: values that you calculate once, and use often | Inside |
| The coffee | **output**: results that somebody else needs | Out |

```mermaid
flowchart LR
  V["variables<br/>name = prod<br/>servers = 5"] --> L["locals<br/>prefix = shop-prod"] --> R["resources"] --> O["outputs<br/>address = 10.0.1.4"]
```

**How to read it**

1. Values enter through variables.
2. Locals combine them, so that you write each rule only once.
3. Resources use both.
4. Outputs show what the user needs at the end.

## 3.1 The variable block

*Time: about 15 min*

```hcl
# fragment
variable "environment" {
  description = "Name of the environment. Used in all names."
  type        = string
  default     = "dev"
  nullable    = false

  validation {
    condition     = contains(["dev", "test", "prod"], var.environment)
    error_message = "The environment must be dev, test or prod."
  }
}
```

| Argument | Meaning |
|---|---|
| `description` | For people. Always write one |
| `type` | What is allowed. Always write one |
| `default` | The value if nobody gives one. Without it, the variable is **required** |
| `validation` | Your own rule. Several blocks are possible |
| `sensitive = true` | Do not show the value in plan and apply |
| `nullable = false` | `null` is not accepted. Then `null` from outside becomes the default |
| `ephemeral = true` | Never written into plan or state ([Module 6](06-dependencies-lifecycle-provisioners.md)) |
| `deprecated = "text"` | From 1.15: warns the user that this variable will disappear |
| `const = true` | From 1.15: known already during `init`. Needed for variables in a module source |

You use the value with `var.environment`.

**Rich types:**

```hcl
# fragment
variable "servers" {
  type = map(object({
    cpus   = number
    memory = optional(number, 8)
    tags   = optional(map(string), {})
  }))
}
```

- `map(object({...}))`: any number of servers, and each one has these fields.
- `optional(number, 8)`: the user may leave this out. Then it is 8. Without the second part it is `null`.

## 3.2 Which value wins?

*Time: about 10 min*

There are many ways to give a value. If a variable gets several, the **last** one in this list wins:

| Order | Source | Example |
|---|---|---|
| 1 (weakest) | `default` in the block | `default = "dev"` |
| 2 | Environment variable | `export TF_VAR_environment=test` |
| 3 | File `terraform.tfvars` | loaded by itself |
| 4 | File `terraform.tfvars.json` | loaded by itself |
| 5 | Files `*.auto.tfvars`, by alphabet | loaded by themselves |
| 6 (strongest) | `-var` and `-var-file`, from left to right | `-var-file=prod.tfvars` |

If there is no value at all, Terraform asks in the terminal. In a pipeline, `-input=false` makes it an error instead.

A `.tfvars` file contains only values, and no blocks:

```hcl
# fragment
environment = "prod"
servers     = { web = { cpus = 4 } }
```

**Remember:** `prod.tfvars` is **not** loaded by itself. Only `terraform.tfvars` and `*.auto.tfvars` are.

## Lab 3A: One configuration, many answers

> **Time:** about 40 min
>
> **What we do:** You write a configuration with variables and give the values in six ways.
>
> **Why:** The order of the sources is an exam question, and a common reason for surprises at work.
>
> **How:** The result is only a file, so you can try a lot.
>
> **You are done when:** You can predict which value wins.

```bash
mkdir -p ~/tf-course/lab-3a && cd ~/tf-course/lab-3a
```

```hcl
# variables.tf
variable "environment" {
  description = "Name of the environment"
  type        = string
  default     = "dev"

  validation {
    condition     = contains(["dev", "test", "prod"], var.environment)
    error_message = "The environment must be dev, test or prod."
  }
}

variable "servers" {
  description = "The servers and their size"
  type = map(object({
    cpus   = number
    memory = optional(number, 8)
  }))
  default = {
    web = { cpus = 2 }
  }

  validation {
    condition     = alltrue([for s in var.servers : s.cpus >= 1 && s.cpus <= 16])
    error_message = "Each server needs 1 to 16 CPUs."
  }

  validation {
    condition     = var.environment != "prod" || length(var.servers) >= 2
    error_message = "Production needs at least two servers."
  }
}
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
  prefix = "shop-${var.environment}"
}

resource "local_file" "plan" {
  for_each = var.servers
  filename = "${path.module}/out/${local.prefix}-${each.key}.txt"
  content  = "${each.value.cpus} CPUs, ${each.value.memory} GB\n"
}
```

```hcl
# outputs.tf
output "files" {
  description = "The files that were created"
  value       = [for f in local_file.plan : f.filename]
}

output "total_cpus" {
  value = sum([for s in var.servers : s.cpus])
}
```

**The important lines**

- `optional(number, 8)`: the user can leave out `memory`.
- The second `validation` of `servers` looks at **another** variable. This works since version 1.9.
- `for_each = var.servers`: one file for each server. `each.key` is the name, and `each.value` the settings. More in [Module 5](05-loops-dynamic-blocks-functions.md).

```bash
terraform init
terraform apply
export TF_VAR_environment=test
terraform plan
echo 'environment = "dev"' > terraform.tfvars
terraform plan
terraform plan -var="environment=test"
terraform plan -var="environment=home"
terraform plan -var="environment=prod"
```

```text
shop-dev-web.txt
total_cpus = 2
shop-test-web.txt
No changes. Your infrastructure matches the configuration.
Error: Invalid value for variable
The environment must be dev, test or prod.
Production needs at least two servers.
```

**What each line does**

- First `apply`: only the defaults count.
- `export TF_VAR_environment=test`: the environment variable is stronger than the default, so the plan shows `test`.
- `terraform.tfvars`: the file is stronger than the environment variable. We are back at `dev`, so *No changes*.
- `-var="environment=test"`: the command line beats everything.
- `home`: your rule stops the plan, with your message. Nothing was changed.
- `prod`: the name is allowed, but there is only one server.

Now a file for production:

```hcl
# prod.tfvars
environment = "prod"
servers = {
  web = { cpus = 4, memory = 32 }
  db  = { cpus = 8 }
}
```

```bash
terraform apply -var-file=prod.tfvars
cat out/*
terraform output
terraform output -json files
terraform output -raw total_cpus
unset TF_VAR_environment
terraform destroy -var-file=prod.tfvars
```

```text
8 CPUs, 8 GB
4 CPUs, 32 GB
total_cpus = 12
["./out/shop-prod-db.txt","./out/shop-prod-web.txt"]
12
```

- `-var-file=prod.tfvars`: all values for one environment in one file.
- `terraform output`: all outputs for people. `-json` is for programs. `-raw` prints one value without quotes, for shell scripts.
- `destroy` needs the same values as `apply`.

## 3.3 Outputs

*Time: about 10 min*

```hcl
# fragment
output "db_password" {
  description = "First password of the database"
  value       = random_password.db.result
  sensitive   = true
  depends_on  = [local_file.plan]

  precondition {
    condition     = length(random_password.db.result) >= 16
    error_message = "The password is too short."
  }
}
```

Outputs have three jobs:

1. Show something at the end of `apply`.
2. Give values from a **module** to the code that calls it ([Module 10](10-modules-and-registry.md)).
3. Give values to **another configuration** through the state ([Module 8](08-remote-state-locking-workspaces.md)).

`output` reads from the state. If you add an output block, you see it only after the next `apply`.

## 3.4 Sensitive is not secret

*Time: about 10 min*

`sensitive = true` hides a value **on the screen**. It does **not** encrypt anything:

| Place | Hidden? |
|---|---|
| Output of `plan` and `apply` | Yes: `(sensitive value)` |
| `terraform output` (the list) | Yes: `<sensitive>` |
| `terraform output -raw NAME` and `-json` | **No** |
| State file | **No: plain text** |
| Saved plan file | **No** |

Terraform follows a sensitive value: if a string contains it, the string is sensitive too. An output that contains such a value must also say `sensitive = true`. Otherwise you get an error.

To keep a value out of the state completely, you need *ephemeral* values and *write-only* arguments. [Module 6](06-dependencies-lifecycle-provisioners.md) shows both.

## Lab 3B: Look for the password

> **Time:** about 25 min
>
> **What we do:** You create a random password, hide it, and find it in the state.
>
> **Why:** Everybody must see this once. Then nobody puts a state file into Git.
>
> **How:** With the providers `random` and `local`.
>
> **You are done when:** You have found the password with one `grep`.

```bash
mkdir -p ~/tf-course/lab-3b && cd ~/tf-course/lab-3b
```

```hcl
# main.tf
terraform {
  required_providers {
    random = {
      source  = "hashicorp/random"
      version = "~> 3.6"
    }
    local = {
      source  = "hashicorp/local"
      version = "~> 2.5"
    }
  }
}

resource "random_password" "db" {
  length           = 20
  special          = true
  override_special = "_-"
}

resource "local_sensitive_file" "config" {
  filename        = "${path.module}/db.conf"
  content         = "password=${random_password.db.result}\n"
  file_permission = "0600"
}

output "password" {
  value     = random_password.db.result
  sensitive = true
}
```

- `random_password`: like `random_string`, but the result is sensitive.
- `local_sensitive_file`: like `local_file`, but the content does not appear in the plan.

```bash
terraform init
terraform apply
terraform output
terraform output -raw password; echo
grep '"result"' terraform.tfstate
terraform destroy
```

```text
password = <sensitive>
            "result": "...
```

The last `grep` prints your password. **So: protect the state like a password.**

## 3.5 Locals: when and when not

*Time: about 10 min*

```hcl
# fragment
locals {
  prefix = "${var.project}-${var.environment}"
  tags = merge(var.extra_tags, {
    project    = var.project
    managed_by = "terraform"
  })
}
```

| Use a **variable** if | Use a **local** if |
|---|---|
| The user decides | You decide |
| The value changes from environment to environment | The value follows from other values |
| | The same expression is needed more than once |

The block is called `locals`, but you write `local.prefix`, without the *s*. Do not turn everything into a variable. Each variable is a promise, and a question to your user.

## Common problems

*Time: about 5 min*

| You see | Reason | Fix |
|---|---|---|
| `No value for required variable` | No default, and no value given | Give one, or write a default |
| `Value for undeclared variable` (warning) | The `.tfvars` file has a name that no block declares | Correct the spelling, or delete the line |
| A `TF_VAR_` value has no effect | A `.tfvars` file is stronger. Or the name has other capital letters | Look for `*.auto.tfvars`. Names must match exactly |
| `Output refers to sensitive values` | The output contains a sensitive value | `sensitive = true` |
| `Variables not allowed` in a `.tfvars` file | Only fixed values are possible there | Calculate in `locals` |
| `-var` with a map fails | The shell removes the quotes | `-var='sizes={"web":2}'`, with single quotes outside |

## Key points to remember

*Time: about 5 min*

- Variable: in. Local: inside. Output: out.
- Weak to strong: default, `TF_VAR_`, `terraform.tfvars`, `*.auto.tfvars`, command line.
- Always write `type` and `description`.
- `validation` stops mistakes before anything is built.
- `sensitive` hides on the screen only. The state has plain text.

## Skill check

*Time: about 10 min*

1. A variable has the default `a`, `TF_VAR_x=b`, and `terraform.tfvars` says `c`. Which value counts?
2. Is a file `prod.tfvars` loaded automatically?
3. How do you make a variable required?
4. What does `optional(string, "x")` do?
5. Where can you find a value that is marked `sensitive`?
6. What is the difference between `terraform output name` and `terraform output -raw name`?
7. A value is always `project-environment`. Variable or local?
8. Can a validation rule use another variable?

<details>
<summary>Answers</summary>

1. `c`. The file is stronger than the environment variable and the default.
2. No. Only `terraform.tfvars` and files that end in `.auto.tfvars` (and their `.json` forms).
3. Leave out `default`.
4. The user may leave out this field of the object. Then its value is `x`.
5. In the state, in saved plans, and with `terraform output -raw` or `-json`.
6. `-raw` prints only the text, without quotes. It is made for scripts.
7. Local. It follows from other values.
8. Yes, since version 1.9.

</details>

## References

- [Input variables](https://developer.hashicorp.com/terraform/language/values/variables)
- [Output values](https://developer.hashicorp.com/terraform/language/values/outputs)
- [Local values](https://developer.hashicorp.com/terraform/language/values/locals)
- [Manage sensitive data](https://developer.hashicorp.com/terraform/language/manage-sensitive-data)
