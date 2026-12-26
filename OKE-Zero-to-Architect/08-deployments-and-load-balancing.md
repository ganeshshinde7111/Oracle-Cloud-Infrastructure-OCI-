# Module 8: Deploying Applications and Load Balancing

**Level:** Intermediate to advanced · **Cost:** One 10 Mbps load balancer fits Always Free. The native ingress add-on lab needs an enhanced cluster. MySQL and GPU labs are paid · **MyLearn module covered:** 8

Previous: [Module 7: Self-managed nodes](07-self-managed-nodes.md) · [Course home](README.md) · Next: [Module 9: Storage](09-storage.md)

## What you will be able to do

- Deploy a multi-tier application and private images from OCIR
- Control pod placement with labels
- Choose between OCI load balancers, network load balancers, ingress and Gateway API, and configure each
- Provision a MySQL DB System from Kubernetes, and run Arm and GPU workloads

Start every session with:

```bash
source ~/oke-course/env.sh && kubectl get nodes
```

> **Use full image names.** From Kubernetes 1.34, OKE nodes reject short names such as `nginx`. Write `docker.io/library/nginx:alpine`.

## 8.1 Lab 8A: Multi-tier application

WordPress (web tier) and MySQL (data tier), connected by service name. Storage is temporary here. Module 9 makes it persistent.

```bash
kubectl create namespace shop
kubectl -n shop create secret generic mysql-auth \
  --from-literal=root="$(openssl rand -base64 18)" --from-literal=app="$(openssl rand -base64 18)"
```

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

```bash
kubectl apply -f shop.yaml
kubectl -n shop get pods -w
kubectl -n shop port-forward svc/web 8080:80      # open http://localhost:8080
```

**Think:** the web tier finds the database only by the name `mysql`. Delete the MySQL pod and see what is lost. That is why Module 9 matters.

## 8.2 Lab 8B: Pull a private image from OCIR

Kubernetes needs a registry secret, in the **same namespace** as the pod.

```bash
kubectl create namespace demo
read -rp "OCIR username (without the namespace): " OCIR_USER
read -rsp "Auth token: " OCIR_TOKEN; echo
kubectl -n demo create secret docker-registry ocirsecret \
  --docker-server="$OCIR_HOST" --docker-username="$OCIR_NS/$OCIR_USER" --docker-password="$OCIR_TOKEN"
unset OCIR_TOKEN
```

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

```bash
sed "s#IMAGE_PLACEHOLDER#$IMAGE#" demo.yaml | kubectl apply -f -
kubectl -n demo rollout status deploy/demo
# Rolling update and rollback
kubectl -n demo set image deploy/demo demo="$IMAGE:2.0" && kubectl -n demo rollout status deploy/demo
kubectl -n demo rollout undo deploy/demo
```

To avoid repeating `imagePullSecrets`, attach the secret to the service account: `kubectl -n demo patch sa default -p '{"imagePullSecrets":[{"name":"ocirsecret"}]}'`.

In production, use a dedicated OCI user that has only `read repos`, and rotate its token.

## 8.3 Lab 8C: Placement with labels

OKE adds these labels to nodes:

| Label | Value | Use |
|---|---|---|
| `topology.kubernetes.io/zone` | Short availability domain name, for example `AP-MUMBAI-1-AD-1`, `US-ASHBURN-AD-1`, `PHX-AD-1` | Spread across ADs |
| `oci.oraclecloud.com/fault-domain` | `FAULT-DOMAIN-1` to `-3` | Spread in a single-AD region |
| `node.kubernetes.io/exclude-from-external-load-balancers` | You add it | Remove a node from load balancer backend sets |

```bash
kubectl get nodes -L topology.kubernetes.io/zone,oci.oraclecloud.com/fault-domain
```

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

**Use case 3, keep a node out of load balancers**, for example before maintenance:

```bash
kubectl label node <node> node.kubernetes.io/exclude-from-external-load-balancers=true
kubectl label node <node> node.kubernetes.io/exclude-from-external-load-balancers-   # undo
```

## 8.4 Choosing how to expose an application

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

A single LB per service gets expensive. Ingress or Gateway API lets many applications share one.

## 8.5 Lab 8D: Service of type LoadBalancer

**This service fits Always Free because of the two shape annotations.**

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

```bash
kubectl apply -f demo-lb.yaml
kubectl -n demo get svc demo-lb -w                     # wait for EXTERNAL-IP
LB_IP=$(kubectl -n demo get svc demo-lb -o jsonpath='{.status.loadBalancer.ingress[0].ip}')
for i in 1 2 3 4; do curl -s "http://$LB_IP"; done     # two different host names
```

Open the load balancer in the Console and find its listener, backend set and health check. The backends are **nodes at a NodePort**.

**Never edit this load balancer in the Console.** The controller overwrites your change. Change the manifest instead.

### Common variations

| Need | Annotation |
|---|---|
| Private (internal) LB | `service.beta.kubernetes.io/oci-load-balancer-internal: "true"` |
| Choose the subnet | `service.beta.kubernetes.io/oci-load-balancer-subnet1: "<subnet-ocid>"` |
| Attach NSGs to the LB | `oci.oraclecloud.com/oci-network-security-groups: "<nsg-ocid>"` |
| Balancing policy | `oci.oraclecloud.com/loadbalancer-policy: "LEAST_CONNECTIONS"` |
| Only some nodes as backends | `oci.oraclecloud.com/node-label-selector: "pool=arm"` |
| Idle timeout | `service.beta.kubernetes.io/oci-load-balancer-connection-idle-timeout: "300"` |
| Who manages security rules | `oci.oraclecloud.com/security-rule-management-mode: "SL-All"`, `"SL-Frontend"`, `"NSG"` or `"None"` |

`"NSG"` is the best choice for production. OKE then creates a front-end NSG, and with `oci.oraclecloud.com/oci-backend-network-security-group` it also manages the node side.

### externalTrafficPolicy

| Value | Behaviour |
|---|---|
| `Cluster` (default) | Any node forwards to any pod. Even spread, but an extra hop and the source IP is lost |
| `Local` | Only nodes with a ready pod receive traffic. Keeps the source IP with an NLB |

## 8.6 Lab 8E: TLS at the load balancer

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

From Kubernetes 1.37 the TLS secret must be in the same namespace as the service. `-k` is needed because the certificate is self-signed.

## 8.7 Lab 8F: Network load balancer

Delete `demo-lb` first if you want to stay near the free limits.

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

For NLBs the security list mode is `None` by default, so rules are your job unless you set it. With `externalTrafficPolicy: Local` the client IP is preserved, so node rules must allow the **client's** address range on the NodePort range, not only the load balancer subnet.

## 8.8 Lab 8G: OCI Native Ingress Controller

The native ingress controller turns `Ingress` objects into an OCI Load Balancer, with listeners, routing policies and certificates. No proxy pods run in your cluster, and with VCN-native networking traffic goes directly to pod IPs.

> **Do not start new work with ingress-nginx.** The Kubernetes project retired it in March 2026, and it gets no more security fixes. The MyLearn course and older blogs still use it. Use this controller or the Gateway API.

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

**2. cert-manager and the add-on:**

```bash
kubectl apply -f https://github.com/cert-manager/cert-manager/releases/latest/download/cert-manager.yaml
kubectl -n cert-manager wait deploy --all --for=condition=Available --timeout=180s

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

On a basic cluster, install the same controller from its [Helm chart](https://github.com/oracle/oci-native-ingress-controller) and use instance principals.

**3. Class, parameters and Ingress.** Free the Always Free load balancer first with `kubectl -n demo delete svc demo-lb`.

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

**4. HTTPS.** Add this to the Ingress spec. The controller imports the secret into the OCI Certificates service.

```yaml
# fragment
tls:
  - hosts: [demo.example.com]
    secretName: demo-tls
```

To use an existing OCI certificate, set the annotation `oci-native-ingress.oraclecloud.com/certificate-ocid`. For a web application firewall, set `oci-native-ingress.oraclecloud.com/waf-policy-ocid`.

**5. Zero-downtime updates.** Label the namespace so a pod counts as ready only when the load balancer sees it as healthy:

```bash
kubectl label namespace demo podreadiness.ingress.oraclecloud.com/pod-readiness-gate-inject=enabled
```

**Limits to know:** an OCI Load Balancer supports 16 backend sets, and each service and port pair uses one. Large platforms need several IngressClasses.

**Troubleshooting:** `kubectl -n native-ingress-controller-system logs deploy/oci-native-ingress-controller`. Most failures are policy errors (404 `NotAuthorizedOrNotFound`).

## 8.9 Lab 8H: Gateway API with Envoy Gateway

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

```bash
kubectl apply -f gateway.yaml
GW_IP=$(kubectl -n demo get gateway public -o jsonpath='{.status.addresses[0].value}')
for i in $(seq 20); do curl -s -H "Host: demo.example.com" "http://$GW_IP"; done | grep -o 'version .*' | sort | uniq -c
```

About 10% of requests should reach version 2.0. Change the weights to complete a **canary release**. The Istio add-on also supports Gateway API, and adds service mesh features.

## 8.10 Lab 8I: OCI Service Operator and MySQL (paid, reading for most learners)

The OCI Service Operator for Kubernetes (OSOK) creates OCI services from Kubernetes manifests. Version 2 is split into one bundle per service and is currently marked **preview**, so do not use it in production.

| Step | Action |
|---|---|
| 1 | Install the [Operator SDK](https://sdk.operatorframework.io/), then `operator-sdk olm install` |
| 2 | Allow the operator to manage MySQL and use the subnet. See the [OSOK docs](https://github.com/oracle/oci-service-operator/tree/main/docs) |
| 3 | Install the MySQL bundle with `operator-sdk run bundle <bundle-image>`. Copy the image name and version from the repository |
| 4 | Create the admin secret with keys `username` and `password` |
| 5 | Apply a `DbSystem` like this one |

```yaml
# mysql-dbsystem.yaml
apiVersion: mysql.oracle.com/v1beta1
kind: DbSystem
metadata: {name: shop-db}
spec:
  compartmentId: ocid1.compartment.oc1..replace
  shapeName: MySQL.2
  subnetId: ocid1.subnet.oc1..replace-with-private-subnet
  adminUsername: {secret: {secretName: admin-secret}}
  adminPassword: {secret: {secretName: admin-secret}}
```

The subnet must be private, and must allow TCP 3306 from the pod subnet. Point WordPress from Lab 8A at the new endpoint by changing `WORDPRESS_DB_HOST`.

**Architect view:** using a managed database, created with Terraform or OSOK, usually beats running a database in pods. You get backups, patching and high availability.

## 8.11 Arm workloads

- Use `VM.Standard.A1.Flex` nodes, and an `aarch64` OKE image.
- Images must include `linux/arm64`. Check with `docker buildx imagetools inspect <image>`.
- In a mixed cluster, use the standard label:

```yaml
# fragment
nodeSelector:
  kubernetes.io/arch: arm64
```

## 8.12 GPU workloads (paid)

- Use a GPU shape with an OKE image whose name contains `GPU`. You cannot change a pool between GPU and non-GPU shapes.
- GPU shapes have a service limit of zero in most new tenancies. Request an increase first.
- Virtual nodes do not support GPUs.
- The NVIDIA GPU plugin (an OKE add-on) advertises GPUs as `nvidia.com/gpu`.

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

Taint GPU nodes so ordinary pods do not use this expensive capacity, and scale the pool to zero when it is idle.

## Common problems

| Symptom | Likely cause |
|---|---|
| `EXTERNAL-IP` stays `<pending>` | Run `kubectl describe svc`. Often the load balancer limit, a full subnet or a missing `--service-lb-subnet-ids` |
| Load balancer returns 502 | No healthy backend: failing readiness, wrong `targetPort`, or blocked NodePorts and 10256 |
| Connection times out | The load balancer subnet or NSG does not allow the listener port |
| `ImagePullBackOff` from OCIR | Secret in the wrong namespace, wrong username format, or expired token |
| `ImageInspectError` with `short name mode` | Use the full image name |

## Skill check

1. How do you keep a `LoadBalancer` service inside Always Free?
2. Which load balancer type supports UDP? Which terminates TLS?
3. Where must the image pull secret be?
4. What happens to manual Console changes on an OKE-created load balancer?
5. Why should new projects avoid ingress-nginx?
6. In which region type is the fault domain label most useful?
7. How does Gateway API do a 90/10 canary?
8. Which mode lets OKE manage rules in network security groups?

<details>
<summary>Answers</summary>

1. Use the flexible shape with minimum and maximum of 10 Mbps, and only one load balancer.
2. NLB supports UDP. The OCI Load Balancer terminates TLS.
3. In the same namespace as the pod.
4. The cloud controller manager overwrites them.
5. It was retired in March 2026 and gets no security fixes.
6. A region with a single availability domain.
7. With two weighted `backendRefs` in an HTTPRoute.
8. `security-rule-management-mode: "NSG"`.

</details>

## Clean up

```bash
kubectl delete -f gateway.yaml -f ingress.yaml --ignore-not-found
kubectl -n demo delete svc demo-lb demo-nlb --ignore-not-found
kubectl delete namespace shop
```

Keep the `demo` namespace for later modules.

## References

- [Load balancers and network load balancers](https://docs.oracle.com/en-us/iaas/Content/ContEng/Tasks/contengcreatingloadbalancer.htm)
- [Summary of annotations](https://docs.oracle.com/en-us/iaas/Content/ContEng/Tasks/contengcreatingloadbalancer_topic-Summaryofannotations.htm)
- [Supported labels](https://docs.oracle.com/en-us/iaas/Content/ContEng/Reference/contengsupportedlabelsusecases.htm)
- [Native ingress controller as an add-on](https://docs.oracle.com/en-us/iaas/Content/ContEng/Tasks/contengsettingupnativeingresscontroller-cluster-addon-top-level.htm)
- [ingress-nginx retirement announcement](https://kubernetes.io/blog/2025/11/11/ingress-nginx-retirement/)
- [Pulling images from OCIR](https://docs.oracle.com/en-us/iaas/Content/ContEng/Tasks/contengpullingimagesfromocir.htm)
- [Running applications on GPU nodes](https://docs.oracle.com/en-us/iaas/Content/ContEng/Tasks/contengrunninggpunodes.htm)
