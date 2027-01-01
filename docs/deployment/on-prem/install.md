---
title: On-Premises Deployment Guide
sidebar_label: Install
description:  Detailed instructions for deploying IOMETE on-premises within a Kubernetes environment.
last_update:
  date: 12/29/2026
  author: Shashank Chaudhary
---

import Img from '@site/src/components/Img';
import Question from "@site/src/components/Question";

import Card from "@site/src/components/Card";
import GridBox from "@site/src/components/GridBox";
import { Files, Database, Sparkle, Circuitry } from "@phosphor-icons/react";
import YoutubeCard from "@site/src/components/YoutubeCard";

This guide provides detailed instructions for deploying IOMETE on-premises within a Kubernetes environment, ensuring you have a seamless setup process.

## Choosing Your Installation Path

This guide installs IOMETE with Helm. Pick the path that fits your setup, and combine rows when more than one applies:

| If you... | Use |
| -- | -- |
| Run a Kubernetes cluster, such as EKS, AKS, GKE, RKE2 or k3s | This guide |
| Run Red Hat OpenShift | [Deploying IOMETE on OpenShift](../openshift.md), which lists the supported versions and installs IOMETE with the operator or with Helm |
| Want an operator to install and upgrade IOMETE from a single custom resource | [IOMETE Operator](../operator/index.md), which covers Kubernetes and OpenShift |
| Run Nutanix Kubernetes Platform (NKP) | This guide together with [Deploying IOMETE on NKP](../nutanix-nkp.md), which covers Nutanix Objects, Nutanix Volumes, CloudNativePG and Traefik in place of Istio |
| Deploy with Argo CD | This guide up to and including **Prepare Your Values File**, then [Installing IOMETE with Argo CD](../argocd.md) |
| Are on Azure and want everything set up in one go | The [Terraform configuration](https://github.com/iomete/iomete-deployment/tree/main/terraform), which sets up the Kubernetes cluster, PostgreSQL, Apache Ozone, the data plane and monitoring |

## Essential Requirements Before You Start

Have the following ready before you start:

- **Kubernetes cluster** with room for two kinds of workloads:
  - **IOMETE services:** at least 12 CPU cores and 24GB of RAM. This includes headroom for Kubernetes system pods and Istio.
  - **Spark workloads:** at least one node with 4 CPU cores and 32GB of RAM for Spark drivers and executors.
- **Object storage:** Apache Ozone, Dell ECS, IBM Cloud Object Storage, MinIO or any other S3-compatible storage, AWS S3, Azure Blob Storage, or Google Cloud Storage. If you don't have one, see [Apache Ozone deployment](../ozone-deployment.md) or [MinIO deployment](../minio-deployment.md).
- **PostgreSQL database** for IOMETE metadata. If you don't have one, see [PostgreSQL deployment](../postgresql-deployment.md).
- **Istio**, to give users access to the IOMETE UI. See [Configure ISTIO Ingress Gateway](../configure-ingress.md). Any load balancer in front of it must allow requests of at least the larger of `services.gateway.logDownloadTimeout` and `services.gateway.crossPlaneTimeout`, 300 seconds by default, see [Setting Load Balancer Timeouts](../configure-ingress.md#setting-load-balancer-timeouts).
- **NetworkPolicy enforcement**, if you plan to run Doris computes. See [NetworkPolicy enforcement](../network-policies.md#networkpolicy-enforcement-is-a-prerequisite-for-doris-computes).
- **Tools:**
  - `kubectl` and `helm`, set up for the target cluster.
  - `yq` v4, only if an administrator creates the cluster-level resources (option 2 below).
  - `aws` CLI (optional), to create a bucket when you use Apache Ozone or MinIO.

## Deployment Steps

Make sure `kubectl` points at the right Kubernetes cluster before you continue.

### Create namespace for IOMETE 

A dedicated namespace for IOMETE is recommended for better organization. Create it using the following command:

```shell title="Create and label the namespace"
kubectl create namespace iomete-system

# Label the namespace for IOMETE
kubectl label namespace iomete-system iomete.com/managed=true
```

:::tip
Technically, you can deploy IOMETE in any namespace. If you choose to deploy in a different namespace, ensure you use the correct namespace in the following steps.

To run Spark workloads in more namespaces, see [Install Data-Plane (Namespace)](../connect-namespace.md).
:::


### Object Storage

If you need an object storage system, you can deploy Apache Ozone, an open-source S3-compatible object store. Follow the instructions in [Apache Ozone deployment](../ozone-deployment.md). You can also use [MinIO](../minio-deployment.md).

### Deploying Metadata Database (PostgreSQL)

For metadata storage, you need a PostgreSQL database. Please follow the instructions [here](../postgresql-deployment.md).

### Log In to the IOMETE Registry

From 4.1.0, IOMETE charts and images come from the private registry `iometerelease.azurecr.io`. You need a registry username and pull token. [Request them from IOMETE](https://iomete.com/contact-us) if you don't have them.

1. Log in with Helm. Paste the pull token when asked:

   ```shell title="Log in to the IOMETE registry"
   helm registry login iometerelease.azurecr.io -u <registry username>
   ```

2. Create the image pull secret in `iomete-system`. Repeat it for every namespace you list under `namespaces` in your values file, since Kubernetes reads pull secrets only from the pod's own namespace:

   ```shell title="Create the image pull secret"
   read -rs IOMETE_REGISTRY_TOKEN
   kubectl create secret docker-registry iomete-pull-secret -n iomete-system \
     --docker-server=iometerelease.azurecr.io \
     --docker-username=<registry username> \
     --docker-password="$IOMETE_REGISTRY_TOKEN"
   ```

   Paste the token and press Enter. `read -rs` keeps it out of your shell history.

Set the chart version you are installing. Every `helm` command below uses it, so all of them work from the same chart:

```shell title="Set the chart version"
export IOMETE_VERSION="<chart-version>"   # for example 4.1.0
```

:::info Installing a version before 4.1.0?
Earlier versions come from ChartMuseum and need no login or pull secret. Add the repository, and use `iomete/iomete-data-plane-enterprise` wherever this guide uses `oci://iometerelease.azurecr.io/charts/iomete-data-plane-enterprise`:

```shell
helm repo add iomete https://chartmuseum.iomete.com
helm repo update
```
:::

IOMETE signs its charts and images. To check them before you install, see [Verifying Signatures](./verify-signatures.md).

### Prepare Your Values File

[![Artifact Hub](https://img.shields.io/endpoint?url=https://artifacthub.io/badge/repository/iomete)](https://artifacthub.io/packages/search?repo=iomete)

Required file: [example-data-plane-values.yaml](https://github.com/iomete/iomete-deployment/blob/main/on-prem/example-data-plane-values.yaml)

```shell title="Download the example values file"
wget https://raw.githubusercontent.com/iomete/iomete-deployment/main/on-prem/example-data-plane-values.yaml
```

This is a sample file. Edit it for your setup before you continue. For every available setting, see the [IOMETE Data Plane Enterprise](https://artifacthub.io/packages/helm/iomete/iomete-data-plane-enterprise) page on Artifact Hub.

For 4.1.0 and later, add the pull secret from the previous step:

```yaml title="example-data-plane-values.yaml"
docker:
  imagePullSecrets:
    - name: iomete-pull-secret
```

IOMETE services and Spark pods then pull their images with it.

### Create Cluster-Level Resources

IOMETE needs three sets of Kubernetes resources before its pods can start:

- The `lakehouse-service-account` service account, with its Role and RoleBinding.
- The [restricted Spark identities](#restricted-spark-identities), with their Roles, RoleBindings and admission policy.
- The `iomete-workload-service-account` service account, for [private domains](#private-domains).
- The Spark Operator CRDs.
- The Spark Operator webhook and its certificate.

The Helm chart can create all of them for you. Use option 1 if your Helm user has permission to create them. If it doesn't, use option 2 and have a Kubernetes administrator create them.

:::info Installing 3.19.0 or earlier?
The chart creates these resources from version 3.19.1 onward. On 3.19.0 or earlier, option 1 isn't available. Create the same resources by hand, as described in [Installing 3.19.0 or Earlier](#installing-3190-or-earlier).
:::

#### Option 1: Let Helm Create Them (Recommended)

Add these lines to `example-data-plane-values.yaml`:

```yaml title="example-data-plane-values.yaml"
serviceAccount:
  create: true
crds:
  create: true
webhook:
  create: true
```

Installing with Argo CD? Set `crds.create` and `webhook.create` to `false` instead. See [Installing IOMETE with Argo CD](../argocd.md#installing).

With these set, Helm creates the resources during installation. It keeps the service account and the webhook up to date on every upgrade. It creates the CRDs only on the first installation and never updates them, so apply CRD changes yourself as described in [Upgrading the CRDs](#upgrading-the-crds).

If another Helm release or an administrator already manages the Spark Operator CRDs, leave `crds.create` set to `false`. Helm 4 fails the installation when an existing CRD differs from the one in the chart.

Your Helm user needs permission to create CRDs, a `MutatingWebhookConfiguration`, a `ValidatingAdmissionPolicy`, a `ValidatingAdmissionPolicyBinding`, service accounts, Roles, RoleBindings and Secrets. If the installation fails with a `forbidden` error, set the failing switch back to `false` and use option 2 for that resource. For the admission policy, the switch is `serviceAccount.sparkPodPolicy`: have an administrator [apply the policy](#applying-the-admission-policy-yourself) before you install again, because Helm still creates the Spark identities without it.

:::note Upgrading an existing installation
If you created these resources by hand in an earlier installation, the chart leaves them as they are. You don't need to change anything.

Turning on `crds.create` for an existing installation creates nothing, because Helm installs CRDs only on a release's first installation.
:::

#### Option 2: Have an Administrator Create Them

A Kubernetes administrator generates the resources from the chart and applies them. The commands need [`yq`](https://github.com/mikefarah/yq) v4 and must run with the same values file you install with.

1. Create the service accounts, their Roles and RoleBindings, and the Spark admission policy. `--kube-version` must match your cluster, because the chart leaves out the Spark identities below Kubernetes 1.32:

   ```shell
   helm template data-plane oci://iometerelease.azurecr.io/charts/iomete-data-plane-enterprise \
     --namespace iomete-system \
     --version "$IOMETE_VERSION" \
     --values example-data-plane-values.yaml \
     --set serviceAccount.create=true \
     --set serviceAccount.sparkPodPolicy=true \
     --kube-version "$(kubectl version -o yaml | yq .serverVersion.gitVersion)" \
     | yq 'select(.metadata.name == "lakehouse-service-account" or .metadata.name == "iomete-lakehouse-role*"
                 or .metadata.name == "spark-*-service-account" or .metadata.name == "iomete-spark-*"
                 or .metadata.name == "iomete-workload-service-account" or .metadata.name == "doris-service-account")
           | del(.metadata.annotations."helm.sh/hook", .metadata.annotations."helm.sh/hook-weight")' \
     > lakehouse-service-account.yaml

   kubectl apply -f lakehouse-service-account.yaml
   ```

2. Create the Spark Operator CRDs. The chart ships them as plain files, so download the chart and apply them from it. The CRD files are large, so they must be applied with `--server-side`:

   ```shell
   helm pull oci://iometerelease.azurecr.io/charts/iomete-data-plane-enterprise \
     --version "$IOMETE_VERSION" \
     --untar --untardir "chart-$IOMETE_VERSION"

   kubectl apply --server-side -f "chart-$IOMETE_VERSION"/iomete-data-plane-enterprise/charts/operator-crds/crds/
   ```

3. Create the webhook and its certificate:

   ```shell
   helm template data-plane oci://iometerelease.azurecr.io/charts/iomete-data-plane-enterprise \
     --namespace iomete-system \
     --version "$IOMETE_VERSION" \
     --values example-data-plane-values.yaml \
     --set webhook.create=true \
     | yq 'select(.kind == "MutatingWebhookConfiguration" or (.kind == "Secret" and .metadata.name == "spark-operator-webhook-certs"))' \
     > spark-operator-webhook.yaml

   kubectl apply -f spark-operator-webhook.yaml
   ```

4. Keep all three switches and the admission policy off in `example-data-plane-values.yaml`, so Helm doesn't try to create them:

   ```yaml title="example-data-plane-values.yaml"
   serviceAccount:
     create: false
     sparkPodPolicy: false
   crds:
     create: false
   webhook:
     create: false
   ```

Helm doesn't update resources an administrator created. Repeat step 1 after you [add a namespace](../connect-namespace.md) or change `namespaces`, `docker.imagePullSecrets`, `serviceAccount.annotations`, `serviceAccount.restrictSparkJobs` or `serviceAccount.sparkPodPolicy`, and apply CRD changes as described in [Upgrading the CRDs](#upgrading-the-crds) when you upgrade to a new chart version. Repeat it too after you set `features.doris.enabled: true` in the values file: the Role then gains permission to manage `networkpolicies`. Without it, IOMETE refuses Doris computes with "the agent is not permitted to manage NetworkPolicies". After you apply the Role, restart the lakehouse agent so it [checks NetworkPolicy enforcement](../network-policies.md#how-iomete-checks-enforcement) again at once.

:::tip Mixing both options
You can combine the two options. For example, let Helm create the service account and have an administrator create the CRDs and the webhook. Set each switch to `true` only for what Helm creates.
:::

#### Restricted Spark Identities

From IOMETE 4.0.4 on Kubernetes 1.32 or later, Spark jobs and computes run as two restricted identities instead of `lakehouse-service-account`. Earlier chart versions ignore the settings below.

- `spark-driver-service-account` can only manage its own executor pods. An admission policy enforces this.
- `spark-executor-service-account` has no Kubernetes access.

A namespace switches to them once both accounts exist there. New runs pick them up within about a minute, scheduled jobs within about 10 minutes, and running computes when they restart. Until then, Spark keeps running as `lakehouse-service-account`. Private domains are the exception: from 4.2.0, IOMETE refuses to start their Spark computes and jobs until both accounts exist.

| Setting | Default | What it does |
| -- | -- | -- |
| `serviceAccount.restrictSparkJobs` | `auto` | `auto` creates the identities unless `serviceAccount.annotations` is set. `true` always creates them, `false` never does. |
| `serviceAccount.sparkPodPolicy` | `true` | Creates the admission policy. Set it to `false` only when an administrator applies the policy. |
| `serviceAccount.sparkEventsReader` | `true` | Lets Spark jobs read events in every IOMETE namespace. Only the Kubernetes event collector job needs it, so set it to `false` if you don't run that job. |

With workload identity (EKS, GKE or Azure), have the cloud role trust both accounts in every IOMETE namespace, then set `serviceAccount.restrictSparkJobs: true`. Otherwise Spark jobs fail with a 403 on storage.

##### Private Domains

A private domain is a domain managed entirely by its own owners. Its members, groups, catalogs, data security rules and data stay inside it. Its notebooks and event streams can't reach cloud credentials or the Kubernetes API.

- From 4.2.0, notebooks and event streams in a private domain run as `iomete-workload-service-account`. It has no Kubernetes API token, no Role and no cloud identity, and the cloud role must never trust it. The chart creates it in every IOMETE namespace. If an administrator creates the service accounts, they must create this one too: without it, IOMETE refuses to start notebooks and event streams in a private domain.
- Spark computes and jobs run as the [restricted Spark identities](#restricted-spark-identities), with the cloud identity from `serviceAccount.annotations`. From 4.2.0, they never fall back to `lakehouse-service-account`.

From 4.2.0, private domains also need [certain settings and Spark versions](#private-domain-requirements). If you already have private domains, read [Upgrading Private Domains to 4.2.0](#upgrading-private-domains-to-420) before you upgrade.

On OpenShift, if you granted an SCC to `lakehouse-service-account` so that notebook or event stream images can run, grant the same SCC to `iomete-workload-service-account` in each private domain namespace.

From 4.2.0, these rules also apply to a private domain's catalogs and query results:

- **Shared catalogs are read only.** Computes, jobs and event streams in a private domain can read an IOMETE-managed global catalog granted to the domain, but can't create, change, rename or drop tables, views or namespaces in it. `spark_catalog` stays writable.
- **Tables stay in their catalog's folder.** These workloads can't put a table, view or namespace outside its catalog's folder, or write to or alter a table or view already stored outside it. This also applies in the domain's own IOMETE-managed catalogs and in `spark_catalog`.
- **The default catalog can't go back to `spark_catalog`.** As before, table names without a catalog use `spark_catalog` until the domain's owners make one of the domain's own catalogs the default (a JDBC catalog can't be). Now they can't switch back to `spark_catalog` afterwards. To delete the default catalog, make another of the domain's catalogs the default first.
- **Catalog folders can't overlap.** An IOMETE-managed catalog that a private domain owns or is granted needs a storage folder that overlaps no other catalog's, in a bucket other than the platform's own (`storage.bucketName`). Write the folder as a full location, such as `s3://bucket/folder/`. Creating a catalog, changing its folder or granting it is refused if it would break these rules. Existing catalogs and grants stay as they are. Catalogs that no private domain owns or is granted can still share a folder.
- **Query results have their own folder.** Computes write them to `iomete-assets/domain-results/<domain>/`. Results of the V1 SQL API stay in the shared `iomete-assets/sql-results/`. If you have a storage cleanup rule for query results, [extend it to `domain-results/`](../architecture-deployment.md#object-storage).

##### Private Domain Requirements

From 4.2.0, Helm refuses to install or upgrade with `features.privateDomains.enabled: true` unless all of these are in place. The error names the setting to change.

- **Internal calls are checked.** Set `internalAuth.mode: enforce`. The default is `off`.
- **The control plane network policy is on.** Set `networkPolicies.controlPlane.enabled: true`. The default is `false`. First check that your ingress controller's namespace is listed, or the console and API become unreachable. If your own pods call IOMETE from inside the cluster, allow them under `networkPolicies.controlPlane.extraIngress`. The policy protects nothing if your cluster doesn't [enforce NetworkPolicies](../network-policies.md#checking-that-your-cluster-enforces-networkpolicies), and Helm doesn't check that. See [Control Plane Policy](../network-policies.md#control-plane-policy).
- **Spark uses the restricted identities.** They need Kubernetes 1.32 or later. With `serviceAccount.create: true` and no `serviceAccount.annotations`, there is nothing else to set, unless you turned `serviceAccount.restrictSparkJobs` off. If you set annotations, or an administrator creates the service accounts, set `serviceAccount.restrictSparkJobs: true`. This moves Spark in every domain to the restricted identities, not only in private ones. If you use workload identity, have the cloud role trust both accounts in every IOMETE namespace first, or Spark fails with a 403 on storage. See [Restricted Spark Identities](#restricted-spark-identities).
- **Every Spark version is new enough.** `docker.defaultSparkVersion`, `docker.defaultSparkPyVersion` (if set) and every entry in `docker.additionalSparkVersions` must be `3.5.9-v2` or later in the 3.5 line, or `4.2.1-v2` or later in the 4.2 line. Spark 4.1 isn't supported. The 4.2.0 defaults already meet this, so change these settings only if your values file sets them. A change affects every domain, not only private ones:
  - A version you remove can no longer be selected.
  - Computes and jobs without their own image run the default version. If your default is a 3.5 version, set it to `3.5.9-v2` to stay on 3.5.

  With the [IOMETE operator](../operator/configuration.md), you can't change `docker.additionalSparkVersions`. Use an operator release whose Spark versions meet these minimums.
- **Data access audit is on.** Keep `features.dataAccessAudit.enabled` and `features.internalEventStream.enabled` set to `true`, and `services.eventStream.replicas` at 1 or more. These are the defaults.

```yaml title="example-data-plane-values.yaml"
features:
  privateDomains:
    enabled: true
internalAuth:
  mode: enforce
networkPolicies:
  controlPlane:
    enabled: true
```

IOMETE also checks a private domain's computes and jobs when they start, and when someone creates a compute or saves a scheduled job. It refuses:

- A Spark compute whose image tag is an older IOMETE Spark version than those above, such as `4.2.1-v1`, or any 4.1 version.
- A Spark compute or job in a namespace that lacks either restricted Spark account, or while data access audit is off.
- A Doris compute older than `4.1.5-v1`. If you use Doris, set `docker.defaultDorisVersion` to this version or later.

Custom image tags, such as `my-spark:1.4`, aren't checked on Spark computes, and job image tags are never checked. Build these images on Spark `3.5.9-v2` or later in the 3.5 line, or `4.2.1-v2` or later in the 4.2 line. An image built on an older version still starts, but Spark SQL can't query the domain's tables, and nobody can log in to the compute.

Setting `features.privateDomains.enabled` back to `false` stops new private domains and skips the Helm checks, but existing private domains keep the same requirements. Without `internalAuth.mode: enforce`, their computes and jobs can't read the domain's data.

##### Upgrading Private Domains to 4.2.0

Follow these steps if you have any private domain, even if `features.privateDomains.enabled` is now `false`. Helm doesn't check the settings then, but existing private domains still need them.

Before the upgrade:

1. On your current version, set `internalAuth.mode: warn` and apply it at a quiet time, because it restarts IOMETE's services. It blocks no calls. It only logs the ones that `enforce` would reject. Do this before you upgrade, because 4.2.0 accepts only `enforce` with private domains on.
2. Leave it on long enough for your scheduled jobs to run. If you collect logs, search the whole period for `internal-auth would reject`. If you don't, run this soon after you turn on `warn`, and again after your scheduled jobs have run:

   ```shell
   for pod in $(kubectl get pods -n iomete-system -l '!iomete.com/appType' -o name); do
     kubectl logs -n iomete-system "$pod" --all-containers --prefix | grep "internal-auth would reject"
   done
   ```

   Repeat it a few times. Each caller is logged only rarely, and `kubectl logs` misses lines from before a pod was replaced or its log file rotated. If calls are listed, find out what makes them before you go on.
3. Still on your current version, turn on the [control plane network policy](../network-policies.md#control-plane-policy). Check that the console, the API, your metrics and your own in-cluster clients still work. If you applied the `iomete-ingress-egress` policy before, re-apply its [current version](../network-policies.md#iomete-namespaces-communication-policy) afterwards, because older versions cancel this policy.
4. In your values file, change `internalAuth.mode` from `warn` to `enforce`, and add the other [required settings](#private-domain-requirements).
5. If an administrator creates your service accounts, have them [create the accounts again](#option-2-have-an-administrator-create-them) from the 4.2.0 chart. It adds `iomete-workload-service-account`, which private domain notebooks and event streams need. If the restricted Spark accounts don't exist yet, it adds them too, and Spark in every domain moves to them within minutes, before you upgrade. If you use workload identity, have the cloud role trust them first.
6. Agree on a time with each private domain's owners. From the upgrade until they finish the steps below, their running computes, streaming jobs and event streams can't read or write the domain's data.

If you install data planes separately:

- Do steps 1 and 2 on each of them too. Data planes older than 4.1.0 don't have `internalAuth.mode`, so skip the two steps there.
- Set `internalAuth.mode: enforce` on each of them and upgrade them to 4.2.0. Until a data plane is upgraded, private domains don't work on it: Spark can start, but its access checks are refused, and notebooks and event streams don't start.
- Make sure each of them has the restricted Spark identities. Helm doesn't check that there.

After the upgrade, check that every private domain namespace has its service accounts, on each cluster:

```shell
kubectl get serviceaccount -n <namespace> \
  spark-driver-service-account spark-executor-service-account iomete-workload-service-account
```

Then ask each private domain's owners to do the following, because admins can't open or restart a private domain's computes and jobs:

1. Move every compute and job that uses an older Spark image to a supported one, and rebuild custom images on a supported Spark version. Until then, a compute on an older IOMETE Spark version doesn't start. Jobs, and computes on a custom image, start but can't query the domain's tables. Update existing Doris computes too, because they keep their old version until someone changes it.
2. Restart the computes, streaming jobs, event streams and notebooks that were running during the upgrade. Until they restart, notebooks keep their old service account, and the others can't read or write the domain's data.

Scheduled jobs on a supported image need no restart. Their new runs pick up the change within about 10 minutes. A run that was in progress during the upgrade, or that starts before then, can fail, so run it again.

##### Applying the Admission Policy Yourself

When Helm can't create cluster-wide admission policies, set `serviceAccount.sparkPodPolicy: false` and have an administrator apply the policy before installing, so Spark drivers are never unrestricted. Run it with the same values file you install with:

```shell
helm template data-plane oci://iometerelease.azurecr.io/charts/iomete-data-plane-enterprise \
  --namespace iomete-system \
  --version "$IOMETE_VERSION" \
  --values example-data-plane-values.yaml \
  --set serviceAccount.sparkPodPolicy=true \
  --set serviceAccount.restrictSparkJobs=true \
  --kube-version "$(kubectl version -o yaml | yq .serverVersion.gitVersion)" \
  | yq 'select(.kind == "ValidatingAdmissionPolicy*")' \
  > spark-pod-policy.yaml

kubectl apply -f spark-pod-policy.yaml
```

Repeat it after you add a namespace or change `namespaces`.

#### Upgrading the CRDs

`helm upgrade` never updates or deletes the Spark Operator CRDs, whether Helm or an administrator created them. When the release notes for the version you are upgrading to say the CRDs changed, apply them before you run the upgrade:

```shell
helm pull oci://iometerelease.azurecr.io/charts/iomete-data-plane-enterprise \
  --version "$IOMETE_VERSION" \
  --untar --untardir "chart-$IOMETE_VERSION"

kubectl apply --server-side --force-conflicts -f "chart-$IOMETE_VERSION"/iomete-data-plane-enterprise/charts/operator-crds/crds/
```

`--force-conflicts` lets `kubectl` take over the fields Helm set when it created the CRDs. Without it, `kubectl` refuses the change.

#### Installing 3.19.0 or Earlier

<details>
<summary>Manual steps for chart versions 3.19.0 and earlier</summary>

These are the same three resources as in option 2, but the files come from the [iomete-deployment](https://github.com/iomete/iomete-deployment) repository instead of the chart. A Kubernetes administrator runs them, since they create cluster-level objects. There are no `create` switches to set on these versions.

1. Create the service account, Role and RoleBinding:

   ```shell
   wget https://raw.githubusercontent.com/iomete/iomete-deployment/main/service-account.yaml

   kubectl apply -n iomete-system -f service-account.yaml
   ```

2. Create the Spark Operator CRDs:

   ```shell
   wget https://raw.githubusercontent.com/iomete/iomete-deployment/main/iomete-crds.yaml

   kubectl apply --server-side -f iomete-crds.yaml
   ```

3. Create the webhook and its certificate. The `gencerts.sh` script generates the certificate and writes `spark-operator-webhook.yaml`:

   ```shell
   wget https://raw.githubusercontent.com/iomete/iomete-deployment/main/gencerts.sh
   chmod +x gencerts.sh

   ./gencerts.sh -n iomete-system -s spark-operator-webhook -r spark-operator-webhook-certs

   kubectl apply -n iomete-system -f spark-operator-webhook.yaml
   ```

When you later upgrade to 3.19.1 or newer, you don't need to redo anything. The chart finds these resources and leaves them as they are.

</details>

### Launching IOMETE Data Plane

```shell showLineNumbers title="Install the IOMETE data plane"
helm upgrade --install -n iomete-system data-plane \
  oci://iometerelease.azurecr.io/charts/iomete-data-plane-enterprise \
  --version "$IOMETE_VERSION" \
  -f example-data-plane-values.yaml
```

Run the same command later to upgrade. When you upgrade from a version before 4.1.0, first [log in to the IOMETE registry](#log-in-to-the-iomete-registry), create the pull secret and add it to your values file, or pods fail with `ImagePullBackOff`.

If Helm doesn't manage your service accounts, the values file alone doesn't reach them. Before you upgrade, add the pull secret to them in every namespace:

- If an administrator created them from the chart, have them repeat step 1 of [Option 2](#option-2-have-an-administrator-create-them).
- If you created them with `kubectl`, patch them as described in [Private Docker Registry Authentication](/user-guide/k8s/private-docker-registry#you-created-the-service-account-yourself), using `iomete-pull-secret` as the secret name.

### Configure ISTIO Ingress Gateway

Please follow the [Configure ISTIO Ingress Gateway](/deployment/configure-ingress) to configure the Ingress Gateway for
IOMETE Data Plane to be able to access the UI.

## Storage Keys in Query Results

This applies only if you use S3-compatible storage with access keys, such as MinIO or Dell ECS. Amazon S3 with an IAM role, Azure Blob Storage and Google Cloud Storage need no action.

From Spark `4.2.1-v3` and `3.5.9-v3`, query result tickets no longer contain the storage key. IOMETE reads results with the key from its own settings instead, and fetching results works as before. Tickets from older images contain the key, so clients that fetched results with Arrow Fetch received it. Prepare IOMETE before you move your computes to the new images, and replace the storage key afterwards.

- **Older settings names.** If your values file uses `storage.minioSettings` or `storage.dellEcsSettings` instead of `storage.s3CompatibleSettings`, keep that block and read or change the same settings there.
- **IOMETE Operator.** Don't run Helm yourself. Wait for an operator release that [includes IOMETE 4.2.0 or later and the new Spark images](../operator/index.md#versions-in-each-operator-release), and change chart values in the `spec` of the custom resource. The operator then runs the upgrade.

### Before You Move Computes to the New Images

1. Upgrade IOMETE to 4.2.0 or later on every data plane, remote ones included. On older versions, query results from computes on these images don't load, and their stored result files aren't cleaned up.
2. If you keep the storage key in your own Secret (`storage.s3CompatibleSettings.secretKeySecret`), create the same Secret, with the same name and key, in every namespace you list under `namespaces`, on each data plane, and in any namespace you add later. If the key is in your values file instead, skip this step and the next, because the chart copies it for you.

   Read the key first. Paste it and press Enter:

   ```shell
   read -rs STORAGE_SECRET_KEY
   ```

   Then create the Secret in each namespace. If it already exists there, skip that namespace:

   ```shell title="Create the storage key Secret"
   kubectl create secret generic <secret-name> -n <spark-namespace> \
     --from-literal=<secret-key-name>="$STORAGE_SECRET_KEY"
   ```

   When you're done, run `unset STORAGE_SECRET_KEY`.
3. Restart the compute proxy in each of those namespaces, because it reads the key only when it starts:

   ```shell
   kubectl rollout restart deployment/spark-proxy-server-<spark-namespace> -n <spark-namespace>
   ```

4. Make the new images the only ones people can select. Otherwise a compute created later can still run an older image. In the values file of your main IOMETE installation, set `docker.defaultSparkVersion` to the new image of the Spark line you already use, and list only new images under `docker.additionalSparkVersions`. If you set `docker.defaultSparkPyVersion`, change it too. For example:

   ```yaml title="example-data-plane-values.yaml"
   docker:
     defaultSparkVersion: 4.2.1-v3
     additionalSparkVersions:
       - 3.5.9-v3
   ```

   Then [run the Helm upgrade](#launching-iomete-data-plane). Jobs without their own image move to the new default too.
5. Move your computes to the new images: restart the ones that use the default version, and change the ones that name an older image.

If you moved computes without the Secret, query results in those namespaces fail to load. They aren't lost: do steps 2 and 3, then open them again, or run the query again in clients such as BI tools.

### Replacing the Storage Key

A client that received the old key can use it until you delete it. Follow these steps in order, in a maintenance window: step 4 restarts IOMETE's services, which can interrupt open connections and running queries, and step 6 restarts your workloads.

Apache Ozone without Kerberos accepts any key, so replacing the key doesn't protect anything there.

1. Make sure every compute runs `3.5.9-v3` or later in the 3.5 line, or `4.2.1-v3` or later in the 4.2 line. Rebuild custom images on one of these versions. Move computes off every other line, Spark 4.1 included, because those images still put the key in tickets. A compute you miss hands out the new key too, and so does a compute created later on an older default image, so check that you did step 4 of [Before You Move Computes to the New Images](#before-you-move-computes-to-the-new-images).
2. Create a new key in your storage system, with access to the same buckets as the old one, and with permission to call STS AssumeRole if the old one has it. Keep the old key active for now. If the old key is the root or admin account of your storage, create a separate user for IOMETE instead of a second root key.
3. Do this step and step 4 for every data plane that uses the old key. If you use `secretKeySecret`, update that Secret first, in the data plane's own namespace, such as `iomete-system`, and in every namespace you list under `namespaces`. If the key is in your values file, skip to step 4.

   Don't delete and recreate the Secret, because it can hold other credentials. Read the new key first. Paste it and press Enter:

   ```shell
   read -rs STORAGE_SECRET_KEY
   ```

   Then change only the storage key in each Secret:

   ```shell title="Update the storage key in your Secret"
   for namespace in iomete-system <spark-namespace>; do
     : "${STORAGE_SECRET_KEY:?Read the new key first}"
     kubectl patch secret <secret-name> -n "$namespace" --type merge \
       -p "{\"data\":{\"<secret-key-name>\":\"$(printf %s "$STORAGE_SECRET_KEY" | base64 | tr -d '\n')\"}}"
   done
   unset STORAGE_SECRET_KEY
   ```

   Go on to step 4 right away, because a pod that restarts before it can start with a mix of old and new settings.
4. Make all of these changes in the data plane's values file together. With Argo CD, make them in the Application's values in one edit, because automated sync applies every edit at once.
   - `storage.s3CompatibleSettings.accessKey`, if the new key has a different access key.
   - `storage.s3CompatibleSettings.secretKey`, unless you use `secretKeySecret`.
   - `accessKey` and `secretKey` under `services.jobOrchestrator.s3Logging`, if you set them.
   - `customRestartAnnotations`, with a value you haven't used before:

     ```yaml title="example-data-plane-values.yaml"
     customRestartAnnotations:
       storage-key-changed: "2027-01-15"
     ```

   Then run the Helm upgrade for that data plane. With Argo CD, sync the Application instead if it doesn't sync by itself. Use the release name, chart and chart version it already runs, so the new key doesn't also become a version upgrade. `helm list -n <namespace>` shows them. Pass every `-f` and `--set` option you normally install with, or those settings go back to the chart defaults. A separately installed data plane uses the `iomete-lakehouse-runtime` chart:

   ```shell
   helm upgrade <release-name> oci://iometerelease.azurecr.io/charts/<chart> \
     -n <namespace> \
     --version <current-chart-version> \
     -f <values-file>
   ```

   The upgrade writes the new key to the `hadoop-config` Secret, where Spark reads it, and the annotation restarts the services that use the key. Without the annotation, some of them keep the old key, such as the metastore and the Spark History Server. Under Argo CD, the annotation is also what makes the Application sync, because Argo CD doesn't notice a change inside your own Secret.
5. Wait until all pods are ready again. Check with `kubectl get pods -n <namespace>`, in the data plane's namespace and in each Spark namespace. Then replace the old key everywhere you entered it yourself, such as in Spark catalogs, Storage Configs and Spark settings. [Settings Entered Manually](../storage-migration.md#settings-entered-manually) lists the places to check. It is written for a new endpoint, so look for the old key instead of the old host name.
6. Restart everything that still runs with the old key. If you changed the key of a separately installed data plane, wait two minutes first, so the control plane picks up the new key.
   - Restart computes, Spark Connect clusters, streaming jobs and Jupyter containers, and refresh scheduled jobs on the `LEGACY` deployment flow. [Restarting Services and Workloads](../storage-migration.md#restarting-services-and-workloads) shows how. It lists the job refresh for endpoint changes only, but these jobs also store a copy of the key, so do it here too.
   - Terminate and start each [event stream](/user-guide/event-stream). It doesn't accept events while it is stopped.
   - Let running batch jobs finish.
7. Deactivate the old key in your storage system, but don't delete it yet. Check that query results load, that jobs and event streams read and write data, and that the Spark History Server and your tools outside IOMETE still work. If something fails, activate the old key again and find what still uses it. When everything works, delete the old key. If the old key was the root or admin account, you can't delete it: change its password instead, and update everything else that signs in with it. **Until you do this, a copied key still works.**
