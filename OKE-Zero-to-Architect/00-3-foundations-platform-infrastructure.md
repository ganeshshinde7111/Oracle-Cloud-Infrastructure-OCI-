# Foundation 3: Every Part of a Kubernetes Platform

**Level:** Absolute beginner · **Cost:** Free · **You need to know:** [Foundation 1](00-1-foundations-computers-linux-networks.md) and [Foundation 2](00-2-foundations-cloud-and-oci.md)

Previous: [Foundation 2: Cloud and OCI](00-2-foundations-cloud-and-oci.md) · [Course home](README.md) · Next: [Module 0: Set up your account](00-setup-accounts-and-cost.md)

A Kubernetes cluster alone is not useful. Around it there are networks, disks, databases, certificates, pipelines, monitoring and security. This module explains each part once, so that no later module surprises you.

You do not need to remember all of it now. Read it once, do the two labs, and come back when a later module uses a part.

## Learning objectives

After this module you can:

- Name every part of a production Kubernetes platform and say why it is there
- Explain the network layers, routing, overlay networks and private connections
- Explain storage types and performance words
- Explain databases, caches, queues and backups
- Explain certificates, identity and secrets
- Use Git for daily work
- Say which later module teaches each part

## Time plan

**Total time.** First round: **2 h 45 min** in 2 sessions

| Part | Time | Round | Session |
|---|---|---|---|
| F3.1 The complete map | 5 min | First | 1 |
| F3.2 Compute | 10 min | First | 1 |
| F3.3 Networks in more depth | 10 min | First | 1 |
| Lab F3-A: See the layers | 20 min | First | 1 |
| F3.4 The entrance: from a name to your application | 10 min | First | 1 |
| F3.5 Storage | 5 min | First | 1 |
| F3.6 Data services | 10 min | First | 1 |
| F3.7 Identity, certificates and secrets | 10 min | First | 1 |
| Lab F3-B: Make a certificate and look inside | 20 min | First | 2 |
| F3.8 Kubernetes and its plugins | 5 min | First | 2 |
| F3.9 Git and automation | 25 min | First | 2 |
| F3.10 Observability | 5 min | First | 2 |
| F3.11 Availability and recovery | 5 min | First | 2 |
| F3.12 Cost and organisation | 5 min | First | 2 |
| F3.13 Everything together: one order in the shop | 5 min | First | 2 |
| Key points to remember | 5 min | First | 2 |
| Skill check | 10 min | First | 2 |

The times are estimates for a first try. [How to use them](README.md#how-much-time-you-need).

## F3.1 The complete map

*Time: about 5 min*

```mermaid
flowchart TB
  U["Users"] --> DNS["DNS"] --> WAF["Web firewall"] --> LB["Load balancer"]
  LB --> ING["Ingress or Gateway"]
  subgraph K["Kubernetes cluster"]
    ING --> APP["Application pods"]
    SYS["Cluster services:<br/>DNS, network, storage, autoscaler"]
  end
  APP --> DB[("Database")]
  APP --> CA["Cache"]
  APP --> Q["Queue"]
  APP --> ST["Volumes, object storage"]
  GIT["Git"] --> CI["Pipeline"] --> REG["Image registry"] --> K
  K --> OBS["Metrics, logs, alarms"]
  IAM["Identity"] -.-> K
  V["Vault: keys and secrets"] -.-> K
```

| Part | Question it answers | Theory | Practice |
|---|---|---|---|
| Compute | Where do programs run? | F3.2 | Modules 4, 6, 7 |
| Network | How do parts talk? | F3.3 | Modules 4, 5, 8 |
| Entrance: DNS, firewall, load balancer | How do users come in? | F3.4 | Module 8 |
| Storage | Where is data kept? | F3.5 | Module 9 |
| Data services | How is data organised? | F3.6 | Modules 8, 9 |
| Identity, certificates, secrets | Who are you, and can I trust you? | F3.7 | Modules 5, 13, 14 |
| Kubernetes and its plugins | Who coordinates everything? | F3.8 | Modules 3, 10 |
| Git and automation | How do changes arrive? | F3.9 | Modules 2, 15 |
| Observability | Is it healthy? | F3.10 | Module 12 |
| Availability and recovery | What if something breaks? | F3.11 | Modules 11, 16 |
| Cost and organisation | Who pays and who decides? | F3.12 | Modules 0, 16 |

## F3.2 Compute

*Time: about 10 min*

### From hardware to a pod

```text
Physical server  >  hypervisor  >  virtual machine (node)  >  container runtime  >  pod  >  container
```

| Term | Meaning |
|---|---|
| **Bare metal** | You get the whole physical server, without a hypervisor. For the highest performance or special licenses |
| **Virtual machine** | A part of a server. The normal choice for nodes |
| **Core and thread** | A core can often do two threads at once. On x86, OCI counts 1 OCPU = 1 core = 2 threads (vCPUs) |
| **Overcommit** | Promising more than exists, because not all use it at the same time. Works for CPU, dangerous for memory |
| **Throttling** | A program wants more CPU than its limit, and is slowed down |
| **OOM kill** | "Out of memory": the kernel stops a program that used too much |
| **NUMA** | In large servers, each processor has its "near" memory. Important only for very fast workloads |

**Picture: boxes inside boxes**

```mermaid
flowchart TB
  subgraph H["Physical server"]
    subgraph V1["Virtual machine = Kubernetes node"]
      subgraph P1["Pod"]
        C1["Container<br/>web"]
        C2["Container<br/>log helper"]
      end
      subgraph P2["Pod"]
        C3["Container<br/>database"]
      end
    end
    V2["Virtual machine<br/>of another customer"]
  end
```

**How to read it**

1. Begin outside: one physical server in the data centre.
2. The hypervisor divides it into virtual machines. Yours is a Kubernetes *node*. The other one may belong to somebody else and cannot see yours.
3. In the node, Kubernetes starts pods.
4. In a pod run one or more containers with your programs.
5. If a box breaks, everything **inside** it is gone, but nothing outside. This tells you what to protect.

### GPU and AI hardware

A CPU has few, clever cores. A **GPU** has thousands of simple ones, which do the same calculation on many numbers at once. Neural networks need exactly this.

| Term | Meaning |
|---|---|
| **Training** | Teaching a model. Needs many GPUs for a long time |
| **Inference** | Using a finished model to answer questions |
| **Driver, CUDA** | Software from NVIDIA that lets programs use the GPU |
| **Device plugin** | Tells Kubernetes how many GPUs a node has |
| **RDMA, cluster network** | Very fast direct connection between GPU servers |

### Linux parts on every node

| Part | Job |
|---|---|
| **systemd** | Starts services such as the kubelet, and starts them again after a crash. `systemctl status kubelet` |
| **journal** | The logs of these services. `journalctl -u kubelet` |
| **Package manager** | Installs software: `dnf` on Oracle Linux, `apt` on Ubuntu |
| **SELinux** | An extra guard in the kernel that limits what a process may touch |
| **Kernel modules, sysctl** | Kernel parts and settings, for example for networking |
| **Time synchronisation (NTP/chrony)** | Wrong time breaks certificates, tokens and logs |

## F3.3 Networks in more depth

*Time: about 10 min*

### The layers

Network people divide the work into layers. Each layer uses the one below. You need four of them:

| Layer | Name | Works with | Typical problem |
|---|---|---|---|
| 2 | Data link | MAC addresses, inside one network | Rare in the cloud |
| 3 | Network | IP addresses, routing | No route |
| 4 | Transport | TCP and UDP ports | Port blocked by a firewall |
| 7 | Application | HTTP, DNS, TLS content | Wrong host name, 404, 502 |

**Test from the bottom up.** Is there a route? Is the port open? Then: does the application answer correctly?

### Routing

A **route table** is a list of rules: "for this range, go there". If several rules fit, the **most exact** one wins. Example for a private subnet:

| Destination | Next step |
|---|---|
| `10.0.0.0/16` | Stay in the VCN |
| OCI services | Service gateway |
| `192.168.0.0/16` | The company network, through the DRG |
| `0.0.0.0/0` | Everything else: NAT gateway |

The answer must also find its way back. If the request takes one path and the answer another, firewalls drop it. This is *asymmetric routing*.

### Connecting networks

| Connection | Meaning |
|---|---|
| **Peering** | Two VCNs are connected privately. Their ranges must **not** overlap |
| **DRG**, dynamic routing gateway | The central router of OCI for VCNs, regions and offices |
| **VPN** | An encrypted tunnel through the internet. Quick and cheap |
| **FastConnect** | A private line to OCI. Reliable and fast |
| **Private endpoint** | A service gets an address inside your own network |

### How Kubernetes uses the network

Kubernetes demands: every pod has its own address, and every pod can reach every other pod. The **CNI** plugin does this. Two ways exist:

| Way | Idea | Example in OKE |
|---|---|---|
| **Overlay** | Pod packets are put in an envelope and sent from node to node. Pod addresses exist only in the cluster | flannel (VXLAN) |
| **Native** | Pods get real addresses of the cloud network | VCN-native pod networking |

**Picture: overlay or native network**

```mermaid
flowchart TB
  subgraph O["Overlay (flannel)"]
    direction LR
    OA["Pod 10.244.1.5"] --> ON1["Node 10.0.1.10<br/>puts it in an envelope"] -->|"10.0.1.10 to 10.0.1.11"| ON2["Node 10.0.1.11<br/>opens the envelope"] --> OB["Pod 10.244.2.7"]
  end
  subgraph N["Native (VCN-native)"]
    direction LR
    NA["Pod 10.0.32.5"] -->|"10.0.32.5 to 10.0.32.9"| NB["Pod 10.0.32.9"]
  end
  O ~~~ N
```

**How to read it**

1. **Above:** the network between the nodes does not know the pod addresses. So the first node puts the packet in an envelope with the address of the second node.
2. The second node opens it and gives the content to the pod.
3. **Below:** pods have real addresses of the VCN. No envelope is needed, and firewalls can see each pod.
4. The price of the lower way: each pod uses one address of your network.

An envelope needs space. The biggest packet size is called **MTU**. If it is set wrongly, small requests work and large ones hang.

There are always three separate ranges, and they must not overlap: **nodes**, **pods** and **services**.

**kube-proxy** writes rules into the Linux firewall of each node (*iptables* or *IPVS*). They turn the address of a Service into the address of a pod.

### Lab F3-A: See the layers

> **Time:** about 20 min
>
> **What we do:** You look at your own computer's addresses, routes and one encrypted connection.
>
> **Why:** A network fault always sits in one layer. You learn which command shows which layer.
>
> **How:** You go from the bottom to the top: address, route, name, connection, encryption, HTTP.
>
> **You are done when:** You can point to the line that shows the address, the certificate and the HTTP status.

On Linux or WSL:

```bash
ip addr                              # my addresses and network cards
ip route                             # my route table. "default" is the way to the internet
getent hosts docs.oracle.com         # layer 7: DNS answer
curl -sv https://docs.oracle.com -o /dev/null 2>&1 | grep -E 'Connected|SSL connection|subject|issuer|< HTTP'
```

**What each line does**

- `ip addr`: shows your network cards and addresses (layers 2 and 3).
- `ip route`: shows where packets go. The line `default` is used for everything that has no better line.
- `getent hosts docs.oracle.com`: asks for the address of a name, as every program on this computer would do it.
- `curl -sv ... -o /dev/null`: opens the page. `-s` hides the progress, `-v` shows each step, and `-o /dev/null` throws the page away.
- `2>&1 | grep -E '...'`: the steps are printed on the error channel. `2>&1` joins it with the normal output, so that `grep` can keep the important lines.

The last command shows, in order: the connection to an address and port (layer 4), the encryption (TLS), the certificate with its issuer, and the HTTP answer (layer 7).

## F3.4 The entrance: from a name to your application

*Time: about 10 min*

| Part | Job | In OCI |
|---|---|---|
| **Domain** | The name that you rent, such as `example.com` | Bought from a registrar |
| **DNS zone and records** | `A` = name to IPv4 address, `CNAME` = name to another name, `TXT` = free text, for example as proof of ownership | OCI DNS |
| **TTL** | How long others may remember the DNS answer. Lower it *before* you change an address | |
| **CDN** | Copies of pictures and files near the user | |
| **WAF**, web application firewall | Reads web requests and blocks attacks such as SQL injection | OCI WAF |
| **DDoS protection** | Defends against floods of traffic | Built into OCI for the network layers |
| **Load balancer** | Shares traffic, checks health, ends TLS | Load Balancer, Network Load Balancer |
| **Ingress, Gateway** | Rules for host names and paths | Add-ons or your own installation |
| **API gateway** | One door for many APIs, with login and limits for each client | OCI API Gateway |
| **Service mesh** | Encryption, retries and traffic division *between* services inside | Istio add-on |

**Ways to share traffic:** *round robin* (one after the other), *least connections* (to the one with the least work), *IP hash* (the same client always goes to the same server).

**Session persistence** ("sticky") sends a user always to the same server. It is a workaround for applications that keep state in memory. It is better to keep the session in a cache or database.

**Picture: the entrance, step by step**

```mermaid
flowchart LR
  U["User"] --> D["DNS<br/>finds the address"] --> W["WAF<br/>stops attacks"] --> L["Load balancer<br/>ends TLS, picks a target"] --> G["Gateway<br/>reads host and path"] --> S["Service<br/>picks a pod"] --> P["Pod<br/>answers"]
```

**How to read it**

1. Every station has exactly one main job. Read the second line in each box.
2. A request passes all of them within milliseconds.
3. If a page does not open, ask at which station it stops. An error 502 or 503 usually comes from the load balancer or gateway: it was reached, but found no healthy target.

## F3.5 Storage

*Time: about 5 min*

| Type | How you use it | Strong at | Weak at |
|---|---|---|---|
| **Local disk (NVMe)** | Disk inside the server | Very fast | Lost with the server |
| **Block** | A disk through the network | Databases | One machine at a time |
| **File** (NFS) | A shared folder | Many readers and writers | Slower for tiny operations |
| **Parallel file** (Lustre) | One folder, spread over many servers | AI training, simulations | Price, special use |
| **Object** | Upload and download through HTTP | Unlimited, cheap, backups | Cannot change a part of a file |

| Word | Meaning |
|---|---|
| **IOPS** | Read and write operations in one second. Important for databases |
| **Throughput** | Megabytes in one second. Important for large files |
| **Latency** | Waiting time for one operation |
| **Durability** | The probability that data is not lost |
| **Replication** | Several copies at the same time. Protects against broken disks, **not** against deletion by mistake |
| **Backup** | A copy from an earlier time, in another place. Protects also against mistakes and attacks |
| **iSCSI, paravirtualized** | Two ways to connect a block volume to a machine |

**Picture: which storage do I need?**

```mermaid
flowchart TD
  A["I must keep data"] --> B{"Does the application<br/>use an API for files?"}
  B -->|yes| O["Object Storage"]
  B -->|no| C{"Must several nodes<br/>write at once?"}
  C -->|no| BV["Block Volume"]
  C -->|yes| D{"Huge speed for<br/>many servers?"}
  D -->|no| F["File Storage"]
  D -->|yes| L["Lustre"]
```

**How to read it**

1. Answer the diamonds from top to bottom.
2. Object Storage comes first, because it is the cheapest and simplest, if the application can use it.
3. A database normally ends at Block Volume, a shared upload folder at File Storage.
4. Lustre is only for special work, such as large AI training.

**The 3-2-1 rule for backups:** three copies, on two kinds of storage, one of them in another place.

## F3.6 Data services

*Time: about 10 min*

### Databases

| Kind | Idea | Examples | Use |
|---|---|---|---|
| **Relational (SQL)** | Tables with fixed columns and relations | MySQL, PostgreSQL, Oracle Database | Orders, payments, users |
| **Document, key-value (NoSQL)** | Flexible documents, or a value for each key | MongoDB, Oracle NoSQL, Redis | Catalogues, sessions |
| **Search** | Finds words in large texts | OpenSearch | Search box, logs |
| **Time series** | Numbers with a time | Prometheus | Metrics |
| **Vector** | Finds things with a similar meaning | Oracle Database 23ai and later, pgvector | AI search |

| Word | Meaning |
|---|---|
| **Transaction** | Several steps that all happen or none. Money must leave one account *and* arrive in the other |
| **Primary and replica** | One server writes, others have copies for reading and for failure |
| **Failover** | A replica takes over |
| **Schema migration** | Changing the tables for a new version of the application |
| **Connection pool** | Keeps connections open, because opening them is slow |

**Database inside or outside of Kubernetes?** Start with a managed service outside. You get backups, patches and failover. Run a database inside only if you have a strong reason, a good operator and people who know it.

### Cache and queue

- A **cache** (Redis, Valkey) keeps frequent answers in memory. It makes the system faster and relieves the database. It may be lost at any time.
- A **queue** (OCI Queue, RabbitMQ) or **stream** (OCI Streaming, Kafka) holds messages until somebody works on them. The shop accepts the order at once, and the email is sent later. If the email service is down, no order is lost.

**Picture: cache and queue at work**

```mermaid
flowchart LR
  U["Customer"] --> S["Shop"]
  S -->|"1. ask first"| C["Cache"]
  S -->|"2. only if not there"| D[("Database")]
  S -->|"3. order placed"| Q["Queue"]
  Q -->|"4. when there is time"| E["Email service"]
```

**How to read it**

1. The shop looks in the cache first. Most questions end there, and the database stays calm.
2. Only missing answers come from the database.
3. After an order, the shop puts a message in the queue and answers the customer **at once**.
4. The email service takes the message later. If it is down for an hour, the messages wait, and nothing is lost.

## F3.7 Identity, certificates and secrets

*Time: about 10 min*

### Identity

| Term | Meaning |
|---|---|
| **Authentication** | Who are you? |
| **Authorization** | What may you do? |
| **Single sign-on, federation** | One company login for many systems |
| **OIDC, OAuth 2.0** | Standards with which systems trust a common login |
| **Token (JWT)** | A signed ticket with name, rights and end time |
| **Machine identity** | Programs and servers need an identity as well: ServiceAccount, instance principal, workload identity |

### Certificates and trust (PKI)

How can a browser trust a server that it has never seen?

1. The owner creates a private key and a **signing request (CSR)**.
2. A **certificate authority (CA)** checks that the domain belongs to the owner, and signs the certificate.
3. The browser already knows the CA. It checks the signature, the name and the end date.
4. Both sides agree on a secret key for this connection. From now on everything is encrypted.

```text
Root CA (trusted by your computer)  >  Intermediate CA  >  shop.example.com
```

**Picture: the chain of trust**

```mermaid
flowchart TB
  R["Root CA<br/>known by your computer"] -->|signs| I["Intermediate CA"]
  I -->|signs| S["Certificate of<br/>shop.example.com"]
  B["Browser"] -->|"1. gets"| S
  B -->|"2. who signed it?"| I
  B -->|"3. do I know this one?"| R
```

**How to read it**

1. The arrows downwards show who signed whom.
2. The browser goes the other way: from the shop up to a name that it already knows.
3. If it arrives at a known root CA, it trusts the shop.
4. A self-signed certificate has no box above it. So the browser finds nobody it knows, and warns you.

If one certificate in the chain is missing, you see *unknown authority*. With **mutual TLS (mTLS)** the client also shows a certificate. Kubernetes uses this between its own parts. **Certificates end.** Automatic renewal, for example with *cert-manager*, prevents one of the most common outages.

### Lab F3-B: Make a certificate and look inside

> **Time:** about 20 min
>
> **What we do:** You make your own TLS certificate and read what is written in it.
>
> **Why:** In Module 8 you put a certificate on a load balancer. *Expired* and *wrong name* are common faults, and you find them by reading the certificate.
>
> **How:** `openssl` makes a key and a certificate that signs itself.
>
> **You are done when:** You can read the name and the end date from the output.

```bash
mkdir -p ~/practice/tls && cd ~/practice/tls
openssl req -x509 -newkey rsa:2048 -nodes -days 30 \
  -keyout shop.key -out shop.crt -subj "/CN=shop.local" -addext "subjectAltName=DNS:shop.local"
openssl x509 -in shop.crt -noout -subject -issuer -dates
```

**What each line does**

- `mkdir -p ~/practice/tls && cd ~/practice/tls`: a folder for this lab.
- `openssl req -x509 -newkey rsa:2048`: makes a new key and a certificate in one step. `-x509` means: sign it yourself, do not ask an authority.
- `-nodes -days 30`: the key has no password, and the certificate ends after 30 days.
- `-keyout shop.key -out shop.crt`: the private key (secret) and the certificate (public).
- `-subj ... -addext "subjectAltName=..."`: the name for which the certificate is valid. Browsers read only the `subjectAltName`.
- `openssl x509 -in shop.crt -noout -subject -issuer -dates`: reads the certificate: for whom, by whom, from when until when.

Subject and issuer are the same: it signed itself. No browser will trust it, but it is good enough for labs.

### Security words

| Word | Meaning |
|---|---|
| **Vulnerability, CVE** | A security hole / its public number |
| **Patch** | The correction |
| **Attack surface** | Everything an attacker can reach. Make it small |
| **Zero trust** | Do not trust anyone only because they are "inside". Check every request |
| **Supply chain** | All foreign code and images you use. An attack there reaches you as well |
| **SBOM** | The list of ingredients of a software |
| **Hardening** | Turning off what is not needed |
| **Compliance** | Following rules such as PCI DSS (payment cards) or GDPR (personal data) |

## F3.8 Kubernetes and its plugins

*Time: about 5 min*

Kubernetes itself does not contain a network, a disk driver or a container runtime. It defines **sockets**, and others build the plugs:

| Interface | For | In OKE |
|---|---|---|
| **CRI**, container runtime interface | Running containers | CRI-O |
| **CNI**, container network interface | Pod network | VCN-native plugin or flannel |
| **CSI**, container storage interface | Volumes | Block Volume, File Storage and Lustre drivers |
| **Cloud controller** | Load balancers, node information | Oracle's cloud controller manager |
| **Admission webhook** | Checks or changes objects at the entrance | Image policy, your own rules |
| **CRD and operator** | New object types | OCI Service Operator, Istio |

### What a cluster needs besides your application

| Component | Why |
|---|---|
| **CoreDNS** | Names inside the cluster |
| **kube-proxy** | Makes Services work |
| **CNI plugin** | Pod addresses |
| **CSI driver** | Disks |
| **Metrics Server** | CPU and memory numbers for `kubectl top` and autoscaling |
| **Autoscaler** | More or fewer nodes |
| **Ingress or gateway controller** | Web entrance |
| **cert-manager** | Certificates |
| **Log and metric agents** | Observability |
| **Policy tool** (Kyverno, Gatekeeper) | Rules such as "no container as root" |

OKE brings the most important ones as *add-ons*. The rest is your choice, and also your work at each upgrade. Install only what you need.

**Helm and Kustomize** help with many YAML files. *Helm* is like a package manager: templates with values. *Kustomize* takes a base and puts small changes for each environment on top.

## F3.9 Git and automation

*Time: about 25 min*

### Git

Git stores every version of your files, with author and reason.

| Term | Meaning |
|---|---|
| **Repository** | The project with its whole history |
| **Commit** | One saved state with a message |
| **Branch** | A parallel line of work |
| **Merge** | Bring a branch back into the main line |
| **Remote, push, pull** | The copy on a server, sending to it, getting from it |
| **Pull request** | "Please check and accept my change" |
| **`.gitignore`** | Files that must never be stored, such as keys |

```bash
mkdir -p ~/practice/git && cd ~/practice/git && git init -b main
git config user.name "Learner" && git config user.email "learner@example.com"
echo "replicas: 2" > app.yaml
git add app.yaml && git commit -m "Start with two replicas"
git switch -c more-replicas
echo "replicas: 5" > app.yaml && git commit -am "Scale to five"
git diff main                 # what is different?
git switch main && git merge more-replicas
git log --oneline
git revert --no-edit HEAD     # go back, and keep the history
cat app.yaml                  # replicas: 2
```

**What each line does**

- `git init -b main`: makes the folder a repository. The first branch is called `main`.
- `git config user.name ...`: Git writes this name into each commit. Here it is valid only for this repository.
- `echo "replicas: 2" > app.yaml`: the file that you want to follow over time.
- `git add app.yaml && git commit -m "..."`: `add` chooses what goes into the next save point, and `commit` saves it with a message.
- `git switch -c more-replicas`: makes a new branch and goes there. `main` stays as it is.
- `git commit -am "Scale to five"`: `-a` takes all changed files that Git already knows, so no `add` is needed.
- `git diff main`: shows the difference between `main` and your work. This is what a colleague sees in a pull request.
- `git switch main && git merge more-replicas`: goes back to `main` and brings your change in.
- `git log --oneline`: the history, one line for each commit.
- `git revert --no-edit HEAD`: makes a *new* commit that undoes the last one. The history stays complete.
- `cat app.yaml`: proves that the old value is back.

You have just done what GitOps does with a cluster: change, review, merge, revert.

**Picture: two branches in Git**

```mermaid
gitGraph
  commit id: "2 replicas"
  branch more-replicas
  commit id: "5 replicas"
  checkout main
  merge more-replicas
  commit id: "revert to 2"
```

**How to read it**

1. Each dot is a saved state, a commit. Time goes to the right.
2. The second line is the branch, where you can try something without disturbing the main line.
3. At the merge, the change comes into the main line. In a team this happens after a review.
4. The last dot is the revert. It does not delete history. It adds a new state that is equal to the old one.

### Automation tools

| Tool | Job | Example |
|---|---|---|
| **Terraform / OpenTofu** | *Creates* cloud resources | VCN, cluster |
| **Ansible** | *Configures* existing servers | Install packages |
| **Pipeline** | Builds and tests each change | GitHub Actions, OCI DevOps, Jenkins |
| **Registry** | Stores images and charts | OCIR |
| **GitOps tool** | Makes the cluster equal to Git | Argo CD, Flux |

**Idempotent** means: doing it twice gives the same result as doing it once. `kubectl apply` and Terraform are idempotent. A script with `create` is often not.

### Ways to release

| Way | How | Good | Bad |
|---|---|---|---|
| **Recreate** | Stop the old, start the new | Simple | Downtime |
| **Rolling** | Replace one by one | No downtime. The default in Kubernetes | Both versions run for a while |
| **Blue/green** | Complete second environment, then switch | Fast way back | Double cost for a while |
| **Canary** | First 5% of the users, then more | Small risk | Needs good monitoring |

**Picture: three ways to release**

```mermaid
flowchart TB
  subgraph R["Rolling"]
    direction LR
    R1["v1 v1 v1"] --> R2["v2 v1 v1"] --> R3["v2 v2 v1"] --> R4["v2 v2 v2"]
  end
  subgraph B["Blue/green"]
    direction LR
    B1["100% on blue v1<br/>green v2 is ready"] --> B2["switch: 100% on green v2<br/>blue v1 waits"]
  end
  subgraph C["Canary"]
    direction LR
    C1["95% v1<br/>5% v2"] --> C2["50% v1<br/>50% v2"] --> C3["100% v2"]
  end
  R ~~~ B ~~~ C
```

**How to read it**

1. **Rolling:** single copies are exchanged. For a time both versions answer users.
2. **Blue/green:** the new version is complete and waiting. One switch moves everybody. Going back is the same switch.
3. **Canary:** a small group tests the new version first. You go on only if the numbers are good.

## F3.10 Observability

*Time: about 5 min*

| Part | Job | Tools |
|---|---|---|
| **Collect** | Agents read numbers and logs | Prometheus, Fluent Bit, OpenTelemetry, OCI agents |
| **Store** | Keep them for days or months | OCI Monitoring, OCI Logging, Prometheus, OpenSearch |
| **Show** | Graphs and search | Grafana, OCI Console |
| **Tell** | Inform the right person | OCI Alarms and Notifications, Alertmanager |

People with **on-call** duty react to alarms. A **runbook** tells them what to do. After an incident a **blameless postmortem** asks "why could this happen?", not "who did it?".

## F3.11 Availability and recovery

*Time: about 5 min*

**What does "99.9%" mean?**

| Availability | Permitted downtime in 30 days |
|---|---|
| 99% | About 7 hours |
| 99.9% | About 43 minutes |
| 99.95% | About 22 minutes |
| 99.99% | About 4 minutes |

**In a chain, availabilities multiply.** Three services in a row with 99.9% each give 0.999 × 0.999 × 0.999 = 99.7%. **Side by side they help each other.** If one of two independent copies is enough, and each has 99%, both fail together only 0.01% of the time. This is why redundancy is so strong, as long as the copies do *not* share a cause of failure.

| Failure | Protection |
|---|---|
| A process crashes | Restart by Kubernetes |
| A node dies | Several replicas on different nodes |
| A data centre fails | Nodes in several availability or fault domains |
| A region fails | Second region, copied data, tested plan |
| A person deletes data | Backup, limited rights |
| A bad release | Rollback, canary |

**Picture: in a row or side by side**

```mermaid
flowchart LR
  subgraph A["In a row: 99.7%"]
    A1["99.9%"] --> A2["99.9%"] --> A3["99.9%"]
  end
  subgraph B["Side by side: 99.99%"]
    B1["Copy 1: 99%"]
    B2["Copy 2: 99%"]
  end
  A ~~~ B
```

**How to read it**

1. In the left group, a request needs all three parts. Each one can break the chain, so the result is **worse** than each part.
2. In the right group, one working copy is enough. Both must fail together, so the result is **better** than each copy.
3. This is the reason why cloud designs copy everything that is important.

An **SLA** is a promise in a contract, usually with money back. An **SLO** is your own target.

## F3.12 Cost and organisation

*Time: about 5 min*

| Word | Meaning |
|---|---|
| **Pay-as-you-go / commitment** | Pay for use / promise an amount and get a better price |
| **Right-sizing** | Choosing the size that you really need |
| **Tag** | Shows which team causes which cost |
| **FinOps** | Technology and finance look at cloud cost together |
| **Quota** | Hard limit for a compartment or namespace |

| Role | Work |
|---|---|
| **Developer** | Writes the application, image and manifests |
| **Platform engineer** | Builds and runs clusters for the developers |
| **SRE**, site reliability engineer | Reliability, monitoring, incidents |
| **Security engineer** | Rules, checks, reactions |
| **Architect** | Needs, design, decisions |

**Environments:** *development* to try, *test/staging* to check a copy of production, *production* for customers. Keep them in separate compartments, and production in its own cluster.

## F3.13 Everything together: one order in the shop

*Time: about 5 min*

1. Asha changes the code and opens a **pull request**. A colleague approves it.
2. The **pipeline** tests, builds the **image**, **scans** it and pushes it to **OCIR**.
3. **Argo CD** sees the new version in **Git** and updates the **Deployment**.
4. The **scheduler** finds nodes. The **kubelet** pulls the image. **CNI** gives an address, **CSI** connects a disk.
5. The **readiness probe** succeeds, and the **Service** sends traffic.
6. A customer opens the shop. **DNS** gives the address, the **WAF** checks, the **load balancer** ends **TLS**, and the **Gateway** chooses the service.
7. The pod uses its **workload identity** to get the database password from the **Vault**. It stores the order in **MySQL** and puts a message in the **queue**.
8. **Metrics** show more traffic. The **HPA** starts more pods, and the **autoscaler** adds a node.
9. At night a **backup** goes to another region. Tomorrow a node image gets **patched** without a break.

Read this list again at the end of the course. You should then be able to build every step.

**Animation: one order in the shop**

The most important part of this story as an animation.

![Animation: One order in the shop](images/order.gif)

<details>
<summary>The steps as text</summary>

1. The customer opens a product. The load balancer picks a healthy shop pod.
2. The shop asks the cache first. The product is there, so the database can rest.
3. The customer orders. The shop stores the order in the database.
4. The shop puts a message in the queue: send an email.
5. The customer gets the answer at once. Nobody waits for the email.
6. The email service takes the message when it has time, and sends the email.

</details>

## Key points to remember

*Time: about 5 min*

- Kubernetes is the centre, but network, storage, identity, automation and monitoring decide if the platform is good.
- Test networks from the lower layer to the upper one.
- Node, pod and service ranges must not overlap with each other or with connected networks.
- Replication is not a backup.
- Prefer managed databases to your own database in the cluster.
- A certificate proves identity, and it ends. Automate the renewal.
- CRI runs containers, CNI connects them, CSI gives them disks.
- Two independent copies are better than one very good one.
- Everything that matters is in Git.

## Skill check

*Time: about 10 min*

1. Which layer does a rule for "TCP port 443" belong to?
2. A route table has `10.0.0.0/16` and `0.0.0.0/0`. Which rule is used for `10.0.5.9`?
3. Why must two VCNs that you want to connect have different ranges?
4. Someone deletes a table by mistake. Does the replica help?
5. What do CRI, CNI and CSI connect?
6. Which of these fits a payment: SQL database, cache, or object storage?
7. A browser says that the certificate authority is unknown. Name two possible reasons.
8. Why is a queue useful between the order service and the email service?
9. Two services in a row have 99.9% each. What is the total?
10. What is the difference between Terraform and Argo CD?

<details>
<summary>Answers</summary>

1. Layer 4.
2. `10.0.0.0/16`, because it is more exact.
3. Otherwise a router cannot know which side an address belongs to.
4. No. The deletion is copied as well. You need a backup.
5. Container runtime, network and storage with Kubernetes.
6. A SQL database, because of transactions.
7. It is self-signed or from a private CA, or the intermediate certificate is missing.
8. Orders continue when the email service is slow or down. The messages wait.
9. About 99.8%.
10. Terraform creates cloud resources. Argo CD keeps the objects inside the cluster equal to Git.

</details>

## References

- [Kubernetes documentation: concepts](https://kubernetes.io/docs/concepts/)
- [OCI networking overview](https://docs.oracle.com/en-us/iaas/Content/Network/Concepts/overview.htm)
- [Pro Git, free book](https://git-scm.com/book/en/v2)
- [Google SRE books, free to read](https://sre.google/books/)
- [CNCF landscape: all cloud native tools](https://landscape.cncf.io/)
