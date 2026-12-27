# Module 19: Practice Exam

**Level:** All levels · **Cost:** Free

Previous: [Module 18: Capstone projects](18-capstone-projects.md) · [Course home](README.md) · Next: [Module 20: Cheat sheet and glossary](20-cheat-sheet-glossary.md)

Fifty original questions in the style of a multiple-choice exam. They are **not** real exam questions. Choose one answer unless the question says otherwise. Aim for 40 or more correct. Two more exams and a quick quiz are in [Module 28](28-practice-exams.md). For each mistake, return to the module in brackets.

## Time plan

**Total time.** First round: **3 h 10 min** in 3 sessions

| Part | Time | Round | Session |
|---|---|---|---|
| Questions | 1 h 10 min | First | 1 |
| Answers | 30 min | First | 2 |
| Practical test | 1 h 30 min | First | 3 |

The times are estimates for a first try. [How to use them](README.md#how-much-time-you-need).

## Questions

*Time: about 1 h 10 min*

**1.** Which component stores the state of a Kubernetes cluster?
A. kubelet  B. scheduler  C. kube-proxy  D. etcd

**2.** What must you use as the password for `docker login` to OCIR?
A. Console password  B. API key  C. Customer secret key  D. Auth token

**3.** Which path is a valid OCIR image name?
A. `ocir.uk-london-1.oci.oraclecloud.com/web:1`  B. `oracle.com/web:1`  C. `ocir.uk-london-1.oci.oraclecloud.com/<namespace>/web:1`  D. `<tenancy-name>/uk-london-1/web`

**4.** Which verb lets a group pull images but not push?
A. read repos  B. inspect repos  C. use repos  D. manage repos

**5.** Who manages the OKE control plane?
A. Customer  B. A partner  C. Shared, 50/50  D. Oracle

**6.** Which feature needs an enhanced cluster?
A. Workload identity  B. LoadBalancer services  C. Managed nodes  D. Block volume PVCs

**7.** You created an enhanced cluster and want to save money. What is true?
A. Convert it to basic in the Console  B. Convert it with the CLI  C. Basic is more expensive  D. It cannot be converted. Create a new basic cluster

**8.** Which pod network do virtual nodes need?
A. Flannel  B. VCN-native  C. Calico  D. Any

**9.** With VCN-native networking in the standard setup, a shape with 3 VNICs supports how many pods per node?
A. 31  B. 93  C. 62  D. 110

**10.** Which port do worker nodes use, besides 6443, to reach the control plane?
A. 12250  B. 8080  C. 2379  D. 22

**11.** `kubectl get pods` works, but `kubectl logs` times out. Which rule is missing?
A. API endpoint to workers on 10250  B. Workers to API on 6443  C. LB to workers on 30000-32767  D. Pods to internet on 443

**12.** Private nodes must pull from OCIR without internet access. What do you add?
A. Internet gateway  B. DRG  C. Service gateway  D. Local peering

**13.** A default OKE kubeconfig authenticates by
A. Running the OCI CLI for a short-lived token  B. A client certificate  C. A stored password  D. SSH

**14.** You have a private endpoint and no VPN. What is the recommended access method?
A. Public IP on every node  B. OCI Bastion port forwarding  C. Open 6443 to all  D. Telnet

**15.** Which user do you use for SSH to Oracle Linux nodes?
A. root  B. opc  C. oracle  D. ubuntu

**16.** Which workload can **not** run on virtual nodes?
A. DaemonSet  B. Job  C. Stateless web app  D. Deployment with HTTP probes

**17.** On virtual nodes, which replaces `kubectl port-forward`?
A. kubectl exec  B. kubectl proxy  C. SSH tunnel  D. kubectl attach

**18.** Which IAM permission does a self-managed node need?
A. CLUSTER_ADMIN  B. NODE_CREATE  C. CLUSTER_JOIN  D. INSTANCE_READ

**19.** What must custom cloud-init for a managed node do?
A. Run the OKE init script  B. Install Docker  C. Reboot  D. Disable the firewall

**20.** From Kubernetes 1.34, the image name `nginx` on OKE nodes
A. Works as before  B. Is rejected because short names are enforced  C. Pulls from OCIR  D. Needs a license

**21.** An image pull secret must be
A. In kube-system  B. On every node  C. In the default namespace  D. In the same namespace as the pod

**22.** Which annotation creates a network load balancer?
A. `kubernetes.io/ingress.class: nlb`  B. `service.kubernetes.io/nlb: "yes"`  C. `oci.oraclecloud.com/load-balancer-type: "nlb"`  D. `oci-lb: network`

**23.** Which settings keep a load balancer inside Always Free?
A. Flexible 10/10 Mbps  B. 100/100 Mbps  C. 400 Mbps fixed  D. Any NLB with TLS

**24.** An administrator edits an OKE-created load balancer in the Console. What happens?
A. The change is permanent  B. The controller can overwrite it  C. The cluster is deleted  D. The service becomes ClusterIP

**25.** Which is a good replacement for the retired ingress-nginx? (Choose two)
A. OCI Native Ingress Controller  B. Tiller  C. A Gateway API implementation  D. Kubernetes Dashboard

**26.** Which object splits traffic 90/10 in the Gateway API?
A. Gateway  B. GatewayClass  C. EndpointSlice  D. HTTPRoute

**27.** Which label helps you spread pods in a region with one availability domain?
A. `oci.oraclecloud.com/fault-domain`  B. `topology.kubernetes.io/region`  C. `kubernetes.io/os`  D. `beta.kubernetes.io/arch`

**28.** What is the smallest block volume OKE provisions for a PVC?
A. 1 GB  B. 10 GB  C. 50 GB  D. 100 GB

**29.** Several pods on different nodes must write to the same files. Which storage?
A. Block Volume with ext4  B. Boot volume  C. emptyDir  D. File Storage

**30.** Which `vpusPerGB` value means Balanced?
A. 0  B. 10  C. 20  D. 120

**31.** A PVC with `oci-bv` is `Pending`, and no pod uses it. What is wrong?
A. Nothing. It waits for the first consumer  B. The quota is full  C. The class is broken  D. The node is down

**32.** Which operation on a PVC is not possible?
A. Expand  B. Snapshot  C. Shrink  D. Clone

**33.** HPA shows `<unknown>/50%`. What is the most likely cause?
A. Too many replicas  B. VPA in Off mode  C. Wrong load balancer  D. Metrics Server or CPU requests missing

**34.** Which tool adds nodes to an existing node pool when pods are Pending?
A. HPA  B. VPA  C. Cluster Autoscaler  D. CoreDNS

**35.** Which combination should you avoid?
A. HPA and Cluster Autoscaler  B. HPA and PDB  C. HPA on CPU and VPA changing CPU on the same workload  D. VPA in Off mode and HPA

**36.** Which nodes can OCI take back at any time?
A. Reserved  B. Dedicated  C. Bare metal  D. Preemptible

**37.** What is the correct upgrade order?
A. Workers, then control plane  B. Control plane, then workers  C. Both together  D. Any order

**38.** The control plane upgrade caused a problem. What can you do?
A. Downgrade it  B. Restore a snapshot of the control plane  C. Fix forward, or move to another cluster  D. Delete etcd

**39.** You changed the image of a node pool. Which nodes use it?
A. All, at once  B. New or cycled nodes only  C. None, ever  D. The oldest node

**40.** Which cycling mode keeps the same compute instances?
A. BOOT_VOLUME_REPLACE  B. INSTANCE_REPLACE  C. SURGE  D. RECREATE

**41.** Which ConfigMap adds custom DNS forwarding?
A. coredns  B. dns-forward  C. kube-dns-extra  D. coredns-custom

**42.** In which metric namespace are OKE metrics?
A. oci_kubernetes  B. oci_oke  C. oke_metrics  D. oci_containers

**43.** A user has `manage clusters` in IAM and no RBAC role. What can the user do in the cluster?
A. Nothing  B. Only read  C. Only create namespaces  D. Everything

**44.** In a RoleBinding, an OCI group is identified by its
A. Name  B. Email  C. OCID  D. Compartment

**45.** What is the best way for a pod to read Object Storage?
A. API key in the image  B. Instance principal  C. Workload identity  D. Public bucket

**46.** NetworkPolicy objects exist, but traffic is not blocked on a VCN-native cluster. Why?
A. No policy engine such as Calico is installed  B. Policies need a reboot  C. NSGs disable them  D. They work only on services

**47.** What does a cluster with image verification accept?
A. Any image in OCIR  B. Public images only  C. Images under 100 MB  D. Images signed with a listed key

**48.** When can you select your own Vault key for Kubernetes secrets in etcd?
A. At any time  B. At cluster creation  C. After an upgrade  D. Never

**49.** Which attachment type supports in-transit encryption for block volumes?
A. iSCSI  B. Paravirtualized  C. NFS  D. SCSI passthrough

**50.** RPO is
A. The time to restore service  B. The acceptable amount of data loss, measured in time  C. The cost of downtime  D. The number of replicas

## Answers

*Time: about 30 min*

<details>
<summary>Open the answers</summary>

| Q | Answer | Why | Module |
|---|---|---|---|
| 1 | **D** | etcd is the only memory of the cluster. | 3 |
| 2 | **D** | OCIR does not accept your Console password. | 2 |
| 3 | **C** | Region, then namespace, then the name of the image. | 2 |
| 4 | **A** | `inspect` only shows lists, and `use` adds the right to push. | 2 |
| 5 | **D** | Oracle runs it, and you manage the workers and your applications. | 4 |
| 6 | **A** | Managed nodes, load balancers and volumes work in both types. | 4, 13 |
| 7 | **D** | The upgrade to enhanced goes only in one direction. | 4 |
| 8 | **B** | Each pod gets an address from your network. | 6 |
| 9 | **C** | One VNIC is for the node: (3 − 1) × 31. | 4 |
| 10 | **A** | 6443 is the API, and 12250 is used by the node to report to the control plane. | 4 |
| 11 | **A** | For logs, the API server must call the kubelet on the node. | 4, 17 |
| 12 | **C** | It leads to Oracle services without the internet. | 4 |
| 13 | **A** | So no long-lived password is in the file. | 5 |
| 14 | **B** | Nothing is opened to the internet, and the session ends by itself. | 5 |
| 15 | **B** | `opc` is the normal user, and becomes root with `sudo`. | 5 |
| 16 | **A** | You do not manage the host, so nothing can run "on each node". | 6 |
| 17 | **B** | `port-forward` is not supported there. | 6 |
| 18 | **C** | The dynamic group gets this one right in a policy. | 7 |
| 19 | **A** | Without the script, the node never joins the cluster. | 10 |
| 20 | **B** | Write the full name `docker.io/library/nginx`. | 4, 8 |
| 21 | **D** | A pod can read only Secrets of its own namespace. | 8 |
| 22 | **C** | Without it, you get the OCI Load Balancer. | 8 |
| 23 | **A** | The free load balancer has 10 Mbps, minimum and maximum. | 0, 8 |
| 24 | **B** | It always restores what the Service says. Change the Service. | 8 |
| 25 | **A, C** | Both are maintained. Tiller is a removed part of Helm 2. | 8 |
| 26 | **D** | It lists the targets with weights. | 8 |
| 27 | **A** | Such a region has only one zone, but three fault domains. | 8 |
| 28 | **C** | Smaller requests become 50 GB. | 9 |
| 29 | **D** | It is a network file system, so many nodes can use it. | 9 |
| 30 | **B** | 0 is Lower Cost, 20 is Higher Performance. | 9 |
| 31 | **A** | The class waits, so that the disk is made in the right availability domain. | 9 |
| 32 | **C** | Make a new, smaller volume and copy the data. | 9 |
| 33 | **D** | Without a measured value *and* a request there is no percentage. | 10 |
| 34 | **C** | HPA and VPA change pods, not nodes. | 10 |
| 35 | **C** | Both would react to the same number and disturb each other. | 10 |
| 36 | **D** | They are cheap for this reason. | 10 |
| 37 | **B** | Workers may be older than the control plane, but never newer. | 11 |
| 38 | **C** | There is no way back. Test before on another cluster. | 11 |
| 39 | **B** | Existing nodes keep their old image. | 10 |
| 40 | **A** | Only the system disk is replaced. | 11 |
| 41 | **D** | OKE manages `coredns` itself, and would overwrite your changes there. | 10 |
| 42 | **B** | You choose it in the Metrics Explorer. | 12 |
| 43 | **D** | IAM `manage clusters` gives full rights inside the cluster too. | 13 |
| 44 | **C** | A name can change or exist twice. An OCID cannot. | 13 |
| 45 | **C** | Only this one service account gets the right, and no key is stored. | 13 |
| 46 | **A** | The objects are only wishes. Somebody must enforce them. | 13 |
| 47 | **D** | The signature belongs to the digest, and is checked with the key. | 14 |
| 48 | **B** | Later you cannot change it. | 14 |
| 49 | **B** | Choose it in the StorageClass. | 14 |
| 50 | **B** | RTO is the time until the service works again. | 16 |

</details>

## Practical test

*Time: about 1 h 30 min*

Do this on a clean cluster, with only the documentation open:

1. Create namespace `exam` with a quota of 1 CPU and 1 GiB in requests.
2. Deploy two replicas of your OCIR image, with requests, limits, probes and a restricted security context.
3. Expose it on a 10 Mbps load balancer.
4. Give it a 50 GB volume, write a file, delete the pod, and show the file is still there.
5. Create a role that can read pods and logs only, and prove it with `kubectl auth can-i`.
6. Update to version 2.0 and roll back.
7. Drain one node without interrupting the service.
8. Clean up completely, and prove that no OCI load balancer or volume is left.

## About certification

The Oracle MyLearn OKE Specialist course ends with a skill check and a badge, and is not a proctored certification exam. For certificates, look at the OCI Foundations and OCI Architect exams on [Oracle University](https://education.oracle.com/), which Oracle has offered free of charge at times. The vendor-neutral exams are CKA, CKAD and CKS from the [CNCF](https://www.cncf.io/training/certification/). This course supports your preparation but does not guarantee a result.
