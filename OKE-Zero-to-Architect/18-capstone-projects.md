# Module 18: Capstone Projects

**Level:** Beginner to architect · **Cost:** Paid. Projects 1 and 2 can also be done with the free profile

Previous: [Module 17: Troubleshooting](17-troubleshooting.md) · [Course home](README.md) · Next: [Module 19: Practice exam](19-practice-exam.md)

Projects prove skill better than any certificate. Put each one in a public Git repository with a README, a diagram, and a section called *What I would improve*. Remove OCIDs, IP addresses and secrets before you publish.

## Time plan

**Total time.** First round: **8 h 50 min** in 5 sessions · Second round: **+44 h**

| Part | Time | Round | Session |
|---|---|---|---|
| Project 1: Shop on OKE (beginner) | 8 h | First | 1 to 4 |
| Project 2: Production-style platform (intermediate) | 16 h | Second |  |
| Project 3: Secure bank API (advanced) | 16 h | Second |  |
| Project 4: Multi-region design (architect) | 8 h | Second |  |
| Project 5: Upgrade under load (all levels) | 4 h | Second |  |
| Marking your work | 30 min | First | 5 |
| Interview questions to practise | 20 min | First | 5 |

The times are estimates for a first try. [How to use them](README.md#how-much-time-you-need).

## Project 1: Shop on OKE (beginner)

*Time: about 8 h*

**Goal:** Run the WordPress and MySQL application reliably.

| Requirement | Module |
|---|---|
| Cluster in your own VCN, with nodes in different fault domains | 4 |
| Images copied into OCIR and pulled from there | 2, 8 |
| Data survives a pod deletion | 9 |
| One flexible load balancer with HTTPS | 8 |
| Requests, limits and probes on every container | 3, 8 |

**Done when:** you can delete any pod and the site returns with its content, and `curl -k https://<ip>` works.

**Picture: the target of project 1**

```mermaid
flowchart LR
  U["Browser"] --> L["OCI Load Balancer"] --> W["Shop pods<br/>2 replicas"] --> S["Service database"] --> D["Database pod"] --> V[("Block volume")]
  R["OCIR"] -.->|image| W
  C["Secret, ConfigMap"] -.-> W & D
```

**How to read it**

1. The solid line is the way of a customer. Build it from the right to the left: first the disk and database, then the shop, then the entrance.
2. The dotted lines are things that pods need at the start.
3. Test after each box before you add the next one.
4. The weak point is the single database pod. Write in your README what you would do in production.

## Project 2: Production-style platform (intermediate)

*Time: about 16 h*

**Goal:** Everything from code, with automatic delivery.

- Terraform builds the network, cluster and node pool
- A push to `main` builds, scans and pushes a multi-architecture image
- Argo CD deploys dev automatically, and prod after a pull request
- HPA, PodDisruptionBudget, quota, restricted Pod Security
- Alarms for unschedulable pods and failing nodes, plus one Grafana dashboard

**Done when:** you destroy everything, rebuild it with documented commands only, and the application is running again. Record how long it took.

**Picture: the target of project 2**

```mermaid
flowchart TB
  DEV["You"] --> GIT["Git"] --> CI["Pipeline:<br/>build, scan"] --> REG["OCIR"]
  GIT --> TF["Terraform"] --> K
  GIT --> ARGO
  subgraph K["OKE cluster"]
    ARGO["Argo CD"] --> APP["Application<br/>with HPA"]
    MON["Prometheus,<br/>Grafana"] --> APP
    AS["Autoscaler"]
  end
  REG --> APP
  U["Users"] --> GW["Gateway, TLS"] --> APP
```

**How to read it**

1. Everything begins in Git. There are three ways from there: images, infrastructure and applications.
2. The users' way is separate from the delivery way. A broken pipeline does not disturb customers.
3. Build in this order: Terraform, Argo CD, application, monitoring, autoscaling.
4. The best proof at the end: delete everything, and build it again from Git.

## Project 3: Secure bank API (advanced)

*Time: about 16 h*

- Private endpoint, reached only through Bastion
- Customer key for etcd, and for volumes
- Workload identity and Vault. No secret in Git or in environment variables
- Default-deny network policy, with proof that a rogue pod is blocked
- Only signed images run. Show the rejection, and the break-glass audit event
- Role for developers that cannot read secrets
- `kube-bench` report, with each failure fixed or explained

**Done when:** another person follows your README and cannot get in without permission.

## Project 4: Multi-region design (architect)

*Time: about 8 h*

**Scenario:** A ticket sales company. RTO 15 minutes, RPO 1 minute, 10× peaks, personal data that must stay in its country.

Deliver:

1. Requirements and assumptions, one page
2. Architecture diagram for two regions
3. Five decision records using the template in [Module 16](16-architect-design.md)
4. IP plan, IAM plan, and monthly cost estimate for normal and peak load
5. Terraform with a module used by both regions
6. Failover runbook, and a real test with the measured RTO and RPO
7. A ten-minute presentation for a non-technical director

## Project 5: Upgrade under load (all levels)

*Time: about 4 h*

Create a cluster one version behind. Run constant traffic with [k6](https://k6.io/) or a `curl` loop. Upgrade the control plane and the workers. **Target: zero failed requests.** If some fail, find out why. Typical causes are a missing readiness probe, no `preStop` delay, or one replica.

## Marking your work

*Time: about 30 min*

| Area | 1 point | 3 points | 5 points |
|---|---|---|---|
| Works | Partly | All requirements | Survives failures you cause |
| Automation | Manual steps | Mostly code | One-command rebuild |
| Security | Defaults | Least privilege | Tested with attacks |
| Operations | None | Metrics and logs | Alerts, runbooks, tested restore |
| Explanation | Commands only | README and diagram | Decisions with trade-offs |

20 points or more is a portfolio piece worth showing in an interview.

## Interview questions to practise

*Time: about 20 min*

These ten are a start. [Module 22](22-interview-question-bank.md) has 200 questions with answers, and Modules 23 to 27 train scenarios, design, tasks, mock interviews and your CV.

1. Explain what happens between `kubectl apply` and a running pod on OKE.
2. A customer runs out of pod addresses. What do you do today, and what do you change in the design?
3. When would you **not** choose virtual nodes?
4. A developer with only `use clusters` gets `Forbidden`. What is missing?
5. How do you upgrade 200 nodes with no downtime?
6. Compare the load balancer, network load balancer, native ingress controller and Gateway API.
7. How does a pod read an Object Storage bucket without a key?
8. Your OKE bill doubled. How do you investigate?
9. How do you prove your disaster recovery plan works?
10. What is the biggest mistake you made with Kubernetes, and what changed afterwards?
