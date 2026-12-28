# Module 5: Loops, dynamic blocks and functions

**Level:** Intermediate · **Cost:** Free, on your own computer

Previous: [Module 4: Providers and data sources](04-providers-and-data-sources.md) · [Course home](README.md) · Next: [Module 6: Dependencies, lifecycle and provisioners](06-dependencies-lifecycle-provisioners.md)

> **Before you start.** You need [Module 2](02-hcl-language-and-types.md) (maps and `for`) and [Module 4](04-providers-and-data-sources.md).

## Learning objectives

After this module you can:

- Create many resources with `count` and `for_each`, and choose the right one
- Explain why `count` with a list can delete the wrong server
- Create nested blocks with `dynamic`
- Use the most important functions, and calculate networks with `cidrsubnet`
- Turn nested data into a flat map

## Time plan

**Total time.** First round: **2 h 45 min** in 2 sessions

| Part | Time | Round | Session |
|---|---|---|---|
| Start from zero | 10 min | First | 1 |
| 5.1 count | 10 min | First | 1 |
| 5.2 for_each | 10 min | First | 1 |
| Lab 5A: Why count deletes the wrong server | 30 min | First | 1 |
| 5.3 Dynamic blocks | 10 min | First | 1 |
| 5.4 Functions | 20 min | First | 1 |
| Lab 5B: Calculate a network | 30 min | First | 2 |
| Lab 5C: Configuration from a YAML file | 25 min | First | 2 |
| Common problems | 5 min | First | 2 |
| Key points to remember | 5 min | First | 2 |
| Skill check | 10 min | First | 2 |

The times are estimates for a first try. [How to use them](README.md#how-much-time-you-need).

## Start from zero

*Time: about 10 min*

### The problem

You need five subnets, twelve firewall rules and three servers. Do you copy the block twenty times? Then the next change needs twenty edits, and you will forget one.

### The idea

| Tool | In words | Comparison |
|---|---|---|
| `count = 3` | "Make three. Give them numbers." | Chairs in a cinema: 0, 1, 2 |
| `for_each = {...}` | "Make one for each name." | Employees with name badges |
| `dynamic` | "Repeat a small block **inside** a resource." | Pages in one book |
| `for` | "Make a new list or map." It creates **nothing** | A sorted shopping list |

People mix up `for` and `for_each`. **`for` changes data. `for_each` creates resources.**

## 5.1 count

*Time: about 10 min*

```hcl
# fragment
resource "local_file" "server" {
  count    = 3
  filename = "server-${count.index}.txt"
  content  = "I am number ${count.index}\n"
}
```

- `count.index` is 0, 1, 2.
- The addresses are `local_file.server[0]`, `[1]` and `[2]`.
- All names: `local_file.server[*].filename`.

**The best use of `count` is a switch:**

```hcl
# fragment
resource "local_file" "monitoring" {
  count    = var.monitoring ? 1 : 0
  filename = "monitoring.txt"
  content  = "on\n"
}

output "monitoring_file" {
  value = one(local_file.monitoring[*].filename)
}
```

`one()` makes a single value from a list with zero or one entry. If the list is empty, the result is `null`.

## 5.2 for_each

*Time: about 10 min*

```hcl
# fragment
resource "local_file" "server" {
  for_each = {
    web = 2
    db  = 8
  }
  filename = "${each.key}.txt"
  content  = "${each.value} CPUs\n"
}
```

- `for_each` takes a **map** or a **set of strings**. For a list, write `toset(["a", "b"])`.
- `each.key` is the name, and `each.value` the content. In a set both are the same.
- The addresses are `local_file.server["web"]` and `local_file.server["db"]`.

**Two hard rules**

1. The **keys** must be known during the plan. An ID that the cloud creates later cannot be a key. Use your own names.
2. The keys must not be sensitive.

## Lab 5A: Why count deletes the wrong server

> **Time:** about 30 min
>
> **What we do:** You create three servers from a list with `count`, remove the **first** one, and look at the plan. Then you do the same with `for_each`.
>
> **Why:** This mistake has deleted real production servers. Interviewers love the question.
>
> **How:** Files play the role of servers.
>
> **You are done when:** You can explain the first plan to another person.

```bash
mkdir -p ~/tf-course/lab-5a && cd ~/tf-course/lab-5a
```

```hcl
# main.tf
terraform {
  required_providers {
    local = {
      source  = "hashicorp/local"
      version = "~> 2.5"
    }
  }
}

variable "names" {
  type    = list(string)
  default = ["alice", "bob", "carol"]
}

resource "local_file" "by_count" {
  count    = length(var.names)
  filename = "${path.module}/count/${var.names[count.index]}.txt"
  content  = "server of ${var.names[count.index]}\n"
}

resource "local_file" "by_name" {
  for_each = toset(var.names)
  filename = "${path.module}/each/${each.key}.txt"
  content  = "server of ${each.key}\n"
}
```

```bash
terraform init
terraform apply
terraform state list
terraform plan -var='names=["bob","carol"]'
```

```text
local_file.by_count[0]
local_file.by_count[1]
local_file.by_count[2]
local_file.by_name["alice"]
  # local_file.by_count[0] must be replaced
  # local_file.by_count[1] must be replaced
  # local_file.by_count[2] will be destroyed
  # local_file.by_name["alice"] will be destroyed
Plan: 2 to add, 0 to change, 4 to destroy.
```

**What happened?** You removed only Alice.

| Place | Before | After | `count` does |
|---|---|---|---|
| `[0]` | alice | **bob** | Replace |
| `[1]` | bob | **carol** | Replace |
| `[2]` | carol | nothing | Destroy |

With `count`, a server is known by its **number**. If the first one goes, all others move up. Bob and Carol lose their servers although nobody touched them. With `for_each`, a server is known by its **name**, and only Alice's is deleted.

![Removing the first entry: count moves everything, for_each deletes one](images/count.gif)

1. Three servers, by number and by name.
2. Alice leaves the list.
3. `count`: Bob moves to place 0, and Carol to place 1. Both are replaced.
4. `for_each`: only the server with the name alice is deleted.

```bash
terraform destroy
```

**The rule**

```mermaid
flowchart TD
  A["How many do I need?"] --> B{"Zero or one?"}
  B -->|Yes| C["count = condition ? 1 : 0"]
  B -->|No| D{"Has each one a name<br/>or its own settings?"}
  D -->|Yes| E["for_each with a map"]
  D -->|"No, all are equal"| F["count = number"]
```

**How to read it**

1. For a switch, use `count`.
2. For things with names, use `for_each`. This is the usual case.
3. Only for completely equal things, a number is fine.

## 5.3 Dynamic blocks

*Time: about 10 min*

Some resources have repeated **nested blocks**, such as firewall rules. `for_each` in the resource would make many firewalls. You want one firewall with many rules:

```hcl
# fragment
resource "docker_container" "web" {
  name  = "web"
  image = "nginx:alpine"

  dynamic "ports" {
    for_each = var.ports
    content {
      internal = ports.value.internal
      external = ports.value.external
    }
  }
}
```

- `dynamic "ports"`: makes several blocks `ports { ... }`.
- `for_each`: what to repeat. Here a **list is allowed** as well.
- `content { ... }`: what stands in each block.
- `ports.value`: the current entry. The name is the name of the block, not `each`. With `iterator = p` you choose another name.

**An optional block:** `for_each = var.tls ? [1] : []`. An empty list means that the block does not appear.

Do not use `dynamic` for two fixed blocks. Written out, they are easier to read.

## 5.4 Functions

*Time: about 20 min*

Terraform has more than 100 functions. You cannot write your own in HCL. You need these most:

| Group | Function | Example and result |
|---|---|---|
| **Text** | `format` | `format("web-%02d", 3)` → `"web-03"` |
| | `join`, `split` | `join("-", ["a","b"])` → `"a-b"` |
| | `replace`, `lower`, `upper`, `trimspace` | `replace("a b", " ", "-")` → `"a-b"` |
| | `startswith`, `endswith`, `strcontains` | `startswith("prod-db", "prod")` → `true` |
| | `regex`, `regexall` | Search by pattern |
| **Collections** | `length`, `contains`, `keys`, `values` | `keys({b=1,a=2})` → `["a","b"]` |
| | `merge` | `merge({a=1},{a=2,b=3})` → `{a=2,b=3}`: the last wins |
| | `lookup` | `lookup({a=1}, "x", 0)` → `0` |
| | `concat`, `flatten`, `distinct`, `compact` | `flatten([["a"],["b","c"]])` → `["a","b","c"]` |
| | `toset`, `tolist`, `tomap` | Conversion |
| | `zipmap`, `setproduct`, `chunklist`, `slice` | Combine and cut |
| | `element` | `element(["a","b"], 3)` → `"b"`: starts again at the beginning |
| | `one`, `sum`, `max`, `min` | `max(3, 9, 5)` → `9` |
| | `alltrue`, `anytrue` | For checks |
| **Decide** | `coalesce`, `try`, `can` | `try(var.x.y, "none")` → no error if `y` is missing |
| **Files** | `file`, `templatefile`, `fileexists`, `fileset` | `fileset(".", "*.json")` → all JSON files |
| **Formats** | `jsonencode`, `jsondecode`, `yamlencode`, `yamldecode`, `csvdecode`, `base64encode` | |
| **Network** | `cidrsubnet`, `cidrsubnets`, `cidrhost`, `cidrnetmask` | See Lab 5B |
| **Checksums** | `sha256`, `filesha256`, `md5` | Find out if a file changed |
| **Time** | `timestamp`, `plantimestamp`, `timeadd`, `formatdate` | |

> **Trap.** `timestamp()` gives a new value at every run. In a resource argument, the plan is **never** empty again. For a fixed time, use the resource `time_static` of the provider `time`.

`try(a, b)` hides **every** error in `a`, also your typing mistakes. Use it only for data that can really be missing.

## Lab 5B: Calculate a network

> **Time:** about 30 min
>
> **What we do:** You divide a large network into subnets with functions, and draw the plan into a file.
>
> **Why:** Wrong address ranges are difficult to repair later. Every network module uses these functions.
>
> **How:** In the console first, then in code.
>
> **You are done when:** You change one number, and all subnets are new and still without overlap.

`cidrsubnet(network, bits, number)`: *take the network, make it smaller by this many bits, and give me number N.*

```bash
mkdir -p ~/tf-course/lab-5b && cd ~/tf-course/lab-5b
echo 'cidrsubnet("10.0.0.0/16", 8, 0)' | terraform console
echo 'cidrsubnet("10.0.0.0/16", 8, 5)' | terraform console
echo 'cidrhost("10.0.5.0/24", 10)' | terraform console
echo 'cidrsubnets("10.0.0.0/16", 8, 8, 4)' | terraform console
```

```text
"10.0.0.0/24"
"10.0.5.0/24"
"10.0.5.10"
  "10.0.16.0/20",
```

- `/16` plus 8 bits is `/24`. Number 0 is the first of 256 subnets, and number 5 is the sixth.
- `cidrhost`: the address number 10 in this network.
- `cidrsubnets`: several networks of different sizes in one call, without overlap.

```hcl
# main.tf
terraform {
  required_providers {
    local = {
      source  = "hashicorp/local"
      version = "~> 2.5"
    }
  }
}

variable "network" {
  type    = string
  default = "10.0.0.0/16"
}

variable "environments" {
  description = "Each environment gets one subnet per tier"
  type        = map(list(string))
  default = {
    dev  = ["web", "app"]
    prod = ["web", "app", "db"]
  }
}

locals {
  # Step 1: a nested list becomes one flat list
  pairs = flatten([
    for env, tiers in var.environments : [
      for tier in tiers : { env = env, tier = tier }
    ]
  ])

  # Step 2: the flat list becomes a map with unique keys and a network
  subnets = {
    for i, p in local.pairs : "${p.env}-${p.tier}" => {
      cidr   = cidrsubnet(var.network, 8, i)
      public = p.tier == "web"
    }
  }
}

resource "local_file" "subnet" {
  for_each = local.subnets
  filename = "${path.module}/subnets/${each.key}.txt"
  content  = "${each.value.cidr} ${each.value.public ? "public" : "private"}\n"
}

output "subnets" {
  value = { for name, s in local.subnets : name => s.cidr }
}
```

**The important lines**

- `flatten([for ... : [for ... : {...}]])`: the famous pattern for **nested data**. The inner loop makes a list for each environment, and `flatten` puts them together.
- `"${p.env}-${p.tier}" => {...}`: a unique key for each entry. Now `for_each` can use it.
- `cidrsubnet(var.network, 8, i)`: network number `i`.

```bash
terraform init
terraform apply
cat subnets/prod-db.txt
terraform destroy
```

```text
  "dev-app" = "10.0.1.0/24"
  "dev-web" = "10.0.0.0/24"
  "prod-app" = "10.0.3.0/24"
  "prod-db" = "10.0.4.0/24"
  "prod-web" = "10.0.2.0/24"
10.0.4.0/24 private
```

> **Think ahead.** The number `i` comes from the position. If you add the tier `db` to `dev`, all networks behind it move, and would be replaced. In real projects, write the number into the data: `{ web = 0, app = 1, db = 2 }`. The problem of Lab 5A is back, only hidden.

## Lab 5C: Configuration from a YAML file

> **Time:** about 25 min
>
> **What we do:** People who do not know Terraform describe containers in YAML, and Terraform builds them.
>
> **Why:** In many teams, the developers change only a YAML file, and the platform team owns the code.
>
> **How:** With `yamldecode`, `for_each`, `dynamic` and Docker.
>
> **You are done when:** Two containers run, and only one has an open port.

```bash
mkdir -p ~/tf-course/lab-5c && cd ~/tf-course/lab-5c
cat > services.yaml <<'EOF'
frontend:
  image: nginx:alpine
  ports: [8081]
  env: { COLOUR: blue }
worker:
  image: nginx:alpine
EOF
```

```hcl
# main.tf
terraform {
  required_providers {
    docker = {
      source  = "kreuzwerker/docker"
      version = "~> 4.0"
    }
  }
}

locals {
  raw = yamldecode(file("${path.module}/services.yaml"))
  services = {
    for name, s in local.raw : name => {
      image = s.image
      ports = try(s.ports, [])
      env   = [for k, v in try(s.env, {}) : "${k}=${v}"]
    }
  }
}

resource "docker_image" "this" {
  for_each     = toset([for s in local.services : s.image])
  name         = each.key
  keep_locally = true
}

resource "docker_container" "this" {
  for_each = local.services
  name     = "tf-course-${each.key}"
  image    = docker_image.this[each.value.image].image_id
  env      = each.value.env

  dynamic "ports" {
    for_each = each.value.ports
    content {
      internal = 80
      external = ports.value
    }
  }
}
```

**The important lines**

- `yamldecode(file(...))`: reads the YAML file into a Terraform value.
- `try(s.ports, [])`: the worker has no ports. Then use an empty list.
- `toset([... s.image])`: both services use the same image. A set has no doubles, so it is loaded once.
- `docker_image.this[each.value.image]`: finds the right image by its key.
- `dynamic "ports"`: one block for each port, and none for the worker.

```bash
terraform init
terraform apply
docker ps --filter name=tf-course --format '{{.Names}} {{.Ports}}'
docker exec tf-course-frontend printenv COLOUR
terraform destroy
```

```text
Apply complete! Resources: 3 added, 0 changed, 0 destroyed.
tf-course-frontend
tf-course-worker
blue
```

## Common problems

*Time: about 5 min*

| You see | Reason | Fix |
|---|---|---|
| `The given "for_each" argument value is unsuitable` | A list was given | `toset(list)`, or a map |
| `Invalid for_each argument ... cannot be determined until apply` | A key comes from a resource that does not exist yet | Use fixed names as keys, and unknown values only as values |
| `Invalid count argument` | The same, for `count` | The same |
| `Because ... has "for_each" set, its attributes must be accessed on specific instances` | You wrote `x.name` instead of `x["key"].name` | Add the key |
| Everything will be replaced after you changed `count` to `for_each` | The addresses changed | `moved` blocks ([Module 9](09-import-refactoring-drift-recovery.md)) |

You cannot use `count` and `for_each` in the same block.

## Key points to remember

*Time: about 5 min*

- `for` makes data, `for_each` makes resources, `dynamic` makes nested blocks.
- `count` knows numbers. `for_each` knows names. Names are safer.
- `count = x ? 1 : 0` is the switch.
- Keys must be known at plan time.
- `flatten` with two `for` makes nested data flat.
- `cidrsubnet(net, bits, number)` calculates subnets.

## Skill check

*Time: about 10 min*

1. You have five users in a list and want one resource for each. `count` or `for_each`? Why?
2. What is the address of the first instance with `count`?
3. Why can the ID of a new server not be a key of `for_each`?
4. `cidrsubnet("10.0.0.0/16", 8, 3)`: result?
5. What does `merge({a=1}, {a=5})` give?
6. How do you create an optional nested block?
7. Why should `timestamp()` not be in a resource argument?
8. How do you read the output of a resource with `count = 0 or 1`?

<details>
<summary>Answers</summary>

1. `for_each = toset(...)`. If one user leaves, only this resource is deleted.
2. `type.name[0]`.
3. It is known only after apply, and Terraform must know the keys during the plan.
4. `10.0.3.0/24`.
5. `{a=5}`. The last map wins.
6. `dynamic "name" { for_each = condition ? [1] : [] ... }`.
7. It changes at every run, so there is always a difference.
8. `one(type.name[*].attribute)`.

</details>

## References

- [The count meta-argument](https://developer.hashicorp.com/terraform/language/meta-arguments/count)
- [The for_each meta-argument](https://developer.hashicorp.com/terraform/language/meta-arguments/for_each)
- [dynamic blocks](https://developer.hashicorp.com/terraform/language/expressions/dynamic-blocks)
- [Built-in functions](https://developer.hashicorp.com/terraform/language/functions)
