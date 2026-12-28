# Module 2: The HCL language, types and expressions

**Level:** Beginner · **Cost:** Free, on your own computer

Previous: [Module 1: First steps and the Terraform workflow](01-first-steps-and-workflow.md) · [Course home](README.md) · Next: [Module 3: Variables, outputs and locals](03-variables-outputs-locals.md)

> **Before you start.** You need [Module 1](01-first-steps-and-workflow.md). Quick check: `terraform version`.

## Learning objectives

After this module you can:

- Name the parts of an HCL file: block, label, argument, expression
- Use every type: string, number, bool, list, set, map, object, tuple and null
- Write conditions, templates and `for` expressions
- Try every expression in `terraform console`

## Time plan

**Total time.** First round: **2 h 35 min** in 2 sessions · Second round: **10 min**

| Part | Time | Round | Session |
|---|---|---|---|
| Start from zero | 10 min | First | 1 |
| 2.1 The block types | 10 min | First | 1 |
| 2.2 The types | 20 min | First | 1 |
| Lab 2A: Play in the console | 30 min | First | 1 |
| 2.3 Strings and templates | 15 min | First | 1 |
| 2.4 Conditions | 5 min | First | 1 |
| 2.5 The for expression | 15 min | First | 2 |
| Lab 2B: A small report | 30 min | First | 2 |
| 2.6 Style rules | 10 min | Second | – |
| Common problems | 5 min | First | 2 |
| Key points to remember | 5 min | First | 2 |
| Skill check | 10 min | First | 2 |

The times are estimates for a first try. [How to use them](README.md#how-much-time-you-need).

## Start from zero

*Time: about 10 min*

### The problem

A plan for a house needs a language that both the architect and the builder understand. JSON is exact, but ugly for people. A programming language can do everything, but is hard to check.

### The idea

**HCL**, the HashiCorp Configuration Language, is in the middle. People can read it, and a program can check it. There are only two things in it:

- **Arguments** give a value to a name: `size = 3`
- **Blocks** are boxes with a type, labels and content

```hcl
# fragment
resource "local_file" "hello" {
  filename = "hello.txt"
  content  = "Hi"
}
```

| Part | Here | Name |
|---|---|---|
| `resource` | What kind of box | Block type |
| `"local_file"` | First label | Resource type |
| `"hello"` | Second label | Resource name |
| `{ ... }` | Content | Body |
| `filename = ...` | A setting | Argument |
| `"hello.txt"` | The value | Expression |

A block has **no** `=` before `{`. An argument **has** one. This is the most frequent beginner mistake.

## 2.1 The block types

*Time: about 10 min*

There are not many. You will know all of them at the end of the course:

| Block | Job | Module |
|---|---|---|
| `terraform` | Settings: versions, providers, backend | 1, 8 |
| `provider` | Settings of a provider, such as the region | 4 |
| `resource` | Create and manage something | 1 |
| `data` | Read something that exists | 4 |
| `variable`, `output`, `locals` | Input, result, helper values | 3 |
| `module` | Use a group of resources again | 10 |
| `check` | Test something after each plan | 16 |
| `import`, `moved`, `removed` | Bring in, rename, let go | 9 |
| `ephemeral` | A value that is never stored | 6 |
| `action` | A special operation of a provider | 6 |
| `list` | Search for existing resources, in `.tfquery.hcl` files | 9 |
| `run`, `mock_provider` | Tests, in `.tftest.hcl` files | 17 |

**Rules of writing**

- Comments: `#` for one line. `/* ... */` for several.
- Names: letters, digits, `_` and `-`. They do not begin with a digit. Use small letters and `_`.
- The order of blocks does not matter. Terraform finds the right order by itself.
- Indent with two spaces. `terraform fmt` does it for you.
- `.tf.json` files are the same language as JSON, for programs that generate code.

## 2.2 The types

*Time: about 20 min*

| Type | Example | Remember |
|---|---|---|
| **string** | `"web"` | Text in double quotes. There are no single quotes |
| **number** | `3`, `2.5` | Without quotes |
| **bool** | `true`, `false` | Without quotes |
| **list** | `["a", "b", "a"]` | Has an order, may repeat, all of one type |
| **set** | `toset(["a", "b"])` | No order, no doubles, no index |
| **map** | `{ dev = 1, prod = 3 }` | Names to values, all of one type |
| **object** | `{ name = "web", ports = [80] }` | Named fields, each with its own type |
| **tuple** | `["a", 1, true]` | A list where each place has its own type |
| **null** | `null` | *Not set.* The provider uses its default |
| **any** | | Only in type rules: "Terraform decides" |

string, number and bool are **primitive** types. list, set and map are **collections**. object and tuple are **structural** types.

**Read a value from a collection**

| You have | You write | You get |
|---|---|---|
| `zones = ["a", "b", "c"]` | `zones[0]` | `"a"`: the first has the number 0 |
| `sizes = { dev = 1, prod = 3 }` | `sizes["prod"]` or `sizes.prod` | `3` |
| `web = { name = "x", ports = [80] }` | `web.ports[0]` | `80` |

**Conversion.** Terraform converts when it is safe: `"3"` to `3`, and `true` to `"true"`. `"three"` to a number is an error. You can do it yourself with `tonumber()`, `tostring()`, `tolist()`, `toset()` and `tomap()`.

**list or set?** If the order has a meaning, use a list. If it is only a collection of names, use a set. Resources with `for_each` need a set or a map ([Module 5](05-loops-dynamic-blocks-functions.md)).

## Lab 2A: Play in the console

> **Time:** about 30 min
>
> **What we do:** You type expressions, and Terraform prints the result.
>
> **Why:** It is the fastest way to learn the language. Nothing is created.
>
> **How:** With `terraform console`. It is a calculator for HCL.
>
> **You are done when:** You can predict the result before you press Enter.

```bash
mkdir -p ~/tf-course/lab-2a && cd ~/tf-course/lab-2a
```

```hcl
# main.tf
locals {
  zones = ["a", "b", "c"]
  sizes = { dev = 1, prod = 3 }
  servers = {
    web = { cpus = 2, public = true }
    db  = { cpus = 8, public = false }
  }
}
```

`locals` gives names to values. You learn it in the next module.

```bash
terraform console
```

Type these lines one after the other. Leave with `exit`. The part after `=>` is the answer:

| Type this | Answer |
|---|---|
| `1 + 2 * 3` | `7` |
| `7 % 3` | `1`, the rest of the division |
| `"web" == "web"` | `true` |
| `5 > 3 && 2 > 3` | `false`: *and* |
| `5 > 3 \|\| 2 > 3` | `true`: *or* |
| `!true` | `false`: *not* |
| `local.zones[1]` | `"b"` |
| `local.sizes["prod"]` | `3` |
| `local.servers.db.cpus` | `8` |
| `length(local.zones)` | `3` |
| `upper("web")` | `"WEB"` |
| `"server-${local.zones[0]}"` | `"server-a"` |
| `local.sizes["prod"] > 2 ? "big" : "small"` | `"big"` |
| `type(local.servers)` | The type of the value. It works only in the console |

You can also send a line into the console from the shell:

```bash
echo 'local.servers.db.cpus' | terraform console
echo '[for z in local.zones : upper(z)]' | terraform console
echo '{ for name, s in local.servers : name => s.cpus if s.public }' | terraform console
```

```text
8
  "A",
  "B",
  "C",
  "web" = 2
```

**What each line does**

- `echo '...' | terraform console`: gives one expression to the console. Use single quotes, so that Bash does not touch `$` and `"`.
- The second line makes a new list with large letters.
- The third one makes a map with only the public servers.

## 2.3 Strings and templates

*Time: about 15 min*

**Insert a value:** `"server-${var.name}"`. This is *interpolation*. If the value stands alone, do not use it: write `var.name`, not `"${var.name}"`.

**Several lines** with a heredoc:

```hcl
# fragment
content = <<-EOT
  server {
    listen ${var.port};
  }
EOT
```

`<<-EOT` removes the common spaces at the start of the lines. `<<EOT` without the dash keeps them.

**Logic inside a text:**

```hcl
# fragment
content = <<-EOT
  %{for name, s in local.servers~}
  ${name} has ${s.cpus} CPUs
  %{endfor~}
  %{if var.debug}debug = on%{endif}
EOT
```

- `%{for ...}` and `%{if ...}` are **directives**. The sign `~` removes the empty line.
- To write a real `${`, use `$${`.

**Special characters:** `\n` new line, `\t` tab, `\"` quote, `\\` backslash.

For JSON, never write the text yourself. Use `jsonencode({ ... })`, and Terraform makes correct JSON.

## 2.4 Conditions

*Time: about 5 min*

```hcl
# fragment
size    = var.environment == "prod" ? 3 : 1
comment = var.comment != "" ? var.comment : null
```

Read it like this: *question* `?` *value for yes* `:` *value for no*. Both values must have the same type. `null` means: behave as if I had not written this argument.

The second line has a shorter form: `coalesce(var.comment, "default")` takes the first value that is not null and not empty.

## 2.5 The for expression

*Time: about 15 min*

It makes a new collection from an old one.

| You write | You get |
|---|---|
| `[for z in ["a","b"] : upper(z)]` | A **list**: `["A","B"]` |
| `[for i, z in ["a","b"] : "${i}-${z}"]` | With the number: `["0-a","1-b"]` |
| `{for z in ["a","b"] : z => upper(z)}` | A **map**: `{a="A", b="B"}` |
| `[for k, v in local.sizes : k if v > 2]` | With a filter: `["prod"]` |
| `{for s in var.users : s.team => s.name...}` | `...` **groups** several values under one key |

**Read it as a sentence:** "for each `z` in this list, give me `upper(z)`."

`[ ]` outside makes a list, and `{ }` with `=>` makes a map.

**Splat** is a short form for the most frequent case: `local.list[*].name` is the same as `[for x in local.list : x.name]`. It works for lists, not for maps.

## Lab 2B: A small report

> **Time:** about 30 min
>
> **What we do:** You describe servers as data, and generate a text file and a JSON file from them.
>
> **Why:** This is the most useful pattern in Terraform: **data in one place, and code that reads it**.
>
> **How:** With `locals`, `for`, a template and `jsonencode`.
>
> **You are done when:** You add a server to the data, and both files change by themselves.

```bash
mkdir -p ~/tf-course/lab-2b && cd ~/tf-course/lab-2b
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

locals {
  servers = {
    web1 = { role = "web", cpus = 2, public = true }
    web2 = { role = "web", cpus = 2, public = true }
    db1  = { role = "db", cpus = 8, public = false }
  }

  total_cpus   = sum([for s in local.servers : s.cpus])
  public_names = [for name, s in local.servers : name if s.public]
  by_role      = { for name, s in local.servers : s.role => name... }
}

resource "local_file" "report" {
  filename = "${path.module}/report.txt"
  content  = <<-EOT
    Servers: ${length(local.servers)}
    CPUs:    ${local.total_cpus}
    Public:  ${join(", ", local.public_names)}
    %{for name, s in local.servers~}
    - ${name} (${s.role}) ${s.cpus > 4 ? "large" : "small"}
    %{endfor~}
  EOT
}

resource "local_file" "json" {
  filename = "${path.module}/by-role.json"
  content  = jsonencode(local.by_role)
}
```

**The important lines**

- `servers = { web1 = {...} }`: a map of objects. The key is the name.
- `sum([for s in ... : s.cpus])`: takes all CPU numbers, and adds them.
- `if s.public`: only the entries where this is true.
- `s.role => name...`: groups the names by role. Without the three dots, two servers with the same role would be an error.
- `join(", ", list)`: makes one text from a list.

```bash
terraform init
terraform apply
cat report.txt
cat by-role.json
```

```text
Servers: 3
CPUs:    12
Public:  web1, web2
- db1 (db) large
- web1 (web) small
{"db":["db1"],"web":["web1","web2"]}
```

The order is by alphabet, because maps have no order of their own.

**Now you:** add `cache1 = { role = "cache", cpus = 6, public = false }`, and predict the plan before you run `terraform apply`. Then clean up:

```bash
terraform destroy
```

## 2.6 Style rules

*Time: about 10 min*

These come from the official style guide:

- `terraform fmt` before each commit.
- Names of resources: nouns, small letters, `_` between words. Do not repeat the type: `oci_core_vcn.main`, not `oci_core_vcn.main_vcn`.
- Usual files: `main.tf`, `variables.tf`, `outputs.tf`, `providers.tf`, `terraform.tf` or `versions.tf`, and `locals.tf`. In larger projects, name the files by topic, such as `network.tf`.
- In a block: first `count` or `for_each`, then the arguments, then nested blocks, then `lifecycle` and `depends_on`.
- Comment the *why*. The code already shows the *what*.
- Do not overuse clever expressions. If you cannot read it aloud, split it with `locals`.

## Common problems

*Time: about 5 min*

| You see | Reason | Fix |
|---|---|---|
| `Unsupported block type` | You wrote `tags { }` for an argument | `tags = { }`. Or the other way round for a block |
| `Invalid character` with `'` | Single quotes | Use double quotes |
| `Inconsistent conditional result types` | Both sides of `? :` have different types | Give the same type, or `null` |
| `Duplicate object key` | Two entries make the same key in `{for ...}` | Add `...` to group, or choose a unique key |
| `Invalid index` | The key or number does not exist | Use `lookup(map, key, default)`, or `try()` |
| `Unterminated heredoc` | The end word is not alone on its line | Put `EOT` alone on the line |

## Key points to remember

*Time: about 5 min*

- Blocks are boxes. Arguments have an equals sign.
- list: order. set: unique. map: names to values. object: fixed fields.
- `null` means *not set*.
- `[for ...]` makes a list, `{for ... => ...}` makes a map, `if` filters.
- Never write JSON by hand. Use `jsonencode`.
- `terraform console` answers every question about expressions.

## Skill check

*Time: about 10 min*

1. What is the difference between an argument and a block in the way you write it?
2. `["a","b"][2]`: what happens?
3. When do you need a set instead of a list?
4. What does `null` do for a resource argument?
5. Write an expression: all names in large letters from `["web","db"]`.
6. What is the result of `{for s in ["a","b"] : s => length(s)}`?
7. What is the difference between a map and an object?
8. How do you write a literal `${HOME}` in a template?

<details>
<summary>Answers</summary>

1. An argument is `name = value`. A block is `type "label" { }`, without an equals sign.
2. An error. The highest index is 1, because counting starts at 0.
3. When the order has no meaning and doubles are not allowed, for example for `for_each`.
4. It behaves as if the argument was not written. The provider uses its default.
5. `[for n in ["web","db"] : upper(n)]`
6. `{a = 1, b = 1}`
7. In a map, all values have one type and the keys are free. In an object, the field names are fixed, and each has its own type.
8. `$${HOME}`

</details>

## References

- [Terraform language overview](https://developer.hashicorp.com/terraform/language)
- [Types and values](https://developer.hashicorp.com/terraform/language/expressions/types)
- [for expressions](https://developer.hashicorp.com/terraform/language/expressions/for)
- [Strings and templates](https://developer.hashicorp.com/terraform/language/expressions/strings)
- [Style guide](https://developer.hashicorp.com/terraform/language/style)
