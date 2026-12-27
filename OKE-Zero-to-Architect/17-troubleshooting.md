# Module 17: Troubleshooting and Break/Fix Labs

**Level:** All levels · **Cost:** Most scenarios run on `kind` or any cluster · **MyLearn module covered:** Skills used across all modules

Previous: [Module 16: Architect design](16-architect-design.md) · [Course home](README.md) · Next: [Module 18: Capstone projects](18-capstone-projects.md)

> **Before you start.** You need: any cluster. A local *kind* cluster (Module 3) is enough, except for the scenarios marked *OKE*.
>
> Quick check: `kubectl get nodes`.

## Time plan

**Total time.** First round: **2 h 40 min** in 2 sessions

| Part | Time | Round | Session |
|---|---|---|---|
| Start from zero | 5 min | First | 1 |
| 17.1 A method that works | 5 min | First | 1 |
| 17.2 First commands | 10 min | First | 1 |
| 17.3 Pod problems | 5 min | First | 1 |
| 17.4 OKE problems | 10 min | First | 1 |
| 17.5 Break/fix labs | 2 h | First | 2 |
| 17.6 Post-incident template | 5 min | First | 2 |

The times are estimates for a first try. [How to use them](README.md#how-much-time-you-need).

## Start from zero

*Time: about 5 min*

**Before this module:** [Module 3](03-kubernetes-basics.md) at least. Later cases use the module with the same topic.

Troubleshooting is not magic, and not memory. It is asking small questions that divide the problem in half.

*Example:* the website does not open. Test the Service from inside the cluster. If it answers, all pods are fine, and the problem is outside: load balancer, firewall or DNS. If not, look at the pods. With **one** test you have removed half of all causes.

Three habits make you good:

- **Read the message.** Most errors say exactly what is wrong. Beginners often skip them.
- **Do not guess.** Change one thing, and test. If you change three things, you do not know what helped.
- **Write it down.** The same error will come again.

**Picture: cut the problem in half**

```mermaid
flowchart TD
  A["Website does not open"] --> B{"Service answers from<br/>a pod in the cluster?"}
  B -->|yes| C["Pods are fine.<br/>Look outside"] --> D{"Load balancer<br/>backends healthy?"}
  D -->|yes| E["DNS or certificate"]
  D -->|no| F["Rules for ports,<br/>health check"]
  B -->|no| G["Look inside"] --> H{"Endpoints<br/>exist?"}
  H -->|yes| I["Port or network policy"]
  H -->|no| J["Labels or readiness"]
```

**How to read it**

1. There are four possible areas, and only two questions are needed to find the right one.
2. Each question removes half of the picture.
3. Choose as the first test one that lies in the **middle** of the way, and not at an end.
4. After the test, say aloud what you now know for sure.

## 17.1 A method that works

*Time: about 5 min*

1. **Define** the problem. What fails, since when, for whom?
2. **What changed?** Release, upgrade, policy, certificate, network rule.
3. **Find the layer**, from the outside in: DNS → load balancer → Service → Pod → Node → Cluster → OCI.
4. **Read** events and logs before changing anything.
5. **Change one thing**, then test.
6. **Write down** the cause and the prevention.

```mermaid
flowchart TD
  A["Application does not answer"] --> B{"Pod Running and Ready?"}
  B -->|Pending| C["describe pod: resources, taints, PVC, node selector"]
  B -->|ImagePullBackOff| D["Name, tag, secret, architecture, egress"]
  B -->|CrashLoopBackOff| E["logs --previous, config, memory, probes"]
  B -->|Yes| F{"Service has endpoints?"}
  F -->|No| G["Selector, labels, readiness"]
  F -->|Yes| H{"Works from inside the cluster?"}
  H -->|No| I["targetPort, NetworkPolicy, app listens on 0.0.0.0"]
  H -->|Yes| J["Load balancer health, NSGs, DNS, TLS"]
```

## 17.2 First commands

*Time: about 10 min*

```bash
kubectl get pods -A -o wide | grep -v Running
kubectl get events -A --sort-by=.lastTimestamp | tail -30
kubectl describe pod <pod>; kubectl logs <pod> --previous
kubectl get endpointslices -l kubernetes.io/service-name=<service>
kubectl run net --rm -it --restart=Never --image=docker.io/nicolaka/netshoot -- bash
kubectl debug <pod> -it --image=docker.io/library/busybox:1.37 --target=<container>
```

**What each line does**

- `kubectl get pods -A -o wide | grep -v Running`: everything that is not `Running`. `-v` turns the filter around. `Completed` is fine.
- `kubectl get events -A --sort-by=.lastTimestamp | tail -30`: the newest messages. Often the reason is written there.
- `kubectl describe pod <pod>; kubectl logs <pod> --previous`: the events of one pod, and what it said before it crashed.
- `kubectl get endpointslices -l kubernetes.io/service-name=<service>`: does the Service know any pods?
- `kubectl run net --rm -it ... nicolaka/netshoot -- bash`: a pod full of network tools. Test from inside the cluster.
- `kubectl debug <pod> -it --image=... --target=<container>`: adds a helper container to a running pod. Useful if its image has no shell.

## 17.3 Pod problems

*Time: about 5 min*

| State | Usual causes |
|---|---|
| `Pending` | Not enough CPU or memory requests free, taints, node selector, PVC, **no pod IPs left** or pods-per-node limit |
| `ContainerCreating` for a long time | Volume attach, CNI, missing Secret or ConfigMap |
| `ImagePullBackOff` | Wrong name, no pull secret, no egress |
| `ImageInspectError` | Short image name on Kubernetes 1.34 or later |
| `CrashLoopBackOff` | Application error, bad configuration, liveness probe too strict |
| `OOMKilled` (exit 137) | Memory limit too low, or a leak |
| `exec format error` | Wrong CPU architecture |
| Exit 1 or another small number | The program itself ended with an error. Read `kubectl logs --previous` |
| `CreateContainerConfigError` | Missing key in a Secret or ConfigMap, or `runAsNonRoot` with a root image |
| `Evicted` | Node ran out of memory or disk |

**A trap that is hard to find:** for each Service in the namespace, Kubernetes gives every new pod variables such as `WEB_PORT=tcp://10.96.1.135:80`. If your program is called `web` and reads its own setting `WEB_PORT`, it gets this text in place of a number and crashes. The log then shows something like `invalid literal for int()`. Repair it with `enableServiceLinks: false` in the pod `spec`, or give the Service another name.

## 17.4 OKE problems

*Time: about 10 min*

| Symptom | Check |
|---|---|
| Nodes do not join | Ports 6443 and 12250, service gateway or NAT route, cloud-init runs the OKE script, image version matches |
| Node is `NotReady` | `journalctl -u kubelet`, CNI pods, disk space, Node Doctor |
| `LoadBalancer` stays pending | Service events, `cloud-controller-manager` log, load balancer limit, subnet size, policies |
| Load balancer: all backends critical | NodePort range and 10256 from the load balancer subnet, readiness |
| Cannot run `kubectl` | Endpoint type, security rule for your IP, expired CLI session, clock |
| `kubectl logs` and `exec` time out, but `get` works | TCP 10250 from the API endpoint to workers |
| Webhook timeouts on every create | A failing webhook pod, or the API cannot reach the pod subnet |
| Volume will not attach | Availability domain, attachment limit of the shape, in-transit encryption with iSCSI |
| `Out of host capacity` | Other AD, fault domain or shape. Capacity reservation |
| DNS fails sometimes | CoreDNS replicas and CPU, UDP 53 rules, NodeLocal DNSCache |
| `NotAuthorizedOrNotFound` | IAM policy, compartment or region. OCI does not say which |

```bash
source ~/oke-course/env.sh
oci ce work-request list -c "$COMPARTMENT_ID" --cluster-id "$CLUSTER_ID" --query 'data[?status==`FAILED`].{op:"operation-type",id:id}' --output table
oci ce work-request-error list -c "$COMPARTMENT_ID" --work-request-id <id>
oci ce work-request-log-entry list -c "$COMPARTMENT_ID" --work-request-id <id>
oci limits value list -c "$TENANCY_ID" --service-name container-engine --all --output table
```

**What each line does**

- `source ~/oke-course/env.sh`: loads your settings.
- `` oci ce work-request list ... --query 'data[?status==`FAILED`]...' ``: only actions that failed.
- `oci ce work-request-error list ...`: the short reason.
- `oci ce work-request-log-entry list ...`: the whole story, step by step.
- `oci limits value list ...`: is a limit of your account the reason?

**Network Path Analyzer** (Networking > Network Command Center) checks routes and rules between two points without sending traffic. **VCN flow logs** show accepted and rejected packets.

## 17.5 Break/fix labs

*Time: about 2 h*

> **What we do:** You create broken programs on purpose and repair them, one after the other.
>
> **Why:** In an outage you need a habit, and not luck. You can train this habit only on real faults.
>
> **How:** For each scenario: save the file, run `kubectl apply -f <file>`, wait half a minute, look with the commands from 17.2, and say the cause aloud. Only then open the answer.
>
> **You are done when:** You found the cause of at least seven of the ten without help.

Each scenario is broken on purpose. Apply it, find the cause with commands, fix it, and only then open the answer.

```bash
kubectl create namespace broken && kubectl config set-context --current --namespace=broken
```

**What each line does**

- `kubectl create namespace broken`: a place for broken things.
- `kubectl config set-context --current --namespace=broken`: makes it the default. Do not forget to change it back at the end.

### Scenario 1

```yaml
# s1.yaml
apiVersion: apps/v1
kind: Deployment
metadata: {name: s1}
spec:
  replicas: 2
  selector: {matchLabels: {app: s1}}
  template:
    metadata: {labels: {app: s1}}
    spec:
      containers:
        - {name: web, image: "docker.io/library/nginx:1.99-none"}
```

<details><summary>Answer</summary>

**Find it:** `kubectl get pods` shows `ErrImagePull` and then `ImagePullBackOff`. The events in `kubectl describe pod -l app=s1` name the image that was not found.

**Why:** the tag `1.99-none` does not exist. *BackOff* means that Kubernetes waits longer and longer between its tries.

**Fix:** `kubectl set image deploy/s1 web=docker.io/library/nginx:alpine`

**Lesson:** read the name of the image letter by letter. If the name is right, the login is the next suspect (Lab 8B).

</details>

### Scenario 2

```yaml
# s2.yaml
apiVersion: v1
kind: Service
metadata: {name: s2}
spec:
  selector: {app: s2-web}
  ports: [{port: 80, targetPort: 8080}]
---
apiVersion: apps/v1
kind: Deployment
metadata: {name: s2}
spec:
  selector: {matchLabels: {app: s2}}
  template:
    metadata: {labels: {app: s2}}
    spec:
      containers:
        - {name: web, image: "docker.io/library/nginx:alpine", ports: [{containerPort: 80}]}
```

<details><summary>Answer</summary>

There are **two** faults, and the first one hides the second.

**Find the first:** the pod is `Running`, but `kubectl get endpointslices -l kubernetes.io/service-name=s2` shows no address. The Service looks for the label `app: s2-web`, and the pod has `app: s2`.

**Fix:** `kubectl patch svc s2 -p '{"spec":{"selector":{"app":"s2"}}}'`

**Find the second:** now there is an address, but the connection is still refused. The Service sends to port 8080, and nginx listens on 80.

**Fix:** `kubectl patch svc s2 --type=json -p '[{"op":"replace","path":"/spec/ports/0/targetPort","value":80}]'`

**Lesson:** when a Service does not answer, check in this order: pod ready, endpoints, port.

</details>

### Scenario 3

```yaml
# s3.yaml
apiVersion: v1
kind: Pod
metadata: {name: s3}
spec:
  containers:
    - name: app
      image: docker.io/library/python:3.13-alpine
      command: ["python", "-c", "x = bytearray(200*1024*1024); import time; time.sleep(3600)"]
      resources: {limits: {memory: 64Mi}}
```

<details><summary>Answer</summary>

**Find it:** `kubectl describe pod s3` shows `Last State: Terminated`, `Reason: OOMKilled`, `Exit Code: 137`. `kubectl get pods` alone shows only `CrashLoopBackOff`.

**Why:** the program wants 200 MiB, but may use only 64 MiB. The Linux kernel ends it.

**Fix:** write a limit above 200 MiB, for example `300Mi`, into the file. Then `kubectl delete pod s3` and apply again, because you cannot simply change the memory of this running pod with `kubectl apply`.

**Lesson:** `CrashLoopBackOff` is not a reason, only a state. The reason is under `Last State`.

</details>

### Scenario 4

```yaml
# s4.yaml
apiVersion: v1
kind: Pod
metadata: {name: s4}
spec:
  nodeSelector: {disk: nvme}
  containers:
    - name: app
      image: docker.io/library/nginx:alpine
      resources: {requests: {cpu: "64"}}
```

<details><summary>Answer</summary>

There are **two** faults again.

**Find the first:** the pod is `Pending`. The events in `kubectl describe pod s4` say `didn't match Pod's node affinity/selector`: no node has the label `disk=nvme`.

**Fix:** remove `nodeSelector` from the file, `kubectl delete pod s4`, and apply again.

**Find the second:** still `Pending`, but the message is a new one: `Insufficient cpu`. No node has 64 free CPUs. You did not see this before, because each node is reported only with the first reason that excludes it.

**Fix:** lower the request, for example to `100m`, and create the pod again.

**Lesson:** after each repair, read the events again. Do not trust the old message.

</details>

### Scenario 5

```yaml
# s5.yaml
apiVersion: apps/v1
kind: Deployment
metadata: {name: s5}
spec:
  selector: {matchLabels: {app: s5}}
  template:
    metadata: {labels: {app: s5}}
    spec:
      containers:
        - name: web
          image: docker.io/library/nginx:alpine
          livenessProbe:
            httpGet: {path: /healthy, port: 80}
            periodSeconds: 3
            failureThreshold: 2
```

<details><summary>Answer</summary>

**Find it:** the pod restarts again and again. `kubectl describe pod -l app=s5` shows `Liveness probe failed: HTTP probe failed with statuscode: 404`, and then `will be restarted`.

**Why:** the application is healthy. The probe asks for the page `/healthy`, which does not exist. After two failures, Kubernetes "helps" and restarts a good program.

**Fix:** change the path to `/` in the file and apply it.

**Lesson:** a wrong liveness probe *causes* outages. Use it only for faults that a restart really repairs.

</details>

### Scenario 6

```yaml
# s6.yaml
apiVersion: v1
kind: Pod
metadata: {name: s6}
spec:
  securityContext: {runAsNonRoot: true}
  containers:
    - name: app
      image: docker.io/library/nginx:alpine
      envFrom: [{configMapRef: {name: s6-config}}]
```

<details><summary>Answer</summary>

There are **two** faults, and you see one after the other.

**Find the first:** the status is `CreateContainerConfigError`, and the events say `configmap "s6-config" not found`.

**Fix:** `kubectl create configmap s6-config --from-literal=A=1`

**Find the second:** the status stays the same, but the message is now `container has runAsNonRoot and image will run as root`.

**Fix:** use the image `docker.io/nginxinc/nginx-unprivileged:alpine`. Then delete the pod and apply again.

**Lesson:** the kubelet knows the image and the node, but it could not start the container. So there is no log to read, only events.

</details>

### Scenario 7 (OKE)

In the Console, remove the worker ingress rule for `30000-32767` from the load balancer subnet, then open your Lab 8D service.

<details><summary>Answer</summary>

The backends become critical and clients get 502 or a timeout. The controller may repair the rule later, because it manages security lists by default. Restore the rule. With `security-rule-management-mode: "None"` nothing repairs it, and it is your responsibility.

</details>

### Scenario 8 (OKE)

Remove the API endpoint's egress rule for TCP 10250 to the workers. Try `kubectl get pods`, then `kubectl logs`.

<details><summary>Answer</summary>

`get` works because it only talks to the API server. `logs` and `exec` time out because the API server cannot reach the kubelet. Restore the rule.

</details>

### Scenario 9

```yaml
# s9.yaml
apiVersion: policy/v1
kind: PodDisruptionBudget
metadata: {name: s9}
spec:
  minAvailable: 1
  selector: {matchLabels: {app: s9}}
---
apiVersion: apps/v1
kind: Deployment
metadata: {name: s9}
spec:
  replicas: 1
  selector: {matchLabels: {app: s9}}
  template:
    metadata: {labels: {app: s9}}
    spec:
      containers:
        - {name: web, image: "docker.io/library/nginx:alpine"}
```

Now drain the node that runs it.

<details><summary>Answer</summary>

**Find it:** find the node with `kubectl get pod -l app=s9 -o wide`, and drain it with `kubectl drain <node> --ignore-daemonsets --delete-emptydir-data`. If other scenario pods are still on this node, delete them first. The drain repeats `Cannot evict pod as it would violate the pod's disruption budget` and does not end. Stop it with Ctrl+C.

**Why:** there is one pod, and the budget says that one must always run. So no pod may ever leave. `kubectl get pdb s9` shows `ALLOWED DISRUPTIONS` = `0`.

**Fix:** `kubectl scale deploy s9 --replicas=2`. Then drain again, and `kubectl uncordon <node>` at the end.

**Lesson:** this is the most common reason for an upgrade that hangs. Check it *before* each upgrade (Module 11).

</details>

### Scenario 10 (OKE)

Create a cluster whose services CIDR overlaps your on-premises range. Which symptom appears?

<details><summary>Answer</summary>

Pods cannot reach some on-premises addresses. Traffic to those addresses is handled as cluster services and never leaves the node. The only fix is a new cluster. This is why planning matters.

</details>

```bash
kubectl config set-context --current --namespace=default && kubectl delete namespace broken
```

**What each line does**

- `kubectl config set-context --current --namespace=default`: back to the normal namespace.
- `kubectl delete namespace broken`: removes all scenarios at once.

## 17.6 Post-incident template

*Time: about 5 min*

```text
Summary:     what happened, who was affected, how long
Timeline:    UTC times: start, detected, mitigated, resolved
Root cause:  technical cause, and why it was possible
What helped / what slowed us down
Actions:     owner and date for each. At least one that prevents and one that detects sooner
```

Write it without blame. The aim is a better system.

## References

- [Troubleshooting OKE](https://docs.oracle.com/en-us/iaas/Content/ContEng/Tasks/contengtroubleshooting.htm)
- [Node troubleshooting](https://docs.oracle.com/en-us/iaas/Content/ContEng/Tasks/contengtroubleshooting_topic-node_troubleshooting.htm)
- [Known issues](https://docs.oracle.com/en-us/iaas/Content/ContEng/known-issues/conteng-known-issues.htm)
- [Kubernetes debugging](https://kubernetes.io/docs/tasks/debug/)
