# Module 0: Set Up Your Free Lab and Control Cost

**Level:** Beginner · **Cost:** Free

[Course home](README.md) · Next: [Module 1: Containerization](01-containerization.md)

Read this module before creating anything in OCI. It protects you from an unexpected bill.

## What you will be able to do

- Choose the cheapest way to practice each part of the course
- Create an OCI account, a compartment, a budget alert and a working CLI
- Clean up completely after every session

## 0.1 Three ways to practice

| Option | Use for | Cost |
|---|---|---|
| Local cluster (`kind`) | Modules 1 and 3, most YAML practice | Free |
| OCI Free Trial (credit for a limited period) | Every OKE module | Free until the credit or the period ends |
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
| Virtual nodes | Hourly fee per node plus the CPU and memory your pods use |
| Load balancers, block volumes, file storage, NAT gateway traffic, logs | Billed separately and often forgotten |

See the [OCI price list](https://www.oracle.com/cloud/price-list/) and [cost estimator](https://www.oracle.com/cloud/costestimator.html) for current rates. This course does not quote prices because they change.

**Default cluster type:** the Console creates an *enhanced* cluster unless you choose basic. The CLI and API create a *basic* cluster by default until June 15, 2027, when that default also becomes enhanced. Always state the type explicitly.

Limits for pay-as-you-go and trial accounts are lower than for committed contracts: **1 basic and 1 enhanced cluster per region, 3 virtual nodes per region and 2 pods per virtual node**. The labs are designed to fit.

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
```

Edit `env.sh`, set your region, then load it. Do this at the start of every session:

```bash
source ~/oke-course/env.sh
```

Create a budget with an email alert. A budget **warns** you. It does not stop spending.

```bash
read -rp "Alert email: " ALERT_EMAIL
BUDGET_ID=$(oci budgets budget budget create \
  --compartment-id "$TENANCY_ID" --amount 5 --reset-period MONTHLY \
  --target-type COMPARTMENT --targets "[\"$COMPARTMENT_ID\"]" \
  --display-name oke-course-budget --query 'data.id' --raw-output)
oci budgets budget alert-rule create --budget-id "$BUDGET_ID" \
  --type ACTUAL --threshold 50 --threshold-type PERCENTAGE \
  --recipients "$ALERT_EMAIL"
```

If a new compartment is not visible at once, wait a minute and try again.

## 0.7 The clean-up routine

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

To pause instead of deleting, scale the node pool to zero: `oci ce node-pool update --node-pool-id <id> --size 0 --force`. You still pay for an enhanced control plane, load balancers and volumes.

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
