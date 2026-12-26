# Module 33: Study Plans and Revision Cards

**Level:** All levels · **Cost:** Free

Previous: [Module 32: Advanced practice](32-advanced-practice.md) · [Course home](README.md)

## Learning objectives

After this module you can:

- Follow a plan that fits your time
- Repeat the whole course in one evening
- Prepare for an interview in seven days

## 33.1 Which plan?

The plans assume about one to two hours on weekdays and more at the weekend. If you have less time, stretch them. **Understanding decides, not the date.**

| Plan | For | Goal |
|---|---|---|
| 90 days | Complete beginners | From zero to a finished project |
| 60 days | You know Linux and containers | OKE in production |
| 30 days | You know Kubernetes, but not OCI | OKE and interview |
| 7 days | You did the course and have an interview | Repeat and practise |

### 90 days: from zero

| Week | Modules | Result to show |
|---|---|---|
| 1 | F1 | Linux commands and a small web server |
| 2 | F2, F3 | A drawing of a complete platform, from memory |
| 3 | 0, 1 | Own image, account with budget |
| 4 | 2, and repeat 1 | Image in OCIR |
| 5–6 | 3 | Application with Service, ConfigMap and probes |
| 7 | 4, 5 | First OKE cluster |
| 8 | 8 | Website with load balancer and TLS |
| 9 | 9, 6 | Data survives the deletion of a pod |
| 10 | 10, 11 | Autoscaling, and an upgrade |
| 11 | 12, 13, 14 | Dashboard, roles, network policies |
| 12 | 15, 17 | Cluster from Terraform, GitOps, repaired faults |
| 13 | 18, 28 | Capstone 1 in your portfolio, and exam 1 passed |

Then continue with 16, 19 and 22 to 27.

### 60 days: production

| Days | Modules |
|---|---|
| 1–5 | F2, F3 quickly, 0, 2 |
| 6–12 | 3 to 5 |
| 13–22 | 6 to 9 |
| 23–34 | 10 to 12 |
| 35–44 | 13 to 15 |
| 45–50 | 16, 17, 31 |
| 51–56 | Capstone 2 |
| 57–60 | 19, 28, 22 |

### 30 days: from Kubernetes to OKE and interview

| Days | Modules |
|---|---|
| 1–3 | F2, 0, 2 |
| 4–8 | 4, 5, and 30 for the comparison |
| 9–14 | 8, 9 |
| 15–18 | 10, 11 |
| 19–22 | 13, 14 |
| 23–25 | 15, 16 |
| 26–27 | 22, 23 |
| 28 | 24 |
| 29 | 26 with a partner |
| 30 | 27: CV and stories |

### 7 days before the interview

| Day | Do this |
|---|---|
| 1 | Read the job advert. Mark strong, medium, gap. Exam 1 or 2 in [Module 28](28-practice-exams.md) |
| 2 | Revision cards 1 to 5, and questions 1 to 90 aloud ([Module 22](22-interview-question-bank.md)) |
| 3 | Revision cards 6 to 14, and questions 91 to 185 aloud |
| 4 | Ten scenarios ([Module 23](23-interview-scenarios.md)), and tasks 1 to 10 ([Module 25](25-timed-hands-on-tasks.md)) |
| 5 | One design ([Module 24](24-system-design-interviews.md)), five STAR stories ([Module 27](27-career-kit.md)) |
| 6 | Mock interview with a partner ([Module 26](26-mock-interviews.md)). Repeat only the gaps |
| 7 | Read the key points. Check the equipment. Stop early, and sleep |

### Learning that stays

- **Test yourself instead of reading again.** Close the page and explain it.
- **Repeat with growing distance:** after one day, three days, one week, one month.
- **Mix the topics.** It feels harder, and works better.
- **Teach somebody.** Where you get stuck, you have a gap.

## 33.2 Revision cards

One card for each module. Cover the right side, and answer.

### F1 to F3: Foundations

| Question | Answer |
|---|---|
| Refused or timeout? | Nobody listens / blocked |
| Addresses in `/24`, `/16`? | 256 / 65,536 |
| Layers 3, 4, 7? | IP / port / content |
| Region, AD, FD? | City, building, floor |
| Security list, NSG? | Subnet / selected VNICs |
| Replication or backup? | Against broken hardware / also against mistakes |
| CRI, CNI, CSI? | Containers, network, storage |

### 0: Account and cost

| Question | Answer |
|---|---|
| Budget or quota? | Informs / stops |
| Order when cleaning up? | Services, PVCs, pools, cluster |

### 1 and 2: Containers and OCIR

| Question | Answer |
|---|---|
| Image or container? | Template / running copy |
| Namespaces, cgroups? | See / use |
| `RUN`, `ENTRYPOINT`? | At build / at start |
| Tag, digest? | Movable / fixed |
| OCIR login? | Auth token |
| Name in OCIR? | registry/namespace/repository:tag |

### 3: Kubernetes

| Question | Answer |
|---|---|
| Control plane? | API server, etcd, scheduler, controllers |
| Node? | kubelet, runtime, kube-proxy, CNI |
| Readiness, liveness, startup? | Traffic / restart / wait first |
| Requests, limits? | Planning / maximum |
| Deployment, StatefulSet, DaemonSet, Job? | Equal copies / identity and disk / each node / until finished |
| First three commands for a fault? | `get`, `describe`, `logs` |

### 4 and 5: OKE and access

| Question | Answer |
|---|---|
| Basic, enhanced? | No fee, less / fee, all functions and SLA |
| Ports? | 6443 and 12250 to the control plane, 10250 back |
| VCN-native pods on a node? | (VNICs − 1) × 31, at most 256 |
| Can you change the network type? | No |
| How does kubectl log in? | OCI CLI makes a short token |
| Private endpoint? | Bastion, VPN, FastConnect, Cloud Shell in the VCN |

### 6 and 7: Virtual and self-managed nodes

| Question | Answer |
|---|---|
| Virtual nodes: what is missing? | DaemonSets, GPU, block volumes, host access |
| What do you pay? | Node fee, and the size of each pod (limits, rounded up) |
| Self-managed: what for? | RDMA, special OS |
| Who upgrades them? | You |

### 8: Load balancing

| Question | Answer |
|---|---|
| LB, NLB? | HTTP/TCP with TLS and paths / fast layer 4, also UDP |
| Ingress needs? | A controller |
| Many websites? | One Gateway |
| Change a load balancer? | In the Service, not in the Console |

### 9: Storage

| Question | Answer |
|---|---|
| PVC, PV, StorageClass, CSI? | Order, disk, catalogue, worker |
| RWO, RWX? | One node / many nodes |
| Block volume: limits? | One AD, at least 50 GB, only larger |
| Shared files? | File Storage |

### 10 and 11: Scaling and upgrades

| Question | Answer |
|---|---|
| HPA, VPA, node autoscaler? | Number / size / machines |
| Cordon, drain, PDB? | Close / empty / minimum stays |
| Upgrade order? | Control plane, then nodes, one minor at a time |
| Go back? | Workers yes, control plane no |
| Image of a pool changed? | Only new or cycled nodes |

### 12: Observability

| Question | Answer |
|---|---|
| Metric, log, trace? | That / what / where |
| SLI, SLO, SLA? | Measured / target / contract |
| Who did it? | Audit |
| Good alarm? | Harm for users, action, runbook |

### 13 and 14: Security

| Question | Answer |
|---|---|
| IAM, RBAC? | Cloud / inside the cluster |
| Pod to OCI without a key? | Workload identity |
| Network policies need? | A policy engine such as Calico |
| Pod Security levels? | Privileged, baseline, restricted |
| Scan, sign? | Healthy / genuine |
| Vault key for etcd? | Choose when creating the cluster |

### 15 to 17: Automation, design, faults

| Question | Answer |
|---|---|
| Terraform, Argo CD? | Cloud resources / cluster objects |
| State? | Protected, never in Git |
| RTO, RPO? | Time down / data lost |
| Region with one AD? | Fault domains and a second region |
| Method for faults? | Define, what changed, layer, read, change one thing |

## 33.3 Your progress

Copy this list into your own repository and tick it off:

- [ ] Stage 1: Foundations, skill checks at 80%
- [ ] Stage 2: Own image runs on a local cluster
- [ ] Stage 3: Application on OKE with address and storage
- [ ] Stage 4: Upgrade, dashboard, roles, Terraform, GitOps
- [ ] Stage 5: One design with an ADR, one capstone finished
- [ ] Stage 6: Three mock interviews with 24 points or more
- [ ] Portfolio published, without secrets
- [ ] CV and five stories ready

## Key points to remember

- A plan that you keep is better than a perfect one.
- Active recall is stronger than reading.
- In the last week you repeat. You do not learn new things.

## References

- [Course home](README.md)
- [Module 21: Topic map](21-mylearn-map-and-references.md)
