---
title: Install Data-Plane to Kubernetes Namespace
sidebar_label: Install Data-Plane (Namespace)
description: Learn how to install and connect a new Data-Plane to IOMETE Control-Plane.
last_update:
  date: 12/28/2026
  author: Shashank Chaudhary
---

import Img from '@site/src/components/Img';
import Question from "@site/src/components/Question";

import Card from "@site/src/components/Card";
import GridBox from "@site/src/components/GridBox";

This document will guide you through the process of installing and connecting a new Data-Plane to the IOMETE Control-Plane.

:::danger Namespace names
In this document, we use `data-plane-ns` and `iomete-system` as the namespace names for the Data-Plane and Control-Plane instances. You can replace it with your desired namespace name.  
Note that the Control-Plane namespace should be the same as the one you used during the Control-Plane installation.
:::

### Create new namespace for Data-Plane instance  

```shell
# Change `new-data-plane` to your desired namespace name
kubectl create namespace data-plane-ns

# Label the namespace for IOMETE
kubectl label namespace data-plane-ns iomete.com/managed=true
```

### Add the Namespace to Your Values File

In the `values.yaml` file of the IOMETE Control Plane, add the new namespace to the `namespaces` section:

```yaml showLineNumbers
# Multi-Namespace Support: Spark resources can now be deployed to separate namespaces,
# allowing teams to manage their own CPU and memory resources independently.
# The data plane's namespace is automatically managed and doesn't need to be specified.
namespaces:
  - data-plane-ns
```

### Create the Image Pull Secret

From 4.1.0, create the IOMETE image pull secret in the new namespace, as in step 2 of [Log In to the IOMETE Registry](./on-prem/install.md#log-in-to-the-iomete-registry), with `-n data-plane-ns`. Pods in the namespace can't pull IOMETE images without it. Do the same for any other secret under `docker.imagePullSecrets` in `values.yaml`.

### Create the Storage Key Secret

Skip this step unless you use S3-compatible storage and keep its key in your own Secret (`storage.s3CompatibleSettings.secretKeySecret` in `values.yaml`). The chart doesn't copy that Secret, so create it in the new namespace with the same name and key. The compute proxy there reads query results from storage with it:

```shell
kubectl create secret generic <secret-name> -n data-plane-ns \
  --from-literal=<secret-key-name>='<storage-secret-key>'
```

### Create the Service Account and Role

The new namespace needs `lakehouse-service-account` with its Role and RoleBinding. The same steps create the [restricted Spark identities](./on-prem/install.md#restricted-spark-identities) there, plus `iomete-workload-service-account`, which needs no cloud trust. With workload identity, have the cloud role trust the Spark identities in the new namespace before you upgrade.

- **If `serviceAccount.create` is `true` in `values.yaml`**, skip this step. The Helm upgrade below creates them.
- **If it is `false`**, have a Kubernetes administrator re-create the file from step 1 of [Option 2 in the install guide](./on-prem/install.md#option-2-have-an-administrator-create-them) and apply it before you upgrade. The file covers every namespace listed in `values.yaml`, so it includes the new one.
- **If `serviceAccount.sparkPodPolicy` is `false`**, also have the administrator [reapply the admission policy](./on-prem/install.md#applying-the-admission-policy-yourself) before you upgrade, so the new namespace's Spark drivers are restricted from the start.
- **On 3.19.0 or earlier**, create them manually before you upgrade, as shown in [Installing 3.19.0 or Earlier](#installing-3190-or-earlier).

### Add the Namespace to the Webhook

Skip this step if `webhook.create` is `true`. Helm updates the webhook during the upgrade.

If an administrator created the webhook with the install guide commands, add the new namespace to it. List the Control Plane namespace and every namespace from `values.yaml`:

```shell
kubectl patch mutatingwebhookconfiguration spark-operator-iomete-system \
  --type=strategic \
  -p='{"webhooks":[{"name":"webhook.sparkoperator.k8s.io","namespaceSelector":{"matchExpressions":[{"key":"kubernetes.io/metadata.name","operator":"In","values":["iomete-system","data-plane-ns"]}]}}]}'
```

If the webhook was created with `gencerts.sh`, skip this step. The `iomete.com/managed=true` label you added to the namespace is enough.

### Apply Network Policies

If you use the `iomete-ingress-egress` policy from [Network Policies](./network-policies.md#iomete-namespaces-communication-policy), apply it to the new namespace too. Doris computes can run in connected namespaces, so use the version shown there, which leaves Doris compute pods out.

### Upgrade IOMETE

Use the chart version you already run, so the upgrade doesn't move you to a newer release:

```shell showLineNumbers
export IOMETE_VERSION="<chart-version>"   # the version you installed, for example 4.1.0

helm upgrade --install -n iomete-system data-plane oci://iometerelease.azurecr.io/charts/iomete-data-plane-enterprise \
  --version "$IOMETE_VERSION" \
  -f values.yaml
```

For versions before 4.1.0, use `iomete/iomete-data-plane-enterprise` as the chart.

### Installing 3.19.0 or Earlier

<details>
<summary>Manual steps for chart versions 3.19.0 and earlier</summary>

On these versions, create the service account and Role by hand before the Helm upgrade. Required file: [service-account.yaml](https://github.com/iomete/iomete-deployment/blob/main/service-account.yaml)

```shell showLineNumbers
wget https://raw.githubusercontent.com/iomete/iomete-deployment/main/service-account.yaml

kubectl apply -n data-plane-ns -f service-account.yaml

wget https://raw.githubusercontent.com/iomete/iomete-deployment/main/role-binding-to-control-plane.yaml

export CP_NAMESPACE=iomete-system

sed -i "s/{{control-plane-namespace}}/$CP_NAMESPACE/g" role-binding-to-control-plane.yaml
#For macOS use the following command
# sed -i '' "s/{{control-plane-namespace}}/$CP_NAMESPACE/g" role-binding-to-control-plane.yaml

kubectl apply -n data-plane-ns -f role-binding-to-control-plane.yaml
```

</details>
