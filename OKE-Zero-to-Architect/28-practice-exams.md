# Module 28: Practice Exams

**Level:** All levels · **Cost:** Free

Previous: [Module 27: Career kit](27-career-kit.md) · [Course home](README.md) · Next: [Module 29: Kubernetes certifications](29-kubernetes-certifications.md)

Two more exams and a quick quiz. All questions are original. They are **not** real exam questions. [Module 19](19-practice-exam.md) holds the first exam with 50 questions.

## Learning objectives

After this module you can:

- Judge your knowledge honestly before a real exam
- Find your weak modules
- Work with a time limit

## Time plan

**Total time.** First round: **3 h** in 2 sessions

| Part | Time | Round | Session |
|---|---|---|---|
| How to use it | 5 min | First | 1 |
| Quick quiz: true or false? | 15 min | First | 1 |
| Exam 1: Basics and core | 1 h 10 min | First | 1 |
| Exam 2: Situations and design | 1 h 20 min | First | 2 |
| Evaluate your result | 5 min | First | 2 |
| Key points to remember | 5 min | First | 2 |

The times are estimates for a first try. [How to use them](README.md#how-much-time-you-need).

## How to use it

*Time: about 5 min*

| Test | Questions | Time | Goal | Take it when |
|---|---|---|---|---|
| Quick quiz | 40, true or false | 10 minutes | 34 | After each stage |
| Exam 1: basics and core | 40 | 50 minutes | 32 | After Stage 3 |
| Module 19 | 50 | 70 minutes | 40 | After Stage 4 |
| Exam 2: situations and design | 40 | 60 minutes | 32 | After Stage 5 |

**Rules:** no notes, no search. Mark questions where you guessed, because a lucky answer is also a gap. For each wrong answer, write in one sentence why the right one is right.

## Quick quiz: true or false?

*Time: about 15 min*

The module is in brackets.

1. (F1) Base64 protects a password.
2. (F1) A `/28` is smaller than a `/24`.
3. (F1) YAML permits tabs for indentation.
4. (F2) Every availability domain has three fault domains.
5. (F2) A NAT gateway lets the internet open connections to private servers.
6. (F3) Replication replaces a backup.
7. (F3) CNI connects pods to the network.
8. (0) A budget stops spending.
9. (1) A container has its own kernel.
10. (1) `-p 8080:80` opens port 8080 on the host.
11. (2) OCIR is a regional service.
12. (2) A digest can point to new content later.
13. (3) A Deployment creates ReplicaSets.
14. (3) Namespaces block network traffic between teams.
15. (3) A pod can contain several containers.
16. (4) An enhanced cluster can be changed back to basic.
17. (4) Worker nodes run in your tenancy.
18. (5) `use clusters` alone lets you read all secrets.
19. (5) OKE tokens for kubectl are short-lived.
20. (6) Virtual nodes support GPUs.
21. (6) On virtual nodes you cannot log in to the host.
22. (7) OKE upgrades self-managed nodes for you.
23. (8) A layer 7 load balancer can route by path.
24. (8) An Ingress works without a controller.
25. (9) A PVC can be made smaller.
26. (9) A block volume belongs to one availability domain.
27. (10) A PDB prevents crashes.
28. (10) VPA changes the resources of pods.
29. (11) Workers may be newer than the control plane.
30. (11) Changing the image of a pool affects only new or cycled nodes.
31. (12) Kubernetes events are kept forever.
32. (12) Containers should log to stdout.
33. (13) RBAC has rules that forbid something.
34. (13) A RoleBinding works in one namespace.
35. (14) OCI block volumes are encrypted at rest by default.
36. (14) If you delete your encryption key, Oracle can restore the data.
37. (15) `terraform plan` changes resources.
38. (15) With GitOps the cluster pulls its state from Git.
39. (16) RTO describes the permitted loss of data.
40. (16) A simple design that meets the needs is better than a complex one.

<details>
<summary>Answers</summary>

| No. | Answer | Note |
|---|---|---|
| 1 | False | Anyone can decode it. |
| 2 | True | 16 and 256 addresses. |
| 3 | False | Only spaces. |
| 4 | True |  |
| 5 | False | Only outgoing connections. |
| 6 | False | A deletion is copied as well. |
| 7 | True |  |
| 8 | False | It only informs. A quota stops. |
| 9 | False | It shares the kernel of the host. |
| 10 | True | Outside on the left, inside on the right. |
| 11 | True |  |
| 12 | False | Only a tag can. |
| 13 | True |  |
| 14 | False | You need network policies. |
| 15 | True |  |
| 16 | False |  |
| 17 | True |  |
| 18 | False | RBAC must permit it. |
| 19 | True |  |
| 20 | False |  |
| 21 | True |  |
| 22 | False | You replace them yourself. |
| 23 | True |  |
| 24 | False |  |
| 25 | False | Only larger. |
| 26 | True |  |
| 27 | False | It only limits planned interruptions. |
| 28 | True |  |
| 29 | False |  |
| 30 | True |  |
| 31 | False | Only for a short time. |
| 32 | True |  |
| 33 | False | Rights only add up. |
| 34 | True |  |
| 35 | True |  |
| 36 | False | Without the key the data is lost. |
| 37 | False | It only shows what would change. |
| 38 | True |  |
| 39 | False | That is RPO. |
| 40 | True |  |

</details>

## Exam 1: Basics and core

*Time: about 1 h 10 min*

One answer is correct.

**1.** Which file format describes Kubernetes objects in this course?

- A. INI
- B. XML
- C. CSV
- D. YAML

**2.** How many addresses does `10.0.0.0/22` contain?

- A. 2,048
- B. 256
- C. 1,024
- D. 512

**3.** A request ends with a timeout. What is the most likely reason?

- A. The password is wrong
- B. The program does not listen on the port
- C. The file does not exist
- D. A firewall or route blocks the way

**4.** Which OCI gateway lets private nodes reach OCIR without the internet?

- A. Internet gateway
- B. Service gateway
- C. Local peering gateway
- D. NAT gateway

**5.** What limits what a container can *see*?

- A. Layers
- B. Namespaces
- C. Volumes
- D. cgroups

**6.** Which instruction starts the program in a container?

- A. `ENTRYPOINT`
- B. `COPY`
- C. `RUN`
- D. `EXPOSE`

**7.** You delete a secret file in a later layer. What is true?

- A. The build fails
- B. It is still in the image
- C. It is encrypted
- D. It is gone

**8.** Which part of an image name can be moved to other content?

- A. The registry
- B. The tag
- C. The namespace
- D. The digest

**9.** Where must an image pull secret be?

- A. In `kube-system`
- B. In the namespace of the pod
- C. In `default`
- D. On each node

**10.** What does OCIR need for `docker login`?

- A. An SSH key
- B. An auth token
- C. The Console password
- D. A kubeconfig

**11.** Who decides on which node a pod runs?

- A. kubelet
- B. CoreDNS
- C. Scheduler
- D. etcd

**12.** Which object keeps three copies of a stateless application running?

- A. Deployment
- B. Job
- C. DaemonSet
- D. ConfigMap

**13.** Which probe removes a pod from the Service, without a restart?

- A. Liveness
- B. Startup
- C. Readiness
- D. Health

**14.** A Service has no endpoints. What do you check first?

- A. The image tag
- B. Selector, labels and readiness
- C. The load balancer shape
- D. The StorageClass

**15.** What does `cpu: 250m` mean?

- A. 250 milliseconds
- B. 250 cores
- C. 250 MB
- D. A quarter of a core

**16.** Which object runs one pod on each node?

- A. StatefulSet
- B. Deployment
- C. DaemonSet
- D. CronJob

**17.** What does OKE manage in a cluster with managed nodes?

- A. The images
- B. Your application
- C. The control plane
- D. The RBAC rules

**18.** Which cluster type do you need for workload identity?

- A. Basic
- B. Enhanced
- C. Only with GPUs
- D. Any

**19.** When can you change the pod network type of a cluster?

- A. Only with Karpenter
- B. Only at an upgrade
- C. Never. It is chosen at creation
- D. At any time

**20.** A shape has 5 VNICs. How many pods fit with VCN-native networking in the standard setup?

- A. 110
- B. 155
- C. 93
- D. 124

**21.** What do you use to reach a private API endpoint for a short time?

- A. OCIR
- B. A public load balancer
- C. Internet gateway
- D. OCI Bastion

**22.** Which `kubectl` error means that you are known but not permitted?

- A. Unauthorized
- B. Timeout
- C. Forbidden
- D. Not found

**23.** What do you pay for with virtual nodes, besides the node fee?

- A. Every API call
- B. The whole bare metal server
- C. CPU and memory reserved for the pods
- D. The number of images

**24.** Which work fits self-managed nodes best?

- A. A ConfigMap
- B. A small website
- C. A nightly report
- D. RDMA cluster networks for large training

**25.** Which Service type creates an OCI load balancer?

- A. ClusterIP
- B. LoadBalancer
- C. Headless
- D. ExternalName

**26.** You need UDP and very low latency. What do you choose?

- A. Network Load Balancer
- B. Ingress
- C. OCI Load Balancer
- D. API Gateway

**27.** An Ingress object exists, but nothing happens. Why?

- A. No ingress controller is installed
- B. The cluster is private
- C. DNS is missing in the pod
- D. The pod has no label

**28.** What is the smallest block volume that OKE creates?

- A. 10 GB
- B. 100 GB
- C. 1 GB
- D. 50 GB

**29.** Which storage fits several writers on different nodes?

- A. `emptyDir`
- B. Block Volume with ext4
- C. ConfigMap
- D. File Storage

**30.** What does `reclaimPolicy: Retain` do?

- A. It makes a backup each night
- B. It encrypts the disk
- C. It keeps the disk when the PVC is deleted
- D. It makes the disk larger

**31.** What does an HPA change?

- A. The size of nodes
- B. The number of pods
- C. The number of nodes
- D. The memory of a pod

**32.** Which command moves the pods away from a node?

- A. `kubectl drain`
- B. `kubectl cordon`
- C. `kubectl scale`
- D. `kubectl taint`

**33.** What do you upgrade first?

- A. CoreDNS
- B. Workers
- C. Control plane
- D. The applications

**34.** How many minor versions can the control plane jump at once?

- A. One
- B. Any number
- C. Two
- D. Three

**35.** Which signal shows the way of one request through many services?

- A. Event
- B. Metric
- C. Audit
- D. Trace

**36.** Where do you see who deleted a node pool?

- A. The registry
- B. CoreDNS
- C. `kubectl logs`
- D. OCI Audit

**37.** What connects a Role with a user?

- A. RoleBinding
- B. ServiceAccount
- C. ConfigMap
- D. Namespace

**38.** What does a default-deny policy usually break first?

- A. DNS
- B. The image
- C. The node
- D. The PVC

**39.** What does a signature on an image prove?

- A. Who signed it, and that it was not changed
- B. That it has no vulnerabilities
- C. That it is small
- D. That it runs on Arm

**40.** What must never be in Git?

- A. The Terraform state
- B. The Terraform code
- C. The README
- D. The Helm chart

<details>
<summary>Answers to exam 1</summary>

| Q | Answer | Why | Module |
|---|---|---|---|
| 1 | **D** | The API also accepts JSON. | F1 |
| 2 | **C** | 2 to the power of 10. | F1 |
| 3 | **D** | If nothing listens, you see "connection refused". | F1 |
| 4 | **B** | It connects privately to Oracle services. | F2, 4 |
| 5 | **B** | cgroups limit what it can use. | 1 |
| 6 | **A** | `RUN` works at build time. | 1 |
| 7 | **B** | Older layers stay in the image. | 1 |
| 8 | **B** | The digest is calculated from the content. | 1, 2 |
| 9 | **B** | Secrets belong to a namespace. | 2, 8 |
| 10 | **B** | Create it in the user profile. | 2 |
| 11 | **C** | The kubelet then starts it. | 3 |
| 12 | **A** | Through a ReplicaSet. | 3 |
| 13 | **C** | Liveness leads to a restart. | 3 |
| 14 | **B** | Only ready pods with matching labels are listed. | 3, 17 |
| 15 | **D** | 1000m is one core. | 3 |
| 16 | **C** | Used for agents. | 3 |
| 17 | **C** | You are responsible for the rest. | 4 |
| 18 | **B** | It is an enhanced feature. | 4, 13 |
| 19 | **C** | Create a new cluster to change it. | 4 |
| 20 | **D** | (5 − 1) × 31. | 4 |
| 21 | **D** | With a port-forwarding session. | 5 |
| 22 | **C** | Unauthorized means that the login failed. | 5 |
| 23 | **C** | The limits, rounded up. So set them carefully. | 6 |
| 24 | **D** | Node pools are easier for normal work. | 7 |
| 25 | **B** | And it costs money. | 8 |
| 26 | **A** | The OCI Load Balancer is for HTTP and TCP. | 8 |
| 27 | **A** | An object needs a controller. | 8 |
| 28 | **D** | Smaller requests become 50 GB. | 9 |
| 29 | **D** | It supports ReadWriteMany. | 9 |
| 30 | **C** | You must delete it yourself later. | 9 |
| 31 | **B** | VPA changes the pod size. | 10 |
| 32 | **A** | Cordon only stops new pods. | 10 |
| 33 | **C** | Workers may be older, but never newer. | 11 |
| 34 | **A** | One after the other. | 11 |
| 35 | **D** | Metrics are numbers over time. | 12 |
| 36 | **D** | It records API calls. | 12 |
| 37 | **A** | Without a binding, a role has no effect. | 13 |
| 38 | **A** | Allow port 53 to CoreDNS. | 13 |
| 39 | **A** | Health is shown by a scan. | 14 |
| 40 | **A** | It can contain secrets. | 15 |

</details>

## Exam 2: Situations and design

*Time: about 1 h 20 min*

Often several answers sound possible. Choose the **best** one.

**1.** An application on OKE must read one bucket. What is the best way?

- A. The administrator's key in the image
- B. An API key in a ConfigMap
- C. Workload identity with a policy for this service account
- D. A dynamic group with all nodes

**2.** A pod subnet is `/25`. Six nodes each reserve addresses for 31 pods. What happens?

- A. Not all nodes can get their addresses
- B. It fits exactly
- C. Half of the subnet stays free
- D. Flannel takes over

**3.** `kubectl get nodes` works, `kubectl exec` times out. Which rule is missing?

- A. Workers to API endpoint, TCP 6443
- B. Load balancer to workers, TCP 10256
- C. Internet to workers, TCP 22
- D. API endpoint to workers, TCP 10250

**4.** Five replicas run on preemptible nodes. What is the main risk?

- A. They are slower
- B. They need a larger subnet
- C. They cannot use Services
- D. Several can be stopped at the same time

**5.** A team needs `cluster-admin` to install one application. What do you offer first?

- A. A new tenancy
- B. `cluster-admin` for one year
- C. A role in their namespace with the needed verbs
- D. Your own kubeconfig

**6.** Network policies are applied on a VCN-native cluster, but traffic is not blocked. What is missing?

- A. A load balancer
- B. A NAT gateway
- C. The Metrics Server
- D. A policy engine such as Calico

**7.** A StatefulSet pod stays Pending after its AD failed. Why?

- A. The Service is headless
- B. Its block volume is in the failed AD
- C. Its image is too large
- D. The HPA stopped it

**8.** What is the danger of the right to create pods in a namespace?

- A. There is none
- B. The person can mount all secrets there
- C. The person can delete the VCN
- D. The person can change IAM

**9.** Which design protects against the failure of an entire region?

- A. Three replicas
- B. A larger node pool
- C. Three fault domains
- D. A second cluster in another region with copied data

**10.** Someone changed a load balancer in the Console, and it changed back. Why?

- A. The budget was used up
- B. The policy expired
- C. A backup was restored
- D. The controller restores the state of the Service

**11.** RPO 5 minutes. Which backup plan is enough?

- A. A backup each hour
- B. A nightly backup
- C. Continuous replication with a lag under 5 minutes
- D. A weekly snapshot

**12.** Which pair should not work on the same CPU metric?

- A. HPA and a PDB
- B. HPA and VPA
- C. HPA and Cluster Autoscaler
- D. VPA and DNS

**13.** How do you prove that a backup is good?

- A. Look at the size
- B. Read the success message
- C. Restore it regularly, and check data and time
- D. Make two of them

**14.** One admission webhook pod is down, and nothing can be created. Which setting causes this?

- A. `failurePolicy: Fail`
- B. `maxSurge: 1`
- C. `replicas: 3`
- D. `imagePullPolicy: Always`

**15.** Which change makes a rolling update safe with a database change?

- A. Stop all pods
- B. Use `latest`
- C. Delete the old column first
- D. Expand first, contract in a later release

**16.** The control plane was upgraded, and a tool fails. What is possible?

- A. Delete the add-ons
- B. Roll back the control plane
- C. Repair or upgrade the tool. The control plane cannot go back
- D. Downgrade etcd

**17.** A manager wants Kubernetes for one small, stable website. What is the best answer?

- A. Compare with simpler services, and explain cost and effort
- B. Build three clusters
- C. Refuse without a reason
- D. Agree at once

**18.** Which option finds a blocked network path without sending traffic?

- A. OCIR scanning
- B. Network Path Analyzer
- C. `kubectl top`
- D. Cost Analysis

**19.** The deployment is "successful", but users see errors for some seconds at each release. What is the best first check?

- A. Readiness, `preStop` and SIGTERM handling
- B. The number of namespaces
- C. The region
- D. The size of etcd

**20.** 50 websites with low traffic need HTTPS. What is the cheapest sensible design?

- A. One Gateway or Ingress with rules by host name
- B. 50 clusters
- C. 50 public nodes
- D. 50 Services of type LoadBalancer

**21.** A Terraform plan shows that the cluster will be replaced. What do you do?

- A. Delete the state
- B. Increase the timeout
- C. Stop, and find the attribute that forces it
- D. Apply quickly

**22.** The GPUs are 30% used. What do you do first?

- A. Move to flannel
- B. Measure what they wait for
- C. Turn off the taints
- D. Buy more GPUs

**23.** A liveness probe calls the database. What can happen?

- A. The Service gets a new address
- B. The node is cordoned
- C. The image is pulled again
- D. A slow database restarts all pods

**24.** A regulator demands that you control the key for Kubernetes secrets. When must you act?

- A. After the first secret
- B. When you create the cluster
- C. At any time
- D. At the next upgrade

**25.** Which metric is best for scaling a worker that reads from a queue?

- A. Length or age of the queue
- B. Number of namespaces
- C. CPU of the node
- D. Free disk space

**26.** Node cycling makes no progress. What do you check first?

- A. PodDisruptionBudgets
- B. The kubeconfig
- C. The registry retention
- D. The DNS zone

**27.** The HPA shows `<unknown>`. What are the usual reasons?

- A. No CPU request, or no Metrics Server
- B. A wrong StorageClass
- C. Too many nodes
- D. A private endpoint

**28.** A virtual node cluster needs log collection. What works?

- A. A sidecar, or logs sent by the application
- B. SSH to the node
- C. A host path
- D. A DaemonSet agent

**29.** Which policy lets a group use a cluster without managing it?

- A. `Allow group Dev to inspect vcns in compartment lab`
- B. `Allow group Dev to use clusters in compartment lab`
- C. `Allow service oke to use clusters in tenancy`
- D. `Allow group Dev to manage all-resources in tenancy`

**30.** A pod must run on GPU nodes, and nothing else may run there. What do you need?

- A. A NetworkPolicy
- B. Taint on the nodes, and toleration plus node selector in the pod
- C. Only a toleration
- D. Only a label on the pod

**31.** p95 is 200 ms and the average 90 ms. What is true?

- A. Half need more than 200 ms
- B. The average is wrong
- C. 5% of requests need more than 200 ms
- D. No request needs more than 200 ms

**32.** Requests are far higher than real use. What is the effect?

- A. Secrets are lost
- B. Pods are killed
- C. Nodes look full, and money is wasted
- D. The network becomes slow

**33.** A cluster in a region with one AD must be highly available. What do you use?

- A. Three VCNs
- B. Fault domains, and a second region for the failure of the AD
- C. More namespaces
- D. Only bigger nodes

**34.** Which order is right when you delete a lab?

- A. Services and PVCs, node pools, cluster
- B. VCN, cluster, Services
- C. Cluster, node pools, Services
- D. Compartment, then everything else

**35.** Two services in a row have 99.9% and 99.5%. What is the total, about?

- A. 99.9%
- B. 98.4%
- C. 99.7%
- D. 99.4%

**36.** Which part moves worst to another cloud?

- A. ConfigMap
- B. Deployment
- C. StorageClass, load balancer annotations and pod identity
- D. Image format

**37.** What do you do first after finding a token in a public repository?

- A. Write a postmortem
- B. Delete the file
- C. Make the repository private
- D. Revoke the token

**38.** Alarms: which one should wake somebody at night?

- A. A new image was built
- B. A pod was restarted once
- C. Users get errors, and somebody must act
- D. The CPU of one node is at 81%

**39.** What makes a canary release different from a rolling update?

- A. It has downtime
- B. A small part of the traffic is tested before going on
- C. It needs no monitoring
- D. It needs two clusters

**40.** Pods with `nginx` as image fail after an upgrade to 1.34. What do you change?

- A. Use flannel
- B. Turn off the probe
- C. Use a larger node
- D. Use the full name `docker.io/library/nginx`

<details>
<summary>Answers to exam 2</summary>

| Q | Answer | Why | Module |
|---|---|---|---|
| 1 | **C** | No stored key, and only one application has the right. | 13 |
| 2 | **A** | 6 × 31 = 186, but only 125 are usable. | 4 |
| 3 | **D** | The control plane calls the kubelet. | 4, 17 |
| 4 | **D** | Keep the minimum on on-demand nodes. | 10 |
| 5 | **C** | Least privilege. | 13 |
| 6 | **D** | The network plugin alone ignores them. | 13 |
| 7 | **B** | Block volumes belong to one AD. | 9 |
| 8 | **B** | A pod can mount any secret of its namespace. | 13, 22 |
| 9 | **D** | Everything else stays in one region. | 16 |
| 10 | **D** | Change the Service instead. | 8 |
| 11 | **C** | The time between copies is the possible loss. | 16 |
| 12 | **B** | They would work against each other. | 10 |
| 13 | **C** | Only a restore counts. | 16 |
| 14 | **A** | Run several copies and exclude system namespaces. | 10, 31 |
| 15 | **D** | Both versions must work for a while. | 15 |
| 16 | **C** | So test before in another cluster. | 11 |
| 17 | **A** | The need decides. | 16, 23 |
| 18 | **B** | It checks routes and rules. | 17 |
| 19 | **A** | Old pods still get traffic while they stop. | 3, 17 |
| 20 | **A** | They share one load balancer. | 8 |
| 21 | **C** | Replacing deletes the cluster. | 15 |
| 22 | **B** | Often data loading is too slow. | 24 |
| 23 | **D** | A dependency belongs, if at all, in readiness. | 3, 31 |
| 24 | **B** | The Vault key for etcd is chosen at creation. | 14 |
| 25 | **A** | CPU can be low although much work waits. | 10, 24 |
| 26 | **A** | A PDB with zero allowed disruptions blocks a drain. | 11 |
| 27 | **A** | It needs a metric and a request. | 10 |
| 28 | **A** | DaemonSets do not run there. | 6 |
| 29 | **B** | RBAC then decides what is possible inside. | 4, 13 |
| 30 | **B** | The toleration permits, and the selector attracts. | 3, 8 |
| 31 | **C** | This is the definition of a percentile. | 12 |
| 32 | **C** | The scheduler counts requests, not use. | 10 |
| 33 | **B** | Every AD has three fault domains. | 16 |
| 34 | **A** | Otherwise load balancers and volumes remain. | 0 |
| 35 | **D** | 0.999 × 0.995 = 0.994. | 16 |
| 36 | **C** | They belong to the provider. | 30 |
| 37 | **D** | Copies already exist. | 14, 23 |
| 38 | **C** | The rest belongs on a dashboard. | 12, 31 |
| 39 | **B** | The decision depends on metrics. | F3, 15 |
| 40 | **D** | Short names are refused. | 8, 11 |

</details>

## Evaluate your result

*Time: about 5 min*

| Result | Next step |
|---|---|
| Under 60% | Repeat the "Start from zero" and "Key points" sections of the modules with errors |
| 60 to 79% | Repeat the labs of the weak modules, then test again after some days |
| 80% or more | Go on with [scenarios](23-interview-scenarios.md) and [mock interviews](26-mock-interviews.md) |

If you repeat the same test, you remember the answers. So explain each answer aloud instead of only choosing the letter.

## Key points to remember

*Time: about 5 min*

- A test shows gaps. It does not fill them.
- Count guessed answers as wrong.
- Read words such as "first", "best" and "not" twice.

## References

- [Module 19: Practice exam](19-practice-exam.md)
- [Module 21: Topic map](21-mylearn-map-and-references.md)
