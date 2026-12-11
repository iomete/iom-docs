---
title: Configuring a Data Plane with the IOMETE Operator
sidebar_label: Configuration
description: How the IometeDataPlaneEnterprise custom resource maps to chart values, which values the operator sets and how to keep credentials in Secrets.
last_update:
  date: 12/11/2026
  author: Maksym Kryvchun
---

You configure a data plane through the `spec` of its `IometeDataPlaneEnterprise` custom resource. This page covers what the operator adds on top of the `iomete-data-plane-enterprise` Helm chart: how the resource maps to chart values, the values the operator always sets, and how to keep credentials out of the resource. For every other setting, use the chart reference on [Artifact Hub](https://artifacthub.io/packages/helm/iomete/iomete-data-plane-enterprise).

## How the Custom Resource Maps to Chart Values

The `spec` is a Helm values file in YAML form. Every key under `spec` is the chart value at the same path, so `spec.database.host` sets `database.host`, and any value you leave out keeps the default of the chart the operator bundles. [Versions in Each Operator Release](./index.md#versions-in-each-operator-release) lists the chart version of each operator release.

The full list of values, with their defaults and the chart README, is on [Artifact Hub](https://artifacthub.io/packages/helm/iomete/iomete-data-plane-enterprise). Select the chart version your operator bundles, because values change between chart versions. To print the defaults of that version instead, here chart 4.0.3 for operator 1.0.0:

```shell
helm show values iomete-data-plane-enterprise --repo https://chartmuseum.iomete.com --version 4.0.3
```

The operator installs the chart as a Helm release in the namespace of the custom resource, and names the release after the resource's `metadata.name`. `spec.name` is a chart value: the name the console shows for the data plane. Whenever you change the `spec`, the operator runs a Helm upgrade with the new values.

## Values the Operator Always Sets

The operator sets these values on every install and upgrade, on top of the `spec`. The Spark versions shown are those of operator 1.0.0, and [Versions in Each Operator Release](./index.md#versions-in-each-operator-release) lists them for each release:

| Value | Set by the operator | Chart default |
| -- | -- | -- |
| `serviceAccount.create` | `true` | `false` |
| `webhook.create` | `true` | `false` |
| `crds.create` | `true` | `false` |
| `docker.defaultSparkVersion` | `4.2.1-v1` | `4.1.3-v3` |
| `docker.additionalSparkVersions` | `[3.5.9-v1]` | `[3.5.7-v7]` |

The operator's values replace yours, so setting any of them in the `spec` has no effect. For you, that means:

- **The chart creates its own service accounts, RBAC, Spark webhook and CRDs.** IOMETE services and Spark workloads can't start without them, so the steps the chart README describes for administrator-managed resources don't apply to operator installs.
- **The Spark versions are fixed per operator release.** Compute clusters and Spark jobs run the default and additional Spark versions listed for your release in [Versions in Each Operator Release](./index.md#versions-in-each-operator-release). These are the Spark images that run as an arbitrary user ID, which OpenShift assigns to every pod. A later operator release can change them.
- **Leave `argocd` unset.** The chart rejects `argocd: true` together with `webhook.create: true`, so the install fails.

## Keeping Credentials in Secrets

Keep passwords and keys out of the custom resource. Anyone who can read the custom resource can read the values in it. On OpenShift and other Operator Lifecycle Manager (OLM) installs, the built-in `view` role grants that access, but `view` never grants Secrets. Clusters that encrypt data at rest also usually cover Secrets and not custom resources.

Create the credentials as Secrets and reference them from the `spec`:

| Credential | Value that references the Secret |
| -- | -- |
| Database user password | `database.passwordSecret` |
| Database admin password | `database.adminCredentials.passwordSecret` |
| S3-compatible storage secret key | `storage.s3CompatibleSettings.secretKeySecret` |
| Private registry credentials | `docker.imagePullSecrets` |
| Java truststore with your CA certificates | `javaTrustStore.secretName` |

The [complete example](#complete-example) uses the Secrets below. Create them in the data plane namespace before you apply it. To build `truststore.jks` and the PEM bundle `ca.crt`, follow [Custom Java Truststore](../truststore.md). Both hold the public root CAs plus your private CAs, such as your database's CA.

```shell
kubectl create secret generic iomete-db-credentials --namespace iomete-system \
  --from-literal=password='<database-user-password>'
kubectl create secret generic iomete-db-admin-credentials --namespace iomete-system \
  --from-literal=password='<database-admin-password>'
kubectl create secret generic iomete-s3-credentials --namespace iomete-system \
  --from-literal=secret-key='<storage-secret-key>'
kubectl create secret docker-registry iomete-registry --namespace iomete-system \
  --docker-server=<registry-host> --docker-username='<username>' --docker-password='<password>'
kubectl create secret generic java-truststore --namespace iomete-system \
  --from-file=truststore.jks=<truststore-path> --from-file=ca.crt=<ca-bundle-path>
```

On OpenShift, `oc` accepts the same commands.

IOMETE images pull anonymously from `iomete.azurecr.io`, so `iomete-registry` is only for a mirror or private registry that needs credentials, with `<registry-host>` set to its host. Skip it otherwise.

The chart doesn't copy Secrets between namespaces, so also create `iomete-registry` and `java-truststore` in every namespace in `spec.namespaces`. Spark pods there use `iomete-registry` to pull images.

Two values still go in the custom resource, because the chart can't read them from a Secret:

- `adminUser.temporaryPassword`: it stays readable in the resource until the administrator changes the password in the console, as described in [Signing In for the First Time](./install.md#signing-in-for-the-first-time). IOMETE reads it only to create the administrator, so after that change it no longer signs anyone in.
- `javaTrustStore.password`: it protects the truststore, which holds only public CA certificates.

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

This custom resource is a starting point for production. It keeps every credential in the Secrets from [Keeping Credentials in Secrets](#keeping-credentials-in-secrets), connects to PostgreSQL over TLS, pulls images from a registry that needs credentials and runs Spark workloads in one more namespace. Every value it leaves out keeps the chart default, including the service resources sized in [Cluster Sizing](./prerequisites.md#cluster-sizing).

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
      - name: iomete-registry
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
  ```

  For Google Cloud Storage or Azure, set `cloud.provider` from the table and see the `storage` and `cloud` values on [Artifact Hub](https://artifacthub.io/packages/helm/iomete/iomete-data-plane-enterprise).
- `docker.imagePullSecrets` is for a mirror or private registry that needs credentials. With the default registry, `iomete.azurecr.io`, images pull anonymously, so remove `docker.imagePullSecrets` and skip `iomete-registry`. For a mirror, also set `docker.repo`, as described in [Pointing IOMETE at the Mirror](./air-gapped.md#pointing-iomete-at-the-mirror).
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
```

Replace `<temporary-password>` with the administrator's first password and both `<postgres-password>` values with the password you set for PostgreSQL. On a small cluster, add the lower requests from [Sizing a Small or Evaluation Cluster](./prerequisites.md#sizing-a-small-or-evaluation-cluster).
