---
title: Operating the IOMETE Operator
sidebar_label: Operations
description: Check the health of the IOMETE Operator and its data planes, upgrade and uninstall.
last_update:
  date: 12/11/2026
  author: Abhishek Pathania
---

This page covers running the IOMETE Operator once it's installed: checking that it's healthy, upgrading it and removing it. The commands use `kubectl` and the `iomete-system` data plane namespace, so replace that with your own namespace. On OpenShift, `oc` takes the same arguments, and the operator runs in `openshift-operators` instead of `iomete-operator-system`.

## Checking Health

This section covers the operator's own health. For metrics and Grafana dashboards of the data plane itself, see [Monitoring with Grafana Dashboards](/user-guide/k8s/monitoring).

### Data Plane Status

Each `IometeDataPlaneEnterprise` resource reports the result of its last Helm install or upgrade in its status conditions. Print them with:

```shell
kubectl get iometedataplaneenterprise <name> --namespace iomete-system \
  --output=jsonpath='{range .status.conditions[*]}{.type}={.status}: {.message}{"\n"}{end}'
```

| Condition | `True` means |
| -- | -- |
| `Initialized` | The operator has picked up the resource. |
| `Deployed` | Helm installed or upgraded the release. |
| `ReleaseFailed` | The last Helm install or upgrade failed. The message holds the Helm error. |
| `Irreconcilable` | The operator couldn't reconcile the release. The message holds the error. |

`Deployed` means Helm finished, not that the workloads are healthy, so also check the pods as described in [Verifying the Installation](./install.md#verifying-the-installation). For events on the resource, run `kubectl describe iometedataplaneenterprise <name> --namespace iomete-system`. Its `OverrideValuesInUse` warnings name the values in [Values the Operator Always Sets](./configuration.md#values-the-operator-always-sets), and every data plane shows them.

The operator installs each data plane as a Helm release with the same name as the custom resource. `helm list --namespace iomete-system` shows its revision and chart version. The operator keeps only the deployed revision in Helm's history and deletes older ones, so `helm history` shows one revision and `helm rollback` isn't available. A new data plane usually moves to revision 2 within two minutes of its install, without restarting any pod. That second revision is expected. Until it finishes, the release is `pending-upgrade` and `helm list` doesn't show it, but `helm list --all` does. A reinstall that reuses the Secrets a previous install left can stay at revision 1.

### Operator Logs

The operator logs every install, upgrade and reconcile, along with the Helm errors behind a failed one:

```shell
kubectl logs deployment/iomete-operator-controller-manager --namespace iomete-operator-system
```

If the operator keeps restarting, check why its container last stopped:

```shell
kubectl describe pods --namespace iomete-operator-system \
  --selector control-plane=controller-manager,app.kubernetes.io/name=iomete-operator
```

If `Last State` shows `OOMKilled`, raise its memory limit as described in [Runtime and Availability](#runtime-and-availability).

### Operator Metrics

The operator serves Prometheus metrics at `/metrics` over HTTPS on port 8443, through the `iomete-operator-controller-manager-metrics-service` Service in the operator namespace. It answers only callers whose Kubernetes identity may read `/metrics`, and the installation creates the `iomete-operator-metrics-reader` ClusterRole for that. Bind it to the service account your Prometheus scrapes with:

```shell
kubectl create clusterrolebinding iomete-operator-metrics-reader \
  --clusterrole=iomete-operator-metrics-reader \
  --serviceaccount=<prometheus-namespace>:<prometheus-service-account>
```

The operator caches a denied authorization check for about 30 seconds, so `/metrics` can keep answering `403` for that long after you create the binding. Prometheus must send that service account's token as a bearer token. The endpoint uses a self-signed certificate, so skip certificate verification for this target. The operator doesn't create a ServiceMonitor, so add the target to your Prometheus configuration yourself.

## Runtime and Availability

The operator runs as one pod with leader election and no PodDisruptionBudget, so it never blocks a node drain. While the pod moves to another node, reconciliation pauses and the data planes keep running. The new pod takes over within about a minute and catches up by itself. On shutdown, the operator waits about 30 seconds for work in progress to finish, which its 40-second grace period covers. If a Helm upgrade is cut short anyway, the release stays in `pending-upgrade` and `ReleaseFailed` reports that another operation is in progress. The operator keeps retrying and recovers the release without help.

The operator reconciles a data plane when its custom resource changes, and every 10 minutes regardless. It handles at most two data planes at a time. To change the interval for one data plane:

```shell
kubectl annotate iometedataplaneenterprise <name> --namespace iomete-system \
  helm.sdk.operatorframework.io/reconcile-period=5m --overwrite
```

The operator pod requests 250m CPU and 64Mi memory and is limited to 1000m CPU and 256Mi memory, which is enough for one data plane. If you run many data planes and the operator is slow or restarts with `OOMKilled`, raise the limits:

- **On OpenShift**, set them in `spec.config.resources` of the operator's Subscription.
- **On Kubernetes**, download `install.yaml`, raise the limits of the `manager` container in the `iomete-operator-controller-manager` Deployment and apply your copy. Make the same change again in the `install.yaml` of every later upgrade.

[Raising the Operator's Resource Limits](./install.md#raising-the-operators-resource-limits) shows both, with example values.

## Manual Changes to Data Plane Objects

Manage the data plane through its custom resource. If someone edits or deletes an object the operator created, the operator puts back what the custom resource defines, usually within seconds. Fields the chart doesn't set, such as an added annotation, are left alone.

A known issue in the Operator SDK, which the operator is built on, can delay that repair until the next scheduled reconcile, at most 10 minutes later, for these objects:

- Secrets, the Spark and Doris CRDs and the `spark-operator-<namespace>` MutatingWebhookConfiguration.
- If `spec.namespaces` is set: everything in those namespaces, and the Deployments, Services, ServiceAccounts, Roles and RoleBindings in the data plane namespace.

To repair them right away, update any annotation on the custom resource. This doesn't change any chart value:

```shell
kubectl annotate iometedataplaneenterprise <name> --namespace iomete-system \
  iomete.com/reconcile-requested-at="$(date +%s)" --overwrite
```

## Upgrading the Operator

Each operator release bundles exactly one chart version, so upgrading the operator is how you upgrade IOMETE. Editing the custom resource changes chart values but never selects a newer chart. In an air-gapped cluster, follow [Upgrading an Air-Gapped Installation](./air-gapped.md#upgrading-an-air-gapped-installation), which adds mirroring the new release first.

What an upgrade changes depends on the chart version. When the new release bundles a newer chart, the operator runs a Helm upgrade on every data plane it manages: the `iomete-data-plane-init` job runs again and the IOMETE pods are replaced, so plan a maintenance window. The rollout starts each new pod before it stops the old one, so the nodes need spare CPU for one extra replica of the largest service, or that pod waits in `Pending` until the old one stops. When it bundles the same chart version as the one you run, the upgrade replaces only the operator pod, and no data-plane pod restarts.

Before you upgrade:

1. **Read the release notes.** Read the [operator release notes](./release-notes.md) for the new release. Find the chart version it bundles in [Versions in Each Operator Release](./index.md#versions-in-each-operator-release), and read the [platform release notes](../on-prem/release-notes/index.md) for it. On OpenShift, the operator's description in the software catalog also names the chart version.
2. **Back up the PostgreSQL database.** A newer IOMETE version can migrate the database, and going back to the previous version after that needs a backup taken before the upgrade. Use your database service's backup or snapshot, or dump each IOMETE database with `pg_dump`. Every IOMETE database name starts with `database.prefix`, such as `iomete_`. Don't use `pg_dumpall` as the admin user from `database.adminCredentials` on a managed PostgreSQL service such as Amazon RDS, Azure Database for PostgreSQL or Cloud SQL: its admin isn't a superuser, so `pg_dumpall` fails with `permission denied`, and on a shared server it would dump unrelated databases too.

   Connect as `database.user`, the user the IOMETE services use for every IOMETE database:

   ```shell
   export PGHOST=<postgresql-host> PGUSER=<database-user>
   ```

   Enter that user's password and press Enter. `read -rs` doesn't echo it or show a prompt:

   ```shell
   read -rs PGPASSWORD && export PGPASSWORD
   ```

   Then dump every database whose name starts with the prefix, and remove the password from the shell:

   ```shell
   for database in $(psql --dbname postgres --tuples-only --no-align \
       --command "SELECT datname FROM pg_database WHERE starts_with(datname, 'iomete_')"); do
     pg_dump --dbname "$database" --format custom --file "iomete-before-upgrade-$database.dump"
   done
   unset PGPASSWORD
   ```

   Replace `iomete_` with your `database.prefix`.

   For the evaluation PostgreSQL from [PostgreSQL Deployment](../postgresql-deployment.md), where `postgres` is a superuser and the server holds nothing else, dump everything from inside the database pod instead. Its password is in the file that `POSTGRES_PASSWORD_FILE` names, not in `POSTGRES_PASSWORD`:

   ```shell
   kubectl exec postgresql-0 --namespace iomete-system -- \
     sh -c 'PGPASSWORD="$(cat "$POSTGRES_PASSWORD_FILE")" pg_dumpall --username postgres' > iomete-before-upgrade.sql
   ```

3. **Apply changed CRDs.** If the release notes say the Spark Operator CRDs changed, apply them first, as described in [Upgrading the Spark Operator CRDs](#upgrading-the-spark-operator-crds).

### Upgrading from 1.0.x to 1.1.0

Operator 1.1.0 bundles chart 4.1.0, so upgrading from 1.0.x upgrades every data plane from IOMETE 4.0.3 to 4.1.0. Chart 4.1.0 pulls its images from the license-gated registry `iometerelease.azurecr.io` by default, and a data plane that pulls from it without the pull token fails to upgrade. 1.1.0 is on the same `stable` channel as 1.0.x, so on OpenShift, OLM offers it to every 1.0.x Subscription. Prepare each data plane before you approve or apply it.

The upgrade can't be undone in place: OLM doesn't downgrade an operator, and the operator keeps no earlier Helm revision to roll back to. Going back to 4.0.3 means reinstalling operator 1.0.x and restoring the database backup from step 3, or contacting IOMETE.

1. **Keep update approval on Manual.** On OpenShift, check that the Subscription's approval is **Manual**, as described in [Upgrading on OpenShift](#upgrading-on-openshift), so that the upgrade waits until you finish these steps.
2. **Give the cluster the pull token.** Skip this step if `spec.docker.repo` points at your own mirror: the nodes pull from the mirror with the Secret you already list, and replacing that list would drop it. Otherwise, create the `iomete-pull-secret` Secret in the data plane namespace and in every namespace in `spec.namespaces` with the commands in [Creating a Data Plane](./install.md#creating-a-data-plane). Then add the Secret to the custom resource:

   ```yaml
   spec:
     docker:
       imagePullSecrets:
         - name: iomete-pull-secret
   ```

   Applying this on 1.0.x runs a Helm upgrade of the same chart: the `iomete-data-plane-init` job runs again and no pod restarts. On OpenShift, you can add the token to the global pull secret instead, as described in [Adding the Token to the Global Pull Secret](../openshift.md#adding-the-token-to-the-global-pull-secret), and wait until every node has the update before you approve the upgrade. See [Registry Access](./prerequisites.md#registry-access) for both routes.

   If the upgrade was approved before this step and `spec.docker.repo` isn't set, the `iomete-data-plane-init` job that runs before the upgrade can't pull its image, so the upgrade fails and the release stays on 4.0.3. Create the Secret and add it to the custom resource, and the operator retries the upgrade.
3. **Back up the PostgreSQL database.** IOMETE 4.1.0 can migrate the database, and going back to 4.0.3 needs a backup taken before the upgrade. [Before you upgrade](#upgrading-the-operator) shows the commands.
4. **Upgrade the operator** on [Kubernetes](#upgrading-on-kubernetes) or [OpenShift](#upgrading-on-openshift). The Spark Operator CRDs are the same in charts 4.0.3 and 4.1.0, so you don't need to apply them.
5. **Check `spec.docker.repo` once the upgrade is done:**
   - **Not set:** the data plane now pulls from the chart's default, `iometerelease.azurecr.io/iomete`, with the token from step 2. Nothing to change.
   - **Set to `iomete.azurecr.io/iomete`,** as in the example in the operator's 1.0.x software catalog entry: the data plane keeps pulling from the public registry, which works only until that registry stops allowing anonymous pulls. The two registries can also hold different images under the same Spark tag, and the license-gated registry is the supported source. Set `spec.docker.repo` to `iometerelease.azurecr.io/iomete`, or remove it. This restarts every IOMETE pod, so do it in the same maintenance window. Don't change it before the upgrade, because the IOMETE 4.0.3 images aren't in `iometerelease.azurecr.io`.
   - **Set to your own mirror:** mirror the 4.1.0 images before you upgrade, as described in [Upgrading an Air-Gapped Installation](./air-gapped.md#upgrading-an-air-gapped-installation).

   Also remove `spec.docker.defaultSparkVersion` if it's set. Operator 1.0.x replaced it with `4.2.1-v1`, so a value in the custom resource had no effect, but 1.1.0 applies it. A version such as `4.1.3-v3` doesn't run as the arbitrary user ID that OpenShift assigns.
6. **Restart the Spark Connect driver** so that it runs the 4.1.0 image. The upgrade doesn't replace it:

   ```shell
   kubectl delete pod iom-spark-connect-driver --namespace iomete-system
   ```

   Restart running lakehouses and notebooks too, because they keep the images they started with.

Then [verify each data plane](./install.md#verifying-the-installation).

:::note Known Issue: SQL Doesn't Reach a Restarted Lakehouse
On OpenShift, after a lakehouse restarts, for example after this upgrade, SQL queries to it can hang and end with `504 Gateway Timeout`. Restart `spark-proxy-server-<namespace>` in the lakehouse's namespace, and queries reach it again:

```shell
kubectl rollout restart deployment/spark-proxy-server-<namespace> --namespace <namespace>
```
:::

### Upgrading on Kubernetes

Apply the `install.yaml` of the new release:

```shell
export OPERATOR_VERSION="<new-version>"

kubectl apply -f "https://raw.githubusercontent.com/iomete/iomete-artifacts/main/iomete-operator/${OPERATOR_VERSION}/install.yaml"
```

If you raised the operator's resource limits, apply your edited copy of the new file instead. Wait for the new operator pod, then [verify each data plane](./install.md#verifying-the-installation):

```shell
kubectl rollout status deployment/iomete-operator-controller-manager \
  --namespace iomete-operator-system --timeout=5m
```

### Upgrading on OpenShift

Operator Lifecycle Manager (OLM) updates the operator from the `stable` channel. With **Automatic** approval, OLM installs each new release as soon as it reaches the catalog, which upgrades every data plane at a time you didn't choose. For production, set the approval to **Manual** and approve each update after reading the release notes:

```shell
oc patch subscription iomete-operator --namespace openshift-operators \
  --type merge -p '{"spec":{"installPlanApproval":"Manual"}}'
```

When an update is available, approve it in the web console: open **Ecosystem** > **Installed Operators** (**Operators** > **Installed Operators** on OpenShift 4.18 and 4.19), click **IOMETE Operator**, select the **Subscription** tab, click **1 requires approval**, then **Preview InstallPlan** and **Approve**. To approve it from the CLI instead, find the InstallPlan for the new `iomete-operator.v<version>` and set it to approved:

```shell
oc get installplan --namespace openshift-operators
oc patch installplan <install-plan> --namespace openshift-operators \
  --type merge -p '{"spec":{"approved":true}}'
```

The update is done when the new version's ClusterServiceVersion reports `Succeeded` in `oc get csv --namespace openshift-operators`. Then [verify each data plane](./install.md#verifying-the-installation).

### Upgrading the Spark Operator CRDs

The first data plane installed on a cluster creates the Spark Operator and Doris CRDs. After that, neither Helm nor the operator ever updates them, so a newer chart runs against the CRDs from that first install until you apply its own. When the release notes for the chart version you are moving to say the CRDs changed, apply them before you upgrade the operator:

```shell
export CHART_VERSION="<chart-version>"

helm registry login iometerelease.azurecr.io --username customer-licensed
helm pull oci://iometerelease.azurecr.io/charts/iomete-data-plane-enterprise \
  --version "$CHART_VERSION" \
  --untar --untardir "chart-$CHART_VERSION"
helm registry logout iometerelease.azurecr.io

kubectl apply --server-side --force-conflicts \
  -f "chart-$CHART_VERSION"/iomete-data-plane-enterprise/charts/operator-crds/crds/
```

Replace `<chart-version>` with the chart version the new operator release bundles, from [Versions in Each Operator Release](./index.md#versions-in-each-operator-release). `helm registry login` asks for the pull token from your IOMETE license. It saves the token in your operating system's credential store, such as the macOS Keychain, when one is set up, and otherwise in plain text in Helm's registry configuration file, so log out with `helm registry logout` when you're done. The registry holds charts from 4.1.0 on. In an air-gapped cluster, run `helm pull` on a connected host, as described in [Upgrading an Air-Gapped Installation](./air-gapped.md#upgrading-an-air-gapped-installation). The CRD files are too large for a client-side apply, so the apply has to be server-side. `--force-conflicts` lets `kubectl` take over the fields the operator set when it created the CRDs, and without it `kubectl` refuses the change. CRDs are cluster-wide, so this updates them for every data plane on the cluster.

## Uninstalling

Remove the data planes while the operator is still running, because the operator must uninstall each Helm release before its custom resource can go away. Then remove the operator.

### Saving the Encryption Key

The `iom-secret-encryption-key` Secret holds the key that encrypts the secrets IOMETE stores in PostgreSQL, and the database keeps them after the uninstall. The Secret survives the uninstall, as listed in [What Uninstalling Keeps](#what-uninstalling-keeps), but deleting the namespace or the Secret loses the key, and without it a new installation can't read the secrets already in the database. Before you delete a data plane, save a copy of the key with [`yq`](https://github.com/mikefarah/yq) and keep the file somewhere safe, outside the cluster:

```shell
kubectl get secret iom-secret-encryption-key --namespace iomete-system --output yaml \
  | yq '{"apiVersion": "v1", "kind": "Secret", "type": .type, "data": .data,
      "metadata": {"name": "iomete-secret-encryption-key-saved"}}' > iomete-secret-encryption-key-saved.yaml
```

If the original Secret is gone when you reinstall against the same database, apply this file in the data plane namespace and set `secretEncryptionKey.existingSecret` in the custom resource to `iomete-secret-encryption-key-saved`:

```shell
kubectl apply --filename iomete-secret-encryption-key-saved.yaml --namespace iomete-system
```

### Deleting the Data Planes

Delete every data plane:

```shell
kubectl delete iometedataplaneenterprise --all --all-namespaces
```

To remove a single data plane instead, delete only its resource. Wait until this command finds no resources:

```shell
kubectl get iometedataplaneenterprises --all-namespaces
```

Don't delete a data plane's namespace while its resource is still deleting. If the deletion waits because pods are `Pending`, see [If a Data Plane Is Stuck Deleting](#if-a-data-plane-is-stuck-deleting).

### Removing the Operator on Kubernetes

Delete the `install.yaml` of the version you run:

```shell
export OPERATOR_VERSION="<version>"

kubectl delete -f "https://raw.githubusercontent.com/iomete/iomete-artifacts/main/iomete-operator/${OPERATOR_VERSION}/install.yaml"
```

This removes the operator Deployment, its RBAC, the `iomete-operator-system` namespace and the `IometeDataPlaneEnterprise` CRD. If you installed with Kustomize as in [Air-Gapped Installation](./air-gapped.md#kubernetes), run `kubectl delete -k .` in that directory instead. If you created the binding in [Operator Metrics](#operator-metrics), delete it as well, because `install.yaml` doesn't contain it:

```shell
kubectl delete clusterrolebinding iomete-operator-metrics-reader
```

:::warning Delete the data planes first
Removing the operator with `install.yaml` deletes the `IometeDataPlaneEnterprise` CRD, and with it every `IometeDataPlaneEnterprise` resource still on the cluster. The operator shuts down at the same time, so each of those data planes may be uninstalled, or left running with its resource stuck in `Terminating`. Remove the operator only once no data plane is left.
:::

### Removing the Operator on OpenShift

In the web console, open **Ecosystem** > **Installed Operators** (**Operators** > **Installed Operators** on OpenShift 4.18 and 4.19), click **IOMETE Operator** and select **Uninstall Operator** from the **Actions** list. If the dialog offers to delete all operand instances, leave it unchecked. It deletes every data plane. To use the CLI instead, delete the Subscription and the ClusterServiceVersion:

```shell
oc delete subscription iomete-operator --namespace openshift-operators
oc get csv --namespace openshift-operators
oc delete csv iomete-operator.v<version> --namespace openshift-operators
```

OLM removes the operator Deployment and its pods, but leaves two cluster-wide objects behind. See [On OpenShift](#on-openshift) under What Uninstalling Keeps for how to remove them.

### If a Data Plane Is Stuck Deleting

A data plane whose Helm release is still being upgraded, such as one waiting for pods that stay `Pending` on a cluster without enough capacity, can take a long time to delete. Free capacity or wait. Don't delete the namespace first: the chart's cluster-wide objects then stay behind, and you have to delete them by name, with `<namespace>` set to the data plane namespace:

```shell
kubectl delete mutatingwebhookconfiguration spark-operator-<namespace>
kubectl delete validatingadmissionpolicybinding iomete-spark-driver-pods-<namespace>
kubectl delete validatingadmissionpolicy iomete-spark-driver-pods-<namespace>
```

The two admission policy objects exist only on Kubernetes 1.32 and later, and only when the restricted Spark identities are on.

A custom resource you delete after removing the operator stays in `Terminating`, because its `uninstall-helm-release` finalizer waits for an operator that is gone. Install the operator again and the deletion completes. On Kubernetes, if you removed the operator with `install.yaml`, the `IometeDataPlaneEnterprise` CRD is stuck in `Terminating` too: apply `install.yaml` again, wait until the custom resource and the CRD are gone, then apply `install.yaml` once more to create the CRD again.

As a last resort, remove the finalizer:

```shell
kubectl patch iometedataplaneenterprise <name> --namespace iomete-system \
  --type=merge -p '{"metadata":{"finalizers":null}}'
```

This deletes only the custom resource. The Helm release and everything it created stay on the cluster. Find the release with `helm list --namespace iomete-system` and remove it with `helm uninstall <release> --namespace iomete-system`.

## What Uninstalling Keeps

Deleting a data plane leaves some objects in its namespace and in the namespaces listed under `spec.namespaces`, several of them on purpose so that a reinstall can reuse them. Your PostgreSQL databases and object storage bucket stay as they are, and so do the objects you created yourself.

| Object | Why it stays | Before a reinstall |
| -- | -- | -- |
| Secrets and ConfigMaps that IOMETE creates at runtime: the `hadoop-config`, `metastore-site` and `iomete-jwt-signing` Secrets and the `spark-config` and `iomete-network-policy-enforcement` ConfigMaps in the data plane namespace, and the `hadoop-config` Secret and `spark-config` ConfigMap in every namespace in `spec.namespaces` | They aren't part of the Helm release | Delete them |
| `data-volume-iom-event-stream-<n>` PersistentVolumeClaims, one per event stream replica | Kubernetes keeps the volume claims of a deleted StatefulSet | Delete them |
| `spark-operator-webhook-certs` Secret | The chart marks it `helm.sh/resource-policy: keep` | Delete it |
| `iom-secret-encryption-key` Secret | The chart and the data plane's init job mark it `helm.sh/resource-policy: keep` | Keep it to reinstall against the same database. See [Saving the Encryption Key](#saving-the-encryption-key) |
| `iomete-plane-trust-secret` Secret | Same keep marker | Keep it to stay trusted by the planes connected to this one |
| `iom-socket-system-token` and `iom-typesense-api-key` Secrets | Same keep marker | Keep or delete them. The reinstall generates new ones when they're missing |
| Objects you created yourself: the database, storage, registry and truststore Secrets, and the Ingress or Route for the console | You created them | Keep them. The reinstall reads the same Secrets, and the Ingress or Route still points at the `iom-gateway` Service, so don't create it again |

Before a reinstall into the same namespace, delete what the table says to delete. With the default two event stream replicas, and `--ignore-not-found` for objects your installation never created:

```shell
kubectl delete secret hadoop-config metastore-site iomete-jwt-signing spark-operator-webhook-certs \
  --namespace iomete-system --ignore-not-found
kubectl delete configmap spark-config iomete-network-policy-enforcement \
  --namespace iomete-system --ignore-not-found
kubectl delete pvc data-volume-iom-event-stream-0 data-volume-iom-event-stream-1 \
  --namespace iomete-system --ignore-not-found
```

Then, for every namespace in `spec.namespaces`:

```shell
kubectl delete secret hadoop-config --namespace <spark-namespace> --ignore-not-found
kubectl delete configmap spark-config --namespace <spark-namespace> --ignore-not-found
```

`iomete-plane-trust-secret` holds the key that IOMETE gateways use to check calls between the control plane and its data planes. Unless you set `multiCluster.trustSecret.value` or `multiCluster.trustSecret.existingSecret`, the chart generated this key on the first install, and every plane connected to this installation was given the same key. Keep the Secret, and the reinstall uses the same key, so those planes keep trusting it. Delete it, and the reinstall generates a new key, so calls between the planes fail with `401` until every plane has the new key.

The kept Secrets still belong to the Helm release they came from, so a reinstall that reuses them must use the same namespace and the same custom resource name. To reinstall into a new namespace, or to start from a clean one, delete the namespace and restore the encryption key from your saved copy. If other planes connect to this one, also save `iomete-plane-trust-secret` before you delete the namespace, with the command in [Saving the Encryption Key](#saving-the-encryption-key) and both Secret names changed. Apply the copy before you reinstall and name it in `multiCluster.trustSecret.existingSecret`.

The Spark and Doris CRDs carry the same keep marker, so they stay on the cluster too. Delete them once no data plane runs on the cluster. This also deletes every Spark application and Doris cluster on it:

```shell
kubectl delete crd sparkapplications.sparkoperator.k8s.io scheduledsparkapplications.sparkoperator.k8s.io \
  dorisclusters.doris.selectdb.com
```

### On OpenShift

Uninstalling the operator through OLM leaves the `IometeDataPlaneEnterprise` CRD and the `iomete-operator-metrics-reader` ClusterRole on the cluster. Deleting the CRD deletes every `IometeDataPlaneEnterprise` resource still on the cluster, so delete both only once no data plane is left. If you created the binding in [Operator Metrics](#operator-metrics), delete it too:

```shell
oc delete crd iometedataplaneenterprises.charts.iomete.com
oc delete clusterrole iomete-operator-metrics-reader
oc delete clusterrolebinding iomete-operator-metrics-reader
```

### Removing IOMETE Completely

To remove IOMETE and its data for good, start from [Uninstalling](#uninstalling): delete the data planes and remove the operator. Then:

1. **Delete the namespaces.** Delete the data plane namespace and every namespace in `spec.namespaces`. This also deletes everything the table above lists, including the encryption key and your own Secrets, so do it only if those namespaces hold nothing else you need. Delete them only once the data planes are gone, or the cluster-wide objects listed in [If a Data Plane Is Stuck Deleting](#if-a-data-plane-is-stuck-deleting) stay behind:

   ```shell
   kubectl delete namespace iomete-system <spark-namespace>
   ```

2. **Delete the CRDs.** Delete the Spark and Doris CRDs as shown above, and on OpenShift the `IometeDataPlaneEnterprise` CRD and ClusterRole as shown in [On OpenShift](#on-openshift). This deletes every Spark application and Doris cluster on the cluster.
3. **Drop the databases.** Every IOMETE database name starts with `database.prefix`, such as `iomete_`. As the PostgreSQL admin user, list them, then drop each one with `DROP DATABASE <name>;`. If IOMETE created the `database.user` role and nothing else uses it, drop it too with `DROP ROLE <database-user>;`:

   ```sql
   SELECT datname FROM pg_database WHERE starts_with(datname, 'iomete_');
   ```

4. **Delete the bucket.** Empty and delete the `storage.bucketName` bucket with your storage provider's tools. This deletes the data of every table in the lakehouse.
