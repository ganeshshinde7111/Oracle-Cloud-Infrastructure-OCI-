# Module 34: Study plans and revision cards

**Level:** All levels · **Cost:** Free

Previous: [Module 33: Career kit and mock interviews](33-career-kit-and-mock-interviews.md) · [Course home](README.md) · Next: [Module 35: Cheat sheet and glossary](35-cheat-sheet-glossary.md)

> **Before you start.** Choose a plan at the beginning of the course, and come back for the cards.

## Learning objectives

After this module you can:

- Follow a plan that fits your time
- Repeat the whole course in one evening
- Prepare for an interview in seven days

## Time plan

**Total time.** First round: **1 h 55 min** in 3 sessions

| Part | Time | Round | Session |
|---|---|---|---|
| 34.1 Which plan? | 15 min | First | 1 |
| 34.2 Revision cards | 1 h 30 min | First | 2 |
| 34.3 Your progress | 5 min | First | 3 |
| Key points to remember | 5 min | First | 3 |

The times are estimates for a first try. [How to use them](README.md#how-much-time-you-need).

## 34.1 Which plan?

*Time: about 15 min*

The times are the first round of each module. [How much time you need](README.md#how-much-time-you-need) shows how to plan with your own hours. **Understanding decides, not the date.**

| Plan | For | Goal |
|---|---|---|
| 90 days | Complete beginners, about 5 to 9 hours a week | From zero to exam and project |
| 45 days | You know Linux, Git and one cloud, about 11 hours a week | Terraform in production |
| 14 days | You use Terraform and want the certificate | Associate exam |
| 7 days | You did the course and have an interview | Repeat and practise |

### 90 days: from zero

| Week | Modules | Time | Result to show |
|---|---|---|---|
| 1 | F1, F2 | 5 h 10 min | You move in the terminal, and know a CIDR |
| 2 | F3, 0 | 5 h 5 min | Git repository, tools, account |
| 3 | 1, 2, 3 | 6 h 55 min | First resources, variables |
| 4 | 4, 5 | 5 h 50 min | Web server in Docker, loops |
| 5 | 6, 7 | 5 h 25 min | Lifecycle, state |
| 6 | 8, 9 | 6 h 30 min | Remote state, import |
| 7 | 10, 11 | 4 h 55 min | Own module, two environments |
| 8 | 12, 13 | 5 h 10 min | Network and servers in OCI |
| 9 | 14, 15, 16 | 7 h 20 min | IAM, database, stack, checks |
| 10 | 17, 18, 19 | 8 h 50 min | Tests, scans, pipeline |
| 11 | 20, 21 | 6 h | Platforms, troubleshooting |
| 12 | 27, 28 | 5 h 10 min | Practice exams at 80% |
| 13 | 26, project 1 | 6 h | Project in your portfolio |

Then continue with 22 to 25, project 4, and 29 to 33.

### 45 days: production

| Days | Modules | Time |
|---|---|---|
| 1 to 3 | 0, 1, 2 | 7 h 10 min |
| 4 to 9 | 3, 4, 5, 6 | 11 h 25 min |
| 10 to 15 | 7, 8, 9 | 8 h 50 min |
| 16 to 19 | 10, 11 | 4 h 55 min |
| 20 to 25 | 12, 13, 14 | 8 h |
| 26 to 32 | 16, 17, 18, 19 | 11 h 40 min |
| 33 to 36 | 20, 21 | 6 h |
| 37 to 41 | 22, 23, 24 | 8 h 15 min |
| 42 to 45 | 26, project 4 | 8 h |

### 14 days: Associate exam

The day-by-day plan is in [Module 27](27-exam-guide.md#the-plan-for-two-weeks).

### 7 days before the interview

| Day | Do this | Time |
|---|---|---|
| 1 | Read the advert. Mark strong, medium, gap. [Exam 2](28-practice-exams.md) | 2 h |
| 2 | Cards 1 to 7. Questions 1 to 75 aloud ([Module 29](29-interview-question-bank.md)) | 3 h |
| 3 | Cards 8 to 14. Questions 76 to 142 aloud | 3 h |
| 4 | Ten scenarios ([Module 30](30-scenarios-and-incidents.md)), tasks 5 to 9 ([Module 32](32-timed-tasks.md)) | 2 h |
| 5 | One design ([Module 31](31-design-interviews.md)), five stories ([Module 33](33-career-kit-and-mock-interviews.md)) | 2 h |
| 6 | Mock interview with a partner. Repeat only the gaps | 2 h |
| 7 | Read the key points. Check camera and sound. Stop early, and sleep | 1 h |

### Learning that stays

- **Test yourself instead of reading again.** Close the page and explain it.
- **Repeat with growing distance:** after one day, three days, one week, one month.
- **Mix the topics.** It feels harder, and works better.
- **Teach somebody.** Where you get stuck, you have a gap.

## 34.2 Revision cards

*Time: about 1 h 30 min*

Cover the right side, and answer.

### Card 1: Foundations

| Question | Answer |
|---|---|
| `>` or `>>`? | Replace / add |
| Exit code 0? | Success |
| `/24` and `/16`: how many addresses? | 256 / 65,536 |
| Refused or timeout? | Nobody listens / blocked |
| Declarative, idempotent, drift? | Say what / run again without harm / reality is different |
| Never in Git? | State, plans, secrets |

### Card 2: Workflow

| Question | Answer |
|---|---|
| Three jobs of `init`? | Backend, modules, providers |
| `-/+`? | Destroy, then create. Data is lost |
| Is there a rollback? | No. Correct and apply again |
| Exactly the reviewed plan? | `-out`, then apply this file |
| Replace a broken resource? | `-replace=ADDRESS` |
| `-target`? | Only in emergencies |

### Card 3: Language

| Question | Answer |
|---|---|
| Argument or block? | With `=` / without |
| list, set, map, object? | Order / unique / names to one type / fixed fields |
| `[for ...]`, `{for ... => ...}`? | List / map |
| `null`? | Not set |
| JSON? | `jsonencode`, never by hand |

### Card 4: Variables

| Question | Answer |
|---|---|
| Weak to strong? | default, `TF_VAR_`, `terraform.tfvars`, `*.auto.tfvars`, command line |
| `sensitive`? | Hidden on the screen, plain in the state |
| variable, local, output? | In / inside / out |
| `optional(number, 8)`? | May be missing, then 8 |

### Card 5: Providers

| Question | Answer |
|---|---|
| `~> 2.4`, `~> 2.4.0`? | Below 3.0 / below 2.5 |
| Lock file? | Exact provider versions, in Git, not modules |
| New version? | `init -upgrade` |
| Second region? | `alias` |
| `data`? | Only reads |

### Card 6: Loops

| Question | Answer |
|---|---|
| `count` or `for_each`? | Switch / names |
| Why not `count` with a list? | Numbers move |
| `dynamic`? | Nested blocks |
| Keys? | Known at plan time |
| `cidrsubnet("10.0.0.0/16", 8, 3)`? | `10.0.3.0/24` |

### Card 7: Lifecycle

| Question | Answer |
|---|---|
| `depends_on`? | Only for hidden dependencies |
| `create_before_destroy`? | Needs unique names |
| `prevent_destroy` and the block is deleted? | No protection |
| Provisioners? | Last choice. cloud-init, image, Ansible |
| Secret without a trace? | Ephemeral and write-only, or the ID from a vault |

### Card 8: State

| Question | Answer |
|---|---|
| Four jobs? | Mapping, metadata, performance, working together |
| `state rm`? | Forgets. The real thing stays |
| `serial`, `lineage`? | Counter / identity |
| Plan wants to create everything? | Stop. State is missing |

### Card 9: Remote state

| Question | Answer |
|---|---|
| Move the state? | `init -migrate-state` |
| Variables in the backend? | No. `-backend-config` |
| A lock remains? | Ask, then `force-unlock` |
| CLI workspaces for prod? | No |
| Bucket for the state? | Private, versions, few readers |

### Card 10: Changing things

| Question | Answer |
|---|---|
| `import`, `moved`, `removed`? | Adopt / rename / let go |
| Import is ready when? | 0 to add, change, destroy |
| Three answers to drift? | Put back, take over, ignore on purpose |
| `errored.tfstate`? | `state push` |

### Card 11: Modules and structure

| Question | Answer |
|---|---|
| Fixed version? | `version` in a registry, `?ref=` in Git |
| Provider block in a module? | No |
| Rename an input? | Major version |
| Environments? | Own folder, state and rights |

### Card 12: Oracle Cloud

| Question | Answer |
|---|---|
| Internet, NAT, service gateway? | Both ways / only out / Oracle services |
| NSG? | For network cards, can name other groups |
| Machines without a key? | Dynamic group, instance principal |
| Four verbs? | inspect, read, use, manage |
| Budget, quota? | Informs / stops |
| Resource Manager? | Terraform 1.5.x as a service |

### Card 13: Quality and pipeline

| Question | Answer |
|---|---|
| Order of the gates? | fmt, validate, lint, scan, test, plan, person |
| `check`? | Only a warning |
| Default command in a test? | `apply` |
| 0 findings? | Can mean 0 rules |
| Exit code 2? | Changes, with `-detailed-exitcode` |
| Login of a pipeline? | OIDC or instance principal |

### Card 14: Architecture

| Question | Answer |
|---|---|
| Cut states by? | Speed, owner, data, region |
| Move to another state? | First import, then removed |
| RTO, RPO? | Time down / data lost |
| Terraform in a disaster? | Rebuilds infrastructure, not data |
| Before an upgrade? | Empty plan |

## 34.3 Your progress

*Time: about 5 min*

Copy this list into your own repository and tick it off:

- [ ] Stage 1: Foundations, skill checks at 80%
- [ ] Stage 2: You explain a plan to another person
- [ ] Stage 3: Own module, two environments, one import
- [ ] Stage 4: Network and server in OCI, and an empty account afterwards
- [ ] Stage 5: Tests, scan and pipeline for your own project
- [ ] Stage 6: One design with an ADR, one capstone project
- [ ] Stage 7: Practice exam at 80%, three mock interviews
- [ ] Portfolio published, without secrets

## Key points to remember

*Time: about 5 min*

- A plan that you keep is better than a perfect one.
- Remembering is stronger than reading.
- In the last week you repeat. You do not learn new things.

## References

- [Course home](README.md)
- [Module 36: Topic map](36-topic-map-and-references.md)
