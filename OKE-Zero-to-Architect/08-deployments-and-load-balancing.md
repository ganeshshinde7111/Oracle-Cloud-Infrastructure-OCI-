# Module 8: Deploying Applications and Load Balancing

**Level:** Intermediate to advanced · **Cost:** Load balancers are billed per hour and by bandwidth. MySQL and GPU labs are the most expensive in the course. One 10 Mbps load balancer fits Always Free · **MyLearn module covered:** 8

Previous: [Module 7: Self-managed nodes](07-self-managed-nodes.md) · [Course home](README.md) · Next: [Module 9: Storage](09-storage.md)

> **Before you start.** You need: the cluster from Lab 4B. For Lab 8B also your images `1.0` and `2.0` in the registry (Module 2).
>
> First load your settings with `source ~/oke-course/env.sh`. Quick check: `kubectl get nodes; echo "$IMAGE"`. If something is missing, see [Come back after a break](00-setup-accounts-and-cost.md#08-come-back-after-a-break).

## Learning objectives

After this module you can:

- Deploy a multi-tier application and private images from OCIR
- Control pod placement with labels
- Choose between OCI load balancers, network load balancers, ingress and Gateway API, and configure each
- Provision a MySQL DB System from Kubernetes, and run Arm and GPU workloads

Start every session with:

```bash
source ~/oke-course/env.sh && kubectl get nodes
```

**What each line does**

- `source ~/oke-course/env.sh && kubectl get nodes`: loads your settings and checks that you still reach the cluster. If this fails, do not continue. Go to Module 5.

> **Use full image names.** From Kubernetes 1.34, OKE nodes reject short names such as `nginx`. Write `docker.io/library/nginx:alpine`.

## Time plan

**Total time.** First round: **3 h 25 min** in 3 sessions · Second round: **+1 h 15 min** · Labs with extra cost: **+4 h 30 min**

| Part | Time | Round | Session |
|---|---|---|---|
| Start from zero | 15 min | First | 1 |
| 8.1 Lab 8A: Multi-tier application | 40 min | First | 1 |
| 8.2 Lab 8B: Pull a private image from OCIR | 40 min | First | 2 |
| 8.3 Lab 8C: Placement with labels | 20 min | First | 2 |
| 8.4 Choosing how to expose an application | 5 min | First | 2 |
| 8.5 Lab 8D: Service of type LoadBalancer | 40 min | First | 3 |
| 8.6 Lab 8E: TLS at the load balancer | 25 min | First | 3 |
| 8.7 Lab 8F: Network load balancer | 15 min | Second |  |
| 8.8 Lab 8G: OCI Native Ingress Controller | 1 h 15 min | Extra cost |  |
| 8.9 Lab 8H: Gateway API with Envoy Gateway | 45 min | Second |  |
| 8.10 Lab 8I: OCI Service Operator and MySQL DB System | 2 h | Extra cost |  |
| 8.11 Arm workloads | 15 min | Second |  |
| 8.12 Lab 8J: GPU workloads | 1 h 15 min | Extra cost |  |
| Key points to remember | 5 min | First | 3 |
| Skill check | 10 min | First | 3 |
| Clean up | 5 min | First | 3 |

The times are estimates for a first try. [How to use them](README.md#how-much-time-you-need).

## Start from zero

*Time: about 15 min*

**Before this module:** Deployment and Service ([Module 3](03-kubernetes-basics.md)), load balancer, TLS and HTTP ([Foundation 1](00-1-foundations-computers-linux-networks.md)).

### The problem

Your application runs in pods with private addresses. Customers sit at home with a browser. How do they come in: safely, by name, and without going to a broken pod?

### The idea: four doors

| Door | Comparison | Works with | Use |
|---|---|---|---|
| **Load Balancer** (layer 7 or 4) | A receptionist who can open the letter and read it | HTTP, HTTPS, TCP | Normal websites |
| **Network Load Balancer** (layer 4) | A sorter who only reads the envelope. Very fast | TCP, UDP | Games, databases, very high traffic |
| **Ingress** | One reception for many companies in the building | HTTP, HTTPS | Many websites, one address |
| **Gateway API** | The modern form of Ingress, with clear roles for platform team and application team | HTTP and more | New projects |

**What do layer 4 and layer 7 mean?** The network is described in layers. *Layer 4* knows only addresses and ports. *Layer 7* understands the content, such as the web address `/cart`. So only a layer 7 device can send `/api` to one service and `/shop` to another.

### New words

| Word | Meaning |
|---|---|
| **Listener** | The port on which the load balancer waits |
| **Backend set** | The group of targets behind it |
| **Health check** | A small question again and again: "are you alive?" |
| **TLS termination** | The place where encryption ends. Often the load balancer |
| **Annotation** | A note in the metadata of an object. On OKE you use it to give wishes to the load balancer |
| **Controller** | A program that sees an object, such as an Ingress, and makes it real |
| **Ingress controller** | You must install one. An Ingress object alone does nothing |
| **Operator** | A controller that knows how to run a special product, for example a database |
| **CRD** | Custom resource definition. It teaches Kubernetes a new object type, for example `MySqlDbSystem` |
| **Service mesh (Istio)** | Small proxies between services, for encryption and traffic rules |

### The way of one request

```mermaid
flowchart LR
  U["Browser"] --> D["DNS name"] --> L["OCI Load Balancer<br/>public subnet"]
  L --> I["Ingress or Gateway<br/>looks at host and path"]
  I -->|/shop| S1["Service shop"] --> P1["Pods"]
  I -->|/api| S2["Service api"] --> P2["Pods"]
```

The controller creates the load balancer for you, from a few lines of YAML. In Foundation 2 you did this work by hand.

**Picture: two kinds of load balancer**

```mermaid
flowchart TB
  subgraph L7["Load Balancer, layer 7"]
    direction LR
    A1["GET /shop"] --> B1["Opens the request,<br/>reads the path"] --> C1["Service shop"]
    A2["GET /api"] --> B1 --> C2["Service api"]
  end
  subgraph L4["Network Load Balancer, layer 4"]
    direction LR
    D1["Packet to port 443"] --> E1["Reads only address<br/>and port"] --> F1["One backend"]
  end
  L7 ~~~ L4
```

**How to read it**

1. Above, the device understands HTTP. So it can send two paths to two services.
2. For this it must open the encryption. TLS normally ends here.
3. Below, the device does not look inside. It is faster, works with every TCP and UDP protocol, and can leave the encryption closed.
4. Question to choose: must somebody *read* the request, or only pass it on?

**Animation: a user request reaches a pod on OKE**

Follow two requests from the internet to different pods.

![Animation: A user request reaches a pod on OKE](images/request.gif)

<details>
<summary>The steps as text</summary>

1. The user opens https://shop.example.com/shop. Only the load balancer is public.
2. The load balancer ends TLS and passes the request to a healthy backend.
3. The gateway reads the path. /shop belongs to the shop pods.
4. The answer goes back the same way.
5. The next request asks for /api. Same address, but other pods.

</details>

### Private images

A private image needs a login. In Kubernetes this login is stored in a Secret, and the pod names it as `imagePullSecrets`. Without it you see `ImagePullBackOff`.

## 8.1 Lab 8A: Multi-tier application

> **Time:** about 40 min, and 5 min of it is waiting
>
> **What we do:** You run a real application with two parts: the website WordPress and its database MySQL.
>
> **Why:** Almost every business application has this form. You see how the parts find each other and where passwords live.
>
> **How:** One file describes both parts and a Service for each. The website finds the database by the name `mysql`.
>
> **You are done when:** The setup page of WordPress opens at `http://localhost:8080`.

WordPress (web tier) and MySQL (data tier), connected by service name. Storage is temporary here. Module 9 makes it persistent.

```bash
kubectl create namespace shop
kubectl -n shop create secret generic mysql-auth \
  --from-literal=root="$(openssl rand -base64 18)" --from-literal=app="$(openssl rand -base64 18)"
```

**What each line does**

- `kubectl create namespace shop`: a separate place for this application.
- `kubectl -n shop create secret generic mysql-auth ...`: stores two passwords, one for the administrator and one for the application.
- `openssl rand -base64 18`: makes a random password. You never see or type it, so it cannot end up in a file.

```yaml
# shop.yaml
apiVersion: v1
kind: Service
metadata: {name: mysql, namespace: shop}
spec:
  clusterIP: None
  selector: {app: mysql}
  ports: [{port: 3306}]
---
apiVersion: apps/v1
kind: StatefulSet
metadata: {name: mysql, namespace: shop}
spec:
  serviceName: mysql
  replicas: 1
  selector:
    matchLabels: {app: mysql}
  template:
    metadata:
      labels: {app: mysql}
    spec:
      containers:
        - name: mysql
          image: docker.io/library/mysql:8.4
          env:
            - name: MYSQL_ROOT_PASSWORD
              valueFrom: {secretKeyRef: {name: mysql-auth, key: root}}
            - {name: MYSQL_DATABASE, value: wordpress}
            - {name: MYSQL_USER, value: wordpress}
            - name: MYSQL_PASSWORD
              valueFrom: {secretKeyRef: {name: mysql-auth, key: app}}
          ports: [{containerPort: 3306}]
          resources:
            requests: {cpu: 200m, memory: 768Mi}
            limits: {memory: 1Gi}
          readinessProbe:
            tcpSocket: {port: 3306}
          volumeMounts: [{name: data, mountPath: /var/lib/mysql}]
      volumes: [{name: data, emptyDir: {}}]
---
apiVersion: v1
kind: Service
metadata: {name: web, namespace: shop}
spec:
  selector: {app: web}
  ports: [{port: 80, targetPort: 80}]
---
apiVersion: apps/v1
kind: Deployment
metadata: {name: web, namespace: shop}
spec:
  replicas: 1
  selector:
    matchLabels: {app: web}
  template:
    metadata:
      labels: {app: web}
    spec:
      containers:
        - name: wordpress
          image: docker.io/library/wordpress:php8.3-apache
          env:
            - {name: WORDPRESS_DB_HOST, value: mysql}
            - {name: WORDPRESS_DB_NAME, value: wordpress}
            - {name: WORDPRESS_DB_USER, value: wordpress}
            - name: WORDPRESS_DB_PASSWORD
              valueFrom: {secretKeyRef: {name: mysql-auth, key: app}}
          ports: [{containerPort: 80}]
          resources:
            requests: {cpu: 100m, memory: 256Mi}
            limits: {memory: 512Mi}
          readinessProbe:
            tcpSocket: {port: 80}
```

**The important lines**

- `clusterIP: None`: a Service without its own address. The name `mysql` leads directly to the pod
- `selector: {app: mysql}`: the Service finds its pod by this label. It must be the same as `labels` in the template
- `kind: StatefulSet`: for programs with data. The pod always has the same name, `mysql-0`
- `secretKeyRef: {name: mysql-auth, key: root}`: takes the password from the Secret that you made in step 1. The file itself contains no password
- `WORDPRESS_DB_HOST, value: mysql`: tells the website where the database is: the name of the Service
- `readinessProbe: tcpSocket`: the pod gets visitors only when its port answers
- `volumes ... emptyDir: {}`: a folder that is deleted together with the pod. **The data is not safe yet.** Module 9 changes this

```bash
kubectl apply -f shop.yaml
kubectl -n shop get pods -w
kubectl -n shop port-forward svc/web 8080:80      # open http://localhost:8080
```

**What each line does**

- `kubectl apply -f shop.yaml`: creates both Services, the database and the website.
- `kubectl -n shop get pods -w`: wait until both are `1/1`. Then press Ctrl+C.
- `kubectl -n shop port-forward svc/web 8080:80`: a tunnel from your computer to the Service. It is good for tests, and it ends with Ctrl+C.

**Think:** the web tier finds the database only by the name `mysql`. Delete the MySQL pod and see what is lost. That is why Module 9 matters.

### Why the manifest looks like this

| Choice | Reason |
|---|---|
| **StatefulSet** for MySQL | Stable name and its own volume |
| **Headless Service** (`clusterIP: None`) for MySQL | DNS returns the pod's own address, because a database is not load balanced |
| **Deployment** for WordPress | Its pods are interchangeable and can be scaled |
| **Secret** for passwords | The same value is used by both tiers, and is not in the YAML |

A normal three-tier design on OKE is: load balancer in a public subnet, application pods in a private pod subnet, database in a separate private subnet. Only the load balancer is public.

## 8.2 Lab 8B: Pull a private image from OCIR

> **Time:** about 40 min, and 5 min of it is waiting
>
> **What we do:** You run your own image from the private registry, update it, and go back.
>
> **Why:** A private image is the normal case in every company, and `ImagePullBackOff` is the most common first error.
>
> **How:** You store the login as a Secret, and the pod names it.
>
> **You are done when:** The rollout ends for version 2.0, and the undo works.

Kubernetes needs a registry secret, in the **same namespace** as the pod.

```bash
kubectl create namespace demo
```

**Run the next line alone**, and answer both questions. You see nothing while you type the token:

```bash
read -rp "OCIR username (without the namespace): " OCIR_USER; read -rsp "Auth token: " OCIR_TOKEN; echo
```

Then go on:

```bash
kubectl -n demo create secret docker-registry ocirsecret \
  --docker-server="$OCIR_HOST" --docker-username="$OCIR_NS/$OCIR_USER" --docker-password="$OCIR_TOKEN"
unset OCIR_TOKEN
```

**What each line does**

- `kubectl create namespace demo`: the place for your own application.
- `read -rp ... OCIR_USER`, `read -rsp ... OCIR_TOKEN`: asks for the login. `-s` hides what you type.
- `kubectl -n demo create secret docker-registry ocirsecret ...`: a special kind of Secret for registry logins.
- `unset OCIR_TOKEN`: removes the token from the memory of the terminal.

```yaml
# demo.yaml: replace IMAGE_PLACEHOLDER using the command below
apiVersion: apps/v1
kind: Deployment
metadata: {name: demo, namespace: demo}
spec:
  replicas: 2
  selector:
    matchLabels: {app: demo}
  template:
    metadata:
      labels: {app: demo}
    spec:
      imagePullSecrets: [{name: ocirsecret}]
      securityContext:
        runAsNonRoot: true
        seccompProfile: {type: RuntimeDefault}
      containers:
        - name: demo
          image: IMAGE_PLACEHOLDER:1.0
          ports: [{containerPort: 8080}]
          securityContext:
            allowPrivilegeEscalation: false
            capabilities: {drop: [ALL]}
          resources:
            requests: {cpu: 50m, memory: 64Mi}
            limits: {memory: 128Mi}
          readinessProbe:
            httpGet: {path: /healthz, port: 8080}
          livenessProbe:
            httpGet: {path: /healthz, port: 8080}
            initialDelaySeconds: 10
---
apiVersion: v1
kind: Service
metadata: {name: demo, namespace: demo}
spec:
  selector: {app: demo}
  ports: [{port: 80, targetPort: 8080}]
```

**The important lines**

- `imagePullSecrets: [{name: ocirsecret}]`: which login the node uses to download the image.
- `runAsNonRoot: true`: Kubernetes refuses to start the image as root.
- `allowPrivilegeEscalation: false`, `drop: [ALL]`: the program cannot get more rights later.
- `readinessProbe`: "may it get visitors?" If not, the Service leaves this pod out.
- `livenessProbe`: "is it still alive?" If not, the container is started again.
- `IMAGE_PLACEHOLDER:1.0`: a dummy. The next command puts in your real address.

```bash
sed "s#IMAGE_PLACEHOLDER#$IMAGE#" demo.yaml | kubectl apply -f -
kubectl -n demo rollout status deploy/demo
# Rolling update and rollback
kubectl -n demo set image deploy/demo demo="$IMAGE:2.0" && kubectl -n demo rollout status deploy/demo
kubectl -n demo rollout undo deploy/demo
```

**What each line does**

- `sed "s#IMAGE_PLACEHOLDER#$IMAGE#" demo.yaml | kubectl apply -f -`: replaces the dummy and sends the result to the cluster. `-f -` means "read from the pipe". The file itself stays unchanged.
- `kubectl -n demo rollout status deploy/demo`: waits until both pods are ready.
- `kubectl -n demo set image deploy/demo demo="$IMAGE:2.0" && ...`: the update. `demo=` is the name of the *container*.
- `kubectl -n demo rollout undo deploy/demo`: back to version 1.0.

To avoid repeating `imagePullSecrets`, attach the secret to the service account: `kubectl -n demo patch sa default -p '{"imagePullSecrets":[{"name":"ocirsecret"}]}'`.

In production, use a dedicated OCI user that has only `read repos`, and rotate its token.

### What happens when a node pulls an image

The kubelet looks at `imagePullPolicy`. `IfNotPresent` uses an image that is already on the node. `Always` asks the registry every time, and is the default for the tag `latest`. For a private registry, it uses the secrets named in `imagePullSecrets`, then those of the service account.

| Part of the secret | Value for OCIR |
|---|---|
| Server | Exactly the same host as in the image name, here `$OCIR_HOST` (`ocir.<region>.oci.oraclecloud.com`). If the image name uses the older `<region>.ocir.io`, use that one |
| User name | `<namespace>/<user>`, or `<namespace>/<domain>/<user>` when the user is in an identity domain |
| Password | An **auth token**, not the Console password |
| Policy | The user's group needs `read repos` |

A public repository needs no secret. A secret works only in its own namespace.

**Picture: a private image is pulled**

```mermaid
sequenceDiagram
  participant K as kubelet
  participant S as Secret in the namespace
  participant R as OCIR
  K->>S: Which login for this registry?
  S-->>K: User name and auth token
  K->>R: Login, then: give me demo:1.0
  R->>R: May this user read the repository?
  R-->>K: Layers that the node does not have yet
  K->>K: Start the container
```

**How to read it**

1. The *node* pulls the image, but it uses the login from the namespace of the *pod*.
2. If the Secret is in another namespace, step 1 finds nothing, and OCIR refuses.
3. OCIR then checks the policy of this user.
4. Only missing layers are transferred. So the second start on the same node is much quicker.

## 8.3 Lab 8C: Placement with labels

> **Time:** about 20 min
>
> **What we do:** You decide on which nodes pods may run.
>
> **Why:** One node or one data centre can fail. Good placement keeps the application alive.
>
> **How:** OKE labels each node with its place. Your pod uses these labels.
>
> **You are done when:** You can say for each node in which domain it is.

OKE adds these labels to nodes:

| Label | Value | Use |
|---|---|---|
| `topology.kubernetes.io/zone` | Short availability domain name, for example `AP-MUMBAI-1-AD-1`, `US-ASHBURN-AD-1`, `PHX-AD-1` | Spread across ADs |
| `oci.oraclecloud.com/fault-domain` | `FAULT-DOMAIN-1` to `-3` | Spread in a single-AD region |
| `node.kubernetes.io/exclude-from-external-load-balancers` | You add it | Remove a node from load balancer backend sets |

```bash
kubectl get nodes -L topology.kubernetes.io/zone,oci.oraclecloud.com/fault-domain
```

**What each line does**

- `kubectl get nodes -L <label>,<label>`: shows two labels as extra columns: the availability domain (`zone`) and the fault domain.

> **The zone label has special cases.** Normally the value is the region and domain, such as `AP-MUMBAI-1-AD-1`. The older regions Phoenix and Ashburn use `PHX-AD-1` and `US-ASHBURN-AD-1`. Copy the value from your own nodes and do not guess it.

### The scheduling tools compared

| Tool | Says | Strength |
|---|---|---|
| `nodeSelector` | Only nodes with this label | Hard |
| Node affinity | The same, with operators such as `In` and `NotIn` | Hard or preferred |
| Pod affinity and anti-affinity | Near to, or away from, other pods | Hard or preferred |
| Topology spread | Keep the numbers equal between domains | Hard or preferred |
| Taint and toleration | The **node** refuses pods without permission | Hard |

A toleration does not attract a pod. For a reserved pool you need both: a taint to keep others out, and a selector to bring the right pods in.

**Use case 1, pin to a location:**

```yaml
# pin.yaml
apiVersion: v1
kind: Pod
metadata: {name: pinned, namespace: demo}
spec:
  nodeSelector:
    oci.oraclecloud.com/fault-domain: FAULT-DOMAIN-1
  containers:
    - {name: web, image: "docker.io/library/nginx:alpine"}
```

**The important lines**

- `nodeSelector ... fault-domain: FAULT-DOMAIN-1`: this pod runs only on nodes in this fault domain. If there is none, it stays `Pending`.
- `name: pinned`: this is a single pod, so nothing makes it again. Delete it before you drain a node.

**Use case 2, spread for availability** (add to a pod template):

```yaml
# fragment
topologySpreadConstraints:
  - maxSkew: 1
    topologyKey: oci.oraclecloud.com/fault-domain
    whenUnsatisfiable: ScheduleAnyway
    labelSelector:
      matchLabels: {app: demo}
```

**The important lines**

- `topologyKey ... fault-domain`: count the pods in each fault domain.
- `maxSkew: 1`: the numbers may differ by one at most.
- `whenUnsatisfiable: ScheduleAnyway`: if it is not possible, start the pod anyway. `DoNotSchedule` would be strict.

**Use case 3, keep a node out of load balancers**, for example before maintenance:

```bash
kubectl label node <node> node.kubernetes.io/exclude-from-external-load-balancers=true
kubectl label node <node> node.kubernetes.io/exclude-from-external-load-balancers-   # undo
```

**What each line does**

- `kubectl label node <node> node.kubernetes.io/exclude-from-external-load-balancers=true`: the load balancer no longer sends traffic to this node. Its pods still run.
- `node.kubernetes.io/exclude-from-external-load-balancers-`: the minus sign at the end removes the label.

## 8.4 Choosing how to expose an application

*Time: about 5 min*

```mermaid
flowchart TD
  A["Who calls it?"] -->|Only pods| B["ClusterIP"]
  A -->|VCN or internet| C{"HTTP routing by host or path?"}
  C -->|No, TCP/UDP or lowest latency| D["Service type LoadBalancer<br/>Network Load Balancer"]
  C -->|No, HTTP/TLS at one port| E["Service type LoadBalancer<br/>OCI Load Balancer"]
  C -->|Yes| F{"Which API?"}
  F -->|"OCI features: WAF, Certificates"| G["OCI Native Ingress Controller"]
  F -->|"Portable, newer standard"| H["Gateway API<br/>Envoy Gateway or Istio"]
```

| | OCI Load Balancer (LB) | Network Load Balancer (NLB) |
|---|---|---|
| Layer | 7 and 4 (proxy) | 3 and 4 (pass-through) |
| Protocols | HTTP, HTTPS, TCP, HTTP/2 | TCP, UDP |
| TLS termination | Yes | No |
| Bandwidth | You set minimum and maximum | Scales automatically |
| Client source IP | In a header, or proxy protocol | Can be preserved |

### More differences

| | LB | NLB |
|---|---|---|
| Works as | Proxy. It ends the client connection and opens a new one | Pass-through. Packets go on to the backend |
| Protocols, in full | HTTP, HTTPS, HTTP/2, gRPC, TCP | TCP, UDP, ICMP |
| Bandwidth range | 10 to 8,000 Mbps | No setting |
| Policies | Round robin, least connections, IP hash | Hash of two, three or five values (IP, port, protocol) |
| Session persistence | Cookies | Hash of the source |
| Proxy protocol | Versions 1 and 2 | Version 2 |
| Web application firewall | Yes | No |
| Typical use | Web sites and APIs | Very high connection numbers, UDP, games, databases, TLS to the pod |

Old **fixed shapes** (100Mbps, 400Mbps and so on) have reached end of life for new load balancers. Always use `flexible`.

A single LB per service gets expensive. Ingress or Gateway API lets many applications share one.

## 8.5 Lab 8D: Service of type LoadBalancer

> **Time:** about 40 min, and 5 min of it is waiting
>
> **What we do:** You give your application a public address.
>
> **Why:** Until now, only people inside the cluster could use it.
>
> **How:** A Service of type `LoadBalancer` makes OKE order an OCI load balancer for you.
>
> **You are done when:** `curl` to the public address shows answers from two different pods.

The two shape annotations set the bandwidth range. `10` and `10` is the smallest and cheapest, and fits Always Free. For a real application use a low minimum and a higher maximum, for example `"10"` and `"400"`: you always pay for the minimum, and for extra bandwidth only when it is used.

```yaml
# demo-lb.yaml
apiVersion: v1
kind: Service
metadata:
  name: demo-lb
  namespace: demo
  annotations:
    oci.oraclecloud.com/load-balancer-type: "lb"
    service.beta.kubernetes.io/oci-load-balancer-shape: "flexible"
    service.beta.kubernetes.io/oci-load-balancer-shape-flex-min: "10"
    service.beta.kubernetes.io/oci-load-balancer-shape-flex-max: "10"
spec:
  type: LoadBalancer
  selector: {app: demo}
  ports: [{name: http, port: 80, targetPort: 8080}]
```

**The important lines**

- `type: LoadBalancer`: this line orders the load balancer, and starts the cost.
- `oci.oraclecloud.com/load-balancer-type: "lb"`: the kind that understands HTTP. `nlb` would be the network kind.
- `shape-flex-min`, `shape-flex-max`: the bandwidth in Mbps.
- `port: 80, targetPort: 8080`: visitors use port 80, and the program in the pod listens on 8080.

```bash
kubectl apply -f demo-lb.yaml
kubectl -n demo get svc demo-lb -w                     # wait for EXTERNAL-IP
LB_IP=$(kubectl -n demo get svc demo-lb -o jsonpath='{.status.loadBalancer.ingress[0].ip}')
for i in 1 2 3 4; do curl -s "http://$LB_IP"; done     # two different host names
```

**What each line does**

- `kubectl apply -f demo-lb.yaml`: sends the wish. The controller now calls the OCI API.
- `kubectl -n demo get svc demo-lb -w`: `EXTERNAL-IP` shows `<pending>` at first. Ctrl+C when an address appears.
- `LB_IP=$(kubectl ... -o jsonpath='...')`: stores the address.
- `for i in 1 2 3 4; do curl ...; done`: calls the page four times. Different names show that the load is shared.

Open the load balancer in the Console and find its listener, backend set and health check. The backends are **nodes at a NodePort**.

**Never edit this load balancer in the Console.** The controller overwrites your change. Change the manifest instead.

### Who creates what

The **cloud controller manager** in the control plane watches services. For a `LoadBalancer` service it creates:

| Object | From |
|---|---|
| Load balancer | Annotations: type, shape, subnet, NSGs |
| Listener | One for each entry in `spec.ports` |
| Backend set | One for each port, with a policy and health check |
| Backends | The nodes, or the pods |
| Security rules | According to the management mode |

When you delete the service, all of this is deleted. If you delete the *cluster* first, the load balancer can stay behind and cost money.

### Common variations

| Need | Annotation |
|---|---|
| Private (internal) LB | `service.beta.kubernetes.io/oci-load-balancer-internal: "true"` |
| Choose the subnet | `service.beta.kubernetes.io/oci-load-balancer-subnet1: "<subnet-ocid>"` |
| Attach NSGs to the LB | `oci.oraclecloud.com/oci-network-security-groups: "<nsg-ocid>"` |
| Balancing policy | `oci.oraclecloud.com/loadbalancer-policy: "LEAST_CONNECTIONS"` |
| Only some nodes as backends | `oci.oraclecloud.com/node-label-selector: "pool=main"` |
| Idle timeout | `service.beta.kubernetes.io/oci-load-balancer-connection-idle-timeout: "300"` |
| Who manages security rules | `oci.oraclecloud.com/security-rule-management-mode: "SL-All"`, `"SL-Frontend"`, `"NSG"` or `"None"` |
| Stay with a fixed public address | `oci.oraclecloud.com/reserved-ips: "203.0.113.10"`. Create the reserved IP first |
| Listener protocol | `service.beta.kubernetes.io/oci-load-balancer-backend-protocol: "HTTP"`. Also `TCP`, `HTTP2`, `GRPC` |
| Health check values | `service.beta.kubernetes.io/oci-load-balancer-health-check-retries`, `-interval` and `-timeout`. Times are in milliseconds |
| Client address in TCP mode | `service.beta.kubernetes.io/oci-load-balancer-connection-proxy-protocol-version: "2"`. The application must understand it |
| Fixed private address (internal LB or NLB) | `oci.oraclecloud.com/reserved-private-ips`. Kubernetes 1.32 and later. Create the reserved private IP first |
| Limit connections to the backends | `oci-load-balancer.oraclecloud.com/backendset-backend-max-connections: "<value>"` |
| Create in another compartment | `oci.oraclecloud.com/compartment-id: "<ocid>"` |
| Tags for cost reports | `oci.oraclecloud.com/initial-freeform-tags-override: '{"team":"shop"}'` |
| Zero trust packet routing | `oci.oraclecloud.com/security-attributes` |

An NLB often uses its own prefix, `oci-network-load-balancer.oraclecloud.com/`. For example, a private NLB needs `oci-network-load-balancer.oraclecloud.com/internal: "true"`. The [annotation summary](https://docs.oracle.com/en-us/iaas/Content/ContEng/Tasks/contengcreatingloadbalancer_topic-Summaryofannotations.htm) lists all of them for both types.

**Faster failover with an NLB.** With `oci-network-load-balancer.oraclecloud.com/is-instant-failover-enabled: "true"`, existing traffic moves to a healthy backend when the current one becomes unhealthy.

### Security rule management in detail

| Mode | OKE writes rules | Your work |
|---|---|---|
| `SL-All` | In the security lists of the load balancer **and** node subnets | None. Terraform may undo the changes |
| `SL-Frontend` | Only in the load balancer subnet's list | Node rules |
| `NSG` | In a new front-end NSG, and in the back-end NSG that you name | Put the nodes into the back-end NSG |
| `None` | Nothing | All rules |

`NSG` mode needs a policy, because the **cluster** acts as the caller:

```text
Allow any-user to manage network-security-groups in compartment oke-course where all {request.principal.type='cluster', request.principal.compartment.id='<compartment-ocid>'}
Allow any-user to manage vcns in compartment oke-course where all {request.principal.type='cluster', request.principal.compartment.id='<compartment-ocid>'}
Allow any-user to manage virtual-network-family in compartment oke-course where all {request.principal.type='cluster', request.principal.compartment.id='<compartment-ocid>'}
```

### Sticky sessions

An LB can keep a user on the same backend with a cookie. Use one of the two methods, never both:

| Method | Annotation | Cookie from |
|---|---|---|
| Application cookie | `oci-load-balancer.oraclecloud.com/session-persistence-config: '{"cookieName":"APPSESS","disableFallback":true}'` | Your application |
| Load balancer cookie | `oci-load-balancer.oraclecloud.com/lb-cookie-session-persistence-config` | The load balancer |

Better design: keep sessions in a cache or database, so any pod can answer.

`"NSG"` is the best choice for production. OKE then creates a front-end NSG, and with `oci.oraclecloud.com/oci-backend-network-security-group` it also manages the node side. You can also give the **cluster** a default backend NSG. Then not every Service needs its own annotation, and a Service can still choose another one.

### externalTrafficPolicy

| Value | Behaviour |
|---|---|
| `Cluster` (default) | Any node forwards to any pod. Even spread, but an extra hop and the source IP is lost |
| `Local` | Only nodes with a ready pod receive traffic. Keeps the source IP with an NLB |

**Picture: Cluster or Local?**

```mermaid
flowchart TB
  subgraph C["externalTrafficPolicy: Cluster"]
    direction LR
    CL["Load balancer"] --> CN1["Node 1<br/>no pod"] -->|"second hop"| CP["Pod on node 2"]
    CL --> CN2["Node 2"] --> CP
  end
  subgraph L["externalTrafficPolicy: Local"]
    direction LR
    LL["Load balancer"] -.-x|"health check fails"| LN1["Node 1<br/>no pod"]
    LL --> LN2["Node 2"] --> LP["Pod on node 2<br/>sees the client address"]
  end
  C ~~~ L
```

**How to read it**

1. **Above:** every node accepts traffic and passes it on if it has no pod itself. This is simple, but costs a second hop, and the node usually replaces the client address.
2. **Below:** only nodes with a pod take part. The hop disappears, and the client address stays.
3. The danger below: with one pod on node 2 and five on node 3, both *nodes* get the same share. So the single pod works five times as much.

### Pods as backends

Normally traffic goes from the load balancer to a **node port**, and from there to a pod. That is an extra hop, and the load balancer checks the health of nodes, not of pods. With VCN-native networking and Kubernetes 1.30 or later, the load balancer can send traffic **directly to pods**:

```yaml
# demo-pods-lb.yaml
apiVersion: v1
kind: Service
metadata:
  name: demo-pods-lb
  namespace: demo
  annotations:
    oci.oraclecloud.com/load-balancer-type: "lb"
    oci.oraclecloud.com/security-rule-management-mode: "None"
    service.beta.kubernetes.io/oci-load-balancer-shape: "flexible"
    service.beta.kubernetes.io/oci-load-balancer-shape-flex-min: "10"
    service.beta.kubernetes.io/oci-load-balancer-shape-flex-max: "100"
    oci-load-balancer.oraclecloud.com/health-check: '{"protocol":"HTTP","port":8080,"urlPath":"/healthz","returnCode":200,"retries":2,"timeoutInMillis":5000}'
spec:
  type: LoadBalancer
  allocateLoadBalancerNodePorts: false
  selector: {app: demo}
  ports: [{name: http, port: 80, targetPort: 8080}]
```

**The important lines**

- `health-check: '{...}'`: the load balancer asks each **pod** directly at `/healthz`.
- `allocateLoadBalancerNodePorts: false`: no port is opened on the nodes, because the traffic goes straight to the pods.
- `security-rule-management-mode: "None"`: OKE does not change firewall rules here. Those from Lab 4B already allow the traffic.

```bash
kubectl apply -f demo-pods-lb.yaml
kubectl -n demo get pods -o wide       # compare these addresses with the backends in the Console
kubectl -n demo delete svc demo-pods-lb
```

**What each line does**

- `kubectl apply -f demo-pods-lb.yaml`: creates the second load balancer.
- `kubectl -n demo get pods -o wide`: the addresses in the column `IP` must be the same as the backends in the Console.
- `kubectl -n demo delete svc demo-pods-lb`: deletes the Service and with it the paid load balancer.

| Rule | Detail |
|---|---|
| Rules | The load balancer subnet must reach the **pod** subnet on the container port. Security list management for back ends does not work here |
| Size | At most 512 backends |
| NLB | Use `oci-network-load-balancer.oraclecloud.com/health-check` |
| Benefit | One hop less, even balancing, and exact health checks |

## 8.6 Lab 8E: TLS at the load balancer

> **Time:** about 25 min
>
> **What we do:** You switch on HTTPS.
>
> **Why:** Without it, everybody on the way can read passwords.
>
> **How:** You put the certificate in a Secret, and tell the load balancer to use it on port 443.
>
> **You are done when:** `curl -k https://...` gives the same answer as HTTP.

```bash
openssl req -x509 -nodes -days 30 -newkey rsa:2048 -keyout tls.key -out tls.crt \
  -subj "/CN=demo.example.com" -addext "subjectAltName=DNS:demo.example.com"
kubectl -n demo create secret tls demo-tls --cert=tls.crt --key=tls.key
kubectl -n demo annotate svc demo-lb \
  service.beta.kubernetes.io/oci-load-balancer-ssl-ports="443" \
  service.beta.kubernetes.io/oci-load-balancer-tls-secret="demo-tls"
kubectl -n demo patch svc demo-lb --type=json \
  -p '[{"op":"add","path":"/spec/ports/-","value":{"name":"https","port":443,"targetPort":8080}}]'
curl -k "https://$LB_IP"
```

**What each line does**

- `openssl req -x509 ... -addext "subjectAltName=..."`: a test certificate for `demo.example.com`, as in Lab F3-B.
- `kubectl -n demo create secret tls demo-tls --cert=... --key=...`: stores both files as a Secret of the kind `tls`.
- `kubectl -n demo annotate svc demo-lb ...`: two notes for the controller: which port uses TLS, and which Secret has the certificate.
- `kubectl -n demo patch svc demo-lb --type=json -p '[{"op":"add",...}]'`: adds port 443 to the list of ports. The `/-` at the end of the path means "at the end of the list".
- `curl -k "https://$LB_IP"`: tests it. `-k` accepts the certificate that nobody has checked. Never use this in production.

From Kubernetes 1.37 the TLS secret must be in the same namespace as the service. `-k` is needed because the certificate is self-signed.

### Three places to end TLS

| Design | Client to LB | LB to pod | How |
|---|---|---|---|
| **Termination** | Encrypted | Plain, inside your VCN | The lab above |
| **End to end** | Encrypted | Encrypted again | Also set `service.beta.kubernetes.io/oci-load-balancer-tls-backendset-secret` |
| **Pass-through** | Encrypted | The same connection | NLB, or an LB with a TCP listener. The pod owns the certificate |

**Certificates from the OCI Certificates service** renew without a Kubernetes secret. A ConfigMap connects ports to certificates, and the service refers to it:

```yaml
# fragment
apiVersion: v1
kind: ConfigMap
metadata: {name: lb-tls-mapping, namespace: demo}
data:
  "443": "[\"<certificate-ocid>\"]"
# On the Service: oci-load-balancer.oraclecloud.com/tls-certificate-map: "lb-tls-mapping"
```

You cannot use this together with `oci-load-balancer-tls-secret`. Restrict old TLS versions with `oci.oraclecloud.com/oci-load-balancer-listener-ssl-config: '{"CipherSuiteName":"<suite>","Protocols":["TLSv1.2","TLSv1.3"]}'`.

**Calls from inside the cluster.** By default, a pod that calls the load balancer's public address is sent directly to the backend pods, and never reaches the load balancer. If TLS ends at the load balancer, such a call fails. Set `oci.oraclecloud.com/ingress-ip-mode: "proxy"` to send it through the load balancer.

**Picture: three places where encryption can end**

```mermaid
flowchart TB
  A["1. At the load balancer"] --> A1["User"] -->|"encrypted"| A2["Load balancer"] -->|"open"| A3["Pod"]
  B["2. At both"] --> B1["User"] -->|"encrypted"| B2["Load balancer"] -->|"encrypted again"| B3["Pod"]
  C["3. At the pod"] --> C1["User"] ==>|"encrypted all the way, load balancer passes it on"| C3["Pod"]
```

**How to read it**

1. **1** is the simplest: one certificate at the load balancer. Inside your private network the traffic is open.
2. **2** protects also the inner way. You need certificates in two places.
3. **3** gives the load balancer nothing to read. So path rules and a web firewall are not possible there.
4. Banks and health systems often need 2 or 3.

## 8.7 Lab 8F: Network load balancer

> **Time:** about 15 min, and 5 min of it is waiting
>
> **What we do:** You publish the same application with the other kind of load balancer.
>
> **Why:** It is faster and shows the real address of the client, but it knows nothing of HTTP. You should be able to choose.
>
> **How:** The same Service type, with a different annotation.
>
> **You are done when:** Both services have an address, and you can name two differences.

You can keep `demo-lb` and compare both. On the free profile, delete it first.

```yaml
# demo-nlb.yaml
apiVersion: v1
kind: Service
metadata:
  name: demo-nlb
  namespace: demo
  annotations:
    oci.oraclecloud.com/load-balancer-type: "nlb"
    oci-network-load-balancer.oraclecloud.com/security-list-management-mode: "All"
spec:
  type: LoadBalancer
  externalTrafficPolicy: Local
  selector: {app: demo}
  ports: [{port: 80, targetPort: 8080}]
```

**The important lines**

- `load-balancer-type: "nlb"`: orders the network load balancer.
- `security-list-management-mode: "All"`: OKE opens the needed firewall ports itself.
- `externalTrafficPolicy: Local`: the traffic goes only to pods on the same node. So the program sees the real address of the client.

For NLBs the security list mode is `None` by default, so rules are your job unless you set it. With `externalTrafficPolicy: Local` the client IP is preserved, so node rules must allow the **client's** address range on the NodePort range, not only the load balancer subnet.

**Internal NLB:** `oci-network-load-balancer.oraclecloud.com/internal: "true"` with `oci-network-load-balancer.oraclecloud.com/subnet: "<private-subnet-ocid>"`. The clients' source address is preserved by default when `externalTrafficPolicy` is `Local`.

**Compare in the lab:** open both services in a browser, scale `demo` to 1 replica, and look at the backend health in the Console. With `Local`, only the node that runs the pod is healthy. That is correct, not an error.

## 8.8 Lab 8G: OCI Native Ingress Controller

> **Time:** about 1 h 15 min, and 15 min of it is waiting
>
> **What we do:** You use *one* load balancer for many applications and host names.
>
> **Why:** One load balancer for each service gets expensive.
>
> **How:** A controller reads `Ingress` objects and sets up the load balancer from them.
>
> **You are done when:** `curl` with the host name `demo.example.com` reaches the application.

The native ingress controller turns `Ingress` objects into an OCI Load Balancer, with listeners, routing policies and certificates. No proxy pods run in your cluster, and with VCN-native networking traffic goes directly to pod IPs.

> **Do not start new work with ingress-nginx.** The Kubernetes project retired it in March 2026, and it gets no more security fixes. The MyLearn course and older blogs still use it. Use this controller or the Gateway API.

### How Kubernetes objects become OCI resources

| Kubernetes object | OCI result |
|---|---|
| `IngressClassParameters` | Settings of the load balancer: compartment, subnet, bandwidth, private or public |
| `IngressClass` | **The load balancer itself.** Two classes give two load balancers |
| `Ingress` rule with a host or path | A routing policy rule on the listener |
| `Ingress` backend (service and port) | A backend set, filled with pod addresses |
| `Ingress` `tls` entry | A certificate and an HTTPS listener |
| `defaultBackend` | The target when no rule matches |

**Differences from a proxy such as NGINX:** there are no controller pods in the data path, so you do not scale or patch a proxy. On the other side, you have only the features of the OCI Load Balancer. There is no way to add your own proxy configuration.

**One Ingress per team, one load balancer for all.** Ingress objects from different namespaces that use the same `IngressClass` share the load balancer.

**1. Policies.** The add-on can use workload identity (enhanced clusters):

```bash
cat > nic-policy.py <<'PY'
import json, os
cluster, scope = os.environ["CLUSTER_ID"], "compartment oke-course"
grants = """manage load-balancers|use virtual-network-family|manage cabundles|manage cabundle-associations
manage leaf-certificates|read leaf-certificate-bundles|manage leaf-certificate-versions
manage certificate-associations|read certificate-authorities|manage certificate-authority-associations
read certificate-authority-bundles|read public-ips|manage floating-ips|manage waf-family
read cluster-family|use tag-namespaces""".replace("\n", "|").split("|")
where = ("where all {request.principal.type = 'workload', "
         "request.principal.namespace = 'native-ingress-controller-system', "
         "request.principal.service_account = 'oci-native-ingress-controller', "
         f"request.principal.cluster_id = '{cluster}'}}")
print(json.dumps([f"Allow any-user to {g} in {scope} {where}" for g in grants]))
PY
python3 nic-policy.py > nic-policy.json
oci iam policy create -c "$COMPARTMENT_ID" --name oke-native-ingress --description "Native ingress controller" \
  --statements file://nic-policy.json
```

**What each line does**

- `cat > nic-policy.py <<'PY'`, `python3 nic-policy.py > nic-policy.json`: a small program writes the 16 policy lines for you, so there are no typing errors. Each one has the same end: "only this service account in this cluster".
- `oci iam policy create ... --statements file://nic-policy.json`: creates the policy. `file://` means "read it from this file".

**2. cert-manager and the add-on:**

```bash
oci ce cluster install-addon --cluster-id "$CLUSTER_ID" --addon-name CertManager \
  --wait-for-state SUCCEEDED --wait-for-state FAILED

cat > nic-addon.json <<JSON
{"addonName": "NativeIngressController",
 "configurations": [
   {"key": "compartmentId", "value": "$COMPARTMENT_ID"},
   {"key": "loadBalancerSubnetId", "value": "$LB_SUBNET"},
   {"key": "authType", "value": "workloadIdentity"}]}
JSON
oci ce cluster install-addon --cluster-id "$CLUSTER_ID" --addon-name NativeIngressController \
  --from-json file://nic-addon.json --wait-for-state SUCCEEDED --wait-for-state FAILED
kubectl -n native-ingress-controller-system get pods
```

**What each line does**

- `oci ce cluster install-addon ... CertManager`: installs the tool that makes certificates inside the cluster. The controller needs it for its own encrypted connection.
- `cat > nic-addon.json <<JSON`: the settings: compartment, subnet of the load balancer, and sign-in with workload identity.
- `oci ce cluster install-addon ... NativeIngressController --from-json ...`: installs the controller with these settings.
- `kubectl -n native-ingress-controller-system get pods`: it must be `Running`.

Install cert-manager only **once** in a cluster: as an add-on, as here, or from its own manifest. On a basic cluster there are no managed add-ons. Install cert-manager from its [manifest](https://cert-manager.io/docs/installation/kubectl/), then install the same controller from its [Helm chart](https://github.com/oracle/oci-native-ingress-controller) and use instance principals.

**3. Class, parameters and Ingress.** On the free profile, delete the first load balancer now with `kubectl -n demo delete svc demo-lb`.

```bash
cat > ingress.yaml <<YAML
apiVersion: ingress.oraclecloud.com/v1beta1
kind: IngressClassParameters
metadata: {name: native-params, namespace: demo}
spec:
  compartmentId: "$COMPARTMENT_ID"
  subnetId: "$LB_SUBNET"
  loadBalancerName: "oke-native"
  isPrivate: false
  minBandwidthMbps: 10
  maxBandwidthMbps: 10
---
apiVersion: networking.k8s.io/v1
kind: IngressClass
metadata: {name: oci-native}
spec:
  controller: oci.oraclecloud.com/native-ingress-controller
  parameters:
    scope: Namespace
    namespace: demo
    apiGroup: ingress.oraclecloud.com
    kind: ingressclassparameters
    name: native-params
---
apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: demo
  namespace: demo
  annotations:
    oci-native-ingress.oraclecloud.com/healthcheck-protocol: "HTTP"
    oci-native-ingress.oraclecloud.com/healthcheck-path: "/healthz"
spec:
  ingressClassName: oci-native
  rules:
    - host: demo.example.com
      http:
        paths:
          - path: /
            pathType: Prefix
            backend: {service: {name: demo, port: {number: 80}}}
YAML
kubectl apply -f ingress.yaml
kubectl -n demo get ingress -w
ING_IP=$(kubectl -n demo get ingress demo -o jsonpath='{.status.loadBalancer.ingress[0].ip}')
curl -H "Host: demo.example.com" "http://$ING_IP"
```

**What each line does**

- `cat > ingress.yaml <<YAML`: writes three objects into one file and fills in your OCIDs.
- `kind: IngressClassParameters`: describes the load balancer: subnet, name, bandwidth.
- `kind: IngressClass`: connects a class name to a controller. A cluster can have several.
- `kind: Ingress`: the rule: "requests for `demo.example.com` go to the Service `demo`".
- `kubectl apply -f ingress.yaml`, `kubectl -n demo get ingress -w`: creates all three and waits for the address. Ctrl+C when it appears.
- `ING_IP=$(...)`: stores the address.
- `curl -H "Host: demo.example.com" "http://$ING_IP"`: you do not own this domain, so you call the address and *say* the host name in the header.

**4. HTTPS.** Add this to the Ingress spec. The controller imports the secret into the OCI Certificates service.

```yaml
# fragment
tls:
  - hosts: [demo.example.com]
    secretName: demo-tls
```

To use an existing OCI certificate, set the annotation `oci-native-ingress.oraclecloud.com/certificate-ocid` on the **Ingress**. For a web application firewall, set `oci-native-ingress.oraclecloud.com/waf-policy-ocid` on the **IngressClass**, because the firewall belongs to the load balancer.

**Path and host routing.** One Ingress can send different paths to different services:

```yaml
# fragment
rules:
  - host: shop.example.com
    http:
      paths:
        - {path: /api, pathType: Prefix, backend: {service: {name: api, port: {number: 80}}}}
        - {path: /, pathType: Prefix, backend: {service: {name: web, port: {number: 80}}}}
```

`Exact` matches only the full path. `Prefix` matches whole path parts, so `/api` matches `/api/v1` but not `/apiv1`. The longest match wins.

**Important annotations** (all start with `oci-native-ingress.oraclecloud.com/`):

| On the **IngressClass** | Purpose |
|---|---|
| `id` | Use an existing load balancer |
| `network-security-group-ids` | NSGs for the load balancer |
| `waf-policy-ocid` | Web application firewall |
| `delete-protection-enabled` | Prevent accidental deletion |
| `defined-tags`, `freeform-tags` | Tags |

| On the **Ingress** | Purpose |
|---|---|
| `protocol` | Backend protocol: `HTTP2`, `GRPC`, `TCP` |
| `http-listener-port`, `https-listener-port` | Other ports than 80 and 443 |
| `policy` | `ROUND_ROBIN`, `LEAST_CONNECTIONS`, `IP_HASH` |
| `backend-tls-enabled` | Encrypt between load balancer and pods |
| `healthcheck-protocol`, `-port`, `-path`, `-interval-milliseconds`, `-timeout-milliseconds`, `-retries` | Health check |
| `session-persistence-config` | Sticky sessions |

**5. Zero-downtime updates.** Label the namespace so a pod counts as ready only when the load balancer sees it as healthy:

```bash
kubectl label namespace demo podreadiness.ingress.oraclecloud.com/pod-readiness-gate-inject=enabled
```

**What each line does**

- `kubectl label namespace demo podreadiness...`: from now on, each **new** pod in `demo` waits until the load balancer accepts it. Then an update never sends visitors to a pod that is not known yet.

**Limits to know:** an OCI Load Balancer supports 16 backend sets, and each service and port pair uses one. Large platforms need several IngressClasses.

**Troubleshooting:** `kubectl -n native-ingress-controller-system logs deploy/oci-native-ingress-controller`. Most failures are policy errors (404 `NotAuthorizedOrNotFound`).

**Picture: from YAML to OCI**

```mermaid
flowchart LR
  subgraph K["In Kubernetes: you write"]
    IC["IngressClass"]
    I["Ingress:<br/>host and paths"]
    S["Service"]
    P["Pods"]
  end
  C["Native Ingress<br/>Controller"]
  subgraph O["In OCI: it creates"]
    L["Load balancer"]
    R["Listener and<br/>routing rules"]
    B["Backend set"]
    E["Backends"]
  end
  IC --> C --> L
  I --> C --> R
  S --> C --> B
  P --> C --> E
```

**How to read it**

1. On the left are your objects, on the right the real parts in OCI.
2. The controller in the middle translates one into the other, all the time.
3. So never repair the right side by hand. Your change would be overwritten.
4. If something is missing on the right, read the events of the Ingress and the logs of the controller.

## 8.9 Lab 8H: Gateway API with Envoy Gateway

> **Time:** about 45 min, and 10 min of it is waiting
>
> **What we do:** You do the same with the newer standard, and send 10% of the visitors to a new version.
>
> **Why:** Gateway API follows Ingress, and a *canary release* finds errors before all users see them.
>
> **How:** Envoy Gateway is the program, `Gateway` is the entrance, and `HTTPRoute` is the signpost with weights.
>
> **You are done when:** Of 20 requests, about two reach version 2.0.

Gateway API is the successor to Ingress. It separates roles: the platform team owns the `Gateway`, application teams own `HTTPRoute` objects. It also supports traffic splitting without vendor annotations.

```bash
helm install eg oci://docker.io/envoyproxy/gateway-helm --version v1.6.3 \
  -n envoy-gateway-system --create-namespace
kubectl -n envoy-gateway-system wait deploy/envoy-gateway --for=condition=Available --timeout=180s

# A second version of the application, for traffic splitting
kubectl -n demo get deploy demo -o yaml | sed -e 's/name: demo$/name: demo-v2/' -e 's/app: demo$/app: demo-v2/' \
  -e 's#:1.0$#:2.0#' -e '/resourceVersion\|uid\|creationTimestamp/d' | kubectl apply -f -
kubectl -n demo expose deploy demo-v2 --port=80 --target-port=8080
```

**What each line does**

- `helm install eg oci://docker.io/envoyproxy/gateway-helm --version v1.6.3`: installs Envoy Gateway in its own namespace. `--create-namespace` makes it if it is missing.
- `kubectl ... wait deploy/envoy-gateway --for=condition=Available`: waits until the controller runs.
- `kubectl get deploy demo -o yaml | sed ... | kubectl apply -f -`: reads your Deployment, changes the name to `demo-v2` and the image to 2.0, removes the fields that the server fills in, and creates it as a second one.
- `kubectl -n demo expose deploy demo-v2 ...`: gives the second version its own Service.

The Helm chart installs the Gateway API resource definitions. Check the version matrices of [Envoy Gateway](https://gateway.envoyproxy.io/news/releases/matrix/) and the [OKE guide](https://docs.oracle.com/en-us/iaas/Content/ContEng/Tasks/contengworkingwithenvoygatewayforgatewayapi.htm) before you choose a version for your cluster.

```yaml
# gateway.yaml
apiVersion: gateway.envoyproxy.io/v1alpha1
kind: EnvoyProxy
metadata: {name: oci-lb, namespace: envoy-gateway-system}
spec:
  provider:
    type: Kubernetes
    kubernetes:
      envoyService:
        annotations:
          oci.oraclecloud.com/load-balancer-type: "lb"
          service.beta.kubernetes.io/oci-load-balancer-shape: "flexible"
          service.beta.kubernetes.io/oci-load-balancer-shape-flex-min: "10"
          service.beta.kubernetes.io/oci-load-balancer-shape-flex-max: "10"
---
apiVersion: gateway.networking.k8s.io/v1
kind: GatewayClass
metadata: {name: envoy}
spec:
  controllerName: gateway.envoyproxy.io/gatewayclass-controller
  parametersRef:
    group: gateway.envoyproxy.io
    kind: EnvoyProxy
    name: oci-lb
    namespace: envoy-gateway-system
---
apiVersion: gateway.networking.k8s.io/v1
kind: Gateway
metadata: {name: public, namespace: demo}
spec:
  gatewayClassName: envoy
  listeners:
    - {name: http, protocol: HTTP, port: 80}
---
apiVersion: gateway.networking.k8s.io/v1
kind: HTTPRoute
metadata: {name: demo, namespace: demo}
spec:
  parentRefs: [{name: public}]
  hostnames: ["demo.example.com"]
  rules:
    - matches: [{path: {type: PathPrefix, value: /}}]
      backendRefs:
        - {name: demo, port: 80, weight: 90}
        - {name: demo-v2, port: 80, weight: 10}
```

**The important lines**

- `kind: EnvoyProxy`: how the proxy is published: with a small OCI load balancer.
- `kind: GatewayClass`: which program is responsible.
- `kind: Gateway`: the entrance: HTTP on port 80.
- `kind: HTTPRoute`: the signpost: for this host, 90 parts to `demo` and 10 parts to `demo-v2`.

```bash
kubectl apply -f gateway.yaml
kubectl -n demo wait gateway/public --for=condition=Programmed --timeout=5m    # Envoy needs a load balancer first
GW_IP=$(kubectl -n demo get gateway public -o jsonpath='{.status.addresses[0].value}')
for i in $(seq 20); do curl -s -H "Host: demo.example.com" "http://$GW_IP"; done | grep -o 'version .*' | sort | uniq -c
```

**What each line does**

- `kubectl apply -f gateway.yaml`, `kubectl ... wait gateway/public --for=condition=Programmed`: creates everything and waits until the entrance really works.
- `GW_IP=$(...)`: stores its address.
- `for i in $(seq 20); do curl ...; done | grep -o ... | sort | uniq -c`: 20 calls. `uniq -c` counts how often each version answered.

About 10% of requests should reach version 2.0. Change the weights to complete a **canary release**. The Istio add-on also supports Gateway API, and adds service mesh features.

### Istio as an add-on

Istio is a **service mesh**. It adds a proxy to the data path between services, which gives mutual TLS, retries, traffic shifting and detailed metrics without code changes. OKE offers it as an add-on for **managed nodes** on enhanced clusters.

```bash
kubectl apply -f https://github.com/kubernetes-sigs/gateway-api/releases/download/v1.2.0/standard-install.yaml   # skip if Envoy Gateway installed them
cat > istio.json <<'JSON'
{"addonName": "Istio", "configurations": [{"key": "enableIngressGateway", "value": "false"}]}
JSON
oci ce cluster install-addon --cluster-id "$CLUSTER_ID" --addon-name Istio --from-json file://istio.json \
  --wait-for-state SUCCEEDED --wait-for-state FAILED
kubectl -n istio-system get pods
kubectl label namespace demo istio-injection=enabled && kubectl -n demo rollout restart deploy
kubectl -n demo get pods      # 2/2: application and proxy
kubectl get gatewayclass      # "istio" can now be used in a Gateway
```

**What each line does**

- `kubectl apply -f https://.../standard-install.yaml`: teaches the cluster the Gateway API objects. Envoy Gateway may have done this already.
- `cat > istio.json <<'JSON'`, `oci ce cluster install-addon ... Istio`: the settings, and then the installation as an add-on.
- `kubectl -n istio-system get pods`: checks that the control part of Istio runs.
- `kubectl label namespace demo istio-injection=enabled && ... rollout restart deploy`: each new pod gets a proxy. The restart is needed, because existing pods do not change.
- `kubectl -n demo get pods`, `kubectl get gatewayclass`: `2/2` means your program *and* the proxy. The second command shows the classes that you can use.

| | Envoy Gateway | Istio add-on |
|---|---|---|
| Traffic into the cluster | Yes | Yes |
| Traffic between services | No | Yes: mutual TLS, policies, telemetry |
| Cost | One proxy group | A proxy in every pod |
| Choose when | You need modern ingress | You need encryption and control between services |

Do not install the add-on next to your own Istio. Remove it with `oci ce cluster disable-addon --cluster-id "$CLUSTER_ID" --addon-name Istio --is-remove-existing-add-on true`, and remove the namespace label.

## 8.10 Lab 8I: OCI Service Operator and MySQL DB System (paid)

> **Time:** about 2 h, and 45 min of it is waiting
>
> **What we do:** You create a managed MySQL database with `kubectl`, and move the shop to it.
>
> **Why:** A database in a pod means that backups and updates are your job.
>
> **How:** An *operator* watches your `DbSystem` object and calls the OCI API.
>
> **You are done when:** WordPress runs with the address of the managed database.

### What the operator does

The **OCI Service Operator for Kubernetes (OSOK)** lets you create OCI services with `kubectl apply`. It uses the *operator pattern*: a custom resource describes what you want, and a controller calls the OCI API until reality matches.

```mermaid
flowchart LR
  A["DbSystem manifest"] --> B["Kubernetes API"]
  B --> C["OSOK controller pod"]
  C -->|OCI API, with IAM policy| D["MySQL DB System<br/>in a private subnet"]
  C -->|writes a Secret with endpoints| E["Application pod"]
  E -->|TCP 3306| D
```

| Part | Role |
|---|---|
| Operator Lifecycle Manager (OLM) | Installs and upgrades operators in a cluster |
| OSOK bundle | One package per OCI service. Version 2 has separate bundles, for example for MySQL |
| `DbSystem` | The custom resource for a MySQL DB System |
| Admin secret | User name and password that **you** choose for the new database |
| Endpoint secret | Created by the operator when the database is active. It has the **same name as the `DbSystem`** |

> The version 2 bundles are marked **preview**. Use them to learn, and use Terraform for production databases.

**1. A private subnet for databases.** It accepts port 3306 only from the pod subnet:

```bash
source ~/oke-course/env.sh; cd ~/oke-course
cat > db-in.json <<'JSON'
[{"source": "10.0.32.0/19", "protocol": "6", "isStateless": false,
  "tcpOptions": {"destinationPortRange": {"min": 3306, "max": 3306}}, "description": "MySQL from pods"},
 {"source": "10.0.32.0/19", "protocol": "6", "isStateless": false,
  "tcpOptions": {"destinationPortRange": {"min": 33060, "max": 33060}}, "description": "MySQL X from pods"}]
JSON
DB_SL=$(oci network security-list create -c "$COMPARTMENT_ID" --vcn-id "$VCN_ID" --display-name sl-db \
  --ingress-security-rules file://db-in.json --egress-security-rules '[]' --query data.id --raw-output)
DB_SUBNET=$(oci network subnet create -c "$COMPARTMENT_ID" --vcn-id "$VCN_ID" --display-name db --dns-label db \
  --cidr-block 10.0.4.0/24 --security-list-ids "[\"$DB_SL\"]" --prohibit-public-ip-on-vnic true \
  --query data.id --raw-output)
echo "export DB_SUBNET=$DB_SUBNET" >> env.sh
```

**What each line does**

- `source ~/oke-course/env.sh; cd ~/oke-course`: loads your settings.
- `cat > db-in.json <<'JSON'`: two firewall rules: only addresses of the pod subnet may reach the database ports.
- `DB_SL=$(oci network security-list create ...)`: makes the firewall list.
- `DB_SUBNET=$(oci network subnet create ...)`: makes the private subnet that uses it.
- `echo "export DB_SUBNET=..." >> env.sh`: saves the OCID.

The pod subnet from Lab 4B allows only certain outgoing ports, so add MySQL to the rules that it already has:

```bash
SL_POD=$(oci network security-list list -c "$COMPARTMENT_ID" --vcn-id "$VCN_ID" --display-name sl-pods --query 'data[0].id' --raw-output)
oci network security-list get --security-list-id "$SL_POD" | jq '.data["egress-security-rules"] | del(..|nulls) +
  [{destination: "10.0.4.0/24", "destination-type": "CIDR_BLOCK", protocol: "6", "is-stateless": false,
    "tcp-options": {"destination-port-range": {min: 3306, max: 3306}}}]' > pod-out.json
oci network security-list update --security-list-id "$SL_POD" --egress-security-rules file://pod-out.json --force
```

**What each line does**

- `SL_POD=$(oci network security-list list ...)`: finds the list of the pod subnet.
- `oci network security-list get ... | jq '...' > pod-out.json`: reads the existing rules, removes empty fields and adds one for port 3306.
- `oci network security-list update ... --force`: writes the whole list back.

An update replaces the whole list, which is why the command reads the old rules first. With flannel, use the worker subnet instead of the pod subnet in both steps.

**2. Permissions.** The operator uses the identity of the worker nodes (instance principal):

```bash
oci iam dynamic-group create -c "$TENANCY_ID" --name oke-osok-nodes --description "Nodes that run OSOK" \
  --matching-rule "ALL {instance.compartment.id = '$COMPARTMENT_ID'}"
cat > osok-policy.json <<'JSON'
["Allow dynamic-group oke-osok-nodes to {SUBNET_READ, SUBNET_ATTACH, SUBNET_DETACH, VCN_READ, COMPARTMENT_INSPECT} in compartment oke-course",
 "Allow dynamic-group oke-osok-nodes to manage mysql-family in compartment oke-course"]
JSON
oci iam policy create -c "$COMPARTMENT_ID" --name oke-osok-mysql --description "OSOK MySQL" \
  --statements file://osok-policy.json
```

**What each line does**

- `oci iam dynamic-group create ...`: makes your nodes a group that can have rights.
- `cat > osok-policy.json <<'JSON'`, `oci iam policy create ...`: the group may manage MySQL databases and use the subnet.

If you set defined tags on the database, also allow `use tag-namespaces in tenancy` in a policy of the root compartment. **Security note:** every pod on these nodes gets these rights. In a shared cluster, run the operator on its own node pool and match only that pool.

**3. Install OLM and the MySQL bundle.** Install the [Operator SDK](https://sdk.operatorframework.io/docs/installation/) first:

```bash
operator-sdk olm install
kubectl create namespace oci-service-operator-mysql-system
operator-sdk run bundle ghcr.io/oracle/oci-service-operator-mysql-bundle:v2.1.0-alpha \
  -n oci-service-operator-mysql-system --timeout 5m
kubectl -n oci-service-operator-mysql-system get csv,pods
kubectl get crd | grep mysql.oracle.com
```

**What each line does**

- `operator-sdk olm install`: installs the *Operator Lifecycle Manager*, a program that installs and updates operators.
- `kubectl create namespace ...`: the place for the operator.
- `operator-sdk run bundle ... --timeout 5m`: installs the MySQL operator from an image.
- `kubectl ... get csv,pods`: `csv` is the installation record here. It must say `Succeeded`.
- `kubectl get crd | grep mysql.oracle.com`: shows that the cluster now knows the new kind `DbSystem`.

Check the [release page](https://github.com/oracle/oci-service-operator) for the newest version. Upgrade later with `operator-sdk run bundle-upgrade <new-bundle-image>`.

**4. Choose a shape and create the database:**

```bash
oci mysql shape list -c "$COMPARTMENT_ID" --is-supported-for '["DBSYSTEM"]' --query 'data[].name' --output table
kubectl -n shop create secret generic admin-secret --from-literal=username=shopadmin \
  --from-literal=password="$(openssl rand -base64 15 | tr -d '/+=')-Aa1"
cat > mysql-dbsystem.yaml <<YAML
apiVersion: mysql.oracle.com/v1beta1
kind: DbSystem
metadata: {name: shop-db, namespace: shop}
spec:
  compartmentId: "$COMPARTMENT_ID"
  displayName: shop-db
  shapeName: MySQL.2
  subnetId: "$DB_SUBNET"
  hostnameLabel: shopdb
  dataStorageSizeInGBs: 50
  isHighlyAvailable: false
  adminUsername: {secret: {secretName: admin-secret}}
  adminPassword: {secret: {secretName: admin-secret}}
YAML
kubectl apply -f mysql-dbsystem.yaml
kubectl -n shop get dbsystem shop-db -w        # wait until it is active, then Ctrl+C
```

**What each line does**

- `oci mysql shape list ...`: the sizes that you can choose.
- `kubectl ... create secret generic admin-secret ...`: user and password of the administrator. `-Aa1` at the end satisfies the password rules of MySQL.
- `cat > mysql-dbsystem.yaml <<YAML`, `kubectl apply -f ...`: describes the database and sends the wish. The database costs money from now on.
- `kubectl -n shop get dbsystem shop-db -w`: creating a real database takes many minutes.

| Field | Meaning |
|---|---|
| `shapeName` | CPU and memory of the database |
| `dataStorageSizeInGBs` | First size of the data volume. The log volume is added for you |
| `isHighlyAvailable` | `true` creates three instances in different domains, with automatic failover. Use it for production |
| `backupPolicy` | Automatic backups and point-in-time recovery |
| `deletionPolicy` | Protection from deletion, and a final backup |
| `nsgIds` | Network security groups for the endpoint |

**5. Connect the application.** Read the endpoint, create a database user and point WordPress to it:

```bash
kubectl -n shop get secret shop-db -o json | jq -r '.data | map_values(@base64d)'
DB_IP=$(kubectl -n shop get secret shop-db -o jsonpath='{.data.PrivateIPAddress}' | base64 -d)
ADMIN_PW=$(kubectl -n shop get secret admin-secret -o jsonpath='{.data.password}' | base64 -d)
APP_PW=$(kubectl -n shop get secret mysql-auth -o jsonpath='{.data.app}' | base64 -d)
kubectl -n shop run mysql-client --rm -i --restart=Never --image=docker.io/library/mysql:8.4 \
  --env="MYSQL_PWD=$ADMIN_PW" -- mysql -h "$DB_IP" -u shopadmin <<SQL
CREATE DATABASE IF NOT EXISTS wordpress;
CREATE USER IF NOT EXISTS 'wordpress'@'%' IDENTIFIED BY '$APP_PW-Aa1';
GRANT ALL ON wordpress.* TO 'wordpress'@'%';
SQL
kubectl -n shop create secret generic mysql-auth-managed --from-literal=app="$APP_PW-Aa1"
kubectl -n shop set env deploy/web WORDPRESS_DB_HOST="$DB_IP"
kubectl -n shop patch deploy web --type=strategic -p '{"spec":{"template":{"spec":{"containers":[{"name":"wordpress","env":[{"name":"WORDPRESS_DB_PASSWORD","valueFrom":{"secretKeyRef":{"name":"mysql-auth-managed","key":"app"}}}]}]}}}}'
kubectl -n shop rollout status deploy/web
```

**What each line does**

- `kubectl ... get secret shop-db -o json | jq -r '...'`: shows all connection data that the operator has written, decoded.
- `DB_IP=$(...)`, `ADMIN_PW=$(...)`, `APP_PW=$(...)`: reads address and passwords into variables, so that you type none of them.
- `kubectl -n shop run mysql-client --rm -i ... <<SQL`: a short-lived pod with the MySQL program. It gets three SQL lines: make a database, make a user, give rights.
- `kubectl ... create secret generic mysql-auth-managed ...`: stores the new password for WordPress.
- `kubectl ... set env deploy/web WORDPRESS_DB_HOST="$DB_IP"`: points the website to the new database.
- `kubectl ... patch deploy web --type=strategic -p '...'`: takes the password from the new Secret. `strategic` finds the right entry by its name and leaves the others alone.
- `kubectl -n shop rollout status deploy/web`: waits until the website runs with the new settings.

WordPress now uses the managed database. The Deployment is called `web`, and the container inside it is called `wordpress`. It starts empty, because no data was copied. In production use the `InternalFQDN` value, not the IP address.

| Problem | Check |
|---|---|
| `DbSystem` shows an authorization error | Dynamic group, policy, and a few minutes for them to become active |
| Rejected password | MySQL needs upper and lower case, a number and a special character |
| `connection timed out` from the pod | The database subnet must allow 3306 from the pods' addresses, and the pod subnet must allow egress |
| Logs | `kubectl -n oci-service-operator-mysql-system logs deploy/<controller-name>` |

**6. Clean up.** Deleting the resource deletes the database:

```bash
kubectl -n shop delete dbsystem shop-db        # wait until it has gone in the Console too
kubectl apply -f shop.yaml                     # the shop uses its own MySQL pod again
operator-sdk cleanup oci-service-operator-mysql -n oci-service-operator-mysql-system
oci iam policy list -c "$COMPARTMENT_ID" --name oke-osok-mysql --query 'data[0].id' --raw-output | \
  xargs -I{} oci iam policy delete --policy-id {} --force
```

**What each line does**

- `kubectl -n shop delete dbsystem shop-db`: deletes the object, and the operator deletes the real database.
- `kubectl apply -f shop.yaml`: sets the website back to its own MySQL pod.
- `operator-sdk cleanup ...`: removes the operator.
- `oci iam policy list ... | xargs -I{} oci iam policy delete --policy-id {} --force`: finds the policy and deletes it. `xargs` puts the OCID in place of `{}`.

### Database options for OKE applications

| Option | Backups and patches | Best for |
|---|---|---|
| MySQL in a StatefulSet | You | Learning, tests |
| MySQL DB System with OSOK | Oracle | Teams that want everything in Kubernetes manifests. Preview |
| MySQL DB System with Terraform | Oracle | **Production** |
| Autonomous AI Database, PostgreSQL | Oracle | Other engines, same idea |
| Oracle Database Operator add-on | Depends on the target | Managing Oracle databases from Kubernetes |

**Architect view:** keep the life cycle of the database separate from the cluster. If someone deletes the namespace, the data must survive.

## 8.11 Arm workloads

*Time: about 15 min*

Arm nodes (`A1`, `A2`, `A4` shapes) often give more work for the same money. One OCPU on A1 is one physical core and counts as one vCPU. On x86, one OCPU is two vCPUs. Compare price per real throughput, not per OCPU.

**What you need**

- An Arm shape and an `aarch64` OKE image. `oke_image "$K8S_VERSION" arm64` finds it.
- Container images that include `linux/arm64`. Check with `docker buildx imagetools inspect <image>`.
- Compiled dependencies for Arm. Python wheels, Java agents and closed-source tools are the usual problem.

**Add an Arm pool to an x86 cluster:**

```bash
source ~/oke-course/env.sh
AD=$(oci iam availability-domain list -c "$TENANCY_ID" --query 'data[0].name' --raw-output)
oci ce node-pool create -c "$COMPARTMENT_ID" --cluster-id "$CLUSTER_ID" --name pool-arm \
  --kubernetes-version "$K8S_VERSION" --node-shape VM.Standard.A1.Flex \
  --node-shape-config '{"ocpus":2,"memoryInGBs":12}' --node-image-id "$(oke_image "$K8S_VERSION" arm64)" \
  --size 1 --placement-configs "[{\"availabilityDomain\":\"$AD\",\"subnetId\":\"$WRK_SUBNET\"}]" \
  --cni-type OCI_VCN_IP_NATIVE --pod-subnet-ids "[\"$POD_SUBNET\"]" --max-pods-per-node 31 \
  --initial-node-labels '[{"key":"pool","value":"arm"}]' \
  --wait-for-state SUCCEEDED --wait-for-state FAILED
kubectl get nodes -L kubernetes.io/arch,node.kubernetes.io/instance-type
```

**What each line does**

- `source ~/oke-course/env.sh`, `AD=$(...)`: settings and the first availability domain.
- `oci ce node-pool create ... --name pool-arm`: a second pool, as in Lab 4B step 6.
- `--node-shape VM.Standard.A1.Flex`, `$(oke_image "$K8S_VERSION" arm64)`: an Arm machine needs an Arm image. These two always belong together.
- `kubectl get nodes -L kubernetes.io/arch,...`: shows the processor of each node.

| Image contains | Scheduling |
|---|---|
| Both architectures | No rule needed. Kubernetes may place it anywhere |
| Only x86 | `nodeSelector: {kubernetes.io/arch: amd64}` |
| Only Arm | `nodeSelector: {kubernetes.io/arch: arm64}` |

The scheduler does **not** check the architecture of an image. Without a rule, an x86-only image on an Arm node fails with `exec format error` or `no match for platform`.

**Safe migration to Arm:** build multi-architecture images, taint the Arm pool, let one service tolerate the taint, compare latency and cost, then move the next one.

## 8.12 Lab 8J: GPU workloads (paid)

> **Time:** about 1 h 15 min, and 25 min of it is waiting
>
> **What we do:** You add a machine with a graphics card and run a test on it.
>
> **Why:** AI programs need GPUs, and a pod does not get one by itself.
>
> **How:** A GPU node pool, a plugin that reports the cards, and a pod that asks for one.
>
> **You are done when:** The log shows the table of `nvidia-smi` with your card.

### How a pod gets a GPU

1. The **GPU image** contains the driver and the CUDA library for the graphics card. Its name contains `GPU`.
2. The **device plugin** runs on every GPU node and reports `nvidia.com/gpu: 8`, for example, as a resource of the node.
3. A pod asks for `nvidia.com/gpu: 1` under `limits`. The scheduler looks for a node with a free GPU.
4. The runtime makes the device and the host's CUDA library visible inside the container. Your image does not need the driver.

A GPU cannot be over-committed, and a request must be a whole number. To share one card, use *Multi-Instance GPU* (hardware partitions, `migStrategy`) or time slicing with the NVIDIA GPU Operator.

**Picture: how a GPU pod finds its node**

```mermaid
flowchart LR
  G["GPU node"] --> D["Device plugin:<br/>I have 1 GPU"] --> A["API server"]
  P["Pod asks for<br/>nvidia.com/gpu: 1"] --> S["Scheduler"]
  A --> S --> G2["Pod starts on<br/>the GPU node"]
  N["Normal pod"] -.-x|"taint keeps it away"| G
```

**How to read it**

1. Kubernetes does not know GPUs by itself. The device plugin reports them.
2. The scheduler then counts them like CPU, but only in whole numbers.
3. The taint protects the expensive node from pods that do not need a GPU.
4. If a GPU pod is `Pending`, check first whether the node reports a GPU at all.

### Rules and limits

| Rule | Detail |
|---|---|
| Node types | Managed and self-managed. **Not** virtual nodes |
| Cluster | API endpoint in your VCN |
| Shape change | A pool cannot change between GPU and non-GPU shapes |
| Availability | Not in every region or domain. The service limit is zero in most new tenancies |
| Image size | GPU images are large. Use a boot volume of at least 100 GB, and grow the file system |

### GPU add-ons

| Add-on | Use |
|---|---|
| `NvidiaGpuPlugin` | Device plugin only. Enough for most workloads |
| NVIDIA GPU Operator | Complete set: plugin, monitoring exporter, MIG manager |
| AMD GPU Plugin, AMD GPU Operator | The same for AMD Instinct shapes |
| Node Feature Discovery | Labels nodes with their hardware features |
| NVIDIA Network Operator | RDMA networking between nodes |
| `GpuHealthMonitoring` | Finds failing cards on bare metal nodes |

Use the plugin **or** the operator, not both. Oracle recommends choosing a fixed version of the GPU plugin, so that an automatic update does not interrupt running training jobs.

### Create the pool

```bash
source ~/oke-course/env.sh
oci limits value list -c "$TENANCY_ID" --service-name compute --all \
  --query "data[?contains(name,'gpu') && value > \`0\`].{limit:name,ad:\"availability-domain\",value:value}" --output table
export GPU_SHAPE=VM.GPU.A10.1      # one that your limits allow
AD=$(oci iam availability-domain list -c "$TENANCY_ID" --query 'data[0].name' --raw-output)
oci ce node-pool create -c "$COMPARTMENT_ID" --cluster-id "$CLUSTER_ID" --name pool-gpu \
  --kubernetes-version "$K8S_VERSION" --node-shape "$GPU_SHAPE" --node-image-id "$(oke_image "$K8S_VERSION" gpu)" \
  --node-boot-volume-size-in-gbs 200 --size 1 \
  --placement-configs "[{\"availabilityDomain\":\"$AD\",\"subnetId\":\"$WRK_SUBNET\"}]" \
  --cni-type OCI_VCN_IP_NATIVE --pod-subnet-ids "[\"$POD_SUBNET\"]" --max-pods-per-node 31 \
  --initial-node-labels '[{"key":"pool","value":"gpu"}]' \
  --wait-for-state SUCCEEDED --wait-for-state FAILED
kubectl get nodes -l pool=gpu -o custom-columns='NODE:.metadata.name,GPUS:.status.allocatable.nvidia\.com/gpu,TAINTS:.spec.taints[*].key'
```

**What each line does**

- `source ~/oke-course/env.sh`, `oci limits value list ... contains(name,'gpu') ...`: which GPU machines your account may use. An empty table means: ask for a higher limit first.
- `export GPU_SHAPE=...`, `AD=$(...)`: the machine you choose, and where.
- `oci ce node-pool create ... "$(oke_image "$K8S_VERSION" gpu)" --node-boot-volume-size-in-gbs 200`: the GPU image already has the driver. AI images are large, so the disk is bigger.
- `kubectl get nodes -l pool=gpu -o custom-columns='...'`: a table of your own: name, number of free cards, and taints.

If `GPUS` is empty, install the plugin on an enhanced cluster:

```bash
oci ce addon-option list --kubernetes-version "$K8S_VERSION" --addon-name NvidiaGpuPlugin \
  --query 'data[0].versions[]."version-number"'
oci ce cluster install-addon --cluster-id "$CLUSTER_ID" --addon-name NvidiaGpuPlugin \
  --wait-for-state SUCCEEDED --wait-for-state FAILED
```

**What each line does**

- `oci ce addon-option list ... --addon-name NvidiaGpuPlugin`: the versions that you can install.
- `oci ce cluster install-addon ... NvidiaGpuPlugin`: installs the plugin. It tells Kubernetes how many cards a node has.

### Run a test

```yaml
# gpu-test.yaml
apiVersion: v1
kind: Pod
metadata: {name: gpu-test}
spec:
  restartPolicy: Never
  tolerations:
    - {key: nvidia.com/gpu, operator: Exists, effect: NoSchedule}
  containers:
    - name: smi
      image: docker.io/library/ubuntu:24.04
      command: ["nvidia-smi"]
      resources:
        limits: {nvidia.com/gpu: 1}
```

**The important lines**

- `limits: {nvidia.com/gpu: 1}`: this line gives the pod one card. Without it, the pod sees no GPU.
- `tolerations ... nvidia.com/gpu`: the permit for GPU nodes that keep others away.
- `command: ["nvidia-smi"]`: the test program of NVIDIA. It lists the cards and ends.

```bash
kubectl apply -f gpu-test.yaml && kubectl wait pod/gpu-test --for=jsonpath='{.status.phase}'=Succeeded --timeout=180s
kubectl logs gpu-test          # shows the card, driver and CUDA version
kubectl describe node -l pool=gpu | grep -A8 'Allocated resources'
```

**What each line does**

- `kubectl apply -f gpu-test.yaml && kubectl wait ... Succeeded`: starts the test and waits for its end.
- `kubectl logs gpu-test`: the result.
- `kubectl describe node -l pool=gpu | grep -A8 'Allocated resources'`: how much of the node is given away. `-A8` shows eight more lines.

### Run GPUs well

- **Keep other pods away.** Taint the nodes with `nvidia.com/gpu=present:NoSchedule`, and give only GPU pods the toleration.
- **Scale to zero.** Give the pool its own autoscaler entry with a minimum of 0, or run `oci ce node-pool update --size 0` after work.
- **Save checkpoints.** A long training job must be able to continue after a node is lost.
- **Reserve capacity.** For planned work, use a capacity reservation ([Module 10](10-administration-and-scaling.md)).
- **Keep models close.** Load large models from a Lustre or File Storage volume, not from the container image.

### Large training clusters

Training on many machines needs **RDMA**: the cards of different nodes exchange data without the CPU. Use bare metal GPU shapes in a **compute cluster**, which places them close together on a special network. An enhanced cluster can create a managed node pool inside a compute cluster. You choose this when you create the pool, and cannot add it later. Oracle's [oci-hpc-oke](https://github.com/oracle-quickstart/oci-hpc-oke) project has complete examples.

### GPU host repair

Bare metal GPU nodes sometimes have hardware faults. On enhanced clusters with Kubernetes 1.32 or later, OKE can organise the repair. It cordons and drains the node first, then acts.

| Type | Trigger | Action |
|---|---|---|
| User-initiated repair | You label a node as unhealthy | Terminates the instance. A managed pool then creates a new one. For a self-managed node, you do it |
| GPU instance recovery | The `GpuHealthMonitoring` add-on reports a critical signal | Reboots the instance |
| Maintenance event repair | A local fault matches a Compute maintenance event | Schedules the maintenance, or terminates the instance |

A `NodeRepairConfig` chooses the nodes and the policy. Start in dry-run mode, which reports but changes nothing:

```yaml
# gpu-repair.yaml
apiVersion: oci.oraclecloud.com/v1beta1
kind: NodeRepairConfig
metadata: {name: gpu-node-repair}
spec:
  nodeSelector:
    matchLabels: {pool: gpu}
  policy:
    dryRun: true
    pauseBeforeRepair: true
    evictionGracePeriodMinutes: 60
    forceActionAfterGracePeriod: false
    maxUnhealthyNodeThreshold: "10%"
    maximumParallelNodeRepairs: 1
```

**The important lines**

- `nodeSelector ... pool: gpu`: for which nodes the rule is
- `dryRun: true`: only shows what OKE *would* do
- `pauseBeforeRepair: true`: OKE stops before it does anything, so that you can look first
- `evictionGracePeriodMinutes: 60`: how long the pods may take to leave the node
- `forceActionAfterGracePeriod: false`: if pods are still there after this time, do not repair by force
- `maxUnhealthyNodeThreshold: "10%"`: the limit for nodes that are sick at the same time. If many are sick at once, the cause is often somewhere else, and automatic repairs would make it worse
- `maximumParallelNodeRepairs: 1`: one node after the other

- Read the results with `kubectl get nodehealthreports -o yaml`. Never edit them.
- Each node must match exactly one `NodeRepairConfig`.
- **Completed** means that the workflow ended. It does **not** prove that the fault is gone. Test the node before you use it.
- User-initiated repair needs a tag namespace, a policy and a support request first. Follow [Repairing GPU hosts](https://docs.oracle.com/en-us/iaas/Content/ContEng/Tasks/contengautorepairgpuworkernodes.htm).

**Clean up at once.** A forgotten GPU node is the most expensive mistake in this course:

```bash
kubectl delete pod gpu-test
GPU_POOL=$(oci ce node-pool list -c "$COMPARTMENT_ID" --cluster-id "$CLUSTER_ID" --name pool-gpu --query 'data[0].id' --raw-output)
oci ce node-pool delete --node-pool-id "$GPU_POOL" --force --wait-for-state SUCCEEDED
```

**What each line does**

- `kubectl delete pod gpu-test`: removes the test.
- `GPU_POOL=$(oci ce node-pool list ...)`: finds the pool by its name.
- `oci ce node-pool delete ...`: deletes the pool and its machine. GPU machines are expensive, so do not wait until tomorrow.

## Common problems

| Symptom | Likely cause |
|---|---|
| `EXTERNAL-IP` stays `<pending>` | Run `kubectl describe svc`. Often the load balancer limit, a full subnet or a missing `--service-lb-subnet-ids` |
| Load balancer returns 502 | No healthy backend: failing readiness, wrong `targetPort`, or blocked NodePorts and 10256 |
| Connection times out | The load balancer subnet or NSG does not allow the listener port |
| `ImagePullBackOff` from OCIR | Secret in the wrong namespace, wrong username format, or expired token |
| Backends healthy, but some calls fail | A mix of old and new pods during an update. Add a readiness probe, a `preStop` sleep and readiness gates |
| `exec format error` | The image was built for another CPU architecture |
| Pod `Pending` with `Insufficient nvidia.com/gpu` | No free GPU, or the device plugin does not run |
| `ImageInspectError` with `short name mode` | Use the full image name |

## Key points to remember

*Time: about 5 min*

- `type: LoadBalancer` creates a real OCI load balancer, and it costs money.
- Layer 4 sees addresses and ports. Layer 7 also understands host names and paths.
- Many websites should share one Ingress or Gateway instead of many load balancers.
- An Ingress needs a controller. Gateway API is the direction for new projects.
- Internal applications get an internal load balancer in a private subnet.
- Taints keep normal pods away from expensive GPU nodes.
- Delete Services and Ingresses **before** the cluster, or load balancers stay and cost money.

## Skill check

*Time: about 10 min*

1. How do you set the bandwidth of a `LoadBalancer` service, and which values fit Always Free?
2. Which load balancer type supports UDP? Which terminates TLS?
3. Where must the image pull secret be?
4. What happens to manual Console changes on an OKE-created load balancer?
5. Why should new projects avoid ingress-nginx?
6. In which region type is the fault domain label most useful?
7. How does Gateway API do a 90/10 canary?
8. Which mode lets OKE manage rules in network security groups?

<details>
<summary>Answers</summary>

1. Use the flexible shape with the `flex-min` and `flex-max` annotations. 10 and 10 Mbps, on a single load balancer, fit Always Free.
2. NLB supports UDP. The OCI Load Balancer terminates TLS.
3. In the same namespace as the pod.
4. The cloud controller manager overwrites them.
5. It was retired in March 2026 and gets no security fixes.
6. A region with a single availability domain.
7. With two weighted `backendRefs` in an HTTPRoute.
8. `security-rule-management-mode: "NSG"`.

</details>

## Clean up

*Time: about 5 min*

```bash
for F in gateway.yaml ingress.yaml; do       # skips labs you did not do
  if [ -f "$F" ]; then kubectl delete -f "$F" --ignore-not-found; fi
done
kubectl -n demo delete svc demo-lb demo-nlb --ignore-not-found
# Delete the Arm and GPU node pools if you created them
```

**What each line does**

- `for F in ...; do if [ -f "$F" ]; then kubectl delete -f "$F" ...; fi; done`: deletes gateway and ingress, if you made them.
- `kubectl -n demo delete svc demo-lb demo-nlb --ignore-not-found`: deletes the Services and with them the paid load balancers.

Keep the namespaces `demo` and `shop`. Modules 9 and 13 continue with them. They use no load balancer now, so they cost nothing extra on your nodes.

## References

- [Load balancers and network load balancers](https://docs.oracle.com/en-us/iaas/Content/ContEng/Tasks/contengcreatingloadbalancer.htm)
- [Summary of annotations](https://docs.oracle.com/en-us/iaas/Content/ContEng/Tasks/contengcreatingloadbalancer_topic-Summaryofannotations.htm)
- [Supported labels](https://docs.oracle.com/en-us/iaas/Content/ContEng/Reference/contengsupportedlabelsusecases.htm)
- [Native ingress controller as an add-on](https://docs.oracle.com/en-us/iaas/Content/ContEng/Tasks/contengsettingupnativeingresscontroller-cluster-addon-top-level.htm)
- [ingress-nginx retirement announcement](https://kubernetes.io/blog/2025/11/11/ingress-nginx-retirement/)
- [Pulling images from OCIR](https://docs.oracle.com/en-us/iaas/Content/ContEng/Tasks/contengpullingimagesfromocir.htm)
- [Repairing GPU hosts](https://docs.oracle.com/en-us/iaas/Content/ContEng/Tasks/contengautorepairgpuworkernodes.htm)
- [OCI Service Operator, source and guides](https://github.com/oracle/oci-service-operator)
- [Istio add-on for Gateway API](https://docs.oracle.com/en-us/iaas/Content/ContEng/Tasks/contengworkingwithistioaddonforgatewayapi.htm)
- [Running applications on GPU nodes](https://docs.oracle.com/en-us/iaas/Content/ContEng/Tasks/contengrunninggpunodes.htm)
