# Module 25: Timed Hands-on Tasks

**Level:** Beginner to advanced · **Cost:** Free on a local cluster

Previous: [Module 24: System design interviews](24-system-design-interviews.md) · [Course home](README.md) · Next: [Module 26: Mock interviews](26-mock-interviews.md)

Some interviews and all Kubernetes exams give you a terminal. Knowing is not enough there. You must be quick and exact.

## Learning objectives

After this module you can:

- Create the usual objects without searching for long
- Check your own result before you say "finished"
- Work calmly against the clock

## Time plan

**Total time.** First round: **2 h 35 min** in 2 sessions

| Part | Time | Round | Session |
|---|---|---|---|
| Prepare the environment | 15 min | First | 1 |
| Tasks | 1 h 10 min | First | 1 |
| Solutions | 45 min | First | 2 |
| Clean up | 5 min | First | 2 |
| Tasks without a cluster | 15 min | First | 2 |
| Key points to remember | 5 min | First | 2 |

The times are estimates for a first try. [How to use them](README.md#how-much-time-you-need).

## Prepare the environment

*Time: about 15 min*

> **What we do:** You solve small tasks against the clock on a local cluster.
>
> **Why:** Interviews and the CKA and CKAD exams test exactly this: do it, and do it now.
>
> **How:** Read the task, start a timer, solve it, and check your result. Then compare with the solution and its explanation.
>
> **You are done when:** You solve Level 1 without looking anything up, and check each result yourself.

Use the local cluster from [Module 3](03-kubernetes-basics.md). If you deleted it, create it again with Lab 3A.

```bash
alias k=kubectl
export do="--dry-run=client -o yaml"
source <(kubectl completion bash); complete -o default -F __start_kubectl k
printf 'set expandtab tabstop=2 shiftwidth=2\n' >> ~/.vimrc
kubectl create namespace tasks
kubectl config set-context --current --namespace=tasks
```

**What each line does**

- `alias k=kubectl`: one letter in place of seven. In a timed exam this matters.
- `export do="--dry-run=client -o yaml"`: now `k create deployment x --image=y $do` prints YAML and creates nothing.
- `source <(kubectl completion bash); complete ... k`: the Tab key completes names, also for the short name `k`.
- `printf '...' >> ~/.vimrc`: the editor `vim` makes two spaces for each Tab. YAML does not accept real tabs.
- `kubectl create namespace tasks`, `kubectl config set-context --current --namespace=tasks`: a clean place for all tasks.

**Three rules**

1. Generate YAML with `kubectl create ... $do > file.yaml`, then change it. Do not write from memory.
2. `kubectl explain pod.spec.containers.securityContext` is quicker than a web search.
3. **Always check.** An object that exists is not automatically correct.

The time in brackets is a target for a prepared person. Double it on your first try.

## Tasks

*Time: about 1 h 10 min*

### Level 1

**1. (2 min)** Create a pod `cache` with the image `redis:7-alpine` and the label `tier=backend`.

**2. (3 min)** Create a Deployment `web` with `nginx:1.28-alpine`, 3 replicas and port 80. Make it reachable in the cluster as `web-svc` on port 8080.

**3. (3 min)** Update `web` to `nginx:1.29-alpine`, watch it, then go back to the version before.

**4. (3 min)** Create a ConfigMap `app-cfg` with `MODE=prod` and a Secret `app-sec` with `TOKEN=abc123`. Start a pod `cfg-test` that shows both as environment variables.

**5. (2 min)** Write the names of all pods in all namespaces, sorted by age, to `/tmp/pods.txt`.

### Level 2

**6. (5 min)** Give `web` requests of 50m CPU and 64Mi memory, a memory limit of 128Mi, and a readiness probe on `/`.

**7. (5 min)** Create a role `pod-reader` that can `get`, `list` and `watch` pods and read their logs. Give it to the service account `viewer`. Prove that it works and that `viewer` cannot delete pods.

**8. (4 min)** Create a CronJob `tick` that prints the date every five minutes, never runs twice at the same time, and keeps two successful runs. Start one run by hand.

**9. (5 min)** Create a 1 GiB PVC `data` and a pod `writer` that stores a file in it. Delete the pod, start a new one, and show the file.

**10. (4 min)** Mark a worker node so that only pods with a permit can run there. Then start a pod `special` **on that node**.

### Level 3

**11. (6 min)** Write a pod `secure` that passes the *restricted* Pod Security level, and prove it.

**12. (6 min)** Write network policies: nobody may reach the pods of `web`, except pods with the label `access=web` on port 80.

**13. (6 min)** Spread 4 replicas of a Deployment `spread` evenly over the nodes, and make sure that a drain always leaves 3 of them.

**14. (6 min)** Create a pod `with-sidecar`: the main container writes a line to a file every second, and a native sidecar shows this file on stdout.

**15. (8 min)** Repair this. It has **four** mistakes:

```bash
cat > broken.yaml <<'YAML'
apiVersion: apps/v1
kind: Deployment
metadata:
  name: broken
spec:
  replicas: 2
  selector:
    matchLabels:
      app: brokn
  template:
    metadata:
      labels:
        app: broken
    spec:
      containers:
        - name: web
          image: nginx:1.29-alpin
          resources:
            requests:
              cpu: "100"
          readinessProbe:
            httpGet:
              path: /
              port: 8080
YAML
kubectl apply -f broken.yaml
```

## Solutions

*Time: about 45 min*

<details>
<summary>Level 1</summary>

```bash
# 1
kubectl run cache --image=redis:7-alpine --labels=tier=backend
# 2
kubectl create deployment web --image=nginx:1.28-alpine --replicas=3 --port=80
kubectl expose deployment web --name=web-svc --port=8080 --target-port=80
kubectl run t --rm -it --restart=Never --image=busybox:1.37 -- wget -qO- web-svc:8080 | head -4
# 3
kubectl set image deployment/web nginx=nginx:1.29-alpine
kubectl rollout status deployment/web
kubectl rollout undo deployment/web
kubectl get deployment web -o jsonpath='{.spec.template.spec.containers[0].image}{"\n"}'
# 4
kubectl create configmap app-cfg --from-literal=MODE=prod
kubectl create secret generic app-sec --from-literal=TOKEN=abc123
kubectl run cfg-test --image=busybox:1.37 --restart=Never --dry-run=client -o yaml --command -- sh -c 'env | grep -E "MODE|TOKEN"' > cfg.yaml
# add below "name: cfg-test" of the container:
#     envFrom:
#       - configMapRef: {name: app-cfg}
#       - secretRef: {name: app-sec}
kubectl apply -f cfg.yaml
kubectl wait --for=jsonpath='{.status.phase}'=Succeeded pod/cfg-test --timeout=60s
kubectl logs cfg-test
# 5
kubectl get pods -A --sort-by=.metadata.creationTimestamp -o custom-columns=NAME:.metadata.name --no-headers > /tmp/pods.txt
```

**What each line does**

- `kubectl run cache --image=... --labels=tier=backend`: task 1: one pod with a label, without a file.
- `kubectl create deployment web ... --replicas=3 --port=80`, `kubectl expose deployment web --name=web-svc ...`: task 2: three pods, and a Service that translates port 8080 to 80.
- `kubectl run t --rm -it ... wget -qO- web-svc:8080 | head -4`: the proof, from inside the cluster.
- `kubectl set image ...`, `kubectl rollout status ...`, `kubectl rollout undo ...`: task 3: update, wait, go back.
- `kubectl get deployment web -o jsonpath='...image}{"\n"}'`: shows only the image. `{"\n"}` adds a line end.
- `kubectl create configmap ...`, `kubectl create secret generic ...`: task 4: the setting and the password.
- `kubectl run cfg-test ... --dry-run=client -o yaml ... > cfg.yaml`: makes the YAML, which you then complete with `envFrom`.
- `kubectl apply -f cfg.yaml`, `kubectl wait ...`, `kubectl logs cfg-test`: starts it, waits for the end, shows both values.
- `kubectl get pods -A --sort-by=... -o custom-columns=... > /tmp/pods.txt`: task 5: all pod names, the oldest first, saved in a file.

</details>

<details>
<summary>Level 2</summary>

```bash
# 6
kubectl set resources deployment web --requests=cpu=50m,memory=64Mi --limits=memory=128Mi
kubectl patch deployment web --type=json -p '[{"op":"add","path":"/spec/template/spec/containers/0/readinessProbe","value":{"httpGet":{"path":"/","port":80}}}]'
kubectl rollout status deployment/web
# 7
kubectl create serviceaccount viewer
kubectl create role pod-reader --verb=get,list,watch --resource=pods,pods/log
kubectl create rolebinding viewer-pods --role=pod-reader --serviceaccount=tasks:viewer
kubectl auth can-i list pods --as=system:serviceaccount:tasks:viewer      # yes
kubectl auth can-i delete pods --as=system:serviceaccount:tasks:viewer    # no
# 8
kubectl create cronjob tick --image=busybox:1.37 --schedule='*/5 * * * *' -- date
kubectl patch cronjob tick -p '{"spec":{"concurrencyPolicy":"Forbid","successfulJobsHistoryLimit":2}}'
kubectl create job tick-now --from=cronjob/tick
kubectl wait --for=condition=complete job/tick-now --timeout=60s && kubectl logs job/tick-now
```

**What each line does**

- `kubectl set resources deployment web ...`: task 6: sets requests and limits.
- `kubectl patch deployment web --type=json -p '[{"op":"add",...}]'`: adds the readiness check. The path is like a folder path through the YAML, and `0` is the first container.
- `kubectl rollout status deployment/web`: waits until the new pods are ready.
- `kubectl create serviceaccount ...`, `kubectl create role ...`, `kubectl create rolebinding ...`: task 7: who, what, and both together.
- `kubectl auth can-i ... --as=system:serviceaccount:tasks:viewer`: the test: `list` gives yes, `delete` gives no.
- `kubectl create cronjob tick ... '--schedule=...'`, `kubectl patch cronjob tick ...`: task 8: the timetable, and two settings that the create command does not know.
- `kubectl create job tick-now --from=cronjob/tick`: starts it now, without waiting for the time.
- `kubectl wait --for=condition=complete ...`, `kubectl logs job/tick-now`: waits and shows the result.

```yaml
# task9.yaml
apiVersion: v1
kind: PersistentVolumeClaim
metadata:
  name: data
spec:
  accessModes: [ReadWriteOnce]
  resources:
    requests:
      storage: 1Gi
---
apiVersion: v1
kind: Pod
metadata:
  name: writer
spec:
  containers:
    - name: c
      image: busybox:1.37
      command: ["sh", "-c", "echo hello >> /data/note.txt; sleep 3600"]
      volumeMounts:
        - name: data
          mountPath: /data
  volumes:
    - name: data
      persistentVolumeClaim:
        claimName: data
```

**The important lines**

- `kind: PersistentVolumeClaim`: the order for 1 GB. The local cluster makes a folder for it.
- `echo hello >> /data/note.txt`: `>>` adds a line at each start. So the number of lines shows the number of starts.
- `volumeMounts`, `volumes`: connect the order to the folder `/data`.

```bash
# 9: after the second start the file has two lines
kubectl apply -f task9.yaml && kubectl wait --for=condition=Ready pod/writer --timeout=90s
kubectl delete pod writer && kubectl apply -f task9.yaml
kubectl wait --for=condition=Ready pod/writer --timeout=90s && kubectl exec writer -- cat /data/note.txt
# 10
NODE=$(kubectl get nodes -o name | grep worker | head -1 | cut -d/ -f2)
kubectl taint node "$NODE" special=true:NoSchedule
kubectl label node "$NODE" special=true
```

**What each line does**

- `kubectl apply -f task9.yaml && kubectl wait ...`: first start: the pod writes one line.
- `kubectl delete pod writer && kubectl apply -f task9.yaml`: the pod is new, but the volume is the same.
- `kubectl wait ... && kubectl exec writer -- cat /data/note.txt`: two lines prove that the first one was kept.
- `NODE=$(...)`, `kubectl taint node ...`, `kubectl label node ...`: task 10: picks a worker, puts up the sign, and labels it.

```yaml
# task10.yaml: the toleration permits, the nodeSelector attracts. You need both
apiVersion: v1
kind: Pod
metadata:
  name: special
spec:
  nodeSelector:
    special: "true"
  tolerations:
    - key: special
      operator: Equal
      value: "true"
      effect: NoSchedule
  containers:
    - name: c
      image: busybox:1.37
      command: ["sleep", "3600"]
```

**The important lines**

- `tolerations`: the permit to go to the marked node.
- `nodeSelector: {special: "true"}`: the wish to go there. `"true"` needs quotes, because labels are always text.

```bash
kubectl apply -f task10.yaml && kubectl get pod special -o wide
kubectl taint node "$NODE" special=true:NoSchedule-      # clean up
```

**What each line does**

- `kubectl apply -f task10.yaml && kubectl get pod special -o wide`: the pod must be on the marked node.
- `kubectl taint node ... special=true:NoSchedule-`: removes the sign, or later tasks have less space.

</details>

<details>
<summary>Level 3</summary>

```yaml
# task11.yaml
apiVersion: v1
kind: Pod
metadata:
  name: secure
spec:
  securityContext:
    runAsNonRoot: true
    runAsUser: 10001
    seccompProfile:
      type: RuntimeDefault
  containers:
    - name: c
      image: busybox:1.37
      command: ["sleep", "3600"]
      securityContext:
        allowPrivilegeEscalation: false
        readOnlyRootFilesystem: true
        capabilities:
          drop: ["ALL"]
```

**The important lines**

- `runAsNonRoot`, `seccompProfile`: rules for the whole pod.
- `allowPrivilegeEscalation: false`, `capabilities ... drop`: rules for the container. The level `restricted` demands all four.

```bash
# 11: the server checks it against the level
kubectl create namespace strict
kubectl label namespace strict pod-security.kubernetes.io/enforce=restricted
kubectl apply -n strict -f task11.yaml
```

**What each line does**

- `kubectl create namespace strict`, `kubectl label namespace strict ...`: a namespace that accepts only safe pods.
- `kubectl apply -n strict -f task11.yaml`: if the server accepts the pod, your settings are complete.

```yaml
# task12.yaml: one policy is enough. Selected pods accept only what a policy permits
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: web-access
spec:
  podSelector:
    matchLabels:
      app: web
  policyTypes: [Ingress]
  ingress:
    - from:
        - podSelector:
            matchLabels:
              access: web
      ports:
        - protocol: TCP
          port: 80
```

**The important lines**

- `podSelector ... app: web`: whom the policy protects.
- `from ... podSelector ... access: web`: who may come in. Everybody else is refused.
- `ports ... 80`: and only on this port.

Test it from a pod with and without the label. The port is the one of the **pod**, not of the Service. Whether a policy works depends on the network plugin. Recent versions of kind support network policies. On OKE you need Calico or similar.

```yaml
# task13.yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: spread
spec:
  replicas: 4
  selector:
    matchLabels:
      app: spread
  template:
    metadata:
      labels:
        app: spread
    spec:
      topologySpreadConstraints:
        - maxSkew: 1
          topologyKey: kubernetes.io/hostname
          whenUnsatisfiable: DoNotSchedule
          nodeTaintsPolicy: Honor
          labelSelector:
            matchLabels:
              app: spread
      containers:
        - name: web
          image: nginx:1.29-alpine
---
apiVersion: policy/v1
kind: PodDisruptionBudget
metadata:
  name: spread
spec:
  minAvailable: 3
  selector:
    matchLabels:
      app: spread
```

**The important lines**

- `topologySpreadConstraints`: spreads the pods evenly over the nodes.
- `kind: PodDisruptionBudget ... minAvailable: 3`: a drain must leave three pods running.

`nodeTaintsPolicy: Honor` ignores nodes with a taint that the pod does not tolerate, such as the control plane.

```yaml
# task14.yaml: an init container with restartPolicy Always is a native sidecar
apiVersion: v1
kind: Pod
metadata:
  name: with-sidecar
spec:
  volumes:
    - name: logs
      emptyDir: {}
  initContainers:
    - name: log-reader
      image: busybox:1.37
      restartPolicy: Always
      command: ["sh", "-c", "touch /logs/app.log; tail -f /logs/app.log"]
      volumeMounts:
        - name: logs
          mountPath: /logs
  containers:
    - name: app
      image: busybox:1.37
      command: ["sh", "-c", "while true; do date >> /logs/app.log; sleep 1; done"]
      volumeMounts:
        - name: logs
          mountPath: /logs
```

**The important lines**

- `initContainers ... restartPolicy: Always`: this makes it a *native sidecar*. It starts first, keeps running, and ends last.
- `touch ...`, `tail -f ...`: makes the file if it is missing, then prints each new line. So `kubectl logs` can show it.
- `emptyDir`: a shared folder of both containers. It lives as long as the pod.

```bash
kubectl apply -f task14.yaml && kubectl wait --for=condition=Ready pod/with-sidecar --timeout=60s
kubectl logs with-sidecar -c log-reader --tail=3
```

**What each line does**

- `kubectl apply -f task14.yaml && kubectl wait ...`: starts the pod and waits for **both** containers.
- `kubectl logs with-sidecar -c log-reader --tail=3`: `-c` chooses the container. Its last three lines are what the other container wrote.

**15.** The four mistakes:

1. The selector `brokn` does not match the label `broken`. The API refuses the file.
2. `cpu: "100"` means 100 CPUs: `Pending`. `100m` was meant.
3. The image tag `1.29-alpin` does not exist: `ImagePullBackOff`. You see this only now, because a node downloads an image only after the pod has found a node.
4. The probe asks port 8080, but nginx listens on 80: never `Ready`.

You find them one after the other, because each one hides the next.

</details>

## Clean up

*Time: about 5 min*

```bash
kubectl delete namespace tasks strict
kubectl config set-context --current --namespace=default
```

**What each line does**

- `kubectl delete namespace tasks strict`: removes all tasks.
- `kubectl config set-context --current --namespace=default`: back to the normal namespace.

## Tasks without a cluster

*Time: about 15 min*

Interviewers also like short tasks on paper:

| Task | What they want to see |
|---|---|
| Write a Dockerfile for a small Python application | Small base, dependencies first, numeric user, exec form |
| Write a policy: a group may only pull images | `read repos` in the compartment |
| Divide `10.0.0.0/16` for an OKE cluster | API, workers, load balancers, pods, no overlap |
| Read this `kubectl describe` output | You go to the events and name the next step |
| Write a Bash line that counts the pods that are not Running | `kubectl get pods -A --no-headers \| grep -vc Running` |

## Key points to remember

*Time: about 5 min*

- Generate, change, apply, check.
- Read the task twice: namespace, name, label, port.
- If you are stuck for a long time, mark the task and go on.
- Speak while you work. In an interview, silence looks like not knowing.

## References

- [kubectl quick reference](https://kubernetes.io/docs/reference/kubectl/quick-reference/)
- [Pod Security Standards](https://kubernetes.io/docs/concepts/security/pod-security-standards/)
