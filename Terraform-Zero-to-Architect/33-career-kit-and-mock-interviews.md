# Module 33: Career kit and mock interviews

**Level:** All levels · **Cost:** Free

Previous: [Module 32: Timed hands-on tasks](32-timed-tasks.md) · [Course home](README.md) · Next: [Module 34: Study plans and revision cards](34-study-plans-revision-cards.md)

> **Before you start.** You need at least one finished project from [Module 26](26-capstone-projects.md). Without it, begin there.

## Learning objectives

After this module you can:

- Write a CV that shows proof
- Build a portfolio on GitHub without secrets
- Prepare five stories with STAR
- Hold a complete mock interview for your role

## Time plan

**Total time.** First round: **6 h** in 5 sessions

| Part | Time | Round | Session |
|---|---|---|---|
| 33.1 Which jobs? | 10 min | First | 1 |
| 33.2 The CV | 1 h | First | 1 |
| 33.3 The portfolio | 1 h 30 min | First | 2 |
| 33.4 Five stories with STAR | 1 h 30 min | First | 3 |
| 33.5 Mock interviews | 1 h 30 min | First | 4 |
| 33.6 Before, during and after | 15 min | First | 5 |
| Key points to remember | 5 min | First | 5 |

The times are estimates for a first try. [How to use them](README.md#how-much-time-you-need).

## 33.1 Which jobs?

*Time: about 10 min*

| Job title | Terraform part | Also needed |
|---|---|---|
| Junior cloud or DevOps engineer | Read and change existing code | Linux, Git, one cloud |
| Cloud engineer | Modules, state, network | One cloud in depth, security |
| DevOps engineer | Pipelines, tests | CI/CD, containers, scripts |
| Platform engineer | Modules as products, policies | Kubernetes, a sense for users |
| Site reliability engineer | Automation, recovery | Monitoring, incidents, programming |
| Cloud architect | Structure, landing zones, cost | Design, communication |

**Read an advert like this:** mark each requirement as *strong*, *medium* or *gap*. With 60% strong and medium, apply. Adverts describe a dream.

## 33.2 The CV

*Time: about 1 h*

**A line in the CV has three parts:** what you did, with what, and the result.

| Weak | Strong |
|---|---|
| "Knowledge of Terraform" | "Built a network and a web platform on Oracle Cloud with 3 own Terraform modules, 14 tests and a GitHub pipeline (link)" |
| "Responsible for cloud" | "Brought 120 hand-made resources into code without an interruption" |
| "Team player" | "Wrote the README that three colleagues used to start" |

**Rules**

- One page for juniors, two for seniors.
- Projects from this course are allowed. Call them *personal project* or *lab*. **Never invent experience or a company.** One question is enough to notice it.
- Numbers must be true, and you must be able to explain them.
- Names of tools as in the advert, because programs read the CV first. But only what you can do.
- Certificate with the date.

**Example for a beginner**

```text
PROJECTS
Local platform with Terraform (personal project, 2026)            github.com/...
- Three modules and two environments with separate states; 9 automatic tests
- Changed the structure from count to for_each with moved blocks, without rebuilding
- Documented 5 decisions, for example why no CLI workspaces

SKILLS
Terraform (modules, state, import, tests), OCI (VCN, Compute, IAM, Object Storage),
Git, GitHub Actions, Docker, Linux, Bash
```

## 33.3 The portfolio

*Time: about 1 h 30 min*

Three good repositories are better than twenty:

1. **One module** with README, example, tests, versions, changelog
2. **One complete project** with environments and a pipeline
3. **The rescue mission** with its history of small steps

**README form**

```text
# Name: one sentence what it does
Picture
## Start          copy and paste, in 5 lines
## Clean up       yes, also here
## Decisions      3 to 5 points with a reason
## Cost           per month, or "free"
## With more time honest list
```

Check for secrets before you publish: [the list in Module 26](26-capstone-projects.md#how-to-work).

**Profile page:** a photo is optional. A headline such as "Cloud engineer, Terraform and Oracle Cloud", three sentences, links. Ask for contact with a short, personal message.

## 33.4 Five stories with STAR

*Time: about 1 h 30 min*

**STAR:** *Situation* (1 sentence), *Task* (1 sentence), *Action* (most of it, "I", not "we"), *Result* (a number or a change).

Prepare one story for each subject:

| Subject | Question |
|---|---|
| A mistake | "Tell me about an error you made" |
| A difficult problem | "What was your hardest fault?" |
| A conflict | "You did not agree with a colleague" |
| Learning | "How did you learn something quickly?" |
| Improvement | "What did you make better?" |

*Example, from a lab:*

> **S:** In my practice project, I created servers with `count` from a list of names. **T:** I wanted to remove one of them. **A:** I read the plan, and saw that three servers would be replaced. I did not apply. I understood that `count` uses numbers, changed the code to `for_each`, and wrote `moved` blocks for each server. **R:** The next plan had no replacement. Since then, I always look for "must be replaced" first.

Two minutes for each story. Tell them aloud to a person or to your phone, and listen to yourself.

## 33.5 Mock interviews

*Time: about 1 h 30 min*

Take a partner. One asks, one answers, 45 minutes. Then change. No partner? Record yourself.

**Plan for each interview**

| Minutes | Part |
|---|---|
| 0 to 5 | Tell me about yourself |
| 5 to 20 | Technical questions |
| 20 to 35 | A scenario or a task |
| 35 to 40 | A STAR question |
| 40 to 45 | Your questions |

### Role 1: Junior cloud engineer

1. What is infrastructure as code? (question 1 in [Module 29](29-interview-question-bank.md))
2. What happens in `init`, `plan`, `apply`? (6, 15)
3. What is the state, and why not in Git? (10, 11)
4. A server was deleted by hand. What now? (20)
5. Task: read a short plan aloud and explain it. Use one from [Lab 1A](01-first-steps-and-workflow.md#lab-1a-your-first-resource)
6. STAR: how did you learn Terraform?

### Role 2: Cloud engineer on Oracle Cloud

1. Internet, NAT and service gateway? (113)
2. NSG or security list? (114)
3. How does a pipeline log in without a key? (115, 116)
4. The website is not reachable. (124)
5. Task: draw a network for a three-tier application
6. STAR: a fault that was hard to find

### Role 3: DevOps engineer

1. `count` or `for_each`? (31)
2. Describe your pipeline. (87 to 90)
3. The lock stays after a crash. (48)
4. How do you test modules? (84 to 86)
5. Task: [Task 12](32-timed-tasks.md#task-12-policy-in-the-pipeline-20-minutes), 20 minutes
6. STAR: a mistake with an effect

### Role 4: Platform engineer

1. What makes a good module? (76, 77)
2. A breaking change for 30 teams? (82)
3. How do you introduce policies? (95)
4. Self-service for databases? ([Design 3](31-design-interviews.md#design-3-self-service-for-databases))
5. Task: improve the inputs of a module with 40 variables
6. STAR: a team did not want to use your solution

### Role 5: Architect

1. How do you cut states? (131)
2. Disaster recovery with Terraform? (134, 135)
3. 600 resources by hand? (136)
4. Design 1 or 2 from [Module 31](31-design-interviews.md), 25 minutes
5. STAR: a decision that was wrong

**Scoring:** 0 to 3 points for each of these: correct, clear, structure, own experience, honest about gaps, good questions. 12 of 18 is a good start, and 15 is ready.

## 33.6 Before, during and after

*Time: about 15 min*

- **Before:** read the page of the company and the advert. Test camera and sound. Have your repository open.
- **During:** think aloud. It is allowed to be silent for ten seconds. Ask when a question is not clear. In a live task: first the simplest version that works.
- **After:** write down all questions on the same day. Each gap becomes a small lab. Send a short thank-you message.
- **Salary:** look for the usual range in your region before. Name a range, not one number. Ask what belongs to it.
- **A no** is normal. Ask for one point that you can improve.

## Key points to remember

*Time: about 5 min*

- Proof instead of adjectives.
- Never invent experience.
- Three good repositories.
- Five stories, two minutes each, aloud.
- After each interview: one lab for each gap.

## References

- [Module 29: Question bank](29-interview-question-bank.md)
- [Module 32: Timed tasks](32-timed-tasks.md)
- [GitHub: about READMEs](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/about-readmes)
