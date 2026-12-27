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

## Time plan

**Total time.** First round: **3 h 5 min** in 2 sessions

| Part | Time | Round | Session |
|---|---|---|---|
| 0.1 Choose how you practice | 5 min | First | 1 |
| 0.2 Always Free limits that matter for OKE | 5 min | First | 1 |
| 0.3 What costs money | 10 min | First | 1 |
| 0.4 Lab 0A: Create the account safely | 30 min | First | 1 |
| 0.5 Lab 0B: Tools | 40 min | First | 1 |
| 0.6 Lab 0C: Compartment, budget and the variables file | 45 min | First | 2 |
| 0.7 The clean-up routine | 20 min | First | 2 |
| 0.8 Come back after a break | 5 min | First | 2 |
| 0.9 Finish for good | 10 min | First | 2 |
| Key points to remember | 5 min | First | 2 |
| Skill check | 10 min | First | 2 |

The times are estimates for a first try. [How to use them](README.md#how-much-time-you-need).

## 0.1 Choose how you practice

*Time: about 5 min*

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

*Time: about 5 min*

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

*Time: about 10 min*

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

**What each line does**

- `oci limits service list ... | grep -iE '...'`: lists the services that have limits, and keeps the ones for clusters, compute and load balancers.
- `oci limits value list --service-name container-engine`: shows how many clusters and nodes your account may have. `--all` reads all pages, and `--output table` makes it readable.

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

> **Time:** about 30 min
>
> **What we do:** You open the account and protect it.
>
> **Why:** An account with a payment method and no second factor is a real risk.
>
> **How:** You use the web page of Oracle. No commands.
>
> **You are done when:** You can sign in with a second factor, and you know your home region.

1. Sign up at [oracle.com/cloud/free](https://www.oracle.com/cloud/free/). Choose the home region carefully.
2. Turn on multi-factor authentication for your user.
3. Do not use the administrator user for daily work. You create a separate group in Module 4.

## 0.5 Lab 0B: Tools

> **Time:** about 40 min, and 10 min of it is waiting
>
> **What we do:** You install the tools, or use Cloud Shell, where they already exist.
>
> **Why:** All labs talk to OCI with the `oci` command and to Kubernetes with `kubectl`.
>
> **How:** The CLI signs each request with a key pair. You keep the private key and give the public key to OCI.
>
> **You are done when:** `oci iam region list` prints a table and no error.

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

**What each line does**

- `python3 -m venv ~/oci-venv`: makes a separate box for Python programs, so the CLI cannot disturb other software.
- `~/oci-venv/bin/pip install oci-cli`: installs the OCI CLI into this box.
- `export PATH=$PATH:~/oci-venv/bin`: tells the shell where to find `oci`. Add this line to `~/.bashrc` to keep it after a restart.
- `oci setup config`: asks for your user OCID, tenancy OCID and region, and makes a key pair.
- `cat ~/.oci/oci_api_key_public.pem`: shows the *public* key. Copy it to your profile in the Console. OCI then trusts requests that are signed with the private key.
- `oci iam region list --output table`: a harmless request. If it works, address, key and rights are all correct.

Install [kubectl](https://kubernetes.io/docs/tasks/tools/), [Helm](https://helm.sh/docs/intro/install/) and `jq` (`sudo apt install jq` on Ubuntu and WSL, `brew install jq` on a Mac). Keep kubectl within one minor version of the cluster. Terraform is needed only from Module 15.

**Check all tools at once:**

```bash
for T in git python3 curl openssl jq docker oci kubectl helm; do
  command -v "$T" >/dev/null && echo "ok       $T" || echo "MISSING  $T"
done
```

**What each line does**

- `for T in ...; do ... done`: does the same for each name in the list.
- `command -v "$T" >/dev/null && echo "ok" || echo "MISSING"`: asks the shell if it knows this program. If a line says `MISSING`, install it before you go on. If you use Podman, a missing `docker` is fine.

## 0.6 Lab 0C: Compartment, budget and the variables file

> **Time:** about 45 min, and 5 min of it is waiting
>
> **What we do:** You create a place for the labs (a compartment), a file with your settings, and a cost alarm.
>
> **Why:** With one compartment you can find and delete everything later. With one settings file you never copy an OCID by hand.
>
> **How:** The OCI CLI creates each thing and gives back its ID. You store the ID in `env.sh`.
>
> **You are done when:** `source ~/oke-course/env.sh; echo $COMPARTMENT_ID` prints an OCID, and the budget is visible in the Console.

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
export K8S_VERSION="v1.36.6"       # one behind the newest, so that Module 11 has something to upgrade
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

**What each line does**

- `mkdir -p ~/oke-course && cd ~/oke-course`: one folder for all lab files.
- `export TENANCY_ID="${OCI_TENANCY:-...}"`: takes the variable of Cloud Shell. If it is empty (`:-`), it reads the line `tenancy` from your CLI settings.
- `oci iam compartment create ... --query 'data.id' --raw-output`: creates the compartment, waits until it is `ACTIVE`, and prints only its OCID. `$( )` puts this text into `COMPARTMENT_ID`.
- `cat > env.sh <<ENV`: writes the file. Here the variables are filled in **now**, because the marker `ENV` has no quotes.
- `oci os ns get`: asks for the *namespace* of your tenancy. It is a part of every image address.
- `cat >> env.sh <<'ENV'`: adds more lines. Because of the quotes, nothing is filled in now. The `if` runs later, each time you load the file.
- `LAB_PROFILE ... if ... else ... fi`: chooses small free machines or normal paid ones for all later labs.
- `oke_image() { ... }`: a function, which means a command of your own. It asks OCI for all node images and picks the newest one for a version and a processor.

**Why not the newest Kubernetes version?** In December 2026 the newest one is `v1.37.1`. You start one minor version lower on purpose, because you practise the upgrade in Module 11. Versions change every few months. After your first `source`, look which ones exist with `oci ce cluster-options get --cluster-option-id all --query 'data."kubernetes-versions"'`. Choose the highest patch of the **second newest** minor version, and never one that ends in `.0`.

`oke_image` needs `jq`. Images ending in `-878` are skipped because Oracle says not to use them for self-managed nodes. For a cheaper paid lab, set `NODE_COUNT=2`. If E5 is not offered in your region, use `VM.Standard.E4.Flex`.

Edit `env.sh`, set your region, then load it. Do this at the start of every session:

```bash
source ~/oke-course/env.sh
```

**What each line does**

- `source ~/oke-course/env.sh`: runs the file in *this* terminal, so its variables and the function `oke_image` exist here. A new terminal knows nothing, so load it each time.

Create a budget with an email alert. Set the amount to what you are willing to spend in a month, in your account's currency. A budget **warns** you. It does not stop spending.

**Run the next line alone**, type your answer and press Enter:

```bash
read -rp "Alert email: " ALERT_EMAIL
```

Then go on:

```bash
BUDGET_ID=$(oci budgets budget budget create \
  --compartment-id "$TENANCY_ID" --amount 50 --reset-period MONTHLY \
  --target-type COMPARTMENT --targets "[\"$COMPARTMENT_ID\"]" \
  --display-name oke-course-budget --query 'data.id' --raw-output)
oci budgets budget alert-rule create --budget-id "$BUDGET_ID" \
  --type ACTUAL --threshold 50 --threshold-type PERCENTAGE \
  --recipients "$ALERT_EMAIL"
```

**What each line does**

- `read -rp "Alert email: " ALERT_EMAIL`: asks you a question and stores the answer. So your address is not saved in the history.
- `oci budgets budget budget create`: creates a budget of 50 for each month. `--targets` says which compartment is watched.
- `oci budgets budget alert-rule create`: sends an email when 50 percent is *really* used (`ACTUAL`). `FORECAST` would warn when the forecast is too high.

If a new compartment is not visible at once, wait a minute and try again.

### How to read any command in this course

Every command has the same build. Learn it once, and you can read all of them:

```text
oci   ce        node-pool   update   --node-pool-id "$NODE_POOL_ID"   --size 3
tool  service   thing       action   option with a value              option with a value

kubectl   -n demo          get      pods    -o wide
tool      where: which     action   thing   how to show it
          namespace
```

**Options that you see again and again with `oci`**

| Option | What it does | Why we use it |
|---|---|---|
| `-c`, `--compartment-id` | Says in which compartment | Everything in OCI lives in a compartment |
| `--query '...'` | Keeps only a part of the answer | The full answer is often hundreds of lines |
| `--raw-output` | Prints the text without quotes | So that it can go into a variable |
| `--output table` | Prints a table and not JSON | Easier for people |
| `--wait-for-state X` | Waits until the work has this state | The next command needs the finished thing |
| `--force` | Does not ask "are you sure?" | Scripts cannot answer. **Check the ID before you press Enter** |
| `--from-json file://x.json` | Reads the input from a file | For long settings |

**Options that you see again and again with `kubectl`**

| Option | What it does |
|---|---|
| `-n demo` / `-A` | In the namespace `demo` / in all namespaces |
| `-f file.yaml` | From this file |
| `-l app=web` | Only objects with this label |
| `-o wide`, `-o yaml`, `-o jsonpath='...'` | More columns, the whole object, or only one field |
| `-w` | Watches and prints each change. Ctrl+C stops it |
| `--dry-run=client -o yaml` | Creates nothing, prints the YAML |
| `--ignore-not-found` | No error if it is already gone |

**Signs of the shell**

| Sign | Meaning |
|---|---|
| `NAME=$(command)` | Runs the command and stores its output in `NAME` |
| `"$NAME"` | The stored value. The quotes protect spaces |
| `a && b` | Runs `b` only if `a` worked |
| `a \| b` | Gives the output of `a` to `b` |
| `\` at the end of a line | The command goes on in the next line |
| `# text` | A comment. The shell ignores it |
| `<something>` | **You** replace this, with the `<` and `>`. For example `<node-name>` |

**How to copy commands safely**

1. **Do not paste a whole block at once.** Run one command, look at the result, and then take the next one. A command that ends with `\` continues in the next line, so copy these lines together. The same is true from `cat > file <<...` to its end word.
2. **Some commands wait for you.** `read` asks a question, and `-w`, `port-forward` and `logs -f` run until you press Ctrl+C. If you paste more lines behind them, these lines can get lost, or are taken as your answer.
3. **An empty variable is the most common mistake.** If a command complains about a missing ID, look at the variable, for example `echo "$CLUSTER_ID"`. If it is empty, load `env.sh` again.
4. If the terminal shows only `>` and waits, a quote or an end word is missing. Press Ctrl+C and start this command again.

**Four questions before each command:** What does it change? In which cluster and compartment? What do I expect to see? How do I undo it?

## 0.7 The clean-up routine

*Time: about 20 min*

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

**What each line does**

- `source ~/oke-course/env.sh`: loads the IDs for the commands below.
- `kubectl get svc -A | grep LoadBalancer`: finds each Service that has a paid load balancer, in all namespaces (`-A`).
- `kubectl delete ingress --all -A`, `kubectl delete svc <name>`: Kubernetes deletes the OCI load balancer together with the object. This works only while the cluster still lives.
- `kubectl get pvc -A`, `kubectl delete pvc --all -n <namespace>`: the same for disks. **The data is gone after this**.
- `oci ce node-pool list`, `oci ce node-pool delete`: finds the pools and deletes them, together with their machines. `--force` means "do not ask me".
- `oci ce cluster delete`: deletes the control plane, and the hourly cluster fee ends.
- `oci lb ... list`, `oci nlb ... list`, `oci bv volume list`, `oci compute instance list`: four checks for things that are left over. Each empty list is good news.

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

## 0.8 Come back after a break

*Time: about 5 min*

You deleted the cluster to save money, and now you want to continue with Module 10? This is normal, and takes about half an hour. Your files in `~/oke-course` and the network in OCI are still there.

| Step | What to do |
|---|---|
| 1 | `source ~/oke-course/env.sh` |
| 2 | Only **steps 5, 6 and 7** of [Lab 4B](04-oke-introduction-managed-nodes.md): cluster, node pool, access. Do the steps 1 to 4 again only if you deleted the network too |
| 3 | `source ~/oke-course/env.sh` again. The new OCIDs were added at the end of the file, and the last value wins |
| 4 | Your application, if the next module needs it: [Lab 8B](08-deployments-and-load-balancing.md) (the application `demo`), and Lab 8A (`shop`) for the network policies of Module 13 |
| 5 | Look at the box **Before you start** at the beginning of the module |

**Two traps:**

- The new cluster has a **new OCID**. IAM policies that contain the old one (labs 8G, 10F, 13E and 14B) no longer match. Delete them and create them again.
- An old `kubectl` context may still point to the deleted cluster. `kubectl config current-context` shows which one you use.

## 0.9 Finish for good

*Time: about 10 min*

When you no longer need the course, delete everything. First do the clean-up routine of 0.7. Then ask OCI what is left in your compartment:

```bash
source ~/oke-course/env.sh
oci search resource structured-search \
  --query-text "query all resources where compartmentId = '$COMPARTMENT_ID'" \
  --query 'data.items[].{type:"resource-type",name:"display-name",state:"lifecycle-state"}' --output table
```

**What each line does**

- `oci search resource structured-search`: searches through all services at once, in your region.
- `--query-text "query all resources where compartmentId = ..."`: only things that are directly in your course compartment. Entries with the state `TERMINATED` or `DELETED` disappear by themselves later.

Delete what you see, from top to bottom:

| What | Where it came from | Note |
|---|---|---|
| Instances, databases, file systems and mount targets, volumes, **backups** | Modules 7, 8, 9, 16 | These cost money. Look also in the second region if you did Lab 16A |
| Bastion, log groups, alarms, topics, capacity reservations | Modules 5, 10, 12 | |
| Images in the registry, buckets | Modules 2, 13, 32 | A bucket must be empty before you can delete it |
| Vault | Module 14 | OCI deletes a vault only after a waiting time of at least 7 days. Data that was encrypted with its keys is lost |
| VCN | Lab 4B | The Console can delete the VCN together with its subnets and gateways |
| Policies in this compartment, dynamic groups and the budget | Modules 0, 7, 8, 9, 14 | Dynamic groups and the budget are in the root compartment |
| The compartment `oke-course` | Module 0 | Possible only when it is empty |

At the end, delete your auth token, your Customer Secret Key and your API key in the Console, if you made them only for this course. Look at **Billing & Cost Management > Cost Analysis** after two days: the costs of the compartment must be zero.

## Key points to remember

*Time: about 5 min*

- Set a budget alert and a compartment quota before you create anything.
- A budget only informs you. A quota stops you.
- Every lab reads its settings from `env.sh`. If something is empty, run `source ~/oke-course/env.sh` again.
- The paid default is one enhanced cluster with three nodes. `LAB_PROFILE=free` makes it small.
- Clean up after each session: load balancers, node pools, volumes, then the cluster.

## Skill check

*Time: about 10 min*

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
