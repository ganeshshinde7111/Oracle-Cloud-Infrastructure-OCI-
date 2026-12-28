# Module 31: Design interviews

**Level:** Senior to architect · **Cost:** Free. Paper and pencil

Previous: [Module 30: Scenarios, incidents and runbooks](30-scenarios-and-incidents.md) · [Course home](README.md) · Next: [Module 32: Timed hands-on tasks](32-timed-tasks.md)

> **Before you start.** You need modules 11, 19, 22 and 23. You need 45 minutes without interruption for each design.

## Learning objectives

After this module you can:

- Lead a design interview with a clear method
- Design the structure of a Terraform estate on a whiteboard
- Defend your decisions, and name their price

## Time plan

**Total time.** First round: **1 h 55 min** in 2 sessions · Second round: **2 h 15 min**

| Part | Time | Round | Session |
|---|---|---|---|
| The six steps | 15 min | First | 1 |
| Design 1: Terraform for a company with 8 teams | 45 min | First | 1 |
| Design 2: Two regions with four hours RTO | 45 min | First | 2 |
| Design 3: Self-service for databases | 45 min | Second | – |
| Design 4: From hand-made to code in one year | 45 min | Second | – |
| Design 5: Secure pipeline for a hospital | 45 min | Second | – |
| Scoring sheet | 5 min | First | 2 |
| Key points to remember | 5 min | First | 2 |

The times are estimates for a first try. [How to use them](README.md#how-much-time-you-need).

## The six steps

*Time: about 15 min*

| Step | What you do | Share of the time |
|---|---|---|
| 1. **Needs** | Ask: teams, environments, regions, rules, budget, what exists | 15% |
| 2. **Numbers** | Resources, states, changes for each day, people | 10% |
| 3. **Big picture** | Repositories, states, pipeline, cloud. The way of one change | 25% |
| 4. **Depth** | Two or three parts, often chosen by the interviewer | 30% |
| 5. **Failure** | "What if this box fails?" Security, wrong apply, lost state | 15% |
| 6. **Summary** | Decisions, their price, next steps | 5% |

**Sentences that help**

- "Before I draw, I have five questions."
- "I assume 8 teams and 3 environments. Please correct me."
- "I choose A. The price is B. If C changes, I would choose D."
- "The weakest point of this design is ..."

**Common mistakes:** to draw at once, to name tools without a reason, to forget people and rights, and to have no answer to "and how do you get there from today?".

## Design 1: Terraform for a company with 8 teams

*Time: about 45 min*

> "We have 8 product teams on Oracle Cloud. Everybody has an own way. Design a common one."

**Questions to ask:** How many resources are in code already? Which rules must be followed? Who may change production today? How many regions? Is there a central team, and how large?

**A model answer**

*Assumptions:* 8 teams, 3 environments, 1 region now and a second one next year, about 2,500 resources, a platform team of 4 people.

```mermaid
flowchart LR
  subgraph Git
    M["Module repository<br/>versions"]
    P["Platform repository<br/>IAM, network"]
    T["Team repositories<br/>from a template"]
  end
  M --> T
  P --> CI["Pipeline<br/>plan, policy,<br/>approval, apply"]
  T --> CI
  CI --> C["Compartments<br/>for each team"]
  CI --> S["State buckets<br/>prod separate"]
```

**How to read it**

1. The platform team owns modules, IAM and network.
2. A product team owns its repository, made from a template.
3. Every change passes the same pipeline. Only the pipeline has rights in production.

*States:* account (1), network (3), platform for each environment (3), and for each team and environment one or two (24 to 48). *A new team* is one entry in a map: compartment, group, quota, network, repository.

*Rights:* the pipeline identity of a team can change only the compartments of this team. People have reading rights in production.

*Policies:* no public buckets, required tags, allowed regions, no deletion of databases. First as a warning for four weeks.

**Failure:** pipeline down: emergency role with alarm and runbook. State lost: versions in the bucket. Bad module version: fixed versions, go back with one line.

**Price of the decision:** the platform team can become a bottleneck. So: self-service, and contributions from the teams.

**The way there:** two pilot teams, eight weeks, then waves. New things first, old things by import.

**Next questions from the interviewer:** *Why not HCP Terraform?* Possible. It gives runs, rights and policies ready. The price is by resource, and the team already has a CI system. I would calculate both. *What if a team needs something that no module offers?* Its own code under the same policies.

## Design 2: Two regions with four hours RTO

*Time: about 45 min*

> "An online shop runs in Frankfurt. If the region fails, we must be back in four hours and may lose 15 minutes of data."

**Questions:** What does one hour cost? Which data exist? Is a copy in another country allowed? Who decides about the failover?

**A model answer**

*Strategy:* pilot light. RTO four hours is enough time to build servers. RPO 15 minutes needs continuous replication of the data.

```mermaid
flowchart LR
  D["DNS with<br/>health check"] --> F["Frankfurt: active<br/>servers, database"]
  D -.->|failover| L["London: pilot light<br/>network, copy of database"]
  F -->|"replication"| L
  SF["State Frankfurt<br/>in Frankfurt"] -.- F
  SL["State London<br/>in London"] -.- L
```

**How to read it**

1. The same module builds both regions. One variable, `role`, decides the size.
2. The data is copied all the time. Terraform is not part of this.
3. Each region has its own state in its own bucket.

*What must be in London before the disaster:* network, policies, vault with keys, images, database copy, service limits, certificates.

*Failover:* people decide, with a runbook: promote the database, `role = "active"` for London through the pipeline, test, change DNS. Goal: 90 minutes.

*The way back:* replication in the other direction, a planned change at night.

**Failure:** half a failure is the hardest case: Frankfurt works slowly. So a clear rule: who decides, after how many minutes.

**Price:** copy of the database and storage, about 20 to 30% more (an assumption that I would calculate). Warm standby would be faster and more expensive.

**Next questions:** *How do you test it?* Twice a year with real traffic at night. *What if the CI system was in Frankfurt?* It must not be, or the emergency procedure is ready.

## Design 3: Self-service for databases

*Time: about 45 min*

> "Developers wait two weeks for a database. Make it one day."

**Questions:** Which databases? How many each month? Which rules (backup, encryption, private network)? Who pays?

**A model answer**

1. **Product:** a module `database` with `size = small | medium | large`, `environment`, `owner`. Everything else is decided: private, encrypted, backup for 14 days, alarms.
2. **Way:** the developer changes a YAML file in a pull request with five lines. A pipeline checks it with policies, and shows the price.
3. **Approval:** `small` in dev automatically. Production by the owner of the budget.
4. **Password:** generated in the vault. The application gets rights to read it.
5. **Life after creation:** upgrades of the module by automatic pull requests, a report of unused databases, an end date for databases in dev.

```mermaid
flowchart LR
  DEV["Developer<br/>5 lines YAML"] --> PR["Pull request"] --> POL["Policy and price"] --> Q{"Small<br/>and dev?"}
  Q -->|Yes| AP["apply"]
  Q -->|No| H["Approval"] --> AP --> DB["Database,<br/>secret in vault"]
```

**How to read it**

1. The developer needs no Terraform knowledge.
2. Rules are checked before a person looks at it.
3. Only large or productive requests wait for a person.

**Failure:** somebody deletes the lines from the file. Then the database would be destroyed. So `prevent_destroy`, deletion protection, and a two-step process: first `state: retired`, and two weeks later the deletion.

**Price:** fewer choices. For special needs there is a talk, and not a new input.

## Design 4: From hand-made to code in one year

*Time: about 45 min*

> "A bank has 3,000 resources by hand, in four years of growth. The auditor wants everything as code in twelve months."

**A model answer in phases**

| Phase | Months | Result |
|---|---|---|
| 1. Inventory and rules | 1 to 2 | List with owner and risk. Reading rights only for new things: everything new comes as code from day one |
| 2. Foundation | 2 to 4 | State buckets, pipeline, modules, policies. Import of IAM and network |
| 3. Pilot | 4 to 5 | One application complete. Measure the speed |
| 4. Waves | 5 to 11 | By business area. Each wave closes the Console for its part |
| 5. Rest and proof | 11 to 12 | Report for the auditor: share in code, drift, history of changes |

*Numbers:* 3,000 resources, minus 20% that will be deleted, are 2,400. With 15 for each person and day, this is 160 person days. With four people at half time, about four months. I would correct the number after the pilot.

*The auditor* wants proof: who changed what, who approved. Git, the pipeline and the audit log give it.

**Risk:** an import that changes something in production. So the rule: only plans with `0 to add, 0 to change, 0 to destroy`.

**Price:** the teams have less time for new functions. The management must say this clearly.

## Design 5: Secure pipeline for a hospital

*Time: about 45 min*

> "Our data is very sensitive. Which pipeline do you build?"

**The main points of a model answer**

- Runners in the own network, with instance principal, a new machine for each run
- Two identities, one that reads for the plan, one that changes for the apply. Different ones for each environment
- State in a private bucket with an own key. Reading only for the pipeline. Access is logged
- No secrets in code and state: vault, IDs, ephemeral values. If a provider cannot do it, OpenTofu with encrypted state is an option
- Providers and modules only from an own mirror, with fixed versions, after a check
- Scanner, policies, two approvals for production
- Plans are not in public comments, and are deleted after 30 days
- Logs of all runs in another account that the platform team cannot change
- An emergency role with an alarm

**Failure:** what if one administrator is the attacker? Two people for production, and logs that this person cannot delete.

**Price:** slower and more work. For test environments without real data, the rules are lighter.

## Scoring sheet

*Time: about 5 min*

Ask a friend to give 0 to 3 points for each line:

| Point | 0 | 3 |
|---|---|---|
| Questions before drawing | None | Goals, numbers, rules, present state |
| Structure | Jumps | Clear steps, time in view |
| Terraform depth | Only words | States, modules, rights, pipeline, with reasons |
| Failure and security | Forgotten | Named without being asked |
| Trade-offs | "This is the best" | Price and alternative for each decision |
| Communication | Monologue | Asks, listens, corrects |

15 of 18 points is a good result for a senior role.

## Key points to remember

*Time: about 5 min*

- Questions first, drawing second.
- States, rights, pipeline, modules: these four are in every design.
- Each decision has a price. Say it.
- Always have an answer for "how do we get there from today?".

## References

- [Module 22: Large estates](22-large-estates-and-module-design.md)
- [Module 23: Landing zones, regions, disaster recovery](23-landing-zones-regions-disaster-recovery.md)
- [HashiCorp Well-Architected Framework](https://developer.hashicorp.com/well-architected-framework)
