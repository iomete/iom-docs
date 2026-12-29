---
title: Configuring a Data Plane with the IOMETE Operator
sidebar_label: Configuration
description: How the IometeDataPlaneEnterprise custom resource maps to chart values, which values the operator sets and how to keep credentials in Secrets.
last_update:
  date: 12/28/2026
  author: Shashank Chaudhary
---

You configure a data plane through the `spec` of its `IometeDataPlaneEnterprise` custom resource. This page covers what the operator adds on top of the `iomete-data-plane-enterprise` Helm chart: how the resource maps to chart values, the values the operator always sets, and how to keep credentials out of the resource. For every other setting, use the chart reference on [Artifact Hub](https://artifacthub.io/packages/helm/iomete/iomete-data-plane-enterprise).

## How the Custom Resource Maps to Chart Values

The `spec` is a Helm values file in YAML form. Every key under `spec` is the chart value at the same path, so `spec.database.host` sets `database.host`, and any value you leave out keeps the default of the chart the operator bundles. [Versions in Each Operator Release](./index.md#versions-in-each-operator-release) lists the chart version of each operator release.

The full list of values, with their defaults and the chart README, is on [Artifact Hub](https://artifacthub.io/packages/helm/iomete/iomete-data-plane-enterprise). Select the chart version your operator bundles, because values change between chart versions. To print the defaults of that version instead, log in to the IOMETE registry with the pull token from your license and read them from the chart, here chart 4.1.0 for operator 1.1.0:

```shell
helm registry login iometerelease.azurecr.io --username customer-licensed
helm show values oci://iometerelease.azurecr.io/charts/iomete-data-plane-enterprise --version 4.1.0
helm registry logout iometerelease.azurecr.io
```

`helm registry login` asks for the token. Without an operating system credential store, Helm keeps it in plain text in its registry configuration file, so log out when you're done.

The operator installs the chart as a Helm release in the namespace of the custom resource, and names the release after the resource's `metadata.name`. `spec.name` is a chart value: the name the console shows for the data plane. Whenever you change the `spec`, the operator runs a Helm upgrade with the new values.

## Values the Operator Always Sets

The operator sets these values on every install and upgrade, on top of the `spec`. The Spark versions shown are those of operator 1.1.0, and [Versions in Each Operator Release](./index.md#versions-in-each-operator-release) lists them for each release:

| Value | Set by the operator | Chart default |
| -- | -- | -- |
| `serviceAccount.create` | `true` | `false` |
| `webhook.create` | `true` | `false` |
| `crds.create` | `true` | `false` |
| `docker.additionalSparkVersions` | `[3.5.9-v1]` | `[3.5.9-v1, 4.1.3-v3]` |

The operator's values replace yours, so setting any of them in the `spec` has no effect. For you, that means:

- **The chart creates its own service accounts, RBAC, Spark webhook and CRDs.** IOMETE services and Spark workloads can't start without them, so the steps the chart README describes for administrator-managed resources don't apply to operator installs.
- **The Spark versions are fixed per operator release.** Compute clusters and Spark jobs run the default and additional Spark versions listed for your release in [Versions in Each Operator Release](./index.md#versions-in-each-operator-release). These are the Spark images that run as an arbitrary user ID, which OpenShift assigns to every pod. The operator drops `4.1.3-v3` from the chart's additional versions, because that image doesn't. A later operator release can change them.
- **The default Spark version comes from the chart.** The operator doesn't set `docker.defaultSparkVersion`, and chart 4.1.0 defaults to `4.2.1-v1`. Leave it unset in the `spec`, so that compute clusters run a version from the table.
- **Leave `argocd` unset.** The chart rejects `argocd: true` together with `webhook.create: true`, so the install fails.

## Keeping Credentials in Secrets

Keep passwords and keys out of the custom resource. Anyone who can read the custom resource can read the values in it. On OpenShift and other Operator Lifecycle Manager (OLM) installs, the built-in `view` role grants that access, but `view` never grants Secrets. Clusters that encrypt data at rest also usually cover Secrets and not custom resources.

Create the credentials as Secrets and reference them from the `spec`:

| Credential | Value that references the Secret |
| -- | -- |
| Database user password | `database.passwordSecret` |
| Database admin password | `database.adminCredentials.passwordSecret` |
| S3-compatible storage secret key | `storage.s3CompatibleSettings.secretKeySecret` |
| Registry pull token | `docker.imagePullSecrets` |
| Java truststore with your CA certificates | `javaTrustStore.secretName` |

The [complete example](#complete-example) uses the Secrets below. Create them in the data plane namespace before you apply it. To build `truststore.jks` and the PEM bundle `ca.crt`, follow [Custom Java Truststore](../truststore.md). Both hold the public root CAs plus your private CAs, such as your database's CA.

```shell
kubectl create secret generic iomete-db-credentials --namespace iomete-system \
  --from-literal=password='<database-user-password>'
kubectl create secret generic iomete-db-admin-credentials --namespace iomete-system \
  --from-literal=password='<database-admin-password>'
kubectl create secret generic iomete-s3-credentials --namespace iomete-system \
  --from-literal=secret-key='<storage-secret-key>'
kubectl create secret generic java-truststore --namespace iomete-system \
  --from-file=truststore.jks=<truststore-path> --from-file=ca.crt=<ca-bundle-path>
```

`iomete-pull-secret` holds the pull token for `iometerelease.azurecr.io` that comes with your IOMETE license. Read the token first. Paste it and press Enter: `read -rs` shows no prompt and doesn't echo the token, so it stays out of your shell history:

```shell
read -rs IOMETE_REGISTRY_TOKEN
```

Then create the Secret and remove the token from the shell:

```shell
kubectl create secret docker-registry iomete-pull-secret --namespace iomete-system \
  --docker-server=iometerelease.azurecr.io --docker-username=customer-licensed \
  --docker-password="$IOMETE_REGISTRY_TOKEN"
unset IOMETE_REGISTRY_TOKEN
```

On OpenShift, `oc` accepts the same commands. On OpenShift, you can add the token to the cluster's global pull secret instead and skip `iomete-pull-secret`, as described in [Registry Access](./prerequisites.md#registry-access). For a mirror, create the Secret with your own registry's host and credentials instead, as described in [Pointing IOMETE at the Mirror](./air-gapped.md#pointing-iomete-at-the-mirror).

The chart doesn't copy Secrets between namespaces, so also create `iomete-pull-secret`, `java-truststore` and `iomete-s3-credentials` in every namespace in `spec.namespaces`, with the same names and keys. Spark pods there use `iomete-pull-secret` to pull images, and the compute proxy there reads query results from storage with `iomete-s3-credentials`.

Two values still go in the custom resource, because the chart can't read them from a Secret:

- `adminUser.temporaryPassword`: it stays readable in the resource until the administrator changes the password in the console, as described in [Signing In for the First Time](./install.md#signing-in-for-the-first-time). IOMETE reads it only to create the administrator, so after that change it no longer signs anyone in.
- `javaTrustStore.password`: it protects the truststore, which holds only public CA certificates.

### Rotating the Registry Token

When IOMETE gives you a new pull token, for example when your license is renewed, replace the old token wherever the cluster has it. Running pods keep the images they already pulled, so nothing restarts. Every new pull uses the token the cluster has at that moment, so once the old token stops working, pods that need to pull an image fail with `ErrImagePull` until you replace it.

- **Image pull Secret.** Replace `iomete-pull-secret` in the data plane namespace and in every namespace in `spec.namespaces`. The name stays the same, so the custom resource needs no change. Read the new token first, then paste it and press Enter:

  ```shell
  read -rs IOMETE_REGISTRY_TOKEN
  ```

  Then replace the Secret in each namespace:

  ```shell
  for namespace in iomete-system <spark-namespace>; do
    kubectl create secret docker-registry iomete-pull-secret --namespace "$namespace" \
      --docker-server=iometerelease.azurecr.io --docker-username=customer-licensed \
      --docker-password="$IOMETE_REGISTRY_TOKEN" --dry-run=client --output yaml \
      | kubectl replace --filename -
  done
  unset IOMETE_REGISTRY_TOKEN
  ```

  `kubectl replace` keeps the token out of the `kubectl.kubernetes.io/last-applied-configuration` annotation that `kubectl apply` would add, where `kubectl describe` would show it.

- **Global pull secret on OpenShift.** Follow [Adding the Token to the Global Pull Secret](../openshift.md#adding-the-token-to-the-global-pull-secret) again with the new token. It replaces the entry for `iometerelease.azurecr.io` and keeps the others. The update rolls out to every node, which can take several minutes.

In an air-gapped cluster, the nodes pull from your mirror, so only the host that copies the images needs the new token.

### Secret Names the Chart Reserves

The chart creates Secrets of its own: `job-orchestrator-config` in every IOMETE namespace and the others in the data plane namespace. Don't give one of your Secrets any of these names:

- `data-plane`
- `iom-db-credentials`
- `iom-event-stream-jvm-options`
- `iom-secret-encryption-key`
- `iom-socket-system-token`
- `iom-typesense-api-key`
- `iomete-helm-values`
- `iomete-jwt-signing`
- `iomete-plane-trust-secret`
- `iomete-storage-credentials`
- `job-orchestrator-config`
- `spark-operator-webhook-certs`

## Complete Example

This custom resource is a starting point for production. It keeps every credential in the Secrets from [Keeping Credentials in Secrets](#keeping-credentials-in-secrets), connects to PostgreSQL over TLS, pulls images from the license-gated IOMETE registry with the pull token and runs Spark workloads in one more namespace. Every value it leaves out keeps the chart default, including the service resources sized in [Cluster Sizing](./prerequisites.md#cluster-sizing).

```yaml title="data-plane.yaml"
apiVersion: charts.iomete.com/v1
kind: IometeDataPlaneEnterprise
metadata:
  name: iomete
  namespace: iomete-system
spec:
  name: iomete-data-plane
  adminUser:
    username: admin
    email: <admin-email>
    firstName: Admin
    lastName: User
    temporaryPassword: "<temporary-password>"
  database:
    type: postgresql
    host: <postgresql-host>
    port: "5432"
    user: <database-user>
    passwordSecret:
      name: iomete-db-credentials
      key: password
    prefix: iomete_
    adminCredentials:
      user: <database-admin-user>
      passwordSecret:
        name: iomete-db-admin-credentials
        key: password
    ssl:
      enabled: true
      mode: verify-full
  storage:
    type: s3_compatible
    bucketName: <bucket>
    s3CompatibleSettings:
      endpoint: <s3-endpoint-url>
      accessKey: <storage-access-key>
      secretKeySecret:
        name: iomete-s3-credentials
        key: secret-key
  docker:
    imagePullSecrets:
      - name: iomete-pull-secret
  javaTrustStore:
    enabled: true
    secretName: java-truststore
    fileName: truststore.jks
    caCertFileName: ca.crt
    password: "<truststore-password>"
  namespaces:
    - <spark-namespace>
```

Replace:

- `<admin-email>` and `<temporary-password>`: the first administrator's email and first password. Change the password in the console right after the first sign-in, as described in [Signing In for the First Time](./install.md#signing-in-for-the-first-time).
- `<postgresql-host>`, `<database-user>` and `<database-admin-user>`: the fully qualified database host and the two database users from [PostgreSQL](./prerequisites.md#postgresql).
- `<bucket>`, `<s3-endpoint-url>` and `<storage-access-key>`: the bucket you created, the storage endpoint as a fully qualified URL with scheme and port, and the access key that goes with the secret key in `iomete-s3-credentials`.
- `<truststore-password>`: the password of `truststore.jks`.
- `<spark-namespace>`: an existing namespace for Spark workloads. Remove `namespaces` if Spark runs only in the data plane namespace.

Adapt it to your environment:

- `mode: verify-full` needs PostgreSQL with TLS and a server certificate that both `truststore.jks` and `ca.crt` trust. Services that don't run on Java, such as `iom-socket`, can't read `truststore.jks` and read the `ca.crt` that `javaTrustStore.caCertFileName` names instead. Without it, `iom-socket` restarts in a loop with `self-signed certificate in certificate chain` when the server certificate comes from a CA outside the public root CAs, such as a private CA or the Amazon RDS CA. For a database without TLS, set `ssl.enabled: false`.
- The storage block fits S3-compatible storage. Cloud storage also needs `cloud.provider` set to the matching cloud:

  | `storage.type` | `cloud.provider` |
  |---|---|
  | `aws_s3` | `aws`, plus `cloud.region` set to the bucket's region |
  | `gcs` | `gcp` |
  | `azure_gen1`, `azure_gen2` | `azure` |

  Without it the install fails, as described in [Verifying the Installation](./install.md#verifying-the-installation): the `ReleaseFailed` message either says `storage.type <type> needs cloud.provider`, or points to the `iomete-data-plane-init` job, whose log says `Unsupported cloud provider for ...`. Which one depends on the chart version.

  For Amazon S3 with an IAM role, replace `storage` with the values below and leave out `iomete-s3-credentials`. Replace `<bucket-region>` with the bucket's AWS region and `<iam-role-arn>` with the IAM role the service accounts assume:

  ```yaml
  spec:
    storage:
      type: aws_s3
      bucketName: <bucket>
    cloud:
      provider: aws
      region: <bucket-region>
    serviceAccount:
      annotations:
        eks.amazonaws.com/role-arn: <iam-role-arn>
      # restrictSparkJobs: true
  ```

  With workload identity, Spark jobs run as `lakehouse-service-account`, and the restricted Spark identities and the Spark pod admission policy stay off. To turn them on, uncomment `restrictSparkJobs: true`. It needs Kubernetes 1.32 or later, and on an older cluster the chart fails the install. The IAM role must then also trust `spark-driver-service-account` and `spark-executor-service-account` in every IOMETE namespace, as described in [Object Storage](./prerequisites.md#object-storage).

  For Google Cloud Storage or Azure, set `cloud.provider` from the table and see the `storage` and `cloud` values on [Artifact Hub](https://artifacthub.io/packages/helm/iomete/iomete-data-plane-enterprise).
- `docker.imagePullSecrets` names the Secret with your pull token for the default registry, `iometerelease.azurecr.io/iomete` (the chart's default `docker.repo`). On OpenShift, if you added the token to the global pull secret instead, remove `docker.imagePullSecrets`. For a mirror, also set `docker.repo`, as described in [Pointing IOMETE at the Mirror](./air-gapped.md#pointing-iomete-at-the-mirror).
- For high availability, set replicas, autoscaling and resources per service under `services`, and dedicate nodes with `controlPlaneNodeSelector` and `dataPlaneNodeSelector`. The chart reference lists these values.

Apply the resource. It sets `metadata.namespace`, so don't pass `--namespace`:

```shell
kubectl apply --filename data-plane.yaml
```

Then check the installation as described in [Verifying the Installation](./install.md#verifying-the-installation).

### Evaluation Example

:::warning Evaluation only
This resource keeps its credentials in the custom resource, where anyone who can read the resource can read them. Use it only with the [evaluation PostgreSQL and MinIO](./prerequisites.md#evaluation-only-dependencies), never in production.
:::

This resource matches the in-cluster PostgreSQL and MinIO from the evaluation setup, both in `iomete-system`:

```yaml title="data-plane-evaluation.yaml"
apiVersion: charts.iomete.com/v1
kind: IometeDataPlaneEnterprise
metadata:
  name: iomete
  namespace: iomete-system
spec:
  name: iomete-data-plane
  adminUser:
    username: admin
    email: admin@example.com
    firstName: Admin
    lastName: User
    temporaryPassword: "<temporary-password>"
  database:
    type: postgresql
    host: postgresql.iomete-system.svc.cluster.local
    port: "5432"
    user: postgres
    password: "<postgres-password>"
    prefix: iomete_
    adminCredentials:
      user: postgres
      password: "<postgres-password>"
    ssl:
      enabled: false
  storage:
    type: s3_compatible
    bucketName: lakehouse
    s3CompatibleSettings:
      endpoint: http://minio.iomete-system.svc.cluster.local:9000
      accessKey: admin
      secretKey: password
  docker:
    imagePullSecrets:
      - name: iomete-pull-secret
```

Replace `<temporary-password>` with the administrator's first password and both `<postgres-password>` values with the password you set for PostgreSQL. Create `iomete-pull-secret` first, as described in [Creating a Data Plane](./install.md#creating-a-data-plane). On a small cluster, add the lower requests from [Sizing a Small or Evaluation Cluster](./prerequisites.md#sizing-a-small-or-evaluation-cluster).
