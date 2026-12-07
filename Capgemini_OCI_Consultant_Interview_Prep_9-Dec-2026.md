# Capgemini – OCI Consultant Interview Prep
**Candidate:** Ganesh Shinde | **Interview:** Wednesday, 9 Dec 2026 | **Role:** Oracle Cloud Infrastructure (OCI) Consultant, Cloud Practice (Mumbai)

> How to use these notes: read Sections 0–3 the night before. Skim Section 4 (technical Q&A) by domain. Re-read Section 8 (cheat sheet) 30 minutes before the call.

---

## 0. Fix these resume gaps before the interview

The interviewer will have your resume open, so make sure your answers match it, or fix it.

| Issue on resume | What to say / fix |
|---|---|
| Summary says **4.5+ years**; your real total is ~5.4 years (Aug 2021 → now) | Say "about 5+ years, with 4.5+ hands-on OCI". Same number every time. |
| BFL bullet says **2 applications** migrated; Awards say **4 applications** | Pick one true story. Example: "4 apps in total across my career; 2 of them I led end to end at BFL." |
| Electronica Automation (08/2021–03/2022) says "Implemented infra on OCI" | Be ready with 1–2 concrete examples (VMs, VCN, patching). If it was light, say so plainly. |
| Resume doesn't mention **OKE / Kubernetes, Prisma Cloud, CIS, audits** | Bring these up yourself. They set you apart from most OCI admins. |
| Database services (ADB, Exadata) are in the JD but thin on resume | Prepare Section 4.7 well. Be honest about depth ("provisioned and supported; DBA did schema-level work"). |

---

## 1. Interview flow (typical Capgemini)

1. **Technical round 1 (L1):** OCI fundamentals across compute, VCN, storage, IAM, LB, DNS, VPN/FastConnect, Terraform.
2. **Technical round 2 (L2 / managerial):** design scenarios, migration approach, DR, troubleshooting, client handling.
3. **HR round:** notice period, CTC, location (Mumbai/hybrid), reason for change.

**Logistics checklist (8 Dec night):**

- [ ] Laptop charged, stable internet, backup mobile hotspot
- [ ] Teams/Zoom tested, camera at eye level, quiet room
- [ ] Resume PDF + a blank notepad for drawing architecture
- [ ] OCI console login (personal/free tier) open, in case they ask you to share your screen
- [ ] Glass of water, formal shirt

---

## 2. Self-introduction (~90 seconds, practise aloud)

> "Hi, I'm Ganesh Shinde. I have about 5 years in cloud infrastructure, mostly on Oracle Cloud. I'm currently Senior Domain Manager for OCI Cloud at Bajaj Finserv, where I own the OCI estate across Mumbai as primary and Hyderabad as DR.
>
> Day to day I look after the full stack: VCN design with DRG and hub-spoke networking, compute, block/object/file storage, load balancers, IAM and compartment design, and OKE Kubernetes clusters. I automate with Terraform, Python and OCI CLI. Because BFL is a regulated NBFC, a big part of my work is security and compliance: CIS benchmark remediation, Prisma Cloud findings, and supporting ISO 27001, RBI, ITGC and PCI DSS audits.
>
> Before BFL I was a Senior OCI Admin at TCS for Diligenta, a UK client, where I ran tenancy administration, NSG/bastion security, patching, and periodic DR drills. Before that I supported General Motors on OCI at TCS.
>
> I've also led on-premise to OCI migrations. I hold OCI Architect Associate, AWS Cloud Practitioner and GCP Associate Cloud Engineer certifications, and I was Employee of the Month three times at BFL.
>
> I'm looking at Capgemini because I want to move from running one enterprise's cloud to designing and delivering OCI solutions for multiple clients, and this role is exactly that."

---

## 3. Your STAR stories (prepare 6, use them everywhere)

### Story 1: On-prem to OCI migration (JD: migration and modernization)
- **S:** Enterprise apps running on ageing on-prem VMware/physical servers; hardware refresh due; downtime had to be minimal.
- **T:** Plan and execute the migration to OCI with a stable cutover.
- **A:**
  - Discovery: app dependencies, ports, DB size, RTO/RPO, peak load.
  - Landing zone: compartments (Network / Security / App / DB per env), IAM groups and policies, hub VCN with DRG, IPSec VPN/FastConnect to DC.
  - Target build with Terraform: VCN, subnets (private app/DB, public LB only), NSGs, compute shapes sized from utilization data, block volumes with the right VPU.
  - Data: DB via Data Pump / RMAN (or Data Guard for near-zero downtime); app files via rsync/object storage.
  - Testing: functional + performance in UAT, then a rehearsal cutover.
  - Cutover: freeze → final sync → DNS switch → smoke test → hypercare, with a rollback plan ready.
- **R:** Migrated with minimal downtime (within the agreed window), stable after go-live, and the old hardware was decommissioned.

### Story 2: OKE cluster with autoscaling (modernization)
- New OKE cluster (BFL-UAT-3IN1-OKE) for the 3in1 application.
- Installed **Karpenter Provider for OCI (KPO)**: a "floor" node pool for steady load plus "burst" capacity that scales on pending pods, so the cluster pays for extra nodes only when needed.
- Talking points: VCN-native pod networking vs flannel, private API endpoint, node pools across ADs/FDs, OCIR for images.

### Story 3: Monitoring stack in a restricted network (JD: monitoring and troubleshooting)
- Deployed **kube-prometheus-stack** (Prometheus, Alertmanager, Grafana) and **Headlamp** on an OKE cluster with no internet access.
- Mirrored images **offline into OCIR** and pointed Helm values at OCIR.
- Plus OCI-native: Monitoring alarms → Notifications (email/PagerDuty), Logging with Connector Hub to Object Storage/SIEM.

### Story 4: IAM governance and CIS remediation (JD: IAM, security policies, governance)
- Ran access-review (OAG) campaigns: removed stale users, enforced least privilege, MFA, API-key rotation.
- Remediated CIS OCI Foundations benchmark findings and Prisma Cloud CSPM alerts. Examples: no 0.0.0.0/0 on port 22/3389, Object Storage buckets not public, Cloud Guard enabled, customer-managed keys in Vault, audit log retention.
- Evidence for ISO 27001 / RBI / ITGC / PCI DSS audits.

### Story 5: DR drills (JD: HA, DR, BCP)
- Mumbai primary, Hyderabad DR. Periodic DR drills at TCS-Diligenta and BFL.
- Mechanisms: cross-region block volume backup copy / volume group replication, Object Storage replication, DB Data Guard (or Autonomous Data Guard), DNS/LB switchover, runbook with RTO/RPO measured each drill.
- Mention **OCI Full Stack Disaster Recovery** as the service that can orchestrate this as a DR plan.

### Story 6: Automation that saved effort (JD: IaC, Terraform)
- **OCI Functions** to copy cost/usage/FOCUS reports between buckets and to Azure for FinOps.
- **Resource inventory** script (Python + OCI SDK) for all resources with app-name tags → audit and cost allocation.
- Terraform modules for standard VCN/compute builds.

### Troubleshooting story (always asked)
"App behind the LB showed 502 after a change." Checks in order: LB backend health → health-check path/port → NSG/security list allows LB subnet to backend port → backend service actually listening (`ss -tulnp`) → OS firewall (`firewalld`/`iptables`) → route table. Root cause was [an NSG rule removed / service port changed]. Fixed and added a Monitoring alarm on `UnHealthyBackendServers`.

---

## 4. Technical Q&A by JD domain

### 4.1 OCI fundamentals
- **Region → Availability Domain (AD) → Fault Domain (FD).** Mumbai and Hyderabad are **single-AD regions**, so HA there relies on the **3 fault domains** plus cross-region DR. Mention this; it shows real experience.
- **Tenancy → compartments** (up to 6 levels deep). Compartments are logical, global (not regional), and the unit for policies and budgets.
- **OCID** = unique resource ID. **Tags:** free-form vs defined (namespaces, can be used in policies and cost tracking).
- **Service limits vs quotas:** limits are set by Oracle; quotas are what you set per compartment (`set compute-core quota ... to 10 in compartment X`).

### 4.2 Compute
- **Shapes:** VM vs Bare Metal; **Flex shapes** (choose OCPU and memory); E-series (AMD), Standard3 (Intel), A1/A2 (Ampere Arm), GPU, Dense IO (local NVMe).
- **OCPU** = 1 physical core = 2 vCPUs on x86.
- **Capacity types:** on-demand, **preemptible** (cheaper, can be reclaimed), capacity reservation, dedicated VM host.
- **Instance pool + instance configuration + autoscaling** (metric-based or schedule-based), placed across FDs and attached to an LB.
- **Boot volume:** can be detached, backed up, cloned; custom images can be exported to Object Storage.
- **Live migration / reboot migration** during infra maintenance.
- **Access:** SSH key for Linux (`opc` user), Windows RDP with initial password; **Bastion service** (managed SSH sessions, port forwarding) instead of a public jump host.
- **Instance principal:** VM calls OCI APIs without keys, via a dynamic group plus a policy.
- **OS Management Hub** for patching fleets.

### 4.3 Networking (VCN, gateways, DRG)
- **VCN:** regional, private CIDR(s), can add more non-overlapping CIDRs later. **Subnets:** regional (recommended) or AD-specific; public or private (decided at creation, cannot change).
- **Reserved IPs per subnet:** first 2 and last 1.
- **Gateways:**
  - **Internet Gateway:** public subnets, two-way.
  - **NAT Gateway:** private → internet outbound only.
  - **Service Gateway:** private access to Oracle Services Network (Object Storage, ADB public endpoints, etc.) without internet.
  - **DRG (Dynamic Routing Gateway):** to on-prem (VPN/FastConnect), other VCNs, other regions (Remote Peering Connection).
  - **LPG:** older way to peer VCNs in the same region; DRG v2 is now preferred.
- **Hub-and-spoke:** spokes attach to the DRG, traffic routes via a hub VCN with a **Network Firewall** (or FortiGate/third-party) for inspection. Uses DRG route tables, import route distributions, and VCN ingress route tables. *You use FortiGate per your skills: mention it.*
- **Security List vs NSG:**

| | Security List | NSG |
|---|---|---|
| Applies to | whole subnet | individual VNICs |
| Source/dest | CIDR | CIDR or another NSG |
| Best for | baseline | app-tier micro-segmentation |
| Limits | up to 5 per subnet | up to 5 per VNIC |

  Both can be **stateful** (default; return traffic auto-allowed) or **stateless** (for high-traffic flows, need both directions). Rules from both are **unioned** (allow-only, no deny rules).
- **Route tables:** per subnet; most specific prefix wins. Targets: IGW, NAT, SGW, DRG, private IP (for firewall appliances).
- **VCN Flow Logs** for troubleshooting accepts/rejects. **Network Path Analyzer** checks reachability between source and destination without sending traffic.
- **Common question:** "Private VM can't reach Object Storage." Check SGW exists, route rule to SGW with the "All <region> Services in Oracle Services Network" CIDR label, egress rule on 443, and the IAM policy.

### 4.4 Load Balancer and DNS
- **Load Balancer (L7/L4):** HTTP/HTTPS/TCP, SSL termination / SSL tunnelling / end-to-end SSL, path and host routing rules, session persistence, flexible bandwidth shape (min–max Mbps). Public or private. Policies: round robin, least connections, IP hash.
- **Network Load Balancer (L4):** TCP/UDP/ICMP, very low latency, **preserves source IP**, free. Use it for non-HTTP traffic and when clients' IPs must reach the backend.
- **Health checks:** HTTP path or TCP port, interval, timeout, retries, expected status code.
- **Certificates:** upload to LB or use the **Certificates service** for managed renewal (your cert renewal experience fits here).
- **WAF** can sit in front of the LB (OCI WAF policy attached to the LB).
- **DNS:**
  - Public zones (records A, AAAA, CNAME, MX, TXT, NS, SOA); delegate from your registrar via NS records.
  - **Private DNS:** each VCN has a resolver with private views. **Resolver endpoints:** *listening* (on-prem → OCI names) and *forwarding* (OCI → on-prem DNS) for hybrid name resolution.
  - **Traffic Management Steering Policies:** failover, load balance, geolocation, ASN, IP prefix, with health checks. Useful for DR switch between Mumbai and Hyderabad.

### 4.5 FastConnect and Site-to-Site VPN
- **Site-to-Site VPN (IPSec):** over the internet, terminates on the DRG. Each connection gives **2 tunnels** for redundancy. Routing: static, **BGP**, or policy-based. IKEv1/IKEv2. Needs CPE object (on-prem public IP).
- **FastConnect:** private dedicated connectivity; port speeds 1/10/100/400 Gbps; via Oracle partner, third-party provider, or colocation. Uses **BGP**.
  - **Private virtual circuit:** to VCN private IPs via DRG.
  - **Public virtual circuit:** to Oracle public services (Object Storage etc.) without internet.
- **Redundancy design:** 2 FastConnect circuits on different routers/locations, or FastConnect primary + VPN backup. Control path preference via BGP (AS-path prepending; OCI prefers FastConnect over VPN for the same prefix).
- **IPSec over FastConnect** for encryption on a private circuit.
- **Troubleshooting VPN down:** tunnel status in console, IKE phase 1/2 parameters match (encryption, DH group, lifetime), PSK, CPE IP correct, BGP ASN and peer IPs, on-prem firewall allows UDP 500/4500 and ESP, route tables point to DRG, security lists allow on-prem CIDR.

### 4.6 Storage
- **Block Volume:** 50 GB–32 TB; performance via **VPUs/GB**: 0 = Lower Cost, 10 = Balanced, 20 = Higher Performance, 30–120 = Ultra High Performance. **Auto-tune** performance. Attach via iSCSI or paravirtualized. Online resize (then grow partition/filesystem in OS).
  - Backups: manual or policy (Bronze/Silver/Gold or custom), incremental/full, **cross-region backup copy**.
  - **Volume groups** for crash-consistent backup of multi-volume apps; **block volume replication** to another AD/region for DR.
- **Object Storage:** buckets in a namespace; tiers **Standard / Infrequent Access / Archive** (Archive needs restore before reading, ~1 hour). **Auto-tiering**, **lifecycle policies**, **versioning**, **retention rules** (WORM, useful for RBI/audit), **Pre-Authenticated Requests (PAR)**, **cross-region replication**, customer-managed keys from Vault. Never make a bucket public unless required (CIS check).
- **File Storage (FSS):** NFSv3, mount target in a subnet, export options (source CIDR, read/write, root squash), snapshots, clone, replication to another region. Ports: TCP/UDP 111, 2048–2050.
- **Local NVMe** on Dense IO shapes: fast but not persistent across termination; you manage redundancy.

### 4.7 Database services (JD asks for this; prepare well)
- **Base Database Service (DB systems):** VM or BM, Oracle DB 19c/23ai, you manage patching via console/dbcli, backups to Object Storage, **Data Guard** setup from console.
- **Autonomous Database (ADB):** self-driving, self-securing, self-repairing. Workload types: **ATP** (OLTP), **ADW** (analytics), JSON, APEX.
  - Deployment: **Serverless** (shared Exadata) vs **Dedicated** (your own Exadata infra).
  - Auto-scaling of ECPUs, automatic backups (60-day default retention), **Autonomous Data Guard** (local and cross-region standby), private endpoint in your VCN, wallet-based connection (mTLS) or TLS.
- **Exadata Database Service:** on Dedicated Infrastructure (in OCI), on **Exascale**, or **Exadata Cloud@Customer** (in customer DC, for data-residency needs; relevant for Indian BFSI clients).
- **MySQL HeatWave** and **PostgreSQL** managed services exist; mention them for non-Oracle workloads.
- **Data Guard modes:** Maximum Protection (zero data loss, sync), Maximum Availability (sync, falls back), Maximum Performance (async, default for cross-region).
- **Switchover** = planned, no data loss. **Failover** = unplanned.
- **Security:** TDE on by default in OCI, **Data Safe** for assessment, user risk, auditing, data masking; **Database Vault**.
- Honest positioning: "I provision and manage the infra side: shapes, networking, backups, Data Guard, private endpoints, access. Schema and SQL tuning are owned by DBAs, and I work closely with them."

### 4.8 IAM and security
- **Identity Domains** (replaced IDCS): users, groups, MFA, SSO, federation (Azure AD/Entra ID, Okta via SAML), password policies, sign-on policies. Types: Free, Oracle Apps, Premium, External.
- **Policy syntax:**
  ```
  Allow group <domain>/<group> to <verb> <resource-type> in compartment <name> where <condition>
  ```
  - Verbs: `inspect` < `read` < `use` < `manage`.
  - Resource families: `all-resources`, `virtual-network-family`, `instance-family`, `volume-family`, `object-family`, `database-family`, `cluster-family`.
  - Examples:
    ```
    Allow group NetAdmins to manage virtual-network-family in compartment Network
    Allow group AppDevs to use instance-family in compartment App-UAT
    Allow dynamic-group fn-dg to manage objects in compartment Finance where target.bucket.name='cost-reports'
    Allow group Auditors to read all-resources in tenancy
    ```
  - Policies attached at a compartment apply to it **and all child compartments**.
- **Dynamic groups + instance/resource principals:** let VMs, Functions, OKE workloads call APIs without keys.
- **Tag-based access control:** `where target.resource.tag.Project.Env='Prod'`.
- **Security services:**
  - **Cloud Guard:** detects misconfigurations and threats (detector and responder recipes, targets on compartments).
  - **Security Zones:** prevent bad configs (e.g. no public buckets, must use CMK).
  - **Vault:** KMS keys (software or HSM-protected), secrets; customer-managed keys for block, object, DB.
  - **Vulnerability Scanning Service**, **Bastion**, **WAF**, **Network Firewall** (Palo Alto-based), **Certificates**.
  - **Audit service:** logs every API call; retention up to 365 days (set at tenancy).
- **CIS OCI Foundations Benchmark**, plus OCI **CIS Landing Zone** (Terraform-based, Oracle-provided): mention you've remediated CIS findings and used Prisma Cloud CSPM.
- **Compliance angle (your strength):** RBI cyber-security framework, data localization (Mumbai/Hyderabad regions), PCI DSS segmentation, ISO 27001 evidence collection.

### 4.9 High availability, DR, backup, BCP
- **Terms:** **RTO** = how long to recover; **RPO** = how much data you can lose.
- **HA within a region:** multiple instances across **FDs** (and ADs in multi-AD regions), LB in front, DB with Data Guard/RAC, FSS/Object Storage are already redundant.
- **DR patterns (cost vs speed):**

| Pattern | Description | RTO/RPO |
|---|---|---|
| Backup & restore | backups copied cross-region; rebuild on disaster | hours / hours |
| Pilot light | DB replicated live; app compute off or minimal | tens of minutes–hours |
| Warm standby | scaled-down full stack running in DR | minutes |
| Active-active | both regions serve traffic | near zero |

- **OCI tools for DR:** cross-region volume group replication, Object Storage replication, FSS replication, Data Guard / Autonomous Data Guard, DNS steering policy failover, Terraform to rebuild, and **Full Stack Disaster Recovery (FSDR)**: DR protection groups in each region, generated DR plans (switchover/failover), prechecks, custom steps.
- **DR drill steps:** announce change → stop app in primary → DB switchover → bring up compute in DR → switch DNS/LB → validate → document RTO/RPO achieved → switch back.

### 4.10 Migration and modernization
- **6 Rs:** Rehost, Replatform, Refactor, Repurchase, Retire, Retain.
- **Phases:** Assess → Plan → Landing zone → Migrate (waves) → Validate → Cutover → Hypercare → Optimize.
- **OCI tools:**
  - **Oracle Cloud Migrations (OCM):** discover and migrate VMware VMs / AWS EC2 to OCI compute.
  - **Oracle Cloud VMware Solution (OCVS):** lift-and-shift VMware as-is.
  - **Zero Downtime Migration (ZDM):** automates Oracle DB migration (physical via RMAN/Data Guard, or logical via Data Pump/GoldenGate).
  - **Database Migration service (DMS):** managed, built on ZDM/GoldenGate.
  - **GoldenGate:** near-zero-downtime replication, also cross-DB-engine.
  - **Data Transfer appliance/disk:** for large offline data.
  - Manual: image export/import (QCOW2/VMDK), `rsync`, `rclone`, `oci os object bulk-upload`.
- **Non-Oracle workloads:** Windows/Linux VMs (custom image import or OCM), SQL Server on compute, MySQL → HeatWave, containers → OKE.
- **Modernization:** monolith on VMs → containers on **OKE**, serverless with **Functions**, API Gateway, Streaming, managed DBs. Your OKE + Karpenter + Functions work is real proof here.

### 4.11 Monitoring and logging
- **Monitoring:** metrics by namespace (`oci_computeagent`, `oci_lbaas`, `oci_blockstore`...), **MQL** queries like `CpuUtilization[1m].mean() > 80`, **alarms** → **Notifications** topics (email, Slack, PagerDuty, Functions, HTTPS).
- **Logging:** service logs (VCN flow, LB access/error, Object Storage), custom logs (via the agent), audit logs. **Log groups** per compartment.
- **Connector Hub** (formerly Service Connector Hub): move logs/metrics to Object Storage, Streaming, Functions, Logging Analytics, or a SIEM.
- **Logging Analytics**, **APM** (traces), **Ops Insights** (capacity/SQL insights), **Stack Monitoring**.
- **Third party:** SumoLogic (on your resume), Prometheus/Grafana (your OKE work).

### 4.12 Terraform and OCI Resource Manager (ORM)
- **Terraform basics:** `init` → `plan` → `apply` → `destroy`; `state` holds real-world mapping. Use a **remote backend** (OCI Object Storage via S3-compatible API or native `oci` backend) with locking, never local state for teams.
- **OCI provider auth:** API key (user OCID, fingerprint, private key), **instance principal**, resource principal, security token.
- **Good practice:** modules (network, compute, iam), variables + `tfvars` per env, `for_each` over `count` for stable addressing, `terraform import` / import blocks for existing resources, `lifecycle { prevent_destroy = true }` on critical resources, code in Git with PR review.
- **Drift:** someone changes console → `terraform plan` shows the diff → either codify the change or re-apply.
- **Resource Manager:** managed Terraform in OCI. **Stacks** (from zip, Git via config source provider, template, or **existing compartment** to generate code), **jobs** (plan / apply / destroy / import state), **drift detection**, state stored and locked by OCI, private templates, private endpoints for reaching private resources.
- **Sample snippet (be able to write this on a whiteboard):**
  ```hcl
  resource "oci_core_vcn" "app" {
    compartment_id = var.compartment_ocid
    cidr_blocks    = ["10.10.0.0/16"]
    display_name   = "app-vcn"
    dns_label      = "appvcn"
  }

  resource "oci_core_subnet" "private_app" {
    compartment_id             = var.compartment_ocid
    vcn_id                     = oci_core_vcn.app.id
    cidr_block                 = "10.10.1.0/24"
    display_name               = "private-app"
    prohibit_public_ip_on_vnic = true
    route_table_id             = oci_core_route_table.private.id
  }
  ```

### 4.13 Linux / Windows admin (quick recall)
- **Linux:** `df -h`, `lsblk`, `growpart` + `xfs_growfs` / `resize2fs` after block resize, `iscsiadm` attach commands, `/etc/fstab` with `_netdev,nofail` for iSCSI volumes, `systemctl`, `journalctl -u`, `ss -tulnp`, `firewall-cmd --list-all`, `top`/`vmstat`/`iostat`, `dnf`/`yum update`, SELinux (`getenforce`), `oci-utils`.
- **Serial console connection** for a VM that won't boot or lost SSH (fix fstab, sshd config).
- **Windows:** RDP, disk management for extending volumes, Windows Update, event viewer, Windows firewall; OCI Windows images include licence cost.

---

## 5. Scenario / design questions (L2 round)

**Q1. Design a 3-tier web app on OCI for a bank, highly available and secure.**

- Compartments: Network, Security, App-Prod, DB-Prod. IAM least privilege, MFA, federation.
- Hub VCN (firewall, bastion) + Prod spoke VCN via DRG. FastConnect + VPN backup to DC.
- Public subnet: only the LB (+ WAF). Private app subnet: instance pool across 3 FDs with autoscaling. Private DB subnet: ExaDB or Base DB with Data Guard (or ADB with private endpoint).
- NSGs: LB-NSG → App-NSG on 8080 → DB-NSG on 1521. No public IPs on app/DB.
- Service Gateway for Object Storage backups. NAT for OS patches.
- Vault CMK for volumes/DB/buckets; Cloud Guard + Security Zones; audit logs to SIEM via Connector Hub.
- DR in Hyderabad: Data Guard standby, volume replication, Terraform for app tier, DNS steering failover, FSDR plan.
- Monitoring alarms, budgets, tags for cost.

**Q2. Customer wants to migrate 50 VMs and a 5 TB Oracle DB from on-prem with under 1 hour of downtime.**
Assess and group into waves → landing zone → FastConnect (bandwidth for 5 TB) → VMs via OCM (or image import) → DB via ZDM physical online / Data Guard: standby in OCI synced in advance, cutover = switchover (minutes) → test → DNS cutover → hypercare. Rollback: keep on-prem as standby (reverse Data Guard).

**Q3. A private instance can't reach the internet for patching.**
NAT gateway exists? Subnet route table has `0.0.0.0/0 → NAT`? Security list/NSG egress allows 443/80? OS proxy/DNS resolution (`/etc/resolv.conf`, VCN resolver 169.254.169.254)? Alternative: OS Management Hub or a Service Gateway route to OSN for Oracle yum mirrors.

**Q4. Users in one compartment can see but not start instances.**
Policy has `inspect`/`read` instead of `use instance-family`; or policy is on the wrong compartment; or user isn't in the group / wrong identity domain; check `where` conditions.

**Q5. A block volume is full on a prod DB server.**
Resize volume online in the console → run the rescan commands → grow partition/filesystem. Longer term: alarm at 80% disk via agent metrics, and review data growth/archiving.

**Q6. Cost has jumped 30% this month. What do you do?**
Cost Analysis by service/compartment/tag → find spikes (idle large shapes, unattached volumes, old backups, egress, LB bandwidth) → rightsizing (Cloud Advisor), stop non-prod at night (schedules), lifecycle policies to Archive, Flex shapes, preemptible for batch. Budgets with alerts and quotas to prevent repeats. *(Mention your FOCUS cost-report automation.)*

**Q7. VPN tunnel flaps.**
Check IKE/IPSec params and lifetimes match, DPD settings, CPE NAT-T, BGP timers, ISP packet loss, one tunnel up is fine (redundancy). Long-term: FastConnect.

**Q8. Client team changed infra through the console and Terraform plan now wants to destroy things.**
Don't apply. Review the plan, `terraform import` or update code to match, use ORM drift detection, enforce "no console changes in prod" via IAM (read-only console, CI/CD-only apply).

**Q9. Make an app comply with PCI DSS on OCI.**
Separate compartment/VCN for the cardholder data environment, strict NSGs, WAF, CMK encryption, Data Safe, Cloud Guard, logging retained, MFA, vulnerability scanning, quarterly access reviews, documented evidence. *You've faced PCI DSS audits at BFL: say so.*

---

## 6. Consulting / behavioural questions

| Question | Angle to take |
|---|---|
| Why Capgemini? | Multi-client exposure, larger OCI practice, cert and learning programs, grow from operator to architect/consultant. |
| Why leave BFL so soon (joined 08/2025)? | Not running away; the consultant role gives breadth across industries and migration projects. Recognised at BFL (3× Employee of the Month), leaving on good terms. |
| Conflict with a stakeholder | App team wanted public IPs/open ports → explained the risk + audit finding, offered Bastion/LB alternative, delivered on time, everyone agreed. |
| Handling a production outage | Communicate early, contain, restore service first, then RCA, permanent fix, update runbook. |
| Explaining tech to a non-technical client | Translate to risk, cost and timelines; use one diagram. |
| Mentoring juniors | Runbooks, pairing on changes, reviewing Terraform PRs. |
| Weakness | "Security is my second strength after infra; I'm closing the gap with a security certification and hands-on CIS/Prisma work." |
| Where in 3–5 years | OCI solution architect leading migration programs; OCI Architect Professional cert. |

---

## 7. Questions to ask them

1. Which clients or industries will this role mostly support (BFSI, telecom, manufacturing)?
2. Is the work more greenfield implementation/migration or managed operations?
3. What does the OCI practice team look like in Mumbai, and how is work split onsite vs remote?
4. Which tools are standard here: Terraform with ORM, CI/CD for IaC, a specific landing-zone template?
5. How does Capgemini support OCI professional certifications?
6. What would success look like in the first 90 days?

**HR prep:** know your current CTC, expected CTC (with justification: 5 years, multi-cloud certs, OKE + security/compliance), notice period and buyout possibility, Mumbai/hybrid comfort from Pune.

---

## 8. Last-30-minutes cheat sheet

- **Region/AD/FD:** Mumbai and Hyderabad are single-AD → use 3 FDs + cross-region DR.
- **Gateways:** IGW (public), NAT (out only), SGW (Oracle services privately), DRG (on-prem / VCNs / regions), LPG (legacy same-region peering).
- **SL vs NSG:** subnet vs VNIC; both allow-only; stateful by default; NSG can reference NSG.
- **LB vs NLB:** L7 features/SSL termination vs L4 fast, preserves client IP.
- **VPN:** 2 IPSec tunnels, static/BGP, UDP 500/4500. **FastConnect:** BGP, private/public virtual circuits, 1–400 Gbps.
- **Block VPU:** 0 / 10 / 20 / 30–120. Volume groups = consistent multi-volume backups.
- **Object tiers:** Standard / Infrequent Access / Archive (restore before read). Retention rules = WORM.
- **FSS:** NFSv3, mount target, export options, ports 111 + 2048–2050.
- **ADB:** Serverless vs Dedicated; ATP/ADW; Autonomous Data Guard; private endpoint.
- **Data Guard:** Max Protection / Availability / Performance; switchover vs failover.
- **Policy:** `Allow group X to <inspect|read|use|manage> <resource> in compartment Y where ...`
- **Security stack:** Cloud Guard, Security Zones, Vault, WAF, Bastion, Network Firewall, Data Safe, VSS, Audit.
- **DR:** RTO vs RPO; backup-restore → pilot light → warm standby → active-active; FSDR orchestrates.
- **Migration:** 6 Rs; OCM (VMs), OCVS (VMware), ZDM/DMS/GoldenGate (DB).
- **Terraform:** remote state with locking, modules, import, drift; ORM stacks/jobs/drift detection.
- **Monitoring:** MQL → alarm → Notifications; Connector Hub → Object Storage/SIEM.

**Mindset:** Answer in structure (*what it is → when to use → how I used it at BFL/TCS*). If you don't know, say "I haven't worked hands-on with that; here's how I'd approach it" rather than guessing. Pick your own experience over textbook answers every time.

All the best, Ganesh! 🚀
