# Module 30: Scenarios, incidents and runbooks

**Level:** Intermediate to architect · **Cost:** Free

Previous: [Module 29: Interview question bank](29-interview-question-bank.md) · [Course home](README.md) · Next: [Module 31: Design interviews](31-design-interviews.md)

> **Before you start.** You need Stage 3, and better Stage 5. Cover the answer and speak first.

## Learning objectives

After this module you can:

- Solve 30 typical situations in a clear order
- Tell four incidents like a professional
- Use and write a runbook

## Time plan

**Total time.** First round: **3 h 25 min** in 3 sessions

| Part | Time | Round | Session |
|---|---|---|---|
| The pattern for every scenario | 10 min | First | 1 |
| Part 1: State and plan (1 to 10) | 45 min | First | 1 |
| Part 2: Code and modules (11 to 18) | 35 min | First | 1 |
| Part 3: Cloud and pipeline (19 to 26) | 35 min | First | 2 |
| Part 4: People and decisions (27 to 30) | 20 min | First | 2 |
| Four incidents to tell | 30 min | First | 2 |
| Runbooks to copy | 25 min | First | 3 |
| Key points to remember | 5 min | First | 3 |

The times are estimates for a first try. [How to use them](README.md#how-much-time-you-need).

## The pattern for every scenario

*Time: about 10 min*

1. **Limit the damage.** Stop the pipeline. Do not make it worse.
2. **Facts.** What do we see? Since when? What changed?
3. **Ideas,** the most probable first.
4. **Test** with a command that changes nothing.
5. **Repair,** the smallest change first.
6. **Learn:** what stops it next time?

In an interview, say these steps aloud. The interviewer wants to see your order, not only the solution.

## Part 1: State and plan (1 to 10)

*Time: about 45 min*

**1. The plan wants to create 120 resources that already exist.**
Do not apply. Check folder, workspace and backend: `terraform workspace show`, `terraform state list`, the last commit in the backend block. If the state is empty, restore the last version from the bucket. *Next time:* the pipeline stops when a plan has more than a fixed number of changes.

**2. The plan wants to replace the production database.**
Search `# forces replacement`. Reasons: a changed argument, a new default after a provider upgrade, a renamed resource. Undo the change, or write the old value into the code. *Next time:* `prevent_destroy`, deletion protection, and a policy against deletion of databases.

**3. Two people applied at the same time, and resources are missing in the state.**
Stop all runs. Take the last good version of the state. Compare it with reality, and import what is missing. *Next time:* a backend with locking, and only the pipeline applies.

**4. The lock is there since yesterday.**
Read `Who` and `Created`. Ask this person or look at the pipeline. If nothing runs: `force-unlock`, then a plan, because the last run may be half finished.

**5. `apply` stopped in the middle because the network failed.**
Is there an `errored.tfstate`? Then push it first. Then plan: finished resources are in the state, the others will be created. An error `already exists` needs an import.

**6. A colleague ran `state rm` for the wrong resource.**
Nothing is deleted in the cloud. Restore the old version of the state, or import the resource again. The plan must be empty.

**7. Every plan shows a change of the same tag.**
Two owners: a policy of the cloud or another tool sets it, or the code uses `timestamp()`. Find the second owner. Then ignore the value on purpose, or remove it on one side.

**8. A resource is in the code, in the state and in the cloud, but the plan says "will be created".**
The state may have another address: module path, index or name. Compare with `state list`. A `moved` block repairs it.

**9. After the merge of two branches, the plan deletes things from the other branch.**
Somebody applied from a branch that does not have the other changes. Update the branch from `main` and plan again. *Next time:* apply only from `main`.

**10. The state file is 80 MB, and each plan takes 25 minutes.**
Short term: find slow data sources, `-parallelism`. Long term: divide the state by layer and owner. Begin with the group that changes most often.

## Part 2: Code and modules (11 to 18)

*Time: about 35 min*

**11. You remove one user from a list, and the plan changes ten others.**
`count` with a list. Change to `for_each` with names, and use `moved` blocks so that nothing is rebuilt.

**12. A new version of a module breaks 12 projects on the same morning.**
They used the module without a fixed version. Go back: move the callers to the last good version. *Next time:* fixed versions, tests in the module, and updates by pull request.

**13. The lock file has a checksum error only in the pipeline.**
It was made on another system. `terraform providers lock -platform=linux_amd64 -platform=darwin_arm64`, and commit.

**14. `Error: Cycle` after a small change.**
A new reference closed the circle. `terraform graph` shows it. Usually two security groups mention each other: move the rules into their own resources.

**15. A password is in the Git history.**
**First change the password.** Then find out who could read it, and look into the logs for use. Then clean the history, if it makes sense. *Next time:* a secret scan before each commit, and the vault.

**16. A variable has the wrong value in production, and nobody knows from where.**
Follow the order of strength: `-var`, `-var-file`, `*.auto.tfvars`, `terraform.tfvars`, `TF_VAR_`, default. Look into the settings of the pipeline, and for a forgotten `auto.tfvars`.

**17. A developer wants 40 new inputs in your module.**
Ask for the task behind each one. Often it is a second module, or an escape such as a map of extra settings. Do not become a copy of the provider.

**18. `terraform destroy` for a test environment does not end.**
Something is in it that Terraform does not know, for example a load balancer from Kubernetes or a server made by hand. Look into the Console, delete it, run again.

## Part 3: Cloud and pipeline (19 to 26)

*Time: about 35 min*

**19. `404-NotAuthorizedOrNotFound` only in the pipeline.**
The pipeline has another identity. Compare the policies. Is the dynamic group right? Is the region right? Test with the CLI as the same identity.

**20. `Out of host capacity` in OCI.**
Not a mistake in the code. Another availability domain, another shape, another time, or a capacity reservation for production.

**21. `apply` is green, and users see an error 502.**
The servers exist, but cloud-init is still working, or the health check fails. Look at the backend health, then at the firewall in the system, then at the program. *Next time:* a `check` block, and a test after the apply.

**22. The bill doubled this month.**
Cost report by compartment and tag. What is new? Typical: a forgotten test environment, a large shape as a default, old disks, versions in a bucket. *Next time:* budgets with alarms, quotas, a schedule for test environments.

**23. The pipeline is stolen: a stranger's pull request printed the cloud key.**
Make the key invalid now. Look into the audit log for its use. Check new users, keys and policies. Then repair: no secrets for forks, OIDC, approval before the first run.

**24. A manual change in the night saved production. In the morning, the pipeline undid it.**
Bring it back at once through the code. *Next time:* the emergency procedure ends with "stop the pipeline, and open a pull request with the change".

**25. HCP Terraform (or your CI system) is not available, and you must change a firewall now.**
Emergency procedure: a protected login, a computer with the right version, the current code from Git, and access to the state or a copy of it. If there is none: change it by hand, write it down, and put it into the code later. *Next time:* test this procedure.

**26. The security team wants to know who opened port 22.**
Git history of the rule, the pull request with the approval, the run of the pipeline, and the audit log of the cloud for manual changes.

## Part 4: People and decisions (27 to 30)

*Time: about 20 min*

**27. "We do not need tests, the plan is enough."**
A plan shows what will happen, not if it is right. Show one real mistake that a test of three lines would have found. Begin with one important module.

**28. Two teams want different network designs.**
Write down the needs of both: addresses, connections, rules. Often the difference is small. Decide with an ADR, and allow an exception with a reason.

**29. Your manager wants to skip the approval for production, because it takes too long.**
Measure where the time goes. Usually it is waiting for a person. Offer: automatic approval for harmless changes (nothing deleted, small number), a person only for the rest.

**30. You are new, and there is no documentation.**
`state list` and `terraform graph` for a map, the last 20 pull requests for the habits, a drift check for the truth, and then write the README that you missed.

## Four incidents to tell

*Time: about 30 min*

These stories are invented for learning. Use your own ones in an interview, in the same form.

**Incident A: the wrong terminal.** An engineer had two windows open, dev and prod. `terraform destroy -auto-approve` ran in the wrong one. After four minutes it was stopped with Ctrl + C, and 30 of 90 resources were gone. The database survived, because it had `prevent_destroy`. *Repair:* `apply` built the rest again in 25 minutes. *Reason:* personal rights for production, `-auto-approve` as a habit. *Changes:* only the pipeline may change prod, a different colour for the prod terminal, no `-auto-approve` by hand.

**Incident B: the friendly default.** A minor upgrade of a provider changed a default value for a load balancer. The plan showed `~` for 14 resources, and the reviewer thought "only an upgrade". The connections of all users were cut. *Reason:* the plan had been full of small differences for months, so nobody read it. *Changes:* the plan must be empty before an upgrade, upgrades have their own pull request, and dev waits for three days.

**Incident C: the state on a laptop.** A contractor left the company. The state of the DNS zone was on their laptop. The next `apply` of a colleague wanted to create the zone again, and failed. *Repair:* import of 60 records with a script in one day. *Changes:* remote backend for everything, and a check that refuses projects without one.

**Incident D: the lock and the deadline.** On the evening of a release, a lock was in the way. Somebody used `-lock=false`. The pipeline was still running. Both wrote the state. *Repair:* the version from 20:14 from the bucket, and three imports. *Changes:* `-lock=false` is forbidden by the wrapper script, and the message of the lock shows the link to the running job.

**What good stories have:** time, effect, number, reason without blame, and a change that remains.

## Runbooks to copy

*Time: about 25 min*

A **runbook** is a recipe for a bad day. Short, tested, with commands.

**Runbook 1: restore a state**

```text
When:    the plan wants to create things that exist, or the state is damaged
Stop:    1. stop the pipeline, tell the team
Look:    2. terraform state pull > now.json
         3. list the versions of the state object in the bucket
Do:      4. download the last good version as good.json
         5. terraform show good.json      Is it the right project?
         6. compare serial and lineage in both files
         7. terraform state push good.json   (-force only if the serial is older and you are sure)
Check:   8. terraform plan   Expected: no changes, or only what happened after this version
         9. import what is missing
End:     10. start the pipeline, delete now.json and good.json, write a report
```

**Runbook 2: emergency change without the pipeline**

```text
Who:     two people, one works and one reads aloud
Do:      1. stop the pipeline
         2. log in with the emergency role. It sends an alarm. That is right
         3. git switch main, git pull, terraform init -lockfile=readonly
         4. terraform plan -out=emergency.tfplan   The second person reads it
         5. terraform apply emergency.tfplan
End:     6. pull request with the change on the same day
         7. start the pipeline. Its plan must be empty
         8. delete the plan file, end the login
```

**Runbook 3: a secret was published**

```text
         1. make the secret invalid NOW. Not after the meeting
         2. create a new one in the vault, and give it to the applications
         3. audit log: was the old one used? From where?
         4. where else is it? State, plan files, logs, chat
         5. remove it there. Clean the Git history if the repository was public
         6. report, and one measure that stops it next time
```

**Runbook 4: a stolen pipeline login**

```text
         1. switch off the identity of the pipeline
         2. audit log of the last days: new users, keys, policies, servers
         3. compare reality with the code: terraform plan -refresh-only in all states
         4. search for resources that are in no state
         5. new identity, smaller rights, OIDC
         6. inform the people who must know. There can be legal deadlines
```

## Key points to remember

*Time: about 5 min*

- Limit, facts, ideas, test, repair, learn.
- An unexpected plan: stop.
- A published secret: change it first.
- A runbook that nobody tried is only a wish.

## References

- [Recover from state problems](https://developer.hashicorp.com/terraform/cli/state/recover)
- [Module 9: Import, refactoring, drift and recovery](09-import-refactoring-drift-recovery.md)
- [Module 21: Troubleshooting](21-troubleshooting.md)
