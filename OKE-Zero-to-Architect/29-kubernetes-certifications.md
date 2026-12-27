# Module 29: Kubernetes Certifications: CKA, CKAD and CKS

**Level:** Intermediate to advanced · **Cost:** Reading and local labs are free. The exams are paid

Previous: [Module 28: Practice exams](28-practice-exams.md) · [Course home](README.md) · Next: [Module 30: OKE compared with other clouds](30-oke-vs-eks-aks-gke.md)

## Learning objectives

After this module you can:

- Choose the certificate that fits your goal
- Match each exam domain with a module of this course
- Practise the topics that OKE hides from you

## Time plan

**Total time.** First round: **skip this module** · Second round: **+1 h 55 min**

| Part | Time | Round | Session |
|---|---|---|---|
| Which one? | 5 min | Second |  |
| CKA and this course | 5 min | Second |  |
| CKAD and this course | 5 min | Second |  |
| CKS and this course | 5 min | Second |  |
| What OKE hides from you | 1 h 15 min | Second |  |
| How to work in the exam | 5 min | Second |  |
| Oracle certificates | 5 min | Second |  |
| Skill check | 10 min | Second |  |

The times are estimates for a first try. [How to use them](README.md#how-much-time-you-need).

## Which one?

*Time: about 5 min*

| Exam | For | Style |
|---|---|---|
| **CKA**, administrator | People who run clusters | Practical tasks in a terminal |
| **CKAD**, application developer | People who deploy applications | Practical tasks in a terminal |
| **CKS**, security specialist | Security of clusters. You must have passed CKA first | Practical tasks in a terminal |
| **KCNA / KCSA** | Beginners | Multiple choice |

If you are not sure, start with CKA. It fits this course best.

> The version, weights and rules change. The tables show the published domains as we found them in December 2026, partly from secondary sources. Before booking, read the official pages for [CKA](https://www.cncf.io/training/certification/cka/), [CKAD](https://www.cncf.io/training/certification/ckad/) and [CKS](https://www.cncf.io/training/certification/cks/), and the [curriculum files](https://github.com/cncf/curriculum).

## CKA and this course

*Time: about 5 min*

| Domain | Weight | Module | Extra practice below |
|---|---|---|---|
| Troubleshooting | 30% | 17, 23, 31 | Node services, static pods |
| Cluster architecture, installation and configuration | 25% | 3, 10, 13, 32 | **kubeadm, etcd backup** |
| Services and networking | 20% | 3, 8, 13 | |
| Workloads and scheduling | 15% | 3, 10 | |
| Storage | 10% | 9 | |

## CKAD and this course

*Time: about 5 min*

| Domain | Weight | Module |
|---|---|---|
| Application environment, configuration and security | 25% | 3, 13, 14 |
| Application design and build | 20% | 1, 3 |
| Application deployment | 20% | 3, 8, 15, 32 |
| Services and networking | 20% | 3, 8, 13 |
| Application observability and maintenance | 15% | 11, 12, 17 |

## CKS and this course

*Time: about 5 min*

| Domain | Weight | Module | Extra practice below |
|---|---|---|---|
| Minimise microservice vulnerabilities | 20% | 13, 14 | |
| Supply chain security | 20% | 14, 32 | |
| Monitoring, logging and runtime security | 20% | 12 | **Falco, audit policy** |
| Cluster setup | 15% | 13 | **CIS benchmark** |
| Cluster hardening | 15% | 13 | |
| System hardening | 10% | F3 | **AppArmor, seccomp** |

## What OKE hides from you

*Time: about 1 h 15 min*

In OKE, Oracle runs the control plane. In the exams you must also work *there*. These are the missing pieces.

### Static pods and the control plane files

> **What we do:** You look inside the control plane of your local cluster.
>
> **Why:** On OKE, Oracle runs this part and you cannot see it. The exams ask for it.
>
> **How:** In *kind*, the control plane is a container, so `docker exec` takes you inside.
>
> **You are done when:** You can name the four files and say who starts them.

On a cluster made with kubeadm, the control plane runs as **static pods**: the kubelet starts every manifest in a folder, without the API server.

| Path | Content |
|---|---|
| `/etc/kubernetes/manifests/` | API server, etcd, scheduler, controller manager |
| `/etc/kubernetes/pki/` | Certificates |
| `/var/lib/kubelet/config.yaml` | Settings of the kubelet |
| `/etc/kubernetes/admin.conf` | Kubeconfig of the administrator |

If you change a file in the first folder, the kubelet starts the pod again. A typing error there means: `kubectl` does not work any more. Then use `crictl ps -a`, `crictl logs` and `journalctl -u kubelet` on the node.

**Picture: static pods**

```mermaid
flowchart LR
  F["Files in<br/>/etc/kubernetes/manifests"] --> K["kubelet on the<br/>control plane node"]
  K --> A["API server"] & E["etcd"] & S["Scheduler"] & C["Controller manager"]
  A -.->|"normal pods are planned here"| W["Worker nodes"]
```

**How to read it**

1. There is a chicken and egg problem: who starts the API server, if pods are started by the API server?
2. The answer is the kubelet. It reads files from a folder and needs nobody else.
3. So you repair a broken API server by repairing its file.
4. `kubectl` does not help you there, because its partner is down. Use `crictl` on the node.

**Practise with kind.** If you deleted the cluster in the clean-up of [Module 3](03-kubernetes-basics.md), create it again with Lab 3A. Its control plane is a container that is built the same way:

```bash
docker exec oke-basics-control-plane ls /etc/kubernetes/manifests
docker exec oke-basics-control-plane crictl ps
docker exec oke-basics-control-plane journalctl -u kubelet --no-pager -n 5
```

**What each line does**

- `docker exec oke-basics-control-plane ls /etc/kubernetes/manifests`: goes into the "machine" of the control plane and lists its files. The kubelet starts each file in this folder by itself, without an API server.
- `docker exec ... crictl ps`: the running containers there: API server, etcd, scheduler and others.
- `docker exec ... journalctl -u kubelet --no-pager -n 5`: the last five lines of the kubelet.

### etcd backup and restore

> **What we do:** You save the memory of the cluster.
>
> **Why:** Everything that you ever applied is in etcd. If it is lost, the cluster is lost.
>
> **How:** The program `etcdctl` in the etcd pod writes a snapshot.
>
> **You are done when:** The file `backup.db` exists and has some megabytes.

```bash
ETCD=$(kubectl -n kube-system get pods -l component=etcd -o name | head -1)
kubectl -n kube-system exec "$ETCD" -- etcdctl \
  --endpoints=https://127.0.0.1:2379 \
  --cacert=/etc/kubernetes/pki/etcd/ca.crt \
  --cert=/etc/kubernetes/pki/etcd/server.crt \
  --key=/etc/kubernetes/pki/etcd/server.key \
  snapshot save /var/lib/etcd/backup.db
docker exec oke-basics-control-plane ls -lh /var/lib/etcd/backup.db
```

**What each line does**

- `ETCD=$(kubectl -n kube-system get pods -l component=etcd -o name | head -1)`: finds the etcd pod.
- `etcdctl ... snapshot save ...`: saves the whole memory of the cluster in one file. The three certificate options are the sign-in: etcd talks to nobody without them.
- `docker exec ... ls -lh /var/lib/etcd/backup.db`: checks that the file exists and is not empty.

To restore: `etcdutl snapshot restore backup.db --data-dir /var/lib/etcd-new`, then change the data path in the etcd manifest to the new folder. Practise this only on a cluster that you can lose.

On OKE you cannot do this, because Oracle protects etcd. Your own protection is Git and backups of objects ([Module 32](32-advanced-practice.md)).

### Install and upgrade with kubeadm

| Step | Command |
|---|---|
| First control plane node | `kubeadm init --pod-network-cidr=10.244.0.0/16` |
| Kubeconfig | Copy `/etc/kubernetes/admin.conf` to `~/.kube/config` |
| Network | Install a CNI plugin. Before this, nodes are `NotReady` |
| Add workers | Run the `kubeadm join ...` line that `init` printed |
| New join line | `kubeadm token create --print-join-command` |
| Upgrade, control plane | Upgrade the kubeadm package, `kubeadm upgrade plan`, `kubeadm upgrade apply v1.x.y`, then kubelet and restart |
| Upgrade, worker | `drain`, kubeadm package, `kubeadm upgrade node`, kubelet package, restart, `uncordon` |
| Certificates | `kubeadm certs check-expiration`, `kubeadm certs renew all` |

For practice use two or three small VMs. Follow [Creating a cluster with kubeadm](https://kubernetes.io/docs/setup/production-environment/tools/kubeadm/create-cluster-kubeadm/).

### User certificates

> **What we do:** You make a user for the cluster without OCI.
>
> **Why:** You see how Kubernetes itself knows people: by a signed certificate.
>
> **How:** You make a key and a request, the administrator approves it, and the user gets the certificate.
>
> **You are done when:** The certificate is saved, and `can-i` says `no`, because rights are a separate step.

```bash
mkdir -p ~/practice/csr && cd ~/practice/csr
openssl genrsa -out asha.key 2048
openssl req -new -key asha.key -subj "/CN=asha/O=developers" -out asha.csr
cat <<YAML | kubectl apply -f -
apiVersion: certificates.k8s.io/v1
kind: CertificateSigningRequest
metadata:
  name: asha
spec:
  request: $(base64 < asha.csr | tr -d '\n')
  signerName: kubernetes.io/kube-apiserver-client
  expirationSeconds: 86400
  usages: ["client auth"]
YAML
kubectl certificate approve asha
kubectl get csr asha -o jsonpath='{.status.certificate}' | base64 -d > asha.crt
kubectl config set-credentials asha --client-certificate=asha.crt --client-key=asha.key
kubectl auth can-i list pods --as=asha --as-group=developers     # no, until you bind a role
```

**What each line does**

- `mkdir -p ~/practice/csr && cd ~/practice/csr`: a folder for this lab.
- `openssl genrsa -out asha.key 2048`: the private key of the user.
- `openssl req -new ... -subj "/CN=asha/O=developers"`: the *request* for a certificate. `CN` becomes the user name in Kubernetes, and `O` the group.
- `cat <<YAML | kubectl apply -f -`: sends the request to the cluster as an object.
- `kubectl certificate approve asha`: you, the administrator, say yes. The cluster signs it.
- `kubectl get csr asha ... | base64 -d > asha.crt`: takes out the finished certificate.
- `kubectl config set-credentials asha ...`: adds the new user to your access file.
- `kubectl auth can-i list pods --as=asha ...`: `no`: the cluster knows *who* it is, but nobody has given rights yet.

`CN` becomes the user name, and `O` the group. OKE uses OCI IAM instead.

### Runtime security and hardening (CKS)

| Topic | Meaning | Learn it with |
|---|---|---|
| **seccomp** | Limits which kernel calls a process may use | `seccompProfile: RuntimeDefault`, then own profiles |
| **AppArmor** | Limits files and rights of a process, on Ubuntu for example | `securityContext.appArmorProfile` |
| **Falco** | Reports suspicious behaviour, such as a shell in a container | [falco.org](https://falco.org/) |
| **kube-bench** | Checks a cluster against the CIS benchmark | [kube-bench](https://github.com/aquasecurity/kube-bench) |
| **Trivy** | Scans images and files | [trivy.dev](https://trivy.dev/) |
| **Audit policy** | Decides which API calls are recorded, and in which detail | [Auditing](https://kubernetes.io/docs/tasks/debug/debug-cluster/audit/) |
| **RuntimeClass, gVisor** | A stronger wall between container and kernel | [RuntimeClass](https://kubernetes.io/docs/concepts/containers/runtime-class/) |

On managed clusters some CIS checks belong to the provider. Use a benchmark for managed or OKE clusters when one is available.

## How to work in the exam

*Time: about 5 min*

1. Read the rules about permitted websites and equipment before the day.
2. Each task names a cluster or host. **Change there first.** Many points are lost by working in the wrong place.
3. Do easy tasks first, and mark the others.
4. Generate YAML, do not write it.
5. Check each result with a command.
6. Go back to your starting host after each `ssh`.

Do the tasks of [Module 25](25-timed-hands-on-tasks.md) until you stay within the time. Then take a practice exam from the provider.

## Oracle certificates

*Time: about 5 min*

Oracle offers its own cloud certificates, such as Foundations and Architect. They ask about OCI services, and not only about Kubernetes. See [Oracle University](https://education.oracle.com/) for the current list and prices. For an OCI job, *one* OCI certificate and CKA together are a strong combination.

## Skill check

*Time: about 10 min*

1. Which exam needs CKA first?
2. Where are the manifests of the control plane on a kubeadm cluster?
3. `kubectl` gives no answer after you changed the API server manifest. How do you find the reason?
4. Why can you not back up etcd in OKE?
5. Which part of a certificate becomes the group in Kubernetes?

<details>
<summary>Answers</summary>

1. CKS.
2. `/etc/kubernetes/manifests/`.
3. On the node with `crictl ps -a`, `crictl logs` and `journalctl -u kubelet`.
4. Oracle runs the control plane, and you have no access to etcd.
5. The organisation, `O`.

</details>

## References

- [CNCF certifications](https://www.cncf.io/training/certification/)
- [Operating etcd clusters](https://kubernetes.io/docs/tasks/administer-cluster/configure-upgrade-etcd/)
- [Certificate signing requests](https://kubernetes.io/docs/reference/access-authn-authz/certificate-signing-requests/)
