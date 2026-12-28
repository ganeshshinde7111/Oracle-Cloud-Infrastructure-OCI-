# Module 14: OCI IAM, database and secrets

**Level:** Intermediate to advanced · **Cost:** Free. The larger database is marked

Previous: [Module 13: OCI compute and storage](13-oci-compute-and-storage.md) · [Course home](README.md) · Next: [Module 15: OKE and OCI Resource Manager](15-oke-and-resource-manager.md)

> **Before you start.** You need [Module 12](12-oci-provider-and-network.md) and [Module 6](06-dependencies-lifecycle-provisioners.md) (ephemeral values). Load your settings with `source ~/tf-course/env.sh`. Your user must be allowed to create policies, for example as an administrator of your own account.

## Learning objectives

After this module you can:

- Write IAM policies as code, with the smallest rights
- Give servers and pipelines an identity without a key
- Create a database with a password that never appears in Terraform
- Limit costs with budgets and quotas
- Decide where a secret should live

## Time plan

**Total time.** First round: **2 h 50 min** in 2 sessions · Extra cost: **1 h**

| Part | Time | Round | Session |
|---|---|---|---|
| Start from zero | 10 min | First | 1 |
| 14.1 Policies | 15 min | First | 1 |
| Lab 14A: Rights, budget and quota | 45 min | First | 1 |
| 14.2 Where does a secret live? | 15 min | First | 1 |
| Lab 14B: A free database without a visible password | 50 min | First | 2 |
| 14.3 Databases with Terraform: what to know | 15 min | First | 2 |
| Lab 14C: MySQL HeatWave with high availability | 1 h | Extra cost | – |
| Common problems | 5 min | First | 2 |
| Key points to remember | 5 min | First | 2 |
| Skill check | 10 min | First | 2 |

The times are estimates for a first try. [How to use them](README.md#how-much-time-you-need).

## Start from zero

*Time: about 10 min*

### The problem

Three questions decide if a cloud is safe: **Who** may do **what**, and **where**? And where are the passwords? In many companies the honest answer is: everybody is an administrator, and the password is in a chat.

### The idea

| OCI word | Meaning | Comparison |
|---|---|---|
| **User** | A person | An employee |
| **Group** | Several users with the same job | A department |
| **Dynamic group** | Servers or functions, chosen by a rule | "All cars with a red number plate" |
| **Policy** | A sentence that allows something | The house rules at the door |
| **Compartment** | A folder for resources | A room |
| **Identity domain** | A container with users and groups, and login rules | The personnel office |
| **Vault** | A safe for keys and passwords | The safe |

A policy is an English sentence:

```text
Allow group Developers to manage instance-family in compartment dev
      WHO                WHAT      ON WHAT            WHERE
```

**Without a policy, everything is forbidden.** There is no "deny" by default to write. You only allow.

## 14.1 Policies

*Time: about 15 min*

**Four verbs, from weak to strong**

| Verb | Allows |
|---|---|
| `inspect` | See the list, without details |
| `read` | See details, and read data |
| `use` | Work with existing things: start, stop, attach |
| `manage` | Everything, also create and delete |

**Resource families:** `all-resources`, `virtual-network-family`, `instance-family`, `volume-family`, `object-family`, `database-family`, `cluster-family`, `secret-family`.

**Conditions** make it smaller:

```text
Allow group Backup to manage objects in compartment prod where target.bucket.name = 'backups'
Allow group Ops to manage instances in compartment prod where request.permission != 'INSTANCE_DELETE'
```

**Rules**

- A policy lives in a compartment. It can speak only about this compartment and the ones below.
- Rights are inherited: what you may do in a compartment, you may do in all compartments inside it.
- Users, groups and policies can be **changed only in the home region**. If you work in another region, use a second provider with an alias.
- If your group is in an identity domain that is not *Default*, write `group 'DomainName'/'GroupName'`.

## Lab 14A: Rights, budget and quota

> **Time:** about 45 min
>
> **Needs:** an OCI account. IAM, budgets and quotas have no price.
>
> **What we do:** You create a compartment with a small set of rules, an identity for servers, a budget, and a hard limit.
>
> **Why:** This is the first thing that a professional builds in a new account.
>
> **How:** Policies come from a list. Budget and quota are one resource each.
>
> **You are done when:** You find all of it in the Console under *Identity* and *Billing*.

```bash
source ~/tf-course/env.sh
mkdir -p ~/tf-course/lab-14a && cd ~/tf-course/lab-14a
```

```hcl
# main.tf
terraform {
  required_providers {
    oci = {
      source  = "oracle/oci"
      version = "~> 10.0"
    }
  }
}

variable "region" { type = string }
variable "tenancy_id" { type = string }
variable "compartment_id" { type = string }

variable "email" {
  description = "Mail address for the budget alarm"
  type        = string
}

provider "oci" {
  region = var.region
}

# IAM can be changed only in the home region
data "oci_identity_region_subscriptions" "all" {
  tenancy_id = var.tenancy_id
}

provider "oci" {
  alias  = "home"
  region = one([for r in data.oci_identity_region_subscriptions.all.region_subscriptions : r.region_name if r.is_home_region])
}

resource "oci_identity_compartment" "sandbox" {
  provider       = oci.home
  compartment_id = var.compartment_id
  name           = "sandbox"
  description    = "Playground of the Terraform course"
  enable_delete  = true
}

resource "oci_identity_group" "developers" {
  provider       = oci.home
  compartment_id = var.tenancy_id
  name           = "tf-course-developers"
  description    = "Developers of the course"
}

resource "oci_identity_dynamic_group" "servers" {
  provider       = oci.home
  compartment_id = var.tenancy_id
  name           = "tf-course-servers"
  description    = "All servers in the sandbox"
  matching_rule  = "ALL {instance.compartment.id = '${oci_identity_compartment.sandbox.id}'}"
}

resource "oci_identity_policy" "sandbox" {
  provider       = oci.home
  compartment_id = oci_identity_compartment.sandbox.id
  name           = "sandbox-rules"
  description    = "Rules for the sandbox"
  statements = [
    "Allow group ${oci_identity_group.developers.name} to manage instance-family in compartment id ${oci_identity_compartment.sandbox.id}",
    "Allow group ${oci_identity_group.developers.name} to use virtual-network-family in compartment id ${oci_identity_compartment.sandbox.id}",
    "Allow dynamic-group ${oci_identity_dynamic_group.servers.name} to read objects in compartment id ${oci_identity_compartment.sandbox.id}",
  ]
}

resource "oci_budget_budget" "sandbox" {
  provider       = oci.home
  compartment_id = var.tenancy_id
  display_name   = "sandbox"
  amount         = 10
  reset_period   = "MONTHLY"
  target_type    = "COMPARTMENT"
  targets        = [oci_identity_compartment.sandbox.id]
}

resource "oci_budget_alert_rule" "half" {
  provider       = oci.home
  budget_id      = oci_budget_budget.sandbox.id
  display_name   = "half"
  type           = "ACTUAL"
  threshold      = 50
  threshold_type = "PERCENTAGE"
  recipients     = var.email
  message        = "Half of the sandbox budget is used."
}

resource "oci_limits_quota" "sandbox" {
  provider       = oci.home
  compartment_id = var.tenancy_id
  name           = "sandbox-limits"
  description    = "No GPU, and at most 4 OCPUs of E5"
  statements = [
    "zero compute-core quotas /*gpu*/ in compartment tf-course:sandbox",
    "set compute-core quota standard-e5-core-count to 4 in compartment tf-course:sandbox",
  ]
  depends_on = [oci_identity_compartment.sandbox]
}
```

**The important lines**

- `alias = "home"`: the region comes from a data source. So the code works in every account.
- `enable_delete = true`: without it, `destroy` removes the compartment only from the state.
- `matching_rule`: every server in this compartment is a member, also a new one tomorrow. No key is needed.
- `compartment id ...`: the ID in a policy survives a rename of the compartment.
- `oci_budget_alert_rule`: sends a mail at 50% of the real cost.
- `oci_limits_quota`: a **quota** says no. A budget only informs.
- `depends_on`: the text of the quota contains the name of the compartment, not its ID. Terraform cannot see this connection.

```bash
export TF_VAR_email="you@example.com"
terraform init
terraform plan
terraform apply
terraform destroy
```

A new policy needs some seconds until it works. If the next step fails with `404`, wait and run it again. Deleting a compartment takes some minutes, and it can fail if something is still in it.

## 14.2 Where does a secret live?

*Time: about 15 min*

| Place | Good? |
|---|---|
| In a `.tf` file | **Never** |
| In `terraform.tfvars` in Git | **Never** |
| In an environment variable `TF_VAR_...` | Acceptable on your computer. The value can still land in the state |
| In the secret store of the pipeline | Good for logins |
| In OCI Vault, and Terraform knows only the **ID** | **Best** |

**The rule:** let the secret be **created** in the vault, and let the service **read** it from there. Terraform connects both with an ID, and never sees the value.

```mermaid
flowchart LR
  T["Terraform"] -->|"please generate<br/>a password"| V["OCI Vault<br/>secret"]
  T -->|"database,<br/>use secret ID"| D["Database"]
  D -->|reads the password| V
  A["Application"] -->|"reads the password<br/>as instance principal"| V
  T -.->|"only the ID"| S["State"]
```

**How to read it**

1. Terraform orders a random password. The vault makes it.
2. The database gets the ID of the secret, and reads the password itself.
3. The application does the same, with the identity of its server.
4. In the state there is only the ID.

**A trap:** the resource `oci_vault_secret` can also take the value from you, in `secret_content`. Then the value is in the state. And the data source `oci_secrets_secretbundle` writes the value that it **reads** into the state, too. OCI provider 10.1.0 has no ephemeral resources, so there is no way around it.

## Lab 14B: A free database without a visible password

> **Time:** about 50 min, and 10 min of it is waiting
>
> **Needs:** an OCI account. The vault with a software key, the secret and the free database have no price. The database must be in the home region.
>
> **What we do:** You create a vault, a generated password, and an Always Free Autonomous Database that uses it.
>
> **Why:** You see a complete way without any password in code or state.
>
> **How:** With `enable_auto_generation` in the vault and `secret_id` in the database.
>
> **You are done when:** `grep` finds no password in the state, and the database is *Available*.

```bash
source ~/tf-course/env.sh
mkdir -p ~/tf-course/lab-14b && cd ~/tf-course/lab-14b
```

```hcl
# main.tf
terraform {
  required_providers {
    oci = {
      source  = "oracle/oci"
      version = "~> 10.0"
    }
    random = {
      source  = "hashicorp/random"
      version = "~> 3.6"
    }
  }
}

provider "oci" {
  region = var.region
}

variable "region" { type = string }
variable "compartment_id" { type = string }

variable "my_ip" {
  description = "Your public address. Only it may connect to the database."
  type        = string
}

resource "random_id" "suffix" {
  byte_length = 3
}

resource "oci_kms_vault" "this" {
  compartment_id = var.compartment_id
  display_name   = "tf-course"
  vault_type     = "DEFAULT"
}

resource "oci_kms_key" "this" {
  compartment_id      = var.compartment_id
  display_name        = "secrets"
  management_endpoint = oci_kms_vault.this.management_endpoint
  protection_mode     = "SOFTWARE"
  key_shape {
    algorithm = "AES"
    length    = 32
  }
}

resource "oci_vault_secret" "db_admin" {
  compartment_id         = var.compartment_id
  vault_id               = oci_kms_vault.this.id
  key_id                 = oci_kms_key.this.id
  secret_name            = "db-admin-${random_id.suffix.hex}"
  enable_auto_generation = true
  secret_generation_context {
    generation_type     = "PASSPHRASE"
    generation_template = "DBAAS_DEFAULT_PASSWORD"
    passphrase_length   = 24
  }
}

resource "oci_database_autonomous_database" "this" {
  compartment_id              = var.compartment_id
  db_name                     = "course${random_id.suffix.hex}"
  display_name                = "tf-course"
  db_workload                 = "OLTP"
  is_free_tier                = true
  compute_model               = "ECPU"
  compute_count               = 2
  data_storage_size_in_gb     = 20
  secret_id                   = oci_vault_secret.db_admin.id
  secret_version_number       = 1
  whitelisted_ips             = [var.my_ip]
  is_mtls_connection_required = false
  freeform_tags               = { project = "tf-course" }

  lifecycle {
    prevent_destroy = false # set this to true for real data
    ignore_changes  = [compute_count, data_storage_size_in_gb, db_version]
  }
}

output "database_state" {
  value = oci_database_autonomous_database.this.state
}

output "secret_id" {
  value = oci_vault_secret.db_admin.id
}
```

**The important lines**

- `protection_mode = "SOFTWARE"`: this kind of key is free. `HSM` keys are in special hardware, and 20 versions are free.
- `enable_auto_generation` with `PASSPHRASE`: the vault makes the password.
- `secret_name` with a random suffix: a deleted secret waits some days before it really disappears. Until then the old name is not free.
- `is_free_tier = true`: Always Free. The service decides the size itself, so we ignore small differences.
- `secret_id`: the database reads the password itself. There is no `admin_password` in the code.
- `whitelisted_ips`: the database has a public address, but only your own address may connect. In a company, use a private endpoint with `subnet_id` and `nsg_ids`.

```bash
export TF_VAR_my_ip="$(curl -s https://ifconfig.me)"
terraform init
terraform validate
terraform apply
terraform output database_state
grep -ci password terraform.tfstate
SECRET=$(oci secrets secret-bundle get --secret-id "$(terraform output -raw secret_id)" --query 'data."secret-bundle-content".content' --raw-output | base64 -d)
echo "The password has ${#SECRET} characters"
terraform destroy
```

- The database takes some minutes.
- `grep -ci password`: finds only names of fields, not a value. Look at the lines to be sure.
- `oci secrets secret-bundle get`: **you** can read the secret, because your user may. The last line prints only the length, not the value.
- `destroy`: vault, key and secret are not deleted at once. They get the state *pending deletion* for some days. This protects you from mistakes. The vault has no price in this time.

If the database service cannot read the secret (`NotAuthorizedOrNotFound`), it needs a dynamic group and a policy: `Allow dynamic-group ... to read secret-family in compartment tf-course`. The page of the service shows the matching rule.

## 14.3 Databases with Terraform: what to know

*Time: about 15 min*

| Service | Resource | Notes |
|---|---|---|
| Autonomous Database | `oci_database_autonomous_database` | Two are Always Free |
| MySQL HeatWave | `oci_mysql_mysql_db_system` | One small system is Always Free. Others cost by the hour |
| PostgreSQL | `oci_psql_db_system` | Paid |
| Base Database (Oracle on a VM) | `oci_database_db_system` | Paid. Creation takes more than one hour |

**Rules for everything with data**

1. `prevent_destroy = true`, and the deletion protection of the service, if it has one.
2. Read in the documentation which arguments **force a replacement**. A new subnet can mean a new, empty database.
3. Backups with a copy in a second region. Test the restore.
4. Do **not** create tables or users with Terraform in the same project. Use a migration tool such as Liquibase or Flyway.
5. Terraform creates the system. The data has its own life.
6. A long creation can end in a time-out. Set `timeouts { create = "120m" }`.

## Lab 14C: MySQL HeatWave with high availability

> **Time:** about 1 h, and 20 min of it is waiting
>
> **Needs:** an OCI account. This lab costs money while its resources exist. Look at the price list first, and delete it on the same day.
>
> **What we do:** You create a private MySQL system with backups, and look at what high availability changes.
>
> **Why:** You learn to read cost and risk of one argument.
>
> **How:** With the network from Lab 12A.
>
> **You are done when:** You can say which argument doubles the price, and why.

```bash
source ~/tf-course/env.sh
mkdir -p ~/tf-course/lab-14c && cd ~/tf-course/lab-14c
cp -r ../lab-12a/modules .
```

```hcl
# main.tf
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
variable "tenancy_id" { type = string }
variable "compartment_id" { type = string }

variable "admin_password" {
  description = "8 to 32 characters, with large and small letters, digits and special characters"
  type        = string
  sensitive   = true
}

variable "highly_available" {
  type    = bool
  default = false
}

data "oci_identity_availability_domains" "all" {
  compartment_id = var.tenancy_id
}

module "network" {
  source         = "./modules/network"
  compartment_id = var.compartment_id
  name           = "mysql"
  subnets        = { db = { number = 2 } }
}

resource "oci_mysql_mysql_db_system" "this" {
  compartment_id          = var.compartment_id
  availability_domain     = data.oci_identity_availability_domains.all.availability_domains[0].name
  subnet_id               = module.network.subnet_ids["db"]
  display_name            = "tf-course"
  shape_name              = "MySQL.2"
  is_highly_available     = var.highly_available
  admin_username          = "admin"
  admin_password          = var.admin_password
  data_storage_size_in_gb = 50

  backup_policy {
    is_enabled        = true
    retention_in_days = 7
    pitr_policy {
      is_enabled = true
    }
  }

  deletion_policy {
    automatic_backup_retention = "DELETE"
    final_backup               = "SKIP_FINAL_BACKUP"
    is_delete_protected        = false
  }

  lifecycle {
    ignore_changes = [admin_password]
  }
}
```

- `is_highly_available`: three copies instead of one. The price is about three times as high.
- `pitr_policy`: you can go back to a point in time, not only to the last backup.
- `deletion_policy`: for a lab, everything can go. In production: `is_delete_protected = true`, and `final_backup = "REQUIRE_FINAL_BACKUP"`.
- `admin_password`: this service needs the value here, so it **is in the state**. Change the password after the creation. `ignore_changes` keeps Terraform calm.

```bash
read -rsp "Password: " TF_VAR_admin_password && export TF_VAR_admin_password
terraform init && terraform plan
terraform apply
terraform plan -var=highly_available=true
terraform destroy
```

- `read -rsp`: asks for the password without showing it, and without writing it into the history of the shell.
- The last plan shows what a change to high availability would do. Is it `~` or `-/+`?

## Common problems

*Time: about 5 min*

| You see | Reason | Fix |
|---|---|---|
| `Please go to your home region` | You change IAM in another region | Provider with alias `home` |
| `404` directly after a new policy | It is not active everywhere yet | Wait some seconds, run again |
| `Compartment is not empty` | Something is still in it | Search with `oci search` ([Module 0](00-setup-tools-accounts-and-cost.md#05-the-clean-up-routine-for-oci)) |
| `Secret name already exists` | The old one waits for its deletion | Another name |
| `The Always Free Autonomous Database limit` | You have two already | Delete one, or use a paid one |
| The policy is right, but nothing works | The group is in another identity domain | `group 'Domain'/'Group'` |

## Key points to remember

*Time: about 5 min*

- Without a policy, everything is forbidden.
- `inspect`, `read`, `use`, `manage`.
- Dynamic groups instead of keys for machines.
- Budget informs, quota stops.
- Secrets: generate in the vault, pass the ID.
- Everything with data gets `prevent_destroy` and a tested backup.

## Skill check

*Time: about 10 min*

1. Write a policy: the group `Net` may manage networks in the compartment `prod`.
2. What is a dynamic group?
3. Why do we need a provider with the alias `home`?
4. What is the difference between a budget and a quota?
5. Where is the password if you use `secret_content` with a variable?
6. Which verb allows starting and stopping, but not deleting?
7. Why should Terraform not create the tables of a database?
8. An argument of your database "forces replacement". What do you do before `apply`?

<details>
<summary>Answers</summary>

1. `Allow group Net to manage virtual-network-family in compartment prod`
2. A group of resources, such as servers, chosen by a rule. They can use the API without a key.
3. IAM resources can be changed only in the home region.
4. A budget sends a message. A quota prevents the creation.
5. In the vault, and also in plain text in the state.
6. `use`.
7. Tables change with the application and hold data. Migration tools do this step by step. Terraform could delete them.
8. Stop. Look for a way without replacement, make a backup, plan the move of the data, and tell the users.

</details>

## References

- [How policies work](https://docs.oracle.com/en-us/iaas/Content/Identity/Concepts/policies.htm)
- [Dynamic groups](https://docs.oracle.com/en-us/iaas/Content/Identity/Tasks/managingdynamicgroups.htm)
- [Compartment quotas](https://docs.oracle.com/en-us/iaas/Content/Quotas/Concepts/resourcequotas.htm)
- [Vault and secrets](https://docs.oracle.com/en-us/iaas/Content/KeyManagement/Concepts/keyoverview.htm)
- [Resource oci_database_autonomous_database](https://registry.terraform.io/providers/oracle/oci/latest/docs/resources/database_autonomous_database)
