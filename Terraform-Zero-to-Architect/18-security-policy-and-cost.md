# Module 18: Security, policy as code and cost

**Level:** Advanced · **Cost:** Free, on your own computer

Previous: [Module 17: Testing with terraform test](17-terraform-test.md) · [Course home](README.md) · Next: [Module 19: CI/CD, GitHub Actions and GitOps](19-cicd-and-gitops.md)

> **Before you start.** You need [Module 7](07-state.md), [Module 14](14-oci-iam-database-secrets.md) for the ideas about secrets, and [Module 16](16-code-quality-and-checks.md). The labs show how to install the tools.

## Learning objectives

After this module you can:

- Name the places where a Terraform project can be attacked
- Scan code for dangerous settings
- Write company rules that a machine enforces
- Compare Terraform policy, Sentinel and OPA
- Estimate the cost before you build

## Time plan

**Total time.** First round: **3 h** in 3 sessions

| Part | Time | Round | Session |
|---|---|---|---|
| Start from zero | 10 min | First | 1 |
| 18.1 Where can you be attacked? | 15 min | First | 1 |
| Lab 18A: Scan for dangers | 35 min | First | 1 |
| 18.2 Policy as code: three ways | 15 min | First | 1 |
| Lab 18B: Rules in HCL with tests | 35 min | First | 2 |
| Lab 18C: Free rules with OPA and Conftest | 35 min | First | 2 |
| 18.3 Cost | 15 min | First | 2 |
| Common problems | 5 min | First | 2 |
| Key points to remember | 5 min | First | 3 |
| Skill check | 10 min | First | 3 |

The times are estimates for a first try. [How to use them](README.md#how-much-time-you-need).

## Start from zero

*Time: about 10 min*

### The problem

One line, `access_type = "ObjectRead"`, and the photos of all customers are public. The code is correct, the plan is correct, and the review was at five in the afternoon on a Friday.

### The idea

Three different guards look at your code:

| Guard | Question | Comparison |
|---|---|---|
| **Scanner** | Is there a known danger? | A smoke detector: bought ready, works at once |
| **Policy** | Does it follow **our** rules? | The house rules: you write them yourself |
| **Cost check** | What will it cost? | The price on the menu |

**Policy as code** means: the rule is not in a document that nobody reads, but in a file that a machine checks at each change.

## 18.1 Where can you be attacked?

*Time: about 15 min*

```mermaid
flowchart LR
  D["Laptop<br/>keys, state copies"] --> G["Git<br/>secrets in the history"]
  G --> P["Pipeline<br/>very strong rights"]
  M["Modules and providers<br/>from the internet"] --> P
  P --> S["State<br/>all passwords"]
  P --> C["Cloud"]
```

**How to read it**

1. The pipeline is the most attractive target. It may do everything in your cloud.
2. Code from the internet runs inside it, with these rights.
3. The state is a list of all passwords.

| Place | Danger | Protection |
|---|---|---|
| Laptop | A stolen key | Short-lived login, no personal rights for production |
| Git | A secret in an old commit | Secret scan, `.gitignore`, change the secret when it happens |
| Pull request | A stranger changes the pipeline or adds an `external` data source. **`plan` runs code** | No secrets for forks. Approval before the first run |
| Provider, module | A changed package | Lock file, fixed versions, commit IDs, own registry |
| Pipeline | Too many rights | A role for `plan` that only reads, and another one for `apply`. No permanent key |
| State | Everybody can read it | Private bucket, few readers, encryption, access logs |
| Cloud | Open ports, wide policies | Scanner and policies |

> **`terraform plan` is not harmless.** It starts providers and `external` programs, reads data sources, and can send data away. If somebody can run a plan on your code with your login, they have the rights of this login.

**The golden rule is least privilege:** each person and each program gets only the rights for its task.

## Lab 18A: Scan for dangers

> **Time:** about 35 min
>
> **What we do:** You scan careless OCI code with a security scanner, repair it, and accept one finding on purpose.
>
> **Why:** It takes two minutes, and finds the mistakes that are in the newspaper.
>
> **How:** With **Checkov**. It is free, and it has rules for OCI.
>
> **You are done when:** Only the finding that you accepted remains, with a reason.

**Install it:** Checkov is a Python program. `pipx install checkov`, or `brew install checkov`.

```bash
mkdir -p ~/tf-course/lab-18a && cd ~/tf-course/lab-18a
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

variable "compartment_id" {
  type = string
}

variable "nsg_id" {
  type = string
}

resource "oci_objectstorage_bucket" "photos" {
  compartment_id = var.compartment_id
  namespace      = "demo"
  name           = "photos"
  access_type    = "ObjectRead"
}

resource "oci_core_network_security_group_security_rule" "ssh" {
  network_security_group_id = var.nsg_id
  direction                 = "INGRESS"
  protocol                  = "6"
  source_type               = "CIDR_BLOCK"
  source                    = "0.0.0.0/0"
  tcp_options {
    destination_port_range {
      min = 22
      max = 22
    }
  }
}
```

```bash
checkov -d . --compact --quiet 2>/dev/null
```

```text
Passed checks: 1, Failed checks: 6, Skipped checks: 0
Check: CKV_OCI_10: "Ensure OCI Object Storage is not Public"
Check: CKV_OCI_8: "Ensure OCI Object Storage has versioning enabled"
Check: CKV_OCI_22: "Ensure no security groups rules allow ingress from 0.0.0.0/0 to port 22"
```

- `-d .`: this folder. `--compact` hides the code, and `--quiet` shows only problems.
- Each check has a number. With it you find the explanation, or write an exception.

**Repair it.** Not every finding is a real problem for you. Decide each one:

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

variable "compartment_id" {
  type = string
}

variable "nsg_id" {
  type = string
}

variable "admin_cidr" {
  description = "Address range of the administrators"
  type        = string
  default     = "203.0.113.0/24"
}

resource "oci_objectstorage_bucket" "photos" {
  #checkov:skip=CKV_OCI_9:Encrypted with a key of Oracle. No legal rule needs our own key
  compartment_id        = var.compartment_id
  namespace             = "demo"
  name                  = "photos"
  access_type           = "NoPublicAccess"
  versioning            = "Enabled"
  object_events_enabled = true
}

resource "oci_core_network_security_group_security_rule" "ssh" {
  #checkov:skip=CKV_OCI_21:Stateful rules are right for SSH
  network_security_group_id = var.nsg_id
  direction                 = "INGRESS"
  protocol                  = "6"
  source_type               = "CIDR_BLOCK"
  source                    = var.admin_cidr
  tcp_options {
    destination_port_range {
      min = 22
      max = 22
    }
  }
}
```

- `#checkov:skip=NUMBER:reason`: an exception **inside** the block. Everybody can see it, and it has a reason. This is better than switching the rule off for the whole company.

```bash
checkov -d . --compact --quiet 2>/dev/null
echo "exit code: $?"
checkov -d . --compact 2>/dev/null | grep -E "Passed|SKIPPED|Suppress"
```

```text
exit code: 0
Failed checks: 0, Skipped checks: 2
```

> **A trap from our own test:** another well-known scanner, **Trivy**, reported **0 problems** for the first, dangerous version. The reason: it has many rules for AWS, Azure and Google Cloud, but none that found these OCI problems. **"0 findings" can mean "0 rules".** Test each scanner with code that is bad on purpose.

## 18.2 Policy as code: three ways

*Time: about 15 min*

| | Terraform policy | Sentinel | OPA with Conftest |
|---|---|---|---|
| Language | HCL, with `.policy.hcl` files | Sentinel | Rego |
| From | HashiCorp. Generally available since 1.17 (October 2026) | HashiCorp | Open source (CNCF) |
| Checks | Provider and module before the download, the plan, and values after apply | The plan | Any JSON, for example the plan |
| Runs in | HCP Terraform. Tests also on your computer | HCP Terraform and Terraform Enterprise | Everywhere, free |
| Levels | `advisory`, `mandatory_overridable`, `mandatory` | `advisory`, `soft-mandatory`, `hard-mandatory` | You decide in the pipeline |

- **advisory:** a warning.
- **soft-mandatory / overridable:** stops, but a person with the right may allow an exception.
- **hard-mandatory / mandatory:** stops, without exception.

**Which one?** You use HCP Terraform on a plan with policies: *Terraform policy*. You have your own pipeline, and want it free: *OPA with Conftest*. Sentinel is still in many companies and in the exam.

## Lab 18B: Rules in HCL with tests

> **Time:** about 35 min
>
> **What we do:** You write a policy in HCL, and test it with a good and a bad example.
>
> **Why:** It is the newest of the three ways, and you know the language already.
>
> **How:** With the program `tfpolicy`. Testing works on your computer without an account.
>
> **You are done when:** Both test cases say *pass*. The bad example is refused, as expected.

**Install it:** on a Mac `brew install hashicorp/tap/tfpolicy`. On Linux, download the zip file from [releases.hashicorp.com/tfpolicy](https://releases.hashicorp.com/tfpolicy/), unpack it, and move `tfpolicy` to `/usr/local/bin`.

```bash
mkdir -p ~/tf-course/lab-18b/policies ~/tf-course/lab-18b/tests && cd ~/tf-course/lab-18b
```

```hcl
# policies/buckets.policy.hcl
policy {
  required_providers {
    oci = {
      source  = "oracle/oci"
      version = ">= 10.0.0, < 11.0.0"
    }
  }
}

resource_policy "oci_objectstorage_bucket" "private" {
  enforcement_level = "mandatory"

  enforce {
    condition     = attrs.access_type == "NoPublicAccess"
    error_message = "The bucket ${attrs.name} must be private."
  }
}

resource_policy "oci_objectstorage_bucket" "versions_in_production" {
  enforcement_level = "advisory"
  filter            = core::try(attrs.freeform_tags.environment, "") == "prod"

  enforce {
    condition     = attrs.versioning == "Enabled"
    error_message = "Production buckets should keep old versions."
  }
}
```

```hcl
# tests/buckets.policytest.hcl
policytest {
  targets = ["../policies/buckets.policy.hcl"]
}

resource "oci_objectstorage_bucket" "good" {
  attrs = {
    compartment_id = "ocid1.compartment.oc1..x"
    namespace      = "demo"
    name           = "good"
    access_type    = "NoPublicAccess"
    versioning     = "Enabled"
    freeform_tags  = { environment = "prod" }
  }
}

resource "oci_objectstorage_bucket" "public" {
  expect_failure = true
  attrs = {
    compartment_id = "ocid1.compartment.oc1..x"
    namespace      = "demo"
    name           = "public"
    access_type    = "ObjectRead"
    freeform_tags  = {}
  }
}
```

**The important lines**

- `resource_policy "TYPE" "NAME"`: a rule for all resources of this type. There are also `provider_policy` and `module_policy`.
- `attrs`: the values of the resource after the change. `prior_attrs` are the values before it. With `operations = ["delete"]` you can protect things from deletion.
- `filter`: only for some of them, here only production.
- `expect_failure = true`: the policy must refuse this example. If it does not, the test fails.

```bash
tfpolicy validate --policies=policies
tfpolicy test --policies=policies --tests=tests
```

```text
Success! Terraform policies validated successfully.
resource.oci_objectstorage_bucket.good... pass
resource.oci_objectstorage_bucket.public... pass
```

**Use it for real:** connect the repository with the policies to HCP Terraform as a *policy set*. `terraform plan -policies=policies` also exists in the CLI, but it needs a second program, `tfpolicy-plugin`, and an HCP Terraform account with this function.

> **A trap from our own test:** without the account, `terraform plan -policies=...` printed the error *entitlement check failed*, but still showed the plan and ended with **exit code 0**. In a pipeline this looks like success. So test that a bad change is really stopped.

## Lab 18C: Free rules with OPA and Conftest

> **Time:** about 35 min
>
> **What we do:** You check the JSON of a plan with rules in the language Rego.
>
> **Why:** It works in every pipeline, with Terraform and OpenTofu, without an account.
>
> **How:** `terraform show -json` gives the plan to `conftest`.
>
> **You are done when:** A bad plan is refused with your message, and a good one passes.

**Install it:** `brew install conftest`, or the package from the [Conftest page](https://www.conftest.dev/install/).

```bash
mkdir -p ~/tf-course/lab-18c/policy && cd ~/tf-course/lab-18c
```

```hcl
# main.tf
terraform {
  required_providers {
    local = {
      source  = "hashicorp/local"
      version = "~> 2.5"
    }
  }
}

variable "permission" {
  type    = string
  default = "0777"
}

resource "local_file" "app" {
  filename        = "${path.module}/app.conf"
  content         = "x"
  file_permission = var.permission
}
```

```bash
cat > policy/files.rego <<'EOF'
package main

allowed := {"0600", "0644"}

deny contains msg if {
  some r in input.resource_changes
  r.type == "local_file"
  "create" in r.change.actions
  not r.change.after.file_permission in allowed
  msg := sprintf("%s: permission %s is not allowed", [r.address, r.change.after.file_permission])
}

warn contains msg if {
  some r in input.resource_changes
  "delete" in r.change.actions
  msg := sprintf("%s will be deleted", [r.address])
}
EOF
```

**The important lines**

- `package main`: Conftest looks for rules in this package.
- `deny contains msg if { ... }`: if all lines in the block are true, the message is added to `deny`. Read them as *and*.
- `input.resource_changes`: the list of changes in the plan.
- `r.change.actions`: `["create"]`, `["update"]`, `["delete"]`, `["no-op"]`, or both for a replacement.
- `warn`: shown, but does not stop.

```bash
terraform init
terraform plan -out=bad.tfplan
terraform show -json bad.tfplan > plan.json
conftest test plan.json
echo "exit code: $?"
terraform plan -var=permission=0644 -out=good.tfplan
terraform show -json good.tfplan > plan.json
conftest test plan.json
echo "exit code: $?"
rm plan.json bad.tfplan good.tfplan
```

```text
local_file.app: permission 0777 is not allowed
exit code: 1
exit code: 0
```

The plan as JSON contains sensitive values in plain text. So we delete it at the end.

**Good first rules for a company**

1. No public buckets, and no database with a public address.
2. No port 22 or 3389 from `0.0.0.0/0`.
3. The tags `project`, `owner` and `environment` are required.
4. Only allowed regions and server sizes.
5. No deletion of databases without a second approval.

Begin with **warnings** for some weeks. Then make them mandatory. A rule that stops everybody on the first day is switched off on the second day.

## 18.3 Cost

*Time: about 15 min*

Three moments to look at the money:

| When | How |
|---|---|
| **Before** | Price list and cost estimator. The number and the size are in the plan |
| **At the change** | A tool in the pipeline, for example [Infracost](https://www.infracost.io/) for AWS, Azure and Google Cloud, or the cost estimation of HCP Terraform (Standard and higher). OCI is not supported by them at the moment. There you count with the [OCI price list](https://www.oracle.com/cloud/price-list/) |
| **After** | Budgets, quotas, reports by tags ([Module 14](14-oci-iam-database-secrets.md)) |

**Typical cost traps**

- Test environments that run at night and at the weekend. A schedule saves about two thirds.
- Disks and addresses that stay when the server is gone.
- NAT gateways and data transfer in some clouds.
- `count = 3` in development, because it is so in production.
- Old versions in a bucket without a rule for deletion.

**An own cost rule** with OPA is easy: "in development, no server with more than 2 OCPUs". It is not exact, but it catches the expensive mistakes.

## Common problems

*Time: about 5 min*

| You see | Reason | Fix |
|---|---|---|
| 200 findings on the first day | An old project | Accept the present state as a *baseline* (`checkov --create-baseline`), and allow no new ones |
| A finding makes no sense for you | General rules do not know your case | Skip it **with a reason** in the code |
| `rego_parse_error` | Old syntax without `if` and `contains` | The new syntax (Rego v1), as above |
| The policy never stops anything | Wrong field, or it never runs | Always have a test with a bad example |

## Key points to remember

*Time: about 5 min*

- Scanner: known dangers. Policy: your own rules.
- `plan` runs code. Protect the pipeline like production.
- "0 findings" can mean "0 rules".
- An exception stands in the code, and has a reason.
- Rules need tests, too.
- First warn, then enforce.

## Skill check

*Time: about 10 min*

1. What is the difference between a scanner and a policy?
2. Why can `terraform plan` be dangerous with code from strangers?
3. What does the level *soft-mandatory* mean?
4. Which of the three policy tools works without an account in every pipeline?
5. A scanner shows no findings for your OCI code. Are you safe?
6. How do you introduce a new rule in a company with 50 teams?
7. Which two roles should a pipeline have?
8. Name two cost traps and their fixes.

<details>
<summary>Answers</summary>

1. A scanner has ready rules for known dangers. A policy describes the rules of your company.
2. It starts providers and external programs, with your login.
3. It stops the run, but an authorised person can allow the exception.
4. OPA with Conftest.
5. Not proven. Test with bad code if the scanner has rules for OCI at all.
6. Explain it, start as a warning, give time and help, then make it mandatory.
7. One that only reads, for `plan`, and one that may change, for `apply`.
8. For example: test servers at night (schedule), and old object versions (lifecycle rule).

</details>

## References

- [Terraform policy](https://developer.hashicorp.com/terraform/policy)
- [Compare policy frameworks](https://developer.hashicorp.com/terraform/policy/compare)
- [Checkov](https://www.checkov.io/)
- [Open Policy Agent: Terraform](https://www.openpolicyagent.org/docs/terraform)
- [Conftest](https://www.conftest.dev/)
- [OCI security best practices](https://docs.oracle.com/en-us/iaas/Content/Security/Reference/configuration_security.htm)
