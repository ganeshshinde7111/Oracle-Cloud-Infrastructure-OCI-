# Module 16: Code quality, linting and checks

**Level:** Intermediate · **Cost:** Free, on your own computer

Previous: [Module 15: OKE and OCI Resource Manager](15-oke-and-resource-manager.md) · [Course home](README.md) · Next: [Module 17: Testing with terraform test](17-terraform-test.md)

> **Before you start.** You need [Module 10](10-modules-and-registry.md). Lab 16A needs `tflint`. The lab shows the installation.

## Learning objectives

After this module you can:

- Use the four gates: format, validate, lint, review
- Write preconditions, postconditions and check blocks
- Choose the right kind of condition for each case
- Make every commit pass the same checks

## Time plan

**Total time.** First round: **2 h 50 min** in 3 sessions

| Part | Time | Round | Session |
|---|---|---|---|
| Start from zero | 10 min | First | 1 |
| 16.1 fmt and validate | 10 min | First | 1 |
| Lab 16A: tflint finds what you overlook | 30 min | First | 1 |
| 16.2 Conditions in the code | 15 min | First | 1 |
| Lab 16B: All four conditions | 40 min | First | 2 |
| 16.3 The same checks for everybody | 15 min | First | 2 |
| Lab 16C: One script for all checks | 20 min | First | 2 |
| 16.4 What a reviewer looks for | 10 min | First | 2 |
| Common problems | 5 min | First | 2 |
| Key points to remember | 5 min | First | 3 |
| Skill check | 10 min | First | 3 |

The times are estimates for a first try. [How to use them](README.md#how-much-time-you-need).

## Start from zero

*Time: about 10 min*

### The problem

`terraform apply` works, and still something is wrong: a variable that nobody uses, a server without a tag, a port that is open. People do not see such things in 800 lines. Machines do.

### The idea

Think of an **airport**. Your luggage passes several gates. Each one looks for something else, and the cheap and quick ones come first:

| Gate | Tool | Question | Needs the cloud? |
|---|---|---|---|
| 1 | `terraform fmt` | Is it tidy? | No |
| 2 | `terraform validate` | Is it correct Terraform? | No, only `init` |
| 3 | `tflint` | Is it good practice? | No |
| 4 | Security scan ([Module 18](18-security-policy-and-cost.md)) | Is it dangerous? | No |
| 5 | `terraform test` ([Module 17](17-terraform-test.md)) | Does it do what I want? | Sometimes |
| 6 | `terraform plan` | What would change? | Yes |
| 7 | A person | Is it a good idea? | |

## 16.1 fmt and validate

*Time: about 10 min*

```bash
# fragment
terraform fmt -recursive
terraform fmt -check -recursive -diff
terraform init -backend=false
terraform validate
```

- `fmt -recursive`: formats this folder and all folders below.
- `fmt -check`: changes nothing. The exit code is not 0 if a file is not tidy. This is for pipelines. `-diff` shows the differences.
- `init -backend=false`: gets providers and modules, but does not touch the state. So a pipeline needs no cloud login for these checks.
- `validate`: checks names, types and references. From 1.15 it also checks the backend block.

**What `validate` does not find:** a wrong password, a server size that does not exist, a name that is already used, or a missing permission. Only `plan` or `apply` find these.

## Lab 16A: tflint finds what you overlook

> **Time:** about 30 min
>
> **What we do:** You run a linter over careless code, and repair it.
>
> **Why:** A linter knows hundreds of small rules, and never gets tired.
>
> **How:** With the rules for the Terraform language. They are included in `tflint`.
>
> **You are done when:** `tflint` prints nothing, and its exit code is 0.

**Install it** on your own computer:

```bash
# fragment: for your own computer
curl -s https://raw.githubusercontent.com/terraform-linters/tflint/master/install_linux.sh | bash
```

On a Mac: `brew install tflint`. Read a script before you give it to `bash`.

```bash
mkdir -p ~/tf-course/lab-16a && cd ~/tf-course/lab-16a
```

```hcl
# main.tf
variable "unused" {}

variable "names" {
  type = list(string)
}

locals {
  old_style = "${var.names[0]}"
}

resource "local_file" "MyFile" {
  filename = "a.txt"
  content  = local.old_style
}
```

```hcl
# .tflint.hcl
plugin "terraform" {
  enabled = true
  preset  = "all"
}
```

- `.tflint.hcl`: the settings. `preset = "all"` switches on every rule for the language. The normal value is `recommended`.

```bash
tflint
echo "exit code: $?"
```

```text
Warning: `unused` variable has no type (terraform_typed_variables)
variable "unused" is declared but not used (terraform_unused_declarations)
(terraform_deprecated_interpolation)
(terraform_naming_convention)
(terraform_required_providers)
(terraform_required_version)
exit code: 2
```

Each warning has the name of a rule in brackets, and a link to the explanation. Now the repaired version:

```hcl
# main.tf
terraform {
  required_version = ">= 1.12"
  required_providers {
    local = {
      source  = "hashicorp/local"
      version = "~> 2.5"
    }
  }
}

resource "local_file" "first" {
  filename = "a.txt"
  content  = var.names[0]
}
```

```hcl
# variables.tf
variable "names" {
  description = "Names of the servers"
  type        = list(string)
}
```

```hcl
# outputs.tf
output "file" {
  description = "Path of the file"
  value       = local_file.first.filename
}
```

```bash
tflint
echo "exit code: $?"
```

```text
exit code: 0
```

**More rules for clouds.** There are plug-ins for AWS, Azure and Google Cloud. They know, for example, which server types exist. For OCI there is no official plug-in.

**An exception** needs a reason: `# tflint-ignore: terraform_naming_convention` above the line, with a comment.

## 16.2 Conditions in the code

*Time: about 15 min*

Terraform has four places for your own rules:

| Kind | Where | When | If it fails |
|---|---|---|---|
| `validation` | In a `variable` | Before the plan | Stops |
| `precondition` | In `lifecycle` of a resource or data source, and in `output` | Before this resource is changed | Stops |
| `postcondition` | In `lifecycle` of a resource or data source | After it was read or created | Stops everything that depends on it |
| `check` | A block of its own | At the end of plan and apply | **Only a warning** |

```mermaid
flowchart LR
  V["validation<br/>is the input good?"] --> P["precondition<br/>are my assumptions true?"] --> R["resource is<br/>created or read"] --> O["postcondition<br/>is the result good?"] --> C["check<br/>does the whole<br/>thing work?"]
```

**How to read it**

1. `validation` looks at the question of the user.
2. `precondition` looks at things that this resource needs, for example that an image has the right processor type.
3. `postcondition` looks at the result, for example that a server got a private address. It can use `self`.
4. `check` looks at the finished system, for example that the website answers. It never stops the work.

**Which one do I take?** Does it concern one input: `validation`. A combination or data from outside: `precondition`. A promise to the users of the module: `postcondition`. The health of the running system: `check`.

## Lab 16B: All four conditions

> **Time:** about 40 min
>
> **What we do:** You start a website with four conditions, and break each of them once.
>
> **Why:** Good error messages save hours for your colleagues.
>
> **How:** With Docker, and the data source `http` for the health check.
>
> **You are done when:** You have seen three errors and one warning, and you can say why the last one is only a warning.

```bash
mkdir -p ~/tf-course/lab-16b && cd ~/tf-course/lab-16b
```

```hcl
# main.tf
terraform {
  required_version = ">= 1.12"
  required_providers {
    docker = {
      source  = "kreuzwerker/docker"
      version = "~> 4.0"
    }
    http = {
      source  = "hashicorp/http"
      version = "~> 3.4"
    }
  }
}

variable "port" {
  description = "Port on this computer"
  type        = number
  default     = 8095

  validation {
    condition     = var.port >= 1024 && var.port <= 65535
    error_message = "Use a port from 1024 to 65535. You gave ${var.port}."
  }
}

variable "environment" {
  type    = string
  default = "dev"
}

variable "image" {
  type    = string
  default = "nginx:alpine"
}

variable "path" {
  description = "Path for the health check"
  type        = string
  default     = "/"
}

resource "docker_image" "web" {
  name         = var.image
  keep_locally = true
}

resource "docker_container" "web" {
  name  = "tf-course-16b"
  image = docker_image.web.image_id

  ports {
    internal = 80
    external = var.port
  }

  lifecycle {
    precondition {
      condition     = var.environment != "prod" || !endswith(var.image, ":latest")
      error_message = "Production needs a fixed image version, not ${var.image}."
    }

    postcondition {
      condition     = length(self.network_data) > 0
      error_message = "The container got no network address."
    }
  }
}

check "website" {
  data "http" "home" {
    url        = "http://localhost:${var.port}${var.path}"
    depends_on = [docker_container.web]
    retry {
      attempts     = 5
      min_delay_ms = 500
    }
  }

  assert {
    condition     = data.http.home.status_code == 200
    error_message = "The website answers with ${data.http.home.status_code}."
  }
}
```

**The important lines**

- `error_message`: a complete sentence that says what is **right**, and what the user gave.
- `precondition`: connects two variables. "In production, no `latest`."
- `self.network_data`: `self` is the container itself.
- `check "website"`: can have **one** data source of its own. If the data source fails, it is only a warning too.
- `assert`: the rule in a check. Several are possible.

```bash
terraform init
terraform apply
terraform plan -var=port=80
terraform plan -var=environment=prod -var=image=nginx:latest
terraform apply -var=path=/missing
echo "exit code: $?"
terraform destroy
```

```text
Apply complete! Resources: 2 added, 0 changed, 0 destroyed.
Use a port from 1024 to 65535. You gave 80.
Error: Resource precondition failed
Production needs a fixed image version, not nginx:latest.
Warning: Check block assertion failed
The website answers with 404.
exit code: 0
```

The last `apply` was **successful**, although the page is missing. A `check` informs. In HCP Terraform, checks can run regularly and send a message.

> A `postcondition` on a **data source** is very useful: "the image that I found is not older than 90 days". It stops the plan before anything is built with bad data.

## 16.3 The same checks for everybody

*Time: about 15 min*

**On your computer,** before each commit. The tool [pre-commit](https://pre-commit.com/) runs a list of checks:

```yaml
# .pre-commit-config.yaml (fragment)
repos:
  - repo: https://github.com/antonbabenko/pre-commit-terraform
    rev: v1.99.0
    hooks:
      - id: terraform_fmt
      - id: terraform_validate
      - id: terraform_tflint
      - id: terraform_docs
```

- `rev`: the version. Look up the current one.
- `pre-commit install` switches it on for one repository.

**In the pipeline,** the same checks run again, because a person can skip the local ones ([Module 19](19-cicd-and-gitops.md)).

## Lab 16C: One script for all checks

> **Time:** about 20 min
>
> **What we do:** You write a small `check.sh` that works on every computer and in every pipeline.
>
> **Why:** One command for everybody. Nobody must remember the order.
>
> **How:** With Bash and an exit code.
>
> **You are done when:** The script finds a badly formatted file, and is green after the repair.

```bash
mkdir -p ~/tf-course/lab-16c && cd ~/tf-course/lab-16c
printf 'terraform {\n  required_version = ">= 1.12"\n}\n\noutput "hello" {\ndescription = "A greeting"\n  value = "hi"\n}\n' > main.tf
cat > check.sh <<'EOF'
#!/bin/bash
failed=0
run() {
  if "$@" > /tmp/check.log 2>&1; then echo "ok      $*"
  else echo "FAILED  $*"; cat /tmp/check.log; failed=1; fi
}
run terraform fmt -check -recursive
run terraform init -backend=false -input=false
run terraform validate
command -v tflint > /dev/null && run tflint --recursive
exit $failed
EOF
chmod +x check.sh
./check.sh
echo "exit code: $?"
terraform fmt
./check.sh
echo "exit code: $?"
```

```text
FAILED  terraform fmt -check -recursive
exit code: 1
ok      terraform fmt -check -recursive
ok      terraform validate
exit code: 0
```

- `run() { ... }`: a small function. `"$@"` is the command that you give it.
- `failed=1`: the script remembers the problem, but goes on. So you see **all** problems in one run.
- `exit $failed`: the pipeline reads this number.

## 16.4 What a reviewer looks for

*Time: about 10 min*

Machines find form. People find sense:

- [ ] Does the pull request say **why**?
- [ ] Is anything destroyed or replaced? Is there data in it?
- [ ] Is the change small? If not, divide it.
- [ ] Are there new open ports, public addresses or wide permissions?
- [ ] Are names and tags right?
- [ ] Is there a value in the code that belongs into a variable?
- [ ] Are versions fixed?
- [ ] What does it cost each month?
- [ ] How do we go back if it fails?

## Common problems

*Time: about 5 min*

| You see | Reason | Fix |
|---|---|---|
| `validate`: `Module not installed` | `init` is missing | `terraform init -backend=false` |
| `Invalid condition`: the result is not true or false | The expression gives another type | End with `== true`, or use `can()` |
| `check` does not stop the pipeline | It is made like this | Use a postcondition, or test the output in the pipeline |
| tflint: `Plugin not found` | A plug-in of the settings is not installed | `tflint --init` |

## Key points to remember

*Time: about 5 min*

- Cheap checks first: fmt, validate, lint, scan, test, plan, person.
- `init -backend=false` for checks without a login.
- validation, precondition, postcondition stop. `check` only warns.
- An error message says what is right.
- The same script on the laptop and in the pipeline.

## Skill check

*Time: about 10 min*

1. Which command checks the format without changing files?
2. Does `validate` find a server size that does not exist?
3. You want: "in production, at least two servers". Which kinds of condition are possible?
4. The website must answer after `apply`, but a failure should not stop anything. What do you use?
5. What does `self` mean, and where can you use it?
6. Why does the pipeline repeat checks that already ran on the laptop?
7. What should be in a good `error_message`?

<details>
<summary>Answers</summary>

1. `terraform fmt -check`.
2. No. It checks only the form and the types. tflint with a cloud plug-in, or `plan`, can find it.
3. A `validation` that uses both variables (since 1.9), or a `precondition`.
4. A `check` block.
5. The resource itself. In postconditions and provisioners.
6. Somebody can skip them or have other versions. The pipeline is the same for all.
7. What is expected, and what was given, in a complete sentence.

</details>

## References

- [Validate your configuration](https://developer.hashicorp.com/terraform/language/validate)
- [Command: fmt](https://developer.hashicorp.com/terraform/cli/commands/fmt)
- [TFLint](https://github.com/terraform-linters/tflint)
- [pre-commit hooks for Terraform](https://github.com/antonbabenko/pre-commit-terraform)
