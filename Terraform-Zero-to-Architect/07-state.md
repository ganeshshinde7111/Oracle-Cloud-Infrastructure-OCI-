# Module 7: State

**Level:** Intermediate · **Cost:** Free, on your own computer

Previous: [Module 6: Dependencies, lifecycle and provisioners](06-dependencies-lifecycle-provisioners.md) · [Course home](README.md) · Next: [Module 8: Remote state, locking and workspaces](08-remote-state-locking-workspaces.md)

> **Before you start.** You need [Module 5](05-loops-dynamic-blocks-functions.md) and [Module 6](06-dependencies-lifecycle-provisioners.md).

## Learning objectives

After this module you can:

- Explain why Terraform needs a state, and what is in it
- Read the state with the CLI
- Move and remove entries safely
- Make a backup, and restore it
- Name the five rules for handling state

## Time plan

**Total time.** First round: **2 h 20 min** in 2 sessions

| Part | Time | Round | Session |
|---|---|---|---|
| Start from zero | 15 min | First | 1 |
| 7.1 What the state does | 10 min | First | 1 |
| Lab 7A: Look into the state | 30 min | First | 1 |
| 7.2 Change the state: three operations | 10 min | First | 1 |
| Lab 7B: Rename without rebuilding | 25 min | First | 1 |
| Lab 7C: Lose the state, and get it back | 25 min | First | 2 |
| 7.3 The five rules | 5 min | First | 2 |
| Common problems | 5 min | First | 2 |
| Key points to remember | 5 min | First | 2 |
| Skill check | 10 min | First | 2 |

The times are estimates for a first try. [How to use them](README.md#how-much-time-you-need).

## Start from zero

*Time: about 15 min*

### The problem

Your file says: "one server with the name web". In the cloud there are 200 servers. Which one is yours? And if you delete the block from the file, how does Terraform know what to delete? The file is empty now.

### The idea

Terraform keeps a **notebook**: the state. For each resource it writes down: *"the block `oci_core_instance.web` in the code is the server `ocid1.instance...` in the cloud."*

| | Comparison |
|---|---|
| Configuration (`.tf`) | The shopping list: what you want |
| State (`terraform.tfstate`) | The cloakroom ticket: which coat is yours |
| Real infrastructure | The coats in the cloakroom |

If you lose the ticket, the coat is still there. But nobody knows that it is yours. This is exactly what happens when you lose the state: the servers run, they cost money, and Terraform knows nothing about them.

![Files, state and reality are compared at each plan](images/state.gif)

1. You write a block. State and cloud are empty.
2. `apply` creates the server. The cloud gives it an ID.
3. Terraform writes the ID into the state.
4. At the next plan, Terraform reads the ID from the state, and asks the cloud: what does it look like now?
5. It compares the answer with your files.
6. You remove the block. The state still knows the ID, so Terraform can delete the server.

## 7.1 What the state does

*Time: about 10 min*

The four jobs of the state (the exam asks for them):

1. **Mapping:** which block belongs to which real thing.
2. **Metadata:** dependencies, so that deletion works in the right order even when the block is gone.
3. **Performance:** it stores all attributes. In very large projects you can plan without asking for each one (`-refresh=false`).
4. **Working together:** a remote state is shared by the team, and can be locked.

**What is inside?**

| Field | Meaning |
|---|---|
| `version` | Format of the file, now 4 |
| `terraform_version` | The last Terraform version that wrote it |
| `serial` | Grows by one at each change |
| `lineage` | A unique ID from the first day. It prevents that you mix two states |
| `outputs` | The output values |
| `resources` | Each resource with **all** its attributes, passwords included |

## Lab 7A: Look into the state

> **Time:** about 30 min
>
> **What we do:** You create resources, and look at them with each reading command.
>
> **Why:** The first question in every problem is: what does Terraform believe?
>
> **How:** With `state list`, `state show`, `show -json` and `jq`.
>
> **You are done when:** You can find the ID of any resource without opening the file.

```bash
mkdir -p ~/tf-course/lab-7a && cd ~/tf-course/lab-7a
```

```hcl
# main.tf
terraform {
  required_providers {
    local = {
      source  = "hashicorp/local"
      version = "~> 2.5"
    }
    random = {
      source  = "hashicorp/random"
      version = "~> 3.6"
    }
  }
}

resource "random_pet" "team" {}

resource "local_file" "server" {
  for_each = toset(["web", "db"])
  filename = "${path.module}/servers/${each.key}.txt"
  content  = "${each.key} of team ${random_pet.team.id}\n"
}

output "team" {
  value = random_pet.team.id
}
```

```bash
terraform init
terraform apply
terraform state list
terraform state show 'local_file.server["web"]'
terraform show -json | jq -r '.values.root_module.resources[] | "\(.address)  \(.values.id)"'
jq '{serial, lineage, terraform_version}' terraform.tfstate
jq -r '.resources[0].type' terraform.tfstate
```

```text
local_file.server["db"]
local_file.server["web"]
random_pet.team
resource "local_file" "server" {
  "serial": 
  "lineage": "
```

**What each line does**

- `state list`: all addresses. You can filter: `terraform state list 'local_file.server'`.
- `state show 'ADDRESS'`: all attributes of one resource. Put the address in **single quotes**, because Bash removes the `"` inside.
- `terraform show -json | jq ...`: the official way for scripts. Its format is stable. The format of the file itself is not.
- `jq '{serial, ...}' terraform.tfstate`: we look into the file only to learn.

## 7.2 Change the state: three operations

*Time: about 10 min*

Sometimes the notebook must change, but the real thing must **not**:

| You want | Old way (command) | Better way (code) |
|---|---|---|
| Rename or move a resource | `terraform state mv OLD NEW` | `moved` block |
| Terraform forgets it, but it lives on | `terraform state rm ADDRESS` | `removed` block |
| Terraform learns an existing thing | `terraform import ADDRESS ID` | `import` block |

**Why is code better?** It is visible in the pull request, the plan shows it before it happens, and it works for every environment. The commands work immediately, for one state, and only you know about it. [Module 9](09-import-refactoring-drift-recovery.md) teaches the blocks. The commands are still in the exam, and good in an emergency.

## Lab 7B: Rename without rebuilding

> **Time:** about 25 min
>
> **What we do:** You rename a resource in the code. First you see the damage in the plan, and then you repair it with `state mv`.
>
> **Why:** A new name in the code means for Terraform: delete the old one, create a new one.
>
> **How:** The state gets the new name before the plan.
>
> **You are done when:** The plan after the move says *No changes*.

```bash
mkdir -p ~/tf-course/lab-7b && cd ~/tf-course/lab-7b
```

```hcl
# main.tf
terraform {
  required_providers {
    local = {
      source  = "hashicorp/local"
      version = "~> 2.5"
    }
  }
}

resource "local_file" "server1" {
  filename = "${path.module}/server.txt"
  content  = "important data\n"
}
```

```bash
terraform init
terraform apply
sed -i.bak 's/"server1"/"database"/' main.tf && rm main.tf.bak
terraform plan
terraform state mv local_file.server1 local_file.database
terraform plan
terraform state rm local_file.database
ls server.txt
terraform plan
```

```text
  # local_file.database will be created
  # local_file.server1 will be destroyed
  # (because local_file.server1 is not in configuration)
Successfully moved 1 object(s).
No changes. Your infrastructure matches the configuration.
Successfully removed 1 resource instance(s).
server.txt
Plan: 1 to add, 0 to change, 0 to destroy.
```

**What each line does**

- `sed`: renames the resource in the code.
- First plan: one to create and one to destroy. With a real database, the data would be gone.
- `state mv`: changes the name in the state. Nothing else happens.
- Second plan: no changes. Code and state agree.
- `state rm`: Terraform forgets the file. `ls` proves that the file still exists.
- Third plan: Terraform wants to create it, because it does not know that it exists.

Clean up. The file is no longer managed, so you delete it yourself:

```bash
rm server.txt
terraform state list
```

## Lab 7C: Lose the state, and get it back

> **Time:** about 25 min
>
> **What we do:** You make a backup, delete the state "by accident", see what happens, and restore it.
>
> **Why:** You want to make this experience here, and not at work.
>
> **How:** With `state pull` and `state push`, and with the backup file.
>
> **You are done when:** After the restore, the plan says *No changes*.

```bash
mkdir -p ~/tf-course/lab-7c && cd ~/tf-course/lab-7c
```

```hcl
# main.tf
terraform {
  required_providers {
    random = {
      source  = "hashicorp/random"
      version = "~> 3.6"
    }
  }
}

resource "random_pet" "a" {}
resource "random_pet" "b" {}
```

```bash
terraform init
terraform apply
terraform state pull > backup.json
mv terraform.tfstate lost.tfstate
terraform state list
terraform plan
terraform state push backup.json
terraform state list
terraform plan
terraform destroy
ls terraform.tfstate*
```

```text
No state file was found!
Plan: 2 to add, 0 to change, 0 to destroy.
random_pet.a
random_pet.b
No changes. Your infrastructure matches the configuration.
terraform.tfstate.backup
```

**What each line does**

- `state pull > backup.json`: prints the current state. It works with every backend. **The backup contains all secrets.** Treat it like the state.
- `mv ...`: the accident. The plan wants to build everything again. In a cloud you would now get errors such as *already exists*, or you would pay twice.
- `state push backup.json`: writes the backup back. Terraform refuses if the `lineage` is different, or if the `serial` is older than the current one. `-force` switches this protection off, so think before you use it.
- `terraform.tfstate.backup`: Terraform keeps the version before the last change. That is only **one** step back.

**In real projects** you use a remote backend with **versioning**. Then each old version is still there. That is the next module.

## 7.3 The five rules

*Time: about 5 min*

1. **Never edit the state by hand.** Use the commands or the blocks.
2. **Never put it into Git.** It contains secrets, and two people would overwrite each other.
3. **Store it remotely, with versions, encryption and locking.**
4. **Few people may read it.** Reading the state means reading all passwords in it.
5. **Keep it small.** One state for everything is slow and dangerous ([Module 22](22-large-estates-and-module-design.md)).

## Common problems

*Time: about 5 min*

| You see | Reason | Fix |
|---|---|---|
| `No instance found for the given address` | Quotes or spelling | `terraform state list`, and single quotes around the address |
| `Error acquiring the state lock` | Another run is active, or it crashed | [Module 8](08-remote-state-locking-workspaces.md) |
| `state snapshot was created by Terraform v1.x, which is newer than current` | A colleague uses a newer version | Install the same version. The state format does not go back |
| `cannot import state with lineage` | The backup belongs to another project | Stop, and find the right file |
| Everything will be created again | State lost, wrong folder or wrong workspace | Do **not** apply. Look for the state first |

## Key points to remember

*Time: about 5 min*

- The state connects your blocks with real IDs.
- `state list` and `state show` answer most questions.
- `state mv` renames, `state rm` forgets. Neither touches the real thing.
- The state has plain-text secrets.
- An unexpected "create everything" means: the state is missing. Stop.

## Skill check

*Time: about 10 min*

1. Name the four jobs of the state.
2. You lose the state file. Do your servers stop?
3. What is the difference between `terraform state rm` and `terraform destroy -target`?
4. What are `serial` and `lineage` for?
5. Why is a renamed resource destroyed and created again?
6. Which command gives you a copy of the state from any backend?
7. The plan suddenly wants to create all 80 resources again. What do you do?
8. Why is `terraform show -json` better for scripts than reading the file?

<details>
<summary>Answers</summary>

1. Mapping between code and real things, metadata such as dependencies, performance, and working together.
2. No. They run and cost money, but Terraform does not know them any more.
3. `state rm` only forgets. The real thing stays. `destroy` deletes it.
4. `serial` counts the changes, so that an old version cannot overwrite a new one. `lineage` identifies the project.
5. The address is the identity. A new address is a new resource, and the old one is no longer in the code.
6. `terraform state pull`.
7. Do not apply. Check folder, workspace and backend, and look for the last version of the state.
8. Its format is documented and stable. The internal file format can change.

</details>

## References

- [State](https://developer.hashicorp.com/terraform/language/state)
- [Purpose of state](https://developer.hashicorp.com/terraform/language/state/purpose)
- [The state command](https://developer.hashicorp.com/terraform/cli/commands/state)
- [Sensitive data in state](https://developer.hashicorp.com/terraform/language/state/sensitive-data)
