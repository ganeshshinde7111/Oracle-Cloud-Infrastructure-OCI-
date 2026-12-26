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

## Start from zero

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

## 1.1 Why containers exist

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

## 1.3 Lab 1A: Docker basic commands

Use your laptop with Docker or Podman installed, or OCI Cloud Shell. Podman accepts the same commands: replace `docker` with `podman`.

```bash
docker version                 # client and server versions
docker run hello-world         # pull, create, start, print, exit
docker run -d --name web -p 8080:80 nginx:alpine
docker ps                      # running containers
curl -s localhost:8080 | head -5
docker logs web                # stdout and stderr of the process
docker exec -it web sh         # open a shell inside; type exit to leave
docker inspect web             # full JSON detail
docker stats --no-stream web   # CPU and memory usage
docker stop web
docker ps -a                   # stopped containers are still listed
docker rm web
```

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

## 1.4 Working with images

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
curl localhost:8080
curl localhost:8080/healthz
docker exec demo id        # uid=10001, not root
docker rm -f demo
```

`USER 10001` uses a number on purpose. Kubernetes can only verify `runAsNonRoot` when the image user is numeric.

## 1.6 Lab 1C: Multi-stage builds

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
docker images | grep -E 'go-demo|golang'
```

Compare the sizes. The final image also has no shell, so attackers have less to work with.

## 1.7 Lab 1D: Multi-architecture images

OCI offers x86 shapes (AMD, Intel) and Arm shapes (Ampere). The Always Free Ampere allowance is Arm. An x86-only image on an Arm node fails with `exec format error`.

```bash
docker buildx create --use --name multi
docker buildx build --platform linux/amd64,linux/arm64 -t oke-demo:1.0 ~/oke-course/app
```

A multi-platform result usually has to be pushed to a registry rather than loaded locally. You do that in [Module 2](02-container-registry-ocir.md) by adding `--push`.

## 1.8 Good image habits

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

```bash
docker rm -f web demo t1 2>/dev/null
docker buildx rm multi
docker image prune -f
```

Keep `~/oke-course/app`. You need it in Module 2.

## Key points to remember

- An image is the package. A container is a running copy of it.
- A container is a process with its own view (namespaces) and limits (cgroups). It shares the kernel.
- `-p outside:inside` publishes a port. `EXPOSE` does not.
- Everything written inside a container is lost when you remove it. Use volumes for data.
- Each instruction that changes files makes a layer. Put what rarely changes first.
- Never put a password in an image. Never run as root without a reason.
- An image for x86 does not run on Arm, unless you build for both.

## Skill check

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
