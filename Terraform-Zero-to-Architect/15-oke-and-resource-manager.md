# Module 15: OKE and OCI Resource Manager

**Level:** Advanced · **Cost:** Lab 15A is paid with the default size. Lab 15B is free

Previous: [Module 14: OCI IAM, database and secrets](14-oci-iam-database-secrets.md) · [Course home](README.md) · Next: [Module 16: Code quality, linting and checks](16-code-quality-and-checks.md)

> **Before you start.** You need [Module 12](12-oci-provider-and-network.md) to [Module 14](14-oci-iam-database-secrets.md). For Lab 15A, a basic idea of Kubernetes helps. The OKE course in this repository (folder `OKE-Zero-to-Architect`) starts from zero. Load your settings with `source ~/tf-course/env.sh`.

## Learning objectives

After this module you can:

- Build a Kubernetes cluster in OCI with a network, rules and nodes
- Say where Terraform ends and where GitOps begins
- Run Terraform as a service with OCI Resource Manager
- Make a form for users with a `schema.yaml`
- Export existing resources, and find drift in the service

## Time plan

**Total time.** First round: **1 h 40 min** in 2 sessions · Second round: **10 min** · Extra cost: **1 h 40 min**

| Part | Time | Round | Session |
|---|---|---|---|
| Start from zero | 15 min | First | 1 |
| 15.1 What belongs to Terraform? | 10 min | First | 1 |
| Lab 15A: A cluster with nodes | 1 h 40 min | Extra cost | – |
| 15.2 Resource Manager: the service | 10 min | First | 1 |
| Lab 15B: Your first stack with a form | 45 min | First | 1 |
| 15.3 Resource discovery | 10 min | Second | – |
| Common problems | 5 min | First | 1 |
| Key points to remember | 5 min | First | 1 |
| Skill check | 10 min | First | 2 |

The times are estimates for a first try. [How to use them](README.md#how-much-time-you-need).

## Start from zero

*Time: about 15 min*

### Kubernetes in one minute

**Kubernetes** runs containers on many servers. You say "three copies of my shop", and it keeps three copies running. It has two parts:

| Part | Job | Who runs it in OKE |
|---|---|---|
| **Control plane** | The brain: API, planning, memory | Oracle |
| **Worker nodes** | The servers that run the containers | You choose them, in *node pools* |

**OKE**, the *OCI Kubernetes Engine*, is Kubernetes as a service. A **basic** cluster has no fee. An **enhanced** cluster has a fee, more functions and an SLA. You pay for the nodes in both cases.

### Resource Manager in one minute

Until now, Terraform ran on **your** computer. Your key, your state, your version. **Resource Manager** is Terraform inside OCI:

| On your computer | In Resource Manager |
|---|---|
| Folder with `.tf` files | **Stack** |
| `terraform plan`, `apply`, `destroy` | **Job** |
| State file | Kept by the service, and locked |
| Your API key | The rights of the user who starts the job |
| Variables in `.tfvars` | A form in the Console |

The service has no price. You pay only for what the stack creates.

## 15.1 What belongs to Terraform?

*Time: about 10 min*

| Layer | Tool | Why |
|---|---|---|
| Network, cluster, node pools, IAM | **Terraform** | Changes rarely, needs a plan |
| Add-ons in the cluster: ingress, monitoring | GitOps, for example Argo CD | Many objects, frequent updates |
| Applications | GitOps with Helm or Kustomize | Released every day |

Terraform has providers for `kubernetes` and `helm`. Use them only for the first steps, such as installing Argo CD.

> **A well-known trap:** creating the cluster **and** using the `kubernetes` provider for this cluster in the same configuration. The provider needs the address of a cluster that does not exist yet. The first run can work. A later replacement of the cluster fails. Use two configurations with two states.

## Lab 15A: A cluster with nodes

> **Time:** about 1 h 40 min, and 25 min of it is waiting
>
> **Needs:** an OCI account. This lab costs money while its resources exist. The two nodes with the default size cost money by the hour. With `VM.Standard.A1.Flex`, 1 OCPU and 6 GB each, two nodes fit the Always Free amount, if you use no other Arm server.
>
> **What we do:** You build a network with the right firewall rules, a basic cluster and one node pool.
>
> **Why:** OKE is the most frequent Terraform project on Oracle Cloud. The rules of the network are the hard part.
>
> **How:** With the module `network` and a table of rules.
>
> **You are done when:** `kubectl get nodes` shows your nodes as *Ready*.

```bash
source ~/tf-course/env.sh
mkdir -p ~/tf-course/lab-15a && cd ~/tf-course/lab-15a
cp -r ../lab-12a/modules .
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

provider "oci" {
  region = var.region
}

variable "region" { type = string }
variable "tenancy_id" { type = string }
variable "compartment_id" { type = string }

variable "admin_cidr" {
  description = "Your public address with /32. Only it can reach the Kubernetes API."
  type        = string
}

variable "kubernetes_version" {
  type    = string
  default = "v1.37.1"
}

variable "nodes" {
  type = object({
    shape  = string
    ocpus  = number
    memory = number
    count  = number
  })
  default = { shape = "VM.Standard.E5.Flex", ocpus = 1, memory = 8, count = 2 }
}

module "network" {
  source         = "./modules/network"
  compartment_id = var.compartment_id
  name           = "oke"
  subnets = {
    api   = { number = 0, public = true }
    lb    = { number = 1, public = true }
    nodes = { number = 2 }
  }
}

# ---------- Firewall ----------
locals {
  nsgs = toset(["api", "lb", "nodes"])

  # tcp rules. from is a group or an address range
  tcp = {
    admin_to_api      = { to = "api", from = var.admin_cidr, min = 6443, max = 6443 }
    nodes_to_api      = { to = "api", from = "nodes", min = 6443, max = 6443 }
    nodes_to_api_ctl  = { to = "api", from = "nodes", min = 12250, max = 12250 }
    api_to_kubelet    = { to = "nodes", from = "api", min = 10250, max = 10250 }
    lb_to_nodeports   = { to = "nodes", from = "lb", min = 30000, max = 32767 }
    lb_to_healthcheck = { to = "nodes", from = "lb", min = 10256, max = 10256 }
    world_to_lb_http  = { to = "lb", from = "0.0.0.0/0", min = 80, max = 80 }
    world_to_lb_https = { to = "lb", from = "0.0.0.0/0", min = 443, max = 443 }
  }
}

resource "oci_core_network_security_group" "this" {
  for_each       = local.nsgs
  compartment_id = var.compartment_id
  vcn_id         = module.network.vcn_id
  display_name   = "oke-${each.key}"
}

resource "oci_core_network_security_group_security_rule" "tcp" {
  for_each                  = local.tcp
  network_security_group_id = oci_core_network_security_group.this[each.value.to].id
  description               = each.key
  direction                 = "INGRESS"
  protocol                  = "6"
  source_type               = contains(local.nsgs, each.value.from) ? "NETWORK_SECURITY_GROUP" : "CIDR_BLOCK"
  source                    = contains(local.nsgs, each.value.from) ? oci_core_network_security_group.this[each.value.from].id : each.value.from
  tcp_options {
    destination_port_range {
      min = each.value.min
      max = each.value.max
    }
  }
}

resource "oci_core_network_security_group_security_rule" "nodes_to_nodes" {
  network_security_group_id = oci_core_network_security_group.this["nodes"].id
  description               = "pods talk to pods on other nodes"
  direction                 = "INGRESS"
  protocol                  = "all"
  source_type               = "NETWORK_SECURITY_GROUP"
  source                    = oci_core_network_security_group.this["nodes"].id
}

resource "oci_core_network_security_group_security_rule" "path_discovery" {
  for_each                  = toset(["api", "nodes"])
  network_security_group_id = oci_core_network_security_group.this[each.key].id
  description               = "packet size messages"
  direction                 = "INGRESS"
  protocol                  = "1"
  source_type               = "CIDR_BLOCK"
  source                    = "0.0.0.0/0"
  icmp_options {
    type = 3
    code = 4
  }
}

resource "oci_core_network_security_group_security_rule" "out" {
  for_each                  = local.nsgs
  network_security_group_id = oci_core_network_security_group.this[each.key].id
  description               = "all outgoing"
  direction                 = "EGRESS"
  protocol                  = "all"
  destination_type          = "CIDR_BLOCK"
  destination               = "0.0.0.0/0"
}

# ---------- Cluster ----------
resource "oci_containerengine_cluster" "this" {
  compartment_id     = var.compartment_id
  vcn_id             = module.network.vcn_id
  name               = "tf-course"
  kubernetes_version = var.kubernetes_version
  type               = "BASIC_CLUSTER"

  cluster_pod_network_options {
    cni_type = "FLANNEL_OVERLAY"
  }
  endpoint_config {
    subnet_id            = module.network.subnet_ids["api"]
    nsg_ids              = [oci_core_network_security_group.this["api"].id]
    is_public_ip_enabled = true
  }
  options {
    service_lb_subnet_ids = [module.network.subnet_ids["lb"]]
    kubernetes_network_config {
      pods_cidr     = "10.244.0.0/16"
      services_cidr = "10.96.0.0/16"
    }
  }
}

# ---------- Nodes ----------
data "oci_identity_availability_domains" "all" {
  compartment_id = var.tenancy_id
}

data "oci_containerengine_node_pool_option" "this" {
  node_pool_option_id = oci_containerengine_cluster.this.id
  compartment_id      = var.compartment_id
}

locals {
  arm     = strcontains(var.nodes.shape, "A1")
  version = trimprefix(var.kubernetes_version, "v")
  images = [
    for s in data.oci_containerengine_node_pool_option.this.sources : s.image_id
    if strcontains(s.source_name, "OKE-${local.version}")
    && strcontains(s.source_name, "aarch64") == local.arm
    && !strcontains(s.source_name, "GPU")
  ]
}

resource "oci_containerengine_node_pool" "main" {
  compartment_id     = var.compartment_id
  cluster_id         = oci_containerengine_cluster.this.id
  name               = "main"
  kubernetes_version = var.kubernetes_version
  node_shape         = var.nodes.shape

  node_shape_config {
    ocpus         = var.nodes.ocpus
    memory_in_gbs = var.nodes.memory
  }
  node_source_details {
    source_type             = "IMAGE"
    image_id                = local.images[0]
    boot_volume_size_in_gbs = 50
  }
  node_config_details {
    size    = var.nodes.count
    nsg_ids = [oci_core_network_security_group.this["nodes"].id]

    dynamic "placement_configs" {
      for_each = data.oci_identity_availability_domains.all.availability_domains
      content {
        availability_domain = placement_configs.value.name
        subnet_id           = module.network.subnet_ids["nodes"]
      }
    }
  }

  lifecycle {
    ignore_changes = [node_source_details[0].image_id]
  }

  # Without these rules, the nodes cannot register
  depends_on = [
    oci_core_network_security_group_security_rule.tcp,
    oci_core_network_security_group_security_rule.nodes_to_nodes,
    oci_core_network_security_group_security_rule.out,
  ]
}

output "kubeconfig_command" {
  value = "oci ce cluster create-kubeconfig --cluster-id ${oci_containerengine_cluster.this.id} --region ${var.region} --token-version 2.0.0 --kube-endpoint PUBLIC_ENDPOINT --file ~/.kube/config"
}
```

**The important lines**

- `local.tcp`: the ports of Kubernetes as a table. 6443 is the API, 12250 is for the nodes, 10250 is the kubelet on each node, and 30000 to 32767 are for load balancers.
- `FLANNEL_OVERLAY`: the simple network for pods. `OCI_VCN_IP_NATIVE` gives each pod a real address, and needs one more subnet and more rules.
- `node_pool_option`: asks which node images fit this cluster. The list `images` keeps only the right version and processor.
- `dynamic "placement_configs"`: one block for each availability domain, so that the nodes are spread.
- `ignore_changes`: a newer node image does not change the pool at once. Upgrade nodes on purpose.
- `depends_on`: a hidden connection. A node that starts before the rules exist cannot reach the API, and stays *Not ready*.

```bash
export TF_VAR_admin_cidr="$(curl -s https://ifconfig.me)/32"
terraform init
terraform validate
terraform plan -out=oke.tfplan
terraform apply oke.tfplan
eval "$(terraform output -raw kubeconfig_command)"
kubectl get nodes
```

- `apply`: about 10 minutes for the cluster, and 10 more for the nodes.
- `eval "$(...)"`: runs the command from the output. It writes the access file for `kubectl`.
- If `v1.37.1` is no longer offered, list the versions: `oci ce cluster-options get --cluster-option-id all --query 'data."kubernetes-versions"'`.

**Clean up.** Services of the type *LoadBalancer* and disks of the cluster were made by Kubernetes. Terraform does not know them. Delete them **first**, with `kubectl`:

```bash
kubectl get service,pvc -A
terraform destroy
```

**For real projects** there is the Oracle module `oracle-terraform-modules/oke/oci`. It has many options, node types and add-ons. Learn the plain resources first. Then you understand what the module does.

## 15.2 Resource Manager: the service

*Time: about 10 min*

```mermaid
flowchart LR
  G["Git or zip file"] --> S["Stack<br/>code, variables, state"]
  S --> P["Plan job"] --> A["Apply job"] --> R["Resources"]
  S --> D["Drift detection"] --> R
  S --> X["Destroy job"] --> R
```

**How to read it**

1. The code comes from a zip file, a bucket, or a repository (GitHub, GitLab, Bitbucket, OCI DevOps).
2. Each job runs in the service, writes a log, and can be read by the team.
3. The stack keeps the state. Nobody has it on a laptop.

> **Look at the version.** At the time of the check (December 2026), the newest Terraform version in Resource Manager is **1.5.x**. The reason is the licence change after 1.5. So features that came later do not work there: `removed` blocks, provider functions, ephemeral values, tests with mocks, or validation with other variables. If you want both worlds, write `required_version = ">= 1.5"` and test with 1.5.7.

| Resource Manager is good if | Use another way if |
|---|---|
| You want no key and no state on computers | You need a new Terraform version |
| Users should build something with a form | You manage several clouds |
| You are only in OCI | Your team works with pull requests and a pipeline already |

## Lab 15B: Your first stack with a form

> **Time:** about 45 min
>
> **Needs:** an OCI account. The service has no price, and an empty bucket costs nothing.
>
> **What we do:** You write a small configuration with a `schema.yaml`, upload it as a stack, and run it with jobs.
>
> **Why:** This is how a platform team gives a finished product to other teams.
>
> **How:** With a zip file and the OCI CLI.
>
> **You are done when:** The bucket exists, and in the Console the stack shows a form with your texts.

```bash
source ~/tf-course/env.sh
mkdir -p ~/tf-course/lab-15b && cd ~/tf-course/lab-15b
```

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
variable "compartment_id" { type = string }

variable "bucket_name" {
  type    = string
  default = "stack-demo"
}

variable "keep_versions" {
  type    = bool
  default = true
}

data "oci_objectstorage_namespace" "this" {
  compartment_id = var.compartment_id
}

resource "oci_objectstorage_bucket" "this" {
  compartment_id = var.compartment_id
  namespace      = data.oci_objectstorage_namespace.this.namespace
  name           = var.bucket_name
  access_type    = "NoPublicAccess"
  versioning     = var.keep_versions ? "Enabled" : "Disabled"
}

output "bucket" {
  value = oci_objectstorage_bucket.this.name
}
```

```yaml
# schema.yaml
title: "Private bucket"
description: "Creates one private bucket"
schemaVersion: 1.1.0
version: "20190304"

variableGroups:
  - title: "Hidden"
    visible: false
    variables:
      - region
  - title: "Your bucket"
    variables:
      - compartment_id
      - bucket_name
      - keep_versions

variables:
  region:
    type: oci:identity:region:name
    title: "Region"
    required: true
  compartment_id:
    type: oci:identity:compartment:id
    title: "Compartment"
    required: true
  bucket_name:
    type: string
    title: "Name of the bucket"
    pattern: "^[a-z][a-z0-9-]{2,40}$"
    default: "stack-demo"
  keep_versions:
    type: boolean
    title: "Keep old versions of files"
    default: true
```

- `variableGroups`: the parts of the form. `visible: false` hides what the user must not change. The service fills in `region` by itself.
- `type: oci:identity:compartment:id`: shows a list of compartments, so nobody must copy an OCID.
- `pattern`: a rule for the input.

```bash
zip -q stack.zip main.tf schema.yaml
STACK=$(oci resource-manager stack create --compartment-id "$TF_VAR_compartment_id" --display-name "bucket-demo" --config-source stack.zip --terraform-version "1.5.x" --variables "{\"region\":\"$TF_VAR_region\",\"compartment_id\":\"$TF_VAR_compartment_id\"}" --query 'data.id' --raw-output)
JOB=$(oci resource-manager job create-plan-job --stack-id "$STACK" --wait-for-state SUCCEEDED --query 'data.id' --raw-output)
oci resource-manager job get-job-logs-content --job-id "$JOB" --query data --raw-output | tail -20
oci resource-manager job create-apply-job --stack-id "$STACK" --execution-plan-strategy FROM_PLAN_JOB_ID --execution-plan-job-id "$JOB" --wait-for-state SUCCEEDED
```

**What each line does**

- `zip`: packs the two files. The files must be at the top of the archive, not in a folder.
- `stack create`: uploads it. The answer contains the ID of the stack, and we store it.
- `create-plan-job`: the plan. `--wait-for-state` waits for the end.
- `get-job-logs-content`: the known Terraform output.
- `create-apply-job ... FROM_PLAN_JOB_ID`: applies exactly **this** plan. The other strategy is `AUTO_APPROVED`.

Now open the Console: *Developer Services*, *Resource Manager*, *Stacks*, `bucket-demo`, *Edit*. You see your form.

**Find drift:** change the bucket by hand in the Console, for example its versioning. Then:

```bash
oci resource-manager stack detect-drift --stack-id "$STACK"
oci resource-manager stack list-resource-drift-details --stack-id "$STACK" --query 'data.items[].{name:"resource-name",status:"resource-drift-status"}' --output table
```

The first command starts a check, and it needs a moment. The second one shows the result: `IN_SYNC` or `MODIFIED`.

**Clean up:**

```bash
oci resource-manager job create-destroy-job --stack-id "$STACK" --execution-plan-strategy AUTO_APPROVED --wait-for-state SUCCEEDED
oci resource-manager stack delete --stack-id "$STACK" --force
```

Always run the *destroy* job first. If you delete only the stack, the resources stay.

## 15.3 Resource discovery

*Time: about 10 min*

Resource Manager can make a stack from an existing compartment: *Create stack*, *Existing compartment*. You get code and state for the supported resources. The same engine is in the provider program:

```bash
# fragment: needs your OCI account
PROVIDER=$(find .terraform/providers -name 'terraform-provider-oci*' -type f | head -1)
"$PROVIDER" -command=list_export_services
"$PROVIDER" -command=export -compartment_id="$TF_VAR_compartment_id" -services=core -output_path=./found
```

- The first command lists the names of the services, for example `core` (network and servers), `object_storage`, `identity`.
- The second one writes `.tf` files into the folder `found`. With `-generate_state` it also writes a state.

The result has fixed IDs and poor names. Clean it up before you use it. [Module 24](24-migration-and-upgrades.md) shows a method.

## Common problems

*Time: about 5 min*

| You see | Reason | Fix |
|---|---|---|
| Nodes stay *Not ready* or are not created | Rules, route or NAT gateway are missing | Compare with the table of rules |
| `Invalid kubernetesVersion` | This version is not offered any more | Ask for the list of versions |
| `Invalid index` at `local.images[0]` | No image for this version and processor | Look at `sources` in the data source |
| `destroy` cannot delete the subnet `lb` | A load balancer of Kubernetes is in it | Delete the services with `kubectl` |
| Resource Manager: `Unsupported Terraform Core version` | The code needs a newer version than 1.5 | Lower `required_version`, or use another way |

## Key points to remember

*Time: about 5 min*

- Terraform builds the platform. GitOps brings the applications.
- Cluster and `kubernetes` provider belong in two configurations.
- Delete load balancers and disks of Kubernetes before `destroy`.
- Resource Manager: stack is the folder, job is the command.
- It has Terraform 1.5.x. Check your features.
- `schema.yaml` makes a form for users.

## Skill check

*Time: about 10 min*

1. Which ports does a node need to reach on the control plane?
2. Why does the node pool have a `depends_on` for the rules?
3. Why should the `kubernetes` provider not be in the same configuration as the cluster?
4. Which part of OKE costs money in a basic cluster?
5. What is the difference between a stack and a job?
6. Your code has a `removed` block. Does it work in Resource Manager?
7. You delete a stack without a destroy job. What happens?
8. How do you give another team a form for your configuration?

<details>
<summary>Answers</summary>

1. 6443 and 12250.
2. The nodes must register at their first start. The connection to the rules is not visible for Terraform.
3. The provider needs the address of the cluster before it exists, and later replacements fail.
4. The worker nodes, and what they use: disks and load balancers.
5. A stack holds the code, the variables and the state. A job is one run: plan, apply or destroy.
6. No. It needs version 1.7, and the service has 1.5.x.
7. The resources stay and cost money, and nobody manages them.
8. With a `schema.yaml` in the stack.

</details>

## References

- [OKE with Terraform: node pools and clusters](https://registry.terraform.io/providers/oracle/oci/latest/docs/resources/containerengine_cluster)
- [Network rules for OKE](https://docs.oracle.com/en-us/iaas/Content/ContEng/Concepts/contengnetworkconfig.htm)
- [Overview of Resource Manager](https://docs.oracle.com/en-us/iaas/Content/ResourceManager/Concepts/resourcemanager.htm)
- [Supported Terraform versions in Resource Manager](https://docs.oracle.com/en-us/iaas/Content/ResourceManager/Reference/terraformversions.htm)
- [Schema documents](https://docs.oracle.com/en-us/iaas/Content/ResourceManager/Concepts/terraformconfigresourcemanager_topic-schema.htm)
- [Module oracle-terraform-modules/oke/oci](https://registry.terraform.io/modules/oracle-terraform-modules/oke/oci/latest)
