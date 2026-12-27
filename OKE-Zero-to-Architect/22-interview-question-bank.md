# Module 22: Interview Question Bank

**Level:** Fresher to architect · **Cost:** Free

Previous: [Module 21: MyLearn map and references](21-mylearn-map-and-references.md) · [Course home](README.md) · Next: [Module 23: Scenario questions](23-interview-scenarios.md)

200 original questions with model answers, from the topics of this course. They are not collected from real companies.

## Learning objectives

After this module you can:

- Answer the typical Docker, Kubernetes, OCI and OKE questions in clear words
- Give a short answer first, and go deeper when asked
- Avoid the answers that show missing understanding

## Time plan

**Total time.** First round: **6 h 50 min** in 5 sessions

| Part | Time | Round | Session |
|---|---|---|---|
| How to use this module | 5 min | First | 1 |
| Part 1: Linux, networks and containers (1 to 35) | 1 h 10 min | First | 1 |
| Part 2: Kubernetes core (36 to 90) | 1 h 50 min | First | 2 |
| Part 3: OCI and OKE (91 to 140) | 1 h 40 min | First | 3 |
| Part 4: Operations, delivery and security (141 to 185) | 1 h 30 min | First | 4 |
| Part 5: Behaviour and motivation (186 to 200) | 30 min | First | 5 |
| Key points to remember | 5 min | First | 5 |

The times are estimates for a first try. [How to use them](README.md#how-much-time-you-need).

## How to use this module

*Time: about 5 min*

**Levels:** 🟢 fresher · 🔵 two to five years · 🟠 senior · 🔴 architect. If you apply for a level, you must also know the levels below it.

**Give an answer in three steps.** This works for almost every technical question:

1. **What** it is, in one sentence.
2. **Why** it exists: the problem it solves.
3. **Experience**: how you used it, one limit, or one mistake people make.

*Example. "What is a readiness probe?"*

> "It is a check that tells Kubernetes if a pod can receive traffic. Without it, users get errors while a pod is still starting. In my lab I left it out, and a rolling update lost requests. Unlike a liveness probe, it does not restart the container."

**Practise aloud.** Cover the answer, speak for one minute, then compare. Reading is not practising.

**If you do not know:** say so, and show how you would find out. "I have not used that. I would look first at ... because ..." is a good answer. An invented answer is the worst one.

In the answers, **Follow-up** is a likely next question, and **Trap** is a common wrong answer.

## Part 1: Linux, networks and containers (1 to 35)

*Time: about 1 h 10 min*

**1. 🟢 What is a process?**
A running program with its own process ID and memory. **Follow-up:** *What is PID 1 in a container?* The program that you started. If it ends, the container ends.

**2. 🟢 What is the difference between TCP and UDP?**
TCP makes a connection and guarantees order and delivery. UDP sends without checking, and is faster. DNS normally uses UDP, and web traffic mostly TCP.

**3. 🟢 How many addresses has a `/24`?**
256, because 8 bits are free. In an OCI subnet 253 are usable, because OCI reserves three. **Trap:** saying that a larger number means a larger network.

**4. 🟢 What happens when you type a URL in the browser?**
DNS gives an address, the browser opens a TCP connection to port 443, TLS is agreed and the certificate checked, the HTTP request is sent, a load balancer passes it to a server, and the response comes back.

**5. 🟢 What is the difference between "connection refused" and a timeout?**
Refused: the host answered, but nothing listens on that port. Timeout: no answer, usually a firewall or route.

**6. 🟢 What is a container?**
A process that is isolated with kernel features and started from an image with everything it needs. It shares the kernel of the host. **Trap:** "a small VM".

**7. 🟢 Container or virtual machine: what are the differences?**
A VM has its own OS and kernel, a container shares the host's kernel. Containers are smaller and start faster. VMs isolate more strongly.

**8. 🟢 What is the difference between an image and a container?**
The image is the read-only template. The container is a running instance with a thin writable layer.

**9. 🟢 What is a Dockerfile?**
A text file with the steps to build an image. Instructions that change files create layers.

**10. 🟢 `CMD` or `ENTRYPOINT`?**
`ENTRYPOINT` is the program, `CMD` its default arguments. Arguments of `docker run` replace `CMD`, but are added to `ENTRYPOINT`.

**11. 🟢 `COPY` or `ADD`?**
Use `COPY`. `ADD` can also unpack local archives and load URLs, which is harder to foresee.

**12. 🟢 Does `EXPOSE` publish a port?**
No. It is documentation. `-p` publishes.

**13. 🟢 How do you keep data when a container is removed?**
With a volume or a bind mount. The writable layer is deleted with the container.

**14. 🟢 What is a registry?**
A server that stores and delivers images, such as Docker Hub or OCIR.

**15. 🔵 Which kernel features make containers possible?**
Namespaces limit what a process *sees*, cgroups limit what it *uses*, and union filesystems stack the layers. Capabilities, seccomp and SELinux reduce its rights.

**16. 🔵 How do you make an image smaller?**
Small base image, multi-stage build, `.dockerignore`, no build tools or package cache in the final image. **Follow-up:** *Why does deleting a file in a later layer not help?* The older layer still contains it.

**17. 🔵 How does the build cache work?**
A layer is reused if the instruction and its files have not changed. After the first change, all later layers are built again. So copy the dependency list first, and the source code later.

**18. 🔵 Tag or digest?**
A tag is a movable name. A digest is calculated from the content and never changes. Use digests, or unique tags, in production.

**19. 🔵 Why is `latest` a bad idea in production?**
You do not know what is running, nodes can run different contents, and a rollback has no clear target.

**20. 🔵 A container exits at once. How do you find out why?**
`docker ps -a` for the exit code, `docker logs`, then start it with a shell as entrypoint. Typical reasons: the main process ended, a setting is missing, or the CPU architecture is wrong.

**21. 🔵 What does exit code 137 mean?**
128 + 9: killed by SIGKILL. Often the memory limit, but also a stop that took longer than the grace period. **Trap:** saying that it is always OOM. Check the reason `OOMKilled`.

**22. 🔵 Why should a container not run as root?**
If somebody breaks out of the container, root inside can mean far more power on the host. It also breaks the restricted Pod Security level.

**23. 🔵 How do you handle a password during a build?**
With a BuildKit secret mount, never with `ARG`, `ENV` or `COPY`. Those stay in the image or its history.

**24. 🔵 How do you build for x86 and Arm?**
`docker buildx build --platform linux/amd64,linux/arm64`. The registry stores an index that points to one image for each architecture. The node takes the right one.

**25. 🔵 What is OCI in the container world?**
Open Container Initiative: the standards for image, runtime and distribution. It has nothing to do with Oracle Cloud Infrastructure. Saying this difference aloud avoids confusion in an Oracle interview.

**26. 🔵 Docker is no longer the runtime in Kubernetes. Do Docker images still work?**
Yes. Kubernetes removed *dockershim* in version 1.24. The image format is a standard, so CRI-O and containerd run the same images. OKE uses CRI-O.

**27. 🔵 What is a distroless image?**
An image with only the application and its runtime, without shell or package manager. Less to attack, harder to debug. Use ephemeral debug containers.

**28. 🔵 What is the difference between a bridge and a host network?**
Bridge: the container has its own address and needs published ports. Host: it uses the network of the host directly.

**29. 🟠 A program in a container does not react to `docker stop` and is killed after ten seconds. Why?**
The process does not handle SIGTERM, or it is a child of a shell that does not pass the signal on. Use the exec form `["program"]`, or a small init such as `tini`.

**30. 🟠 How do you secure the supply chain of an image?**
Trusted base images by digest, scanning in the pipeline and later in the registry, an SBOM, a signature, and a rule in the cluster that only admits signed images.

**31. 🟠 How do CPU limits work in the kernel?**
The process gets a quota for each short period. If it is used up, the process waits until the next period. This is throttling, and shows as latency although the average CPU looks low.

**32. 🟠 `free -m` in a container shows the memory of the whole host. Why does that matter?**
Some tools read host values, not cgroup limits. Old runtimes sized their heap from it and were killed. Modern Java, for example, reads the cgroup limits.

**33. 🟠 How would you debug a network problem without tools in the image?**
From the node or with a debug container in the same network namespace: check addresses and routes, DNS, then the port, then the application.

**34. 🟠 When would you *not* use containers?**
For software that needs its own kernel or special licensing, for a very simple application on one server, or for a large database that a managed service runs better.

**35. 🟠 What is a mutable infrastructure, and why avoid it?**
Servers that are changed in place, so each becomes different. Immutable infrastructure replaces them from an image, which makes every state repeatable. Containers and node cycling follow this idea.

## Part 2: Kubernetes core (36 to 90)

*Time: about 1 h 50 min*

**36. 🟢 What is Kubernetes, and why do we need it?**
A platform that runs containers on many machines. You declare the desired state, and it places, repairs, connects, scales and updates.

**37. 🟢 Name the control plane components.**
API server (entry), etcd (state), scheduler (chooses nodes), controller manager (control loops) and cloud controller manager (cloud resources).

**38. 🟢 What runs on a worker node?**
kubelet, a container runtime, kube-proxy and the CNI plugin.

**39. 🟢 What is a pod?**
The smallest unit you deploy: one or more containers that share network and volumes and are always on the same node.

**40. 🟢 Why not run containers directly, without pods?**
Some containers need a close helper. The pod gives them a shared address and life cycle.

**41. 🟢 What is a Deployment?**
It keeps a number of equal pods and controls updates and rollbacks through ReplicaSets.

**42. 🟢 What does a ReplicaSet do?**
It keeps the number of pods of **one** version. You normally do not create it yourself.

**43. 🟢 What is a Service?**
A stable name and address for a changing group of pods, selected by labels.

**44. 🟢 Which Service types do you know?**
ClusterIP, NodePort, LoadBalancer and ExternalName. Headless is a ClusterIP Service with `clusterIP: None`.

**45. 🟢 What are labels and selectors?**
Labels are key-value marks on objects. Selectors find objects by them. Services and Deployments use them to find their pods. **Follow-up:** *And annotations?* Extra information for tools, not for selecting.

**46. 🟢 What is a namespace?**
A logical part of a cluster for names, rights and quotas. **Trap:** "it isolates the network". It does not, without network policies.

**47. 🟢 ConfigMap or Secret?**
ConfigMap for normal settings, Secret for confidential ones. A Secret is only base64 encoded, so protect it with RBAC and encryption.

**48. 🟢 How do you see why a pod does not start?**
`kubectl get pods`, `kubectl describe pod` with its events, then `kubectl logs`, with `--previous` after a crash.

**49. 🟢 What is the difference between `kubectl create` and `kubectl apply`?**
`create` makes a new object and fails if it exists. `apply` creates or changes it to match the file, so it can be repeated.

**50. 🟢 What is a DaemonSet?**
It runs one pod on every node, or on selected nodes. Use it for log agents, CNI and monitoring.

**51. 🟢 Job or CronJob?**
A Job runs until it is finished. A CronJob creates Jobs on a schedule.

**52. 🟢 How do you scale a Deployment?**
`kubectl scale`, a changed `replicas` value in Git, or automatically with an HPA.

**53. 🔵 What happens after `kubectl apply -f deployment.yaml`?**
kubectl sends it to the API server. It checks identity, rights and admission, and stores it in etcd. The Deployment controller creates a ReplicaSet, which creates pods. The scheduler binds each pod to a node. The kubelet lets CRI-O pull and start it, and CNI gives an address. When it is ready, it is added to the EndpointSlice of the Service.

**54. 🔵 Which three probes exist?**
Startup: has it started? The others wait for it. Readiness: may it get traffic? Liveness: must it be restarted?

**55. 🔵 Why should a liveness probe not check the database?**
If the database is down, all pods restart, although this does not help. One failure becomes two.

**56. 🔵 Requests or limits?**
The scheduler uses requests to choose a node. The kernel enforces limits: too much CPU is throttled, too much memory is killed.

**57. 🔵 What are the QoS classes?**
*Guaranteed*: requests equal limits for CPU and memory in all containers. *Burstable*: some requests or limits. *BestEffort*: none. Under memory pressure on the node, BestEffort pods and those above their requests are at risk first.

**58. 🔵 How does a rolling update work?**
A new ReplicaSet grows while the old one shrinks, within `maxSurge` and `maxUnavailable`. It continues only when new pods are ready.

**59. 🔵 How do you roll back?**
`kubectl rollout undo deployment/x`, or with GitOps by reverting the commit. **Trap:** it does not undo database changes.

**60. 🔵 Deployment or StatefulSet?**
StatefulSet if each pod needs a fixed name, an own volume or an order. Deployment for equal, stateless pods. **Trap:** "a StatefulSet replicates the data". The database must do that.

**61. 🔵 What is a headless Service for?**
DNS returns the addresses of the pods instead of one virtual address. StatefulSets use it so that you can reach `db-0` directly.

**62. 🔵 Explain `port`, `targetPort` and `nodePort`.**
`port` is on the Service, `targetPort` on the container, `nodePort` on each node.

**63. 🔵 What does kube-proxy do?**
It writes rules on each node that send traffic for a Service address to a ready pod. Normal traffic does not pass through the kube-proxy process itself.

**64. 🔵 How does DNS work in the cluster?**
Pods ask CoreDNS. `web` in the same namespace, `web.shop` from another one, and `web.shop.svc.cluster.local` as the full name.

**65. 🔵 Taints and tolerations, or node affinity?**
A taint keeps pods away from a node, and a toleration permits an exception. Affinity attracts. For dedicated nodes you need both.

**66. 🔵 What is a PodDisruptionBudget?**
A minimum of available pods during *voluntary* disruptions, such as a drain. It does not help against a crashed node.

**67. 🔵 What do `cordon` and `drain` do?**
Cordon stops new pods on a node. Drain also evicts the existing ones, and respects PDBs.

**68. 🔵 What is an init container?**
It runs to the end before the main containers start, for example to wait for something or to prepare files.

**69. 🔵 What is a sidecar?**
A helper container next to the main one. Native sidecars are init containers with `restartPolicy: Always`. They start before the application and stop after it.

**70. 🔵 PV, PVC, StorageClass: how do they work together?**
The PVC is a request. The StorageClass says how to create storage. The CSI driver creates it, and the PV represents it.

**71. 🔵 Which access modes exist?**
RWO: one node. RWX: many nodes. ROX: many nodes, read only. RWOP: one pod. **Trap:** "RWO means one pod". Several pods on the same node can use it.

**72. 🔵 How does an HPA work?**
It compares a metric with a target and calculates: desired = ceil(current × value ÷ target). For CPU it uses the percentage of the *request*, so requests must exist, and Metrics Server too.

**73. 🔵 HPA, VPA, Cluster Autoscaler?**
More pods, bigger pods, more nodes. Do not let HPA and VPA work on the same CPU or memory metric.

**74. 🔵 What is Ingress?**
Rules for HTTP routing by host and path. It needs a controller. The Gateway API is the newer standard, with separate objects for platform team (Gateway) and application team (HTTPRoute).

**75. 🔵 What is Helm?**
A package manager for Kubernetes. A chart holds templates, and values change them. A release can be upgraded and rolled back.

**76. 🔵 Helm or Kustomize?**
Helm: templates and packages, good for software you share. Kustomize: patches over plain YAML, good for small differences between environments.

**77. 🔵 What is RBAC?**
Roles list allowed verbs on resources. Bindings give them to users, groups or service accounts. Rights only add up. There is no "deny".

**78. 🔵 What is a ServiceAccount?**
The identity of a pod for the Kubernetes API. On OKE it is also the basis of workload identity.

**79. 🔵 A pod is `Pending`. What are the reasons?**
Too few free requests, taints, node selector or affinity, a PVC that cannot be bound, or no free pod address. The scheduler's event says which.

**80. 🔵 `CrashLoopBackOff`: is that the error?**
No. It is the waiting time between restarts. The real reason is in the logs and the exit code.

**81. 🟠 How does the scheduler choose a node?**
It filters nodes that cannot run the pod, then scores the others and takes the best one. With higher priority a pod can also displace others (preemption).

**82. 🟠 What is etcd, and why an odd number of members?**
A consistent key-value store with the Raft algorithm. A majority must agree. Three members survive one failure, and four also only one. So the fourth adds cost and no safety.

**83. 🟠 How do you get zero downtime in a deployment?**
Two or more replicas, a correct readiness probe, `maxUnavailable: 0`, a `preStop` delay so that load balancers notice, handling of SIGTERM, a PDB, and database changes that work with both versions.

**84. 🟠 Why can a pod receive traffic *after* SIGTERM?**
Removal from the endpoints and the signal happen at the same time. Rules on nodes and load balancers need a moment. A short `preStop` sleep covers this gap.

**85. 🟠 What are admission controllers?**
Checks after authentication and authorization, before storing. Mutating ones change the object, validating ones accept or refuse. **Follow-up:** *What is the danger of webhooks?* If the webhook is down with `failurePolicy: Fail`, nobody can create objects.

**86. 🟠 What is a CRD, and what is an operator?**
A CRD adds an object type. An operator is a controller that acts on it with special knowledge, for example how to back up a database.

**87. 🟠 Why did a namespace stay in `Terminating`?**
An object in it has a finalizer whose controller no longer runs, or an API service is unavailable. Find the object and repair the reason. Removing finalizers by force can leave cloud resources behind.

**88. 🟠 How do you distribute pods over zones?**
With `topologySpreadConstraints` on the zone label, and on fault domains or host names. Pod anti-affinity is an alternative, but stricter and slower in large clusters.

**89. 🟠 Should you set CPU limits?**
There are two opinions. Without limits, free CPU is used and there is no throttling. With limits, the behaviour is predictable and tenants are fair. My rule: always requests, always a memory limit, and CPU limits for shared clusters or Guaranteed pods.

**90. 🟠 What happens if the control plane is down?**
Running pods continue, and Services keep working with the last known rules. But nothing is scheduled, repaired or changed.

## Part 3: OCI and OKE (91 to 140)

*Time: about 1 h 40 min*

**91. 🟢 What is a region, an availability domain and a fault domain?**
Region: a location. AD: one or more isolated data centres in it. FD: a group of hardware inside an AD, always three.

**92. 🟢 What is a compartment?**
A logical container for resources, with its own policies, quotas and budgets.

**93. 🟢 Read this policy: `Allow group Dev to use clusters in compartment lab`.**
Members of Dev can work with existing clusters in that compartment. They cannot create or delete them. For work *inside* the cluster they also need RBAC.

**94. 🟢 What is OKE?**
Oracle's managed Kubernetes. Oracle runs the control plane, and you run the nodes and applications.

**95. 🟢 Which node types does OKE have?**
Managed, virtual and self-managed. Karpenter can also create nodes.

**96. 🟢 What is OCIR?**
The private container registry of OCI. You log in with an auth token.

**97. 🟢 Security list or NSG?**
A security list applies to a subnet, an NSG to selected VNICs. If both exist, traffic is allowed when *either* permits it. **Trap:** thinking that both must allow it.

**98. 🟢 Internet gateway, NAT gateway, service gateway?**
In both directions for public subnets; outgoing only for private ones; private access to Oracle services.

**99. 🔵 Basic or enhanced cluster?**
Enhanced adds virtual nodes, self-managed nodes, workload identity, add-on management, node cycling and an SLA, for an hourly fee. Production is normally enhanced. An enhanced cluster cannot be changed back to basic.

**100. 🔵 Which subnets does an OKE cluster need?**
API endpoint, workers, load balancers, pods for VCN-native networking, and often one for a bastion. Only load balancers must be public, if at all.

**101. 🔵 Which ports are needed between nodes and control plane?**
Nodes and pods to the endpoint: TCP 6443 and 12250. Endpoint to nodes: TCP 10250 for the kubelet. **Follow-up:** *`get pods` works, `logs` does not?* 10250 is blocked.

**102. 🔵 VCN-native or flannel?**
VCN-native: pods have VCN addresses, are directly reachable, work with NSGs, and are needed for virtual nodes. It uses many addresses. Flannel: an overlay that saves VCN addresses, but is less visible for the network team. The choice is permanent.

**103. 🔵 How many pods fit on a VCN-native node?**
In the standard setup, one VNIC is for the node, and each other gives up to 31 pods: `MIN((VNICs − 1) × 31, 256)`. A shape with 4 VNICs has 93.

**104. 🔵 How does `kubectl` log in to OKE?**
The kubeconfig calls `oci ce cluster generate-token`. The OCI CLI signs a request and returns a short token. OKE maps it to the IAM user and groups. The action is allowed if IAM **or** RBAC permits it: `manage clusters` in IAM is enough for everything, and with `use clusters` the RBAC roles decide.

**105. 🔵 A user has `manage clusters`. What can the user do inside?**
`manage` gives full administrator rights in the cluster, also without an RBAC role. With `use clusters` or less, RBAC roles are needed.

**106. 🔵 How does a pod read a bucket without a key?**
With workload identity. The policy names cluster OCID, namespace and service account, and the SDK uses the OKE workload provider. It needs an enhanced cluster. **Trap:** instance principals for everything. Then every pod on the node has the right.

**107. 🔵 How does OKE create a load balancer?**
The cloud controller manager sees a Service of type LoadBalancer and creates it through the OCI API. Annotations set the type, shape, subnet, TLS and more.

**108. 🔵 Load Balancer or Network Load Balancer?**
LB: proxy for HTTP and TCP, with TLS termination and routing. NLB: works on layer 3/4, for TCP and UDP, very low latency, can keep the client address.

**109. 🔵 How do you see the real client address?**
With HTTP on the OCI Load Balancer, in the header `X-Forwarded-For`. With an NLB, by source preservation, usually with `externalTrafficPolicy: Local`.

**110. 🔵 Someone changed the load balancer in the Console, and the change is gone. Why?**
The controller compared it with the Service and corrected it. Change the Service, not the load balancer.

**111. 🔵 Which storage classes would you use on OKE?**
`oci-bv` for one writer, File Storage for shared access, and Object Storage through the API for files. The smallest block volume is 50 GB.

**112. 🔵 Why does a pod not start in another AD with its block volume?**
A block volume lives in one AD. `WaitForFirstConsumer` creates it where the pod is first scheduled. After that the pod is tied to this AD.

**113. 🔵 How do you reach a private cluster?**
OCI Bastion with a port-forwarding session, a VPN or FastConnect, a jump host in the VCN, or Cloud Shell with private network access.

**114. 🔵 What are virtual nodes?**
Serverless nodes run by Oracle. You pay a fee for each node and the CPU and memory reserved for each pod (its limits, rounded up). No DaemonSets, no GPU, no block volumes, no access to the host.

**115. 🔵 When do you choose self-managed nodes?**
For things that pools cannot do, such as RDMA cluster networks or a special OS preparation. You must upgrade and replace them yourself.

**116. 🔵 How do you upgrade an OKE cluster?**
Control plane first, one minor version at a time, then the nodes by cycling or a new pool. Before that: removed APIs, add-ons, PDBs and a test cluster. The control plane cannot go back.

**117. 🔵 How does cluster autoscaling work on OKE?**
The Cluster Autoscaler changes the size of node pools when pods are Pending or nodes are underused. Karpenter chooses shapes itself and creates nodes directly.

**118. 🔵 What are OKE add-ons?**
Software such as CoreDNS, kube-proxy, the CNI plugin or the autoscaler, which OKE installs. On enhanced clusters you can choose versions and settings.

**119. 🔵 Where do you see who deleted a cluster?**
In OCI Audit. For objects *inside* the cluster, look at the Kubernetes API audit events, which OKE also sends there.

**120. 🔵 How do you control cost in a lab tenancy?**
Compartment quota as a hard limit, budget for alerts, tags, small shapes, and a clean-up routine. A budget alone stops nothing.

**121. 🔵 A pod cannot pull from OCIR. What do you check?**
Full image name with region and namespace, the pull secret in the **same namespace**, the auth token and the user name format, the policy, the route to the service gateway, and the CPU architecture.

**122. 🟠 How would you plan the addresses for 100 nodes with 60 pods each?**
Workers: 100 plus upgrade reserve, so `/24`. Pods: 6,000 now, and doubled for growth 12,000: `/18` with 16,384. Services: `10.96.0.0/16`, without overlap. Then check VNICs of the shape: 60 pods need at least 3 VNICs.

**123. 🟠 The pod subnet is full. What now?**
At once: remove unused pods and nodes. Then add a CIDR block to the subnet, or a new node pool with another pod subnet. In the long term: better address planning.

**124. 🟠 How do you isolate teams on one cluster?**
Namespaces, RBAC by IAM group, quotas and limit ranges, default-deny network policies, restricted Pod Security, own node pools with taints if needed. For hostile tenants use separate clusters or virtual nodes.

**125. 🟠 Network policies have no effect on your cluster. Why?**
The CNI plugin must enforce them. On OKE you need an engine such as Calico for this. Without it, the objects exist but do nothing.

**126. 🟠 How are Kubernetes secrets protected in OKE?**
etcd is encrypted at rest with a key from Oracle, or with your Vault key if you chose it when creating the cluster. In addition: RBAC, no secrets in Git, and external secrets from Vault.

**127. 🟠 How do you make sure that only your own images run?**
Sign images in OCIR with a Vault key, and turn on image verification for the cluster. For more detailed rules use a policy tool. Plan the *break glass* way and an alarm for it.

**128. 🟠 How do you update 200 nodes without interruption?**
Node cycling with a small surge, or a new pool for each group. First a canary pool. PDBs, several replicas, service limits for extra nodes, and a stop criterion on error rates.

**129. 🟠 What is `externalTrafficPolicy: Local` good for, and what is the risk?**
It keeps the client address and saves one hop. But only nodes with a local pod get traffic, so a bad distribution of pods gives unequal load.

**130. 🟠 How do you find a missing network rule?**
From the symptom to the path: which source, which target, which port? Then Network Path Analyzer for routes and rules, VCN flow logs for rejected packets, and a test from a pod.

**131. 🟠 What do preemptible nodes need?**
Workloads that tolerate a stop with short notice: jobs with checkpoints, stateless copies. Never only copies of important services. Combine them with a small on-demand pool.

**132. 🟠 When does a reserved capacity make sense?**
For disaster recovery, large events or GPUs, when you must get the machines at that moment. You also pay for unused reservations, although at a different rate.

**133. 🟠 What is different about GPU nodes on OKE?**
Special images with drivers, a device plugin, taints, service limits that start low, high cost, and long image pulls. Large training needs RDMA cluster networks.

**134. 🟠 How does an operator like OSOK help?**
It lets you describe OCI services, such as a MySQL DB System, as Kubernetes objects. Good for self-service. The risk: whoever can delete the object may delete the database, so limit RBAC.

**135. 🔴 When would you advise against OKE?**
One small application without growth, no Kubernetes knowledge in the team, or only events and functions. Container Instances, Functions or a VM are cheaper to operate.

**136. 🔴 One large cluster or many small ones?**
Few clusters: better use of machines, less work. Many: smaller blast radius, separate upgrades, clear compliance. A common result: separate production and non-production, one cluster per region, namespaces for teams.

**137. 🔴 How do you design high availability in a region with one AD?**
Spread over three fault domains, keep reserve capacity, use managed databases with standby, and a second region for a failure of the whole AD. Say openly that fault domains do not protect against that.

**138. 🔴 Design disaster recovery with RTO one hour and RPO five minutes.**
Second region with a warm standby from the same Terraform, GitOps for objects, images in both registries, database replication with a measured lag under five minutes, DNS failover, a runbook, and regular tests. Backups alone cannot give this RPO.

**139. 🔴 How do you reduce the bill of an OKE platform?**
Measure first by tag and namespace. Then right-size requests, autoscale to real load, use Arm where images allow, preemptible capacity for jobs, one Gateway instead of many load balancers, delete unused volumes, and turn off test clusters at night.

**140. 🔴 How do you move 50 applications from VMs to OKE?**
Group them: move as they are, change, or leave. Start with a stateless one of low risk. Build the platform (landing zone, pipeline, observability) before the second. Keep databases outside. Move traffic step by step by DNS or load balancer weight, with a way back.

## Part 4: Operations, delivery and security (141 to 185)

*Time: about 1 h 30 min*

**141. 🟢 What is CI/CD?**
Automatic building and testing of each change, and automatic delivery of tested versions.

**142. 🟢 What is infrastructure as code?**
The infrastructure is described in files, stored in Git, and created by a tool such as Terraform.

**143. 🟢 Metrics, logs, traces?**
Numbers over time, text records of events, and the path of one request through the services.

**144. 🟢 What does least privilege mean?**
Everybody and every program gets only the rights that the work needs.

**145. 🟢 What is a vulnerability scan?**
A comparison of the packages in an image with known security holes (CVEs).

**146. 🔵 What is the Terraform state?**
The mapping between the code and real resources. It can contain secrets. Store it remotely, encrypted, with locking, and never in Git.

**147. 🔵 `terraform plan` shows a resource will be *replaced*. What do you do?**
Stop and read which attribute forces it. Replacing a cluster or database means losing it. Change the code, or plan a migration. `prevent_destroy` is an extra protection.

**148. 🔵 Someone changed a resource by hand. What happens?**
This is *drift*. The next plan shows it, and `apply` sets it back. Either put the change in the code or let it be corrected.

**149. 🔵 What is GitOps?**
Git holds the desired state, and an agent in the cluster (Argo CD, Flux) pulls and applies it all the time. The pipeline needs no access to the cluster.

**150. 🔵 How do you handle secrets with GitOps?**
Do not commit them. Use references to a vault (External Secrets, Secrets Store CSI), or encrypted secrets (Sealed Secrets, SOPS).

**151. 🔵 Blue/green or canary?**
Blue/green switches everything at once, and going back is quick. Canary gives a small part of the traffic to the new version and increases it. It needs good metrics.

**152. 🔵 Why build an image only once?**
You must release exactly what you tested. A second build can contain other packages. Settings come from outside.

**153. 🔵 What do you monitor in a cluster?**
For users: traffic, errors, latency. For the platform: node and API health, Pending pods, restarts, CPU, memory and disk, certificates and quotas.

**154. 🔵 What is the difference between an SLI, SLO and SLA?**
Measured value, internal target, contract with consequences.

**155. 🔵 What is an error budget?**
100% minus the SLO. At 99.9% it is about 43 minutes in 30 days. If it is used up, stability comes before new features.

**156. 🔵 Why is an average response time misleading?**
A few very slow requests disappear in it. Percentiles such as p95 and p99 show them.

**157. 🔵 Where should an application in a container write its logs?**
To stdout and stderr, best as structured JSON. An agent collects them. Files in the container get lost and fill the disk.

**158. 🔵 What is a good alarm?**
It shows harm for users, somebody must act, and it links to a runbook. Everything else is a dashboard.

**159. 🔵 Which Pod Security levels exist?**
Privileged, baseline and restricted. They are set by namespace labels, with the modes enforce, audit and warn.

**160. 🔵 Write the most important lines of a secure pod.**
`runAsNonRoot: true`, `allowPrivilegeEscalation: false`, `capabilities.drop: ["ALL"]`, `readOnlyRootFilesystem: true`, `seccompProfile.type: RuntimeDefault`, plus requests and limits.

**161. 🔵 How do you start with network policies?**
Default deny for the namespace, then allow DNS and the needed connections. Without the DNS rule, nothing works.

**162. 🔵 How do you test the rights of a user?**
`kubectl auth can-i list secrets -n shop --as asha`. `--as` works only if you may impersonate.

**163. 🟠 A secret was committed to Git. What do you do?**
Change the secret at the source first. Then check the logs for misuse, clean the history, and add a scan before each commit. Deleting the commit alone does not help, because copies exist.

**164. 🟠 How do you give a pipeline access to a cluster?**
Best: none, with GitOps. Otherwise a service account with one namespace and few verbs, short tokens, and a private runner. No personal administrator kubeconfig.

**165. 🟠 What is envelope encryption?**
A data key encrypts the data, and a master key in the Vault encrypts the data key. Rotation only means encrypting the small key again.

**166. 🟠 Which attack paths exist from a compromised pod?**
The service account token, the instance metadata, other pods through the open network, mounted secrets, host paths and privileged mode. Each needs a countermeasure: no automatic token, blocked metadata, network policies, restricted security.

**167. 🟠 What is dangerous about the right to create pods?**
Whoever can create pods can mount any secret and use any service account in that namespace. So it is almost as powerful as reading them.

**168. 🟠 What is the difference between authentication for people and for programs?**
People: single sign-on, MFA, short sessions. Programs: their own identity without stored keys, such as workload identity.

**169. 🟠 How do you debug a pod without a shell?**
`kubectl debug` with an ephemeral container and `--target`. This shares the process namespace of the container if the runtime supports it.

**170. 🟠 Latency rises, but CPU is only 40%. Ideas?**
CPU throttling, a waiting database or connection pool, DNS, locks, garbage collection, network, or an uneven distribution of requests. Look for the slow part with traces first.

**171. 🟠 How do you find a memory leak?**
Memory rises steadily until OOM, independent of traffic. Compare versions, take heap profiles, and set a limit so that only one pod suffers.

**172. 🟠 What is a retry storm?**
Many clients repeat failed requests at the same time and make the overload worse. Protection: growing waiting times with random parts, limits for retries, circuit breakers and timeouts.

**173. 🟠 How do you change a database schema without downtime?**
Expand and contract: add the new column, write both, copy old data, read the new one, then remove the old one in a later release.

**174. 🟠 How do you run a postmortem?**
Timeline, effect, causes and measures with owner and date. Without blame. The question is which protection was missing.

**175. 🟠 How do you find out which clients still use a removed API?**
The metric `apiserver_requested_deprecated_apis`, audit logs, and tools such as pluto or kubent on the manifests.

**176. 🟠 What belongs in a runbook?**
Symptom, effect, checks with commands, steps to repair, way back, and who to call.

**177. 🟠 How do you test that a backup works?**
Restore it regularly into a separate place, check the data, and measure the time. A successful backup job proves nothing about the restore.

**178. 🔴 How do you build a platform that developers like?**
Clear standard ways: templates, pipeline, dashboards and secure defaults. Self-service instead of tickets. Treat it as a product: ask users, and measure the time from idea to production.

**179. 🔴 How do you introduce security rules without stopping teams?**
First observe (audit, warn), show teams the findings, help to repair, then enforce step by step. With a documented exception that ends automatically.

**180. 🔴 Do you need a service mesh?**
Only for a clear need: mTLS between all services, fine traffic control or uniform telemetry. It costs resources and knowledge. Often a Gateway and network policies are enough.

**181. 🔴 How do you decide between build and buy?**
Is it our core business? What are the total costs over three years, including people? What if we want to leave? For databases, registry and monitoring, managed services usually win.

**182. 🔴 How do you explain an SLO of 99.99% to a manager?**
Four minutes of downtime in 30 days. This needs no single point of failure, automatic failover and on-call people. Then ask what one hour of downtime costs, and compare.

**183. 🔴 How do you avoid vendor lock-in?**
Not at any price. Keep manifests, images and Terraform modules portable, separate cloud-specific parts, and know the exit costs. Using managed services consciously is often better than running everything yourself.

**184. 🔴 How do you review an architecture?**
Needs first, then for each part: failure, security, load, cost, operation. Write risks with priority and an owner. Praise what fits, and avoid changing everything to your own taste.

**185. 🔴 What would you do in your first 90 days as an architect?**
Listen and map: systems, incidents, cost and people. Repair a few painful things quickly. Agree on principles and record decisions. No large rebuild before I understand why things are as they are.

## Part 5: Behaviour and motivation (186 to 200)

*Time: about 30 min*

There are no correct answers here. Use **STAR**: *Situation, Task, Action, Result*. [Module 27](27-career-kit.md) helps you prepare your own stories. Never invent one. A project from this course is a real experience, if you say that it was a lab.

**186. Tell me about yourself.** One minute: now, before, next. Finish with why this job fits.

**187. Why Kubernetes, or why Oracle Cloud?** A concrete reason from your work or learning, not "because it is popular".

**188. Tell me about a problem you solved.** Show your way of thinking: symptom, hypothesis, test, cause, prevention.

**189. Tell me about a mistake.** A real one, with what you changed afterwards. "I work too hard" is not an answer.

**190. You disagree with a colleague about a design. What do you do?** Understand the reasons, compare with the needs, make a small test, decide, and then support the decision.

**191. How do you explain Kubernetes to a manager?** "It is like an automatic operations team: it keeps the agreed number of copies running and replaces broken ones." Then the benefit in money or time.

**192. How do you learn new things?** Name one recent example, the source and what you built.

**193. Production is down, and three people give you different orders. What do you do?** One person leads the incident. Reduce the harm first, then look for the cause. Inform others at fixed times.

**194. How do you set priorities?** Effect on users, urgency, risk. Say openly what will not be done.

**195. You have no professional Kubernetes experience. Why should we take you?** Show your repository: what you built, broke and repaired. Be honest about the limits.

**196. What was your hardest technical decision?** Options, criteria, decision, result, and what you would do differently.

**197. How do you hand over work?** Documentation, runbook, a session together, and a check that the other person can do it.

**198. How do you deal with a task that is not clear?** Ask for the aim, write down assumptions, show a small first version early.

**199. Where do you want to be in three years?** A direction that is realistic in this company.

**200. Do you have questions for us?** Always yes. Good ones: What does a normal week look like? How do you handle on-call? What was the last large incident, and what changed? How will you measure success after six months?

## Key points to remember

*Time: about 5 min*

- Short answer first, then wait for the follow-up.
- Say *why* something exists, not only what it is.
- Name a limit or trade-off. This shows real understanding.
- "I do not know, but I would check ..." is better than guessing.
- Practise aloud, best with another person ([Module 26](26-mock-interviews.md)).

## References

- [Kubernetes documentation](https://kubernetes.io/docs/home/)
- [OKE documentation](https://docs.oracle.com/en-us/iaas/Content/ContEng/home.htm)
- [Module 20: Glossary](20-cheat-sheet-glossary.md)
