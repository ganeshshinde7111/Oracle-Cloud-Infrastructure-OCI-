# Module 18: Capstone Projects

**Level:** Beginner to architect · **Cost:** Paid. Projects 1 and 2 can also be done with the free profile

Previous: [Module 17: Troubleshooting](17-troubleshooting.md) · [Course home](README.md) · Next: [Module 19: Practice exam](19-practice-exam.md)

Projects prove skill better than any certificate. Put each one in a public Git repository with a README, a diagram, and a section called *What I would improve*. Remove OCIDs, IP addresses and secrets before you publish.

## Project 1: Shop on OKE (beginner)

**Goal:** Run the WordPress and MySQL application reliably.

| Requirement | Module |
|---|---|
| Cluster in your own VCN, with nodes in different fault domains | 4 |
| Images copied into OCIR and pulled from there | 2, 8 |
| Data survives a pod deletion | 9 |
| One flexible load balancer with HTTPS | 8 |
| Requests, limits and probes on every container | 3, 8 |

**Done when:** you can delete any pod and the site returns with its content, and `curl -k https://<ip>` works.

## Project 2: Production-style platform (intermediate)

**Goal:** Everything from code, with automatic delivery.

- Terraform builds the network, cluster and node pool
- A push to `main` builds, scans and pushes a multi-architecture image
- Argo CD deploys dev automatically, and prod after a pull request
- HPA, PodDisruptionBudget, quota, restricted Pod Security
- Alarms for unschedulable pods and failing nodes, plus one Grafana dashboard

**Done when:** you destroy everything, rebuild it with documented commands only, and the application is running again. Record how long it took.

## Project 3: Secure bank API (advanced)

- Private endpoint, reached only through Bastion
- Customer key for etcd, and for volumes
- Workload identity and Vault. No secret in Git or in environment variables
- Default-deny network policy, with proof that a rogue pod is blocked
- Only signed images run. Show the rejection, and the break-glass audit event
- Role for developers that cannot read secrets
- `kube-bench` report, with each failure fixed or explained

**Done when:** another person follows your README and cannot get in without permission.

## Project 4: Multi-region design (architect)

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

Create a cluster one version behind. Run constant traffic with [k6](https://k6.io/) or a `curl` loop. Upgrade the control plane and the workers. **Target: zero failed requests.** If some fail, find out why. Typical causes are a missing readiness probe, no `preStop` delay, or one replica.

## Marking your work

| Area | 1 point | 3 points | 5 points |
|---|---|---|---|
| Works | Partly | All requirements | Survives failures you cause |
| Automation | Manual steps | Mostly code | One-command rebuild |
| Security | Defaults | Least privilege | Tested with attacks |
| Operations | None | Metrics and logs | Alerts, runbooks, tested restore |
| Explanation | Commands only | README and diagram | Decisions with trade-offs |

20 points or more is a portfolio piece worth showing in an interview.

## Interview questions to practise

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
