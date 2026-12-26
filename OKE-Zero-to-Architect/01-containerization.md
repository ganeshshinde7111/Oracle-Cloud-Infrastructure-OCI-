# Module 1: Containerization

**Level:** Beginner · **Cost:** Free (runs on your laptop or in OCI Cloud Shell) · **MyLearn module covered:** 1

[Course home](README.md) · Next: [Module 2: Container Registry (OCIR)](02-container-registry-ocir.md)

## What you will be able to do

- Explain what a container is and how it differs from a virtual machine
- Name the parts of Docker and what each one does
- Run, inspect, debug and remove containers
- Write a small, secure, multi-stage Dockerfile
- Build images for both x86 and Arm, which matters on OCI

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
