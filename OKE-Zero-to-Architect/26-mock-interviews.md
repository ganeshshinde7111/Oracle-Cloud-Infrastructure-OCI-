# Module 26: Mock Interviews

**Level:** All levels · **Cost:** Free

Previous: [Module 25: Timed hands-on tasks](25-timed-hands-on-tasks.md) · [Course home](README.md) · Next: [Module 27: Career kit](27-career-kit.md)

Five complete interviews to play with a partner. One person is the interviewer and reads the script. Then you change roles. Asking teaches as much as answering.

## Learning objectives

After this module you can:

- Go through a complete interview under realistic conditions
- Give and accept useful feedback
- Know which modules you must repeat

## Time plan

**Total time.** First round: **1 h 25 min** · Second round: **+4 h 30 min**

| Part | Time | Round | Session |
|---|---|---|---|
| Rules | 5 min | First | 1 |
| Interview 1: Fresher, cloud or DevOps trainee (30 minutes) | 45 min | Second |  |
| Interview 2: Kubernetes administrator, two to five years (45 minutes) | 1 h | Second |  |
| Interview 3: OKE and OCI engineer (50 minutes) | 1 h 5 min | First | 1 |
| Interview 4: Site reliability or platform engineer, senior (60 minutes) | 1 h 15 min | Second |  |
| Interview 5: Cloud architect (75 minutes) | 1 h 30 min | Second |  |
| Scoring sheet | 5 min | First | 1 |
| Feedback that helps | 5 min | First | 1 |
| Key points to remember | 5 min | First | 1 |

The times are estimates for a first try. [How to use them](README.md#how-much-time-you-need).

## Rules

*Time: about 5 min*

1. The interviewer says nothing about right or wrong during the interview.
2. The candidate does not look at notes.
3. If the candidate is stuck for a minute, the interviewer gives **one** hint and notes it.
4. After it, first the candidate says what was good and what not. Then the interviewer.

**Alone?** Record yourself with your phone, and mark the recording the next day.

## Interview 1: Fresher, cloud or DevOps trainee (30 minutes)

*Time: about 45 min*

| Min. | Question | A good answer contains |
|---|---|---|
| 0–3 | Tell me about yourself. | Now, before, next. Shows a project |
| 3–6 | What happens when you open a website? | DNS, connection, TLS, server, answer |
| 6–10 | What is the difference between a VM and a container? | Kernel, size, isolation |
| 10–14 | Explain this Dockerfile line by line. *(Use the one in Module 1.)* | Build time and run time, user, layers |
| 14–18 | What is Kubernetes for? What is a pod, a Deployment, a Service? | Desired state, own words, an example |
| 18–23 | A pod is in `ImagePullBackOff`. What do you do? | `describe`, name, tag, login, network |
| 23–26 | What did you build in your labs, and what went wrong? | A real fault and how it was found |
| 26–30 | Your questions? | At least two |

*Hint for the pod question:* "Which command shows the events?"

## Interview 2: Kubernetes administrator, two to five years (45 minutes)

*Time: about 1 h*

| Min. | Question | A good answer contains |
|---|---|---|
| 0–5 | Describe a cluster that you have run. | Size, purpose, own part, a number |
| 5–10 | What happens after `kubectl apply`? | API server, admission, etcd, controllers, scheduler, kubelet, CNI |
| 10–15 | Requests, limits, QoS. What happens when memory is short? | Eviction order, OOM kill, throttling only for CPU |
| 15–22 | Case: after a network change, `kubectl logs` times out, everything else works. | 10250 from control plane to nodes |
| 22–28 | How do you update nodes without downtime? | Cordon, drain, PDB, surge, replicas |
| 28–38 | Task: write a role that only reads pods and logs, bind it, and prove it. | `pods/log`, RoleBinding, `can-i` |
| 38–42 | A colleague wants to put a password in a ConfigMap. | Secret, Vault, friendly explanation |
| 42–45 | Your questions? | |

*Follow-ups:* "And if the PDB blocks the drain?" "What does `can-i` answer for `delete`?"

## Interview 3: OKE and OCI engineer (50 minutes)

*Time: about 1 h 5 min*

| Min. | Question | A good answer contains |
|---|---|---|
| 0–4 | Which parts of OKE does Oracle run, and which do you? | Control plane, nodes, shared responsibility |
| 4–10 | Draw the network of a production cluster. | Private workers, public LB only, gateways, pod subnet |
| 10–15 | VCN-native or flannel for 80 nodes with 50 pods each? Calculate. | 4,000 pods, `/19` for growth, VNICs, permanent choice |
| 15–20 | Managed, virtual, self-managed: give one use for each. | Limits of virtual nodes |
| 20–28 | Case: a `LoadBalancer` Service is pending. | Events, limits, subnet, policy |
| 28–34 | A pod must write to a bucket. | Workload identity, policy with three conditions, enhanced |
| 34–40 | Plan an upgrade over two minor versions. | One after the other, control plane first, removed APIs, cycling |
| 40–46 | The bill doubled. | Cost Analysis, autoscaler, GPUs, forgotten load balancers and volumes |
| 46–50 | Your questions? | |

*For the calculation:* 80 × 50 = 4,000 pods. A `/20` has 4,093 usable addresses, which looks enough. But 50 pods need two pod VNICs, and these can hold up to 62 addresses for each node: 80 × 62 = 4,960. In addition, upgrades need extra nodes. So `/19` or larger, and a shape with at least three VNICs.

## Interview 4: Site reliability or platform engineer, senior (60 minutes)

*Time: about 1 h 15 min*

| Min. | Question | A good answer contains |
|---|---|---|
| 0–8 | Tell me about your hardest incident. | STAR, own part, prevention |
| 8–16 | Define SLIs and SLOs for a payment API. | Success rate, latency percentile, window, error budget |
| 16–30 | Live case: p99 rose from 200 ms to 3 s an hour ago. CPU 40%. | Asks what changed, traces, throttling, database pool, goes back first |
| 30–40 | Design the delivery from commit to production for 20 teams. | Build once, scan, sign, GitOps, canary, separation of rights |
| 40–48 | How do you introduce Pod Security for existing teams? | Audit, warn, help, enforce, exceptions with an end |
| 48–55 | A team wants its own database in Kubernetes. | Needs, operator, backup, managed alternative |
| 55–60 | Your questions? | |

*Information for the live case, only if asked:* release two hours ago, no change in traffic, the connection pool to the database is full, a new query without an index.

## Interview 5: Cloud architect (75 minutes)

*Time: about 1 h 30 min*

| Min. | Part | A good answer contains |
|---|---|---|
| 0–8 | Your last architecture: which decision would you change today? | Honest, with a reason |
| 8–50 | Design: "A health company wants to offer an appointment platform in two countries. 5 million users. Data must stay in each country." | Asks first. Data by country, cluster in each, common code, DR inside the country, identity, audit |
| 50–58 | The budget is cut by 40%. What do you change? | Priorities, says which risk rises |
| 58–66 | The CTO says: "Another cloud does this cheaper." | Asks for total cost, compares fairly, no religion |
| 66–72 | How do you work with a team that does not follow your design? | Listens, principle, decision path |
| 72–75 | Your questions? | |

*Difficult point in the design:* disaster recovery inside a country with only **one** OCI region. Possible answers: a second provider or data centre in the country, or a legal check whether an encrypted copy abroad is permitted. A good candidate names the conflict instead of hiding it.

## Scoring sheet

*Time: about 5 min*

Copy this for each interview:

| Area | 1 | 3 | 5 | Points |
|---|---|---|---|---|
| Correct | Wrong basics | Mostly right | Exact, knows limits | |
| Depth | Only definitions | Explains how | Explains why and when not | |
| Method | Guesses | Has an order | Says what each result means | |
| Communication | Hard to follow | Clear | Short first, deeper when asked | |
| Honesty | Invents | Admits gaps | Admits and shows the way to the answer | |
| Experience | None named | General | Concrete with result | |

| Points of 30 | Meaning |
|---|---|
| Under 15 | Repeat the modules of the weak area, and try again |
| 15 to 23 | Good base. Practise method and stories |
| 24 or more | Ready for this level |

## Feedback that helps

*Time: about 5 min*

- **Concrete:** "You named five causes, but not which one you check first."
- **Two and one:** two things that were good, one that you would change.
- **About the answer**, not about the person.

## Key points to remember

*Time: about 5 min*

- Three practice interviews bring more than thirty hours of reading.
- The method counts more than the complete list.
- Your own questions are part of the interview.

## References

- [Module 22: Question bank](22-interview-question-bank.md)
- [Module 23: Scenario questions](23-interview-scenarios.md)
- [Module 24: System design interviews](24-system-design-interviews.md)
