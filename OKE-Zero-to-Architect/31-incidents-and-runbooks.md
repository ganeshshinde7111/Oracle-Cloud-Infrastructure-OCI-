# Module 31: Incident Stories and Runbooks

**Level:** Intermediate to architect · **Cost:** Free to read

Previous: [Module 30: OKE compared with other clouds](30-oke-vs-eks-aks-gke.md) · [Course home](README.md) · Next: [Module 32: Advanced practice](32-advanced-practice.md)

The stories are **invented teaching examples** built from typical causes. They do not describe a real company. Do not tell them in an interview as your own experience. Rebuild the fault in a lab, and tell that.

## Learning objectives

After this module you can:

- Follow an incident from the first alarm to the prevention
- Recognise typical chains of causes
- Use and write runbooks

## Time plan

**Total time.** First round: **1 h 40 min** in 2 sessions

| Part | Time | Round | Session |
|---|---|---|---|
| 31.1 Roles in an incident | 5 min | First | 1 |
| 31.2 Eight stories | 15 min | First | 1 |
| 31.3 Runbooks | 10 min | First | 1 |
| 31.4 The postmortem | 5 min | First | 1 |
| Practise it | 1 h | First | 2 |
| Key points to remember | 5 min | First | 2 |

The times are estimates for a first try. [How to use them](README.md#how-much-time-you-need).

## 31.1 Roles in an incident

*Time: about 5 min*

| Role | Task |
|---|---|
| **Incident lead** | Decides, distributes work. Does not type commands |
| **Technician** | Examines and changes |
| **Communication** | Informs users and managers at fixed times |
| **Writer** | Notes times, actions and results |

In a small team one person has several roles. But one person must lead.

**First stop the harm, then find the cause.** Rollback, more copies, moving traffic, or turning a function off are all permitted before you understand everything.

**Picture: the course of an incident**

```mermaid
flowchart LR
  A["Alarm"] --> B["One person<br/>leads"] --> C["Stop the harm"] --> D["Find the cause"] --> E["Repair"] --> F["Postmortem"] --> G["Better<br/>protection"]
  B -.->|"every 30 minutes"| U["Inform users<br/>and managers"]
```

**How to read it**

1. The first step after the alarm is not technical: somebody takes the lead.
2. *Stop the harm* is before *find the cause*. Users do not care why it is broken.
3. The dotted line runs beside it the whole time. Silence makes people nervous, and they disturb the technicians.
4. Without the last two boxes, you will meet the same incident again.

## 31.2 Eight stories

*Time: about 15 min*

Read the symptoms, stop, and write down your suspicion. Then read on.

### Story 1: The friendly liveness probe

**Symptoms.** The database becomes slow for two minutes. After that the whole shop is down for 25 minutes.

<details>
<summary>What happened?</summary>

The liveness probe called `/health`, which asked the database. When the database was slow, the probe failed in *all* pods, and Kubernetes restarted all of them. The new pods opened hundreds of connections at the same time, so the database stayed overloaded.

**Picture: how story 1 became large**

```mermaid
flowchart LR
  A["Database slow<br/>for 2 minutes"] --> B["Liveness fails<br/>in all pods"] --> C["All pods<br/>restart"] --> D["Hundreds of new<br/>connections"] --> E["Database even<br/>slower"] --> B
```

**How to read it**

1. The first box is a small fault that would have ended by itself.
2. The arrow back at the end makes a circle: each round makes the database slower.
3. Cut the circle at one place, and it stops. Here it was the liveness probe.
4. Look for such circles in every incident that grows by itself.

**Repair.** Remove the liveness probe, start pods slowly.
**Prevention.** Liveness checks only the process itself. Connection pool with a limit. Restart with growing waiting times.
**Lesson.** A protection can make a failure bigger.

</details>

### Story 2: The full subnet

**Symptoms.** Marketing starts a campaign. The HPA wants 60 pods, but 20 stay in `ContainerCreating`. Enough CPU is free.

<details>
<summary>What happened?</summary>

The pod subnet was a `/24`. With VCN-native networking each node reserves addresses in blocks. There were no free ones.

**Repair.** Remove test pools that used addresses in the same subnet.
**Prevention.** Add a CIDR block, plan with growth and upgrade reserve, alarm on used addresses.
**Lesson.** Load tests must go up to the maximum of the autoscaler.

</details>

### Story 3: The upgrade that could not end

**Symptoms.** Node cycling runs since the evening. In the morning, two of 30 nodes are done.

<details>
<summary>What happened?</summary>

A team had a PDB with `minAvailable: 1` and only one replica. The eviction was never permitted.

**Repair.** Ask the team, two replicas for this time, continue.
**Prevention.** Check PDBs before each upgrade: list all with zero allowed disruptions. A policy that refuses such combinations.
**Lesson.** Check *all* PDBs, not only your own.

```bash
kubectl get pdb -A -o json | jq -r '.items[] | select(.status.disruptionsAllowed==0) | "\(.metadata.namespace)/\(.metadata.name)"'
```

**What each line does**

- `kubectl get pdb -A -o json | jq -r '.items[] | select(.status.disruptionsAllowed==0) ...'`: lists every budget that allows no disruption at this moment. Each of them would stop a drain.

</details>

### Story 4: The secret webhook

**Symptoms.** After a node failure, no new pods start in the whole cluster, not even system pods. Message: `failed calling webhook`.

<details>
<summary>What happened?</summary>

A policy tool checked each new pod, with `failurePolicy: Fail`, and had one replica. Its node failed. Its own new pod had to be checked by itself, so it could not start.

**Repair.** Export the webhook configuration as a backup, delete it, let the pods start, and apply it again.
**Prevention.** Three replicas on different nodes, `kube-system` and the tool's own namespace excluded, alarm on webhook errors.
**Lesson.** Whoever checks everybody must never depend on himself.

</details>

### Story 5: The cheap nodes

**Symptoms.** On Friday afternoon the API answers with 503 for ten minutes. Then everything is normal again.

<details>
<summary>What happened?</summary>

To save money, all replicas ran on preemptible nodes. OCI took back several of them at the same time.

**Repair.** It repaired itself when the new nodes came.
**Prevention.** At least the minimum number of replicas on on-demand nodes, spread rules, preemptible only for the part above.
**Lesson.** Cheap capacity is fine for the peak, not for the base.

</details>

### Story 6: The forgotten certificate

**Symptoms.** Monday, 09:00: the mobile app reports connection errors. The website works.

<details>
<summary>What happened?</summary>

The certificate of the API had been renewed, but without the intermediate certificate. Browsers often find or remember it, the app did not.

**Repair.** Install the complete chain, check with `openssl s_client -connect host:443 -servername host -showcerts`.
**Prevention.** Automatic renewal, and a test from outside with a strict client.
**Lesson.** "Works in my browser" is not a test.

</details>

### Story 7: The deleted environment

**Symptoms.** A colleague cleans up the test environment. Minutes later production has no load balancer.

<details>
<summary>What happened?</summary>

The kubeconfig context still pointed to production. `kubectl delete svc --all -n web` removed the Service, and the controller removed the load balancer. The new one had **another** public address.

**Repair.** Apply the Services from Git, change DNS, wait for the TTL.
**Prevention.** No write access for people in production, clearly visible context in the prompt, a reserved public address, low TTL.
**Lesson.** Do not trust attention. Remove the possibility.

</details>

### Story 8: The slow DNS

**Symptoms.** Every request to a partner takes five seconds more, but only sometimes.

<details>
<summary>What happened?</summary>

Five seconds is a typical DNS timeout. CoreDNS had two copies with a small CPU limit and was throttled. In addition, with `ndots:5` each external name caused several useless queries.

**Repair.** More copies and CPU.
**Prevention.** NodeLocal DNSCache, full names with a dot at the end, alarm on CoreDNS latency.
**Lesson.** Round numbers such as 5 or 30 seconds are timeouts. Search which one.

</details>

## 31.3 Runbooks

*Time: about 10 min*

A runbook is for the tired colleague at night. Short, exact, with commands. Copy these and adapt them.

### Runbook A: Node is `NotReady`

**Effect:** pods on it are moved after about five minutes. Volumes can take longer.

```bash
kubectl get nodes -o wide
kubectl describe node <node> | sed -n '/Conditions/,/Addresses/p'
kubectl get pods -A -o wide --field-selector spec.nodeName=<node>
```

**What each line does**

- `kubectl get nodes -o wide`: which nodes, which version, which address.
- `kubectl describe node <node> | sed -n '/Conditions/,/Addresses/p'`: only the part with the conditions: memory, disk, network, ready.
- `kubectl get pods -A -o wide --field-selector spec.nodeName=<node>`: which applications are affected.

1. One node or several? Several in one AD: think of the network or a regional problem, and look at the [OCI status page](https://ocistatus.oraclecloud.com/).
2. Is the instance running in the Console? Stopped or maintenance: go to 4.
3. If you have time to look: `journalctl -u kubelet`, disk, memory, Node Doctor.
4. Replace: `kubectl cordon`, `kubectl drain --ignore-daemonsets --delete-emptydir-data`, then delete the node through OKE, so that the pool creates a new one.
5. **Check:** the number of nodes is right, and no pod is Pending.

### Runbook B: Certificate ends or has ended

1. Which one? `openssl s_client -connect <host>:443 -servername <host> </dev/null | openssl x509 -noout -subject -dates`
2. With cert-manager: `kubectl get certificate,certificaterequest,order,challenge -A`, then read the events.
3. By hand: a new certificate **with the chain**, update the Secret with `kubectl create secret tls <name> --cert=... --key=... --dry-run=client -o yaml | kubectl apply -f -`.
4. **Check** from outside, also with `curl`.
5. For the credentials of the *cluster* itself, use the rotation in [Module 11](11-upgrades.md).

### Runbook C: Disk of a node or volume is full

| Case | Do this |
|---|---|
| Node, `DiskPressure` | Drain and replace. Then look for the cause: logs, images, `emptyDir` |
| Volume of a database | Make the PVC larger if the StorageClass permits it. Do **not** delete files of the database by hand |
| Many old images | Kubernetes cleans up itself. Check the size of the boot volume |

**Check:** use below 70%, and an alarm at 80%.

### Runbook D: Release goes wrong

1. Errors since the release? Compare the times.
2. GitOps: `git revert`, merge, sync. Otherwise `kubectl rollout undo deployment/<name> -n <namespace>`.
3. Was the database changed? Stop and ask the owner. An old version may not understand new tables.
4. **Check** error rate and latency for ten minutes.
5. Block the bad version, write down the cause.

### Runbook E: Upgrade of the nodes is stuck

1. Look at the work request: errors and log entries ([Module 17](17-troubleshooting.md)).
2. Drain blocked: list PDBs with zero allowed disruptions (command in story 3).
3. No new nodes: service limit, capacity (`Out of host capacity`), free addresses.
4. New nodes `NotReady`: cloud-init, network rules, image.
5. The pool may stay mixed for a while. Repair the reason, then continue.

### Runbook F: Suspicion of an attack

1. Inform security. Write down times. Do **not** delete anything yet.
2. Isolate: label the pod for a policy without any traffic, and cordon the node.
3. Save evidence: `kubectl get pod -o yaml`, logs, image digest, clone of the boot volume.
4. Change all secrets and tokens that the pod could read.
5. Look in Audit for unusual calls.
6. Replace node and pods from a clean image, close the entrance.

### Template

```text
Title:            <symptom, as the alarm says it>
Effect:           Who feels it? How bad?
First check:      One command that confirms it
Steps:            Numbered, with commands and expected results
Way back:         How do I undo a step?
Escalation:       Who, when, how
Last tested:      Date and name
```

## 31.4 The postmortem

*Time: about 5 min*

Use the template in [Module 17](17-troubleshooting.md). Ask "why?" several times:

> The shop was down. *Why?* All pods restarted. *Why?* The probe asked the database. *Why?* The template of the platform did it so. *Why did nobody notice?* There was no load test with a slow database.

The best measure is at the last "why": change the template, so that no team has the problem again.

**Good measures** are automatic (a policy, a test, an alarm). **Weak ones** are "be more careful" and "inform everybody".

## Practise it

*Time: about 1 h*

1. Choose a story. Build it in a test cluster. Repair it with a clock running.
2. Write a postmortem of one page.
3. Give your runbook to somebody who does not know the system. Each question is a gap in your text.

## Key points to remember

*Time: about 5 min*

- One leads, and everybody knows who.
- First stop the harm.
- Small causes become large through chains: probes, retries, webhooks.
- A runbook that nobody has tested is a guess.
- Remove the possibility of the mistake instead of asking for attention.

## References

- [Google SRE: managing incidents](https://sre.google/sre-book/managing-incidents/)
- [Google SRE: postmortem culture](https://sre.google/sre-book/postmortem-culture/)
- [Module 17: Troubleshooting](17-troubleshooting.md)
