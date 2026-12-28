# Module 6: Dependencies, lifecycle and provisioners

**Level:** Intermediate · **Cost:** Free, on your own computer

Previous: [Module 5: Loops, dynamic blocks and functions](05-loops-dynamic-blocks-functions.md) · [Course home](README.md) · Next: [Module 7: State](07-state.md)

> **Before you start.** You need [Module 5](05-loops-dynamic-blocks-functions.md). Lab 6B needs Docker.

## Learning objectives

After this module you can:

- Explain how Terraform finds the right order, and when you need `depends_on`
- Control replacement with `lifecycle`
- Say why provisioners are the last choice, and what to use instead
- Use `terraform_data` for small jobs
- Keep secrets out of the state with ephemeral values and write-only arguments

## Time plan

**Total time.** First round: **3 h 5 min** in 3 sessions · Second round: **55 min**

| Part | Time | Round | Session |
|---|---|---|---|
| Start from zero | 10 min | First | 1 |
| 6.1 Dependencies | 15 min | First | 1 |
| Lab 6A: See the graph | 25 min | First | 1 |
| 6.2 The lifecycle block | 20 min | First | 1 |
| Lab 6B: Replace without interruption | 35 min | First | 2 |
| 6.3 Provisioners: the last choice | 15 min | First | 2 |
| Lab 6C: terraform_data and a small script | 25 min | First | 2 |
| 6.4 Ephemeral values: not in the state | 15 min | First | 2 |
| Lab 6D: A secret that leaves no trace | 20 min | Second | – |
| 6.5 Meta-arguments: the summary | 5 min | First | 3 |
| 6.6 Actions | 10 min | Second | – |
| Lab 6E: Your first action | 25 min | Second | – |
| Common problems | 5 min | First | 3 |
| Key points to remember | 5 min | First | 3 |
| Skill check | 10 min | First | 3 |

The times are estimates for a first try. [How to use them](README.md#how-much-time-you-need).

## Start from zero

*Time: about 10 min*

### The problem

A server needs a network first. When you delete, the server must go first. When a server is replaced, users should not notice. Who takes care of the order?

### The idea

Think of **cooking a menu**. You must boil water before you cook the pasta. But the salad can be made at the same time. A good cook sees these connections. Terraform does the same: it draws a **graph**, and works on independent things in parallel.

| Word | Meaning |
|---|---|
| **Implicit dependency** | Terraform sees it, because one block uses a value of another |
| **Explicit dependency** | You write `depends_on`, because Terraform cannot see it |
| **Lifecycle** | Rules for creating, replacing and deleting |
| **Provisioner** | Runs a script during creation. The last choice |

```mermaid
flowchart LR
  N["network"] --> S["subnet"] --> V["server"]
  G["firewall"] --> V
  V --> D["DNS name"]
  B["bucket"]
```

**How to read it**

1. An arrow means: "must exist first".
2. Network and firewall start at the same time. The server waits for both.
3. The bucket has no arrows. It is made in parallel.
4. `destroy` goes the opposite way: DNS name first, network last.

## 6.1 Dependencies

*Time: about 15 min*

**Implicit** is the normal case, and the best one:

```hcl
# fragment
resource "docker_container" "web" {
  name  = "web"
  image = docker_image.nginx.image_id
}
```

The reference to `docker_image.nginx` is enough. You write nothing else.

**Explicit** is for hidden connections:

```hcl
# fragment
resource "oci_core_instance" "app" {
  # ...
  depends_on = [oci_identity_policy.read_bucket]
}
```

The program inside the server needs the permission at its first start. No argument mentions the policy, so Terraform cannot know it.

**Why not write `depends_on` everywhere?** It makes the plan slower and less exact. Values become `(known after apply)`, and data sources are read late. On a **module** it is stronger still: everything in the module waits for everything in the list. If you need it, write a comment with the reason.

**A cycle** means: A needs B, and B needs A. Terraform stops with `Error: Cycle`. Cut one arrow: move one of the settings into its own resource, for example a firewall *rule* instead of a rule inside the firewall.

## Lab 6A: See the graph

> **Time:** about 25 min
>
> **What we do:** You build four resources, look at the graph, and watch the order while creating and deleting.
>
> **Why:** If you can see the graph, you understand most ordering problems.
>
> **How:** The resource `time_sleep` waits for some seconds, so that you can see the order.
>
> **You are done when:** You can say which two resources started at the same time.

```bash
mkdir -p ~/tf-course/lab-6a && cd ~/tf-course/lab-6a
```

```hcl
# main.tf
terraform {
  required_providers {
    time = {
      source  = "hashicorp/time"
      version = "~> 0.12"
    }
    local = {
      source  = "hashicorp/local"
      version = "~> 2.5"
    }
  }
}

resource "time_sleep" "network" {
  create_duration = "3s"
}

resource "time_sleep" "firewall" {
  create_duration = "3s"
}

resource "local_file" "server" {
  filename = "${path.module}/server.txt"
  content  = "network ${time_sleep.network.id}\n"

  # The server program needs the firewall, but uses none of its values
  depends_on = [time_sleep.firewall]
}

resource "local_file" "dns" {
  filename = "${path.module}/dns.txt"
  content  = "server file has the id ${local_file.server.id}\n"
}
```

```bash
terraform init
terraform graph
terraform graph -format=mermaid
terraform apply
terraform destroy
```

```text
"local_file.dns" -> "local_file.server";
"local_file.server" -> "time_sleep.firewall";
"local_file.server" -> "time_sleep.network";
time_sleep.network: Creating...
time_sleep.firewall: Creating...
local_file.dns: Destroying... [id=...]
```

**What each line does**

- `terraform graph`: prints the dependencies in the DOT format. Tools such as Graphviz draw a picture from it.
- `-format=mermaid`: from version 1.16. GitHub and many wikis draw it directly.
- `apply`: network and firewall start together. The server waits for both, then DNS.
- `destroy`: the order is reversed.

## 6.2 The lifecycle block

*Time: about 20 min*

```hcl
# fragment
resource "docker_container" "web" {
  # ...
  lifecycle {
    create_before_destroy = true
    prevent_destroy       = false
    ignore_changes        = [labels]
    replace_triggered_by  = [terraform_data.version]
  }
}
```

| Rule | What it does | Use it for | Trap |
|---|---|---|---|
| `create_before_destroy` | The new one is ready before the old one goes | Servers and certificates without interruption | Names must be different, because both exist for a moment. The things it depends on get the same rule |
| `prevent_destroy` | A plan that would delete it is an error | Databases, state buckets | It does not help if you remove the whole block, because the rule goes with it |
| `ignore_changes` | Differences in these arguments are ignored | Values that others change: autoscaling size, tags | Real drift stays invisible. Do not use `all` without need |
| `replace_triggered_by` | Replace when another resource changes | A server when its settings file changes | Only references to resources, not variables |
| `destroy = false` | From 1.16: when it leaves the code, only the state forgets it | Give something to another team | The real thing stays, and costs money |
| `precondition`, `postcondition` | Test before and after | [Module 16](16-code-quality-and-checks.md) | |
| `action_trigger` | Starts a provider action at an event | See 6.6 | The provider must offer the action |

Values in `lifecycle` must be fixed, so `prevent_destroy = var.protected` is not possible in Terraform. OpenTofu allows it since version 1.12.

## Lab 6B: Replace without interruption

> **Time:** about 35 min
>
> **What we do:** You replace a web server twice: once with the default order, and once with `create_before_destroy`.
>
> **Why:** The difference decides if your users see an error page.
>
> **How:** With Docker. A random suffix solves the name problem.
>
> **You are done when:** You saw `-/+` in the first plan, and `+/-` in the second.

```bash
mkdir -p ~/tf-course/lab-6b && cd ~/tf-course/lab-6b
```

```hcl
# main.tf
terraform {
  required_providers {
    docker = {
      source  = "kreuzwerker/docker"
      version = "~> 4.0"
    }
    random = {
      source  = "hashicorp/random"
      version = "~> 3.6"
    }
  }
}

variable "message" {
  type    = string
  default = "blue"
}

resource "docker_image" "nginx" {
  name         = "nginx:alpine"
  keep_locally = true
}

resource "random_id" "suffix" {
  byte_length = 2
  keepers = {
    message = var.message
  }
}

resource "docker_container" "web" {
  name  = "tf-course-${random_id.suffix.hex}"
  image = docker_image.nginx.image_id

  upload {
    file    = "/usr/share/nginx/html/index.html"
    content = "${var.message}\n"
  }

  lifecycle {
    create_before_destroy = false
  }
}
```

**The important lines**

- `keepers`: when a value in here changes, the random ID is made new. So each version gets a new name, and two containers can exist at the same time.
- `create_before_destroy = false`: the default. We write it only to change it later.

```bash
terraform init
terraform apply
terraform plan -var=message=green
sed -i.bak 's/create_before_destroy = false/create_before_destroy = true/' main.tf && rm main.tf.bak
terraform apply
terraform apply -var=message=green
docker ps --filter name=tf-course --format '{{.Names}}'
terraform destroy -var=message=green
```

```text
-/+ destroy and then create replacement
+/- create replacement and then destroy
Plan: 2 to add, 0 to change, 2 to destroy.
docker_container.web: Creation complete
docker_container.web (deposed object
Apply complete! Resources: 2 added, 0 changed, 2 destroyed.
```

**What happened**

- First plan: the old container is deleted **before** the new one starts. Users see an error for some seconds.
- After the change, the new one is created first. The old one is called **deposed** for a moment: still in the state, but already replaced. Then it is deleted.

In a cloud, a load balancer in front sends the users to the new server. For a database this does not help, because the data does not move by itself.

## 6.3 Provisioners: the last choice

*Time: about 15 min*

A **provisioner** runs a command when a resource is created:

| Provisioner | Runs |
|---|---|
| `local-exec` | A command on the computer where Terraform runs |
| `remote-exec` | Commands on the new server, over SSH |
| `file` | Copies a file to the new server |

**HashiCorp itself says: use them as a last resort.** The reasons:

- The plan cannot show what the script does.
- It runs only at **creation**. If you change the script later, nothing happens.
- If it fails, the resource is marked as *tainted* and will be replaced.
- `remote-exec` needs an open network path and a private key.
- Terraform does not know what the script created. `destroy` does not remove it.

**Better ways**

| You want | Use |
|---|---|
| Set up a server at its first start | **cloud-init** in the metadata of the server ([Module 13](13-oci-compute-and-storage.md)) |
| Servers with ready software | An image built with **Packer** |
| Manage many running servers | **Ansible** |
| Call an API | A provider for this system |
| Start something in the cloud, such as a function | A provider **action**, if there is one |

**Options:** `when = destroy` runs before deletion, and may use only `self`. `on_failure = continue` ignores errors.

## Lab 6C: terraform_data and a small script

> **Time:** about 25 min
>
> **What we do:** You run a command when a value changes, and only then.
>
> **Why:** If you really need a script, this is the clean way.
>
> **How:** With `terraform_data`. It is built into Terraform and needs no provider.
>
> **You are done when:** The script ran after a change of the version, and not at the second `apply`.

```bash
mkdir -p ~/tf-course/lab-6c && cd ~/tf-course/lab-6c
```

```hcl
# main.tf
variable "app_version" {
  type    = string
  default = "1.0"
}

resource "terraform_data" "release" {
  input            = var.app_version
  triggers_replace = var.app_version

  provisioner "local-exec" {
    command = "echo \"release $VERSION\" >> history.txt"
    environment = {
      VERSION = self.input
    }
  }

  provisioner "local-exec" {
    when    = destroy
    command = "echo \"remove ${self.input}\" >> history.txt"
  }
}

output "current" {
  value = terraform_data.release.output
}
```

**The important lines**

- `input`: any value. It is stored in the state, and comes back as `output`.
- `triggers_replace`: when this value changes, the resource is replaced. So the provisioner runs again.
- `environment`: gives values to the script. This is safer than putting them into the command text, because special characters cannot become commands.
- `self`: the resource itself. In a destroy provisioner, only `self` is allowed.

```bash
terraform init
terraform apply
terraform apply
terraform apply -var=app_version=2.0
cat history.txt
terraform destroy -var=app_version=2.0
cat history.txt
```

```text
No changes. Your infrastructure matches the configuration.
release 1.0
remove 1.0
release 2.0
remove 2.0
```

In older code you see `null_resource` with `triggers`. It does the same, but needs the provider `null`. Use `terraform_data` for new code.

## 6.4 Ephemeral values: not in the state

*Time: about 15 min*

In [Lab 3B](03-variables-outputs-locals.md#lab-3b-look-for-the-password) you found a password in the state. Since versions 1.10 and 1.11, there is a real solution with two halves:

| Half | What it is |
|---|---|
| **Ephemeral value** | Exists only while Terraform runs. It is never written into plan or state |
| **Write-only argument** | An argument that is sent to the API, but never stored. Its name often ends in `_wo` |

```hcl
# fragment
ephemeral "random_password" "db" {
  length = 20
}

resource "aws_db_instance" "main" {
  # ...
  password_wo         = ephemeral.random_password.db.result
  password_wo_version = 1
}
```

- `ephemeral "type" "name"`: a new kind of block. It makes or reads a value for this run only.
- `password_wo`: sent to the cloud, and forgotten.
- `password_wo_version`: Terraform cannot see if the password changed, because it does not store it. So **you** increase this number when a new password must be sent.

**Where may an ephemeral value go?** Into write-only arguments, provider settings, provisioners, locals, other ephemeral blocks, and into variables and outputs of child modules that say `ephemeral = true`. Not into a normal argument.

**Honest limit:** the provider must support it. The OCI provider 10.1.0, the version used in this course, has **no** write-only arguments. There, the usual way is a secret in OCI Vault, and the resource gets only the **ID** of the secret ([Module 14](14-oci-iam-database-secrets.md)).

## Lab 6D: A secret that leaves no trace

> **Time:** about 20 min
>
> **What we do:** You create an ephemeral password, use it, and search for it in the state.
>
> **Why:** You prove that it is not there, and see the error if you use it in the wrong place.
>
> **How:** With `ephemeral "random_password"` and a provisioner.
>
> **You are done when:** `grep` finds nothing.

```bash
mkdir -p ~/tf-course/lab-6d && cd ~/tf-course/lab-6d
```

```hcl
# main.tf
terraform {
  required_version = ">= 1.11"
  required_providers {
    random = {
      source  = "hashicorp/random"
      version = "~> 3.7"
    }
  }
}

ephemeral "random_password" "db" {
  length  = 20
  special = false
}

resource "terraform_data" "use_it" {
  provisioner "local-exec" {
    command = "printf '%s' \"$PASSWORD\" | wc -c > length.txt"
    environment = {
      PASSWORD = ephemeral.random_password.db.result
    }
  }
}
```

```bash
terraform init
terraform apply
cat length.txt
grep -c '"result"' terraform.tfstate || echo "no password in the state"
cat > wrong.tf <<'EOF'
resource "terraform_data" "wrong" {
  input = ephemeral.random_password.db.result
}
EOF
terraform plan
rm wrong.tf
terraform destroy
```

```text
20
no password in the state
Error: Invalid use of ephemeral value
```

- `length.txt`: the script had the password, 20 characters long.
- `grep -c`: counts matches in the state. There are none.
- `wrong.tf`: a normal argument would be stored in the state. Terraform refuses it.

## 6.5 Meta-arguments: the summary

*Time: about 5 min*

These work in every resource, whatever the provider is:

| Meta-argument | Job |
|---|---|
| `count`, `for_each` | How many |
| `provider` | Which provider setting |
| `depends_on` | Order |
| `lifecycle` | Rules for replacing and deleting |

`provisioner`, `connection` and `timeouts` are nested blocks. `timeouts { create = "60m" }` exists only if the resource supports it.

## 6.6 Actions

*Time: about 10 min*

Some operations are not "create, change, delete": restart a server, start a function, empty a cache. Since version 1.14, a provider can offer **actions** for them:

```hcl
# fragment
action "aws_lambda_invoke" "warm_up" {
  config {
    function_name = "shop"
    payload       = jsonencode({ job = "warm-up" })
  }
}

resource "aws_s3_object" "menu" {
  # ...
  lifecycle {
    action_trigger {
      events  = [after_create, after_update]
      actions = [action.aws_lambda_invoke.warm_up]
    }
  }
}
```

- `action_trigger`: starts the action after the object was created or changed. Other events are `before_create`, `before_update`, and from 1.16 also `before_destroy` and `after_destroy`.
- `on_failure` can be `halt` (default), `continue` or `taint`.
- Actions are not in the state. The provider must bring them. The OCI provider 10.1.0 has none. The Docker provider has some, so you can try it for free.

## Lab 6E: Your first action

> **Time:** about 25 min
>
> **What we do:** You run a command in a container after each change, and once by hand.
>
> **Why:** Actions replace many provisioners. They are new, so few people know them.
>
> **How:** With `docker_exec` from the Docker provider.
>
> **You are done when:** The file in the container has one line for each run of the action.

```bash
mkdir -p ~/tf-course/lab-6e && cd ~/tf-course/lab-6e
```

```hcl
# main.tf
terraform {
  required_version = ">= 1.14"
  required_providers {
    docker = {
      source  = "kreuzwerker/docker"
      version = "~> 4.7"
    }
  }
}

variable "settings" {
  type    = string
  default = "first"
}

resource "docker_image" "nginx" {
  name         = "nginx:alpine"
  keep_locally = true
}

resource "docker_container" "web" {
  name  = "tf-course-action"
  image = docker_image.nginx.image_id
}

action "docker_exec" "reload" {
  config {
    container = docker_container.web.name
    command   = ["sh", "-c", "echo reload >> /tmp/reloads && nginx -s reload"]
  }
}

resource "terraform_data" "settings" {
  input = var.settings

  lifecycle {
    action_trigger {
      events  = [after_create, after_update]
      actions = [action.docker_exec.reload]
    }
  }
}
```

```bash
terraform init
terraform apply
terraform apply -var=settings=second
terraform apply -var=settings=second -invoke=action.docker_exec.reload
docker exec tf-course-action cat /tmp/reloads
terraform state list
terraform destroy
```

```text
Actions: 1 invoked.
reload
```

**What each line does**

- The first `apply` creates the container, then `terraform_data`, and then starts the action.
- `-var=settings=second`: an update of the settings starts the action again. The container is not replaced.
- `-invoke=action.docker_exec.reload`: only the action, by hand. Now the file has three lines.
- `terraform state list`: the action is not in the list.

## Common problems

*Time: about 5 min*

| You see | Reason | Fix |
|---|---|---|
| `Error: Cycle: a, b` | Two resources need each other | Move one setting into its own resource |
| `Instance cannot be destroyed` | `prevent_destroy = true` | Is the deletion right? Then remove the rule on purpose |
| `already exists` during replacement | `create_before_destroy` with a fixed name | Name with a random suffix |
| `is tainted, so must be replaced` | A provisioner failed | Repair the script. `terraform untaint` if the resource is healthy |
| The script does not run again | Provisioners run only at creation | `triggers_replace` |
| `Invalid use of ephemeral value` | An ephemeral value in a normal argument | Write-only argument, or a vault |

## Key points to remember

*Time: about 5 min*

- References make the order. `depends_on` is only for hidden connections.
- Create goes forward through the graph, destroy goes backward.
- `create_before_destroy` needs unique names.
- `prevent_destroy` for everything that holds data. It is not a backup.
- Provisioners are the last choice. cloud-init and images are better.
- Ephemeral values and write-only arguments keep secrets out of the state.

## Skill check

*Time: about 10 min*

1. How does Terraform know that the subnet comes before the server?
2. Give one example where `depends_on` is really needed.
3. In which order does `destroy` work?
4. What must you think of when you use `create_before_destroy`?
5. You remove a resource block that contains `prevent_destroy = true`. Is the resource safe?
6. An autoscaler changes the number of nodes. How do you stop Terraform from resetting it?
7. You change a script in a provisioner. What happens at the next `apply`?
8. What are the two halves of the solution for secrets?
9. Name two better ways than `remote-exec`.

<details>
<summary>Answers</summary>

1. The server uses the ID of the subnet. This reference is an implicit dependency.
2. A program in a server needs an IAM policy at its first start, but no argument of the server mentions the policy.
3. In the opposite order of the creation.
4. Both exist at the same time for a moment. So names and addresses must be different, and there must be enough quota.
5. No. The rule disappears together with the block, and Terraform plans the deletion. `destroy = false` or a `removed` block keeps the real thing.
6. `lifecycle { ignore_changes = [size] }` for this argument.
7. Nothing. Provisioners run only at creation, or with a trigger such as `triggers_replace`.
8. Ephemeral values and write-only arguments.
9. cloud-init, an image from Packer, or Ansible.

</details>

## References

- [Resource graph](https://developer.hashicorp.com/terraform/internals/graph)
- [The lifecycle meta-argument](https://developer.hashicorp.com/terraform/language/meta-arguments/lifecycle)
- [Provisioners](https://developer.hashicorp.com/terraform/language/provisioners)
- [terraform_data](https://developer.hashicorp.com/terraform/language/resources/terraform-data)
- [Manage sensitive data](https://developer.hashicorp.com/terraform/language/manage-sensitive-data)
- [Invoke an action](https://developer.hashicorp.com/terraform/language/invoke-actions)
