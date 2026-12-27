# Module 16: Thinking Like an OKE Architect

**Level:** Architect · **Cost:** Design work, free · **MyLearn module covered:** Beyond the course outline

Previous: [Module 15: Terraform, CI/CD and GitOps](15-terraform-cicd-gitops.md) · [Course home](README.md) · Next: [Module 17: Troubleshooting](17-troubleshooting.md)

> **Before you start.** You need: only for Lab 16A: the claim `data` from Lab 9A, and the Terraform files from Lab 15A. Everything else is reading and design.
>
> First load your settings with `source ~/oke-course/env.sh`. Quick check: `kubectl -n storage get pvc data`. If something is missing, see [Come back after a break](00-setup-accounts-and-cost.md#08-come-back-after-a-break).

## Learning objectives

After this module you can:

- Turn requirements into an OKE design and defend it
- Design for high availability, disaster recovery, scale, security and cost
- Write a clear architecture decision record

## Time plan

**Total time.** First round: **2 h 50 min** in 2 sessions · Labs with extra cost: **+2 h 30 min**

| Part | Time | Round | Session |
|---|---|---|---|
| Start from zero | 5 min | First | 1 |
| 16.1 Start with questions, not with services | 5 min | First | 1 |
| 16.2 Reference architecture: production, one region | 5 min | First | 1 |
| 16.3 High availability | 5 min | First | 1 |
| 16.4 Disaster recovery | 10 min | First | 1 |
| Lab 16A: A disaster recovery drill | 2 h 30 min | Extra cost |  |
| 16.5 IP address planning | 5 min | First | 1 |
| 16.6 One cluster or many? | 5 min | First | 1 |
| 16.7 Large scale | 5 min | First | 1 |
| 16.8 AI and GPU platforms | 5 min | First | 1 |
| 16.9 Cost design | 5 min | First | 1 |
| 16.10 Multi-region, hybrid and multicloud | 5 min | First | 1 |
| 16.11 Landing zone | 5 min | First | 1 |
| 16.12 Architecture decision record | 5 min | First | 1 |
| 16.13 Design exercises | 1 h 30 min | First | 2 |
| 16.14 Design review checklist | 5 min | First | 2 |
| Key points to remember | 5 min | First | 2 |

The times are estimates for a first try. [How to use them](README.md#how-much-time-you-need).

## Start from zero

*Time: about 5 min*

**Before this module:** Modules 4 to 14. You know the building blocks. Now you learn to choose.

### What does an architect do?

An engineer asks "**how** do I build it?". An architect first asks "**what** does the business need, and **why**?". There is no perfect design, only a design that fits. Each choice gives something and costs something. This is a **trade-off**.

*Example:* two regions protect against a large disaster. They also cost about double and make the data more difficult. A hospital may need this. A canteen menu does not.

### Five questions behind each design

| Quality | Question |
|---|---|
| **Reliability** | What happens when this part fails? |
| **Security** | Who could misuse this, and how far would they come? |
| **Performance** | Does it stay fast with ten times more users? |
| **Cost** | Is it worth the money? |
| **Operations** | Can the team run it at night and in two years? |

### New words

| Word | Meaning |
|---|---|
| **RTO** | How long may it be down? |
| **RPO** | How much data may be lost? Measured in time: "the last 5 minutes" |
| **Active/passive** | One region works, the other waits |
| **Active/active** | Both work at the same time |
| **Multi-tenancy** | Several teams or customers share one cluster |
| **Landing zone** | A prepared basis of compartments, network and rules for all projects |
| **ADR** | Architecture decision record: one page that says what was decided and why |

### Practise like this

For each design: write the needs, draw the picture, then point at each box and ask "what if this one fails?". Change the design until you have a good answer, or until the business accepts the risk.

## 16.1 Start with questions, not with services

*Time: about 5 min*

| Area | Ask |
|---|---|
| Business | What does one hour of downtime cost? What is the budget? |
| Recovery | How much data may be lost (**RPO**)? How long until service returns (**RTO**)? |
| Load | Normal and peak requests, growth, seasonal events |
| Data | Where must it stay? Personal or card data? |
| Integration | On-premises, other clouds, address ranges in use |
| Team | Who operates it at night? How well do they know Kubernetes? |

**Ask whether you need Kubernetes at all.** One small container may fit OCI Container Instances. An event handler may fit OCI Functions. An architect who recommends the simpler service earns trust.

## 16.2 Reference architecture: production, one region

*Time: about 5 min*

```mermaid
flowchart TB
  U["Users"] --> DNS["OCI DNS"] --> WAF["WAF"] --> LB["Load balancer<br/>public subnet"]
  subgraph HUB["Hub VCN"]
    BAS["Bastion"]
    FW["Network Firewall"]
    DRG["DRG: on-premises, other regions"]
  end
  subgraph SPOKE["Spoke VCN: OKE"]
    LB --> PODS["Pods<br/>private subnet"]
    API["Private API endpoint"]
    SYS["System pool: 3 nodes, on-demand"]
    APP["Application pools: autoscaled"]
    PODS --- APP
  end
  PODS --> DB[("Autonomous DB or MySQL<br/>private endpoint")]
  PODS --> SGW["Service gateway: OCIR, Vault, Object Storage"]
  HUB --- SPOKE
```

| Decision | Recommended default | Why |
|---|---|---|
| Cluster type | Enhanced | SLA, workload identity, node cycling, add-ons |
| Endpoint | Private | Smaller attack surface |
| Pod network | VCN-native | NSGs, flow logs, direct routing |
| Nodes | Managed, private, 3 or more, across ADs or fault domains | Survive a failure |
| State | Managed databases outside the cluster | Backups, patching, HA |
| Identity | Workload identity | No stored keys |
| Delivery | Terraform and GitOps | Repeatable and auditable |

## 16.3 High availability

*Time: about 5 min*

| Failure | Protection |
|---|---|
| Pod | Two or more replicas, probes, PDB |
| Node | Topology spread over nodes, autoscaling |
| Fault domain | Topology spread on `oci.oraclecloud.com/fault-domain` |
| Availability domain | Node pools in three ADs, spread on `topology.kubernetes.io/zone` |
| Region | A second cluster in another region |

**Picture: copies in the right places**

```mermaid
flowchart TB
  LB["Load balancer, regional"] --> A & B & C
  subgraph A["AD 1 or FD 1"]
    A1["shop 1"]
    A2["shop 4"]
  end
  subgraph B["AD 2 or FD 2"]
    B1["shop 2"]
    B2["shop 5"]
  end
  subgraph C["AD 3 or FD 3"]
    C1["shop 3"]
    C2["shop 6"]
  end
  A & B & C --> DB[("Managed database<br/>with standby")]
```

**How to read it**

1. Cover one of the three columns with your hand. Two thirds of the copies still work.
2. So the remaining four pods must be able to carry the whole load. If you need four, run six.
3. The load balancer and the database also have two halves. Otherwise they would be the single point of failure.
4. Test it: stop all nodes of one column, and watch the users' view.

Details that catch people out:

- Many OCI regions have **one** availability domain. There, high availability means fault domains, and serious disaster recovery means another region.
- Block volumes stay in one AD. Replicate at the database level.
- With three ADs and N nodes needed, run enough so that losing one AD still leaves N. For N = 6, run 9.
- Reserve capacity if you must be able to grow during a regional event.

**Calculate the whole chain.** Components in series multiply: 99.95% × 99.99% × 99.95% ≈ 99.89%, which is about 9.6 hours of downtime a year. Check each service's current SLA in Oracle's service level documents.

## 16.4 Disaster recovery

*Time: about 10 min*

| Pattern | Typical RTO | Cost | How |
|---|---|---|---|
| Backup and restore | Hours | Low | Terraform, Git and copied backups |
| Pilot light | Tens of minutes to hours | Low to medium | Second cluster with minimal nodes, data replicated |
| Warm standby | Minutes | Medium | Smaller running copy, scaled up on failover |
| Active/active | Near zero | High | Both regions serve users. Hardest for data |

The times above are typical planning ranges, not guarantees. Measure your own in a test.

**Picture: RPO and RTO on a time line**

```mermaid
flowchart LR
  A["13:55<br/>last copy<br/>of the data"] --> B["14:00<br/>disaster"] --> C["14:10<br/>decision"] --> D["14:40<br/>second region<br/>takes over"] --> E["15:00<br/>users can<br/>work again"]
```

**How to read it**

1. Look **back** from the disaster: the last copy is five minutes old. These five minutes of data are lost. This is the *recovery point*.
2. Look **forward**: users wait one hour. This is the *recovery time*.
3. Backups and replication make the left side shorter. Automation and a prepared cluster make the right side shorter.
4. The ten minutes for the decision count as well. Say before who may decide.

**Animation: an availability domain fails**

Watch the last line: what do the users see?

![Animation: An availability domain fails](images/failover.gif)

<details>
<summary>The steps as text</summary>

1. Six copies of the shop are spread over three availability domains.
2. AD 1 loses power. Two of six copies are gone.
3. The health check fails. The load balancer sends nothing to node 1 any more.
4. The other four copies carry the whole load. They were planned for this.
5. After some minutes Kubernetes creates the missing pods on the healthy nodes.

</details>

| Part | How to protect it |
|---|---|
| Cluster and network | Terraform, tested in the second region |
| Kubernetes objects | Git, plus [Velero](https://velero.io/) for objects not in Git |
| Images | OCIR in both regions. Push twice, or replicate in the pipeline |
| Block volumes | Cross-region backup copy or replication |
| Databases | Data Guard, MySQL replication or HeatWave channels |
| Secrets | Vault secret replication to the second region |
| Traffic | OCI DNS traffic management with health checks |
| Orchestration | OCI Full Stack Disaster Recovery supports OKE |

> A disaster recovery plan that has never been tested is a guess. Run a failover at least twice a year, and record the real RTO.

### Lab 16A: A disaster recovery drill (paid)

> **Time:** about 2 h 30 min, and 50 min of it is waiting
>
> **What we do:** You practise the loss of a whole region.
>
> **Why:** A plan that nobody has tested is only a hope.
>
> **How:** Copy the data, build the platform in the second region, restore, measure the time.
>
> **You are done when:** The application answers from the second region, and you know your real RTO and RPO.

You will rebuild the platform in a second region and bring data back. Use a region that your tenancy is subscribed to.

**1. Copy a volume backup to the second region:**

```bash
source ~/oke-course/env.sh
export DR_REGION=<second-region>        # for example ap-hyderabad-1
VOL=$(kubectl -n storage get pvc data -o jsonpath='{.spec.volumeName}' | xargs -I{} kubectl get pv {} -o jsonpath='{.spec.csi.volumeHandle}')
BK=$(oci bv backup create --volume-id "$VOL" --display-name dr-data --type FULL --wait-for-state AVAILABLE --query data.id --raw-output)
DR_BK=$(oci bv backup copy --volume-backup-id "$BK" --destination-region "$DR_REGION" --query data.id --raw-output)
oci bv backup get --volume-backup-id "$DR_BK" --region "$DR_REGION" --query 'data."lifecycle-state"'
```

**What each line does**

- `source ~/oke-course/env.sh`, `export DR_REGION=...`: your settings, and the name of the second region.
- `VOL=$(kubectl ... get pvc data ... | xargs ... kubectl get pv ...)`: two steps: from the claim to the volume, and from the volume to the OCID of the disk.
- `BK=$(oci bv backup create ... --type FULL ...)`: makes a backup and waits for it.
- `DR_BK=$(oci bv backup copy ... --destination-region ...)`: copies it to the other region.
- `oci bv backup get ... --region "$DR_REGION"`: asks the *second* region if the copy has arrived. Wait for `AVAILABLE`.

The data claim comes from Lab 9A. Create it again if you deleted it.

**2. Build the second region from the same Terraform code** ([Module 15](15-terraform-cicd-gitops.md)), with its own state:

```bash
cd ~/oke-course/tf
terraform workspace new dr
TF_VAR_region="$DR_REGION" terraform apply
```

**What each line does**

- `cd ~/oke-course/tf`: the same code as in Module 15.
- `terraform workspace new dr`: a second memory for the same code. Without it, Terraform would *move* your first platform.
- `TF_VAR_region="$DR_REGION" terraform apply`: the variable before the command is valid only for this one command.

**3. Restore.** Create a volume from the copied backup, and describe it with the static PV from [Lab 9A](09-storage.md):

```bash
AD2=$(oci iam availability-domain list -c "$TENANCY_ID" --region "$DR_REGION" --query 'data[0].name' --raw-output)
oci bv volume create -c "$COMPARTMENT_ID" --region "$DR_REGION" --availability-domain "$AD2" \
  --volume-backup-id "$DR_BK" --display-name dr-restored --wait-for-state AVAILABLE --query data.id --raw-output
```

**What each line does**

- `AD2=$(oci iam availability-domain list ... --region "$DR_REGION" ...)`: the names of the domains are different in each region.
- `oci bv volume create ... --volume-backup-id "$DR_BK" ...`: makes a new disk with the content of the backup, and prints its OCID.

**4. Deploy the application** in the new cluster from Git or your manifests, and test it with its load balancer address.

**5. Measure and write down:** time from "region lost" to a working site (your real RTO), age of the newest data (your real RPO), and every manual step. Each manual step is work for your next improvement.

**6. Clean up both regions:** `terraform destroy` in the workspace `dr`, then delete the restored volume and both backups.

## 16.5 IP address planning

*Time: about 5 min*

VCN-native networking uses many addresses. Work it out before you build.

**Example:** 60 nodes, 31 pods per node.

- Pods: 60 × 31 = 1,860 addresses. Add 50% for growth and upgrade surge = 2,790. A /20 has 4,096.
- Workers: 60 plus surge and growth. A /25 has 128, which is enough. A /24 is comfortable.
- Do not overlap the services CIDR, peered VCNs or on-premises ranges.

A subnet loses three addresses to OCI. If addresses are scarce, use flannel, or a separate CIDR block added to the VCN for pods.

## 16.6 One cluster or many?

*Time: about 5 min*

| Choose one shared cluster | Choose several clusters |
|---|---|
| Teams trust each other | Strong isolation or compliance is required |
| Small platform team | Different regions or upgrade schedules |
| Cost matters most | A failure must not affect everything |

Always separate production from non-production. For tenants inside one cluster combine namespaces, RBAC, quotas, NetworkPolicy, Pod Security, and dedicated tainted pools for the most sensitive ones. A namespace alone is **not** a strong security boundary.

**Picture: one cluster or several?**

```mermaid
flowchart TD
  A["New team or application"] --> B{"Production and test<br/>together?"}
  B -->|yes| C["Separate clusters"]
  B -->|no| D{"Other compliance rules, or<br/>people who do not trust<br/>each other?"}
  D -->|yes| C
  D -->|no| E{"Other region, or other<br/>times for upgrades?"}
  E -->|yes| C
  E -->|no| F["Same cluster,<br/>own namespace"]
```

**How to read it**

1. The default is at the bottom: share the cluster, separate by namespace.
2. Each "yes" is a strong reason for a wall that a namespace cannot give.
3. Each cluster more means one upgrade, one monitoring and one bill more. So a feeling is not a reason.

## 16.7 Large scale

*Time: about 5 min*

- Enhanced clusters support up to 5,000 nodes with flannel, and up to 20,000 with Oracle's approval. VCN-native clusters support 2,000, and more on request.
- Add or remove about 10% of nodes or pods at a time.
- Tune CoreDNS, use NodeLocal DNSCache, and use API Priority and Fairness to protect the API server from noisy clients.
- Prefer several medium clusters if you do not need one huge one. A failure then affects fewer users.

## 16.8 AI and GPU platforms

*Time: about 5 min*

Decide between single-node inference (GPU node pool) and multi-node training (RDMA cluster network with self-managed nodes). Plan for node health checks, topology-aware scheduling, job queues such as [Kueue](https://kueue.sigs.k8s.io/), fast shared storage (Lustre), and image pre-loading. GPU capacity usually decides the region, so secure it before you design the rest.

## 16.9 Cost design

*Time: about 5 min*

| Lever | Typical effect |
|---|---|
| Correct pod requests | The largest saving in most clusters. Use VPA recommendations |
| Arm (A1) nodes | Lower price per core for compatible workloads |
| Autoscaling, and scale to zero at night in dev | Pay only for use |
| Preemptible nodes | Large discount for interruptible work |
| One ingress for many applications | Fewer load balancers |
| Log retention, unattached volumes | Remove silent costs |
| Tags, budgets and [OpenCost](https://www.opencost.io/) | Show each team its cost |

**Virtual or managed nodes?** Virtual nodes win when average use is low or bursty. Managed nodes win when nodes are well filled all day. Compare both with your own numbers in the [cost estimator](https://www.oracle.com/cloud/costestimator.html).

## 16.10 Multi-region, hybrid and multicloud

*Time: about 5 min*

- **DRG** and remote peering connect regions. **FastConnect** or VPN connects data centres.
- **Oracle Interconnect** gives private links to Azure and Google Cloud in selected regions.
- Clusters stay independent. Manage them together with GitOps. Avoid one cluster stretched over regions.
- Global traffic: DNS steering, or a CDN and WAF in front.

## 16.11 Landing zone

*Time: about 5 min*

Before the first cluster, agree on: compartments (network, security, platform, applications, per environment), IAM groups from your identity provider, hub-and-spoke network, tags for cost, budgets and quotas, Cloud Guard, central logs, and Vault. Oracle publishes [landing zone Terraform](https://github.com/oci-landing-zones) you can start from.

## 16.12 Architecture decision record

*Time: about 5 min*

Write one page for each important decision:

```text
Title:         Use VCN-native pod networking
Status:        Accepted, 2026-12-26, owner: platform team
Context:       Auditors need network rules per application. On-premises must call pods directly.
Options:       A) VCN-native  B) Flannel with Calico  C) Virtual nodes only
Decision:      A
Consequences:  + NSGs and flow logs per pod. - Needs a /19. Fewer pods on small shapes.
Review when:   Free pod addresses fall below 30%.
```

## 16.13 Design exercises

*Time: about 1 h 30 min*

Try each one before opening the answer. There is more than one good solution.

**Exercise 1: Online shop.** 200 requests per second normally and 4,000 in sales. RTO 1 hour, RPO 5 minutes. Region with one AD. A team of three.

<details>
<summary>One possible answer</summary>

Enhanced cluster, managed nodes over three fault domains, HPA and Cluster Autoscaler. Scale up on a schedule before a sale, with a capacity reservation for that period. MySQL HeatWave with high availability and a cross-region replica. Warm standby cluster in a second region with minimal nodes, created by the same Terraform and synced by GitOps. DNS failover. WAF in front. Three people cannot operate a database in pods or a service mesh, so avoid both.

</details>

**Exercise 2: Bank API.** Private only, strict audit, own encryption keys, signed images only, on-premises callers.

<details>
<summary>One possible answer</summary>

Private endpoint, access through FastConnect and Bastion. VCN-native with NSGs and ZPR, internal load balancers. Customer key for etcd chosen at creation, and for volumes. Image verification policy with break-glass alarm. Workload identity, Vault with the CSI driver, default-deny network policies with Calico, restricted Pod Security. API server logs and audit sent to the SIEM. A separate compartment and cluster for each environment.

</details>

**Exercise 3: Nightly batch.** 5,000 short jobs, can be repeated, no deadline before 06:00, lowest cost.

<details>
<summary>One possible answer</summary>

A small on-demand pool for system pods, and a preemptible pool that scales from zero with Cluster Autoscaler or Karpenter. Jobs must be idempotent and save progress in Object Storage. Use a queue to limit parallel work. Compare with virtual nodes, which need no node scaling, but remember `ttlSecondsAfterFinished`.

</details>

**Exercise 4: Start-up.** Two developers, one web application and one database, very small budget.

<details>
<summary>One possible answer</summary>

First ask whether OCI Container Instances with a managed database is enough. If they need Kubernetes, use a basic cluster with two Arm nodes, one load balancer, a managed database and GitHub Actions. No service mesh, no multi-region. Write down when to upgrade to enhanced.

</details>

## 16.14 Design review checklist

*Time: about 5 min*

- [ ] RTO and RPO agreed in writing, and tested
- [ ] No single point of failure, or the risk is accepted by name
- [ ] IP plan covers three years and upgrade surge
- [ ] Service limits checked and raised before launch
- [ ] Upgrade plan with owner and dates
- [ ] Security checklist from [Module 14](14-security-images-encryption.md) completed
- [ ] Monitoring, alerts and runbooks exist, with someone on call
- [ ] Monthly cost estimate, budget and tags
- [ ] Backup restored successfully in the last quarter

## Key points to remember

*Time: about 5 min*

- Needs first, services second.
- Remove single points of failure, starting with the most probable.
- RTO and RPO decide the disaster recovery design, and the budget decides RTO and RPO.
- A recovery plan that was never tested is only a hope.
- The simplest design that meets the needs is the best one.
- Write down why. In two years nobody remembers.

## References

- [OCI Architecture Center](https://docs.oracle.com/solutions/)
- [OKE best practices](https://docs.oracle.com/en-us/iaas/Content/ContEng/Tasks/contengbestpractices_topic-Cluster-Management-best-practices.htm)
- [Large cluster best practices](https://docs.oracle.com/en-us/iaas/Content/ContEng/Tasks/contengbestpractices_topic-Large-Scale-Clusters-best-practices.htm)
- [Full Stack Disaster Recovery with OKE](https://docs.oracle.com/en-us/iaas/Content/ContEng/Tasks/contengfullstackdisasterrecovery.htm)
- [Karpenter or Cluster Autoscaler: Module 10](10-administration-and-scaling.md)
