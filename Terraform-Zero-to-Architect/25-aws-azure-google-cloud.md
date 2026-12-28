# Module 25: Terraform on AWS, Azure and Google Cloud

**Level:** Intermediate to architect · **Cost:** Free. You read and validate code, and create nothing

Previous: [Module 24: Migration and upgrades](24-migration-and-upgrades.md) · [Course home](README.md) · Next: [Module 26: Capstone projects](26-capstone-projects.md)

> **Before you start.** You need [Module 12](12-oci-provider-and-network.md) and [Module 13](13-oci-compute-and-storage.md). You need no account at another cloud.

## Learning objectives

After this module you can:

- Transfer your OCI knowledge to the three other large clouds
- Read a network and a server in each provider
- Name the differences that surprise people
- Decide when multi-cloud makes sense

## Time plan

**Total time.** First round: **1 h 55 min** in 2 sessions

| Part | Time | Round | Session |
|---|---|---|---|
| Start from zero | 10 min | First | 1 |
| 25.1 The dictionary | 15 min | First | 1 |
| 25.2 The surprises | 15 min | First | 1 |
| Lab 25A: The same network in three clouds | 45 min | First | 1 |
| 25.3 Multi-cloud: yes or no? | 10 min | First | 2 |
| Common problems | 5 min | First | 2 |
| Key points to remember | 5 min | First | 2 |
| Skill check | 10 min | First | 2 |

The times are estimates for a first try. [How to use them](README.md#how-much-time-you-need).

## Start from zero

*Time: about 10 min*

### The problem

The job advert says "Terraform with AWS". You learned with Oracle Cloud. Do you start again?

### The idea

No. If you can drive one car, you can drive another one. The pedals are the same. You must find the light switch.

**The same everywhere:** HCL, plan and apply, state, modules, tests, pipelines. That is about 80% of this course.
**Different:** names of the resources, how you log in, how rights work, and some special rules.

## 25.1 The dictionary

*Time: about 15 min*

| Idea | OCI | AWS | Azure | Google Cloud |
|---|---|---|---|---|
| Provider | `oracle/oci` | `hashicorp/aws` | `hashicorp/azurerm` | `hashicorp/google` |
| Version checked (December 2026) | 10.1 | 6.75 | 5.16 | 8.12 |
| Where things live | Compartment | Account, region | Resource group | Project |
| Network | `oci_core_vcn` | `aws_vpc` | `azurerm_virtual_network` | `google_compute_network` |
| Subnet | `oci_core_subnet` | `aws_subnet` | `azurerm_subnet` | `google_compute_subnetwork` |
| Firewall for one server | `oci_core_network_security_group` | `aws_security_group` | `azurerm_network_security_group` | `google_compute_firewall` with tags |
| Server | `oci_core_instance` | `aws_instance` | `azurerm_linux_virtual_machine` | `google_compute_instance` |
| Bucket | `oci_objectstorage_bucket` | `aws_s3_bucket` | `azurerm_storage_account` and container | `google_storage_bucket` |
| Rights | `oci_identity_policy` | `aws_iam_role`, `aws_iam_policy` | `azurerm_role_assignment` | `google_project_iam_member` |
| Kubernetes | `oci_containerengine_cluster` | `aws_eks_cluster` | `azurerm_kubernetes_cluster` | `google_container_cluster` |
| Secrets | `oci_vault_secret` | `aws_secretsmanager_secret` | `azurerm_key_vault_secret` | `google_secret_manager_secret` |
| State backend | `oci` | `s3` | `azurerm` | `gcs` |
| Login of a pipeline | Instance principal, federation | IAM role with OIDC | Managed identity, OIDC | Workload identity federation |
| Labels | `freeform_tags`, `defined_tags` | `tags`, and `default_tags` in the provider | `tags` | `labels` |

## 25.2 The surprises

*Time: about 15 min*

**AWS**

- A subnet belongs to **one** availability zone. In OCI it can span the region. So AWS code has a `for_each` over zones.
- The rights of a server are an *instance profile* with a role.
- `default_tags` in the provider gives tags to everything.
- Since provider version 6, many resources have an argument `region`, so you need fewer aliases.
- The settings of a bucket are divided into several resources: `aws_s3_bucket_versioning`, `aws_s3_bucket_public_access_block` and more.
- A new bucket is private and encrypted by default.

**Azure**

- Everything needs a **resource group**.
- The provider needs the block `features {}`, even if it is empty, and a `subscription_id`.
- Names of storage accounts are unique in the world, with 3 to 24 small letters and digits.
- A server needs its own resource for the network card.
- New API functions that `azurerm` does not have yet can be used with the provider `azapi`.

**Google Cloud**

- A VPC is **global**, and subnets belong to a region.
- Firewall rules belong to the network, and use tags or service accounts.
- For each service you must switch on its API: `google_project_service`.
- `google_project_iam_policy` replaces **all** rights of the project. It has locked out many people. Use `google_project_iam_member`.

**OCI, seen from the others**

- Policies are sentences, not JSON documents.
- OCPU is a full core. One OCPU of an x86 shape is about two vCPUs elsewhere.
- Free data transfer to the internet up to a high limit, and flexible shapes.

## Lab 25A: The same network in three clouds

> **Time:** about 45 min
>
> **What we do:** You read a small network with one server for AWS, Azure and Google Cloud, and check each with `terraform validate`.
>
> **Why:** Reading foreign code is a daily task, and an interview task.
>
> **How:** Three folders. `validate` needs no account.
>
> **You are done when:** Three times *The configuration is valid*, and you can point to the subnet in each file.

```bash
mkdir -p ~/tf-course/lab-25a/aws ~/tf-course/lab-25a/azure ~/tf-course/lab-25a/google && cd ~/tf-course/lab-25a
```

```hcl
# aws/main.tf
terraform {
  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 6.0"
    }
  }
}

provider "aws" {
  region = "eu-central-1"
  default_tags {
    tags = { project = "course" }
  }
}

data "aws_ami" "linux" {
  most_recent = true
  owners      = ["amazon"]
  filter {
    name   = "name"
    values = ["al2023-ami-2023*-arm64"]
  }
}

resource "aws_vpc" "main" {
  cidr_block = "10.0.0.0/16"
}

resource "aws_subnet" "app" {
  vpc_id            = aws_vpc.main.id
  cidr_block        = cidrsubnet(aws_vpc.main.cidr_block, 8, 1)
  availability_zone = "eu-central-1a"
}

resource "aws_security_group" "app" {
  name_prefix = "app-"
  vpc_id      = aws_vpc.main.id
}

resource "aws_vpc_security_group_ingress_rule" "http" {
  security_group_id = aws_security_group.app.id
  cidr_ipv4         = "10.0.0.0/16"
  ip_protocol       = "tcp"
  from_port         = 80
  to_port           = 80
}

resource "aws_instance" "web" {
  ami                    = data.aws_ami.linux.id
  instance_type          = "t4g.micro"
  subnet_id              = aws_subnet.app.id
  vpc_security_group_ids = [aws_security_group.app.id]
  metadata_options {
    http_tokens = "required"
  }
}
```

- `aws_ami`: the same idea as `oci_core_images`.
- `availability_zone`: the subnet is in exactly one zone.
- `http_tokens = "required"`: like `are_legacy_imds_endpoints_disabled` in OCI.

```hcl
# azure/main.tf
terraform {
  required_providers {
    azurerm = {
      source  = "hashicorp/azurerm"
      version = "~> 5.0"
    }
  }
}

variable "subscription_id" {
  type = string
}

variable "ssh_public_key" {
  type = string
}

provider "azurerm" {
  subscription_id = var.subscription_id
  features {}
}

resource "azurerm_resource_group" "main" {
  name     = "course"
  location = "West Europe"
}

resource "azurerm_virtual_network" "main" {
  name                = "course"
  resource_group_name = azurerm_resource_group.main.name
  location            = azurerm_resource_group.main.location
  address_space       = ["10.0.0.0/16"]
}

resource "azurerm_subnet" "app" {
  name                 = "app"
  resource_group_name  = azurerm_resource_group.main.name
  virtual_network_name = azurerm_virtual_network.main.name
  address_prefixes     = ["10.0.1.0/24"]
}

resource "azurerm_network_interface" "web" {
  name                = "web"
  resource_group_name = azurerm_resource_group.main.name
  location            = azurerm_resource_group.main.location
  ip_configuration {
    name                          = "internal"
    subnet_id                     = azurerm_subnet.app.id
    private_ip_address_allocation = "Dynamic"
  }
}

resource "azurerm_linux_virtual_machine" "web" {
  name                  = "web"
  resource_group_name   = azurerm_resource_group.main.name
  location              = azurerm_resource_group.main.location
  size                  = "Standard_B2pts_v2"
  admin_username        = "azureuser"
  network_interface_ids = [azurerm_network_interface.web.id]
  admin_ssh_key {
    username   = "azureuser"
    public_key = var.ssh_public_key
  }
  os_disk {
    caching              = "ReadWrite"
    storage_account_type = "Standard_LRS"
  }
  source_image_reference {
    publisher = "Canonical"
    offer     = "ubuntu-24_04-lts"
    sku       = "server-arm64"
    version   = "latest"
  }
}
```

- `resource_group_name` and `location` are in every block. This is typical for Azure.
- The network card is a resource of its own.

```hcl
# google/main.tf
terraform {
  required_providers {
    google = {
      source  = "hashicorp/google"
      version = "~> 8.0"
    }
  }
}

variable "project" {
  type = string
}

provider "google" {
  project = var.project
  region  = "europe-west3"
}

resource "google_compute_network" "main" {
  name                    = "course"
  auto_create_subnetworks = false
}

resource "google_compute_subnetwork" "app" {
  name          = "app"
  network       = google_compute_network.main.id
  region        = "europe-west3"
  ip_cidr_range = "10.0.1.0/24"
}

resource "google_compute_firewall" "http" {
  name          = "course-http"
  network       = google_compute_network.main.id
  source_ranges = ["10.0.0.0/16"]
  target_tags   = ["web"]
  allow {
    protocol = "tcp"
    ports    = ["80"]
  }
}

resource "google_compute_instance" "web" {
  name         = "web"
  machine_type = "e2-micro"
  zone         = "europe-west3-a"
  tags         = ["web"]
  boot_disk {
    initialize_params {
      image = "debian-cloud/debian-12"
    }
  }
  network_interface {
    subnetwork = google_compute_subnetwork.app.id
  }
}
```

- `auto_create_subnetworks = false`: otherwise, Google makes a subnet in every region.
- `target_tags`: the firewall rule finds the server by its tag.

```bash
for cloud in aws azure google; do
  echo "== $cloud"
  terraform -chdir=$cloud init -backend=false > /dev/null
  terraform -chdir=$cloud validate
done
rm -rf */.terraform
```

```text
== aws
Success! The configuration is valid.
== google
```

- The three providers are large. The download takes some minutes, and more than 1 GB on the disk. The last line removes it. If you use the plug-in cache, the files stay there.

**Now you:** write the bucket from [Lab 13B](13-oci-compute-and-storage.md#lab-13b-buckets-with-rules) for one of these clouds. Use only the documentation of the provider.

## 25.3 Multi-cloud: yes or no?

*Time: about 10 min*

| Good reasons | Bad reasons |
|---|---|
| A service exists only there. Example: Oracle Database in OCI, and the application in Azure | "We do not want to depend on anybody" |
| Two companies were joined | "Then we can move at any time." In practice, nobody moves |
| A law demands it | "Terraform makes it easy." It makes the **workflow** the same, not the services |
| The best price for one special task | |

**The costs that people forget:** two teams with knowledge, two security models, data transfer between the clouds, and only the smallest common set of functions.

**Oracle is a special case:** *Oracle Database@Azure*, *@AWS* and *@Google Cloud* run Oracle databases inside the data centres of the others. *OCI Interconnect* connects OCI with Azure and Google Cloud privately. With Terraform, this is one configuration with two providers, for example `azurerm` for the network and `oci` for the database.

**Do not build a module "server for all clouds".** It hides the differences, and it can do only what all four have in common. Write one module for each cloud with **similar inputs and outputs**.

## Common problems

*Time: about 5 min*

| Cloud | You see | Reason |
|---|---|---|
| AWS | `No valid credential sources found` | No login: `aws login`, `aws sso login`, or environment variables |
| AWS | `UnauthorizedOperation` | A right is missing. The message contains the name of the action |
| Azure | `subscription_id is a required provider property` | Set it, or `ARM_SUBSCRIPTION_ID` |
| Azure | `StorageAccountAlreadyTaken` | The name exists somewhere in the world |
| Google | `API ... has not been used in project` | Switch on the API |
| Google | `could not find default credentials` | `gcloud auth application-default login` |

## Key points to remember

*Time: about 5 min*

- 80% of your knowledge moves with you.
- Subnet: zone in AWS, region in OCI and Google, network in Azure.
- Azure: resource group and `features {}`. Google: switch on APIs.
- Same workflow, different resources.
- No "one module for all clouds".

## Skill check

*Time: about 10 min*

1. What is the AWS name for a VCN, and for a compartment?
2. In which cloud is the network global?
3. Which provider needs an empty block, and what is its name?
4. Why is `google_project_iam_policy` dangerous?
5. An interviewer asks: "You only know OCI. Can you work with AWS?" Give an answer.
6. Give one good reason for multi-cloud.
7. Is it a good idea to write one server module for all clouds?

<details>
<summary>Answers</summary>

1. VPC. There is no exact copy of a compartment. Accounts and tags are used instead.
2. Google Cloud.
3. `azurerm`, with `features {}`.
4. It replaces all rights of the project, also those that Terraform does not know.
5. For example: "The workflow, state, modules and tests are the same. I have built network and server in the AWS provider as an exercise. New for me are IAM roles and zones in subnets, and I learn them like this: ..."
6. For example, a service that exists only in one cloud, or a merger.
7. No. It hides the differences and offers only the common part. Better are separate modules with similar inputs.

</details>

## References

- [Provider AWS](https://registry.terraform.io/providers/hashicorp/aws/latest/docs)
- [Provider AzureRM](https://registry.terraform.io/providers/hashicorp/azurerm/latest/docs)
- [Provider Google](https://registry.terraform.io/providers/hashicorp/google/latest/docs)
- [OCI for AWS, Azure and Google Cloud professionals](https://docs.oracle.com/en-us/iaas/Content/services.htm)
