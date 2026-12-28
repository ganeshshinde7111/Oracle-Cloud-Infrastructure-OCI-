# Module 23: Landing zones, regions and disaster recovery

**Level:** Architect · **Cost:** Free. The lab is local, and the OCI parts are design work

Previous: [Module 22: Large estates and module design](22-large-estates-and-module-design.md) · [Course home](README.md) · Next: [Module 24: Migration and upgrades](24-migration-and-upgrades.md)

> **Before you start.** You need [Module 12](12-oci-provider-and-network.md), [Module 14](14-oci-iam-database-secrets.md) and [Module 22](22-large-estates-and-module-design.md).

## Learning objectives

After this module you can:

- Explain what a landing zone is, and design a small one for OCI
- Build the same thing in several regions from one map
- Choose a disaster recovery strategy from RTO and RPO
- Protect Terraform itself against a disaster
- Plan and hold a recovery exercise

## Time plan

**Total time.** First round: **2 h 40 min** in 2 sessions

| Part | Time | Round | Session |
|---|---|---|---|
| Start from zero | 15 min | First | 1 |
| 23.1 A landing zone for OCI | 25 min | First | 1 |
| 23.2 Several regions with Terraform | 20 min | First | 1 |
| 23.3 Four strategies for a disaster | 20 min | First | 1 |
| Lab 23A: Two regions from one map | 40 min | First | 2 |
| 23.4 Can Terraform itself survive? | 10 min | First | 2 |
| 23.5 The exercise | 10 min | First | 2 |
| Common problems | 5 min | First | 2 |
| Key points to remember | 5 min | First | 2 |
| Skill check | 10 min | First | 2 |

The times are estimates for a first try. [How to use them](README.md#how-much-time-you-need).

## Start from zero

*Time: about 15 min*

### The problem

A company moves to the cloud. The first team creates networks as it likes. The second one, too. After one year there are overlapping addresses, 30 administrators and no log files. Now each repair hurts.

### The idea

Before planes can land, somebody builds an **airport**: runway, tower, fences, rules. A **landing zone** is this airport for applications: accounts, compartments, networks, rights, logs and rules, ready **before** the first application arrives.

| Word | Meaning | Question |
|---|---|---|
| **High availability (HA)** | Small faults are not noticed | One server is broken |
| **Disaster recovery (DR)** | The way back after a large fault | A whole region is gone |
| **RTO**, recovery time objective | How long may it be down? | "Four hours" |
| **RPO**, recovery point objective | How much data may be lost? | "The last 15 minutes" |
| **Failover** | Change to the second place, because the first one is broken | |
| **Switchover** | The same, but planned | |

HA does not replace DR, and neither replaces a **backup**. If somebody deletes a table, all copies delete it as well.

## 23.1 A landing zone for OCI

*Time: about 25 min*

```mermaid
flowchart TD
  T["Tenancy (root)<br/>only identity and budgets"] --> N["network<br/>hub, DRG, firewall"]
  T --> S["security<br/>vault, logs, Cloud Guard"]
  T --> A["apps"]
  T --> B["sandbox<br/>with quota"]
  A --> D["dev"]
  A --> E["test"]
  A --> P["prod"]
```

**How to read it**

1. The root compartment stays almost empty.
2. Network and security belong to central teams. Applications can use them, but cannot change them.
3. Each environment has its own compartment, so rights and costs are separate.
4. The sandbox has a hard limit.

**What belongs to it, and which resource builds it**

| Part | Terraform resource |
|---|---|
| Compartments | `oci_identity_compartment` |
| Groups and policies | `oci_identity_group` or `oci_identity_domains_group`, `oci_identity_policy` |
| Tags with rules | `oci_identity_tag_namespace`, `oci_identity_tag`, `oci_identity_tag_default` |
| Hub network | `oci_core_drg`, `oci_core_drg_attachment`, VCNs |
| Security posture | `oci_cloud_guard_target`, `oci_cloud_guard_cloud_guard_configuration` |
| Security zones: rules that cannot be broken | `oci_cloud_guard_security_zone` |
| Logs | `oci_logging_log_group`, `oci_logging_log`, `oci_sch_service_connector` |
| Alarms | `oci_ons_notification_topic`, `oci_monitoring_alarm`, `oci_events_rule` |
| Keys | `oci_kms_vault`, `oci_kms_key` |
| Costs | `oci_budget_budget`, `oci_limits_quota` |

**Do not begin with an empty page.** Oracle publishes the *OCI Landing Zones* as Terraform code. They follow the *CIS OCI Foundations Benchmark*, a public list of security rules. Read the code, take what you need, and fix the version. For a small company, five compartments and thirty policies are enough. A landing zone that nobody understands does not protect anybody.

**The order**

1. Identity domain, login with a second factor, emergency administrator
2. Compartments, groups, policies
3. Tags, budgets, quotas
4. Central logs and Cloud Guard
5. Hub network and address plan
6. Pipeline with its own identity, and the state bucket
7. The first application as a test

**The address plan** is one table, and one owner:

| Region | Environment | Range |
|---|---|---|
| Frankfurt | hub | `10.0.0.0/20` |
| Frankfurt | prod | `10.1.0.0/16` |
| Frankfurt | dev | `10.2.0.0/16` |
| London | hub | `10.100.0.0/20` |
| London | prod | `10.101.0.0/16` |

## 23.2 Several regions with Terraform

*Time: about 20 min*

In Terraform, a provider setting belongs to **one** region. `for_each` over providers does not exist. So there are three ways:

| Way | How | Fits |
|---|---|---|
| **A. One root for each region** | `envs/prod-fra`, `envs/prod-lhr`, the same module | **Best for DR.** Each region has its own state and its own pipeline |
| **B. Two provider aliases in one root** | `module "fra" { providers = { oci = oci.fra } }`, and the same for `lhr` | For things that belong together, such as a connection of two networks |
| **C. OpenTofu with provider `for_each`** | | If you use OpenTofu |

Some AWS resources have an argument `region` since provider version 6. The OCI provider does not have this.

**Rule:** a resource that you need during a disaster must not depend on the region that is broken. That applies to the state, the vault, the images and the pipeline, too.

```hcl
# fragment
provider "oci" {
  alias  = "fra"
  region = "eu-frankfurt-1"
}

provider "oci" {
  alias  = "lhr"
  region = "uk-london-1"
}

resource "oci_core_remote_peering_connection" "lhr" {
  provider       = oci.lhr
  compartment_id = var.compartment_id
  drg_id         = var.drg_ids["lhr"]
  display_name   = "to-frankfurt"
}

resource "oci_core_remote_peering_connection" "fra" {
  provider         = oci.fra
  compartment_id   = var.compartment_id
  drg_id           = var.drg_ids["fra"]
  display_name     = "to-london"
  peer_id          = oci_core_remote_peering_connection.lhr.id
  peer_region_name = "uk-london-1"
}
```

- Each region has one end of the bridge. One side starts the connection with `peer_id`.
- This is a good example for way B. It gets its own small state.

## 23.3 Four strategies for a disaster

*Time: about 20 min*

| Strategy | In the second region | RTO | RPO | Cost |
|---|---|---|---|---|
| **Backup and restore** | Only copies of the data. Terraform builds the rest | Hours | Hours | Low |
| **Pilot light** | Data is copied all the time. Servers are off, or do not exist | Tens of minutes | Minutes | Low to medium |
| **Warm standby** | A small, running copy | Minutes | Seconds to minutes | Medium to high |
| **Active-active** | Both serve users | Almost zero | Almost zero | High, and difficult |

```mermaid
flowchart LR
  Q1{"RTO longer than<br/>4 hours?"} -->|Yes| A["Backup<br/>and restore"]
  Q1 -->|No| Q2{"Longer than<br/>30 minutes?"}
  Q2 -->|Yes| B["Pilot light"]
  Q2 -->|No| Q3{"Can the application<br/>write in two places?"}
  Q3 -->|No| C["Warm standby"]
  Q3 -->|Yes| D["Active-active"]
```

**How to read it**

1. Begin with the business: what does one hour of downtime cost?
2. Take the **cheapest** strategy that fulfils RTO and RPO.
3. Active-active needs an application that can handle conflicts. Most cannot.

**What Terraform does well in a disaster:** it builds network, servers and rules in minutes, always the same. **What it cannot do:** it does not bring back data, it does not decide about the failover, and it does not change DNS at the right second. For this you need the functions of the services (replication, *Full Stack Disaster Recovery* in OCI, *Data Guard* for databases) and a runbook.

**OCI services for DR**

| Data | Copy to another region |
|---|---|
| Block volumes | Volume replication, or copies of backups |
| Object Storage | Replication policy |
| Autonomous Database | Autonomous Data Guard, also to another region |
| File Storage | Replication |
| Container images | Push to both registries, or replication |
| DNS | Traffic steering with a health check |

## Lab 23A: Two regions from one map

> **Time:** about 40 min
>
> **What we do:** You build "Frankfurt" and "London" from the same module with separate states, and rebuild London after a disaster.
>
> **Why:** You practise the pilot light, and measure your own RTO.
>
> **How:** With files, so it is free. The method is the same with real regions.
>
> **You are done when:** London works while the state of Frankfurt is gone, and you know the number of seconds.

```bash
mkdir -p ~/tf-course/lab-23a/modules/region ~/tf-course/lab-23a/region && cd ~/tf-course/lab-23a
```

```hcl
# modules/region/main.tf
terraform {
  required_providers {
    local = {
      source  = "hashicorp/local"
      version = ">= 2.5"
    }
  }
}

variable "region" {
  description = "Short name of the region"
  type        = string
}

variable "cidr" {
  description = "Address range"
  type        = string
}

variable "role" {
  description = "active: servers run. pilot: only network and data"
  type        = string
  validation {
    condition     = contains(["active", "pilot"], var.role)
    error_message = "Use active or pilot."
  }
}

locals {
  servers = var.role == "active" ? 3 : 0
}

resource "local_file" "network" {
  filename = "${path.root}/../world/${var.region}/network.txt"
  content  = "${cidrsubnet(var.cidr, 8, 1)}\n"
}

resource "local_file" "server" {
  count    = local.servers
  filename = "${path.root}/../world/${var.region}/server-${count.index + 1}.txt"
  content  = "running\n"
}

output "summary" {
  description = "What runs here"
  value       = "${var.region}: ${var.role}, ${local.servers} servers"
}
```

```hcl
# region/main.tf
terraform {
  backend "local" {}
  required_providers {
    local = {
      source  = "hashicorp/local"
      version = "~> 2.5"
    }
  }
}

variable "region" {
  type = string
}

variable "role" {
  type = string
}

locals {
  cidrs = {
    fra = "10.1.0.0/16"
    lhr = "10.101.0.0/16"
  }
}

module "region" {
  source = "../modules/region"
  region = var.region
  cidr   = local.cidrs[var.region]
  role   = var.role
}

output "summary" {
  value = module.region.summary
}
```

```bash
cat > deploy.sh <<'EOF'
#!/bin/bash
set -euo pipefail
export TF_DATA_DIR=".terraform-$1"
terraform -chdir=region init -input=false -backend-config="path=../world/$1.tfstate" > /dev/null
terraform -chdir=region apply -auto-approve -var="region=$1" -var="role=$2" | grep summary
EOF
chmod +x deploy.sh
mkdir -p world
./deploy.sh fra active
./deploy.sh lhr pilot
ls world/fra world/lhr
```

Now the disaster. Frankfurt is gone, with its state:

```bash
rm -rf world/fra world/fra.tfstate*
time ./deploy.sh lhr active
ls world/lhr
```

```text
summary = "fra: active, 3 servers"
summary = "lhr: pilot, 0 servers"
summary = "lhr: active, 3 servers"
server-3.txt
```

- `role`: one variable turns the pilot light into a full region.
- `TF_DATA_DIR` and `path=...`: each region has its own state. London does not need Frankfurt.
- `time`: measures the duration. This number belongs into your runbook.

**Clean up:** `./deploy.sh lhr pilot` shows the way back, then delete the folder: `rm -rf ~/tf-course/lab-23a`. These are only files, so nothing remains.

## 23.4 Can Terraform itself survive?

*Time: about 10 min*

Imagine that the region with your tools is gone. Check this list:

- [ ] Is the state of region B stored **outside** of region A?
- [ ] Does the state bucket have versions, and a copy in another region?
- [ ] Does the pipeline run without region A? Can one person apply from a safe computer in an emergency?
- [ ] Are Git, the providers and the modules reachable? Do you have a copy or a mirror?
- [ ] Is the login possible without region A? In OCI, IAM changes need the **home region**. So create users and policies before the disaster.
- [ ] Is there enough **quota and capacity** in region B? Service limits are different for each region, and you must request them early.
- [ ] Are secrets and keys copied to region B?
- [ ] What if the platform is gone, such as HCP Terraform in December 2026? Can you get your state another way?

## 23.5 The exercise

*Time: about 10 min*

A plan that was never tried is a story. Hold an exercise twice a year:

1. Announce it. Choose one application.
2. Start the clock. Treat region A as gone.
3. Follow the runbook, word by word. Write down each deviation.
4. Check with a real user action, not only with a green light.
5. Stop the clock: real RTO. Look at the last data: real RPO.
6. Go back to region A. **The way back is often harder.**
7. Improve the runbook within one week.

## Common problems

*Time: about 5 min*

| Sign | Reason | Way out |
|---|---|---|
| The second region has no servers available | Limits were never raised | Request limits, reserve capacity |
| The failover works, but nobody can log in | DNS, certificates or identity are only in region A | Include them in the exercise |
| Two regions, and one state in region A | Way B was used for everything | One root for each region |
| The landing zone is ready, and nobody uses it | Built without the users | Begin with one real application |

## Key points to remember

*Time: about 5 min*

- Landing zone: rules, rights, network and logs before the first application.
- HA for small faults, DR for large ones, backups against mistakes.
- RTO is time, RPO is data.
- One root and one state for each region.
- Terraform rebuilds infrastructure, not data.
- Test the failover **and** the way back.

## Skill check

*Time: about 10 min*

1. What is the difference between HA and DR?
2. The business says: at most 1 hour down, at most 5 minutes of lost data. Which strategy?
3. Why is one state for two regions a risk?
4. Name five parts of a landing zone.
5. What can Terraform not do in a disaster?
6. Why do you request service limits in the second region early?
7. Which OCI service can only be changed in the home region?
8. Replication is running. Why do you still need backups?

<details>
<summary>Answers</summary>

1. HA hides the failure of single parts. DR brings the service back after the loss of a whole place.
2. Pilot light with continuous replication of the data, if the start takes less than an hour. If this is not safe: warm standby.
3. If the region with the state is down, you cannot manage the other one. And a mistake hits both.
4. For example compartments, groups and policies, tags and budgets, hub network, central logs, Cloud Guard, vault.
5. Bring back data, decide about the failover, or switch the users.
6. They are different in each region, and in a real disaster many customers ask at the same time.
7. IAM: users, groups, policies, compartments.
8. Replication also copies mistakes, such as a deleted table.

</details>

## References

- [OCI Cloud Adoption Framework, with landing zones](https://docs.oracle.com/en-us/iaas/Content/cloud-adoption-framework/home.htm)
- [CIS OCI Foundations Benchmark](https://www.cisecurity.org/benchmark/oracle_cloud)
- [Full Stack Disaster Recovery](https://docs.oracle.com/en-us/iaas/disaster-recovery/index.html)
- [Remote VCN peering through a DRG](https://docs.oracle.com/en-us/iaas/Content/Network/Tasks/scenario_e.htm)
