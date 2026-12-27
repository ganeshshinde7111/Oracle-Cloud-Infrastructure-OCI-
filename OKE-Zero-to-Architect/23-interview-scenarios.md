# Module 23: Scenario Questions

**Level:** Intermediate to architect · **Cost:** Free

Previous: [Module 22: Question bank](22-interview-question-bank.md) · [Course home](README.md) · Next: [Module 24: System design interviews](24-system-design-interviews.md)

"What would you do if ...?" These questions show how you think. The interviewer often knows ten possible causes and wants to see if you go forward in an order.

## Learning objectives

After this module you can:

- Answer a troubleshooting question with a method instead of a guess
- Say aloud what you check, why, and what each result means
- Handle questions about pressure, risk and people

## Time plan

**Total time.** First round: **2 h 55 min** in 2 sessions

| Part | Time | Round | Session |
|---|---|---|---|
| The method: CLEAR | 5 min | First | 1 |
| Part 1: Pods and applications | 40 min | First | 1 |
| Part 2: OKE, network and storage | 40 min | First | 1 |
| Part 3: Upgrades and operations | 40 min | First | 2 |
| Part 4: Security | 20 min | First | 2 |
| Part 5: Judgement and people | 20 min | First | 2 |
| Practise it | 5 min | First | 2 |
| Key points to remember | 5 min | First | 2 |

The times are estimates for a first try. [How to use them](README.md#how-much-time-you-need).

## The method: CLEAR

*Time: about 5 min*

| Step | You say |
|---|---|
| **C**larify | "Who is affected? Since when? What changed?" |
| **L**imit the harm | "If customers are affected, I first go back to the last version or move traffic." |
| **E**xamine | "I go from the outside to the inside, and start with the test that removes most causes." |
| **A**ct | "I change one thing and check the result." |
| **R**eport and prevent | "I write down the cause and add a protection." |

**Say what each result would mean.** Not "I check the endpoints", but "I check the endpoints. If the list is empty, the problem is the selector or readiness. If not, I look at the port and network rules."

**Picture: the CLEAR method**

```mermaid
flowchart LR
  C["Clarify<br/>who, since when,<br/>what changed"] --> L["Limit the harm<br/>roll back,<br/>move traffic"] --> E["Examine<br/>one test<br/>at a time"] --> A["Act<br/>one change"] --> Q{"Solved?"}
  Q -->|no| E
  Q -->|yes| R["Report and<br/>prevent"]
```

**How to read it**

1. In an interview, go through the boxes aloud from left to right.
2. Most candidates begin at *Examine*. If you begin with a question, you already stand out.
3. The arrow back is normal. A failed attempt gives information. Say what you learned from it.

## Part 1: Pods and applications

*Time: about 40 min*

### 1. All new pods are `Pending` since this morning

*Clarify:* all applications or one? New nodes or a new release?

1. `kubectl describe pod` and read the scheduler event.
2. *Insufficient cpu or memory:* compare requests with free capacity. Did the autoscaler reach its maximum or a service limit?
3. *Untolerated taint* or *node affinity:* did somebody create a new pool or change labels?
4. *Unbound PersistentVolumeClaim:* look at the PVC events.
5. Pods are scheduled but stay in `ContainerCreating`: with VCN-native, check for free addresses in the pod subnet.

**Prevent:** alarm on pods Pending for more than five minutes, and on limits at 80%.

### 2. A pod is in `CrashLoopBackOff` after a release

1. If customers are affected: `kubectl rollout undo`, then look for the reason calmly.
2. `kubectl logs --previous` and the exit code. 1 = application error, 137 = killed, 127 = program not found.
3. Compare old and new: image, settings, Secret keys, database schema, probe.
4. If the liveness probe kills a slow starter, use a startup probe.

### 3. `ImagePullBackOff`, but only on some nodes

"Only on some nodes" is the hint. The name is therefore correct. Possible reasons: another architecture (Arm pool), another subnet without a route to the registry, a full disk, or old nodes that have the image in their cache. Compare the nodes with `kubectl get pods -o wide`.

### 4. The application works, but the Service gives no answer

1. `kubectl get endpointslices`. Empty: compare selector, labels and readiness.
2. Not empty: call the pod address directly from another pod. Works: `targetPort` or the Service is wrong. Does not work: the application listens only on `127.0.0.1`, or a network policy blocks.

### 5. During each deployment, a few requests fail

Check in this order: readiness probe, `maxUnavailable`, reaction to SIGTERM, `preStop` delay, connection draining at the load balancer, long connections. Prove it with constant load during a rollout.

### 6. A pod is `OOMKilled` every few hours

Leak or limit too low? Look at the memory curve. A straight line up means a leak. A peak with traffic means that the limit is too small. For the moment raise the limit, for the long term take a heap profile. Do not only raise the limit without a reason.

### 7. The HPA does not scale, although the CPU is at 90%

`kubectl describe hpa`. *Unknown* metric: no requests or no Metrics Server. At maximum: raise `maxReplicas`. New pods Pending: the *nodes* are the limit. Also ask: 90% of what, the node or the request?

### 8. One pod gets most of the traffic

Long connections (HTTP/2, gRPC) stay on one pod, because kube-proxy only balances new connections. Other reasons are session affinity, or `externalTrafficPolicy: Local` with an uneven distribution. Solution for gRPC: balancing on the client or a layer 7 proxy.

### 9. A namespace is stuck in `Terminating`

Look at the conditions of the namespace, then list the objects that remain. Usually a finalizer waits for a controller that was already removed. Install the controller again, and delete in the right order. Removing the finalizer by hand is the last step, and then check OCI for remaining load balancers and volumes.

### 10. A CronJob ran twice, and customers got two emails

A CronJob can, in rare cases, start twice or not at all. Set `concurrencyPolicy: Forbid`. More important: make the job idempotent, for example by storing which email was sent.

## Part 2: OKE, network and storage

*Time: about 40 min*

### 11. New nodes do not join the cluster

1. Work request errors, then the state of the node in the Console.
2. Security rules to 6443 and 12250, and the route to the service gateway.
3. If custom cloud-init is used: is the OKE script still called?
4. Is the image version permitted for the control plane version?
5. On the node: cloud-init log, `journalctl -u kubelet`, Node Doctor.

### 12. `kubectl get pods` works, `kubectl logs` times out

`get` needs only the API server. `logs` and `exec` go from the control plane to the kubelet on TCP 10250. The rule from the API endpoint subnet to the workers is missing.

### 13. The `LoadBalancer` Service stays in `<pending>`

`kubectl describe service`: the controller writes the reason. Often: load balancer limit reached, no default subnet and no annotation, wrong subnet OCID, too few addresses, or a missing policy for a network in another compartment.

### 14. The load balancer shows all backends as critical

Pods ready? Then the way from the load balancer subnet to the node ports and the health port 10256, in **both** rule sets. With pods as backends, check the pod subnet rules. With TLS to the backend: does the health check speak the right protocol?

### 15. DNS fails sometimes, only under load

CoreDNS has too few copies or too little CPU. The setting `ndots:5` creates several queries for each external name. Measures: more replicas, NodeLocal DNSCache, full names with a dot at the end. Also check rules for UDP **and** TCP 53.

### 16. Private nodes cannot reach an external payment provider

Route to the NAT gateway? Egress rule? DNS? Network policy? If all is fine: the provider may only accept known addresses. Then you give them the public address of the NAT gateway.

### 17. After a node failure, the database pod starts nowhere

It waits for its block volume. Reasons: the only free nodes are in another AD, or the volume is still attached to the lost node. Check `VolumeAttachment` and events. Do not force anything before you are sure that the old node really is down, or two writers can damage the data.

### 18. The disk of a node is full

`kubectl describe node` shows `DiskPressure`, and pods are evicted. Find the reason: logs, many images, `emptyDir`. At once: drain and replace the node. Later: larger boot volume, limits for ephemeral storage, log rotation.

### 19. Two teams need the same files. One suggests a block volume with RWX

Block volumes with a normal file system are for one node. RWX is possible only as raw block for software that coordinates itself, such as a cluster file system. For normal shared files use File Storage, or Object Storage if the application can use an API.

### 20. A colleague connected two VCNs, and nothing works

First compare the ranges: do they overlap? Then route tables on *both* sides, DRG attachments, security rules on *both* sides, and DNS between the VCNs.

## Part 3: Upgrades and operations

*Time: about 40 min*

### 21. The control plane upgrade is refused

OKE compares the new version with nodes **and** with the version set on each pool. An old or empty pool is enough to stop it. Also: only one minor version at a time.

### 22. A drain does not end

A PodDisruptionBudget does not permit the eviction. Typical: one replica with `minAvailable: 1`. Increase the replicas or talk to the owner of the application. Forcing means downtime, so this is a decision and not a trick.

### 23. The upgrade must happen, but one application uses a removed API

The control plane cannot go back, so do not start. Find the client by the deprecation metric and audit events. Change the manifests, or upgrade the Helm chart or operator. Test in a second cluster. If the date is fixed, escalate early.

### 24. After the upgrade, pods with the image `nginx` do not start

From Kubernetes 1.34, OKE nodes refuse short names. Use `docker.io/library/nginx`. As prevention, check all manifests before the upgrade and add a policy rule.

### 25. The certificate of the shop ended on Sunday

First: replace the certificate and check with `openssl s_client`. Then: why did nobody see it? Automatic renewal, alarm 30 days before the end, and an inventory of all certificates.

### 26. The cloud bill doubled

Cost Analysis by service, compartment and tag, and compare with the time of changes. Usual suspects: autoscaler maximum too high, forgotten GPU nodes, load balancers and volumes without owner, much log data, NAT traffic that should use the service gateway. Then quotas and alarms.

### 27. You receive 300 alarms every day

Nobody reads them any more, and that is a risk. Sort them: which led to an action last month? Delete or change the others to dashboards. Alarm on what users feel. Group related alarms.

### 28. A developer deleted a production namespace

1. Stop further changes, and inform.
2. Restore objects from Git, by GitOps or pipeline. Restore data from volumes with `Retain`, snapshots or backups.
3. Prevent: no write access for people in production, backups with tests, admission protection for important namespaces.

### 29. The metrics server and all webhooks fail after a firewall change

The API server must reach these pods or nodes. The new rule probably blocks the way from the API endpoint to the pod or worker subnet. Go back with the rule, then add the right ports. Lesson: write down the needed ports next to the rule.

### 30. The `kubectl` command hangs for everybody in the office

`get` for one colleague outside the office works? Then it is the network: the public address of the office changed and is not in the NSG any more. Long term: private endpoint with VPN or bastion.

## Part 4: Security

*Time: about 20 min*

### 31. A pod uses much CPU and calls unknown addresses

Suspect a crypto miner. Do **not** delete it at once: isolate it with a network policy, save evidence (logs, image digest, a copy of the disk), and inform the security team. Then find the entrance, change all secrets it could read, replace the node and close the hole.

### 32. A scan finds 200 vulnerabilities in the images

Not all are equal. Sort by severity, by whether a correction exists, whether the code is reachable from outside, and whether an attack is known. Update the base image first, because this often removes most of them. Then rules in the pipeline for *new* critical ones.

### 33. An auditor asks: who can read the secrets of the payment service?

List who may `get` or `list` secrets there, who may create **pods** in this namespace, all `cluster-admin` bindings, and everybody with `manage clusters` in OCI IAM. The last group is often forgotten.

### 34. A developer wants `cluster-admin` "only for today"

Ask what is needed, and give exactly this for this namespace. If it is really necessary: with a time limit, a written reason, a log and a second person. Say no to the way, and not to the person.

### 35. An auth token was found in a public repository

Delete it at once in the user's profile, then create a new one. Look in Audit for use from unknown addresses. Check the images that were pushed since then. Add secret scanning, and replace personal tokens with a technical user.

## Part 5: Judgement and people

*Time: about 20 min*

### 36. The release is today. Tests are red, but "it is surely only the test"

Find out for a limited time if it is the test. If it stays unclear, do not release, or only behind a switch or as a small canary. Name the risk and who decides. Do not silently skip the test.

### 37. The manager wants Kubernetes for an internal website with 20 users

Ask for the reason. Compare cost and effort with Container Instances or a VM. If a platform already exists, one more small application on it can be fine. A new cluster only for this is not.

### 38. The customer demands 100% availability

Explain that nobody can promise this. Show steps with their costs: 99.9%, 99.95%, 99.99%. Ask what an hour of downtime costs, and which function must really always work.

### 39. You take over a cluster without documentation

Read before you change: versions, nodes, namespaces, add-ons, Helm releases, public entrances, backups, administrators. Then the greatest risks: old version, missing backups, open endpoint. Bring the state into Git step by step.

### 40. Two seniors disagree: service mesh, yes or no?

Write down the needs. List how each option meets them, with effort and risk. Test the critical point for a limited time. Decide with an ADR and a date for review. A good answer shows that you moderate, and do not only have an opinion.

## Practise it

*Time: about 5 min*

1. Take a random number. Answer in three minutes, aloud, without reading.
2. Let a partner add a surprise: "The endpoints are fine." Continue from there.
3. For five scenarios, build the fault yourself in a test cluster. [Module 17](17-troubleshooting.md) has ten ready labs.

## Key points to remember

*Time: about 5 min*

- Clarify, limit the harm, examine, act, report.
- The words "only", "since" and "some" in the question are hints.
- Say what each result means for the next step.
- Go back first if customers are affected. Look for the cause later.
- A good answer ends with prevention.

## References

- [Module 17: Troubleshooting](17-troubleshooting.md)
- [Module 31: Incident stories and runbooks](31-incidents-and-runbooks.md)
- [Debug running pods](https://kubernetes.io/docs/tasks/debug/debug-application/debug-running-pod/)
