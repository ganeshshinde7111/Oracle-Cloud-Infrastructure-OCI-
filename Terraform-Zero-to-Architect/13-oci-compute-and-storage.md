# Module 13: OCI compute and storage

**Level:** Intermediate · **Cost:** Free with the default sizes, if your Always Free amount is not used already

Previous: [Module 12: OCI provider and network](12-oci-provider-and-network.md) · [Course home](README.md) · Next: [Module 14: OCI IAM, database and secrets](14-oci-iam-database-secrets.md)

> **Before you start.** You need the module `network` from [Lab 12A](12-oci-provider-and-network.md#lab-12a-a-complete-network-as-a-module). Load your settings with `source ~/tf-course/env.sh`. Without an account, validate the code only.

## Learning objectives

After this module you can:

- Start a server with cloud-init, a data disk and a load balancer
- Choose images and shapes without surprises
- Create buckets with rules for age and access
- Explain instance pools and autoscaling
- Connect to a private server with the Bastion service

## Time plan

**Total time.** First round: **2 h 40 min** in 3 sessions · Second round: **15 min**

| Part | Time | Round | Session |
|---|---|---|---|
| Start from zero | 10 min | First | 1 |
| 13.1 Images and shapes | 10 min | First | 1 |
| Lab 13A: A web application with a load balancer | 1 h 20 min | First | 2 |
| 13.2 Connect to a private server | 10 min | First | 2 |
| Lab 13B: Buckets with rules | 30 min | First | 3 |
| 13.3 Many equal servers | 15 min | Second | – |
| Common problems | 5 min | First | 3 |
| Key points to remember | 5 min | First | 3 |
| Skill check | 10 min | First | 3 |

The times are estimates for a first try. [How to use them](README.md#how-much-time-you-need).

## Start from zero

*Time: about 10 min*

### The problem

A server in the cloud has many parts: size, system, network card, disk, key, first setup. If one part is wrong, the server runs, but it is useless.

### The idea

| OCI word | Meaning | Comparison |
|---|---|---|
| **Shape** | Size and processor type | The model of a car |
| **OCPU** | One real processor core. On x86 it is two threads | The engine |
| **Flexible shape** (`.Flex`) | You choose OCPUs and memory yourself | A car with free choice of engine |
| **Image** | The system on the first disk | The equipment at delivery |
| **Boot volume** | The first disk | |
| **Block volume** | An extra disk. It survives the server | A trailer |
| **VNIC** | The network card | The number plate |
| **cloud-init** | A script at the **first** start | The first service |
| **Bucket** | Storage for files, without a server | A warehouse with a door number for each parcel |

**Which disk for what?**

| | Block volume | File Storage | Object Storage |
|---|---|---|---|
| Used by | Usually one server | Many servers at the same time | Programs, over HTTPS |
| Good for | Databases | Shared folders | Backups, images, logs, state files |
| Bound to | One availability domain | One availability domain | The region |

## 13.1 Images and shapes

*Time: about 10 min*

```hcl
# fragment
data "oci_core_images" "linux" {
  compartment_id           = var.tenancy_id
  operating_system         = "Oracle Linux"
  operating_system_version = "9"
  shape                    = var.shape
  sort_by                  = "TIMECREATED"
  sort_order               = "DESC"
}
```

- `shape = ...`: gives only images that fit this processor. Arm and x86 need different images. Without this filter you get `Shape is not valid for image`.
- `images[0]` is the newest one. Next month it is another one, and the plan wants to replace your server. So we use `ignore_changes`.

**Free shapes:** `VM.Standard.A1.Flex` (Arm, together 2 OCPUs and 12 GB in one account) and `VM.Standard.E2.1.Micro` (x86, two servers).

`Out of host capacity` means that this data centre has no free Arm servers now. Try another availability domain or another time, or use a paid shape.

## Lab 13A: A web application with a load balancer

> **Time:** about 1 h 20 min, and 10 min of it is waiting
>
> **Needs:** an OCI account. One load balancer with 10 Mbps and two small Arm servers are in the Always Free amount. The servers load packages, so they need a NAT gateway, and this needs a paid account.
>
> **What we do:** You start two private web servers, set them up with cloud-init, give one of them a data disk, and put a load balancer in front.
>
> **Why:** It is the classic design. Most applications in companies look like this.
>
> **How:** With the network module, NSGs, and `for_each` for the servers.
>
> **You are done when:** The address of the load balancer answers, and the names of both servers appear in turn.

```bash
source ~/tf-course/env.sh
mkdir -p ~/tf-course/lab-13a && cd ~/tf-course/lab-13a
cp -r ../lab-12a/modules .
[ -f ~/.ssh/tf-course ] || ssh-keygen -q -t ed25519 -N "" -f ~/.ssh/tf-course
export TF_VAR_ssh_public_key="$(cat ~/.ssh/tf-course.pub)"
```

- `cp -r ../lab-12a/modules .`: takes the network module.
- `ssh-keygen`: makes a key pair for this course, if there is none. `-N ""` means no password. For real work, use one.

```bash
cat > cloud-init.yaml <<'EOF'
#cloud-config
packages:
  - nginx
write_files:
  - path: /usr/share/nginx/html/index.html
    content: |
      Hello from ${name}
runcmd:
  - firewall-offline-cmd --add-service=http
  - systemctl restart firewalld
  - systemctl enable --now nginx
EOF
```

- The first line must be exactly `#cloud-config`. Otherwise the server ignores the file.
- `packages`: installs NGINX.
- `write_files`: writes the web page. `${name}` is filled in by Terraform.
- `runcmd`: opens port 80 in the firewall of the system, and starts the web server. Oracle Linux blocks all ports except SSH. Many people forget this second firewall.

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
variable "ssh_public_key" { type = string }

variable "shape" {
  type    = string
  default = "VM.Standard.A1.Flex"
}

variable "servers" {
  description = "The web servers. ad is the number of the availability domain, from 0."
  type        = map(object({ ad = number }))
  default = {
    web1 = { ad = 0 }
    web2 = { ad = 0 }
  }
}

locals {
  tags = { project = "tf-course", managed_by = "terraform" }
  ads  = data.oci_identity_availability_domains.all.availability_domains[*].name
}

data "oci_identity_availability_domains" "all" {
  compartment_id = var.tenancy_id
}

data "oci_core_images" "linux" {
  compartment_id           = var.tenancy_id
  operating_system         = "Oracle Linux"
  operating_system_version = "9"
  shape                    = var.shape
  sort_by                  = "TIMECREATED"
  sort_order               = "DESC"
}

module "network" {
  source         = "./modules/network"
  compartment_id = var.compartment_id
  name           = "web"
  subnets = {
    public = { number = 0, public = true }
    app    = { number = 1 }
  }
  tags = local.tags
}

# ---------- Security ----------
resource "oci_core_network_security_group" "this" {
  for_each       = toset(["lb", "app"])
  compartment_id = var.compartment_id
  vcn_id         = module.network.vcn_id
  display_name   = "web-${each.key}"
}

resource "oci_core_network_security_group_security_rule" "lb_in" {
  network_security_group_id = oci_core_network_security_group.this["lb"].id
  direction                 = "INGRESS"
  protocol                  = "6"
  source_type               = "CIDR_BLOCK"
  source                    = "0.0.0.0/0"
  tcp_options {
    destination_port_range {
      min = 80
      max = 80
    }
  }
}

resource "oci_core_network_security_group_security_rule" "app_in" {
  network_security_group_id = oci_core_network_security_group.this["app"].id
  direction                 = "INGRESS"
  protocol                  = "6"
  source_type               = "NETWORK_SECURITY_GROUP"
  source                    = oci_core_network_security_group.this["lb"].id
  tcp_options {
    destination_port_range {
      min = 80
      max = 80
    }
  }
}

resource "oci_core_network_security_group_security_rule" "out" {
  for_each                  = oci_core_network_security_group.this
  network_security_group_id = each.value.id
  direction                 = "EGRESS"
  protocol                  = "all"
  destination_type          = "CIDR_BLOCK"
  destination               = "0.0.0.0/0"
}

# ---------- Servers ----------
resource "oci_core_instance" "web" {
  for_each            = var.servers
  compartment_id      = var.compartment_id
  availability_domain = local.ads[each.value.ad]
  display_name        = each.key
  shape               = var.shape
  freeform_tags       = local.tags

  shape_config {
    ocpus         = 1
    memory_in_gbs = 6
  }

  source_details {
    source_type             = "image"
    source_id               = data.oci_core_images.linux.images[0].id
    boot_volume_size_in_gbs = 50
  }

  create_vnic_details {
    subnet_id        = module.network.subnet_ids["app"]
    assign_public_ip = false
    nsg_ids          = [oci_core_network_security_group.this["app"].id]
  }

  instance_options {
    are_legacy_imds_endpoints_disabled = true
  }

  metadata = {
    ssh_authorized_keys = var.ssh_public_key
    user_data           = base64encode(templatefile("${path.module}/cloud-init.yaml", { name = each.key }))
  }

  lifecycle {
    ignore_changes = [source_details[0].source_id]
  }
}

# ---------- Data disk for the first server ----------
resource "oci_core_volume" "data" {
  compartment_id      = var.compartment_id
  availability_domain = oci_core_instance.web["web1"].availability_domain
  display_name        = "web1-data"
  size_in_gbs         = 50
  vpus_per_gb         = 10
  freeform_tags       = local.tags
}

resource "oci_core_volume_attachment" "data" {
  attachment_type = "paravirtualized"
  instance_id     = oci_core_instance.web["web1"].id
  volume_id       = oci_core_volume.data.id
}

# ---------- Load balancer ----------
resource "oci_load_balancer_load_balancer" "web" {
  compartment_id             = var.compartment_id
  display_name               = "web"
  shape                      = "flexible"
  subnet_ids                 = [module.network.subnet_ids["public"]]
  network_security_group_ids = [oci_core_network_security_group.this["lb"].id]
  freeform_tags              = local.tags
  shape_details {
    minimum_bandwidth_in_mbps = 10
    maximum_bandwidth_in_mbps = 10
  }
}

resource "oci_load_balancer_backend_set" "web" {
  load_balancer_id = oci_load_balancer_load_balancer.web.id
  name             = "web"
  policy           = "ROUND_ROBIN"
  health_checker {
    protocol          = "HTTP"
    port              = 80
    url_path          = "/"
    interval_ms       = 10000
    timeout_in_millis = 3000
    retries           = 3
  }
}

resource "oci_load_balancer_backend" "web" {
  for_each         = oci_core_instance.web
  load_balancer_id = oci_load_balancer_load_balancer.web.id
  backendset_name  = oci_load_balancer_backend_set.web.name
  ip_address       = each.value.private_ip
  port             = 80
}

resource "oci_load_balancer_listener" "http" {
  load_balancer_id         = oci_load_balancer_load_balancer.web.id
  name                     = "http"
  default_backend_set_name = oci_load_balancer_backend_set.web.name
  port                     = 80
  protocol                 = "HTTP"
}

output "url" {
  value = "http://${oci_load_balancer_load_balancer.web.ip_address_details[0].ip_address}"
}
```

**The important lines**

- `local.ads[each.value.ad]`: the name of the availability domain. In a region with three, set `ad = 1` for `web2`, so that one broken data centre does not stop both.
- `templatefile(...)` and `base64encode(...)`: fills in the name, and packs the text as OCI wants it.
- `are_legacy_imds_endpoints_disabled = true`: only version 2 of the metadata service. It protects against a well-known attack.
- `metadata`: cloud-init runs **only at the first start**. A later change of `user_data` replaces the server. Read the plan.
- `ignore_changes = [source_details[0].source_id]`: a newer image does not rebuild the servers.
- `oci_core_volume`: the disk must be in the **same** availability domain as the server.
- `for_each = oci_core_instance.web`: one backend for each server. This is *chaining*: a resource with `for_each` is the map for the next one.

```bash
terraform init
terraform validate
terraform plan -out=web.tfplan
terraform apply web.tfplan
sleep 240
for i in 1 2 3 4; do curl -s "$(terraform output -raw url)"; done
```

- `sleep 240`: `apply` is ready when the servers **exist**. cloud-init still works for some minutes. Terraform knows nothing about it. `502 Bad Gateway` means: not ready yet.
- The loop asks four times. You see `Hello from web1` and `Hello from web2` in turn.

**Clean up:**

```bash
terraform destroy
```

## 13.2 Connect to a private server

*Time: about 10 min*

The servers have no public address. That is right. How do you look inside?

| Way | How |
|---|---|
| **OCI Bastion** service | Opens a short tunnel for your address and your key. Free |
| **Cloud Shell** with a private network | A terminal in the Console, connected to your subnet |
| **Run Command** | Sends a script through the Oracle agent, without any network path |
| Own jump server | More work, and one more server to protect |

```hcl
# fragment
resource "oci_bastion_bastion" "this" {
  compartment_id               = var.compartment_id
  name                         = "course"
  bastion_type                 = "STANDARD"
  target_subnet_id             = module.network.subnet_ids["app"]
  client_cidr_block_allow_list = ["${var.my_ip}/32"]
  max_session_ttl_in_seconds   = 10800
}
```

- `client_cidr_block_allow_list`: only your own address may connect.
- A *session* is short-lived. Create it with the Console or the CLI, not with Terraform.
- The bastion gets a private address in the subnet. The NSG of the servers must allow port 22 from it.

## Lab 13B: Buckets with rules

> **Time:** about 30 min
>
> **Needs:** an OCI account. Far below the free amount.
>
> **What we do:** You create a private bucket with versions, a rule for old files, a file in it, and a link that ends after one day.
>
> **Why:** Object Storage is cheap, but only if somebody deletes old things. And a public bucket is the most frequent data leak.
>
> **How:** With four small resources.
>
> **You are done when:** The link works, and the normal address of the file does not.

```bash
source ~/tf-course/env.sh
mkdir -p ~/tf-course/lab-13b && cd ~/tf-course/lab-13b
```

```hcl
# main.tf
terraform {
  required_providers {
    oci = {
      source  = "oracle/oci"
      version = "~> 10.0"
    }
    time = {
      source  = "hashicorp/time"
      version = "~> 0.12"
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

locals {
  namespace = data.oci_objectstorage_namespace.this.namespace
}

resource "oci_objectstorage_bucket" "files" {
  compartment_id = var.compartment_id
  namespace      = local.namespace
  name           = "tf-course-files"
  access_type    = "NoPublicAccess"
  versioning     = "Enabled"
}

resource "oci_objectstorage_object" "hello" {
  namespace    = local.namespace
  bucket       = oci_objectstorage_bucket.files.name
  object       = "docs/hello.txt"
  content      = "Hello from Object Storage\n"
  content_type = "text/plain"
}

resource "time_offset" "tomorrow" {
  offset_days = 1
}

resource "oci_objectstorage_preauthrequest" "hello" {
  namespace    = local.namespace
  bucket       = oci_objectstorage_bucket.files.name
  name         = "read-hello"
  access_type  = "ObjectRead"
  object_name  = oci_objectstorage_object.hello.object
  time_expires = time_offset.tomorrow.rfc3339
}

output "link" {
  value     = "https://objectstorage.${var.region}.oraclecloud.com${oci_objectstorage_preauthrequest.hello.access_uri}"
  sensitive = true
}
```

- `time_offset`: calculates "tomorrow" **once**, and stores it. With `timestamp()` the link would be new at each run.
- `oci_objectstorage_preauthrequest`: a link that works without login. Everybody who has it can read the file. So the output is sensitive.

```bash
terraform init && terraform apply
curl -s "$(terraform output -raw link)"
terraform destroy
```

If `destroy` says `BucketNotEmpty`, old versions are still in it: `oci os object bulk-delete-versions --bucket-name tf-course-files --force`.

## 13.3 Many equal servers

*Time: about 15 min*

One by one with `for_each` is good for a few servers with names. For many equal ones there are three resources:

```mermaid
flowchart LR
  C["Instance configuration<br/>the template"] --> P["Instance pool<br/>keeps N servers"]
  A["Autoscaling<br/>changes N by CPU or time"] --> P
  P --> L["Load balancer<br/>backend set"]
```

**How to read it**

1. The configuration is the plan of one server.
2. The pool holds the number, spreads the servers over the data centres, and replaces broken ones.
3. Autoscaling changes the number between a minimum and a maximum.

```hcl
# fragment
resource "oci_autoscaling_auto_scaling_configuration" "web" {
  compartment_id       = var.compartment_id
  display_name         = "web"
  cool_down_in_seconds = 300
  auto_scaling_resources {
    id   = oci_core_instance_pool.web.id
    type = "instancePool"
  }
  policies {
    policy_type = "threshold"
    capacity {
      initial = 2
      min     = 2
      max     = 6
    }
    rules {
      display_name = "more"
      action {
        type  = "CHANGE_COUNT_BY"
        value = 1
      }
      metric {
        metric_type = "CPU_UTILIZATION"
        threshold {
          operator = "GT"
          value    = 70
        }
      }
    }
    rules {
      display_name = "fewer"
      action {
        type  = "CHANGE_COUNT_BY"
        value = -1
      }
      metric {
        metric_type = "CPU_UTILIZATION"
        threshold {
          operator = "LT"
          value    = 30
        }
      }
    }
  }
}
```

**Two owners of one number.** Autoscaling changes the size, and Terraform wants its own size back. So the pool needs `lifecycle { ignore_changes = [size] }`. And an instance configuration that is in use cannot be deleted. Give it `create_before_destroy = true` and no fixed name.

**Backups of disks:** assign a policy with `oci_core_volume_backup_policy_assignment`. Oracle offers *bronze*, *silver* and *gold*. A backup that nobody has ever restored is only a hope.

## Common problems

*Time: about 5 min*

| You see | Reason | Fix |
|---|---|---|
| `Out of host capacity` | No free server of this shape in this data centre | Another availability domain, another time, another shape |
| `Shape ... is not valid for image` | Arm image on x86, or the other way | `shape` in the image data source |
| The load balancer says `502` | The servers are not ready, or port 80 is closed in the system | Wait, then look at `/var/log/cloud-init-output.log` on the server |
| Backend health is *Critical* | NSG, firewall in the system, or a wrong `url_path` | Check them in this order |
| cloud-init did nothing | The first line is not `#cloud-config` | Correct it, and replace the server |
| The plan wants to replace all servers | A new image, or changed `user_data` | `ignore_changes`, or do it on purpose, one by one |

## Key points to remember

*Time: about 5 min*

- Shape and image must have the same processor type.
- cloud-init runs once, and Terraform does not wait for it.
- Two firewalls: NSG in the cloud, and firewalld in the system.
- A disk lives in one availability domain.
- Buckets: private, with versions, with a rule for old files.
- With autoscaling, Terraform must ignore the size.

## Skill check

*Time: about 10 min*

1. What is the difference between a boot volume and a block volume?
2. `apply` is finished, but the website does not answer. Give two reasons.
3. Why do we ignore changes of the image?
4. In which availability domain must the data disk be?
5. How do you give an external partner one file for one day?
6. Which argument stops a fight between autoscaling and Terraform?
7. You want to read a log file on a private server. Name two ways.
8. Why is `for_each = oci_core_instance.web` useful for the backends?

<details>
<summary>Answers</summary>

1. The boot volume holds the system and belongs to the server. A block volume is an extra disk that lives on its own.
2. cloud-init is still running, or a firewall blocks the port (NSG or firewalld). Also possible: the health check fails.
3. A newer image would replace the servers at any time, without a decision.
4. In the same one as the server.
5. With a pre-authenticated request that ends after one day.
6. `ignore_changes = [size]` in the pool.
7. OCI Bastion, Cloud Shell with a private network, or Run Command.
8. Each server gets exactly one backend. A new server in the map gets its backend without more code.

</details>

## References

- [Compute shapes](https://docs.oracle.com/en-us/iaas/Content/Compute/References/computeshapes.htm)
- [Load Balancer overview](https://docs.oracle.com/en-us/iaas/Content/Balance/Concepts/balanceoverview.htm)
- [Bastion overview](https://docs.oracle.com/en-us/iaas/Content/Bastion/Concepts/bastionoverview.htm)
- [Object Storage overview](https://docs.oracle.com/en-us/iaas/Content/Object/Concepts/objectstorageoverview.htm)
- [cloud-init documentation](https://cloudinit.readthedocs.io/)
