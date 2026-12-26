# Module 3: Kubernetes Basics

**Level:** Beginner · **Cost:** Free (local cluster) · **MyLearn module covered:** 3

Previous: [Module 2: OCIR](02-container-registry-ocir.md) · [Course home](README.md) · Next: [Module 4: OKE and managed nodes](04-oke-introduction-managed-nodes.md)

## What you will be able to do

- Draw the Kubernetes architecture and explain each component
- Use `kubectl` confidently: create, inspect, debug, scale, update, roll back
- Work with Pods, Deployments, Services, ConfigMaps, Secrets, Jobs, probes and scheduling rules

You can do this whole module without an Oracle account, using a local cluster. That keeps your OCI credit for the OKE modules.

## 3.1 Why Kubernetes

One container on one server is easy. Hundreds of containers across many servers need something that places them, restarts them, connects them, updates them and scales them. Kubernetes does this by **reconciliation**: you declare the desired state, and controllers keep working to make reality match it.

## 3.2 Architecture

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

### What happens when you run `kubectl apply -f deployment.yaml`

1. The API server authenticates you, checks authorization, runs admission checks, and writes the Deployment to etcd.
2. The Deployment controller creates a ReplicaSet, which creates Pods with no node assigned.
3. The scheduler picks a node for each Pod.
4. The kubelet on that node asks CRI-O to pull the image and start the containers.
5. The CNI plugin assigns the pod IP. Readiness probes pass, and the Pod joins its Service's endpoints.

Every troubleshooting session is a matter of finding which of these steps stopped.

## 3.3 Lab 3A: Create a local cluster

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

## 3.4 Lab 3B: kubectl essentials

```bash
kubectl api-resources | head -20         # every object type, short name, API group
kubectl explain deployment.spec.strategy # built-in documentation
kubectl config get-contexts              # which cluster am I talking to?
alias k=kubectl
```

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

## 3.5 Lab 3C: Namespaces and Pods

```bash
kubectl create namespace basics
kubectl config set-context --current --namespace=basics
kubectl run nginx --image=nginx:1.29-alpine --port=80
kubectl get pod nginx -o wide
kubectl describe pod nginx
kubectl logs nginx
kubectl exec nginx -- nginx -v
kubectl delete pod nginx
kubectl get pods      # nothing recreated it
```

A **Pod** is one or more containers that share a network address and can share volumes. Nothing replaces a bare Pod when it dies, so you rarely create Pods directly.

## 3.6 Lab 3D: Deployments, scaling, updates, rollback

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

`maxUnavailable: 0` is why the broken release caused no outage: old pods stay until new ones are ready.

### Requests, limits and QoS

- **Request:** what the scheduler reserves. Too high wastes money. Too low overloads nodes.
- **Limit:** the ceiling. Exceeding the memory limit kills the container (`OOMKilled`). Exceeding the CPU limit slows it down.

| QoS class | When | Evicted |
|---|---|---|
| Guaranteed | Every container has requests equal to limits | Last |
| Burstable | Some requests or limits set | In between |
| BestEffort | None set | First |

### Probes

| Probe | Question | On failure |
|---|---|---|
| startupProbe | Has it finished starting? | Restarts the container. Holds back the other probes until it passes |
| readinessProbe | Can it take traffic now? | Removed from Service endpoints, not restarted |
| livenessProbe | Is it stuck? | Restarts the container |

A liveness probe must not check a database. If the database fails, every pod restarts and the outage gets worse.

## 3.7 Lab 3E: Services and DNS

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

Full service name: `<service>.<namespace>.svc.cluster.local`.

If a Service does not respond, check its endpoints first. Empty endpoints mean the selector does not match any *ready* pod.

## 3.8 Lab 3F: ConfigMaps and Secrets

```bash
kubectl create configmap app-config --from-literal=LOG_LEVEL=debug
kubectl create secret generic app-secret --from-literal=DB_PASSWORD='S3cret!'
kubectl get secret app-secret -o jsonpath='{.data.DB_PASSWORD}' | base64 -d; echo
```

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
      command: ["sh", "-c", "echo level=$LOG_LEVEL; cat /etc/creds/DB_PASSWORD; sleep 3600"]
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

```bash
kubectl apply -f config-demo.yaml
kubectl wait --for=condition=Ready pod/config-demo --timeout=60s
kubectl logs config-demo
```

> Base64 is encoding, not encryption. Anyone who can read the Secret can read the password. Modules [13](13-security-access-control.md) and [14](14-security-images-encryption.md) cover OCI Vault and encryption at rest.

## 3.9 Lab 3G: Other workload types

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

```bash
kubectl apply -f batch.yaml
kubectl get jobs,cronjobs,ds
kubectl logs -l job-name=pi
kubectl get pods -o wide -l app=node-agent    # one per worker
```

## 3.10 Lab 3H: Labels and scheduling

```bash
NODE=$(kubectl get nodes -o name | grep worker | head -1)
kubectl label "$NODE" disk=fast
kubectl taint "$NODE" team=data:NoSchedule
```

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

```bash
kubectl apply -f scheduled.yaml && kubectl get pod scheduled -o wide
kubectl taint "$NODE" team=data:NoSchedule-
```

| Tool | Effect |
|---|---|
| nodeSelector / node affinity | Attracts a pod to nodes with certain labels |
| Taint + toleration | Node repels pods, except those that tolerate it. A toleration permits but does not attract |
| Pod anti-affinity | Keeps replicas apart |
| topologySpreadConstraints | Spreads replicas evenly over nodes, fault domains or availability domains |

## 3.11 Lab 3I: Break and fix

Work out each failure before opening the hints.

```bash
kubectl run bad1 --image=nginx:nope
kubectl run bad2 --image=busybox:1.37 -- sh -c 'exit 1'
kubectl run bad3 --image=nginx:alpine --overrides='{"spec":{"containers":[{"name":"bad3","image":"nginx:alpine","resources":{"requests":{"cpu":"500"}}}]}}'
kubectl get pods
```

<details>
<summary>Hints</summary>

- `bad1`: `ImagePullBackOff`. `describe` shows the tag was not found.
- `bad2`: `CrashLoopBackOff`. `logs --previous` and the exit code in `describe` show the process failed.
- `bad3`: `Pending`. `describe` shows `Insufficient cpu`: no node has 500 CPUs.

</details>

## 3.12 A look at Helm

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

## Clean up

```bash
kubectl config set-context --current --namespace=default
kind delete cluster --name oke-basics
```

## Skill check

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
