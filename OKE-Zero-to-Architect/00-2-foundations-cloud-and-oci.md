# Foundation 2: Cloud and OCI from Zero

**Level:** Absolute beginner · **Cost:** Reading is free. The lab uses a small machine that you delete · **You need to know:** [Foundation 1](00-1-foundations-computers-linux-networks.md)

Previous: [Foundation 1: Computers, Linux, networks](00-1-foundations-computers-linux-networks.md) · [Course home](README.md) · Next: [Foundation 3: Every part of a platform](00-3-foundations-platform-infrastructure.md)

## Learning objectives

After this module you can:

- Explain how computing moved from own servers to virtual machines, cloud, containers and Kubernetes, and why
- Explain IaaS, PaaS and SaaS, and who is responsible for what
- Find your way in OCI: region, availability domain, tenancy, compartment
- Explain who may do what, with users, groups and policies
- Draw a simple network in OCI
- Say in two sentences what Docker, Kubernetes and OKE are

## Time plan

**Total time.** First round: **1 h 55 min** in 2 sessions

| Part | Time | Round | Session |
|---|---|---|---|
| F2.1 The story: why each technology exists | 10 min | First | 1 |
| F2.2 What is the cloud? | 10 min | First | 1 |
| F2.3 Where things are in OCI | 5 min | First | 1 |
| F2.4 How things are organised | 5 min | First | 1 |
| F2.5 Who may do what: IAM | 5 min | First | 1 |
| F2.6 The network in OCI | 10 min | First | 1 |
| F2.7 Compute, storage and other services | 5 min | First | 1 |
| F2.8 Kubernetes and OKE in one page | 5 min | First | 1 |
| F2.9 Lab F2-A: Look around, then build one server | 45 min | First | 2 |
| Key points to remember | 5 min | First | 2 |
| Skill check | 10 min | First | 2 |

The times are estimates for a first try. [How to use them](README.md#how-much-time-you-need).

## F2.1 The story: why each technology exists

*Time: about 10 min*

Each step solved a problem of the step before it. If you know the problems, you do not need to memorise the technology.

| Step | How it works | Problem that remains |
|---|---|---|
| **1. Own physical servers** | You buy a machine for each application | Weeks to order. Most of the machine is idle. If it breaks, the application stops |
| **2. Virtual machines** | Software called a **hypervisor** splits one machine into several virtual ones. Each has its own OS | Each VM carries a complete OS: large, slow to start, and must be patched |
| **3. Cloud** | You rent VMs from a provider in minutes, and pay for use | "It works on my laptop" but not on the server, because versions differ |
| **4. Containers** | The application and its libraries go into one package. All containers share the OS kernel | Who starts, connects, updates and repairs hundreds of containers on many machines? |
| **5. Kubernetes** | You say what you want, and Kubernetes keeps it running on a group of machines | Kubernetes itself is hard to install, upgrade and repair |
| **6. Managed Kubernetes (OKE)** | Oracle runs the difficult part. You run your applications | You still need to know Kubernetes, networks and security. That is this course |

```mermaid
flowchart LR
  A["Physical<br/>server"] --> B["Virtual<br/>machine"] --> C["Cloud"] --> D["Container<br/>(Docker)"] --> E["Kubernetes"] --> F["OKE"]
```

### The same in one picture

```text
Physical server      Virtual machines              Containers
+------------+       +------+ +------+             +-----+ +-----+ +-----+
|  App A, B  |       |App A | |App B |             |App A| |App B| |App C|
|  Libraries |       |Libs  | |Libs  |             |Libs | |Libs | |Libs |
|     OS     |       |OS    | |OS    |             +-----+-+-----+-+-----+
|  Hardware  |       +------+-+------+             |  Container runtime  |
+------------+       |  Hypervisor   |             |   One shared OS     |
                     |   Hardware    |             |      Hardware       |
                     +---------------+             +---------------------+
```

### Three definitions to learn by heart

- **Docker** is a tool that packs an application with everything it needs into an *image*, and runs that image as a *container*.
- **Kubernetes** is a system that runs containers on many machines, and keeps them in the state you asked for.
- **OKE** (Oracle Cloud Infrastructure Kubernetes Engine) is Kubernetes as a service: Oracle operates the brain of the cluster for you.

## F2.2 What is the cloud?

*Time: about 10 min*

The cloud is computers of a provider that you rent over the internet. Five properties make it different from normal hosting:

| Property | Meaning |
|---|---|
| Self-service | You create a server yourself, without calling anyone |
| Reachable by network | Through a web page or an API |
| Shared resources | Many customers share the hardware, separated from each other |
| Elastic | You add or remove capacity when you need it |
| Measured | You pay for what you use, like electricity |

**The danger of the last point:** a forgotten server costs money all night. Deleting is part of the work.

### Service models

Think of pizza. You can make it at home, buy it frozen, order it, or eat in a restaurant. Each time somebody else does more of the work.

| Model | You manage | Provider manages | Example in OCI |
|---|---|---|---|
| **IaaS**, infrastructure | OS, runtime, application, data | Building, hardware, virtualization | Compute, block volumes |
| **PaaS**, platform | Application, data | Also OS and runtime | OKE control plane, MySQL HeatWave |
| **SaaS**, software | Your data and users | Everything else | Oracle Fusion applications |

**Picture: who does the work?**

```mermaid
flowchart LR
  subgraph I["IaaS: a virtual machine"]
    direction TB
    I1["You: application, data"] --- I2["You: runtime, OS"] --- I3["Provider: hardware"]
  end
  subgraph P["PaaS: managed database"]
    direction TB
    P1["You: application, data"] --- P2["Provider: runtime, OS"] --- P3["Provider: hardware"]
  end
  subgraph S["SaaS: finished software"]
    direction TB
    S1["You: data, users"] --- S2["Provider: application, OS"] --- S3["Provider: hardware"]
  end
  I ~~~ P ~~~ S
```

**How to read it**

1. Compare the three columns from left to right.
2. The word "You" appears less and less. The provider takes over one more layer each time.
3. Your data and your users are always your responsibility. This never changes.
4. OKE is in the middle: Oracle runs the control plane, and you run nodes and applications.

**Shared responsibility.** The provider protects the cloud itself. You protect what you put *into* it: passwords, rights, open ports, old versions and data. Most cloud security incidents come from mistakes on the customer's side.

### Scaling and availability

| Term | Meaning |
|---|---|
| **Vertical scaling** (up) | A bigger machine. Simple, but there is a maximum |
| **Horizontal scaling** (out) | More machines. Needs stateless applications and a load balancer |
| **High availability** | The service continues when one part fails, because nothing important exists only once |
| **Single point of failure** | A part that stops everything when it breaks. Find and remove it |
| **Disaster recovery** | How you continue when a complete region fails |
| **Managed service** | The provider does the operation: patches, backups, repair |

## F2.3 Where things are in OCI

*Time: about 5 min*

| Term | Meaning | Comparison |
|---|---|---|
| **Region** | A place with data centres, such as Mumbai or Frankfurt | A city |
| **Availability domain (AD)** | One or more separate data centres in a region. Some regions have three, many have one | A building |
| **Fault domain (FD)** | A group of hardware inside an AD. Every AD has three | A floor with its own power |

If you run three copies of an application, put them in different ADs, or at least in different FDs. Then one failure does not stop all of them.

Some resources belong to a region (a VCN), and some to one AD (a block volume, a VM). A disk in one AD cannot be connected to a machine in another. This causes real problems in Kubernetes, so remember it.

**Picture: a region with its buildings and floors**

```mermaid
flowchart TB
  R["Region, for example Frankfurt"] --> A1["Availability domain 1"]
  R --> A2["Availability domain 2"]
  R --> A3["Availability domain 3"]
  A1 --> F1["FD 1<br/>copy 1"] & F2["FD 2"] & F3["FD 3"]
  A2 --> G1["FD 1<br/>copy 2"]
  A3 --> H1["FD 1<br/>copy 3"]
```

**How to read it**

1. The region is the city. It contains one or three separate buildings, the availability domains.
2. Each building has three floors, the fault domains. The picture shows all of them only for the first building.
3. The application has three copies, each in another building.
4. If building 1 loses power, copies 2 and 3 still work.
5. In a region with one building, put the copies on three floors instead.

**Remember:** spread copies as far apart as the region permits.

## F2.4 How things are organised

*Time: about 5 min*

| Term | Meaning | Comparison |
|---|---|---|
| **Tenancy** | Your whole account at OCI | The company |
| **Compartment** | A logical folder for resources. Rights, budgets and quotas can be given for each | A department |
| **OCID** | The unique ID of each resource, like `ocid1.instance.oc1...` | A serial number |
| **Tag** | A label with a name and value, for search and cost reports | A sticker |

**Picture: the company and its departments**

```mermaid
flowchart TB
  T["Tenancy<br/>the whole company"] --> N["Compartment<br/>network"]
  T --> P["Compartment<br/>production"]
  T --> L["Compartment<br/>oke-course"]
  L --> C["Cluster"] & V["VCN"] & B["Volumes"]
  PO["Policy: group Learners<br/>may manage oke-course"] -.-> L
```

**How to read it**

1. The tenancy is the trunk, and compartments are the branches.
2. The course resources hang on one branch only.
3. The dotted arrow is a permission. It ends at `oke-course`, so the group can do nothing in *production*.
4. You can also see costs for each branch, and set limits for it.

All labs of this course use one compartment, `oke-course`. You can then see all course resources together, and delete them together.

## F2.5 Who may do what: IAM

*Time: about 5 min*

**IAM** (Identity and Access Management) answers two questions:

- **Authentication:** who are you?
- **Authorization:** what may you do?

| Term | Meaning |
|---|---|
| **User** | A person or a system |
| **Group** | Several users. You give rights to groups, not to single users |
| **Policy** | A sentence that allows something |
| **Dynamic group** | A group of *resources*, for example VMs, that may call OCI |
| **Multi-factor authentication (MFA)** | A second proof besides the password, such as a phone code |

**Policies are almost normal English:**

```text
Allow group Developers to manage instance-family in compartment oke-course
      who              verb   what               where
```

| Verb | You can |
|---|---|
| `inspect` | See that it exists |
| `read` | Also see the details |
| `use` | Also work with it |
| `manage` | Also create and delete |

Everything is **forbidden** until a policy allows it. **Least privilege** means that you give only the rights that are needed for the work.

## F2.6 The network in OCI

*Time: about 10 min*

A **virtual cloud network (VCN)** is your private network in OCI. It has a CIDR range such as `10.0.0.0/16`, and nobody else can see into it.

| Part | Job |
|---|---|
| **Subnet** | A part of the VCN. *Public*: machines can have a public address. *Private*: they cannot |
| **VNIC** | The virtual network card of a machine |
| **Internet gateway** | Connects public subnets with the internet, in both directions |
| **NAT gateway** | Private machines can call the internet, but nobody can call them |
| **Service gateway** | A private way to OCI services, without the internet |
| **Route table** | Tells a subnet which gateway leads where |
| **Security list** | Firewall rules for a whole **subnet** |
| **Network security group (NSG)** | Firewall rules for **selected machines** |

```mermaid
flowchart TB
  I["Internet"] --> IG["Internet gateway"]
  subgraph VCN["VCN 10.0.0.0/16"]
    IG --> LB["Public subnet 10.0.2.0/24<br/>Load balancer"]
    LB --> APP["Private subnet 10.0.1.0/24<br/>Application servers"]
    APP --> DB["Private subnet 10.0.4.0/24<br/>Database"]
    APP --> NAT["NAT gateway"]
    APP --> SG["Service gateway"]
  end
  NAT --> I
  SG --> O["OCI services, for example image registry"]
```

**The golden rule:** only the load balancer is public. Applications and databases are private. You will build exactly this for Kubernetes in [Module 4](04-oke-introduction-managed-nodes.md).

**For traffic to work, three things must be right:** a route leads there, the firewall on **both** sides allows it, and a program listens on the port. Check them in this order.

**Picture: why does my connection not work?**

```mermaid
flowchart TD
  A["No connection"] --> B{"Route to the<br/>target?"}
  B -->|no| B1["Repair the route table<br/>or the gateway"]
  B -->|yes| C{"Firewall of the subnet<br/>or NSG open?"}
  C -->|no| C1["Add an ingress rule"]
  C -->|yes| D{"Firewall on the<br/>server open?"}
  D -->|no| D1["firewall-cmd"]
  D -->|yes| E{"Program<br/>listens?"}
  E -->|no| E1["Start it, check the port"]
  E -->|yes| F["It works"]
```

**How to read it**

1. Start at the top, and answer one question after the other.
2. Each "no" shows directly what to repair.
3. Do not jump to the last question. A program can run perfectly, and still nobody reaches it, because the route is missing.

A rule is **stateful** when the answer to an allowed request is allowed automatically. This is the normal choice.

## F2.7 Compute, storage and other services

*Time: about 5 min*

### Compute

| Term | Meaning |
|---|---|
| **Instance** | A server in OCI: a virtual machine (VM) or a complete physical one (*bare metal*) |
| **Shape** | The type and size, for example `VM.Standard.E5.Flex` with 2 OCPUs and 16 GB |
| **OCPU** | Oracle's unit for CPU. On Intel and AMD, one OCPU is two *vCPUs*, because each core does two things at the same time |
| **x86 and Arm** | Two families of processors. A program built for one does not run on the other |
| **GPU** | A processor for very many parallel calculations, used for AI |
| **Image** | The template with the OS from which an instance starts. Not the same as a *container* image |
| **Boot volume** | The disk with the OS |
| **cloud-init** | A script that runs at the first start of an instance |

### Storage

| Type | Works like | Use |
|---|---|---|
| **Block Volume** | A hard disk for one machine | Databases |
| **File Storage** | A shared folder for many machines | Common files |
| **Object Storage** | A web service: you upload and download whole files | Pictures, backups |

### Services that you will meet later

| Service | Purpose | Module |
|---|---|---|
| Load Balancer | Spreads traffic | 8 |
| Container Registry (OCIR) | Stores container images | 2 |
| Kubernetes Engine (OKE) | Runs containers | 4 and later |
| MySQL HeatWave | Managed database | 8 |
| Vault | Keys and passwords | 14 |
| Monitoring, Logging, Audit | Numbers, texts, and who did what | 12 |
| Bastion | Safe entrance to private machines | 5 |

### Four ways to control OCI

| Way | Good for |
|---|---|
| **Console** (web page) | Learning and looking |
| **CLI** (`oci ...` commands) | Repeatable steps. Used in most labs |
| **SDK** | Your own programs |
| **Terraform** | Complete environments as code ([Module 15](15-terraform-cicd-gitops.md)) |

All four call the same API. Whatever you click can also be written as code.

## F2.8 Kubernetes and OKE in one page

*Time: about 5 min*

You will learn all of this slowly. This is only the map.

| Word | One sentence |
|---|---|
| **Cluster** | A group of machines that Kubernetes uses together |
| **Control plane** | The brain: it stores what you want and makes decisions |
| **Node** | A machine that runs your containers |
| **Pod** | The smallest unit in Kubernetes: one or a few containers that belong together |
| **Deployment** | "Keep three copies of this pod running, and update them without a break" |
| **Service** | One stable address for pods that come and go |
| **`kubectl`** | The command that talks to the cluster |

**In OKE,** Oracle runs the control plane. The nodes are normal compute instances in *your* network, and services become OCI load balancers. So everything in this module (VCN, subnets, policies, shapes, volumes) comes back in each OKE lab.

## F2.9 Lab F2-A: Look around, then build one server

> **Time:** about 45 min, and 5 min of it is waiting
>
> **What we do:** You click through the Console, then build one network and one server, and open a web page on it.
>
> **Why:** Do it once by hand, and you know what OKE later builds for you automatically.
>
> **How:** The wizard makes the network, you make the server, and then you find out why the page does not open.
>
> **You are done when:** The text *Hello from OCI* appears in your browser.

**Part 1: Tour of the Console** (needs an account, see [Module 0](00-setup-accounts-and-cost.md))

1. Sign in at [cloud.oracle.com](https://cloud.oracle.com/). Find your **region** at the top right.
2. Open the menu, then **Identity & Security > Compartments**. Find the root compartment. Its name is your tenancy.
3. Open **Networking > Virtual cloud networks**, **Compute > Instances** and **Developer Services > Kubernetes Clusters (OKE)**. They are empty, and that is fine.
4. Open **Governance & Administration > Limits, Quotas and Usage**. Find how many E5 cores you may use.

**Part 2: A network and a server**

1. Create a compartment `foundation-lab`.
2. In **Virtual cloud networks**, choose **Start VCN Wizard > VCN with Internet Connectivity**. Look at the preview, and name each part with the table in F2.6.
3. In **Compute > Instances**, choose **Create instance**. Use your new **public** subnet, a public address, the smallest E5 or A1 shape, an Oracle Linux image, and paste the public key from Foundation 1 (`cat ~/.ssh/practice_key.pub`).
4. Connect from your terminal:

```bash
ssh -i ~/.ssh/practice_key opc@<public-ip>
```

**What each line does**

- `ssh -i ~/.ssh/practice_key opc@<public-ip>`: opens a terminal on the server. `-i` names your private key, `opc` is the user on Oracle Linux, and after the `@` comes the address.

5. On the server, start a web server:

```bash
mkdir -p ~/site && cd ~/site && echo "Hello from OCI" > index.html
python3 -m http.server 8080
```

**What each line does**

- `mkdir -p ~/site && cd ~/site`: a folder only for the web page, so the server does not show your other files.
- `echo "Hello from OCI" > index.html`: a web server sends the file `index.html` when somebody asks for `/`.
- `python3 -m http.server 8080`: starts the server on port 8080 and stays open. Leave this window alone.

6. Open `http://<public-ip>:8080` in your browser. **It does not work: timeout.** You know why: a firewall. There are two.

   - In the Console, add an ingress rule to the subnet's security list: source `0.0.0.0/0`, TCP, destination port 8080.
   - On the server, open a second SSH window and run `sudo firewall-cmd --add-port=8080/tcp`.

7. Load the page again. It works. You have now done by hand what Kubernetes later does for you.

**Think about it:** what must you do by hand if the server crashes? If 100 times more users come? If you have a new version? Write down your answers, and read them again after [Module 3](03-kubernetes-basics.md).

**Part 3: Delete everything.** Terminate the instance *and its boot volume*, delete the VCN, then the compartment.

## Key points to remember

*Time: about 5 min*

- Physical server, VM, cloud, container, Kubernetes, OKE: each one solves a problem of the one before.
- A VM has its own OS. A container shares the OS of its host.
- The provider secures the cloud. You secure what is in it.
- Region is the city, AD the building, FD the floor.
- Nothing is allowed without a policy. Give rights to groups, and only the necessary ones.
- Public subnet for the load balancer, private subnets for everything else.
- Traffic needs a route, open firewalls on both sides and a listening program.
- What you do not delete, you pay for.

## Skill check

*Time: about 10 min*

1. What does a hypervisor do?
2. Name one advantage of a container over a VM, and one of a VM over a container.
3. Who must patch the OS of a compute instance in OCI?
4. Your region has one AD. How do you protect three servers from a hardware failure?
5. Which gateway lets a private server download updates?
6. What is the difference between a security list and an NSG?
7. Read this: `Allow group Ops to read instance-family in compartment prod`. Can Ops delete a server?
8. How many vCPUs do 4 OCPUs on AMD have?
9. Which storage would you use for the pictures of a web shop?
10. Explain Kubernetes to a friend in two sentences.

<details>
<summary>Answers</summary>

1. It divides one physical machine into several virtual machines.
2. Container: smaller and faster to start. VM: stronger separation, with its own kernel.
3. You. It is IaaS.
4. Put them in different fault domains.
5. The NAT gateway.
6. A security list applies to a whole subnet, an NSG to selected network cards.
7. No. `read` only allows looking. Deleting needs `manage`.
8. Eight.
9. Object Storage.
10. For example: "You tell Kubernetes which containers you want and how many. It runs them on a group of machines and repairs the situation when something breaks."

</details>

## References

- [OCI key concepts and terms](https://docs.oracle.com/en-us/iaas/Content/GSG/Concepts/concepts.htm)
- [Regions and availability domains](https://docs.oracle.com/en-us/iaas/Content/General/Concepts/regions.htm)
- [Networking overview](https://docs.oracle.com/en-us/iaas/Content/Network/Concepts/overview.htm)
- [How policies work](https://docs.oracle.com/en-us/iaas/Content/Identity/Concepts/policies.htm)
