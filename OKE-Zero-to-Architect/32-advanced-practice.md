# Module 32: Advanced Practice

**Level:** Advanced · **Cost:** Most labs are free on a local cluster. The Velero lab uses a little Object Storage

Previous: [Module 31: Incident stories and runbooks](31-incidents-and-runbooks.md) · [Course home](README.md) · Next: [Module 33: Study plans and revision cards](33-study-plans-revision-cards.md)

These topics are part of many job adverts and go beyond the OKE Specialist outline.

## Learning objectives

After this module you can:

- Examine a Linux server and a network in a fixed order
- Write your own Helm chart with checks
- Use Kustomize for several environments
- Enforce rules with Kyverno
- Back up and restore objects with Velero
- Decide if a service mesh is worth it

## 32.1 Linux in the first 60 seconds

"A server is slow. What do you do?" is a classic question. Go through four resources: CPU, memory, disk, network.

| Command | Question | Suspicious |
|---|---|---|
| `uptime` | How high is the load? | Load clearly above the number of CPUs |
| `dmesg -T \| tail -20` | What does the kernel report? | OOM kill, disk or network errors |
| `vmstat 1 5` | Who waits? | `r` above the CPUs, `si`/`so` not zero (swapping), high `wa` (disk) |
| `free -m` | Is memory left? | Small value in *available* (not in *free*) |
| `df -h`, `df -i` | Disk or inodes full? | Above 85% |
| `top` or `ps aux --sort=-%cpu \| head` | Which process? | |
| `ss -s`, `ss -tlnp` | Connections? Who listens? | Very many in *TIME-WAIT* or *SYN-SENT* |
| `journalctl -p err -b` | Errors since the start? | |

*Load* counts processes that run, wait for CPU, **or wait for the disk**. So a high load with a low CPU use points to the disk.

**Pressure (PSI)** shows directly how long processes wait: `cat /proc/pressure/cpu /proc/pressure/memory /proc/pressure/io`.

### On an OKE node

```bash
kubectl debug node/<node> -it --image=docker.io/library/busybox:1.37    # the file system of the node is under /host
chroot /host
systemctl status kubelet crio
crictl ps -a; crictl logs <container-id>
journalctl -u kubelet --since "15 min ago" | grep -iE 'error|fail'
```

This needs high rights, and works only on managed and self-managed nodes. Delete the debug pod afterwards.

## 32.2 Network in a fixed order

| Step | Question | Tool |
|---|---|---|
| 1 | Is the name resolved? | `dig +short name`, `getent hosts name` |
| 2 | Is there a route? | `ip route get <ip>` |
| 3 | Is the port open? | `nc -vz host 443` |
| 4 | Does TLS work? | `openssl s_client -connect host:443 -servername host` |
| 5 | Does the application answer? | `curl -v https://host/path` |
| 6 | Where is the time lost? | `curl -w` (below) |
| 7 | What is on the wire? | `tcpdump -ni any port 443` |

```bash
curl -so /dev/null -w 'dns %{time_namelookup}  tcp %{time_connect}  tls %{time_appconnect}  first byte %{time_starttransfer}  total %{time_total}\n' https://docs.oracle.com
```

The values add up from the start. If *first byte* is much later than *tls*, the application is slow, and not the network.

**In `tcpdump`:** only `SYN` packets without an answer means blocked. `RST` as an answer means that nobody listens.

All tools are in the image `docker.io/nicolaka/netshoot`. Start it next to a pod:

```bash
kubectl debug <pod> -it --image=docker.io/nicolaka/netshoot --target=<container>
```

## 32.3 Lab 32A: Write a Helm chart

In Module 3 you used `helm create`. It makes many files. Here you write a small chart yourself, and understand every line.

| File | Content |
|---|---|
| `Chart.yaml` | Name and versions |
| `values.yaml` | Default settings. The "interface" of your chart |
| `values.schema.json` | Rules for the settings |
| `templates/` | Kubernetes YAML with placeholders |
| `templates/_helpers.tpl` | Parts that are used several times |

```bash
mkdir -p ~/oke-course/helm/shop/templates && cd ~/oke-course/helm
cat > shop/Chart.yaml <<'EOT'
apiVersion: v2
name: shop
description: A small web application for the OKE course
type: application
version: 0.1.0        # version of the chart
appVersion: "1.0"     # version of the application
EOT
cat > shop/values.yaml <<'EOT'
replicaCount: 2
image:
  repository: docker.io/library/nginx
  tag: "1.29-alpine"
service:
  type: ClusterIP
  port: 80
resources:
  requests:
    cpu: 50m
    memory: 64Mi
  limits:
    memory: 128Mi
config:
  LOG_LEVEL: info
autoscaling:
  enabled: false
  maxReplicas: 5
EOT
cat > shop/values.schema.json <<'EOT'
{
  "type": "object",
  "required": ["image", "replicaCount"],
  "properties": {
    "replicaCount": {"type": "integer", "minimum": 1},
    "image": {
      "type": "object",
      "required": ["repository", "tag"],
      "properties": {"tag": {"type": "string", "not": {"const": "latest"}}}
    }
  }
}
EOT
cat > shop/templates/_helpers.tpl <<'EOT'
{{- define "shop.labels" -}}
app.kubernetes.io/name: {{ .Chart.Name }}
app.kubernetes.io/instance: {{ .Release.Name }}
{{- end }}
EOT
```

```bash
cd ~/oke-course/helm
cat > shop/templates/app.yaml <<'EOT'
apiVersion: v1
kind: ConfigMap
metadata:
  name: {{ .Release.Name }}-config
  labels: {{- include "shop.labels" . | nindent 4 }}
data:
  {{- range $key, $value := .Values.config }}
  {{ $key }}: {{ $value | quote }}
  {{- end }}
---
apiVersion: apps/v1
kind: Deployment
metadata:
  name: {{ .Release.Name }}
  labels: {{- include "shop.labels" . | nindent 4 }}
spec:
  {{- if not .Values.autoscaling.enabled }}
  replicas: {{ .Values.replicaCount }}
  {{- end }}
  selector:
    matchLabels: {{- include "shop.labels" . | nindent 6 }}
  template:
    metadata:
      labels: {{- include "shop.labels" . | nindent 8 }}
      annotations:
        checksum/config: {{ toJson .Values.config | sha256sum }}
    spec:
      containers:
        - name: web
          image: "{{ .Values.image.repository }}:{{ .Values.image.tag }}"
          envFrom:
            - configMapRef:
                name: {{ .Release.Name }}-config
          ports:
            - name: http
              containerPort: 80
          readinessProbe:
            httpGet:
              path: /
              port: http
          resources: {{- toYaml .Values.resources | nindent 12 }}
---
apiVersion: v1
kind: Service
metadata:
  name: {{ .Release.Name }}
  labels: {{- include "shop.labels" . | nindent 4 }}
spec:
  type: {{ .Values.service.type }}
  selector: {{- include "shop.labels" . | nindent 4 }}
  ports:
    - port: {{ .Values.service.port }}
      targetPort: http
EOT
cat > shop/templates/hpa.yaml <<'EOT'
{{- if .Values.autoscaling.enabled }}
apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata:
  name: {{ .Release.Name }}
  labels: {{- include "shop.labels" . | nindent 4 }}
spec:
  scaleTargetRef:
    apiVersion: apps/v1
    kind: Deployment
    name: {{ .Release.Name }}
  minReplicas: {{ .Values.replicaCount }}
  maxReplicas: {{ .Values.autoscaling.maxReplicas }}
  metrics:
    - type: Resource
      resource:
        name: cpu
        target:
          type: Utilization
          averageUtilization: 70
{{- end }}
EOT
cat > values-prod.yaml <<'EOT'
replicaCount: 3
config:
  LOG_LEVEL: warn
autoscaling:
  enabled: true
  maxReplicas: 10
EOT
```

**How to read it**

| Part | Meaning |
|---|---|
| `{{ .Values.replicaCount }}` | Value from `values.yaml`, or from your file or `--set` |
| `{{ .Release.Name }}` | The name you give at installation |
| `{{- ... }}` | The dash removes the empty space before it |
| `include ... \| nindent 4` | Puts a helper in, with a new line and 4 spaces |
| `toYaml` | Takes a complete block over |
| `range`, `if` | Loop and condition |
| `checksum/config` | Changes if the settings change. So the pods start again, which Kubernetes does not do by itself for a ConfigMap |
| No `replicas` with an HPA | Otherwise each upgrade would set the number back |

**Picture: how Helm works**

```mermaid
flowchart LR
  T["templates/<br/>YAML with gaps"] --> H["helm"]
  V["values.yaml<br/>defaults"] --> H
  P["values-prod.yaml<br/>your changes"] --> H
  H --> Y["Finished YAML"] --> K["Cluster"]
  H --> R["Release history:<br/>1, 2, 3"]
  R -.->|"helm rollback"| K
```

**How to read it**

1. Helm fills the gaps in the templates with values.
2. Values come in layers. Your file wins over the defaults, and `--set` wins over both.
3. `helm template` shows the box *Finished YAML*, without touching the cluster. Use it before each change.
4. Helm remembers each version. So you can go back with one command.

**Check, install, change, go back:**

```bash
helm lint ./shop
helm template shop ./shop -f values-prod.yaml | less             # look at the result first
helm template shop ./shop --set image.tag=latest                 # refused by the schema
helm upgrade --install shop ./shop -n shop --create-namespace
helm upgrade shop ./shop -n shop -f values-prod.yaml
helm history shop -n shop
helm rollback shop 1 -n shop
helm uninstall shop -n shop
```

**Store the chart in OCIR.** Charts can be kept in the same registry as images:

```bash
source ~/oke-course/env.sh && cd ~/oke-course/helm
helm package ./shop
oci artifacts container repository create -c "$COMPARTMENT_ID" --display-name charts/shop --is-public false
helm registry login "$OCIR_HOST"
helm push shop-0.1.0.tgz "oci://$OCIR_HOST/$OCIR_NS/charts"
```

## 32.4 Lab 32B: Kustomize

Kustomize is part of `kubectl`. You have a complete base, and each environment changes only what is different.

```bash
mkdir -p ~/oke-course/kustomize/base ~/oke-course/kustomize/prod && cd ~/oke-course/kustomize
kubectl create deployment web --image=docker.io/library/nginx:1.28-alpine --dry-run=client -o yaml > base/deployment.yaml
cat > base/kustomization.yaml <<'EOT'
resources:
  - deployment.yaml
EOT
cat > prod/kustomization.yaml <<'EOT'
namespace: prod
resources:
  - ../base
replicas:
  - name: web
    count: 3
images:
  - name: docker.io/library/nginx
    newTag: 1.29-alpine
patches:
  - target:
      kind: Deployment
      name: web
    patch: |-
      - op: add
        path: /spec/template/spec/containers/0/resources
        value:
          requests: {cpu: 50m, memory: 64Mi}
EOT
kubectl kustomize prod            # look
kubectl create namespace prod
kubectl apply -k prod             # apply
```

Argo CD understands both Helm and Kustomize.

## 32.5 Lab 32C: Rules with Kyverno

Pod Security Admission knows three fixed levels. A **policy engine** checks *your* rules: only our registry, no `latest`, each team must set a label.

> **Look at the date of examples.** Old Kyverno articles use the type `ClusterPolicy`. It was marked as deprecated in version 1.17, and new policies use types such as `ValidatingPolicy`. They are written in **CEL**, a small language that Kubernetes itself also uses.

```bash
helm repo add kyverno https://kyverno.github.io/kyverno/
helm upgrade --install kyverno kyverno/kyverno -n kyverno --create-namespace --set admissionController.replicas=3
kubectl -n kyverno get pods
```

```yaml
# policy.yaml
apiVersion: policies.kyverno.io/v1
kind: ValidatingPolicy
metadata:
  name: safe-pods
spec:
  validationActions: [Audit]
  matchConstraints:
    resourceRules:
      - apiGroups: [""]
        apiVersions: [v1]
        operations: [CREATE, UPDATE]
        resources: [pods]
    namespaceSelector:
      matchExpressions:
        - key: kubernetes.io/metadata.name
          operator: NotIn
          values: [kube-system, kyverno]
  validations:
    - message: "Use a fixed image tag, not latest."
      expression: >-
        object.spec.containers.all(c, c.image.contains('@') ||
        (c.image.split('/')[size(c.image.split('/')) - 1].contains(':') && !c.image.endsWith(':latest')))
    - message: "Set CPU and memory requests."
      expression: >-
        object.spec.containers.all(c, has(c.resources) && has(c.resources.requests) &&
        'cpu' in c.resources.requests && 'memory' in c.resources.requests)
```

| Line | Meaning |
|---|---|
| `validationActions: [Audit]` | First only report. Later change it to `Deny` |
| `matchConstraints` | Which objects are checked |
| `namespaceSelector` | Not in system namespaces, so that a fault does not stop the cluster ([story 4](31-incidents-and-runbooks.md)) |
| `object.spec.containers.all(c, ...)` | Must be true for *every* container |

**Test without a cluster** with the [Kyverno CLI](https://kyverno.io/docs/kyverno-cli/). This belongs in your pipeline:

```bash
cat > good.yaml <<'EOT'
apiVersion: v1
kind: Pod
metadata:
  name: good
spec:
  containers:
    - name: web
      image: docker.io/library/nginx:1.29-alpine
      resources:
        requests:
          cpu: 50m
          memory: 64Mi
EOT
kubectl run bad --image=docker.io/library/nginx:latest --dry-run=client -o yaml > bad.yaml
kyverno apply policy.yaml --resource good.yaml --resource bad.yaml      # one passes, one fails
```

**Then in the cluster:**

```bash
kubectl apply -f policy.yaml
kubectl apply -f bad.yaml                      # permitted, because of Audit
kubectl get policyreport -A                    # the finding is listed after a short time
kubectl patch validatingpolicy safe-pods --type=merge -p '{"spec":{"validationActions":["Deny"]}}'
kubectl delete pod bad && kubectl apply -f bad.yaml    # refused, with your message
```

**Clean up:** `kubectl delete validatingpolicy safe-pods`, then `helm uninstall kyverno -n kyverno`.

Without an extra tool, Kubernetes has its own `ValidatingAdmissionPolicy` with the same CEL language. It is enough for simple checks. Kyverno adds reports, changing objects, creating objects and checking signatures. *Gatekeeper* is a well-known alternative with the language Rego.

## 32.6 Lab 32D: Backup with Velero

**Velero** stores Kubernetes objects, and if you want also the content of volumes, in Object Storage. Use it against deletion by mistake, for moves between clusters, and as part of disaster recovery.

It does not replace the backup of a database. A copy of files while the database writes can be unusable. Use the tool of the database for that.

**1. Bucket and key.** Velero speaks the S3 protocol, which OCI Object Storage also understands. For this it needs a *Customer Secret Key*. Create it in your user profile, best for a technical user with rights only for this bucket.

```bash
source ~/oke-course/env.sh
oci os bucket create -c "$COMPARTMENT_ID" --name velero
read -rp "Access key: " ACCESS_KEY; read -rsp "Secret key: " SECRET_KEY; echo
umask 077
cat > velero-credentials <<EOT
[default]
aws_access_key_id=$ACCESS_KEY
aws_secret_access_key=$SECRET_KEY
EOT
```

**2. Install.** Get the CLI from the [Velero releases](https://github.com/vmware-tanzu/velero/releases). Look in the [compatibility table](https://github.com/vmware-tanzu/velero-plugin-for-aws) for the plugin version that fits.

```bash
export PLUGIN_VERSION=v1.15.0        # replace it with the version from the table
velero install --provider aws \
  --plugins "docker.io/velero/velero-plugin-for-aws:$PLUGIN_VERSION" \
  --bucket velero --secret-file ./velero-credentials \
  --use-volume-snapshots=false --use-node-agent \
  --backup-location-config "region=$REGION,s3ForcePathStyle=true,s3Url=https://$OCIR_NS.compat.objectstorage.$REGION.oraclecloud.com"
velero backup-location get        # must be "Available"
rm velero-credentials
```

If uploads fail with a checksum error, look at the option `checksumAlgorithm` in the description of the plugin. Some S3-compatible services need it.

**3. Backup, accident, restore.**

```bash
velero backup create demo-1 --include-namespaces demo --default-volumes-to-fs-backup --wait
velero backup describe demo-1 --details
kubectl delete namespace demo                 # the "accident". Only in a lab!
velero restore create --from-backup demo-1 --wait
kubectl -n demo get all,pvc
```

**4. Every night, kept for 30 days:**

```bash
velero schedule create nightly --schedule "0 2 * * *" --include-namespaces demo --ttl 720h
```

**Picture: backup and restore with Velero**

```mermaid
flowchart LR
  subgraph A["Cluster A"]
    O["Objects"] & F["Files in volumes"] --> V["Velero"]
  end
  V -->|backup| B["Bucket in<br/>Object Storage"]
  B -->|restore| V2["Velero"]
  subgraph C["Cluster A again, or cluster B"]
    V2 --> N["Objects and<br/>volumes"]
  end
```

**How to read it**

1. The backup lies **outside** the cluster. Only so does it help if the cluster is lost.
2. The restore can go to the same cluster or to a different one. So it is also a tool for moving.
3. For a real disaster, the bucket should be copied to another region as well.
4. Both arrows must be tested. Most people test only the left one.

**Good to know**

- `--default-volumes-to-fs-backup` copies files with an agent on each node. So it does not work on virtual nodes.
- Load balancers get a **new** address after a restore, unless you reserved one.
- In another cluster, StorageClass names may differ. Velero can translate them.
- The backup contains your Secrets. Protect the bucket as you protect the cluster.
- With GitOps you restore objects from Git first, and need Velero only for the rest.

**Clean up:** `velero uninstall`, then empty and delete the bucket, and delete the Customer Secret Key.

## 32.7 Service mesh: do you need it?

[Module 8](08-deployments-and-load-balancing.md) installs the Istio add-on. Here is the decision.

| Function | Without a mesh | With a mesh |
|---|---|---|
| Encryption between services | TLS in each application | Automatic mTLS |
| Who may call whom? | Network policy by label and port | Also by identity, path and method |
| Canary for internal calls | Difficult | Weights in a rule |
| Retries and timeouts | In each application | In the mesh |
| Uniform metrics | Libraries | Automatic |
| **Price** | None | More CPU and memory, one more system to upgrade, harder troubleshooting |

**Picture: a call with and without a mesh**

```mermaid
flowchart TB
  subgraph O["Without a mesh"]
    direction LR
    A1["shop"] -->|"open text"| B1["orders"]
  end
  subgraph M["With a mesh"]
    direction LR
    A2["shop"] --> P1["Proxy"] ==>|"mTLS, retry,<br/>metrics"| P2["Proxy"] --> B2["orders"]
  end
  O ~~~ M
```

**How to read it**

1. Above, the two programs talk directly.
2. Below, each has a proxy at its side. The programs do not know about it and need no change.
3. Encryption, repetition and measurement happen between the proxies.
4. But there are two more stations on the way. They need memory, and they are two more places to look for a fault.

**Two forms.** *Sidecar:* one proxy in each pod. Complete functions, more memory. *Ambient:* one shared proxy on each node for encryption, and an extra one for layer 7 only where needed. Check which form your add-on version supports.

**Strict mTLS in one namespace** (needs Istio and pods with the proxy):

```yaml
apiVersion: security.istio.io/v1
kind: PeerAuthentication
metadata:
  name: default
  namespace: demo
spec:
  mtls:
    mode: STRICT
```

Start with `PERMISSIVE`, which accepts both. When all pods have the proxy, change to `STRICT`. Pods outside the mesh can then no longer call the services.

> *In an interview:* "I would introduce a mesh when several teams need encryption and traffic control between many services, and somebody operates it. For ten services, I start with network policies and a Gateway."

## Skill check

1. The load is 20 on a machine with 4 CPUs, but the CPU is 90% idle. What do you suspect?
2. `tcpdump` shows SYN packets without any answer. What does this mean?
3. Why does the chart contain `checksum/config`?
4. Why should a new Kyverno rule start with `Audit`?
5. Why is a Velero backup of a running database risky?
6. When is a service mesh too much?

<details>
<summary>Answers</summary>

1. Processes wait for the disk or a network file system.
2. The packets are blocked, or there is no route back.
3. A changed ConfigMap does not restart pods. The changed annotation does.
4. You see which existing workloads would be refused, without stopping them.
5. The files can be from different moments. Use the backup of the database.
6. With few services, or when nobody has time to operate it.

</details>

## Key points to remember

- Go through CPU, memory, disk and network in order.
- Name, route, port, TLS, application: from the bottom to the top.
- Look at `helm template` before you install.
- Policies: report first, then enforce, and never lock out system namespaces.
- A backup counts only after a successful restore.
- Take a mesh for a need, not for the fashion.

## References

- [Helm: chart template guide](https://helm.sh/docs/chart_template_guide/)
- [Kustomize](https://kubernetes.io/docs/tasks/manage-kubernetes-objects/kustomization/)
- [Kyverno: move to CEL policies](https://kyverno.io/docs/guides/migration-to-cel/)
- [Velero with OCI Object Storage (Oracle tutorial)](https://docs.oracle.com/en/learn/aks-eks-to-oke-migration-velero/)
- [Istio security](https://istio.io/latest/docs/concepts/security/)
