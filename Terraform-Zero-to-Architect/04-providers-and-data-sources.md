# Module 4: Providers and data sources

**Level:** Beginner to intermediate · **Cost:** Free, on your own computer

Previous: [Module 3: Variables, outputs and locals](03-variables-outputs-locals.md) · [Course home](README.md) · Next: [Module 5: Loops, dynamic blocks and functions](05-loops-dynamic-blocks-functions.md)

> **Before you start.** You need [Module 3](03-variables-outputs-locals.md). Lab 4B needs Docker. Quick check: `docker run --rm hello-world`. Without Docker, read Lab 4B and do the other labs.

## Learning objectives

After this module you can:

- Explain what a provider is, where it comes from, and how versions work
- Use the lock file in the right way
- Work with several providers, and with two settings of the same provider
- Read existing things with data sources
- Find your way in the provider documentation

## Time plan

**Total time.** First round: **3 h 5 min** in 3 sessions · Second round: **10 min**

| Part | Time | Round | Session |
|---|---|---|---|
| Start from zero | 10 min | First | 1 |
| 4.1 Source address and version | 15 min | First | 1 |
| 4.2 The lock file | 10 min | First | 1 |
| Lab 4A: Versions and upgrade | 25 min | First | 1 |
| 4.3 The provider block and aliases | 15 min | First | 1 |
| Lab 4B: A web server with Docker | 40 min | First | 2 |
| 4.4 Data sources: read, do not create | 10 min | First | 2 |
| Lab 4C: Read a file, a folder and a program | 25 min | First | 2 |
| 4.5 How to read provider documentation | 15 min | First | 2 |
| 4.6 Special functions and mirrors | 10 min | Second | – |
| Common problems | 5 min | First | 3 |
| Key points to remember | 5 min | First | 3 |
| Skill check | 10 min | First | 3 |

The times are estimates for a first try. [How to use them](README.md#how-much-time-you-need).

## Start from zero

*Time: about 10 min*

### The problem

Terraform must talk to Oracle, Amazon, GitHub, Docker and thousands of other systems. Each one speaks another language. One program cannot know them all.

### The idea

A **provider** is an interpreter. Terraform Core says "create this", and the provider says it in the language of the target system.

| Word | Comparison |
|---|---|
| Terraform Core | The tourist who knows what they want |
| Provider | The interpreter for one country |
| Registry | The agency where you book interpreters |
| `required_providers` | "I need an interpreter for Japanese, level 3" |
| `provider` block | "Please work in Tokyo, and use this badge" |
| Data source | A question: "Which hotels exist here?" Nothing is built |

```mermaid
flowchart LR
  C["Terraform Core"] --> P1["Provider oci"] --> A1["Oracle Cloud API"]
  C --> P2["Provider docker"] --> A2["Docker on<br/>your computer"]
  C --> P3["Provider github"] --> A3["GitHub API"]
  R["Registry"] -.-> P1
  R -.-> P2
  R -.-> P3
```

**How to read it**

1. Core knows no cloud. All knowledge of a cloud is in the provider.
2. The dotted lines: `init` downloads the providers from the registry.
3. One configuration can use several providers at the same time. This is the *multi-cloud* that the exam asks about.

## 4.1 Source address and version

*Time: about 15 min*

```hcl
# fragment
terraform {
  required_providers {
    docker = {
      source  = "kreuzwerker/docker"
      version = "~> 4.0"
    }
  }
}
```

**The source address** has three parts: `registry.terraform.io/kreuzwerker/docker`, so *host / namespace / type*. The host is optional. If a provider belongs to HashiCorp, Terraform finds it without `source`, but always write it.

**Tiers in the registry**

| Tier | Who writes it | Example |
|---|---|---|
| Official | HashiCorp | `hashicorp/aws`, `hashicorp/random` |
| Partner | A company, checked by HashiCorp | `oracle/oci` |
| Community | Anybody | `kreuzwerker/docker` |

**Version rules**

| You write | Allowed |
|---|---|
| `"4.7.0"` or `"= 4.7.0"` | Exactly this one |
| `">= 4.2"` | This one and all newer ones |
| `"~> 4.2"` | 4.2 to 4.999, but not 5.0. **Only the last number may grow** |
| `"~> 4.2.1"` | 4.2.1 to 4.2.999, but not 4.3 |
| `">= 4.2, < 5.0"` | Both must be true |
| `"!= 4.3.0"` | Not this one |

**What the numbers mean:** `MAJOR.MINOR.PATCH`. A new *major* version can break your code. *Minor* brings new functions. *Patch* repairs errors. So `~> 4.2` is a good rule for a project. In a module that others use, write a wide rule such as `>= 4.2`.

From version 1.17, `required_providers` accepts variables and locals. Before that, only fixed text was possible. Use fixed text if older versions must read your code.

## 4.2 The lock file

*Time: about 10 min*

`required_providers` gives a **range**. The file `.terraform.lock.hcl` stores the **one version** that was chosen, and its checksums.

| Command | What happens |
|---|---|
| `terraform init`, no lock file | Takes the newest version in the range, and writes the lock file |
| `terraform init`, with a lock file | Takes exactly the version in the lock file |
| `terraform init -upgrade` | Looks for newer versions in the range, and changes the lock file |
| `terraform init -lockfile=readonly` | An error if the lock file would change. Good for pipelines |
| `terraform providers lock -platform=linux_amd64 -platform=darwin_arm64` | Adds checksums for other systems |

**Commit the lock file.** Then all colleagues and the pipeline use the same version. The last command is important if you work on a Mac and the pipeline runs on Linux. Without it you get *checksums do not match*.

The lock file covers **providers only**, not modules.

## Lab 4A: Versions and upgrade

> **Time:** about 25 min
>
> **What we do:** You install an old provider version on purpose, and upgrade it.
>
> **Why:** Upgrades are part of daily work, and the lock file surprises beginners.
>
> **How:** With the small provider `random`.
>
> **You are done when:** You can explain why the first `init` after the change did not work.

```bash
mkdir -p ~/tf-course/lab-4a && cd ~/tf-course/lab-4a
```

```hcl
# main.tf
terraform {
  required_providers {
    random = {
      source  = "hashicorp/random"
      version = "3.5.1"
    }
  }
}

resource "random_pet" "name" {}
```

```bash
terraform init
grep version .terraform.lock.hcl
sed -i.bak 's/"3.5.1"/"~> 3.6"/' main.tf && rm main.tf.bak
terraform init
terraform init -upgrade
grep -E 'version|constraints' .terraform.lock.hcl
terraform providers
```

```text
  version     = "3.5.1"
Error: Failed to query available provider packages
does not match configured version constraint ~> 3.6
  constraints = "~> 3.6"
└── provider[registry.terraform.io/hashicorp/random] ~> 3.6
```

**What each line does**

- The first `init` installs exactly 3.5.1, and locks it.
- `sed`: changes the rule in `main.tf` to `~> 3.6`.
- The second `init` **fails**: the lock file says 3.5.1, and the rule says 3.6 or newer. Terraform does not decide this conflict for you.
- `init -upgrade`: you allow the change. The lock file gets the new version.
- `terraform providers`: shows which part of the code needs which provider.

## 4.3 The provider block and aliases

*Time: about 15 min*

```hcl
# fragment
provider "oci" {
  region = "eu-frankfurt-1"
}

provider "oci" {
  alias  = "london"
  region = "uk-london-1"
}

resource "oci_core_vcn" "home" {
  compartment_id = var.compartment_id
  cidr_blocks    = ["10.0.0.0/16"]
}

resource "oci_core_vcn" "backup" {
  provider       = oci.london
  compartment_id = var.compartment_id
  cidr_blocks    = ["10.1.0.0/16"]
}
```

- `provider "oci"` without `alias`: the **default**. Resources use it if they say nothing.
- `alias = "london"`: a second setting of the same provider. Use it for a second region, account or cluster.
- `provider = oci.london`: this resource uses the second one. No quotes.

**Rules**

- The settings can use variables. They should **not** use values of resources that are created in the same run. The provider needs its settings before the resources exist.
- Many providers read environment variables. So you often need no secret in the code.
- A provider without settings, such as `random`, needs no block at all.
- A **module** should not contain `provider` blocks. The caller passes them ([Module 10](10-modules-and-registry.md)).

## Lab 4B: A web server with Docker

> **Time:** about 40 min
>
> **What we do:** You download an image and start a web server as a container, with Terraform.
>
> **Why:** This is your first real *server*: a network, a machine, an address. And it is free.
>
> **How:** With the community provider `docker`. It talks to Docker on your computer.
>
> **You are done when:** `curl localhost:8080` shows your own text.

```bash
mkdir -p ~/tf-course/lab-4b && cd ~/tf-course/lab-4b
docker info --format '{{.ServerVersion}}'
```

If the second line fails, Docker is not running. Start Docker Desktop, or `sudo systemctl start docker`.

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

variable "port" {
  description = "Port on your computer"
  type        = number
  default     = 8080
}

variable "message" {
  description = "Text of the web page"
  type        = string
  default     = "Built with Terraform"
}

resource "docker_network" "web" {
  name = "tf-course-web"
}

resource "docker_image" "nginx" {
  name         = "nginx:alpine"
  keep_locally = true
}

resource "docker_container" "web" {
  name  = "tf-course-web"
  image = docker_image.nginx.image_id

  ports {
    internal = 80
    external = var.port
  }

  networks_advanced {
    name = docker_network.web.name
  }

  upload {
    file    = "/usr/share/nginx/html/index.html"
    content = "<h1>${var.message}</h1>\n"
  }
}

output "url" {
  value = "http://localhost:${docker_container.web.ports[0].external}"
}
```

**The important lines**

- `provider "docker" {}`: no settings, so it uses Docker on this computer.
- `keep_locally = true`: `destroy` removes the image from the state, but leaves it on your disk.
- `image = docker_image.nginx.image_id`: a reference. The image is loaded before the container starts.
- `ports { ... }`: a **nested block**. Port 8080 of your computer goes to port 80 of the container.
- `upload { ... }`: writes a file into the container.

```bash
terraform init
terraform apply
curl -s "$(terraform output -raw url)"
docker ps --filter name=tf-course-web --format '{{.Names}} {{.Status}}'
terraform apply -var="message=Second version"
curl -s "$(terraform output -raw url)"
docker rm -f tf-course-web
terraform plan
terraform destroy
```

```text
Apply complete! Resources: 3 added, 0 changed, 0 destroyed.
<h1>Built with Terraform</h1>
# docker_container.web must be replaced
<h1>Second version</h1>
# docker_container.web will be created
Destroy complete! Resources: 2 destroyed.
```

**What each line does**

- `curl -s "$(terraform output -raw url)"`: reads the output, and opens this address.
- The second `apply` with a new message **replaces** the container. Containers are not repaired. They are made new.
- `docker rm -f`: somebody deletes the container by hand.
- `terraform plan`: sees it, and wants to create it again.
- `terraform destroy`: deletes only two things, the network and the image. The container is already gone.

## 4.4 Data sources: read, do not create

*Time: about 10 min*

| | `resource` | `data` |
|---|---|---|
| Does | Creates, changes, deletes | **Only reads** |
| Address | `local_file.x` | `data.local_file.x` |
| After `destroy` | Gone | The real thing is still there |
| When is it read? | | During plan. During apply, if it depends on something that is new or will change |

**When do you use it?**

- You need the ID of something that another team created.
- You need a value that changes, such as the newest system image.
- You want to read a file, a web address, or a value from a vault.

```hcl
# fragment
data "oci_core_images" "linux" {
  compartment_id           = var.tenancy_id
  operating_system         = "Oracle Linux"
  operating_system_version = "9"
  shape                    = "VM.Standard.E5.Flex"
  sort_by                  = "TIMECREATED"
  sort_order               = "DESC"
}
```

The newest image is then `data.oci_core_images.linux.images[0].id`.

> **Trap.** "Newest" can change tomorrow. Then the plan wants to replace your server. Use a fixed ID in production, or `ignore_changes` ([Module 6](06-dependencies-lifecycle-provisioners.md)).

## Lab 4C: Read a file, a folder and a program

> **Time:** about 25 min
>
> **What we do:** You use three data sources: a file, a zip archive and a small program.
>
> **Why:** You learn the difference between *reading* and *managing* without a cloud.
>
> **How:** With the providers `local`, `archive` and `external`.
>
> **You are done when:** After `destroy` the original files still exist.

```bash
mkdir -p ~/tf-course/lab-4c/app && cd ~/tf-course/lab-4c
echo '{"team":"platform","size":3}' > team.json
echo 'print("hello")' > app/main.py
```

```hcl
# main.tf
terraform {
  required_providers {
    local = {
      source  = "hashicorp/local"
      version = "~> 2.5"
    }
    archive = {
      source  = "hashicorp/archive"
      version = "~> 2.4"
    }
    external = {
      source  = "hashicorp/external"
      version = "~> 2.3"
    }
  }
}

data "local_file" "team" {
  filename = "${path.module}/team.json"
}

data "archive_file" "app" {
  type        = "zip"
  source_dir  = "${path.module}/app"
  output_path = "${path.module}/app.zip"
}

data "external" "computer" {
  program = ["bash", "-c", "echo \"{\\\"system\\\":\\\"$(uname)\\\"}\""]
}

locals {
  team = jsondecode(data.local_file.team.content)
}

output "summary" {
  value = {
    team     = local.team.team
    size     = local.team.size
    system   = data.external.computer.result.system
    zip_hash = data.archive_file.app.output_base64sha256
  }
}
```

**The important lines**

- `data "local_file"`: reads a file. If it does not exist, the plan fails.
- `jsondecode(...)`: makes a Terraform object from JSON text. `jsonencode` is the other direction.
- `data "archive_file"`: makes a zip file, for example for a cloud function.
- `data "external"`: starts a program that prints JSON with text values. It is an emergency exit for things without a provider. Use it rarely, because it runs at **every plan**.

```bash
terraform init
terraform apply
terraform state list
terraform destroy
ls
```

```text
  "size" = 3
  "team" = "platform"
data.archive_file.app
data.external.computer
data.local_file.team
team.json
```

The state shows data sources with the prefix `data.`. After `destroy`, your files are still there.

## 4.5 How to read provider documentation

*Time: about 15 min*

Nobody knows all resources by heart. The skill is to find the answer fast. Open [registry.terraform.io](https://registry.terraform.io/), search the provider, and click *Documentation*. Choose **your version** at the top.

Each resource page has the same order:

| Part | What you find |
|---|---|
| Example Usage | Copy it, and make it smaller |
| Argument Reference | *Required* and *Optional*. Look for "forces new resource" or "cannot be updated" |
| Attributes Reference | What you can read afterwards |
| Import | Which ID the import needs |
| Timeouts | How long Terraform waits |

In the OCI provider, some arguments say **(Updatable)**. All others replace the resource when you change them. Read this before you change something in production.

**Without internet:** `terraform providers schema -json | jq` prints every argument of the installed providers.

## 4.6 Special functions and mirrors

*Time: about 10 min*

**Provider functions.** From version 1.8, providers can bring their own functions. You call them with `provider::NAME::FUNCTION()`, for example `provider::local::direxists("app")`.

**No internet at work?** Large companies often block the registry:

| Way | What it is |
|---|---|
| Filesystem mirror | `terraform providers mirror ./folder` downloads everything. Copy the folder to the closed network |
| Network mirror | A web server in the company with the same content |
| Private registry | HCP Terraform or another product, also for own modules |

You choose the way in `~/.terraformrc` with a `provider_installation` block.

**Development.** Go programmers can write their own provider with the *Terraform Plugin Framework*. Do this only if no provider exists for your system.

## Common problems

*Time: about 5 min*

| You see | Reason | Fix |
|---|---|---|
| `does not match configured version constraint` | Rule and lock file do not fit | `terraform init -upgrade` |
| `Could not retrieve the list of available versions` | Wrong source, or no network | Check the spelling, a proxy or a mirror |
| `the cached package ... does not match any of the checksums` | The lock file was made on another system | `terraform providers lock -platform=...` |
| `Invalid provider configuration` | Required settings are missing | Read the provider page |
| Docker: `Cannot connect to the Docker daemon` | Docker is not running | Start it. Is your user in the group `docker`? |
| Docker: `port is already allocated` | Another program uses 8080 | `-var=port=8081` |

## Key points to remember

*Time: about 5 min*

- Core plans, providers talk to APIs.
- `~> 4.2`: only the last number may grow.
- Rules in `required_providers`, exact version in the lock file. Commit both.
- `init -upgrade` changes the lock file.
- A second region needs an `alias`.
- `data` reads. It never creates or deletes.

## Skill check

*Time: about 10 min*

1. Which versions does `~> 2.3.1` allow?
2. What is the difference between `required_providers` and a `provider` block?
3. A new colleague runs `init`. How do they get the same provider version as you?
4. How do you create a bucket in a second region in the same configuration?
5. Does `terraform destroy` delete what a data source found?
6. What does the namespace in `oracle/oci` tell you?
7. Why is "newest image" dangerous in production?
8. What does `terraform init -lockfile=readonly` protect you from?

<details>
<summary>Answers</summary>

1. 2.3.1 and newer, but below 2.4.0.
2. The first says which plug-in and version to install. The second gives settings, such as a region.
3. From the committed lock file.
4. A second `provider "oci"` block with `alias` and the other region, and `provider = oci.NAME` in the resource.
5. No. Data sources only read.
6. Who publishes the provider: Oracle.
7. The answer can change, and then the plan wants to replace the server.
8. A silent change of provider versions, for example in a pipeline.

</details>

## References

- [Providers](https://developer.hashicorp.com/terraform/language/providers)
- [Dependency lock file](https://developer.hashicorp.com/terraform/language/files/dependency-lock)
- [Data sources](https://developer.hashicorp.com/terraform/language/data-sources)
- [Version constraints](https://developer.hashicorp.com/terraform/language/expressions/version-constraints)
- [Provider kreuzwerker/docker](https://registry.terraform.io/providers/kreuzwerker/docker/latest/docs)
