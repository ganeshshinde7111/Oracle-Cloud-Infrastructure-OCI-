# Module 28: Practice exams

**Level:** All levels · **Cost:** Free

Previous: [Module 27: Exam guide for the Terraform certifications](27-exam-guide.md) · [Course home](README.md) · Next: [Module 29: Interview question bank](29-interview-question-bank.md)

> **Before you start.** Take a test when you finished its stage. No notes, no search. In the browser version you can click the answers.

## Learning objectives

After this module you can:

- Know your level before the real exam
- Work under time pressure
- Find your gaps, and close them

## Time plan

**Total time.** First round: **3 h 30 min** in 3 sessions

| Part | Time | Round | Session |
|---|---|---|---|
| How to use it | 5 min | First | 1 |
| Quick quiz: true or false? | 15 min | First | 1 |
| Exam 1: Associate style | 1 h 5 min | First | 1 |
| Exam 2: situations | 1 h 15 min | First | 2 |
| Exam 3: think carefully | 35 min | First | 3 |
| Your result | 10 min | First | 3 |
| Key points to remember | 5 min | First | 3 |

The times are estimates for a first try. [How to use them](README.md#how-much-time-you-need).

These are original questions in the style of a multiple-choice exam. They are **not** real exam questions, and they were not collected from anybody who took the exam.

## How to use it

*Time: about 5 min*

| Test | Questions | Time | Goal | Take it when |
|---|---|---|---|---|
| Quick quiz | 40, true or false | 10 minutes | 34 | After each stage |
| Exam 1: Associate style | 45 | 50 minutes | 36 | After Stage 3, and modules 16 and 20 |
| Exam 2: situations | 45 | 60 minutes | 36 | After Stage 6 |
| Exam 3: think carefully | 15 | 25 minutes | 12 | Before an interview or the Professional exam |

**Rules:** mark the questions where you guessed, because a lucky answer is also a gap. For each wrong answer, write in one sentence why the right one is right. Then go back to the module in the table. Wait at least one week before you repeat an exam.

## Quick quiz: true or false?

*Time: about 15 min*

The module is in brackets.

1. (F1) `>>` deletes the old content of a file.
2. (F1) The exit code 0 means success.
3. (F2) A `/28` network is larger than a `/24`.
4. (F2) A NAT gateway lets the internet open connections to private servers.
5. (F3) `git commit` sends the change to the server.
6. (F3) Terraform is declarative.
7. (F3) Since 2023, new Terraform versions have the BSL licence.
8. (0) A budget in OCI stops your servers.
9. (0) If you delete the lab folder, the cloud resources are deleted, too.
10. (1) `terraform plan` creates resources.
11. (1) All `.tf` files in one folder belong together.
12. (1) Terraform rolls back when an apply fails.
13. (2) A set has an order.
14. (2) `null` means "not set".
15. (3) `TF_VAR_x` is stronger than `terraform.tfvars`.
16. (3) A sensitive value is encrypted in the state.
17. (4) The lock file belongs in Git.
18. (4) The lock file also contains module versions.
19. (4) A data source can delete resources.
20. (5) `count` and `for_each` can be in the same block.
21. (5) `for_each` accepts a list directly.
22. (6) Provisioners are the recommended way to set up servers.
23. (6) `destroy` works in the opposite order of the creation.
24. (7) `terraform state rm` deletes the real resource.
25. (7) The state can contain passwords.
26. (8) A backend block can use variables.
27. (8) The backend `oci` supports locking.
28. (9) A `moved` block can move a resource to another state.
29. (9) Terraform shows resources that somebody created by hand.
30. (10) A child module can read the variables of the root.
31. (10) After a new module source you need `terraform init`.
32. (11) A Git branch for each environment is a good practice.
33. (12) An NSG can use another NSG as a source.
34. (13) cloud-init runs at each start of a server.
35. (14) In OCI, everything is allowed without a policy.
36. (16) A failed `check` stops the apply.
37. (17) `terraform test` changes your real state.
38. (18) `terraform plan` can run foreign code.
39. (20) OpenTofu 1.10 and Terraform 1.10 have the same functions.
40. (23) Replication replaces a backup.

<details>
<summary>Answers</summary>

| No. | Answer | Note |
|---|---|---|
| 1 | False | `>` replaces. `>>` adds. |
| 2 | True | Every other number means a problem. |
| 3 | False | 16 addresses against 256. |
| 4 | False | Only from inside to outside. |
| 5 | False | `git push` does. |
| 6 | True | You describe the result. |
| 7 | True | Up to 1.5 it was MPL 2.0. |
| 8 | False | It only sends a message. |
| 9 | False | They stay, and cost money. |
| 10 | False | It only shows. |
| 11 | True | The names of the files do not matter. |
| 12 | False | Finished resources stay. |
| 13 | False | A list has one. |
| 14 | True | The provider uses its default. |
| 15 | False | The file is stronger. |
| 16 | False | It is in plain text. |
| 17 | True | So all use the same provider version. |
| 18 | False | Only providers. |
| 19 | False | It only reads. |
| 20 | False | Only one of them. |
| 21 | False | Only a map or a set of strings. |
| 22 | False | They are the last choice. |
| 23 | True | It follows the graph backwards. |
| 24 | False | It only forgets it. |
| 25 | True | Protect it like a password. |
| 26 | False | It is read before variables exist. |
| 27 | True | Since version 1.12, with a lock object. |
| 28 | False | Use `removed` and `import`. |
| 29 | False | It sees only what is in its state. |
| 30 | False | Values must be passed as inputs. |
| 31 | True | The module must be installed. |
| 32 | False | Use folders with own states. |
| 33 | True | No address is needed. |
| 34 | False | Normally only at the first one. |
| 35 | False | Everything is forbidden. |
| 36 | False | It is only a warning. |
| 37 | False | Tests have their own. |
| 38 | True | Providers and external programs. |
| 39 | False | They develop separately. |
| 40 | False | It also copies mistakes. |

</details>

## Exam 1: Associate style

*Time: about 1 h 5 min*

Choose one answer, unless the question says otherwise.

**1.** What is the main advantage of infrastructure as code over manual changes?

- A. Backups are made automatically
- B. Servers run faster
- C. Changes are versioned, reviewed and repeatable
- D. No cloud account is needed

**2.** Which sentence describes a declarative tool?

- A. You record mouse clicks
- B. You describe the result, and the tool finds the steps
- C. You write each step in the right order
- D. You write a program with loops

**3.** You run the same configuration a second time, and nothing changes. What is the word for this property?

- A. Imperative
- B. Dynamic
- C. Ephemeral
- D. Idempotent

**4.** Which command downloads provider plug-ins?

- A. `terraform init`
- B. `terraform providers`
- C. `terraform get`
- D. `terraform plan`

**5.** What does the version rule `~> 2.4` allow?

- A. 2.4 and newer, but below 3.0
- B. Only 2.4.x
- C. Only 2.4.0
- D. Every version from 2.4 on

**6.** Which file stores the exact provider versions and checksums?

- A. `.terraformrc`
- B. `terraform.tfstate`
- C. `versions.tf`
- D. `.terraform.lock.hcl`

**7.** How do you use two regions of the same provider in one configuration?

- A. Two `terraform` blocks
- B. A second lock file
- C. A second provider block with `alias`
- D. `count` in the provider block

**8.** A provider is missing in the public registry's *official* tier, but a company offers it as *partner*. What does this mean?

- A. Anybody published it without a check
- B. It works only with HCP Terraform
- C. A company maintains it, and HashiCorp has checked the company
- D. HashiCorp wrote it

**9.** What is the right order of the core workflow?

- A. Apply, plan, write
- B. Plan, write, apply
- C. Write, apply, plan
- D. Write, plan, apply

**10.** What does `terraform validate` check?

- A. If the state is up to date
- B. Syntax and internal consistency, without asking a remote API
- C. If the login works
- D. If the server size exists

**11.** How do you make sure that `apply` does exactly what was reviewed?

- A. Use `-auto-approve`
- B. Save the plan with `-out`, and apply this file
- C. Use `-refresh=false`
- D. Run `plan` twice

**12.** What does `-/+` in a plan mean?

- A. The resource is read
- B. The resource is only moved in the state
- C. The resource is destroyed and then created again
- D. The resource is changed in place

**13.** Which command removes everything that the configuration manages?

- A. `terraform delete`
- B. `terraform state rm`
- C. `terraform clean`
- D. `terraform destroy`

**14.** An apply stops with an error after three of five resources. What is true?

- A. The state is empty
- B. The three resources exist and are in the state
- C. All five must be imported
- D. Terraform rolls everything back

**15.** Which command shows in a pipeline if files are not formatted, without changing them?

- A. `terraform fmt -check`
- B. `terraform plan -check`
- C. `terraform fmt -write`
- D. `terraform validate -format`

**16.** What is the difference between a `resource` and a `data` block?

- A. A data source is faster
- B. There is no difference
- C. A resource is managed, and a data source is only read
- D. A resource is only for servers

**17.** How do you refer to the `id` of `resource "oci_core_vcn" "main"`?

- A. `oci_core_vcn.main.id`
- B. `data.oci_core_vcn.main.id`
- C. `resource.main.id`
- D. `var.main.id`

**18.** A variable has a default. `TF_VAR_x` is set, and `terraform.tfvars` also has a value. Which one counts?

- A. The value in `terraform.tfvars`
- B. The value of `TF_VAR_x`
- C. The default
- D. Terraform asks

**19.** Which file is loaded automatically?

- A. `prod.tfvars`
- B. `prod.auto.tfvars`
- C. `variables.txt`
- D. `values.hcl`

**20.** What does `sensitive = true` for a variable do?

- A. It deletes the value after apply
- B. It encrypts the value in the state
- C. It stores the value in Vault
- D. It hides the value in the output of plan and apply

**21.** Which type has named fields, each with its own type?

- A. `list`
- B. `set`
- C. `map`
- D. `object`

**22.** What is the result of `[for n in ["a","b"] : upper(n)]`?

- A. An error
- B. `"AB"`
- C. `["A", "B"]`
- D. `{a = "A", b = "B"}`

**23.** You have a list of user names and want one resource for each. What is the safest way?

- A. A `for` expression alone
- B. A `dynamic` block
- C. `for_each = toset(var.names)`
- D. `count = length(var.names)`

**24.** What does a `dynamic` block create?

- A. Several modules
- B. Several providers
- C. Several resources
- D. Repeated nested blocks inside a resource

**25.** What does `lookup({a = 1}, "b", 0)` return?

- A. `null`
- B. `0`
- C. An error
- D. `1`

**26.** When do you need `depends_on`?

- A. When there is a dependency that no reference shows
- B. For every resource
- C. When you use `count`
- D. Always between modules

**27.** Which rule makes the new resource before the old one is deleted?

- A. `ignore_changes`
- B. `replace_triggered_by`
- C. `create_before_destroy`
- D. `prevent_destroy`

**28.** Which condition only gives a warning, and does not stop the run?

- A. `postcondition`
- B. An `assert` in a `check` block
- C. `validation` in a variable
- D. `precondition`

**29.** What is special about an ephemeral value?

- A. It exists for one day
- B. It is not stored in the state or in the plan
- C. It is encrypted in the state
- D. It is visible only for administrators

**30.** How does a root module read a value from a child module?

- A. Through a variable of the child module
- B. Directly from the resource in the child module
- C. Through an output of the child module
- D. Through a local value of the child module

**31.** For which module source can you use the argument `version`?

- A. A registry
- B. A zip file
- C. A local folder
- D. A Git repository

**32.** You added a new `module` block. What must you do before `plan`?

- A. Nothing
- B. `terraform validate`
- C. `terraform refresh`
- D. `terraform init`

**33.** Where does Terraform store the state if you configure nothing?

- A. In `.terraform/providers`
- B. In the file `terraform.tfstate` in the current folder
- C. In HCP Terraform
- D. In the lock file

**34.** What is the purpose of state locking?

- A. To encrypt the state
- B. To hide secrets
- C. To prevent that two runs write at the same time
- D. To make backups

**35.** You change the backend from `local` to `oci`. Which command copies the state?

- A. `terraform apply -backend`
- B. `terraform state push -all`
- C. `terraform state mv`
- D. `terraform init -migrate-state`

**36.** Which command shows only differences between state and reality?

- A. `terraform validate`
- B. `terraform state list`
- C. `terraform plan -refresh-only`
- D. `terraform show`

**37.** You rename a resource in the code. How do you avoid a new creation?

- A. Add a `moved` block
- B. Delete the state
- C. Run `terraform fmt`
- D. Add `prevent_destroy`

**38.** What does an `import` block do that the old command does not?

- A. It deletes the old resource
- B. It creates a backup
- C. It works without a provider
- D. It shows the import in the plan before it happens

**39.** Which command shows all attributes of one resource in the state?

- A. `terraform state show ADDRESS`
- B. `terraform get ADDRESS`
- C. `terraform output`
- D. `terraform state list`

**40.** How do you write detailed logs to a file?

- A. Set `TF_DEBUG=1`
- B. Set `TF_LOG` and `TF_LOG_PATH`
- C. `terraform plan -verbose`
- D. `terraform log > file`

**41.** Which workflow of HCP Terraform starts a run after a commit?

- A. VCS-driven
- B. CLI-driven
- C. API-driven
- D. Manual

**42.** You want to give the same variables to many workspaces. What do you use?

- A. A variable set
- B. A run trigger
- C. A run task
- D. A policy set

**43.** How are workspaces grouped in HCP Terraform, with common permissions?

- A. In modules
- B. In projects
- C. In state files
- D. In providers

**44.** Which feature of HCP Terraform finds changes that were made outside of Terraform?

- A. The private registry
- B. Variable sets
- C. Run triggers
- D. Drift detection

**45.** An output contains a sensitive value. What must you do?

- A. Set `sensitive = true` for the output
- B. Use `nonsensitive()` always
- C. Nothing
- D. Encrypt the output

<details>
<summary>Answers to exam 1</summary>

| Q | Answer | Why | Module |
|---|---|---|---|
| 1 | **C** | Git shows who, when and why, and the same code gives the same result. | F3 |
| 2 | **B** | Terraform compares the wish with reality and calculates the steps. | F3 |
| 3 | **D** | A second run does no harm and gives the same result. | F3 |
| 4 | **A** | `get` downloads only modules. | 4 |
| 5 | **A** | Only the last given number may grow. | 4 |
| 6 | **D** | It belongs in version control. | 4 |
| 7 | **C** | Resources choose it with `provider = NAME.ALIAS`. | 4 |
| 8 | **C** | Partner providers are written and maintained by verified companies, such as `oracle/oci`. | 4 |
| 9 | **D** | HashiCorp calls it Write, Plan, Apply. | 1 |
| 10 | **B** | It needs `init`, but no access to the cloud. | 1 |
| 11 | **B** | A saved plan is executed without a new calculation. | 1 |
| 12 | **C** | Data on it is lost. | 1 |
| 13 | **D** | It is the same as `terraform apply -destroy`. | 1 |
| 14 | **B** | There is no automatic rollback. Repair the fault and apply again. | 1 |
| 15 | **A** | The exit code is not 0 if a file is not formatted. | 16 |
| 16 | **C** | `destroy` never removes what a data source found. | 4 |
| 17 | **A** | TYPE.NAME.ATTRIBUTE. | 1 |
| 18 | **A** | The file is stronger than the environment variable. | 3 |
| 19 | **B** | Only `terraform.tfvars` and `*.auto.tfvars`, and their JSON forms. | 3 |
| 20 | **D** | The state still has it in plain text. | 3 |
| 21 | **D** | In a map, all values have the same type. | 2 |
| 22 | **C** | Square brackets make a list. | 2 |
| 23 | **C** | With `count`, removing one name moves all others. | 5 |
| 24 | **D** | For several resources you use `for_each`. | 5 |
| 25 | **B** | The third value is the default. | 5 |
| 26 | **A** | References create dependencies by themselves. | 6 |
| 27 | **C** | Useful to avoid an interruption. | 6 |
| 28 | **B** | Checks inform about the health of the system. | 16 |
| 29 | **B** | It can be used only in certain places, such as write-only arguments. | 6 |
| 30 | **C** | Only outputs are visible from outside. | 10 |
| 31 | **A** | Git uses `?ref=`. | 10 |
| 32 | **D** | Modules must be installed. `terraform get` also works. | 10 |
| 33 | **B** | This is the local backend. | 7 |
| 34 | **C** | Without it, the state can be damaged. | 8 |
| 35 | **D** | `-reconfigure` would ignore the old state. | 8 |
| 36 | **C** | A normal plan also shows changes in the code. | 9 |
| 37 | **A** | `terraform state mv` is the other way. | 9 |
| 38 | **D** | It also allows generated code and `for_each`. | 9 |
| 39 | **A** | `state list` prints only the addresses. | 7 |
| 40 | **B** | `TF_LOG_PATH` works only together with `TF_LOG`. | 21 |
| 41 | **A** | A connection to a version control system is needed. | 20 |
| 42 | **A** | Variable sets can belong to workspaces, projects or the organization. | 20 |
| 43 | **B** | Permissions can be given to a project. | 20 |
| 44 | **D** | It is a part of the health assessments. | 20 |
| 45 | **A** | Otherwise Terraform stops with an error. | 3 |

</details>

## Exam 2: situations

*Time: about 1 h 15 min*

**1.** A plan says `1 to add, 0 to change, 1 to destroy` for a production database. You only changed a name. What do you do first?

- A. Stop, and find the line `# forces replacement`
- B. Apply quickly
- C. Run `terraform destroy`
- D. Delete the state

**2.** A colleague on a Mac committed the lock file. The Linux pipeline fails with a checksum error. What is the best repair?

- A. Delete the lock file in the pipeline
- B. Use `-upgrade` in the pipeline
- C. `terraform providers lock` with both platforms, and commit
- D. Remove the version rule

**3.** `init` fails: the locked version does not match the version rule. What is right?

- A. Delete the state
- B. Edit the lock file by hand
- C. Run `terraform validate`
- D. Run `terraform init -upgrade` if the new version is wanted

**4.** A resource uses `count = 3` with a list of names. You remove the first name. What does the plan show?

- A. No changes
- B. Changes or replacements for the other two, and one deletion
- C. An error
- D. Only one deletion

**5.** `for_each` fails: "keys cannot be determined until apply". What is the best answer?

- A. Use `count` with the same value
- B. Run apply with `-auto-approve`
- C. Use fixed names as keys, and unknown values only as values
- D. Add `depends_on`

**6.** An autoscaler changes the size of a pool. Each plan wants to set it back. What do you do?

- A. `ignore_changes` for the size
- B. Delete the autoscaler
- C. `prevent_destroy`
- D. Run apply more often

**7.** You delete a resource block that has `prevent_destroy = true`. What happens at the next apply?

- A. The resource is destroyed, because the rule is gone too
- B. Nothing
- C. Terraform refuses
- D. The resource is moved

**8.** A `local-exec` provisioner fails during the creation of a resource. What is the state of the resource?

- A. It is healthy
- B. It is not in the state
- C. It is deleted at once
- D. It is tainted, and will be replaced at the next apply

**9.** Which way keeps a database password completely out of the state? (Choose two)

- A. `sensitive = true`
- B. The database reads the secret from a vault, and Terraform passes only the ID
- C. A write-only argument with an ephemeral value
- D. A variable from `TF_VAR_`

**10.** Two engineers apply at the same time. The second one sees "Error acquiring the state lock". What is right?

- A. `-lock=false`
- B. `force-unlock` at once
- C. Wait, or use `-lock-timeout`
- D. Delete the lock file

**11.** Why can you not write `bucket = var.bucket` in a backend block?

- A. The backend is loaded before variables are evaluated
- B. Variables cannot hold names
- C. Buckets need a fixed name
- D. It works only in modules

**12.** Which statement about CLI workspaces is true?

- A. They are the recommended way to separate production
- B. They use the same backend and the same code with separate states
- C. They are the same as workspaces in HCP Terraform
- D. Each one has its own permissions

**13.** Somebody opened a port by hand to repair an incident. The port must stay open. What do you do?

- A. Run apply
- B. Ignore it
- C. Add the rule to the code, and check that the plan is empty
- D. Run `state rm`

**14.** A server exists, but Terraform wants to create it: "already exists". What do you use?

- A. `-refresh-only`
- B. `terraform taint`
- C. `terraform state rm`
- D. An `import` block

**15.** You want Terraform to forget a bucket, but keep it. (Choose two)

- A. `terraform state rm`
- B. `terraform destroy -target`
- C. A `removed` block with `destroy = false`
- D. Delete the resource block and apply

**16.** After a network fault you find the file `errored.tfstate`. What do you do?

- A. Commit it to Git
- B. `terraform state push errored.tfstate`, when the backend works again
- C. Delete it
- D. Rename it to `main.tf`

**17.** You maintain a module that others use. You rename an input variable. Which version comes after 1.4.2?

- A. 1.4.3
- B. 1.5.0
- C. 2.0.0
- D. 1.4.2-new

**18.** Why should a shared module not contain a `provider` block?

- A. The registry forbids it
- B. It would be slower
- C. It could not be used with `for_each`, and could not be removed cleanly
- D. Providers are not allowed in files

**19.** A module comes from Git with `?ref=v1.2.0`. Which risk remains?

- A. The state becomes public
- B. None
- C. The module cannot have outputs
- D. The tag can be moved to other code

**20.** Which structure gives production the best protection?

- A. A CLI workspace
- B. A Git branch
- C. A folder with its own backend and own permissions
- D. A variable `environment`

**21.** A private server must load updates, but must not be reachable from outside. What does the subnet need?

- A. A route to a NAT gateway
- B. A load balancer
- C. A route to an internet gateway
- D. A public address

**22.** OCI answers `404-NotAuthorizedOrNotFound`, although the OCID is right. What is the most probable reason?

- A. The network is slow
- B. The provider is too old
- C. The state is locked
- D. A missing permission, or the wrong region

**23.** How do you allow "application to database" without any address in OCI?

- A. A DRG
- B. An NSG rule with the other NSG as source
- C. A route table
- D. A security list with 0.0.0.0/0

**24.** `apply` is finished, but the website of a new server does not answer for three minutes. What is the usual reason?

- A. The plan was too old
- B. The state is wrong
- C. The provider has a fault
- D. cloud-init is still working

**25.** Each month, the plan wants to replace all servers, although nobody changed the code. Why?

- A. A data source finds a newer image
- B. The backend changed
- C. The tags are wrong
- D. The lock file is old

**26.** A pipeline runs on an OCI server. Which login is best?

- A. A password in the code
- B. The API key of an administrator
- C. Instance principal with a dynamic group
- D. A key in the repository

**27.** What is the difference between a budget and a quota in OCI?

- A. Both only inform
- B. Both prevent
- C. A budget prevents, and a quota informs
- D. A budget informs, and a quota prevents

**28.** Your code has a `removed` block. You upload it to OCI Resource Manager. What happens?

- A. It works
- B. It deletes the resources
- C. The block is ignored
- D. It fails, because the service supports only version 1.5.x

**29.** You delete a cluster with Terraform, and the deletion of a subnet hangs. Why?

- A. The subnet is too large
- B. The state is locked
- C. A load balancer made by Kubernetes is still in it
- D. The provider is wrong

**30.** In production, a server image must not have the tag `latest`. The rule uses two variables. What fits? (Choose two)

- A. `terraform fmt`
- B. A `validation` that reads both variables
- C. A `precondition` in the resource
- D. A `check` block, because it stops the run

**31.** You want to test module logic without a cloud login. What do you use?

- A. `terraform refresh`
- B. `terraform plan -out`
- C. `terraform console`
- D. `mock_provider` with `command = plan` or `apply`

**32.** How do you test that a wrong input is refused?

- A. `expect_failures` with the variable
- B. `on_failure = continue`
- C. `terraform validate`
- D. An `assert` that is false

**33.** A scanner reports 0 problems for your OCI code. What is the right conclusion?

- A. First test if the scanner has rules for OCI at all
- B. The code is safe
- C. Policies are not needed
- D. Scanners are useless

**34.** Why is a `terraform plan` for pull requests from strangers dangerous?

- A. It deletes the lock
- B. It runs providers and external programs with your login
- C. It changes the infrastructure
- D. It publishes the state

**35.** Which exit code of `terraform plan -detailed-exitcode` means "there are changes"?

- A. 2
- B. 0
- C. 3
- D. 1

**36.** What is the best way for hosted runners to log in to a cloud?

- A. OIDC with short-lived tokens
- B. A key in the repository
- C. A password as a variable
- D. A permanent key as a secret

**37.** Why must a pipeline never cancel a running `apply`?

- A. The plan becomes public
- B. The lock file is deleted
- C. The lock and half-finished resources can remain
- D. It costs more

**38.** A workspace must reach a system in your private network. Which execution mode fits?

- A. Local only
- B. Agent
- C. Remote
- D. None

**39.** A plan takes 20 minutes, and two teams wait for each other. What is the best long-term answer?

- A. Divide the state by layer and owner
- B. Buy faster computers
- C. Use `-target` every day
- D. Use `-refresh=false` always

**40.** You move a resource to another state. What is the safest order?

- A. Copy the state file
- B. Remove first, then import
- C. Destroy and create
- D. Import in the new project, then `removed` in the old one

**41.** At most four hours of downtime, low cost, data copied every hour is enough. Which strategy?

- A. No strategy
- B. Warm standby
- C. Active-active
- D. Backup and restore, with Terraform for the rebuild

**42.** One state file, stored in region A, manages regions A and B. What is the risk?

- A. None
- B. If region A fails, you cannot change region B
- C. Tags do not work
- D. It is slower

**43.** Before an upgrade, the plan shows five changes. What do you do?

- A. Delete the lock file
- B. First make the plan empty, then upgrade
- C. Ignore them
- D. Upgrade at once

**44.** Why must a team upgrade the Terraform version together?

- A. Providers stop working
- B. Older versions refuse a state that a newer version wrote
- C. The lock file is deleted
- D. The licence demands it

**45.** Your manager wants one module "server" for all clouds. What do you answer?

- A. Good idea
- B. It is not possible with Terraform
- C. Better one module for each cloud with similar inputs, because the services differ
- D. Only with OpenTofu

<details>
<summary>Answers to exam 2</summary>

| Q | Answer | Why | Module |
|---|---|---|---|
| 1 | **A** | A replacement means that the data is lost. | 1 |
| 2 | **C** | So the checksums of all systems are in the file. | 4 |
| 3 | **D** | Terraform needs your permission to change the locked version. | 4 |
| 4 | **B** | The resources are known by their number, and all numbers move. | 5 |
| 5 | **C** | Keys must be known during the plan. | 5 |
| 6 | **A** | The value has another owner. | 6 |
| 7 | **A** | The rule works only while the block exists. | 6 |
| 8 | **D** | Use `on_failure = continue` to change this. | 6 |
| 9 | **B, C** | The other two still write the value to the state. | 14 |
| 10 | **C** | The lock does its job. Unlock only after a crash, and after asking. | 8 |
| 11 | **A** | Use `-backend-config`. | 8 |
| 12 | **B** | So they are not a good border between dev and prod. | 8 |
| 13 | **C** | Otherwise the next apply closes the port again. | 9 |
| 14 | **D** | The state does not know the server. | 9 |
| 15 | **A, C** | The other two delete the bucket. | 9 |
| 16 | **B** | It contains the newest state. | 9 |
| 17 | **C** | The callers must change their code. This is a major change. | 10 |
| 18 | **C** | The root module gives the provider. | 10 |
| 19 | **D** | A commit ID cannot be moved. | 10 |
| 20 | **C** | Separate state and rights limit the damage. | 11 |
| 21 | **A** | NAT allows only connections from the inside. | 12 |
| 22 | **D** | OCI does not say if it does not exist or is not allowed. | 12 |
| 23 | **B** | NSGs can name each other. | 12 |
| 24 | **D** | Terraform waits only until the server exists. | 13 |
| 25 | **A** | Use a fixed image or `ignore_changes`. | 13 |
| 26 | **C** | No key exists, so none can be stolen. | 14 |
| 27 | **D** | Only a quota stops a creation. | 14 |
| 28 | **D** | `removed` exists since version 1.7. | 15 |
| 29 | **C** | Delete the services with `kubectl` first. | 15 |
| 30 | **B, C** | A check only warns. | 16 |
| 31 | **D** | A mock invents the computed values. | 17 |
| 32 | **A** | The run is good if exactly this check fails. | 17 |
| 33 | **A** | "0 findings" can mean "0 rules". | 18 |
| 34 | **B** | A plan executes code. | 18 |
| 35 | **A** | 0 is no change, and 1 is an error. | 19 |
| 36 | **A** | Nothing is stored that can be stolen. | 19 |
| 37 | **C** | Use a queue instead. | 19 |
| 38 | **B** | The agent runs in your network. | 20 |
| 39 | **A** | A smaller state has a smaller blast radius, too. | 22 |
| 40 | **D** | So there is no moment without an owner. | 22 |
| 41 | **D** | Take the cheapest one that fulfils RTO and RPO. | 23 |
| 42 | **B** | Each region needs its own state in its own place. | 23 |
| 43 | **B** | Otherwise you cannot see what the upgrade does. | 24 |
| 44 | **B** | The state goes only forward. | 24 |
| 45 | **C** | A common module offers only what all clouds have in common. | 25 |

</details>

## Exam 3: think carefully

*Time: about 35 min*

**1.** `terraform console`: what is the result of `cidrsubnet("10.0.0.0/16", 8, 2)`?

- A. `"10.2.0.0/16"`
- B. `"10.0.8.0/24"`
- C. `"10.0.0.2/24"`
- D. `"10.0.2.0/24"`

**2.** What does `merge({a = 1, b = 2}, {b = 3})` return?

- A. `{a = 1, b = 3}`
- B. An error
- C. `{a = 1, b = 2}`
- D. `{b = 3}`

**3.** What does `try(var.settings.size, "small")` return if `size` does not exist?

- A. An error
- B. `""`
- C. `"small"`
- D. `null`

**4.** `flatten([["a"], ["b", "c"]])` gives

- A. `{a = "b"}`
- B. `[["a"], ["b", "c"]]`
- C. `["a", "b", "c"]`
- D. `"abc"`

**5.** A map `{web = 2, db = 8}` is given. Which expression gives only the names with more than 4?

- A. `[for k in var.m > 4]`
- B. `var.m[4]`
- C. `filter(var.m, 4)`
- D. `[for k, v in var.m : k if v > 4]`

**6.** A child module needs two regions. What must it declare?

- A. `configuration_aliases` in `required_providers`
- B. Two `provider` blocks
- C. `depends_on`
- D. Two backends

**7.** You change `count = 2` to `for_each`. How do you keep the resources?

- A. One `import` block
- B. `terraform taint`
- C. Nothing, it works by itself
- D. One `moved` block for each index

**8.** A `run` block in a test file has no `command`. What does it do?

- A. It fails
- B. It applies
- C. It plans
- D. It validates

**9.** A company needs a policy that stops a run, but a manager may allow an exception. Which level?

- A. `mandatory_overridable` or *soft-mandatory*
- B. `mandatory`
- C. `advisory`
- D. `optional`

**10.** How do you separate the rights for plan and apply?

- A. Two identities: one reads, one may change, only for `main`
- B. One administrator for both
- C. No rights for plan
- D. Rights only in the code

**11.** Two teams share values. The reader must not see secrets of the other state. What is best?

- A. Copy the state
- B. Send it by mail
- C. Publish a small file or parameter with a version, or use data sources
- D. `terraform_remote_state`

**12.** You are sure that only one resource must be rebuilt, because its disk is broken. Which command?

- A. `terraform apply -refresh-only`
- B. `terraform apply -replace=ADDRESS`
- C. `terraform state rm ADDRESS`
- D. `terraform destroy`

**13.** `terraform state push` refuses: the serial is older. What does it protect you from?

- A. From a locked state
- B. From overwriting a newer state with an older one
- C. From a missing provider
- D. From a wrong password

**14.** An organization wants to run only modules that were checked. Which part of HCP Terraform helps most?

- A. The Explorer
- B. The private registry together with policies
- C. Variable sets
- D. Run triggers

**15.** A required variable has no value in a pipeline. The run waits forever. What is missing?

- A. `-refresh=false`
- B. `-auto-approve`
- C. `-input=false`
- D. `-lock=false`

<details>
<summary>Answers to exam 3</summary>

| Q | Answer | Why | Module |
|---|---|---|---|
| 1 | **D** | 16 + 8 = 24, and it is network number 2. | 2 |
| 2 | **A** | The last map wins. | 5 |
| 3 | **C** | `try` takes the first expression without an error. | 5 |
| 4 | **C** | It makes one flat list. | 5 |
| 5 | **D** | `if` at the end filters. | 2 |
| 6 | **A** | The root then passes both with `providers = { }`. | 6 |
| 7 | **D** | For example `x[0]` to `x["web"]`. | 9 |
| 8 | **B** | The default is `apply`. Real resources are created. | 17 |
| 9 | **A** | Advisory only warns, and mandatory has no exception. | 18 |
| 10 | **A** | A pull request must not be able to change anything. | 19 |
| 11 | **C** | `terraform_remote_state` needs access to the whole state. | 22 |
| 12 | **B** | `taint` is the older, deprecated way. | 1 |
| 13 | **B** | Use `-force` only if you know exactly why. | 7 |
| 14 | **B** | Policies can demand the source of modules. | 20 |
| 15 | **C** | With it, Terraform stops with an error instead of asking. | 3 |

</details>

## Your result

*Time: about 10 min*

| Share of right answers | What it means | Next step |
|---|---|---|
| Below 60% | The basics are not safe | Repeat the modules of the wrong answers, with labs |
| 60 to 79% | Good start | Work on the two weakest modules |
| 80 to 89% | Ready for the next stage | Close the gaps, then go on |
| 90% and more | Ready for the exam | Book it, or help others |

Write down your results: date, exam, points, weak modules. Three rows of this table show your progress better than any feeling.

## Key points to remember

*Time: about 5 min*

- A test shows gaps. It does not teach.
- A guessed answer counts as a gap.
- Understand the reason, and do not learn the letter.

## References

- [Official sample questions for the Associate exam](https://developer.hashicorp.com/terraform/tutorials/certification-004/associate-questions-004)
- [Module 27: Exam guide](27-exam-guide.md)
