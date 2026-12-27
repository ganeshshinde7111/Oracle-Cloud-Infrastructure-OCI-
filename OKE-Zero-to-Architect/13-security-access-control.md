# Module 13: Security I: Identity, Access and Network Policy

**Level:** Advanced · **Cost:** RBAC and pod security labs run on any cluster, even `kind`. Workload identity needs an enhanced cluster · **MyLearn module covered:** 11 (service account token, access control, RBAC)

Previous: [Module 12: Observability](12-observability.md) · [Course home](README.md) · Next: [Module 14: Security II](14-security-images-encryption.md)

> **Before you start.** You need: the namespace `demo` from Lab 8B. For Lab 13G also the application `shop` from Lab 8A.
>
> First load your settings with `source ~/oke-course/env.sh`. Quick check: `kubectl get ns demo shop`. If something is missing, see [Come back after a break](00-setup-accounts-and-cost.md#08-come-back-after-a-break).

## Learning objectives

After this module you can:

- Explain how OCI IAM and Kubernetes RBAC work together
- Grant people and pipelines the least access they need
- Give pods access to OCI services without stored keys
- Restrict pods with Pod Security Admission and network policies

## Time plan

**Total time.** First round: **3 h 45 min** in 3 sessions · Second round: **+5 min**

| Part | Time | Round | Session |
|---|---|---|---|
| Start from zero | 10 min | First | 1 |
| 13.1 Layers of defence | 5 min | First | 1 |
| 13.2 IAM and RBAC together | 10 min | First | 1 |
| 13.3 Lab 13A: Make someone a cluster administrator | 10 min | First | 1 |
| 13.4 Lab 13B: Role and RoleBinding for a team | 20 min | First | 1 |
| 13.5 Lab 13C: ClusterRole that lists secrets | 15 min | First | 1 |
| 13.6 Lab 13D: Kubeconfig for a pipeline | 30 min | First | 2 |
| 13.7 Lab 13E: Workload identity (enhanced cluster) | 35 min | First | 2 |
| 13.8 Lab 13F: Pod Security Admission | 20 min | First | 2 |
| 13.9 Lab 13G: Network policies | 45 min | First | 3 |
| 13.10 Protecting the API endpoint and network | 5 min | Second |  |
| Key points to remember | 5 min | First | 3 |
| Skill check | 10 min | First | 3 |
| Clean up | 10 min | First | 3 |

The times are estimates for a first try. [How to use them](README.md#how-much-time-you-need).

## Start from zero

*Time: about 10 min*

**Before this module:** policies and groups ([Foundation 2](00-2-foundations-cloud-and-oci.md)), namespaces and pods ([Module 3](03-kubernetes-basics.md)).

### The problem

By default, every pod can talk to every other pod. A simple web pod with a security hole then becomes a way to the payment database. And if every developer is an administrator, one wrong command deletes production.

### The idea: many locks

A bank does not trust one door. There is a fence, a guard, a badge, a safe and a camera. If one fails, the next one helps. This is **defence in depth**. The second principle is **least privilege**: everybody gets only the keys for their own work.

### Two systems for permissions

This confuses almost everybody at first. There are **two** offices that check you:

| | OCI IAM | Kubernetes RBAC |
|---|---|---|
| Protects | OCI resources: cluster, VCN, disks | Objects in the cluster: pods, secrets |
| Written as | A policy sentence | Role and RoleBinding in YAML |
| Example question | May Asha upgrade the cluster? | May Asha read secrets in the namespace `shop`? |

It is like the building and the office: IAM opens the building, RBAC opens the rooms. **One exception:** a person with `manage clusters` in IAM has the master key. This person can do everything inside, also without an RBAC role. So give normal users only `use clusters`.

### New words

| Word | Meaning |
|---|---|
| **Role** | A list of permitted actions in one namespace |
| **ClusterRole** | The same for the whole cluster |
| **RoleBinding** | Connects a role with a person or program. Without it, a role does nothing |
| **ServiceAccount** | The identity of a *program* in the cluster |
| **Workload identity** | OCI trusts a ServiceAccount, so that a pod can use OCI without a stored key |
| **Network policy** | A firewall between pods |
| **Pod Security Admission** | A check at the entrance that refuses dangerous pods |
| **Privileged container** | A container with almost all rights on the node. Avoid it |

**Picture: one attack, five locks**

```mermaid
flowchart LR
  A["Attacker"] --> W["WAF and<br/>firewall"] --> I["IAM and RBAC"] --> P["Pod Security:<br/>no root"] --> N["Network policy:<br/>no other pods"] --> E["Encryption:<br/>data unreadable"] --> D["Your data"]
```

**How to read it**

1. The attacker must open **all** locks to reach the data.
2. No single lock is perfect. That is why there are several, of different kinds.
3. Ask for each application: if this lock fails, what stops the attacker next?

## 13.1 Layers of defence

*Time: about 5 min*

| Layer | Controls |
|---|---|
| OCI account | MFA, compartments, IAM policies, Cloud Guard |
| Network | Private endpoint, private nodes, NSGs, Zero Trust Packet Routing (ZPR), WAF |
| Cluster | RBAC, admission control, audit, version updates |
| Workload | Pod Security, NetworkPolicy, workload identity, resource limits |
| Supply chain and data | Scanning, signing, secrets and encryption ([Module 14](14-security-images-encryption.md)) |

## 13.2 IAM and RBAC together

*Time: about 10 min*

```mermaid
flowchart LR
  R["Request with token"] --> N{"Valid OCI identity?"}
  N -->|No| U["401 Unauthorized"]
  N -->|Yes| I{"IAM policy allows it?"}
  I -->|Yes| OK["Allowed"]
  I -->|No| B{"RBAC allows it?"}
  B -->|Yes| OK
  B -->|No| F["403 Forbidden"]
```

A request is allowed if **either one** permits it. So `manage clusters` in IAM makes someone a full administrator in **every** cluster in that compartment, whatever RBAC says. Good practice:

| Person | IAM | RBAC |
|---|---|---|
| Platform administrator | `manage cluster-family` | Not needed |
| Developer | `use clusters` | Role in their namespaces |
| Auditor | `use clusters` | `view` ClusterRole |

### The four RBAC objects

| Object | Contains |
|---|---|
| **Role** | Allowed verbs on resources in **one** namespace |
| **ClusterRole** | The same for all namespaces, and for objects without a namespace, such as nodes |
| **RoleBinding** | Gives a Role or ClusterRole to subjects, in one namespace |
| **ClusterRoleBinding** | Gives a ClusterRole everywhere |

- A subject is a `User`, a `Group` or a `ServiceAccount`.
- RBAC can only **allow**. There is no deny rule, and all bindings add up.
- `roleRef` cannot be changed. Delete the binding and create a new one.
- **No privilege escalation:** you can create a Role only with rights that you already have yourself. This check also applies to people whom IAM lets in, so a user with only `use clusters` cannot give themselves more.

**Built-in ClusterRoles**

| Role | Rights |
|---|---|
| `cluster-admin` | Everything |
| `admin` | Everything in a namespace, including Roles |
| `edit` | Change workloads, and **read secrets** |
| `view` | Read, but not secrets |

OKE creates no extra roles for your OCI groups. New users with `use clusters` can sign in, but see nothing until you bind a role.

In RBAC, an OCI user or group is named by its **OCID**, not by its name.

**Picture: the RBAC objects**

```mermaid
flowchart LR
  U["User, group or<br/>ServiceAccount<br/>WHO"] --- B["RoleBinding"] --- R["Role<br/>WHAT"]
  R --> A["get, list on pods<br/>in namespace demo"]
  CB["ClusterRoleBinding"] --- CR["ClusterRole"] --> C["The same for<br/>the whole cluster"]
```

**How to read it**

1. A Role alone is only a list on paper. A person alone has no rights.
2. The binding in the middle connects both.
3. The upper line works in one namespace, the lower one everywhere.
4. So before you use the word *Cluster* in a binding, ask if you really mean the whole cluster.

## 13.3 Lab 13A: Make someone a cluster administrator

> **Time:** about 10 min
>
> **What we do:** You give a person or a group full rights in the cluster.
>
> **Why:** IAM decides who may *use OKE*. Inside the cluster, Kubernetes RBAC decides.
>
> **How:** A binding connects a person or a group with a ready role.
>
> **You are done when:** `kubectl get clusterrolebinding admins` shows your group.

```bash
source ~/oke-course/env.sh
kubectl create clusterrolebinding admin-for-person --clusterrole=cluster-admin --user=<user-ocid>
kubectl create clusterrolebinding admins --clusterrole=cluster-admin --group=<iam-group-ocid>
```

**What each line does**

- `source ~/oke-course/env.sh`: loads your settings.
- `kubectl create clusterrolebinding admin-for-person ... --user=<user-ocid>`: one person gets the ready role `cluster-admin`, which may do everything.
- `kubectl create clusterrolebinding admins ... --group=<iam-group-ocid>`: the same for an IAM group. Better, because members change in one place.

Prefer groups. When a person leaves, you change IAM and not every cluster.

## 13.4 Lab 13B: Role and RoleBinding for a team

> **Time:** about 20 min
>
> **What we do:** You give a team the rights for its daily work, but only in one namespace.
>
> **Why:** The most important security rule is: only what is needed.
>
> **How:** A Role lists the rights. A RoleBinding gives them to the group.
>
> **You are done when:** The three questions give `yes`, `no`, `no`.

```yaml
# rbac-dev.yaml
apiVersion: rbac.authorization.k8s.io/v1
kind: Role
metadata: {name: developer, namespace: demo}
rules:
  - apiGroups: ["", apps, batch]
    resources: [pods, pods/log, services, configmaps, deployments, replicasets, jobs]
    verbs: [get, list, watch, create, update, patch, delete]
  - apiGroups: [""]
    resources: [pods/portforward]
    verbs: [create]
---
apiVersion: rbac.authorization.k8s.io/v1
kind: RoleBinding
metadata: {name: developers, namespace: demo}
subjects:
  - {kind: Group, name: REPLACE_WITH_GROUP_OCID, apiGroup: rbac.authorization.k8s.io}
roleRef: {kind: Role, name: developer, apiGroup: rbac.authorization.k8s.io}
```

**The important lines**

- `apiGroups: ["", apps, batch]`: in which "family" the kinds are. The empty text is the basic family: pods, services, configmaps.
- `resources`, `verbs`: which things, and what may be done with them.
- `kind: RoleBinding ... subjects ... roleRef`: who gets it, and which role. A role alone gives nothing to anybody.

Notice what is missing: `secrets`, `pods/exec` and RBAC objects. Test without a second user:

```bash
kubectl apply -f rbac-dev.yaml
kubectl auth can-i delete deployments -n demo --as=test --as-group=REPLACE_WITH_GROUP_OCID    # yes
kubectl auth can-i get secrets        -n demo --as=test --as-group=REPLACE_WITH_GROUP_OCID    # no
kubectl auth can-i get pods    -n kube-system --as=test --as-group=REPLACE_WITH_GROUP_OCID    # no
```

**What each line does**

- `kubectl apply -f rbac-dev.yaml`: creates role and binding.
- `kubectl auth can-i <verb> <what> --as=test --as-group=...`: asks "may this group do that?" You pretend to be somebody else, without needing their login. Three questions: something allowed, something forbidden, and another namespace.

| Object | Scope |
|---|---|
| Role + RoleBinding | One namespace |
| ClusterRole + ClusterRoleBinding | All namespaces and cluster objects |
| ClusterRole + RoleBinding | A shared definition applied to one namespace. Very useful |

## 13.5 Lab 13C: ClusterRole that lists secrets

> **Time:** about 15 min
>
> **What we do:** You see what happens when one small right is given for the whole cluster.
>
> **Why:** `list secrets` sounds harmless, but it opens all passwords.
>
> **How:** You bind the same role once for the cluster and once for one namespace, and compare.
>
> **You are done when:** The first answer is `yes`, and the last one is `no`.

This shows how powerful a small rule can be.

```bash
kubectl create clusterrole secret-reader --verb=get,list,watch --resource=secrets
kubectl create serviceaccount auditor -n demo
kubectl create clusterrolebinding auditor-secrets --clusterrole=secret-reader --serviceaccount=demo:auditor
kubectl auth can-i list secrets -A --as=system:serviceaccount:demo:auditor     # yes, everywhere
kubectl delete clusterrolebinding auditor-secrets
# Safer: the same ClusterRole, but only in one namespace
kubectl create rolebinding auditor-secrets -n demo --clusterrole=secret-reader --serviceaccount=demo:auditor
kubectl auth can-i list secrets -n kube-system --as=system:serviceaccount:demo:auditor   # no
```

**What each line does**

- `kubectl create clusterrole secret-reader ...`: a role that can read secrets. It gives nothing to anybody yet.
- `kubectl create serviceaccount auditor -n demo`: an identity for a program.
- `kubectl create clusterrolebinding auditor-secrets ...`: binds it for the **whole** cluster.
- `kubectl auth can-i list secrets -A --as=system:serviceaccount:demo:auditor`: `yes`: all passwords of all teams are open.
- `kubectl delete clusterrolebinding auditor-secrets`: takes it back.
- `kubectl create rolebinding auditor-secrets -n demo --clusterrole=...`: the same role, but bound in one namespace.
- `kubectl auth can-i list secrets -n kube-system ...`: `no`: the door is closed again.

`list secrets` returns the **contents**. Anyone who may create pods in a namespace can also read its secrets by mounting them. Treat `create pods`, `escalate`, `bind` and `impersonate` as high privileges.

## 13.6 Lab 13D: Kubeconfig for a pipeline

> **Time:** about 30 min
>
> **What we do:** You make a separate access file for a pipeline.
>
> **Why:** A robot should not use your personal account.
>
> **How:** A service account, narrow rights, a token with an end, and a file that contains only this.
>
> **You are done when:** The robot sees the pods in `demo`, and is refused for nodes.

The normal kubeconfig needs the OCI CLI. External CI systems can use a Kubernetes service account.

```bash
kubectl create serviceaccount deployer -n demo
kubectl create rolebinding deployer -n demo --clusterrole=edit --serviceaccount=demo:deployer
```

**What each line does**

- `kubectl create serviceaccount deployer -n demo`: the identity of the robot.
- `kubectl create rolebinding deployer ... --clusterrole=edit`: the ready role `edit` may change applications, but no rights, and only in `demo`.

**Preferred: a short-lived token**

```bash
TOKEN=$(kubectl create token deployer -n demo --duration=1h)
```

**What each line does**

- `TOKEN=$(kubectl create token deployer -n demo --duration=1h)`: a sign-in text that ends by itself after one hour.

**Long-lived token**, the method in Oracle's documentation. Use it only when you have no alternative:

```yaml
# sa-token.yaml
apiVersion: v1
kind: Secret
metadata:
  name: deployer-token
  namespace: demo
  annotations: {kubernetes.io/service-account.name: deployer}
type: kubernetes.io/service-account-token
```

**The important lines**

- `type: kubernetes.io/service-account-token`: Kubernetes fills this Secret with a token that never ends.
- `annotations: {kubernetes.io/service-account.name: deployer}`: for which service account.

**Build a separate kubeconfig:**

```bash
SERVER=$(kubectl config view --minify -o jsonpath='{.clusters[0].cluster.server}')
kubectl config view --minify --raw -o jsonpath='{.clusters[0].cluster.certificate-authority-data}' | base64 -d > ca.crt
export KUBECONFIG=./ci.kubeconfig
kubectl config set-cluster oke --server="$SERVER" --certificate-authority=ca.crt --embed-certs=true
kubectl config set-credentials deployer --token="$TOKEN"
kubectl config set-context ci --cluster=oke --user=deployer --namespace=demo
kubectl config use-context ci
kubectl get pods && ! kubectl get nodes      # nodes are forbidden
unset KUBECONFIG
```

**What each line does**

- `SERVER=$(kubectl config view --minify ...)`: the address of your current cluster.
- `kubectl config view --minify --raw ... | base64 -d > ca.crt`: its certificate. `--raw` is needed, because `kubectl` hides it otherwise.
- `export KUBECONFIG=./ci.kubeconfig`: from now on, all `kubectl config` commands write to a **new** file.
- `kubectl config set-cluster ...`, `kubectl config set-credentials ...`, `kubectl config set-context ...`, `kubectl config use-context ci`: the four parts: where, who, both together, and "use this".
- `kubectl get pods && ! kubectl get nodes`: the test. `!` turns the result around, so the refusal is the success.
- `unset KUBECONFIG`: back to your own access. Do not forget it.

> Oracle's example binds `cluster-admin` to the token. That is a permanent master key. Give the narrowest role instead, store the token in a secret manager, and delete the Secret to revoke it.

### Which identity for which caller

| Caller | Identity | Note |
|---|---|---|
| Person | OCI user through the OCI CLI | Short-lived, MFA possible |
| CI system inside OCI | Instance or resource principal, with RBAC by dynamic group OCID | No stored secret |
| CI system outside OCI | Service account token | Prefer short-lived |
| Dashboard or other tool | Service account with a small role | |
| Pod that calls the Kubernetes API | Its own service account | Never use `default` |
| Pod that calls OCI | Workload identity | Next lab |

## 13.7 Lab 13E: Workload identity (enhanced cluster)

> **Time:** about 35 min, and 5 min of it is waiting
>
> **What we do:** A pod reads from Object Storage without any stored password.
>
> **Why:** Each stored key can be stolen. The best key is no key.
>
> **How:** The policy names the cluster, the namespace and the service account. The pod proves who it is.
>
> **You are done when:** The log shows `hello.txt`. With another service account you get an error.

Pods often need OCI services such as Object Storage. Compare the options:

| Method | Problem |
|---|---|
| API key in a Secret | A long-lived key that can leak |
| Instance principal | **Every pod on the node** gets the node's permissions |
| **Workload identity** | Only one service account in one namespace of one cluster. No key |

**How it works.** Kubernetes gives the pod a signed service account token. The OCI SDK in the pod exchanges it through the cluster for a short-lived OCI token. IAM then sees the caller as `workload`, with the cluster, namespace and service account as attributes, and compares them with your policy. Nothing is stored, and rotation is automatic.

**Requirements:** an enhanced cluster, an OCI SDK version with workload identity support, `automountServiceAccountToken: true`, and a policy that names **all three** attributes. If you leave out the cluster, the same namespace name in another cluster gets the same rights.

**Policy.** No dynamic group is needed:

```text
Allow any-user to read objects in compartment oke-course where all {
  request.principal.type = 'workload',
  request.principal.namespace = 'demo',
  request.principal.service_account = 'reader',
  request.principal.cluster_id = '<cluster-ocid>'
}
```

```yaml
# workload-identity.yaml: replace BUCKET_NAME and REGION_ID
apiVersion: v1
kind: ServiceAccount
metadata: {name: reader, namespace: demo}
---
apiVersion: v1
kind: ConfigMap
metadata: {name: list-objects, namespace: demo}
data:
  main.py: |
    import os, oci
    signer = oci.auth.signers.get_oke_workload_identity_resource_principal_signer()
    client = oci.object_storage.ObjectStorageClient({"region": os.environ["REGION"]}, signer=signer)
    ns = client.get_namespace().data
    for o in client.list_objects(ns, os.environ["BUCKET"]).data.objects:
        print(o.name)
---
apiVersion: batch/v1
kind: Job
metadata: {name: list-objects, namespace: demo}
spec:
  backoffLimit: 1
  template:
    spec:
      serviceAccountName: reader
      automountServiceAccountToken: true
      restartPolicy: Never
      containers:
        - name: py
          image: docker.io/library/python:3.13-slim
          command: ["sh", "-c", "pip install -q oci && python /app/main.py"]
          env:
            - {name: BUCKET, value: BUCKET_NAME}
            - {name: REGION, value: REGION_ID}
          volumeMounts: [{name: app, mountPath: /app}]
      volumes:
        - {name: app, configMap: {name: list-objects}}
```

**The important lines**

- `kind: ServiceAccount ... reader`: the identity of the pod. The policy names exactly this.
- `kind: ConfigMap ... main.py`: the program. `get_oke_workload_identity_resource_principal_signer` is the part that proves the identity.
- `kind: Job ... serviceAccountName: reader`: runs the program once with this identity.
- `env`, `volumeMounts`: the name of the bucket, the region, and the program as a file.

```bash
oci os bucket create -c "$COMPARTMENT_ID" --name oke-lab-bucket
echo hello > hello.txt && oci os object put --bucket-name oke-lab-bucket --file hello.txt
sed -e "s/BUCKET_NAME/oke-lab-bucket/" -e "s/REGION_ID/$REGION/" workload-identity.yaml | kubectl apply -f -
kubectl -n demo wait --for=condition=Ready pod -l job-name=list-objects --timeout=120s
kubectl -n demo logs -f job/list-objects
```

**What each line does**

- `oci os bucket create ...`, `echo hello > hello.txt && oci os object put ...`: a bucket with one file, so that there is something to find.
- `sed -e "s/.../.../" ... | kubectl apply -f -`: puts bucket and region into the file and sends it to the cluster.
- `kubectl -n demo wait ... -l job-name=list-objects ...`, `kubectl -n demo logs -f job/list-objects`: waits for the pod and follows its output.

Change `serviceAccountName` to `default`, delete the old Job with `kubectl -n demo delete job list-objects` (the pod template of a Job cannot be changed), and run the `sed` line again. It must fail with a 404 authorization error. The OCI SDKs for Python, Go, Java, .NET and Ruby support this. The OCI CLI and Console do not.

**Picture: a pod gets access without a key**

```mermaid
sequenceDiagram
  participant P as Pod with ServiceAccount
  participant C as Cluster (OKE)
  participant I as OCI IAM
  participant O as Object Storage
  P->>C: My Kubernetes token. I need an OCI token
  C->>I: Pod of cluster X, namespace Y, account Z
  I-->>C: Short-lived OCI token
  C-->>P: OCI token
  P->>O: Read the bucket with this token
  O->>I: Does a policy permit X, Y, Z?
  I-->>O: Yes
  O-->>P: The data
```

**How to read it**

1. At no step does a stored password or key appear.
2. The pod shows its Kubernetes identity and exchanges it for a short-lived OCI token. The SDK does this for you.
3. The policy names three things: cluster, namespace and ServiceAccount. All must fit.
4. If the token is stolen, it is useless after a short time.

**Animation: workload identity, no stored key**

The same exchange as an animation.

![Animation: Workload identity, no stored key](images/identity.gif)

<details>
<summary>The steps as text</summary>

1. The pod wants to read a bucket. It has no password and no key.
2. It shows its Kubernetes token and asks for an OCI token.
3. IAM hears: cluster X, namespace Y, ServiceAccount Z. It gives a short-lived token.
4. The token goes back to the pod. The SDK does all this for you.
5. The pod calls Object Storage with the token.
6. Does a policy permit exactly this cluster, namespace and account? Yes.
7. The pod gets its data. A stolen token would soon be useless.

</details>

## 13.8 Lab 13F: Pod Security Admission

> **Time:** about 20 min
>
> **What we do:** You let Kubernetes refuse unsafe pods.
>
> **Why:** One pod with too many rights can take over a node.
>
> **How:** A label on the namespace chooses the level.
>
> **You are done when:** The first pod is refused with a list of reasons, and `good` starts.

Pod Security Policies were removed from Kubernetes. Use labels on namespaces instead.

| Level | Allows |
|---|---|
| `privileged` | Everything |
| `baseline` | Blocks known dangerous settings |
| `restricted` | Hardened. Non-root, no privilege escalation, limited capabilities |

```bash
kubectl label ns demo pod-security.kubernetes.io/warn=restricted
kubectl label ns demo pod-security.kubernetes.io/enforce=restricted --dry-run=server   # lists existing violations
kubectl create ns locked && kubectl label ns locked pod-security.kubernetes.io/enforce=restricted
kubectl -n locked run bad --image=docker.io/library/nginx:alpine       # rejected
```

**What each line does**

- `kubectl label ns demo .../warn=restricted`: only a warning. Good for a start.
- `kubectl label ns demo .../enforce=restricted --dry-run=server`: a rehearsal: the server says which running pods would break the rule, and changes nothing.
- `kubectl create ns locked && kubectl label ns locked .../enforce=restricted`: a namespace that really refuses.
- `kubectl -n locked run bad ...`: refused. Read the message: it lists everything that is missing.

A pod that passes:

```yaml
# secure-pod.yaml
apiVersion: v1
kind: Pod
metadata: {name: good, namespace: locked}
spec:
  automountServiceAccountToken: false
  securityContext:
    runAsNonRoot: true
    runAsUser: 10001
    seccompProfile: {type: RuntimeDefault}
  containers:
    - name: app
      image: docker.io/library/busybox:1.37
      command: ["sleep", "3600"]
      securityContext:
        allowPrivilegeEscalation: false
        readOnlyRootFilesystem: true
        capabilities: {drop: [ALL]}
      resources:
        requests: {cpu: 10m, memory: 16Mi}
        limits: {memory: 32Mi}
```

**The important lines**

- `runAsNonRoot`, `runAsUser: 10001`: not root.
- `seccompProfile: {type: RuntimeDefault}`: only the usual system calls are allowed.
- `allowPrivilegeEscalation: false`, `readOnlyRootFilesystem: true`, `capabilities: {drop: [ALL]}`: no way to more rights, no writing in the image, no special rights of the kernel.
- `automountServiceAccountToken: false`: this program does not need the Kubernetes API, so it gets no token.

For richer rules, such as "images only from our registry", use the built-in `ValidatingAdmissionPolicy`, [Kyverno](https://kyverno.io/) or OPA Gatekeeper.

## 13.9 Lab 13G: Network policies

> **Time:** about 45 min, and 5 min of it is waiting
>
> **What we do:** You build a wall between the pods.
>
> **Why:** By default every pod can reach the database, also a hacked one.
>
> **How:** First forbid everything, then open each needed way.
>
> **You are done when:** A pod with the label `app: web` reaches MySQL, and one without it gets a timeout.

By default every pod can reach every other pod. NetworkPolicy objects change that, but **only if something enforces them**. NPN and flannel alone ignore them silently.

| Cluster | How to enforce |
|---|---|
| Flannel | Replace flannel with Calico |
| VCN-native | Add Calico as a policy engine only |
| Virtual nodes | Not supported. Use NSGs |

### How to think about network policies

- Policies select pods by label, not by address.
- When at least one policy selects a pod for a direction, everything that is not allowed in that direction is blocked.
- A connection needs permission on **both** sides: egress at the sender and ingress at the receiver.
- Policies only add permissions. The order does not matter.

| Tool | Works on | Use for |
|---|---|---|
| NSG and security list | VNICs and subnets | Borders between tiers, and to databases outside the cluster |
| NetworkPolicy | Pods | Between applications in the cluster |
| Service mesh | Services and HTTP requests | Encryption and rules by identity or path |
| ZPR | OCI resources with security attributes | Rules by intent that a wrong route cannot bypass |

Follow the [Oracle guide](https://docs.oracle.com/en-us/iaas/Content/ContEng/Tasks/contengsettingupcalico.htm), because the manifest must be edited, and the Calico version must match your Kubernetes version. Do it on a test cluster first.

```yaml
# netpol.yaml
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata: {name: default-deny, namespace: shop}
spec:
  podSelector: {}
  policyTypes: [Ingress, Egress]
---
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata: {name: allow-dns, namespace: shop}
spec:
  podSelector: {}
  policyTypes: [Egress]
  egress:
    - to:
        - namespaceSelector:
            matchLabels: {kubernetes.io/metadata.name: kube-system}
      ports: [{protocol: UDP, port: 53}, {protocol: TCP, port: 53}]
---
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata: {name: web-to-mysql, namespace: shop}
spec:
  podSelector:
    matchLabels: {app: web}
  policyTypes: [Egress]
  egress:
    - to: [{podSelector: {matchLabels: {app: mysql}}}]
      ports: [{port: 3306}]
---
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata: {name: mysql-from-web, namespace: shop}
spec:
  podSelector:
    matchLabels: {app: mysql}
  policyTypes: [Ingress]
  ingress:
    - from: [{podSelector: {matchLabels: {app: web}}}]
      ports: [{port: 3306}]
```

**The important lines**

- `default-deny ... podSelector: {}`: the empty selector means "all pods in this namespace". No rule is given, so nothing is allowed.
- `allow-dns`: every pod may ask for names. **Forget this, and nothing works**, because even names of allowed targets are not found.
- `web-to-mysql`, `mysql-from-web`: the same way needs two permits: out of `web`, and into `mysql`.

**Test before, apply, test after.** You need the shop from Lab 8A:

```bash
kubectl -n shop run before --rm -i --restart=Never --labels=app=other --image=docker.io/library/busybox:1.37 -- nc -zv -w 5 mysql 3306
kubectl apply -f netpol.yaml
sleep 5
kubectl -n shop run friend --rm -i --restart=Never --labels=app=web --image=docker.io/library/busybox:1.37 -- nc -zv -w 5 mysql 3306
kubectl -n shop run stranger --rm -i --restart=Never --labels=app=other --image=docker.io/library/busybox:1.37 -- nc -zv -w 5 mysql 3306
kubectl -n shop run dns --rm -i --restart=Never --labels=app=other --image=docker.io/library/busybox:1.37 -- nslookup mysql.shop.svc.cluster.local
```

**What each line does**

- `kubectl -n shop run before ... nc -zv -w 5 mysql 3306`: a short-lived pod tries the port of MySQL. `nc -z` only knocks at the door and sends no data, and `-w 5` gives up after five seconds. The result is `open`: without policies, everybody gets in.
- `kubectl apply -f netpol.yaml`, `sleep 5`: creates the four policies, and gives the network a moment to use them.
- `kubectl -n shop run friend ... --labels=app=web`: has the right label. The result is `open`.
- `kubectl -n shop run stranger ... --labels=app=other`: the wrong label. The result is `Connection timed out`. **If you see `open` here, nothing enforces your policies**, and the table above says what to install.
- `kubectl -n shop run dns ... nslookup`: names still work, because of `allow-dns`.

**Exercise:** the website itself is now closed too, also for the load balancer. Write a policy that lets users reach `web` on port 80.

<details><summary>Solution</summary>

```yaml
# netpol-web.yaml
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata: {name: web-from-users, namespace: shop}
spec:
  podSelector:
    matchLabels: {app: web}
  policyTypes: [Ingress]
  ingress:
    - ports: [{port: 80}]
```

**The important lines**

- `podSelector ... app: web`: only the website is opened, and not the database.
- `ingress: - ports`: there is no `from`, and this means "from everywhere". Only port 80 is open.

</details>

**Picture: before and after a network policy**

```mermaid
flowchart TB
  subgraph V["Before: everybody may talk"]
    direction LR
    A1["web"] --> B1["api"] --> C1[("database")]
    X1["other pod"] --> C1
    A1 --> C1
  end
  subgraph N["After: deny all, then permit"]
    direction LR
    A2["web"] -->|permitted| B2["api"] -->|permitted| C2[("database")]
    X2["other pod"] -.-x C2
    A2 -.-x C2
  end
  V ~~~ N
```

**How to read it**

1. Above, a hole in the web pod is enough to reach the database directly.
2. Below, only the two needed connections exist.
3. The first policy closes everything. Each further one opens exactly one arrow.
4. Do not forget the invisible arrow to CoreDNS. Without DNS, `web` does not find `api`.

## 13.10 Protecting the API endpoint and network

*Time: about 5 min*

- Use a private endpoint. If it must be public, allow only known addresses with an NSG.
- **Zero Trust Packet Routing (ZPR)** adds intent-based rules on top of NSGs. It needs VCN-native networking and Kubernetes 1.32 or later, and does not work with virtual nodes. It complements NetworkPolicy and does not replace it. An endpoint with a ZPR attribute is blocked until a ZPR policy allows its traffic.
- Turn on **Cloud Guard** to find public clusters, open ports and risky policies.

### NSGs for pods

With VCN-native networking each node pool can have its own **pod NSGs**. This gives you a border that works without Calico: put payment services on a separate pool, and allow only that pool's NSG to reach the database.

### Cloud Guard and container security

Cloud Guard watches the tenancy and reports problems, such as a cluster with a public endpoint. The **Container Security Config** recipe goes further and checks the settings inside enhanced clusters, such as privileged containers. Treat its findings as a list of work, and fix them in your manifests, not on the live cluster.

## Key points to remember

*Time: about 5 min*

- IAM protects the cloud, RBAC protects the inside of the cluster. Normal users need both. `manage clusters` in IAM already gives full rights inside.
- Role = what. Binding = who. Nothing is allowed without both.
- Prefer groups and namespaces. Use `cluster-admin` very rarely.
- Give pods an identity, not a stored key.
- Start with "deny all" network policies, then allow what is needed. Do not forget DNS.
- `kubectl auth can-i` tests a permission.

## Skill check

*Time: about 10 min*

1. A user has `manage clusters` in IAM and no RBAC. Can they delete a Deployment?
2. How do you name an OCI group in a RoleBinding?
3. Why is workload identity better than instance principals?
4. You applied a deny-all NetworkPolicy, but traffic still flows. Why?
5. What replaced Pod Security Policies?
6. Which is safer for CI: `kubectl create token` or a token Secret?

<details>
<summary>Answers</summary>

1. Yes. IAM alone is enough.
2. By its OCID.
3. Access is limited to one service account in one namespace and cluster, not to every pod on the node.
4. The cluster has no policy engine such as Calico.
5. Pod Security Admission.
6. `kubectl create token`, because it expires.

</details>

## Clean up

*Time: about 10 min*

```bash
kubectl delete ns locked
kubectl delete clusterrole secret-reader
kubectl delete clusterrolebinding admin-for-person admins --ignore-not-found
kubectl delete namespace shop                 # also deletes its block volume from Module 9
kubectl -n demo delete job list-objects --ignore-not-found
oci os object bulk-delete --bucket-name oke-lab-bucket --force
oci os bucket delete --bucket-name oke-lab-bucket --force
```

**What each line does**

- `kubectl delete ns locked`, `kubectl delete clusterrole secret-reader`, `kubectl delete clusterrolebinding ...`: removes the test namespace and the rights.
- `kubectl delete namespace shop`: removes the shop with its disk.
- `kubectl -n demo delete job list-objects ...`: removes the job.
- `oci os object bulk-delete ...`, `oci os bucket delete ...`: first the files, then the bucket. A bucket must be empty.

## References

- [About access control](https://docs.oracle.com/en-us/iaas/Content/ContEng/Concepts/contengaboutaccesscontrol.htm)
- [Service account tokens](https://docs.oracle.com/en-us/iaas/Content/ContEng/Tasks/contengaddingserviceaccttoken.htm)
- [Workload access to OCI resources](https://docs.oracle.com/en-us/iaas/Content/ContEng/Tasks/contenggrantingworkloadaccesstoresources.htm)
- [Calico with OKE](https://docs.oracle.com/en-us/iaas/Content/ContEng/Tasks/contengsettingupcalico.htm)
- [ZPR with OKE](https://docs.oracle.com/en-us/iaas/Content/ContEng/Tasks/contengusingzpr.htm)
