# Module 10: Cluster Administration and Scaling

**Level:** Intermediate to advanced · **Cost:** HPA labs fit Always Free. Add-on management and Karpenter labs need an enhanced cluster · **MyLearn module covered:** 10 (administration, capacity, scaling, DNS)

Previous: [Module 9: Storage](09-storage.md) · [Course home](README.md) · Next: [Module 11: Upgrades](11-upgrades.md)

## What you will be able to do

- Change clusters, node pools and nodes safely
- Use capacity types, reservations and custom cloud-init
- Autoscale pods and nodes
- Manage add-ons and DNS

```bash
source ~/oke-course/env.sh && kubectl config current-context
```

## 10.1 What you can change later

| Can change | Cannot change |
|---|---|
| Name, tags, public API endpoint, endpoint NSGs | VCN, pod network type, pod and service CIDRs |
| Kubernetes version (up only) | Enhanced back to basic |
| Basic to enhanced | GPU pool to non-GPU, or the reverse |
| Node pool size, image, shape, cloud-init, labels | |

> **The most important rule of node pools:** changes to image, shape, SSH key, cloud-init or labels apply only to **new nodes**. Existing nodes keep the old settings until you replace or cycle them.

## 10.2 Lab 10A: Node pools and nodes

```bash
oci ce node-pool get --node-pool-id "$NODE_POOL_ID" \
  --query 'data.{name:name,version:"kubernetes-version",shape:"node-shape",size:"node-config-details".size}'
oci ce node-pool update --node-pool-id "$NODE_POOL_ID" --size 1 --force --wait-for-state SUCCEEDED --wait-for-state FAILED
oci ce node-pool update --node-pool-id "$NODE_POOL_ID" --size 2 --force --wait-for-state SUCCEEDED --wait-for-state FAILED
```

Never delete a pool node with `oci compute instance terminate`. The node pool will replace it. Use:

```bash
NODE=<node-name>
kubectl cordon "$NODE"
kubectl drain "$NODE" --ignore-daemonsets --delete-emptydir-data
oci ce node-pool delete-node --node-pool-id "$NODE_POOL_ID" --node-id <instance-ocid> --is-decrement-size true --force
```

OKE itself also cordons and drains nodes, waiting up to 60 minutes by default. A strict PodDisruptionBudget can block it, and then the pool shows **Needs attention**. Fix the budget, or repeat the action with *force terminate after grace period*.

### Protect applications during maintenance

```yaml
# pdb.yaml
apiVersion: policy/v1
kind: PodDisruptionBudget
metadata: {name: demo, namespace: demo}
spec:
  minAvailable: 1
  selector:
    matchLabels: {app: demo}
```

With one replica and `minAvailable: 1`, a drain can never finish. Run at least two replicas.

### How many node pools?

Make a new pool when nodes must differ: shape, CPU architecture, capacity type, taints, or team. A good production start is a small on-demand **system** pool and one or more **application** pools.

## 10.3 Capacity types

| Type | Meaning | Use |
|---|---|---|
| On-demand | Default | Most workloads |
| Preemptible | Cheaper, but OCI can take it back at any time | Batch, CI, stateless extra replicas |
| Capacity reservation | You pay to guarantee capacity | Critical or seasonal workloads |
| Dedicated host | Isolated physical host | Licensing or compliance |

### Lab 10B: Preemptible pool (paid)

```bash
AD=$(oci iam availability-domain list -c "$TENANCY_ID" --query 'data[0].name' --raw-output)
X86=$(oci ce node-pool-options get --node-pool-option-id "$CLUSTER_ID" \
  --query "data.sources[?contains(\"source-name\",'OKE-${K8S_VERSION#v}') && !contains(\"source-name\",'aarch64') && !contains(\"source-name\",'GPU')].\"image-id\" | [0]" --raw-output)
oci ce node-pool create --cluster-id "$CLUSTER_ID" -c "$COMPARTMENT_ID" --name pool-spot \
  --kubernetes-version "$K8S_VERSION" --node-shape VM.Standard.E4.Flex --node-shape-config '{"ocpus":1,"memoryInGBs":8}' \
  --node-image-id "$X86" --size 1 --cni-type OCI_VCN_IP_NATIVE --pod-subnet-ids "[\"$POD_SUBNET\"]" \
  --placement-configs "[{\"availabilityDomain\":\"$AD\",\"subnetId\":\"$WRK_SUBNET\",\"preemptibleNodeConfig\":{\"preemptionAction\":{\"type\":\"TERMINATE\",\"isPreserveBootVolume\":false}}}]" \
  --wait-for-state SUCCEEDED --wait-for-state FAILED
```

OKE adds the label `oci.oraclecloud.com/oke-is-preemptible=true` and a taint with the same key. A workload must opt in:

```yaml
# fragment
nodeSelector:
  oci.oraclecloud.com/oke-is-preemptible: "true"
tolerations:
  - {key: oci.oraclecloud.com/oke-is-preemptible, operator: Exists}
```

Never make your only pool preemptible.

### Capacity reservations

Create the reservation in Compute, allow OKE to use it, then add `capacityReservationId` to the placement configuration.

```text
Allow service oke to use compute-capacity-reservations in tenancy
Allow any-user to use compute-capacity-reservations in tenancy where request.principal.type = 'nodepool'
```

You pay for reserved capacity even when it is unused.

## 10.4 Lab 10C: Custom cloud-init

Your script **must** run the OKE bootstrap, or the node never joins.

```bash
cat > cloud-init.sh <<'INIT'
#!/bin/bash
curl --fail -H "Authorization: Bearer Oracle" -L0 \
  http://169.254.169.254/opc/v2/instance/metadata/oke_init_script | base64 --decode >/var/run/oke-init.sh
bash /var/run/oke-init.sh --kubelet-extra-args "--register-with-taints=dedicated=batch:NoSchedule"
# Use all of a boot volume larger than the image default
/usr/libexec/oci-growfs -y
INIT
oci ce node-pool update --node-pool-id "$NODE_POOL_ID" --force \
  --node-metadata "{\"user_data\":\"$(base64 -w0 cloud-init.sh)\"}"
```

> **Warning:** new nodes in this pool now have a taint. Use this on a separate pool, or restore the metadata after the lab.

Keep cloud-init small. For large changes, build a custom image. For cluster-wide agents, use a DaemonSet.

On managed nodes, larger boot volumes are not used until you grow the file system. `oci-growfs` above does that.

## 10.5 Scaling overview

```mermaid
flowchart LR
  L["More load"] --> H["HPA: more pods"]
  H --> P{"Pods fit on nodes?"}
  P -->|Yes| D["Done"]
  P -->|No, pods Pending| C["Cluster Autoscaler or Karpenter: more nodes"]
  V["VPA: better requests per pod"] -.-> H
```

| Tool | Changes | Note |
|---|---|---|
| HPA | Number of pods | Needs Metrics Server and resource **requests** |
| VPA | CPU and memory requests | Do not use on the same metric as HPA |
| Cluster Autoscaler | Size of existing node pools | Simple. Works with node pools |
| Karpenter (KPO) | Creates right-sized nodes directly | Flexible shapes, fast, enhanced clusters |

## 10.6 Lab 10D: Metrics Server and HPA

On a basic cluster:

```bash
kubectl apply -f https://github.com/kubernetes-sigs/metrics-server/releases/latest/download/components.yaml
kubectl -n kube-system rollout status deploy/metrics-server
kubectl top nodes; kubectl top pods -A
```

On an enhanced cluster, use the `KubernetesMetricsServer` add-on instead (section 10.10). It needs cert-manager.

```yaml
# hpa.yaml
apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata: {name: demo, namespace: demo}
spec:
  scaleTargetRef: {apiVersion: apps/v1, kind: Deployment, name: demo}
  minReplicas: 2
  maxReplicas: 8
  metrics:
    - type: Resource
      resource:
        name: cpu
        target: {type: Utilization, averageUtilization: 50}
  behavior:
    scaleDown: {stabilizationWindowSeconds: 120}
```

```bash
kubectl apply -f hpa.yaml
kubectl -n demo run load --image=docker.io/library/busybox:1.37 --restart=Never -- \
  sh -c 'for i in 1 2 3 4 5 6; do (while true; do wget -qO- http://demo >/dev/null; done) & done; wait'
kubectl -n demo get hpa demo -w
kubectl -n demo delete pod load
```

The target is a percentage of the **request**, not of the node. For queue length or custom metrics, look at [KEDA](https://keda.sh/).

## 10.7 Lab 10E: Vertical Pod Autoscaler

```bash
git clone --depth 1 https://github.com/kubernetes/autoscaler.git
(cd autoscaler/vertical-pod-autoscaler && ./hack/vpa-up.sh)
```

```yaml
# vpa.yaml
apiVersion: autoscaling.k8s.io/v1
kind: VerticalPodAutoscaler
metadata: {name: demo, namespace: demo}
spec:
  targetRef: {apiVersion: apps/v1, kind: Deployment, name: demo}
  updatePolicy: {updateMode: "Off"}
```

```bash
kubectl apply -f vpa.yaml
kubectl -n demo describe vpa demo        # read the recommendations after a few minutes
```

`"Off"` only recommends. This is the safest and most common use: read the advice, then set requests yourself. The Oracle page shows an old branch (0.8). Use a release that matches your Kubernetes version.

## 10.8 Lab 10F: Cluster Autoscaler add-on (enhanced cluster)

Keep one pool that the autoscaler does **not** manage, for critical pods.

**1. Policy with workload identity:**

```bash
python3 - > ca-policy.json <<PY
import json
grants = ["manage cluster-node-pools", "manage instance-family", "use subnets",
          "read virtual-network-family", "use vnics", "inspect compartments"]
where = ("where ALL {request.principal.type='workload', request.principal.namespace='kube-system', "
         "request.principal.service_account='cluster-autoscaler', request.principal.cluster_id='$CLUSTER_ID'}")
print(json.dumps([f"Allow any-user to {g} in compartment oke-course {where}" for g in grants]))
PY
oci iam policy create -c "$COMPARTMENT_ID" --name oke-cluster-autoscaler --description "Cluster Autoscaler" \
  --statements file://ca-policy.json
```

**2. Add-on.** The value is `min:max:node-pool-ocid`.

```bash
cat > ca.json <<JSON
{"addonName": "ClusterAutoscaler",
 "configurations": [
   {"key": "nodes", "value": "1:3:$NODE_POOL_ID"},
   {"key": "authType", "value": "workload"}]}
JSON
oci ce cluster install-addon --cluster-id "$CLUSTER_ID" --addon-name ClusterAutoscaler \
  --from-json file://ca.json --wait-for-state SUCCEEDED --wait-for-state FAILED
kubectl -n kube-system get pods | grep autoscaler
```

**3. Test** (extra nodes are paid if you pass the free allowance):

```bash
kubectl create deployment big --image=registry.k8s.io/pause:3.10 --replicas=6
kubectl set resources deployment big --requests=cpu=500m
kubectl get pods -w            # some are Pending, then a node is added
kubectl delete deployment big  # nodes are removed after a quiet period
```

Common reasons for no scale-up: pods without requests, the maximum is reached, a service limit, or a node selector that no managed pool satisfies. Do not change the pool size by hand while the autoscaler manages it.

## 10.9 Lab 10G: Karpenter Provider for OCI (paid, advanced)

Karpenter creates the nodes your pods need without node pools. The OCI provider (KPO) became generally available in 2026.

1. Grant the Karpenter service account these permissions with the workload policy pattern above: `manage instance-family`, `manage volumes`, `manage volume-attachments`, `manage virtual-network-family`, `inspect compartments`.
2. Create the dynamic group and `CLUSTER_JOIN` policy from [Module 7](07-self-managed-nodes.md).
3. Install the chart. Pick a chart version that supports your Kubernetes version.

```bash
helm repo add karpenter-provider-oci https://oracle.github.io/karpenter-provider-oci/charts && helm repo update
helm search repo karpenter-provider-oci/karpenter --versions
API_IP=$(oci ce cluster get --cluster-id "$CLUSTER_ID" --query 'data.endpoints."private-endpoint"' --raw-output | cut -d: -f1)
helm install karpenter karpenter-provider-oci/karpenter --namespace karpenter --create-namespace \
  --version <chart-version> \
  --set settings.clusterCompartmentId="$COMPARTMENT_ID" --set settings.vcnCompartmentId="$COMPARTMENT_ID" \
  --set settings.apiserverEndpoint="$API_IP" --set settings.ociVcnIpNative=true
```

```yaml
# karpenter.yaml
apiVersion: karpenter.sh/v1
kind: NodePool
metadata: {name: general}
spec:
  template:
    spec:
      expireAfter: 720h
      nodeClassRef: {group: oci.oraclecloud.com, kind: OCINodeClass, name: general}
      requirements:
        - {key: karpenter.sh/capacity-type, operator: In, values: [on-demand]}
        - {key: oci.oraclecloud.com/instance-shape, operator: In, values: [VM.Standard.E4.Flex, VM.Standard.E5.Flex]}
  disruption:
    consolidationPolicy: WhenEmpty
    consolidateAfter: 10m
  limits: {cpu: 16, memory: 64Gi}
---
apiVersion: oci.oraclecloud.com/v1beta1
kind: OCINodeClass
metadata: {name: general}
spec:
  shapeConfigs:
    - {ocpus: 1, memoryInGbs: 8}
    - {ocpus: 2, memoryInGbs: 16}
  volumeConfig:
    bootVolumeConfig:
      imageConfig: {imageType: OKEImage, imageId: "<oke-image-ocid>"}
  networkConfig:
    primaryVnicConfig:
      subnetConfig: {subnetId: "<worker-subnet-ocid>"}
```

This minimal node class matches flannel clusters. For VCN-native clusters you must also describe the pod VNICs. See the [OCINodeClass guide](https://github.com/oracle/karpenter-provider-oci/blob/main/docs/guide/ocinodeclass.md). Always set `limits`, because without them a bug in a deployment can create an unlimited bill.

**Choosing:** use Cluster Autoscaler for a few predictable pools. Use Karpenter for varied workloads, many shapes, or cost optimization. Do not let both manage the same nodes.

## 10.10 Add-ons

| Type | Examples |
|---|---|
| Essential | CoreDNS, kube-proxy, the CNI plugin |
| Optional | Certificate Manager, Cluster Autoscaler, Istio, Metrics Server, Native Ingress Controller, NVIDIA and AMD GPU components, Database Operator, WebLogic Operator |

On enhanced clusters Oracle can **update add-ons automatically**, or you can pin a version. On basic clusters you cannot manage them in this way.

```bash
oci ce addon-option list --kubernetes-version "$K8S_VERSION" --query 'data[].name'
oci ce cluster list-addons --cluster-id "$CLUSTER_ID" --query 'data[].{name:name,state:"lifecycle-state",version:"current-installed-version"}' --output table
oci ce cluster install-addon --cluster-id "$CLUSTER_ID" --addon-name CertManager
oci ce cluster disable-addon --cluster-id "$CLUSTER_ID" --addon-name ClusterAutoscaler --is-remove-existing-add-on true --force
```

Pinning gives control, but the version falls out of support. Put a calendar reminder on every pinned add-on. Check add-on names with the first command, since the CLI is case-sensitive.

## 10.11 Lab 10H: DNS

**Forward a private domain** to your own DNS server:

```yaml
# coredns-custom.yaml
apiVersion: v1
kind: ConfigMap
metadata: {name: coredns-custom, namespace: kube-system}
data:
  corp.server: |
    corp.example.com {
        forward . 10.1.0.53
    }
```

```bash
kubectl apply -f coredns-custom.yaml
kubectl delete pod -n kube-system -l k8s-app=kube-dns
kubectl run dns --rm -it --restart=Never --image=docker.io/library/busybox:1.37 -- nslookup kubernetes.default.svc.cluster.local
```

Do not edit the main `coredns` ConfigMap. OKE overwrites it. Keys must end in `.server`.

**ExternalDNS** creates records in OCI DNS from Services and Ingresses. **NodeLocal DNSCache** reduces latency and CoreDNS load in big clusters.

## 10.12 Namespaces, quotas and defaults

Shared clusters need limits, or one team can use everything.

```yaml
# quota.yaml
apiVersion: v1
kind: ResourceQuota
metadata: {name: team, namespace: demo}
spec:
  hard: {requests.cpu: "2", requests.memory: 4Gi, limits.memory: 8Gi, pods: "20", services.loadbalancers: "1", persistentvolumeclaims: "2"}
---
apiVersion: v1
kind: LimitRange
metadata: {name: defaults, namespace: demo}
spec:
  limits:
    - type: Container
      defaultRequest: {cpu: 50m, memory: 64Mi}
      default: {memory: 256Mi}
```

`services.loadbalancers` is a simple and effective cost control.

## Skill check

1. You update the image of a node pool. What happens to running nodes?
2. HPA shows `<unknown>` for CPU. Name two causes.
3. Why keep a node pool outside the Cluster Autoscaler?
4. What must every custom cloud-init script do?
5. A drain never completes. What do you check?
6. Which ConfigMap do you use to customize CoreDNS?
7. Which capacity type can be taken away at any time?

<details>
<summary>Answers</summary>

1. Nothing. Only new or cycled nodes use the new image.
2. Metrics Server is missing, or the containers have no CPU request.
3. So critical pods, including the autoscaler, always have a place to run.
4. Fetch and run the OKE init script.
5. PodDisruptionBudgets, pods without a controller, and pods with local data.
6. `coredns-custom`.
7. Preemptible.

</details>

## References

- [Modifying node pools](https://docs.oracle.com/en-us/iaas/Content/ContEng/Tasks/contengmodifyingnodepool.htm)
- [Cloud-init scripts](https://docs.oracle.com/en-us/iaas/Content/ContEng/Tasks/contengusingcustomcloudinitscripts.htm)
- [Capacity types](https://docs.oracle.com/en-us/iaas/Content/ContEng/Tasks/contengmanagingcapacitytypes.htm)
- [Cluster Autoscaler](https://docs.oracle.com/en-us/iaas/Content/ContEng/Tasks/contengusingclusterautoscaler.htm)
- [Karpenter Provider for OCI](https://docs.oracle.com/en-us/iaas/Content/ContEng/Tasks/conteng-kpo.htm)
- [Cluster add-ons](https://docs.oracle.com/en-us/iaas/Content/ContEng/Tasks/contengintroducingclusteraddons.htm)
- [Configuring DNS](https://docs.oracle.com/en-us/iaas/Content/ContEng/Tasks/contengconfiguringdnsserver.htm)
