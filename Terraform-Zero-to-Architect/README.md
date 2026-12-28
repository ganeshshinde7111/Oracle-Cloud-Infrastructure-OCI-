# Terraform: Zero to Architect

A free, hands-on course for **Terraform**, from your first command to architect-level design, exams and job interviews. The main cloud is **Oracle Cloud Infrastructure (OCI)**, but most of the knowledge works everywhere, and [Module 25](25-aws-azure-google-cloud.md) translates it to AWS, Azure and Google Cloud.

You need no paid training. **Most labs run on your own computer and cost nothing.** They use files, random names and Docker containers in place of cloud servers. Labs that need an OCI account are marked, and those with extra cost are marked again.

> **Browser version:** download [index.html](index.html) and open it in your browser. It holds the whole course in one file and works without internet, with search, clickable quizzes, animations and progress. On GitHub the link shows only the code, so use the download button there.

> **You have never used a command line, a cloud or Git? Good, this course starts there.** Begin with [Foundation 1](00-1-foundations-computer-and-command-line.md).

## Course design

The course has seven stages. Each one uses only what the stages before it have explained.

```mermaid
flowchart LR
  A["Stage 1<br/>Foundations"] --> B["Stage 2<br/>Terraform<br/>core"] --> C["Stage 3<br/>State and<br/>modules"] --> D["Stage 4<br/>Oracle<br/>Cloud"] --> E["Stage 5<br/>Quality<br/>and teams"] --> F["Stage 6<br/>Architect"] --> G["Stage 7<br/>Exam,<br/>interview"]
```

| Stage | Modules | You start with | At the end you can |
|---|---|---|---|
| **1. Foundations** | F1, F2, F3, 0 | Nothing | Use the command line and Git, explain networks and cloud, and install the tools |
| **2. Terraform core** | 1 to 6 | Stage 1 | Write, plan, apply and read HCL, with variables, loops and lifecycle rules |
| **3. State and modules** | 7 to 11 | Stage 2 | Work in a team: remote state, import, own modules, environments |
| **4. Oracle Cloud** | 12 to 15 | Stage 3 | Build network, servers, database, IAM and Kubernetes in OCI |
| **5. Quality and teams** | 16 to 21 | Stage 3 | Test, scan, enforce rules, automate and repair |
| **6. Architect** | 22 to 26 | Stage 5 | Design large estates, disaster recovery and migrations |
| **7. Exam, interview and career** | 27 to 34 | Stage 3 or later | Pass the exam, answer questions aloud, solve live tasks, show your work |

**No cloud account?** You can do stages 1, 2, 3, 5 and 6 completely without one, except a few marked labs. In Stage 4 you write the code and check it with `terraform validate`.

**How each lab is built.** You never have to copy a command that you do not understand:

1. The box at the start says the **time**, **what** we do, **why**, **how**, and **when you are done**.
2. The files and the commands.
3. **What each line does** or **the important lines** explain them in simple words.
4. The clean-up.

**The gate between stages:** go on when you score 80% in the skill checks *and* can explain the "Key points to remember" to another person without reading them.

## Modules

| # | Module | Level | First round | Free? |
|---|---|---|---|---|
| F1 | [computer and command line](00-1-foundations-computer-and-command-line.md) | Absolute beginner | 3 h | Yes, runs locally |
| F2 | [networks and cloud from zero](00-2-foundations-networks-and-cloud.md) | Absolute beginner | 2 h 10 min | Yes |
| F3 | [Git and infrastructure as code](00-3-foundations-git-and-infrastructure-as-code.md) | Absolute beginner | 2 h 20 min | Yes, runs locally |
| 0 | [Set up your tools, account and cost control](00-setup-tools-accounts-and-cost.md) | Beginner | 2 h 45 min | Yes |
| 1 | [First steps and the Terraform workflow](01-first-steps-and-workflow.md) | Beginner | 1 h 50 min | Yes, runs locally |
| 2 | [The HCL language, types and expressions](02-hcl-language-and-types.md) | Beginner | 2 h 35 min | Yes, runs locally |
| 3 | [Variables, outputs and locals](03-variables-outputs-locals.md) | Beginner | 2 h 30 min | Yes, runs locally |
| 4 | [Providers and data sources](04-providers-and-data-sources.md) | Beginner to intermediate | 3 h 5 min | Yes, runs locally |
| 5 | [Loops, dynamic blocks and functions](05-loops-dynamic-blocks-functions.md) | Intermediate | 2 h 45 min | Yes, runs locally |
| 6 | [Dependencies, lifecycle and provisioners](06-dependencies-lifecycle-provisioners.md) | Intermediate | 3 h 5 min | Yes, runs locally |
| 7 | [State](07-state.md) | Intermediate | 2 h 20 min | Yes, runs locally |
| 8 | [Remote state, locking and workspaces](08-remote-state-locking-workspaces.md) | Intermediate | 3 h 25 min | Yes. The OCI part fits Always Free |
| 9 | [Import, refactoring, drift and recovery](09-import-refactoring-drift-recovery.md) | Intermediate to advanced | 3 h 5 min | Yes, runs locally |
| 10 | [Modules and the registry](10-modules-and-registry.md) | Intermediate | 2 h 45 min | Yes, runs locally |
| 11 | [Project structure and environments](11-project-structure-and-environments.md) | Intermediate | 2 h 10 min | Yes, runs locally |
| 12 | [OCI provider and network](12-oci-provider-and-network.md) | Intermediate | 2 h 30 min | Mostly. The NAT gateway needs a paid account |
| 13 | [OCI compute and storage](13-oci-compute-and-storage.md) | Intermediate | 2 h 40 min | Yes, with the free sizes |
| 14 | [OCI IAM, database and secrets](14-oci-iam-database-secrets.md) | Intermediate to advanced | 2 h 50 min | Mostly. The paid database is marked |
| 15 | [OKE and OCI Resource Manager](15-oke-and-resource-manager.md) | Advanced | 1 h 40 min | Partly. OKE worker nodes are paid with the default size |
| 16 | [Code quality, linting and checks](16-code-quality-and-checks.md) | Intermediate | 2 h 50 min | Yes, runs locally |
| 17 | [Testing with terraform test](17-terraform-test.md) | Intermediate to advanced | 2 h 50 min | Yes, runs locally |
| 18 | [Security, policy as code and cost](18-security-policy-and-cost.md) | Advanced | 3 h | Yes, runs locally |
| 19 | [CI/CD, GitHub Actions and GitOps](19-cicd-and-gitops.md) | Advanced | 3 h | Yes |
| 20 | [HCP Terraform and OpenTofu](20-hcp-terraform-and-opentofu.md) | Intermediate to advanced | 2 h 50 min | Yes, with the free plan |
| 21 | [Troubleshooting and break/fix labs](21-troubleshooting.md) | All levels | 3 h 10 min | Yes, runs locally |
| 22 | [Large estates and module design](22-large-estates-and-module-design.md) | Architect | 2 h 35 min | Yes, runs locally |
| 23 | [Landing zones, regions and disaster recovery](23-landing-zones-regions-disaster-recovery.md) | Architect | 2 h 40 min | Design work, one local lab |
| 24 | [Migration and upgrades](24-migration-and-upgrades.md) | Architect | 3 h | Yes, runs locally |
| 25 | [Terraform on AWS, Azure and Google Cloud](25-aws-azure-google-cloud.md) | Intermediate to architect | 1 h 55 min | Yes, code reading and checks |
| 26 | [Capstone projects](26-capstone-projects.md) | All levels | 14 h 35 min | Partly. Two of five run locally |

**Stage 7: Exam, interview and career**

| # | Module | Level | First round | Free? |
|---|---|---|---|---|
| 27 | [Exam guide for the Terraform certifications](27-exam-guide.md) | All levels | 1 h 40 min | Yes. The exam itself costs money |
| 28 | [Practice exams](28-practice-exams.md) | All levels | 3 h 30 min | Yes |
| 29 | [Interview question bank](29-interview-question-bank.md) | Fresher to architect | 5 h 50 min | Yes |
| 30 | [Scenarios, incidents and runbooks](30-scenarios-and-incidents.md) | Intermediate to architect | 3 h 25 min | Yes |
| 31 | [Design interviews](31-design-interviews.md) | Senior to architect | 1 h 55 min | Yes |
| 32 | [Timed hands-on tasks](32-timed-tasks.md) | Beginner to advanced | 5 h 55 min | Yes, runs locally |
| 33 | [Career kit and mock interviews](33-career-kit-and-mock-interviews.md) | All levels | 6 h | Yes |
| 34 | [Study plans and revision cards](34-study-plans-revision-cards.md) | All levels | 1 h 55 min | Yes |

**Reference**

| # | Module | Level | First round | Free? |
|---|---|---|---|---|
| 35 | [Cheat sheet and glossary](35-cheat-sheet-glossary.md) | All levels | Look up | Yes |
| 36 | [Topic map and references](36-topic-map-and-references.md) | All levels | Look up | Yes |

## How each module is built

1. **Before you start**: what you need, with a quick check.
2. **Learning objectives** and a **time plan** with a time for every part.
3. **Start from zero**: the problem, the idea with an everyday comparison, and all new words.
4. **Theory in depth**, with diagrams that have a "How to read it" list, and animations with the steps as text.
5. **Labs**, numbered by module, such as Lab 8D.
6. **Common problems**, **key points**, a **skill check** with answers and reasons, and links to the official pages.

**On your first reading, you may skip what is marked "Second" in the time plan.** If a word is unknown, look in the [glossary](35-cheat-sheet-glossary.md#glossary).

## Choose your path

| You are | Take these modules |
|---|---|
| Completely new to IT | F1, F2, F3, 0, then 1 to 11 in order, then project 1 in Module 26 |
| Working with Linux and Git, new to Terraform | 0, 1 to 11, 16, 17, 19 |
| A cloud administrator who clicks in the Console | F3, 1 to 9, 12 to 14, 24 |
| Using Terraform already | 5, 6, 9, 16 to 21, then 22 |
| An architect | 8, 11, 18, 20, 22 to 25, 31 |
| Preparing for the Associate exam | 1 to 11, 16, 20, 27, 28 |
| Preparing for an interview | 34 for the plan, then 29 to 33 |
| Checking your knowledge | 28, then the modules you missed |

## How much time you need

Every module starts with a **time plan**, and every section and lab shows its time. The work has three rounds:

| Round | What it is |
|---|---|
| **First** | What you need to go on. Do this in order |
| **Second** | More depth, and special cases. Come back for it later |
| **Extra cost** | Labs that need paid resources in the cloud. Do them if your budget allows |

| Stage | First round | Second round | Extra cost |
|---|---|---|---|
| 1. Foundations | 10 h 15 min | – | – |
| 2. Terraform core | 15 h 50 min | 2 h 5 min | – |
| 3. State and modules | 13 h 45 min | 55 min | – |
| 4. Oracle Cloud | 9 h 40 min | 35 min | 2 h 40 min |
| 5. Quality and teams | 17 h 40 min | 20 min | – |
| 6. Architect | 24 h 45 min | 20 h | 16 h |
| 7. Exam, interview and career | 30 h 10 min | 2 h 15 min | – |
| **All stages** | **122 h 5 min** | **26 h 10 min** | **18 h 40 min** |

Two of the five capstone projects are in the first round. Two more are in the second round, and need 20 hours of it. Modules 35 and 36 are for looking things up.

### Finish by this week

Choose the hours that you **really** have in a week. The table shows the week in which you finish the first round of each stage:

| Stage | 5 hours a week | 8 hours a week | 12 hours a week |
|---|---|---|---|
| 1. Foundations | Week 3 | Week 2 | Week 1 |
| 2. Terraform core | Week 6 | Week 4 | Week 3 |
| 3. State and modules | Week 8 | Week 5 | Week 4 |
| 4. Oracle Cloud | Week 10 | Week 7 | Week 5 |
| 5. Quality and teams | Week 14 | Week 9 | Week 6 |
| 6. Architect | Week 19 | Week 12 | Week 8 |
| 7. Exam, interview and career | Week 25 | Week 16 | Week 11 |

The browser version calculates your own finish date on its first page. [Module 34](34-study-plans-revision-cards.md) has plans for 90, 45, 14 and 7 days.

### How to keep to your time

1. **Work in sessions.** The time plan divides each module into sessions of up to about 90 minutes. A single long lab can take more.
2. **Finish what you start.** Begin a lab only if you have its full time, and 10 minutes more for cleaning up.
3. **Set a limit when you are stuck.** After 20 minutes, look at "Common problems" and [Module 21](21-troubleshooting.md). After 40 minutes, write the problem down, clean up, and go on with the next part.
4. **You are slower than the plan?** That is normal. If you need double the time in the first two modules, double all the others, and change the finish date. Do not skip the labs.
5. **You are behind?** Leave out the second round, never the first.

The times are estimates from the length of the text and the number of steps, not measured with learners.

## How to study

1. Read the module, then type the code yourself. Change something and see what breaks.
2. Say the result of a plan aloud **before** you run it.
3. Answer the skill check **before** opening the answers. Move on at 80% or more.
4. Write down each problem and its fix. These notes become your best interview material.
5. Run `terraform destroy` at the end of every lab.

## Before you start

- You need a computer with internet access. Commands are written for Bash. On Windows use WSL, and on a Mac type `bash` first. [Foundation 1](00-1-foundations-computer-and-command-line.md#f11-prepare-your-computer) shows how.
- Run commands one after the other, and do not paste a whole block. [This is why](00-setup-tools-accounts-and-cost.md#01-how-the-labs-work).
- Values in `<angle brackets>` and names such as `REPLACE_WITH_...` are for you to fill in.
- Blocks marked `# fragment` are examples or parts. The labs do not need them as files.
- Never commit state files, plan files, passwords or private keys to Git.
- **OCI labs cost money if you forget them.** [The clean-up routine](00-setup-tools-accounts-and-cost.md#05-the-clean-up-routine-for-oci) takes two minutes.

## Accuracy: what was tested, and what was not

The course was written and checked in **December 2026** with Terraform 1.17.3. All versions are in [Module 36](36-topic-map-and-references.md#versions-used-in-this-course).

**Really executed**, with the files and commands exactly as they are printed (a script read them from these pages), on Ubuntu Linux:

- all local labs of modules F1 to 11, and 16 to 25, except the ones in the next list
- the solutions of the timed tasks 1 to 14 in Module 32, and the starting project of capstone 4
- all output blocks of these labs were compared with the real output

**Only checked, not executed:**

- **All labs that need an OCI account** (0C, 8D, 12A, 13A, 13B, 14A, 14B, 14C, 15A, 15B). The code passed `terraform validate` with the provider `oracle/oci` 10.1.0, and `terraform fmt`. It never ran on a live account. Expect small differences, for example limits, names of images or needed policies, and please report them. The names and options of the OCI CLI commands were compared with the help of the CLI.
- **Lab 19B** (GitHub Actions) and **Lab 20A** (HCP Terraform) need your own account, and were not executed.
- The code for AWS, Azure and Google Cloud in Module 25 passed only `terraform validate`.
- The installation steps for Windows and macOS were not executed. The program OpenTofu was built from its published source code, not installed from the official package.
- Short examples marked `# fragment` were checked for correct syntax, and for the names of arguments if the provider was available.

Exam facts, prices and licences come from the official pages on the date above. The news about the security incident of December 2026 comes from news reports and search results, because we could not open the bulletin itself. Cloud services change often. When this course and the official documentation disagree, follow the documentation.

This is an independent community course. It is not affiliated with or endorsed by HashiCorp, IBM or Oracle. Terraform and HCP Terraform are trademarks of HashiCorp. OCI is a trademark of Oracle.
