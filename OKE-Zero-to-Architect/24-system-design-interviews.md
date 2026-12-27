# Module 24: System Design Interviews

**Level:** Senior to architect · **Cost:** Free

Previous: [Module 23: Scenario questions](23-interview-scenarios.md) · [Course home](README.md) · Next: [Module 25: Timed hands-on tasks](25-timed-hands-on-tasks.md)

You get one sentence, such as "Design a platform for an online shop", and a whiteboard. There is no single right solution. You are judged on how you find the needs, choose, and explain.

## Learning objectives

After this module you can:

- Lead a design discussion in a fixed order
- Do the rough calculations an architect is expected to do
- Explain eight designs with their trade-offs
- Mark your own design with a scoring sheet

## Time plan

**Total time.** First round: **2 h** in 2 sessions · Second round: **+4 h 30 min**

| Part | Time | Round | Session |
|---|---|---|---|
| The six steps | 15 min | First | 1 |
| Design 1: Online shop | 45 min | First | 1 |
| Design 2: Bank API | 45 min | First | 2 |
| Design 3: Platform for 30 teams | 45 min | Second |  |
| Design 4: AI platform | 45 min | Second |  |
| Design 5: Data from 100,000 devices | 45 min | Second |  |
| Design 6: From data centre to OCI | 45 min | Second |  |
| Design 7: Software for many customers (SaaS) | 45 min | Second |  |
| Design 8: Two regions, both active | 45 min | Second |  |
| Scoring sheet | 5 min | First | 2 |
| Practise it | 5 min | First | 2 |
| Key points to remember | 5 min | First | 2 |

The times are estimates for a first try. [How to use them](README.md#how-much-time-you-need).

## The six steps

*Time: about 15 min*

| Step | What you do | Share of the time |
|---|---|---|
| 1. **Needs** | Ask: users, load, data, availability, rules, budget, team | 15% |
| 2. **Numbers** | Requests, storage, addresses, nodes | 10% |
| 3. **Big picture** | 6 to 10 boxes, the way of one request | 25% |
| 4. **Depth** | Go deeper in two or three parts, often chosen by the interviewer | 30% |
| 5. **Failure** | "What if this box fails?" Security and operation | 15% |
| 6. **Summary** | Decisions, trade-offs, what you would do next | 5% |

**Common mistakes:** drawing before asking; naming products without a reason; using everything you know; saying nothing about costs; staying silent while you think.

### Questions to ask first

- How many users now, and in two years? How large is the peak compared with normal?
- Read more or write more? How large is the data?
- How long may it be down, and how much data may be lost?
- Are there laws or standards? Where must data stay?
- What exists already? How many people operate it? What is the budget?

If the interviewer says "you decide", state an assumption: "I assume 1,000 requests per second at peak."

### Calculations to know

| Need | Formula | Example |
|---|---|---|
| Requests per second | users × actions per day ÷ 86,400 | 1 million × 20 ÷ 86,400 ≈ 230 on average |
| Peak | average × factor (3 to 10) | 230 × 5 ≈ 1,150 |
| Pods | peak ÷ requests per pod, plus reserve | 1,150 ÷ 100 = 12, plus 50% = 18 |
| Nodes | sum of requests ÷ usable size of a node | 18 × 0.5 CPU = 9 vCPU. With 4 vCPU nodes: 3, plus 1 as reserve |
| Storage | size × number × copies × days kept | 2 KB × 20 million × 365 ≈ 15 TB in a year |
| Parallel requests | requests per second × duration | 1,150 × 0.2 s = 230 |

The interviewer checks the way, not the third digit. Real values for each pod come from a load test.

## Design 1: Online shop

*Time: about 45 min*

**Task.** 1 million visitors a day, sales with ten times more traffic. RTO 1 hour, RPO 5 minutes. Small team.

```mermaid
flowchart TB
  U["Customers"] --> D["DNS"] --> W["WAF"] --> L["Load balancer"]
  subgraph OKE["OKE, three AD or FD"]
    L --> G["Gateway"] --> S["Shop"] & C["Cart"] & O["Orders"]
  end
  S --> R["Cache"]
  C --> R
  O --> M[("MySQL HeatWave<br/>high availability")]
  O --> Q["OCI Queue"] --> E["Email, invoice"]
  S --> B["Object Storage, pictures"]
  M -.->|replica| M2[("Second region")]
```

| Decision | Reason | Price |
|---|---|---|
| Managed MySQL | The team is small. Backups and failover are included | Less control |
| Queue after the order | The checkout does not wait for email | Email comes a little later |
| Pictures in Object Storage | Pods stay small and stateless | Another service |
| Scale up **before** the sale | New nodes need minutes | Some idle hours |
| Warm standby | Backups alone do not give an RPO of 5 minutes | Second region costs money |

**Likely questions**

- *Two customers buy the last item. What happens?* A transaction in the database reduces the stock only if it is above zero.
- *The cache fails?* The shop becomes slower, not wrong. Protect the database with limits.
- *The payment provider is slow?* Timeout, circuit breaker, order status "waiting for payment", and an idempotency key so that nobody pays twice.

## Design 2: Bank API

*Time: about 45 min*

**Task.** Private access, full audit, own keys, only signed images, callers in the bank's data centre.

**Design.** FastConnect with a VPN as backup, private API endpoint, internal load balancers, VCN-native pods with NSGs, default-deny network policies, workload identity, Vault with customer keys (chosen when the cluster is created for etcd), signed images, separate compartments and clusters for each environment, logs to the SIEM.

| Decision | Alternative | Why not |
|---|---|---|
| Separate production cluster | Namespaces in one cluster | An error in the shared control plane or a cluster-wide right would reach production |
| mTLS by Istio for the payment part only | Mesh everywhere | More effort than benefit for the rest |
| Managed nodes | Virtual nodes | Security agents need DaemonSets |

**Picture: bank API**

```mermaid
flowchart LR
  subgraph B["Bank data centre"]
    CL["Internal systems"]
  end
  CL -->|"FastConnect,<br/>VPN as reserve"| D["DRG"]
  subgraph V["VCN, no internet entrance"]
    D --> LB["Internal load<br/>balancer"] --> P["Payment pods<br/>mTLS"] --> DB[("Database<br/>own key")]
    P --> VA["Vault"]
  end
  P --> LOG["Audit and logs<br/>to the SIEM"]
```

**How to read it**

1. There is no box with the word *Internet*. This is the most important message of the picture.
2. The private line has a reserve. Otherwise it would be the single point of failure.
3. Keys and secrets come from the Vault, and every access is recorded.
4. Explain one payment from the left to the right, and name the protection at each arrow.

**Likely questions:** *Who can read the data at Oracle and in our team? What happens if the key is deleted? How do you get in during an emergency?* For the last one: a break-glass account with two people, an alarm at each use, and a review afterwards.

## Design 3: Platform for 30 teams

*Time: about 45 min*

**Task.** 30 development teams, 200 services, different experience. Aim: new service in one day.

**Design.** Two production clusters in two regions, one non-production cluster. A namespace for each team and environment, made from a template with RBAC by IAM group, quota, limit range, network policy and Pod Security. Argo CD, a standard Helm chart, one Gateway with an HTTPRoute for each team, shared monitoring with a dashboard for each service. Special pools for GPU and batch.

| Risk | Protection |
|---|---|
| One team uses everything | Quota, priority classes |
| A cluster-wide mistake | Policies as code, changes first in non-production |
| The platform team becomes a bottleneck | Self-service through pull requests |
| Upgrade breaks a service | Deprecation report for each team weeks earlier |

**Picture: platform for 30 teams**

```mermaid
flowchart TB
  T1["Team A"] & T2["Team B"] -->|"pull request"| G["Git"]
  PT["Platform team"] -->|"templates, policies"| G
  G --> A["Argo CD"]
  subgraph C["Production cluster"]
    A --> N1["Namespace A<br/>quota, RBAC, network policy"]
    A --> N2["Namespace B<br/>quota, RBAC, network policy"]
    S["Shared: Gateway, monitoring, DNS"]
  end
```

**How to read it**

1. Teams and platform team meet in Git, not in the cluster.
2. Each namespace comes from the same template. So no team can forget the protection.
3. The shared part exists once. The platform team looks after it.
4. A new team is one more pull request, and not a project.

**Likely question:** *Why not one cluster for each team?* 30 clusters mean 30 upgrades, 30 times basic costs and add-ons. Exception: teams with other compliance rules.

## Design 4: AI platform

*Time: about 45 min*

**Task.** Train models on GPUs, and offer them as an API. The GPU budget is limited.

**Design.** *Training:* GPU pool with an RDMA cluster network for jobs across several nodes, a job queue such as Kueue, data on Lustre with source files in Object Storage, regular checkpoints. *Inference:* separate GPU pool, minimum of two copies, scaling by queue length or tokens and not by CPU, model files kept near the node. Normal services on CPU nodes. Taints keep others away from GPUs.

| Decision | Reason |
|---|---|
| Reserve capacity early | GPU limits start low, and hardware may be short |
| Checkpoints | A failure after three days must not cost three days |
| Small GPU shapes for inference | Large ones would be idle |
| Host repair and health checks | One broken GPU stops the whole job |

**Picture: AI platform**

```mermaid
flowchart LR
  subgraph T["Training"]
    J["Job queue"] --> G1["GPU nodes<br/>with RDMA"]
    DA["Data on Lustre"] --> G1
    G1 --> CP["Checkpoints and models<br/>in Object Storage"]
  end
  subgraph I["Inference"]
    U["Users"] --> GW["Gateway"] --> G2["Smaller GPU nodes<br/>at least 2 copies"]
  end
  CP -->|"approved model"| G2
```

**How to read it**

1. Two worlds with different needs: training wants maximum speed, inference wants to answer always.
2. The only connection is the finished model.
3. Checkpoints are saved during the training, so that a failure costs hours and not days.
4. Because the pools are separate, a large training cannot take the GPUs away from the users.

**Likely question:** *The GPUs are used only 30%. What do you do?* Measure why: slow data loading, too small batches, waiting jobs. Then share GPUs, group requests, or fill free time with low-priority jobs.

## Design 5: Data from 100,000 devices

*Time: about 45 min*

**Task.** Each device sends 1 KB every 10 seconds. Alarm within one minute. Keep the data for one year.

**Numbers.** 100,000 ÷ 10 = 10,000 messages per second, about 10 MB per second, about 860 GB a day, about 315 TB a year without compression.

**Design.** Entrance over an NLB or an IoT service, OCI Streaming as buffer, consumers on OKE that scale by *lag*, hot data for 30 days in a time series database, everything compressed in Object Storage with archive rules. Alarms are calculated from the stream, not from the database.

**Picture: data from 100,000 devices**

```mermaid
flowchart LR
  D["100,000 devices<br/>10,000 messages/s"] --> E["Entrance"] --> S["Stream<br/>keeps messages"]
  S --> C1["Consumer: alarms"] --> N["Notification"]
  S --> C2["Consumer: storage"] --> H[("30 days,<br/>fast database")]
  C2 --> O["1 year, Object<br/>Storage"]
```

**How to read it**

1. The stream in the middle is a buffer. It separates the speed of the devices from the speed of your programs.
2. Two consumers read the same messages for different purposes. If one is slow, the other does not notice.
3. New data is in the fast, expensive store, old data in the cheap one.

**Likely questions:** *A consumer is down for one hour?* The stream keeps the messages, and consumers catch up. *A message comes twice?* Each has an ID, and processing is idempotent. *One device sends too much?* Limit for each device at the entrance.

## Design 6: From data centre to OCI

*Time: about 45 min*

**Task.** 80 applications on VMs, three large Oracle databases, 12 months, no long downtime.

**Design.** Landing zone first (compartments, hub-and-spoke network with a DRG, FastConnect, IAM federation). Sort the applications: move as VM, put in containers, replace, or turn off. Databases with Data Guard or Zero Downtime Migration to a managed database service. OKE for the applications that change often. Waves: first two of low risk, then larger groups.

| Risk | Protection |
|---|---|
| Application in the cloud, database still at home | Measure latency before. Move them together if they talk a lot |
| Unknown dependencies | Look at network traffic for some weeks |
| Going back | Keep the old environment until the acceptance |

**Likely question:** *Why not put everything in containers?* For stable software that nobody changes, the effort brings nothing.

## Design 7: Software for many customers (SaaS)

*Time: about 45 min*

**Task.** 500 customers, mostly small, ten large with special security rules.

**Design.** Small customers share services, and each row carries a customer ID that the database enforces. Large ones get their own namespace, database and node pool, or their own cluster. The same Helm chart for all, values from Git. Limits for each customer at the API gateway. Costs by label.

| Model | Good | Bad |
|---|---|---|
| Everything shared | Cheap, simple | Weak separation, "noisy neighbour" |
| Namespace for each customer | Good balance | Many objects |
| Cluster for each customer | Strong separation | Expensive, many upgrades |

**Likely question:** *How do you prove that customer A never sees data of B?* Check in the application **and** in the database, automatic tests that try it, and audit logs.

## Design 8: Two regions, both active

*Time: about 45 min*

**Task.** Users in Europe and Asia, low latency, one region may fail.

**Design.** A cluster in each region from the same code, DNS that directs by geography with health checks, images in both registries, static content near the user. The data is the difficult part. Choose one:

| Data model | Good | Price |
|---|---|---|
| One region writes, both read | Simple, consistent | Slow writes for the far region. Failover needed |
| Each user has a home region | Fast, clear ownership | Moving users is difficult |
| Both write, conflicts are resolved | Highest availability | Complex. Some conflicts cannot be solved automatically |

**Picture: two active regions**

```mermaid
flowchart TB
  DNS["DNS by location,<br/>with health checks"]
  EU["Users in Europe"] --> DNS
  AS["Users in Asia"] --> DNS
  DNS --> C1["Cluster Frankfurt"] --> D1[("Data")]
  DNS --> C2["Cluster Singapore"] --> D2[("Data")]
  D1 <-->|"replication: the difficult part"| D2
  GIT["One Git repository"] -.-> C1 & C2
```

**How to read it**

1. Clusters are easy to copy. Both come from the same repository.
2. The arrow between the databases is the real problem. Light needs time for this distance, so both sides are never equal at every moment.
3. Choose one of the three models in the table before you draw anything else.
4. If one region fails, DNS sends all users to the other one. It must be able to carry them.

**The CAP idea in one sentence:** if the connection between the regions breaks, you must choose between answering with perhaps old data, and not answering.

**Likely question:** *Is each region large enough to carry everything?* It must be, or be able to grow at once with reserved capacity. Otherwise the second region falls as well.

## Scoring sheet

*Time: about 5 min*

| Area | 1 | 3 | 5 |
|---|---|---|---|
| Needs | Starts to draw at once | Asks some questions | Finds the hidden main need |
| Numbers | None | Rough load | Load, storage, addresses and nodes |
| Structure | Jumps around | Understandable | Clear order, one request followed to the end |
| Depth | Product names | Explains one part | Explains limits and inner workings |
| Trade-offs | "This is the best" | Names alternatives | Compares by needs, cost and team |
| Failure and security | Only when asked | Some cases | Goes through all parts |
| Communication | Silent or very long | Clear | Involves the interviewer and reacts to hints |

25 points or more of 35 is a strong result.

## Practise it

*Time: about 5 min*

1. Take one task. Close the text. Draw for 45 minutes on paper, and speak aloud.
2. Compare with the design here. Different is fine, if you have reasons.
3. Change one need, for example "budget half" or "only one AD". What changes?
4. Write an ADR for your most important decision ([Module 16](16-architect-design.md)).

More tasks: food delivery, ticket sales with a queue at the start, video platform, hospital records, online exam.

## Key points to remember

*Time: about 5 min*

- Needs, numbers, picture, depth, failure, summary.
- State assumptions aloud.
- Each box needs a reason, and each decision has a price.
- Data is almost always the hardest part.
- Simple and explained is better than complicated and impressive.

## References

- [OCI Architecture Center](https://docs.oracle.com/solutions/)
- [Well-architected framework for OCI](https://docs.oracle.com/en/solutions/oci-best-practices/)
- [Module 16: Architect design](16-architect-design.md)
