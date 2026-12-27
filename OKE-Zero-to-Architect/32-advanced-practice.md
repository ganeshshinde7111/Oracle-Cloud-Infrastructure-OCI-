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

## Time plan

**Total time.** First round: **4 h 15 min** in 4 sessions · Second round: **+10 min**

| Part | Time | Round | Session |
|---|---|---|---|
| 32.1 Linux in the first 60 seconds | 10 min | First | 1 |
| 32.2 Network in a fixed order | 5 min | First | 1 |
| 32.3 Lab 32A: Write a Helm chart | 1 h 30 min | First | 2 |
| 32.4 Lab 32B: Kustomize | 30 min | First | 3 |
| 32.5 Lab 32C: Rules with Kyverno | 45 min | First | 3 |
| 32.6 Lab 32D: Backup with Velero | 1 h | First | 4 |
| 32.7 Service mesh: do you need it? | 10 min | Second |  |
| Skill check | 10 min | First | 4 |
| Key points to remember | 5 min | First | 4 |

The times are estimates for a first try. [How to use them](README.md#how-much-time-you-need).

## 32.1 Linux in the first 60 seconds

*Time: about 10 min*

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

**What each line does**

- `kubectl debug node/<node> -it --image=...`: starts a pod on this node and shows you the node's disk at `/host`.
- `chroot /host`: makes this disk your root folder, so you can use the programs of the node.
- `systemctl status kubelet crio`: do the two most important services run?
- `crictl ps -a; crictl logs <container-id>`: all containers, also stopped ones, and the output of one.
- `journalctl -u kubelet --since "15 min ago" | grep -iE 'error|fail'`: only the errors of the last 15 minutes.

This needs high rights, and works only on managed and self-managed nodes. Delete the debug pod afterwards.

## 32.2 Network in a fixed order

*Time: about 5 min*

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

**What each line does**

- `curl -so /dev/null`: opens the page and throws the content away. You want only the times.
- `-w 'dns %{time_namelookup} ...'`: prints how many seconds had passed after each step.

The values add up from the start. If *first byte* is much later than *tls*, the application is slow, and not the network.

**In `tcpdump`:** only `SYN` packets without an answer means blocked. `RST` as an answer means that nobody listens.

All tools are in the image `docker.io/nicolaka/netshoot`. Start it next to a pod:

```bash
kubectl debug <pod> -it --image=docker.io/nicolaka/netshoot --target=<container>
```

**What each line does**

- `kubectl debug <pod> -it --image=.../netshoot --target=<container>`: a tool container in the same pod. It has the same network address as your program, and `--target` also lets it see the processes.

## 32.3 Lab 32A: Write a Helm chart

> **Time:** about 1 h 30 min
>
> **What we do:** You write a Helm chart from an empty folder.
>
> **Why:** At work you will read and change charts much more often than install them.
>
> **How:** Placeholders in the YAML, values in a separate file, and a schema that refuses mistakes.
>
> **You are done when:** You can install, change and go back, and `latest` is refused.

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

**What each line does**

- `mkdir -p ~/oke-course/helm/shop/templates && cd ...`: Helm expects exactly these names.
- `cat > shop/Chart.yaml`: the label on the package.
- `cat > shop/values.yaml`: the settings that a user may change, with good defaults.
- `cat > shop/values.schema.json`: the rules. Here: at least one replica, and never the tag `latest`.
- `cat > shop/templates/_helpers.tpl`: a small text that several files use. The `_` means: this makes no object.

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

**What each line does**

- `cd ~/oke-course/helm`: the folder of the chart.
- `cat > shop/templates/app.yaml`: ConfigMap, Deployment and Service, with placeholders in `{{ }}`.
- `cat > shop/templates/hpa.yaml`: the whole file is inside an `if`. It makes an object only when `autoscaling.enabled` is true.
- `cat > values-prod.yaml`: only what is different in production.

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

**What each line does**

- `helm lint ./shop`: looks for mistakes.
- `helm template shop ./shop -f values-prod.yaml | less`: shows the finished YAML. `q` closes it.
- `helm template shop ./shop --set image.tag=latest`: must fail. This proves that your rule works.
- `helm upgrade --install shop ./shop -n shop --create-namespace`: installs, or updates if it already exists. Pipelines use this form.
- `helm upgrade shop ./shop -n shop -f values-prod.yaml`: changes to the production values.
- `helm history ...`, `helm rollback shop 1 ...`: shows the versions and goes back to the first.
- `helm uninstall shop -n shop`: removes it.

**Store the chart in OCIR.** Charts can be kept in the same registry as images:

```bash
source ~/oke-course/env.sh && cd ~/oke-course/helm
helm package ./shop
oci artifacts container repository create -c "$COMPARTMENT_ID" --display-name charts/shop --is-public false
helm registry login "$OCIR_HOST"
helm push shop-0.1.0.tgz "oci://$OCIR_HOST/$OCIR_NS/charts"
```

**What each line does**

- `source ~/oke-course/env.sh && cd ~/oke-course/helm`: loads your settings.
- `helm package ./shop`: makes one file from the folder.
- `oci artifacts container repository create ...`: the place for it in the registry.
- `helm registry login "$OCIR_HOST"`, `helm push ...`: signs in (user `<namespace>/<username>`, password: auth token) and sends the file.

## 32.4 Lab 32B: Kustomize

> **Time:** about 30 min
>
> **What we do:** You describe one application for two environments without copying files.
>
> **Why:** Copies drift apart. Then test is no longer like production.
>
> **How:** A *base* is complete, and each environment lists only its differences.
>
> **You are done when:** `kubectl kustomize prod` shows 3 replicas and the newer image.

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

**What each line does**

- `mkdir -p .../base .../prod && cd ...`: one folder for the base, and one for each environment.
- `kubectl create deployment web ... --dry-run=client -o yaml > base/deployment.yaml`: makes the YAML and creates nothing.
- `cat > base/kustomization.yaml`: the list of files that belong together.
- `cat > prod/kustomization.yaml`: the differences: namespace, three replicas, a newer image and resources.
- `kubectl kustomize prod`: shows the result.
- `kubectl create namespace prod`, `kubectl apply -k prod`: `-k` means "build it with Kustomize, and then apply it".

Argo CD understands both Helm and Kustomize.

## 32.5 Lab 32C: Rules with Kyverno

> **Time:** about 45 min, and 5 min of it is waiting
>
> **What we do:** You write your own rules for what may run.
>
> **Why:** Three fixed levels are not enough for a company.
>
> **How:** First report (`Audit`), and later refuse (`Deny`).
>
> **You are done when:** The bad pod is first reported, and then refused with your message.

Pod Security Admission knows three fixed levels. A **policy engine** checks *your* rules: only our registry, no `latest`, each team must set a label.

> **Look at the date of examples.** Old Kyverno articles use the type `ClusterPolicy`. It was marked as deprecated in version 1.17, and new policies use types such as `ValidatingPolicy`. They are written in **CEL**, a small language that Kubernetes itself also uses.

```bash
helm repo add kyverno https://kyverno.github.io/kyverno/
helm upgrade --install kyverno kyverno/kyverno -n kyverno --create-namespace --set admissionController.replicas=3
kubectl -n kyverno get pods
```

**What each line does**

- `helm repo add ...`, `helm upgrade --install kyverno ... --set admissionController.replicas=3`: installs Kyverno with three copies. If it is down, the cluster may refuse new pods, so one copy is too few.
- `kubectl -n kyverno get pods`: all must be `Running`.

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

**What each line does**

- `cat > good.yaml`: a pod that follows both rules.
- `kubectl run bad ... --dry-run=client -o yaml > bad.yaml`: a pod that breaks them: `latest`, and no requests.
- `kyverno apply policy.yaml --resource ...`: tests both files on your computer.

**Then in the cluster:**

```bash
kubectl apply -f policy.yaml
kubectl apply -f bad.yaml                      # permitted, because of Audit
kubectl get policyreport -A                    # the finding is listed after a short time
kubectl patch validatingpolicy safe-pods --type=merge -p '{"spec":{"validationActions":["Deny"]}}'
kubectl delete pod bad && kubectl apply -f bad.yaml    # refused, with your message
```

**What each line does**

- `kubectl apply -f policy.yaml`, `kubectl apply -f bad.yaml`: the rule is active, but only watches.
- `kubectl get policyreport -A`: here is the finding. In real life, you now clean up for some weeks.
- `kubectl patch validatingpolicy ... ["Deny"]`: from now on it refuses.
- `kubectl delete pod bad && kubectl apply -f bad.yaml`: the second try is refused, with the text that you wrote.

**Clean up:** `kubectl delete validatingpolicy safe-pods`, then `helm uninstall kyverno -n kyverno`.

Without an extra tool, Kubernetes has its own `ValidatingAdmissionPolicy` with the same CEL language. It is enough for simple checks. Kyverno adds reports, changing objects, creating objects and checking signatures. *Gatekeeper* is a well-known alternative with the language Rego.

## 32.6 Lab 32D: Backup with Velero

> **Time:** about 1 h, and 10 min of it is waiting
>
> **What we do:** You back up a whole namespace, delete it, and bring it back.
>
> **Why:** A backup counts only after a restore that worked.
>
> **How:** Velero saves objects and volume data in Object Storage.
>
> **You are done when:** After the "accident" all objects are back.

**Velero** stores Kubernetes objects, and if you want also the content of volumes, in Object Storage. Use it against deletion by mistake, for moves between clusters, and as part of disaster recovery.

It does not replace the backup of a database. A copy of files while the database writes can be unusable. Use the tool of the database for that.

**1. Bucket and key.** Velero speaks the S3 protocol, which OCI Object Storage also understands. For this it needs a *Customer Secret Key*. Create it in your user profile, best for a technical user with rights only for this bucket.

```bash
source ~/oke-course/env.sh
oci os bucket create -c "$COMPARTMENT_ID" --name velero
```

**Run the next line alone**, and answer both questions:

```bash
read -rp "Access key: " ACCESS_KEY; read -rsp "Secret key: " SECRET_KEY; echo
```

Then go on:

```bash
umask 077
cat > velero-credentials <<EOT
[default]
aws_access_key_id=$ACCESS_KEY
aws_secret_access_key=$SECRET_KEY
EOT
```

**What each line does**

- `source ~/oke-course/env.sh`, `oci os bucket create ... --name velero`: the place for the backups.
- `read -rp ...`, `read -rsp ...`: asks for the key. `-s` hides the secret part.
- `umask 077`: files that you make from now on can be read only by you.
- `cat > velero-credentials <<EOT`: the file in the form that S3 tools expect.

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

**What each line does**

- `export PLUGIN_VERSION=...`: the version from the table.
- `velero install --provider aws ...`: installs Velero. `aws` is only the *language* (S3). `s3Url` sends it to OCI.
- `--use-volume-snapshots=false --use-node-agent`: copy files, and do not use cloud snapshots.
- `velero backup-location get`: `Available` means that Velero can reach the bucket.
- `rm velero-credentials`: the key is now in the cluster. Do not leave a copy on your disk.

If uploads fail with a checksum error, look at the option `checksumAlgorithm` in the description of the plugin. Some S3-compatible services need it.

**3. Backup, accident, restore.**

```bash
velero backup create demo-1 --include-namespaces demo --default-volumes-to-fs-backup --wait
velero backup describe demo-1 --details       # STOP if "Phase" is not "Completed"
kubectl -n velero get podvolumebackups        # one line for each volume that was saved
```

**What each line does**

- `velero backup create demo-1 --include-namespaces demo ... --wait`: saves all objects and volume files of `demo`.
- `velero backup describe demo-1 --details`: shows what is in it, and if there were errors. **Go on only if the phase is `Completed`.** If it is `Failed` or `FailedValidation`, there is no backup, and the next step would really destroy your application.
- `kubectl -n velero get podvolumebackups`: the volumes whose *files* were saved. If your application has a volume and it is not in this list, its data is **not** in the backup. The list is empty for an application without volumes.

```bash
kubectl delete namespace demo                 # the "accident". Only in a lab!
velero restore create --from-backup demo-1 --wait
kubectl -n demo get all,pvc
```

**What each line does**

- `kubectl delete namespace demo`: the accident.
- `velero restore create --from-backup demo-1 --wait`: brings it back.
- `kubectl -n demo get all,pvc`: the check.

**4. Every night, kept for 30 days:**

```bash
velero schedule create nightly --schedule "0 2 * * *" --include-namespaces demo --ttl 720h
```

**What each line does**

- `velero schedule create nightly --schedule "0 2 * * *" ... --ttl 720h`: every night at 2:00. After 720 hours, which is 30 days, each backup is deleted.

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

**"Completed" does not prove that your data was saved.** We saw this in a test on a local *kind* cluster: backup and restore both said `Completed`, but the file in the volume was empty again. The disks of *kind* are of the type `hostPath`, and Velero leaves them out with only a warning in its log. To try the lab with a volume on *kind*, add the annotation `volumeType: local` to the PVC. Everywhere else the rule is the same: after a restore, **look into the application** and check that yesterday's data is there.

**Good to know**

- `--default-volumes-to-fs-backup` copies files with an agent on each node. So it does not work on virtual nodes.
- Load balancers get a **new** address after a restore, unless you reserved one.
- In another cluster, StorageClass names may differ. Velero can translate them.
- The backup contains your Secrets. Protect the bucket as you protect the cluster.
- With GitOps you restore objects from Git first, and need Velero only for the rest.

**Clean up:** `velero uninstall`, then empty and delete the bucket, and delete the Customer Secret Key.

## 32.7 Service mesh: do you need it?

*Time: about 10 min*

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

**The important lines**

- `mode: STRICT`: only encrypted connections with a certificate are accepted.
- `name: default ... namespace: demo`: the name `default` makes the rule valid for the whole namespace.

Start with `PERMISSIVE`, which accepts both. When all pods have the proxy, change to `STRICT`. Pods outside the mesh can then no longer call the services.

> *In an interview:* "I would introduce a mesh when several teams need encryption and traffic control between many services, and somebody operates it. For ten services, I start with network policies and a Gateway."

## Skill check

*Time: about 10 min*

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

*Time: about 5 min*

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
