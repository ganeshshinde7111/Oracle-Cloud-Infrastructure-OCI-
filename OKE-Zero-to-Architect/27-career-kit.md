# Module 27: Career Kit: CV, Portfolio and Stories

**Level:** All levels · **Cost:** Free

Previous: [Module 26: Mock interviews](26-mock-interviews.md) · [Course home](README.md) · Next: [Module 28: Practice exams](28-practice-exams.md)

## Learning objectives

After this module you can:

- Describe your labs and projects honestly and convincingly
- Show your work in a GitHub portfolio
- Tell five prepared stories with the STAR method
- Know which role fits you, and what it needs

## Time plan

**Total time.** First round: **7 h** in 5 sessions

| Part | Time | Round | Session |
|---|---|---|---|
| One rule above all: be honest | 5 min | First | 1 |
| 27.1 Which role fits? | 5 min | First | 1 |
| 27.2 The CV | 2 h | First | 2 |
| 27.3 The portfolio on GitHub | 3 h | First | 3 to 4 |
| 27.4 Your five stories (STAR) | 1 h 30 min | First | 5 |
| 27.5 No experience? What helps | 5 min | First | 5 |
| 27.6 Before, during, after | 5 min | First | 5 |
| 27.7 Questions to ask them | 5 min | First | 5 |
| Key points to remember | 5 min | First | 5 |

The times are estimates for a first try. [How to use them](README.md#how-much-time-you-need).

## One rule above all: be honest

*Time: about 5 min*

Never write that a lab was a production system, and never invent an employer or years. Interviewers find it out with two follow-up questions, and then nothing else you say counts. "Personal lab project" is completely respectable, if it is good.

## 27.1 Which role fits?

*Time: about 5 min*

| Role | Daily work | Most important modules |
|---|---|---|
| Cloud support or operations engineer | Solve tickets, watch systems | F1–F3, 1–5, 12, 17 |
| DevOps engineer | Pipelines, automation, releases | 1–5, 8–11, 15 |
| Kubernetes administrator | Clusters, upgrades, network, storage | 3–14, 17 |
| Platform engineer | Internal platform for developers | 8–16 |
| SRE | Reliability, incidents, SLOs | 10–12, 16, 17, 31 |
| Cloud security engineer | Identity, policies, checks | 5, 12–14, 32 |
| Cloud architect | Needs, design, decisions | All, mainly 16, 24, 30 |

## 27.2 The CV

*Time: about 2 h*

**Form:** one page up to about five years of experience, two at most after that. No photo or private data unless it is usual in your country. Send a PDF.

**Good order:** name and contact, two-line summary, skills, projects or experience, education and certificates.

**Each line = action + object + result.** Use a number only if you measured it.

| Weak | Strong |
|---|---|
| "Worked with Kubernetes" | "Built an OKE cluster with Terraform: private nodes, three fault domains, autoscaling (personal lab)" |
| "Knows security" | "Replaced stored keys by workload identity and added default-deny network policies in a lab with eight services" |
| "Responsible for upgrades" | "Upgraded a test cluster under constant load and measured the failed requests" |

**Sample lines after this course.** Take only those that you have really done:

- Built and signed multi-architecture images, stored in a private registry with retention rules
- Created an OKE cluster with VCN-native networking from code, and rebuilt it from zero
- Set up GitOps with Argo CD, so that a merge request leads to a release and a revert to a rollback
- Published services through a load balancer and Gateway API with TLS
- Carried out a disaster recovery drill between two OCI regions, and documented the measured recovery time
- Solved ten prepared faults and wrote a runbook for each

**Skills in groups:** *Containers:* Docker, Podman, OCIR. *Orchestration:* Kubernetes, OKE, Helm. *Cloud:* OCI networking, IAM, Vault. *Automation:* Terraform, GitHub Actions, Argo CD. Name only what you can speak about for five minutes.

## 27.3 The portfolio on GitHub

*Time: about 3 h*

One good project is better than ten copied ones. Structure for a capstone from [Module 18](18-capstone-projects.md):

```text
oke-shop/
  README.md          what, why, picture, how to start, what I learned
  docs/architecture.md
  docs/decisions/    one short ADR for each important decision
  docs/runbook.md
  terraform/
  app/               Dockerfile and code
  deploy/            Helm chart or Kustomize
  .github/workflows/
```

**What the README must answer in one minute:** What is it? What does it look like (diagram)? Which decisions did I take, and why? What did I test, with results? What is missing for production?

**Before you publish:** no OCIDs you want to keep private, no keys, tokens, kubeconfig or Terraform state, also **not in the history**. Run a secret scanner. If something was in it once, change it.

A short section *"What went wrong and how I repaired it"* is what interviewers like most.

## 27.4 Your five stories (STAR)

*Time: about 1 h 30 min*

Prepare five stories. They answer almost all behaviour questions.

| Story | Used for |
|---|---|
| A difficult fault | "A problem you solved", "under pressure" |
| A mistake of mine | "A mistake", "what did you learn?" |
| A decision with alternatives | "A technical decision" |
| Work with others | "A conflict", "teamwork" |
| Learning something new | "How do you learn?" |

**Template**

| Part | Content | Length |
|---|---|---|
| **S**ituation | Where, what, who | 1–2 sentences |
| **T**ask | What was my part? | 1 sentence |
| **A**ction | What did **I** do, and why? | Half of the time |
| **R**esult | What came out? What did I change afterwards? | 2–3 sentences |

**Example from a lab**

> *S:* "In my capstone project, a web shop ran on an OKE lab cluster. During a rolling update, requests failed.
> *T:* I wanted to reach zero failed requests.
> *A:* I ran constant load and changed one thing at a time. The readiness probe already existed. The errors came when old pods stopped. I found that traffic still arrived after SIGTERM, added a short `preStop` delay, and set `maxUnavailable` to 0.
> *R:* In the next runs I saw no failed requests. I wrote it down as a checklist, and I use it now for each deployment."

Use this only as a pattern. Do the exercise, and tell your own result.

## 27.5 No experience? What helps

*Time: about 5 min*

1. **Finish one capstone** and be able to rebuild it in front of someone.
2. **Break things on purpose**, and write runbooks.
3. **Help in open source:** correct documentation, repeat a reported error, answer beginners' questions.
4. **Write short articles** about a fault you solved. Explaining shows understanding.
5. **Certificates** open doors, but do not replace practice ([Module 29](29-kubernetes-certifications.md)).
6. **Apply** also if you meet about two thirds of the points. Job adverts are wishes.

## 27.6 Before, during, after

*Time: about 5 min*

**Before**

- [ ] Read the job advert, and mark each required skill: strong, medium, gap
- [ ] For each gap, prepare an honest sentence
- [ ] Know what the company does, and one question about its platform
- [ ] Test camera, microphone and screen sharing
- [ ] Repeat the key points of the important modules, and sleep

**During**

- Repeat a difficult question in your own words. This gives time and avoids mistakes.
- Think aloud. Ask if a needed detail is missing.
- Draw, also online.
- If you notice an error: "I want to correct myself." This is a strength.

**After**

- Write down all questions the same evening, and learn what you did not know.
- A short thank-you message is polite.
- After a refusal, ask for feedback. Each interview makes the next one better.

**Salary:** find the usual range for role, place and level first. Name a range that you can explain. You do not have to share your current salary, and in some places employers may not ask.

## 27.7 Questions to ask them

*Time: about 5 min*

| Topic | Question |
|---|---|
| Platform | How many clusters, which versions, how do you upgrade? |
| Work | What did the last person in this role spend most time on? |
| Operation | How often is on-call duty, and how many alarms come at night? |
| Quality | What happened after the last large incident? |
| Growth | How do people learn here? |
| Success | What should be better in six months because of me? |

## Key points to remember

*Time: about 5 min*

- Honest lab experience is better than invented production experience.
- Action, object, result in each CV line.
- One finished project with a good README beats ten started ones.
- Five prepared stories cover almost everything.
- Each interview is also practice.

## References

- [Module 18: Capstone projects](18-capstone-projects.md)
- [Contributing to Kubernetes](https://www.kubernetes.dev/docs/guide/)
- [GitHub: about READMEs](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/about-readmes)
