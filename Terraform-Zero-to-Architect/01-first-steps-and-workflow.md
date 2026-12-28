# Module 1: First steps and the Terraform workflow

**Level:** Beginner · **Cost:** Free, on your own computer

Previous: [Module 0: Set up your tools, account and cost control](00-setup-tools-accounts-and-cost.md) · [Course home](README.md) · Next: [Module 2: The HCL language, types and expressions](02-hcl-language-and-types.md)

> **Before you start.** You need Terraform and an editor ([Module 0](00-setup-tools-accounts-and-cost.md)). Quick check: `terraform version`. You need no cloud account.

## Learning objectives

After this module you can:

- Write your first configuration, and run init, plan, apply and destroy
- Read a plan: what is created, changed, replaced and deleted
- Explain what each file in the folder is for
- Use a saved plan, `-replace`, `-target` and refresh-only mode, and know their risks

## Time plan

**Total time.** First round: **1 h 50 min** in 2 sessions · Second round: **50 min**

| Part | Time | Round | Session |
|---|---|---|---|
| Start from zero | 15 min | First | 1 |
| Lab 1A: Your first resource | 30 min | First | 1 |
| 1.1 The symbols of a plan | 10 min | First | 1 |
| 1.2 What happens inside | 20 min | Second | – |
| Lab 1B: The files in the folder | 25 min | First | 1 |
| Lab 1C: Saved plans and special options | 30 min | Second | – |
| 1.3 All commands at a glance | 10 min | First | 1 |
| Common problems | 5 min | First | 2 |
| Key points to remember | 5 min | First | 2 |
| Skill check | 10 min | First | 2 |

The times are estimates for a first try. [How to use them](README.md#how-much-time-you-need).

## Start from zero

*Time: about 15 min*

### The problem

You want to describe infrastructure in a file. But a real cloud costs money and needs an account. So how do you practise?

### The idea

Terraform can manage **anything** that has a provider. One provider, `local`, manages files on your own disk. A file is a very small "server": you can create it, change it and delete it. Everything that you learn with it works in the same way in the cloud.

| Terraform word | Meaning | In this module |
|---|---|---|
| **Provider** | The plug-in that can talk to one system | `hashicorp/local` |
| **Resource** | One thing that Terraform creates and manages | A file |
| **Argument** | A setting that **you** give | `content = "Hello"` |
| **Attribute** | A value that you can **read** from a resource | `id`, a checksum |
| **Configuration** | All `.tf` files in one folder | `main.tf` |
| **State** | Terraform's notebook: what it has built | `terraform.tfstate` |
| **Plan** | The list of changes before they happen | Output of `terraform plan` |

### The workflow in one picture

![init loads the provider, plan compares, apply changes, destroy deletes](images/workflow.gif)

1. You write what you want.
2. `terraform init` downloads the provider.
3. `terraform plan` compares files, state and reality, and shows the difference.
4. You read the plan.
5. `terraform apply` does it, and writes the result into the state.
6. `terraform destroy` deletes everything again.

HashiCorp calls it **Write, Plan, Apply**.

## Lab 1A: Your first resource

> **Time:** about 30 min
>
> **What we do:** You create a file with Terraform, change it, and delete it.
>
> **Why:** This is the complete life of every resource, in ten minutes.
>
> **How:** With one file `main.tf` and the four main commands.
>
> **You are done when:** You have seen `1 to add`, `No changes` and `1 to destroy`.

```bash
mkdir -p ~/tf-course/lab-1a && cd ~/tf-course/lab-1a
```

```hcl
# main.tf
terraform {
  required_version = ">= 1.12"

  required_providers {
    local = {
      source  = "hashicorp/local"
      version = "~> 2.5"
    }
  }
}

resource "local_file" "hello" {
  filename        = "${path.module}/hello.txt"
  content         = "Hello, Terraform\n"
  file_permission = "0644"
}
```

**The important lines**

- `terraform { ... }`: settings for Terraform itself. `required_version` says which versions may run this code.
- `required_providers`: which plug-ins are needed, where they come from (`source`), and which versions fit. `~> 2.5` means: 2.5 or newer, but below 3.0.
- `resource "local_file" "hello"`: *create a thing.* `local_file` is the **type** and comes from the provider. `hello` is the **name** that you choose. Together they are the **address** `local_file.hello`.
- `filename`, `content`, `file_permission`: the arguments.
- `${path.module}`: the folder of this configuration. `\n` is a new line.

**Step 1: init**

```bash
terraform init
ls -a
```

You see, in the long answer:

```text
Initializing provider plugins...
- Finding hashicorp/local versions matching "~> 2.5"...
Terraform has been successfully initialized!
.terraform
.terraform.lock.hcl
```

- `terraform init`: reads the `terraform` block and downloads the provider into `.terraform`.
- `ls -a`: shows the two new hidden entries.

**Step 2: plan**

```bash
terraform plan
```

```text
Terraform will perform the following actions:
  # local_file.hello will be created
  + resource "local_file" "hello" {
      + content              = <<-EOT
            Hello, Terraform
        EOT
      + filename             = "./hello.txt"
      + id                   = (known after apply)
Plan: 1 to add, 0 to change, 0 to destroy.
```

- `+` means *create*.
- `(known after apply)`: Terraform cannot know this value yet. In a cloud, this is for example the address of a new server.
- **The last line is the most important one.** Read it each time.

`ls` shows that no file exists yet. A plan changes nothing.

**Step 3: apply**

```bash
terraform apply
cat hello.txt
```

```text
local_file.hello: Creating...
local_file.hello: Creation complete after 0s [id=...]
Apply complete! Resources: 1 added, 0 changed, 0 destroyed.
Hello, Terraform
```

- `terraform apply`: makes a new plan, shows it, and asks. Type `yes`.

**Step 4: run it again**

```bash
terraform plan
```

```text
No changes. Your infrastructure matches the configuration.
```

This is *idempotent* in real life: the wish is fulfilled, so there is nothing to do.

**Step 5: change something.** Edit `main.tf`, and change the content to `"Hello, world\n"`. This command does the same as your editor:

```bash
sed -i.bak 's/Hello, Terraform/Hello, world/' main.tf && rm main.tf.bak
terraform apply
```

```text
  # local_file.hello must be replaced
-/+ resource "local_file" "hello" {
Plan: 1 to add, 0 to change, 1 to destroy.
```

- `sed -i.bak 's/old/new/' main.tf`: replaces a text in the file. `rm` deletes the copy that `sed` made.
- `-/+` means *delete, then create again*. The provider `local` cannot change a file in place. Behind the changed line, the plan says `# forces replacement`.

> For a file this does not matter. For a **database**, a replacement means: all data is gone. So look for the words `must be replaced` in every plan.

**Step 6: destroy**

```bash
terraform destroy
ls
terraform state list
```

```text
Plan: 0 to add, 0 to change, 1 to destroy.
Destroy complete! Resources: 1 destroyed.
```

- `terraform destroy`: shows a plan where everything has a `-`, and asks. The file `hello.txt` is gone.
- `terraform state list`: prints nothing. The lab is clean.

## 1.1 The symbols of a plan

*Time: about 10 min*

| Symbol | Meaning | Danger |
|---|---|---|
| `+` | Create | Low. It can cost money |
| `~` | Update in place. The resource stays | Low to medium. Some updates restart a server |
| `-` | Destroy | High |
| `-/+` | Destroy first, then create the replacement | High: interruption and data loss |
| `+/-` | Create the replacement first, then destroy | Medium |
| `<=` | Read a data source during apply | None |

**How to read a long plan in one minute**

1. Look at the last line: how many *to change* and *to destroy*?
2. Search for `destroyed` and `replaced`. Do you expect each one?
3. For each replacement, find the line `# forces replacement`. It is the reason.
4. Only then look at details.

```mermaid
flowchart TD
  A["terraform plan"] --> B{"Anything to<br/>destroy or replace?"}
  B -->|No| C["Read the changes<br/>and apply"]
  B -->|Yes| D{"Did you expect it?"}
  D -->|Yes| E["Is there data?<br/>Is there a backup?"] --> C
  D -->|No| F["Stop. Find the line<br/>'forces replacement'"]
```

**How to read it**

1. A plan without deletion is usually safe.
2. If something is deleted, ask if you expected it. If not, stop.
3. The reason stands in the plan.

## 1.2 What happens inside

*Time: about 20 min*

**Core and plug-ins.** Terraform has two parts. **Terraform Core** reads files, builds the graph and compares. The **provider** knows the API of one system. They are two processes, and talk over RPC on your own computer.

**`terraform init` does three jobs:** it prepares the *backend* (where the state lives), downloads *modules*, and downloads *providers*. It is safe to run it again. You need it for a new folder, and after a change of provider, module or backend.

**`terraform plan` works like this:**

1. Load the configuration, and check it.
2. Read the state.
3. **Refresh:** ask the provider for the real current values of each resource in the state.
4. Build a **graph** of the dependencies.
5. Compare for each resource: what the files want, and what is there.
6. Print the actions.

**`terraform apply`** walks through the graph. Independent things run at the same time, ten by default (`-parallelism=10`). After each finished resource the state is saved. If one resource fails, the finished ones stay. You repair the problem and apply again. There is **no automatic rollback**.

| Files say | State says | Reality | Action |
|---|---|---|---|
| exists | nothing | nothing | Create |
| exists | exists | the same | Nothing |
| exists | exists | different | Update, or replace |
| exists | exists | nothing (deleted by hand) | Create again |
| nothing | exists | exists | Destroy |
| nothing | nothing | exists | Nothing. Terraform does not know it |

The last line is important: **Terraform never touches things that are not in its state.**

## Lab 1B: The files in the folder

> **Time:** about 25 min
>
> **What we do:** You look into each file that Terraform created.
>
> **Why:** You must know which file is code, which is a secret, and which can be deleted.
>
> **How:** With `cat`, `terraform show` and `terraform version`.
>
> **You are done when:** You can fill the table below from memory.

```bash
mkdir -p ~/tf-course/lab-1b && cd ~/tf-course/lab-1b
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

resource "random_pet" "name" {
  length = 2
}

resource "local_file" "card" {
  filename = "${path.module}/card.txt"
  content  = "My server is called ${random_pet.name.id}\n"
}
```

**The important lines**

- `random_pet`: creates two random words, such as `happy-otter`. It is a practical name generator for labs.
- `${random_pet.name.id}`: reads the attribute `id` of the other resource. This is a **reference**. From it, Terraform knows the order: first the name, then the file.

```bash
terraform init
terraform apply
cat card.txt
cat .terraform.lock.hcl
terraform show
terraform version
head -c 400 terraform.tfstate
```

```text
Apply complete! Resources: 2 added, 0 changed, 0 destroyed.
My server is called ...
provider "registry.terraform.io/hashicorp/local" {
  constraints = "~> 2.5"
+ provider registry.terraform.io/hashicorp/random v3.
  "terraform_version": "1.
```

**What each line does**

- `cat .terraform.lock.hcl`: the **lock file**. It stores the exact provider version and its checksums.
- `terraform show`: prints the state in a readable form.
- `terraform version`: also shows the provider versions of this folder.
- `head -c 400 terraform.tfstate`: the beginning of the state file. It is JSON. **Never edit it by hand.**

| File or folder | What it is | In Git? | Can you delete it? |
|---|---|---|---|
| `*.tf` | Your code | Yes | No |
| `.terraform.lock.hcl` | Exact provider versions | **Yes** | You should not |
| `.terraform/` | Downloaded providers and modules | No | Yes. `init` makes it again |
| `terraform.tfstate` | The memory of Terraform | **Never** | **No!** |
| `terraform.tfstate.backup` | The state before the last change | Never | Better not |
| `*.tfvars` | Values for variables | If there are no secrets | No |
| `*.tfplan` | A saved plan | Never | Yes |

Now delete the file by hand, and ask Terraform:

```bash
rm card.txt
terraform plan
terraform apply
cat card.txt
terraform destroy
```

```text
  # local_file.card will be created
Plan: 1 to add, 0 to change, 0 to destroy.
```

You made *drift*, and Terraform repaired it. The random name stayed the same, because it was still in the state.

## Lab 1C: Saved plans and special options

> **Time:** about 30 min
>
> **What we do:** You save a plan, apply exactly this plan, and replace a healthy resource on purpose.
>
> **Why:** Pipelines always use saved plans. The special options help in emergencies.
>
> **How:** With `-out`, `-replace`, `-target` and `-refresh-only`.
>
> **You are done when:** You can say why `-target` is not for daily work.

```bash
mkdir -p ~/tf-course/lab-1c && cd ~/tf-course/lab-1c
cp ../lab-1b/main.tf . 2>/dev/null || echo "Copy main.tf from Lab 1B into this folder"
```

If you skipped Lab 1B, create the same `main.tf`:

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

resource "random_pet" "name" {
  length = 2
}

resource "local_file" "card" {
  filename = "${path.module}/card.txt"
  content  = "My server is called ${random_pet.name.id}\n"
}
```

```bash
terraform init
terraform plan -out=first.tfplan
terraform show first.tfplan
terraform apply first.tfplan
terraform plan -replace=random_pet.name
terraform apply -replace=random_pet.name
rm card.txt
terraform plan -refresh-only
terraform apply -refresh-only
terraform state list
terraform apply -target=random_pet.name
terraform apply
terraform destroy
```

```text
Saved the plan to: first.tfplan
  # random_pet.name will be replaced, as requested
Note: Objects have changed outside of Terraform
random_pet.name
Warning: Resource targeting is in effect
```

**What each line does**

- `plan -out=first.tfplan`: saves the plan. It is not a text file, so read it with `terraform show`.
- `apply first.tfplan`: does **exactly** what the saved plan says. It asks no question, because you have decided already. If the state changed since then, Terraform refuses: *Saved plan is stale*.
- `-replace=ADDRESS`: destroys and creates this resource again. Use it for a broken server. The old command `terraform taint` did something similar and is deprecated.
- `-refresh-only`: changes **only the state**, so that it matches reality. Here Terraform learns that the file is gone, and removes it from the state. It does not create the file.
- `-target=ADDRESS`: works only on this resource and the things that it needs. It is for emergencies: you see only a part of the truth, and later plans can surprise you. Always run a normal plan afterwards.

**More options**

| Option | Meaning |
|---|---|
| `-auto-approve` | Asks nothing. Only for labs and pipelines |
| `-var` and `-var-file` | Values for variables ([Module 3](03-variables-outputs-locals.md)) |
| `-refresh=false` | Do not ask for real values. Faster, but the plan can be wrong |
| `-minimal-refresh` | From 1.17: ask only for resources that will change. It does not see drift in the others |
| `-detailed-exitcode` | For scripts: 0 nothing to do, 1 error, 2 there are changes |
| `-lock-timeout=60s` | Wait if somebody else is working |
| `-parallelism=5` | Fewer actions at the same time, if the API complains |
| `-chdir=folder` | Before the command: `terraform -chdir=network plan` works in another folder |

## 1.3 All commands at a glance

*Time: about 10 min*

| Command | Job |
|---|---|
| `init` | Prepare the folder: backend, modules, providers |
| `fmt` | Format the files |
| `validate` | Check the files, without asking any API |
| `plan` | Show the difference |
| `apply` | Do it |
| `destroy` | Delete everything of this folder. The same as `apply -destroy` |
| `output` | Print output values |
| `show` | Print a state or a saved plan |
| `console` | Try expressions |
| `state` | Look at the state, and move or remove entries |
| `import` | Bring an existing thing under Terraform |
| `workspace` | Several states for one folder |
| `test` | Run tests |
| `query` | Search for existing resources |
| `providers` | Show, lock or mirror providers |
| `graph` | Print the dependencies |
| `get` | Only download modules |
| `login`, `logout` | HCP Terraform |
| `force-unlock` | Remove a lock that was left behind |
| `metadata functions` | List all functions as JSON |

`validate` needs `init` first, because the provider tells it which arguments exist. It finds a wrong name, but not a wrong password, and not a server size that the cloud does not have.

## Common problems

*Time: about 5 min*

| You see | Reason | Fix |
|---|---|---|
| `Error: Inconsistent dependency lock file` or `Missing required provider` | `init` is missing | `terraform init` |
| `No configuration files` | Wrong folder | `pwd`, `ls *.tf` |
| `Error: Unsupported argument` | Typing mistake, or an argument of another type | Look into the provider documentation |
| `Error: Saved plan is stale` | The state changed after the plan | Make a new plan |
| `Apply cancelled.` | You typed something else than `yes` | Run it again |
| `Duplicate resource` | Two blocks with the same type and name in this folder, perhaps in a copy such as `main-old.tf` | Rename or delete one. Terraform reads **all** `.tf` files |

## Key points to remember

*Time: about 5 min*

- Write, plan, apply. And destroy for labs.
- Always read the last line, and search for `replaced` and `destroyed`.
- All `.tf` files of a folder are one configuration. The file names do not matter.
- The lock file goes into Git. The state never does.
- There is no automatic rollback. You correct the code and apply again.
- `-target` and `-replace` are for special cases.

## Skill check

*Time: about 10 min*

1. What are the three jobs of `terraform init`?
2. What does `-/+` mean, and why is it dangerous?
3. Does `terraform plan` change your infrastructure?
4. You deleted a server by hand. What does the next `apply` do?
5. You created a server by hand. What does Terraform do with it?
6. Which file fixes the exact provider versions, and does it belong in Git?
7. An apply fails after 5 of 8 resources. What happens to the 5?
8. How do you make sure that `apply` does exactly what was reviewed?
9. What is the difference between `terraform validate` and `terraform plan`?

<details>
<summary>Answers</summary>

1. It prepares the backend, downloads modules and downloads providers.
2. The resource is destroyed first and then created again. There is an interruption, and its data is lost.
3. No. It only shows the changes.
4. It creates the server again.
5. Nothing. It is not in the state.
6. `.terraform.lock.hcl`, and yes.
7. They stay, and they are in the state. Repair the problem and apply again.
8. Save the plan with `-out`, and apply this file.
9. `validate` checks only the files. `plan` also reads the state and asks the real API.

</details>

## References

- [The core Terraform workflow](https://developer.hashicorp.com/terraform/intro/core-workflow)
- [Command: plan](https://developer.hashicorp.com/terraform/cli/commands/plan)
- [Command: apply](https://developer.hashicorp.com/terraform/cli/commands/apply)
- [Command: init](https://developer.hashicorp.com/terraform/cli/commands/init)
- [Provider hashicorp/local](https://registry.terraform.io/providers/hashicorp/local/latest/docs)
