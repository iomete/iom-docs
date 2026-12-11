---
title: Installing the IOMETE Operator in an Air-Gapped Cluster
sidebar_label: Air-Gapped Installation
description: Mirror the IOMETE images to a registry inside your network and install the IOMETE Operator in an air-gapped cluster.
last_update:
  date: 12/11/2026
  author: Abhishek Pathania
---

In an air-gapped cluster, the nodes can't reach the IOMETE registries, `iometerelease.azurecr.io` and `iomete.azurecr.io`, so they pull the IOMETE images from a registry inside your network instead. You copy the images of an operator release into that registry, install the operator from it and point the data plane at it. Everything else works as described in [Install](./install.md).

This page covers IOMETE Operator 1.1.0 on Kubernetes and Red Hat OpenShift. You need:

- A container registry inside your network that every cluster node can pull from. If its certificate comes from a private CA, the nodes must trust that CA.
- A host that can reach `iometerelease.azurecr.io` and `iomete.azurecr.io`, with `skopeo`, `git` and `make` installed. The data plane images come from `iometerelease.azurecr.io`, so this host needs the pull token that comes with your IOMETE license, as described in [Registry Access](./prerequisites.md#registry-access). The operator image comes from `iomete.azurecr.io` and pulls anonymously.
- On OpenShift, also a Linux host with the `oc-mirror` plugin v2, which Red Hat publishes for Linux only, and your Red Hat pull secret, which `oc-mirror` needs to read the `certified-operators` catalog from `registry.redhat.io`.

The examples use operator 1.1.0. Use the latest release instead: take its chart and Spark versions from [Versions in Each Operator Release](./index.md#versions-in-each-operator-release) and its operator image digest from its `install.yaml`. The examples also use `registry.example.com/iomete` as the mirror prefix, the path under which the IOMETE images live in your registry. Replace it with your own registry host and path.

## What to Mirror

Each operator release bundles one chart version, and that chart decides which images the data plane runs. Find the chart version of your operator release in [Versions in Each Operator Release](./index.md#versions-in-each-operator-release). The [iomete-deployment](https://github.com/iomete/iomete-deployment/tree/main/on-prem/helm/docker-images) repository publishes an `images.list` for each chart version, at `on-prem/helm/docker-images/<chart-version>/images.list`, with every image pinned by tag and digest. For operator 1.1.0, that's [`4.1.0/images.list`](https://github.com/iomete/iomete-deployment/blob/main/on-prem/helm/docker-images/4.1.0/images.list), with every image from `iometerelease.azurecr.io`.

Mirror the images in the list. It holds the IOMETE services, Jupyter, the marketplace job versions that the chart release points to and the Spark images. These include `spark` and `spark-py` `4.1.3-v3`, which an operator install never runs because the operator removes that Spark version. The steps below copy them anyway, because they mirror the list as published. For operator 1.1.0, add this image, which the list leaves out:

| Image | Why you need it |
| -- | -- |
| `iomete.azurecr.io/iomete/iomete-operator:v1.1.0` | The operator itself, on Kubernetes only. `install.yaml` references it by digest, so take the `sha256:` digest from the `image` line of the release's `install.yaml`. On OpenShift, `oc-mirror` copies it with the catalog |

Mirror the images of a release before you install or upgrade to it. Pods whose image is missing from the mirror stay in `ImagePullBackOff`.

### Finding the Versions for Another Release

The chart version and the Spark versions an operator release uses are inside its image. On the host that reaches the IOMETE registries, print them with Podman or Docker:

```shell
podman run --rm --entrypoint grep iomete.azurecr.io/iomete/iomete-operator:v<operator-version> \
  -h -E '^version:|SparkVersion' /opt/helm/helm-charts/dataplane/Chart.yaml /opt/helm/watches.yaml
```

For operator 1.1.0, the output is:

```text
version: 4.1.0
    docker.additionalSparkVersions: "{3.5.9-v1}"
```

When the output has no `docker.defaultSparkVersion` line, the release runs the chart's default, `docker.defaultSparkVersion` in `/opt/helm/helm-charts/dataplane/values.yaml` in the same image. Mirror `spark` and `spark-py` for each Spark version that the chart's `images.list` doesn't already contain. The Spark Connect REST client version is `services.sparkConnect.restClient.imageVersion` in `/opt/helm/helm-charts/dataplane/values.yaml` in the same image.

## Mirroring the Images

`skopeo copy` copies an image from registry to registry with its digest unchanged, so each image in your mirror is byte for byte the one IOMETE released. The steps below run on the host that reaches the IOMETE registries and need `bash`.

1. **Get the image lists.** Clone the [iomete-deployment](https://github.com/iomete/iomete-deployment) repository, which holds the chart's `images.list` and a `Makefile` that copies it, and write the images the list leaves out to `extra-images.list`:

   ```shell
   git clone --depth 1 https://github.com/iomete/iomete-deployment.git
   cd iomete-deployment/on-prem/helm/docker-images

   cat > extra-images.list <<'EOF'
   iomete.azurecr.io/iomete/iomete-operator:v1.1.0@sha256:<operator-digest>
   EOF
   ```

   Replace `<operator-digest>` with the digest from the release's `install.yaml`. On OpenShift, leave `extra-images.list` empty, because `oc-mirror` copies the operator image.

2. **Log in to the IOMETE registry and to your registry.** Paste the pull token from your IOMETE license when `skopeo` asks for the password of `iometerelease.azurecr.io`:

   ```shell
   skopeo login iometerelease.azurecr.io --username customer-licensed
   skopeo login registry.example.com
   ```

   Some registries, such as Amazon ECR, don't create a repository on the first push, so create one for each image name under your prefix first. For ECR, log in with a token instead of a password, then create the repositories:

   ```shell
   aws ecr get-login-password --region <region> \
     | skopeo login --username AWS --password-stdin <account>.dkr.ecr.<region>.amazonaws.com

   sed -E 's/@.*//; s/:[^:/]*$//; s|.*/||' 4.1.0/images.list extra-images.list | sort -u | while read -r name; do
     aws ecr create-repository --region <region> --repository-name "iomete/$name" > /dev/null || true
   done
   ```

   Replace `<region>` and `<account>` with your registry's AWS region and account ID, and `iomete` with the path of your mirror prefix. `|| true` lets the loop carry on past repositories that already exist, such as on a rerun for a new release.

3. **Copy the images.** The `Makefile` copies every image in `4.1.0/images.list` by its digest. Its [readme](https://github.com/iomete/iomete-deployment/blob/main/on-prem/helm/docker-images/readme.md) explains `DRY_RUN=1`, which prints the copy commands without running them, and `COPY_FLAGS`, for example for a registry with a self-signed certificate. `copy_image` copies the extra images the same way: it takes a line of a list and a target, copies the image by its digest when the line has one, and writes it under the same name and tag below the target:

   ```shell
   export MIRROR=registry.example.com/iomete

   make VERSION=4.1.0 TARGET_REPO="$MIRROR"

   copy_image() {
     local ref=${1%@*} src=${1%@*}
     if [[ $1 == *@* ]]; then src="${ref%:*}@${1#*@}"; fi
     skopeo copy --all --preserve-digests "docker://$src" "$2/${ref##*/}"
   }

   while read -r image; do copy_image "$image" "docker://$MIRROR"; done < extra-images.list
   ```

   `--all` copies every architecture of an image, and `--preserve-digests` makes `skopeo` fail instead of writing an image whose digest differs. For operator 1.1.0 the images add up to about 55 GB, most of it Spark, so run the copy from a host with a fast link to your registry.

4. **Check the result.** The digest of a mirrored image matches the one in the list, for example `iom-core`:

   ```shell
   skopeo inspect --override-os linux --format '{{.Digest}}' docker://$MIRROR/iom-core:4.1.0
   ```

   The output is `sha256:69f49f89a9f2bb7ba8511bebc5046d070ae64134cd80ea4048396bb1f054448f`, the digest of `iom-core` in `4.1.0/images.list`.

5. **Log out of the IOMETE registry.** `skopeo` keeps the token in its auth file, in plain text, until you log out:

   ```shell
   skopeo logout iometerelease.azurecr.io
   ```

### Mirroring Through a Transfer Disk

If no host reaches both the IOMETE registries and your registry, copy the images to a disk first and from there to the registry. The `Makefile` copies only from registry to registry, so use `copy_image` for every image. On the connected host, logged in to `iometerelease.azurecr.io` and with `copy_image` defined as above, combine the two lists and write one OCI layout directory per image to the disk:

```shell
cat 4.1.0/images.list extra-images.list > iomete-images.list

while read -r image; do copy_image "$image" oci:/mnt/transfer; done < iomete-images.list
skopeo logout iometerelease.azurecr.io
```

Move the disk and `iomete-images.list` to a host inside your network, log in to your registry there, and copy each image into it:

```shell
export MIRROR=registry.example.com/iomete

while read -r image; do
  ref=${image%@*}
  skopeo copy --all --preserve-digests "oci:/mnt/transfer/${ref##*/}" "docker://$MIRROR/${ref##*/}"
done < iomete-images.list
```

## Pointing IOMETE at the Mirror

The chart builds every data plane image reference as `<docker.repo>/<name>:<tag>`, which is why the mirror keeps each image's name and tag under one prefix. Set `spec.docker.repo` in the `IometeDataPlaneEnterprise` resource to that prefix, and list the Secret that holds your registry credentials under `spec.docker.imagePullSecrets`:

```yaml
spec:
  docker:
    repo: registry.example.com/iomete
    imagePullSecrets:
      - name: iomete-pull-secret
```

If the data plane already runs, changing `spec.docker.repo` restarts every IOMETE pod, so plan a maintenance window. Lakehouses that are running keep their current image until you restart them.

The chart adds these Secrets to the service accounts that the IOMETE services and Spark pods run under, but it doesn't copy Secrets between namespaces. Create the Secret in the namespace of the resource and in every namespace listed under `spec.namespaces`:

```shell
kubectl create secret docker-registry iomete-pull-secret --namespace iomete-system \
  --docker-server=registry.example.com --docker-username='<username>' --docker-password='<password>'
```

Here the Secret holds the credentials of your registry, not the IOMETE pull token: the nodes never pull from `iometerelease.azurecr.io`. Installs from operator 1.0.x keep their existing Secret name, because the 1.0.x docs used `iomete-registry`: keep that name in `spec.docker.imagePullSecrets` and in your `kustomization.yaml`. If your registry allows anonymous pulls, leave out `imagePullSecrets` and the Secret. On Amazon EKS with ECR in the same account, the nodes pull with their IAM role when it can read the repositories, so you can leave them out as well. An ECR token in a pull Secret expires after 12 hours, so don't rely on one. On OpenShift, the cluster-wide pull secret you set in the next section already covers these pulls. For the rest of the resource, see [Configuration](./configuration.md).

## OpenShift

On OpenShift, `oc-mirror` copies the operator catalog, the operator bundle and the operator image, and generates the resources that point the cluster at them. Mirror the data plane images with `skopeo` as shown above.

1. **Describe what to mirror.** Create an image set configuration for the `iomete-operator` package. Set the catalog tag to your cluster's OpenShift version, and pin the operator version whose data plane images you mirrored, so the cluster can't install a release whose images are missing:

   ```yaml title="imageset-config.yaml"
   kind: ImageSetConfiguration
   apiVersion: mirror.openshift.io/v2alpha1
   mirror:
     operators:
       - catalog: registry.redhat.io/redhat/certified-operator-index:v4.22
         packages:
           - name: iomete-operator
             channels:
               - name: stable
                 minVersion: 1.1.0
                 maxVersion: 1.1.0
   ```

2. **Mirror the operator.** Make your Red Hat pull secret and your registry credentials available to `oc-mirror`, as described in [Red Hat's oc-mirror plugin v2 guide](https://docs.redhat.com/en/documentation/openshift_container_platform/4.18/html/disconnected_environments/about-installing-oc-mirror-v2). Then, from a host that reaches both `registry.redhat.io` and your registry, run:

   ```shell
   oc mirror -c imageset-config.yaml --workspace file://oc-mirror-workspace docker://registry.example.com --v2
   ```

   If no host reaches both, mirror to disk with `oc mirror -c imageset-config.yaml file://oc-mirror-workspace --v2`, move the directory inside, and run `oc mirror -c imageset-config.yaml --from file://oc-mirror-workspace docker://registry.example.com --v2` there.

3. **Add your registry credentials to the cluster-wide pull secret.** Every node uses this secret for every image pull, including the operator catalog and the operator image. Skip this step if your registry allows anonymous pulls:

   ```shell
   oc get secret/pull-secret --namespace openshift-config \
     --template='{{index .data ".dockerconfigjson" | base64decode}}' > pull-secret.json
   oc registry login --registry=registry.example.com \
     --auth-basic='<username>:<password>' --to=pull-secret.json
   oc set data secret/pull-secret --namespace openshift-config \
     --from-file=.dockerconfigjson=pull-secret.json
   ```

   The update rolls out to every node, which can take a few minutes.

4. **Point the cluster at the mirror.** Turn off the default catalog sources, which can't reach the internet. This turns off Red Hat's catalogs for every other operator too, so mirror the catalogs of any other operators you install the same way. Then apply what `oc-mirror` generated: an `ImageDigestMirrorSet` (IDMS) that redirects pulls from `iomete.azurecr.io` and `registry.connect.redhat.com` to your registry, a `CatalogSource` for the mirrored catalog and a `ClusterCatalog`, which only the newer OLM v1 uses:

   ```shell
   oc patch OperatorHub cluster --type json \
     --patch '[{"op": "add", "path": "/spec/disableAllDefaultSources", "value": true}]'
   oc apply -f oc-mirror-workspace/working-dir/cluster-resources/
   ```

   Note the name of the new catalog source, such as `cs-certified-operator-index-v4-22` for the `v4.22` catalog in your image set configuration:

   ```shell
   oc get catalogsource --namespace openshift-marketplace
   ```

5. **Install the operator** as in [Deploying IOMETE on Red Hat OpenShift](../openshift.md), but from the mirrored catalog. Set `source` in the Subscription to the catalog source name from the previous step:

   ```yaml
   apiVersion: operators.coreos.com/v1alpha1
   kind: Subscription
   metadata:
     name: iomete-operator
     namespace: openshift-operators
   spec:
     channel: stable
     name: iomete-operator
     source: <catalog-source-name>
     sourceNamespace: openshift-marketplace
     installPlanApproval: Manual
   ```

   Approve its InstallPlan as in [Deploying IOMETE on Red Hat OpenShift](../openshift.md). The install is done when `oc get csv --namespace openshift-operators` reports `Succeeded` for `iomete-operator.v1.1.0`.

6. **Create the data plane** with `spec.docker.repo` set as shown in [Pointing IOMETE at the Mirror](#pointing-iomete-at-the-mirror).

:::warning The IDMS Doesn't Cover the Data Plane
An IDMS redirects only pulls by digest. The operator image is referenced by digest, so the IDMS reaches it, but the chart references the data plane images by tag. Without `spec.docker.repo`, those pulls still go to `iometerelease.azurecr.io` and fail.
:::

## Kubernetes

On Kubernetes, you install the operator from the release's `install.yaml` as usual, with its image replaced by your mirrored copy. Kustomize does that without editing the file.

1. **Download `install.yaml`** on the connected host and move it to a host inside your network that has `kubectl` access to the cluster:

   ```shell
   curl -fsSL -o install.yaml \
     https://raw.githubusercontent.com/iomete/iomete-artifacts/main/iomete-operator/1.1.0/install.yaml
   ```

2. **Create the operator namespace and the pull Secret.** The operator runs in `iomete-operator-system`. Skip the Secret if your registry allows anonymous pulls:

   ```shell
   kubectl create namespace iomete-operator-system --save-config
   kubectl create secret docker-registry iomete-pull-secret --namespace iomete-operator-system \
     --docker-server=registry.example.com --docker-username='<username>' --docker-password='<password>'
   ```

3. **Override the operator image.** Create a `kustomization.yaml` next to `install.yaml`. It keeps the image digest from `install.yaml`, changes only the registry, and gives the operator's service account the pull Secret. Leave out the `patches` block if you skipped the Secret:

   ```yaml title="kustomization.yaml"
   apiVersion: kustomize.config.k8s.io/v1beta1
   kind: Kustomization
   resources:
     - install.yaml
   images:
     - name: iomete.azurecr.io/iomete/iomete-operator
       newName: registry.example.com/iomete/iomete-operator
   patches:
     - target:
         kind: ServiceAccount
         name: iomete-operator-controller-manager
       patch: |-
         - op: add
           path: /imagePullSecrets
           value:
             - name: iomete-pull-secret
   ```

4. **Install the operator** and wait for it to start:

   ```shell
   kubectl apply -k .
   kubectl rollout status deployment/iomete-operator-controller-manager --namespace iomete-operator-system
   ```

   Check that the operator runs from your registry:

   ```shell
   kubectl get deployment iomete-operator-controller-manager --namespace iomete-operator-system \
     --output=jsonpath='{.spec.template.spec.containers[0].image}'
   ```

   The output is `registry.example.com/iomete/iomete-operator@sha256:<operator-digest>`, with the digest from `install.yaml`.

5. **Create the data plane** as in [Install](./install.md), with `spec.docker.repo` and `spec.docker.imagePullSecrets` set as shown in [Pointing IOMETE at the Mirror](#pointing-iomete-at-the-mirror).

## Upgrading an Air-Gapped Installation

An upgrade in an air-gapped cluster follows [Upgrading the Operator](./operations.md#upgrading-the-operator) in Operations, with three differences: the images of the target release must be in your mirror first, the operator comes from your mirror, and the Spark Operator CRDs come from the connected host.

1. **Mirror the target release's images.** Find its chart and Spark versions in [Versions in Each Operator Release](./index.md#versions-in-each-operator-release), or print them as described in [Finding the Versions for Another Release](#finding-the-versions-for-another-release). Run `git pull` in your clone of iomete-deployment, then copy the images as in [Mirroring the Images](#mirroring-the-images), with `VERSION` set to that chart version and that release's extra images in `extra-images.list`. From chart 4.1.0, the list pulls from `iometerelease.azurecr.io`, so log in to it with your pull token first, even if you mirrored earlier releases without one.
2. **Apply changed CRDs from the connected host.** If the release notes say the Spark Operator CRDs changed, run the `helm pull` command from [Upgrading the Spark Operator CRDs](./operations.md#upgrading-the-spark-operator-crds) on the connected host, move the `chart-<chart-version>` directory inside your network, and run the `kubectl apply` command there.
3. **Update the operator** as described below for your platform, then [verify each data plane](./install.md#verifying-the-installation).

The data plane needs no change: `spec.docker.repo` already points at your mirror.

When you upgrade from 1.0.x, some Spark images keep their tags but change their digests. `4.1.0/images.list` takes `spark` and `spark-py` `4.2.1-v1` and `3.5.9-v1` from `iometerelease.azurecr.io`, and a 1.0.x mirror holds the different images that `iomete.azurecr.io` has under the same tags, so the copy re-points those tags in your mirror. The chart's `docker.pullPolicy` is `IfNotPresent`, so nodes that already pulled the old image keep running it without an error: set `spec.docker.pullPolicy: Always` until the old images have aged out of the nodes' caches. If your registry has immutable tags, such as Amazon ECR with tag immutability or Harbor, it rejects the copy and `make` stops. Mirror the release under a new prefix instead, such as `registry.example.com/iomete-4.1.0`, and set `spec.docker.repo` to that prefix after the operator upgrade.

### On Kubernetes

Download the `install.yaml` of the target release on the connected host, as in [Kubernetes](#kubernetes) step 1, and replace the `install.yaml` next to your `kustomization.yaml` with it. Make the same resource changes again if you raised the operator's limits. Then apply both with Kustomize:

```shell
kubectl apply -k .
kubectl rollout status deployment/iomete-operator-controller-manager --namespace iomete-operator-system
```

Don't apply the published `install.yaml` directly. It points the operator at `iomete.azurecr.io`, so the new operator pod can't pull its image, and it removes the pull Secret from the operator's service account.

### On OpenShift

1. **Add the target release to the image set configuration.** Set `maxVersion` to the target version and keep `minVersion` at the version you run, so the mirrored catalog holds both and OLM finds the path between them.
2. **Mirror the operator again** with the `oc mirror` command from [OpenShift](#openshift) step 2.
3. **Apply the generated resources again, then reload the catalog.** The catalog source keeps its name and its image tag, so OLM doesn't pull the updated catalog by itself. Delete the catalog pod, and OLM starts a new one from the updated image:

   ```shell
   oc apply -f oc-mirror-workspace/working-dir/cluster-resources/
   oc delete pod --namespace openshift-marketplace -l olm.catalogSource=<catalog-source-name>
   ```

   Within a minute, `oc get installplan --namespace openshift-operators` lists an InstallPlan for `iomete-operator.v<target-version>`.

4. **Approve the update** as described in [Upgrading on OpenShift](./operations.md#upgrading-on-openshift). The Subscription needs no change, because the catalog source keeps its name.

## Images You Choose

The lists above cover what an operator release runs out of the box. Images you add yourself are yours to mirror, under the same prefix with the same name and tag, for example with `copy_image`:

- **Other marketplace job versions.** The list holds the versions the chart release points to. Mirror any other version you run.
- **Your own images**, such as custom Spark job images. Push them to your registry and reference them by their full name there.
