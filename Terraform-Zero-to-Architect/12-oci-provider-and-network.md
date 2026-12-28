# Module 12: OCI provider and network

**Level:** Intermediate · **Cost:** Free. The NAT gateway needs a paid account, but has no price of its own

Previous: [Module 11: Project structure and environments](11-project-structure-and-environments.md) · [Course home](README.md) · Next: [Module 13: OCI compute and storage](13-oci-compute-and-storage.md)

> **Before you start.** You need [Module 0](00-setup-tools-accounts-and-cost.md) with sections 0.4 to 0.6, and [Module 10](10-modules-and-registry.md). Load your settings with `source ~/tf-course/env.sh`. Quick check: `oci os ns get`. **No account?** Write the code, and run `terraform init -backend=false && terraform validate`. This works without an account.

## Learning objectives

After this module you can:

- Log in to OCI in five ways, and choose the right one
- Build a complete network: VCN, gateways, route tables, subnets, security
- Explain security lists and network security groups
- Use data sources for regions, availability domains and services
- Find the reason when a network does not work

## Time plan

**Total time.** First round: **2 h 30 min** in 3 sessions · Second round: **10 min**

| Part | Time | Round | Session |
|---|---|---|---|
| Start from zero | 15 min | First | 1 |
| 12.1 The provider and the login | 15 min | First | 1 |
| 12.2 Security lists and NSGs | 10 min | First | 1 |
| Lab 12A: A complete network as a module | 1 h 15 min | First | 2 |
| 12.3 Useful data sources | 10 min | First | 2 |
| 12.4 Connect networks | 10 min | Second | – |
| Common problems | 10 min | First | 3 |
| Key points to remember | 5 min | First | 3 |
| Skill check | 10 min | First | 3 |

The times are estimates for a first try. [How to use them](README.md#how-much-time-you-need).

## Start from zero

*Time: about 15 min*

### The problem

Every cloud project begins with a network. In the Console there is a wizard. It builds the same standard network for everybody, and nobody can review it.

### The idea

A cloud network is like an **office building**:

| OCI | Building |
|---|---|
| **VCN**, virtual cloud network | The building |
| **Subnet** | A floor |
| **Internet gateway** | The main entrance: in and out |
| **NAT gateway** | A door that opens only from the inside |
| **Service gateway** | A private corridor to Oracle services, without going outside |
| **Route table** | The signs: "to the exit, this way" |
| **Security list** | The guard of a floor. The rules are for everybody on it |
| **Network security group (NSG)** | A badge for single persons, wherever they sit |
| **DRG**, dynamic routing gateway | A bridge to other buildings |

```mermaid
flowchart LR
  I["Internet"] <--> IG["Internet<br/>gateway"]
  subgraph VCN["VCN 10.0.0.0/16"]
    IG <--> PUB["Public subnet<br/>10.0.0.0/24"]
    PUB --> APP["Private subnet app<br/>10.0.1.0/24"]
    APP --> DB["Private subnet db<br/>10.0.2.0/24"]
    APP --> NAT["NAT gateway"]
    APP --> SG["Service<br/>gateway"]
    DB --> SG
  end
  NAT --> I
  SG --> O["Oracle services,<br/>Object Storage"]
```

**How to read it**

1. Only the public subnet can be reached from the internet.
2. The application can load updates through the NAT gateway. Nobody from outside can use this door.
3. The database reaches only Oracle services, for example for backups. It has no way to the internet at all.

## 12.1 The provider and the login

*Time: about 15 min*

```hcl
# fragment
provider "oci" {
  region              = var.region
  config_file_profile = "DEFAULT"
}
```

| Way (`auth`) | Where the identity comes from | Use it |
|---|---|---|
| `ApiKey` (default) | `~/.oci/config` and your private key | On your computer |
| `SecurityToken` | `oci session authenticate` opens the browser. The token ends after one hour | On your computer, better than a key that never ends |
| `InstancePrincipal` | The server itself. No key | A pipeline on an OCI server |
| `ResourcePrincipal` | The service itself | OCI Functions, Resource Manager |
| `OKEWorkloadIdentity` | A pod in OKE | A pipeline inside Kubernetes |

For the last three, you need a **dynamic group** and a policy ([Module 14](14-oci-iam-database-secrets.md)). The best key is the one that does not exist.

**Older names.** You may see `TF_VAR_tenancy_ocid`, `user_ocid`, `fingerprint` and `private_key_path` in the provider block. It works, but then the values are in your code or in your shell. The settings file is simpler.

## 12.2 Security lists and NSGs

*Time: about 10 min*

| | Security list | Network security group |
|---|---|---|
| Belongs to | A **subnet** | Selected network cards (VNICs) |
| Rules apply to | Everything in the subnet | Only the members |
| Source of a rule | An address range | An address range, or **another NSG** |
| Limit | 5 for each subnet | 5 for each network card |

Both together: a packet is allowed if **any** rule in any of them allows it. There are no "deny" rules. OCI recommends NSGs, because you can say: "the group *app* may talk to the group *db* on port 1521", and no address is needed.

**Stateful** (the default) means: the answer to an allowed question is allowed automatically. **Stateless** means that you need a rule for each direction. Use it only for very high traffic.

> **Trap.** Each VCN has a **default security list**. It allows SSH from the whole internet. Always create your own list, or empty the default one with `oci_core_default_security_list`.

## Lab 12A: A complete network as a module

> **Time:** about 1 h 15 min
>
> **Needs:** an OCI account. The network itself is free. Without a paid account, set `nat_gateway = false`.
>
> **What we do:** You build the network from the picture as a module, and call it.
>
> **Why:** Every later lab uses it. In real projects, too, the network is the first module.
>
> **How:** Everything comes from one map of subnets. NSG rules come from a second map.
>
> **You are done when:** `terraform plan` a second time says *No changes*, and the Console shows three subnets.

```bash
source ~/tf-course/env.sh
mkdir -p ~/tf-course/lab-12a/modules/network && cd ~/tf-course/lab-12a
```

```hcl
# modules/network/versions.tf
terraform {
  required_version = ">= 1.9"
  required_providers {
    oci = {
      source  = "oracle/oci"
      version = ">= 7.0"
    }
  }
}
```

```hcl
# modules/network/variables.tf
variable "compartment_id" {
  description = "OCID of the compartment"
  type        = string
}

variable "name" {
  description = "Prefix for all names. It is also the DNS label, so use only letters and digits."
  type        = string
  validation {
    condition     = can(regex("^[a-z][a-z0-9]{1,14}$", var.name))
    error_message = "Use 2 to 15 small letters or digits, and begin with a letter."
  }
}

variable "cidr" {
  description = "Address range of the VCN"
  type        = string
  default     = "10.0.0.0/16"
  validation {
    condition     = can(cidrhost(var.cidr, 0))
    error_message = "This is not a valid address range."
  }
}

variable "subnets" {
  description = "The subnets. number is the position of the /24 in the VCN and must never change."
  type = map(object({
    number = number
    public = optional(bool, false)
  }))
}

variable "nat_gateway" {
  description = "Create a NAT gateway. It needs a paid account."
  type        = bool
  default     = true
}

variable "tags" {
  type    = map(string)
  default = {}
}
```

```hcl
# modules/network/main.tf
locals {
  anywhere = "0.0.0.0/0"
  services = data.oci_core_services.all.services[0]
}

data "oci_core_services" "all" {
  filter {
    name   = "name"
    values = ["All .* Services In Oracle Services Network"]
    regex  = true
  }
}

resource "oci_core_vcn" "this" {
  compartment_id = var.compartment_id
  display_name   = var.name
  cidr_blocks    = [var.cidr]
  dns_label      = var.name
  freeform_tags  = var.tags
}

resource "oci_core_internet_gateway" "this" {
  compartment_id = var.compartment_id
  vcn_id         = oci_core_vcn.this.id
  display_name   = "${var.name}-internet"
  freeform_tags  = var.tags
}

resource "oci_core_nat_gateway" "this" {
  count          = var.nat_gateway ? 1 : 0
  compartment_id = var.compartment_id
  vcn_id         = oci_core_vcn.this.id
  display_name   = "${var.name}-nat"
  freeform_tags  = var.tags
}

resource "oci_core_service_gateway" "this" {
  compartment_id = var.compartment_id
  vcn_id         = oci_core_vcn.this.id
  display_name   = "${var.name}-services"
  freeform_tags  = var.tags
  services {
    service_id = local.services.id
  }
}

resource "oci_core_route_table" "public" {
  compartment_id = var.compartment_id
  vcn_id         = oci_core_vcn.this.id
  display_name   = "${var.name}-public"
  freeform_tags  = var.tags
  route_rules {
    destination       = local.anywhere
    network_entity_id = oci_core_internet_gateway.this.id
  }
}

resource "oci_core_route_table" "private" {
  compartment_id = var.compartment_id
  vcn_id         = oci_core_vcn.this.id
  display_name   = "${var.name}-private"
  freeform_tags  = var.tags

  dynamic "route_rules" {
    for_each = oci_core_nat_gateway.this[*].id
    content {
      destination       = local.anywhere
      network_entity_id = route_rules.value
    }
  }

  route_rules {
    destination       = local.services.cidr_block
    destination_type  = "SERVICE_CIDR_BLOCK"
    network_entity_id = oci_core_service_gateway.this.id
  }
}

# The default list allows SSH from everywhere. Empty it.
resource "oci_core_default_security_list" "this" {
  manage_default_resource_id = oci_core_vcn.this.default_security_list_id
}

resource "oci_core_subnet" "this" {
  for_each                   = var.subnets
  compartment_id             = var.compartment_id
  vcn_id                     = oci_core_vcn.this.id
  display_name               = "${var.name}-${each.key}"
  dns_label                  = each.key
  cidr_block                 = cidrsubnet(var.cidr, 8, each.value.number)
  route_table_id             = each.value.public ? oci_core_route_table.public.id : oci_core_route_table.private.id
  prohibit_public_ip_on_vnic = !each.value.public
  freeform_tags              = var.tags
}
```

```hcl
# modules/network/outputs.tf
output "vcn_id" {
  description = "OCID of the VCN"
  value       = oci_core_vcn.this.id
}

output "subnet_ids" {
  description = "OCIDs of the subnets, by name"
  value       = { for name, s in oci_core_subnet.this : name => s.id }
}
```

**The important lines**

- `number`: the place of the subnet is written in the data. So a new subnet does not move the others ([Lab 5B](05-loops-dynamic-blocks-functions.md#lab-5b-calculate-a-network)).
- `data "oci_core_services"`: the name of the Oracle services is different in each region. The filter with `regex` finds the right one.
- `for_each = oci_core_nat_gateway.this[*].id`: with a NAT gateway there is one rule, and without it none.
- `destination_type = "SERVICE_CIDR_BLOCK"`: this route goes to Oracle services, not to an address.
- `oci_core_default_security_list`: takes over the list that OCI created, and gives it no rules.
- `prohibit_public_ip_on_vnic`: a server in a private subnet can never get a public address, even by mistake.

Now the root module with the NSG rules:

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

provider "oci" {
  region = var.region
}

variable "region" { type = string }
variable "tenancy_id" { type = string }
variable "compartment_id" { type = string }
variable "nat_gateway" {
  type    = bool
  default = true
}

module "network" {
  source         = "./modules/network"
  compartment_id = var.compartment_id
  name           = "course"
  nat_gateway    = var.nat_gateway
  subnets = {
    public = { number = 0, public = true }
    app    = { number = 1 }
    db     = { number = 2 }
  }
  tags = { project = "tf-course", managed_by = "terraform" }
}

locals {
  nsg_names = toset(["lb", "app", "db"])

  # Read: the group "to" accepts connections from "from" on this port
  rules = {
    internet_to_lb_http  = { to = "lb", from = "0.0.0.0/0", port = 80 }
    internet_to_lb_https = { to = "lb", from = "0.0.0.0/0", port = 443 }
    lb_to_app            = { to = "app", from = "lb", port = 8080 }
    app_to_db            = { to = "db", from = "app", port = 1521 }
  }
}

resource "oci_core_network_security_group" "this" {
  for_each       = local.nsg_names
  compartment_id = var.compartment_id
  vcn_id         = module.network.vcn_id
  display_name   = "course-${each.key}"
}

resource "oci_core_network_security_group_security_rule" "in" {
  for_each                  = local.rules
  network_security_group_id = oci_core_network_security_group.this[each.value.to].id
  description               = each.key
  direction                 = "INGRESS"
  protocol                  = "6"
  source_type               = contains(local.nsg_names, each.value.from) ? "NETWORK_SECURITY_GROUP" : "CIDR_BLOCK"
  source                    = contains(local.nsg_names, each.value.from) ? oci_core_network_security_group.this[each.value.from].id : each.value.from
  tcp_options {
    destination_port_range {
      min = each.value.port
      max = each.value.port
    }
  }
}

resource "oci_core_network_security_group_security_rule" "out" {
  for_each                  = local.nsg_names
  network_security_group_id = oci_core_network_security_group.this[each.key].id
  description               = "all outgoing"
  direction                 = "EGRESS"
  protocol                  = "all"
  destination_type          = "CIDR_BLOCK"
  destination               = "0.0.0.0/0"
}

output "subnet_ids" {
  value = module.network.subnet_ids
}
```

**The important lines**

- `rules = { ... }`: the firewall as a table that a security colleague can read.
- `protocol = "6"`: TCP. The numbers are international: 1 is ICMP, 6 is TCP, 17 is UDP. `"all"` is everything.
- `contains(local.nsg_names, each.value.from) ? ...`: if the source is one of our groups, use its ID. If not, it is an address range.

```bash
terraform init
terraform validate
terraform plan -out=net.tfplan
terraform apply net.tfplan
terraform plan
terraform output subnet_ids
```

- `validate` works also without an account.
- The first plan shows about 20 resources. Read the names. Is each one expected?
- After `apply`, open the Console: *Networking*, *Virtual cloud networks*, `course`. Look at each part of the picture.

**Now you:** add a subnet `mgmt` with the number 3. The plan must say `1 to add, 0 to change, 0 to destroy`. If it says more, look at your numbers.

Keep the network if you go on with Module 13 today. Otherwise:

```bash
terraform destroy
```

## 12.3 Useful data sources

*Time: about 10 min*

| Data source | Gives you |
|---|---|
| `oci_identity_availability_domains` | The names of the data centres. They have a prefix that is different in each account |
| `oci_core_images` | System images, sorted by date |
| `oci_core_shapes` | Server sizes that are available |
| `oci_core_services` | IDs for the service gateway |
| `oci_objectstorage_namespace` | The namespace of the account |
| `oci_core_subnets`, `oci_core_vcns` | Existing networks, with a filter on `display_name` |
| `oci_identity_compartments` | Compartments by name |

Each OCI data source with a list accepts `filter` blocks: `name`, `values`, and `regex = true`.

## 12.4 Connect networks

*Time: about 10 min*

| You want to connect | Use |
|---|---|
| Two VCNs in one region | A **DRG** with an attachment for each VCN. Or a local peering gateway for a simple case |
| Two regions | A DRG in each region, and a **remote peering connection** |
| Your office | Site-to-Site VPN, or FastConnect (a private line), on a DRG |

```hcl
# fragment
resource "oci_core_drg" "hub" {
  compartment_id = var.compartment_id
  display_name   = "hub"
}

resource "oci_core_drg_attachment" "spoke" {
  for_each = var.vcn_ids
  drg_id   = oci_core_drg.hub.id
  network_details {
    id   = each.value
    type = "VCN"
  }
}
```

This is the **hub and spoke** design: one DRG in the middle, and each VCN connected to it. The address ranges must not overlap. Each VCN also needs a route to the DRG. [Module 23](23-landing-zones-regions-disaster-recovery.md) uses it for several regions.

## Common problems

*Time: about 10 min*

| You see | Reason | Fix |
|---|---|---|
| `401-NotAuthenticated` | Wrong key, wrong user, or a wrong clock | [Module 0](00-setup-tools-accounts-and-cost.md#common-problems) |
| `404-NotAuthorizedOrNotFound` | No permission, or a wrong OCID. OCI does not say which | Check compartment, region and policy |
| `409-Conflict` on a subnet: `CIDR overlaps` | Two subnets with the same range | Check the numbers |
| `LimitExceeded` | A service limit is reached | Console: *Governance*, *Limits, Quotas and Usage* |
| `destroy` hangs at a subnet | Something is still in it, such as a load balancer or a server that was made by hand | Delete it, then run `destroy` again |
| A server has a public address, but there is no connection | Check in this order: public subnet? route to the internet gateway? NSG or security list? firewall in the system? does the program listen? | |

## Key points to remember

*Time: about 5 min*

- VCN, gateways, route tables, subnets, security: this is the order.
- Public subnet: route to the internet gateway. Private: NAT and service gateway.
- NSGs are better than security lists. There are only *allow* rules.
- Empty the default security list.
- Numbers of subnets are data, not positions.
- `404` in OCI can also mean "not allowed".

## Skill check

*Time: about 10 min*

1. Which gateway lets private servers load updates, without being reachable?
2. Why does the database subnet need a service gateway?
3. An NSG has no rule for port 22, but the security list allows it. Is SSH possible?
4. Which login does a pipeline on an OCI server use?
5. What is the danger of the default security list?
6. Why does each subnet have a fixed `number`?
7. How do you allow "app to db" without any address?
8. You get `404-NotAuthorizedOrNotFound`, but the OCID exists. What is the reason?

<details>
<summary>Answers</summary>

1. The NAT gateway.
2. To reach Oracle services, for example Object Storage for backups, without a way to the internet.
3. Yes. It is enough if one of them allows it.
4. An instance principal, with a dynamic group and a policy.
5. It allows SSH from the whole internet.
6. If it came from the position in the map, a new subnet could move and replace the others.
7. A rule in the NSG `db` with the NSG `app` as its source.
8. Missing permission, or the wrong region.

</details>

## References

- [OCI Terraform provider](https://docs.oracle.com/en-us/iaas/Content/dev/terraform/home.htm)
- [Configure the provider and the login](https://docs.oracle.com/en-us/iaas/Content/dev/terraform/configuring.htm)
- [Provider oracle/oci in the registry](https://registry.terraform.io/providers/oracle/oci/latest/docs)
- [Network security groups](https://docs.oracle.com/en-us/iaas/Content/Network/Concepts/networksecuritygroups.htm)
- [Access to Oracle services: service gateway](https://docs.oracle.com/en-us/iaas/Content/Network/Tasks/servicegateway.htm)
