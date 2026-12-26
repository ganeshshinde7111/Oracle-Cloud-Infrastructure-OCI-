# Module 0: Set Up Your Account, Lab Size and Cost Control

**Level:** Beginner · **Cost:** The setup itself is free. The later labs depend on the profile you choose

Previous: [Foundation 3: Every part of a platform](00-3-foundations-platform-infrastructure.md) · [Course home](README.md) · Next: [Module 1: Containerization](01-containerization.md)

Read this module before creating anything in OCI. It protects you from an unexpected bill.

## Learning objectives

After this module you can:

- Choose a lab size that fits a paid or a free account
- Know the service limits of your account type
- Create an OCI account, a compartment, a budget alert and a working CLI
- Clean up completely after every session

## 0.1 Choose how you practice

All labs read their size from one setting, `LAB_PROFILE`.

| Profile | Cluster | Nodes | For |
|---|---|---|---|
| **`standard`** (default) | Enhanced | 3 × `VM.Standard.E5.Flex`, 2 OCPUs and 16 GB each, one per availability domain where possible | Paid accounts. Every lab works, and the design matches real production practice |
| `free` | Basic | 2 × `VM.Standard.A1.Flex`, 1 OCPU and 6 GB each | Always Free. Labs marked as needing an enhanced cluster are for reading only |

You can also work without OCI at all in some modules:

| Option | Use for | Cost |
|---|---|---|
| Local cluster (`kind`) | Modules 1 and 3, most YAML practice | Free |
| Paid account (pay-as-you-go or Universal Credits) | Every module, with the `standard` profile | Pay for what runs. Delete the lab after each session |
| OCI Free Trial (credit for a limited period) | Most OKE modules | Free until the credit or the period ends |
| Always Free resources | Small Arm-based clusters, OCIR, Vault, Bastion | Free inside the limits below |

New to OCI? Do Modules 1 and 3 locally **before** you activate the trial. The trial clock starts at sign-up.

## 0.2 Always Free limits that matter for OKE

Taken from Oracle's Always Free page, December 2026. Check the [current page](https://docs.oracle.com/en-us/iaas/Content/FreeTier/freetier_topic-Always_Free_Resources.htm) because the limits change.

| Resource | Always Free amount | What it means for OKE |
|---|---|---|
| Ampere A1 (Arm) compute | 1,500 OCPU hours and 9,000 GB hours a month, equal to **2 OCPUs and 12 GB** running all month | Two worker nodes with 1 OCPU and 6 GB each |
| Block and boot volumes | 200 GB in total, 5 backups | Two 50 GB boot volumes leave 100 GB, which is two 50 GB PVCs |
| Load balancer | One flexible load balancer, **10 Mbps minimum and maximum** | You must set the shape yourself (see the warning below) |
| Vault | Software keys free, 20 HSM key versions, 150 secrets | Enough for the security labs |
| Bastion | Free for all accounts | Use it in Module 5 |

> **Older tutorials are wrong.** Many blogs still say 4 OCPUs and 24 GB. Oracle halved the Ampere allowance in 2026. A cluster built from an old tutorial can generate charges on a paid account.

> **Load balancer trap.** From Kubernetes 1.37, OKE creates `LoadBalancer` services as flexible load balancers of **100 Mbps** by default. That is above the free 10 Mbps. Every lab here sets 10 Mbps with annotations.

> **Home region only.** Always Free resources exist only in your home region, which you cannot change after sign-up.

> **"Out of host capacity"** is common for free Arm shapes. Try another availability domain or try again later.

## 0.3 What costs money

| Item | Notes |
|---|---|
| Basic cluster control plane | No cluster fee |
| Enhanced cluster control plane | Hourly fee. Needed for virtual nodes, workload identity, self-managed nodes, add-on management and node cycling |
| Worker nodes | Normal compute and boot volume prices |
| Virtual nodes | Hourly fee per node plus the CPU and memory reserved for your pods |
| Load balancers, block volumes, file storage, NAT gateway traffic, logs | Billed separately and often forgotten |

See the [OCI price list](https://www.oracle.com/cloud/price-list/) and [cost estimator](https://www.oracle.com/cloud/costestimator.html) for current rates. This course does not quote prices because they change.

**Default cluster type:** the Console creates an *enhanced* cluster unless you choose basic. The CLI and API create a *basic* cluster by default until June 15, 2027, when that default also becomes enhanced. Always state the type explicitly.

### Service limits by account type

A paid account is not automatically a large account. Oracle gives different starting limits to committed contracts and to pay-as-you-go:

| Limit per region | Universal Credits contract | Pay-as-you-go or trial |
|---|---|---|
| Basic clusters | 15 | 1 |
| Enhanced clusters | 15 | 1 |
| Virtual nodes | 9 | 3 |
| Pods per virtual node | 1,000 | 2 |

GPU, bare metal and some flexible shapes also start at a low limit, or at zero. Check before a lab, and ask for more under **Governance & Administration > Limits, Quotas and Usage > Request a service limit increase**. Approval is not instant, so request GPU capacity days ahead. You can request more *enhanced* clusters and nodes. Basic cluster limits cannot be raised.

```bash
oci limits service list -c "$TENANCY_ID" --all --query 'data[].name' | grep -iE 'container|compute|load'
oci limits value list -c "$TENANCY_ID" --service-name container-engine --all --output table
```

**Service limit, quota, budget: three different controls**

| Control | Who sets it | Effect |
|---|---|---|
| Service limit | Oracle | Hard maximum for the tenancy or region |
| Compartment quota | You, with policy-like statements | Hard maximum inside a compartment. This **does** stop spending |
| Budget | You | Sends an alert. It never stops anything |

A quota is the best protection for a shared training account. For example, this limits the lab compartment to 16 E5 cores, whatever a script or an autoscaler asks for:

```text
set compute-core quota standard-e5-core-count to 16 in compartment oke-course
```

Write quotas in the root compartment, under **Governance & Administration > Quota policies**.

**Picture: budget and quota**

```mermaid
flowchart LR
  U["Script or autoscaler<br/>wants 50 nodes"] --> Q{"Quota<br/>permits it?"}
  Q -->|no| N["Refused.<br/>No cost"]
  Q -->|yes| C["Nodes are created"] --> M["Cost rises"] --> B{"Budget level<br/>reached?"}
  B -->|yes| E["Email to you.<br/>Nodes keep running"]
```

**How to read it**

1. The quota stands **before** the creation, like a closed door.
2. The budget stands **behind** it, like a smoke detector: it calls, but does not put out the fire.
3. So use both: a quota against accidents, and a budget to notice slow growth.

## 0.4 Lab 0A: Create the account safely

1. Sign up at [oracle.com/cloud/free](https://www.oracle.com/cloud/free/). Choose the home region carefully.
2. Turn on multi-factor authentication for your user.
3. Do not use the administrator user for daily work. You create a separate group in Module 4.

## 0.5 Lab 0B: Tools

**Easiest option: Cloud Shell.** Open the Console and choose the Cloud Shell icon. `oci`, `kubectl`, `helm`, `terraform` and `git` are already installed and you are already signed in.

**Local option:**

```bash
# OCI CLI (Linux/macOS/WSL, in a virtual environment)
python3 -m venv ~/oci-venv && ~/oci-venv/bin/pip install oci-cli
export PATH=$PATH:~/oci-venv/bin
oci setup config        # creates ~/.oci/config and an API key pair
cat ~/.oci/oci_api_key_public.pem   # add this under Profile > API keys in the Console
oci iam region list --output table  # proves that authentication works
```

Install [kubectl](https://kubernetes.io/docs/tasks/tools/), [Helm](https://helm.sh/docs/intro/install/) and `jq`. Keep kubectl within one minor version of the cluster.

## 0.6 Lab 0C: Compartment, budget and the variables file

All later labs read their settings from `~/oke-course/env.sh`.

```bash
mkdir -p ~/oke-course && cd ~/oke-course
# Cloud Shell sets OCI_TENANCY. Locally, copy the value from ~/.oci/config
export TENANCY_ID="${OCI_TENANCY:-$(grep -m1 '^tenancy' ~/.oci/config | cut -d= -f2 | tr -d ' ')}"

export COMPARTMENT_ID=$(oci iam compartment create \
  --compartment-id "$TENANCY_ID" --name oke-course \
  --description "OKE course labs" \
  --wait-for-state ACTIVE --query 'data.id' --raw-output)

cat > env.sh <<ENV
export TENANCY_ID="$TENANCY_ID"
export COMPARTMENT_ID="$COMPARTMENT_ID"
export REGION="CHANGE_ME"          # for example ap-mumbai-1
export K8S_VERSION="v1.37.1"       # see Module 4 to list supported versions
export OCIR_NS="$(oci os ns get --query data --raw-output)"
ENV

cat >> env.sh <<'ENV'
# Lab size: "standard" for a paid account, "free" for Always Free
export LAB_PROFILE="standard"
if [ "$LAB_PROFILE" = "free" ]; then
  export CLUSTER_TYPE=BASIC_CLUSTER NODE_SHAPE=VM.Standard.A1.Flex NODE_ARCH=arm64
  export NODE_OCPUS=1 NODE_MEM=6 NODE_COUNT=2
else
  export CLUSTER_TYPE=ENHANCED_CLUSTER NODE_SHAPE=VM.Standard.E5.Flex NODE_ARCH=amd64
  export NODE_OCPUS=2 NODE_MEM=16 NODE_COUNT=3
fi
# oke_image <version> [arm64|amd64|gpu]: OCID of the newest Oracle Linux 8 OKE image
oke_image() {
  oci ce node-pool-options get --node-pool-option-id all | \
    jq -r --arg v "OKE-${1#v}-" --arg a "${2:-$NODE_ARCH}" '
      [.data.sources[] | {n: ."source-name", id: ."image-id"}
       | select(.n | startswith("Oracle-Linux-8") and contains($v) and (endswith("-878") | not))
       | select((.n | contains("aarch64")) == ($a == "arm64"))
       | select((.n | contains("GPU")) == ($a == "gpu"))]
      | sort_by(.n | [scan("20[0-9]{2}\\.[0-9]{2}\\.[0-9]{2}")][0]) | last | .id // empty'
}
ENV
```

`oke_image` needs `jq`. Images ending in `-878` are skipped because Oracle says not to use them for self-managed nodes. For a cheaper paid lab, set `NODE_COUNT=2`. If E5 is not offered in your region, use `VM.Standard.E4.Flex`.

Edit `env.sh`, set your region, then load it. Do this at the start of every session:

```bash
source ~/oke-course/env.sh
```

Create a budget with an email alert. Set the amount to what you are willing to spend in a month, in your account's currency. A budget **warns** you. It does not stop spending.

```bash
read -rp "Alert email: " ALERT_EMAIL
BUDGET_ID=$(oci budgets budget budget create \
  --compartment-id "$TENANCY_ID" --amount 50 --reset-period MONTHLY \
  --target-type COMPARTMENT --targets "[\"$COMPARTMENT_ID\"]" \
  --display-name oke-course-budget --query 'data.id' --raw-output)
oci budgets budget alert-rule create --budget-id "$BUDGET_ID" \
  --type ACTUAL --threshold 50 --threshold-type PERCENTAGE \
  --recipients "$ALERT_EMAIL"
```

If a new compartment is not visible at once, wait a minute and try again.

## 0.7 The clean-up routine

On a paid account this is the most important habit in the course. Three nodes, a cluster fee, a load balancer and a few volumes keep costing money all night.

| You want to | Do this |
|---|---|
| Stop for an hour | Nothing |
| Stop until tomorrow | Scale node pools to 0. The control plane, load balancers and volumes still cost money |
| Stop for days | Delete everything, then rebuild with Lab 4B or the Terraform in Module 15 |

Do this in order. Deleting the cluster first leaves load balancers and volumes behind, and they keep costing money.

```bash
source ~/oke-course/env.sh
# 1. Services and Ingresses: this deletes OCI load balancers
kubectl get svc -A | grep LoadBalancer
kubectl delete ingress --all -A
kubectl delete svc <name> -n <namespace>       # repeat for each LoadBalancer service
# 2. PVCs: this deletes block volumes that use reclaimPolicy Delete
kubectl get pvc -A
kubectl delete pvc --all -n <namespace>
# 3. Node pools, then the cluster
oci ce node-pool list -c "$COMPARTMENT_ID" --query 'data[].{name:name,id:id}' --output table
oci ce node-pool delete --node-pool-id <node-pool-ocid> --force
oci ce cluster delete --cluster-id "$CLUSTER_ID" --force
# 4. Look for leftovers
oci lb load-balancer list -c "$COMPARTMENT_ID" --query 'data[]."display-name"'
oci nlb network-load-balancer list -c "$COMPARTMENT_ID" --query 'data.items[]."display-name"'
oci bv volume list -c "$COMPARTMENT_ID" --lifecycle-state AVAILABLE --query 'data[]."display-name"'
oci compute instance list -c "$COMPARTMENT_ID" --lifecycle-state RUNNING --query 'data[]."display-name"'
```

**Picture: the right order when you clean up**

```mermaid
flowchart LR
  A["1. Services,<br/>Ingresses"] --> B["2. PVCs"] --> C["3. Node pools"] --> D["4. Cluster"] --> E["5. Check for<br/>leftovers"]
  A -.->|removes| L["Load balancers"]
  B -.->|removes| V["Block volumes"]
```

**How to read it**

1. The upper line is the order of your work.
2. The dotted arrows show what disappears in OCI at this step.
3. A controller *inside* the cluster does this deletion. If you delete the cluster first, nobody is left to remove load balancers and volumes, and you keep paying.

To pause instead of deleting, scale the node pool to zero: `oci ce node-pool update --node-pool-id <id> --size 0 --force`. You still pay for an enhanced control plane, load balancers and volumes.

## Key points to remember

- Set a budget alert and a compartment quota before you create anything.
- A budget only informs you. A quota stops you.
- Every lab reads its settings from `env.sh`. If something is empty, run `source ~/oke-course/env.sh` again.
- The paid default is one enhanced cluster with three nodes. `LAB_PROFILE=free` makes it small.
- Clean up after each session: load balancers, node pools, volumes, then the cluster.

## Skill check

1. How many Ampere OCPUs are Always Free?
2. Your PVC asks for 5 GB. How much of the 200 GB allowance does it use?
3. Will a budget stop resources when it is exceeded?
4. Why delete Services before the cluster?

<details>
<summary>Answers</summary>

1. 2 OCPUs with 12 GB of memory when running all month.
2. 50 GB. OKE rounds block volume requests up to the 50 GB minimum.
3. No. It only sends alerts.
4. The cloud controller inside the cluster deletes the load balancer. Without the cluster, nothing cleans it up.

</details>

## References

- [Always Free resources](https://docs.oracle.com/en-us/iaas/Content/FreeTier/freetier_topic-Always_Free_Resources.htm)
- [Service limits](https://docs.oracle.com/en-us/iaas/Content/General/service-limits/default.htm)
- [Service change announcements](https://docs.oracle.com/en-us/iaas/Content/servicechanges.htm)
- [OCI CLI installation](https://docs.oracle.com/en-us/iaas/Content/API/SDKDocs/cliinstall.htm)
