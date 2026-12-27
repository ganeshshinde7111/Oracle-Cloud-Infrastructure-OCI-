# Module 12: Observability

**Level:** Intermediate to advanced · **Cost:** OCI metrics for OKE are included. Logging has a free monthly allowance · **MyLearn module covered:** 10 (observing Kubernetes clusters)

Previous: [Module 11: Upgrades](11-upgrades.md) · [Course home](README.md) · Next: [Module 13: Security and access control](13-security-access-control.md)

> **Before you start.** You need: the cluster from Lab 4B, and the application `demo` from Lab 8B.
>
> First load your settings with `source ~/oke-course/env.sh`. Quick check: `kubectl -n demo get deploy demo`. If something is missing, see [Come back after a break](00-setup-accounts-and-cost.md#08-come-back-after-a-break).

## Learning objectives

After this module you can:

- Read cluster health from OCI metrics, logs, audit events and Kubernetes itself
- Send application logs to OCI Logging, and create alarms
- Install Prometheus and Grafana, and define useful service objectives

## Time plan

**Total time.** First round: **3 h 25 min** in 3 sessions · Second round: **+10 min**

| Part | Time | Round | Session |
|---|---|---|---|
| Start from zero | 10 min | First | 1 |
| 12.1 What to look at | 5 min | First | 1 |
| 12.2 Lab 12A: Kubernetes first | 20 min | First | 1 |
| 12.3 Lab 12B: OCI metrics and alarms | 40 min | First | 1 |
| 12.4 Lab 12C: Control plane logs and audit | 25 min | First | 2 |
| 12.5 Lab 12D: Application logs in OCI Logging | 35 min | First | 2 |
| 12.6 Lab 12E: Prometheus and Grafana | 45 min | First | 3 |
| 12.7 Node Doctor | 5 min | Second |  |
| 12.8 What good monitoring looks like | 5 min | Second |  |
| Key points to remember | 5 min | First | 3 |
| Skill check | 10 min | First | 3 |
| Clean up | 10 min | First | 3 |

The times are estimates for a first try. [How to use them](README.md#how-much-time-you-need).

## Start from zero

*Time: about 10 min*

**Before this module:** pods and logs ([Module 3](03-kubernetes-basics.md)), and a running application ([Module 8](08-deployments-and-load-balancing.md)).

### The problem

A customer writes: "The shop is slow." You have 40 pods on 6 nodes. Where do you look? Without data you can only guess.

### The idea: what a doctor does

| Signal | At the doctor | In the cluster | Question it answers |
|---|---|---|---|
| **Metric** | Temperature, pulse | Numbers over time: CPU, errors in a minute | *Is* something wrong? |
| **Log** | The patient tells what happened | Lines of text from a program | *What* happened? |
| **Trace** | Following the blood through the body | The way of one request through all services | *Where* is it slow? |
| **Event** | A note in the file | Kubernetes says: "image not found" | What did the *cluster* do? |
| **Audit** | The visitor list | Who called which API, and when | *Who* did it? |

**Monitoring** tells you that something known is wrong. **Observability** means that you have enough data to answer questions that you did not expect.

**Picture: find the cause with four signals**

```mermaid
flowchart LR
  A["Alarm:<br/>errors rise"] --> M["Metrics:<br/>since 14:02,<br/>only service orders"] --> T["Traces:<br/>slow in the<br/>database call"] --> L["Logs:<br/>too many<br/>connections"] --> E["Audit, events:<br/>release at 14:00"] --> R["Roll back"]
```

**How to read it**

1. Each signal answers one question and makes the search area smaller.
2. Metrics: when, and which service? Traces: which step? Logs: what exactly? Audit: what changed?
3. You could start with the logs of all services. But then you would search for a needle in a haystack.
4. This works only if all systems use the same clock and the same names.

### New words

| Word | Meaning |
|---|---|
| **Alarm** | A rule: if the value is above X for five minutes, tell a person |
| **Dashboard** | A page with the most important graphs |
| **Prometheus / Grafana** | Collects metrics / shows them as graphs |
| **stdout** | The normal output of a program. In containers, logs should go here and not into a file |
| **Agent** | A small program on each node that collects data |
| **Percentile (p95)** | 95% of the requests were faster than this. Better than the average, because an average hides the slow ones |
| **SLI, SLO** | What you measure, and the target for it: "99.9% of requests succeed" |
| **Error budget** | The failures the target still permits, here 0.1% |

**Four numbers to start with:** how much traffic, how many errors, how long does it take, and how full is it? They are called the *golden signals*.

## 12.1 What to look at

*Time: about 5 min*

| Question | Source |
|---|---|
| Is the cluster healthy? | OCI Monitoring, namespace `oci_oke` |
| Who changed something? | OCI Audit, including Kubernetes API audit events |
| What did the control plane do? | OKE service logs in OCI Logging |
| What does my application say? | Container logs |
| Is my application fast? | Prometheus metrics, traces (OpenTelemetry or OCI APM) |
| Why did an OKE operation fail? | Work requests |
| Is one node broken? | Node conditions, Node Doctor |

### Four kinds of signal

| Signal | Answers | Example |
|---|---|---|
| **Metrics** | How much? How many? | CPU, requests per second |
| **Logs** | What exactly happened? | An error with its details |
| **Events** | What did Kubernetes do? | `FailedScheduling` |
| **Traces** | Where was the time spent? | One request through six services |

Metrics are cheap and tell you *that* something is wrong. Logs and traces are expensive and tell you *why*. Alarm on metrics, and investigate with the others.

### Who can see what

Oracle runs the control plane, so you cannot read its processes directly. You get metrics, service logs and audit events. On your nodes you can collect everything.

```text
Allow group oke-operators to read metrics in compartment oke-course
Allow group oke-operators to manage alarms in compartment oke-course
Allow group oke-operators to read log-groups in compartment oke-course
Allow group oke-operators to read log-content in compartment oke-course
Allow group oke-operators to read audit-events in compartment oke-course
```

## 12.2 Lab 12A: Kubernetes first

> **Time:** about 20 min
>
> **What we do:** You read what the cluster tells about itself.
>
> **Why:** You need no extra tool for most faults. Look here first.
>
> **How:** Events, node conditions, use of CPU and memory, logs.
>
> **You are done when:** You can say if all nodes are healthy and which pod uses the most memory.

```bash
source ~/oke-course/env.sh
kubectl get events -A --sort-by=.lastTimestamp | tail -20
kubectl get nodes -o custom-columns='NAME:.metadata.name,READY:.status.conditions[?(@.type=="Ready")].status,MEM:.status.conditions[?(@.type=="MemoryPressure")].status,DISK:.status.conditions[?(@.type=="DiskPressure")].status'
kubectl top nodes; kubectl top pods -A --sort-by=memory | head
kubectl logs -n demo deploy/demo --all-containers --since=1h
kubectl logs -n demo <pod> --previous        # after a crash
```

**What each line does**

- `source ~/oke-course/env.sh`: loads your settings.
- `kubectl get events -A --sort-by=.lastTimestamp | tail -20`: the 20 newest messages of the whole cluster.
- `kubectl get nodes -o custom-columns='...'`: a table of your own. `READY` must be `True`, and the two pressure columns `False`.
- `kubectl top nodes; kubectl top pods -A --sort-by=memory | head`: who uses how much now, the biggest first.
- `kubectl logs -n demo deploy/demo --all-containers --since=1h`: the last hour, from every container of a pod.
- `kubectl logs -n demo <pod> --previous`: the log of the container **before** the restart. This is where the reason for a crash is.

Events are kept only for a short time. Export them if you need history.

## 12.3 Lab 12B: OCI metrics and alarms

> **Time:** about 40 min, and 15 min of it is waiting
>
> **What we do:** You make OCI send you an email when pods find no place.
>
> **Why:** You want to know it before your users call.
>
> **How:** A metric is a number over time, an alarm is a rule on it, and a *topic* sends the message.
>
> **You are done when:** You have confirmed the email address, and the test with `huge` sends you an alarm.

| Metric in `oci_oke` | Shows |
|---|---|
| `APIServerRequestCount` | Load on the API server |
| `APIServerResponseCount` | Non-200 responses, by code |
| `UnschedulablePods` | Pods that cannot be placed. **Alarm on this** |
| `NodeState` | Compute state of nodes |
| `KubernetesNodeCondition` | Conditions as seen by Kubernetes. **Alarm on this** |

Values arrive every 60 seconds. **Dimensions** let you filter and group: `clusterId`, `nodepoolId`, `resourceId`, `resourceDisplayName`, `nodeState`, `nodeCondition`, `availabilityDomain`, `faultDomain`, and `responseCode` or `responseGroup` for API calls.

A query in the Monitoring Query Language has four parts:

```text
APIServerResponseCount[5m]{responseGroup = "5XX"}.sum() > 10
metric name            interval  filter by dimension  statistic  trigger
```

`NodeState` and `KubernetesNodeCondition` differ. The first comes from Compute (is the machine running?), the second from Kubernetes (is the kubelet healthy?). A node can be *Active* and still `NotReady`.

**Console:** open the cluster, then the **Monitoring** tab.

```bash
oci monitoring metric list -c "$COMPARTMENT_ID" --namespace oci_oke --query 'data[].name' | sort -u
oci monitoring metric-data summarize-metrics-data -c "$COMPARTMENT_ID" --namespace oci_oke \
  --query-text 'UnschedulablePods[1m].max()'
```

**Run the next line alone**, type your answer and press Enter:

```bash
read -rp "Alert email: " ALERT_EMAIL
```

Then go on:

```bash
TOPIC=$(oci ons topic create -c "$COMPARTMENT_ID" --name oke-alerts --query 'data."topic-id"' --raw-output)
oci ons subscription create -c "$COMPARTMENT_ID" --topic-id "$TOPIC" --protocol EMAIL --subscription-endpoint "$ALERT_EMAIL"
oci monitoring alarm create -c "$COMPARTMENT_ID" --metric-compartment-id "$COMPARTMENT_ID" \
  --display-name oke-unschedulable-pods --namespace oci_oke \
  --query-text 'UnschedulablePods[1m].max() > 0' --pending-duration PT10M \
  --severity WARNING --destinations "[\"$TOPIC\"]" --is-enabled true \
  --body "Pods cannot be scheduled. Check capacity, requests and node selectors."
```

**What each line does**

- `oci monitoring metric list ... --namespace oci_oke ... | sort -u`: which numbers OKE sends to OCI. `sort -u` shows each name once.
- `oci monitoring metric-data summarize-metrics-data ...`: reads one of them. `[1m].max()` means: the highest value of each minute.
- `read -rp "Alert email: " ALERT_EMAIL`: asks for your address.
- `TOPIC=$(oci ons topic create ...)`: a mailing list for alarms.
- `oci ons subscription create ... --protocol EMAIL`: puts your address on this list.
- `oci monitoring alarm create ... --pending-duration PT10M`: the rule: if pods find no place for 10 minutes, tell the topic. The waiting time avoids alarms for short moments.

Confirm the subscription in your mailbox. Test it: `kubectl create deployment huge --image=registry.k8s.io/pause:3.10 && kubectl set resources deployment huge --requests=cpu=50`. Then delete `huge`.

### Worker node and add-on health

On enhanced clusters, two managed add-ons run on every managed node and give a deeper view:

| Add-on | Collects |
|---|---|
| `ObservabilityAgent` | Metrics of kubelet, containers, CoreDNS and kube-proxy, in a form that Prometheus tools can read |
| `NodeProblemDetector` | Problems of the machine: kernel errors, full disks, network faults. It reports them as node conditions and events |

They have low priority, so your applications go first. They collect infrastructure data only, not application data.

```bash
oci ce cluster list-addons --cluster-id "$CLUSTER_ID" --query 'data[].{name:name,state:"lifecycle-state"}' --output table
oci ce cluster install-addon --cluster-id "$CLUSTER_ID" --addon-name NodeProblemDetector --wait-for-state SUCCEEDED
oci ce cluster install-addon --cluster-id "$CLUSTER_ID" --addon-name ObservabilityAgent --wait-for-state SUCCEEDED
kubectl describe node "$(kubectl get nodes -o name | head -1 | cut -d/ -f2)" | sed -n '/Conditions/,/Addresses/p'
# Turn it off for one node
kubectl label node <node-name> --overwrite oci.oraclecloud.com/oke-observability-agent-enabled=false
```

**What each line does**

- `oci ce cluster list-addons ...`: what is installed already.
- `oci ce cluster install-addon ... NodeProblemDetector`, `oci ce cluster install-addon ... ObservabilityAgent`: installs the two helpers, if they are missing.
- `kubectl describe node "$(...)" | sed -n '/Conditions/,/Addresses/p'`: takes the first node and prints only the part between two words.
- `kubectl label node <node-name> --overwrite ...`: switches the agent off for one node. `--overwrite` allows changing a label that already exists.

The API endpoint subnet needs an egress rule for **TCP 9995** to *All Services in Oracle Services Network*. The list `sl-api` from Lab 4B already allows it, because it opens all TCP ports to those services. The agent also publishes its metrics on port 9995 of each node, at `https://<node-ip>:9995/metrics`, protected by the kubelet certificate.

### Cluster, node pool and node status

The Console shows the OCI status, not the Kubernetes status. The meaning of each value is in [Module 4](04-oke-introduction-managed-nodes.md). Two rules help in practice:

- *Cluster Active, but kubectl fails:* the problem is the network, the kubeconfig or permissions.
- *Node Active, but `NotReady`:* the problem is on the node. Continue with Node Doctor.

Compute, load balancer and block volume metrics are in their own namespaces (`oci_computeagent`, `oci_lbaas`, `oci_blockstore`).

**Picture: from a number to your phone**

```mermaid
flowchart LR
  N["Node or cluster"] -->|"every minute"| M["OCI Monitoring"] --> Q{"Alarm rule:<br/>CPU over 80%<br/>for 5 minutes"}
  Q -->|no| M
  Q -->|yes| T["Notifications:<br/>topic"] --> E["Email"] & S["Chat"] & P["On-call tool"]
```

**How to read it**

1. The numbers arrive all the time, also when nobody looks.
2. The rule contains a **duration**. So a short peak does not wake anybody.
3. The topic is a distributor. You can add receivers without changing the alarm.
4. If no email comes, check whether the subscription was confirmed. This is often forgotten.

## 12.4 Lab 12C: Control plane logs and audit

> **Time:** about 25 min, and 5 min of it is waiting
>
> **What we do:** You switch on the logs of the control plane, and find out who deleted something.
>
> **Why:** Oracle runs this part, so you cannot see it with `kubectl`. After an incident, somebody will ask "who was it?"
>
> **How:** Service logs are switched on in the Console. Audit always runs.
>
> **You are done when:** You find your own delete request with name and time.

**Service logs.** Console: Observability & Management > Logging > Logs > Enable service log. Service *Container Engine for Kubernetes*, your cluster, category *All*. This gives you the `kube-apiserver`, `kube-scheduler`, `kube-controller-manager` and `cloud-controller-manager` logs. Open the **cloud-controller-manager** log when a load balancer or volume does not appear.

| Control plane log | Look here when |
|---|---|
| `kube-apiserver` | Webhooks time out, or clients are refused |
| `kube-scheduler` | Pods stay `Pending` for unclear reasons |
| `kube-controller-manager` | ReplicaSets, jobs or namespaces do not progress |
| `cloud-controller-manager` | Load balancers, routes, nodes or volumes fail |

Logs start when you enable them. You cannot see the past, so enable them on the first day. Set the retention time according to your rules.

**Audit.** Every OCI call and Kubernetes API request is recorded, with no setup. Console: **Logging > Audit**. Search for `ClustersAPI` to see OKE operations, and for `OKE API Server Admin Access` to see Kubernetes API requests. Delete a ConfigMap and find out who did it.

```bash
oci audit event list -c "$COMPARTMENT_ID" --start-time "$(date -u -d '1 hour ago' +%FT%TZ)" --end-time "$(date -u +%FT%TZ)" \
  --query 'data[].{t:"event-time",name:data."event-name",who:data.identity."principal-name"}' --output table
```

**What each line does**

- `oci audit event list --start-time ... --end-time ...`: all requests of the last hour.
- `date -u -d '1 hour ago' +%FT%TZ`: makes the time in the form that OCI wants. On a Mac: `date -u -v-1H +%FT%TZ`.
- `--query 'data[].{t:...,name:...,who:...}'`: keeps three columns: when, what, who.

## 12.5 Lab 12D: Application logs in OCI Logging

> **Time:** about 35 min, and 10 min of it is waiting
>
> **What we do:** You send the output of all containers to one searchable place.
>
> **Why:** When a pod is deleted, its log is deleted too.
>
> **How:** An agent on each node reads the log files and sends them to OCI Logging.
>
> **You are done when:** You can search for a line of a pod that no longer exists.

Containers write to stdout. The Oracle Cloud Agent on managed nodes can send these files to OCI Logging.

```mermaid
flowchart LR
  A["Container writes to stdout"] --> B["File in /var/log/containers"]
  B --> C["Oracle Cloud Agent<br/>on the node"]
  C -->|instance principal| D["Custom log in a log group"]
  D --> E["Search, alarms"]
  D --> F["Connector Hub: Object Storage,<br/>Log Analytics, Streaming"]
```

`kubectl logs` reads only from the node, and the kubelet deletes old files. When the node is gone, so are its logs. Central logging is therefore required in production.

**1. Dynamic group and policy:**

```text
# Dynamic group oke-nodes
ALL {instance.compartment.id = '<compartment-ocid>'}

Allow dynamic-group oke-nodes to use log-content in compartment oke-course
```

**2. Log group, custom log and agent configuration.** Console: Logging > Logs > **Create custom log**, name `oke-containers`, in a new log group. Then add an agent configuration:

- Host group: dynamic group `oke-nodes`
- Input type: *Log path*, file path `/var/log/containers/*`

**3. Search** in Logging > Search.

**Write logs that machines can read.** One JSON object per line, with time, level, message and a request ID, makes searching much easier. A custom log can be kept for up to 60 months. For cheap long-term storage, send logs to Object Storage with Connector Hub.

Virtual nodes have no host agent, so ship logs from the application itself.

For larger platforms, run Fluent Bit or the OpenTelemetry Collector as a DaemonSet, and send logs to **OCI Log Analytics**, which has a ready-made [Kubernetes monitoring solution](https://github.com/oracle-quickstart/oci-kubernetes-monitoring).

> Never log passwords, tokens or personal data. Set a retention time to control cost.

## 12.6 Lab 12E: Prometheus and Grafana

> **Time:** about 45 min, and 5 min of it is waiting
>
> **What we do:** You install the most used monitoring tools for Kubernetes and look at graphs.
>
> **Why:** You meet Prometheus and Grafana in almost every job.
>
> **How:** One Helm chart installs everything. Prometheus collects, Grafana draws.
>
> **You are done when:** You are signed in to Grafana and see the CPU use of your nodes.

This stack needs about 2 GB of memory. It runs easily on the `standard` profile. On the free profile, remove other lab workloads first.

```bash
helm repo add prometheus-community https://prometheus-community.github.io/helm-charts && helm repo update
helm install mon prometheus-community/kube-prometheus-stack -n monitoring --create-namespace \
  --set kubeEtcd.enabled=false --set kubeControllerManager.enabled=false --set kubeScheduler.enabled=false \
  --set prometheus.prometheusSpec.retention=2d
kubectl -n monitoring get pods -w
kubectl -n monitoring get secret mon-grafana -o jsonpath='{.data.admin-password}' | base64 -d; echo
kubectl -n monitoring port-forward svc/mon-grafana 3000:80      # user admin
```

**What each line does**

- `helm repo add ... && helm repo update`: tells Helm where the chart is.
- `helm install mon ... --set kubeEtcd.enabled=false ...`: installs Prometheus and Grafana, without the parts that Oracle runs.
- `--set prometheus.prometheusSpec.retention=2d`: keeps the data for two days, to save space.
- `kubectl -n monitoring get pods -w`: wait until all are ready. Ctrl+C.
- `kubectl -n monitoring get secret mon-grafana ... | base64 -d`: reads the password for Grafana.
- `kubectl -n monitoring port-forward svc/mon-grafana 3000:80`: opens Grafana at `http://localhost:3000`.

The three disabled targets run in Oracle's part of the cluster and cannot be scraped. Leaving them on causes false alerts.

Useful queries in **Explore**:

```text
sum by (namespace) (rate(container_cpu_usage_seconds_total{container!=""}[5m]))
sum by (namespace, pod) (increase(kube_pod_container_status_restarts_total[1h])) > 3
sum by (node) (kube_pod_container_resource_requests{resource="cpu"}) / sum by (node) (kube_node_status_allocatable{resource="cpu"})
kubelet_volume_stats_available_bytes / kubelet_volume_stats_capacity_bytes < 0.15
```

| Query type | Meaning |
|---|---|
| First | CPU cores used in each namespace |
| Second | Pods that restart often |
| Third | How full each node is by **requests**. This is what the scheduler sees |
| Fourth | Volumes with less than 15% free |

**For production:** give Prometheus a persistent volume, keep detailed data for days and long-term data elsewhere, and limit labels with many different values, such as user IDs. They can use all memory.

**Picture: Prometheus and Grafana**

```mermaid
flowchart LR
  A["Application<br/>/metrics"] --> P["Prometheus<br/>fetches and stores"]
  N["node-exporter<br/>CPU, disk"] --> P
  K["kube-state-metrics<br/>pods, deployments"] --> P
  P --> G["Grafana<br/>shows graphs"]
  P --> M["Alertmanager<br/>groups and sends"]
```

**How to read it**

1. Prometheus **fetches** the numbers from its targets. They do not send them.
2. So a target that does not answer is itself a signal.
3. The three boxes on the left give three views: your program, the machine, and the objects of Kubernetes.
4. Grafana stores nothing. If a graph is empty, look at the targets in Prometheus first.

### An alert as code

```yaml
# alert.yaml
apiVersion: monitoring.coreos.com/v1
kind: PrometheusRule
metadata:
  name: app-alerts
  namespace: monitoring
  labels: {release: mon}
spec:
  groups:
    - name: apps
      rules:
        - alert: PodRestartingOften
          expr: increase(kube_pod_container_status_restarts_total[30m]) > 3
          for: 5m
          labels: {severity: warning}
          annotations:
            summary: "{{ $labels.namespace }}/{{ $labels.pod }} restarts often"
```

**The important lines**

- `labels: {release: mon}`: Prometheus reads only rules with this label. Without it, nothing happens and there is no error.
- `expr: increase(...[30m]) > 3`: the condition: more than three restarts in 30 minutes.
- `for: 5m`: it must be true for five minutes before the alarm starts.

## 12.7 Node Doctor

*Time: about 5 min*

On a managed node (by SSH, or with the Run Command feature):

```bash
sudo /usr/local/bin/node-doctor.sh --check       # finds common problems
sudo /usr/local/bin/node-doctor.sh --generate    # support bundle for Oracle
```

**What each line does**

- `sudo /usr/local/bin/node-doctor.sh --check`: tests the node and prints what is wrong.
- `sudo /usr/local/bin/node-doctor.sh --generate`: packs logs and settings into one file for the support.

Node Doctor checks kubelet, container runtime, CNI, disk, DNS and the connection to the API endpoint and OCI services. Attach the generated bundle to a support request.

## 12.8 What good monitoring looks like

*Time: about 5 min*

- **Watch what users feel first:** request rate, errors, latency. Then resources.
- **Set objectives.** Example: 99.9% of requests succeed in 30 days. That allows about 43 minutes of failure.
- **Every alert needs an action** and a link to a runbook. Delete alerts that nobody acts on.
- **Minimum alert set for OKE:** node not ready, unschedulable pods, frequent restarts, volume nearly full, certificate close to expiry, load balancer with unhealthy backends, API server 5xx, high error rate in the application, budget exceeded.

## Key points to remember

*Time: about 5 min*

- Metrics say that something is wrong, logs say what, traces say where.
- `kubectl logs` disappears with the pod. Send logs to a central place.
- Alarm on what users feel, not on every high CPU value.
- Each alarm needs an owner and an action.
- Events are kept only for a short time.
- Audit answers "who did it?".

## Skill check

*Time: about 10 min*

1. Which metric namespace does OKE use?
2. A load balancer is never created. Which control plane log helps?
3. How do you see the log of a container that crashed?
4. Why turn off etcd and scheduler scraping?
5. Who deleted a Deployment yesterday? Where do you look?

<details>
<summary>Answers</summary>

1. `oci_oke`.
2. `cloud-controller-manager`, plus the Service's events.
3. `kubectl logs <pod> --previous`.
4. They run in Oracle's managed control plane and are not reachable.
5. OCI Audit, Kubernetes API audit events.

</details>

## Clean up

*Time: about 10 min*

```bash
helm uninstall mon -n monitoring && kubectl delete namespace monitoring
# The alarm and its topic
ALARM=$(oci monitoring alarm list -c "$COMPARTMENT_ID" --display-name oke-unschedulable-pods --query 'data[0].id' --raw-output)
oci monitoring alarm delete --alarm-id "$ALARM" --force
TOPIC=$(oci ons topic list -c "$COMPARTMENT_ID" --name oke-alerts --query 'data[0]."topic-id"' --raw-output)
oci ons topic delete --topic-id "$TOPIC" --force
```

**What each line does**

- `helm uninstall mon ... && kubectl delete namespace monitoring`: removes the tools and their namespace.
- `ALARM=$(...)`, `oci monitoring alarm delete ...`: finds the alarm by its name and deletes it.
- `TOPIC=$(...)`, `oci ons topic delete ...`: the same for the mailing list.

## References

- [OKE metrics](https://docs.oracle.com/en-us/iaas/Content/ContEng/Reference/contengmetrics.htm)
- [Observability for OKE](https://docs.oracle.com/en-us/iaas/Content/ContEng/Tasks/contengmonitoringoke.htm)
- [Service logs](https://docs.oracle.com/en-us/iaas/Content/ContEng/Tasks/contengviewingservicelogs.htm)
- [Worker node and add-on health](https://docs.oracle.com/en-us/iaas/Content/ContEng/Tasks/contengobservingworkernodeaddonhealth.htm)
- [Application logs](https://docs.oracle.com/en-us/iaas/Content/ContEng/Tasks/contengviewingworkernodelogs.htm)
