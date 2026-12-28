# Foundation 3: Git and infrastructure as code

**Level:** Absolute beginner · **Cost:** Free, on your own computer

Previous: [Foundation 2: networks and cloud from zero](00-2-foundations-networks-and-cloud.md) · [Course home](README.md) · Next: [Module 0: Set up your tools, account and cost control](00-setup-tools-accounts-and-cost.md)

> **Before you start.** You need [Foundation 1](00-1-foundations-computer-and-command-line.md) and [Foundation 2](00-2-foundations-networks-and-cloud.md). For Lab F3A you need Git: `git --version`. If it is missing, run `sudo apt-get install -y git` on Ubuntu, or `brew install git` on a Mac.

## Learning objectives

After this module you can:

- Save, compare and restore versions of files with Git
- Work with a branch, and explain what a pull request is
- Explain what infrastructure as code is, and which problems it solves
- Explain *declarative*, *idempotent* and *drift*
- Say when to use Terraform, Ansible, CloudFormation or a script

## Time plan

**Total time.** First round: **2 h 20 min** in 2 sessions

| Part | Time | Round | Session |
|---|---|---|---|
| Start from zero | 15 min | First | 1 |
| F3.1 Git in simple words | 15 min | First | 1 |
| Lab F3A: Git for infrastructure files | 40 min | First | 1 |
| F3.2 The pull request | 10 min | First | 1 |
| F3.3 Infrastructure as code: the four big words | 20 min | First | 2 |
| F3.4 What Terraform is, and what it is not | 15 min | First | 2 |
| F3.5 The advantages, in exam words | 5 min | First | 2 |
| Common problems | 5 min | First | 2 |
| Key points to remember | 5 min | First | 2 |
| Skill check | 10 min | First | 2 |

The times are estimates for a first try. [How to use them](README.md#how-much-time-you-need).

## Start from zero

*Time: about 15 min*

### The problem

Maria builds a test environment by hand in the cloud Console: 63 clicks. Two weeks later the boss wants the same for production. Maria forgets one click. Production has an open port. Nobody knows who opened it, when, or why. Then Maria goes on holiday.

### The idea

Write down **what you want** in a text file. A program reads the file and builds it.

| By hand | As code |
|---|---|
| The knowledge is in Maria's head | It is in a file that everybody can read |
| Each time a little different | Each time the same |
| "Who changed this?" Silence | Git shows who, when and why |
| Mistakes are found in production | A colleague sees them before |
| To rebuild takes days | To rebuild takes minutes |

This is **infrastructure as code**, or **IaC**. The comparison is a building plan. From one plan you can build ten equal houses. You can discuss the plan before you build. And you can see what the house *should* look like.

Two tools belong together: **Git** remembers the files, and **Terraform** builds what they describe.

## F3.1 Git in simple words

*Time: about 15 min*

| Word | Meaning | Comparison |
|---|---|---|
| **Repository (repo)** | A folder with a memory | A diary |
| **Commit** | One saved state, with a message | One entry in the diary |
| **Staging** | You choose what goes into the next commit | Putting things into the box before you close it |
| **Branch** | A separate line of work | A draft copy |
| **Merge** | Joins a branch into another one | The draft becomes part of the book |
| **Remote** | A copy on a server, such as GitHub | The library |
| **Push, pull** | Send to, and get from, the remote | Return and borrow |
| **Pull request (PR)** | "Please check my change before it joins" | An editor reads your draft |

```mermaid
flowchart LR
  W["Working folder<br/>you edit files"] -->|git add| S["Staging<br/>chosen changes"]
  S -->|git commit| L["Local repository<br/>history"]
  L -->|git push| R["Remote<br/>GitHub"]
  R -->|git pull| W
```

**How to read it**

1. You edit files. Git sees it, but saves nothing yet.
2. `git add` chooses. `git commit` saves, on your computer only.
3. `git push` sends it to the server, where colleagues can see it.

## Lab F3A: Git for infrastructure files

> **Time:** about 40 min
>
> **What we do:** You create a repository, make commits, compare versions, use a branch and undo a mistake.
>
> **Why:** Terraform teams work like this every day.
>
> **How:** Everything happens on your computer. You need no GitHub account.
>
> **You are done when:** `git log` shows your commits, and the secret file is not in the repository.

```bash
git config --global init.defaultBranch main
git config --global user.name "Course Learner"
git config --global user.email "learner@example.com"
mkdir -p ~/tf-course/lab-f3a && cd ~/tf-course/lab-f3a
git init -q
echo 'servers = 1' > plan.txt
git add plan.txt
git commit -q -m "Start with one server"
echo 'servers = 3' > plan.txt
git diff
git commit -q -am "Three servers, because of the winter sale"
git log --oneline
```

**What each line does**

- `git config --global ...`: tells Git your name and mail address, once for each computer. They are visible in each commit. For public work you can use the *noreply* address that GitHub gives you.
- `git init -q`: gives this folder a memory. It creates the hidden folder `.git`.
- `git add plan.txt`: puts the file into the next commit.
- `git commit -q -m "..."`: saves it. **Write why, not what.** The *what* is already in the difference.
- `git diff`: shows what changed. A line with `-` is old, and a line with `+` is new.
- `git commit -am`: adds all files that Git already knows, and commits.
- `git log --oneline`: the history, one line for each commit.

`git diff` shows this:

```text
-servers = 1
+servers = 3
```

Now a branch, and a mistake:

```bash
git switch -q -c cheaper
echo 'servers = 0' > plan.txt
git commit -q -am "Save money"
git switch -q main
cat plan.txt
git merge -q cheaper
cat plan.txt
git revert --no-edit HEAD
cat plan.txt
git log --oneline
```

```text
servers = 3
servers = 0
```

**What each line does**

- `git switch -q -c cheaper`: creates a branch and goes there.
- `git switch -q main` and `cat plan.txt`: back on `main` the file still says 3. The branch did not touch it.
- `git merge -q cheaper`: now `main` gets the change, and the shop has no servers.
- `git revert --no-edit HEAD`: makes a **new** commit that undoes the last one. The history stays honest.

And the most important habit, a list of files that Git must ignore:

```bash
cat > .gitignore <<'EOF'
.terraform/
*.tfstate
*.tfstate.*
*.tfplan
secret.auto.tfvars
EOF
echo 'password = "do-not-share"' > secret.auto.tfvars
git add .
git status --short
git commit -q -m "Ignore state, plans and secrets"
```

```text
A  .gitignore
```

- `.gitignore`: one pattern on each line. You will use these lines in every Terraform project.
- `git status --short`: shows what goes into the next commit. The secret file is **not** there. Always look before you commit.

> **A secret that was committed once is known forever.** Deleting the file in a later commit does not help, because the history keeps it. If it happens: make the password or key invalid first, and clean the history after that.

## F3.2 The pull request

*Time: about 10 min*

On GitHub, GitLab or similar servers, nobody writes to `main` directly:

1. Create a branch and change the files.
2. Push the branch, and open a pull request.
3. Robots check the format, and show what Terraform would change.
4. A colleague reads the change, and asks or approves.
5. The change is merged, and a pipeline applies it.

You build this pipeline in [Module 19](19-cicd-and-gitops.md).

## F3.3 Infrastructure as code: the four big words

*Time: about 20 min*

### Declarative and imperative

- **Imperative:** you give the steps. "Go 200 metres, turn left, go up the stairs."
- **Declarative:** you give the destination. "Bring me to the station."

A shell script is imperative. Terraform is declarative: you write *three servers*, and Terraform finds the steps. If there are two, it adds one. If there are five, it deletes two.

### Idempotent

You can run it again, and nothing bad happens. The second run finds that everything is already right, and changes nothing. A script that says "create a server" makes a second server on the second run. Terraform does not.

### Desired state and current state

- **Desired state:** what your files say.
- **Current state:** what is really there.

Terraform compares both, and plans the difference.

### Drift

Somebody changes something by hand in the Console. Now reality and files are different. That is **drift**. Terraform sees it at the next plan.

![Terraform compares the files with the real infrastructure and changes only the difference](images/desired.gif)

1. Your file asks for three servers. There are none.
2. Terraform creates three.
3. You run it again. Nothing is different, so nothing happens.
4. Somebody deletes one server by hand. This is drift.
5. Terraform sees two instead of three, and creates one.

## F3.4 What Terraform is, and what it is not

*Time: about 15 min*

**Terraform** is a program by HashiCorp, which is part of IBM. You describe infrastructure in files with the ending `.tf`. A plug-in, the **provider**, translates them into API calls. There are thousands of providers: for clouds, DNS, databases, GitHub, Kubernetes and monitoring.

**Terraform is not:**

- a tool to install software inside servers. It can start a script, but other tools do it better
- a tool to release your application ten times a day
- a "write once, run on every cloud" tool. The language is the same everywhere, but a server in OCI and a server in AWS need different resource blocks

| Tool | Best for | How it works |
|---|---|---|
| **Terraform** | Creating and changing infrastructure on any provider | Declarative, HCL, remembers in a state file |
| **OpenTofu** | The same. An open source copy of Terraform that develops on its own | Almost the same files. See [Module 20](20-hcp-terraform-and-opentofu.md) |
| **CloudFormation, Bicep** | Only AWS, only Azure | Declarative, the cloud keeps the state |
| **Pulumi** | Infrastructure in Python, TypeScript or Go | Declarative engine, program code |
| **Ansible** | Settings and software **inside** servers | A list of tasks, no state file |
| **Packer** | Building machine images | One image from a file |
| **Helm, Argo CD** | Applications in Kubernetes | Declarative, inside the cluster |
| **Bash with a CLI** | One small, single task | Imperative |

Typical team: Packer builds an image, Terraform builds network and servers, Ansible or cloud-init sets up the inside, and Argo CD brings applications to Kubernetes.

**Licence.** Up to version 1.5, Terraform was open source under the MPL 2.0 licence. In August 2023 HashiCorp changed new versions to the **Business Source License 1.1 (BSL)**. You may use it for free, also at work and for customers. You may not sell a product that competes with HashiCorp's own paid Terraform products. Learning, labs and normal company use are fine. Each version becomes MPL 2.0 after four years.

## F3.5 The advantages, in exam words

*Time: about 5 min*

The Terraform exam asks about these. Learn them now:

- **Versioned:** infrastructure has a history, and you can go back.
- **Reusable:** the same code for development, test and production.
- **Consistent:** no forgotten clicks.
- **Reviewed:** people and robots check before the change.
- **Documented:** the code shows what exists.
- **Multi-cloud and service-agnostic:** one workflow for all providers, also for hybrid setups with your own data centre.
- **Safe to preview:** the plan shows the change before it happens.

## Common problems

*Time: about 5 min*

| You see | Reason | Fix |
|---|---|---|
| `fatal: not a git repository` | Wrong folder | `pwd`, then `cd` to the project |
| `Please tell me who you are` | Name and mail address are missing | The `git config` lines above |
| `CONFLICT (content)` | Two people changed the same line | Open the file, choose, `git add`, `git commit` |
| A strange editor opens | Git wants a message, in `vim` | Type `:q!` and Enter, and use `-m` |

## Key points to remember

*Time: about 5 min*

- Git remembers *who, when and why*. Terraform builds *what*.
- Commit small steps, and write why.
- State files, plan files and secrets never go into Git.
- Declarative: say what, not how. Idempotent: run it again without harm.
- Drift: reality is different from the files.

## Skill check

*Time: about 10 min*

1. What is the difference between `git commit` and `git push`?
2. Why is `git revert` better than deleting a commit that others already have?
3. Explain *idempotent* in one sentence.
4. Is a Bash script with cloud commands declarative?
5. Somebody opened a port in the Console. What is this called?
6. Which two kinds of Terraform files must never be in Git?
7. Can the same `.tf` file create a server in OCI and in AWS?
8. You want to install NGINX on 50 existing servers. Is Terraform the first choice?

<details>
<summary>Answers</summary>

1. Commit saves on your computer. Push sends the commits to the remote server.
2. It adds a new commit, so the history of the others stays valid, and everybody sees what happened.
3. Running it again gives the same result and does no harm.
4. No, it is imperative: a list of steps.
5. Drift.
6. State files and files with secrets. Plan files belong to this group as well, because they can contain secrets.
7. No. The language is the same, but each provider has its own resources.
8. No. A configuration tool such as Ansible is made for this.

</details>

## References

- [Pro Git, the free book](https://git-scm.com/book/en/v2)
- [What is Terraform?](https://developer.hashicorp.com/terraform/intro)
- [Terraform use cases](https://developer.hashicorp.com/terraform/intro/use-cases)
- [HashiCorp Business Source License](https://www.hashicorp.com/en/bsl)
