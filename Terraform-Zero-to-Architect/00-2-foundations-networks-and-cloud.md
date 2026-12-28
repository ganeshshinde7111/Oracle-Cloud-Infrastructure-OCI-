# Foundation 2: networks and cloud from zero

**Level:** Absolute beginner · **Cost:** Free

Previous: [Foundation 1: computer and command line](00-1-foundations-computer-and-command-line.md) · [Course home](README.md) · Next: [Foundation 3: Git and infrastructure as code](00-3-foundations-git-and-infrastructure-as-code.md)

> **Before you start.** You need [Foundation 1](00-1-foundations-computer-and-command-line.md) and a terminal. You need no cloud account yet.

## Learning objectives

After this module you can:

- Explain IP address, port, DNS, firewall and CIDR
- Calculate how many addresses a network has
- Say what a cloud is, and what you pay for
- Name the building blocks of Oracle Cloud, and their names in other clouds
- Explain what an API is, and why Terraform needs it

## Time plan

**Total time.** First round: **2 h 10 min** in 2 sessions

| Part | Time | Round | Session |
|---|---|---|---|
| Start from zero | 15 min | First | 1 |
| F2.1 Networks in simple words | 30 min | First | 1 |
| Lab F2A: Look at your own network | 20 min | First | 1 |
| F2.2 Regions, availability domains and fault domains | 10 min | First | 1 |
| F2.3 The building blocks | 20 min | First | 2 |
| F2.4 What is an API? | 15 min | First | 2 |
| Common problems | 5 min | First | 2 |
| Key points to remember | 5 min | First | 2 |
| Skill check | 10 min | First | 2 |

The times are estimates for a first try. [How to use them](README.md#how-much-time-you-need).

## Start from zero

*Time: about 15 min*

### The problem

A small shop wants a website. In the past, somebody bought a server, waited three weeks, carried it into a room, connected cables and installed everything. If the shop became popular, the server was too small. If not, the money was lost.

### The idea

A **cloud** is a very large number of computers that belong to a company such as Oracle. You rent a part of them, for minutes or for years, over the internet. You stop paying when you give it back.

| At home | In the cloud |
|---|---|
| Buy a generator | Take electricity from the wall |
| You repair it | The provider repairs it |
| Pay everything at the start | Pay for what you use |
| Weeks | Minutes |

### Three kinds of service

| Name | You get | You take care of | Example |
|---|---|---|---|
| **IaaS**, infrastructure as a service | Computers, networks, disks | Operating system and everything above | A virtual server |
| **PaaS**, platform as a service | A ready platform | Your application and your data | A managed database |
| **SaaS**, software as a service | A finished program | Your data and users | Web mail |

**Virtual machine (VM):** software divides one strong computer into several smaller ones. Each one believes that it is alone. Almost every cloud server is a VM.

## F2.1 Networks in simple words

*Time: about 30 min*

### Addresses and ports

| Word | What it is | Comparison |
|---|---|---|
| **IP address** | The number of a machine in a network, such as `10.0.1.15` | The address of a house |
| **Port** | A number for one service on this machine: 22 SSH, 80 HTTP, 443 HTTPS | The flat number |
| **DNS** | Translates names to addresses: `example.com` to a number | The phone book |
| **Public address** | Reachable from the internet | A house on a public street |
| **Private address** | Works only inside your network: `10.x.x.x`, `172.16.x.x` to `172.31.x.x`, `192.168.x.x` | A room number in an office |
| **Router** | Sends packets to the next network | A post office |
| **Firewall** | Allows or blocks connections | The guard at the door |
| **NAT** | Many private machines use one public address to go out | The company's central phone number |

### CIDR: the size of a network

`10.0.0.0/16` describes a **range** of addresses. The number after the slash says how many of the 32 bits are fixed. The rest is free for your machines.

| CIDR | Fixed | Free addresses | Typical use |
|---|---|---|---|
| `/16` | `10.0.` | 65,536 | A whole cloud network |
| `/24` | `10.0.1.` | 256 | One subnet |
| `/28` | | 16 | A very small subnet |
| `/32` | everything | 1 | Exactly one machine |
| `0.0.0.0/0` | nothing | all | The whole internet |

**The rule:** the number of addresses is 2 to the power of (32 minus the number after the slash). For `/24`: 32 − 24 = 8, and 2⁸ = 256. **A larger number means a smaller network.**

A cloud keeps some addresses of each subnet for itself. In OCI there are three: the first two and the last one. So a `/24` has 253 for you.

### Subnets

A **subnet** is a part of the network. We separate things with different risk:

```mermaid
flowchart LR
  I["Internet"] --> G["Internet<br/>gateway"]
  subgraph V["Cloud network 10.0.0.0/16"]
    G --> P["Public subnet<br/>10.0.1.0/24<br/>load balancer"]
    P --> A["Private subnet<br/>10.0.2.0/24<br/>application"]
    A --> D["Private subnet<br/>10.0.3.0/24<br/>database"]
  end
```

**How to read it**

1. The internet reaches only the public subnet.
2. The application has no public address. Only the load balancer talks to it.
3. The database is behind two doors. An attacker must pass both.

### One request, step by step

![A browser opens a website: DNS, firewall, server, answer](images/website.gif)

1. The browser asks DNS for the address of the name.
2. DNS answers with a number.
3. The browser knocks at port 443. The firewall checks its rules.
4. The rule allows port 443, so the connection reaches the server.
5. Server and browser agree on encryption, and the browser asks for the page.
6. The server answers with the page.

## Lab F2A: Look at your own network

> **Time:** about 20 min
>
> **What we do:** You ask DNS, send a web request, and calculate a network size.
>
> **Why:** Almost every cloud problem is an address, a port or a rule.
>
> **How:** With small tools that every Linux has or can install.
>
> **You are done when:** You see an address for the name, and the status code 200.

```bash
getent hosts localhost
python3 -c "import ipaddress; n=ipaddress.ip_network('10.0.1.0/24'); print(n.num_addresses, n[0], n[-1])"
python3 -c "import ipaddress; print([str(s) for s in ipaddress.ip_network('10.0.0.0/22').subnets(new_prefix=24)])"
```

```text
256 10.0.1.0 10.0.1.255
['10.0.0.0/24', '10.0.1.0/24', '10.0.2.0/24', '10.0.3.0/24']
```

**What each line does**

- `getent hosts localhost`: asks the name system for an address. `localhost` is always your own machine.
- The first `python3` line calculates the number of addresses, the first and the last one of a `/24`.
- The second one divides a `/22` into four networks of size `/24`. Terraform has a function for this, `cidrsubnet`. You will use it in [Module 5](05-loops-dynamic-blocks-functions.md).

And one web request, which needs internet access:

```bash
# fragment: needs open internet access
curl -s -o /dev/null -w "%{http_code}\n" https://www.oracle.com
```

- `curl` fetches a page. `-o /dev/null` throws the page away, and `-w` prints only the status code. `200` means *fine*, `404` *not found*, `403` *forbidden*, and `500` *the server has a problem*.

**Refused or timeout?** "Connection refused" means the machine answered, but nobody listens on this port. "Timed out" means no answer at all, usually a firewall.

## F2.2 Regions, availability domains and fault domains

*Time: about 10 min*

| OCI word | What it is | Protects against |
|---|---|---|
| **Region** | A place in the world, such as `eu-frankfurt-1` | A disaster in one city, if you use two regions |
| **Availability domain (AD)** | One data centre in the region. Some regions have three, many have one | Failure of a data centre |
| **Fault domain (FD)** | A group of hardware inside an AD. Each AD has three | A broken rack or planned maintenance |

A resource in one region is not visible in another one. A very common beginner problem is: "my server is gone". It is there, but the Console shows a different region.

## F2.3 The building blocks

*Time: about 20 min*

The names differ between the clouds, but the ideas are the same. Learn the idea once.

| Idea | OCI | AWS | Azure | Google Cloud |
|---|---|---|---|---|
| Network | VCN | VPC | Virtual network | VPC network |
| Server | Compute instance | EC2 instance | Virtual machine | Compute Engine VM |
| Disk of a server | Block volume | EBS | Managed disk | Persistent disk |
| Files as objects | Object Storage bucket | S3 bucket | Blob container | Cloud Storage bucket |
| Managed database | Autonomous Database, HeatWave MySQL | RDS, Aurora | Azure SQL | Cloud SQL |
| Kubernetes | OKE | EKS | AKS | GKE |
| Load balancer | Load Balancer | ALB, NLB | Load Balancer, App Gateway | Cloud Load Balancing |
| Permissions | IAM policies | IAM policies | Entra ID and RBAC | IAM roles |
| Account | Tenancy | Account | Tenant and subscription | Organization and project |
| Group of resources | **Compartment** | (accounts, tags) | Resource group | Folder, project |
| Own IaC service | Resource Manager (runs Terraform) | CloudFormation | Bicep, ARM | Infrastructure Manager (runs Terraform) |

**OCID.** Each resource in Oracle Cloud has a unique ID, such as `ocid1.instance.oc1.eu-frankfurt-1.xxxx`. The second part tells you the kind. You will see many of them in Terraform.

**Shared responsibility.** The provider protects the buildings, the hardware and its services. You protect your data, your passwords, your firewall rules and your operating systems. Most cloud incidents are wrong settings by customers, such as a public bucket.

## F2.4 What is an API?

*Time: about 15 min*

A person uses the **Console**, a website with buttons. A program uses the **API**, *application programming interface*. It is a fixed list of orders that a server understands, sent over HTTPS.

| Way | Good for |
|---|---|
| Console (website) | Learning and looking |
| CLI (command line) | Single tasks and scripts |
| SDK (program code) | Your own programs |
| **Terraform** | Building and changing whole environments |

All four use the **same API** behind the scenes:

```mermaid
flowchart LR
  A["Console"] --> X["Cloud API<br/>HTTPS"]
  B["CLI"] --> X
  C["Terraform<br/>with provider"] --> X
  X --> N["Network"]
  X --> S["Server"]
  X --> B2["Bucket"]
```

**How to read it**

1. Whatever way you choose, the same API does the work.
2. So the same permissions apply. If your user may not create a server in the Console, Terraform cannot do it either.
3. Terraform needs a translator for each API. It is called a **provider**.

**Authentication** answers "who are you?", for example with a key. **Authorization** answers "what may you do?".

## Common problems

*Time: about 5 min*

| Problem | Think of |
|---|---|
| "I cannot find my server" | Wrong region or wrong compartment |
| Connection times out | A firewall rule, a route, or no public address |
| Connection refused | The program is not running, or listens on another port |
| Two networks cannot be connected | Their address ranges overlap |

## Key points to remember

*Time: about 5 min*

- Address = house, port = flat, DNS = phone book, firewall = guard.
- A larger number after the slash is a smaller network.
- Never let the address ranges of your networks overlap.
- Region, availability domain, fault domain: city, building, rack.
- Everything in a cloud is an API call. Terraform makes these calls for you.

## Skill check

*Time: about 10 min*

1. How many addresses has a `/26`?
2. Which range is larger: `/20` or `/24`?
3. What does `0.0.0.0/0` mean in a firewall rule?
4. "Connection timed out": what do you check first?
5. Is a managed database IaaS, PaaS or SaaS?
6. What is the OCI word for a group of resources with its own permissions?
7. Why can Terraform not do more than your cloud user?
8. Why should a database not have a public address?

<details>
<summary>Answers</summary>

1. 2^(32−26) = 64.
2. `/20`. It has 4,096 addresses, and `/24` has 256.
3. Every address, so the whole internet.
4. Firewall rules (security list or NSG), routes and the public address. No answer came back at all.
5. PaaS.
6. Compartment.
7. It calls the same API with your identity, so the same permissions apply.
8. Only the application needs it. A public address gives attackers a way to try.

</details>

## References

- [OCI key concepts and terminology](https://docs.oracle.com/en-us/iaas/Content/GSG/Concepts/concepts.htm)
- [OCI regions and availability domains](https://docs.oracle.com/en-us/iaas/Content/General/Concepts/regions.htm)
- [OCI networking overview](https://docs.oracle.com/en-us/iaas/Content/Network/Concepts/overview.htm)
