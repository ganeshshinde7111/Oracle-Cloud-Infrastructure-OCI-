# OKE: Zero to Architect

A free, hands-on course for **Oracle Cloud Infrastructure Kubernetes Engine (OKE)**, from your first container to architect-level design, exams and job interviews. It covers every topic in the outline of Oracle's OKE Specialist course ([see the topic map](21-mylearn-map-and-references.md)) and adds what real jobs need: Terraform, GitOps, disaster recovery, cost and troubleshooting.

You need no paid learning subscription. The labs are written for a **normal paid OCI account** with production-style sizes: an enhanced cluster and three x86 nodes. If you have no budget, one setting switches the core labs to an Always Free size.

> **Browser version:** download [index.html](index.html) and open it in your browser. It holds the whole course in one file and works without internet, with search, clickable quizzes, animations and progress. On GitHub the link shows only the code, so use the download button there.

> **Never heard of Docker or Kubernetes? Good, this course starts there.** Begin with [Foundation 1](00-1-foundations-computers-linux-networks.md). You need no knowledge of Linux, cloud or containers.

## Course design

The course has six stages. Each one uses only what the stages before it have explained.

```mermaid
flowchart LR
  A["Stage 1<br/>Foundations"] --> B["Stage 2<br/>Containers and<br/>Kubernetes"] --> C["Stage 3<br/>OKE core"] --> D["Stage 4<br/>Run it in<br/>production"] --> E["Stage 5<br/>Architect"] --> F["Stage 6<br/>Interview<br/>and career"]
```

| Stage | Modules | You start with | At the end you can |
|---|---|---|---|
| **1. Foundations** | F1, F2, F3, 0 | Nothing | Use the command line and Git, explain every part of a platform, and build one server in OCI |
| **2. Containers and Kubernetes** | 1, 2, 3 | Stage 1 | Pack an application, store it, and run it on a local cluster |
| **3. OKE core** | 4, 5, 6, 8, 9 | Stage 2 | Create a cluster in OCI, and run an application with a public address and storage |
| **4. Production** | 7, 10, 11, 12, 13, 14, 15, 17 | Stage 3 | Scale, upgrade, monitor, secure, automate and repair |
| **5. Architect** | 16, 18, 19 | Stage 4 | Design a platform, explain your decisions, and prove your knowledge |
| **6. Interview and career** | 22 to 33 | Stage 3 or later | Answer questions aloud, solve live tasks, pass exams, and show your work |

**How each lab is built.** You never have to copy a command that you do not understand:

1. The box at the start says **what** we do, **why**, **how**, and **when you are done**.
2. The commands or the YAML file.
3. **What each line does** explains the commands in simple words, and for files *the important lines*.

New to commands? Read [How to read any command in this course](00-setup-accounts-and-cost.md#how-to-read-any-command-in-this-course) first. The break/fix exercises in Modules 17 and 25 give the explanation in the answer, because finding it is the exercise.

**The gate between stages:** go on when you score 80% in the skill checks *and* can explain the "Key points to remember" to another person without reading them.

## Modules

| # | Module | Level | First round | Possible with the free profile? |
|---|---|---|---|---|
| F1 | [Foundation 1: computers, Linux, networks and YAML](00-1-foundations-computers-linux-networks.md) | Absolute beginner | 2 h 40 min | Yes, runs locally |
| F2 | [Foundation 2: cloud and OCI from zero](00-2-foundations-cloud-and-oci.md) | Absolute beginner | 1 h 55 min | Yes |
| F3 | [Foundation 3: every part of a Kubernetes platform](00-3-foundations-platform-infrastructure.md) | Absolute beginner | 2 h 45 min | Yes, runs locally |
| 0 | [Set up your account, lab size and cost control](00-setup-accounts-and-cost.md) | Beginner | 3 h 5 min | Yes |
| 1 | [Containerization](01-containerization.md) | Beginner | 2 h 55 min | Yes, runs locally |
| 2 | [OCI Container Registry](02-container-registry-ocir.md) | Beginner | 1 h 50 min | Yes |
| 3 | [Kubernetes basics](03-kubernetes-basics.md) | Beginner | 6 h 15 min | Yes, runs locally |
| 4 | [Introduction to OKE and managed nodes](04-oke-introduction-managed-nodes.md) | Beginner to intermediate | 3 h 15 min | Yes |
| 5 | [Cluster access](05-cluster-access.md) | Intermediate | 1 h 55 min | Yes |
| 6 | [Virtual nodes](06-virtual-nodes.md) | Intermediate | 2 h 20 min | No, enhanced cluster and virtual nodes |
| 7 | [Self-managed nodes](07-self-managed-nodes.md) | Advanced | Second round | No, enhanced cluster |
| 8 | [Deployments and load balancing](08-deployments-and-load-balancing.md) | Intermediate | 3 h 25 min | Partly. Add-on, MySQL and GPU labs are paid |
| 9 | [Storage](09-storage.md) | Intermediate | 1 h 35 min | Partly. File Storage and Ultra High Performance labs are paid |
| 10 | [Administration and scaling](10-administration-and-scaling.md) | Advanced | 3 h 10 min | Partly. Add-on, autoscaler and Karpenter labs are paid |
| 11 | [Upgrades and life cycle](11-upgrades.md) | Advanced | 2 h 25 min | Partly. Node cycling is paid |
| 12 | [Observability](12-observability.md) | Advanced | 3 h 25 min | Yes, but Prometheus is tight |
| 13 | [Security I: identity and network policy](13-security-access-control.md) | Advanced | 3 h 45 min | Partly. Workload identity is paid |
| 14 | [Security II: secrets, images, encryption](14-security-images-encryption.md) | Advanced | 2 h 15 min | Partly. Vault CSI and File Storage labs are paid |
| 15 | [Terraform, CI/CD and GitOps](15-terraform-cicd-gitops.md) | Advanced | 3 h 50 min | Yes |
| 16 | [Architect design](16-architect-design.md) | Architect | 2 h 50 min | Design work |
| 17 | [Troubleshooting and break/fix labs](17-troubleshooting.md) | All | 2 h 40 min | Yes |
| 18 | [Capstone projects](18-capstone-projects.md) | All | 8 h 50 min | Partly |
| 19 | [Practice exam](19-practice-exam.md) | All | 3 h 10 min | Yes |
| 20 | [Cheat sheet and glossary](20-cheat-sheet-glossary.md) | All | Look up | Yes |
| 21 | [MyLearn map and references](21-mylearn-map-and-references.md) | All | Look up | Yes |

**Stage 6: Interview and career**

| # | Module | Level | First round | Possible with the free profile? |
|---|---|---|---|---|
| 22 | [Interview question bank: 200 questions](22-interview-question-bank.md) | Fresher to architect | 6 h 50 min | Yes |
| 23 | [Scenario questions: 40 cases](23-interview-scenarios.md) | Intermediate to architect | 2 h 55 min | Yes |
| 24 | [System design interviews: 8 designs](24-system-design-interviews.md) | Senior to architect | 2 h | Yes |
| 25 | [Timed hands-on tasks](25-timed-hands-on-tasks.md) | Beginner to advanced | 2 h 35 min | Yes, runs locally |
| 26 | [Mock interviews: 5 roles](26-mock-interviews.md) | All | 1 h 25 min | Yes |
| 27 | [Career kit: CV, portfolio, stories](27-career-kit.md) | All | 7 h | Yes |
| 28 | [Practice exams and quick quiz](28-practice-exams.md) | All | 3 h | Yes |
| 29 | [Kubernetes certifications: CKA, CKAD, CKS](29-kubernetes-certifications.md) | Intermediate to advanced | Second round | Yes, runs locally |
| 30 | [OKE compared with EKS, AKS and GKE](30-oke-vs-eks-aks-gke.md) | Intermediate to architect | 40 min | Yes |
| 31 | [Incident stories and runbooks](31-incidents-and-runbooks.md) | Intermediate to architect | 1 h 40 min | Yes |
| 32 | [Advanced practice: Linux, Helm, Kyverno, Velero, mesh](32-advanced-practice.md) | Advanced | 4 h 15 min | Mostly, runs locally |
| 33 | [Study plans and revision cards](33-study-plans-revision-cards.md) | All | 2 h 25 min | Yes |

"Yes" means the labs can fit the Always Free limits with `LAB_PROFILE=free` if you clean up. It is not a guarantee of zero cost.

## How each module is built

1. **Learning objectives**: what you can do afterwards, and a **time plan** with a time for every part.
2. **Start from zero**: the problem, the idea with an everyday comparison, and all new words. No earlier knowledge except the modules named there.
3. **Theory in depth**: what the feature is, how it works inside, its limits, and when to choose it. It explains the main points of Oracle's documentation in plain words. For every single parameter, use the linked pages.
4. **Pictures**: diagrams with a "How to read it" list, and 15 animations that show a process step by step, with the steps as text.
5. **Labs**: numbered by module, such as Lab 8D, with commands you can copy.
6. **Key points to remember**, a **skill check** with answers, and links to the official pages.

**On your first reading, you may skip the deep parts.** Read *Start from zero*, do the labs, learn the key points, and go on. Read the theory in depth on the second round. The time plan of each module shows which part belongs to which round. If a word is unknown, look in the [glossary](20-cheat-sheet-glossary.md).

## Choose your path

| You are | Take these modules |
|---|---|
| Completely new to IT, cloud or containers | F1, F2, F3, 0, 1, 2, 3, 4, 5, 8, 9, then capstone 1. After that, all other modules in order |
| Working with Linux, new to containers | F2, F3, 0, 1, 2, 3, 4, 5, 8, 9, then capstone 1 |
| A Kubernetes user, new to OCI | 0, 2, 4, 5, 8, 9, 10, 13 |
| A platform or DevOps engineer | 4 to 15, 17, then capstones 2 and 5 |
| A security engineer | 4, 5, 12, 13, 14, then capstone 3 |
| An architect | 4, 6, 7, 10, 11, 13, 14, 16, then capstone 4 |
| Preparing for an interview | 33 for the plan, then 22 to 27 |
| Preparing for CKA, CKAD or CKS | 3, 8 to 14, 17, 25, 29, 32 |
| Checking your knowledge | 19, 28, then the modules you missed |

## How much time you need

Every module starts with a **time plan**, and every section and lab shows its time. The work has three rounds:

| Round | What it is |
|---|---|
| **First** | What you need to go on. Do this in order |
| **Second** | More depth, and other ways to do the same thing. Come back for it later |
| **Extra cost** | Labs that need more paid resources than the course cluster. Do them if your budget allows |

| Stage | First round | Second round | Extra cost |
|---|---|---|---|
| 1. Foundations | 10 h 25 min | – | – |
| 2. Containers and Kubernetes | 11 h | 50 min | – |
| 3. OKE core | 12 h 30 min | 4 h 20 min | 7 h 30 min |
| 4. Production | 21 h 30 min | 6 h | 4 h |
| 5. Architect | 14 h 50 min | 44 h | 2 h 30 min |
| 6. Interview and career | 34 h 45 min | 11 h 5 min | – |
| **All stages** | **105 h** | **66 h 15 min** | **14 h** |

Four of the five capstone projects are in the second round, and need 44 hours of it. Modules 20 and 21 are for looking things up.

### Finish by this week

Choose the hours that you **really** have in a week. The table shows the week in which you finish the first round of each stage:

| Stage | 5 hours a week | 8 hours a week | 12 hours a week |
|---|---|---|---|
| 1. Foundations | Week 3 | Week 2 | Week 1 |
| 2. Containers and Kubernetes | Week 5 | Week 3 | Week 2 |
| 3. OKE core | Week 7 | Week 5 | Week 3 |
| 4. Production | Week 12 | Week 7 | Week 5 |
| 5. Architect | Week 15 | Week 9 | Week 6 |
| 6. Interview and career | Week 21 | Week 14 | Week 9 |

The browser version calculates your own finish date on its first page. [Module 33](33-study-plans-revision-cards.md) has plans for 90, 60, 30 and 7 days.

### How to keep to your time

1. **Work in sessions.** The time plan divides each module into sessions of up to 90 minutes. A session with a very long lab can take a little over two hours.
2. **Finish what you start.** Begin a lab only if you have its full time, and 10 minutes more for loading your settings and cleaning up.
3. **Use the waiting time.** "20 min of it is waiting" means that OCI is working. Read the key points, or repeat the last skill check.
4. **Set a limit when you are stuck.** After 20 minutes, look at "Common problems" and [Module 17](17-troubleshooting.md). After 40 minutes, write the problem down, clean up, and go on with the next part.
5. **You are slower than the plan?** That is normal. If you need double the time in the first two modules, double all the others, and change the finish date. Do not skip the labs.
6. **You are behind?** Leave out the second round, never the first.

The times are estimates from the length of the text and the number of steps, not measured with learners. A break with a deleted cluster costs about one more hour, because you build it again.

## How to study

1. Read the module, then type the commands yourself. Change something and see what breaks.
2. Answer the skill check **before** opening the answers. Move on at 80% or more.
3. Write down each problem and its fix. These notes become your best interview material.
4. Run the clean-up routine after every session.

## Before you start

- You need a computer with internet access. Linux skills are taught in Foundation 1.
- Commands are written for Bash. On Windows use WSL, and on a Mac type `bash` first. [Foundation 1](00-1-foundations-computers-linux-networks.md#prepare-your-computer) shows how.
- Run commands one after the other, and do not paste a whole block. [This is why](00-setup-accounts-and-cost.md#how-to-read-any-command-in-this-course).
- You had a break and deleted the cluster? [Come back after a break](00-setup-accounts-and-cost.md#08-come-back-after-a-break). You are done? [Finish for good](00-setup-accounts-and-cost.md#09-finish-for-good).
- Values in `<angle brackets>` and names such as `REPLACE_WITH_...` are for you to fill in.
- Blocks marked `# fragment` are parts of a larger manifest and cannot be applied alone.
- Never commit auth tokens, passwords, private keys, kubeconfig files or Terraform state to Git.

## Accuracy

The whole course was reviewed again at the end of December 2026. Facts were checked against Oracle's documentation in **December 2026**. Standard Kubernetes manifests were checked against the Kubernetes schemas (custom resources only for valid YAML), CLI command names and options against OCI CLI 3.99.1, and the Terraform code with `terraform validate`. The labs of Modules 1, 3, 25 and 29 and the Helm and Kustomize labs of Module 32 were run with Docker and a *kind* cluster (Kubernetes 1.34), and so were most parts of Modules 8, 10, 13 and 17 that need no OCI service. The network policies were tested with Calico, and the Kyverno and Velero labs were run too, with Velero saving to a local S3 test server. The labs that use OCI were **not** run on a live tenancy, so expect small differences and please report them. Cloud services change often. When this course and [Oracle's documentation](https://docs.oracle.com/en-us/iaas/Content/ContEng/home.htm) disagree, follow Oracle.

This is an independent community course. It is not affiliated with or endorsed by Oracle. Oracle, MyLearn and OCI are trademarks of Oracle.
