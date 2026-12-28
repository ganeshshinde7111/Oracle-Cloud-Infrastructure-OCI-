# Module 8: Remote state, locking and workspaces

**Level:** Intermediate · **Cost:** Free. Lab 8D fits the Always Free limits of OCI

Previous: [Module 7: State](07-state.md) · [Course home](README.md) · Next: [Module 9: Import, refactoring, drift and recovery](09-import-refactoring-drift-recovery.md)

> **Before you start.** You need [Module 7](07-state.md). Lab 8A needs Docker. Lab 8D needs your OCI account from [Module 0](00-setup-tools-accounts-and-cost.md).

## Learning objectives

After this module you can:

- Move a state from your disk to a remote backend, and back
- Explain locking, and what to do when a lock stays
- Store the state in OCI Object Storage with versions and locking
- Read values from another state
- Use workspaces, and say when they are the wrong tool

## Time plan

**Total time.** First round: **3 h 25 min** in 3 sessions

| Part | Time | Round | Session |
|---|---|---|---|
| Start from zero | 15 min | First | 1 |
| 8.1 Backends | 15 min | First | 1 |
| Lab 8A: From your disk to a database | 40 min | First | 1 |
| Lab 8B: Meet the lock | 25 min | First | 2 |
| 8.2 Read another state | 10 min | First | 2 |
| Lab 8C: Two configurations, one value | 25 min | First | 2 |
| 8.3 Workspaces | 10 min | First | 2 |
| Lab 8D: State in OCI Object Storage | 45 min | First | 3 |
| Common problems | 5 min | First | 3 |
| Key points to remember | 5 min | First | 3 |
| Skill check | 10 min | First | 3 |

The times are estimates for a first try. [How to use them](README.md#how-much-time-you-need).

## Start from zero

*Time: about 15 min*

### The problem

Anna and Ben work on the same network. The state is on Anna's laptop. Ben has no state, so his Terraform wants to create everything again. They send the file by mail. Then both apply at the same time, and one state overwrites the other. Now three servers are in nobody's notebook.

### The idea

Put the notebook in **one place** that everybody can reach, and put a **lock** on the door. Only one person can write at a time.

| Word | Meaning | Comparison |
|---|---|---|
| **Backend** | Where the state is stored | The shelf for the notebook |
| **Local backend** | A file in your folder. The default | The notebook in your bag |
| **Remote backend** | A shared place: Object Storage, a database, HCP Terraform | The notebook in the office safe |
| **Locking** | One writer at a time | The key to a single toilet |
| **Versioning** | Old copies are kept | A copy of each page |
| **Workspace** | A second state for the same code | A second notebook, with the same recipe |

![Two people apply at the same time: the lock makes one of them wait](images/lock.gif)

1. Anna starts `apply`. Terraform writes a lock.
2. Ben starts `apply`. He sees the lock, and gets an error or waits.
3. Anna's changes are done. The new state is saved.
4. The lock is removed.
5. Ben tries again, and reads the **new** state.

## 8.1 Backends

*Time: about 15 min*

```hcl
# fragment
terraform {
  backend "oci" {
    bucket    = "tf-state"
    namespace = "mynamespace"
    key       = "network/prod.tfstate"
    region    = "eu-frankfurt-1"
  }
}
```

| Backend | Stores in | Locking |
|---|---|---|
| `local` | A file | Yes, on this computer |
| `oci` | OCI Object Storage | Yes, a lock object next to the state. Since version 1.12 |
| `s3` | Amazon S3 | Yes, with `use_lockfile = true`. The older way with DynamoDB is deprecated |
| `azurerm` | Azure Blob Storage | Yes, a lease on the blob |
| `gcs` | Google Cloud Storage | Yes |
| `pg` | PostgreSQL | Yes |
| `http` | A web service, for example GitLab | If the service supports it |
| `kubernetes` | A Secret | Yes |
| `consul` | Consul | Yes |
| `cos`, `oss` | Tencent and Alibaba Cloud | Yes |
| `remote`, or the `cloud` block | HCP Terraform | Yes |

**Four facts about the backend block**

1. There is only one for each configuration.
2. It accepts **no variables**. The backend is read before variables exist.
3. After a change you must run `terraform init`. `-migrate-state` copies the state to the new place, and `-reconfigure` ignores the old one.
4. Never write keys into it. They would be stored in `.terraform/` and in plan files.

**Partial configuration.** Leave out what is different for each environment, and give it at `init`:

```bash
# fragment
terraform init -backend-config=prod.backend.hcl
terraform init -backend-config="key=network/test.tfstate"
```

## Lab 8A: From your disk to a database

> **Time:** about 40 min
>
> **What we do:** You start PostgreSQL in Docker, and move an existing state into it.
>
> **Why:** It shows every step of a migration without a cloud account.
>
> **How:** With the backend `pg`.
>
> **You are done when:** The local state file is empty, and `state list` still works.

```bash
mkdir -p ~/tf-course/lab-8a && cd ~/tf-course/lab-8a
docker run -d --name tf-course-pg -e POSTGRES_PASSWORD=labonly -p 5433:5432 postgres:17-alpine
sleep 8
```

- `docker run -d`: starts a database server in the background. `sleep 8` gives it time to start. `-p 5433:5432` makes it reachable at port 5433 of your computer. The password is only for this lab.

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

resource "random_pet" "server" {}
```

```bash
terraform init
terraform apply
terraform state list
```

The state is now on your disk. Next, add a file with the backend:

```hcl
# backend.tf
terraform {
  backend "pg" {}
}
```

- `backend "pg" {}` is empty. The address with the password comes from an environment variable, so it is not in the code.

```bash
export PG_CONN_STR="postgres://postgres:labonly@localhost:5433/postgres?sslmode=disable"
terraform plan
terraform init -migrate-state
terraform state list
ls -l terraform.tfstate
docker exec tf-course-pg psql -U postgres -c "select name, length(data) from terraform_remote_state.states;"
terraform plan
```

```text
Error: Backend initialization required, please run "terraform init"
Do you want to copy existing state to the new backend?
Successfully configured the backend "pg"!
random_pet.server
 default |
No changes. Your infrastructure matches the configuration.
```

**What each line does**

- `terraform plan`: fails, because the backend changed. Terraform protects you.
- `init -migrate-state`: asks if it may copy the state. Answer `yes`.
- `ls -l terraform.tfstate`: the local file has the size 0. The old content is in `terraform.tfstate.backup`. **Delete both after a successful migration**, because the backup has your secrets.
- `docker exec ... psql`: looks into the table. The state is one row with the name `default`.

Clean up:

```bash
terraform destroy
docker rm -f tf-course-pg
unset PG_CONN_STR
```

## Lab 8B: Meet the lock

> **Time:** about 25 min
>
> **What we do:** You start a slow `apply`, and try a second one at the same time.
>
> **Why:** You will see this message at work. Then you know what to do.
>
> **How:** `time_sleep` holds the lock for 20 seconds. The local backend is enough.
>
> **You are done when:** The second run waits with `-lock-timeout`, and then succeeds.

```bash
mkdir -p ~/tf-course/lab-8b && cd ~/tf-course/lab-8b
```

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

resource "time_sleep" "slow" {
  create_duration = "20s"
}
```

There is no `backend` block, so this lab uses the local backend. It locks too, but only on this computer.

```bash
terraform init
terraform apply -auto-approve > first.log 2>&1 &
sleep 6
cat .terraform.tfstate.lock.info; echo
terraform plan
terraform plan -lock-timeout=60s
wait
terraform destroy
```

```text
Error: Error acquiring the state lock
Lock Info:
  ID:
  Operation: OperationTypeApply
  Who:
No changes. Your infrastructure matches the configuration.
```

**What each line does**

- `... > first.log 2>&1 &`: runs in the background. `&` gives you the prompt back at once.
- `.terraform.tfstate.lock.info`: the lock of the local backend is a small file. In OCI it is an object with the ending `.lock`.
- The first `plan` fails immediately, and shows **who** holds the lock and since when. Not every backend can show this. PostgreSQL, for example, shows your own request.
- `-lock-timeout=60s`: tries again for up to 60 seconds. Good for pipelines.
- `wait`: waits for the background job.

**A lock that stays.** If Terraform is killed in the middle, the lock can stay. Do this, in this order:

1. Read `Who` and `Created` in the message. **Ask this person.** Is a pipeline still running?
2. Only if you are sure that nothing runs: `terraform force-unlock LOCK_ID`.
3. Run a plan, and check if the last run stopped in the middle.

Never switch locking off with `-lock=false` to get rid of the message.

## 8.2 Read another state

*Time: about 10 min*

The network team owns the network. The application team needs the ID of the subnet. Two ways:

```hcl
# fragment
data "terraform_remote_state" "network" {
  backend = "oci"
  config = {
    bucket    = "tf-state"
    namespace = "mynamespace"
    key       = "network/prod.tfstate"
    region    = "eu-frankfurt-1"
  }
}

resource "oci_core_instance" "app" {
  # ...
  create_vnic_details {
    subnet_id = data.terraform_remote_state.network.outputs.app_subnet_id
  }
}
```

| Way | Good | Bad |
|---|---|---|
| `terraform_remote_state` | Simple. Reads only root **outputs** | The reader needs access to the **whole** state file, with all its secrets |
| A normal data source, such as `oci_core_subnets` with a name or tag | No access to the state is needed. Works also for things that were not built with Terraform | A fixed naming rule is needed |

For different teams, the second way is usually better. A third way is a small store for values, for example a parameter or secret in a vault.

## Lab 8C: Two configurations, one value

> **Time:** about 25 min
>
> **What we do:** The first configuration builds a "network", and the second one reads its output.
>
> **Why:** You learn to split a large project into parts that talk to each other.
>
> **How:** With the local backend, so without a cloud.
>
> **You are done when:** The second configuration shows the value of the first one.

```bash
mkdir -p ~/tf-course/lab-8c/network ~/tf-course/lab-8c/app && cd ~/tf-course/lab-8c
```

```hcl
# network/main.tf
terraform {
  backend "local" {
    path = "../states/network.tfstate"
  }
}

resource "terraform_data" "network" {
  input = { cidr = "10.0.0.0/16", name = "main" }
}

output "cidr" {
  value = terraform_data.network.output.cidr
}
```

```hcl
# app/main.tf
data "terraform_remote_state" "network" {
  backend = "local"
  config = {
    path = "../states/network.tfstate"
  }
}

output "app_subnet" {
  value = cidrsubnet(data.terraform_remote_state.network.outputs.cidr, 8, 2)
}
```

```bash
cd network && terraform init && terraform apply && cd ..
cd app && terraform init && terraform apply && cd ..
cd app && terraform destroy && cd ../network && terraform destroy
```

```text
cidr = "10.0.0.0/16"
app_subnet = "10.0.2.0/24"
```

- `path = "../states/network.tfstate"`: the local backend can store the file in another place.
- `outputs.cidr`: only root outputs are visible, nothing else.
- Order: build the network first, and delete it last. Terraform does not know the connection between the two folders. **You** must know it.

## 8.3 Workspaces

*Time: about 10 min*

A **CLI workspace** is a second state for the same code:

| Command | What it does |
|---|---|
| `terraform workspace list` | Shows all. The star marks the current one |
| `terraform workspace new test` | Creates one, and goes there |
| `terraform workspace select test` | Changes. With `-or-create`, it creates a missing one |
| `terraform workspace show` | Prints the name |
| `terraform workspace delete test` | Deletes an empty one |

In the code, `terraform.workspace` gives the name. The first workspace is called `default`, and cannot be deleted.

**Good for:** short copies of the same thing, such as a test copy for a branch.

**Not good for: development and production.** Both use the same backend, the same permissions and the same code. One forgotten `workspace select`, and you destroy production. You do not see the current workspace in the prompt. Use separate folders and separate backends instead ([Module 11](11-project-structure-and-environments.md)).

> **Do not mix up:** a workspace in **HCP Terraform** is something else. There, it is a complete unit with its own state, variables, permissions and history ([Module 20](20-hcp-terraform-and-opentofu.md)).

## Lab 8D: State in OCI Object Storage

> **Time:** about 45 min
>
> **Needs:** an OCI account. The size is far below the Always Free limit.
>
> **What we do:** You create a private bucket with versions, and use it as a backend with locking.
>
> **Why:** This is the standard for teams on Oracle Cloud.
>
> **How:** One small configuration creates the bucket, and a second one uses it.
>
> **You are done when:** The state is in the bucket, and an old version of it can be restored.

**The chicken and egg problem:** the bucket for the state must exist before the state can be stored in it. So a small configuration with a **local** state creates it. This is called *bootstrap*.

```bash
source ~/tf-course/env.sh
mkdir -p ~/tf-course/lab-8d/bootstrap ~/tf-course/lab-8d/app && cd ~/tf-course/lab-8d
```

```hcl
# bootstrap/main.tf
terraform {
  required_providers {
    oci = {
      source  = "oracle/oci"
      version = "~> 10.0"
    }
  }
}

provider "oci" {
  region = var.region
}

variable "region" { type = string }
variable "compartment_id" { type = string }

data "oci_objectstorage_namespace" "this" {
  compartment_id = var.compartment_id
}

resource "oci_objectstorage_bucket" "state" {
  compartment_id = var.compartment_id
  namespace      = data.oci_objectstorage_namespace.this.namespace
  name           = "tf-course-state"
  access_type    = "NoPublicAccess"
  versioning     = "Enabled"

  lifecycle {
    prevent_destroy = false # set this to true in real projects
  }
}

resource "oci_objectstorage_object_lifecycle_policy" "state" {
  namespace = data.oci_objectstorage_namespace.this.namespace
  bucket    = oci_objectstorage_bucket.state.name

  rules {
    name        = "delete-old-versions"
    action      = "DELETE"
    is_enabled  = true
    target      = "previous-object-versions"
    time_amount = 90
    time_unit   = "DAYS"
  }
}

output "backend" {
  value = <<-EOT
    bucket    = "${oci_objectstorage_bucket.state.name}"
    namespace = "${data.oci_objectstorage_namespace.this.namespace}"
    region    = "${var.region}"
  EOT
}
```

**The important lines**

- `access_type = "NoPublicAccess"`: nobody can read it without permission.
- `versioning = "Enabled"`: each change keeps the old version. This is your way back.
- `oci_objectstorage_object_lifecycle_policy`: old versions are deleted after 90 days. The service itself needs a policy for this: `Allow service objectstorage-<region> to manage object-family in compartment tf-course`. Without it, leave out this resource.
- `output "backend"`: prints the settings for the next step.

```hcl
# app/main.tf
terraform {
  required_providers {
    random = {
      source  = "hashicorp/random"
      version = "~> 3.6"
    }
  }

  backend "oci" {
    key = "lab-8d/app.tfstate"
  }
}

resource "random_pet" "server" {}
```

```bash
cd bootstrap
terraform init && terraform apply
terraform output -raw backend > ../app/state.backend.hcl
cd ../app
terraform init -backend-config=state.backend.hcl
terraform apply
oci os object list --bucket-name tf-course-state --query 'data[].name'
oci os object list-object-versions --bucket-name tf-course-state --query 'data[].{name:name,version:"version-id"}' --output table
```

**What each line does**

- `terraform output -raw backend > ...`: writes the settings of the backend into a file. No secret is in it.
- `init -backend-config=...`: the partial configuration gets its missing parts. The backend logs in with `~/.oci/config`, like the provider.
- `oci os object list`: shows `lab-8d/app.tfstate`. While an apply runs, you also see `lab-8d/app.tfstate.lock`.
- `list-object-versions`: one line for each version. To go back, download an old version, check it, and use `terraform state push`.

**The permissions.** A pipeline needs only the objects in this bucket:

```text
# reading only
Allow group tf-pipeline to read buckets in compartment tf-course where target.bucket.name = 'tf-course-state'
Allow group tf-pipeline to manage objects in compartment tf-course where target.bucket.name = 'tf-course-state'
```

**Clean up** in this order: first the application, then the bucket. A bucket with old versions cannot be deleted, so remove them first:

```bash
terraform destroy
oci os object bulk-delete-versions --bucket-name tf-course-state --force
cd ../bootstrap && terraform destroy
```

## Common problems

*Time: about 5 min*

| You see | Reason | Fix |
|---|---|---|
| `Variables may not be used here` in the backend | The backend is read first | `-backend-config` |
| `Backend configuration changed` | You changed the block | `init -migrate-state` to copy, or `-reconfigure` to ignore the old one |
| `Error acquiring the state lock` | Somebody works, or a run crashed | Ask, then `force-unlock` |
| `Workspace "x" doesn't exist` | A new backend, or a typing mistake | `terraform workspace select -or-create x` |
| `BucketNotEmpty` | Old versions are in the bucket | `bulk-delete-versions` |

## Key points to remember

*Time: about 5 min*

- Teams need: remote, locked, versioned, encrypted, private.
- The backend block takes no variables. Use partial configuration.
- `-migrate-state` copies. `-reconfigure` does not.
- Ask before `force-unlock`.
- CLI workspaces are for copies, not for production.
- The bucket for the state comes from a small bootstrap configuration.

## Skill check

*Time: about 10 min*

1. What happens if two people apply at the same time without locking?
2. Why can you not write `bucket = var.bucket` in a backend block?
3. You change from `local` to `oci`. Which command moves the state?
4. When is `terraform force-unlock` allowed?
5. What can `terraform_remote_state` read?
6. Why is it a security problem to give a team access to another team's state?
7. Give one good and one bad use of CLI workspaces.
8. Which three settings does a state bucket need?

<details>
<summary>Answers</summary>

1. Both read the same old state, and the second save overwrites the first one. Resources get lost from the state.
2. The backend is loaded before variables are evaluated.
3. `terraform init -migrate-state`.
4. When you are sure that no run is active, normally after you asked the person in the lock message.
5. Only the root outputs. But the reader needs access to the complete file.
6. The state has all attributes in plain text, also passwords.
7. Good: a short copy for a test branch. Bad: development and production.
8. No public access, versioning, and limited permissions. Encryption is on by default in OCI, and you can use your own key.

</details>

## References

- [Backend configuration](https://developer.hashicorp.com/terraform/language/backend)
- [Backend type: oci](https://developer.hashicorp.com/terraform/language/backend/oci)
- [State locking](https://developer.hashicorp.com/terraform/language/state/locking)
- [Workspaces](https://developer.hashicorp.com/terraform/language/state/workspaces)
- [Object Storage versioning (Oracle)](https://docs.oracle.com/en-us/iaas/Content/Object/Tasks/usingversioning.htm)
