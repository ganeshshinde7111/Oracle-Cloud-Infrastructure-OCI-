# Module 17: Testing with terraform test

**Level:** Intermediate to advanced · **Cost:** Free, on your own computer

Previous: [Module 16: Code quality, linting and checks](16-code-quality-and-checks.md) · [Course home](README.md) · Next: [Module 18: Security, policy as code and cost](18-security-policy-and-cost.md)

> **Before you start.** You need [Module 10](10-modules-and-registry.md) and [Module 16](16-code-quality-and-checks.md). Lab 17C needs Docker.

## Learning objectives

After this module you can:

- Write unit tests that run in seconds without a cloud
- Test that wrong input is refused
- Replace a provider with a mock
- Write an integration test that builds real things and removes them
- Decide what is worth a test

## Time plan

**Total time.** First round: **2 h 50 min** in 3 sessions

| Part | Time | Round | Session |
|---|---|---|---|
| Start from zero | 10 min | First | 1 |
| 17.1 The test file | 15 min | First | 1 |
| Lab 17A: Unit tests for a module | 40 min | First | 1 |
| Lab 17B: Mocks: test cloud code without a cloud | 40 min | First | 2 |
| Lab 17C: Integration test with real containers | 35 min | First | 2 |
| 17.2 What is worth a test? | 10 min | First | 2 |
| Common problems | 5 min | First | 2 |
| Key points to remember | 5 min | First | 3 |
| Skill check | 10 min | First | 3 |

The times are estimates for a first try. [How to use them](README.md#how-much-time-you-need).

## Start from zero

*Time: about 10 min*

### The problem

You change one line in a module that 30 projects use. How do you know that nothing breaks? If the only answer is "we will see", nobody dares to improve anything.

### The idea

A **test** is a small program that uses your module, and compares the result with what you expect. Think of a **car factory**:

| Test | In the factory | In Terraform |
|---|---|---|
| **Unit test** | Measure one part. Quick and cheap | `command = plan`. Nothing is created |
| **Integration test** | Build a car, and drive one round | `command = apply`. Real things are created and deleted |
| **Mock** | A dummy instead of a driver | A false provider that invents values |

Terraform has a built-in command since version 1.6: `terraform test`. Test files end in `.tftest.hcl`, and usually lie in the folder `tests`.

## 17.1 The test file

*Time: about 15 min*

```hcl
# fragment
variables {
  name = "shop"
}

run "name_has_prefix" {
  command = plan

  variables {
    environment = "prod"
  }

  assert {
    condition     = local_file.this.filename == "shop-prod.txt"
    error_message = "Wrong file name: ${local_file.this.filename}"
  }
}
```

| Part | Meaning |
|---|---|
| `variables { }` at the top | Values for all runs |
| `run "name" { }` | One test. The runs are executed from top to bottom |
| `command = plan` or `apply` | The default is `apply`! |
| `variables` in a run | Other values only for this run |
| `assert` | What must be true. Several are possible |
| `expect_failures = [var.x]` | This run is good if exactly this check **fails** |
| `module { source = "./setup" }` | Use another module, for example to prepare something |
| `providers = { }` | Other provider settings |
| `run.first.output_name` | The output of an earlier run |

In a `plan` test, a value that is `(known after apply)` cannot be compared. Then you need `apply` or a mock.

At the end, Terraform **deletes** everything that the test created, in the opposite order. The test has its own state in memory. It never touches your real state.

## Lab 17A: Unit tests for a module

> **Time:** about 40 min
>
> **What we do:** You write a module for naming rules, and five tests for it.
>
> **Why:** Pure logic is the easiest and most useful thing to test.
>
> **How:** Only with `command = plan`. No provider, no cloud.
>
> **You are done when:** `5 passed, 0 failed`. And you broke the module once on purpose.

```bash
mkdir -p ~/tf-course/lab-17a/tests && cd ~/tf-course/lab-17a
```

```hcl
# main.tf
terraform {
  required_version = ">= 1.12"
}

variable "project" {
  description = "Short name of the project"
  type        = string
  validation {
    condition     = can(regex("^[a-z]{3,10}$", var.project))
    error_message = "Use 3 to 10 small letters."
  }
}

variable "environment" {
  description = "dev, test or prod"
  type        = string
  validation {
    condition     = contains(["dev", "test", "prod"], var.environment)
    error_message = "Use dev, test or prod."
  }
}

variable "tags" {
  description = "More tags"
  type        = map(string)
  default     = {}
}

locals {
  prefix = "${var.project}-${var.environment}"
}

output "prefix" {
  description = "Beginning of all names"
  value       = local.prefix
}

output "servers" {
  description = "How many servers this environment gets"
  value       = var.environment == "prod" ? 3 : 1
}

output "tags" {
  description = "Tags for all resources"
  value       = merge(var.tags, { environment = var.environment, managed_by = "terraform" })
}
```

```hcl
# tests/unit.tftest.hcl
variables {
  project     = "shop"
  environment = "dev"
}

run "prefix_joins_project_and_environment" {
  command = plan
  assert {
    condition     = output.prefix == "shop-dev"
    error_message = "Wrong prefix: ${output.prefix}"
  }
}

run "production_is_larger" {
  command = plan
  variables {
    environment = "prod"
  }
  assert {
    condition     = output.servers == 3
    error_message = "Production needs 3 servers, not ${output.servers}."
  }
}

run "user_cannot_remove_the_managed_by_tag" {
  command = plan
  variables {
    tags = { managed_by = "hand", team = "blue" }
  }
  assert {
    condition     = output.tags["managed_by"] == "terraform"
    error_message = "The tag managed_by was overwritten."
  }
  assert {
    condition     = output.tags["team"] == "blue"
    error_message = "The tag of the user is missing."
  }
}

run "unknown_environment_is_refused" {
  command = plan
  variables {
    environment = "production"
  }
  expect_failures = [var.environment]
}

run "large_letters_are_refused" {
  command = plan
  variables {
    project = "Shop"
  }
  expect_failures = [var.project]
}
```

**The important lines**

- The names of the runs are sentences. When one fails, its name already explains the problem.
- `output.prefix`: outputs, variables, locals and resources of the module can be used directly.
- `expect_failures = [var.environment]`: the validation of this variable must fail. If it does not, the test fails.

```bash
terraform init
terraform test
sed -i.bak 's/? 3 : 1/? 2 : 1/' main.tf
terraform test
mv main.tf.bak main.tf
terraform test -filter=tests/unit.tftest.hcl -verbose | tail -5
```

```text
  run "production_is_larger"... pass
Success! 5 passed, 0 failed.
  run "production_is_larger"... fail
Production needs 3 servers, not 2.
Failure! 4 passed, 1 failed.
```

**What each line does**

- `sed`: breaks the module on purpose. **A test that has never failed proves nothing.**
- `mv main.tf.bak main.tf`: repairs it.
- `-filter=FILE`: runs only one test file. `-verbose` prints the plan or state of each run.

## Lab 17B: Mocks: test cloud code without a cloud

> **Time:** about 40 min
>
> **What we do:** You test OCI code without an account, without a network and without cost.
>
> **Why:** Many rules, such as "never public", can be tested in seconds.
>
> **How:** `mock_provider` replaces the real provider. It invents all computed values.
>
> **You are done when:** The tests pass, although you are not logged in to OCI.

```bash
mkdir -p ~/tf-course/lab-17b/tests && cd ~/tf-course/lab-17b
```

```hcl
# main.tf
terraform {
  required_version = ">= 1.12"
  required_providers {
    oci = {
      source  = "oracle/oci"
      version = "~> 10.0"
    }
  }
}

variable "compartment_id" {
  description = "Where the bucket is created"
  type        = string
}

variable "name" {
  description = "Name of the bucket"
  type        = string
}

variable "website" {
  description = "Allow everybody to read the files"
  type        = bool
  default     = false
}

data "oci_objectstorage_namespace" "this" {
  compartment_id = var.compartment_id
}

resource "oci_objectstorage_bucket" "this" {
  compartment_id = var.compartment_id
  namespace      = data.oci_objectstorage_namespace.this.namespace
  name           = var.name
  access_type    = var.website ? "ObjectReadWithoutList" : "NoPublicAccess"
  versioning     = "Enabled"
}

output "address" {
  description = "Short address of the bucket"
  value       = "oci://${oci_objectstorage_bucket.this.name}@${oci_objectstorage_bucket.this.namespace}"
}
```

```hcl
# tests/bucket.tftest.hcl
mock_provider "oci" {
  mock_data "oci_objectstorage_namespace" {
    defaults = {
      namespace = "mocknamespace"
    }
  }
}

variables {
  compartment_id = "ocid1.compartment.oc1..mock"
  name           = "photos"
}

run "private_by_default" {
  command = plan
  assert {
    condition     = oci_objectstorage_bucket.this.access_type == "NoPublicAccess"
    error_message = "A bucket must be private by default."
  }
  assert {
    condition     = oci_objectstorage_bucket.this.versioning == "Enabled"
    error_message = "Versioning must be on."
  }
}

run "website_never_shows_the_list" {
  command = plan
  variables {
    website = true
  }
  assert {
    condition     = oci_objectstorage_bucket.this.access_type != "ObjectRead"
    error_message = "ObjectRead lets everybody list all files."
  }
}

run "address_has_the_namespace" {
  command = apply
  assert {
    condition     = output.address == "oci://photos@mocknamespace"
    error_message = "Wrong address: ${output.address}"
  }
}
```

**The important lines**

- `mock_provider "oci"`: all resources and data sources of OCI are false now. No login is needed.
- `mock_data ... defaults`: here we choose the invented value. Without it, Terraform makes a random text.
- `command = apply`: also possible with a mock. Nothing real is created.

```bash
terraform init
terraform test
```

```text
  run "private_by_default"... pass
  run "address_has_the_namespace"... pass
Success! 3 passed, 0 failed.
```

**What a mock cannot do:** it does not know if the real API accepts your values. A wrong shape name passes. So you need a few integration tests as well.

Similar tools: `override_resource`, `override_data` and `override_module` replace only **one** thing, and the rest is real.

## Lab 17C: Integration test with real containers

> **Time:** about 35 min
>
> **What we do:** The test starts a real web server, asks it for a page, and removes it.
>
> **Why:** Only a real system proves that the parts work together.
>
> **How:** With Docker. In a cloud it works in the same way, but it costs time and money.
>
> **You are done when:** The test passes, and `docker ps` shows no rest.

```bash
mkdir -p ~/tf-course/lab-17c/tests/get && cd ~/tf-course/lab-17c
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
  }
}

variable "port" {
  description = "Port on this computer"
  type        = number
}

variable "text" {
  description = "Text of the page"
  type        = string
}

resource "docker_image" "this" {
  name         = "nginx:alpine"
  keep_locally = true
}

resource "docker_container" "this" {
  name  = "tf-course-test-${var.port}"
  image = docker_image.this.image_id
  ports {
    internal = 80
    external = var.port
  }
  upload {
    file    = "/usr/share/nginx/html/index.html"
    content = var.text
  }
}

output "url" {
  description = "Address of the page"
  value       = "http://localhost:${var.port}"
}
```

```hcl
# tests/get/main.tf
terraform {
  required_providers {
    http = {
      source  = "hashicorp/http"
      version = "~> 3.4"
    }
  }
}

variable "url" {
  type = string
}

data "http" "page" {
  url = var.url
  retry {
    attempts     = 5
    min_delay_ms = 500
  }
}

output "status" {
  value = data.http.page.status_code
}

output "body" {
  value = data.http.page.response_body
}
```

```hcl
# tests/website.tftest.hcl
variables {
  port = 8097
  text = "integration test"
}

run "create" {
  command = apply
}

run "page_is_delivered" {
  command = apply

  module {
    source = "./tests/get"
  }

  variables {
    url = run.create.url
  }

  assert {
    condition     = output.status == 200
    error_message = "Status is ${output.status}."
  }
  assert {
    condition     = strcontains(output.body, "integration test")
    error_message = "The text is missing."
  }
}
```

**The important lines**

- `run "create"`: builds the real module.
- `module { source = "./tests/get" }`: the second run uses a small helper module that only reads the page.
- `run.create.url`: the output of the first run goes into the second one.

```bash
terraform init
terraform test
docker ps -a --filter name=tf-course-test --format '{{.Names}}'
```

```text
  run "create"... pass
  run "page_is_delivered"... pass
Success! 2 passed, 0 failed.
```

If a test is stopped in the middle (Ctrl + C twice), things can remain. In a cloud, run tests in their **own compartment**, and clean it every night.

## 17.2 What is worth a test?

*Time: about 10 min*

| Test it | Do not test it |
|---|---|
| Your own logic: names, sizes, conditions | That Terraform creates a file if you write a file |
| Security promises: private, encrypted, no port 22 | Every single argument |
| Every error that happened once | The provider. Its authors do this |
| Your input rules, with `expect_failures` | |

```mermaid
flowchart TD
  A["Few: complete system<br/>minutes, costs money"] --- B["Some: apply with real provider<br/>one module"] --- C["Many: plan and mocks<br/>seconds, free"]
```

**How to read it**

1. The base is wide: many quick tests at each commit.
2. The top is small: a few expensive tests, for example every night or before a release.

**Useful options:** `terraform test -junit-xml=report.xml` writes a report for the pipeline. `parallel = true` in `run` blocks with different `state_key` runs them at the same time. `-var-file` gives values. **Terratest** is an older tool in the language Go. It is stronger for complex tests, but you must know Go.

## Common problems

*Time: about 5 min*

| You see | Reason | Fix |
|---|---|---|
| `Condition expression could not be evaluated` | The value is unknown in a plan | `command = apply`, or a mock |
| `Failure! 0 passed` and the message of a provider login | The real provider is used | `mock_provider` |
| `expect_failures` does not work with `apply` | The check fails in the plan already | `command = plan` |
| `No tests found` | Wrong folder or ending | `tests/NAME.tftest.hcl` |
| The test is green, but production fails | The mock hides the real rules | One integration test |

## Key points to remember

*Time: about 5 min*

- `run`, `assert`, `expect_failures`.
- The default is `apply`. Write `command = plan` for unit tests.
- Mocks: no login, no cost, no proof for the real API.
- Break the code once, and see the test fail.
- Many small tests, few large ones.

## Skill check

*Time: about 10 min*

1. What is the difference between a unit test and an integration test in Terraform?
2. What happens after the last `run` block?
3. How do you test that a wrong value is refused?
4. Does `terraform test` change your state file?
5. Which values does a mock provider return?
6. Your test compares the `id` of a server in a `plan` run, and it fails. Why?
7. Why should you break the code on purpose?

<details>
<summary>Answers</summary>

1. A unit test looks only at the plan, or uses mocks. An integration test creates real things.
2. Terraform deletes everything that the test created.
3. With `expect_failures`, and the address of the check, such as `var.environment`.
4. No. Tests have their own state in memory.
5. Your `defaults`, and random values for everything else that is computed.
6. The ID is known only after apply.
7. Only then you know that the test really finds this problem.

</details>

## References

- [Tests](https://developer.hashicorp.com/terraform/language/tests)
- [Command: test](https://developer.hashicorp.com/terraform/cli/commands/test)
- [Mock providers](https://developer.hashicorp.com/terraform/language/tests/mocking)
- [Terratest](https://terratest.gruntwork.io/)
