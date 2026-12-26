# Module 14: Security II: Secrets, Images and Encryption

**Level:** Advanced · **Cost:** Software-protected keys and up to 150 secrets are Always Free. Virtual private vaults are paid · **MyLearn module covered:** 11 (secrets, image security, encryption)

Previous: [Module 13: Security I](13-security-access-control.md) · [Course home](README.md) · Next: [Module 15: Terraform, CI/CD and GitOps](15-terraform-cicd-gitops.md)

## What you will be able to do

- Keep secrets in OCI Vault and deliver them to pods
- Scan, sign and enforce trusted images
- Encrypt Kubernetes secrets, block volumes and file systems with your own keys

## 14.1 What is encrypted by default?

| Data | At rest | In transit |
|---|---|---|
| etcd, including Secrets | Yes, Oracle-managed key. Your key is optional, **only at cluster creation** | TLS |
| Boot and block volumes | Yes, Oracle-managed key or yours | Optional |
| File Storage | Yes, Oracle-managed key or yours | Optional |
| Pod to pod | Not applicable | **No**, unless you add TLS or a service mesh |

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
kubectl -n demo logs vault-app        # prints the length, not the secret
```

| Option | Choose when |
|---|---|
| Secrets Store CSI driver | The application reads files. Nothing is saved in etcd |
| [External Secrets Operator](https://external-secrets.io/) | The application needs environment variables. It creates normal Kubernetes Secrets |
| Sealed Secrets or SOPS | You want encrypted secrets in Git |

## 14.4 Lab 14C: Secure and scan images

**Build securely:** small base image, pinned by digest, non-root user, no secrets in layers, and regular rebuilds ([Module 1](01-containerization.md)).

**Scan in your pipeline** with an open-source tool, which can stop the build:

```bash
docker run --rm -v /var/run/docker.sock:/var/run/docker.sock docker.io/aquasec/trivy:latest \
  image --severity HIGH,CRITICAL --ignore-unfixed oke-demo:1.0
```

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

Then add `--kms-key-id "$KEY_ID"` to the `oci ce cluster create` command in Lab 4B.

- From Kubernetes 1.36.1, new secrets use KMS provider version 2. Older secrets stay as they were until they are updated. See the [migration guide](https://docs.oracle.com/en-us/iaas/Content/ContEng/Tasks/contengmigratingsecretstokmsv2.htm).
- After you rotate the Vault key, re-encrypt existing secrets by rewriting them: `kubectl get secrets -A -o json | kubectl replace -f -`.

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

**In transit:** set *Use in-transit encryption* on the node pool (`--is-pv-encryption-in-transit-enabled true`) and use `attachment-type: paravirtualized`. With `iscsi` the attachment fails when in-transit encryption is on.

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

Follow [Oracle's encryption steps](https://docs.oracle.com/en-us/iaas/Content/ContEng/Tasks/contengcreatingpersistentvolumeclaim_Provisioning_PVCs_on_FSS.htm) for the package and the policies.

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
