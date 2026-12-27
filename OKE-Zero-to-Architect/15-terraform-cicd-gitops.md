# Module 15: Terraform, CI/CD and GitOps

**Level:** Advanced · **Cost:** Paid with the default values. The free profile values are shown in Lab 15A · **MyLearn module covered:** Beyond the course outline. Needed for real jobs

Previous: [Module 14: Security II](14-security-images-encryption.md) · [Course home](README.md) · Next: [Module 16: Architect design](16-architect-design.md)

> **Before you start.** You need: Terraform for Lab 15A, a GitHub account for Lab 15B, and a cluster with the namespace `demo` (Lab 8B) for Lab 15C. Lab 15A builds a **second** platform, so you pay for both while they run.
>
> First load your settings with `source ~/oke-course/env.sh`. Quick check: `terraform version`. If something is missing, see [Come back after a break](00-setup-accounts-and-cost.md#08-come-back-after-a-break).

## Learning objectives

After this module you can:

- Build the whole OKE platform from code
- Create a pipeline that builds, scans and releases an image
- Run deployments with GitOps, and promote between environments

## Time plan

**Total time.** First round: **3 h 50 min** in 4 sessions

| Part | Time | Round | Session |
|---|---|---|---|
| Start from zero | 10 min | First | 1 |
| 15.1 Why code | 5 min | First | 1 |
| 15.2 Lab 15A: OKE with Terraform | 1 h 30 min | First | 2 |
| 15.3 Lab 15B: Pipeline with GitHub Actions | 1 h | First | 3 |
| 15.4 Lab 15C: GitOps with Argo CD | 45 min | First | 4 |
| 15.5 Promotion | 5 min | First | 4 |
| Key points to remember | 5 min | First | 4 |
| Skill check | 10 min | First | 4 |

The times are estimates for a first try. [How to use them](README.md#how-much-time-you-need).

## Start from zero

*Time: about 10 min*

**Before this module:** you have created a cluster by hand or by CLI ([Module 4](04-oke-introduction-managed-nodes.md)), and know Git and YAML ([Foundation 1](00-1-foundations-computers-linux-networks.md)).

### The problem

You clicked for an hour to build a cluster. Now the boss wants the same for test, and the same in another region. Will you remember each click? And who changed the firewall rule last week?

### The ideas

| Term | Idea | Comparison |
|---|---|---|
| **Infrastructure as code (Terraform)** | A file describes the cloud. A tool builds it | A building plan. From the same plan you get the same house |
| **CI, continuous integration** | Each change is built and tested automatically | Quality control on the assembly line |
| **CD, continuous delivery** | Tested versions go to the servers automatically | The conveyor belt to the shop |
| **GitOps** | Git holds the wish for the cluster. A program in the cluster compares and corrects | The thermostat again, with Git as the dial |

### Git in one minute

A **repository** is a folder with a memory. A **commit** is one saved state. A **branch** is a separate line of work. A **pull request** asks others to check your change before it joins the main line. So for each change you know who, when and why.

### Terraform in one minute

| Command | What it does |
|---|---|
| `terraform init` | Loads the provider, the plugin for OCI |
| `terraform plan` | Shows what *would* change. Always read it |
| `terraform apply` | Does it |
| `terraform destroy` | Deletes everything in the plan |

Terraform remembers what it built in the **state** file. The file can contain secrets, so store it protected and never in Git.

### The complete line

```mermaid
flowchart LR
  A["Developer<br/>pushes code"] --> B["Pipeline:<br/>test, build, scan"] --> C["Registry"] --> D["New version<br/>written in Git"] --> E["Argo CD<br/>sees it"] --> F["Cluster"]
```

## 15.1 Why code

*Time: about 5 min*

Console clicks cannot be reviewed, repeated or recovered. A simple division of work:

| Layer | Tool |
|---|---|
| Network, cluster, node pools, IAM, Vault | Terraform or OCI Resource Manager |
| Cluster add-ons, controllers, policies | GitOps (Argo CD or Flux) |
| Applications | GitOps, with Helm or Kustomize |
| Images | CI pipeline |

Do not manage applications from Terraform. A cluster rebuild and an application release should not depend on each other.

## 15.2 Lab 15A: OKE with Terraform

> **Time:** about 1 h 30 min, and 30 min of it is waiting
>
> **What we do:** You build the whole platform of Lab 4B again, this time from a file.
>
> **Why:** A file can be checked, repeated and undone. Nobody remembers 60 clicks.
>
> **How:** You write what you want. Terraform compares it with OCI and makes the difference.
>
> **You are done when:** `terraform plan` a second time says *No changes*.

This configuration uses network security groups, which are better than security lists for production.

Create a folder `~/oke-course/tf` with this file:

```hcl
# main.tf
terraform {
  required_version = ">= 1.5"
  required_providers {
    oci = {
      source  = "oracle/oci"
      version = ">= 7.0"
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
variable "admin_cidr" {
  type        = string
  description = "Your public IP with /32. Only this address can reach the API."
}
variable "kubernetes_version" {
  type    = string
  default = "v1.37.1"
}
variable "cluster_type" {
  type    = string
  default = "ENHANCED_CLUSTER"
  validation {
    condition     = contains(["BASIC_CLUSTER", "ENHANCED_CLUSTER"], var.cluster_type)
    error_message = "Use BASIC_CLUSTER or ENHANCED_CLUSTER."
  }
}
variable "node" {
  description = "Size and number of the worker nodes"
  type        = object({ shape = string, ocpus = number, memory = number, count = number })
  default     = { shape = "VM.Standard.E5.Flex", ocpus = 2, memory = 16, count = 3 }
}

locals {
  cidr = {
    api     = "10.0.0.0/29"
    workers = "10.0.1.0/24"
    lb      = "10.0.2.0/24"
    pods    = "10.0.32.0/19"
  }
  any = "0.0.0.0/0"
  osn = data.oci_core_services.all.services[0]
}

data "oci_core_services" "all" {
  filter {
    name   = "name"
    values = ["All .* Services In Oracle Services Network"]
    regex  = true
  }
}

data "oci_identity_availability_domains" "ads" {
  compartment_id = var.tenancy_id
}

# ---------- Network ----------
resource "oci_core_vcn" "this" {
  compartment_id = var.compartment_id
  cidr_blocks    = ["10.0.0.0/16"]
  display_name   = "oke-tf"
  dns_label      = "oketf"
}

resource "oci_core_internet_gateway" "this" {
  compartment_id = var.compartment_id
  vcn_id         = oci_core_vcn.this.id
}

resource "oci_core_nat_gateway" "this" {
  compartment_id = var.compartment_id
  vcn_id         = oci_core_vcn.this.id
}

resource "oci_core_service_gateway" "this" {
  compartment_id = var.compartment_id
  vcn_id         = oci_core_vcn.this.id
  services {
    service_id = local.osn.id
  }
}

resource "oci_core_route_table" "public" {
  compartment_id = var.compartment_id
  vcn_id         = oci_core_vcn.this.id
  display_name   = "public"
  route_rules {
    destination       = local.any
    network_entity_id = oci_core_internet_gateway.this.id
  }
}

resource "oci_core_route_table" "private" {
  compartment_id = var.compartment_id
  vcn_id         = oci_core_vcn.this.id
  display_name   = "private"
  route_rules {
    destination       = local.any
    network_entity_id = oci_core_nat_gateway.this.id
  }
  route_rules {
    destination       = local.osn.cidr_block
    destination_type  = "SERVICE_CIDR_BLOCK"
    network_entity_id = oci_core_service_gateway.this.id
  }
}

# Empty security list: all access is defined in the NSGs below
resource "oci_core_security_list" "empty" {
  compartment_id = var.compartment_id
  vcn_id         = oci_core_vcn.this.id
  display_name   = "empty"
}

resource "oci_core_subnet" "this" {
  for_each                   = local.cidr
  compartment_id             = var.compartment_id
  vcn_id                     = oci_core_vcn.this.id
  display_name               = each.key
  dns_label                  = each.key
  cidr_block                 = each.value
  security_list_ids          = [oci_core_security_list.empty.id]
  route_table_id             = contains(["api", "lb"], each.key) ? oci_core_route_table.public.id : oci_core_route_table.private.id
  prohibit_public_ip_on_vnic = !contains(["api", "lb"], each.key)
}

# ---------- Network security groups ----------
resource "oci_core_network_security_group" "this" {
  for_each       = local.cidr
  compartment_id = var.compartment_id
  vcn_id         = oci_core_vcn.this.id
  display_name   = "nsg-${each.key}"
}

locals {
  # peer is an NSG name, a CIDR, or "osn". Ports are null for all ports. Protocol: 6 TCP, 1 ICMP, all
  rules = {
    api_in_workers     = { nsg = "api", dir = "INGRESS", peer = "workers", proto = "6", ports = [6443, 6443] }
    api_in_workers_cp  = { nsg = "api", dir = "INGRESS", peer = "workers", proto = "6", ports = [12250, 12250] }
    api_in_pods        = { nsg = "api", dir = "INGRESS", peer = "pods", proto = "6", ports = [6443, 6443] }
    api_in_pods_cp     = { nsg = "api", dir = "INGRESS", peer = "pods", proto = "6", ports = [12250, 12250] }
    api_in_admin       = { nsg = "api", dir = "INGRESS", peer = var.admin_cidr, proto = "6", ports = [6443, 6443] }
    api_in_icmp        = { nsg = "api", dir = "INGRESS", peer = "workers", proto = "1", ports = null }
    api_out_osn        = { nsg = "api", dir = "EGRESS", peer = "osn", proto = "6", ports = null }
    api_out_kubelet    = { nsg = "api", dir = "EGRESS", peer = "workers", proto = "6", ports = [10250, 10250] }
    api_out_icmp       = { nsg = "api", dir = "EGRESS", peer = "workers", proto = "1", ports = null }
    api_out_pods       = { nsg = "api", dir = "EGRESS", peer = "pods", proto = "all", ports = null }
    wrk_in_kubelet     = { nsg = "workers", dir = "INGRESS", peer = "api", proto = "6", ports = [10250, 10250] }
    wrk_in_icmp        = { nsg = "workers", dir = "INGRESS", peer = local.any, proto = "1", ports = null }
    wrk_in_lb          = { nsg = "workers", dir = "INGRESS", peer = "lb", proto = "6", ports = [30000, 32767] }
    wrk_in_lb_health   = { nsg = "workers", dir = "INGRESS", peer = "lb", proto = "6", ports = [10256, 10256] }
    wrk_in_pods        = { nsg = "workers", dir = "INGRESS", peer = "pods", proto = "all", ports = null }
    wrk_out_api        = { nsg = "workers", dir = "EGRESS", peer = "api", proto = "6", ports = [6443, 6443] }
    wrk_out_api_cp     = { nsg = "workers", dir = "EGRESS", peer = "api", proto = "6", ports = [12250, 12250] }
    wrk_out_pods       = { nsg = "workers", dir = "EGRESS", peer = "pods", proto = "all", ports = null }
    wrk_out_osn        = { nsg = "workers", dir = "EGRESS", peer = "osn", proto = "6", ports = null }
    wrk_out_icmp       = { nsg = "workers", dir = "EGRESS", peer = local.any, proto = "1", ports = null }
    wrk_out_https      = { nsg = "workers", dir = "EGRESS", peer = local.any, proto = "6", ports = [443, 443] }
    pods_in_workers    = { nsg = "pods", dir = "INGRESS", peer = "workers", proto = "all", ports = null }
    pods_in_api        = { nsg = "pods", dir = "INGRESS", peer = "api", proto = "all", ports = null }
    pods_in_pods       = { nsg = "pods", dir = "INGRESS", peer = "pods", proto = "all", ports = null }
    pods_in_lb         = { nsg = "pods", dir = "INGRESS", peer = "lb", proto = "all", ports = null }
    pods_out_pods      = { nsg = "pods", dir = "EGRESS", peer = "pods", proto = "all", ports = null }
    pods_out_workers   = { nsg = "pods", dir = "EGRESS", peer = "workers", proto = "all", ports = null }
    pods_out_api       = { nsg = "pods", dir = "EGRESS", peer = "api", proto = "6", ports = [6443, 6443] }
    pods_out_api_cp    = { nsg = "pods", dir = "EGRESS", peer = "api", proto = "6", ports = [12250, 12250] }
    pods_out_osn       = { nsg = "pods", dir = "EGRESS", peer = "osn", proto = "6", ports = null }
    pods_out_https     = { nsg = "pods", dir = "EGRESS", peer = local.any, proto = "6", ports = [443, 443] }
    lb_in_http         = { nsg = "lb", dir = "INGRESS", peer = local.any, proto = "6", ports = [80, 80] }
    lb_in_https        = { nsg = "lb", dir = "INGRESS", peer = local.any, proto = "6", ports = [443, 443] }
    lb_out_nodeports   = { nsg = "lb", dir = "EGRESS", peer = "workers", proto = "6", ports = [30000, 32767] }
    lb_out_node_health = { nsg = "lb", dir = "EGRESS", peer = "workers", proto = "6", ports = [10256, 10256] }
    lb_out_pods        = { nsg = "lb", dir = "EGRESS", peer = "pods", proto = "all", ports = null }
  }
  resolved = {
    for k, r in local.rules : k => merge(r, {
      peer_type = r.peer == "osn" ? "SERVICE_CIDR_BLOCK" : contains(keys(local.cidr), r.peer) ? "NETWORK_SECURITY_GROUP" : "CIDR_BLOCK"
      peer_id   = r.peer == "osn" ? local.osn.cidr_block : contains(keys(local.cidr), r.peer) ? oci_core_network_security_group.this[r.peer].id : r.peer
    })
  }
}

resource "oci_core_network_security_group_security_rule" "this" {
  for_each                  = local.resolved
  network_security_group_id = oci_core_network_security_group.this[each.value.nsg].id
  direction                 = each.value.dir
  protocol                  = each.value.proto
  description               = each.key
  source                    = each.value.dir == "INGRESS" ? each.value.peer_id : null
  source_type               = each.value.dir == "INGRESS" ? each.value.peer_type : null
  destination               = each.value.dir == "EGRESS" ? each.value.peer_id : null
  destination_type          = each.value.dir == "EGRESS" ? each.value.peer_type : null

  dynamic "tcp_options" {
    for_each = each.value.ports == null ? [] : [each.value.ports]
    content {
      destination_port_range {
        min = tcp_options.value[0]
        max = tcp_options.value[1]
      }
    }
  }
  dynamic "icmp_options" {
    for_each = each.value.proto == "1" ? [1] : []
    content {
      type = 3
      code = 4
    }
  }
}

# ---------- Cluster ----------
resource "oci_containerengine_cluster" "this" {
  compartment_id     = var.compartment_id
  vcn_id             = oci_core_vcn.this.id
  name               = "oke-tf"
  kubernetes_version = var.kubernetes_version
  type               = var.cluster_type

  cluster_pod_network_options {
    cni_type = "OCI_VCN_IP_NATIVE"
  }
  endpoint_config {
    subnet_id            = oci_core_subnet.this["api"].id
    nsg_ids              = [oci_core_network_security_group.this["api"].id]
    is_public_ip_enabled = true
  }
  options {
    service_lb_subnet_ids = [oci_core_subnet.this["lb"].id]
    kubernetes_network_config {
      services_cidr = "10.96.0.0/16"
    }
  }
  lifecycle {
    prevent_destroy = false # set to true in production
  }
}

data "oci_containerengine_node_pool_option" "this" {
  node_pool_option_id = oci_containerengine_cluster.this.id
  compartment_id      = var.compartment_id
}

locals {
  is_arm = strcontains(var.node.shape, "A1.")
  images = [
    for s in data.oci_containerengine_node_pool_option.this.sources : s.image_id
    if strcontains(s.source_name, "OKE-${trimprefix(var.kubernetes_version, "v")}") &&
    strcontains(s.source_name, "aarch64") == local.is_arm && !strcontains(s.source_name, "GPU")
  ]
}

resource "oci_containerengine_node_pool" "main" {
  compartment_id     = var.compartment_id
  cluster_id         = oci_containerengine_cluster.this.id
  name               = "main"
  kubernetes_version = var.kubernetes_version
  node_shape         = var.node.shape
  ssh_public_key     = var.ssh_public_key

  node_shape_config {
    ocpus         = var.node.ocpus
    memory_in_gbs = var.node.memory
  }
  node_source_details {
    source_type             = "IMAGE"
    image_id                = local.images[0]
    boot_volume_size_in_gbs = 50
  }
  node_config_details {
    size    = var.node.count
    nsg_ids = [oci_core_network_security_group.this["workers"].id]
    dynamic "placement_configs" {
      for_each = data.oci_identity_availability_domains.ads.availability_domains
      content {
        availability_domain = placement_configs.value.name
        subnet_id           = oci_core_subnet.this["workers"].id
      }
    }
    node_pool_pod_network_option_details {
      cni_type          = "OCI_VCN_IP_NATIVE"
      max_pods_per_node = 31
      pod_subnet_ids    = [oci_core_subnet.this["pods"].id]
      pod_nsg_ids       = [oci_core_network_security_group.this["pods"].id]
    }
  }
  initial_node_labels {
    key   = "pool"
    value = "main"
  }
  lifecycle {
    ignore_changes = [node_source_details[0].image_id] # remove to roll out new images
  }
  depends_on = [oci_core_network_security_group_security_rule.this]
}

output "cluster_id" { value = oci_containerengine_cluster.this.id }
output "lb_nsg_id" { value = oci_core_network_security_group.this["lb"].id }
output "kubeconfig_command" {
  value = "oci ce cluster create-kubeconfig --cluster-id ${oci_containerengine_cluster.this.id} --region ${var.region} --token-version 2.0.0 --kube-endpoint PUBLIC_ENDPOINT --file ~/.kube/config"
}
```

**The important lines**

- `terraform { ... }`, `provider "oci" { ... }`: which Terraform and which plug-in are needed, and in which region to work.
- `variable "..." { ... }`: the questions. The same file works for everybody, with other answers.
- `locals { ... }`: names for values that are used several times, such as the address ranges.
- `data "..." "..." { ... }`: *reads* something that already exists. It creates nothing.
- `resource "..." "..." { ... }`: *creates* something. The first word is the kind, and the second is your name for it.
- `for_each`: makes one copy for each entry of a list. So one block makes four subnets, and one block makes all firewall rules.
- `oci_core_vcn.this.id`: uses the result of another block. So Terraform knows the right order by itself.
- `lifecycle { ignore_changes = [...] }`: do not replace the nodes only because Oracle published a newer image.
- `output "..." { ... }`: what is printed at the end.

```bash
source ~/oke-course/env.sh && cd ~/oke-course/tf
export TF_VAR_region="$REGION" TF_VAR_tenancy_id="$TENANCY_ID" TF_VAR_compartment_id="$COMPARTMENT_ID"
export TF_VAR_kubernetes_version="$K8S_VERSION" TF_VAR_ssh_public_key="$(cat ~/.ssh/id_rsa.pub)"
export TF_VAR_admin_cidr="$(curl -s https://ifconfig.me)/32"
# Free profile only:
# export TF_VAR_cluster_type=BASIC_CLUSTER
# export TF_VAR_node='{"shape":"VM.Standard.A1.Flex","ocpus":1,"memory":6,"count":2}'
terraform init && terraform fmt -check && terraform validate
terraform plan -out tf.plan
terraform apply tf.plan
eval "$(terraform output -raw kubeconfig_command)" && kubectl get nodes
terraform destroy         # after the lab. Delete LoadBalancer services and PVCs first
```

**What each line does**

- `source ~/oke-course/env.sh && cd ~/oke-course/tf`: loads your settings and goes to the folder with `main.tf`.
- `export TF_VAR_...=...`: answers the questions. Terraform takes each environment variable that begins with `TF_VAR_`.
- `terraform init`: downloads the OCI plug-in. Needed once for each folder.
- `terraform fmt -check && terraform validate`: is the format right, and does the file make sense? Nothing is created.
- `terraform plan -out tf.plan`: the preview. `+` is new, `~` is changed, `-` is deleted. **Always read the last line**.
- `terraform apply tf.plan`: does exactly what the preview said.
- `eval "$(terraform output -raw kubeconfig_command)" && kubectl get nodes`: runs the command that Terraform printed, and tests the access.
- `terraform destroy`: deletes everything from this file.

Delete your Lab 4B cluster first if your account allows only one cluster of that type. Pay-as-you-go accounts start with one basic and one enhanced cluster per region.

`LoadBalancer` services on this cluster need the load balancer NSG, because the security list is empty:

```yaml
# fragment
metadata:
  annotations:
    oci.oraclecloud.com/oci-network-security-groups: "<lb_nsg_id output>"
    oci.oraclecloud.com/security-rule-management-mode: "None"
```

**The important lines**

- `oci-network-security-groups: "<lb_nsg_id output>"`: puts the load balancer in the right firewall group. You get the value with `terraform output lb_nsg_id`.
- `security-rule-management-mode: "None"`: OKE changes no rules, because Terraform manages them. Two managers for one thing always end in a fight.

**Picture: how Terraform decides**

```mermaid
flowchart LR
  C["Code:<br/>3 nodes"] --> P["terraform plan"]
  S["State:<br/>what I built"] --> P
  R["Real cloud:<br/>2 nodes"] --> P
  P --> D["Difference:<br/>+1 node"] --> Y{"You read it<br/>and agree?"}
  Y -->|yes| A["apply"] --> R
  A --> S
  Y -->|no| N["Nothing happens"]
```

**How to read it**

1. The plan compares three things: your wish, its memory and the reality.
2. The result is only a proposal. The diamond is **your** task.
3. Look for the words *destroy* and *replace* before you agree.
4. After `apply`, reality and memory are updated. If the memory is lost, Terraform wants to build everything again.

### State

The Terraform state holds sensitive data. For a team, store it remotely in a private, versioned Object Storage bucket (the native `oci` backend exists from Terraform 1.12) or let **OCI Resource Manager** keep it. Never commit `terraform.tfstate` or `*.tfvars` with secrets.

### Official module

For production, evaluate [`oracle-terraform-modules/oke/oci`](https://github.com/oracle-terraform-modules/terraform-oci-oke). It covers bastion, operator host, all node types, add-ons and autoscaling. Build it by hand once, as above, so you understand what the module does.

## 15.3 Lab 15B: Pipeline with GitHub Actions

> **Time:** about 1 h, and 10 min of it is waiting
>
> **What we do:** Each change in the code builds, checks and publishes a new image.
>
> **Why:** People forget steps. A pipeline does not.
>
> **How:** A file in your repository tells GitHub what to run after each push.
>
> **You are done when:** A push starts the run, and the new image appears in OCIR.

Store these as GitHub **secrets**: `OCIR_USERNAME` (`<namespace>/<user>`) and `OCIR_TOKEN`. Use a dedicated OCI user whose group may only `use repos` in one compartment. Store `OCIR_HOST` and `OCIR_IMAGE` as repository variables.

```yaml
# .github/workflows/release.yaml
name: release
on:
  push:
    branches: [main]
    paths: ["app/**"]
permissions:
  contents: write
jobs:
  build:
    runs-on: ubuntu-latest
    env:
      TAG: ${{ github.sha }}
      IMAGE: ${{ vars.OCIR_IMAGE }}
    steps:
      - uses: actions/checkout@v7
      - uses: docker/setup-qemu-action@v4
      - uses: docker/setup-buildx-action@v4
      - name: Build for scanning
        run: docker buildx build --load -t scan-me app
      - name: Scan and stop on serious findings
        run: |
          docker run --rm -v /var/run/docker.sock:/var/run/docker.sock docker.io/aquasec/trivy:latest \
            image --exit-code 1 --severity HIGH,CRITICAL --ignore-unfixed scan-me
      - uses: docker/login-action@v4
        with:
          registry: ${{ vars.OCIR_HOST }}
          username: ${{ secrets.OCIR_USERNAME }}
          password: ${{ secrets.OCIR_TOKEN }}
      - name: Push for x86 and Arm
        run: docker buildx build --platform linux/amd64,linux/arm64 -t "$IMAGE:$TAG" --push app
      - name: Update the GitOps manifest
        run: |
          (cd deploy/overlays/dev && kustomize edit set image demo="$IMAGE:$TAG")
          git config user.name ci && git config user.email ci@example.com
          git commit -am "deploy: $TAG" && git push
```

**The important lines**

- `on: push ... paths: ["app/**"]`: starts only when something in `app/` changed on `main`.
- `TAG: ${{ github.sha }}`: the version is the ID of the commit. So you can find the code for each image.
- `Build for scanning`, `Scan and stop on serious findings`: builds locally and checks. `--exit-code 1` makes the run fail, so a bad image is never published.
- `docker/login-action`, `Push for x86 and Arm`: signs in with the stored secrets and publishes.
- `Update the GitOps manifest`: writes the new version into the file in Git. Argo CD does the rest.

The pipeline never touches the cluster. It only changes Git. In production, pin actions to a commit hash.

**OCI DevOps** is Oracle's alternative, with build pipelines, deployment pipelines to OKE, approvals, and canary and blue/green strategies. Because it runs inside OCI it can deploy to private clusters with IAM and no stored keys. The flow is the same: build stage → deliver to OCIR → OKE deployment stage.

## 15.4 Lab 15C: GitOps with Argo CD

> **Time:** about 45 min, and 5 min of it is waiting
>
> **What we do:** The cluster takes its state from Git by itself.
>
> **Why:** You always know what runs and who changed it, and the pipeline needs no access to the cluster.
>
> **How:** Argo CD compares Git and cluster again and again.
>
> **You are done when:** You change the number of replicas in Git, and the cluster follows.

```bash
kubectl create namespace argocd
kubectl apply -n argocd --server-side -f https://raw.githubusercontent.com/argoproj/argo-cd/stable/manifests/install.yaml
kubectl -n argocd wait deploy --all --for=condition=Available --timeout=300s
kubectl -n argocd get secret argocd-initial-admin-secret -o jsonpath='{.data.password}' | base64 -d; echo
kubectl -n argocd port-forward svc/argocd-server 8443:443
```

**What each line does**

- `kubectl create namespace argocd`: the place for Argo CD.
- `kubectl apply -n argocd --server-side -f https://...`: installs it. `--server-side` is needed, because some of its definitions are too long for the normal way.
- `kubectl -n argocd wait deploy --all ...`: waits for all its parts.
- `kubectl -n argocd get secret argocd-initial-admin-secret ...`: the first password of the user `admin`. Change it afterwards.
- `kubectl -n argocd port-forward svc/argocd-server 8443:443`: opens the web page at `https://localhost:8443`.

Repository layout with Kustomize:

```text
app/                      source and Dockerfile
deploy/base/              deployment.yaml, service.yaml, kustomization.yaml
deploy/overlays/dev/      kustomization.yaml: image tag, 1 replica
deploy/overlays/prod/     kustomization.yaml: image tag, 3 replicas, PDB, HPA
```

```yaml
# application.yaml
apiVersion: argoproj.io/v1alpha1
kind: Application
metadata: {name: demo-dev, namespace: argocd}
spec:
  project: default
  source:
    repoURL: https://github.com/<you>/<repo>.git
    targetRevision: main
    path: deploy/overlays/dev
  destination: {server: https://kubernetes.default.svc, namespace: demo}
  syncPolicy:
    automated: {prune: true, selfHeal: true}
    syncOptions: [CreateNamespace=true]
```

**The important lines**

- `source: repoURL ... path`: where the truth is: which repository, which branch, which folder.
- `destination`: where it should go: this cluster, namespace `demo`.
- `prune: true`: what you delete in Git is deleted in the cluster too.
- `selfHeal: true`: changes by hand in the cluster are put back.

**Experiments:**

1. Change replicas in Git, and watch the cluster follow.
2. Run `kubectl -n demo scale deploy/demo --replicas=5`. Argo CD puts it back. This is *self-healing*, and it is also why you exclude `replicas` when you use an HPA.
3. Roll back with `git revert`.

**Picture: the GitOps loop**

```mermaid
flowchart LR
  D["Developer"] -->|"pull request"| G["Git:<br/>desired state"]
  A["Argo CD<br/>in the cluster"] -->|"reads"| G
  A -->|"compares"| K["Cluster:<br/>actual state"]
  A -->|"corrects"| K
  H["Change by hand"] -.-> K
  K -.->|"seen and undone"| A
```

**How to read it**

1. Nobody pushes to the cluster from outside. Argo CD sits inside and **pulls**.
2. So the pipeline needs no key for the cluster.
3. The dotted way shows a change by hand. Argo CD sees the difference and sets it back, if self-healing is on.
4. It is the same control loop as in Module 3. Only the wish now lives in Git.

**Animation: from a commit to production**

One change, from the commit to the running pods.

![Animation: From a commit to production](images/gitops.gif)

<details>
<summary>The steps as text</summary>

1. A developer changes the code. After a review it is merged in Git.
2. The pipeline starts by itself: build, test and scan.
3. All tests are good. The new image goes to the registry.
4. The pipeline writes the new version into the manifests. It never touches the cluster.
5. Argo CD, inside the cluster, sees: Git and cluster are different.
6. It updates the cluster. The nodes pull the new image.

</details>

## 15.5 Promotion

*Time: about 5 min*

```mermaid
flowchart LR
  C["Commit"] --> B["Build, test, scan, sign"] --> R["OCIR"]
  B --> D["Dev: automatic"]
  D -->|Pull request| S["Staging: tests"]
  S -->|Approved pull request| P["Production: canary, then 100%"]
```

Build the image **once**, and promote the same digest through every environment. Never rebuild for production.

## Key points to remember

*Time: about 5 min*

- What is not in code cannot be repeated.
- Always read the plan before `apply`.
- Protect the Terraform state.
- Build an image once, then move the same image through test to production.
- With GitOps nobody changes the cluster by hand. If they do, it is corrected.
- To go back, revert the commit.

## Skill check

*Time: about 10 min*

1. Why store Terraform state remotely?
2. In GitOps, which system needs cluster credentials: the CI pipeline or the cluster itself?
3. Someone changes a Deployment by hand. What does self-heal do?
4. Why promote a digest and not rebuild?
5. When is OCI DevOps a better choice than an external CI service?

<details>
<summary>Answers</summary>

1. For sharing, locking and recovery, and to protect sensitive content.
2. Only the cluster. Argo CD inside it pulls from Git.
3. It returns the object to the state in Git.
4. So production runs exactly what was tested.
5. For private clusters, and when IAM-based access without stored credentials matters.

</details>

## References

- [Terraform OCI provider](https://registry.terraform.io/providers/oracle/oci/latest/docs)
- [OCI Resource Manager](https://docs.oracle.com/en-us/iaas/Content/ResourceManager/home.htm)
- [OCI DevOps](https://docs.oracle.com/en-us/iaas/Content/devops/using/home.htm)
- [Argo CD documentation](https://argo-cd.readthedocs.io/)
