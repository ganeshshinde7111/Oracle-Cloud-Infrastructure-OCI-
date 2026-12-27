# Module 2: OCI Container Registry (OCIR)

**Level:** Beginner · **Cost:** Storage and traffic only, small · **MyLearn module covered:** 2

Previous: [Module 1: Containerization](01-containerization.md) · [Course home](README.md) · Next: [Module 3: Kubernetes basics](03-kubernetes-basics.md)

## Learning objectives

After this module you can:

- Explain OCIR naming, visibility and permissions
- Create a repository, then push, pull, tag, delete and restore images
- Set retention rules and write least-privilege policies

## Time plan

**Total time.** First round: **1 h 50 min** in 2 sessions · Second round: **+30 min**

| Part | Time | Round | Session |
|---|---|---|---|
| Start from zero | 5 min | First | 1 |
| 2.1 What OCIR is | 5 min | First | 1 |
| 2.2 Permissions | 5 min | First | 1 |
| 2.3 Lab 2A: Create a repository | 10 min | First | 1 |
| 2.4 Lab 2B: Sign in and push | 30 min | First | 1 |
| 2.5 Lab 2C: Pull and inspect | 15 min | First | 1 |
| 2.6 Lab 2D: Manage images | 25 min | First | 2 |
| 2.7 Lab 2E: Helm charts in OCIR | 20 min | Second |  |
| 2.8 Lab 2F: Copy an external image to OCIR | 10 min | Second |  |
| Key points to remember | 5 min | First | 2 |
| Skill check | 10 min | First | 2 |

The times are estimates for a first try. [How to use them](README.md#how-much-time-you-need).

## Start from zero

*Time: about 5 min*

**Before this module:** [Module 1](01-containerization.md). You can build an image and know what a layer and a tag are.

### The problem

Your image is on your laptop. The servers in the cloud cannot see your laptop. You need a place that both can reach, that is safe, and that keeps every version.

### The idea

A **registry** is a library for images. You bring an image in (**push**), and servers take a copy out (**pull**).

| Word | Meaning |
|---|---|
| **Registry** | The whole service, for example Docker Hub or OCIR |
| **Repository** | One shelf in it: all versions of **one** application's image |
| **Tag** | The label of a version: `1.0`, `2.0` |
| **Public / private** | Everybody can pull / only people and machines with permission |
| **Login** | You prove who you are. For OCIR you use an *auth token*, a special password only for this purpose |

### How to read an image name

```text
bom.ocir.io / mytenancy / oke-course/demo : 1.0
registry      namespace   repository        tag
(which city)  (whose)     (which shelf)     (which version)
```

If the first part is missing, Docker uses Docker Hub. This is the reason why you must give your image a new name with `docker tag` before you push it: **the name is the address.**

### How it fits together

```mermaid
flowchart LR
  L["Your laptop or pipeline"] -->|"1. login, 2. push"| R["OCIR<br/>in your region"]
  R -->|"3. pull"| N1["OKE node 1"]
  R -->|"3. pull"| N2["OKE node 2"]
```

## 2.1 What OCIR is

*Time: about 5 min*

OCIR is Oracle's managed, private container registry. It is a regional service and works with Docker, Podman and any other client that follows the Open Container Initiative specifications. Keeping images in the same region as your cluster gives fast pulls through a service gateway, without internet access.

### Concepts

| Concept | Meaning |
|---|---|
| **Artifact** | Anything in the Open Container Initiative format: images, manifest lists and Helm charts |
| **Image** | Read-only package, identified by path and tag, or by digest |
| **Repository** | A named group of versions of one image. It belongs to **one compartment**, which decides who may use it |
| **Version (tag)** | A readable name. One image can have several |
| **Standard repository** | Receives images from your pushes |
| **Pull-through cache repository** | Fetches images from OCIR in **another region** on first use, and keeps a copy. You cannot push to it |
| **Top-level repository** | One repository named `app` that also owns child paths such as `app/backend` and `app/frontend`. Permissions apply to the whole repository, not to a child path |

**Limits for each region:** 500 repositories, 500 GB in total, and 100,000 images in one repository. You pay for stored gigabytes, including cached images. Ask Oracle if you need more space.

**How a private node reaches OCIR.** OCIR is part of the Oracle Services Network. With a service gateway and a route rule, nodes in a private subnet pull images without an internet gateway or NAT gateway. This is faster and safer, and avoids Docker Hub's pull limits. A common enterprise rule is therefore: *copy every external image to OCIR, scan it, and let clusters pull only from there.*

**One region or many?** A cluster that pulls from another region depends on that region. For disaster recovery, push each release to OCIR in both regions from the pipeline, or use a pull-through cache repository in the second region. The cache alone is not enough for recovery, because it can only serve images that were already pulled.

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

*Time: about 5 min*

```text
Allow group registry-admins to manage repos in compartment oke-course
Allow group developers      to use repos in compartment oke-course
Allow group ci-pull         to read repos in compartment oke-course
```

`read` pulls, `use` also pushes to existing repositories, `manage` also creates and deletes. If your group is not in the default identity domain, write it as `'<domain>'/'<group>'`.

### Which permission for which action

| Verb | You can |
|---|---|
| `inspect repos` | List repositories |
| `read repos` | Also see images and pull them |
| `use repos` | Also push to a repository that exists |
| `manage repos` | Also create and delete repositories, and change their visibility |

You can narrow a policy to certain repositories by name:

```text
Allow group ci-pull to read repos in compartment oke-course where all { target.repo.name=/shop-*/ }
```

A push needs `REPOSITORY_READ` and `REPOSITORY_UPDATE`. If the repository does not exist, it also needs `REPOSITORY_CREATE` **in the root compartment**, because OCIR creates it there. This is why a developer with rights in only one compartment gets `denied` when they push to a new name.

Ways for a machine to sign in:

| Method | Use |
|---|---|
| User and auth token | Laptops, external CI. A user can have only a few tokens, so use a dedicated user |
| Kubernetes image pull secret | Pods. It stores a user and an auth token ([Lab 8B](08-deployments-and-load-balancing.md)) |
| Instance or resource principal | OCI services such as OCI DevOps, which need no stored token |

Sign-in uses an **auth token**, not your Console password.

**Picture: who may do what with an image**

```mermaid
flowchart TB
  P["Pipeline<br/>manage repos"] -->|push| R["Private repository"]
  N["Cluster with<br/>pull secret"] -->|pull| R
  D["Developer<br/>read repos"] -->|pull| R
  X["Stranger"] --x|"refused"| R
```

**How to read it**

1. Only the pipeline can store new images. So nobody can put in an image by hand.
2. Cluster and developers can take images, but not change them.
3. A stranger gets an error that does not even say if the repository exists.
4. The pull secret belongs to a user. If this user is removed, the cluster can no longer pull.

## 2.3 Lab 2A: Create a repository

> **Time:** about 10 min
>
> **What we do:** You create an empty, private place for your image in OCI.
>
> **Why:** A cluster cannot read images from your laptop. It needs a registry.
>
> **How:** One CLI command creates the repository, and one lists it.
>
> **You are done when:** The table shows `oke-demo` with `public` = `False`.

```bash
source ~/oke-course/env.sh
oci artifacts container repository create \
  --compartment-id "$COMPARTMENT_ID" --display-name oke-demo --is-public false
oci artifacts container repository list --compartment-id "$COMPARTMENT_ID" \
  --query 'data.items[].{name:"display-name",public:"is-public",images:"image-count"}' --output table
```

**What each line does**

- `source ~/oke-course/env.sh`: loads your IDs.
- `oci artifacts container repository create ... --is-public false`: creates the repository. `false` means that only people with rights can pull.
- `oci artifacts container repository list --query '...'`: lists all repositories. The `--query` part keeps three columns, because the full answer is long.

**Console:** Developer Services > Containers & Artifacts > Container Registry > Create repository.

## 2.4 Lab 2B: Sign in and push

> **Time:** about 30 min, and 10 min of it is waiting
>
> **What we do:** You sign in to the registry and send your image to it.
>
> **Why:** From now on every node of your cluster can download it.
>
> **How:** An *auth token* replaces your password. The image name contains the address of the registry, so Docker knows where to send it.
>
> **You are done when:** The push ends without an error, and the versions 1.0 and 2.0 are visible in the Console.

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

**What each line does**

- `export OCIR_HOST=...`, `export IMAGE=...`: builds the address: region, then your namespace, then the name of the image.
- `{ echo ...; echo ...; } >> ~/oke-course/env.sh`: saves both for later sessions.
- `docker login "$OCIR_HOST" -u ...`: signs in. The password is the auth token, not your Console password.
- `docker buildx create ... 2>/dev/null || true`: makes the builder if it is missing. `|| true` means "an error is fine here".
- `docker buildx build ... -t "$IMAGE:1.0" --push`: builds for both processors and sends the result to OCIR at once.

With a single-architecture image, use the classic steps:

```bash
docker tag oke-demo:1.0 "$IMAGE:1.0-single"
docker push "$IMAGE:1.0-single"
```

**What each line does**

- `docker tag oke-demo:1.0 "$IMAGE:1.0-single"`: gives your local image a second name that contains the address of the registry. Nothing is copied.
- `docker push "$IMAGE:1.0-single"`: sends it. Layers that already exist in the registry are skipped.

Create version 2.0 now. The rolling update lab needs it.

```bash
sed 's/"APP_VERSION", "1.0"/"APP_VERSION", "2.0"/' ~/oke-course/app/app.py > /tmp/app.py
mkdir -p ~/oke-course/app-v2 && cp ~/oke-course/app/Dockerfile ~/oke-course/app-v2/ && mv /tmp/app.py ~/oke-course/app-v2/
docker buildx build --platform linux/amd64,linux/arm64 -t "$IMAGE:2.0" --push ~/oke-course/app-v2
```

**What each line does**

- `sed 's/.../.../' app.py > /tmp/app.py`: replaces `1.0` by `2.0` in the program text and writes a new file.
- `mkdir -p ... && cp ... && mv ...`: a second folder with the same Dockerfile and the changed program.
- `docker buildx build ... -t "$IMAGE:2.0" --push`: builds and sends version 2.0.

## 2.5 Lab 2C: Pull and inspect

> **Time:** about 15 min
>
> **What we do:** You download the image like a node would, and try again after signing out.
>
> **Why:** You prove that the push worked and that strangers get nothing.
>
> **How:** Delete the local copy, pull, run, sign out, pull again.
>
> **You are done when:** The first pull works, and the last one fails. This failure is correct.

```bash
docker rmi "$IMAGE:1.0" 2>/dev/null
docker pull "$IMAGE:1.0"
docker run --rm -d -p 8080:8080 --name pulled "$IMAGE:1.0" && sleep 1 && curl localhost:8080
docker rm -f pulled
docker buildx imagetools inspect "$IMAGE:1.0"      # shows one entry per architecture
docker logout "$OCIR_HOST"
docker pull "$IMAGE:1.0" || echo "expected: the repository is private"
```

**What each line does**

- `docker rmi "$IMAGE:1.0"`: deletes the local copy. Without this, the next line would download nothing.
- `docker pull "$IMAGE:1.0"`: downloads from OCIR, as a node does it.
- `docker run --rm -d -p 8080:8080 --name pulled ... && curl localhost:8080`: starts the downloaded image and tests it.
- `docker rm -f pulled`: stops it again.
- `docker buildx imagetools inspect "$IMAGE:1.0"`: reads the list of platforms in the registry, without a download.
- `docker logout "$OCIR_HOST"`: forgets the password.
- `docker pull "$IMAGE:1.0" || echo "expected..."`: must fail now. If it works, your repository is public.

## 2.6 Lab 2D: Manage images

> **Time:** about 25 min
>
> **What we do:** You list images, delete one and bring it back.
>
> **Why:** A registry grows with each build and costs money. You also want to know that a mistake can be undone.
>
> **How:** You find the OCID of the image, then use it in the next commands.
>
> **You are done when:** The deleted image is back in the list.

```bash
oci artifacts container image list --compartment-id "$COMPARTMENT_ID" --repository-name oke-demo \
  --query 'data.items[].{version:version,digest:digest,id:id}' --output table

IMAGE_ID=<image-ocid>
oci artifacts container image delete  --image-id "$IMAGE_ID" --force
oci artifacts container image restore --image-id "$IMAGE_ID"      # an undo window applies
```

**What each line does**

- `oci artifacts container image list ...`: lists the images with version, digest and OCID. You need the OCID below.
- `IMAGE_ID=<image-ocid>`: put the OCID of one image here.
- `oci artifacts container image delete`, `oci artifacts container image restore`: deletes the image and brings it back.

**Retention policy:** you can automatically delete images that have not been pulled, or not been tagged, for a number of days, and exempt chosen versions. Without a policy, a CI pipeline fills the registry and the bill grows.

**Immutable repositories:** `--is-immutable true` at creation stops anyone overwriting an existing image. Use it for production.

### How retention works

| Point | Detail |
|---|---|
| Global policy | One for each region. It keeps everything until you change it |
| Custom policy | Overrides the global policy for the repositories you add. A repository can have only one |
| Criteria | Not **pulled** for N days, or not **tagged** for N days. Exempt versions can use `*`, for example `release-*`, and apply to the first criterion only |
| Timing | An hourly job deletes images. A new or changed policy waits several hours before it starts, so you can correct a mistake |
| Regions | Policies are regional. Create the same one in every region |
| Freed space | Deletion can take up to 48 hours to release storage |

> **Danger:** "not pulled for 30 days" can delete the image of an application that has run for months without a restart. When its pod moves to a new node, the pull fails. Exempt release tags, and set the number of days longer than your longest time between releases.

Set the global policy under **Container Registry > Actions > Edit global policy**.

## 2.7 Lab 2E: Helm charts in OCIR

> **Time:** about 20 min
>
> **What we do:** You store a Helm chart in the same registry.
>
> **Why:** Image and installation instructions then have one place and one set of rights.
>
> **How:** Pack the chart to one file, sign in, push, and read it back.
>
> **You are done when:** `helm show chart` prints the name and version of your chart.

OCIR also stores Helm charts, so code, images and charts can share one permission model.

```bash
source ~/oke-course/env.sh; cd ~/oke-course
helm create shop-chart
helm package shop-chart                                  # creates shop-chart-0.1.0.tgz
oci artifacts container repository create -c "$COMPARTMENT_ID" --display-name charts/shop-chart --is-public false
helm registry login "$OCIR_HOST" -u "$OCIR_NS/<username>"    # password: auth token
helm push shop-chart-0.1.0.tgz "oci://$OCIR_HOST/$OCIR_NS/charts"
helm show chart "oci://$OCIR_HOST/$OCIR_NS/charts/shop-chart" --version 0.1.0
```

**What each line does**

- `source ~/oke-course/env.sh; cd ~/oke-course`: loads the settings and goes to the lab folder.
- `helm create shop-chart`: makes a complete example chart in a new folder.
- `helm package shop-chart`: packs the folder into one file. The version comes from `Chart.yaml`.
- `oci artifacts container repository create ... charts/shop-chart`: makes the private place for it.
- `helm registry login ...`: Helm has its own sign-in, with the same auth token.
- `helm push shop-chart-0.1.0.tgz "oci://..."`: sends the file. `oci://` here means the registry *standard* "Open Container Initiative", not Oracle Cloud.
- `helm show chart "oci://..." --version 0.1.0`: reads it back from the registry, as proof.

Helm adds the chart name to the path, so the repository is `charts/shop-chart`.

## 2.8 Lab 2F: Copy an external image to OCIR

> **Time:** about 10 min
>
> **What we do:** You copy a public image to your own registry.
>
> **Why:** Public registries limit downloads, can be offline, and can change an image.
>
> **How:** `imagetools create` copies from registry to registry, not through your disk.
>
> **You are done when:** `inspect` shows the copy with several platforms.

```bash
oci artifacts container repository create -c "$COMPARTMENT_ID" --display-name mirror/nginx --is-public false
docker buildx imagetools create -t "$OCIR_HOST/$OCIR_NS/mirror/nginx:1.29-alpine" docker.io/library/nginx:1.29-alpine
docker buildx imagetools inspect "$OCIR_HOST/$OCIR_NS/mirror/nginx:1.29-alpine"
```

**What each line does**

- `oci artifacts container repository create ... mirror/nginx`: the private place for the copy.
- `docker buildx imagetools create -t <target> <source>`: copies the image with all its platforms.
- `docker buildx imagetools inspect ...`: checks the copy.

`imagetools create` copies all architectures without pulling them to your disk. `docker pull`, `tag` and `push` would copy only one.

## Common problems

| Error | Cause and fix |
|---|---|
| `unauthorized` or `denied` at login | You used the Console password, or left out the namespace or domain |
| Login works, push is `denied` | Missing `use repos` or `manage repos`, wrong namespace, or the repository is in another compartment |
| `name unknown` | Typing error in the repository name or region |
| `exec format error` on a node | The image was built for the other CPU architecture |

## Key points to remember

*Time: about 5 min*

- A registry stores images, a repository stores the versions of one image.
- The full image name is an address: registry, namespace, repository, tag.
- For OCIR you log in with an auth token, not with your Console password.
- Private is the normal choice. A cluster then needs permission or a pull secret.
- Never overwrite a tag that is in production. Use a new tag for each build.
- Retention rules delete old images, so storage does not grow without end.

## Skill check

*Time: about 10 min*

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
