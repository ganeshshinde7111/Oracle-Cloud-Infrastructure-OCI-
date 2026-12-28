# Module 10: Modules and the registry

**Level:** Intermediate · **Cost:** Free, on your own computer

Previous: [Module 9: Import, refactoring, drift and recovery](09-import-refactoring-drift-recovery.md) · [Course home](README.md) · Next: [Module 11: Project structure and environments](11-project-structure-and-environments.md)

> **Before you start.** You need [Module 5](05-loops-dynamic-blocks-functions.md) and [Module 9](09-import-refactoring-drift-recovery.md). Labs 10A and 10B need Docker.

## Learning objectives

After this module you can:

- Write a module with inputs, outputs and documentation
- Call it several times, with `for_each`
- Get modules from folders, Git and the registry, with fixed versions
- Pass providers into a module
- Decide when a module is useful, and when it is not

## Time plan

**Total time.** First round: **2 h 45 min** in 2 sessions

| Part | Time | Round | Session |
|---|---|---|---|
| Start from zero | 15 min | First | 1 |
| 10.1 The rules of a module | 10 min | First | 1 |
| Lab 10A: Your first module | 45 min | First | 1 |
| 10.2 Where modules come from | 15 min | First | 1 |
| Lab 10B: Versions from Git | 35 min | First | 2 |
| 10.3 Providers in modules | 10 min | First | 2 |
| 10.4 Good and bad modules | 15 min | First | 2 |
| Common problems | 5 min | First | 2 |
| Key points to remember | 5 min | First | 2 |
| Skill check | 10 min | First | 2 |

The times are estimates for a first try. [How to use them](README.md#how-much-time-you-need).

## Start from zero

*Time: about 15 min*

### The problem

Each application needs the same things: a network, a container, a monitoring rule, tags. Ten teams copy the same 200 lines. Then the security team says: "All must change line 87." Who finds all copies?

### The idea

A **module** is a group of resources behind a small front. Think of a **light switch**: you see one button. The wires are behind the wall. You need not know them, and the electrician can change them without changing the button.

| Word | Meaning |
|---|---|
| **Module** | A folder with `.tf` files |
| **Root module** | The folder where you run `terraform` |
| **Child module** | A folder that another module calls |
| **Input** | The variables of the module: the buttons |
| **Output** | What the caller can read: the lamps |
| **Registry** | A shop with ready modules |

You have written modules since [Lab 1A](01-first-steps-and-workflow.md#lab-1a-your-first-resource). Each configuration is one.

```mermaid
flowchart LR
  R["Root module<br/>main.tf"] -->|"name, port"| M1["module web"]
  R -->|"name, port"| M2["module shop"]
  M1 -->|url| R
  M2 -->|url| R
  M1 -.- F["the same folder<br/>modules/website"]
  M2 -.- F
```

**How to read it**

1. The root calls the same folder two times, with different inputs.
2. Each call has its own resources: `module.web.docker_container.this` and `module.shop.docker_container.this`.
3. Values go in as inputs, and come out as outputs. There is **no other way**.

## 10.1 The rules of a module

*Time: about 10 min*

```text
modules/website/
├── main.tf         resources
├── variables.tf    inputs
├── outputs.tf      results
├── versions.tf     required versions and providers
├── README.md       what it does, and an example
├── examples/basic  a small working example
└── tests/          terraform test files
```

- **Scope:** a module sees only its own variables, locals and resources. It does **not** see the variables of the caller. This is exam objective 5b.
- A module contains `required_providers`, but **no** `provider` block and **no** `backend` block. Those belong to the root.
- Use wide version rules in modules (`>= 4.0`), and narrow ones in the root.
- Paths to files inside the module begin with `${path.module}`. `path.root` is the folder of the root, and `path.cwd` is where you started the command.
- The main resource is often called `this`.

## Lab 10A: Your first module

> **Time:** about 45 min
>
> **What we do:** You write a module that runs a website in a container, and use it twice.
>
> **Why:** Writing modules is what separates beginners from professionals.
>
> **How:** With the Docker provider again.
>
> **You are done when:** Two websites run, from one piece of code.

```bash
mkdir -p ~/tf-course/lab-10a/modules/website && cd ~/tf-course/lab-10a
```

```hcl
# modules/website/versions.tf
terraform {
  required_version = ">= 1.9"
  required_providers {
    docker = {
      source  = "kreuzwerker/docker"
      version = ">= 4.0"
    }
  }
}
```

```hcl
# modules/website/variables.tf
variable "name" {
  description = "Name of the website. Small letters, digits and dashes."
  type        = string

  validation {
    condition     = can(regex("^[a-z][a-z0-9-]{1,30}$", var.name))
    error_message = "Use 2 to 31 small letters, digits or dashes. Begin with a letter."
  }
}

variable "port" {
  description = "Port on this computer"
  type        = number
}

variable "text" {
  description = "Text of the page"
  type        = string
  default     = "Hello"
}
```

```hcl
# modules/website/main.tf
resource "docker_image" "this" {
  name         = "nginx:alpine"
  keep_locally = true
}

resource "docker_container" "this" {
  name  = "tf-course-${var.name}"
  image = docker_image.this.image_id

  ports {
    internal = 80
    external = var.port
  }

  upload {
    file    = "/usr/share/nginx/html/index.html"
    content = "${var.text}\n"
  }
}
```

```hcl
# modules/website/outputs.tf
output "url" {
  description = "Address of the website"
  value       = "http://localhost:${var.port}"
}

output "container_id" {
  description = "ID of the container"
  value       = docker_container.this.id
}
```

And the root module that uses it:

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

provider "docker" {}

locals {
  sites = {
    blog = { port = 8091, text = "My blog" }
    shop = { port = 8092, text = "My shop" }
  }
}

module "website" {
  source   = "./modules/website"
  for_each = local.sites

  name = each.key
  port = each.value.port
  text = each.value.text
}

output "urls" {
  value = { for name, m in module.website : name => m.url }
}
```

**The important lines**

- `module "website"`: calls a module. The name is free.
- `source = "./modules/website"`: a local folder. It must begin with `./` or `../`.
- `for_each`: a whole module can be repeated, like a resource.
- `name`, `port`, `text`: the inputs. The names must match the variables of the module.
- `module.website["blog"].url`: the way to read an output.

```bash
terraform init
terraform apply
terraform state list
curl -s localhost:8091; curl -s localhost:8092
terraform destroy
```

```text
- website in modules/website
module.website["blog"].docker_container.this
module.website["shop"].docker_container.this
  "blog" = "http://localhost:8091"
My blog
My shop
```

> After you **add** a module or change its `source` or `version`, run `terraform init` (or `terraform get`). After a change **inside** a local module you do not need it.

## 10.2 Where modules come from

*Time: about 15 min*

| Source | You write | Fix the version with |
|---|---|---|
| Local folder | `source = "./modules/website"` | Not possible. It is part of your repository |
| Public registry | `source = "oracle-terraform-modules/vcn/oci"` | `version = "~> 3.6"` |
| Private registry | `source = "app.terraform.io/my-org/vcn/oci"` | `version` |
| Git over HTTPS | `source = "git::https://example.com/net.git//modules/vcn?ref=v1.2.0"` | `?ref=` with a tag or a commit |
| Git over SSH | `source = "git::ssh://git@example.com/net.git?ref=v1.2.0"` | `?ref=` |
| GitHub, short | `source = "github.com/org/repo//folder?ref=v1.2.0"` | `?ref=` |
| Archive | `source = "https://example.com/vcn-1.2.0.zip"` | The file name |
| Buckets | `s3::https://...`, `gcs::https://...` | The object name |

- The double slash `//` divides the repository from the folder in it.
- `version` works **only** for registries. For Git use `ref`.
- Without a version you get the newest one. One day it breaks your plan. **Always fix the version.**
- A Git tag can be moved. The commit ID (`?ref=51d4629...`) cannot.
- From 1.15, `source` and `version` can use variables that are marked with `const = true`.

**The registry address** has the form `NAMESPACE/NAME/PROVIDER`: `oracle-terraform-modules/vcn/oci` is the module *vcn* for the provider *oci* by *oracle-terraform-modules*. In Git, the repository must be named `terraform-PROVIDER-NAME`, and versions are tags such as `v1.2.0`.

**Check a module from outside before you use it**

1. Who publishes it? Is it verified? When was the last release?
2. Read the code. It runs with **your** cloud permissions.
3. Which resources does it create, and what do they cost?
4. Does it have tests, and a changelog?
5. Copy it into your own registry if it is important for you.

**A supply chain attack** means that somebody changes a module that you trust. Fixed versions, commit IDs and reviews protect you. Note that the lock file does **not** contain modules.

## Lab 10B: Versions from Git

> **Time:** about 35 min
>
> **What we do:** You put a module into a Git repository, release two versions, and upgrade the caller.
>
> **Why:** This is how teams share modules without a registry.
>
> **How:** The Git repository is a folder on your own disk.
>
> **You are done when:** The caller moves from v1.0.0 to v1.1.0 only when you change one line.

```bash
mkdir -p ~/tf-course/lab-10b/terraform-local-note ~/tf-course/lab-10b/caller && cd ~/tf-course/lab-10b/terraform-local-note
```

```hcl
# main.tf
variable "title" {
  type        = string
  description = "Title of the note"
}

resource "terraform_data" "note" {
  input = "Note: ${var.title}"
}

output "text" {
  description = "The complete text"
  value       = terraform_data.note.output
}
```

```bash
git init -q
git add main.tf
git commit -q -m "First version"
git tag v1.0.0
sed -i.bak 's/"Note: /"NOTE: /' main.tf && rm main.tf.bak
git commit -q -am "Large letters"
git tag v1.1.0
cd ../caller
cat > main.tf <<EOF
module "note" {
  source = "git::file://$HOME/tf-course/lab-10b/terraform-local-note?ref=v1.0.0"
  title  = "learn modules"
}

output "text" {
  value = module.note.text
}
EOF
terraform init
terraform apply
sed -i.bak 's/v1.0.0/v1.1.0/' main.tf && rm main.tf.bak
terraform plan
terraform init
terraform apply
terraform modules
terraform destroy
```

```text
text = "Note: learn modules"
Error: Module source has changed
text = "NOTE: learn modules"
```

**What each line does**

- `git tag v1.0.0`: gives this commit a fixed name. A release is nothing more.
- `source = "git::file://..."`: Git from your disk. At work you write `git::https://` or `git::ssh://`.
- After the change to `v1.1.0`, `plan` fails until you run `init`. So nobody gets a new version by accident.
- `terraform modules`: lists the modules of this folder with their source.

**Which number do I increase?** *Semantic versioning* says:

| Change | Number | Example |
|---|---|---|
| The caller must change something, or a resource is rebuilt | **Major**: 2.0.0 | A variable was renamed |
| New function, old calls still work | **Minor**: 1.2.0 | A new optional variable |
| Repair | **Patch**: 1.1.1 | A wrong tag |

## 10.3 Providers in modules

*Time: about 10 min*

A child module gets the **default** provider settings by itself. Settings with an `alias` must be passed:

```hcl
# fragment: in the module
terraform {
  required_providers {
    oci = {
      source                = "oracle/oci"
      version               = ">= 7.0"
      configuration_aliases = [oci.home]
    }
  }
}
```

```hcl
# fragment: in the root
module "iam" {
  source = "./modules/iam"
  providers = {
    oci      = oci
    oci.home = oci.frankfurt
  }
}
```

- `configuration_aliases`: the module says "I need one more setting, and I call it `home`".
- `providers = { ... }`: the root says which one to use. Left is the name in the module, and right the name in the root.

In OCI you need this often: users, groups and policies can be changed only in the **home region**.

Why no `provider` block in a module? You could not use `for_each` with it, and you could not delete the module cleanly. The provider would disappear before its resources.

## 10.4 Good and bad modules

*Time: about 15 min*

| Good | Bad |
|---|---|
| One clear job: *network*, *database*, *website* | "Everything for our company" |
| 5 to 15 inputs, with safe defaults | 90 inputs. The caller writes as much as without the module |
| Outputs for everything that others need | The caller must search with data sources |
| Safe by default: private, encrypted | Safe only if you know which switch to turn |
| Version, changelog, example, tests | "Take the newest from main" |
| Combines several resources | A wrapper around **one** resource without any added value |

**Composition instead of nesting.** The root connects small modules:

```hcl
# fragment
module "network" {
  source = "./modules/network"
}

module "database" {
  source    = "./modules/database"
  subnet_id = module.network.subnet_ids["db"]
}
```

The database module does **not** create its own network. It gets an ID. So you can use it with any network. More than two levels of modules are hard to read.

**When do you write a module?** When you need the same group a third time, or when a group has rules that nobody should forget. Not before. A module that is made too early has the wrong buttons.

**Documentation** can be generated: `terraform-docs markdown table ./modules/website` writes tables of inputs and outputs from the descriptions. This is one more reason to write good descriptions.

## Common problems

*Time: about 5 min*

| You see | Reason | Fix |
|---|---|---|
| `Module not installed` | `init` is missing | `terraform init` |
| `Unsupported argument` in a module call | This variable does not exist in the module | Compare with its `variables.tf` |
| `Unsupported attribute` for `module.x.y` | The module has no such output | Add an output |
| `Provider configuration not present` | A module with its own `provider` block was deleted | Put the provider into the root |
| Everything is rebuilt after moving code into a module | The addresses changed | `moved` blocks ([Lab 9B](09-import-refactoring-drift-recovery.md#lab-9b-refactor-without-damage)) |

## Key points to remember

*Time: about 5 min*

- A module is a folder. Inputs in, outputs out, nothing else.
- No provider and no backend in child modules.
- `version` for registries, `?ref=` for Git. Always fixed.
- Small modules, connected in the root.
- After a new source or version: `terraform init`.
- A module from the internet runs with your permissions. Read it.

## Skill check

*Time: about 10 min*

1. How does the root module read a value from a child module?
2. Can a child module use a variable of the root directly?
3. Where can you use the argument `version`?
4. What do you change for a new release if you rename an input variable?
5. Why should a module not contain a `provider` block?
6. What does `//` mean in a Git source?
7. Are module versions stored in the lock file?
8. When is a module a bad idea?

<details>
<summary>Answers</summary>

1. The module has an `output`, and the root reads `module.NAME.OUTPUT`.
2. No. The value must be passed as an input.
3. Only for modules from a registry.
4. The major number, because the callers must change their code.
5. The module cannot be repeated or removed cleanly, and the caller cannot choose the settings.
6. It divides the repository address from the folder inside the repository.
7. No. Only providers are in it. So write fixed versions for modules.
8. If it only wraps one resource, or if you do not know yet what the different users need.

</details>

## References

- [Modules overview](https://developer.hashicorp.com/terraform/language/modules)
- [Module block](https://developer.hashicorp.com/terraform/language/block/module)
- [Standard module structure](https://developer.hashicorp.com/terraform/language/modules/develop/structure)
- [Providers within modules](https://developer.hashicorp.com/terraform/language/modules/develop/providers)
- [Oracle modules in the registry](https://registry.terraform.io/namespaces/oracle-terraform-modules)
