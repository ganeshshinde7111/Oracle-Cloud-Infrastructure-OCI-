# Deloitte Oracle PaaS Admin – Consultant (Managed Services) | Interview Q&A Guide

**Candidate:** Ganesh Shinde | **Requisition:** 368332 | **Role:** Oracle PaaS Admin – Consultant, Managed Services (Enterprise Performance)

> How to use this file: read each answer aloud once. For scenario questions, practise the **structure** (Scope → Isolate → Evidence → Fix → Communicate → Prevent) rather than memorising words. Where you see *"Your example"*, plug in a real BFL story.

---

## Table of Contents
1. [Part 1 – OCI Core: Networking, IAM, Monitoring](#part-1--oci-core-networking-iam-monitoring)
2. [Part 2 – OIC, SOA, VBCS, API Gateway](#part-2--oic-soa-vbcs-api-gateway)
3. [Part 3 – ATP/ADW, DBCS, Patching, Environments, SRs](#part-3--atpadw-dbcs-patching-environments-srs)
4. [Part 4 – Fusion Reporting, Web Services, ITIL Operations](#part-4--fusion-reporting-web-services-itil-operations)
5. [Part 5 – Hands-on Automation & Behavioral](#part-5--hands-on-automation--behavioral)
6. [Quick Revision Cheat Sheet](#quick-revision-cheat-sheet)

---

# Part 1 – OCI Core: Networking, IAM, Monitoring

## 1A. Theory Questions

### Q1. Security List vs NSG — which do you use for an ADB private endpoint and why?

**Answer:**

| Aspect | Security List (SL) | Network Security Group (NSG) |
|---|---|---|
| Scope | Applied to a **subnet** – every VNIC in the subnet gets the rules | Applied to **individual VNICs / resources** |
| Source/destination | CIDR or service only | CIDR, service, **or another NSG** |
| Limit | Up to 5 SLs per subnet | Up to 5 NSGs per VNIC |
| Best for | Broad, subnet-wide baseline rules | Fine-grained, application-tier rules |

For an **ADB private endpoint I use an NSG**, because:
1. The ADB private endpoint is a VNIC — attaching an NSG gives rules for *only that database*, not every resource in the DB subnet.
2. I can write `source = NSG-App-Tier`, `TCP 1522` instead of hardcoding CIDRs. If the app tier scales or moves subnets, the rule still works.
3. Different ADBs (Prod ATP vs Reporting ADW) in the same subnet can get different access rules.
4. Easier audits — the NSG name documents intent (`nsg-atp-prod-db`).

If both an SL and NSG apply, traffic is allowed if **either** allows it (union of rules), so I keep subnet SLs minimal and put real rules in NSGs.

---

### Q2. How does a private-subnet resource reach Object Storage without internet?

**Answer:** Through a **Service Gateway**.

- Create a Service Gateway in the VCN with the service CIDR label **"All <region> Services in Oracle Services Network"** (or just Object Storage).
- In the private subnet's route table add: `Destination = All ap-mumbai-1 Services in OSN → Target = Service Gateway`.
- Security list / NSG egress: allow HTTPS 443 to the same service CIDR label.
- Traffic stays on Oracle's backbone – never touches the internet – and no public IP is needed.

Additional control: use an **IAM policy with a `request.vcn.id` or network-source condition** so the bucket can only be accessed from that VCN (private access pattern). This is also the path ADB, OIC private endpoint subnets, and Functions use to reach Oracle services.

*Your example:* the cost-report copy Functions access Object Storage buckets through the Service Gateway from private subnets.

---

### Q3. Explain inspect / read / use / manage with a PaaS example.

**Answer:** Verbs are cumulative – each includes the previous ones.

| Verb | Meaning | ADB example |
|---|---|---|
| **inspect** | List resources, see metadata only (no content) | See ADB names/OCIDs in a list |
| **read** | inspect + get details/contents | View ADB details, metrics, connection strings |
| **use** | read + work with existing resource, but not create/delete | Start/stop, download wallet, update some settings (varies per resource type) |
| **manage** | Full control incl. create, delete, move | Provision / terminate ADB, change ECPU, move compartment |

Example policies:
```
Allow group L1-Support  to read   autonomous-database-family in compartment DB-Prod
Allow group DBA-Team    to use    autonomous-database-family in compartment DB-Prod
Allow group Cloud-Admin to manage autonomous-database-family in compartment DB-Prod
```
In managed services I give **L1 read**, **L2 use**, and **manage only to the admin/change group**, following least privilege. Exact permissions under `use` differ per service, so I check the service's policy reference before assigning.

---

### Q4. What is a dynamic group? How would API Gateway invoke a Function securely?

**Answer:** A **dynamic group** is a group of **OCI resources** (not users) defined by **matching rules** (resource type, compartment, tags, instance OCID). Members authenticate using **instance principal** or **resource principal** – no API keys or passwords stored.

**API Gateway → Function:**
1. Dynamic group `apigw-dg`:
   ```
   ALL {resource.type = 'ApiGateway', resource.compartment.id = 'ocid1.compartment.oc1..aaa...'}
   ```
2. Policy:
   ```
   Allow dynamic-group apigw-dg to use functions-family in compartment PaaS-Prod
   ```
3. Deployment route backend type = `ORACLE_FUNCTIONS_BACKEND` with the function OCID.
4. Network: gateway subnet needs route to the Functions service (Service Gateway) and the function's subnet reachable.
5. Add authentication at the gateway (JWT / custom authorizer) so only valid clients call it.

The same pattern applies to Functions writing to Object Storage (dynamic group of `fnfunc` resources + `manage objects` policy) — exactly what the cost-report automation uses.

---

### Q5. Difference between OCI IAM policies and OIC application roles?

**Answer:**
- **OCI IAM policies** control the **OCI control plane** – what you can do to the OIC *instance as a cloud resource*: create, delete, start/stop, scale message packs, configure network access, custom endpoint. Example: `Allow group OIC-Admins to manage integration-instances in compartment PaaS-Prod`.
- **OIC application roles** (assigned in the **Identity Domain** under the OIC instance's application) control the **OIC data plane** – what you can do *inside* the OIC designer/runtime:
  - `ServiceAdministrator` – full admin in OIC (settings, certificates, agents)
  - `ServiceDeveloper` – build/activate integrations
  - `ServiceDeployer` – import/deploy/activate
  - `ServiceMonitor` – monitoring, resubmit errors
  - `ServiceUser` / `ServiceViewer` – limited/read access
  - `ServiceInvoker` – invoke integration endpoints (used for integration/API users)

Classic support ticket: "User can see the instance in the OCI console but gets 403 in the designer" → IAM policy exists, **application role missing**.

---

### Q6. How do you resolve an ADB private endpoint hostname from on-prem?

**Answer:** ADB private endpoints have hostnames like `xxxx.adb.ap-mumbai-1.oraclecloud.com` that resolve to a **private IP only inside the VCN's private DNS view**.

Steps:
1. In the VCN's **DNS resolver**, create a **Listening Endpoint** in a private subnet (gets a private IP).
2. On on-prem DNS servers, create a **conditional forwarder** for `adb.ap-mumbai-1.oraclecloud.com` (and `oraclecloud.com` sub-zones as needed) → the listening endpoint IP.
3. Ensure connectivity (FastConnect/IPSec via DRG) and security rules allow **UDP/TCP 53** from on-prem DNS servers to the listener.
4. For the reverse (OCI resolving on-prem names), create a **Forwarding Endpoint** + resolver rules pointing to on-prem DNS.
5. Validate: `nslookup <adb-host>` from on-prem should return the private IP; then `tnsping`/`sqlplus` on 1522.

Common mistake: resolving to the public IP → connection refused because the ADB has no public endpoint.

---

### Q7. How do you give an auditor read-only access to everything?

**Answer:**
```
Allow group Auditors to inspect all-resources in tenancy
Allow group Auditors to read   audit-events   in tenancy
Allow group Auditors to read   all-resources  in tenancy   (only if they need details/config)
```
Considerations:
- `inspect` is safest (metadata only). `read` exposes object contents in buckets, secrets metadata, etc. – so for `read`, scope carefully or explicitly exclude sensitive families (e.g., avoid `read objects` / `read secret-bundles`).
- Add MFA requirement via Identity Domain sign-on policy.
- Time-bound: remove from group after audit; track via OAG/access-review campaign.
- Cloud Guard and CIS benchmark reports can be shared as evidence instead of broad access.

*Your example:* CIS remediation and OAG access review campaigns at BFL.

---

### Q8. What is a tag default and why does it matter in managed services?

**Answer:** A **tag default** automatically applies a **defined tag** (e.g., `Operations.CostCenter`, `Operations.CreatedBy = ${iam.principal.name}`, `Operations.CreatedOn = ${oci.datetime}`) to every resource created in a compartment. It can be made **required** so users must enter a value.

Why it matters:
1. **Cost allocation** – chargeback per client/app/env in cost reports (FOCUS / usage reports).
2. **Ownership** – who created it, which app – speeds up incident routing.
3. **Automation** – scripts filter by `env=nonprod` to stop ADB/OIC after hours.
4. **Governance** – tag-based IAM policies (`where target.resource.tag.Operations.Env = 'dev'`).
5. **Inventory accuracy** – *Your example:* the resource inventory script (`ALL_RESOURCE_APP_NAME_V2`) mapping resources to application names.

---

## 1B. Scenario / Practical Questions

### S1. OIC can't connect to an on-prem SQL Server. How do you troubleshoot?

**Answer (structured):**
1. **Scope:** One integration or all using the agent? Since when? Any change (password rotation, firewall, OIC update)?
2. **Agent status:** OIC → Settings → Agents → agent group shows agent *Active* with a recent heartbeat? If not:
   - Check the agent process on the host (`ps -ef | grep agent`), restart if down.
   - Agent log `<agent_home>/logs/` – look for 401 (agent credentials/app role), SSL, proxy errors.
   - Outbound HTTPS 443 from agent host to OIC URL and Identity Domain URL: `curl -v https://<oic-host>`.
   - Proxy settings in `InstallerProfile.cfg`.
   - Java version supported, disk space OK.
3. **DB reachability from agent host:** `nc -zv sqlhost 1433` / telnet; Windows firewall; SQL Server listening on TCP.
4. **Connection config:** Test connection in OIC; hostname/port/DB name; credentials expired or account locked; SQL Server authentication mode.
5. **Evidence:** screenshot of test connection error, agent log snippet, timestamps.
6. **Fix & prevent:** restart agent / fix firewall / update password; add a **second agent** in the same group for HA; set alerting on agent heartbeat; document in runbook.

---

### S2. App in VCN times out on ADB port 1522.

**Answer:** A **timeout** (vs "connection refused") almost always means **network path/security** is blocking.
1. **ADB state:** `AVAILABLE`? Not stopped/under maintenance.
2. **DNS:** from the app host, `nslookup <adb-host>` → private IP of the endpoint? If public IP → DNS issue.
3. **NSG on ADB private endpoint:** ingress TCP 1522 from app subnet CIDR/NSG.
4. **App side:** egress rules on the app's SL/NSG allow 1522 to DB subnet.
5. **Route tables:** if app and DB are in different VCNs → DRG/LPG routes on both sides.
6. **Test:** `nc -zv <private-ip> 1522`.
7. **If public endpoint:** ADB **ACL** includes the app's NAT/public IP or VCN.
8. **TLS mode:** if mTLS required, app needs the wallet; if walletless TLS, connection string must use TLS and ACL/private endpoint must be configured.
9. **Recent changes:** check Audit logs for `UpdateNetworkSecurityGroupSecurityRules`, `UpdateAutonomousDatabase`.

---

### S3. User sees OIC in console but gets 403 in designer.

**Answer:**
- The **OCI IAM policy** lets them see/manage the instance, but the **OIC application role** is missing.
- Fix: Identity Domain → Oracle Cloud Services → select the OIC instance app → **Application roles** → assign `ServiceDeveloper` (or appropriate role) to the user/group.
- Ask user to sign out/in (token refresh).
- Prefer assigning roles to **groups** (e.g., `OIC-Developers`) rather than individual users, and track through access governance / ticket approval.
- Also check: the user is in the correct **identity domain** (Default vs a custom domain).

---

### S4. Design network isolation for Dev/Test/Prod PaaS.

**Answer:**
```
Tenancy
├── Network (compartment)       – Hub VCN, DRG, FastConnect, DNS resolvers, firewall
├── PaaS-Prod                   – Prod VCN (spoke): OIC PE subnet, API GW subnet, app subnet
├── PaaS-NonProd                – NonProd VCN (spoke): Dev & Test subnets
├── DB-Prod / DB-NonProd        – ADB/DBCS private endpoints
└── Security                    – Vault, Cloud Guard, Logging
```
Key points:
1. **Hub-and-spoke** via DRG; prod and non-prod VCNs **cannot route to each other** (DRG route tables/import distributions restrict it).
2. **Separate compartments** per environment so IAM is simple: developers `manage` in NonProd, only `read` in Prod.
3. **Private endpoints** for ADB and OIC; only API Gateway / Load Balancer public, behind **WAF**.
4. **NSGs per tier** (api, app, db); least-privilege ports.
5. **Separate Identity Domain groups** per environment; break-glass admin in Prod.
6. **Tagging** (`Env`, `App`, `CostCenter`) + budgets per compartment.
7. **Logging & Cloud Guard** enabled per compartment; audit logs retained 365 days.
8. **DR**: mirror Prod in Hyderabad (ADB cross-region standby, OIC DR, Terraform for infra).

---
# Part 2 – OIC, SOA, VBCS, API Gateway

## 2A. OIC – Theory

### Q1. OIC Gen2 vs Gen3 – what changed?

**Answer:**
| Area | Gen2 | Gen3 |
|---|---|---|
| Platform | Older architecture, IDCS-based | Rebuilt on OCI-native, Kubernetes-based infrastructure |
| Identity | IDCS | OCI **Identity Domains** |
| Organisation | Packages | **Projects** (integrations, connections, lookups, deployments grouped; RBAC per project) |
| Monitoring | Tracking/monitoring pages | New **Observability** dashboards, better search, activity stream |
| Networking | Agent for private access | Agent **and private endpoint** into your VCN for private resources |
| Other | – | Built-in **File Server**, improved B2B, updated DR options, faster runtime |

Oracle migrated customers from Gen2 to Gen3 with an upgrade process (pre-checks, scheduled window). In interview, say you understand the upgrade needed validation of connections, agents, and endpoints afterwards.

---

### Q2. When do you need a Connectivity Agent vs a private endpoint?

**Answer:**
- **Private endpoint (Gen3):** OIC gets a network path **into your OCI VCN subnet**. Use for resources **inside OCI** (ADB private endpoint, DBCS, private REST services on OKE/compute), or on-prem systems **reachable from that VCN via DRG/FastConnect**. No agent to maintain. Only works for adapters that support private endpoint connectivity (REST, SOAP, DB adapters, FTP etc. – check support list).
- **Connectivity Agent:** a Java process installed **on a host inside the private network** (on-prem or OCI VM). It makes **outbound HTTPS 443** calls to OIC, polls for work, and executes calls locally. Use when:
  - The target is on-prem and there's no VCN connectivity, or
  - The adapter only supports agent-based connectivity (e.g., some on-prem apps like E-Business Suite, file systems on a local server), or
  - Security teams don't allow inbound paths.

Rule of thumb: **OCI-hosted private resources → private endpoint; on-prem-only reachable resources → agent.**

---

### Q3. How do you make the Connectivity Agent highly available?

**Answer:**
1. Install **two (or more) agents on separate hosts** registered to the **same agent group**. OIC distributes requests; if one is down the other picks up.
2. Place hosts in different fault domains/availability zones or data-centre racks.
3. Run the agent as a **service** (systemd / Windows service) with auto-restart.
4. Monitor: agent heartbeat in OIC, host monitoring (CPU/memory/disk), alert when an agent goes offline.
5. Keep Java and OS patched; agent auto-upgrades after OIC updates – verify after quarterly updates.
6. Size memory (heap) for payload volume; large payloads → tune.

---

### Q4. How is OIC billed, and how would you reduce cost in non-prod?

**Answer:**
- Billed by **message packs per hour** (instance is sized by number of message packs). Messages are counted per trigger/invoke based on payload size (in chunks). BYOL packs cover more messages per pack than license-included.
- Exceeding capacity → throttling (HTTP 429).

Cost reduction:
1. **Stop non-prod instances** off-hours/weekends via OCI CLI/Functions on a schedule (`oci integration integration-instance stop`).
2. Right-size message packs – review billable message metrics monthly.
3. Use BYOL if the client has on-prem SOA licences.
4. Reduce unnecessary polling/scheduled integrations in non-prod; lower frequency.
5. Avoid large payloads unnecessarily passing through OIC (use stage file/streaming, or direct file transfer).
6. Consolidate small Dev/Test instances where acceptable.

---

### Q5. How do you promote integrations from Dev to Prod? What must you reconfigure after import?

**Answer:**
Methods:
- Export **.iar** (single integration), **.car** (package), or **project export** (Gen3) → import into target.
- Or automate via **OIC REST APIs** in a CI/CD pipeline (export/import/activate), with artifacts versioned in Git.
- Oracle's **OCI DevOps / VB Studio** pipelines can orchestrate.

After import, reconfigure:
1. **Connections** – endpoints, credentials, security policy, certificates (connections are imported without passwords/with Dev values).
2. **Agent group** assignment for target environment.
3. **Lookups** with environment-specific values.
4. **Schedules** for scheduled integrations.
5. **Tracking/trace level** (production = minimal).
6. Activate, then run a **smoke test**.

Process: change ticket, UAT sign-off, migration checklist, rollback = re-import previous version.

---

### Q6. What are tracking fields and why are they mandatory in managed services?

**Answer:**
- **Tracking fields (business identifiers)** are up to three payload values (e.g., `InvoiceNumber`, `SupplierId`, `PONumber`) marked in the integration; one is primary.
- They appear in monitoring, so support can **search an instance by business key** instead of guessing by time.
- Why mandatory: business users raise tickets like "Invoice INV-1001 didn't reach ERP". With tracking fields, L1 finds the instance in seconds, checks status/error, and resubmits. Without them you're scanning thousands of instances – SLA breach risk.
- Best practice: enforce in code review / deployment checklist.

---

### Q7. Sync vs async integrations – which failed instances can you resubmit?

**Answer:**
- **Synchronous:** caller waits for response (request-response). Failures return a fault to the caller immediately; **cannot be resubmitted from OIC** – the calling system must retry.
- **Asynchronous (fire-and-forget, scheduled, event-driven):** OIC holds the message; failed instances are **recoverable** and can be **resubmitted** from the errors page (single or bulk), after fixing the root cause (e.g., target down, credential expired).
- Caution: before resubmitting, ensure the target isn't partially updated (idempotency) – otherwise duplicates.
- Sync integrations have execution time limits – long-running jobs should be designed async.

---

### Q8. How do you secure an OIC REST trigger exposed to an external partner?

**Answer:**
1. **API Gateway in front** – partner calls the gateway, not OIC directly; gateway does JWT validation/mTLS, rate limiting, IP-based controls; WAF for internet-facing.
2. **OAuth 2.0 client credentials** – partner gets a confidential application in the Identity Domain with `ServiceInvoker` scope; no basic-auth user passwords shared.
3. **Network allowlisting** on OIC (restrict to API Gateway / NAT IPs).
4. **TLS 1.2+**, custom endpoint with the company's certificate.
5. **Payload validation** – schema validation and size limits.
6. **Logging & monitoring** – gateway access logs, alerts on 4xx/5xx spikes.
7. **Secret rotation** – client secret rotation schedule tracked.

---

## 2B. OIC – Scenarios

### S1. ERP invoice integration started failing after the weekend.

**Answer:**
1. **Acknowledge** ticket; assess impact (month-end? volume?) → set priority.
2. **Change check:** Was there a **Fusion quarterly update**, OIC update, password rotation, certificate change, or client change over the weekend?
3. **Observability → Errors:** read the exact error.
   - `401 Unauthorized` → integration user password expired/locked → reset and update connection.
   - `403` → role removed from integration user in Fusion.
   - Schema/field error → quarterly update changed a service/field → regenerate/re-edit the adapter mapping in Dev, test, promote.
   - Timeout → Fusion slowness/maintenance.
4. **Test connection** for the ERP adapter.
5. **Fix** → **resubmit** failed async instances (check duplicates in ERP first using tracking field).
6. **Communicate** status to business; close with RCA.
7. **Prevent:** password non-expiry policy for integration users (per client policy) or rotation calendar; regression suite after each quarterly update; alert on error spikes.

---

### S2. OIC throttling errors (HTTP 429).

**Answer:**
- Cause: message consumption exceeds the provisioned **message packs** capacity per hour (or concurrency limits).
- Checks: Observability/metrics for billable messages trend; which integrations spiked (a loop? a scheduled integration misconfigured to run every minute? a partner retry storm?).
- Short-term: pause the offending scheduled integration; ask partner to back off; retry with exponential backoff.
- Fix: **scale message packs** (change request, cost approval), redistribute schedules, reduce payload size, batch records instead of one call per record.
- Prevent: alarm on message consumption threshold (e.g., 80%).

---

### S3. Agent shows offline.

**Answer:**
1. Log in to agent host – is the process running? Restart via service.
2. Check `agenthome/logs` for errors:
   - Connection refused/timeout to OIC → firewall/proxy change, outbound 443 blocked.
   - 401 → agent's credentials/OAuth client changed, or app role removed.
   - Certificate errors → proxy doing SSL inspection; import cert into agent's JDK trust store.
   - Upgrade failure after OIC update → reinstall/upgrade agent.
3. Host resources – disk full, memory.
4. Java version still supported.
5. After fix, verify heartbeat in OIC; resubmit failed instances.
6. Prevent: second agent in group (HA) + heartbeat alerting.

---

### S4. Partner reports intermittent 504s.

**Answer:**
- A **504 Gateway Timeout** = some gateway (API GW, LB, or OIC front end) waited for the backend longer than its timeout.
- Check:
  1. OIC instance duration for those calls – are sync integrations exceeding their time limit? Which step is slow (Fusion call, DB query)?
  2. API Gateway execution logs – backend read timeout value in route.
  3. Target system performance at those times (month-end batch?).
- Fix:
  - Redesign as **async**: accept request, return 202 + correlation ID; process in background; callback or status polling endpoint.
  - Tune slow queries/services; increase timeouts only where reasonable.
  - Parallelise calls in the integration where possible.
- Communicate expected behaviour to partner (retry with backoff, idempotency key).

---

## 2C. SOA & VBCS

### Q1. What is the dehydration store? Why does it need purging?

**Answer:**
- The **dehydration store** is the **SOAINFRA schema** in the database where SOA Suite persists composite instance state, audit trails, faults, and messages – especially for long-running/async BPEL processes (so they survive restarts).
- Why purge: it grows continuously; large tables slow down EM console queries, instance processing, and backups; tablespace can fill → SOA outage.
- How: Oracle-provided **purge scripts** (`soa.delete_instances`, parallel purge), or **Auto Purge** configured in EM; keep retention (e.g., 30 days) as per client's audit needs; partitioning for high volumes; monitor tablespace growth.

---

### Q2. How do you deploy a SOA composite without downtime?

**Answer:**
- SOA supports **composite revisions**: deploy the new version (e.g., `1.1`) alongside the existing `1.0`.
- Mark the new revision as **default** – new instances go to 1.1; in-flight instances continue on 1.0 until complete.
- Then **retire** (and later undeploy) 1.0 once in-flight instances finish.
- Deployment via EM, WLST (`sca_deployComposite`), or Maven in CI/CD, using **config plans** for environment-specific endpoints.
- Clustered managed servers → deployment is cluster-wide without restarts.

---

### Q3. Managed server in ADMIN/FAILED state after restart.

**Answer:**
- **ADMIN state** = server started but some application/resource failed to deploy; **FAILED** = health check failed.
- Checks:
  1. `<domain>/servers/<ms>/logs/<ms>.log` and `.out` for exceptions.
  2. **Datasource connectivity** – DB down, SOAINFRA password expired, max sessions reached → datasource fails → SOA infra app fails → ADMIN state.
  3. `boot.properties` credentials correct.
  4. JMS persistent stores (file store corrupted/locked, disk full).
  5. Memory (OOM), stuck threads.
  6. Port conflicts.
- Fix root cause, then resume server (`Resume` in console) or restart.
- Prevent: DB password policy for schema users, disk monitoring, heap tuning.

---

### Q4. How does a VBCS app call Fusion REST APIs as the logged-in user?

**Answer:**
- Configure a **service connection** to the Fusion REST endpoint with authentication **"Oracle Cloud Account"** / **propagate current user identity** (user assertion), when VB and Fusion share the same identity domain / trust (SSO).
- VB passes the user's identity, so Fusion applies that user's **roles and data security** – a user only sees what they're permitted to see.
- Alternatives: OAuth user assertion or OAuth 2.0 with token relay; Basic auth with a fixed integration user only for non-user-specific data.
- Admin tasks: ensure trust configured between identity domains, correct roles, CORS/proxy setup.

---

### Q5. How do you handle CORS errors in VBCS?

**Answer:**
- CORS error = browser blocks a cross-origin call because the backend didn't return `Access-Control-Allow-Origin` for the VB origin.
- Options:
  1. Use the **VB proxy** for the service connection (calls go server-side through VB, bypassing browser CORS).
  2. Configure **CORS on the backend** (e.g., API Gateway CORS policy, Fusion "Allowed Origins" setting, OIC CORS allow list) to include the VB domain.
- Check the browser dev tools network tab for the preflight `OPTIONS` response.

---

## 2D. API Gateway

### Q1. Where does API GW live in your network design, and how does it reach private backends?

**Answer:**
- API Gateway is deployed **into a subnet** (regional). Public GW → public subnet (has public IP); private GW → private subnet (internal consumers only).
- It reaches private backends because it has a **private IP in the VCN**: routes + NSG/SL rules allow traffic from the gateway subnet to backend subnets (OKE ingress/LB, compute, OIC private access, Functions).
- For backends in another VCN/on-prem: route through DRG.
- Outbound to external IdP JWKS endpoints: need NAT Gateway from the gateway subnet.
- Typical: `Internet → WAF → Public API GW (public subnet) → private backends`.

---

### Q2. How would you protect a public API from abuse?

**Answer:**
1. **OCI WAF** in front – OWASP rules, bot protection, geo/IP blocks, rate rules.
2. **Authentication** – JWT (Identity Domain/Okta), custom authorizer function, or mTLS for B2B partners.
3. **Rate limiting** per client IP/key at the gateway.
4. **Usage plans + subscribers** – per-client quotas and API keys.
5. **Request validation** – header, query, body schema; max payload size.
6. **TLS only**, strong ciphers; custom domain with managed certificate.
7. **Logging/alerts** – access logs to Logging Analytics; alarm on 4xx/5xx spikes.
8. Backends private (no direct internet exposure).

---

### Q3. API returns 401 even with a valid token.

**Answer:**
Checklist:
1. **Issuer** (`iss`) in token exactly matches configured issuer (trailing slash matters).
2. **Audience** (`aud`) matches configured audience.
3. **JWKS URL** reachable from gateway – private gateway subnet needs **NAT Gateway** to reach public IdP; check execution logs for "unable to fetch keys".
4. **Clock skew** – token `nbf`/`exp` vs gateway time; allow small skew.
5. **Token header/scheme** – `Authorization: Bearer <token>` vs configured header.
6. Signing algorithm supported; key rotation at IdP with cached JWKS.
7. Enable **execution log at DEBUG** temporarily to see the exact reason.

---

### Q4. How do you debug a 502 from API GW?

**Answer:**
- **502 Bad Gateway** = gateway reached (or tried to reach) the backend but got an invalid response or couldn't connect.
- Steps:
  1. Execution logs at DEBUG – error detail (connection refused, TLS handshake failure, DNS failure).
  2. **Network**: gateway subnet → backend IP/port allowed by NSG/SL and route tables.
  3. **TLS**: backend certificate trusted by gateway (self-signed/internal CA → add CA bundle to gateway's trust store); hostname matches certificate.
  4. **DNS**: backend hostname resolvable from VCN.
  5. **Backend health**: service up? LB healthy backends? Function errors (check Function logs)?
  6. Response size/headers invalid.
- Fix and document in runbook.

---
# Part 3 – ATP/ADW, DBCS, Patching, Environments, SRs

## 3A. Theory

### Q1. ATP vs ADW – when to pick which? What are TP, TPURGENT, HIGH, MEDIUM, LOW?

**Answer:**
- **ATP (Autonomous Transaction Processing):** OLTP workloads – many short concurrent transactions (apps, OIC staging tables, APEX/VBCS backends). Row-store optimised; memory tuned for buffer cache.
- **ADW (Autonomous Data Warehouse):** analytics/reporting – large scans, aggregations, parallel queries. Columnar compression; memory tuned for parallel/joins. Good for BI, data marts.
- Mixed workloads can run on ATP too; choice is about the **default optimisation**.

**Predefined services (connection = consumer group):**
| Service | Priority/Parallelism | Concurrency | Use |
|---|---|---|---|
| **TPURGENT** (ATP only) | Highest priority, manual parallelism | High | Critical transactions |
| **TP** (ATP only) | High priority, no parallelism | High | Typical OLTP |
| **HIGH** | Highest resources, full parallelism | Low (few concurrent queries) | Big reports/batch |
| **MEDIUM** | Medium resources, moderate parallelism | Medium | Normal reporting |
| **LOW** | Lowest priority, no parallelism | Highest | Many small queries, background jobs |

Choosing the wrong service (e.g., a reporting tool using HIGH with 50 users) causes queuing – a common production issue.

---

### Q2. mTLS wallet vs TLS without wallet – prerequisites for walletless TLS?

**Answer:**
- **mTLS (default):** client needs a **wallet** (cwallet.sso, tnsnames.ora, sqlnet.ora) – both client and server authenticate via certificates.
- **TLS (walletless):** only server is authenticated via TLS; client uses a standard connection string – simpler for JDBC thin, .NET, Python drivers.
- **Prerequisites for TLS:** ADB must have **either an ACL (allowed IPs/VCNs) or a private endpoint** configured; then set **"Require mutual TLS authentication" = false**. Clients need a trust store with a public CA (usually available by default).
- Note: once mTLS is disabled, both TLS and mTLS connections are allowed.

---

### Q3. What happens when you rotate an ADB wallet? How do you plan it?

**Answer:**
- **Rotation** generates new certificates; the **old wallet becomes invalid** – existing connections are terminated after a grace period (Oracle allows immediate or scheduled/grace rotation depending on options) and new connections using the old wallet fail.
- **Instance wallet** rotation affects one ADB; **regional wallet** rotation affects **all ADBs in the region** in that tenancy – high impact.
- Plan:
  1. Change request with list of all consuming apps/tools (OIC connections, app servers, BI tools, SQL Developer users).
  2. Maintenance window; notify owners.
  3. Rotate, download new wallet, distribute securely (Vault/secure share).
  4. Update each consumer and restart where needed; validate.
  5. Better long term: move to **walletless TLS** with private endpoint → avoids wallet distribution.

---

### Q4. Explain refreshable clones and a real use case.

**Answer:**
- A **refreshable clone** is a **read-only** copy of a source ADB that can be **refreshed on demand** (manual or automatic schedule) to pull latest data from the source. Must be refreshed at least within the allowed window (e.g., 7 days) or it must be disconnected.
- Can be **disconnected** to become a normal read-write ADB.
- Use cases:
  - **Reporting offload:** heavy reports run on the clone, not prod ATP.
  - **UAT/data validation** with near-prod data (with Data Safe masking if PII) – though as read-only, testers use it for validation not transactions.
  - Refresh every morning before business hours.
- Other clone types: **full clone** (data + metadata, read-write), **metadata clone** (schema only).

---

### Q5. RPO/RTO for ADB with local vs cross-region Autonomous Data Guard. Switchover vs failover.

**Answer:**
| Option | RPO | RTO | Notes |
|---|---|---|---|
| **Local standby** (same region, different AD/FD) | ~0 (sync-like) | Few minutes (~2 min) | **Automatic failover** supported |
| **Cross-region standby** (e.g., Mumbai → Hyderabad) | Low (~ up to a minute, async) | Minutes (~15) | **Manual failover** |
| **Backup-based DR** (cross-region) | Higher (backup-based) | Longer (restore time) | Cheapest |

(Exact SLA numbers are published by Oracle and change; say "per Oracle's documented RPO/RTO" if unsure.)

- **Switchover:** planned role reversal – no data loss, primary becomes standby. Used for DR drills, planned maintenance.
- **Failover:** unplanned – primary unavailable; standby becomes primary; potential data loss up to RPO. After failover, **reinstate** old primary as standby when available.
- Apps must reconnect – use **connection strings pointing to the correct region**; with cross-region DR, update DNS/connection configs as part of DR runbook.

*Your example:* Mumbai primary / Hyderabad DR architecture at BFL.

---

### Q6. How does patching work for ADB serverless? What does "Early" patch level mean?

**Answer:**
- Oracle applies database and infrastructure patches **automatically** during a **weekly maintenance window** (rolling – typically no downtime for applications using retry/Application Continuity; brief connection disruptions possible).
- Customer can view the next maintenance window in the console and gets notifications (Events → Notifications).
- **Patch level:**
  - **Regular** – standard schedule.
  - **Early** – receives patches **one week before** Regular. Set **non-prod to Early** and **prod to Regular** → non-prod acts as a canary; issues surface a week before prod.
- One-off patches can be requested via SR if a specific bug fix is needed.
- For **Autonomous Dedicated**, customer controls maintenance windows and scheduling policies more directly.

---

### Q7. DBCS in-place vs out-of-place patching – which is safer?

**Answer:**
- **In-place:** patch applied to the existing Oracle Home. Simpler, less disk; **rollback = rollback the patch** (slower, riskier); longer downtime (unless RAC rolling).
- **Out-of-place:** create a **new DB home at target patch level**, then **move** the database to it (`dbaascli database move`). Downtime is only the switch; **rollback = move back to old home** (fast). 
- **Out-of-place is safer** – preferred in production. Also allows multiple DBs to move on their own schedules.
- Order: precheck → Grid/system patch (if needed) → database home patch → datapatch (SQL part) → validate `dba_registry_sqlpatch`.
- Take a **backup** before patching; test in non-prod first.

---

### Q8. How do you keep Dev/Test/Prod consistent?

**Answer:**
1. **Infrastructure as Code** – same Terraform modules per environment; only `tfvars` differ (size, CIDR, names).
2. **Remote state** in Object Storage (per environment), with locking/Resource Manager.
3. **Drift detection** – scheduled `terraform plan` (or Resource Manager drift detection) → alert if manual console changes.
4. **Config as code** – OIC exports, BIP catalog, SOA config plans in Git.
5. **Same patch level strategy** – non-prod first, then prod, with defined lag.
6. **Change management** – no direct prod changes without RFC.
7. **Environment refresh** – periodic prod-to-test clones (with masking) so data structures match.
8. **Checklists** – post-deployment validation same across environments.

---

### Q9. What do you put in an SR so Oracle doesn't bounce it back?

**Answer:**
- **Identification:** tenancy OCID, region, resource OCID(s), service name/instance URL, environment (prod/non-prod).
- **Problem statement:** one-line summary + expected vs actual behaviour.
- **Timing:** exact **UTC timestamps**, start time, frequency (intermittent/constant).
- **Evidence:** exact error messages, screenshots, **`opc-request-id`** from failed API/console/CLI calls, logs (agent logs, EM logs, alert log, AWR/ASH for DB, HAR file for UI issues).
- **Steps to reproduce.**
- **Changes:** anything changed recently (patch, config, network).
- **What you already tried.**
- **Business impact** – justify severity (users affected, revenue/month-end).
- **Contact** – 24x7 availability for Sev 1, timezone.

---

## 3B. Scenarios

### S1. App can't connect to ATP after a weekend change.

**Answer:**
1. Get the **exact error**: `ORA-12506/12514` (service/listener/ACL), `ORA-01017` (credentials), `ORA-28001` (password expired), `ORA-29024`/SSL errors (wallet/certificate), timeout (network).
2. Check **Audit logs** for weekend changes: `UpdateAutonomousDatabase` (ACL change, mTLS toggle), wallet rotation, NSG rule change.
3. **Wallet rotated?** → download new wallet, update app.
4. **ACL/NSG changed?** → restore required access.
5. **Password expired/locked?** → `ALTER USER app IDENTIFIED BY ... ACCOUNT UNLOCK;` and review profile (`PASSWORD_LIFE_TIME`).
6. **ADB stopped** by a cost-saving schedule?
7. Service name in connect string (`_tp`, `_high`) correct.
8. Validate, communicate, RCA; add change-impact review for DB changes.

---

### S2. ADB CPU at 100% at month-end.

**Answer:**
1. **Immediate:** check if auto-scaling is on; if not and business-critical, enable auto-scaling or scale ECPU (online operation) under an emergency change.
2. **Performance Hub / SQL Monitoring:** top SQL by CPU, top sessions, wait events.
3. **Service usage:** reports running on HIGH with too many sessions → move to MEDIUM/LOW; OLTP on TP.
4. **SQL tuning:** missing indexes (ADB auto-indexing), bad plans, full scans, parallel queries fighting OLTP.
5. **Batch scheduling:** stagger heavy jobs.
6. **Long-term:** offload reporting to refreshable clone/ADW; capacity plan for month-end; alarm on CPU > 80% for 15 min.

---

### S3. Someone dropped a table in prod ATP.

**Answer:**
1. **Flashback from recycle bin** (fastest, if recycle bin on and not purged):
   ```sql
   SELECT object_name, original_name, droptime FROM user_recyclebin WHERE original_name='INVOICES';
   FLASHBACK TABLE invoices TO BEFORE DROP;
   ```
2. If purged: **point-in-time clone** from backup to a **new ADB** just before the drop time → **Data Pump export** the table → import into prod (or DB link copy). Don't restore the whole prod DB (would lose all other changes since).
3. Validate row counts, dependent objects (indexes, constraints, grants, triggers).
4. **RCA:** who dropped it (DB auditing / Data Safe), why they had DROP privilege in prod.
5. **Prevent:** least-privilege app users, no direct prod DDL outside change process, Database Vault / DDL auditing.

---

### S4. DBCS patch precheck fails on space.

**Answer:**
1. Read precheck output – which filesystem (`/u01`, `/u02`, `/tmp`) and required size.
2. Clean safely: old patch staging directories, `$ORACLE_BASE/diag` trace/alert logs (purge with `adrci` purge), old audit files, old backups/exports on local disk.
3. If still insufficient: **extend the block volume/filesystem** (DBCS supports scaling storage).
4. Rerun **precheck** → apply patch.
5. Prevent: disk usage alarms at 80%, scheduled `adrci` purge policy.

---

### S5. Sev 1 SR open and Oracle isn't responding.

**Answer:**
1. Confirm SR is truly **Sev 1** with correct **24x7 contact details** (phone, email) – Oracle downgrades if contact unavailable.
2. **Call Oracle Support hotline** with SR number; request engineer engagement.
3. Request **Duty Manager escalation** through MOS/phone; explain business impact.
4. Engage the client's **Oracle account/Technical Account Manager** if available.
5. Meanwhile: work on **workarounds** (restart, failover to DR, reroute traffic).
6. **Communication cadence** to stakeholders (e.g., every 30 min for P1) with SR status.
7. Log timeline for RCA, including vendor response times.

---
# Part 4 – Fusion Reporting, Web Services, ITIL Operations

## 4A. Reporting & Data – Theory

### Q1. BIP vs OTBI vs FRS – when to use each?

**Answer:**
| Tool | Data source | Users | Output | Use when |
|---|---|---|---|---|
| **BI Publisher (BIP)** | Custom **SQL** on Fusion tables/views, web services | IT/developers build; business consumes | Pixel-perfect PDF, Excel, RTF, CSV, eText | Formatted documents (invoices, cheques, letters), scheduled/bursted reports, bank files, **extracts for integrations** |
| **OTBI** | **Subject areas** (real-time transactional views), logical SQL | Business power users | Interactive analyses, dashboards | Ad-hoc, real-time self-service analysis with Fusion security applied |
| **FRS** | **GL Essbase balance cubes** | Finance | Financial statements | P&L, balance sheet, trial balance with period/account grids |

One-liner: **BIP = formatted & custom SQL; OTBI = ad-hoc real-time; FRS = financial statements from GL cubes.**

---

### Q2. How do you schedule a BIP report and burst output per business unit via email?

**Answer:**
1. **Data model:** main SQL includes the `BUSINESS_UNIT` column; add a **bursting definition** – a SQL query returning:
   - `KEY` (split key, e.g., BU ID) matching the data element,
   - `TEMPLATE`, `LOCALE`, `OUTPUT_FORMAT`, `DEL_CHANNEL` = EMAIL,
   - `PARAMETER1` (to email), `PARAMETER3` (subject) etc.
2. Set **split by** and **deliver by** the key in the bursting definition.
3. Report → **Properties → enable bursting**.
4. **Schedule** the report (Reports & Analytics / Scheduled Processes or BIP schedule) – frequency, parameters; select "Use bursting definition to determine delivery".
5. Ensure email **delivery server** configured by admin.
6. Monitor job history; failures show per burst.

---

### Q3. Walk through the FBDI process end to end. Where do errors show?

**Answer:**
1. Download object's **FBDI XLSM template** (Oracle docs – File-Based Data Import for your module).
2. Populate data; run the **Generate CSV File** macro → produces **ZIP** with CSVs.
3. Upload ZIP to **UCM** via *Tools → File Import and Export* with correct **UCM account** (e.g., `fin/payables/import`).
4. Run ESS job **Load Interface File for Import** – choose import process + the ZIP → loads into **interface tables** (e.g., `AP_INVOICES_INTERFACE`).
5. Run the **import program** (e.g., *Import Payables Invoices*, *Import Journals*) → validates and moves to **base tables**.
6. Errors:
   - **Load step:** ESS job log/output – file format, missing columns, mapping.
   - **Import step:** import program **output report** (rejected rows with reasons), interface tables with error status/rejection codes; some modules offer an **ADFdi correction spreadsheet** to fix and resubmit.
7. **Purge** interface tables afterwards (*Purge Interface Tables* job).
8. Automation: ERP Integration Service `importBulkData` (SOAP/REST) does upload + load + import with callback; OIC ERP adapter wraps this.

---

### Q4. How does OIC extract data from Fusion in bulk?

**Answer:**
1. **BIP report via SOAP (`ExternalReportWSSService.runReport`)** – OIC calls, gets base64 output (CSV/XML), decodes, processes. Good for moderate volumes; beware timeouts/size limits → use scheduled BIP delivering to UCM/SFTP for large outputs.
2. **BICC (BI Cloud Connector)** – designed for **high-volume, incremental extracts** of view objects to UCM or OCI Object Storage; OIC/ETL then picks up files. Best for data warehouse feeds.
3. **ERP Integration Service** – `exportBulkData` to run an ESS job producing output files.
4. **REST APIs** – for smaller, record-level queries with pagination (`limit`, `offset`, `q`).
5. **Business Events** (ERP adapter) – near-real-time, event-driven rather than bulk.

---

### Q5. How do you migrate BIP reports across environments?

**Answer:**
- Catalog → select folder/report + data model → **Archive** → downloads `.catalog` file → in target, **Unarchive** into the same path (e.g., `/Shared Folders/Custom/...`).
- Migrate **data model and report together**; keep the same folder structure so the report's data model reference resolves.
- Reapply **permissions** if not included; recreate **schedules** in target.
- Alternatively use **Configuration Set Migration / Functional Setup Manager** for broader customisations.
- Track in change ticket; version control the `.catalog` files and RTF templates in Git.

---

### Q6. How do you tune a slow BIP data model?

**Answer:**
1. Get the SQL and run it standalone (SQL Developer against a reporting clone, or with explain plan via BIP data model "view SQL").
2. **Filter early** – bind parameters (`:P_FROM_DATE`) in WHERE; avoid `SELECT *`.
3. Avoid functions on indexed columns (`TRUNC(creation_date)` prevents index use) – use range predicates.
4. Replace multiple data sets joined in BIP (group links) with a single SQL join where possible – BIP-side joins are slower.
5. Avoid scalar subqueries in SELECT lists over large sets; use joins/analytic functions.
6. Use **secured list views** appropriately; limit rows (paging) for online use.
7. Schedule heavy reports instead of online run; check **query timeout** settings.
8. Remove unused columns/data sets; keep template simple (heavy RTF logic slows rendering).

---

## 4B. Web Services

### Q1. REST vs SOAP – which would you pick for a new integration and why?

**Answer:**
- **Default: REST** – lighter (JSON), easier for web/mobile/APIs, stateless, well supported by API Gateway, OAuth-friendly, Fusion exposes most objects via REST.
- **Pick SOAP when:**
  - The target only exposes SOAP (many Fusion services: `ErpIntegrationService`, `ExternalReportWSSService`, some HCM services).
  - Strong **contract (WSDL/XSD)** and **WS-Security** (message-level signing/encryption) are required.
  - Enterprise/legacy systems (SAP, older middleware) standardised on SOAP.
- In OIC, both via REST/SOAP/ERP adapters – choose based on target's support and requirements.

---

### Q2. Explain WSDL sections. What is document/literal?

**Answer:**
WSDL (Web Services Description Language) – XML contract:
1. **`<types>`** – XSD schemas defining message data structures.
2. **`<message>`** – messages (input/output/fault) referencing types.
3. **`<portType>`** – abstract interface: **operations** with input/output messages.
4. **`<binding>`** – concrete protocol: SOAP 1.1/1.2, style (document/rpc), encoding (literal/encoded) per operation.
5. **`<service>`** – **endpoint address (URL)** via `<port>`.

**Document/literal:** the SOAP body contains an XML document **validated directly against the XSD** in `<types>` (literal = no special encoding rules). It's the **WS-I standard** and most interoperable. *Document/literal wrapped* wraps parameters in an element named after the operation. RPC/encoded is legacy and not WS-I compliant.

---

### Q3. 401 vs 403 – how do you troubleshoot each in Fusion?

**Answer:**
- **401 Unauthorized = authentication failed** – Fusion doesn't know who you are:
  - Wrong username/password, password expired, account locked/inactive.
  - OAuth token expired/invalid, wrong token audience/scope, JWT trust not configured.
  - Fix: test login in UI, reset password, check OAuth client & token.
- **403 Forbidden = authenticated but not authorised:**
  - Integration user lacks **role/privilege** for that REST resource or SOAP operation (e.g., missing *Accounts Payable Manager* role or specific integration privilege).
  - **Data security** – user not assigned to the BU/ledger.
  - Fix: check **Security Console** roles, data access; run the Fusion "Import User and Role Application Security Data" / role updates if needed; test again.
- Remember: a quarterly update rarely changes roles, but **custom role copies** may miss newly required privileges after updates.

---

### Q4. How do you make an OIC-to-Fusion POST safe for retries?

**Answer:**
- POST is **not idempotent** – a retry after a timeout may create a **duplicate** invoice/record.
- Approaches:
  1. **Check-before-create:** before POST, GET by unique business key (e.g., invoice number + supplier) – if it exists, skip or update.
  2. Use **unique business keys** so Fusion rejects duplicates (e.g., duplicate invoice number validation).
  3. **Idempotency/correlation ID** stored in a staging table (ATP) or OIC lookup/ tracking – mark processed.
  4. Use **upsert** patterns (PATCH/PUT where supported) instead of blind POST.
  5. For bulk: FBDI with unique batch IDs; don't resubmit a batch that loaded partially without checking interface status.
- Before bulk **resubmit** in OIC, confirm target state for those tracking IDs.

---

## 4C. Operations & Scenarios

### S1. P1 – FBDI invoice import job failed during month-end close.

**Answer:**
1. **Acknowledge within SLA**, set P1, open bridge call with functional lead; notify stakeholders.
2. **Identify step failed:** check ESS job hierarchy – *Load Interface File* vs *Import Payables Invoices*; job status (Error / Warning).
3. **Load failure:** file format/template version mismatch (template changed after quarterly update?), wrong UCM account, corrupted ZIP → regenerate using latest template.
4. **Import failure/rejections:** open output report – invalid supplier, closed period, invalid distribution combination, duplicate invoice → share with functional team to correct → reload **only corrected rows**.
5. **System failure** (ESS job crashes, performance) → raise **Sev 1 SR** with request/job IDs and logs.
6. **Communicate every 30 min**; confirm business can close period.
7. **RCA:** root cause, fix, prevention (pre-validation of files in OIC, template version control, period-open checks).

---

### S2. BIP report suddenly returns no data for some users.

**Answer:**
1. Reproduce: run as admin vs affected user (or "Run as" / compare parameters).
2. If admin gets data but user doesn't → **data security**: user's data access (BU, ledger, inventory org) changed, or role removed. Check Security Console / data access assignments.
3. **Parameters**: default values changed (e.g., date default), LOV depends on user's BU.
4. **Quarterly update**: underlying view/column changed or secured views behaviour changed → test SQL.
5. **Catalog permissions** – report accessible but data model permission changed.
6. **Caching** – clear BIP cache for data sets.
7. Fix, validate with the user, document.

---

### S3. Same integration fails every Monday morning.

**Answer:**
- Treat as **problem management**, not repeated incidents.
1. Correlate failures: time, error type, volume. Every Monday = something weekly:
   - Weekend **maintenance windows** (Fusion/ADB/on-prem patching) leaving connections stale.
   - **Weekly password/cert rotation** job.
   - **Volume spike** (weekend backlog processed at once) → timeouts/throttling.
   - Scheduled job overlap (another heavy batch at the same time).
2. Raise **problem record**, add to known error DB with workaround (e.g., resubmit at 9 AM).
3. Permanent fix: shift schedule, batch/paginate, increase timeouts, add retries with backoff, fix credential rotation process.
4. Monitor next few Mondays; close problem after verification.

---

### S4. Code migration broke prod.

**Answer:**
1. **Assess impact**, declare incident, notify.
2. **Rollback per plan** – re-import previous integration version / redeploy previous SOA revision (set old as default) / unarchive previous BIP report / revert DB scripts.
3. Validate service restored; resubmit failed transactions if safe.
4. **RCA:** missed dependency? environment-specific config not updated? no UAT sign-off? different data in prod?
5. **Process fixes:** mandatory UAT sign-off, deployment checklist (connections, lookups, schedules), peer review, backup/export before deployment, post-deployment smoke test, CAB approval with tested rollback.

---

### S5. How do you prioritise 3 P2s and 1 P1 at 3 AM with one engineer?

**Answer:**
1. **P1 first** – acknowledge all four immediately (SLA response clock), but work P1.
2. **Escalate**: per on-call process, page the secondary/on-call manager for the P1 so the P2s aren't ignored; open a bridge if needed.
3. For P2s: quick triage (5 min each) – apply known workarounds from runbooks/KEDB, update tickets with status and ETA.
4. **Check if related** – often multiple tickets share one root cause (e.g., one ADB down causing all four).
5. **Communicate** to stakeholders with realistic ETAs; don't let SLAs silently breach – flag risk early.
6. **Handover** clearly at shift end with all actions logged.

---
# Part 5 – Hands-on Automation & Behavioral

## 5A. Practical Questions

### P1. Script to list all ADBs without auto-scaling, or without a backup in the last 24 hours.

**Answer (Python SDK):**
```python
import oci
from datetime import datetime, timedelta, timezone

cfg = oci.config.from_file()            # or Signer via instance/resource principal
db  = oci.database.DatabaseClient(cfg)
idn = oci.identity.IdentityClient(cfg)

comps = oci.pagination.list_call_get_all_results(
    idn.list_compartments, cfg["tenancy"],
    compartment_id_in_subtree=True, lifecycle_state="ACTIVE").data
comps.append(idn.get_compartment(cfg["tenancy"]).data)   # include root

cutoff = datetime.now(timezone.utc) - timedelta(hours=24)
print(f"{'ADB':30} {'AutoScale':10} {'LastBackup':25} Flag")

for c in comps:
    adbs = oci.pagination.list_call_get_all_results(
        db.list_autonomous_databases, c.id).data
    for a in adbs:
        if a.lifecycle_state != "AVAILABLE":
            continue
        backups = db.list_autonomous_database_backups(
            autonomous_database_id=a.id, sort_by="TIMECREATED",
            sort_order="DESC", limit=1).data
        last = backups[0].time_ended if backups and backups[0].time_ended else None
        flags = []
        if not a.is_auto_scaling_enabled: flags.append("NO_AUTOSCALE")
        if not last or last < cutoff:     flags.append("NO_BACKUP_24H")
        if flags:
            print(f"{a.display_name:30} {str(a.is_auto_scaling_enabled):10} {str(last):25} {','.join(flags)}")
```
**Explain:** paginate compartments, loop ADBs, check `is_auto_scaling_enabled`, fetch latest backup via `list_autonomous_database_backups` sorted desc, compare to cutoff; output could be CSV/email via Notifications.

**OCI CLI + jq version (single compartment):**
```bash
oci db autonomous-database list -c $COMP --all \
  --query 'data[?"is-auto-scaling-enabled"==`false`].{name:"display-name",id:id}' --output table
```

---

### P2. Terraform: private subnet + NSG allowing 1522 only from app subnet.

**Answer:**
```hcl
variable "compartment_id" {}
variable "vcn_id" {}
variable "app_subnet_cidr" { default = "10.10.1.0/24" }

resource "oci_core_route_table" "db_rt" {
  compartment_id = var.compartment_id
  vcn_id         = var.vcn_id
  display_name   = "rt-db-private"
  route_rules {
    destination       = data.oci_core_services.all.services[0].cidr_block
    destination_type  = "SERVICE_CIDR_BLOCK"
    network_entity_id = var.service_gateway_id
  }
}

resource "oci_core_subnet" "db" {
  compartment_id             = var.compartment_id
  vcn_id                     = var.vcn_id
  cidr_block                 = "10.10.2.0/24"
  display_name               = "sn-db-private"
  dns_label                  = "dbpriv"
  prohibit_public_ip_on_vnic = true          # makes it private
  route_table_id             = oci_core_route_table.db_rt.id
}

resource "oci_core_network_security_group" "db_nsg" {
  compartment_id = var.compartment_id
  vcn_id         = var.vcn_id
  display_name   = "nsg-atp-db"
}

resource "oci_core_network_security_group_security_rule" "ingress_1522" {
  network_security_group_id = oci_core_network_security_group.db_nsg.id
  direction   = "INGRESS"
  protocol    = "6"                          # TCP
  source      = var.app_subnet_cidr
  source_type = "CIDR_BLOCK"
  stateless   = false
  tcp_options {
    destination_port_range { min = 1522  max = 1522 }
  }
}

resource "oci_core_network_security_group_security_rule" "egress_all_vcn" {
  network_security_group_id = oci_core_network_security_group.db_nsg.id
  direction        = "EGRESS"
  protocol         = "6"
  destination      = "10.10.0.0/16"
  destination_type = "CIDR_BLOCK"
}

data "oci_core_services" "all" {
  filter { name = "name"  values = ["All .* Services In Oracle Services Network"]  regex = true }
}
variable "service_gateway_id" {}
```
**Talking points:** `prohibit_public_ip_on_vnic = true` = private; stateful rule so return traffic is automatic; attach `nsg_ids` on the ADB resource; can use `source_type = "NETWORK_SECURITY_GROUP"` with the app NSG for tighter control.

---

### P3. Shell script: check connectivity agent process and restart if down, with logging.

**Answer:**
```bash
#!/bin/bash
# /opt/scripts/check_oic_agent.sh  – run via cron every 5 min
AGENT_HOME=/u01/oic_agent
LOG=/var/log/oic_agent_watchdog.log
PATTERN="connectivityagent"          # adjust to match the agent java process
MAX_RETRY=3

log(){ echo "$(date '+%F %T') [$1] $2" >> "$LOG"; }

if pgrep -f "$PATTERN" > /dev/null; then
  log INFO "Agent running (PID $(pgrep -f "$PATTERN" | head -1))"
  exit 0
fi

log WARN "Agent NOT running – attempting restart"
for i in $(seq 1 $MAX_RETRY); do
  if systemctl list-units --type=service | grep -q oic-agent; then
    sudo systemctl restart oic-agent
  else
    cd "$AGENT_HOME" && nohup java -jar connectivityagent.jar >> "$AGENT_HOME/agent_stdout.log" 2>&1 &
  fi
  sleep 60
  if pgrep -f "$PATTERN" > /dev/null; then
    log INFO "Agent restarted successfully on attempt $i"
    exit 0
  fi
  log ERROR "Restart attempt $i failed"
done

log CRITICAL "Agent down after $MAX_RETRY attempts – raising alert"
oci ons message publish --topic-id "$ONS_TOPIC_OCID" \
  --title "OIC Agent DOWN on $(hostname)" \
  --body "Agent failed to restart. Check $AGENT_HOME/logs" >/dev/null 2>&1
exit 1
```
Cron: `*/5 * * * * /opt/scripts/check_oic_agent.sh`
**Talking points:** idempotent, logs with timestamps, retry limit, alerts via OCI Notifications; better still run agent as a systemd service with `Restart=always`.

---

### P4. IAM policy: "Integration-Dev" group can manage OIC only in Dev compartment.

**Answer:**
```
Allow group Integration-Dev to manage integration-instances in compartment PaaS:Dev
Allow group Integration-Dev to read   metrics              in compartment PaaS:Dev
Allow group Integration-Dev to use    virtual-network-family in compartment Network where request.permission = 'VNIC_ATTACH'   -- only if private endpoint config needed (scope carefully)
```
Plus in the **Identity Domain**, assign `ServiceDeveloper` app role on the **Dev OIC instance only** (not Prod).
Prod gets: `Allow group Integration-Dev to read integration-instances in compartment PaaS:Prod` (optional, view only) and `ServiceMonitor`/`ServiceViewer` role if the client permits.

Explain `compartment PaaS:Dev` = nested compartment path syntax. Verify with policy simulator/testing.

---

### P5. How would you store secrets (DB passwords, OAuth secrets)?

**Answer:**
- **OCI Vault** – secrets stored encrypted with a master key (HSM-backed optional); versions and rotation supported.
- Access at runtime via **resource principal / instance principal** (Functions, OKE workloads via workload identity, compute), not API keys:
  ```
  Allow dynamic-group fn-dg to read secret-family in compartment Security where target.secret.name = 'atp-app-pwd'
  ```
  ```python
  signer = oci.auth.signers.get_resource_principals_signer()
  sc = oci.secrets.SecretsClient({}, signer=signer)
  b = sc.get_secret_bundle(secret_id).data.secret_bundle_content.content  # base64
  ```
- Terraform: reference `data "oci_secrets_secretbundle"`, mark variables `sensitive = true`; never commit `tfvars` with secrets; state file in encrypted bucket with restricted access (state can contain secrets).
- ADB: use Vault-managed **ADMIN password** option where available.
- OIC connections store credentials encrypted internally; rotate via change process.
- Never in Git, scripts, or shared documents; rotate periodically; audit access through Audit logs.

---

## 5B. Behavioral / HR (STAR format)

> **STAR = Situation → Task → Action → Result.** Keep each answer to ~90 seconds. Always end with a **measurable result**. Replace *[ ]* with real numbers.

### B1. Tell me about a production incident you resolved under pressure.
**Model answer:**
- **S:** "At BFL, a production workload in Mumbai [describe – e.g., OKE service / DB connectivity] went down during business hours affecting [X users / a customer-facing app]."
- **T:** "As OCI domain owner I had to restore service within the P1 SLA and coordinate the teams."
- **A:** "I opened a bridge, checked what changed via Audit logs, isolated the layer – found [root cause, e.g., NSG rule change / node pool issue / certificate expiry]. Applied the fix under emergency change, validated with the app team, and raised an Oracle SR in parallel for [if relevant]. I sent updates every 30 minutes."
- **R:** "Service restored in [X] minutes, within SLA. I wrote the RCA and added an alarm + a change-review step so it didn't recur."

### B2. A time you automated a manual task.
- **S:** "Cost and usage reports had to be manually copied between buckets and shared with the Azure-based FinOps team."
- **T:** "Automate reliably and securely."
- **A:** "Built OCI Functions using resource principals and dynamic-group policies to copy cost/usage/FOCUS reports between buckets and to Azure, on a schedule, with logging."
- **R:** "Removed [X hours/month] of manual work, no missed reports, and no stored credentials."
- Alternative: the **resource inventory script** mapping every resource to app names for audits.

### B3. Security or compliance improvement.
- **S:** "The tenancy had CIS benchmark gaps and access reviews were manual."
- **A:** "Led CIS remediation (MFA, policy least-privilege, audit retention, Cloud Guard, bucket visibility) and ran OAG access governance campaigns with managers certifying access."
- **R:** "[X]% of CIS findings closed, clean audit, removed [Y] stale accesses."

### B4. Worked with unfamiliar technology quickly.
- **S:** "UAT 3in1 application on a new OKE cluster needed cost-efficient autoscaling."
- **A:** "Learned and deployed Karpenter Provider for OCI with floor/burst capacity; also delivered offline OCIR image mirroring to deploy Prometheus/Grafana/Headlamp in a restricted network."
- **R:** "Working autoscaling in [X] days; monitoring stack live without internet access."
- Link: "That's how I'll ramp up on OIC/SOA specifics — docs, lab, then production runbooks."

### B5. Conflict with a team or vendor.
- **S:** "An app team wanted a direct prod change during business hours / Oracle SR stalled."
- **A:** "Explained risk with data, proposed a tested alternative window with rollback; for Oracle, escalated with Duty Manager and a clear evidence pack."
- **R:** "Change done safely with no impact / SR resolved in [X] days; relationship stayed good."

### B6. Why Deloitte / why consulting?
"Deloitte's managed services give me exposure to multiple clients and the full Oracle stack – OCI plus PaaS plus Fusion – at scale. I get structured delivery practices, mentoring, and a path toward architecture. My infrastructure depth makes me effective from day one on the OCI side, and I want to grow my PaaS expertise."

### B7. Why move from infra to PaaS admin?
"PaaS runs on the platform I've been building – networking, IAM, security, automation. Most PaaS incidents I've seen are actually network, identity, or certificate issues, which I already troubleshoot daily. Adding OIC, ADB and API Gateway ownership makes me an end-to-end engineer rather than handing off at the infrastructure boundary."

### B8. Are you OK with 24x7 rotational shifts?
Answer honestly. If yes: "Yes – I understand managed services needs round-the-clock coverage. I've handled on-call escalations at BFL, and I value clean handovers and runbooks so shifts run smoothly." If you have constraints, state them clearly and ask how rotation works.

---

## 5C. Questions to Ask the Interviewer
1. Which PaaS services are most common across your managed-services clients – OIC, ADB, SOA?
2. What ITSM tool and SLA model do you use, and how is shift rotation structured?
3. What does the path from Consultant to Senior Consultant look like, and is OCI Professional certification supported?
4. How big is the team per client, and how are escalations to Oracle handled – direct SR ownership?
5. What would a successful first 90 days look like in this role?

---

# Quick Revision Cheat Sheet

| Topic | Remember |
|---|---|
| Ports | ADB 1522, DBCS 1521, SSH 22, HTTPS 443, WebLogic Admin 7001/7002, DNS 53 |
| SL vs NSG | Subnet vs VNIC; NSG can reference NSG; rules are a union |
| Private → OSN | Service Gateway |
| IAM verbs | inspect < read < use < manage |
| OIC roles | ServiceAdministrator, Developer, Deployer, Monitor, User, Invoker, Viewer |
| IAM vs OIC role | Control plane (instance) vs data plane (designer/runtime) |
| Agent | Outbound 443, agent group, 2 agents for HA |
| Resubmit | Async only; check idempotency first |
| OIC artifacts | .iar (integration), .car (package), project export |
| ADB services | TPURGENT, TP (ATP) / HIGH, MEDIUM, LOW |
| ADB backups | Auto, 1–60 days retention; long-term up to 10 years |
| Clones | Full, metadata, refreshable (read-only) |
| ADG | Local = auto failover; cross-region = manual |
| Patch level | Early (non-prod) / Regular (prod) |
| DBCS patch | Precheck → out-of-place preferred |
| FBDI | XLSM → CSV/ZIP → UCM → Load Interface → Import → errors report |
| BIP/OTBI/FRS | Formatted SQL / ad-hoc subject area / GL cubes |
| WSDL | types, message, portType, binding, service |
| 401 / 403 | Authentication / authorisation |
| 429 / 502 / 504 | Throttled / bad backend response / backend timeout |
| SR Sev 1 | 24x7 contact; include `opc-request-id` |
| ITIL | Incident = restore, Problem = root cause, Change = control |
| Troubleshooting | Scope → Isolate → Evidence → Fix → Communicate → Prevent |

---
*Good luck, Ganesh!*
