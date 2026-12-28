# Module 35: Cheat sheet and glossary

**Level:** All levels · **Cost:** Free

Previous: [Module 34: Study plans and revision cards](34-study-plans-revision-cards.md) · [Course home](README.md) · Next: [Module 36: Topic map and references](36-topic-map-and-references.md)

## Learning objectives

After this module you can:

- Find a command, a pattern or a word in seconds

## Commands

| I want to | Command |
|---|---|
| Prepare the folder | `terraform init` |
| Take newer providers | `terraform init -upgrade` |
| Move the state | `terraform init -migrate-state` |
| Check without a login | `terraform init -backend=false && terraform validate` |
| Format everything | `terraform fmt -recursive` |
| See the changes | `terraform plan` |
| Save the plan, and use it | `terraform plan -out=x.tfplan`, `terraform apply x.tfplan` |
| Read a saved plan | `terraform show x.tfplan`, or with `-json` |
| Only drift | `terraform plan -refresh-only` |
| Take reality into the state | `terraform apply -refresh-only` |
| Rebuild one resource | `terraform apply -replace='ADDRESS'` |
| Only one resource (emergency) | `terraform apply -target='ADDRESS'` |
| Delete everything | `terraform destroy` |
| Work in another folder | `terraform -chdir=FOLDER plan` |
| Read a result | `terraform output -raw NAME` |
| Try an expression | `terraform console` |
| List what is managed | `terraform state list` |
| Details of one | `terraform state show 'ADDRESS'` |
| Rename in the state | `terraform state mv OLD NEW` |
| Forget, do not delete | `terraform state rm 'ADDRESS'` |
| Backup and restore the state | `terraform state pull > b.json`, `terraform state push b.json` |
| Remove a lock | `terraform force-unlock ID` |
| Generate code for an import | `terraform plan -generate-config-out=new.tf` |
| Checksums for other systems | `terraform providers lock -platform=linux_amd64` |
| Draw the dependencies | `terraform graph -format=mermaid` |
| Tests | `terraform test` |
| Workspaces | `terraform workspace list`, `new`, `select`, `show`, `delete` |
| Logs | `TF_LOG=DEBUG TF_LOG_PATH=tf.log terraform plan` |

## Environment variables

| Variable | Meaning |
|---|---|
| `TF_VAR_name` | Value for the variable `name` |
| `TF_LOG`, `TF_LOG_PATH` | Logs |
| `TF_INPUT=0` | Never ask |
| `TF_IN_AUTOMATION=1` | Fewer hints in the output |
| `TF_CLI_ARGS_plan="-lock-timeout=60s"` | Options for one command, always |
| `TF_DATA_DIR` | Another folder instead of `.terraform` |
| `TF_WORKSPACE` | Choose the workspace |
| `TF_PLUGIN_CACHE_DIR` | Shared folder for providers |
| `TF_TOKEN_app_terraform_io` | Login for HCP Terraform |
| `NO_COLOR=1` | Output without colours |

## Patterns

```hcl
# fragment
# A switch
count = var.enabled ? 1 : 0
value = one(oci_core_nat_gateway.this[*].id)

# One for each name, from a set or from a list of objects
for_each = toset(["web", "db"])
by_name  = { for s in var.servers : s.name => s }

# Nested data becomes flat
pairs = flatten([for a, list in var.data : [for b in list : { a = a, b = b }]])

# Optional nested block
dynamic "ports" {
  for_each = var.port == null ? [] : [var.port]
  content {
    internal = ports.value
  }
}

# Tags: the last map wins
tags = merge(var.tags, { managed_by = "terraform" })

# Subnet number 3 with size /24 in a /16
cidr = cidrsubnet("10.0.0.0/16", 8, 3)

# Default for missing data
size = try(var.settings.size, "small")

# Object with optional fields
type = object({ name = string, size = optional(string, "small") })
```

```hcl
# fragment
# Rename, adopt, let go
moved {
  from = random_pet.old
  to   = random_pet.new
}

import {
  to = oci_core_vcn.main
  id = "ocid1.vcn.oc1..example"
}

removed {
  from = oci_core_vcn.old
  lifecycle {
    destroy = false
  }
}
```

## Which version brought it?

| Version | Date | Important functions |
|---|---|---|
| 1.5 | June 2023 | `import` and `check` blocks. The last version with MPL |
| 1.6 | October 2023 | `terraform test`. BSL licence |
| 1.7 | January 2024 | `removed` block, mocks, `for_each` in `import` |
| 1.8 | April 2024 | Provider functions |
| 1.9 | June 2024 | `validation` with other variables, `templatestring` |
| 1.10 | November 2024 | Ephemeral values |
| 1.11 | February 2025 | Write-only arguments, S3 lock without DynamoDB |
| 1.12 | May 2025 | Backend `oci`, import by identity. **Version of the Associate exam** |
| 1.13 | August 2025 | `terraform stacks` |
| 1.14 | November 2025 | `terraform query`, list blocks, actions |
| 1.15 | April 2026 | Variables in module sources, `deprecated`, `convert`. **Version of the Professional exam** |
| 1.16 | August 2026 | `destroy = false` in `lifecycle`, `import` in modules, `store` in `terraform_data`, graph as Mermaid |
| 1.17 | October 2026 | Terraform policy, `-minimal-refresh`, variables in `required_providers` |

## Glossary

| Word | Meaning |
|---|---|
| **Action** | An operation of a provider outside create, change, delete |
| **ADR** | Short document about a decision |
| **Alias** | Name for a second setting of a provider |
| **API** | Interface through which programs give orders |
| **Apply** | Execute the plan |
| **Argument** | A setting that you write |
| **Attribute** | A value that you can read |
| **Backend** | Where the state is stored |
| **Blast radius** | What one mistake can damage |
| **Block** | A box in HCL with a type and `{ }` |
| **BSL** | Licence of Terraform since 1.6 |
| **Check** | A test that only warns |
| **Child module** | A module that another one calls |
| **CIDR** | Way to write an address range |
| **cloud-init** | First setup of a server |
| **Compartment** | Folder for resources in OCI |
| **Data source** | Reads something that exists |
| **Declarative** | Describe the result, not the way |
| **Deposed** | Old object during a replacement |
| **Drift** | Reality is different from the code |
| **DRG** | Router in OCI that connects networks |
| **Dynamic block** | Repeats nested blocks |
| **Dynamic group** | Group of machines in OCI, chosen by a rule |
| **Ephemeral** | Exists only during the run |
| **Graph** | Map of the dependencies |
| **HCL** | The language of Terraform |
| **HCP Terraform** | Platform of HashiCorp for teams |
| **IaC** | Infrastructure as code |
| **Idempotent** | A second run changes nothing |
| **Import** | Take an existing thing into the state |
| **Instance principal** | Login of a server in OCI without a key |
| **Landing zone** | Prepared base for applications in a cloud |
| **Lineage** | Identity of a state |
| **Local value** | Helper value in a module |
| **Lock file** | Exact provider versions |
| **Locking** | One writer at a time |
| **Meta-argument** | Argument that works in every resource, such as `count` |
| **Mock** | False provider for tests |
| **Module** | Folder with code that is used as a unit |
| **NSG** | Firewall group for network cards in OCI |
| **OCID** | Unique ID in OCI |
| **OIDC** | Login with a short-lived proof |
| **OPA** | Open source engine for policies |
| **OpenTofu** | Open source continuation of Terraform |
| **Output** | Result of a module |
| **Plan** | List of changes |
| **Policy as code** | Rules that a machine checks |
| **Provider** | Plug-in for one API |
| **Provisioner** | Script during creation. Last choice |
| **Refresh** | Ask for the real values |
| **Registry** | Shop for providers and modules |
| **Resource** | One thing that Terraform manages |
| **Root module** | The folder in which you start Terraform |
| **RPO, RTO** | Lost data, lost time |
| **Sentinel** | Policy language of HashiCorp |
| **Serial** | Counter of the state |
| **Speculative plan** | A plan that cannot be applied |
| **Splat** | `[*]`: one attribute of all |
| **Stack** | In OCI: a project in Resource Manager. In HCP Terraform: several components together |
| **State** | Memory of Terraform |
| **Tainted** | Marked for replacement |
| **Tenancy** | An account in OCI |
| **VCN** | Private network in OCI |
| **VCS** | Version control system, such as Git |
| **Workspace** | CLI: a second state. HCP: a unit with state, variables and rights |
| **Write-only argument** | Sent to the API, never stored |
