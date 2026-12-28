# Module 19: CI/CD, GitHub Actions and GitOps

**Level:** Advanced · **Cost:** Free. Lab 19B needs a GitHub account

Previous: [Module 18: Security, policy as code and cost](18-security-policy-and-cost.md) · [Course home](README.md) · Next: [Module 20: HCP Terraform and OpenTofu](20-hcp-terraform-and-opentofu.md)

> **Before you start.** You need [Module 8](08-remote-state-locking-workspaces.md), [Module 16](16-code-quality-and-checks.md) and [Module 18](18-security-policy-and-cost.md).

## Learning objectives

After this module you can:

- Explain why Terraform should run in a pipeline
- Build a pipeline: check, plan, approval, apply
- Give the pipeline a login without a permanent key
- Find drift every night
- Compare push pipelines with GitOps

## Time plan

**Total time.** First round: **3 h** in 3 sessions

| Part | Time | Round | Session |
|---|---|---|---|
| Start from zero | 15 min | First | 1 |
| 19.1 The rules of a good pipeline | 15 min | First | 1 |
| Lab 19A: The pipeline as a script on your computer | 35 min | First | 1 |
| Lab 19B: The same with GitHub Actions | 1 h | First | 2 |
| 19.2 The login of the pipeline | 15 min | First | 2 |
| 19.3 Drift every night | 10 min | First | 2 |
| 19.4 GitOps | 10 min | First | 3 |
| Common problems | 5 min | First | 3 |
| Key points to remember | 5 min | First | 3 |
| Skill check | 10 min | First | 3 |

The times are estimates for a first try. [How to use them](README.md#how-much-time-you-need).

## Start from zero

*Time: about 15 min*

### The problem

Anna applies from her laptop with version 1.16. Ben uses 1.17. Clara applies code that is not in Git yet. On Monday, nobody knows what production looks like.

### The idea

Nobody applies from a laptop. A **robot** does it, always in the same way, and only with code that was checked. Compare it with a **bakery**: the recipe is changed at a desk. But the bread is baked by the machine in the bakery, and not in private kitchens.

| Word | Meaning |
|---|---|
| **CI**, continuous integration | Each change is checked automatically |
| **CD**, continuous delivery | Each approved change is brought to the target automatically |
| **Pipeline, workflow** | The list of steps |
| **Runner** | The computer that executes the steps |
| **Environment** (GitHub) | A target with its own rules, for example "needs approval" |
| **OIDC** | A login with a short-lived proof instead of a stored key |

![Pull request, checks, plan, approval, apply](images/pipeline.gif)

1. A developer opens a pull request.
2. The robot checks format, rules and tests.
3. The robot makes a plan, and writes it into the pull request.
4. A colleague reads code **and** plan, and approves.
5. After the merge, the robot applies.
6. Every night, the robot looks for drift.

## 19.1 The rules of a good pipeline

*Time: about 15 min*

1. **Plan in the pull request, apply after the merge.** Production is always the state of `main`.
2. **Apply exactly the plan that was approved,** or plan again and ask again. Between plan and merge, the world can change.
3. **One run at a time** for each state. The lock protects the state, and a queue protects your nerves.
4. **`-input=false`** everywhere. A robot cannot answer questions.
5. **Fixed versions:** Terraform, providers (lock file), and also the actions of the pipeline.
6. **Two identities:** one that can only read, for the plan. One that can change, only for `main`.
7. **The plan file is a secret.** Do not offer it for public download.
8. **`apply` is never cancelled in the middle.** A stopped run leaves half-finished things and a lock.

```mermaid
flowchart LR
  A["Pull request"] --> B["fmt, validate,<br/>lint, scan, test"] --> C["plan<br/>read-only login"] --> D{"Review"}
  D -->|Changes needed| A
  D -->|Approved| E["merge to main"] --> F["plan again<br/>and save"] --> G{"Approval for<br/>production"} --> H["apply the<br/>saved plan"]
```

**How to read it**

1. The left side needs no rights, or only reading rights.
2. The right side runs only on `main`.
3. The second approval looks at the final plan. For development you can leave it out.

## Lab 19A: The pipeline as a script on your computer

> **Time:** about 35 min
>
> **What we do:** You write the steps of a pipeline as a script: check, plan, decision, apply.
>
> **Why:** A pipeline is only a script on another computer. If you understand it here, every CI system is easy.
>
> **How:** With exit codes and the JSON of the plan.
>
> **You are done when:** The script applies a harmless change by itself, and stops at a deletion.

```bash
mkdir -p ~/tf-course/lab-19a && cd ~/tf-course/lab-19a
```

```hcl
# main.tf
terraform {
  required_version = ">= 1.12"
  required_providers {
    local = {
      source  = "hashicorp/local"
      version = "~> 2.5"
    }
  }
}

variable "servers" {
  description = "Names of the servers"
  type        = set(string)
  default     = ["web", "db"]
}

resource "local_file" "server" {
  for_each = var.servers
  filename = "${path.module}/servers/${each.key}.txt"
  content  = "server ${each.key}\n"
}
```

```bash
cat > pipeline.sh <<'EOF'
#!/bin/bash
set -euo pipefail
export TF_IN_AUTOMATION=1 TF_INPUT=0

echo "== 1. checks"
terraform fmt -check
terraform init > /dev/null
terraform validate > /dev/null

echo "== 2. plan"
code=0
terraform plan -detailed-exitcode -out=run.tfplan "$@" > plan.log || code=$?
[ "$code" -eq 0 ] && { echo "nothing to do"; exit 0; }
[ "$code" -eq 1 ] && { cat plan.log; exit 1; }
grep '^Plan:' plan.log

echo "== 3. decision"
deleted=$(terraform show -json run.tfplan | jq '[.resource_changes[] | select(.change.actions | index("delete"))] | length')
if [ "$deleted" -gt 0 ] && [ "${APPROVED:-no}" != "yes" ]; then
  echo "STOP: $deleted deletion(s) need an approval (APPROVED=yes)"; exit 3
fi

echo "== 4. apply"
terraform apply run.tfplan | tail -1
rm run.tfplan
EOF
chmod +x pipeline.sh
./pipeline.sh
./pipeline.sh
./pipeline.sh -var='servers=["web"]' || echo "exit code: $?"
APPROVED=yes ./pipeline.sh -var='servers=["web"]'
ls servers
terraform destroy
```

```text
Plan: 2 to add, 0 to change, 0 to destroy.
nothing to do
STOP: 1 deletion(s) need an approval (APPROVED=yes)
exit code: 3
web.txt
```

**The important lines**

- `TF_IN_AUTOMATION=1`: Terraform leaves out hints such as "now run apply". `TF_INPUT=0` is the same as `-input=false`.
- `-detailed-exitcode`: 0 nothing, 1 error, 2 changes. `|| code=$?` catches the number, so that `set -e` does not stop the script.
- `terraform show -json ... | jq`: counts the deletions in the plan. This is more exact than searching in the text.
- `terraform apply run.tfplan`: exactly the plan that was checked.

## Lab 19B: The same with GitHub Actions

> **Time:** about 1 h
>
> **What we do:** You put a small project on GitHub, with checks in the pull request and an apply after the merge.
>
> **Why:** It is the most used CI system, and a public repository is a good portfolio.
>
> **How:** With two workflow files. The project is Lab 11A or your own.
>
> **You are done when:** The pull request shows a green check and the plan.

**The files.** Workflows live in `.github/workflows/`:

```yaml
# .github/workflows/check.yml (reading only)
name: check
on:
  pull_request:

permissions:
  contents: read
  pull-requests: write

jobs:
  check:
    runs-on: ubuntu-latest
    defaults:
      run:
        working-directory: envs/dev
    steps:
      - uses: actions/checkout@v7
      - uses: hashicorp/setup-terraform@v4
        with:
          terraform_version: 1.17.3
          terraform_wrapper: false
      - run: terraform fmt -check -recursive ../..
      - run: terraform init -input=false -lockfile=readonly
      - run: terraform validate
      - run: terraform plan -input=false -no-color -out=run.tfplan | tee plan.txt
      - name: Write the plan into the pull request
        env:
          GH_TOKEN: ${{ github.token }}
        run: |
          { echo '### Plan for dev'; echo '```'; tail -c 60000 plan.txt; echo '```'; } > comment.md
          gh pr comment ${{ github.event.number }} --body-file comment.md --edit-last --create-if-none
```

- `on: pull_request`: runs at each pull request and each new commit in it.
- `permissions`: the rights of the workflow token. Give only what is needed.
- `actions/checkout@v7`: gets the code. `setup-terraform@v4` installs Terraform. For real projects, write the commit ID instead of `v7`, because tags can be moved.
- `terraform_wrapper: false`: without it, the action puts a wrapper around Terraform that disturbs exit codes and `-raw`.
- `-lockfile=readonly`: an error if the lock file does not fit.
- `tee plan.txt`: shows the text and stores it. **Do not write plans with secrets into a public pull request.**

```yaml
# .github/workflows/apply.yml (reading only)
name: apply
on:
  push:
    branches: [main]

permissions:
  contents: read
  id-token: write

concurrency:
  group: terraform-dev
  cancel-in-progress: false

jobs:
  apply:
    runs-on: ubuntu-latest
    environment: dev
    defaults:
      run:
        working-directory: envs/dev
    steps:
      - uses: actions/checkout@v7
      - uses: hashicorp/setup-terraform@v4
        with:
          terraform_version: 1.17.3
      - run: terraform init -input=false -lockfile=readonly
      - run: terraform plan -input=false -out=run.tfplan
      - run: terraform apply -input=false run.tfplan
```

- `push` to `main`: after the merge.
- `id-token: write`: the workflow may ask for an OIDC proof (see 19.2).
- `concurrency`: one run after the other. `cancel-in-progress: false` never stops an apply.
- `environment: dev`: in the settings of the repository you can demand an approval for an environment, for example for `prod`.

**The steps**

1. Create an empty **private** repository on GitHub, and push your project.
2. Copy both files. With the local backend of Lab 11A, the state would be lost after each run, because each runner is new. So use the backend `oci` ([Lab 8D](08-remote-state-locking-workspaces.md#lab-8d-state-in-oci-object-storage)), or leave out `apply.yml` and only watch the checks.
3. In *Settings*, *Branches*, protect `main`: a pull request and the check `check` are required.
4. Change something in a branch, open a pull request, and read the plan.
5. Make a formatting mistake on purpose, and see the red check.

## 19.2 The login of the pipeline

*Time: about 15 min*

| Way | How good |
|---|---|
| Your personal key as a secret | **Bad.** Strong rights, no end date, bound to a person |
| Key of a technical user as a secret | Acceptable, if it has few rights and is changed regularly |
| A runner on an OCI server with **instance principal** | Good. No key at all |
| **OIDC**, *workload identity federation* | Best for hosted runners. A new proof for each run |

**How OIDC works, in simple words:** GitHub gives each run a signed paper: "I am the workflow *apply* of repository X on branch *main*." The cloud trusts GitHub, reads the paper, and gives a token for some minutes. Nothing is stored, so nothing can be stolen later.

- AWS, Azure and Google Cloud support this directly in their providers.
- OCI has it as **workload identity federation**: the identity domain gets a trust for GitHub, and exchanges the paper for a short OCI token. The provider then uses `auth = "SecurityToken"` with a profile that contains this token. The setup has several steps. Use Oracle's instructions, linked below.
- **Always check the subject** in the trust rule: this repository **and** this branch or environment. If you trust "everything from GitHub", every GitHub user can log in to your cloud.

**Rights for a pipeline in OCI:** its own group, only in the compartments of the project, and read-only for the plan:

```text
Allow group tf-plan to read all-resources in compartment shop-prod
Allow group tf-apply to manage all-resources in compartment shop-prod
```

The plan group also needs *manage* for the lock object in the state bucket.

## 19.3 Drift every night

*Time: about 10 min*

```yaml
# .github/workflows/drift.yml (reading only)
name: drift
on:
  schedule:
    - cron: "17 3 * * *"

jobs:
  drift:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: hashicorp/setup-terraform@v4
        with:
          terraform_version: 1.17.3
          terraform_wrapper: false
      - run: terraform -chdir=envs/prod init -input=false -lockfile=readonly
      - run: terraform -chdir=envs/prod plan -input=false -detailed-exitcode
```

- `cron: "17 3 * * *"`: every day at 03:17 UTC. A minute that is not 0 avoids the rush hour.
- `-detailed-exitcode`: with drift, the exit code is 2. The job becomes red, and GitHub sends a mail.
- A drift check needs an **owner**. A red job that nobody looks at is worse than none.

## 19.4 GitOps

*Time: about 10 min*

| | Pipeline (push) | GitOps (pull) |
|---|---|---|
| Who starts the change? | The pipeline, after a commit | A program inside the target. It looks at Git all the time |
| Drift | Seen at the next run | Corrected all the time |
| Typical tools | GitHub Actions, GitLab CI, Jenkins, HCP Terraform | Argo CD and Flux for Kubernetes |

**GitOps for Terraform** exists: controllers in Kubernetes that run Terraform, for example *tofu-controller* for Flux, or *Crossplane*, which describes cloud resources as Kubernetes objects. They correct by themselves. For a database, this can also be a danger. Most teams use a pipeline with a plan for infrastructure, and GitOps for applications.

**Other tools for Terraform pipelines:** *Atlantis* (free, works with comments in the pull request: `atlantis plan`, `atlantis apply`), *HCP Terraform*, *Spacelift*, *env0*, *Scalr*, and OCI Resource Manager or OCI DevOps.

## Common problems

*Time: about 5 min*

| You see | Reason | Fix |
|---|---|---|
| The pipeline waits forever | A question without an answer | `-input=false`, or `TF_INPUT=0` |
| `Saved plan is stale` | The state changed after the plan | Plan again |
| `state lock` in many runs | Several runs at the same time | `concurrency`, and `-lock-timeout=5m` |
| `checksums` error on Linux | The lock file is from a Mac | `terraform providers lock -platform=linux_amd64 ...` |
| The state is empty in each run | Local backend on a new runner | Remote backend |
| The plan in the pull request is different from the apply | Something changed in between | Plan again after the merge, and approve this one |

## Key points to remember

*Time: about 5 min*

- Nobody applies from a laptop.
- Pull request: check and plan. Merge: apply.
- Apply the saved plan.
- No permanent keys. OIDC or instance principal.
- One run at a time, never cancelled.
- Drift check with an owner.

## Skill check

*Time: about 10 min*

1. Why do we save the plan and apply this file?
2. What does `TF_IN_AUTOMATION` do?
3. Why must an apply never be cancelled automatically?
4. What is the advantage of OIDC?
5. What must the trust rule check?
6. Why does a pipeline with the local backend not work?
7. Which exit code tells you about drift?
8. What is the difference between push and pull in GitOps?

<details>
<summary>Answers</summary>

1. So that exactly the reviewed changes are executed.
2. It leaves out hints for people in the output.
3. The lock can stay, and some resources are finished and others not.
4. No stored key. Each run gets a short-lived token.
5. The repository and the branch or environment.
6. The runner is deleted after the run, and the state with it.
7. 2, with `-detailed-exitcode`.
8. Push: a pipeline sends the change. Pull: a program in the target gets it from Git and corrects drift all the time.

</details>

## References

- [Running Terraform in automation](https://developer.hashicorp.com/terraform/tutorials/automation/automate-terraform)
- [setup-terraform action](https://github.com/hashicorp/setup-terraform)
- [OpenID Connect in GitHub Actions](https://docs.github.com/en/actions/concepts/security/openid-connect)
- [OCI workload identity federation (Oracle blog)](https://blogs.oracle.com/cloud-infrastructure/post/oci-iam-workload-identity-federation)
- [Atlantis](https://www.runatlantis.io/)
