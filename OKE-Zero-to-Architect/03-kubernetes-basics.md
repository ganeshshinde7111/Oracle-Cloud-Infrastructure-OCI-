# Module 3: Kubernetes Basics

**Level:** Beginner · **Cost:** Free (local cluster) · **MyLearn module covered:** 3

Previous: [Module 2: OCIR](02-container-registry-ocir.md) · [Course home](README.md) · Next: [Module 4: OKE and managed nodes](04-oke-introduction-managed-nodes.md)

## Learning objectives

After this module you can:

- Draw the Kubernetes architecture and explain each component
- Use `kubectl` confidently: create, inspect, debug, scale, update, roll back
- Work with Pods, Deployments, Services, ConfigMaps, Secrets, Jobs, probes and scheduling rules

You can do this whole module without an Oracle account, using a local cluster. That keeps your OCI credit for the OKE modules.

## Time plan

**Total time.** First round: **6 h 15 min** in 5 sessions

| Part | Time | Round | Session |
|---|---|---|---|
| Start from zero | 15 min | First | 1 |
| 3.1 Why Kubernetes | 5 min | First | 1 |
| 3.2 Architecture | 20 min | First | 1 |
| 3.3 Lab 3A: Create a local cluster | 25 min | First | 1 |
| 3.4 Lab 3B: kubectl essentials | 25 min | First | 1 |
| 3.5 Lab 3C: Namespaces and Pods | 40 min | First | 2 |
| 3.6 Lab 3D: Deployments, scaling, updates, rollback | 50 min | First | 2 |
| 3.7 Lab 3E: Services and DNS | 35 min | First | 3 |
| 3.8 Lab 3F: ConfigMaps and Secrets | 30 min | First | 3 |
| 3.9 Lab 3G: Other workload types | 35 min | First | 4 |
| 3.10 Lab 3H: Labels and scheduling | 25 min | First | 4 |
| 3.11 Lab 3I: Break and fix | 40 min | First | 5 |
| 3.12 A look at Helm | 10 min | First | 5 |
| Clean up | 5 min | First | 5 |
| Key points to remember | 5 min | First | 5 |
| Skill check | 10 min | First | 5 |

The times are estimates for a first try. [How to use them](README.md#how-much-time-you-need).

## Start from zero

*Time: about 15 min*

**Before this module:** [Module 1](01-containerization.md) (image, container) and [Foundation 1](00-1-foundations-computers-linux-networks.md) (ports, DNS, YAML).

### The problem

You can run one container with Docker. Now the shop is popular, and you need 20 containers on 5 servers. Who does this work?

| Question at 3 in the morning | Without Kubernetes | With Kubernetes |
|---|---|---|
| A container crashes | Someone wakes up and starts it | It is restarted |
| A complete server dies | Move all its containers by hand | They start on other servers |
| Which server has space? | A spreadsheet | The scheduler decides |
| How does the shop find the database container, when its address changes? | Change the settings again | A Service with a fixed name |
| New version | Switch off, replace, switch on | Replaced one by one, without a break |
| Ten times more visitors | Start containers by hand | Change one number, or autoscale |

### The idea: desired state

You do not give Kubernetes *orders*. You describe a *result*.

Think of an air conditioner. You do not say "cool for ten minutes". You set 22 degrees. The device measures the room again and again, and corrects the difference. Kubernetes works in the same way:

1. You write: "I want 3 copies of my shop."
2. Kubernetes stores this wish. It is the **desired state**.
3. It counts: there are 2. This is the **actual state**.
4. It starts one more. Then it counts again, forever.

This loop is called **reconciliation**. If you understand it, you understand Kubernetes. It also explains a surprise: if you delete a pod, a new one appears, because your *wish* did not change.

**Picture: the control loop**

```mermaid
flowchart LR
  A["Desired state<br/>3 pods"] --> B{"Compare"}
  C["Actual state<br/>2 pods"] --> B
  B -->|"different"| D["Act:<br/>start 1 pod"] --> C
  B -->|"equal"| E["Wait, then<br/>compare again"] --> B
```

**How to read it**

1. On the left are the wish and the reality.
2. The controller only asks one question: are they equal?
3. If not, it takes a small step and looks again.
4. The loop never ends. A pod that dies at night is replaced, because "2" is not "3".
5. It also works the other way: with 4 pods and the wish 3, it removes one.

**Animation: self-healing**

This is what happens when a pod disappears.

![Animation: Self-healing](images/healing.gif)

<details>
<summary>The steps as text</summary>

1. You asked for three pods, and three are running. The controller has nothing to do.
2. Pod 2 is deleted, for example because its node is shut down.
3. The controller compares: the wish is 3, but the reality is 2.
4. It creates a new pod. It does not repair the old one.
5. The new pod runs. Wish and reality are equal again, and nobody had to get up.

</details>

### The cluster as a restaurant

| Kubernetes part | In the restaurant |
|---|---|
| **Cluster** | The whole restaurant |
| **API server** | The front desk. Every order goes through it |
| **etcd** | The order book. What is not written there does not exist |
| **Scheduler** | Decides which kitchen station gets the next dish |
| **Controller manager** | The manager who compares the order book with the tables and corrects |
| **Node** | A kitchen station |
| **kubelet** | The cook at each station, who does the work and reports back |
| **Container runtime** | The stove |
| **Pod** | One tray with the dish |
| **Service** | The name on the menu. The guest does not need to know the cook |

The API server, etcd, scheduler and controllers are together the **control plane**. In OKE, Oracle runs it for you.

### The objects you use every day

Everything in Kubernetes is an **object**: a description stored in the cluster. Do not learn all of them at once. This order makes sense:

| Order | Object | The question it answers |
|---|---|---|
| 1 | **Pod** | What runs? |
| 2 | **Deployment** | How many copies, and how do I update them? |
| 3 | **Service** | How do others reach them? |
| 4 | **ConfigMap, Secret** | Where do settings and passwords come from? |
| 5 | **Namespace** | How do I separate teams and environments? |
| 6 | **Ingress, Gateway** | How do web users come in? ([Module 8](08-deployments-and-load-balancing.md)) |
| 7 | **PersistentVolumeClaim** | Where is data kept? ([Module 9](09-storage.md)) |

```mermaid
flowchart TB
  U["User"] --> S["Service: one fixed address"]
  S --> P1["Pod"]
  S --> P2["Pod"]
  S --> P3["Pod"]
  D["Deployment: 'I want 3'"] --> R["ReplicaSet: counts them"]
  R --> P1
  R --> P2
  R --> P3
  CM["ConfigMap, Secret"] -.->|settings| P1
```

### How to read a manifest

A **manifest** is a YAML file that describes an object. Almost every one has the same four parts:

```yaml
apiVersion: v1          # 1. Which version of the API knows this type
kind: Pod               # 2. The type of object
metadata:               # 3. Name and labels: who it is
  name: my-first-pod
  labels:
    app: hello
spec:                   # 4. The wish: what I want
  containers:
    - name: web                     # the dash starts a list: a pod can have several containers
      image: nginx:1.29-alpine      # which image
      ports:
        - containerPort: 80         # the port inside
```

Kubernetes adds a fifth part itself: `status`, which is what it really found.

**You do not need to memorise fields.** `kubectl explain pod.spec.containers` shows them.

### kubectl, your remote control

`kubectl` sends your wish to the API server. Its commands read like short sentences:

```text
kubectl  get      pods     -n shop
         verb     type     option: in the namespace "shop"
         (show)   (what)
```

Five verbs are enough for the start: `get` (list), `describe` (details), `logs` (what did the program say?), `apply` (send my file) and `delete`.

## 3.1 Why Kubernetes

*Time: about 5 min*

One container on one server is easy. Hundreds of containers across many servers need something that places them, restarts them, connects them, updates them and scales them. Kubernetes does this by **reconciliation**: you declare the desired state, and controllers keep working to make reality match it.

## 3.2 Architecture

*Time: about 20 min*

```mermaid
flowchart TB
  U["kubectl / CI / controllers"] --> API
  subgraph CP["Control plane (Oracle runs this in OKE)"]
    API["kube-apiserver"] <--> E[("etcd")]
    S["kube-scheduler"] --> API
    CM["kube-controller-manager"] --> API
    CCM["cloud-controller-manager"] --> API
  end
  subgraph W["Worker node (runs in your tenancy)"]
    K["kubelet"] --> CR["CRI-O"] --> P["Pods"]
    KP["kube-proxy"]
    CNI["CNI plugin"]
  end
  K <--> API
  KP --> API
```

| Component | Job | In OKE, who manages it? |
|---|---|---|
| kube-apiserver | The only entry point. Authenticates, authorizes, validates, stores | Oracle |
| etcd | Key-value store that holds all cluster state | Oracle |
| kube-scheduler | Chooses a node for each new pod | Oracle |
| kube-controller-manager | Runs the reconciliation loops (Deployments, Nodes, Jobs...) | Oracle |
| cloud-controller-manager | Connects to OCI: creates load balancers, initializes nodes | Oracle |
| kubelet | Agent on each node. Starts pods and reports health | You, with managed node pools |
| kube-proxy | Programs Service routing on each node | OKE cluster add-on |
| CNI plugin | Gives pods their IP addresses | OKE cluster add-on |
| CoreDNS | Name resolution inside the cluster | OKE cluster add-on |

### Each component in more detail

**kube-apiserver** is the only component that talks to etcd. Everything else, including the scheduler, works by *watching* the API server for changes. A request passes four steps: authentication (who are you?), authorization (may you?), admission (is this object acceptable, and should it be changed?), and validation. Only then is it stored.

**etcd** keeps the state. It uses the Raft protocol, in which a majority of members must agree before a write counts. Three members survive the loss of one, and five survive the loss of two. In OKE, Oracle runs and backs up etcd, and you have no direct access.

**kube-scheduler** works in two phases for every pod. *Filtering* removes nodes that cannot run it: not enough free requests, wrong labels, taints, a volume in another availability domain. *Scoring* ranks the rest, for example by balance and by spread rules. If filtering leaves no node, the pod stays `Pending` and an event says why.

**kube-controller-manager** contains many controllers. Each one repeats the same loop: read desired state, read real state, act on the difference. No component needs to remember a list of steps, so the system repairs itself after any interruption.

**cloud-controller-manager** contains Oracle's code. It adds provider details and labels to new nodes, removes nodes whose instance is gone, and turns `LoadBalancer` services into OCI load balancers.

**kubelet** registers the node, starts pods through the runtime, runs probes and reports status. If it stops reporting, the node becomes `NotReady`, and after about five minutes its pods are replaced elsewhere.

**kube-proxy** writes the rules that send traffic for a Service's virtual IP to one of its pods. It handles no traffic itself.

### Objects: spec and status

Every object has the same four parts, and this makes any unknown YAML readable:

| Field | Meaning |
|---|---|
| `apiVersion` and `kind` | Which type, and which version of its schema |
| `metadata` | Name, namespace, labels (for selection) and annotations (for tools) |
| `spec` | What you want |
| `status` | What is true now. Controllers write it |

**Declarative and imperative.** `kubectl create`, `scale` and `run` are commands: do this now. `kubectl apply` declares a result, can be repeated safely, and can live in Git. Learn with the first group and work with the second.

**Starting namespaces:** `default`, `kube-system` for system components, `kube-public` for data that everyone may read, and `kube-node-lease` for node heartbeats. Do not run your applications in `kube-system`.

### What happens when you run `kubectl apply -f deployment.yaml`

1. The API server authenticates you, checks authorization, runs admission checks, and writes the Deployment to etcd.
2. The Deployment controller creates a ReplicaSet, which creates Pods with no node assigned.
3. The scheduler picks a node for each Pod.
4. The kubelet on that node asks CRI-O to pull the image and start the containers.
5. The CNI plugin assigns the pod IP. Readiness probes pass, and the Pod joins its Service's endpoints.

Every troubleshooting session is a matter of finding which of these steps stopped.

**Picture: from your command to a running pod**

```mermaid
sequenceDiagram
  participant U as kubectl
  participant A as API server
  participant E as etcd
  participant C as Controllers
  participant S as Scheduler
  participant K as kubelet on the node
  U->>A: I want this Deployment
  A->>A: Who are you? May you? Is it valid?
  A->>E: Store it
  A-->>U: created
  C->>A: New Deployment seen, create ReplicaSet and pods
  S->>A: Pod without a node seen, choose node 2
  K->>A: A pod for me seen
  K->>K: Pull image, start container
  K->>A: Pod is running
```

**How to read it**

1. Time goes from top to bottom. Each vertical line is one component.
2. `created` comes back early. It only means that the wish is **stored**. Nothing runs yet.
3. Controllers, scheduler and kubelet never call each other. All of them watch the API server.
4. This is why a part can fail for a moment without breaking the rest: it reads the current state again when it returns.
5. If a pod does not start, ask how far this chain came. *Pending* means that it stopped at the scheduler.

**Animation: kubectl apply**

The same as an animation. Follow the orange dot.

![Animation: kubectl apply](images/apply.gif)

<details>
<summary>The steps as text</summary>

1. You send the manifest: I want one pod of my application.
2. The API server checks: who are you, may you do this, is it valid?
3. It stores the wish in etcd. You see "created", but nothing runs yet.
4. The controllers see the new Deployment and create the pod object.
5. The scheduler sees a pod without a node, and chooses a node.
6. The kubelet on this node sees a pod for itself. It pulls the image.
7. The container runs. The kubelet reports it, and the wish has become reality.

</details>

### What the lab cluster is

A real cluster needs several machines. For learning, *kind* ("Kubernetes in Docker") pretends: each "machine" is a Docker container on your computer. The commands are the same as on a real cluster. Docker must be running.

## 3.3 Lab 3A: Create a local cluster

> **Time:** about 25 min, and 5 min of it is waiting
>
> **What we do:** You create a small Kubernetes cluster on your own computer.
>
> **Why:** It is free, quick and safe to break. All commands are the same as on OKE.
>
> **How:** `kind` starts three containers that behave like three machines.
>
> **You are done when:** `kubectl get nodes` shows three nodes with the status `Ready`.

Install [kubectl](https://kubernetes.io/docs/tasks/tools/) and [kind](https://kind.sigs.k8s.io/), then:

```bash
cat > kind.yaml <<'YAML'
kind: Cluster
apiVersion: kind.x-k8s.io/v1alpha4
nodes:
  - role: control-plane
  - role: worker
  - role: worker
YAML
kind create cluster --name oke-basics --config kind.yaml
kubectl cluster-info
kubectl get nodes -o wide
kubectl get pods -A
```

**What each line does**

- `cat > kind.yaml <<'YAML'`: the wish: one machine for the control plane and two for your programs.
- `kind create cluster --name oke-basics --config kind.yaml`: starts three containers and installs Kubernetes in them. It also writes the access data to `~/.kube/config`.
- `kubectl cluster-info`: shows the address of the API server. If this works, `kubectl` and the cluster can talk.
- `kubectl get nodes -o wide`: lists the machines. `-o wide` adds addresses and versions.
- `kubectl get pods -A`: lists the pods of *all* namespaces. They are the parts of Kubernetes itself.

**If the cluster does not start on an older Linux machine:** Kubernetes 1.35 and later need cgroups v2. Check with `stat -fc %T /sys/fs/cgroup`: `cgroup2fs` is version 2, `tmpfs` is version 1. On version 1, choose an older node image: `kind create cluster --name oke-basics --config kind.yaml --image kindest/node:v1.34.0`. Current Docker Desktop is not affected.

## 3.4 Lab 3B: kubectl essentials

> **Time:** about 25 min
>
> **What we do:** You learn how to ask Kubernetes for help and how to see which cluster you are talking to.
>
> **Why:** Nobody knows all fields by heart. And a command in the wrong cluster can be a disaster.
>
> **How:** Only reading commands. Nothing is changed.
>
> **You are done when:** You can name the current context, and `k get nodes` works.

```bash
kubectl api-resources | head -20         # every object type, short name, API group
kubectl explain deployment.spec.strategy # built-in documentation
kubectl config get-contexts              # which cluster am I talking to?
alias k=kubectl
```

**What each line does**

- `kubectl api-resources | head -20`: the first 20 kinds of objects that this cluster knows, with their short names (`po`, `svc`, `deploy`).
- `kubectl explain deployment.spec.strategy`: the manual for one field. It works for every field, and you need no browser.
- `kubectl config get-contexts`: the clusters in your file. The star marks the one that gets your commands.
- `alias k=kubectl`: a short name, valid for this terminal.

| Task | Command |
|---|---|
| List | `kubectl get <type> [-A] [-o wide\|yaml\|json]` |
| Details and events | `kubectl describe <type> <name>` |
| Create or update from a file | `kubectl apply -f file.yaml` |
| Preview changes | `kubectl diff -f file.yaml` |
| Generate YAML without creating | `kubectl create deploy x --image=nginx --dry-run=client -o yaml` |
| Logs, including a crashed container | `kubectl logs <pod> [-c name] [--previous] [-f]` |
| Shell inside | `kubectl exec -it <pod> -- sh` |
| Temporary access from your laptop | `kubectl port-forward svc/web 8080:80` |
| Recent events | `kubectl get events --sort-by=.lastTimestamp` |

### Theory: what is a pod?

You could expect that Kubernetes runs containers directly. It runs **pods**. A pod is a wrapper around one container, or around a few that must always be together.

**Why a wrapper?** Sometimes a program needs a helper next to it, for example one that sends its log files away. Containers in one pod:

- run always on the same node, and start and stop together;
- share one IP address, so they talk through `localhost`;
- can share files through a volume.

**Rule for beginners:** one main container in each pod. The web shop and its database are *two* pods, because you want to scale and update them separately.

**Pods are cattle, not pets.** A pod gets a new name and a new address each time it is replaced. Never build anything that depends on one particular pod.

**Picture: inside a pod**

```mermaid
flowchart TB
  subgraph P["Pod: one address, 10.0.32.5"]
    A["Main container<br/>web server"] -->|writes| V["Shared volume<br/>logs"]
    B["Helper container<br/>log reader"] -->|reads| V
    A <-->|localhost| B
  end
  P --> L["Log system"]
```

**How to read it**

1. The outer frame is the pod. It has **one** address for everything inside.
2. The two containers talk through `localhost`, as if they were programs on one computer.
3. They exchange files through a shared volume.
4. They always live and move together. Two programs that you want to scale separately do not belong in one pod.

### Theory: what is a namespace?

A namespace is a folder in the cluster. Two teams can both have an object called `web`, if they work in different namespaces. Rights and resource limits can be given for each namespace. It does **not** block network traffic between them; for this you need network policies ([Module 13](13-security-access-control.md)).

Do not confuse it with the *Linux* namespaces of Module 1. It is the same word for a different thing.

## 3.5 Lab 3C: Namespaces and Pods

> **Time:** about 40 min
>
> **What we do:** You make a namespace and run one single pod, look at it from all sides, and delete it.
>
> **Why:** You see the smallest unit of Kubernetes, and why nobody uses it alone.
>
> **How:** `kubectl run` creates one pod without a file.
>
> **You are done when:** After the delete, `kubectl get pods` finds nothing. Nobody made a new one.

```bash
kubectl create namespace basics
kubectl config set-context --current --namespace=basics
kubectl run nginx --image=nginx:1.29-alpine --port=80
kubectl wait --for=condition=Ready pod/nginx --timeout=90s    # the image must be downloaded first
kubectl get pod nginx -o wide
kubectl describe pod nginx
kubectl logs nginx
kubectl exec nginx -- nginx -v
kubectl delete pod nginx
kubectl get pods      # nothing recreated it
```

**What each line does**

- `kubectl create namespace basics`: a separate folder in the cluster for this module.
- `kubectl config set-context --current --namespace=basics`: makes it the default, so you need no `-n basics` in each command.
- `kubectl run nginx --image=... --port=80`: creates one pod. The API server stores the wish, the scheduler picks a node, and the kubelet there starts it.
- `kubectl wait --for=condition=Ready pod/nginx --timeout=90s`: waits until the pod is ready, 90 seconds at most.
- `kubectl get pod nginx -o wide`: shows its address and node.
- `kubectl describe pod nginx`: everything about the pod. The **Events** at the end tell the story: scheduled, pulled, started.
- `kubectl logs nginx`: what the program printed.
- `kubectl exec nginx -- nginx -v`: runs a command inside the container. Everything after `--` belongs to that command.
- `kubectl delete pod nginx`: deletes it.
- `kubectl get pods`: shows that nobody made a new one.

A **Pod** is one or more containers that share a network address and can share volumes. Nothing replaces a bare Pod when it dies, so you rarely create Pods directly.

### Pod phases, conditions and restart

| Phase | Meaning |
|---|---|
| `Pending` | Accepted, but not running yet: waiting for a node, a volume or an image |
| `Running` | On a node, with at least one container started |
| `Succeeded` / `Failed` | All containers ended, without or with an error |
| `Unknown` | The node does not report |

`CrashLoopBackOff` and `ImagePullBackOff` are not phases. They are the reason a *container* is waiting. Kubernetes tries again with a growing delay, up to five minutes for a crash.

`restartPolicy` applies to the whole pod: `Always` (default, for services), `OnFailure` and `Never` (for jobs).

### More than one container in a pod

| Pattern | Use |
|---|---|
| **Init container** | Runs to the end before the application starts. Example: wait for a database, prepare files |
| **Sidecar** | Runs beside the application. Example: log shipper, proxy. Since Kubernetes 1.29 you can declare it as an init container with `restartPolicy: Always`, so it starts first and stops last |

Put containers in one pod only if they must share a life cycle, network or files. A web server and its database belong in different pods, because you scale and update them separately.

### How a pod stops

1. The pod is marked for deletion, and its address is removed from Services. At the **same time**, the kubelet runs the `preStop` hook and then sends `SIGTERM`.
2. The application finishes its open requests.
3. After `terminationGracePeriodSeconds` (default 30), `SIGKILL` ends what is left.

Because removing the address and stopping happen in parallel, a pod can still receive requests for a moment after `SIGTERM`. A short `preStop` sleep of 5 to 10 seconds avoids failed requests during every rolling update.

**Picture: how a pod stops politely**

```mermaid
sequenceDiagram
  participant K as Kubernetes
  participant S as Service
  participant P as Pod
  K->>S: Remove this pod from the list
  K->>P: preStop hook, for example wait 5 seconds
  Note over S,P: Last requests still arrive
  K->>P: SIGTERM: please finish
  P->>P: Finishes open requests
  P-->>K: Ended
  Note over K,P: After 30 seconds without an end: SIGKILL
```

**How to read it**

1. Two things start at about the same time: the pod leaves the Service list, and its stop begins.
2. The news about the list needs a moment to reach all nodes. During this time requests still arrive.
3. The `preStop` wait covers this moment.
4. Then the program gets SIGTERM and can finish its work.
5. If it does not react, it is ended by force after the grace period, and open requests are lost.

### Theory: what is a Deployment?

In the last lab you deleted a pod, and it was gone. That is not what you want at 3 in the morning. A **Deployment** is the object that guards the number of pods.

Three levels work together:

| Level | Job |
|---|---|
| **Deployment** | Knows the versions, and controls the change from old to new |
| **ReplicaSet** | Keeps exactly N copies of **one** version |
| **Pod** | Runs the program |

**Labels are the glue.** A label is a sticker with a name and a value, such as `app: web`. The Deployment does not know its pods by name. It says "all pods with the sticker `app: web` are mine". This is why the same label is written in several places of the file:

| Place in `web.yaml` | Meaning |
|---|---|
| `metadata.labels` | Sticker on the Deployment itself |
| `spec.selector.matchLabels` | "I look after pods with this sticker" |
| `spec.template.metadata.labels` | The sticker that each new pod gets |

The last two **must** match, or Kubernetes refuses the file.

**The other new fields:**

| Field | In plain words |
|---|---|
| `replicas: 3` | I want three copies |
| `template` | The pattern for each pod. Everything below it is a pod description |
| `resources.requests` | Reserve this much for me. The scheduler uses it to find a node |
| `resources.limits` | I may never use more than this |
| `50m` CPU | 50 *millicores*: 5% of one core. `1000m` is one core |
| `64Mi` | 64 mebibytes of memory |
| `readinessProbe` | "Are you ready for visitors?" If not, no traffic is sent |
| `livenessProbe` | "Are you still alive?" If not, the container is restarted |
| `maxSurge: 1` | During an update, one pod more than wanted is allowed |
| `maxUnavailable: 0` | During an update, never have fewer than wanted |

## 3.6 Lab 3D: Deployments, scaling, updates, rollback

> **Time:** about 50 min, and 5 min of it is waiting
>
> **What we do:** You run three copies of a web server, delete them, scale, update, and repair a broken update.
>
> **Why:** This is the daily work with Kubernetes, and the most common subject in interviews.
>
> **How:** You write the wish in `web.yaml`. The Deployment makes it true and keeps it true.
>
> **You are done when:** After the `undo`, all pods are `Running` again.

```yaml
# web.yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: web
  labels:
    app: web
spec:
  replicas: 3
  selector:
    matchLabels:
      app: web
  strategy:
    type: RollingUpdate
    rollingUpdate:
      maxSurge: 1
      maxUnavailable: 0
  template:
    metadata:
      labels:
        app: web
    spec:
      containers:
        - name: nginx
          image: nginx:1.28-alpine
          ports:
            - name: http
              containerPort: 80
          resources:
            requests:
              cpu: 50m
              memory: 64Mi
            limits:
              memory: 128Mi
          readinessProbe:
            httpGet:
              path: /
              port: http
            periodSeconds: 5
          livenessProbe:
            httpGet:
              path: /
              port: http
            initialDelaySeconds: 10
```

```bash
kubectl apply -f web.yaml
kubectl rollout status deploy/web      # wait until all replicas run
kubectl get deploy,rs,pods -l app=web
kubectl delete pod -l app=web --wait=false && kubectl get pods -w   # watch self-healing, Ctrl+C to stop
kubectl scale deploy web --replicas=5
kubectl set image deploy/web nginx=nginx:1.29-alpine
kubectl rollout status deploy/web
kubectl rollout history deploy/web

# break it on purpose
kubectl set image deploy/web nginx=nginx:does-not-exist
kubectl get pods                      # new pod is ImagePullBackOff, old pods still serve
kubectl rollout undo deploy/web
kubectl rollout status deploy/web
```

**What each line does**

- `kubectl apply -f web.yaml`: sends the file to the cluster. `apply` creates the object, or changes it if it already exists.
- `kubectl rollout status deploy/web`: waits and reports until all copies are ready.
- `kubectl get deploy,rs,pods -l app=web`: three kinds at once, filtered by the label. You see the chain: Deployment → ReplicaSet → pods.
- `kubectl delete pod -l app=web --wait=false && kubectl get pods -w`: deletes all copies and watches (`-w`) how new ones appear.
- `kubectl scale deploy web --replicas=5`: changes only the number.
- `kubectl set image deploy/web nginx=nginx:1.29-alpine`: changes the image of the container called `nginx`. This starts a rolling update.
- `kubectl rollout history deploy/web`: the list of versions that you can go back to.
- `kubectl set image deploy/web nginx=nginx:does-not-exist`: the accident: a version that nobody has published.
- `kubectl get pods`: the new pod cannot start, but the old ones still work. So users notice nothing.
- `kubectl rollout undo deploy/web`: goes back to the version before.

`maxUnavailable: 0` is why the broken release caused no outage: old pods stay until new ones are ready.

### Requests, limits and QoS

- **Request:** what the scheduler reserves. Too high wastes money. Too low overloads nodes.
- **Limit:** the ceiling. Exceeding the memory limit kills the container (`OOMKilled`). Exceeding the CPU limit slows it down.

| QoS class | When | Evicted |
|---|---|---|
| Guaranteed | Every container has requests equal to limits | Last |
| Burstable | Some requests or limits set | In between |
| BestEffort | None set | First |

**How to choose values.** Start with requests near the normal use and a memory limit with some space above the peak. Measure with `kubectl top` and the Vertical Pod Autoscaler ([Module 10](10-administration-and-scaling.md)). Many teams set no CPU limit, because a limit slows a container down even when the node is idle. Memory should always have a limit.

### How a rolling update works

A Deployment never changes pods. It creates a **new ReplicaSet** for the new template and moves replicas over step by step, inside the borders of `maxSurge` (extra pods) and `maxUnavailable` (missing pods). The old ReplicaSet stays with zero replicas, and that is what `rollout undo` uses. `revisionHistoryLimit` sets how many are kept (10 by default).

| Strategy | Behaviour | Use |
|---|---|---|
| `RollingUpdate` | Old and new run together for a time | Default. Both versions must work with the same database schema |
| `Recreate` | Stop all, then start all | Single-writer volumes, or versions that cannot run together |

**Picture: a rolling update in four moments**

```mermaid
flowchart LR
  A["Start<br/>v1 v1 v1"] --> B["One extra<br/>v1 v1 v1 + v2"] --> C{"v2 ready?"}
  C -->|yes| D["Stop one old<br/>v1 v1 v2"] --> E["Repeat"] --> F["End<br/>v2 v2 v2"]
  C -->|no| G["Update stops.<br/>v1 keeps working"]
```

**How to read it**

1. `maxSurge: 1` permits the one extra pod in the second box.
2. The diamond is the readiness probe. Without it, Kubernetes believes that a pod is ready as soon as it starts.
3. If the new version never becomes ready, the update stops by itself, and users still get the old version.
4. `kubectl rollout undo` then brings everything back.

**Animation: rolling update (one extra pod, none missing)**

Count the green pods in each step. There are never fewer than three.

![Animation: Rolling update (one extra pod, none missing)](images/rolling.gif)

<details>
<summary>The steps as text</summary>

1. Three pods with version 1 answer the users.
2. You set the image to v2. One extra pod starts, and gets no traffic yet.
3. The readiness probe succeeds. Pod D now gets traffic.
4. Only now does one old pod stop. Three pods still work.
5. The same again: Pod E starts and becomes ready, then Pod B stops.
6. The last one is exchanged as well. All pods have v2, and no user had to wait.

</details>

### Probes

| Probe | Question | On failure |
|---|---|---|
| startupProbe | Has it finished starting? | Restarts the container. Holds back the other probes until it passes |
| readinessProbe | Can it take traffic now? | Removed from Service endpoints, not restarted |
| livenessProbe | Is it stuck? | Restarts the container |

A liveness probe must not check a database. If the database fails, every pod restarts and the outage gets worse.

**Picture: three probes, three questions**

```mermaid
flowchart TB
  S{"Startup probe:<br/>has it started?"} -->|"not yet"| S1["Wait. After too<br/>many tries: restart"]
  S -->|yes| R{"Readiness probe:<br/>can it work now?"}
  S -->|yes| L{"Liveness probe:<br/>is it still alive?"}
  R -->|yes| R1["Gets traffic"]
  R -->|no| R2["No traffic,<br/>no restart"]
  L -->|yes| L1["Nothing to do"]
  L -->|no| L2["Restart the<br/>container"]
```

**How to read it**

1. The startup probe comes first. The other two wait for it. So a slow start is not punished.
2. After that, readiness and liveness run **side by side** for the whole life of the pod.
3. Compare the two "no" boxes: readiness only takes away traffic, liveness restarts.
4. That is why a wrong liveness probe is dangerous, and a wrong readiness probe is only annoying.

### Theory: why do we need a Service?

You have three pods. Each has its own address, and the addresses change when pods are replaced. Which address should the frontend use?

A **Service** is like the main phone number of a company. You always call the same number, and somebody who is free answers. It does three things:

1. gives one fixed **name** and one fixed **address**;
2. finds the right pods with a label selector;
3. shares the traffic among those that are *ready*.

**Which type do I need?**

| Who must reach it? | Type |
|---|---|
| Only other pods, for example a database | `ClusterIP` |
| Users on the internet, with any protocol | `LoadBalancer` |
| Many websites through one entrance | `ClusterIP` with an Ingress or Gateway in front ([Module 8](08-deployments-and-load-balancing.md)) |

## 3.7 Lab 3E: Services and DNS

> **Time:** about 35 min
>
> **What we do:** You give your pods one fixed name and address, and call them from another pod.
>
> **Why:** Pods come and go, and their addresses change. The name of a Service stays.
>
> **How:** `kubectl expose` creates the Service. A short-lived pod plays the client.
>
> **You are done when:** You see HTML from `http://web`, and `nslookup` shows the address of the Service.

Pod IPs change. A **Service** gives a stable name and virtual IP to a set of pods selected by label.

| Type | Reachable from | On OKE |
|---|---|---|
| ClusterIP (default) | Inside the cluster | Same |
| NodePort | Each node's IP, ports 30000-32767 | Same. OCI load balancers use it behind the scenes with flannel |
| LoadBalancer | Outside | Creates an OCI Load Balancer or Network Load Balancer (**billed**) |
| ExternalName | DNS alias | Same |
| Headless (`clusterIP: None`) | DNS returns pod IPs | Used by StatefulSets |

```bash
kubectl expose deploy web --port=80 --target-port=80
kubectl get svc web
kubectl get endpointslices -l kubernetes.io/service-name=web
kubectl run tmp --rm -it --restart=Never --image=busybox:1.37 -- sh -c \
  'wget -qO- http://web | head -4; nslookup web.basics.svc.cluster.local'
```

**What each line does**

- `kubectl expose deploy web --port=80 --target-port=80`: creates a Service with the name `web`. `--port` is the port of the Service, and `--target-port` is the port of the pods.
- `kubectl get svc web`: shows its fixed address (`CLUSTER-IP`).
- `kubectl get endpointslices -l kubernetes.io/service-name=web`: the pod addresses behind it. **An empty list is the most common Service fault:** the labels do not match.
- `kubectl run tmp --rm -it --restart=Never --image=... -- sh -c '...'`: a pod that lives only for this command. `--rm` deletes it afterwards.
- `wget -qO- http://web`, `nslookup web.basics.svc.cluster.local`: inside this pod: open the page by its short name, and ask DNS for the long name.

Full service name: `<service>.<namespace>.svc.cluster.local`.

### How traffic finds a pod

1. CoreDNS answers `web` with the Service's cluster IP. This address exists on no network card.
2. kube-proxy's rules on the sending node replace it with the address of one **ready** pod.
3. The packet travels over the pod network (VCN-native or flannel) to that pod.

The list of ready pods is kept in **EndpointSlice** objects. The three port fields are often confused:

| Field | Where |
|---|---|
| `port` | On the Service |
| `targetPort` | On the container |
| `nodePort` | On every node, 30000 to 32767 |

If a Service does not respond, check its endpoints first. Empty endpoints mean the selector does not match any *ready* pod.

**Picture: from the name to the pod**

```mermaid
flowchart LR
  P["Pod: frontend"] -->|"1. where is web?"| D["CoreDNS"]
  D -->|"2. 10.96.14.7"| P
  P -->|"3. call 10.96.14.7"| K["Rules of<br/>kube-proxy"]
  K -->|"4. choose one"| W1["web 1<br/>10.0.32.5, ready"]
  K --> W2["web 2<br/>10.0.32.9, ready"]
  K -.-x W3["web 3<br/>not ready"]
```

**How to read it**

1. The frontend knows only the name `web`.
2. CoreDNS gives the address of the *Service*. This address does not belong to any machine.
3. The rules on the node exchange it for the address of a real pod.
4. Pod 3 is not ready, so it is not on the list.
5. If pods are replaced, only the right side changes. The frontend notices nothing.

**Animation: a Service finds the pods**

Watch what happens to the traffic when one pod is not ready.

![Animation: A Service finds the pods](images/service.gif)

<details>
<summary>The steps as text</summary>

1. The frontend knows only the name "web". It asks CoreDNS.
2. CoreDNS answers with the address of the Service. This address stays the same.
3. The first call goes to one of the ready pods.
4. Another call can go to another pod. So the work is shared.
5. Pod web 2 fails its readiness probe. It is taken off the list, but not restarted.
6. New calls go only to web 1 and web 3. The frontend notices nothing.

</details>

### Theory: why keep settings outside the image?

The same image should run in test and in production. Only the settings differ: another database address, another log level. If settings were in the image, you would need a different image for each environment, and you would never test what you really release.

| Object | For | Example |
|---|---|---|
| **ConfigMap** | Settings that anyone may see | Log level, address of the database |
| **Secret** | Confidential values | Password, token, certificate |

A pod can receive them in two ways:

| Way | How the program reads it | If you change the value |
|---|---|---|
| Environment variable | `$LOG_LEVEL` | The pod must be restarted |
| File in a volume | Opens `/etc/creds/DB_PASSWORD` | The file is updated after a short time. The program must read it again |

## 3.8 Lab 3F: ConfigMaps and Secrets

> **Time:** about 30 min
>
> **What we do:** You give a program a setting and a password from outside.
>
> **Why:** The same image must run in test and production. And a password never belongs in an image.
>
> **How:** The setting comes in as an environment variable, the password as a file.
>
> **You are done when:** The log shows `level=debug` and the password.

```bash
kubectl create configmap app-config --from-literal=LOG_LEVEL=debug
kubectl create secret generic app-secret --from-literal=DB_PASSWORD='S3cret!'
kubectl get secret app-secret -o jsonpath='{.data.DB_PASSWORD}' | base64 -d; echo
```

**What each line does**

- `kubectl create configmap app-config --from-literal=LOG_LEVEL=debug`: stores one setting in the cluster.
- `kubectl create secret generic app-secret --from-literal=...`: stores a password. `generic` means "any data".
- `kubectl get secret app-secret -o jsonpath='{.data.DB_PASSWORD}' | base64 -d`: reads one field and decodes it. You see how easy it is, if you have the right to read.

```yaml
# config-demo.yaml
apiVersion: v1
kind: Pod
metadata:
  name: config-demo
spec:
  restartPolicy: Never
  containers:
    - name: app
      image: busybox:1.37
      command: ["sh", "-c", "echo level=$LOG_LEVEL; cat /etc/creds/DB_PASSWORD; echo; sleep 3600"]
      envFrom:
        - configMapRef:
            name: app-config
      volumeMounts:
        - name: creds
          mountPath: /etc/creds
          readOnly: true
  volumes:
    - name: creds
      secret:
        secretName: app-secret
```

**The important lines**

- `command: [...]`: prints the variable, then the content of the file, and then stays alive.
- `envFrom ... configMapRef`: each key of the ConfigMap becomes an environment variable.
- `volumeMounts ... mountPath: /etc/creds`: where the files appear in the container.
- `volumes ... secret`: where they come from. Each key of the Secret becomes one file. The name `creds` connects both parts.

```bash
kubectl apply -f config-demo.yaml
kubectl wait --for=condition=Ready pod/config-demo --timeout=60s
kubectl logs config-demo
```

**What each line does**

- `kubectl apply -f config-demo.yaml`: creates the pod.
- `kubectl wait --for=condition=Ready ...`: waits until it runs. Before that there is no log.
- `kubectl logs config-demo`: shows that both values have arrived.

> Base64 is encoding, not encryption. Anyone who can read the Secret can read the password. Modules [13](13-security-access-control.md) and [14](14-security-images-encryption.md) cover OCI Vault and encryption at rest.

**Picture: one image, different settings**

```mermaid
flowchart TB
  I["The same image<br/>shop:1.4"] --> T["Pod in test"]
  I --> P["Pod in production"]
  CT["ConfigMap test<br/>LOG_LEVEL=debug"] --> T
  ST["Secret test<br/>password A"] --> T
  CP["ConfigMap production<br/>LOG_LEVEL=warn"] --> P
  SP["Secret production<br/>password B"] --> P
```

**How to read it**

1. One box, the image, has an arrow to both pods. What you tested is exactly what you release.
2. Only the boxes with settings differ.
3. So you can change a log level without building again.
4. And nobody in the test environment knows the password of production.

### Theory: not every program is a web server

A Deployment suits programs that run forever and whose copies are all equal. Other work has other needs:

- A database needs a **fixed name and its own disk** for each copy: *StatefulSet*.
- A log collector must run **exactly once on every node**: *DaemonSet*.
- A report must run **once until it is finished**: *Job*.
- A backup must run **every night**: *CronJob*. Its schedule has five fields: minute, hour, day of the month, month, day of the week. `0 2 * * *` means every day at 02:00, and `*/2 * * * *` means every two minutes.

## 3.9 Lab 3G: Other workload types

> **Time:** about 35 min, and 5 min of it is waiting
>
> **What we do:** You run a task that ends, a task on a timetable, and one helper on each node.
>
> **Why:** Not every program is a web server that runs forever.
>
> **How:** One file with three objects, separated by `---`.
>
> **You are done when:** The job shows `3/3`, and there is one `node-agent` pod for each worker.

| Type | Use |
|---|---|
| Deployment | Stateless applications |
| StatefulSet | Stable names and one volume per pod: databases, queues |
| DaemonSet | One pod on every node: log agents, CNI |
| Job | Run to completion |
| CronJob | Run on a schedule |

```yaml
# batch.yaml
apiVersion: batch/v1
kind: Job
metadata:
  name: pi
spec:
  completions: 3
  parallelism: 2
  backoffLimit: 2
  template:
    spec:
      restartPolicy: Never
      containers:
        - name: pi
          image: busybox:1.37
          command: ["sh", "-c", "echo 'scale=20; 4*a(1)' | bc -l"]
---
apiVersion: batch/v1
kind: CronJob
metadata:
  name: hello
spec:
  schedule: "*/2 * * * *"
  concurrencyPolicy: Forbid
  jobTemplate:
    spec:
      template:
        spec:
          restartPolicy: OnFailure
          containers:
            - name: hello
              image: busybox:1.37
              command: ["date"]
---
apiVersion: apps/v1
kind: DaemonSet
metadata:
  name: node-agent
spec:
  selector:
    matchLabels:
      app: node-agent
  template:
    metadata:
      labels:
        app: node-agent
    spec:
      containers:
        - name: agent
          image: busybox:1.37
          command: ["sh", "-c", "while true; do echo alive on $NODE; sleep 60; done"]
          env:
            - name: NODE
              valueFrom:
                fieldRef:
                  fieldPath: spec.nodeName
```

**The important lines**

- `completions: 3`, `parallelism: 2`: the job must succeed three times, and two pods may work at once.
- `backoffLimit: 2`: after two failures the job gives up.
- `bc -l`: a small calculator. It calculates pi with 20 digits.
- `schedule: "*/2 * * * *"`: every two minutes. The five fields are minute, hour, day, month, weekday.
- `concurrencyPolicy: Forbid`: do not start a new run while the last one still works.
- `kind: DaemonSet`: has no `replicas`, because the number of nodes decides.
- `fieldRef ... spec.nodeName`: gives the pod a fact about itself, here the name of its node.

```bash
kubectl apply -f batch.yaml
kubectl get jobs,cronjobs,ds
kubectl wait --for=condition=complete job/pi --timeout=120s
kubectl logs -l job-name=pi
kubectl get pods -o wide -l app=node-agent    # one per worker
```

**What each line does**

- `kubectl apply -f batch.yaml`: creates all three objects of the file.
- `kubectl get jobs,cronjobs,ds`: `ds` is short for DaemonSet.
- `kubectl wait --for=condition=complete job/pi --timeout=120s`: waits until the job has finished.
- `kubectl logs -l job-name=pi`: the logs of all pods of the job. Kubernetes sets this label by itself.
- `kubectl get pods -o wide -l app=node-agent`: look at the column `NODE`: each worker has exactly one.

### StatefulSet, in detail

A Deployment's pods are identical. A StatefulSet's pods have an identity:

| Property | Example for a set named `db` |
|---|---|
| Fixed names, in order | `db-0`, `db-1`, `db-2` |
| Own DNS name, with a headless Service | `db-0.db.shop.svc.cluster.local` |
| Own volume, from `volumeClaimTemplates` | `data-db-0`. It is kept when the pod is deleted, and by default also when you scale down |
| Ordered start, stop and update | `db-0` must be ready before `db-1` starts |

A StatefulSet does **not** replicate data. The database software must do that. For production data on OCI, first consider a managed database.

**Picture: a StatefulSet gives each pod an identity**

```mermaid
flowchart TB
  S["StatefulSet db"] --> P0["db-0"] & P1["db-1"] & P2["db-2"]
  P0 --- V0[("data-db-0")]
  P1 --- V1[("data-db-1")]
  P2 --- V2[("data-db-2")]
  P1 -.->|"node fails"| N["New db-1<br/>on another node"]
  N -.->|"gets the same disk"| V1
```

**How to read it**

1. Each pod has a fixed name and its own disk.
2. If `db-1` fails, the replacement is again called `db-1` and gets the same disk.
3. A Deployment would create a pod with a random name, and without a disk of its own.
4. The three disks are independent. Copying data between them is the work of the database, not of Kubernetes.

### Theory: who sits where?

The scheduler works in two steps. First it **filters**: which nodes have enough free CPU and memory, and fit all rules? Then it **scores** the remaining nodes and takes the best one. If no node is left, the pod stays `Pending`.

You can influence this:

- **nodeSelector / affinity** is a wish of the *pod*: "I want a node with a fast disk."
- **Taint** is a sign on the *node*: "Reserved." Pods stay away.
- **Toleration** is a permit of the *pod*: "I may enter the reserved area." It does not force the pod to go there.

## 3.10 Lab 3H: Labels and scheduling

> **Time:** about 25 min
>
> **What we do:** You reserve a node and place one pod on it.
>
> **Why:** Real clusters have special nodes: GPU, fast disks, licences.
>
> **How:** The *label* says what the node is. The *taint* keeps others away. The pod needs both, a selector and a permit.
>
> **You are done when:** `get pod -o wide` shows your pod on the node that you labelled.

```bash
NODE=$(kubectl get nodes -o name | grep worker | head -1 | cut -d/ -f2)    # the plain name, without "node/"
kubectl label node "$NODE" disk=fast
kubectl taint node "$NODE" team=data:NoSchedule
```

**What each line does**

- `NODE=$(kubectl get nodes -o name | grep worker | head -1 | cut -d/ -f2)`: takes the name of the first worker and stores it. Read it from left to right: list, filter, first line, part after the `/`.
- `kubectl label node "$NODE" disk=fast`: puts a note on the node.
- `kubectl taint node "$NODE" team=data:NoSchedule`: puts up a sign: no new pods without a permit.

```yaml
# scheduled.yaml
apiVersion: v1
kind: Pod
metadata:
  name: scheduled
spec:
  nodeSelector:
    disk: fast
  tolerations:
    - key: team
      operator: Equal
      value: data
      effect: NoSchedule
  containers:
    - name: c
      image: busybox:1.37
      command: ["sleep", "3600"]
```

**The important lines**

- `nodeSelector: {disk: fast}`: "I want a node with this label." It attracts the pod.
- `tolerations ... key: team, value: data`: "I may ignore this sign." It must match the taint exactly.
- `command: ["sleep", "3600"]`: keeps the container alive for an hour, so that you can look at it.

```bash
kubectl apply -f scheduled.yaml && kubectl get pod scheduled -o wide
kubectl taint node "$NODE" team=data:NoSchedule-
```

**What each line does**

- `kubectl apply -f scheduled.yaml && kubectl get pod scheduled -o wide`: creates the pod and shows on which node it is.
- `kubectl taint node "$NODE" team=data:NoSchedule-`: the minus sign at the end *removes* the taint.

| Tool | Effect |
|---|---|
| nodeSelector / node affinity | Attracts a pod to nodes with certain labels |
| Taint + toleration | Node repels pods, except those that tolerate it. A toleration permits but does not attract |
| Pod anti-affinity | Keeps replicas apart |
| topologySpreadConstraints | Spreads replicas evenly over nodes, fault domains or availability domains |

**Picture: how the scheduler chooses**

```mermaid
flowchart LR
  P["New pod<br/>needs 1 CPU, disk=fast"] --> F["Step 1: filter"]
  F --> N1["Node 1: only 0.5 CPU free"] --> X1["out"]
  F --> N2["Node 2: taint, no toleration"] --> X2["out"]
  F --> N3["Node 3: fits"] --> S["Step 2:<br/>give points"]
  F --> N4["Node 4: fits"] --> S
  S --> W["Node 4 wins"]
```

**How to read it**

1. First, all nodes that cannot work are removed. One is too full, the other is reserved.
2. Only the rest gets points, for example for free space and good distribution.
3. The pod goes to the node with the most points.
4. If **no** node survives step 1, the pod stays `Pending`, and the event lists the reason for each group of nodes.

## 3.11 Lab 3I: Break and fix

> **Time:** about 40 min
>
> **What we do:** You start three pods that are broken on purpose.
>
> **Why:** You learn more from faults than from things that work. These three are the most common ones.
>
> **How:** Look at the status, then `kubectl describe pod`, then `kubectl logs --previous`.
>
> **You are done when:** You can say the cause of each one before you open the hints.

Work out each failure before opening the hints.

```bash
kubectl run bad1 --image=nginx:nope
kubectl run bad2 --image=busybox:1.37 -- sh -c 'exit 1'
kubectl run bad3 --image=nginx:alpine --overrides='{"spec":{"containers":[{"name":"bad3","image":"nginx:alpine","resources":{"requests":{"cpu":"500"}}}]}}'
sleep 30; kubectl get pods      # the errors need some seconds to appear
```

**What each line does**

- `kubectl run bad1 --image=nginx:nope`: a version that does not exist.
- `kubectl run bad2 --image=... -- sh -c 'exit 1'`: a program that ends at once with an error.
- `kubectl run bad3 ... --overrides='...'`: `--overrides` adds YAML fields to the simple command. Here the pod asks for 500 CPUs.
- `sleep 30; kubectl get pods`: Kubernetes tries several times, so the final status needs some seconds.

<details>
<summary>Hints</summary>

- `bad1`: `ImagePullBackOff`. `describe` shows the tag was not found.
- `bad2`: `CrashLoopBackOff`. `logs --previous` and the exit code in `describe` show the process failed.
- `bad3`: `Pending`. `describe` shows `Insufficient cpu`: no node has 500 CPUs.

</details>

### How to read an error: always in this order

1. `kubectl get pods`: which state?
2. `kubectl describe pod <name>`: read the **Events** at the end.
3. `kubectl logs <name>`: what did the program say? With `--previous` for the crashed one.

| State | First thought |
|---|---|
| `Pending` | No node fits, or a disk is missing |
| `ImagePullBackOff` | Wrong image name or tag, or no permission |
| `CrashLoopBackOff` | The program starts and stops again. Read the logs |
| `Running`, but not `READY` | The readiness probe fails |
| `OOMKilled` | The memory limit is too low, or the program has a leak |

**Picture: which command comes next?**

```mermaid
flowchart TD
  A["kubectl get pods"] --> B{"State?"}
  B -->|Pending| C["describe pod:<br/>read the events"]
  B -->|ImagePullBackOff| D["describe pod:<br/>name, tag, login"]
  B -->|CrashLoopBackOff| E["logs --previous"]
  B -->|"Running, 0/1"| F["describe pod:<br/>readiness probe"]
  B -->|"Running, 1/1"| G["Look at Service<br/>and endpoints"]
```

**How to read it**

1. You always begin with the same command.
2. The state tells you where to look next. A pod that never started has no logs, so `logs` does not help for *Pending*.
3. `Running` alone is not enough. Look at the second column: `0/1` means that the pod gets no traffic.

## 3.12 A look at Helm

*Time: about 10 min*

Helm packages Kubernetes manifests as **charts** with configurable values. Several later labs use it.

```bash
helm create mychart
helm template demo ./mychart | head -40       # render only
helm install demo ./mychart --set replicaCount=2
helm upgrade demo ./mychart --set replicaCount=3
helm history demo
helm rollback demo 1
helm uninstall demo
```

**What each line does**

- `helm create mychart`: makes an example chart: templates and a file with values.
- `helm template demo ./mychart | head -40`: shows the finished YAML and changes nothing. Always look first.
- `helm install demo ./mychart --set replicaCount=2`: installs it under the name `demo`. `--set` changes one value.
- `helm upgrade demo ./mychart --set replicaCount=3`: changes the installation. Helm stores it as version 2.
- `helm history demo`, `helm rollback demo 1`: lists the versions and goes back to version 1.
- `helm uninstall demo`: removes everything that the chart created.

## Clean up

*Time: about 5 min*

```bash
kubectl config set-context --current --namespace=default
kind delete cluster --name oke-basics
```

**What each line does**

- `kubectl config set-context --current --namespace=default`: sets the default folder back.
- `kind delete cluster --name oke-basics`: deletes the three containers, and with them the whole cluster.

## Key points to remember

*Time: about 5 min*

- You declare the result. Controllers compare and correct, forever.
- The API server is the only door. etcd remembers everything.
- Pods are temporary. A Deployment keeps their number, and a Service keeps their address.
- Labels and selectors connect the objects. Most "it does not work" cases are a wrong label.
- Requests are for planning, limits are for protection.
- Readiness controls traffic. Liveness controls restarts.
- A Secret is only base64. It needs more protection.
- `get`, `describe`, `logs`: in this order.

## Skill check

*Time: about 10 min*

1. Which component is the only one that talks to etcd directly?
2. Which control plane component creates an OCI load balancer?
3. A pod is `Pending`. Which component is stuck, and which command do you run first?
4. A readiness probe fails. Is the container restarted?
5. A container uses more memory than its limit. What happens?
6. A Service has no endpoints but the pods are Running. Give two causes.
7. You add a toleration to a pod. Will it always run on the tainted node?
8. What is the difference between a Deployment and a StatefulSet?

<details>
<summary>Answers</summary>

1. kube-apiserver.
2. cloud-controller-manager.
3. The scheduler (or the autoscaler that should add a node). Run `kubectl describe pod` and read the events.
4. No. It is only removed from the Service endpoints.
5. The kernel kills it and the status shows `OOMKilled`.
6. The selector does not match the pod labels, or the pods are not Ready.
7. No. Add a nodeSelector or affinity as well.
8. A StatefulSet gives each pod a stable name, ordered rollout and its own persistent volume.

</details>

## References

- [Kubernetes concepts](https://kubernetes.io/docs/concepts/)
- [Kubernetes tutorials](https://kubernetes.io/docs/tutorials/)
- [kubectl quick reference](https://kubernetes.io/docs/reference/kubectl/quick-reference/)
- [Helm documentation](https://helm.sh/docs/)
- [OKE and Kubernetes concepts (Oracle)](https://docs.oracle.com/en-us/iaas/Content/ContEng/Concepts/contengclustersnodes.htm)
