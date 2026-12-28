# Module 0: Set up your tools, account and cost control

**Level:** Beginner · **Cost:** Free. The OCI account asks for a payment card

Previous: [Foundation 3: Git and infrastructure as code](00-3-foundations-git-and-infrastructure-as-code.md) · [Course home](README.md) · Next: [Module 1: First steps and the Terraform workflow](01-first-steps-and-workflow.md)

> **Before you start.** You need [Foundation 1](00-1-foundations-computer-and-command-line.md) to [Foundation 3](00-3-foundations-git-and-infrastructure-as-code.md). You can do modules 1 to 11 and 16 to 22 **without any cloud account**. So you may do sections 0.4 to 0.6 later, before Module 12.

## Learning objectives

After this module you can:

- Install Terraform and check that it works
- Use an editor that knows Terraform
- Know how each lab of this course is built
- Prepare an OCI account with an API key, a compartment and a budget
- Delete everything after a lab, and prove that it is gone

## Time plan

**Total time.** First round: **2 h 45 min** in 2 sessions

| Part | Time | Round | Session |
|---|---|---|---|
| Start from zero | 5 min | First | 1 |
| Lab 0A: Install Terraform | 25 min | First | 1 |
| Lab 0B: Editor and shell comfort | 15 min | First | 1 |
| 0.1 How the labs work | 15 min | First | 1 |
| 0.2 The finish line of every lab | 5 min | First | 1 |
| 0.3 Terraform and your secrets | 10 min | First | 1 |
| 0.4 Your OCI account | 20 min | First | 2 |
| Lab 0C: Compartment, API key and budget | 40 min | First | 2 |
| 0.5 The clean-up routine for OCI | 5 min | First | 2 |
| 0.6 Come back after a break | 5 min | First | 2 |
| Common problems | 5 min | First | 2 |
| Key points to remember | 5 min | First | 2 |
| Skill check | 10 min | First | 2 |

The times are estimates for a first try. [How to use them](README.md#how-much-time-you-need).

## Start from zero

*Time: about 5 min*

Terraform is **one single file**, a program. There is no server and no service in the background. Around it you need an editor, Git, and for some labs Docker. This is your toolbox:

| Tool | Needed for | Cost |
|---|---|---|
| Terraform 1.17 or newer | Everything | Free |
| Git | Everything | Free |
| Visual Studio Code | Writing files | Free |
| `jq` | Reading JSON output | Free |
| Docker | Labs with containers, from Module 4 | Free for learning |
| OCI account and OCI CLI | Stage 4 | Free tier, or paid |

## Lab 0A: Install Terraform

> **Time:** about 25 min
>
> **What we do:** You install Terraform and check the version.
>
> **Why:** Without it, nothing works.
>
> **How:** With the package manager of your system, so that updates are easy.
>
> **You are done when:** `terraform version` prints 1.17 or newer.

### Ubuntu, Debian and WSL

```bash
# fragment: for your own computer
sudo apt-get update && sudo apt-get install -y wget gpg unzip jq git
wget -O- https://apt.releases.hashicorp.com/gpg | sudo gpg --dearmor -o /usr/share/keyrings/hashicorp-archive-keyring.gpg
echo "deb [arch=$(dpkg --print-architecture) signed-by=/usr/share/keyrings/hashicorp-archive-keyring.gpg] https://apt.releases.hashicorp.com $(grep -oP '(?<=UBUNTU_CODENAME=).*' /etc/os-release || lsb_release -cs) main" | sudo tee /etc/apt/sources.list.d/hashicorp.list
sudo apt-get update && sudo apt-get install -y terraform
```

**What each line does**

- Line 1 updates the package list, and installs small helpers.
- Line 2 downloads HashiCorp's public key. With it, your system can check that the packages are genuine.
- Line 3 adds HashiCorp's package list. The long part finds the name of your Ubuntu version.
- Line 4 installs Terraform.

### macOS

```bash
# fragment: for your own computer
brew tap hashicorp/tap
brew install hashicorp/tap/terraform jq git
```

`brew` is the package manager Homebrew. `brew tap` adds HashiCorp's own list.

### Oracle Linux, RHEL and Fedora

```bash
# fragment: for your own computer
sudo dnf install -y dnf-plugins-core
sudo dnf config-manager --add-repo https://rpm.releases.hashicorp.com/RHEL/hashicorp.repo
sudo dnf install -y terraform jq git
```

### Without a package manager

Download the zip file for your system from the [Terraform install page](https://developer.hashicorp.com/terraform/install), unpack it, and move the file `terraform` to `/usr/local/bin`.

### Check it

```bash
terraform version
terraform -help | head -20
```

```text
Terraform v1.
The available commands for execution are listed below.
```

**What each line does**

- `terraform version`: prints the version. Later it also prints the versions of the providers in the current folder.
- `terraform -help | head -20`: the main commands. `terraform plan -help` shows the options of one command.

> **News, December 2026.** HashiCorp reported unauthorised access to its build systems and to HCP Terraform (bulletin **HCSEC-2026-64**, first published on 7 December 2026). According to the reports that we could read, HashiCorp found no evidence that published releases were changed, and advised against automatic upgrades until its checks are finished. Before you install, read the [current state of the bulletin](https://discuss.hashicorp.com/t/hcsec-2026-64-security-update-regarding-hashicorp-ci-systems-updated-december-17-2026/78844). This course was tested with version 1.17.3, published on 2 December 2026. [Module 20](20-hcp-terraform-and-opentofu.md#201-first-the-security-news) has more.

**Several versions on one computer.** At work, each project can need another version. Tools such as [tfenv](https://github.com/tfutils/tfenv) and [mise](https://mise.jdx.dev/) install them side by side. You do not need this now.

## Lab 0B: Editor and shell comfort

> **Time:** about 15 min
>
> **What we do:** You install Visual Studio Code with the Terraform extension, and switch on tab completion.
>
> **Why:** The editor finds mistakes while you type, and formats your files.
>
> **How:** One extension, two settings.
>
> **You are done when:** A `.tf` file has colours, and Tab completes `terraform val` to `validate`.

1. Install [Visual Studio Code](https://code.visualstudio.com/). On Windows also install the extension **WSL**, and start the editor from Ubuntu with `code .`
2. Open *Extensions*, search **HashiCorp Terraform**, and install it.
3. Open the settings as JSON and add:

```json
{
  "[terraform]": { "editor.formatOnSave": true },
  "[terraform-vars]": { "editor.formatOnSave": true }
}
```

These lines format each Terraform file when you save it.

```bash
# fragment: for your own computer
terraform -install-autocomplete
echo "alias tf=terraform" >> ~/.bashrc
```

- `terraform -install-autocomplete`: from the next terminal on, Tab completes Terraform commands.
- `alias tf=terraform`: you can type `tf plan`. The course always writes the long name.

## 0.1 How the labs work

*Time: about 15 min*

Each lab begins with a box: **time, what we do, why, how, and when you are done**. Then come the files and commands, and after them *What each line does*.

**One folder for each lab.** Everything lives in `~/tf-course`. Each lab begins with a line such as `mkdir -p ~/tf-course/lab-1a && cd ~/tf-course/lab-1a`.

**Files.** The first line of a file block says the name:

```hcl
# main.tf (fragment, only an example)
resource "local_file" "hello" {
  filename = "hello.txt"
  content  = "Hello"
}
```

So you create a file `main.tf` in the folder of the lab and paste the block. If the first line says `(add)`, put the block at the **end** of the existing file.

**Marks in this course**

| Mark | Meaning |
|---|---|
| A block in `bash` | Type it in the terminal, line by line. Do not paste a whole block |
| A block without colours after "You see" | Output of the program. `...` means: here is more, or it is different for you |
| `# fragment` | An example or a part. The labs do not need it as a file |
| `<something>` | Replace it with your own value |
| **Needs: an OCI account** | Not local. Extra cost is marked in the time plan |

**Line by line.** If you paste ten lines, the third one can fail, and the other seven run anyway. Run one line, read the answer, and go on.

**`yes`.** `terraform apply` and `terraform destroy` show a plan and ask `Enter a value:`. Read the plan and type `yes`. Nothing else is accepted.

**Provider downloads.** Each lab folder downloads its providers again. The OCI provider is large. A shared cache saves time and disk space:

```bash
mkdir -p ~/.terraform.d/plugin-cache
echo 'plugin_cache_dir = "$HOME/.terraform.d/plugin-cache"' > ~/.terraformrc
cat ~/.terraformrc
```

```text
plugin_cache_dir = "$HOME/.terraform.d/plugin-cache"
```

- `mkdir`: makes the folder. Terraform does not make it for you.
- `~/.terraformrc`: the settings file of the Terraform program itself.

## 0.2 The finish line of every lab

*Time: about 5 min*

A lab is finished when it is **cleaned up**:

```bash
# fragment: at the end of each lab
terraform destroy
terraform state list
```

- `terraform destroy`: deletes everything that this folder created.
- `terraform state list`: must print **nothing**. Then Terraform manages nothing here any more.

If you delete the folder before `terraform destroy`, Terraform forgets the resources. They stay in the cloud **and cost money**. This is the most expensive beginner mistake.

## 0.3 Terraform and your secrets

*Time: about 10 min*

Learn these rules before you have a cloud key:

1. **Never write a password or key into a `.tf` file.**
2. **State files can contain passwords in plain text.** Never put them into Git, a chat or a support ticket.
3. Take secrets from environment variables, or from a vault. [Module 14](14-oci-iam-database-secrets.md) shows how.
4. OCIDs are not passwords. But do not publish them, because they help an attacker.
5. Use the `.gitignore` from [Foundation 3](00-3-foundations-git-and-infrastructure-as-code.md#lab-f3a-git-for-infrastructure-files) in each project.

## 0.4 Your OCI account

*Time: about 20 min*

You need this for Stage 4. An OCI account has two kinds of free offers:

| Offer | What you get |
|---|---|
| **Free Trial** | A credit for 30 days, for almost all services |
| **Always Free** | Small resources without a time limit: Arm servers with together 2 OCPUs and 12 GB, two AMD micro servers, two small Autonomous Databases, one small MySQL HeatWave, 200 GB block storage, 20 GB Object Storage, a load balancer with 10 Mbps, and 150 secrets |

After the trial, an account without upgrade keeps the Always Free resources. A **Pay As You Go** account also has the Always Free amounts, and pays only for more. The exact limits change, so read the [Always Free page](https://docs.oracle.com/en-us/iaas/Content/FreeTier/freetier_topic-Always_Free_Resources.htm).

**Where this course needs more than Always Free:** a NAT gateway needs a paid account, although it has no price of its own. OKE nodes with the default size, and larger servers, cost money. The time plan marks labs with real cost as *Extra cost*.

1. Go to [oracle.com/cloud/free](https://www.oracle.com/cloud/free/) and register. The home region cannot be changed later. Always Free compute works only there.
2. Switch on multi-factor authentication for your user.
3. Do not work with the administrator account for daily work in a company. For your own learning account it is acceptable.

## Lab 0C: Compartment, API key and budget

> **Time:** about 40 min
>
> **Needs:** an OCI account. All steps are free.
>
> **What we do:** You prepare a safe corner in your account, and give Terraform a key.
>
> **Why:** Labs in their own compartment are easy to find and delete. A budget warns you before the bill.
>
> **How:** In the Console, and with the OCI CLI.
>
> **You are done when:** `oci os ns get` prints your namespace, and the budget is visible in the Console.

**1. Install the OCI CLI** with the [official quickstart](https://docs.oracle.com/en-us/iaas/Content/API/SDKDocs/cliinstall.htm). Check with `oci --version`.

**2. Create the API key and the settings file:**

```bash
oci setup config
cat ~/.oci/oci_api_key_public.pem
```

- `oci setup config`: asks for user OCID, tenancy OCID and region. You find them in the Console: click your profile picture. It creates a key pair and the file `~/.oci/config`.
- `cat ...public.pem`: prints the **public** half. In the Console, open your user, then *API keys*, *Add API key*, *Paste public key*, and paste it.

The private key `~/.oci/oci_api_key.pem` stays on your computer. Nobody else ever gets it.

**3. Test it:**

```bash
oci os ns get
```

- It asks for the Object Storage namespace of your account. An answer proves that key, user and region are right.

**4. Create a compartment for the course:**

```bash
export TENANCY_ID=$(grep -m1 '^tenancy' ~/.oci/config | cut -d= -f2 | tr -d ' ')
oci iam compartment create --compartment-id "$TENANCY_ID" --name tf-course --description "Terraform course labs"
export COMPARTMENT_ID=$(oci iam compartment list --compartment-id "$TENANCY_ID" --name tf-course --query 'data[0].id' --raw-output)
echo "$COMPARTMENT_ID"
```

- `TENANCY_ID=$(...)`: reads the ID of your account from the settings file. `grep` finds the line, `cut` takes the part after `=`, and `tr` removes spaces.
- `oci iam compartment create`: creates the compartment inside the root compartment.
- `COMPARTMENT_ID=$(...)`: asks for its ID, and stores it.

**5. Save your settings, so that each OCI lab can load them:**

```bash
cat > ~/tf-course/env.sh <<EOF
export TF_VAR_tenancy_id="$TENANCY_ID"
export TF_VAR_compartment_id="$COMPARTMENT_ID"
export TF_VAR_region="$(grep -m1 '^region' ~/.oci/config | cut -d= -f2 | tr -d ' ')"
EOF
chmod 600 ~/tf-course/env.sh
source ~/tf-course/env.sh && echo "$TF_VAR_region"
```

- Terraform reads each environment variable that begins with `TF_VAR_`. So no OCID stands in your files.
- `chmod 600`: only you can read the file.
- `source`: loads it into this terminal. Do this at the start of each OCI session.

**6. Create a budget.** In the Console: *Billing & Cost Management*, *Budgets*, *Create budget*. Scope: the compartment `tf-course`. Amount: for example 10. Add an alert rule at 50% of the **actual** spend, with your mail address. A budget **warns**, but it does not stop anything. [Module 14](14-oci-iam-database-secrets.md) creates budgets and quotas with Terraform.

## 0.5 The clean-up routine for OCI

*Time: about 5 min*

After each OCI session:

1. Run `terraform destroy` in every lab folder of today.
2. Check with a search over the whole account:

```bash
# fragment: needs your OCI account
oci search resource structured-search --query-text "query all resources where compartmentId = '$TF_VAR_compartment_id' && lifecycleState != 'TERMINATED' && lifecycleState != 'DELETED'" --query 'data.items[].{type:"resource-type",name:"display-name",state:"lifecycle-state"}' --output table
```

- It lists everything that still exists in the course compartment. An empty table is what you want.

3. Look at *Cost Analysis* once a week. The numbers arrive with a delay of some hours.

## 0.6 Come back after a break

*Time: about 5 min*

```bash
# fragment: needs your OCI account
source ~/tf-course/env.sh
oci os ns get
terraform version
```

If the second command fails, the key is missing or the region is wrong. If you finish the course for good: destroy all labs, delete the API key in the Console, delete the compartment, and close the budget.

## Common problems

*Time: about 5 min*

| You see | Reason | Fix |
|---|---|---|
| `terraform: command not found` | Not installed, or not in the `PATH` | Open a new terminal. Check with `which terraform` |
| `NotAuthenticated` | The key does not belong to this user, or the clock of the computer is wrong | Compare the fingerprint in the Console. In WSL, run `wsl --shutdown` in PowerShell, and start again |
| `NotAuthorizedOrNotFound` | Missing permission, or the wrong OCID | Check compartment and region |
| `There is no package for ...` in `init` | No version of the provider for your system | Use the newest provider version |
| The plugin cache folder is an error | The folder does not exist | `mkdir -p ~/.terraform.d/plugin-cache` |

## Key points to remember

*Time: about 5 min*

- Terraform is one program. No server is needed.
- Work line by line, and read the answers.
- A lab is finished when `terraform state list` prints nothing.
- Never delete a folder before `terraform destroy`.
- A budget warns. It does not stop.

## Skill check

*Time: about 10 min*

1. Which command shows the installed version?
2. What do you type when `terraform apply` asks for a value?
3. Why must you not delete the lab folder first?
4. What does an environment variable `TF_VAR_region` do?
5. Does a budget stop your servers?
6. Which half of the API key goes to the Console?
7. Why does the course use its own compartment?

<details>
<summary>Answers</summary>

1. `terraform version`.
2. `yes`, after you have read the plan.
3. The state file is there. Without it Terraform does not know the resources, and they continue to cost money.
4. It gives a value to the Terraform variable `region`.
5. No. It only sends a message.
6. The public half. The private key stays with you.
7. You can find, limit and delete everything of the course in one place.

</details>

## References

- [Install Terraform](https://developer.hashicorp.com/terraform/install)
- [Terraform CLI configuration file](https://developer.hashicorp.com/terraform/cli/config/config-file)
- [OCI CLI quickstart](https://docs.oracle.com/en-us/iaas/Content/API/SDKDocs/cliinstall.htm)
- [Always Free resources](https://docs.oracle.com/en-us/iaas/Content/FreeTier/freetier_topic-Always_Free_Resources.htm)
- [OCI budgets](https://docs.oracle.com/en-us/iaas/Content/Billing/Concepts/budgetsoverview.htm)
