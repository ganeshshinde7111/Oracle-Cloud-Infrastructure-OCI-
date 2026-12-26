# Module 6: Virtual Nodes

**Level:** Intermediate · **Cost:** Paid (enhanced cluster, virtual nodes and pod resources) · **MyLearn module covered:** 6

Previous: [Module 5: Cluster access](05-cluster-access.md) · [Course home](README.md) · Next: [Module 7: Self-managed nodes](07-self-managed-nodes.md)

## What you will be able to do

- Decide when virtual nodes fit a workload
- Create a virtual node pool with the right policies and network
- Size pods correctly and work around the missing features

## 6.1 What a virtual node is

A virtual node looks like a Kubernetes node, but Oracle runs it. There is no VM for you to patch, scale or log in to. Each pod runs isolated from the others, with its own CPU and memory, and you pay for what the pods reserve.

| | Managed node | Virtual node |
|---|---|---|
| Cluster type | Basic or enhanced | Enhanced only |
| Pod network | VCN-native or flannel | VCN-native only |
| You patch the OS | Yes | No |
| Worker upgrades | You start them | Upgraded with the control plane |
| Scaling | Nodes and pods | Pods only |
| Billing | Whole instance, busy or idle | Hourly node fee, plus CPU and memory per pod |
| Shapes | Any supported shape | `Pod.Standard.E3.Flex`, `E4.Flex`, `E5.Flex` (AMD) and `A1.Flex` (Arm) |
| DaemonSets, GPU, block volumes | Yes | No |

### Good and bad fits

| Good fit | Poor fit |
|---|---|
| Stateless APIs and web front ends | Databases that need block volumes |
| Bursty jobs and batch work | Agents that run as DaemonSets |
| Small teams with no node operations | GPU workloads, privileged pods, service mesh |

A common design is a **mixed cluster**: a small managed pool for system services and stateful workloads, and virtual nodes for bursts.

## 6.2 What does not work on virtual nodes

Check this list before you move a workload:

- DaemonSets, privileged pods, `hostNetwork`, `hostPID`, `hostPath`
- `kubectl exec`, `attach`, `port-forward`, and `logs -f` (plain `kubectl logs` works)
- Init containers and ephemeral debug containers
- Kubernetes NetworkPolicy, Calico, flannel, service meshes
- Block volume PVCs. File Storage PVCs, `emptyDir` (one), ConfigMap, Secret and projected volumes work
- gRPC probes. HTTP, HTTPS, exec and startup probes work
- Cluster Autoscaler, Vertical Pod Autoscaler and capacity reservations
- SSH, custom cloud-init and Node Doctor
- Requests that differ from limits, `fsGroup`, `seccompProfile`, `hostPort`, and custom `terminationGracePeriodSeconds`
- Container ports in the NodePort range 30000-32767

Because init containers and sidecar injection are missing, many Helm charts need changes. The [comparison page](https://docs.oracle.com/en-us/iaas/Content/ContEng/Tasks/contengcomparingvirtualwithmanagednodes_topic.htm) has the current list.

## 6.3 Pod sizing

On virtual nodes, resources decide your bill.

| Rule | Detail |
|---|---|
| Limits win | Requests that differ from limits are not supported. Set them equal. The limit decides the allocation |
| Minimum | 0.125 OCPU and 0.5 GB for a pod |
| Rounding | The total for the pod is rounded up to whole OCPUs and GB |
| CPU units | Kubernetes `cpu: "1"` is 1 vCPU. On x86, 2 vCPUs are 1 OCPU |
| Storage | 15 GB of ephemeral storage per pod |
| Network | About 1 Gbps per OCPU |
| Jobs | Completed pods **keep billing until deleted**. Set `ttlSecondsAfterFinished` |

**Example:** two containers with limits of 700m and 800m CPU total 1.5 vCPU, which is 0.75 OCPU, and is rounded up to 1 OCPU.

## 6.4 Prerequisites

### Policies

Tenancy administrators need no extra policy. Many older tutorials add `endorse` statements for Oracle's virtual node service. Oracle's [current policy page](https://docs.oracle.com/en-us/iaas/Content/ContEng/Tasks/contengvirtualnodes-Required_IAM_Policies.htm) no longer lists them.

Other users need these, in addition to the policies in Module 4:

```text
Allow group oke-admins to manage cluster-virtualnode-pools in compartment oke-course
Allow group oke-admins to read virtual-network-family in compartment oke-course
Allow group oke-admins to manage vnics in compartment oke-course
```

### Network

- VCN-native cluster, with a private subnet for virtual nodes and pods. They can share one.
- The API endpoint subnet must reach the pod subnet on all TCP ports.
- **Load balancer rules are not managed for you.** You must open the NodePort range yourself. The network from Lab 4B already allows this from the load balancer subnet.

## 6.5 Lab 6A: Quick Create with virtual nodes (Console)

Kubernetes Clusters > Create cluster > Quick create > Node type **Virtual**. Pick 1 node for a trial account and review the VCN it creates. Delete it afterwards, or skip to Lab 6B.

## 6.6 Lab 6B: Add a virtual node pool to your cluster (CLI)

You need an enhanced cluster. Either recreate Lab 4B with `CLUSTER_TYPE=ENHANCED_CLUSTER`, or upgrade yours. **The upgrade cannot be undone and the hourly fee starts at once.**

```bash
source ~/oke-course/env.sh
oci ce cluster update --cluster-id "$CLUSTER_ID" --type ENHANCED_CLUSTER --wait-for-state SUCCEEDED --wait-for-state FAILED

AD=$(oci iam availability-domain list -c "$TENANCY_ID" --query 'data[0].name' --raw-output)
oci ce virtual-node-pool create -c "$COMPARTMENT_ID" --cluster-id "$CLUSTER_ID" \
  --display-name vpool --size 1 \
  --placement-configurations "[{\"availabilityDomain\":\"$AD\",\"faultDomain\":[\"FAULT-DOMAIN-1\"],\"subnetId\":\"$POD_SUBNET\"}]" \
  --pod-configuration "{\"shape\":\"Pod.Standard.E4.Flex\",\"subnetId\":\"$POD_SUBNET\"}" \
  --initial-virtual-node-labels '[{"key":"pool","value":"virtual"}]' \
  --taints '[{"key":"virtual","value":"true","effect":"NoSchedule"}]' \
  --wait-for-state SUCCEEDED --wait-for-state FAILED
kubectl get nodes -L pool
```

The taint keeps ordinary pods away. Only pods that tolerate it can use the paid capacity.

For production use three virtual nodes, one per availability domain or fault domain.

## 6.7 Lab 6C: Run a workload

```yaml
# vn-web.yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: vn-web
spec:
  replicas: 1
  selector:
    matchLabels: {app: vn-web}
  template:
    metadata:
      labels: {app: vn-web}
    spec:
      nodeSelector:
        pool: virtual
      tolerations:
        - {key: virtual, operator: Equal, value: "true", effect: NoSchedule}
      containers:
        - name: web
          image: docker.io/library/nginx:alpine
          ports:
            - containerPort: 80
          resources:
            requests: {cpu: "1", memory: 1Gi}
            limits: {cpu: "1", memory: 1Gi}
          readinessProbe:
            httpGet: {path: /, port: 80}
```

```bash
kubectl apply -f vn-web.yaml
kubectl get pod -l app=vn-web -o wide
kubectl logs deploy/vn-web
kubectl exec deploy/vn-web -- date      # fails: exec is not supported

# Instead of port-forward, use the API server proxy
POD=$(kubectl get pod -l app=vn-web -o jsonpath='{.items[0].metadata.name}')
kubectl proxy --port=8001 & PROXY=$!; sleep 2
curl -s "http://localhost:8001/api/v1/namespaces/default/pods/$POD:80/proxy/" | head -5
kill $PROXY
```

### Job that cleans itself up

```yaml
# vn-job.yaml
apiVersion: batch/v1
kind: Job
metadata:
  name: vn-job
spec:
  ttlSecondsAfterFinished: 60
  template:
    spec:
      restartPolicy: Never
      nodeSelector: {pool: virtual}
      tolerations:
        - {key: virtual, operator: Exists, effect: NoSchedule}
      containers:
        - name: work
          image: docker.io/library/busybox:1.37
          command: ["sh", "-c", "echo working; sleep 10; echo done"]
          resources:
            requests: {cpu: 250m, memory: 512Mi}
            limits: {cpu: 250m, memory: 512Mi}
```

Apply it, then watch `kubectl get jobs,pods -w` until Kubernetes removes it.

## 6.8 Managing virtual node pools

```bash
oci ce virtual-node-pool list -c "$COMPARTMENT_ID" --query 'data[].{name:"display-name",size:size,id:id}' --output table
oci ce virtual-node-pool update --virtual-node-pool-id <vnp-ocid> --size 2
```

- Adding virtual nodes raises pod capacity and spread. It does not make existing pods bigger.
- Use the Horizontal Pod Autoscaler. The Cluster Autoscaler is not needed.
- If capacity errors appear, leave `faultDomain` out so OKE can use any fault domain.

## Common problems

| Symptom | Cause |
|---|---|
| Pool creation fails with an authorization error | One of the policies in 6.4 is missing, or names the wrong compartment |
| Pod stays `Pending` | Missing toleration, trial limit of 2 pods per virtual node, unsupported feature, or no capacity |
| Load balancer backends are critical | Security rules are missing. They are never automatic for virtual nodes |
| Cost is higher than expected | Finished Jobs not deleted, or limits rounded up |

## Skill check

1. Which cluster type and pod network do virtual nodes require?
2. A pod has requests and limits of 2 CPUs on x86. How many OCPUs does it get?
3. How do you debug a web pod without `exec` or `port-forward`?
4. Which persistent storage works?
5. Why set `ttlSecondsAfterFinished` on Jobs?

<details>
<summary>Answers</summary>

1. An enhanced cluster and VCN-native pod networking.
2. One OCPU, because 2 vCPUs are 1 OCPU on x86.
3. `kubectl logs`, `kubectl describe`, events, and `kubectl proxy`.
4. File Storage (FSS).
5. Completed pods keep billing until they are deleted.

</details>

## Clean up

```bash
kubectl delete -f vn-web.yaml -f vn-job.yaml --ignore-not-found
oci ce virtual-node-pool delete --virtual-node-pool-id <vnp-ocid> --force
```

## References

- [Working with virtual nodes](https://docs.oracle.com/en-us/iaas/Content/ContEng/Tasks/contengworkingwithvirtualnodes.htm)
- [Resources allocated to pods on virtual nodes](https://docs.oracle.com/en-us/iaas/Content/ContEng/Tasks/contengvirtualnodepodresourceallocation.htm)
- [Network configuration for virtual nodes](https://docs.oracle.com/en-us/iaas/Content/ContEng/Concepts/contengnetworkconfig-virtualnodes.htm)
