# Module 2: OCI Container Registry (OCIR)

**Level:** Beginner · **Cost:** Storage and traffic only, small · **MyLearn module covered:** 2

Previous: [Module 1: Containerization](01-containerization.md) · [Course home](README.md) · Next: [Module 3: Kubernetes basics](03-kubernetes-basics.md)

## What you will be able to do

- Explain OCIR naming, visibility and permissions
- Create a repository, then push, pull, tag, delete and restore images
- Set retention rules and write least-privilege policies

## 2.1 What OCIR is

OCIR is Oracle's managed, private container registry. It is a regional service and works with Docker, Podman and any other client that follows the Open Container Initiative specifications. Keeping images in the same region as your cluster gives fast pulls through a service gateway, without internet access.

### Image names

```text
ocir.ap-mumbai-1.oci.oraclecloud.com / mytenancyns / oke-demo : 1.0
└───────── registry domain ────────┘   └ namespace ┘ └ repository ┘ └ tag
```

- **Registry domain:** the documented form is `ocir.<region-identifier>.oci.oraclecloud.com`. The older short form `<region-key>.ocir.io` (for example `iad.ocir.io`) still appears in Oracle docs and tutorials.
- **Namespace:** the tenancy's Object Storage namespace. It is **not** the tenancy name.
- **Repository:** can contain slashes, such as `project01/web`.

### Private and public

| | Private (default) | Public |
|---|---|---|
| Pull | Needs sign-in and permission | Anyone on the internet |
| Push | Needs permission | Needs permission |

> If you push to a repository that does not exist, OCIR can create a private one in the **root** compartment. Permissions are then wider than you expect. Create the repository first, in your own compartment.

## 2.2 Permissions

```text
Allow group registry-admins to manage repos in compartment oke-course
Allow group developers      to use repos in compartment oke-course
Allow group ci-pull         to read repos in compartment oke-course
```

`read` pulls, `use` also pushes to existing repositories, `manage` also creates and deletes. If your group is not in the default identity domain, write it as `'<domain>'/'<group>'`.

Sign-in uses an **auth token**, not your Console password.

## 2.3 Lab 2A: Create a repository

```bash
source ~/oke-course/env.sh
oci artifacts container repository create \
  --compartment-id "$COMPARTMENT_ID" --display-name oke-demo --is-public false
oci artifacts container repository list --compartment-id "$COMPARTMENT_ID" \
  --query 'data.items[].{name:"display-name",public:"is-public",images:"image-count"}' --output table
```

**Console:** Developer Services > Containers & Artifacts > Container Registry > Create repository.

## 2.4 Lab 2B: Sign in and push

1. Console: Profile > User settings > Tokens and keys > Auth tokens > Generate token. Copy it now, because it is shown only once.
2. Sign in. The username depends on your identity domain:

| User type | Username |
|---|---|
| Default domain | `<namespace>/<username>` |
| Another identity domain | `<namespace>/<domain-name>/<username>` |

```bash
export OCIR_HOST="ocir.${REGION}.oci.oraclecloud.com"
export IMAGE="$OCIR_HOST/$OCIR_NS/oke-demo"
{ echo "export OCIR_HOST=\"$OCIR_HOST\""; echo "export IMAGE=\"$IMAGE\""; } >> ~/oke-course/env.sh

docker login "$OCIR_HOST" -u "$OCIR_NS/<username>"    # paste the auth token as the password

# Build for x86 and Arm together, so the image runs on any OCI node
docker buildx create --use --name multi 2>/dev/null || true
docker buildx build --platform linux/amd64,linux/arm64 -t "$IMAGE:1.0" --push ~/oke-course/app
```

With a single-architecture image, use the classic steps:

```bash
docker tag oke-demo:1.0 "$IMAGE:1.0-single"
docker push "$IMAGE:1.0-single"
```

Create version 2.0 now. The rolling update lab needs it.

```bash
sed 's/"APP_VERSION", "1.0"/"APP_VERSION", "2.0"/' ~/oke-course/app/app.py > /tmp/app.py
mkdir -p ~/oke-course/app-v2 && cp ~/oke-course/app/Dockerfile ~/oke-course/app-v2/ && mv /tmp/app.py ~/oke-course/app-v2/
docker buildx build --platform linux/amd64,linux/arm64 -t "$IMAGE:2.0" --push ~/oke-course/app-v2
```

## 2.5 Lab 2C: Pull and inspect

```bash
docker rmi "$IMAGE:1.0" 2>/dev/null
docker pull "$IMAGE:1.0"
docker run --rm -d -p 8080:8080 --name pulled "$IMAGE:1.0" && sleep 1 && curl localhost:8080
docker rm -f pulled
docker buildx imagetools inspect "$IMAGE:1.0"      # shows one entry per architecture
docker logout "$OCIR_HOST"
docker pull "$IMAGE:1.0" || echo "expected: the repository is private"
```

## 2.6 Lab 2D: Manage images

```bash
oci artifacts container image list --compartment-id "$COMPARTMENT_ID" --repository-name oke-demo \
  --query 'data.items[].{version:version,digest:digest,id:id}' --output table

IMAGE_ID=<image-ocid>
oci artifacts container image delete  --image-id "$IMAGE_ID" --force
oci artifacts container image restore --image-id "$IMAGE_ID"      # an undo window applies
```

**Retention policy:** in the Console, open Container Registry > Settings > Image retention. You can delete images that have not been pulled, or not been tagged, for a number of days, and exempt chosen versions. Without a policy, a CI pipeline fills the registry and the bill grows.

**Immutable repositories:** `--is-immutable true` at creation stops anyone overwriting an existing image. Use it for production.

## Common problems

| Error | Cause and fix |
|---|---|
| `unauthorized` or `denied` at login | You used the Console password, or left out the namespace or domain |
| Login works, push is `denied` | Missing `use repos` or `manage repos`, wrong namespace, or the repository is in another compartment |
| `name unknown` | Typing error in the repository name or region |
| `exec format error` on a node | The image was built for the other CPU architecture |

## Skill check

1. Which credential do you use as the Docker password for OCIR?
2. What is the namespace in an OCIR path?
3. Which verb allows pulling only?
4. Why create the repository before the first push?
5. Why push a multi-architecture image?

<details>
<summary>Answers</summary>

1. An auth token.
2. The tenancy's Object Storage namespace.
3. `read repos`.
4. To control its compartment and permissions. Otherwise it can be created in the root compartment.
5. So the same tag works on x86 and Arm (Ampere) nodes.

</details>

## References

- [Overview of Container Registry](https://docs.oracle.com/en-us/iaas/Content/Registry/Concepts/registryoverview.htm)
- [Pushing images with the Docker CLI](https://docs.oracle.com/en-us/iaas/Content/Registry/Tasks/registrypushingimagesusingthedockercli.htm)
- [Preparing for Container Registry](https://docs.oracle.com/en-us/iaas/Content/Registry/Concepts/registryprerequisites.htm)
- [OCIR authentication mechanisms (A-Team blog)](https://www.ateam-oracle.com/authentication-mechanisms-for-oci-container-registry-ocir)
