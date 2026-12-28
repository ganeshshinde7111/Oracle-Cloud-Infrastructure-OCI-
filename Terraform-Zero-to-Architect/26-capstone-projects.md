# Module 26: Capstone projects

**Level:** All levels · **Cost:** Projects 1 and 4 run locally and are free. The others need OCI, partly with cost

Previous: [Module 25: Terraform on AWS, Azure and Google Cloud](25-aws-azure-google-cloud.md) · [Course home](README.md) · Next: [Module 27: Exam guide for the Terraform certifications](27-exam-guide.md)

> **Before you start.** Choose the project that fits your stage. Each one needs the modules in its table. Read [Module 0, clean-up](00-setup-tools-accounts-and-cost.md#05-the-clean-up-routine-for-oci) before each project in OCI.

## Learning objectives

After this module you can:

- Build something without step-by-step instructions
- Show it in a public repository, without secrets
- Explain your decisions like an architect

## Time plan

**Total time.** First round: **14 h 35 min** in 4 sessions · Second round: **20 h** · Extra cost: **16 h**

| Part | Time | Round | Session |
|---|---|---|---|
| How to work | 15 min | First | 1 |
| Project 1: Local platform | 6 h | First | 2 |
| Project 2: Web application in OCI | 10 h | Second | – |
| Project 3: Pipeline and tests | 10 h | Second | – |
| Project 4: Rescue mission | 8 h | First | 3 |
| Project 5: Landing zone with two regions | 16 h | Extra cost | – |
| How to show your work | 15 min | First | 4 |
| Key points to remember | 5 min | First | 4 |

The times are estimates for a first try. [How to use them](README.md#how-much-time-you-need).

## How to work

*Time: about 15 min*

**The rules**

1. Do not copy from the labs. Write from memory, and look up what is missing.
2. Small commits with a reason.
3. Every project has a README with: goal, picture, how to start it, how to delete it, decisions, cost, and what you would do next.
4. The project is finished only when you deleted everything, built it again from the README, and it works.

| Project | Level | Time | Needs | Place |
|---|---|---|---|---|
| 1. Local platform | Beginner | 6 h | Modules 1 to 11 | Your computer |
| 2. Web application in OCI | Intermediate | 10 h | 12, 13 | OCI, mostly free |
| 3. Pipeline and tests | Advanced | 10 h | 16 to 19 | GitHub and OCI |
| 4. Rescue mission | Advanced | 8 h | 7, 9, 21, 22 | Your computer |
| 5. Landing zone with two regions | Architect | 16 h | 14, 22, 23 | OCI, partly paid |

**Repository check before you publish**

- [ ] `git log -p | grep -iE "password|ocid1|BEGIN.*PRIVATE"` finds nothing that should be secret
- [ ] No `*.tfstate`, `*.tfplan`, `.terraform/`, `secret*.tfvars` in the history
- [ ] The lock file is there
- [ ] `terraform fmt -check -recursive` and `validate` are green
- [ ] The README works for a stranger

## Project 1: Local platform

*Time: about 6 h*

**Goal:** a small company on your computer: a web server, an application and a database in containers, in two environments.

```mermaid
flowchart LR
  B["Browser"] -->|8080| W["Web server<br/>NGINX"] --> A["Application<br/>container"] --> D[("Database<br/>+ volume")]
  T["Terraform<br/>modules"] -.-> W & A & D
```

**How to read it**

1. Only the web server has an open port.
2. All containers are in one private Docker network.
3. The database has a volume, so its data survives a new container.

**Requirements**

| Nr. | Requirement | Module |
|---|---|---|
| 1 | Three modules: `network`, `service`, `database`, each with README, inputs and outputs | 10 |
| 2 | `envs/dev` and `envs/prod` with own states and different sizes | 11 |
| 3 | The list of services comes from a map with `for_each` | 5 |
| 4 | The database password is random, sensitive, and not in Git | 3 |
| 5 | The volume has `prevent_destroy` in prod. Tip: this value cannot be a variable | 6 |
| 6 | A `check` tests the website after each apply | 16 |
| 7 | At least five unit tests | 17 |

**Done when:** `terraform apply` in both folders works, prod still runs after `destroy` in dev, and a second plan is empty.

**Tips:** images `nginx:alpine`, `postgres:17-alpine`. Containers in the same network find each other by name.

**Questions that an interviewer asks about it:** Where is the password now? How do you get a new version of the image without losing data? What happens if two people apply?

## Project 2: Web application in OCI

*Time: about 10 h*

**Goal:** the classic three-tier application on Oracle Cloud.

```mermaid
flowchart LR
  U["Users"] --> L["Load balancer<br/>public subnet"] --> S["2 servers<br/>private subnet"] --> D[("Autonomous<br/>Database")]
  S --> O["Object Storage"]
  V["Vault"] -.->|password| D & S
```

**How to read it**

1. Users reach only the load balancer.
2. The servers get their rights through a dynamic group, without any key.
3. The password lives in the vault. Terraform knows only its ID.

**Requirements**

| Nr. | Requirement | Module |
|---|---|---|
| 1 | Network module with public, app and database subnets, and NSGs that name each other | 12 |
| 2 | Two servers with cloud-init, in two availability or fault domains | 13 |
| 3 | The servers read a file from a private bucket at the start, as instance principal | 13, 14 |
| 4 | Always Free database with a generated password in the vault | 14 |
| 5 | State in Object Storage with versions | 8 |
| 6 | Budget with an alarm, and tags on everything | 14 |
| 7 | No finding of Checkov without a written reason | 18 |

**Done when:** you stop one server, and the website still answers. `terraform plan` is empty. After `destroy`, the search for resources is empty.

**Cost:** with the free sizes almost nothing. The NAT gateway needs a paid account. Delete it on the same day.

## Project 3: Pipeline and tests

*Time: about 10 h*

**Goal:** nobody applies from a laptop any more.

**Requirements**

1. A pull request shows format, validation, lint, scan, tests and the plan.
2. `main` is protected. One approval is necessary.
3. The merge applies dev automatically. Prod waits for an approval.
4. No permanent key in GitHub. Use a self-hosted runner with instance principal, or workload identity federation. If this is too much for you: a technical user with few rights, and a date for the change of its key.
5. Three rules with OPA: no public bucket, required tags, no deletion of a database without a label `approved`.
6. A drift check every night with a message.
7. Renovate or Dependabot proposes new provider versions.

**Done when:** you open a pull request with a public bucket, and the pipeline refuses it with a clear message.

**Without an OCI account:** use the project 1 with the Docker provider on a self-hosted runner. All requirements except number 4 stay the same.

## Project 4: Rescue mission

*Time: about 8 h*

**Goal:** you take over a bad project, and make it good **without rebuilding anything**. This is daily work in real companies, and an excellent story for an interview.

**Create the bad project first:**

```bash
mkdir -p ~/tf-course/capstone-4 && cd ~/tf-course/capstone-4
```

```hcl
# main.tf
resource "docker_network" "net1" {
  name = "rescue-net"
}

resource "docker_volume" "v" {
  count = 3
  name  = "rescue-${["shop", "blog", "wiki"][count.index]}"
}

resource "docker_container" "c" {
  count = 3
  name  = "rescue-${["shop", "blog", "wiki"][count.index]}"
  image = "nginx:alpine"
  env   = ["DB_PASSWORD=Summer2024"]
  ports {
    internal = 80
    external = 8100 + count.index
  }
  networks_advanced {
    name = "rescue-net"
  }
  volumes {
    volume_name    = "rescue-${["shop", "blog", "wiki"][count.index]}"
    container_path = "/data"
  }
}

terraform {
  required_providers {
    docker = {
      source = "kreuzwerker/docker"
    }
  }
}
```

```bash
terraform init
docker pull -q nginx:alpine
terraform apply || terraform apply
docker volume create rescue-forum
```

The second `terraform apply` can be necessary, because this code has a hidden mistake in the order. Find it.

**Your tasks**

1. Write a list of all problems. There are at least ten.
2. Backup of the state.
3. Bring it into a good structure: versions, variables, outputs, a module `site`.
4. Change `count` to `for_each`, with names. **No container may be replaced for this step.**
5. Repair the dependency on network and volume.
6. Take the volume `rescue-forum` under Terraform.
7. Remove the password from the code. Here a replacement of the containers is acceptable. Plan it as its own step.
8. Divide it into two states: network, and sites.
9. Tests and a README.

**Done when:** each step has its own commit, and for the steps 3 to 6 you can show a plan with `0 to add, 0 to change, 0 to destroy` (or only `to import`).

<details>
<summary>Hints</summary>

- The problems: no version rules, names without meaning, `count` with a list, the same list three times, a password in the code, no variables, no outputs, no references to network and volume (so the order is not sure), fixed ports, no tags or labels, no `.gitignore`, everything in one file, `terraform` block at the end.
- The step to `for_each` needs `moved` blocks, one for each index.
- The dependency: use `docker_network.net1.name` and `docker_volume.v[...].name`.
- `docker_volume` imports by its name.

</details>

**Clean up:** `terraform destroy` in all folders, and `docker volume ls --filter name=rescue-` must be empty.

## Project 5: Landing zone with two regions

*Time: about 16 h*

**Goal:** the foundation for a company with three teams, and a tested failover.

```mermaid
flowchart TD
  R["Root: domains, budgets, tags"] --> N["network<br/>hub in Frankfurt and London"]
  R --> S["security<br/>vault, logs, Cloud Guard"]
  R --> A["team-a, team-b, team-c<br/>dev and prod each"]
  N <-->|remote peering| N2["second region"]
```

**How to read it**

1. Three layers, each with its own state.
2. The teams get a compartment, a group, a quota and a network. They come from **one** map in the code.
3. A new team is a new entry in this map.

**Requirements**

1. A new team in less than one hour, by one pull request with five lines.
2. A team administrator can do everything in the own compartment, and nothing outside.
3. Networks without overlap in two regions, connected.
4. One application runs in Frankfurt, and as a pilot light in London.
5. State for London is stored in London.
6. An exercise with a clock: real RTO and RPO in the README.
7. Three ADRs: cut of the states, strategy for the disaster, choice of the login.

**Done when:** another person adds a team with your README only, without asking you.

**Cost:** read the price list first. Work with small shapes, and destroy the applications after each day.

## How to show your work

*Time: about 15 min*

- **README first.** People read it for 30 seconds. A picture, three sentences, the result.
- **A list of decisions.** "Why no workspaces? Because..."
- **A mistake that you made,** and how you found it. This is more convincing than a perfect project.
- **Numbers:** time to build, number of tests, monthly cost.
- In the interview: two minutes for the overview, then let them ask.

## Key points to remember

*Time: about 5 min*

- Without instructions you really learn.
- Finished means: deleted, and built again from the README.
- No secret in the history.
- The rescue mission is the best story for an interview.

## References

- [Module 33: Career kit](33-career-kit-and-mock-interviews.md)
- [Module 21: Troubleshooting](21-troubleshooting.md)
