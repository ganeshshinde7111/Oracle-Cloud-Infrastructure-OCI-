# Foundation 1: Computers, Linux, Networks and YAML

**Level:** Absolute beginner · **Cost:** Free · **You need to know:** nothing

[Course home](README.md) · Next: [Foundation 2: Cloud and OCI from zero](00-2-foundations-cloud-and-oci.md)

This module teaches the ideas that every later module uses. If you already work with Linux and networks, answer the skill check at the end. If you score 80% or more, go on.

## Learning objectives

After this module you can:

- Explain server, operating system, process, CPU, memory and disk
- Use the Linux command line for simple work
- Explain IP address, CIDR, port, DNS, HTTP, TLS, firewall and load balancer
- Follow a web request from the browser to the server and back
- Read and write simple YAML and JSON
- Explain what an application is made of, and what stateless means

## Time plan

**Total time.** First round: **2 h 40 min** in 2 sessions

| Part | Time | Round | Session |
|---|---|---|---|
| F1.1 Computers and servers | 5 min | First | 1 |
| F1.2 The Linux command line | 15 min | First | 1 |
| Lab F1-A: Your first commands | 30 min | First | 1 |
| F1.3 Networks | 20 min | First | 1 |
| Lab F1-B: Be a server and a client | 25 min | First | 2 |
| F1.4 SSH and keys | 15 min | First | 2 |
| F1.5 JSON and YAML | 5 min | First | 2 |
| Lab F1-C: Read data like a program | 20 min | First | 2 |
| F1.6 What is an application? | 10 min | First | 2 |
| Key points to remember | 5 min | First | 2 |
| Skill check | 10 min | First | 2 |

The times are estimates for a first try. [How to use them](README.md#how-much-time-you-need).

## F1.1 Computers and servers

*Time: about 5 min*

### Hardware

| Part | What it does | Everyday comparison |
|---|---|---|
| **CPU** | Does the calculations. It has several *cores*, and each core works on one thing at a time | Cooks in a kitchen |
| **Memory (RAM)** | Holds the data in use now. Fast, but empty after a restart | The worktop |
| **Disk (storage)** | Keeps data permanently. Slower than memory | The store room |
| **Network card** | Sends and receives data | The door for deliveries |

If the CPU is too small, the work gets slow. If memory runs out, programs are stopped. Remember this difference: you will meet it again as *requests and limits* in Kubernetes.

### Server and client

A **server** is a computer that gives a service to others. A **client** asks for the service. When you open a web page, your browser is the client. A server is a normal computer in principle, but it runs all day, usually has no screen, and stands in a **data centre** with power, cooling and fast networks.

### Operating system, kernel, process

The **operating system (OS)** connects programs and hardware. Windows, macOS and Linux are operating systems. Almost all cloud servers use **Linux**.

- The **kernel** is the heart of the OS. It decides which program may use the CPU, memory, disk and network.
- **User space** is everything else: tools, libraries and your programs.
- A **process** is a program that is running. Each one has a number, the **process ID (PID)**.
- A **library** is code that many programs share. If the library has the wrong version, the program can fail. This problem is one reason why containers were invented.

```mermaid
flowchart TB
  A["Your program, for example a web server"] --> B["Libraries"]
  B --> C["Kernel"]
  C --> D["Hardware: CPU, memory, disk, network"]
```

## F1.2 The Linux command line

*Time: about 15 min*

You will type commands in this course. The program that reads them is the **shell**. The most common one is **Bash**.

### Prepare your computer

All commands in this course are written for Bash. Do this once:

| Your computer | What to do |
|---|---|
| **Windows** | Open *PowerShell* as administrator and run `wsl --install`. Restart the computer, open the program *Ubuntu* and choose a user name and a password. Type all commands of this course there, and **not** in PowerShell |
| **macOS** | Open *Terminal* and type `bash` first, in every new window. The Mac normally uses a different shell (`zsh`), and some commands of this course do not work there. Tools are easy to install with [Homebrew](https://brew.sh), for example `brew install jq` |
| **Linux** | Open *Terminal* |
| **No installation possible** | Use *Cloud Shell* in the OCI Console after you have an account |

**Test it:** type `echo $BASH_VERSION`. If you see a number, you are in Bash. If the line is empty, you are not: type `bash`.

> **While you type a password, you see nothing**, not even stars. This is normal. Type it and press Enter.

### How a command is built

```text
ls       -l         /home
command  option     argument
```

An option changes how the command works. Short options have one dash (`-l`), long ones have two (`--help`). When you are lost, run `command --help`.

### The commands you need

| Command | Meaning |
|---|---|
| `pwd` | Show where I am |
| `ls -la` | List files here, including hidden ones |
| `cd folder`, `cd ..`, `cd ~` | Go into a folder, one level up, to my home folder |
| `mkdir -p a/b` | Make folders |
| `cat file`, `less file` | Show a file. In `less`, press `q` to leave |
| `cp a b`, `mv a b`, `rm a` | Copy, move or rename, delete. **There is no recycle bin** |
| `nano file` | A simple editor. Ctrl+O saves, Ctrl+X leaves |
| `grep word file` | Show the lines that contain a word |
| `ps aux`, `top` | Show running processes |
| `kill PID` | Ask a process to stop |
| `sudo command` | Run as administrator |
| `curl URL` | Send a web request |
| Ctrl+C | Stop the running command |

### Four ideas that make commands powerful

**1. Pipe.** `|` sends the output of one command to the next: `ps aux | grep python`.

**2. Redirect.** `>` writes output to a file, and `>>` adds to the end of it.

**3. Variable.** A name for a value. Programs can read *environment variables* as settings:

```bash
export CITY=Pune
echo "I live in $CITY"
```

**What each line does**

- `export CITY=Pune`: creates a variable called `CITY`. `export` makes it visible to programs that you start from this terminal.
- `echo "I live in $CITY"`: prints text. The shell puts the value in place of `$CITY` before `echo` starts.

**4. Command substitution.** `$(...)` runs a command and uses its output: `echo "Today is $(date)"`.

**Here-document.** This course often creates files like this. Everything between the two markers goes into the file:

```bash
cat > hello.txt <<'EOT'
first line
second line
EOT
cat hello.txt
```

**What each line does**

- `cat > hello.txt <<'EOT'`: takes all lines up to the word `EOT` and writes them to `hello.txt`. An existing file is replaced.
- `cat hello.txt`: shows the file, so that you can check it.

### Users and permissions

Linux has one all-powerful user, **root**, and normal users. Every file has an owner and rights: read (`r`), write (`w`) and execute (`x`).

```text
-rwxr-xr--   owner: read, write, execute | group: read, execute | others: read
```

**Rule for your whole career:** never run a program as root if it does not need it. If an attacker takes over a root process, the attacker owns the machine.

### Lab F1-A: Your first commands

> **Time:** about 30 min
>
> **What we do:** You create a folder and a small file, search in it, and start and stop a program.
>
> **Why:** Every later lab happens in a terminal. These ten commands are most of what you need.
>
> **How:** You type one line, press Enter, read the answer, and only then type the next line.
>
> **You are done when:** `fruit.txt` holds two lines, and the `sleep` process no longer appears in the list.

```bash
mkdir -p ~/practice && cd ~/practice
echo "apple" > fruit.txt
echo "mango" >> fruit.txt
cat fruit.txt
grep mango fruit.txt
ls -la
sleep 300 &            # start a process in the background
ps aux | grep sleep    # find its PID (second column)
kill %1                # stop it
```

**What each line does**

- `mkdir -p ~/practice && cd ~/practice`: makes a folder and goes into it. `-p` means "no error if it already exists". `&&` runs the second command only if the first one worked.
- `echo "apple" > fruit.txt`: writes one line to a new file.
- `echo "mango" >> fruit.txt`: adds a second line at the end. Two arrows add, one arrow replaces.
- `cat fruit.txt`: shows the content.
- `grep mango fruit.txt`: shows only the lines that contain `mango`. Later you search long logs in the same way.
- `ls -la`: lists the files with details (`-l`) and also hidden ones (`-a`).
- `sleep 300 &`: a program that does nothing for 300 seconds. The `&` puts it in the background, so you get your prompt back.
- `ps aux | grep sleep`: lists all processes and keeps only the lines with `sleep`.
- `kill %1`: asks background job number 1 to stop. With a process number it is `kill <PID>`.

**Check yourself:** what would happen if you used `>` instead of `>>` in the third line?

## F1.3 Networks

*Time: about 20 min*

### IP address

Every device in a network needs an address, like a house needs a postal address. An **IPv4 address** has four numbers from 0 to 255, such as `10.0.1.25`.

| Kind | Example | Reachable from |
|---|---|---|
| **Private** | `10.x.x.x`, `172.16.x.x` to `172.31.x.x`, `192.168.x.x` | Only inside its own network |
| **Public** | `203.0.113.10` | The internet |
| **Loopback** | `127.0.0.1`, also called `localhost` | Only the same computer |

### CIDR: writing a range of addresses

A network is a *range* of addresses. **CIDR** notation writes it as a start address and a number: `10.0.1.0/24`. The number says how many of the 32 bits are fixed. **A bigger number means a smaller network.**

| CIDR | Addresses | Example range |
|---|---|---|
| `/32` | 1 | One single address |
| `/29` | 8 | `10.0.0.0` to `10.0.0.7` |
| `/24` | 256 | `10.0.1.0` to `10.0.1.255` |
| `/16` | 65,536 | `10.0.0.0` to `10.0.255.255` |
| `0.0.0.0/0` | All | "Everywhere". Used to mean the internet |

*Formula:* number of addresses = 2 to the power of (32 − number). For `/24`: 2⁸ = 256.

A **subnet** is a smaller part of a network. For example, the network `10.0.0.0/16` can contain the subnets `10.0.1.0/24` and `10.0.2.0/24`. Subnets must not overlap.

**Picture: one network cut into subnets**

```mermaid
flowchart TB
  N["Network 10.0.0.0/16<br/>65,536 addresses"] --> A["Subnet 10.0.1.0/24<br/>256 addresses<br/>web servers"]
  N --> B["Subnet 10.0.2.0/24<br/>256 addresses<br/>databases"]
  N --> C["Still free<br/>for later"]
  A --> A1["10.0.1.10"] & A2["10.0.1.11"]
  B --> B1["10.0.2.20"]
```

**How to read it**

1. The box at the top is the complete range. Think of a large piece of land.
2. Each subnet is a plot cut out of it. The plots never overlap.
3. The last row shows single machines. Their address always begins with the numbers of their subnet.
4. Free space stays for the future. You cannot easily move the plots later, so plan before you build.

### Port and protocol

One server can offer several services. The **port** tells which one is meant. If the IP address is the building, the port is the door number. A complete address is `10.0.1.25:443`.

| Port | Service |
|---|---|
| 22 | SSH, remote login |
| 53 | DNS |
| 80 / 443 | HTTP / HTTPS, the web |
| 3306 | MySQL database |
| 6443 | Kubernetes API |

A **protocol** is an agreed way of talking.

- **TCP** makes a connection and checks that all data arrives. The web, SSH and databases use it.
- **UDP** sends without checking. It is faster, and is used for DNS, video calls and games.

**Picture: address and port work together**

```mermaid
flowchart LR
  C["Client"] -->|"10.0.1.10 : 443"| W
  C -->|"10.0.1.10 : 22"| S
  C -->|"10.0.1.10 : 9999"| X
  subgraph H["Server 10.0.1.10"]
    W["Port 443<br/>web server"]
    S["Port 22<br/>SSH"]
    X["Port 9999<br/>nobody listens"]
  end
```

**How to read it**

1. All three arrows go to the same address, so they reach the same building.
2. The port chooses the door. Behind port 443 is the web server, behind 22 is SSH.
3. Nobody stands behind port 9999. The server answers "connection refused".
4. If a firewall stops the arrow before the building, there is no answer at all. That is a timeout.

### DNS: names instead of numbers

People remember names, and computers need addresses. **DNS** is the phone book that turns `example.com` into an IP address. Kubernetes has its own DNS inside, so that applications can find each other by name.

### HTTP and HTTPS

**HTTP** is the language of the web. The client sends a *request* with a method and a path. The server sends a *response* with a status code.

| Method | Use |
|---|---|
| `GET` | Read |
| `POST` | Create or send |
| `PUT`, `PATCH` | Change |
| `DELETE` | Delete |

| Status | Meaning |
|---|---|
| 200 | OK |
| 301, 302 | Go to another address |
| 401 / 403 | I do not know who you are / I know you, but you may not |
| 404 | Not found |
| 500 | The application failed |
| 502, 503 | The server behind the load balancer is not available |

**HTTPS** is HTTP inside an encrypted **TLS** connection. A **certificate** proves that the server is really `example.com`. A *certificate authority (CA)* that your computer trusts has signed it. A *self-signed* certificate has no such signature, so browsers show a warning.

An **API** is an interface for programs instead of people. Most APIs use HTTP. Kubernetes and OCI are both controlled through an API: each command that you type becomes an HTTP request.

### Firewall, router, NAT, load balancer

| Part | Job | Comparison |
|---|---|---|
| **Firewall** | Allows or blocks traffic by address and port | Security guard with a list |
| **Router, route table** | Decides where a packet goes next | Road signs |
| **Gateway** | The exit from one network to another | The gate of the compound |
| **NAT** | Lets private addresses reach the internet through one public address. Nobody can start a connection from outside | A shared reception desk |
| **Proxy** | Receives a request and passes it on in its own name | An assistant |
| **Load balancer** | Spreads requests over several servers, and avoids broken ones | The person who sends each customer to a free counter |

**Ingress** means traffic coming in. **Egress** means traffic going out. For a firewall rule you need the direction, the other side's address, the protocol and the port.

**Animation: opening a website**

Watch the way of one request first. The section below explains each step.

![Animation: Opening a website](images/website.gif)

<details>
<summary>The steps as text</summary>

1. The browser knows only a name. It asks DNS: where is shop.example.com?
2. DNS answers with a number: 203.0.113.10.
3. The browser knocks at port 443. The firewall checks its rules.
4. The rule permits port 443, so the connection reaches the server.
5. The server shows its certificate. The browser checks it. From now on all is encrypted.
6. The browser sends the request: GET /
7. The server answers 200 OK and sends the page.

</details>

### What happens when you open a website

```mermaid
sequenceDiagram
  participant B as Browser
  participant D as DNS
  participant L as Load balancer
  participant S as Web server
  participant DB as Database
  B->>D: What is the address of shop.example.com?
  D-->>B: 203.0.113.10
  B->>L: HTTPS request to 203.0.113.10, port 443
  L->>S: Passes it to a healthy server
  S->>DB: Asks for the products
  DB-->>S: Data
  S-->>L: 200 OK with the page
  L-->>B: Page
```

When something fails, go along these steps one by one. This is also the method for finding faults in Kubernetes.

### Lab F1-B: Be a server and a client

> **Time:** about 25 min
>
> **What we do:** One terminal becomes a web server, and the other becomes the browser.
>
> **Why:** Client and server is the pattern behind everything in Kubernetes. You also meet the two most common network errors in a safe place.
>
> **How:** Python has a small web server inside. `curl` is a browser without pictures.
>
> **You are done when:** You have seen a 200, a 404 and a *connection refused*, and you can say why each one happened.

You need Python 3. Open **two** terminals.

```bash
# Terminal 1: start a small web server on port 8000
cd ~/practice && python3 -m http.server 8000
```

**What each line does**

- `cd ~/practice`: the server shows the files of the folder in which it is started.
- `python3 -m http.server 8000`: starts the web server that comes with Python. It listens on port 8000 and stays in this terminal.

```bash
# Terminal 2: be the client
curl -i http://localhost:8000/fruit.txt      # status 200 and the file
curl -i http://localhost:8000/nothing        # status 404
curl http://localhost:9999                   # connection refused: nobody listens on this port
```

**What each line does**

- `curl -i http://localhost:8000/fruit.txt`: asks for the file. `localhost` is your own computer. `-i` also shows the status line and the headers.
- `curl -i http://localhost:8000/nothing`: the server answers, but has no such file. So the network is fine and the *address* is wrong.
- `curl http://localhost:9999`: nobody listens on this port, so there is no HTTP answer at all.

Stop the server with Ctrl+C and send the first request again. You now know the two most common network errors:

- **Connection refused:** the computer answers, but no program listens on this port.
- **Timeout:** nothing answers at all. Usually a firewall or a route is wrong.

## F1.4 SSH and keys

*Time: about 15 min*

**SSH** opens a secure shell on another computer. Instead of a password, it uses a **key pair**:

- The **private key** stays secret on your computer. Never send it to anyone.
- The **public key** goes to the server. It is like a lock that only your private key opens.

```bash
mkdir -p ~/.ssh && chmod 700 ~/.ssh
ssh-keygen -t rsa -b 4096 -f ~/.ssh/practice_key -N ""   # creates practice_key and practice_key.pub
ls -l ~/.ssh/practice_key*
```

**What each line does**

- `mkdir -p ~/.ssh`, `chmod 700 ~/.ssh`: makes the folder for keys, and lets only you open it. SSH refuses keys that others can read.
- `ssh-keygen -t rsa -b 4096 -f ... -N ""`: makes a key pair. `-t` is the kind, `-b` the length, `-f` the file, and `-N ""` means no password on the key. That is fine for practice, but use a password for real keys.
- `ls -l ~/.ssh/practice_key*`: shows both files. The one with `.pub` is the public half.

The same idea, one secret part and one public part, is used for TLS certificates, API keys and image signatures.

**Picture: how a key pair proves who you are**

```mermaid
sequenceDiagram
  participant L as Your laptop (private key)
  participant S as Server (public key)
  L->>S: I want to sign in
  S-->>L: Here is a random text. Sign it
  L->>L: Signs with the private key
  L->>S: The signature
  S->>S: Checks it with the public key
  S-->>L: Correct, welcome
```

**How to read it**

1. The server only knows the public key, the "lock".
2. It sends a new random text each time, so an old answer cannot be used again.
3. Only the owner of the private key can make the right signature.
4. The private key itself never travels through the network. That is why this is safer than a password.

**Encryption and encoding are different.** *Encryption* needs a key to read the data. *Encoding*, such as base64, only changes the form, and everybody can reverse it:

```bash
echo -n "password" | base64            # cGFzc3dvcmQ=
echo "cGFzc3dvcmQ=" | base64 -d        # password
```

**What each line does**

- `echo -n "password" | base64`: changes the form of the text. `-n` leaves out the line end, which would change the result.
- `base64 -d`: changes it back (`d` for decode). No key was needed, so this is no protection.

## F1.5 JSON and YAML

*Time: about 5 min*

Programs need structured text for settings. You will write **YAML** every day in Kubernetes, and see **JSON** in OCI commands. Both can describe the same data.

Only three building blocks exist:

| Block | Meaning | YAML | JSON |
|---|---|---|---|
| **Value** | Text, number, true or false | `name: web` | `"name": "web"` |
| **Map** | Names with values | Indented lines | `{ }` |
| **List** | Several items in order | Lines with `-` | `[ ]` |

```text
name: web                       {
replicas: 3                       "name": "web",
labels:                           "replicas": 3,
  app: shop                       "labels": {"app": "shop"},
ports:                            "ports": [80, 443]
  - 80                          }
  - 443
```

**YAML rules that save hours**

1. Use **spaces, never tabs**. Two spaces for each level is normal.
2. The indentation *is* the structure. One wrong space changes the meaning.
3. Put a space after `:` and after `-`.
4. Put quotes around text that looks like something else: `"yes"`, `"1.10"`, `"8080"`.
5. `#` starts a comment. `---` starts a new document in the same file.
6. `{app: shop}` and `[80, 443]` are short forms on one line.

### Lab F1-C: Read data like a program

> **Time:** about 20 min
>
> **What we do:** You let a program check and read a small JSON file.
>
> **Why:** Kubernetes and OCI commands answer in JSON. You must be able to find one value in it.
>
> **How:** Python checks the text first. Then you go down step by step: first `labels`, then `app`.
>
> **You are done when:** The last command prints `web 443`.

```bash
cat > shop.json <<'EOT'
{"name": "shop", "replicas": 3, "ports": [80, 443], "labels": {"app": "web"}}
EOT
python3 -m json.tool shop.json                     # checks and formats it
python3 -c 'import json; d = json.load(open("shop.json")); print(d["labels"]["app"], d["ports"][1])'
```

**What each line does**

- `cat > shop.json <<'EOT'`: writes the JSON file.
- `python3 -m json.tool shop.json`: checks the file and prints it with line breaks. With a mistake in the file, it names the line.
- `python3 -c '...'`: runs a short program. It loads the file and prints two values: `labels` → `app`, and the second port. Lists start to count at 0.

Now write the same data as YAML on paper, and compare it with the example above.

## F1.6 What is an application?

*Time: about 10 min*

Most web applications have three parts, called **tiers**:

```mermaid
flowchart LR
  U["User"] --> F["Frontend<br/>what you see"]
  F --> B["Backend<br/>the logic, an API"]
  B --> D[("Database<br/>the data")]
```

| Term | Meaning |
|---|---|
| **Monolith** | One big program does everything. Simple to start, but each change means releasing everything |
| **Microservices** | Many small services talk through APIs. Teams can work alone, but there is more to operate |
| **Stateless** | The service keeps nothing between requests. You can start ten copies, or delete one, without loss |
| **Stateful** | The service keeps data, like a database. It needs care: disks, backups, order |
| **Dependency** | Something the program needs: a library, a runtime, another service |
| **Configuration** | Settings that differ between environments, such as a database address |
| **Environment** | A separate copy of the system: development, test, production |

**Stateless or stateful** is the most important question for each part. Kubernetes makes stateless services easy. Stateful ones need more knowledge ([Module 9](09-storage.md)).

### How software gets to users

1. A developer writes **source code** and saves versions in **Git**.
2. A **build** turns the code into something that can run.
3. **Tests** check it.
4. A **deployment** puts it on servers.

**Picture: from an idea to the user**

```mermaid
flowchart LR
  A["Code<br/>in Git"] --> B["Build"] --> C["Test"] --> D{"All tests<br/>good?"}
  D -->|yes| E["Deploy"] --> F["User"]
  D -->|no| G["Back to the<br/>developer"] --> A
  F -->|feedback| A
```

**How to read it**

1. Follow the upper line from left to right: this is the normal way.
2. The diamond is a decision. A failed test stops the change **before** users see it.
3. The arrow at the end goes back to the start. Software is a circle, not a line.

Doing these steps automatically is called **CI/CD** (continuous integration and continuous delivery). **DevOps** means that the people who build and the people who run software work as one team, with automation.

## Key points to remember

*Time: about 5 min*

- A process is a running program. The kernel gives it CPU, memory, disk and network.
- Too little CPU makes a program slow. Too little memory gets it stopped.
- An address and a port together identify a service. DNS turns names into addresses.
- In CIDR, a bigger number means fewer addresses.
- "Refused" means nobody listens. "Timeout" means that something blocks the way.
- Base64 is not encryption.
- In YAML, spaces are the structure.
- Stateless parts are easy to copy. Stateful parts hold data and need care.

## Skill check

*Time: about 10 min*

1. Which part of the OS decides who may use CPU and memory?
2. How many addresses does `10.0.0.0/28` contain?
3. Can a person on the internet reach `192.168.1.5` directly?
4. What is the difference between "connection refused" and a timeout?
5. Which HTTP status means that the server knows you, but you may not do this?
6. Which part of an SSH key pair may you give away?
7. What is wrong here: `ports:80`?
8. Is a shopping cart kept in the memory of one web server stateless?
9. What does `cat log.txt | grep error` do?
10. What does a load balancer do when one server is broken?

<details>
<summary>Answers</summary>

1. The kernel.
2. 2 to the power of 4, so 16.
3. No. It is a private address.
4. Refused: the computer answers, but no program listens. Timeout: no answer, often a firewall.
5. 403.
6. Only the public key.
7. The space after the colon is missing: `ports: 80`.
8. No. If that server stops, the cart is lost. It is state.
9. It shows only the lines of the file that contain "error".
10. It sends requests only to the healthy servers.

</details>

## References

- [Linux command line for beginners (Ubuntu)](https://ubuntu.com/tutorials/command-line-for-beginners)
- [How the web works (MDN)](https://developer.mozilla.org/en-US/docs/Learn_web_development/Getting_started/Web_standards/How_the_web_works)
- [YAML](https://yaml.org/)
- [Pro Git, free book](https://git-scm.com/book/en/v2)
