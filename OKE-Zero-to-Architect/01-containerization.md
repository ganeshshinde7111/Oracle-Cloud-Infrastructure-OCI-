# Module 1: Containerization

**Level:** Beginner · **Cost:** Free (runs on your laptop or in OCI Cloud Shell) · **MyLearn module covered:** 1

Previous: [Module 0: Set up your account](00-setup-accounts-and-cost.md) · [Course home](README.md) · Next: [Module 2: Container Registry (OCIR)](02-container-registry-ocir.md)

## Learning objectives

After this module you can:

- Explain what a container is and how it differs from a virtual machine
- Name the parts of Docker and what each one does
- Run, inspect, debug and remove containers
- Write a small, secure, multi-stage Dockerfile
- Build images for both x86 and Arm, which matters on OCI

## Time plan

**Total time.** First round: **2 h 55 min** in 2 sessions · Second round: **+20 min**

| Part | Time | Round | Session |
|---|---|---|---|
| Start from zero | 10 min | First | 1 |
| 1.1 Why containers exist | 10 min | First | 1 |
| 1.2 Docker components | 15 min | First | 1 |
| 1.3 Lab 1A: Docker basic commands | 30 min | First | 1 |
| 1.4 Working with images | 15 min | First | 1 |
| 1.5 Lab 1B: Build the course application | 40 min | First | 2 |
| 1.6 Lab 1C: Multi-stage builds | 30 min | First | 2 |
| 1.7 Lab 1D: Multi-architecture images | 20 min | Second |  |
| 1.8 Good image habits | 5 min | First | 2 |
| Clean up | 5 min | First | 2 |
| Key points to remember | 5 min | First | 2 |
| Skill check | 10 min | First | 2 |

The times are estimates for a first try. [How to use them](README.md#how-much-time-you-need).

## Start from zero

*Time: about 10 min*

**Before this module:** [Foundation 1](00-1-foundations-computers-linux-networks.md) (process, port, Linux commands) and [Foundation 2](00-2-foundations-cloud-and-oci.md) (virtual machine). [Foundation 3](00-3-foundations-platform-infrastructure.md) shows where containers fit in the whole platform.

### The problem

Asha writes a web shop in Python 3.13 on a laptop. It works. On the server there is Python 3.9, and one library is missing. The shop does not start. A colleague installs the library, and now *another* application on the same server fails, because it needed the old version.

Three problems are hidden here:

1. The application depends on things that are not in its code.
2. Two applications on one server disturb each other.
3. Each server is a little different, because people changed it by hand.

### The idea

Before shipping containers existed, workers loaded each sack and barrel separately. Then the world agreed on one steel box. The crane does not care what is inside. Software containers do the same: one standard box, and every server can run it.

| Word | Meaning | Kitchen comparison |
|---|---|---|
| **Dockerfile** | A text file with the steps to build the box | The recipe |
| **Image** | The finished, packed box. It never changes | A frozen meal made from the recipe |
| **Container** | A running copy of an image | The meal heated and on the table |
| **Registry** | A server that stores images | The freezer in the shop |
| **Docker** | The tool that builds, stores and runs them | The kitchen |

From **one** image you can start **many** containers, on many machines. All of them are the same.

```mermaid
flowchart LR
  D["Dockerfile<br/>(recipe)"] -->|docker build| I["Image<br/>(package)"]
  I -->|docker push| R["Registry<br/>(store)"]
  R -->|docker pull| I2["Same image<br/>on a server"]
  I2 -->|docker run| C1["Container 1"]
  I2 -->|docker run| C2["Container 2"]
```

### What Docker is, and is not

Docker is a product that made containers easy. It is not the only one: *Podman* does the same work, and Kubernetes uses *CRI-O* or *containerd* to run containers. All of them can use the same images, because the format is an open standard.

A container is **not** a small virtual machine. It has no own kernel. It is a normal process on the host that sees only its own part of the world. That is why it starts so fast.

### Install Docker

| Your computer | What to do |
|---|---|
| Windows or macOS | Install [Docker Desktop](https://docs.docker.com/get-started/get-docker/), and start it. Check its license terms if you use it at a company |
| Linux | Install [Docker Engine](https://docs.docker.com/engine/install/) |
| No installation possible | Use OCI Cloud Shell |

If Linux says *permission denied*, put `sudo` before the command.

### How to read a `docker run` command

```text
docker run -d --name web -p 8080:80 nginx:alpine
           |  |          |          |     |
           |  |          |          |     tag: the version
           |  |          |          image name
           |  |          port on MY computer : port in the CONTAINER
           |  a name, so that I can find it again
           detached: run in the background
```

`-p 8080:80` is often read the wrong way round. Left is outside, right is inside. The container has its own network, so without `-p` nobody can reach it from your computer.

**Animation: build, ship, run**

The whole of this module in one animation.

![Animation: Build, ship, run](images/container.gif)

<details>
<summary>The steps as text</summary>

1. You write the recipe: a Dockerfile, next to your code.
2. docker build: the recipe becomes an image. It contains the program and all it needs.
3. docker push: the image goes to the registry, a store for images.
4. Each machine pulls the same image.
5. docker run: the image starts as a container. It behaves the same everywhere.

</details>

## 1.1 Why containers exist

*Time: about 10 min*

An application needs more than its own code. It needs a runtime, libraries, configuration and OS packages. If any of these differ between a laptop and a server, the application can break. A **container image** packages the application with everything it needs in user space, so the same package runs everywhere.

| | Virtual machine | Container |
|---|---|---|
| Isolates | A whole operating system | A process |
| Kernel | Each VM has its own | Shared with the host |
| Typical size | Gigabytes | Megabytes |
| Startup | Tens of seconds to minutes | Usually under a few seconds |
| Isolation strength | Stronger (hypervisor boundary) | Weaker (kernel boundary) |

Containers do not replace VMs. On OKE, your containers run inside OCI compute instances, which are VMs or bare metal servers.

Linux provides the building blocks:

- **Namespaces** limit what a process can *see* (its own process list, network, mounts, hostname).
- **cgroups** limit what a process can *use* (CPU, memory). OKE worker images on recent Kubernetes versions use cgroups v2.
- **Union filesystems** (such as overlayfs) stack read-only image layers under one writable layer.

**Picture: virtual machine and container**

```mermaid
flowchart LR
  subgraph VM["Virtual machines"]
    direction TB
    VA["App A<br/>libraries<br/>own kernel"] --- VH["Hypervisor"]
    VB["App B<br/>libraries<br/>own kernel"] --- VH
    VH --- VS["Server"]
  end
  subgraph CO["Containers"]
    direction TB
    CA["App A<br/>libraries"] --- CR["Container runtime"]
    CB["App B<br/>libraries"] --- CR
    CR --- CK["One shared kernel"] --- CS["Server"]
  end
  VM ~~~ CO
```

**How to read it**

1. Look for the word *kernel*. On the left each application has its own, on the right there is only one.
2. A kernel needs memory and time to start. So the right side is lighter and quicker.
3. The shared kernel is also the weak point: a fault in it concerns all containers on this server.
4. On OKE you have both: containers inside virtual machines.

### How isolation really works

When you start a container, the kernel does not create anything called a "container". It starts a normal process and applies several kernel features to it.

| Namespace | What the process sees as its own |
|---|---|
| `pid` | Process list. The main process is PID 1 inside, and an ordinary number on the host |
| `net` | Interfaces, IP address, ports and routes |
| `mnt` | Mounted file systems |
| `uts` | Host name |
| `ipc` | Shared memory and message queues |
| `user` | User IDs. Root inside can be a normal user outside |

A Kubernetes **pod** is a direct use of this idea: its containers share one `net` namespace, so they reach each other on `localhost` and cannot use the same port.

**cgroups** give you the two limits you use every day in Kubernetes. A CPU limit is a *quota*: when the process has used its share of a time slice, it waits. A memory limit is a *wall*: when the process passes it, the kernel kills a process in the group. This is why too much CPU makes an application slow, and too much memory makes it restart.

**Security follows from this design.** All containers on a host use one kernel, so a kernel bug can affect all of them. For stronger separation, run different tenants on different nodes, or use OKE virtual nodes, which isolate each pod with a hypervisor.

## 1.2 Docker components

*Time: about 15 min*

```mermaid
flowchart LR
  CLI["docker CLI"] -->|REST API| D["dockerd (daemon)"]
  D --> C["containerd"]
  C --> R["runc (starts the process)"]
  D <-->|pull / push| REG["Registry: Docker Hub, OCIR"]
```

| Term | Meaning |
|---|---|
| Dockerfile | Text recipe for building an image |
| Image | Read-only, layered package. Identified by tag (`app:1.0`) or digest (`app@sha256:...`) |
| Container | A running (or stopped) instance of an image |
| Registry | A server that stores images |
| Repository | A named collection of versions of one image |
| Volume | Storage that outlives a container |

> **OKE does not run Docker.** Kubernetes worker nodes use CRI-O as the container runtime. Images you build with Docker still work because both follow the Open Container Initiative (OCI) image standard. In that sentence "OCI" means the *Open Container Initiative*, not Oracle Cloud Infrastructure. On a worker node you debug with `crictl`, not `docker`.

### What each layer does

| Layer | Responsibility |
|---|---|
| `docker` CLI | Sends your command to the daemon as a REST request |
| `dockerd` | API, image builds, networks, volumes |
| `containerd` | Pulls images, manages snapshots and the container life cycle |
| `runc` | Asks the kernel to create the namespaces and cgroups, starts the process, then exits |

The Open Container Initiative defines three standards, and every tool in this course relies on them:

| Standard | Defines | Result |
|---|---|---|
| Image specification | Layers, configuration and manifest | An image built by Docker runs on CRI-O |
| Runtime specification | How to start a container from an unpacked image | `runc` can be replaced |
| Distribution specification | The HTTP API of a registry | One `docker push` works for Docker Hub and OCIR |

Kubernetes adds its own interface, the **Container Runtime Interface (CRI)**, between kubelet and the runtime. CRI-O implements it directly, without the Docker daemon.

### Container life cycle

```mermaid
stateDiagram-v2
  [*] --> Created: docker create
  Created --> Running: docker start
  Running --> Paused: docker pause
  Paused --> Running: docker unpause
  Running --> Exited: process ends or docker stop
  Exited --> Running: docker start
  Exited --> [*]: docker rm
```

A container lives exactly as long as its main process, PID 1. `docker stop` sends `SIGTERM`, waits ten seconds by default, then sends `SIGKILL`. Kubernetes does the same with a default of 30 seconds. An application that ignores `SIGTERM` loses requests on every update.

**The exit code tells you what happened:**

| Code | Meaning |
|---|---|
| 0 | Finished normally |
| 1 to 125 | The application reported an error |
| 126, 127 | Command cannot be executed, or was not found |
| 137 | Killed with `SIGKILL` (128 + 9). Often out of memory |
| 143 | Stopped with `SIGTERM` (128 + 15) |

### Networks and storage

| Docker network | Behaviour |
|---|---|
| `bridge` (default) | Private network on the host. Publish ports with `-p` |
| User-defined bridge | The same, plus containers find each other **by name** |
| `host` | Uses the host's network directly |
| `none` | No network |

| Storage | Lives in | Use |
|---|---|---|
| Writable layer | The container | Temporary files only |
| Named volume | Managed by Docker | Data that must survive |
| Bind mount | A folder of your host | Source code during development |
| `tmpfs` | Memory | Sensitive temporary files |

Kubernetes has a matching idea for each one: pod network, Services with DNS names, `emptyDir`, persistent volumes and `hostPath`.

**Picture: ports, networks and volumes**

```mermaid
flowchart LR
  B["Browser<br/>localhost:8080"] -->|"-p 8080:80"| W
  subgraph H["Your computer"]
    subgraph N["Docker network: shop"]
      W["Container web<br/>port 80"] -->|"by name: cache"| C["Container cache<br/>port 6379"]
    end
    V[("Volume<br/>redis-data")]
  end
  C --> V
```

**How to read it**

1. The browser is outside. It reaches the container only through the published port.
2. Inside the network, containers find each other **by name**. No published port is needed for this.
3. So the cache is not reachable from outside. This is good security.
4. The volume stands outside the container. You can delete the container, and the data stays.

## 1.3 Lab 1A: Docker basic commands

> **Time:** about 30 min
>
> **What we do:** You start, inspect, stop and delete a container.
>
> **Why:** Kubernetes does the same steps for you. When something fails, you need to know them one by one.
>
> **How:** You use the ready image `nginx`, a web server.
>
> **You are done when:** You saw the HTML of the welcome page, and `docker ps -a` no longer shows `web`.

Use your laptop with Docker or Podman installed, or OCI Cloud Shell. Podman accepts the same commands: replace `docker` with `podman`.

```bash
docker version                 # client and server versions
docker run hello-world         # pull, create, start, print, exit
docker run -d --name web -p 8080:80 nginx:alpine
docker ps                      # running containers
sleep 2                        # give the web server a moment to start
curl -s localhost:8080 | head -5
docker logs web                # stdout and stderr of the process
docker exec -it web sh         # open a shell inside; type exit to leave
docker inspect web             # full JSON detail
docker stats --no-stream web   # CPU and memory usage
docker stop web
docker ps -a                   # stopped containers are still listed
docker rm web
```

**What each line does**

- `docker version`: shows if the client reaches the server (*daemon*). An error here means that Docker is not running.
- `docker run hello-world`: downloads a tiny image, starts it, prints a text and ends.
- `docker run -d --name web -p 8080:80 nginx:alpine`: `-d` runs it in the background, `--name` gives it a name, and `-p 8080:80` connects port 8080 of your computer to port 80 in the container.
- `docker ps`: the containers that run now.
- `sleep 2`: waits two seconds, because a program needs a moment to start.
- `curl -s localhost:8080 | head -5`: opens the page and shows the first five lines. This proves that the port connection works.
- `docker logs web`: what the program has printed. This is the first place to look when something fails.
- `docker exec -it web sh`: starts a second program, a shell, inside the running container. `-it` connects your keyboard.
- `docker inspect web`: all settings: addresses, mounts, start command.
- `docker stats --no-stream web`: one measurement of CPU and memory.
- `docker stop web`: asks the program to end, and forces it after 10 seconds.
- `docker ps -a`: also shows stopped containers. Their files still exist.
- `docker rm web`: deletes the container. The image stays.

**Check yourself:** after `docker stop web`, why does `docker ps` show nothing while `docker ps -a` still lists `web`?

### See that containers are temporary

```bash
docker run -d --name t1 nginx:alpine
docker exec t1 sh -c 'echo hello > /tmp/note.txt'
docker rm -f t1
docker run -d --name t1 nginx:alpine
docker exec t1 cat /tmp/note.txt || echo "gone: the writable layer was deleted"
docker rm -f t1
```

**What each line does**

- `docker run -d --name t1 nginx:alpine`: starts a container.
- `docker exec t1 sh -c 'echo hello > /tmp/note.txt'`: writes a file inside it.
- `docker rm -f t1`: stops and deletes the container in one step, and its files too.
- `docker run -d --name t1 nginx:alpine`: a new container with the same name, but with a fresh file system.
- `docker exec t1 cat /tmp/note.txt || echo "gone..."`: tries to read the file. `||` runs the second part only if the first one fails, and it does.

This is why Kubernetes has persistent volumes ([Module 9](09-storage.md)).

### Two containers, one network, one volume

This is the smallest multi-tier application. It shows name resolution and persistence, which Kubernetes also gives you.

```bash
docker network create shop
docker volume create redis-data
docker run -d --name cache --network shop -v redis-data:/data redis:7-alpine redis-server --appendonly yes
docker run --rm --network shop redis:7-alpine redis-cli -h cache set course oke
docker rm -f cache
docker run -d --name cache --network shop -v redis-data:/data redis:7-alpine redis-server --appendonly yes
sleep 2; docker run --rm --network shop redis:7-alpine redis-cli -h cache get course    # still "oke"
docker run --rm --memory 64m --cpus 0.5 redis:7-alpine cat /sys/fs/cgroup/memory.max    # the memory limit in bytes
docker rm -f cache; docker network rm shop; docker volume rm redis-data
```

**What each line does**

- `docker network create shop`: a private network. Containers in it find each other by name.
- `docker volume create redis-data`: a storage place that lives longer than any container.
- `docker run -d --name cache --network shop -v redis-data:/data ...`: starts the database *redis*. `-v` puts the volume at `/data`, and `--appendonly yes` makes redis write to disk.
- `docker run --rm ... redis-cli -h cache set course oke`: a second container is the client. It finds the server by the name `cache`. `--rm` deletes it at the end.
- `docker rm -f cache`, `docker run -d --name cache ...`: destroys the server and starts a new one with the *same* volume.
- `redis-cli -h cache get course`: the value is still there, because it was on the volume and not in the container.
- `--memory 64m --cpus 0.5 ... cat /sys/fs/cgroup/memory.max`: starts a container with limits, and reads the limit from inside. Kubernetes uses the same mechanism.
- `docker network rm shop`, `docker volume rm redis-data`: cleans up.

If the memory command says `No such file or directory`, your Linux machine uses the older cgroups v1. Read `/sys/fs/cgroup/memory/memory.limit_in_bytes` instead.

## 1.4 Working with images

*Time: about 15 min*

Each filesystem-changing instruction in a Dockerfile makes a layer. Layers are cached, so **put things that change rarely first**.

| Instruction | Purpose |
|---|---|
| `FROM` | Base image |
| `WORKDIR` | Sets the working directory |
| `COPY` | Copies files from the build context |
| `RUN` | Runs a command at build time |
| `ENV` / `ARG` | Runtime variable / build-time variable |
| `EXPOSE` | Documents a port (does not publish it) |
| `USER` | User the process runs as |
| `ENTRYPOINT` | The program to run |
| `CMD` | Default arguments, or the default command |

### What is inside an image

| Part | Content |
|---|---|
| **Layer** | A compressed archive of file changes. Read-only, shared between images |
| **Config** | Environment, command, user, architecture and the list of layers |
| **Manifest** | Points to one config and its layers, by digest |
| **Index** (manifest list) | Points to several manifests, one for each CPU architecture |

When a node pulls `app:1.0`, it first reads the index, chooses the manifest for its own architecture, and downloads only the layers it does not have yet. This explains three things you will see in practice: the second image from the same base pulls fast, one tag works on x86 and Arm, and a missing architecture gives an error although the tag exists.

**Copy-on-write.** All containers from one image share the read-only layers. When a process changes a file, the file is first copied up into the container's own writable layer. This is slow for heavy writing, which is another reason to put databases on volumes.

**Picture: an image is a stack of layers**

```mermaid
flowchart BT
  L1["Layer 1: small Linux<br/>from alpine"] --> L2["Layer 2: Python 3.13"] --> L3["Layer 3: app.py"] --> L4["Layer 4: user 10001"] --> W1["Writable layer<br/>container A"]
  L4 --> W2["Writable layer<br/>container B"]
```

**How to read it**

1. Read from the bottom to the top. Each instruction puts a layer on the stack.
2. The four lower layers are read-only. This is the image.
3. Each container gets its own thin layer on top. Only there can it write.
4. A and B share the same four layers, so ten containers do not need ten times the disk.
5. If you delete a container, only its top layer disappears.

### Tag and digest

| | Tag | Digest |
|---|---|---|
| Looks like | `app:1.0` | `app@sha256:9f2c...` |
| Chosen by | You | Calculated from the content |
| Can change | Yes. Someone can push other content to the same tag | Never |
| Use for | People, releases | Production deployments, signatures |

### ENTRYPOINT and CMD

| Dockerfile | `docker run image` runs | `docker run image x` runs |
|---|---|---|
| `CMD ["a","b"]` | `a b` | `x` |
| `ENTRYPOINT ["a"]` | `a` | `a x` |
| `ENTRYPOINT ["a"]` and `CMD ["b"]` | `a b` | `a x` |

In Kubernetes, `command` replaces `ENTRYPOINT` and `args` replaces `CMD`.

Use the **exec form** with brackets. The shell form (`CMD python app.py`) starts `/bin/sh` as PID 1. The shell does not pass `SIGTERM` to your application, so it is always killed hard.

### How the build cache decides

For each instruction, the builder looks for an existing layer with the same parent and the same input. For `COPY` the input is the content of the files. For `RUN` it is only the **text** of the command, so `RUN apt-get update` can reuse a very old result. Once one step misses the cache, every later step runs again. That is why the order matters, and why `apt-get update && apt-get install` belong in one instruction.

**Picture: why the order of lines matters**

```mermaid
flowchart TB
  subgraph G["Good order"]
    direction LR
    G1["FROM<br/>from cache"] --> G2["COPY requirements<br/>from cache"] --> G3["RUN pip install<br/>from cache"] --> G4["COPY code<br/>built again"]
  end
  subgraph S["Bad order"]
    direction LR
    S1["FROM<br/>from cache"] --> S2["COPY code<br/>built again"] --> S3["RUN pip install<br/>built again, slow"]
  end
  G ~~~ S
```

**How to read it**

1. In both cases you changed one line in your code.
2. Docker takes finished layers from the cache until the first change. **Everything after it** is built again.
3. Above, the slow installation is before the change, so it is not repeated.
4. Below, the code comes first, so each small change starts the installation again.

### A Dockerfile, line by line

This is the Dockerfile of the next lab. Read it before you build it.

| Line | In plain words |
|---|---|
| `FROM python:3.13-alpine` | Start with a small Linux that already has Python 3.13 |
| `WORKDIR /app` | Work in the folder `/app` inside the image |
| `COPY app.py .` | Copy my file from my computer into that folder |
| `RUN adduser -D -u 10001 appuser` | While building, create a normal user |
| `USER 10001` | From here on, do not work as root |
| `EXPOSE 8080` | A note for people: the application listens on 8080 |
| `ENTRYPOINT ["python", "-u", "app.py"]` | When a container starts, run this program |

**Build time and run time are different.** `RUN` happens once, when the image is built. `ENTRYPOINT` happens each time a container starts.

The application itself is a tiny web server. `/` answers with the name of the machine, so you can later see *which* copy answered. `/healthz` answers `ok`, so that Kubernetes can ask if it is healthy.

## 1.5 Lab 1B: Build the course application

> **Time:** about 40 min, and 5 min of it is waiting
>
> **What we do:** You write a small web program and pack it into your own image.
>
> **Why:** Real work starts with your own image, not with a ready one. Modules 2 and 8 use this image again.
>
> **How:** A `Dockerfile` is the recipe. `docker build` follows it line by line.
>
> **You are done when:** `curl localhost:8080` answers `Hello from ... version 1.0`, and `id` shows uid 10001.

Later modules reuse this small Python web application.

```bash
mkdir -p ~/oke-course/app && cd ~/oke-course/app

cat > app.py <<'PY'
import os, socket
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

VERSION = os.environ.get("APP_VERSION", "1.0")

class Handler(BaseHTTPRequestHandler):
    def do_GET(self):
        if self.path == "/healthz":
            body = b"ok\n"
        else:
            body = f"Hello from {socket.gethostname()} version {VERSION}\n".encode()
        self.send_response(200)
        self.send_header("Content-Type", "text/plain")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

ThreadingHTTPServer(("", 8080), Handler).serve_forever()
PY

cat > Dockerfile <<'DOCKER'
FROM python:3.13-alpine
WORKDIR /app
COPY app.py .
RUN adduser -D -u 10001 appuser
USER 10001
EXPOSE 8080
ENTRYPOINT ["python", "-u", "app.py"]
DOCKER

printf '.git\n*.log\n.env\n' > .dockerignore

docker build -t oke-demo:1.0 .
docker images oke-demo
docker history oke-demo:1.0
docker run -d --name demo -p 8080:8080 oke-demo:1.0
sleep 2                    # without this, curl can say "Connection reset by peer"
curl localhost:8080
curl localhost:8080/healthz
docker exec demo id        # uid=10001, not root
docker rm -f demo
```

**What each line does**

- `mkdir -p ~/oke-course/app && cd ~/oke-course/app`: the folder for the application. Module 2 needs it again.
- `cat > app.py <<'PY'`: the program. It reads `APP_VERSION` from the environment, answers `ok` at `/healthz` and a greeting everywhere else, and listens on port 8080.
- `FROM python:3.13-alpine`: start with a small image that already has Python.
- `WORKDIR /app`, `COPY app.py .`: go to `/app` in the image and copy the program there.
- `RUN adduser ...`, `USER 10001`: make a normal user and use it from here on, so that the program does not run as root.
- `EXPOSE 8080`, `ENTRYPOINT [...]`: `EXPOSE` is only information for people. `ENTRYPOINT` is the program that starts.
- `printf '...' > .dockerignore`: files that must never go into the image, such as Git data and passwords.
- `docker build -t oke-demo:1.0 .`: follows the recipe. `-t` gives name and version, and the dot means "the files are here".
- `docker images oke-demo`, `docker history oke-demo:1.0`: shows the size, and then the layers. Each line of the recipe is one entry.
- `docker run -d --name demo -p 8080:8080 oke-demo:1.0`: starts your own image.
- `curl localhost:8080`, `curl localhost:8080/healthz`: tests both answers. Kubernetes will ask the second address again and again.
- `docker exec demo id`: shows the user inside. It must not be root.
- `docker rm -f demo`: cleans up. The image stays for Module 2.

`USER 10001` uses a number on purpose. Kubernetes can only verify `runAsNonRoot` when the image user is numeric.

## 1.6 Lab 1C: Multi-stage builds

> **Time:** about 30 min, and 5 min of it is waiting
>
> **What we do:** You build a program in one image and move only the result to a second, tiny image.
>
> **Why:** Smaller images start faster and give an attacker less to use.
>
> **How:** Two `FROM` lines in one Dockerfile. `COPY --from=build` takes the finished file from the first part.
>
> **You are done when:** `docker images` shows that `go-demo` is much smaller than `golang`.

A multi-stage build compiles in one image and copies only the result into a small final image. Compilers and source code never reach production.

```bash
mkdir -p ~/oke-course/go && cd ~/oke-course/go
cat > main.go <<'GO'
package main

import (
	"fmt"
	"net/http"
)

func main() {
	http.HandleFunc("/", func(w http.ResponseWriter, r *http.Request) { fmt.Fprintln(w, "hello from go") })
	http.ListenAndServe(":8080", nil)
}
GO
cat > Dockerfile <<'DOCKER'
FROM golang:1.24-alpine AS build
WORKDIR /src
COPY main.go .
RUN CGO_ENABLED=0 go build -o /out/server main.go

FROM gcr.io/distroless/static-debian12:nonroot
COPY --from=build /out/server /server
ENTRYPOINT ["/server"]
DOCKER
docker build -t go-demo:1.0 .
docker pull golang:1.24-alpine       # the build used this image, but Docker may not list it until you pull it
docker images | grep -E 'go-demo|golang'
```

**What each line does**

- `cat > main.go <<'GO'`: a tiny web server in the language Go.
- `FROM golang:1.24-alpine AS build`: the first image has the compiler. It gets the name `build`.
- `RUN CGO_ENABLED=0 go build -o /out/server main.go`: makes one finished file that needs nothing else from the system.
- `FROM gcr.io/distroless/static-debian12:nonroot`: the second image starts fresh. It has no shell and no tools, and uses a normal user.
- `COPY --from=build /out/server /server`: takes only the finished file from the first image. Everything else is thrown away.
- `docker build -t go-demo:1.0 .`: builds both parts. Only the last one gets the name.
- `docker pull golang:1.24-alpine`: makes the big image visible, so that you can compare.
- `docker images | grep -E 'go-demo|golang'`: shows both sizes.

Compare the sizes. The final image also has no shell, so attackers have less to work with.

**Picture: a multi-stage build**

```mermaid
flowchart LR
  subgraph A["Stage 1: build"]
    A1["Go compiler"] --> A3["server<br/>one file"]
    A2["main.go"] --> A3
  end
  subgraph B["Stage 2: final image"]
    B1["Almost empty base"] --> B2["server"]
  end
  A3 -->|"COPY --from=build"| B2
  A1 -.->|"stays behind"| X["Not in the image"]
```

**How to read it**

1. Stage 1 is the workshop with all tools. It produces one file.
2. Stage 2 starts empty and takes only this file.
3. The compiler and the source code stay in the workshop. They are not in the final image.
4. Result: small, quick to load, and little that an attacker could use.

## 1.7 Lab 1D: Multi-architecture images

> **Time:** about 20 min, and 10 min of it is waiting
>
> **What we do:** You build one image name that works on two kinds of processor.
>
> **Why:** OCI has x86 and Arm machines. The wrong kind gives `exec format error`.
>
> **How:** `buildx` builds once for each platform and joins the results under one name.
>
> **You are done when:** The build ends without an error for both platforms. You see both entries in Module 2, after the push.

OCI offers x86 shapes (AMD, Intel) and Arm shapes (Ampere). The Always Free Ampere allowance is Arm. An x86-only image on an Arm node fails with `exec format error`.

```bash
docker buildx create --use --name multi
docker buildx build --platform linux/amd64,linux/arm64 -t oke-demo:1.0 ~/oke-course/app
```

**What each line does**

- `docker buildx create --use --name multi`: makes a builder that can build for other processors, and selects it.
- `docker buildx build --platform linux/amd64,linux/arm64 ...`: builds twice: `amd64` is Intel and AMD, `arm64` is Ampere. The other processor is simulated, so it takes longer.

A multi-platform result usually has to be pushed to a registry rather than loaded locally. You do that in [Module 2](02-container-registry-ocir.md) by adding `--push`.

## 1.8 Good image habits

*Time: about 5 min*

1. Pin versions. Never deploy `latest`: you cannot tell what is running or roll back reliably.
2. Run as a non-root numeric user.
3. Use small base images and multi-stage builds.
4. Never put secrets in an image. Deleting a file in a later layer does not remove it from the earlier one.
5. Run one main process per container, and log to stdout and stderr.
6. Handle `SIGTERM` so the process can shut down cleanly. Kubernetes sends it before killing a pod.
7. Scan images ([Module 14](14-security-images-encryption.md)).

## Common problems

| Symptom | Likely cause | Fix |
|---|---|---|
| `port is already allocated` | Host port in use | Choose another: `-p 8081:8080` |
| Container exits at once | Main process ended or crashed | `docker logs <name>` |
| `exec format error` | Wrong CPU architecture | Build with `--platform` |
| `permission denied` on the Docker socket | User not in the `docker` group | Use `sudo`, or use Podman |
| Rebuild is slow every time | `COPY . .` placed before installing dependencies | Copy the dependency file first |

## Clean up

*Time: about 5 min*

```bash
docker rm -f web demo t1 2>/dev/null
docker buildx rm multi
docker image prune -f
```

**What each line does**

- `docker rm -f web demo t1 2>/dev/null`: deletes the lab containers. `2>/dev/null` hides errors for those that no longer exist.
- `docker buildx rm multi`: deletes the builder.
- `docker image prune -f`: deletes image layers without a name. Your named images stay.

Keep `~/oke-course/app`. You need it in Module 2.

## Key points to remember

*Time: about 5 min*

- An image is the package. A container is a running copy of it.
- A container is a process with its own view (namespaces) and limits (cgroups). It shares the kernel.
- `-p outside:inside` publishes a port. `EXPOSE` does not.
- Everything written inside a container is lost when you remove it. Use volumes for data.
- Each instruction that changes files makes a layer. Put what rarely changes first.
- Never put a password in an image. Never run as root without a reason.
- An image for x86 does not run on Arm, unless you build for both.

## Skill check

*Time: about 10 min*

1. Which Linux feature limits how much memory a container can use?
2. What is the difference between an image and a container?
3. Does `EXPOSE 8080` make the port reachable from your laptop?
4. Why put `COPY requirements.txt` and `RUN pip install` before `COPY . .`?
5. You built an image with Docker. Can OKE, which uses CRI-O, run it?
6. You committed a password in layer 3 and deleted it in layer 5. Is it safe?
7. What does a digest give you that a tag does not?

<details>
<summary>Answers</summary>

1. cgroups. Namespaces control visibility instead.
2. An image is a read-only template. A container is an instance of it with a writable layer.
3. No. It is documentation. You need `-p`.
4. Dependency layers stay cached when only the source code changes.
5. Yes. Both follow the Open Container Initiative image format.
6. No. Layer 3 still contains it. Rotate the password and rebuild.
7. Immutability. A tag can be moved to different content, but a digest identifies exact content.

</details>

## References

- [Docker: get started](https://docs.docker.com/get-started/)
- [Dockerfile reference](https://docs.docker.com/reference/dockerfile/)
- [Open Container Initiative](https://opencontainers.org/)
- [Podman documentation](https://docs.podman.io/)
