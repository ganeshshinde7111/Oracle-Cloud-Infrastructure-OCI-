# Module 14: Security II: Secrets, Images and Encryption

**Level:** Advanced · **Cost:** Software-protected keys and up to 150 secrets are Always Free. Virtual private vaults are paid · **MyLearn module covered:** 11 (secrets, image security, encryption)

Previous: [Module 13: Security I](13-security-access-control.md) · [Course home](README.md) · Next: [Module 15: Terraform, CI/CD and GitOps](15-terraform-cicd-gitops.md)

## Learning objectives

After this module you can:

- Keep secrets in OCI Vault and deliver them to pods
- Scan, sign and enforce trusted images
- Encrypt Kubernetes secrets, block volumes and file systems with your own keys

## Start from zero

**Before this module:** Secrets ([Module 3](03-kubernetes-basics.md)), registry ([Module 2](02-container-registry-ocir.md)), encryption and keys ([Foundation 1](00-1-foundations-computers-linux-networks.md)).

### Three questions

1. **Where are the passwords?** A Kubernetes Secret is only encoded, and somebody will put it into Git one day.
2. **What is in my image?** It contains hundreds of packages that other people wrote. Some have known holes.
3. **Who can read the disk?** Data must be useless for someone who steals it.

### The ideas

| Topic | Idea | Comparison |
|---|---|---|
| **Vault** | Passwords and keys live in one protected service, with access control and a record of use | A bank safe |
| **Scanning** | Compare the packages in the image with a list of known holes (**CVE** numbers) | An X-ray at the airport |
| **Signing** | A mathematical seal that proves who made the image and that nobody changed it | A wax seal on a letter |
| **Encryption at rest** | Data on the disk is unreadable without the key | A locked box |
| **Encryption in transit** | Data on the network is unreadable for others | A closed envelope |

### How keys protect keys

Encrypting everything with one key is dangerous, and changing it means encrypting everything again. So two keys are used:

```mermaid
flowchart LR
  D["Your data"] -->|locked with| K1["Data key"]
  K1 -->|locked with| K2["Master key<br/>stays in the Vault"]
```

This is **envelope encryption**. To rotate the master key, only the small data key must be locked again.

**Symmetric** encryption uses the same key to lock and unlock (AES). **Asymmetric** uses a pair: a private key to sign, a public key to check (RSA, ECDSA).

**Who holds the key?** By default Oracle manages it, and everything is already encrypted. With a *customer-managed key* you control it. This gives more control and more responsibility: if you delete the key, the data is lost forever.

## 14.1 What is encrypted by default?

| Data | At rest | In transit |
|---|---|---|
| etcd, including Secrets | Yes, Oracle-managed key. Your key is optional, **only at cluster creation** | TLS |
| Boot and block volumes | Yes, Oracle-managed key or yours | Optional |
| File Storage | Yes, Oracle-managed key or yours | Optional |
| Pod to pod | Not applicable | **No**, unless you add TLS or a service mesh |

### How envelope encryption works

OCI services do not encrypt your data directly with your Vault key.

1. The service creates a **data encryption key (DEK)** and encrypts the data with it.
2. Your **master encryption key (MEK)** in Vault encrypts the DEK.
3. The encrypted DEK is stored beside the data. The MEK never leaves Vault.

So rotating the MEK does not mean encrypting terabytes again. And if the MEK is deleted, **all** data under it is lost.

| Key choice | Meaning | Choose when |
|---|---|---|
| Oracle-managed | Oracle creates, rotates and protects the key | Default. Safe and no work |
| Customer-managed, `SOFTWARE` | Your key, protected by software | You need control, rotation and an audit trail |
| Customer-managed, `HSM` | The key stays in certified hardware | Your regulations demand it |

| Resource | Allowed key types | When can you set it? |
|---|---|---|
| etcd (Kubernetes secrets) | AES. RSA and ECDSA are also listed | Only at cluster creation |
| Boot volume | AES only | On the node pool, for new nodes |
| Block volume | AES only | In the StorageClass |
| File Storage | AES | In the StorageClass, or on the file system |
| Image signing | RSA in this course | At any time |

> A Kubernetes Secret is base64 text, which is **not** encryption. Anyone with RBAC access can read it. Never commit one to Git.

## 14.2 Lab 14A: Vault and keys

```bash
source ~/oke-course/env.sh; cd ~/oke-course
VAULT_ID=$(oci kms management vault create -c "$COMPARTMENT_ID" --display-name oke-vault --vault-type DEFAULT \
  --wait-for-state ACTIVE --query data.id --raw-output)
KMS_URL=$(oci kms management vault get --vault-id "$VAULT_ID" --query 'data."management-endpoint"' --raw-output)
KEY_ID=$(oci kms management key create -c "$COMPARTMENT_ID" --display-name oke-aes --endpoint "$KMS_URL" \
  --key-shape '{"algorithm":"AES","length":32}' --protection-mode SOFTWARE \
  --wait-for-state ENABLED --query data.id --raw-output)
SIGN_KEY_ID=$(oci kms management key create -c "$COMPARTMENT_ID" --display-name oke-sign --endpoint "$KMS_URL" \
  --key-shape '{"algorithm":"RSA","length":256}' --protection-mode SOFTWARE \
  --wait-for-state ENABLED --query data.id --raw-output)
{ echo "export VAULT_ID=\"$VAULT_ID\""; echo "export KMS_URL=\"$KMS_URL\""
  echo "export KEY_ID=\"$KEY_ID\""; echo "export SIGN_KEY_ID=\"$SIGN_KEY_ID\""; } >> env.sh
```

`length` is in bytes: 32 means AES-256, and 256 means RSA-2048.

> **Never delete a key that is in use.** Deleting the key that encrypts a cluster's etcd destroys the cluster's data, and nobody can recover it. Vault deletion has a waiting period, so set an alarm on such requests.

**Rotation.** `oci kms management key-version create --key-id "$KEY_ID" --endpoint "$KMS_URL"` adds a new version. New data uses it, and old versions stay available to decrypt existing data. Services do not re-encrypt old data by themselves.

## 14.3 Lab 14B: Vault secrets in pods (enhanced cluster)

The Secrets Store CSI driver mounts Vault secrets as files. With workload identity there is no stored credential.

```bash
SECRET_VALUE=$(openssl rand -base64 24 | base64 -w0)
oci vault secret create-base64 -c "$COMPARTMENT_ID" --vault-id "$VAULT_ID" --key-id "$KEY_ID" \
  --secret-name demo-db-password --secret-content-content "$SECRET_VALUE"
unset SECRET_VALUE

helm repo add oci-provider https://oracle.github.io/oci-secrets-store-csi-driver-provider/charts && helm repo update
helm install oci-provider oci-provider/oci-secrets-store-csi-driver-provider -n kube-system
```

Policy for the **application's** service account:

```text
Allow any-user to use secret-family in compartment oke-course where all {
  request.principal.type = 'workload', request.principal.namespace = 'demo',
  request.principal.service_account = 'app', request.principal.cluster_id = '<cluster-ocid>' }
```

```bash
cat > vault-app.yaml <<YAML
apiVersion: v1
kind: ServiceAccount
metadata: {name: app, namespace: demo}
---
apiVersion: secrets-store.csi.x-k8s.io/v1
kind: SecretProviderClass
metadata: {name: demo-vault, namespace: demo}
spec:
  provider: oci
  parameters:
    vaultId: $VAULT_ID
    authType: workload
    secrets: |
      - name: demo-db-password
        stage: CURRENT
---
apiVersion: v1
kind: Pod
metadata: {name: vault-app, namespace: demo}
spec:
  serviceAccountName: app
  automountServiceAccountToken: true
  containers:
    - name: app
      image: docker.io/library/busybox:1.37
      command: ["sh", "-c", "wc -c /mnt/secrets/demo-db-password; sleep 3600"]
      volumeMounts: [{name: s, mountPath: /mnt/secrets, readOnly: true}]
  volumes:
    - name: s
      csi:
        driver: secrets-store.csi.k8s.io
        readOnly: true
        volumeAttributes: {secretProviderClass: demo-vault}
YAML
kubectl apply -f vault-app.yaml
kubectl -n demo wait --for=condition=Ready pod/vault-app --timeout=120s
kubectl -n demo logs vault-app        # prints the length, not the secret
```

**How the pieces fit:** the *Secrets Store CSI driver* is a Kubernetes project that mounts secrets as files. The *OCI provider* is the part that calls Vault. The pod's **service account** decides which secrets it may read, so two applications on one node cannot read each other's secrets.

**Rotate:** create a new version of the secret in Vault. A new pod reads the new version. With rotation enabled in the driver, running pods also get the new file, but the application must read the file again.

| Option | Choose when |
|---|---|
| Secrets Store CSI driver | The application reads files. Nothing is saved in etcd |
| [External Secrets Operator](https://external-secrets.io/) | The application needs environment variables. It creates normal Kubernetes Secrets |
| Sealed Secrets or SOPS | You want encrypted secrets in Git |

**Picture: a secret comes from the Vault**

```mermaid
sequenceDiagram
  participant P as Pod starts
  participant D as Secrets Store CSI driver
  participant V as OCI Vault
  P->>D: I need the volume with secrets
  D->>V: Give me db-password, as this pod identity
  V->>V: Check the policy, write an audit entry
  V-->>D: The value
  D-->>P: File /mnt/secrets/db-password
  P->>P: Reads the file
```

**How to read it**

1. The manifest contains only the **name** of the secret, never the value. So it can be in Git.
2. The Vault decides if this pod may read it, and records each access.
3. The value lives in the memory of the node, and disappears with the pod.
4. If the pod hangs in `ContainerCreating`, look at the events. Usually the policy or the name is wrong.

## 14.4 Lab 14C: Secure and scan images

**Build securely:** small base image, pinned by digest, non-root user, no secrets in layers, and regular rebuilds ([Module 1](01-containerization.md)).

**Scan in your pipeline** with an open-source tool, which can stop the build:

```bash
docker run --rm -v /var/run/docker.sock:/var/run/docker.sock docker.io/aquasec/trivy:latest \
  image --severity HIGH,CRITICAL --ignore-unfixed oke-demo:1.0
```

### The layers of image security

| Step | Risk it removes | Tool |
|---|---|---|
| Trusted base image | Unknown content | Your own approved list in OCIR |
| Build scan | Known vulnerabilities before release | Trivy in CI |
| Private repository and least privilege | Someone replaces an image | IAM policies, immutable tags |
| Registry scan | Vulnerabilities found **after** release | OCI Vulnerability Scanning |
| Signature | An image from outside the pipeline | Vault key |
| Enforcement | Unsigned images on the cluster | OKE image verification policy |
| Runtime rules | Damage when something still gets through | Pod Security, NetworkPolicy |

**Scan in OCIR** with the OCI Vulnerability Scanning Service. New vulnerabilities are found in images you pushed long ago.

```text
Allow service vulnerability-scanning-service to read repos in compartment oke-course
Allow service vulnerability-scanning-service to read compartments in compartment oke-course
```

```bash
RECIPE=$(oci vulnerability-scanning container scan recipe create -c "$COMPARTMENT_ID" --display-name oke-recipe \
  --scan-settings '{"scanLevel":"STANDARD"}' --query data.id --raw-output)
oci vulnerability-scanning container scan target create -c "$COMPARTMENT_ID" --display-name oke-target \
  --container-scan-recipe-id "$RECIPE" \
  --target-registry "{\"type\":\"OCIR\",\"compartmentId\":\"$COMPARTMENT_ID\",\"url\":\"https://$OCIR_HOST\",\"repositories\":[\"oke-demo\"]}"
```

If the registry `url` form is not accepted in your region, use the Console: the repository's page has **Add scanner**.

**Read the result.** Each finding has a risk level (critical, high, medium, low, minor) and a CVE number. A finding says that a vulnerable package is *present*, not that your application can be attacked through it. Fix critical and high findings that have a newer package first. The usual fix is a rebuild on a new base image.

A target scans the images in its repositories, and new images when they are pushed. Results are in the repository, and in **Vulnerability Scanning > Container image reports**.

**Picture: the way of a trusted image**

```mermaid
flowchart LR
  B["Build"] --> S{"Scan:<br/>critical holes?"}
  S -->|yes| X["Stop"]
  S -->|no| R["Push to OCIR"] --> G["Sign with a<br/>Vault key"] --> C{"Cluster:<br/>right signature?"}
  C -->|yes| P["Pod starts"]
  C -->|no| Y["Refused"]
```

**How to read it**

1. There are two gates. The first asks: is it healthy? The second asks: is it ours?
2. An image that somebody pushed by hand has no signature. It fails at the second gate.
3. An image can pass both gates today and be unsafe next month, because new holes are found. So scan again in the registry.

## 14.5 Lab 14D: Sign, verify and enforce

Signing proves an image came from your pipeline and has not changed.

```bash
IMAGE_ID=$(oci artifacts container image list -c "$COMPARTMENT_ID" --repository-name oke-demo --image-version 1.0 \
  --query 'data.items[0].id' --raw-output)
DIGEST=$(oci artifacts container image list -c "$COMPARTMENT_ID" --repository-name oke-demo --image-version 1.0 \
  --query 'data.items[0].digest' --raw-output)
KEY_VERSION=$(oci kms management key get --key-id "$SIGN_KEY_ID" --endpoint "$KMS_URL" \
  --query 'data."current-key-version"' --raw-output)
oci artifacts container image-signature sign-upload -c "$COMPARTMENT_ID" --image-id "$IMAGE_ID" \
  --kms-key-id "$SIGN_KEY_ID" --kms-key-version-id "$KEY_VERSION" \
  --signing-algorithm SHA_256_RSA_PKCS_PSS --description "signed in lab 14D"
oci artifacts container image-signature get-verify -c "$COMPARTMENT_ID" --compartment-id-in-subtree false \
  --repo-name oke-demo --image-digest "$DIGEST" --trusted-keys "$SIGN_KEY_ID"
```

**What signing does.** Vault signs the image's **digest** with the private key. OCIR stores the signature. The cluster checks it with the same key before it starts a container. If one byte of the image changes, the digest changes and the check fails.

**Who may do what:** only the pipeline may *use* the signing key. The cluster may only read repositories and verify. Developers should have neither right to the production key.

**Enforce on the cluster.** Policies first (at tenancy level):

```text
Allow any-user to use keys in tenancy where request.user.id = '<cluster-ocid>'
Allow any-user to read repos in tenancy where request.user.id = '<cluster-ocid>'
```

```bash
oci ce cluster update --cluster-id "$CLUSTER_ID" \
  --image-policy-config "{\"isPolicyEnabled\":true,\"keyDetails\":[{\"kmsKeyId\":\"$SIGN_KEY_ID\"}]}"
```

Then test:

```bash
kubectl -n demo create deployment signed   --image="$IMAGE@$DIGEST"      # allowed. Uses the digest
kubectl -n demo create deployment unsigned --image="$IMAGE:2.0"          # blocked
kubectl -n demo describe rs -l app=unsigned | tail -5
```

Rules to remember:

- Refer to images **by digest**, because a tag can move.
- The policy accepts up to five keys, and they must be RSA keys.
- If a multi-architecture image is refused, sign the platform-specific image as well.
- In an emergency, the pod annotation `oracle.image-policy.k8s.io/break-glass: "true"` bypasses the policy. The use is recorded in audit, so alert on it.
- Turn enforcement off after the lab with `{"isPolicyEnabled":false}`, or later modules will not be able to deploy unsigned images.

## 14.6 Lab 14E: Your own key for Kubernetes secrets

This can be set **only when you create the cluster**. Policy first:

```text
Allow any-user to use keys in compartment oke-course where ALL {
  request.principal.type = 'cluster', target.key.id = '<key-ocid>' }
```

**What this protects.** etcd is always encrypted on disk with an Oracle key. With your own key, each Secret is additionally encrypted before it is stored. You can then rotate, audit and withdraw the key. It does **not** protect against someone with RBAC rights to read Secrets, because the API server decrypts them for every permitted request.

Then add `--kms-key-id "$KEY_ID"` to the `oci ce cluster create` command in Lab 4B.

- From Kubernetes 1.36.1, new secrets use KMS provider version 2. Older secrets stay as they were until they are updated. See the [migration guide](https://docs.oracle.com/en-us/iaas/Content/ContEng/Tasks/contengmigratingsecretstokmsv2.htm).
- After you rotate the Vault key, re-encrypt existing secrets by rewriting them: `kubectl get secrets -A -o json | kubectl replace -f -`.

**Test it:**

```bash
oci ce cluster get --cluster-id "$CLUSTER_ID" --query 'data."kms-key-id"'     # shows your key's OCID
```

In **Observability & Management > Logging > Audit**, search for your key's name. Each use of the key by the cluster is an event.

> Scheduling the key for deletion makes secrets unreadable **at once**, not only after the waiting period. Cancel the deletion immediately if it was a mistake.

## 14.7 Lab 14F: Block volume encryption

**At rest with your key:**

```yaml
# sc-cmk.yaml
apiVersion: storage.k8s.io/v1
kind: StorageClass
metadata: {name: oci-bv-cmk}
provisioner: blockvolume.csi.oraclecloud.com
parameters:
  attachment-type: "paravirtualized"
  kms-key-id: "REPLACE_WITH_KEY_OCID"
volumeBindingMode: WaitForFirstConsumer
allowVolumeExpansion: true
reclaimPolicy: Delete
```

The Block Volume service and the cluster must be allowed to use the key:

```text
Allow service blockstorage to use keys in compartment oke-course where target.key.id = '<key-ocid>'
Allow any-user to use key-delegates in compartment oke-course where ALL {request.principal.type = 'cluster', target.key.id = '<key-ocid>'}
```

Test it with a claim that uses `storageClassName: oci-bv-cmk`, then open the volume in the Console and check **Encryption key**.

**Boot volumes with your key.** Set the key on the node pool. It applies to new nodes:

```text
Allow service blockstorage to use keys in compartment oke-course where target.key.id = '<key-ocid>'
Allow any-user to use key-delegates in compartment oke-course where ALL {request.principal.type = 'nodepool', target.key.id = '<key-ocid>'}
Allow group oke-admins to read keys in compartment oke-course
```

```bash
oci ce node-pool update --node-pool-id "$NODE_POOL_ID" --kms-key-id "$KEY_ID" --force
```

Then replace the nodes by cycling ([Module 11](11-upgrades.md)). The principal type here is `nodepool`. For volumes from a claim it is `cluster`.

**In transit:** set *Use in-transit encryption* on the node pool (`--is-pv-encryption-in-transit-enabled true`) and use `attachment-type: paravirtualized`. With `iscsi` the attachment fails when in-transit encryption is on.

On bare metal nodes, in-transit encryption between the instance and its volumes is automatic for supported shapes, so there is no option to set.

## 14.8 Lab 14G: File Storage encryption

| Goal | Setting in the storage class |
|---|---|
| At rest, your key | `kmsKeyOcid: "<key-ocid>"` |
| In transit | `encryptInTransit: "true"` |

In-transit encryption needs the `oci-fss-utils` package on every node and TCP 2051 open to the mount target. For an existing file system, add this to the PV and PVC:

```yaml
# fragment
csi:
  driver: fss.csi.oraclecloud.com
  volumeHandle: "<FILE_SYSTEM_OCID>:<MOUNT_TARGET_IP>:/<export-path>"
  volumeAttributes:
    encryptInTransit: "true"
```

See also [Oracle's encryption steps](https://docs.oracle.com/en-us/iaas/Content/ContEng/Tasks/contengcreatingpersistentvolumeclaim_Provisioning_PVCs_on_FSS.htm).

### Part 1: At rest, with your key

The **file system** itself must be allowed to use the key, through a dynamic group, and the cluster must be allowed to pass the key on:

```bash
oci iam dynamic-group create -c "$TENANCY_ID" --name oke-fss --description "File systems that use our key" \
  --matching-rule "ALL {resource.type = 'filesystem', resource.compartment.id = '$COMPARTMENT_ID'}"
cat > fss-key.json <<JSON
["Allow dynamic-group oke-fss to use keys in compartment oke-course where target.key.id = '$KEY_ID'",
 "Allow any-user to use key-delegates in compartment oke-course where ALL {request.principal.type = 'cluster', target.key.id = '$KEY_ID'}"]
JSON
oci iam policy create -c "$COMPARTMENT_ID" --name oke-fss-key --description "FSS encryption" --statements file://fss-key.json
```

### Part 2: In transit

A small program on the node opens a TLS tunnel to the mount target on port 2051. The certificate is always managed by Oracle, whatever key you use at rest. It works on nodes with **Oracle Linux 7 or 8**. For Kubernetes 1.35 and later, this means Oracle Linux 8.

The network from [Lab 9E](09-storage.md) already allows port 2051. Install the package on every node with cloud-init, so that new nodes have it too:

```bash
cat > fss-init.sh <<'INIT'
#!/bin/bash
curl --fail -H "Authorization: Bearer Oracle" -L0 \
  http://169.254.169.254/opc/v2/instance/metadata/oke_init_script | base64 --decode >/var/run/oke-init.sh
bash /var/run/oke-init.sh
yum-config-manager --enable ol8_developer
yum install -y oci-fss-utils
INIT
oci ce node-pool update --node-pool-id "$NODE_POOL_ID" --force \
  --node-metadata "{\"user_data\":\"$(base64 -w0 fss-init.sh)\"}"
```

Existing nodes do not run it. Replace them ([Module 11](11-upgrades.md)) before you continue.

### Part 3: Use both, and prove it

```bash
AD_SHORT=$(kubectl get nodes -o jsonpath='{.items[0].metadata.labels.topology\.kubernetes\.io/zone}')
kubectl create namespace secure-fss
cat > fss-secure.yaml <<YAML
apiVersion: storage.k8s.io/v1
kind: StorageClass
metadata: {name: fss-secure}
provisioner: fss.csi.oraclecloud.com
parameters:
  availabilityDomain: $AD_SHORT
  mountTargetSubnetOcid: $FSS_SUBNET
  compartmentOcid: $COMPARTMENT_ID
  kmsKeyOcid: $KEY_ID
  encryptInTransit: "true"
---
apiVersion: v1
kind: PersistentVolumeClaim
metadata: {name: secure, namespace: secure-fss}
spec:
  storageClassName: fss-secure
  accessModes: [ReadWriteMany]
  resources:
    requests: {storage: 50Gi}
---
apiVersion: v1
kind: Pod
metadata: {name: secure, namespace: secure-fss}
spec:
  containers:
    - name: app
      image: docker.io/library/busybox:1.37
      command: ["sh", "-c", "echo secret > /data/f; mount | grep /data; sleep 3600"]
      volumeMounts: [{name: d, mountPath: /data}]
  volumes:
    - name: d
      persistentVolumeClaim: {claimName: secure}
YAML
kubectl apply -f fss-secure.yaml
kubectl -n secure-fss wait --for=condition=Ready pod/secure --timeout=10m
kubectl -n secure-fss get pvc,pod
kubectl -n secure-fss logs secure
```

1. **At rest:** in the Console, open the file system `csi-fss-...` and check that **Encryption key** shows `oke-aes`.
2. **In transit:** on the node, `sudo ss -tn | grep 2051` shows the encrypted connection.

If the pod stays in `ContainerCreating`, run `kubectl -n secure-fss describe pod secure`. A missing package or a blocked port 2051 are the usual causes.

Clean up with `kubectl delete namespace secure-fss && kubectl delete sc fss-secure`.

## 14.9 Production security checklist

- [ ] Private API endpoint and private nodes
- [ ] MFA, groups from the identity provider, no shared users
- [ ] `use clusters` for users, `manage` only for the platform team
- [ ] Workload identity instead of API keys and instance principals
- [ ] `restricted` Pod Security on application namespaces
- [ ] Default-deny NetworkPolicy with a working engine
- [ ] Secrets in Vault, with rotation
- [ ] Images scanned, signed and deployed by digest
- [ ] Node images updated monthly, Kubernetes version supported
- [ ] Audit and API server logs kept, and alarms on break-glass and key deletion
- [ ] Cloud Guard on, and the [CIS OKE benchmark](https://www.cisecurity.org/benchmark/kubernetes) checked with `kube-bench`

## Key points to remember

- Keep secrets in Vault, never in Git or in an image.
- Scan each image, and again later, because new holes are found every day.
- A signature shows who built the image. A scan shows how healthy it is. You need both.
- OCI encrypts disks at rest by default. Your own key adds control.
- Deleting a key means deleting the data.
- If a secret has leaked, change it. Removing the file is not enough.

## Skill check

1. Is base64 encryption?
2. When can you choose your own key for etcd?
3. Why must signed deployments use digests?
4. Which attachment type is needed for in-transit block volume encryption?
5. What happens when the etcd key is deleted?
6. How do you deploy an unsigned image in an emergency?

<details>
<summary>Answers</summary>

1. No, only encoding.
2. Only when creating the cluster.
3. A tag can point to different content later. A digest cannot.
4. Paravirtualized.
5. The cluster's data becomes unreadable and cannot be recovered.
6. The break-glass annotation, followed by a review.

</details>

## References

- [Encrypting Kubernetes secrets at rest](https://docs.oracle.com/en-us/iaas/Content/ContEng/Tasks/contengencryptingdata.htm)
- [Enforcing signed images](https://docs.oracle.com/en-us/iaas/Content/ContEng/Tasks/contengenforcingsignedimagesfromocir.htm)
- [Signing images](https://docs.oracle.com/en-us/iaas/Content/Registry/Tasks/registrysigningimages_topic.htm)
- [OCI Secrets Store CSI provider](https://github.com/oracle/oci-secrets-store-csi-driver-provider)
