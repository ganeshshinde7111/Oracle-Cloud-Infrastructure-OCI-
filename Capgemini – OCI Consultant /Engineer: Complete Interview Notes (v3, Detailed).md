# Capgemini – OCI Consultant / Engineer: Complete Interview Notes (v3, Detailed)

**Candidate:** Ganesh Shinde | **Role:** OCI Consultant / Engineer (Capgemini, Mumbai)

> **How to use this file**
> - **Part A (Sections 1–4):** your introduction, roles & responsibilities, day-to-day answers. Practise these aloud.
> - **Part B (Sections 5–25):** in-depth notes per JD area. Each service follows the same pattern:
>   **Theory → Key components → How it works → Hands-on (Console/CLI/Terraform) → Production best practices → Common issues → Interview Q&A**
> - **Part C (Sections 26–29):** scenarios, STAR stories, behavioural/HR, questions to ask, last-30-minute cheat sheet.
>
> Golden rule for every technical answer: **What it is → When to use it → How I used it in production.**

---

# PART A – INTRODUCTION & ROLE ANSWERS

## 1. Self-introduction (your version, from your notes)

Lightly cleaned for grammar only. Content is yours. ~90 seconds when spoken.

> "I'm Ganesh Shinde. I have a total of **5.4 years of experience on Oracle Cloud Infrastructure**: first at TCS for General Motors, then TCS for Diligenta, and now as **Senior Domain Manager for OCI Cloud at Bajaj Finserv**.
>
> At Bajaj Finserv I own OCI end to end, with **Mumbai as primary and Hyderabad as DR**. It's a heavily regulated NBFC environment, so everything I build has to be **secure and audit-ready from day one**.
>
> My work splits into three areas: **cloud infrastructure, cloud security, and audit & compliance.**
>
> In **cloud infrastructure**, I manage compute, block volumes, storage, backups, load balancers, logging, monitoring and alerts, patching, cost management, and migrations.
>
> In **cloud security**, I manage OCI IAM, Cloud Guard, Security Zones, Vault and KMS, Prisma Cloud alert validation and remediation, access management, and CIS benchmark reports.
>
> In **audit & compliance**, I prepare audit reports and evidence and support all audit activities.
>
> I hold the **OCI Foundations Associate and OCI Architect Associate** certifications, which have deepened my knowledge and skills in cloud management.
>
> I believe my experience and certifications make me a strong fit to contribute to your team."

### Optional add-ons (use 1–2 if the interviewer seems interested; they match the JD)
- After the infra line: *"…and I automate builds with **Terraform**, and routine work with **Python, Shell, OCI CLI and OCI Functions**. I also run **OKE Kubernetes** clusters."*
- After the audit line: *"…mainly **ISO 27001, RBI, ITGC, PCI DSS and UIDAI** audits."*
- Before closing: *"I also hold AWS Cloud Practitioner and GCP Associate Cloud Engineer certifications."*

### Delivery tips
- Speak slowly, pause after each of the three areas.
- Smile at "secure and audit-ready from day one". It's your strongest line.
- End by stopping. Don't add "that's all about me".

---

## 2. "What are your roles and responsibilities?"

> "As Senior Domain Manager for OCI Cloud at Bajaj Finserv, I own the complete OCI environment: Mumbai primary and Hyderabad DR. My responsibilities fall into five areas:
>
> 1. **Design and build:** landing zone design (compartments, VCNs, DRG hub-and-spoke, subnets, NSGs), and provisioning compute, storage, load balancers and OKE clusters for new applications.
> 2. **Operations and availability:** keeping production stable: monitoring and alarms, capacity, OS patching, backups, and DR drills between Mumbai and Hyderabad.
> 3. **Security and compliance:** IAM and least-privilege policies, Cloud Guard, Security Zones, Vault, WAF and Network Firewall; closing CIS and Prisma Cloud findings; evidence for ISO 27001, RBI, ITGC, PCI DSS and UIDAI audits.
> 4. **Automation and cost:** standardising builds with Terraform; automating with Python, Shell, OCI CLI and OCI Functions, for example our cost and FOCUS report automation; monthly cost review.
> 5. **Delivery and people:** leading on-prem to OCI migrations, working with application, DB, network and security teams, handling changes and Oracle SRs, and mentoring juniors."

## 3. "Walk me through your day-to-day activities."

> - **Morning health check:** overnight alarms, backup status, Cloud Guard problems, OKE cluster health, LB backend health.
> - **Tickets (ServiceNow):** new VMs, NSG/firewall rules, IAM access, storage expansion, certificate renewals, DNS records.
> - **Changes:** approved changes, mostly via Terraform, with a rollback plan; prod in the agreed window.
> - **Project work:** infra for new apps or migrations (OKE, networking, DR); requirement meetings with app teams.
> - **Security & compliance:** close CIS/Prisma findings, access reviews, audit evidence.
> - **Troubleshooting:** connectivity, slowness, VPN issues → RCA → permanent fix.
> - **End of day:** update tickets and documentation, hand over open items.
> - **Weekly/monthly:** patching cycles, cost review, access-review campaigns, DR drills.

**Previous roles (one line each):**
- **TCS – Diligenta (Senior OCI Admin):** tenancy admin: VCNs, NSGs, Bastion, compute, storage, OS patching, LB certificate renewals, monitoring, periodic DR testing.
- **TCS – General Motors (Junior OCI Admin):** built dev infra on OCI, L2 support, patching, monitoring/alerting scripts.

## 4. Resume consistency checks (before you walk in)

| Point | Keep it consistent |
|---|---|
| Experience | Say **5.4 years** everywhere (resume summary says 4.5+; fix it if you can) |
| Migrations | Resume says 2 at BFL, awards say 4. Say "4 in total, 2 led end to end at BFL" or "multiple" |
| Certifications | Intro says Foundations + Architect Associate; you also have AWS CP and GCP ACE |
| Ansible / CI-CD / PowerShell | If light, say "working knowledge, used for X". Never overclaim |
| Database | "Infra side of DB: provisioning, network, backups, Data Guard; DBAs own schema/SQL" |

### JD → Section map

| JD item | Section |
|---|---|
| Design, implement, maintain OCI | 5, 6 |
| Compute | 7 |
| Networking: VCN | 8 |
| Load Balancer & DNS | 9 |
| FastConnect, VPN | 10 |
| Block, Object, File Storage | 11 |
| IAM, governance | 12 |
| Security controls | 13 |
| Database services | 14 |
| Backup, DR, HA | 15 |
| Monitoring & performance | 16 |
| Cost optimization | 17 |
| Terraform / IaC | 18 |
| Ansible | 19 |
| Scripting: Shell, Python, PowerShell | 20 |
| CI/CD & DevOps | 21 |
| Modernization (OKE) | 22 |
| Migration | 23 |
| Linux/Unix admin | 24 |
| Troubleshooting (infra, network, application) | 25 |

---
# PART B – DETAILED TECHNICAL NOTES

## 5. OCI Fundamentals & Architecture

### 5.1 Theory: physical layout
| Concept | Meaning | Production impact |
|---|---|---|
| **Region** | Geographic area (e.g. `ap-mumbai-1`, `ap-hyderabad-1`) | Data residency (RBI: payment data stays in India); latency |
| **Availability Domain (AD)** | One or more isolated data centres in a region; no shared power/cooling | Multi-AD regions (e.g. Ashburn, Frankfurt) give 3 ADs; **Mumbai & Hyderabad have 1 AD** |
| **Fault Domain (FD)** | Grouping of hardware within an AD; **3 FDs per AD** | In single-AD regions, **spread instances across FD-1/2/3** for HA |
| **Realm** | Set of regions sharing identity (commercial `oc1`, government realms) | Cross-realm is not possible |
| **Region pair** | Mumbai ↔ Hyderabad | Used for DR: cross-region backup copy, replication, Data Guard |

**Key line in interviews:** *"Mumbai is a single-AD region, so our HA design is three fault domains locally plus Hyderabad for regional DR."*

### 5.2 Tenancy, compartments, and resource identity
- **Tenancy** = your root account (root compartment). Has a **home region** (IAM changes are mastered there, then replicated).
- **Compartment** = logical container for resources + unit of access control and cost tracking.
  - Global (span all regions), nestable **up to 6 levels**.
  - Resource can be **moved** between compartments (most types). Policies follow the new compartment.
  - Cannot be deleted while it holds active resources.
- **OCID** format: `ocid1.<resource-type>.<realm>.<region>..<unique-id>`.
- **Region subscription:** must subscribe a tenancy to a region before using it (can't unsubscribe).

**Production compartment design (what you should draw):**
```
root
├── Network            (VCNs, DRG, firewall, DNS)   → NetAdmins
├── Security           (Vault, Cloud Guard, Bastion, logs) → SecAdmins
├── Shared-Services    (OKE shared, monitoring, jump hosts)
├── Prod
│   ├── App-A  (compute, LB)
│   └── DB     (DB systems / ADB)
├── NonProd
│   ├── UAT
│   └── Dev
└── Sandbox  (quota-limited)
```
Principles: separate by **environment** and **duty** (network vs security vs app), keep prod isolated, apply **quotas** on non-prod/sandbox, and use **tag defaults** per compartment.

### 5.3 Tagging
| Type | Notes |
|---|---|
| **Free-form tags** | Key/value, no governance, can't be used in policies |
| **Defined tags** | `Namespace.Key=Value`, governed, can have **allowed value lists**, usable in **IAM policy conditions** and **cost tracking** |
| **Tag defaults** | Auto-apply a defined tag to every new resource in a compartment; can be marked **required** |
| **Cost-tracking tags** | Defined tags flagged for cost reports/budgets |

Production standard: `Ops.Environment`, `Ops.Application`, `Ops.Owner`, `Finance.CostCenter`, `Ops.DataClassification`. *Your inventory script reports app-name tags. Mention it.*

### 5.4 Limits, quotas, budgets
- **Service limits:** set by Oracle per tenancy/region/AD; raise via a support request (Console → Limits, Quotas and Usage).
- **Compartment quotas:** set by you, policy-like syntax:
  ```
  set compute-core quota standard-e4-core-count to 40 in compartment NonProd
  zero database quotas in compartment Sandbox
  ```
- **Budgets:** monthly amount per compartment/tag with alert rules (actual or forecast %).

### 5.5 Landing zone
- A **landing zone** = pre-built baseline: compartments, IAM groups/policies, networking, logging, security services, budgets.
- Oracle provides the **OCI Core Landing Zone** (successor of the **CIS Landing Zone**) as Terraform; it deploys a CIS-aligned baseline (compartments, groups, policies, VCNs, Cloud Guard, events/notifications, Vault, logging).
- **Interview line:** *"For a new client I'd start from the OCI Core/CIS Landing Zone Terraform, customise it to their compliance needs, and run it through Resource Manager or a pipeline, so the baseline is repeatable and audit-ready."*

### 5.6 Interview Q&A
- **Q: Compartment vs tenancy vs region?** Tenancy is the account; compartments are global logical folders for access & cost; regions are physical locations where resources live.
- **Q: How do you achieve HA in Mumbai if it has one AD?** Instances across 3 fault domains, LB in front, DB with Data Guard, plus cross-region DR to Hyderabad.
- **Q: Quota vs limit?** Limit = Oracle's ceiling. Quota = your self-imposed cap per compartment.

---

## 6. Designing & maintaining OCI environments (consultant view)

### 6.1 Design process for a client
1. **Discovery:** business goals, apps, data classification, compliance (RBI, PCI, ISO), RTO/RPO, traffic, budgets.
2. **Architecture:** region choice, compartments, IAM model, network topology (hub-spoke), security services, DR pattern, monitoring, cost model.
3. **Design documents:** HLD (high-level design: diagram, services, flows), LLD (low-level design: CIDRs, route tables, NSG rules, shapes, policies, naming), runbooks.
4. **Build as code:** Terraform modules + pipeline / Resource Manager.
5. **Validate:** security review, CIS check, DR test, performance test.
6. **Handover & operate:** runbooks, alarms, access, KT (knowledge transfer).

### 6.2 OCI Well-Architected pillars (use them to structure design answers)
| Pillar | What to say |
|---|---|
| Security & compliance | Least privilege, encryption with CMK, private subnets, Cloud Guard, Security Zones, logging |
| Reliability & resilience | FDs/ADs, LB, autoscaling, backups, cross-region DR, tested runbooks |
| Performance & cost optimization | Right shapes, autoscaling, storage tiers, budgets, tagging |
| Operational efficiency | IaC, CI/CD, monitoring/alarms, patch automation |

### 6.3 Naming convention example
`<org>-<env>-<region>-<app>-<resource>-<nn>` → `bfl-prd-bom-dedupe-oke-01`. Consistent names make audits, cost reports and automation easier.

---

## 7. Compute

### 7.1 Theory
OCI Compute provides **virtual machines (VM)** and **bare metal (BM)** servers. BM gives the full physical server with no hypervisor (good for licensing, high performance, custom hypervisors). OCI uses **off-box network virtualization** (networking handled by a separate SmartNIC), so BM still gets full VCN features and VMs don't lose CPU to network overhead.

### 7.2 Shapes
| Family | Use |
|---|---|
| **Flex shapes** (VM.Standard.E4/E5.Flex, Standard3.Flex, A1/A2.Flex) | Choose OCPU and memory independently. Best default |
| **Standard (AMD E-series, Intel X9)** | General purpose |
| **Ampere A1/A2 (Arm)** | Cheap per core, good for web/containers (check app supports Arm) |
| **Dense IO** | Local NVMe for databases/caches that need very high IOPS |
| **GPU** | AI/ML, rendering |
| **HPC / Optimized** | High clock, RDMA cluster networking |
| **Burstable** | Baseline 12.5% or 50% of OCPU, can burst. Cheap for low-steady-load VMs |

- **OCPU** = 1 physical core; on x86 = **2 vCPUs** (hyper-threads). On Arm, 1 OCPU = 1 core = 1 vCPU.
- Memory and network bandwidth scale with OCPU count.

### 7.3 Key components
- **Image:** Oracle Linux, RHEL, Ubuntu, Windows, CentOS-style, marketplace, or **custom image** (from an instance; export/import as QCOW2/VMDK/OCI format via Object Storage).
- **Boot volume:** a block volume holding the OS; persists after terminate if you choose "preserve boot volume"; can be backed up, cloned, resized.
- **VNIC:** primary VNIC in a subnet + optional secondary VNICs (multi-homed). Each VNIC has a private IP, optional public IP (ephemeral or **reserved**).
- **Instance metadata service (IMDS):** `http://169.254.169.254/opc/v2/instance/` with header `Authorization: Bearer Oracle`. **Disable IMDSv1 (legacy endpoints)** in production for security.
- **cloud-init / user data:** bootstrap script at first boot (install agent, packages, join domain).
- **Oracle Cloud Agent:** plugins for monitoring metrics, OS Management Hub, Bastion, run command, vulnerability scanning.

### 7.4 Capacity & placement options
| Option | Meaning |
|---|---|
| On-demand | Default |
| **Preemptible** | Up to ~50% cheaper, can be reclaimed with 30-second notice. Batch/CI only |
| **Capacity reservation** | Guarantees capacity in an AD/FD (useful for DR so capacity exists when you fail over) |
| **Dedicated VM host** | Your own physical host for VMs (compliance / licensing) |
| **Cluster placement group / cluster network** | Low-latency RDMA for HPC |

### 7.5 Scaling: instance configuration, instance pool, autoscaling
- **Instance configuration** = template (shape, image, VNIC, metadata).
- **Instance pool** = group of identical instances from that template, placed across ADs/FDs, attachable to LB backend sets.
- **Autoscaling configuration:** **metric-based** (CPU/memory thresholds, with cooldown) or **schedule-based** (cron, e.g. scale up at 9 AM).
- Production pattern: stateless app tier in an instance pool behind an LB; state in DB/object storage/FSS.

### 7.6 Hands-on
**Console:** Compute → Instances → Create → name, compartment, placement (AD/FD), image, shape (Flex: OCPU/memory), networking (VCN, private subnet, NSG, no public IP), SSH key, boot volume size/VPU, advanced: cloud-init, IMDSv2 only, agent plugins.

**OCI CLI**
```bash
oci compute instance launch \
  --compartment-id $COMP --availability-domain "xyz:AP-MUMBAI-1-AD-1" \
  --fault-domain FAULT-DOMAIN-2 \
  --shape VM.Standard.E5.Flex --shape-config '{"ocpus":2,"memoryInGBs":16}' \
  --image-id $IMAGE --subnet-id $SUBNET --assign-public-ip false \
  --nsg-ids '["'$NSG'"]' --display-name app-01 \
  --metadata '{"ssh_authorized_keys":"'"$(cat ~/.ssh/id_rsa.pub)"'"}'

oci compute instance action --instance-id $ID --action SOFTRESET   # graceful reboot
oci compute instance update --instance-id $ID --shape-config '{"ocpus":4,"memoryInGBs":32}'  # resize Flex
```

**Terraform**
```hcl
resource "oci_core_instance" "app" {
  compartment_id      = var.compartment_id
  availability_domain = data.oci_identity_availability_domains.ads.availability_domains[0].name
  fault_domain        = "FAULT-DOMAIN-${count.index % 3 + 1}"
  count               = 3
  shape               = "VM.Standard.E5.Flex"
  shape_config {
    ocpus = 2
    memory_in_gbs = 16
  }
  source_details {
    source_type = "image"
    source_id = var.image_id
    boot_volume_size_in_gbs = 100
  }
  create_vnic_details {
    subnet_id        = var.private_subnet_id
    assign_public_ip = false
    nsg_ids          = [var.app_nsg_id]
  }
  instance_options { are_legacy_imds_endpoints_disabled = true }
  metadata = { ssh_authorized_keys = file(var.ssh_pub_key) }
}
```

### 7.7 Access patterns
- **Never** put SSH/RDP on public IP with 0.0.0.0/0 (CIS finding).
- **OCI Bastion service:** managed, time-bound sessions (max TTL 3 hours).
  - *Managed SSH session:* via Oracle Cloud Agent bastion plugin to the instance.
  - *Port forwarding session:* tunnel to any IP:port (RDP 3389, DB 1521).
- Alternatives: VPN/FastConnect from corporate network, PAM jump host (you use **CyberArk / ARCON**, so mention them).
- **Serial console connection:** for lost SSH, broken fstab, kernel issues.

### 7.8 Patching
- **OS Management Hub:** software sources, profiles, groups, scheduled jobs, compliance reports (Oracle Linux, RHEL, Windows).
- Or Ansible / yum-cron / WSUS for Windows.
- Production: patch UAT first → validate → prod in waves across FDs → LB drain before reboot.

### 7.9 Production best practices
- Flex shapes, right-size from 2–4 weeks of metrics.
- Spread across FDs (and ADs if multi-AD); use instance pools for stateless tiers.
- Private subnets only; access via Bastion/PAM.
- IMDSv2 only; keep Oracle Cloud Agent monitoring & management plugins enabled.
- Boot volume backup policy; custom golden images (hardened, CIS-level).
- Tags on every instance; use instance principals instead of API keys on servers.
- Capacity reservation in DR region for critical apps.

### 7.10 Common issues
| Problem | Check |
|---|---|
| "Out of host capacity" on launch | Try another FD/AD, different shape, capacity reservation |
| Can't SSH | NSG/security list port 22 from source, route, instance running, `sshd`, key/user (`opc`/`ubuntu`), OS firewall. Use serial console |
| Instance slow | CPU steal/credits (burstable), memory, disk VPU too low, network bandwidth per OCPU |
| Instance stuck in maintenance | Check maintenance reboot schedule; reboot migration |

### 7.11 Interview Q&A
- **VM vs BM?** BM = whole server, no hypervisor, max performance and isolation; VM = flexible and cheaper.
- **How do you resize a VM?** Flex: change OCPU/memory (reboot needed). Non-flex: change shape (reboot).
- **What is an instance principal?** Lets an instance call OCI APIs using its identity: dynamic group (matching rule on instance/compartment OCID) + IAM policy. No keys on disk.
- **Preemptible use case?** Batch, CI runners, rendering, not prod.

---

## 8. Networking – Virtual Cloud Network (VCN)

### 8.1 Theory
A **VCN** is a software-defined private network in one region, like your own data-centre network. It has one or more **IPv4 CIDR blocks** (private ranges, /16 to /30) and optional IPv6. Everything inside (subnets, gateways, route tables, security) is controlled by you.

### 8.2 Components (know each in depth)

**Subnets**
- Regional (recommended, spans all ADs) or AD-specific.
- **Public** (VNICs may have public IPs) or **private** (no public IPs). Decided at creation. **Cannot change**.
- 3 IPs reserved per subnet: first two and last one.
- Each subnet has **one route table**, up to **5 security lists**, a DHCP options set.

**Gateways**

| Gateway | Direction | Use |
|---|---|---|
| **Internet Gateway (IGW)** | In + out | Public subnets (LBs, public bastion if any) |
| **NAT Gateway** | Out only | Private instances reaching internet (patches, APIs). Hides private IPs |
| **Service Gateway (SGW)** | Private → Oracle services | Object Storage, ADB, OCIR, etc., over Oracle backbone; no internet |
| **Dynamic Routing Gateway (DRG)** | Many | VPN, FastConnect, VCN-to-VCN, cross-region (RPC) |
| **Local Peering Gateway (LPG)** | VCN ↔ VCN same region | Legacy; DRG preferred now |

**Route tables**
- Rules: destination CIDR (or service CIDR label) → target (IGW, NAT, SGW, DRG, LPG, private IP).
- **Longest prefix match** wins.
- No route needed for traffic within the VCN (implicit local route).
- **Gateway / ingress route tables** on DRG attachments or SGW/IGW to steer traffic through a firewall.

**Security: Security Lists vs NSGs**

| Feature | Security List | Network Security Group |
|---|---|---|
| Scope | All VNICs in a subnet | Selected VNICs (any subnet in VCN) |
| Source/Destination | CIDR, service | CIDR, service, **another NSG** |
| Count | Up to 5 per subnet | Up to 5 per VNIC |
| Best use | Coarse baseline (e.g. allow ICMP, VCN-internal) | App-tier micro-segmentation |

- Both are **allow-only** (no deny). Effective rules = **union** of all SLs on subnet + all NSGs on VNIC.
- **Stateful** (default): return traffic automatically allowed (connection tracking).
- **Stateless**: no tracking, must allow both directions; better for very high-volume flows (e.g. big LB/NFS traffic) to avoid connection-tracking limits.
- Oracle recommends **NSGs** for application security.

**DHCP options & DNS**
- Default resolver: **Internet and VCN Resolver** at 169.254.169.254, giving hostnames like `app01.subnet.vcn.oraclevcn.com` (needs DNS labels on VCN/subnet).
- Custom resolver for on-prem AD DNS if required (or better: private DNS resolver endpoints, see Section 9).

**Other components**
- **Private IP / secondary private IP** (for floating IP / clustering).
- **Reserved public IP:** persists independently of instances (good for whitelisting).
- **VCN Flow Logs:** via the Logging service, record accepted/rejected traffic per subnet/VNIC.
- **Network Path Analyzer:** simulates path between source and destination; shows the blocking rule.
- **Capture filters / VTAP:** mirror traffic to a collector (IDS).

### 8.3 DRG v2 deep dive (very likely asked)
- One DRG can attach **many VCNs (up to 300), IPSec tunnels, FastConnect virtual circuits, and Remote Peering Connections**.
- **DRG route tables:** each attachment uses a DRG route table that decides where traffic from that attachment can go.
- **Import route distributions:** define which attachments' routes are learned dynamically into a DRG route table (e.g. import on-prem routes, import spoke routes).
- **Export route distribution:** what an attachment advertises.
- **VCN ingress route table** on the hub VCN attachment: send traffic arriving from DRG to a **firewall private IP**.

**Hub-and-spoke with central firewall: traffic flow**
```
On-prem ──FastConnect/VPN──► DRG ──► Hub VCN (Network Firewall / FortiGate) ──► DRG ──► Spoke VCN (App)
```
1. Spoke VCN subnets route `0.0.0.0/0` (or on-prem CIDRs) → DRG.
2. DRG route table for spoke attachments: everything → Hub VCN attachment.
3. Hub VCN attachment has an **ingress route table**: traffic → firewall private IP.
4. Firewall inspects, routes back to DRG → destination spoke/on-prem.
5. DRG route table for hub attachment: imports routes of spokes + on-prem (via import distribution).

**Why:** central inspection and logging, one place for egress/ingress control, spokes isolated from each other (PCI segmentation).

### 8.4 Remote peering (cross-region)
- **RPC (Remote Peering Connection)** on DRG in Mumbai ↔ RPC on DRG in Hyderabad.
- Traffic stays on the Oracle backbone, encrypted. CIDRs must not overlap.
- Used for: DB replication (Data Guard), DR sync, admin access.

### 8.5 IP address planning (consultant skill)
- Avoid overlap with on-prem and other clouds (ask client for the IPAM).
- Example plan:
  - Hub VCN `10.0.0.0/22`
  - Prod spoke `10.10.0.0/16` → LB `/24`, app `/22`, DB `/24`, OKE nodes `/22`, OKE pods `/19` (if VCN-native pod networking)
  - DR region mirror: `10.110.0.0/16` (different, so routing works if both are connected)
- Leave room: OKE with VCN-native pods consumes many IPs.

### 8.6 Hands-on
**CLI**
```bash
oci network vcn create -c $COMP --cidr-blocks '["10.10.0.0/16"]' --display-name prod-vcn --dns-label prodvcn
oci network subnet create -c $COMP --vcn-id $VCN --cidr-block 10.10.1.0/24 \
  --display-name app-priv --prohibit-public-ip-on-vnic true --dns-label app
oci network nat-gateway create -c $COMP --vcn-id $VCN --display-name prod-nat
oci network nsg rules add --nsg-id $APP_NSG --security-rules '[{
  "direction":"INGRESS","protocol":"6","source":"'$LB_NSG'","sourceType":"NETWORK_SECURITY_GROUP",
  "tcpOptions":{"destinationPortRange":{"min":8080,"max":8080}},"isStateless":false}]'
```

**Terraform (NSG referencing NSG)**
```hcl
resource "oci_core_network_security_group" "app" {
  compartment_id = var.compartment_id
  vcn_id         = oci_core_vcn.prod.id
  display_name   = "app-nsg"
}
resource "oci_core_network_security_group_security_rule" "lb_to_app" {
  network_security_group_id = oci_core_network_security_group.app.id
  direction   = "INGRESS"
  protocol    = "6"
  source_type = "NETWORK_SECURITY_GROUP"
  source      = oci_core_network_security_group.lb.id
  tcp_options {
    destination_port_range {
      min = 8080
      max = 8080
    }
  }
}
resource "oci_core_route_table" "private" {
  compartment_id = var.compartment_id
  vcn_id         = oci_core_vcn.prod.id
  route_rules {
    destination = "0.0.0.0/0"
    network_entity_id = oci_core_nat_gateway.nat.id
  }
  route_rules {
    destination       = data.oci_core_services.all.services[0].cidr_block   # all-bom-services-in-oracle-services-network
    destination_type  = "SERVICE_CIDR_BLOCK"
    network_entity_id = oci_core_service_gateway.sgw.id
  }
}
```

### 8.7 Production best practices
- Hub-and-spoke with DRG; central firewall for north-south and east-west inspection.
- Only LBs/WAF in public subnets; everything else private.
- NSGs per tier (LB-NSG, APP-NSG, DB-NSG) referencing each other, not CIDRs.
- Service Gateway for Object Storage/OCIR (cheaper and private) instead of NAT.
- Enable VCN flow logs on critical subnets (cost-aware: enable selectively).
- Non-overlapping CIDRs across regions, clouds, on-prem.
- Manage everything in Terraform; console changes only in emergencies (then codify).

### 8.8 Common issues
| Symptom | Likely cause |
|---|---|
| Private VM can't reach internet | No NAT route, NSG egress missing, DNS not resolving |
| Can't reach Object Storage privately | SGW missing or route uses wrong service CIDR label; IAM policy |
| Peered VCN unreachable | Route rule to DRG/LPG missing on one side; DRG route table/import distribution; SL/NSG on destination; overlapping CIDR |
| Asymmetric routing via firewall | Return path bypasses firewall: fix DRG/ingress route tables |
| Intermittent drops on heavy traffic | Stateful connection-tracking limits: use stateless rules for that flow |

### 8.9 Interview Q&A
- **Security list vs NSG?** (table above) + "I use NSGs for app tiers and a minimal SL baseline."
- **Can a subnet change from private to public?** No. Recreate it.
- **What happens if both SL and NSG apply?** Union: traffic allowed if any rule allows.
- **How to connect 20 VCNs and on-prem?** DRG v2 hub-and-spoke with route tables and import distributions; central firewall in hub.
- **Stateful vs stateless?** Stateful tracks connections, so the return is auto-allowed; stateless needs both directions and is faster for high volume.
- **How does a private instance talk to Object Storage without internet?** Service Gateway + route rule with the "All <region> services in Oracle Services Network" label + IAM policy.

---

## 9. Load Balancer, Network Load Balancer & DNS

### 9.1 Load Balancer (Layer 7 / Layer 4): theory
Managed, highly available load balancer. A **public LB** gets a public IP in public subnet(s); a **private LB** gets a private IP in private subnet(s). In a multi-AD region, a public LB needs 2 subnets (or one regional subnet) for HA: primary and standby. In single-AD regions it's still HA within the AD.

**Components**
| Component | Meaning |
|---|---|
| **Listener** | Protocol + port (HTTP 80, HTTPS 443, TCP) on the LB IP |
| **Backend set** | Group of backends + **load-balancing policy** + **health check** + session persistence + SSL to backend |
| **Backend** | IP:port (instance, OKE node, on-prem IP via DRG) with weight, backup, drain, offline flags |
| **Hostname / virtual host** | Host-based routing on one listener |
| **Path route set / routing policy** | Send `/api/*` to API backend set, `/` to web |
| **Rule sets** | Add/remove headers, redirect HTTP→HTTPS, IP-based access control |
| **Certificate** | Uploaded to LB or managed by the **Certificates** service |
| **Shape** | **Flexible**: min–max bandwidth (10–8000 Mbps) |

**Policies:** Round robin (weighted), Least connections, IP hash (stickiness by client IP).

**SSL options**
- **SSL termination:** HTTPS at LB, HTTP to backend (simplest, LB can inspect L7).
- **End-to-end SSL:** HTTPS at LB, re-encrypt to backend (compliance: PCI often wants encryption in transit everywhere).
- **SSL tunnelling (TCP listener on 443):** LB passes encrypted traffic; backend terminates (no L7 features).

**Health check:** protocol HTTP/TCP, port, URL path (`/health`), expected status (200), regex on body, interval, timeout, retries. Backend marked unhealthy → no traffic.

### 9.2 Network Load Balancer (NLB)
- Layer 4 (TCP/UDP/ICMP), pass-through, very low latency, millions of flows.
- **Preserves client source IP** (and optionally destination). Backends see real client IP.
- **Free** (no hourly charge).
- Use cases: non-HTTP protocols, UDP (syslog, DNS), as a next hop for HA firewall pairs, when backends must see client IP without X-Forwarded-For.
- No SSL termination, no L7 routing.

| Choose LB when | Choose NLB when |
|---|---|
| HTTP routing, SSL termination, WAF, header rules | Raw TCP/UDP, extreme throughput/low latency, source IP preservation, firewall HA |

### 9.3 Hands-on
```bash
# Check backend health
oci lb backend-set-health get --load-balancer-id $LB --backend-set-name app-bs
oci lb backend-health get --load-balancer-id $LB --backend-set-name app-bs --backend-name 10.10.1.15:8080
# Drain a backend before patching
oci lb backend update --load-balancer-id $LB --backend-set-name app-bs \
  --backend-name 10.10.1.15:8080 --drain true --weight 1 --backup false --offline false
```

```hcl
resource "oci_load_balancer_load_balancer" "pub" {
  compartment_id = var.compartment_id
  display_name   = "prod-pub-lb"
  shape          = "flexible"
  shape_details {
    minimum_bandwidth_in_mbps = 10
    maximum_bandwidth_in_mbps = 400
  }
  subnet_ids     = [var.public_subnet_id]
  network_security_group_ids = [var.lb_nsg_id]
}
resource "oci_load_balancer_backend_set" "app" {
  load_balancer_id = oci_load_balancer_load_balancer.pub.id
  name             = "app-bs"
  policy           = "LEAST_CONNECTIONS"
  health_checker {
    protocol = "HTTP"
    port = 8080
    url_path = "/health"
    return_code = 200
  }
}
```

### 9.4 LB production best practices
- WAF policy in front of public LBs; HTTP→HTTPS redirect rule; TLS 1.2+ cipher suites.
- Certificates service or a renewal calendar + alarm. *Expired certs are a classic outage; mention your cert renewal experience.*
- Health check on a real app endpoint (not just TCP), with sensible timeouts.
- Use **drain** before patching a backend.
- Enable **access and error logs** (Logging service) for troubleshooting and audit.
- Alarms on `UnHealthyBackendServers`, `HttpResponses5xx`, `BackendTimeouts`, bandwidth near max.
- NSG on the LB (allow 443 from internet/WAF) + backend NSG allows only LB-NSG.

### 9.5 DNS: theory
**Public DNS**
- Host public zones (`example.com`); records A, AAAA, CNAME, MX, TXT, SRV, CAA, NS, SOA, ALIAS.
- Delegate from registrar by pointing NS records to OCI nameservers.
- DNSSEC supported for public zones.

**Private DNS**
- Every VCN has a **private resolver** with a default **private view** (oraclevcn.com names).
- Create **private zones** (e.g. `corp.internal`) in custom private views and attach the views to resolvers.
- **Resolver endpoints** (hybrid DNS):
  - **Listening endpoint:** on-prem DNS forwards queries for OCI zones → OCI resolver.
  - **Forwarding endpoint:** OCI resolver forwards on-prem zones (`bfl.local`) → on-prem DNS via DRG.
  - Rules on the resolver decide which domains get forwarded.

**Traffic Management Steering Policies**
- **Failover:** primary answer, failover to secondary if a health check fails (Mumbai → Hyderabad DR).
- **Load balance:** weighted answers.
- **Geolocation / ASN / IP prefix steering:** answer based on client location/network.
- Attached to a domain in a public zone; uses **Health Checks** (HTTP/TCP monitors).

### 9.6 DNS best practices
- Low TTL (60–300s) on records you may fail over; higher TTL on stable records.
- Private zones for internal names instead of hosts files.
- Hybrid DNS via resolver endpoints, not by replacing the VCN resolver with on-prem DNS.
- Health-check-based failover for DR.

### 9.7 Interview Q&A
- **LB vs NLB?** (table above)
- **Client IP not visible on backend behind LB?** LB is a proxy; read the `X-Forwarded-For` header, or use NLB to preserve source IP.
- **Users get 502?** LB got an invalid/no response from backends: check backend health, port, NSG from LB subnet, app listening.
- **How do OCI VMs resolve on-prem AD names?** Forwarding resolver endpoint + rule for the AD domain → on-prem DNS IPs over DRG.
- **DNS-based DR failover?** Steering policy (failover) with health checks and low TTL.

---

## 10. FastConnect & Site-to-Site VPN (hybrid connectivity)

### 10.1 Site-to-Site VPN: theory
- **IPSec** encrypted tunnels over the internet between on-prem **CPE** (customer-premises equipment: FortiGate, Cisco, Palo Alto, etc.) and the OCI **DRG**.
- Every IPSec connection creates **two tunnels** to separate OCI VPN headends → redundancy. Configure both.
- **Routing:** static routes, **BGP** (dynamic, recommended), or policy-based.
- **IKE:** IKEv1 or IKEv2; Phase 1 (IKE SA: auth with PSK, encryption, DH group, lifetime) and Phase 2 (IPSec SA: ESP encryption, PFS, lifetime). Values must match on both sides.
- Ports: **UDP 500 (IKE), UDP 4500 (NAT-T), ESP protocol 50**.
- Quick to set up, cheap; bandwidth and latency depend on internet.

**Objects:** CPE object (on-prem public IP + vendor) → IPSec connection (DRG + CPE + static routes or BGP info) → tunnel config (PSK, IKE version, BGP ASN + inside tunnel IPs /30 or /31).

### 10.2 FastConnect: theory
- **Dedicated private connection** from on-prem/colo to OCI. Predictable latency, high bandwidth, no internet.
- **Port speeds:** 1, 10, 100, 400 Gbps.
- **Connectivity models:**
  - **Oracle partner** (e.g. Tata Communications, Airtel, Equinix Fabric): partner provides the circuit; you choose bandwidth.
  - **Third-party provider:** your telco to the FastConnect location.
  - **Colocation:** cross-connect in the same data centre as Oracle.
- **Virtual circuits** (logical over the physical link), always using **BGP**:
  - **Private virtual circuit:** to private IPs in VCNs via DRG.
  - **Public virtual circuit:** to Oracle public services (Object Storage, public endpoints) privately; you advertise your public prefixes.
- **MACsec** encryption on supported ports; or **IPSec over FastConnect** for encryption without MACsec.
- No data-transfer (egress) charge over FastConnect; you pay port-hours.

### 10.3 Redundancy designs (draw these)
| Design | Resilience |
|---|---|
| Single FastConnect | Single point of failure |
| **2 FastConnect circuits, diverse routers/locations** | Recommended for production |
| **FastConnect primary + VPN backup** | Cost-effective; BGP prefers FastConnect |
| 2 VPN tunnels only | OK for non-critical/small sites |

**BGP path control:** OCI prefers FastConnect over VPN for the same prefix. Between your circuits you influence it with **AS-path prepending** (make backup path longer), more-specific prefixes, and on OCI side DRG route preference. Always test failover.

### 10.4 Hands-on (VPN troubleshooting commands)
```bash
oci network ip-sec-connection list -c $COMP
oci network ip-sec-tunnel list --ipsc-id $IPSC          # status UP/DOWN, BGP state
oci network ip-sec-connection get-config --ipsc-id $IPSC
# On-prem side (example FortiGate): diagnose vpn tunnel list ; get router info bgp summary
```

### 10.5 Production best practices
- BGP over static, so failover is automatic.
- Both VPN tunnels configured and monitored (alarms on tunnel state metric).
- FastConnect redundancy (2 circuits) for prod; VPN as tertiary backup.
- Plan BGP ASNs, prefixes, and route filters; don't advertise default routes accidentally.
- Encrypt where compliance requires (PCI): IPSec over FastConnect or MACsec.
- Document the CPE configuration and keep a test plan for failover drills.

### 10.6 Common issues
| Symptom | Check |
|---|---|
| Tunnel DOWN | Phase 1/2 parameter mismatch, PSK, CPE public IP changed, UDP 500/4500 blocked, NAT-T |
| Tunnel UP but no traffic | Routes: OCI route table → DRG, DRG route table, on-prem routes back, SL/NSG, encryption domain (policy-based) |
| One direction works | Asymmetric routing; on-prem firewall policy; missing return route |
| BGP not established | ASN mismatch, inside tunnel IPs, MD5 auth, BGP timers |
| Flapping | ISP loss, DPD settings, lifetime mismatch → plan FastConnect |

### 10.7 Interview Q&A
- **VPN vs FastConnect?** VPN = encrypted over internet, cheap, quick. FastConnect = private dedicated, high bandwidth, consistent latency, no egress fees.
- **How do you make hybrid connectivity highly available?** Dual FastConnect on diverse paths + VPN backup, BGP-based failover, alarms on circuit/tunnel status, regular failover tests.
- **Private vs public virtual circuit?** Private reaches VCN private IPs; public reaches Oracle public services without internet.
- **Why two tunnels per VPN?** Two OCI headends for redundancy during maintenance or failure.

---
## 11. Storage: Block, Object, File

### 11.1 Storage selection (first thing to say)
| Need | Service |
|---|---|
| Disk for one VM (OS, DB files, app data) | **Block Volume / Boot Volume** |
| Shared filesystem for many VMs/pods (NFS) | **File Storage (FSS)** |
| Unlimited unstructured data: backups, logs, images, reports, data lake | **Object Storage** |
| Ultra-fast temporary disk | **Local NVMe** (Dense IO shapes): not persistent beyond instance life |

### 11.2 Block Volume: theory
- Network-attached, persistent, replicated block storage. Size **50 GB – 32 TB** per volume; many volumes per instance.
- **Attachment types:**
  - **Paravirtualized:** simple, no iSCSI commands, slightly lower max performance.
  - **iSCSI:** run `iscsiadm` commands (or let the Oracle Cloud Agent block-volume plugin auto-attach); best performance; port **3260**.
  - **Multipath-enabled** iSCSI for UHP volumes.
- **Access modes:** read/write, read-only, **shareable** (multiple instances; needs a cluster filesystem like OCFS2, otherwise corruption).
- **Performance = VPUs per GB (Volume Performance Units):**

| Level | VPU/GB | Use |
|---|---|---|
| Lower Cost | 0 | Archives, throughput-oriented, cold data |
| **Balanced** | 10 | Default: most apps, boot volumes |
| Higher Performance | 20 | Databases, busy apps |
| Ultra High Performance | 30–120 | Critical DBs needing very high IOPS |

  - IOPS and throughput scale with **size × VPU**; a bigger volume gives more performance.
  - **Performance auto-tune:** detached volumes drop to lower cost automatically; **dynamic auto-tune** raises VPU under load.
- **Online resize:** increase size without detach → then grow in OS. Cannot shrink.
- **Encryption:** always encrypted at rest (Oracle-managed or your Vault CMK); **in-transit encryption** for paravirtualized attachments.

**Backups**
- Manual or **backup policies** (Oracle-defined Bronze/Silver/Gold or custom schedules with retention).
- **Incremental** (changes since last) or **full**. Stored in Object Storage (managed by OCI).
- **Cross-region backup copy** (manual or in custom policy) → DR.
- **Clones:** instant point-in-time copy of a volume (great for refreshing UAT from prod data, with masking).
- **Volume groups:** group boot + data volumes → **crash-consistent** backup/clone across all volumes of an app/DB.
- **Block volume replication:** async replication to another AD or **region** (low RPO for DR); can be done at volume-group level.

**Hands-on: attach & resize (Linux)**
```bash
# After iSCSI attach in console, run the 3 commands it shows (or rely on the agent plugin):
sudo iscsiadm -m node -o new -T <IQN> -p 169.254.2.2:3260
sudo iscsiadm -m node -o update -T <IQN> -n node.startup -v automatic
sudo iscsiadm -m node -T <IQN> -p 169.254.2.2:3260 -l

lsblk                          # see new disk e.g. /dev/sdb
sudo mkfs.xfs /dev/sdb
sudo mkdir /data && sudo mount /dev/sdb /data
# /etc/fstab, by UUID with _netdev,nofail so boot doesn't hang if the volume is missing:
UUID=<uuid>  /data  xfs  defaults,_netdev,nofail  0 2

# After online resize in console:
sudo dd iflag=direct if=/dev/oracleoci/oraclevdb of=/dev/null count=1   # rescan (or iscsiadm -m node -R)
echo 1 | sudo tee /sys/class/block/sdb/device/rescan
sudo xfs_growfs /data          # ext4: sudo resize2fs /dev/sdb
# Boot volume grow on Oracle Linux: sudo /usr/libexec/oci-growfs -y
```

```bash
oci bv volume create -c $COMP --availability-domain $AD --size-in-gbs 500 --vpus-per-gb 20 --display-name db-data-01
oci bv volume update --volume-id $VOL --size-in-gbs 1000          # online resize
oci bv backup create --volume-id $VOL --type INCREMENTAL --display-name pre-patch-backup
oci bv volume-backup copy --volume-backup-id $BKP --destination-region ap-hyderabad-1
```

**Production best practices**
- Backup policy assigned to every prod boot + data volume (enforce via tag + report).
- Volume groups for multi-volume apps/DBs; cross-region copy or replication for DR.
- Right VPU tier: 20+ for DBs, 10 for apps, 0 for archives; use auto-tune.
- `_netdev,nofail` and UUIDs in fstab (prevents boot failures).
- Take an on-demand backup before risky changes (patching, upgrades).
- Delete unattached volumes and orphan boot volumes monthly (cost).
- Encrypt with CMK where compliance needs key control.

**Common issues**
- Disk not visible → iSCSI commands not run / agent plugin disabled.
- Instance won't boot after detaching a volume → fstab entry without `nofail` → fix via serial console.
- Slow DB I/O → VPU too low or volume too small (performance scales with size); check `iostat -x`.

### 11.3 Object Storage: theory
- Regional, highly durable, API-driven (native OCI API + **S3-compatible API** + Swift).
- Structure: **namespace** (tenancy-unique) → **bucket** (in a compartment) → **objects** (any size up to 10 TiB; use **multipart upload** for large files).
- Strongly consistent reads after writes.

**Storage tiers**
| Tier | Use | Notes |
|---|---|---|
| **Standard** | Hot data | Immediate access |
| **Infrequent Access** | Accessed rarely | Lower storage price, retrieval fee, min retention 31 days |
| **Archive** | Long-term retention (years) | Cheapest; must **restore** before reading (≈1 hour); min retention 90 days |
| **Auto-tiering** (bucket setting) | Unknown access pattern | Moves objects between Standard and IA automatically |

**Key features**
| Feature | Purpose |
|---|---|
| **Lifecycle policy rules** | Move to IA/Archive or delete after N days; delete old versions; abort incomplete multipart uploads |
| **Versioning** | Keep previous versions; protects against overwrite/delete |
| **Retention rules** | **WORM / immutability**: time-bound or indefinite; locked rules can't be removed (regulatory: RBI/SEBI log retention) |
| **Replication policy** | Async copy of new objects to a bucket in another region (DR) |
| **Pre-Authenticated Request (PAR)** | Time-limited URL to read/write an object/bucket without credentials |
| **Visibility** | Private (default) / public. **Keep private** (CIS) |
| **Encryption** | Always at rest; Oracle-managed or Vault CMK; SSE-C (customer-provided key per request) |
| **Events** | Emit events on object create/delete → Functions/Notifications |
| **Private endpoints** | Access Object Storage from a VCN via private IP |
| **Logging** | Read/write access logs via Logging service |

**Hands-on**
```bash
oci os bucket create -c $COMP --name cost-reports --storage-tier Standard --versioning Enabled
oci os object put -bn cost-reports --file report.csv
oci os object bulk-upload -bn backups --src-dir /backup/ --parallel-upload-count 10
oci os object list -bn cost-reports --prefix 2026/12/
oci os preauth-request create -bn shared --name vendor-upload --access-type ObjectWrite \
  --object-name upload.zip --time-expires 2026-12-31T00:00:00Z
oci os object restore -bn archive-bkt --name old.tar --hours 24          # archive restore
```
```hcl
resource "oci_objectstorage_object_lifecycle_policy" "logs" {
  namespace = data.oci_objectstorage_namespace.ns.namespace
  bucket    = "app-logs"
  rules {
    name = "archive-after-90"
    action = "ARCHIVE"
    time_amount = 90
    time_unit = "DAYS"
    is_enabled = true
    target = "objects"
  }
  rules {
    name = "delete-after-3y"
    action = "DELETE"
    time_amount = 1095
    time_unit = "DAYS"
    is_enabled = true
    target = "objects"
  }
}
```
(Lifecycle and replication need an IAM policy allowing the Object Storage service in that region to manage objects, e.g. `Allow service objectstorage-ap-mumbai-1 to manage object-family in compartment X`.)

**Production best practices**
- Private buckets only; access via IAM, PARs with short expiry, or private endpoint / Service Gateway.
- Versioning + retention rules on audit/backup buckets.
- Lifecycle to IA/Archive (big cost lever).
- Replication to DR region for critical buckets.
- CMK encryption for sensitive data; Cloud Guard detector for public buckets.
- *Your real example:* OCI Functions copying cost/usage/FOCUS reports from Oracle's report bucket to your bucket and to Azure.

### 11.4 File Storage Service (FSS): theory
- Managed, elastic **NFSv3** filesystem (grows automatically, up to exabyte scale). Pay for used capacity.
- Components:
  - **File system** (in an AD).
  - **Mount target:** NFS endpoint with private IP(s) in a subnet. One mount target can serve many file systems.
  - **Export:** path (`/appshare`) linking file system to mount target.
  - **Export options:** per source CIDR: read-write/read-only, `require privileged source port`, **identity squash** (root squash), anonymous UID/GID.
- **Snapshots** (manual or snapshot policy), **clones** (instant writable copies), **replication** to another AD/region (DR).
- **Encryption:** at rest (Oracle or CMK), in transit with **TLS** (oci-fss-utils / stunnel).
- **Kerberos** authentication and LDAP for ID mapping (enterprise security).
- **Ports** to open from clients to mount target: **TCP 111, 2048, 2049, 2050; UDP 111, 2048**.
- Use cases: shared app content (EBS shared APPL_TOP, WebLogic domains), OKE persistent volumes (ReadWriteMany), home dirs, lift-and-shift NAS.

**Hands-on**
```bash
sudo yum install -y nfs-utils
sudo mkdir -p /mnt/appshare
sudo mount -t nfs -o nfsvers=3 10.10.2.25:/appshare /mnt/appshare
# fstab:
10.10.2.25:/appshare  /mnt/appshare  nfs  defaults,nofail,nosuid,resvport,_netdev  0 0
```

**Best practices & issues**
- Export options restricted to app subnet CIDRs + root squash where possible.
- Snapshot policy (hourly/daily) + replication for DR.
- Mount hang → security rules missing for ports above; mount target in different VCN without routing.
- Performance: FSS throughput scales with stored data; for heavy workloads consider High Performance Mount Targets or parallel clients.

### 11.5 Storage interview Q&A
- **Block vs File vs Object?** Block = one-VM disk with low latency; File = shared NFS; Object = API-based unlimited storage with tiers.
- **How do you increase disk size with no downtime?** Online resize → rescan → grow filesystem.
- **How do you make backups crash-consistent for a 3-volume DB server?** Volume group backup.
- **How do you protect audit logs from deletion?** Object Storage retention rule (locked) + versioning + restricted IAM.
- **Archive vs Infrequent Access?** Archive needs restore (~1 hr) and is cheapest; IA is immediately readable with a retrieval fee.
- **What is a PAR?** Time-limited pre-signed URL for an object/bucket without IAM credentials.

---

## 12. Identity & Access Management (IAM) and Governance

### 12.1 Theory
OCI IAM controls **who** (principal) can do **what** (verb) on **which resources** (resource type) **where** (compartment/tenancy) under **what conditions**. Everything is **deny by default**. Access exists only if a policy allows it.

### 12.2 Principals
| Principal | Notes |
|---|---|
| **Users** | Humans (console password + MFA) or service accounts (API keys, auth tokens, customer secret keys for S3, SMTP credentials, OAuth client credentials) |
| **Groups** | Collection of users. Policies are written for groups, never individual users |
| **Dynamic groups** | Collection of **resources** (instances, functions, OKE workloads) defined by matching rules. Used for **instance/resource principals** |
| **Service principals** | OCI services acting on your behalf (e.g. Object Storage replication, OKE) |
| **Federated users** | From an external IdP (Azure AD/Entra ID, Okta, ADFS) via SAML/SCIM |

### 12.3 Identity Domains
- An **identity domain** = a container for users, groups, apps, sign-on settings (evolution of IDCS).
- Every tenancy has a **Default** domain; you can create more (e.g. separate domain for partners/customers).
- **Domain types:** Free, Oracle Apps, Premium, External User. Feature sets differ (e.g. app SSO breadth).
- Features: **MFA** (TOTP, push, FIDO2, SMS), **sign-on policies** (conditional: network perimeter, group, device), password policies, **SAML/OIDC federation**, **SCIM provisioning**, **Active Directory Bridge** (sync on-prem AD), self-service, adaptive security, SSO to apps.
- Policies reference groups as `'<domain-name>'/'<group-name>'` (default domain can be omitted).

**AD federation flow (BFL style):** user → OCI console → redirected to corporate IdP (AD FS / Entra ID) → SAML assertion → user mapped to OCI domain user (JIT or SCIM provisioned) → group membership from IdP groups → OCI policies apply.

### 12.4 Policy language (must write fluently)
```
Allow <subject> to <verb> <resource-type> in <location> [where <conditions>]
```
- **Subject:** `group X`, `dynamic-group Y`, `any-user`, `service Z`.
- **Verbs (cumulative):**

| Verb | Allows |
|---|---|
| `inspect` | List resources (no confidential data) |
| `read` | inspect + get details/content |
| `use` | read + work with existing resources (start/stop, attach), not create/delete for most types |
| `manage` | Everything, including create/delete |

- **Resource types:** individual (`instances`, `volumes`, `buckets`, `objects`, `vcns`, `subnets`) or **families**: `all-resources`, `instance-family`, `volume-family`, `virtual-network-family`, `object-family`, `database-family`, `autonomous-database-family`, `cluster-family`, `file-family`, `dns`, `vaults`/`keys`/`secret-family`.
- **Location:** `in tenancy`, `in compartment Prod`, `in compartment Prod:App-A` (path), or by OCID.
- **Inheritance:** a policy on a parent compartment applies to all children.
- **Where policy lives:** attached to a compartment; must be at or above the compartment it references.
- **Conditions:** `request.operation`, `request.permission`, `target.bucket.name`, `target.resource.tag.<ns>.<key>`, `request.principal.group.tag…`, `request.region`, `request.user.mfaTotpVerified`, `request.networkSource.name` (network sources = IP allowlists).

**Production policy examples**
```
# Network team
Allow group NetAdmins to manage virtual-network-family in compartment Network
Allow group NetAdmins to manage drgs in tenancy

# App team can operate but not delete instances in UAT
Allow group AppOps-UAT to use instance-family in compartment NonProd:UAT
Allow group AppOps-UAT to read virtual-network-family in compartment Network

# Read-only auditors
Allow group Auditors to inspect all-resources in tenancy
Allow group Auditors to read audit-events in tenancy

# Instance principal: app servers read one bucket
Allow dynamic-group app-servers-dg to read objects in compartment Prod where target.bucket.name = 'app-config'

# Function copies cost reports (cross-tenancy endorse/define pattern for Oracle usage-report bucket)
define tenancy usage-report as ocid1.tenancy.oc1..aaaaaaaaned4fkpkisbwjlr56u7cj63lf3wffbilvqknstgtvzub7vhqkggq
endorse dynamic-group cost-fn-dg to read objects in tenancy usage-report

# Tag-based: only manage resources tagged Env=Dev
Allow group Devs to manage instance-family in compartment NonProd where target.resource.tag.Ops.Environment = 'Dev'

# Require MFA for sensitive operations
Allow group SecAdmins to manage vaults in compartment Security where request.user.mfaTotpVerified = 'true'

# Admins only from corporate network
Allow group TenancyAdmins to manage all-resources in tenancy where request.networkSource.name = 'corp-egress'
```

**Dynamic group matching rules**
```
ALL {instance.compartment.id = 'ocid1.compartment.oc1..prodapp'}
ANY {resource.type = 'fnfunc', resource.compartment.id = 'ocid1.compartment...'}
ALL {instance.compartment.id = '...', tag.Ops.Role.value = 'app'}
```

### 12.5 Credentials and their governance
| Credential | Use | Control |
|---|---|---|
| Console password | Human login | MFA, password policy, sign-on policy |
| **API signing key** | CLI/SDK/Terraform | Max 3 per user; rotate ≤90 days (CIS); prefer instance/resource principals |
| **Auth token** | OCIR docker login, Swift | Rotate; tie to service accounts |
| **Customer secret key** | S3-compatible API | Rotate |
| OAuth 2.0 client credentials | App integration | Scope minimal |

### 12.6 Governance controls
- **Least privilege:** group per job function; avoid `manage all-resources` except break-glass admins.
- **Break-glass account:** local admin with MFA, credentials in a sealed vault, alert on any login.
- **Separation of duties:** network, security, app, DB teams in separate groups/compartments. Security team can manage Vault/Cloud Guard; app team can't.
- **Access reviews:** periodic certification. *You run these through **Oracle Access Governance (OAG)** campaigns: reviewers approve/revoke access; evidence used for ITGC/ISO audits.*
- **Joiner-Mover-Leaver:** SCIM from HR/AD so leavers are removed automatically.
- **Network sources:** restrict console/API to corporate IPs for admins.
- **Audit log:** every API call (who, what, when, from where). Default retention 90 days, configurable up to 365; export to Object Storage/SIEM for longer.
- **Quotas, budgets, tag defaults** = governance guardrails.
- **CIS OCI Foundations Benchmark IAM checks (examples):** MFA for all console users; no API keys for tenancy admin users; rotate keys/tokens ≤90 days; password policy ≥14 chars; no local users other than break-glass when federated; storage/service-level admins can't delete resources they manage; administrators group used only for tenancy admin.

### 12.7 Hands-on
```bash
oci iam policy create -c $TENANCY --name netadmins-policy --description "Network admins" \
  --statements '["Allow group NetAdmins to manage virtual-network-family in compartment Network"]'
oci iam dynamic-group create --name app-servers-dg --description "Prod app VMs" \
  --matching-rule "ALL {instance.compartment.id = '$PROD_COMP'}"
oci iam user api-key list --user-id $USER        # check key age for rotation reports
```
**Debugging access denied:** check the user's groups (correct identity domain?), the policy compartment and inheritance, verb level, resource-type name, `where` conditions (tags, MFA, network source), region subscription; use **Audit logs** to see the exact failing operation.

### 12.8 Interview Q&A
- **inspect vs read vs use vs manage?** (table)
- **How does a VM access Object Storage without keys?** Instance principal: dynamic group + policy; SDK uses `InstancePrincipalsSecurityTokenSigner`.
- **User can see instances but can't stop them?** Has inspect/read; needs `use instance-family` in that compartment.
- **How do you implement least privilege at scale?** Job-function groups, compartment-scoped policies, tag-based conditions, federation + SCIM, periodic access reviews, quarterly policy review.
- **What is an identity domain?** Container for users/groups/apps/sign-on settings with its own MFA, federation, SSO capabilities.
- **How would you audit who deleted a resource?** Audit service: filter by event type (e.g. `TerminateInstance`) and resource → principal, IP, time.

---

## 13. Security Controls & Cloud Security Services

### 13.1 Defence-in-depth model (structure your answer like this)
| Layer | OCI controls |
|---|---|
| Identity | IAM, Identity Domains, MFA, federation, OAG reviews, network sources |
| Network | Private subnets, NSGs, Network Firewall, WAF, DDoS protection (built-in), Bastion, VPN/FastConnect |
| Compute/OS | Hardened images, OS Management Hub patching, Vulnerability Scanning, Shielded instances, IMDSv2 |
| Data | Encryption at rest (default) + **Vault CMK**, TLS in transit, Data Safe, Object retention, backups |
| Detection | **Cloud Guard**, Audit, Logging, Logging Analytics/SIEM, Prisma Cloud CSPM |
| Prevention | **Security Zones**, quotas, policies, tag defaults |
| Governance | CIS benchmark, landing zone, compliance evidence |

### 13.2 Cloud Guard
- Cloud security posture management (CSPM) + threat detection, native to OCI.
- **Target:** compartment tree to monitor (usually root).
- **Detector recipes:**
  - **Configuration detectors:** public bucket, instance with public IP, security list open 0.0.0.0/0 on 22, unencrypted with CMK, MFA not enabled, etc.
  - **Activity detectors:** risky actions (policy changes, VCN changes, key deletion).
  - **Threat detector:** suspicious user behaviour (ML-based, e.g. impossible travel).
  - **Instance security:** host-level detections (agent-based) on compute.
- **Problems:** findings with risk level (critical/high/medium/low).
- **Responder recipes:** manual or automatic remediation (e.g. make bucket private, stop instance, disable user), or via Notifications/Functions.
- Oracle-managed recipes are read-only; **clone** them to customise thresholds and conditions (e.g. exclude a known public LB subnet).
- Production: enable at root with cloned recipes, route problems to Events → Notifications/SIEM/ServiceNow, define SLA per risk level, review weekly.

### 13.3 Security Zones
- **Preventive** control: a compartment bound to a **security zone recipe** blocks API actions that violate policies, before they happen.
- Example policies: deny public buckets, require CMK encryption on volumes/buckets/DBs, deny public subnets/IPs, deny moving resources out to non-zone compartments, require DB backups, deny instances without boot volume encryption.
- **Maximum Security recipe** (Oracle-managed) or custom recipes.
- Difference to remember: **Cloud Guard detects & responds; Security Zones prevent.** (Security Zones integrate with Cloud Guard, which must be enabled.)

### 13.4 Vault & Key Management (KMS)
- **Vault types:** default (shared HSM partition) or **Virtual Private Vault** (dedicated partition, higher cost, higher isolation and key limits).
- **Keys:**
  - **HSM-protected** (FIPS 140-2 Level 3 HSM; key never leaves HSM) or **software-protected**.
  - Algorithms: AES (symmetric, used for storage/DB encryption), RSA, ECDSA (asymmetric: sign/verify, wrap).
  - **Key versions & rotation:** rotate creates a new version; old versions still decrypt old data. Rotate at least annually (CIS: ≤365 days); can be automated.
  - **BYOK:** import your own key material. **External KMS (EKMS):** keys stay in your third-party HSM outside OCI (e.g. Thales).
  - Deletion: scheduled with a 7–30 day waiting period (protects against accidental loss; data becomes unreadable if the key is gone).
- **Secrets:** store passwords, API keys, certificates; versions, rotation rules, auto-generation; apps read via SDK with instance/resource principal. Replace hard-coded passwords.
- **Envelope encryption:** service data encrypted with a data encryption key (DEK), DEK encrypted by your master key (MEK) in the Vault.
- Services with CMK support: Block/Boot volumes, Object Storage, FSS, DB (TDE master key), OKE secrets, Streaming, etc.
- Required IAM: service principals need permission to use keys, e.g. `Allow service blockstorage, objectstorage-ap-mumbai-1 to use keys in compartment Security`.

### 13.5 Web Application Firewall (WAF)
- **OCI WAF (edge or regional):** regional WAF policy attached to an OCI Load Balancer.
- Features: **OWASP Top 10 protection rules** (SQLi, XSS, etc.), access control (IP, geo, headers), **rate limiting**, bot management (edge), custom rules, request/response actions (allow, block, log, CAPTCHA).
- Rollout: start in **detect/log mode**, tune false positives, then enforce/block.
- Logs to Logging service → SIEM.

### 13.6 Network Firewall
- Managed next-gen firewall (built with Palo Alto technology): **stateful L3–L7 inspection, IDS/IPS, URL filtering, application identification, TLS inspection**.
- Deployed in a subnet (usually hub VCN); traffic is steered to it with route tables (DRG/ingress/subnet routes).
- **Network firewall policy:** address lists, application lists, URL lists, security rules, decryption rules, mapped secrets (certificates from Vault for TLS inspection).
- Use cases: north-south (internet ↔ VCN), east-west (spoke ↔ spoke), on-prem ↔ cloud inspection; PCI segmentation.
- Alternative: third-party (FortiGate, Palo Alto VM-Series) from Marketplace. *You have FortiGate experience.*

### 13.7 Other security services
| Service | One-liner |
|---|---|
| **Bastion** | Managed, time-bound SSH/port-forward sessions to private resources; no public jump host |
| **Vulnerability Scanning Service (VSS)** | Scans hosts (agent-based CVEs, CIS config) and container images in OCIR |
| **Certificates** | Issue (private CA) and manage/renew TLS certificates; integrates with LB, API Gateway |
| **Data Safe** | DB security: security assessment, user assessment, activity auditing, sensitive data discovery, **data masking** (prod → UAT) |
| **Shielded instances** | Secure Boot, Measured Boot, TPM for VM/BM integrity |
| **Confidential computing** | Memory encryption for VMs (AMD SEV) |
| **Audit** | Logs all API calls; immutable; 90–365 days retention |
| **Security Advisor** | Guided creation of resources with CMK and secure defaults |
| **Threat Intelligence** | Known bad IPs/domains feed (used by Cloud Guard) |
| **OS Management Hub** | Patch compliance |
| **DDoS** | Built-in L3/L4 protection for all; L7 via WAF |

### 13.8 Prisma Cloud & CIS (your experience; strong differentiator)
- **Prisma Cloud (Palo Alto)** = third-party CSPM: continuously checks OCI configs against frameworks (CIS, PCI DSS, ISO, NIST), raises alerts.
- Your process (say this): *"Daily I review Prisma alerts → validate (true positive vs accepted risk/false positive) → remediate (e.g. close 0.0.0.0/0 port 22, enable bucket versioning, rotate API keys, enable CMK) → or raise an exception with business approval and a compensating control → track to closure → evidence for audits."*
- **CIS OCI Foundations Benchmark** sections: IAM, Networking, Logging & Monitoring, Storage (Object/Block/FSS), Asset management. Examples:
  - No security list/NSG allowing 0.0.0.0/0 to ports 22/3389.
  - Default security list restricts all traffic except ICMP within VCN.
  - Cloud Guard enabled in root.
  - Notifications/events for IAM, network, policy changes.
  - Buckets not public; CMK encryption; versioning.
  - Audit retention 365 days; VCN flow logs enabled; Object Storage write logs enabled.
  - API keys rotated ≤90 days; MFA for console users.
- **CIS compliance checking script** (Oracle's open-source `cis_reports.py`) produces a CIS report for the tenancy. *Mention if you've used it for your CIS benchmark report.*

### 13.9 Compliance mapping (BFSI: your audits)
| Audit | What they ask for on cloud | OCI evidence |
|---|---|---|
| **ISO 27001** | Access control, change mgmt, logging, encryption, backups | IAM policies, OAG reviews, Audit logs, CMK, backup policies |
| **RBI (IT/cyber framework, outsourcing)** | Data localization, DR, incident response, access, VA/PT | India regions only, DR drills reports, Cloud Guard, VSS, logs |
| **ITGC** | User access mgmt, privileged access, change control | OAG campaign evidence, PAM (CyberArk/ARCON), ServiceNow change records, Terraform history |
| **PCI DSS** | CDE segmentation, encryption, logging, vulnerability mgmt, MFA | Separate compartments/VCNs, NSGs/firewall, Vault, logging retention, VSS, MFA |
| **UIDAI AUA/KUA** | Aadhaar data protection, HSM key storage, Aadhaar Data Vault, logging | HSM-protected keys in Vault, encryption, restricted access, audit trails |

### 13.10 Security interview Q&A
- **Cloud Guard vs Security Zones?** Detect/respond vs prevent.
- **How do you secure a new OCI tenancy?** Landing zone; MFA + federation; least-privilege groups; break-glass; Cloud Guard at root; Security Zones on prod; Vault CMK; private subnets + NSGs; WAF on public apps; Bastion; audit retention 365 + logs to SIEM; budgets/quotas; CIS scan; patching.
- **What happens if you delete a Vault key?** Data encrypted with it becomes unrecoverable → deletion has a waiting period and needs strict IAM.
- **How do you rotate DB passwords used by apps?** Store in Vault secret, app reads at runtime with instance/resource principal, rotate the secret version.
- **How do you handle a Prisma alert you can't fix?** Risk acceptance with business approval, compensating control, expiry date, documented exception.

---

## 14. Database Services (infra-side depth)

### 14.1 Portfolio
| Service | When |
|---|---|
| **Base Database Service (DB System)** | Oracle DB on VM (or BM), you have OS + DB access, console-managed backups/patching/Data Guard |
| **Autonomous Database (ADB)** | Fully managed, self-tuning, auto-patching. Serverless or Dedicated |
| **Exadata Database Service** | Highest performance/scale; on Dedicated Infrastructure, Exascale, or **Cloud@Customer** (in your DC) |
| **MySQL HeatWave** | Managed MySQL + in-memory analytics |
| **OCI Database with PostgreSQL** | Managed PostgreSQL |
| **NoSQL Database** | Key-value/document, serverless |
| **Oracle DB on Compute** | Full control; you manage everything (when unsupported features/versions needed) |

### 14.2 Base Database Service (DB Systems)
- Editions: Standard, Enterprise, EE High Performance, EE Extreme Performance (includes RAC, Active Data Guard, etc.).
- **VM DB system:** 1 node or **2-node RAC** (Enterprise Extreme Performance); storage on block volumes managed by ASM or LVM.
- Versions: 19c, 23ai (check current availability for the client).
- **Backups:** automatic to Object Storage (retention 7–60 days) with point-in-time restore; manual full backups; RMAN under the hood.
- **Patching:** console/CLI (`dbcli`), pre-check first, apply to DB home and grid; out-of-place patching via new DB home.
- **Data Guard / Active Data Guard:** created from console between DB systems (same AD, cross-AD, cross-region); switchover/failover from console.
- **Security:** TDE encryption by default (keys in Oracle wallet or **Vault CMK**), NSGs on DB subnet, port 1521 only from app NSG, Data Safe registration.

### 14.3 Autonomous Database (ADB)
- **Workload types:** **ATP** (Transaction Processing), **ADW** (Data Warehouse), **AJD** (JSON), **APEX** service.
- **Deployment:**
  - **Serverless:** shared Exadata infra managed by Oracle; pay per ECPU and storage; fastest to start.
  - **Dedicated (ADB-D):** your own Exadata infrastructure (in OCI or Cloud@Customer); you control maintenance windows, isolation.
- Compute: **ECPU** billing; **auto-scaling** up to 3× base ECPU; storage auto-scaling.
- **Network access:** public endpoint with **ACLs** (IP/VCN allowlist), or **private endpoint** in your VCN subnet with NSG (production choice).
- **Connections:** **mTLS with wallet** (default) or **TLS** (walletless, needs ACL/private endpoint). Connection strings with service levels: `_high`, `_medium`, `_low` (ADW), `_tp`, `_tpurgent` (ATP).
- **Backups:** automatic, retention 1–60 days, point-in-time restore; long-term backups (up to years) for compliance.
- **Autonomous Data Guard:** standby in same region (different AD) or **cross-region** (Mumbai → Hyderabad); automatic failover option for local standby; switchover from console.
- **Refreshable clones** (read-only, refreshed from source), **full/metadata clones** for UAT.
- **Patching:** automatic in maintenance window (zero-downtime for most with ATP).
- Tools: Database Actions (SQL Developer Web), APEX, ORDS (REST), Data Studio.

### 14.4 Exadata Database Service
- **Dedicated Infrastructure:** Oracle-managed Exadata racks in OCI; you create **VM clusters** and DBs; very high IOPS, RAC, Smart Scan.
- **Exascale:** newer elastic Exadata architecture with smaller entry point (pay for what you use).
- **Cloud@Customer (ExaCC):** Exadata in the customer's data centre, managed from OCI control plane: **data residency / latency** reasons (BFSI, government).
- Infra-side responsibilities: VM cluster networking (client and backup subnets), NSGs, scaling OCPUs, patching (infra by Oracle, VM/GI/DB by you), backups (to Object Storage or ZDLRA), Data Guard.

### 14.5 Data Guard essentials (asked often)
| Mode | Behaviour | Data loss |
|---|---|---|
| **Maximum Protection** | Sync; primary stops if standby unreachable | Zero |
| **Maximum Availability** | Sync; falls back to async if standby down | Zero (normally) |
| **Maximum Performance** (default, cross-region) | Async | Seconds possible |

- **Switchover:** planned role reversal, no data loss (DR drills, maintenance).
- **Failover:** unplanned; standby becomes primary; old primary reinstated later (Flashback Database helps).
- **Active Data Guard:** standby open read-only for reporting/backups offload (licence).
- **Fast-Start Failover (FSFO):** observer triggers automatic failover.
- Network: primary ↔ standby over DRG/RPC (cross-region), port 1521 allowed in NSGs both ways.

### 14.6 MySQL HeatWave & PostgreSQL (non-Oracle workloads)
- **MySQL HeatWave:** managed MySQL DB system, standalone or HA (3 instances across ADs/FDs), automatic backups + PITR, read replicas, **HeatWave cluster** for in-memory analytics/ML; cross-region replication via inbound replication channels.
- **OCI Database with PostgreSQL:** managed PostgreSQL with optimized storage, HA with read replicas, backups.

### 14.7 Database migration tools
| Tool | Use |
|---|---|
| **Data Pump (expdp/impdp)** | Logical, cross-version/platform, needs downtime proportional to size |
| **RMAN** backup/restore / duplicate | Physical; same platform; can stage via Object Storage |
| **Data Guard** | Physical near-zero downtime: build standby in OCI, switchover |
| **GoldenGate (OCI GoldenGate)** | Logical replication, near-zero downtime, cross-version/cross-platform, also heterogeneous |
| **Zero Downtime Migration (ZDM)** | Automates the above (physical online via Data Guard, logical via Data Pump + GoldenGate) |
| **OCI Database Migration (DMS)** | Managed service for migrations to ADB/Base DB (online/offline) |
| **MySQL Shell dump/load** | MySQL to HeatWave |

### 14.8 Production best practices
- Private subnets / private endpoints only; DB NSG allows 1521 from app NSG only.
- CMK for TDE where required; Data Safe for audits and masking for UAT refreshes.
- Automatic backups + long-term backups for compliance; test restore quarterly.
- Data Guard (or Autonomous Data Guard) cross-region for critical DBs; switchover drills.
- Monitoring: DB Management / Ops Insights, alarms on CPU, storage, sessions, Data Guard lag.
- Separate DB compartment; DBA group with `manage database-family`; app team `read`.

### 14.9 Interview Q&A
- **ADB Serverless vs Dedicated?** Shared Exadata, fast, simple vs own Exadata, control over isolation and maintenance.
- **How do you connect an app on a private subnet to ADB securely?** ADB private endpoint in DB subnet + NSG allowing 1522 (ADB) from app NSG; TLS/mTLS; credentials in Vault.
  *(Note: ADB listens on **1522** for TLS/mTLS; Base DB uses **1521** by default.)*
- **Switchover vs failover?** Planned no-loss role swap vs emergency promotion of standby.
- **How to migrate a 2 TB Oracle DB with minimal downtime?** ZDM physical online (Data Guard): build standby in OCI, sync, switchover in minutes; fallback via reverse Data Guard.
- **Your honest positioning:** "I own the infra side: provisioning, network, security, backups, DR. Schema design and SQL tuning are DBA work, and I partner closely with DBAs."

---

## 15. High Availability, Backup & Disaster Recovery

### 15.1 Core concepts
| Term | Meaning |
|---|---|
| **HA** | Survive component failure within a region (host, FD, AD) with little or no downtime |
| **DR** | Recover from regional disaster in another region |
| **RTO** (Recovery Time Objective) | Max acceptable downtime |
| **RPO** (Recovery Point Objective) | Max acceptable data loss (time) |
| **BCP** | Business continuity plan: people, process, comms, plus DR tech |
| **Backup** | Point-in-time copy for restore/corruption/ransomware (not the same as DR replication; replication copies mistakes too) |

### 15.2 HA building blocks in OCI
| Layer | HA method |
|---|---|
| Edge | DNS steering, WAF, LB (managed HA) |
| App | Instance pools across FDs/ADs + autoscaling; OKE node pools across FDs/ADs; stateless design |
| Storage | Block volumes replicated within AD; FSS and Object Storage are redundant by design |
| DB | RAC (node failure), Data Guard (DB/site), ADB (built-in HA), MySQL HA |
| Network | Redundant FastConnect/VPN tunnels, DRG is HA, NAT/IGW are HA |
| Ops | Monitoring + alarms + runbooks + on-call |

### 15.3 DR patterns
| Pattern | What runs in DR | RTO / RPO | Cost |
|---|---|---|---|
| **Backup & restore** | Nothing; backups copied cross-region | Hours / hours | Lowest |
| **Pilot light** | DB replicated (Data Guard), infra as code ready, compute off | ~1 hr / minutes | Low |
| **Warm standby** | Scaled-down full stack running | Minutes / seconds–minutes | Medium |
| **Active-active (multi-site)** | Both regions serve traffic | Near zero | Highest (complex data consistency) |

**Interview line:** *"Pattern choice is a business decision based on RTO/RPO and budget. For BFSI critical apps we typically use warm standby with Data Guard; for internal tools, backup & restore."*

### 15.4 OCI DR toolkit (Mumbai → Hyderabad)
| Data/Resource | DR mechanism |
|---|---|
| Boot/block volumes | Cross-region backup copy (scheduled), or **volume group replication** (async, low RPO) |
| Object Storage | Bucket **replication policy** |
| FSS | **File system replication** to DR region |
| Oracle DB | **Data Guard / Active Data Guard**, Autonomous Data Guard cross-region |
| MySQL | Cross-region inbound replication / backup copy |
| OKE | Second cluster in DR (Terraform), images in OCIR replicated or pushed to both regions, manifests in Git (GitOps) |
| Config | Terraform code + state backed up; Vault keys replicated (virtual private vault cross-region replication) or separate keys in DR |
| Network | Pre-built DR VCN, DRG, VPN/FastConnect to DR region, firewall rules mirrored |
| DNS | Steering policy failover / manual record change with low TTL |

### 15.5 Full Stack Disaster Recovery (FSDR)
- OCI service that orchestrates DR for the **entire stack** (compute, volumes, DBs, ADB, LBs, OKE, FSS, custom scripts).
- **DR Protection Group (DRPG):** set of resources in a region; paired: primary DRPG (Mumbai) ↔ standby DRPG (Hyderabad).
- **DR plans:** auto-generated: **switchover** (planned), **failover** (unplanned), **start drill / stop drill** (test without impacting prod).
- **Plan groups & steps:** built-in steps (e.g. switchover DB, launch compute, attach volumes) + **user-defined steps** (run scripts on instances, Functions).
- **Prechecks** validate the plan before execution; execution logs give evidence for auditors (RBI DR evidence).
- Supports both "moving instances" (recreated in DR from replicated volumes) and "non-moving instances" (already running in DR).

### 15.6 DR drill runbook (say this)
1. CAB approval, communication to business, freeze changes.
2. Pre-checks: replication lag, DR capacity (capacity reservations), credentials, DNS TTL lowered.
3. Stop app in primary (or start drill in isolated mode).
4. DB switchover (Data Guard) → verify standby is primary.
5. Bring up app tier in DR (instance pool scale-up / FSDR plan / OKE deploy).
6. Switch DNS / LB / connection strings.
7. Business validation (smoke tests, UAT sign-off).
8. Record actual RTO/RPO achieved.
9. Switch back (reverse switchover), validate primary.
10. Report with evidence, gaps, and action items.

### 15.7 Backup strategy (3-2-1 and immutability)
- **3 copies, 2 media/types, 1 offsite** → in OCI: production + in-region backup + cross-region copy.
- **Immutable backups** against ransomware: Object Storage retention rules (locked), separate backup compartment with restricted IAM, possibly separate tenancy.
- Backup policies on all volumes; DB automatic backups + long-term backups; **test restores** regularly (a backup never restored is not a backup).

### 15.8 Interview Q&A
- **Difference between HA and DR?** HA = within region, automatic, small failures; DR = cross-region, larger disasters, planned procedure.
- **How did you do DR drills?** (runbook above + your Mumbai/Hyderabad examples)
- **RTO 15 minutes, RPO near zero for core banking app. Design?** Warm standby in Hyderabad, Data Guard (Max Availability locally / async cross-region with low lag), app tier running scaled-down, FSDR plan, DNS failover, capacity reservations, quarterly drills.
- **Is replication enough as backup?** No. Replication copies corruption/deletion; you still need point-in-time, immutable backups.

---
## 16. Monitoring, Logging & Performance Optimization

### 16.1 Observability services map
| Service | Purpose |
|---|---|
| **Monitoring** | Metrics (time series) from OCI services + custom metrics; **alarms** |
| **Notifications** | Pub/sub topics → email, SMS, Slack, PagerDuty, HTTPS webhook, Functions |
| **Logging** | Service logs, custom logs (agent), audit logs; log groups; search |
| **Events** | React to resource state changes (instance terminated, bucket created) → Notifications/Functions/Streaming |
| **Connector Hub** | Move logs/metrics/stream data → Object Storage, Streaming, Functions, Logging Analytics, Monitoring, Notifications (SIEM integration) |
| **Logging Analytics** | Parse, search, visualize, ML clustering of logs from OCI and on-prem |
| **APM** | Application traces, synthetic monitors, real user monitoring |
| **Ops Insights** | Capacity planning and SQL insights for DBs and hosts |
| **Database Management / Stack Monitoring** | DB fleet performance; monitoring of WebLogic, EBS, etc. |
| **Health Checks** | HTTP/ping monitors from vantage points (used by DNS steering) |

### 16.2 Monitoring deep dive
- **Metric namespaces:** `oci_computeagent` (CPU, memory, disk, network for instances, via Oracle Cloud Agent), `oci_lbaas`, `oci_nlb`, `oci_blockstore`, `oci_objectstorage`, `oci_vcn`, `oci_autonomous_database`, `oci_oke`, `oci_vpn`, `oci_fastconnect`, etc.
- **Resolution & retention:** metrics at 1-minute granularity typically; stored **90 days**.
- **Dimensions:** `resourceId`, `resourceDisplayName`, `availabilityDomain`, `faultDomain`…
- **MQL (Monitoring Query Language):**
  ```
  CpuUtilization[5m]{resourceDisplayName = "app-01"}.mean() > 80
  MemoryUtilization[1m].max() > 90
  UnHealthyBackendServers[1m]{backendSetName = "app-bs"}.max() > 0
  HttpResponses5xx[5m].sum() > 50
  DiskBytesRead[5m].rate()
  CpuUtilization[1m].groupBy(faultDomain).mean()
  ```
  Interval `[1m]`, dimension filter `{}`, statistic `.mean() .max() .min() .sum() .count() .rate() .percentile(0.95)`, predicates `> < in absent()`.
- **Alarms:** query + trigger delay ("pending duration", e.g. 5 min to avoid flapping) + severity (critical/error/warning/info) + destination topic + repeat notification + body template; **absence alarms** (`.absent()`) detect agents/hosts that stop reporting.
- **Custom metrics:** push via SDK/CLI `oci monitoring metric-data post` (e.g. app queue length, Kafka lag, business KPIs).

**Production alarm baseline (say this list)**
| Resource | Alarm |
|---|---|
| Compute | CPU > 85% 10 min, memory > 90%, disk (custom/agent) > 80%, metric absence (VM down) |
| LB | Unhealthy backends > 0, 5xx spike, backend timeouts, bandwidth near max |
| VPN/FastConnect | Tunnel/BGP state down |
| DB/ADB | CPU, storage used > 80%, failed logins, Data Guard lag |
| OKE | Node not ready, pod restarts (via Prometheus), API server health |
| Object Storage | Unexpected large egress (cost/security) |
| Security | Cloud Guard critical problems, IAM policy changes (Events) |
| Cost | Budget forecast > 90% |

### 16.3 Logging deep dive
- **Log types:**
  - **Audit logs:** automatic, every API call.
  - **Service logs:** enable per resource: VCN flow logs, LB access/error, Object Storage read/write, Functions invoke, API Gateway, WAF, Network Firewall, OKE (control plane/API audit).
  - **Custom logs:** from instances via the **unified monitoring agent** (Oracle Cloud Agent "Custom Logs Monitoring"): `/var/log/messages`, app logs, Windows event logs; configured with an **agent configuration** + dynamic group.
- **Log groups** organise logs; IAM on log groups.
- Retention configurable per log; for long-term/regulatory retention archive via **Connector Hub → Object Storage** (with retention rule) or to SIEM (Splunk/QRadar/Sentinel via Streaming).
- **Log search:** query language, e.g. `search "compartmentOcid/loggroup" | where data.action = 'REJECT' | sort by datetime desc`.

### 16.4 Events
- Rules match event types (`com.oraclecloud.computeapi.terminateinstance`, `com.oraclecloud.identitycontrolplane.updatepolicy`, `com.oraclecloud.objectstorage.createobject`) with filters.
- Actions: Notifications, Functions, Streaming.
- CIS requires event rules + notifications for IAM, network, security list, route table, VCN, policy changes.

### 16.5 Prometheus/Grafana for OKE (your real work)
- **kube-prometheus-stack** via Helm: Prometheus (scrape metrics), Alertmanager (routing), Grafana (dashboards), node-exporter, kube-state-metrics.
- In a restricted (no-internet) cluster: mirrored images to **OCIR**, overrode Helm `image.registry` values, used persistent volumes (block volume CSI) for Prometheus data.
- **Headlamp** for a Kubernetes UI with RBAC.
- Complement with OCI Monitoring for infra-level metrics.

### 16.6 Performance optimization approach
1. **Baseline:** collect 2–4 weeks of metrics (CPU, memory, I/O, network, latency).
2. **Find the bottleneck:** CPU-bound? memory? disk IOPS/throughput? network? DB?
3. **Tune:**
   - Compute: right shape/OCPU; move to newer gen (E5); scale out with pools.
   - Storage: raise VPU / size; auto-tune; separate data/log volumes; FSS high-performance mount targets.
   - Network: bandwidth scales with OCPU; LB shape max; keep chatty tiers in same AD/FD.
   - DB: Ops Insights/AWR with DBA; ADB auto-scaling.
   - App: caching (OCI Cache with Redis), connection pooling, CDN for static assets.
4. **Validate** with load test, then set alarms on new thresholds.

### 16.7 Interview Q&A
- **How do you get memory metrics for a VM?** Oracle Cloud Agent compute instance monitoring plugin → `oci_computeagent` MemoryUtilization.
- **How do you send logs to a SIEM?** Connector Hub: Logging → Streaming (Kafka-compatible) → SIEM consumer; or → Object Storage → SIEM pull.
- **How do you detect a VM that silently died?** Alarm with `absent()` on its heartbeat metric.
- **How do you avoid alert fatigue?** Pending duration, sensible thresholds, severity routing (critical → PagerDuty, warning → email), dedupe, monthly alarm review.

---

## 17. Cost Management & Optimization

### 17.1 OCI pricing basics
- **Pay As You Go** or **Annual Universal Credits** (commit, discount). **BYOL** for Oracle DB/middleware reduces cost.
- Same price across all OCI commercial regions (helpful for DR planning).
- **No or low charge:** first 10 TB/month outbound data, NLB, VCN, DRG, security lists/NSGs, Cloud Guard, Audit, Bastion, Monitoring and Logging within free allowances.
- Charges to watch: compute OCPU/memory hours, block storage GB + VPU, Object Storage GB/requests, outbound data beyond free tier, LB hours + bandwidth, FastConnect port hours, ADB ECPU, Network Firewall hours, Logging storage beyond free.
- **Stopped VMs:** standard shapes stop billing for OCPU/memory (boot volume still billed); Dense IO/GPU/BM shapes may continue billing when stopped.

### 17.2 Visibility tools
| Tool | Use |
|---|---|
| **Cost Analysis** | Charts by service, compartment, tag, region; forecast |
| **Cost & Usage Reports (CSV)** + **FOCUS reports** | Detailed line items in an Oracle-owned bucket; pull via cross-tenancy policy. *You automated copying these with OCI Functions to your bucket and to Azure for FinOps* |
| **Budgets** | Per compartment/tag, alert on actual/forecast % |
| **Cloud Advisor** | Recommendations: idle/underutilized compute, unattached volumes, Object Storage lifecycle, ADB right-sizing, LB shape |
| **Usage dashboards / showback** | Tags → cost per application/BU |
| **Quotas** | Prevent overspend upfront |

### 17.3 Optimization levers (production list)
| Area | Action | Typical win |
|---|---|---|
| Compute rightsizing | Flex shapes sized from metrics; downsize idle | 20–40% on oversized fleets |
| Scheduling | Stop non-prod nights/weekends (Functions, Resource Scheduler, scripts) | Non-prod runs ~60 of 168 hrs/week |
| Newer shapes / Arm | E5 or Ampere A1 for compatible workloads | Better price/performance |
| Burstable / preemptible | Low-baseline VMs; batch/CI | Large discounts |
| Autoscaling | Instance pools, OKE cluster autoscaler / **Karpenter** (your floor/burst design) | Pay for peaks only when needed |
| Block storage | Delete unattached volumes/old boot volumes; right VPU; backup retention | Removes waste |
| Object storage | Lifecycle to IA/Archive; delete old versions; auto-tiering | Large on log/backup buckets |
| Network | Service Gateway for Oracle services; keep traffic in-region; FastConnect for heavy egress; right LB max bandwidth | Avoid egress charges |
| Database | BYOL, ADB auto-scaling only where needed, stop non-prod ADB, right-size ECPUs | |
| Logging | Retention tuned; archive old logs to Object Storage | |
| Commercial | Universal Credits commitment; Oracle Support Rewards (BYOL customers) | |
| Governance | Tag defaults (CostCenter, App, Env), budgets per compartment, quotas on sandbox, monthly review | Prevents recurrence |

### 17.4 FinOps operating model (consultant language)
- **Inform:** tagging, showback dashboards, cost reports to owners.
- **Optimize:** rightsizing, schedules, commitments.
- **Operate:** budgets, quotas, monthly cost review with app owners, KPIs (cost per transaction/app).

### 17.5 Interview Q&A
- **Cost jumped 30% this month, what do you do?** Cost Analysis by service/compartment/tag → isolate the spike (new resources? egress? backups?) → Audit logs for who created it → fix (rightsize, delete, lifecycle) → budget alert + quota to prevent repeat → report.
- **How do you allocate cost per application?** Mandatory defined cost-tracking tags via tag defaults, inventory report of untagged resources, compartment-per-app where possible.
- **Your example:** cost/FOCUS report automation via Functions + monthly review → identified idle/unattached resources.

---

## 18. Terraform & Infrastructure as Code (IaC)

### 18.1 Theory
- **IaC:** infrastructure defined in version-controlled code → repeatable, reviewable, auditable, fast DR rebuilds, no snowflake environments.
- **Terraform:** declarative (you describe desired state), provider-based (`oracle/oci`), keeps a **state file** mapping code ↔ real resources, builds a **dependency graph** and creates in parallel.
- **Workflow:** `init` (download providers/modules, configure backend) → `fmt`/`validate` → `plan` (diff desired vs actual) → `apply` → `destroy`.

### 18.2 Core building blocks
| Concept | Example / note |
|---|---|
| Provider | `provider "oci" { region = var.region }`, with auth: API key, `auth = "InstancePrincipal"`, `"ResourcePrincipal"`, `"SecurityToken"` |
| Resource | `resource "oci_core_vcn" "main" {}` |
| Data source | `data "oci_identity_availability_domains" "ads" {}`: read existing things |
| Variable / tfvars | Inputs per environment (`dev.tfvars`, `prod.tfvars`) with types and `validation` blocks |
| Output | Expose IDs/IPs to other modules/pipelines |
| Locals | Computed values, naming conventions, common tags |
| Module | Reusable package (network, compute, oke, iam); versioned in Git/registry |
| `count` vs `for_each` | Prefer `for_each` (map/set keys) so removing one item doesn't shift others |
| `depends_on` | Explicit dependency when implicit references aren't enough |
| `lifecycle` | `prevent_destroy`, `create_before_destroy`, `ignore_changes` (e.g. tags set by other tools, instance image after patch) |
| Provisioners | Avoid (`remote-exec`); use cloud-init/Ansible instead |
| `moved` / `import` blocks | Refactor without destroy; bring existing resources under management |

### 18.3 State management (deep: always asked)
- State contains resource IDs and attributes, **including secrets** → store securely, never in Git.
- **Remote backend** for teams:
  - OCI Object Storage with the **native `oci` backend** (supports locking in recent Terraform versions), or the **S3-compatible backend** pointing to Object Storage (customer secret keys), or Resource Manager-managed state, or Terraform Cloud.
  - Enable bucket **versioning** to recover a corrupted state.
- **Locking** prevents two applies at once. `terraform force-unlock <id>` only after confirming no run is active.
- **State per environment/component** (separate files for network, security, apps, prod vs non-prod) → smaller blast radius, faster plans.
- Commands: `terraform state list`, `state show`, `state mv`, `state rm`, `terraform import` / import blocks, `terraform refresh` (now `plan -refresh-only`).

### 18.4 Drift
- Drift = real infra differs from code (manual console change).
- Detect: `terraform plan` (or `plan -refresh-only`), **Resource Manager drift detection**, scheduled pipeline plan.
- Resolve: either update code to match (codify) or re-apply to revert. Prevent: restrict console write access in prod; changes only via pipeline.

### 18.5 Example production structure
```
oci-infra/
├── modules/
│   ├── network/   (vcn, subnets, gateways, route tables, nsgs)
│   ├── compute/   (instances / pools)
│   ├── oke/
│   └── iam/
├── envs/
│   ├── prod/  (main.tf, backend.tf, prod.tfvars)
│   └── uat/
└── .github/workflows/ (or OCI DevOps build specs)
```
```hcl
# envs/prod/main.tf
module "network" {
  source         = "git::https://git.example.com/oci-modules.git//network?ref=v1.4.0"
  compartment_id = var.network_compartment_id
  vcn_cidrs      = ["10.10.0.0/16"]
  subnets = {
    lb  = { cidr = "10.10.0.0/24", public = true  }
    app = { cidr = "10.10.4.0/22", public = false }
    db  = { cidr = "10.10.8.0/24", public = false }
  }
  defined_tags = local.common_tags
}

locals {
  common_tags = { "Ops.Environment" = "Prod", "Finance.CostCenter" = "CC100" }
}
```
```hcl
# backend.tf (native OCI backend)
terraform {
  backend "oci" {
    bucket    = "tf-state"
    namespace = "mytenancyns"
    key       = "prod/network.tfstate"
    region    = "ap-mumbai-1"
  }
  required_providers { oci = { source = "oracle/oci", version = "~> 6.0" } }
}
```

### 18.6 OCI Resource Manager (ORM)
- Oracle-managed Terraform service (no Terraform installation, state stored & locked by OCI).
- **Stack** = Terraform config + variables. Sources: upload zip/folder, **Git (config source provider: GitHub/GitLab/DevOps repo)**, Oracle/private **templates**, Object Storage, or **"Create stack from existing compartment"** (reverse-generates Terraform from existing resources: great for brownfield).
- **Jobs:** Plan, Apply, Destroy, Import state; logs and outputs kept for audit.
- **Drift detection** report per stack.
- **Private endpoints** for running against private resources (e.g. remote-exec, OKE kubeconfig).
- **Schema document** (`schema.yaml`) creates a friendly console form for variables (useful for self-service catalogue / Marketplace).
- IAM controls who can plan vs apply (`manage orm-jobs`, `use orm-stacks`).

### 18.7 Production best practices
- Everything in Git with **PR reviews**; pipeline does plan on PR and apply on merge with approval for prod.
- Pin provider and module versions; semantic versioning for modules.
- Remote state with locking + versioning; state split by layer/environment.
- No secrets in code/tfvars; use Vault secrets/data sources or pipeline secrets; mark outputs `sensitive = true`.
- Static analysis: `terraform fmt`, `validate`, **tflint**, **checkov/tfsec** (security, e.g. block public buckets).
- `prevent_destroy` on critical resources (DB, VCN, Vault keys).
- Use instance/resource principal for pipeline auth instead of personal API keys.
- Tag every resource via locals; naming conventions in modules.

### 18.8 Common issues
| Issue | Fix |
|---|---|
| `409 Conflict` / resource in use | Dependency ordering; wait for state; delete in right order |
| `404 NotAuthorizedOrNotFound` | IAM policy missing or wrong compartment/region |
| `429 TooManyRequests` | Reduce parallelism (`-parallelism=5`), retries |
| Plan shows replace on harmless change | Check `ForceNew` attributes (e.g. subnet CIDR); use `ignore_changes` if appropriate |
| State locked | Confirm no running job; `force-unlock` |
| Existing resources not in code | `import` blocks / ORM "from compartment" |

### 18.9 Interview Q&A
- **What's in Terraform state and why protect it?** Mapping and attributes including secrets; remote backend, encryption, restricted IAM, versioning.
- **count vs for_each?** for_each keys are stable; count indexes shift when items are removed → unintended destroys.
- **How to bring console-created resources into Terraform?** Write the resource block + `import` block (or `terraform import`), plan until no changes. ORM can generate code from a compartment.
- **Terraform vs Resource Manager?** ORM is managed Terraform: state/locking/jobs/drift handled by OCI, IAM-controlled, console UI. Same Terraform language.
- **How do you handle multiple environments?** Separate state per env, shared modules, env-specific tfvars, pipeline with approvals.

---

## 19. Ansible (Configuration Management)

### 19.1 Theory
- Agentless automation over **SSH** (Linux) / **WinRM** or SSH (Windows). Needs Python on targets (Linux).
- **Declarative tasks in YAML**, executed top-down; modules are **idempotent** (running again changes nothing if already in desired state).
- **Terraform vs Ansible:**

| | Terraform | Ansible |
|---|---|---|
| Main job | Provision infrastructure | Configure OS/apps, deploy, patch |
| State | State file | Stateless (checks live system) |
| Style | Declarative | Procedural-declarative tasks |
| Typical flow | Creates VMs, VCN, LB | Installs packages, hardens, deploys app |

Use together: Terraform outputs IPs/tags → Ansible dynamic inventory → playbooks.

### 19.2 Components
| Component | Detail |
|---|---|
| Control node | Where Ansible runs (jump host in VCN, CI runner) |
| Inventory | Static INI/YAML or **dynamic** (OCI plugin) with groups and host vars |
| Playbook | List of plays (hosts + tasks) |
| Task / module | `dnf`, `apt`, `copy`, `template` (Jinja2), `lineinfile`, `service`/`systemd`, `user`, `file`, `mount`, `firewalld`, `uri`, `win_service`, `win_updates` |
| Handler | Triggered by `notify` when a task changes (restart service once) |
| Role | `roles/<name>/{tasks,handlers,templates,files,vars,defaults,meta}`: reusable |
| Variables & precedence | defaults < inventory vars < play vars < extra vars (`-e`) (simplified) |
| Facts | `ansible_facts` (OS, IPs, memory) gathered at start |
| Vault | Encrypt secrets: `ansible-vault create/encrypt/edit` |
| Collections | Packaged content: `oracle.oci`, `community.general`, `ansible.windows` |
| `ansible.cfg` | Defaults: inventory path, remote_user, become, forks, ssh args |

### 19.3 OCI integration
```bash
pip install oci ; ansible-galaxy collection install oracle.oci
```
**Dynamic inventory (`inventory.oci.yml`)**
```yaml
plugin: oracle.oci.oci
regions:
  - ap-mumbai-1
compartments:
  - compartment_ocid: ocid1.compartment.oc1..prod
    fetch_hosts_from_subcompartments: true
hostname_format_preferences:
  - "private_ip"
keyed_groups:
  - key: defined_tags.Ops.Role
    prefix: role
filters:
  lifecycle_state: RUNNING
```
`ansible-inventory -i inventory.oci.yml --graph` → groups like `role_app`, `role_web`.

**Reaching private VMs** (`ansible.cfg`)
```ini
[defaults]
inventory = inventory.oci.yml
remote_user = opc
forks = 20
host_key_checking = False   # only in controlled environments
[ssh_connection]
ssh_args = -o ProxyJump=opc@jumphost.example.com
```

### 19.4 Production playbook: rolling patch behind LB
```yaml
- name: Rolling OS patch for app servers
  hosts: role_app
  become: true
  serial: 1                      # one server at a time
  max_fail_percentage: 0
  vars:
    lb_id: "ocid1.loadbalancer.oc1..xxx"
    backend_set: "app-bs"
  pre_tasks:
    - name: Drain backend in OCI LB
      oracle.oci.oci_loadbalancer_backend:
        load_balancer_id: "{{ lb_id }}"
        backend_set_name: "{{ backend_set }}"
        backend_name: "{{ ansible_host }}:8080"
        drain: true
        weight: 1
        backup: false
        offline: false
      delegate_to: localhost
      become: false

  tasks:
    - name: Apply all updates
      ansible.builtin.dnf:
        name: "*"
        state: latest
      register: upd

    - name: Reboot if updates installed
      ansible.builtin.reboot:
        reboot_timeout: 600
      when: upd.changed

    - name: Wait for app health
      ansible.builtin.uri:
        url: "http://{{ ansible_host }}:8080/health"
        status_code: 200
      retries: 20
      delay: 15
      register: h
      until: h.status == 200

  post_tasks:
    - name: Undrain backend
      oracle.oci.oci_loadbalancer_backend:
        load_balancer_id: "{{ lb_id }}"
        backend_set_name: "{{ backend_set }}"
        backend_name: "{{ ansible_host }}:8080"
        drain: false
        weight: 1
        backup: false
        offline: false
      delegate_to: localhost
      become: false
```

**CIS-style hardening role snippet**
```yaml
# roles/harden/tasks/main.yml
- name: Disable root SSH login
  ansible.builtin.lineinfile:
    path: /etc/ssh/sshd_config
    regexp: '^#?PermitRootLogin'
    line: 'PermitRootLogin no'
    validate: '/usr/sbin/sshd -t -f %s'
  notify: restart sshd
- name: Set password max age
  ansible.builtin.lineinfile:
    path: /etc/login.defs
    regexp: '^PASS_MAX_DAYS'
    line: 'PASS_MAX_DAYS 90'
- name: Ensure auditd running
  ansible.builtin.service: { name: auditd, state: started, enabled: true }
```

### 19.5 Commands
```bash
ansible all -m ping
ansible role_app -m shell -a "uptime" -b
ansible-playbook site.yml --check --diff          # dry run with diff
ansible-playbook site.yml --limit app-01 --tags harden -v
ansible-playbook site.yml -e "env=uat" --ask-vault-pass
ansible-lint site.yml                              # quality checks
ansible-vault encrypt group_vars/prod/vault.yml
```

### 19.6 Best practices
- Roles + Git + code review; `ansible-lint` in CI.
- Use modules not `shell`; make tasks idempotent; `--check --diff` before prod.
- Secrets in Ansible Vault or fetched from OCI Vault at runtime.
- `serial` + LB drain for zero-downtime changes; `max_fail_percentage`.
- Dynamic inventory with tags instead of static IP lists.
- Run from a control node inside the VCN (or Bastion/ProxyJump); least-privilege sudo for the automation user.
- Enterprise: **AWX / Ansible Automation Platform** for RBAC, scheduling, audit logs.

### 19.7 Interview Q&A
- **What is idempotency?** Same playbook run multiple times gives the same end state; only changes when needed.
- **command vs shell?** `command` = no shell features (safer); `shell` = pipes/redirects; prefer modules.
- **How do you handle secrets?** Ansible Vault / OCI Vault lookup; never plain text in Git.
- **How do you manage hundreds of OCI VMs?** `oracle.oci.oci` dynamic inventory grouped by tags/compartments.
- **Handlers?** Run once at end of play when notified by changed tasks (e.g. restart nginx after config change).
- **Honest line if light:** "I use Ansible for patching and baseline configuration; Terraform is my primary IaC tool."

---

## 20. Scripting: Shell, Python, PowerShell

### 20.1 Bash essentials
- Shebang `#!/bin/bash`; safety: `set -euo pipefail`.
- Variables, `$1 $@ $#`, exit code `$?`, conditionals `[[ ]]`, loops, functions, `trap` for cleanup.
- Text tools: `grep -E`, `awk`, `sed -i`, `cut`, `sort | uniq -c`, `xargs`, `jq` (JSON).
- Scheduling: `crontab -e` → `30 21 * * 1-5 /opt/scripts/stop_uat.sh >> /var/log/stop_uat.log 2>&1`.

**Disk alert with mail/notification**
```bash
#!/bin/bash
set -euo pipefail
THRESHOLD=80
TOPIC_OCID="ocid1.onstopic.oc1..xxx"
ALERTS=$(df -hP -x tmpfs -x devtmpfs | awk -v t=$THRESHOLD 'NR>1 {gsub("%","",$5); if ($5+0 > t) print $6" "$5"%"}')
if [[ -n "$ALERTS" ]]; then
  oci ons message publish --topic-id "$TOPIC_OCID" \
    --title "Disk alert on $(hostname)" --body "$ALERTS" --auth instance_principal
fi
```

**Find unattached block volumes (cost clean-up report)**
```bash
#!/bin/bash
COMP=$1
AD=$(oci iam availability-domain list --query 'data[0].name' --raw-output)
ALL=$(oci bv volume list -c "$COMP" --lifecycle-state AVAILABLE --all --query 'data[].id' | jq -r '.[]')
ATTACHED=$(oci compute volume-attachment list -c "$COMP" --all --query 'data[?"lifecycle-state"==`ATTACHED`]."volume-id"' | jq -r '.[]')
for v in $ALL; do
  grep -q "$v" <<< "$ATTACHED" || echo "UNATTACHED: $v"
done
```

**Stop UAT instances by tag at night**
```bash
for id in $(oci compute instance list -c "$COMP" --lifecycle-state RUNNING --all \
  --query 'data[?"defined-tags".Ops.Environment==`UAT`].id' | jq -r '.[]'); do
  echo "Stopping $id"; oci compute instance action --instance-id "$id" --action SOFTSTOP
done
```

**OCI CLI tips:** `--all` (pagination), `--query` (JMESPath), `--output table`, `--raw-output`, profiles (`--profile PROD`), `--auth instance_principal`, `oci search resource structured-search --query-text "query instance resources where lifecycleState='RUNNING'"`.

### 20.2 Python with OCI SDK
**Tenancy-wide inventory via Resource Search (like your ALL_RESOURCE_APP_NAME script)**
```python
import csv, oci

signer = oci.auth.signers.InstancePrincipalsSecurityTokenSigner()   # or config = oci.config.from_file()
search = oci.resource_search.ResourceSearchClient(config={}, signer=signer)

query = oci.resource_search.models.StructuredSearchDetails(
    query="query all resources where lifecycleState != 'TERMINATED'",
    type="Structured", matching_context_type="NONE")

items = oci.pagination.list_call_get_all_results(search.search_resources, query).data

with open("inventory.csv", "w", newline="") as f:
    w = csv.writer(f)
    w.writerow(["type", "name", "compartment", "state", "app_tag", "created"])
    for r in items:
        app = (r.defined_tags or {}).get("Ops", {}).get("Application", "UNTAGGED")
        w.writerow([r.resource_type, r.display_name, r.compartment_id,
                    r.lifecycle_state, app, r.time_created])
print(f"{len(items)} resources written")
```

**API key age report (CIS: rotate ≤90 days)**
```python
import oci, datetime
config = oci.config.from_file()
iam = oci.identity.IdentityClient(config)
users = oci.pagination.list_call_get_all_results(iam.list_users, config["tenancy"]).data
now = datetime.datetime.now(datetime.timezone.utc)
for u in users:
    for k in iam.list_api_keys(u.id).data:
        age = (now - k.time_created).days
        if age > 90:
            print(f"{u.name}: key {k.fingerprint} is {age} days old")
```

**OCI Function (Python) skeleton: e.g. copy cost reports / auto-tag**
```python
import io, json, oci
from fdk import response

def handler(ctx, data: io.BytesIO = None):
    signer = oci.auth.signers.get_resource_principals_signer()
    os_client = oci.object_storage.ObjectStorageClient(config={}, signer=signer)
    # ... list source bucket, copy new objects to destination bucket ...
    return response.Response(ctx, response_data=json.dumps({"status": "ok"}),
                             headers={"Content-Type": "application/json"})
```
Deploy: `fn init --runtime python cost-copy` → `fn deploy --app cost-app` (image pushed to OCIR) → trigger with **Resource Scheduler / Events / Connector Hub / API Gateway**. Function identity = **resource principal** (dynamic group `resource.type = 'fnfunc'`).

**Python best practices:** pagination helpers, retry strategy (`retry_strategy=oci.retry.DEFAULT_RETRY_STRATEGY`), catch `oci.exceptions.ServiceError` (status, code), logging, config via env vars, no keys in code.

### 20.3 PowerShell (Windows servers)
```powershell
# Health snapshot
Get-CimInstance Win32_OperatingSystem | Select CSName, LastBootUpTime,
  @{n='FreeMemGB';e={[math]::Round($_.FreePhysicalMemory/1MB,1)}}
Get-PSDrive -PSProvider FileSystem | Select Name, @{n='FreeGB';e={[math]::Round($_.Free/1GB,1)}}

# Stopped automatic services
Get-Service | Where-Object { $_.StartType -eq 'Automatic' -and $_.Status -ne 'Running' }

# Extend C: after boot volume resize in OCI
$max = (Get-PartitionSupportedSize -DriveLetter C).SizeMax
Resize-Partition -DriveLetter C -Size $max

# Initialize a new block volume (after iSCSI attach via iscsicpl / agent)
Get-Disk | Where PartitionStyle -eq 'RAW' | Initialize-Disk -PartitionStyle GPT -PassThru |
  New-Partition -AssignDriveLetter -UseMaximumSize | Format-Volume -FileSystem NTFS -NewFileSystemLabel Data

# Recent system errors
Get-WinEvent -FilterHashtable @{LogName='System'; Level=2; StartTime=(Get-Date).AddDays(-1)}

# Firewall rule
New-NetFirewallRule -DisplayName "App 8080" -Direction Inbound -Protocol TCP -LocalPort 8080 -Action Allow
```
**OCI PowerShell modules:** `Install-Module OCI.PSModules` → cmdlets like `Get-OCIComputeInstancesList -CompartmentId $comp`.

### 20.4 Interview Q&A
- **How do you make scripts production-safe?** Error handling (`set -euo pipefail` / try-except), logging, idempotency, dry-run flag, least-privilege auth (instance principal), version control, peer review.
- **Shell vs Python?** Shell for quick OS/CLI glue; Python for logic, APIs, reports, error handling, reuse.
- **Real automation you built?** Inventory report (Resource Search + tags → CSV), cost/FOCUS report copy Functions, alerting scripts.

---

## 21. CI/CD & DevOps Practices

### 21.1 Theory
- **DevOps:** culture + practices uniting dev and ops: automation, shared ownership, fast feedback, measurement.
- **CI (Continuous Integration):** every commit triggers build + tests + scans → fast feedback.
- **CD:** *Continuous Delivery* = always deployable, prod deploy needs approval; *Continuous Deployment* = automatic to prod.
- **DORA metrics:** deployment frequency, lead time for changes, change failure rate, time to restore service.
- **GitOps:** Git is the source of truth; an agent (Argo CD/Flux) syncs cluster state to Git.

### 21.2 Tools landscape
| Stage | Tools |
|---|---|
| Source | Git: GitHub, GitLab, Bitbucket, OCI DevOps Code Repositories |
| CI/CD engines | Jenkins, GitHub Actions, GitLab CI, Azure DevOps, **OCI DevOps** |
| Build | Maven/Gradle/npm, Docker/Buildah |
| Quality/security | SonarQube, Trivy/Grype (images), Checkov/tfsec/tflint (IaC), OWASP dependency check, gitleaks (secrets) |
| Artifacts | **OCIR** (container images), **OCI Artifact Registry**, Nexus/Artifactory |
| Deploy | Helm, Kustomize, Argo CD, Ansible, Terraform |
| Observe | Prometheus/Grafana, OCI Monitoring/Logging, APM |

### 21.3 OCI DevOps service (deep)
- **Project** (needs a Notifications topic) contains:
  - **Code repositories** (or connections to GitHub/GitLab/Bitbucket).
  - **Build pipelines:** stages: *Managed Build* (runs `build_spec.yaml` on an OCI-managed runner), *Deliver Artifacts* (push to OCIR/Artifact Registry), *Trigger Deployment*, *Wait*.
  - **Deployment pipelines:** stages: deploy to **OKE** (manifest/Helm), **compute instance group** (rolling/blue-green/canary), **Functions**; *Approval*, *Wait*, *Shell*, *Traffic shift* (LB).
  - **Environments:** OKE cluster, instance group, Function.
  - **Artifacts:** references to images/manifests/generic files.
  - **Triggers:** on push/PR from repo.
- IAM: dynamic groups for `devopsbuildpipeline`, `devopsdeploypipeline`, `devopsrepository` resources + policies to use OCIR, OKE, Vault, Object Storage.

**`build_spec.yaml` example**
```yaml
version: 0.1
component: build
timeoutInSeconds: 1200
shell: bash
env:
  variables:
    IMAGE_REPO: "bom.ocir.io/mytenancyns/dedupe/api"
  exportedVariables:
    - IMAGE_TAG
steps:
  - type: Command
    name: "Unit tests"
    command: |
      mvn -q test
  - type: Command
    name: "Build image"
    command: |
      IMAGE_TAG=${OCI_BUILD_RUN_ID:0:8}
      docker build -t ${IMAGE_REPO}:${IMAGE_TAG} .
outputArtifacts:
  - name: api_image
    type: DOCKER_IMAGE
    location: ${IMAGE_REPO}:${IMAGE_TAG}
```

### 21.4 Reference pipelines
**A. Infrastructure (Terraform) pipeline**
```
PR opened ──► fmt check ► validate ► tflint ► checkov ► plan (post to PR)
                 │
            review + approve
                 │
merge to main ──► plan ► manual approval (prod) ► apply ► smoke checks ► notify
```
- Auth: pipeline runner with instance/resource principal or OIDC; no personal keys.
- State: remote, locked; separate per env.

**B. Application pipeline to OKE**
```
commit ► build + unit tests ► SAST/Sonar ► docker build ► Trivy scan ► push to OCIR (immutable tag)
      ► helm upgrade --install (UAT namespace) ► integration/smoke tests ► approval
      ► prod deploy (rolling / blue-green / canary) ► monitor ► auto/manual rollback
```

**GitHub Actions (Terraform plan + apply with approval)**
```yaml
name: oci-infra
on:
  pull_request:
  push:
    branches: [main]
jobs:
  plan:
    runs-on: ubuntu-latest
    env:
      TF_VAR_tenancy_ocid: ${{ secrets.OCI_TENANCY }}
      OCI_CLI_KEY_CONTENT: ${{ secrets.OCI_KEY }}
    steps:
      - uses: actions/checkout@v4
      - uses: hashicorp/setup-terraform@v3
      - run: terraform init -input=false
        working-directory: envs/prod
      - run: terraform fmt -check -recursive
      - run: terraform validate
        working-directory: envs/prod
      - run: terraform plan -input=false -out=tfplan
        working-directory: envs/prod
  apply:
    if: github.ref == 'refs/heads/main'
    needs: plan
    runs-on: ubuntu-latest
    environment: production        # requires manual approval in GitHub
    steps:
      - uses: actions/checkout@v4
      - uses: hashicorp/setup-terraform@v3
      - run: terraform init -input=false && terraform apply -auto-approve -input=false
        working-directory: envs/prod
```

**Jenkins declarative pipeline (short)**
```groovy
pipeline {
  agent any
  stages {
    stage('Checkout') { steps { checkout scm } }
    stage('Build')    { steps { sh 'mvn -B package' } }
    stage('Image')    { steps { sh 'docker build -t $REG/app:$BUILD_NUMBER . && docker push $REG/app:$BUILD_NUMBER' } }
    stage('Deploy UAT'){ steps { sh 'helm upgrade --install app ./chart -n uat --set image.tag=$BUILD_NUMBER' } }
    stage('Approve')  { steps { input 'Deploy to prod?' } }
    stage('Deploy Prod'){ steps { sh 'helm upgrade --install app ./chart -n prod --set image.tag=$BUILD_NUMBER' } }
  }
}
```

### 21.5 Deployment strategies
| Strategy | How | Rollback | Cost |
|---|---|---|---|
| **Rolling** | Replace instances/pods gradually | Roll forward/back gradually | No extra |
| **Blue-green** | New full env (green), switch LB/DNS traffic | Instant: switch back to blue | 2× during switch |
| **Canary** | Small % traffic to new version, increase if healthy | Shift traffic back | Small extra |
| **Recreate** | Stop old, start new | Redeploy old | Downtime |

### 21.6 Pipeline security (DevSecOps)
- Branch protection, mandatory reviews, signed commits (optional).
- Secrets in **OCI Vault** / CI secret store, never in repo; secret scanning (gitleaks).
- Least-privilege identity for runners (dynamic group + scoped policy).
- Image scanning (Trivy / OCI VSS for OCIR), image signing (OCIR supports signing with Vault keys), only signed images deployed.
- IaC scanning (Checkov) to block public buckets / open security lists before they exist.
- Audit trail: pipeline logs + OCI Audit.

### 21.7 Interview Q&A
- **Explain your CI/CD experience.** (Be honest.) "For infrastructure I follow a Git + review + plan/apply flow. For OKE apps, images go to OCIR and deploy via Helm/manifests; I've built pipelines in [GitHub Actions / Jenkins / OCI DevOps] / I work with dev teams who own the pipelines and I provide the platform: OKE, OCIR, IAM, networking."
- **How do you roll back a bad release on OKE?** `helm rollback <release> <rev>` or `kubectl rollout undo deployment/<name>`; immutable image tags make it safe.
- **Apply failed halfway, what happens?** Created resources are in state; fix error and re-run; check stale lock.
- **Continuous delivery vs deployment?** Manual approval to prod vs fully automatic.

---

## 22. Modernization: OKE (Oracle Kubernetes Engine), Functions & cloud-native

### 22.1 OKE theory
- Managed Kubernetes: Oracle runs the **control plane** (API server, etcd, scheduler) with HA; you manage worker nodes (or use virtual nodes).
- **Cluster types:** **Basic** (free control plane, core features) vs **Enhanced** (paid per cluster-hour; SLA, virtual nodes, add-on management, workload identity, larger scale).
- **Node options:**
  - **Managed node pools:** OCI compute instances managed by OKE (choose shape, image, size, placement across ADs/FDs).
  - **Virtual nodes:** serverless, pay per pod, no node management (Enhanced).
  - **Self-managed nodes:** your own instances joined to the cluster (custom needs).
- **Networking (CNI):**
  - **VCN-native pod networking:** pods get VCN IPs; NSGs can apply to pods; needs large pod subnet. Recommended for enterprise.
  - **Flannel overlay:** pods use overlay CIDR; fewer VCN IPs consumed.
- **API endpoint:** public or **private** (production: private, reach via Bastion/jump host/VPN).
- **Typical subnets:** K8s API endpoint subnet, worker node subnet, pod subnet (VCN-native), LB subnet (public or private).
- **Integrations:** OCI LB/NLB via `Service type: LoadBalancer` (annotations for shape, private, NSGs), **Block Volume CSI** (ReadWriteOnce PVs), **FSS CSI** (ReadWriteMany), **OCIR** images, **Vault secrets** via Secrets Store CSI, **Workload Identity** (pods call OCI APIs with their own identity, Enhanced), **Cluster Autoscaler** add-on, **OCI Native Ingress Controller**, Istio/Service Mesh.

### 22.2 Your OKE work (bring it up)
| Item | Talking point |
|---|---|
| BFL-UAT-3IN1-OKE | Built a new cluster for the 3in1 app; installed **Karpenter Provider for OCI (KPO)** for floor/burst autoscaling: steady node pool + burst capacity provisioned when pods are pending, released when idle |
| Dedupe prod / DR OKE | Prod cluster in Mumbai, DR cluster in Hyderabad; **Envoy Gateway** (Gateway API) for ingress; prod and IUAT domains |
| Kafka for Dedupe | **OCI Streaming with Apache Kafka** cluster for Dedupe prod with DR in Hyderabad |
| Monitoring | kube-prometheus-stack + Headlamp, images mirrored offline to OCIR |
| Access | Keyless OKE access for UAT jump servers (e.g. instance principal-based kubeconfig: `oci ce cluster create-kubeconfig ... --auth instance_principal`) |

### 22.3 Hands-on
```bash
oci ce cluster create-kubeconfig --cluster-id $CLUSTER --file ~/.kube/config \
  --region ap-mumbai-1 --token-version 2.0.0 --kube-endpoint PRIVATE_ENDPOINT
kubectl get nodes -o wide
kubectl get pods -A | grep -v Running
kubectl describe pod <pod> -n <ns>          # Events: ImagePullBackOff, OOMKilled, FailedScheduling
kubectl logs <pod> -n <ns> --previous
kubectl top pods -n <ns>
kubectl rollout status deploy/api -n prod ; kubectl rollout undo deploy/api -n prod
helm upgrade --install api ./chart -n prod -f values-prod.yaml
```
**Service with private OCI LB**
```yaml
apiVersion: v1
kind: Service
metadata:
  name: api
  annotations:
    service.beta.kubernetes.io/oci-load-balancer-internal: "true"
    service.beta.kubernetes.io/oci-load-balancer-shape: "flexible"
    service.beta.kubernetes.io/oci-load-balancer-shape-flex-min: "10"
    service.beta.kubernetes.io/oci-load-balancer-shape-flex-max: "100"
    oci.oraclecloud.com/oci-network-security-groups: "ocid1.networksecuritygroup.oc1..xxx"
spec:
  type: LoadBalancer
  selector: { app: api }
  ports: [{ port: 443, targetPort: 8443 }]
```

### 22.4 OKE production best practices
- Private API endpoint, private worker nodes; access via Bastion/jump host with keyless auth.
- Node pools across FDs/ADs; separate pools for system vs app workloads; taints/tolerations.
- Requests/limits on every pod; HPA for pods; Cluster Autoscaler/Karpenter for nodes; PodDisruptionBudgets.
- Images from OCIR only, scanned and signed; image pull secrets or workload identity.
- RBAC per namespace; OCI IAM mapped to K8s RBAC; network policies.
- Secrets from OCI Vault via CSI; etcd encryption with CMK.
- Upgrade cadence: control plane first, then node pools (new pool + cordon/drain old) to stay in supported K8s versions.
- Backups of manifests (GitOps) and persistent volumes (Velero / volume backups); DR cluster in Hyderabad.

### 22.5 Other modernization services
| Service | Use |
|---|---|
| **Functions** | Serverless (Fn Project), event-driven automation, per-invocation billing |
| **API Gateway** | Publish APIs: auth (JWT/OAuth), rate limiting, routing to Functions/OKE/backends |
| **Streaming / Streaming with Apache Kafka** | Event streaming (Kafka-compatible) |
| **Queue** | Message queue decoupling |
| **Container Instances** | Run containers without managing servers or K8s |
| **OCI Cache (Redis)** | Managed in-memory cache |
| **Service Mesh / Istio** | Traffic management, mTLS between services |

### 22.6 Interview Q&A
- **Why OKE vs VMs?** Faster deployments, autoscaling, self-healing, density, portability; needs container maturity.
- **Pod stuck Pending?** Insufficient resources (autoscaler/Karpenter), node selectors/taints, PVC not bound, pod subnet out of IPs (VCN-native).
- **ImagePullBackOff?** Wrong image/tag, OCIR auth (secret/policy), no route to OCIR (Service Gateway/NAT), private node without access.
- **How do you upgrade OKE without downtime?** Upgrade control plane; create new node pool with new version; cordon/drain old nodes respecting PDBs; delete old pool.

---
## 23. Cloud Migration (on-prem → OCI)

### 23.1 Theory: migration strategies (6 Rs / 7 Rs)
| Strategy | Meaning | OCI example |
|---|---|---|
| **Rehost** (lift & shift) | Move VMs as-is | VMware/Hyper-V VMs → OCI Compute via Oracle Cloud Migrations |
| **Relocate** | Move hypervisor as-is | VMware → **Oracle Cloud VMware Solution (OCVS)** |
| **Replatform** | Small changes for managed services | Oracle DB on-prem → Base DB / ADB; MySQL → HeatWave |
| **Refactor / re-architect** | Redesign for cloud-native | Monolith → containers on OKE, Functions |
| **Repurchase** | Move to SaaS | On-prem HRMS → Oracle Fusion HCM |
| **Retire** | Decommission | Unused apps found during discovery |
| **Retain** | Keep on-prem for now | Mainframe / latency-sensitive / licensing |

### 23.2 Migration phases (structure any migration answer like this)
1. **Assess & discover:** inventory (servers, OS, CPU/RAM/disk usage, dependencies, ports, DB sizes, licences), app owners, criticality, RTO/RPO, compliance. Tools: Oracle Cloud Migrations discovery, RVTools (VMware), CMDB, interviews.
2. **Plan:** choose strategy per app, group into **waves** (low-risk first), target architecture, sizing (from utilization, not allocated), cost estimate, cutover windows, rollback plan, test plan, RACI.
3. **Build landing zone:** compartments, IAM, network (DRG, FastConnect/VPN), security services, monitoring, backup policies, via Terraform.
4. **Migrate:** replicate data/VMs; build target; sync.
5. **Test:** functional, integration, performance, DR, security (VA/PT for BFSI).
6. **Cutover:** freeze → final sync → switch DNS/connection strings → smoke test → business sign-off. Rollback criteria and point-of-no-return defined in advance.
7. **Hypercare & optimize:** monitor 2–4 weeks, fix issues, rightsize, decommission source, update CMDB and documentation.

### 23.3 OCI migration tools
| Tool | What it moves | Notes |
|---|---|---|
| **Oracle Cloud Migrations (OCM)** | VMware VMs and AWS EC2 → OCI Compute | Discovery, asset inventory, replication (via agent/appliance), migration plans with target shape recommendations and cost estimate |
| **OCVS** | Entire VMware SDDC | Customer-managed VMware on OCI BM; use HCX for live vMotion |
| **Custom image import** | VMDK/QCOW2/OCI images | Upload to Object Storage → import image → launch (check OS support, drivers: paravirtualized/emulated mode) |
| **ZDM / Database Migration (DMS)** | Oracle DBs | Physical online (Data Guard), logical (Data Pump + GoldenGate) |
| **OCI GoldenGate** | Near-zero-downtime DB replication, heterogeneous | Bi-directional possible for fallback |
| **Data Transfer service** | Large datasets offline | Ship disks/appliance to Oracle |
| **rsync / rclone / `oci os object bulk-upload`** | Files | Over FastConnect/VPN |
| **MySQL Shell dump/load** | MySQL | Parallel, fast |
| **Windows** | Image import or OCM; licence-included images; domain re-join | |

### 23.4 Sample migration: 3-tier app from on-prem VMware (your story template)
- **Source:** 2 web VMs (RHEL), 2 app VMs (WebLogic/Tomcat), Oracle DB 19c 1.5 TB, NFS share, F5 LB.
- **Target design:** Prod compartment, spoke VCN via DRG + FastConnect; public LB + WAF → web in private subnet (FD-1/FD-2) → app tier private → Base DB (or ExaDB) with Data Guard to Hyderabad → FSS for shared files; NSGs per tier; backups; monitoring.
- **Execution:**
  - VMs via OCM replication (or image export/import), cutover rehearsal in UAT.
  - DB via **Data Guard standby in OCI** (ZDM physical online), keeping it in sync for days.
  - Files via rsync with a final delta at cutover.
- **Cutover (e.g. 2-hour window):** app stop → final rsync → Data Guard switchover (minutes) → start app in OCI → DNS switch (pre-lowered TTL) → smoke test → sign-off. Rollback: reverse Data Guard, DNS back.
- **Results to quote:** downtime within window, performance equal or better, decommissioned hardware, cost savings.

### 23.5 Common migration challenges & answers
| Challenge | Answer |
|---|---|
| Unknown dependencies | Discovery tools + netstat/flow analysis + app owner workshops; migrate dependent apps in the same wave |
| Hard-coded IPs | DNS names, retain IPs where possible (same CIDR in OCI is possible only if not routed simultaneously); config refactor |
| Large DB, small window | Data Guard / GoldenGate for continuous sync; cutover = switchover |
| Licensing | BYOL vs licence-included; Oracle licensing on OCI counts OCPUs (favourable vs other clouds); Windows licence-included images |
| OS not supported / old kernels | Upgrade before migration, or replatform |
| Performance after migration | Right VPU, shape, same-AD placement for chatty tiers, test early |
| Compliance sign-off | Involve security/audit early; evidence pack (architecture, controls, DR test) |

### 23.6 Interview Q&A
- **How do you plan a migration of 100 servers?** Discovery → classify by 6Rs → waves by dependency and risk → landing zone → pilot wave → factory model for rest → hypercare.
- **How do you minimize downtime for DB migration?** Physical standby via Data Guard (or GoldenGate), switchover at cutover.
- **What is OCVS and when?** Customer-managed VMware SDDC on OCI BM: when the client wants to move VMware fast without re-platforming VMs and keep VMware tools.

---

## 24. Linux/Unix & Windows Administration

### 24.1 Linux command toolkit
| Area | Commands |
|---|---|
| System info | `uname -a`, `cat /etc/os-release`, `hostnamectl`, `uptime`, `lscpu`, `free -m` |
| Processes | `top`/`htop`, `ps -ef --sort=-%mem | head`, `kill -15/-9`, `nice`, `systemctl status|start|stop|enable` |
| Logs | `journalctl -u nginx --since "1 hour ago"`, `journalctl -xe`, `/var/log/messages`, `/var/log/secure`, `dmesg -T` |
| Disk | `df -hT`, `du -sh /* | sort -h`, `lsblk`, `blkid`, `fdisk -l`, `growpart`, `xfs_growfs`, `resize2fs`, LVM: `pvcreate vgextend lvextend -r` |
| Memory/IO | `vmstat 1`, `iostat -x 1`, `sar`, `free -h`, swap |
| Network | `ip a`, `ip route`, `ss -tulnp`, `ping`, `traceroute`/`tracepath`, `curl -vk`, `nc -zv host port`, `dig`/`nslookup`, `tcpdump -i ens3 port 443`, `ethtool` |
| Firewall | `firewall-cmd --list-all`, `firewall-cmd --add-port=8080/tcp --permanent && firewall-cmd --reload`, `iptables -L -n` |
| Users | `useradd`, `usermod -aG wheel`, `passwd -l`, `/etc/sudoers.d/`, `chage -l user` |
| Permissions | `chmod`, `chown`, `umask`, ACLs `setfacl/getfacl`, SELinux `getenforce`, `ls -Z`, `restorecon -Rv`, `ausearch -m avc` |
| Packages | `dnf/yum update`, `dnf history`, `rpm -qa | grep`, `apt` (Ubuntu), `ksplice` (Oracle Linux zero-downtime kernel patching) |
| Scheduling | `crontab -l`, systemd timers |
| Time | `chronyc sources`, `timedatectl` (OCI NTP 169.254.169.254) |
| SSH | `/etc/ssh/sshd_config`, `ssh -J jump user@host`, key permissions 600 |

### 24.2 Classic Linux troubleshooting cases
| Problem | Approach |
|---|---|
| Disk 100% full | `df -h` → `du -sh` to find → logs (rotate/compress), old files; check **deleted-but-open files**: `lsof | grep deleted` → restart process; long term: expand volume + logrotate |
| High CPU | `top` → process → app logs/thread dump; check steal time (`%st`) → shape/burstable |
| High memory / OOM | `free -m`, `dmesg | grep -i oom`, which process; tune app (JVM heap) or resize |
| Server not booting | Serial console → fstab error (`nofail`), kernel issue → boot older kernel, SELinux relabel |
| Can't SSH | Network (NSG, route, Bastion), `sshd` running, disk full (sshd can't write), key permissions, user locked, OS firewall, SELinux context on `.ssh` |
| Service won't start | `systemctl status`, `journalctl -u`, port already in use (`ss -tulnp`), permissions/SELinux, config syntax |
| Time drift | chronyd, NTP source 169.254.169.254 |
| Inode exhaustion | `df -i` → many small files (sessions/cache) → clean up |

### 24.3 Windows admin essentials
- RDP (via Bastion port-forward or VPN), local/domain users, **AD join** (DNS pointing to DC).
- Services (`services.msc`, `Get-Service`), Event Viewer (`Get-WinEvent`), Task Scheduler, Disk Management / `Resize-Partition`, Windows Update / WSUS / OS Management Hub, Windows Firewall, Performance Monitor, IIS basics.
- OCI specifics: initial `opc` password on first login (forced change), cloudbase-init for user data, licence-included Windows images (billed per OCPU), iSCSI initiator for block volumes (or agent/paravirtualized).

### 24.4 Interview Q&A
- **Disk full but `du` doesn't show the usage?** Deleted files held open by processes: `lsof +L1`, restart the process.
- **How do you extend an LVM volume on OCI?** Resize block volume → rescan → `pvresize /dev/sdb` → `lvextend -r -l +100%FREE /dev/vg/lv`.
- **What's SELinux and a common issue?** Mandatory access control; wrong file context after moving files → `restorecon -Rv`.
- **How do you patch Oracle Linux kernel without reboot?** **Ksplice**, included with Oracle Linux on OCI.

---

## 25. Troubleshooting Playbooks (infrastructure, network, application)

### 25.1 Universal method (say it first)
1. **Define** the symptom precisely (error, who, since when).
2. **Scope:** one user/all, one region/all, intermittent/constant.
3. **Recent changes?** (Change records, Audit logs, deployments.)
4. **Layer by layer:** DNS → edge (WAF/LB) → network → host → app → dependencies.
5. **Contain / restore service first** (rollback, failover, scale).
6. **RCA** (5 Whys), permanent fix, update monitoring and runbook, share learnings.

### 25.2 Network troubleshooting flow
```
Source VNIC ─► Security rules (egress) ─► Subnet route table ─► Gateway (NAT/SGW/DRG/IGW)
          ─► (DRG route table / firewall) ─► Destination route table ─► Destination security rules (ingress)
          ─► OS firewall ─► Service listening
```
Tools: **Network Path Analyzer**, **VCN Flow Logs** (look for REJECT), `traceroute`, `nc -zv`, `tcpdump` on both ends, firewall logs (Network Firewall/FortiGate), DRG/route table review.

### 25.3 HTTP/application troubleshooting table
| Code / symptom | Meaning | Check |
|---|---|---|
| **502 Bad Gateway** | LB got invalid/no response | Backend health, app port listening, NSG from LB subnet, app crashed |
| **503 Service Unavailable** | No healthy backends / overload | Health check path/port, all backends down, autoscaling |
| **504 Gateway Timeout** | Backend too slow | App/DB latency, LB idle timeout, long queries |
| **403 Forbidden** | Blocked | WAF rule, LB rule set IP control, IAM (OCI API), expired PAR |
| **401** | Auth failed | Tokens, IdP, API Gateway auth policy |
| SSL errors | Cert issue | Expired cert, missing chain, hostname mismatch, TLS version |
| Slow app at peak | Capacity/bottleneck | CPU/memory, DB sessions/locks, connection pool, LB bandwidth max |
| Intermittent failures | One bad backend / DNS / stateful limits | Per-backend health, DNS records, connection tracking |

### 25.4 Scenario walkthroughs (practise aloud)

**A. "Website is down" (public app behind LB)**
1. `curl -vk https://app` from outside → DNS resolves? TLS handshake? HTTP code?
2. OCI Console → LB → backend set health: all critical?
3. If unhealthy: SSH (Bastion) to backend → `systemctl status app`, `ss -tulnp | grep 8080`, `curl localhost:8080/health`, app logs.
4. If healthy but 5xx: app logs, DB connectivity (`nc -zv db 1521`), recent deployment → rollback.
5. If network: NSG/security list changed? (Audit logs) → Network Path Analyzer.
6. Restore, then RCA + alarm on `UnHealthyBackendServers`.

**B. "Private VM can't reach on-prem server"**
VM NSG egress → subnet route to DRG → DRG route table / attachment → VPN/FastConnect status & BGP routes (on-prem prefix learned?) → on-prem firewall policy & return route to OCI CIDR → destination listening. Test with `traceroute`, `nc`, flow logs.

**C. "OCI Function/CLI gets 404 NotAuthorizedOrNotFound"**
Usually IAM: dynamic group matching rule correct (resource type/compartment)? Policy statement verb/resource/compartment? Correct region/home region replication? Resource OCID correct?

**D. "Block volume performance poor on DB server"**
`iostat -x` (await, %util) → volume VPU/size → multipath for UHP → instance shape network bandwidth → separate redo/data volumes → enable auto-tune / raise VPU (online change).

**E. "OKE app not reachable via LoadBalancer service"**
`kubectl get svc` external IP pending? → LB creation errors in `kubectl describe svc` (subnet/NSG/limits/annotation) → endpoints empty (selector mismatch) → pods ready? → NSG between LB and nodes on NodePort/pod port → health checks.

**F. "Users can't log in to OCI console after federation change"**
IdP metadata/certificate expired, SAML attribute mapping, user not provisioned/JIT settings, sign-on policy (MFA/network perimeter), break-glass account for recovery.

---

# PART C – SCENARIOS, STORIES, HR & REVISION

## 26. Design Scenarios (L2 round): model answers

**Q1. Design a secure, highly available 3-tier banking app on OCI.**
- **Governance:** compartments (Network, Security, Prod-App, Prod-DB), federation + MFA, least-privilege groups, tag defaults, budgets.
- **Network:** hub VCN (Network Firewall/FortiGate, Bastion) + prod spoke via DRG; FastConnect ×2 + VPN backup to DC; private DNS with resolver endpoints.
- **Edge:** WAF → public LB (only thing in public subnet), TLS 1.2+, cert via Certificates service.
- **App:** instance pool across 3 FDs with autoscaling (or OKE), private subnet, APP-NSG allows only LB-NSG.
- **DB:** ExaDB/Base DB RAC or ADB-D, private, DB-NSG allows 1521 from APP-NSG, TDE with Vault CMK, Data Safe.
- **Security:** Cloud Guard at root, Security Zone on prod compartments, VSS, OS Management Hub patching, Audit → SIEM, Prisma Cloud.
- **DR:** Hyderabad warm standby: Data Guard, volume group replication, FSS/Object replication, FSDR plans, DNS failover, capacity reservations, quarterly drills.
- **Ops:** Terraform + pipeline, alarms → PagerDuty, runbooks, cost tags.

**Q2. Migrate 50 VMs + 5 TB Oracle DB with < 1 hour downtime.**
Discovery → waves → landing zone → FastConnect → VMs via OCM replication → DB via ZDM physical online (Data Guard standby in OCI) → rehearsal → cutover: freeze, final sync, switchover, DNS → hypercare. Rollback: reverse Data Guard.

**Q3. Automate provisioning + configuration of 20 app servers end to end.**
Terraform module (`for_each`) in Git → PR plan → approved apply → outputs/tags → Ansible OCI dynamic inventory → hardening + app roles → LB backend registration → alarms as code.

**Q4. Monthly patching of 100 Linux VMs with no downtime.**
OS Management Hub or Ansible with `serial` → drain from LB → patch → reboot → health check → undrain; UAT first; compliance report; Ksplice for kernel where possible.

**Q5. Developers want self-service OKE deployments safely.**
CI/CD (OCI DevOps/GitHub Actions) with scans and approval; namespace RBAC; resource quotas; network policies; images only from OCIR; no direct prod kubectl.

**Q6. Cost up 30%.**
Cost Analysis → spike source → Audit for who/when → remediate (rightsize/delete/lifecycle/schedule) → budgets + quotas + tag enforcement → report.

**Q7. VPN tunnel flapping.**
IKE/IPSec lifetimes and DPD, NAT-T, ISP packet loss, BGP timers; keep both tunnels; plan FastConnect.

**Q8. Terraform plan wants to destroy resources after console changes.**
Stop. Review plan, codify or import changes, use ORM drift detection, restrict console writes in prod.

**Q9. Make an app PCI DSS compliant on OCI.**
Separate CDE compartment/VCN, firewall segmentation, WAF, CMK, MFA, logging retention ≥1 year, VSS + quarterly scans, access reviews (OAG), Data Safe masking, evidence pack.

**Q10. Poor tag compliance blocks cost allocation.**
Required tag defaults, Events → Function auto-tag/alert on untagged create, weekly inventory report, quotas only for tagged compartments, owner accountability.

**Q11. Design hybrid DNS so OCI and on-prem resolve each other.**
Private DNS zones in OCI; listening endpoint for on-prem → OCI; forwarding endpoint + rules for `corp.local` → on-prem DNS over DRG; NSGs allow UDP/TCP 53.

**Q12. Ransomware hits an app server. What's your DR/backup posture?**
Isolate (NSG deny/stop), preserve evidence (boot volume backup), restore from clean point-in-time backup (immutable, separate compartment), rotate credentials, Cloud Guard/VSS review, RCA, report to CISO/regulators per RBI timelines.

---

## 27. STAR Stories (prepare all, reuse everywhere)

### Story 1: On-prem → OCI migration
- **S:** Enterprise apps on ageing on-prem servers; hardware refresh due; minimal downtime required.
- **T:** Plan and lead migration to OCI.
- **A:** Discovery (dependencies, ports, DB size, RTO/RPO) → landing zone (compartments, IAM, DRG hub, VPN/FastConnect) → Terraform build (VCN, subnets, NSGs, sized shapes, VPUs) → data via Data Pump/RMAN or Data Guard + rsync → UAT tests + rehearsal → cutover with rollback plan → hypercare.
- **R:** Migrated within the agreed window, stable post go-live, hardware decommissioned; recognized with a Certificate of Appreciation.

### Story 2: OKE with Karpenter autoscaling
- **S:** 3in1 application needed a UAT Kubernetes platform that scaled cost-efficiently.
- **T:** Build cluster with smart autoscaling.
- **A:** Built BFL-UAT-3IN1-OKE; installed Karpenter Provider for OCI; designed floor (steady pool) + burst (on-demand nodes for pending pods, consolidated when idle).
- **R:** Working autoscaled setup: capacity for peaks without paying for idle nodes.

### Story 3: Monitoring in an air-gapped cluster
- **S:** No internet on OKE cluster; teams had no visibility.
- **A:** Mirrored kube-prometheus-stack and Headlamp images offline into OCIR, Helm values pointing to OCIR, persistent storage, exposed via internal LB/ingress, alerts via Alertmanager.
- **R:** Full Prometheus/Grafana visibility and a K8s UI for teams, with no internet exposure.

### Story 4: Security & CIS remediation / access governance
- **S:** Audit and Prisma Cloud findings: open ports, public buckets, old API keys, excess access.
- **A:** Triaged Prisma/CIS findings, remediated (NSG tightening, private buckets, key rotation, CMK, Cloud Guard), raised exceptions with compensating controls where needed; ran OAG access-review campaigns to remove stale/excess access.
- **R:** Closed findings before audits; clean evidence for ISO 27001/RBI/ITGC/PCI DSS.

### Story 5: DR drill Mumbai → Hyderabad
- **A:** Pre-checks (replication lag, capacity), DB switchover, app bring-up in DR, DNS switch, business validation, measured RTO/RPO, switch-back, report with gaps.
- **R:** Met RTO/RPO targets; evidence accepted by auditors; runbook improved.

### Story 6: Automation (cost reports, inventory)
- **A:** OCI Functions (resource principal) to copy cost/usage/FOCUS reports to our bucket and Azure for FinOps; Python Resource Search inventory with app-name tags.
- **R:** Removed manual effort, enabled monthly cost reviews and accurate showback, audit-ready inventory.

### Troubleshooting story: LB 502
App behind LB returned 502 after a change → backend health critical → NSG rule from LB subnet to 8080 had been removed in a change → restored via Terraform, added alarm on unhealthy backends and a pipeline check. Lesson: all network changes through code review.

---

## 28. Behavioural & HR Questions

| Question | Answer angle |
|---|---|
| Why Capgemini? | Multi-client exposure, large OCI practice, certification support, grow from running one estate to designing for many |
| Why leave Bajaj Finserv so soon? | Not leaving for problems: recognized (Employee of the Month ×3); want breadth of consulting and migration projects |
| Strengths | End-to-end OCI ownership, security/compliance in a regulated environment, automation |
| Weakness | "Security is my second strength after infrastructure; I'm closing the gap with OCI Security Professional and hands-on CIS/Prisma work." / "Ansible and CI/CD pipelines are areas I'm deepening." |
| Conflict with stakeholder | App team wanted public IP/open ports → explained risk & audit impact → offered Bastion/LB alternative → delivered on time |
| Production outage handling | Communicate early, restore first, RCA, permanent fix, update runbook |
| Explaining to non-technical client | Translate into risk, cost, timeline; one diagram |
| Mentoring | Runbooks, pairing, reviewing Terraform PRs |
| Handling pressure/multiple priorities | Prioritize by business impact (P1 incidents > change windows > projects), communicate trade-offs |
| A mistake you made | Pick a real minor one (e.g. change without enough testing) → impact contained → what you changed (peer review, pre-checks) |
| 3–5 years | OCI solution architect leading migration/security programmes; OCI Architect Professional + Security Professional |
| Notice period / CTC | Know exact numbers; justify expected CTC with 5.4 years, multi-cloud certs, OKE + security/compliance depth |
| Mumbai / hybrid from Pune | Confirm comfort clearly |

### Questions to ask them
1. Which clients/industries will this role mainly support (BFSI, telecom, manufacturing)?
2. Mostly greenfield implementation/migration, or managed services/operations?
3. Team size and structure of the OCI practice in Mumbai; onsite vs remote split?
4. Standard tooling: Terraform + Resource Manager? CI/CD platform? Landing-zone template?
5. Certification and learning support for OCI Professional tracks?
6. What does success look like in the first 90 days?

---

## 29. Last-30-Minutes Cheat Sheet

**Fundamentals**
- Region → AD → 3 FDs. Mumbai/Hyderabad = single AD → FDs + cross-region DR.
- Compartments: global, 6 levels, unit of IAM + cost. Quota (yours) vs limit (Oracle's).

**Compute**
- OCPU = 2 vCPU (x86). Flex shapes. Instance pool + autoscaling. Preemptible = batch.
- IMDSv2 only. Bastion sessions ≤3 h. Instance principal = dynamic group + policy.

**Networking**
- IGW (in/out), NAT (out), SGW (Oracle services privately), DRG (on-prem/VCNs/regions), LPG (legacy).
- SL = subnet, NSG = VNIC (can reference NSG). Allow-only, union, stateful default.
- Subnet public/private fixed at creation. Longest prefix wins.
- DRG v2: route tables, import distributions, ingress route table → firewall (hub-spoke).

**LB/DNS**
- LB = L7, SSL termination, routing, flexible 10–8000 Mbps. NLB = L4, preserves client IP, free.
- 502 backend bad, 503 no healthy backend, 504 slow backend.
- Resolver endpoints: listening (on-prem→OCI), forwarding (OCI→on-prem). Steering policy failover.

**Hybrid**
- VPN: 2 tunnels, BGP/static, UDP 500/4500 + ESP. FastConnect: 1/10/100/400 G, BGP, private/public VC.
- HA: 2× FastConnect diverse + VPN backup; AS-path prepend.

**Storage**
- Block: 50 GB–32 TB, VPU 0/10/20/30–120, online resize, volume groups, cross-region copy/replication.
- Object: Standard/IA/Archive (restore ~1 h), lifecycle, versioning, retention (WORM), replication, PAR.
- FSS: NFSv3, mount target + export, ports TCP 111/2048-2050, UDP 111/2048, snapshots, replication.

**IAM**
- `Allow group X to <inspect|read|use|manage> <resource> in compartment Y where …`
- Dynamic groups → instance/resource principals. Identity domains, MFA, federation, OAG reviews.
- CIS: MFA, keys ≤90 days, no 0.0.0.0/0 on 22/3389, Cloud Guard on, audit 365 days, buckets private.

**Security**
- Cloud Guard = detect/respond; Security Zones = prevent. Vault: HSM keys, rotation, secrets.
- WAF (OWASP, rate limit) on LB; Network Firewall (Palo Alto-based, IDS/IPS, TLS inspection).
- Data Safe, VSS, Certificates, Audit, Bastion.

**Database**
- Base DB (VM/RAC), ADB (ATP/ADW, Serverless/Dedicated, port 1522, private endpoint), ExaDB, ExaCC.
- Data Guard modes: Max Protection / Availability / Performance. Switchover vs failover.
- Migration: Data Pump, RMAN, Data Guard, GoldenGate, ZDM, DMS.

**HA/DR**
- RTO = time, RPO = data. Backup-restore → pilot light → warm standby → active-active.
- FSDR: protection groups, plans (switchover/failover/drill), prechecks. Replication ≠ backup.

**Monitoring/Cost**
- MQL: `CpuUtilization[5m].mean() > 80`; alarms → Notifications; `absent()` for dead hosts; metrics 90 days.
- Connector Hub → Object Storage/Streaming/SIEM. Events → Functions.
- Cost: Cost Analysis, budgets, tags, quotas, Cloud Advisor; rightsizing, schedules, lifecycle, Service Gateway.

**Automation**
- Terraform: init/plan/apply, remote state + lock, for_each > count, import, drift, prevent_destroy.
- ORM: stacks, jobs, drift detection, stack from compartment.
- Ansible: agentless SSH, idempotent, roles, handlers, vault, `serial`, `oracle.oci` dynamic inventory.
- Scripts: CLI `--query --all`, Python SDK pagination + instance principal, PowerShell `Resize-Partition`.
- CI/CD: PR → fmt/validate/scan/plan → approve → apply. App: build → scan → OCIR → Helm → approval → prod.
- Strategies: rolling, blue-green, canary. DORA metrics.

**OKE**
- Basic vs Enhanced; managed/virtual/self-managed nodes; VCN-native vs flannel; private endpoint.
- Pending → resources/taints/PVC/IPs. ImagePullBackOff → tag/auth/route to OCIR.

**Mindset**
- Structure: *What → When → How I did it in production.*
- Don't know? "I haven't used that hands-on; here's how I'd approach it."
- Your edge: **secure, audit-ready OCI in a regulated BFSI environment + OKE + automation.**

All the best, Ganesh! 🚀
