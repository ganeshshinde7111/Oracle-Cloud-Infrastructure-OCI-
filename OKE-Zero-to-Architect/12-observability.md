# Module 12: Observability

**Level:** Intermediate to advanced · **Cost:** OCI metrics for OKE are included. Logging has a free monthly allowance · **MyLearn module covered:** 10 (observing Kubernetes clusters)

Previous: [Module 11: Upgrades](11-upgrades.md) · [Course home](README.md) · Next: [Module 13: Security and access control](13-security-access-control.md)

## What you will be able to do

- Read cluster health from OCI metrics, logs, audit events and Kubernetes itself
- Send application logs to OCI Logging, and create alarms
- Install Prometheus and Grafana, and define useful service objectives

## 12.1 What to look at

| Question | Source |
|---|---|
| Is the cluster healthy? | OCI Monitoring, namespace `oci_oke` |
| Who changed something? | OCI Audit, including Kubernetes API audit events |
| What did the control plane do? | OKE service logs in OCI Logging |
| What does my application say? | Container logs |
| Is my application fast? | Prometheus metrics, traces (OpenTelemetry or OCI APM) |
| Why did an OKE operation fail? | Work requests |
| Is one node broken? | Node conditions, Node Doctor |

## 12.2 Lab 12A: Kubernetes first

```bash
source ~/oke-course/env.sh
kubectl get events -A --sort-by=.lastTimestamp | tail -20
kubectl get nodes -o custom-columns='NAME:.metadata.name,READY:.status.conditions[?(@.type=="Ready")].status,MEM:.status.conditions[?(@.type=="MemoryPressure")].status,DISK:.status.conditions[?(@.type=="DiskPressure")].status'
kubectl top nodes; kubectl top pods -A --sort-by=memory | head
kubectl logs -n demo deploy/demo --all-containers --since=1h
kubectl logs -n demo <pod> --previous        # after a crash
```

Events are kept only for a short time. Export them if you need history.

## 12.3 Lab 12B: OCI metrics and alarms

| Metric in `oci_oke` | Shows |
|---|---|
| `APIServerRequestCount` | Load on the API server |
| `APIServerResponseCount` | Non-200 responses, by code |
| `UnschedulablePods` | Pods that cannot be placed. **Alarm on this** |
| `NodeState` | Compute state of nodes |
| `KubernetesNodeCondition` | Conditions as seen by Kubernetes. **Alarm on this** |

**Console:** open the cluster, then the **Monitoring** tab.

```bash
oci monitoring metric list -c "$COMPARTMENT_ID" --namespace oci_oke --query 'data[].name' | sort -u
oci monitoring metric-data summarize-metrics-data -c "$COMPARTMENT_ID" --namespace oci_oke \
  --query-text 'UnschedulablePods[1m].max()'

read -rp "Alert email: " ALERT_EMAIL
TOPIC=$(oci ons topic create -c "$COMPARTMENT_ID" --name oke-alerts --query 'data."topic-id"' --raw-output)
oci ons subscription create -c "$COMPARTMENT_ID" --topic-id "$TOPIC" --protocol EMAIL --subscription-endpoint "$ALERT_EMAIL"
oci monitoring alarm create -c "$COMPARTMENT_ID" --metric-compartment-id "$COMPARTMENT_ID" \
  --display-name oke-unschedulable-pods --namespace oci_oke \
  --query-text 'UnschedulablePods[1m].max() > 0' --pending-duration PT10M \
  --severity WARNING --destinations "[\"$TOPIC\"]" --is-enabled true \
  --body "Pods cannot be scheduled. Check capacity, requests and node selectors."
```

Confirm the subscription in your mailbox. Test it: `kubectl create deployment huge --image=registry.k8s.io/pause:3.10 && kubectl set resources deployment huge --requests=cpu=50`. Then delete `huge`.

Compute, load balancer and block volume metrics are in their own namespaces (`oci_computeagent`, `oci_lbaas`, `oci_blockstore`).

## 12.4 Lab 12C: Control plane logs and audit

**Service logs.** Console: Observability & Management > Logging > Logs > Enable service log. Service *Container Engine for Kubernetes*, your cluster, category *All*. This gives you the `kube-apiserver`, `kube-scheduler`, `kube-controller-manager` and `cloud-controller-manager` logs. Open the **cloud-controller-manager** log when a load balancer or volume does not appear.

**Audit.** Every OCI call and Kubernetes API request is recorded, with no setup. Console: Audit, and search for `Containerengine` or the Kubernetes API server entries. Delete a ConfigMap and find out who did it.

```bash
oci audit event list -c "$COMPARTMENT_ID" --start-time "$(date -u -d '1 hour ago' +%FT%TZ)" --end-time "$(date -u +%FT%TZ)" \
  --query 'data[].{t:"event-time",name:data."event-name",who:data.identity."principal-name"}' --output table
```

## 12.5 Lab 12D: Application logs in OCI Logging

Containers write to stdout. The Oracle Cloud Agent on managed nodes can send these files to OCI Logging.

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

Virtual nodes have no host agent, so ship logs from the application itself.

For larger platforms, run Fluent Bit or the OpenTelemetry Collector as a DaemonSet, and send logs to **OCI Log Analytics**, which has a ready-made [Kubernetes monitoring solution](https://github.com/oracle-quickstart/oci-kubernetes-monitoring).

> Never log passwords, tokens or personal data. Set a retention time to control cost.

## 12.6 Lab 12E: Prometheus and Grafana

This stack needs about 2 GB of memory. On a free-tier cluster, remove other lab workloads first.

```bash
helm repo add prometheus-community https://prometheus-community.github.io/helm-charts && helm repo update
helm install mon prometheus-community/kube-prometheus-stack -n monitoring --create-namespace \
  --set kubeEtcd.enabled=false --set kubeControllerManager.enabled=false --set kubeScheduler.enabled=false \
  --set prometheus.prometheusSpec.retention=2d
kubectl -n monitoring get pods -w
kubectl -n monitoring get secret mon-grafana -o jsonpath='{.data.admin-password}' | base64 -d; echo
kubectl -n monitoring port-forward svc/mon-grafana 3000:80      # user admin
```

The three disabled targets run in Oracle's part of the cluster and cannot be scraped. Leaving them on causes false alerts.

Useful queries in **Explore**:

```text
sum by (namespace) (rate(container_cpu_usage_seconds_total{container!=""}[5m]))
sum by (namespace, pod) (increase(kube_pod_container_status_restarts_total[1h])) > 3
sum by (node) (kube_pod_container_resource_requests{resource="cpu"}) / sum by (node) (kube_node_status_allocatable{resource="cpu"})
kubelet_volume_stats_available_bytes / kubelet_volume_stats_capacity_bytes < 0.15
```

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

## 12.7 Node Doctor

On a managed node (by SSH, or with the Run Command feature):

```bash
sudo /usr/local/bin/node-doctor.sh --check       # finds common problems
sudo /usr/local/bin/node-doctor.sh --generate    # support bundle for Oracle
```

## 12.8 What good monitoring looks like

- **Watch what users feel first:** request rate, errors, latency. Then resources.
- **Set objectives.** Example: 99.9% of requests succeed in 30 days. That allows about 43 minutes of failure.
- **Every alert needs an action** and a link to a runbook. Delete alerts that nobody acts on.
- **Minimum alert set for OKE:** node not ready, unschedulable pods, frequent restarts, volume nearly full, certificate close to expiry, load balancer with unhealthy backends, API server 5xx, high error rate in the application, budget exceeded.

## Skill check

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

```bash
helm uninstall mon -n monitoring && kubectl delete namespace monitoring
```

## References

- [OKE metrics](https://docs.oracle.com/en-us/iaas/Content/ContEng/Reference/contengmetrics.htm)
- [Observability for OKE](https://docs.oracle.com/en-us/iaas/Content/ContEng/Tasks/contengmonitoringoke.htm)
- [Service logs](https://docs.oracle.com/en-us/iaas/Content/ContEng/Tasks/contengviewingservicelogs.htm)
- [Application logs](https://docs.oracle.com/en-us/iaas/Content/ContEng/Tasks/contengviewingworkernodelogs.htm)
