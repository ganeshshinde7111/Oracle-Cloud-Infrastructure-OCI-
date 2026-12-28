# Module 29: Interview question bank

**Level:** Fresher to architect · **Cost:** Free

Previous: [Module 28: Practice exams](28-practice-exams.md) · [Course home](README.md) · Next: [Module 30: Scenarios, incidents and runbooks](30-scenarios-and-incidents.md)

> **Before you start.** You need Stage 3 for the first two parts, and Stage 5 for the others. These are 150 original questions with model answers. They are not collected from real companies.

## Learning objectives

After this module you can:

- Answer the typical Terraform questions in clear words
- Give a short answer first, and go deeper when asked
- Avoid answers that show missing understanding

## Time plan

**Total time.** First round: **5 h 50 min** in 5 sessions

| Part | Time | Round | Session |
|---|---|---|---|
| How to use this module | 10 min | First | 1 |
| Part 1: Foundations (1 to 30) | 1 h | First | 1 |
| Part 2: Core and state (31 to 75) | 1 h 30 min | First | 2 |
| Part 3: Modules, quality and delivery (76 to 110) | 1 h 15 min | First | 3 |
| Part 4: Oracle Cloud (111 to 130) | 40 min | First | 4 |
| Part 5: Architecture (131 to 142) | 45 min | First | 4 |
| Part 6: Behaviour (143 to 150) | 25 min | First | 5 |
| Key points to remember | 5 min | First | 5 |

The times are estimates for a first try. [How to use them](README.md#how-much-time-you-need).

## How to use this module

*Time: about 10 min*

**Levels:** 🟢 fresher · 🔵 two to five years · 🟠 senior · 🔴 architect. You must also know the levels below your own.

**Give an answer in three steps:**

1. **What** it is, in one sentence.
2. **Why** it exists: the problem that it solves.
3. **Experience:** how you used it, one limit, or one mistake that people make.

*Example. "What is remote state?"*

> "The state is stored in a shared place instead of my laptop. So the team works on the same data, and locking stops two people from writing at the same time. In my lab I moved a local state to PostgreSQL and to a bucket. After the move, I deleted the local copy, because it still had the passwords."

**Practise aloud.** Cover the answer, speak for one minute, then compare. Reading is not practising.

**If you do not know:** say so, and show how you would find out. "I have not used that. I would look first at the provider page and test it with a small example." An invented answer is the worst one.

In the answers, **Follow-up** is a likely next question, and **Trap** is a common wrong answer.

## Part 1: Foundations (1 to 30)

*Time: about 1 h*

**1. 🟢 What is infrastructure as code?**
You describe servers, networks and rights in text files, and a tool builds them. So changes are repeatable, reviewed and versioned. **Follow-up:** *Give one disadvantage.* It needs discipline: a manual change creates drift.

**2. 🟢 What is Terraform?**
A program that reads files in the language HCL, compares them with the real infrastructure, and makes the difference through providers. It works for many clouds and services.

**3. 🟢 Declarative or imperative?**
Declarative. I describe the result, and Terraform finds the steps. A Bash script is imperative. **Trap:** saying that the order of the blocks matters.

**4. 🟢 What does idempotent mean?**
A second run gives the same result and does no harm. With Terraform, the second plan says "No changes".

**5. 🟢 Name the main commands.**
`init` prepares the folder, `plan` shows the changes, `apply` makes them, `destroy` deletes everything. `fmt` and `validate` check the code before.

**6. 🟢 What happens in `terraform init`?**
It prepares the backend, downloads modules and providers, and writes the lock file. It is safe to run again.

**7. 🟢 What is a provider?**
A plug-in that knows the API of one system, such as OCI or GitHub. Terraform Core knows no cloud. **Follow-up:** *Where does it come from?* From a registry, usually registry.terraform.io.

**8. 🟢 What is a resource?**
A block for one thing that Terraform creates and manages, for example a network. Type and name together are its address.

**9. 🟢 What is the difference between a resource and a data source?**
A resource is managed: created, changed, deleted. A data source only reads something that exists. `destroy` does not touch it.

**10. 🟢 What is the state?**
The memory of Terraform. It connects each block with the ID of the real thing, and stores all attributes. Without it, Terraform does not know what it built.

**11. 🟢 Why must the state not be in Git?**
It has passwords in plain text, two people would overwrite each other, and Git has no locking.

**12. 🟢 Which Terraform files belong in Git?**
The `.tf` files, the lock file, and `.tfvars` without secrets. Not: `.terraform/`, state, plan files, secrets.

**13. 🟢 What is a variable, a local and an output?**
Variable: input from outside. Local: a value that I calculate inside. Output: a result for people or other code.

**14. 🟢 How do you give a value to a variable?**
Default, `TF_VAR_name`, `terraform.tfvars`, `*.auto.tfvars`, `-var-file` and `-var`. In this order, the later one wins.

**15. 🟢 What do the symbols `+`, `~`, `-` and `-/+` mean?**
Create, change in place, destroy, and destroy followed by create. The last one is dangerous for data.

**16. 🟢 What does `terraform validate` not find?**
Everything that needs the real API: wrong login, missing rights, names that are used, sizes that do not exist.

**17. 🟢 What is the lock file?**
`.terraform.lock.hcl` stores the exact provider versions and their checksums. So everybody gets the same. **Trap:** it does not contain modules.

**18. 🟢 What does `~> 5.2` mean?**
5.2 or newer, but below 6.0. `~> 5.2.0` would stay below 5.3.

**19. 🟢 What is a module?**
A folder with Terraform files that is used as a unit, with inputs and outputs. It avoids copies.

**20. 🟢 What happens if you delete a server by hand?**
The next plan sees that it is missing, and wants to create it again.

**21. 🟢 And if you create a server by hand?**
Terraform does not see it, because it is not in the state. I can bring it in with an import.

**22. 🟢 What is drift?**
Reality is different from the code, usually after a manual change. `terraform plan -refresh-only` shows it.

**23. 🟢 What does `terraform destroy` do?**
It deletes everything in the state of this folder. I read the plan first. For one thing only, I remove its block and apply.

**24. 🟢 Which types does Terraform have?**
string, number, bool, list, set, map, object, tuple, and null for "not set".

**25. 🟢 What is the difference between a list and a set?**
A list has an order and may have doubles. A set has neither. `for_each` accepts a set of strings, but no list.

**26. 🟢 What is a CIDR such as 10.0.1.0/24?**
A range of addresses. 24 of 32 bits are fixed, so 256 addresses remain. A larger number means a smaller network.

**27. 🟢 What is the difference between Terraform and Ansible?**
Terraform creates infrastructure and remembers it in a state. Ansible sets up software inside servers with a list of tasks. They are often used together.

**28. 🟢 Is Terraform open source?**
Up to 1.5 it was, with MPL 2.0. Since August 2023, new versions have the Business Source License. Normal use in a company is free. OpenTofu is the open source continuation.

**29. 🟢 Can one Terraform file create the same server in OCI and AWS?**
No. The language and the workflow are the same, but each cloud has its own resources.

**30. 🟢 How do you learn a resource that you never used?**
I open the provider page in my version, copy the example, make it small, read which arguments force a replacement, and test it in a sandbox.

## Part 2: Core and state (31 to 75)

*Time: about 1 h 30 min*

**31. 🔵 `count` or `for_each`?**
`count` for a switch (0 or 1) or for equal things. `for_each` for things with names. With `count`, removing the first entry moves all others, and they are replaced.

**32. 🔵 Why does `for_each` say that keys cannot be determined?**
The keys come from something that does not exist yet, such as an ID. I use my own names as keys, and put unknown values into the values.

**33. 🔵 What is a dynamic block?**
It repeats a nested block inside one resource, for example firewall rules. **Trap:** it does not create several resources.

**34. 🔵 What is the difference between `for` and `for_each`?**
`for` is an expression that makes a new list or map. `for_each` creates several resources or modules.

**35. 🔵 How does Terraform find the right order?**
It builds a graph from the references between blocks. Independent things run in parallel, ten by default. Destroy goes backwards.

**36. 🔵 When do you use `depends_on`?**
Only when a dependency is not visible in a reference, for example a server that needs an IAM policy at its start. Too many of them make plans slow and less exact.

**37. 🔵 Explain `create_before_destroy`.**
The replacement is created before the old one is deleted, so there is less interruption. The names must be different, because both exist for a moment.

**38. 🔵 Does `prevent_destroy` protect a database completely?**
No. If somebody deletes the whole block, the rule is gone, too. I also use the deletion protection of the service, and backups.

**39. 🔵 When do you use `ignore_changes`?**
When another system owns a value, for example the size of a pool with autoscaling. I name exactly this argument, and write the reason.

**40. 🔵 What are provisioners, and why avoid them?**
They run scripts during creation. The plan cannot show them, they run only once, and a failure marks the resource as tainted. Better: cloud-init, an image, or Ansible.

**41. 🔵 What is `terraform_data`?**
A built-in resource without a provider. It stores a value, or starts a provisioner when a trigger changes. It replaces `null_resource`.

**42. 🔵 What is a tainted resource?**
Terraform believes that it is broken, for example after a failed provisioner, and will replace it. By hand, I use `-replace=ADDRESS`. `terraform taint` is deprecated.

**43. 🔵 What does `terraform plan -out` give you?**
A file with exactly this plan. `apply` with this file does nothing else. It is needed in pipelines. The file can contain secrets.

**44. 🔵 What is `-target` for?**
Emergencies. It works on one resource and what it needs. It can hide other changes, so I make a complete plan afterwards.

**45. 🔵 What is a backend?**
The place for the state, and sometimes for the lock. The default is a local file. In a team: Object Storage, or HCP Terraform.

**46. 🔵 Why can a backend block not use variables?**
It is read before variables exist. I use a partial configuration with `-backend-config`.

**47. 🔵 What is state locking?**
Only one run can write at a time. Without it, two applies can destroy the state. In OCI Object Storage, the lock is a small object beside the state.

**48. 🔵 The lock stays after a crash. What do you do?**
I read who holds it, ask this person, and check that no pipeline runs. Then `terraform force-unlock ID`, and a plan. **Trap:** `-lock=false`.

**49. 🔵 How do you move a state to another backend?**
Backup, change the backend block, `terraform init -migrate-state`, check that the plan is empty, and delete the local copies.

**50. 🔵 How do you share values between two states?**
Inside a team with `terraform_remote_state`. Between teams better with data sources or a small published file, because the reader of a remote state can read all its secrets.

**51. 🔵 What are CLI workspaces good for?**
Short copies of the same thing, for example for a test branch. Not for production, because they share backend, code and rights.

**52. 🔵 How do you separate dev and prod?**
A folder for each environment, with its own backend and own rights, and the same modules. The differences are only values.

**53. 🔵 How do you rename a resource without rebuilding it?**
With a `moved` block from the old to the new address. It is visible in the plan and works in every environment. `state mv` is the manual way.

**54. 🔵 How do you import an existing resource?**
I write an `import` block with address and ID, let Terraform generate the code, clean it, and correct it until the plan shows only the import.

**55. 🔵 Terraform should forget a resource without deleting it. How?**
A `removed` block with `destroy = false`, or `terraform state rm`.

**56. 🔵 What is in `terraform.tfstate.backup`?**
The local state before the last change. Only one step back. It also has secrets.

**57. 🔵 You lost the state. What now?**
First search: versions of the bucket, backups, other computers. If it is really gone, import everything again, network first. Do not apply before, because Terraform would create everything a second time.

**58. 🔵 What do `serial` and `lineage` mean?**
`serial` counts the changes, so an old state cannot overwrite a new one. `lineage` is the identity of the project.

**59. 🔵 How do you handle a drift that was a good emergency repair?**
I write it into the code until the plan is empty. Otherwise, the next apply destroys the repair.

**60. 🔵 What does `terraform refresh` do?**
It updated the state from reality without a plan. It is deprecated. `terraform apply -refresh-only` shows the change first.

**61. 🔵 What does `sensitive = true` really do?**
It hides the value on the screen. State and plan file still have it in plain text.

**62. 🔵 How do you keep a password out of the state?**
Ephemeral values with write-only arguments, if the provider has them. Or the service reads the secret from a vault, and Terraform knows only the ID.

**63. 🔵 What is an ephemeral resource?**
A value that exists only during the run, for example a short-lived token. It is in no file. It exists since 1.10.

**64. 🔵 How do you use two regions?**
Two provider blocks, one with an alias. Resources choose with `provider = oci.london`. For disaster recovery, better two separate states.

**65. 🔵 How do you calculate subnets?**
With `cidrsubnet(network, new bits, number)`. The number is fixed in the data, so that a new subnet does not move the others.

**66. 🔵 What is the difference between `file` and `templatefile`?**
`file` reads the text as it is. `templatefile` fills in values and loops.

**67. 🔵 What does `try` do, and what is the danger?**
It takes the first expression without an error. It also hides typing mistakes.

**68. 🔵 How do you make an optional resource, and read its value?**
`count = var.x ? 1 : 0`, and `one(TYPE.NAME[*].id)`. It gives null if the resource does not exist.

**69. 🔵 The plan is never empty. What can it be?**
`timestamp()` or `uuid()` in an argument, a value that the API writes differently, a default that the cloud fills in, or a second tool that changes it.

**70. 🔵 What is `path.module`?**
The folder of the current module. Files in a module must be addressed with it, because the working folder is the root.

**71. 🔵 How do you debug Terraform?**
Read the first error, find the phase, use `console` and `state show`. If it is not enough, `TF_LOG=DEBUG` with `TF_LOG_PATH`. Logs can contain secrets.

**72. 🔵 What does an `already exists` error tell you?**
The thing exists, but the state does not know it. Import it. **Trap:** deleting it by hand in production.

**73. 🔵 What is the difference between `validation`, `precondition` and `check`?**
`validation` tests an input before the plan. `precondition` tests an assumption before one resource. Both stop. `check` tests the finished system, and only warns.

**74. 🔵 How do you upgrade a provider?**
Empty plan first, read the upgrade guide, `init -upgrade` in dev, compare the plan, commit the lock file, then the next environment.

**75. 🔵 What is `terraform console` for?**
To try expressions without creating anything. It knows the values of the current state.

## Part 3: Modules, quality and delivery (76 to 110)

*Time: about 1 h 15 min*

**76. 🔵 What makes a good module?**
One clear job, few inputs with safe defaults, good outputs, fixed versions, an example, tests, and a changelog.

**77. 🔵 When do you not write a module?**
If it only wraps one resource, or if I do not know yet what the users need. The third repetition is a good moment.

**78. 🔵 How do you fix module versions?**
`version` for a registry, `?ref=` with a tag or better a commit ID for Git.

**79. 🔵 Why no provider block in a shared module?**
It could not be repeated or removed cleanly, and the caller could not choose region or account.

**80. 🔵 How does a module get two provider settings?**
`configuration_aliases` in the module, and `providers = { }` in the call.

**81. 🔵 Explain semantic versioning for modules.**
Major: the caller must change something, or something is rebuilt. Minor: new, compatible function. Patch: a repair.

**82. 🟠 How do you roll out a breaking change of a module to 30 teams?**
New major version with a guide and `moved` blocks, a pilot team, automatic pull requests, a date for the end of the old version, and help. Never change an existing tag.

**83. 🔵 Which checks run in your pipeline?**
fmt, validate, tflint, a security scan, tests, and then the plan. Cheap ones first.

**84. 🔵 What does `terraform test` do?**
It executes `run` blocks from test files with `plan` or `apply`, checks `assert` conditions, and deletes everything afterwards. It has its own state.

**85. 🔵 What is a mock provider?**
A false provider that invents the values of the API. Tests run without login and cost. It does not prove that the real API accepts the values.

**86. 🟠 What do you test in infrastructure code?**
My own logic, promises about security, input rules, and each error that happened once. Not the provider itself.

**87. 🔵 Describe a Terraform pipeline.**
Pull request: checks and a plan with a read-only login. After approval and merge: plan again, approval for production, apply of the saved plan. One run at a time.

**88. 🔵 How does the pipeline log in to the cloud?**
Best with OIDC or instance principal, so without a stored key. Two identities: one for the plan, one for the apply.

**89. 🟠 Why is a plan in a pull request a risk?**
A plan executes code: providers and `external` data sources. A stranger could steal the login. So no secrets for forks, and an approval before the first run.

**90. 🟠 The plan was approved on Monday, and the merge is on Wednesday. Problem?**
Yes, the world may have changed. After the merge I plan again, and this plan is approved and applied.

**91. 🔵 What is GitOps?**
Git is the only source of truth, and a program in the target pulls the changes and corrects drift. Typical for Kubernetes with Argo CD or Flux.

**92. 🟠 Do you use GitOps for infrastructure?**
For applications in Kubernetes yes. For networks and databases, I prefer a pipeline with a plan and an approval, because an automatic correction can delete data.

**93. 🔵 How do you find drift?**
A pipeline runs a plan every night with `-detailed-exitcode`. Exit code 2 sends a message to an owner.

**94. 🔵 What is policy as code?**
Company rules in files that a machine checks at each change: Terraform policy, Sentinel, or OPA. For example: no public buckets.

**95. 🟠 How do you introduce policies without a revolution?**
First as warnings, with numbers about who breaks them. Then help, then mandatory for new things, and at the end for all. Each message says how to repair it.

**96. 🔵 A security scanner reports nothing. Are you happy?**
First I test it with bad code. In my own lab, one well-known scanner had no rules that found public OCI buckets.

**97. 🔵 What is HCP Terraform?**
The platform of HashiCorp: remote runs, state, rights, registry, policies. Before 2024 its name was Terraform Cloud.

**98. 🔵 What is the difference between a CLI workspace and an HCP workspace?**
The first is only a second state. The second is a complete unit with state, variables, rights and history.

**99. 🔵 VCS-driven, CLI-driven, API-driven?**
A run starts by a commit, from the command line, or from another system through the API.

**100. 🟠 HCP Terraform or your own pipeline?**
The platform saves work and brings policies and an audit log. It costs by the number of resources, and it is one more place with strong rights. With few resources and a good CI team, an own pipeline is enough.

**101. 🔵 What is OpenTofu?**
The open source continuation of Terraform 1.5 in the Linux Foundation. The base is the same. It has, for example, encryption of the state.

**102. 🟠 Would you move a company to OpenTofu?**
Only with a reason: licence rules, state encryption, or price. I would check the functions we use, the tools, and begin with a small project. The way back is possible until we use special functions.

**103. 🔵 What is Terragrunt?**
A tool around Terraform for many states. It avoids repeated backend blocks and knows the order. Useful with dozens of states, and too much for a small project.

**104. 🔵 How do you estimate the cost of a change?**
From the plan and the price list, with a tool such as Infracost for the clouds it supports, and with budgets and tags afterwards.

**105. 🟠 How do you handle secrets in a pipeline?**
No permanent cloud keys. Other secrets come from a vault at run time. Plans are not public, logs are masked, and the state is private.

**106. 🔵 What do you look for in a review?**
Reason, deletions and replacements, open ports and rights, versions, tags, cost, and the way back.

**107. 🟠 A developer needs a database today, and your team has no time. How do you solve this in general?**
Self-service: a tested module, a template, a pipeline and policies. The developer opens a pull request with ten lines.

**108. 🔵 What is `terraform plan -detailed-exitcode`?**
0 no change, 1 error, 2 changes. For scripts and drift checks.

**109. 🔵 Why `-lockfile=readonly` in a pipeline?**
The provider versions must not change silently. If the lock file does not fit, the run stops.

**110. 🟠 What did the security incident at HashiCorp in December 2026 teach you?**
A platform with cloud keys is a target. I use short-lived logins, fixed versions, no automatic upgrades on the first day, a copy of the state outside, and a plan for a day without the platform. I would say which facts I know from the bulletin, and not guess.

## Part 4: Oracle Cloud (111 to 130)

*Time: about 40 min*

**111. 🟢 What is a compartment?**
A logical folder for resources in OCI, with its own policies and cost reports. AWS uses accounts for this, and Azure resource groups.

**112. 🟢 What is a VCN?**
The private network in OCI, with subnets, route tables, gateways and security rules. The same as a VPC in AWS.

**113. 🔵 Internet, NAT and service gateway?**
Internet gateway: both directions. NAT gateway: only from inside. Service gateway: private way to Oracle services.

**114. 🔵 Security list or NSG?**
A security list belongs to the subnet, and an NSG to selected network cards. NSGs can name each other as source. Both have only allow rules, and one matching rule is enough.

**115. 🔵 How does the OCI provider log in?**
API key by default. Security token, instance principal, resource principal and OKE workload identity are the others. In a pipeline I prefer instance principal.

**116. 🔵 What is a dynamic group?**
A group of resources chosen by a rule, for example all servers in a compartment. With a policy, they use the API without a key.

**117. 🔵 Write a policy for a team that may manage servers in one compartment.**
`Allow group Dev to manage instance-family in compartment shop-dev`. It also needs `use virtual-network-family` for the network.

**118. 🔵 What does `404-NotAuthorizedOrNotFound` mean?**
It does not exist, or I may not see it. OCI hides the difference. I check region, compartment and policy.

**119. 🔵 Why a second provider with the home region?**
IAM resources can be changed only there.

**120. 🔵 How do you store the state in OCI?**
Since Terraform 1.12 with the backend `oci` in Object Storage, with locking. The bucket is private and has versions. Before, people used the S3-compatible way.

**121. 🔵 What is OCI Resource Manager?**
Terraform as a service in OCI: stacks and jobs, with state and locking. **Trap:** it supports only version 1.5.x, so newer functions do not work.

**122. 🔵 How do you give users a form for your code in OCI?**
With a `schema.yaml` in the stack.

**123. 🔵 What is `cloud-init`?**
It sets up a server at the first start. In OCI, I give it as base64 in `user_data`. Terraform does not wait for its end.

**124. 🔵 The website on the new server is not reachable. Your steps?**
Is cloud-init finished? Does the program listen? Firewall in the system (Oracle Linux blocks ports), NSG or security list, route table, public address or load balancer health.

**125. 🔵 How do you reach a private server?**
OCI Bastion, Cloud Shell with a private network, or Run Command. No public address.

**126. 🟠 How do you create an Autonomous Database without a password in the state?**
The vault generates the secret, and the database gets `secret_id`. Terraform sees only the ID.

**127. 🟠 Which network rules does OKE need?**
Nodes to the API on 6443 and 12250, API to the kubelet on 10250, load balancer to node ports 30000 to 32767 and 10256, node to node, and the way to Oracle services.

**128. 🟠 Do you deploy Kubernetes applications with Terraform?**
Only the first steps, such as Argo CD. The applications come through GitOps. And never the cluster and the `kubernetes` provider in the same configuration.

**129. 🟠 What is in a landing zone for OCI?**
Compartments, identity and policies, tags, budgets and quotas, hub network, logs, Cloud Guard, vault, and a pipeline with its own identity.

**130. 🔵 Budget or quota?**
A budget informs. A quota prevents. In a sandbox I use both.

## Part 5: Architecture (131 to 142)

*Time: about 45 min*

**131. 🟠 How large should a state be?**
As large as one team can change and understand in one step, and a plan stays under a few minutes. I cut by layer, environment, region, owner, and data.

**132. 🟠 How do you divide a state that is too large?**
Backup, stop the pipelines, import into the new project, `removed` in the old one, both plans empty, start the pipelines. In small groups, network last.

**133. 🔴 Design the structure for 40 teams.**
A landing zone with central network and security. A compartment and a pipeline for each team from one map. Modules with versions in a registry. Policies. States for each layer, environment and region. A platform team that treats it as a product.

**134. 🔴 How do you plan disaster recovery with Terraform?**
RTO and RPO from the business, then the cheapest strategy. Own state for each region, stored there. Replication of data by the services. A runbook, and an exercise twice a year with a clock.

**135. 🔴 What can Terraform not do in a disaster?**
Bring back data, decide about the failover, and switch the users. For this we need replication, DNS or traffic steering, and people with a runbook.

**136. 🔴 600 resources were made by hand. Your plan?**
Inventory, decide for each group (import, new, leave, delete), structure, pilot, waves with empty plans, close the Console, and improve only at the end.

**137. 🔴 Mono-repository or many?**
One repository for one or a few teams: everything is visible. Many when rights and release cycles differ. Then modules need versions and a registry.

**138. 🔴 When is multi-cloud right?**
For a service that exists only there, a merger, or a law. Not "to be free". Terraform makes the workflow equal, not the services.

**139. 🔴 How do you measure the success of a platform?**
Time to a new environment, share of changes without an incident, share of resources in code, drift, and how many teams use it by choice.

**140. 🔴 A team wants an exception from a security rule. What do you do?**
Listen to the reason, look for a safe way, and if it is needed: a written exception with owner and end date, visible in the code. If many ask, the rule or the platform is wrong.

**141. 🔴 Which decision of yours was wrong?**
Prepare a real one. Structure: situation, decision, how you saw the mistake, what you changed, what you do differently now.

**142. 🔴 Terraform, Pulumi or Crossplane?**
Terraform: largest community, readable for operators. Pulumi: for teams of programmers who want a real language. Crossplane: for teams that live in Kubernetes. I decide by the people and what exists, not by the trend.

## Part 6: Behaviour (143 to 150)

*Time: about 25 min*

Answer with **STAR**: situation, task, action, result. [Module 33](33-career-kit-and-mock-interviews.md) has examples.

**143. 🟢 Tell me about yourself.**
Two minutes: where I come from, what I can do now with one project as proof, and why this job.

**144. 🟢 Why Terraform?**
One honest reason with an example: "I built the same environment twice by hand, and they were different. The third time I wrote it in code."

**145. 🔵 Tell me about a mistake.**
A real one with a lesson. For example: applied in the wrong workspace, noticed it in the plan of the next day, and since then every environment has its own folder.

**146. 🔵 A colleague applies from the laptop, against the rules. What do you do?**
Talk first, and ask why. Often the pipeline is too slow or does not work. Repair the reason, then take away the rights.

**147. 🔵 How do you say no to a manager who wants it today?**
I show the risk and offer a choice: "Today without a test, with this risk, or tomorrow at ten with a test." Then the manager decides with open eyes.

**148. 🔵 How do you stay up to date?**
Changelogs and upgrade guides, one small lab for each new function, and one good community. Not every news page.

**149. 🟠 Describe an incident that you led.**
Situation and effect for users, first action to limit it, communication, reason, repair, and what we changed so that it does not come back.

**150. 🟢 Do you have questions for us?**
Always. For example: How does a change come to production here? What was the last incident, and what did you learn? How would my first three months look?

## Key points to remember

*Time: about 5 min*

- What, why, experience.
- Say the limit of each solution. It shows that you used it.
- "I do not know, but I would..." is a good answer.
- Practise aloud.

## References

- [Module 30: Scenarios and incidents](30-scenarios-and-incidents.md)
- [Module 31: Design interviews](31-design-interviews.md)
- [Module 33: Career kit](33-career-kit-and-mock-interviews.md)
