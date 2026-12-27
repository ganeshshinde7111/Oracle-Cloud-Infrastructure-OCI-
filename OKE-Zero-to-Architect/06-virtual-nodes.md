# Module 6: Virtual Nodes

**Level:** Intermediate · **Cost:** Paid (enhanced cluster, virtual nodes and pod resources) · **MyLearn module covered:** 6

Previous: [Module 5: Cluster access](05-cluster-access.md) · [Course home](README.md) · Next: [Module 7: Self-managed nodes](07-self-managed-nodes.md)

> **Before you start.** You need: the network from Lab 4B, and an *enhanced* cluster.
>
> First load your settings with `source ~/oke-course/env.sh`. Quick check: `echo "$CLUSTER_TYPE"`. If something is missing, see [Come back after a break](00-setup-accounts-and-cost.md#08-come-back-after-a-break).

## Learning objectives

After this module you can:

- Decide when virtual nodes fit a workload
- Create a virtual node pool with the right policies and network
- Size pods correctly and work around the missing features

## Time plan

**Total time.** First round: **2 h 20 min** in 2 sessions · Second round: **+20 min** · Labs with extra cost: **+25 min**

| Part | Time | Round | Session |
|---|---|---|---|
| Start from zero | 5 min | First | 1 |
| 6.1 What a virtual node is | 10 min | First | 1 |
| 6.2 What does not work on virtual nodes | 5 min | First | 1 |
| 6.3 Pod sizing | 10 min | Second |  |
| 6.4 Prerequisites | 5 min | First | 1 |
| 6.5 Lab 6A: Quick Create with virtual nodes (Console) | 25 min | Extra cost |  |
| 6.6 Lab 6B: Add a virtual node pool to your cluster (CLI) | 30 min | First | 1 |
| 6.7 Lab 6C: Run a workload | 30 min | First | 1 |
| 6.8 Lab 6D: A highly available, autoscaled service | 35 min | First | 2 |
| 6.9 Managing virtual node pools | 10 min | Second |  |
| Key points to remember | 5 min | First | 2 |
| Skill check | 10 min | First | 2 |
| Clean up | 5 min | First | 2 |

The times are estimates for a first try. [How to use them](README.md#how-much-time-you-need).

## Start from zero

*Time: about 5 min*

**Before this module:** node, pod and *requests* ([Module 3](03-kubernetes-basics.md)), and a cluster ([Module 4](04-oke-introduction-managed-nodes.md)).

### The problem

Managed nodes are still servers. You choose their size, update them, and pay for them even when they are half empty.

### The idea

Compare travelling. With **managed nodes** you rent a bus: you pay for all seats, and you look after the bus. With **virtual nodes** you buy a ticket for each passenger: you pay for the seats you use, and somebody else drives.

This is also called **serverless**. There *are* servers, but you do not see them.

| Question | Managed node | Virtual node |
|---|---|---|
| Can I log in to the machine? | Yes | No |
| Who patches the OS? | You start it | Oracle |
| What do I pay for? | The whole machine | Fee for the node, and what pods ask for |
| Do all Kubernetes features work? | Yes | No, some need access to the machine |

**When is it a good choice?** For web services and jobs with changing load, and for teams without time for servers. **When not?** If you need GPU, node agents (DaemonSets), or features listed in 6.2.

## 6.1 What a virtual node is

*Time: about 10 min*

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

### How it works inside

The virtual node registers with the API server like any node. When the scheduler places a pod on it, Oracle starts the pod on its own infrastructure, with **hypervisor-level isolation**: each pod has its own kernel. The pod still gets an address in *your* pod subnet, so your NSGs, routes and flow logs apply.

Three results follow:

1. The size of the pool is **not** its capacity. One virtual node can run very large pods. More virtual nodes give you a higher pod count and better spread over failure domains.
2. There is no idle capacity to pay for, and no node to fill. You also cannot save money by packing many small pods together, because every pod is rounded up.
3. Isolation is stronger than on managed nodes, where pods share a kernel. This suits code that you do not fully trust.

| Task | Managed nodes | Virtual nodes |
|---|---|---|
| Load balancing | Goes to nodes, or directly to pods with extra settings | Goes to **pods** |
| Pod placement | Labels, taints, topology spread | The same, with the node's availability domain and fault domain |
| Container logs | `kubectl logs`, agents on the node | `kubectl logs`, or the application sends logs itself |
| Metrics | Metrics Server, Prometheus node exporter | Metrics Server for pods. No node exporter |

**Picture: managed and virtual node**

```mermaid
flowchart LR
  subgraph M["Managed node"]
    direction TB
    M1["Pod"] & M2["Pod"] & M3["Unused space,<br/>you pay for it"] --- MK["One shared kernel"] --- MV["VM in your tenancy"]
  end
  subgraph V["Virtual node"]
    direction TB
    V1["Pod<br/>own kernel"] & V2["Pod<br/>own kernel"] --- VO["Run by Oracle.<br/>You pay for the size of each pod"]
  end
  M ~~~ V
```

**How to read it**

1. On the left you see the machine. It has a fixed size, and the empty part costs money too.
2. On the right there is no machine to see. Each pod is separate and has its own kernel.
3. Agents that must run *on the machine* have no place on the right side. This explains almost every limit in the next section.

### Good and bad fits

| Good fit | Poor fit |
|---|---|
| Stateless APIs and web front ends | Databases that need block volumes |
| Bursty jobs and batch work | Agents that run as DaemonSets |
| Small teams with no node operations | GPU workloads, privileged pods, service mesh |

A common design is a **mixed cluster**: a small managed pool for system services and stateful workloads, and virtual nodes for bursts.

## 6.2 What does not work on virtual nodes

*Time: about 5 min*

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

> **Documentation note about `fsGroup`.** The comparison page lists it as not supported. The newer File Storage page says that virtual nodes do apply `fsGroup` and `fsGroupChangePolicy` to File Storage volumes. Test it before you depend on it.

Because init containers and sidecar injection are missing, many Helm charts need changes. The [comparison page](https://docs.oracle.com/en-us/iaas/Content/ContEng/Tasks/contengcomparingvirtualwithmanagednodes_topic.htm) has the current list.

## 6.3 Pod sizing

*Time: about 10 min*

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

### The calculation, step by step

1. For every container, take the limit. If there is no limit, take the request. If there is neither, take 0.125 OCPU and 0.5 GB.
2. Add up all containers in the pod.
3. Add about 0.25 GB of memory for the system part.
4. Apply the minimum, then round CPU **up to a whole OCPU** and memory **up to a whole GB**.

| Pod | CPU sum | Memory sum | You get and pay for |
|---|---|---|---|
| 250m, 512Mi | 0.125 OCPU | about 0.75 GB | 1 OCPU, 1 GB |
| 1 CPU, 1Gi | 0.5 OCPU | about 1.25 GB | 1 OCPU, 2 GB |
| 2 CPU, 3.5Gi | 1 OCPU | about 3.75 GB | 1 OCPU, 4 GB |
| 3 CPU, 4Gi | 1.5 OCPU | about 4.25 GB | 2 OCPU, 5 GB |

The third row is well sized, and the first wastes most of what it pays for. For AMD shapes the largest pod is 64 OCPUs. Network bandwidth grows by 1 Gbps for each OCPU, from 1 Gbps up to 40 Gbps.

**Example:** two containers with limits of 700m and 800m CPU total 1.5 vCPU, which is 0.75 OCPU, and is rounded up to 1 OCPU.

**Picture: what is billed for a pod?**

```mermaid
flowchart LR
  A["Limits of all<br/>containers"] --> B["Add them up"] --> C["Round up to the<br/>next possible size"] --> D["This size is<br/>reserved and billed"]
  U["Real use:<br/>only 10%"] -.->|"does not count"| D
```

**How to read it**

1. The way starts with what you **write** in the manifest, not with what the pod uses.
2. The dotted arrow shows the usual mistake: a pod that uses little can still cost much.
3. So measure the real use first, then set limits and requests to the same value, a little above it.

## 6.4 Prerequisites

*Time: about 5 min*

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

> **Time:** about 25 min, and 10 min of it is waiting
>
> **What we do:** You create a cluster with virtual nodes in the Console.
>
> **Why:** It shows how little you have to decide when Oracle runs the nodes.
>
> **How:** The wizard, with the node type *Virtual*.
>
> **You are done when:** You saw the network that it creates, and deleted the cluster again.

Kubernetes Clusters > Create cluster > Quick create > Node type **Virtual**. Pick 1 node for a trial account and review the VCN it creates. Delete it afterwards, or skip to Lab 6B.

## 6.6 Lab 6B: Add a virtual node pool to your cluster (CLI)

> **Time:** about 30 min, and 10 min of it is waiting
>
> **What we do:** You add one virtual node to your cluster.
>
> **Why:** You can then compare both kinds of nodes in the same cluster.
>
> **How:** Check the cluster type, choose a place and a pod shape, create the pool.
>
> **You are done when:** `kubectl get nodes -L pool` shows a node with `virtual`.

You need an enhanced cluster. With the `standard` profile you already have one, and can skip the first command. A basic cluster can be upgraded. **The upgrade cannot be undone and the hourly fee starts at once.**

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

**What each line does**

- `source ~/oke-course/env.sh`: loads your settings.
- `oci ce cluster update ... --type ENHANCED_CLUSTER`: changes a basic cluster to an enhanced one. Virtual nodes need this. **You cannot go back**.
- `AD=$(oci iam availability-domain list ... 'data[0].name' ...)`: the name of the first availability domain. It starts with letters that are only for your tenancy, so you must ask for it.
- `oci ce virtual-node-pool create ... --size 1`: one virtual node.
- `--placement-configurations`: where it is: domain, fault domain and subnet.
- `--pod-configuration`: the kind of processor for the pods, and their subnet.
- `--initial-virtual-node-labels`, `--taints`: the label lets pods find the node, and the taint keeps other pods away, because each pod here costs extra.
- `kubectl get nodes -L pool`: `-L` shows the label as an extra column.

The taint keeps ordinary pods away. Only pods that tolerate it can use the paid capacity.

For production use three virtual nodes, one per availability domain or fault domain. Lab 6D shows how.

## 6.7 Lab 6C: Run a workload

> **Time:** about 30 min, and 5 min of it is waiting
>
> **What we do:** You run a web server and a job on the virtual node.
>
> **Why:** Some things you know do not work there, such as `exec`. It is better to learn it here than in production.
>
> **How:** The pod asks for the virtual node with a selector and a toleration.
>
> **You are done when:** You see the page of nginx, and the refused `exec`.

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

**The important lines**

- `nodeSelector: {pool: virtual}`, `tolerations`: the pod wants this node, and may go there. You need both.
- `requests`, `limits`: on virtual nodes you pay for the size of the pod, so always set it on purpose.
- `image: docker.io/library/nginx:alpine`: the full name with registry. Short names fail on OKE.
- `readinessProbe`: the pod gets traffic only when the page answers.

```bash
kubectl apply -f vn-web.yaml
kubectl rollout status deploy/vn-web --timeout=5m
kubectl get pod -l app=vn-web -o wide
kubectl logs deploy/vn-web
kubectl exec deploy/vn-web -- date      # fails: exec is not supported

# Instead of port-forward, use the API server proxy
POD=$(kubectl get pod -l app=vn-web -o jsonpath='{.items[0].metadata.name}')
kubectl proxy --port=8001 & PROXY=$!; sleep 2
curl -s "http://localhost:8001/api/v1/namespaces/default/pods/$POD:80/proxy/" | head -5
kill $PROXY
```

**What each line does**

- `kubectl apply -f vn-web.yaml`, `kubectl rollout status ...`: creates it and waits. The first start takes longer, because the capacity is prepared for this pod.
- `kubectl get pod -l app=vn-web -o wide`: the column `NODE` shows the virtual node.
- `kubectl logs deploy/vn-web`: logs work as usual.
- `kubectl exec deploy/vn-web -- date`: fails on purpose. You see a limit of virtual nodes.
- `POD=$(kubectl get pod ... -o jsonpath='...')`: the exact name of the pod.
- `kubectl proxy --port=8001 & PROXY=$!`: opens a local door to the API server in the background, and remembers its process number (`$!`).
- `curl -s "http://localhost:8001/api/v1/..."`: the API server fetches the page from the pod for you.
- `kill $PROXY`: closes the door.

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

**The important lines**

- `ttlSecondsAfterFinished: 60`: Kubernetes deletes the finished job after 60 seconds. On virtual nodes this saves money.
- `operator: Exists`: the permit is valid for every value of this taint.
- `requests`, `limits`: a small pod is enough for a small job.

Apply it, then watch `kubectl get jobs,pods -w` until Kubernetes removes it.

## 6.8 Lab 6D: A highly available, autoscaled service

> **Time:** about 35 min, and 10 min of it is waiting
>
> **What we do:** You spread a service over three virtual nodes and let it grow by itself.
>
> **Why:** This is the normal reason to pay for virtual nodes: peaks without managing machines.
>
> **How:** More nodes, a rule to spread, an autoscaler and a load balancer.
>
> **You are done when:** Under load the number of pods grows, and the number of nodes stays the same.

This lab needs a Universal Credits limit, or a raised one. A pay-as-you-go account starts with 2 pods per virtual node, so use `minReplicas: 1` and `maxReplicas: 2` there.

**1. Grow the pool to three virtual nodes, spread over the region:**

```bash
VNP_ID=$(oci ce virtual-node-pool list -c "$COMPARTMENT_ID" --cluster-id "$CLUSTER_ID" --query 'data[0].id' --raw-output)
oci ce virtual-node-pool update --virtual-node-pool-id "$VNP_ID" --size 3 --force
kubectl get nodes -l pool=virtual -L topology.kubernetes.io/zone,oci.oraclecloud.com/fault-domain
```

**What each line does**

- `VNP_ID=$(oci ce virtual-node-pool list ...)`: finds the OCID of the pool.
- `oci ce virtual-node-pool update ... --size 3 --force`: two more virtual nodes.
- `kubectl get nodes -l pool=virtual -L ...`: checks in which domain each node is.

If the pool from Lab 6B has only one placement, all three nodes are in the same domain. For real availability, delete the pool and create it with one placement for every availability domain:

```bash
VPLACE=$(oci iam availability-domain list -c "$TENANCY_ID" | \
  jq -c --arg s "$POD_SUBNET" '[.data[] | {availabilityDomain: .name, subnetId: $s}]')
echo "$VPLACE"      # use this value for --placement-configurations
```

**What each line does**

- `VPLACE=$(oci iam availability-domain list ... | jq ...)`: builds the list of places: one entry for each domain, always the same subnet.
- `echo "$VPLACE"`: look at it, then copy it to the create command of Lab 6B.

**2. Spread, autoscale and expose the service:**

```yaml
# vn-ha.yaml
apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata: {name: vn-web}
spec:
  scaleTargetRef: {apiVersion: apps/v1, kind: Deployment, name: vn-web}
  minReplicas: 3
  maxReplicas: 12
  metrics:
    - type: Resource
      resource:
        name: cpu
        target: {type: Utilization, averageUtilization: 60}
---
apiVersion: v1
kind: Service
metadata:
  name: vn-web
  annotations:
    oci.oraclecloud.com/load-balancer-type: "lb"
    service.beta.kubernetes.io/oci-load-balancer-shape: "flexible"
    service.beta.kubernetes.io/oci-load-balancer-shape-flex-min: "10"
    service.beta.kubernetes.io/oci-load-balancer-shape-flex-max: "100"
spec:
  type: LoadBalancer
  selector: {app: vn-web}
  ports: [{port: 80, targetPort: 80}]
```

**The important lines**

- `scaleTargetRef`: which Deployment is changed.
- `minReplicas`, `maxReplicas`: the lower and upper border. The upper one also protects your budget.
- `averageUtilization: 60`: the goal: on average 60 percent of the *requested* CPU.
- `type: LoadBalancer`, `annotations`: orders an OCI load balancer with 10 to 100 Mbps.

```bash
kubectl patch deploy vn-web --type merge -p '{"spec":{"template":{"spec":{"topologySpreadConstraints":[{"maxSkew":1,"topologyKey":"kubernetes.io/hostname","whenUnsatisfiable":"ScheduleAnyway","labelSelector":{"matchLabels":{"app":"vn-web"}}}]}}}}'
kubectl apply -f vn-ha.yaml          # HPA needs Metrics Server, see Module 10
kubectl get pods -l app=vn-web -o wide
kubectl wait svc/vn-web --for=jsonpath='{.status.loadBalancer.ingress[0].ip}' --timeout=5m     # wait for the public address
VN_IP=$(kubectl get svc vn-web -o jsonpath='{.status.loadBalancer.ingress[0].ip}'); curl -s "http://$VN_IP" | head -4
kubectl run load --image=docker.io/library/busybox:1.37 --restart=Never -- sh -c 'while true; do wget -qO- http://vn-web >/dev/null; done'
kubectl get hpa vn-web -w            # Ctrl+C to stop
kubectl delete pod load
```

**What each line does**

- `kubectl patch deploy vn-web --type merge -p '...'`: changes only the given fields. Here: spread the pods over different nodes, if possible.
- `kubectl apply -f vn-ha.yaml`: creates the autoscaler and the public service.
- `kubectl get pods -l app=vn-web -o wide`: check: different names in the column `NODE`.
- `kubectl wait svc/vn-web --for=jsonpath=... --timeout=5m`: waits until OCI has given an address.
- `VN_IP=$(...); curl -s "http://$VN_IP" | head -4`: stores the address and opens the page from outside.
- `kubectl run load ... 'while true; do wget ...; done'`: a pod that calls the service again and again, to create load.
- `kubectl get hpa vn-web -w`: watch how `TARGETS` rises, and `REPLICAS` follows.
- `kubectl delete pod load`: stops the load. The number of pods goes down after some minutes.

**Observe:** no node is added while the number of pods grows. That is the main difference from the Cluster Autoscaler in Module 10.

## 6.9 Managing virtual node pools

*Time: about 10 min*

```bash
oci ce virtual-node-pool list -c "$COMPARTMENT_ID" --query 'data[].{name:"display-name",size:size,id:id}' --output table
oci ce virtual-node-pool update --virtual-node-pool-id <vnp-ocid> --size 2
```

**What each line does**

- `oci ce virtual-node-pool list ...`: name, size and OCID of each pool.
- `oci ce virtual-node-pool update ... --size 2`: changes the number of virtual nodes.

| Property | Can you change it later? |
|---|---|
| Size, labels, taints, placement | Yes |
| Pod shape, pod subnet | For new pods. Recreate the pods to use it |
| Kubernetes version | Follows the control plane automatically |

- Adding virtual nodes raises pod capacity and spread. It does not make existing pods bigger.
- Use the Horizontal Pod Autoscaler. The Cluster Autoscaler is not needed.
- If capacity errors appear, leave `faultDomain` out so OKE can use any fault domain.

### Changing the settings of a virtual node pool

You never upgrade virtual nodes yourself. But if you change a setting of the pool, such as labels or taints, only new virtual nodes get it. Since July 2026 you can **cycle** virtual nodes with the CLI or the API: OKE cordons, drains and replaces them, like managed nodes. You must change at least one setting in the same command. Here, as an example, the display name of the pool:

```bash
oci ce virtual-node-pool update --virtual-node-pool-id <vnp-ocid> --display-name vpool-2 \
  --virtual-node-pool-cycling-details '{"isVirtualNodeCyclingEnabled":true,"maximumSurge":1,"maximumUnavailable":0}'
```

**What each line does**

- `--display-name vpool-2`: the change. At least one setting must be different.
- `--virtual-node-pool-cycling-details '...'`: replace the existing nodes too. `maximumSurge 1` and `maximumUnavailable 0` mean: first add a new one, then remove an old one.
- `oci ce virtual-node-pool update`: does both in one step.

If your OCI CLI does not know the option, update the CLI.

## Common problems

| Symptom | Cause |
|---|---|
| Pool creation fails with an authorization error | One of the policies in 6.4 is missing, or names the wrong compartment |
| Pod stays `Pending` | Missing toleration, trial limit of 2 pods per virtual node, unsupported feature, or no capacity |
| Load balancer backends are critical | Security rules are missing. They are never automatic for virtual nodes |
| Cost is higher than expected | Finished Jobs not deleted, or limits rounded up |

## Key points to remember

*Time: about 5 min*

- Virtual nodes need an enhanced cluster and VCN-native networking.
- You pay for the size you **write** in the manifest, rounded up, and not for the real use. Limits decide, so set limits and requests to the same careful value.
- No DaemonSets and no login to the machine. Use sidecars for logs.
- Check the list of missing features before you decide.
- Several virtual nodes in different domains give high availability.

## Skill check

*Time: about 10 min*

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

*Time: about 5 min*

```bash
for F in vn-web.yaml vn-job.yaml vn-ha.yaml; do
  if [ -f "$F" ]; then kubectl delete -f "$F" --ignore-not-found; fi
done
oci ce virtual-node-pool delete --virtual-node-pool-id <vnp-ocid> --force
```

**What each line does**

- `for F in ...; do if [ -f "$F" ]; then kubectl delete -f "$F" ...; fi; done`: goes through the files and deletes their objects. Files that you never made are skipped.
- `oci ce virtual-node-pool delete ... --force`: deletes the pool. Pods that still run there end, too.

## References

- [Working with virtual nodes](https://docs.oracle.com/en-us/iaas/Content/ContEng/Tasks/contengworkingwithvirtualnodes.htm)
- [Resources allocated to pods on virtual nodes](https://docs.oracle.com/en-us/iaas/Content/ContEng/Tasks/contengvirtualnodepodresourceallocation.htm)
- [Network configuration for virtual nodes](https://docs.oracle.com/en-us/iaas/Content/ContEng/Concepts/contengnetworkconfig-virtualnodes.htm)
