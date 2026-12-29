---
title: Prerequisites for the IOMETE Operator
sidebar_label: Prerequisites
description: Prepare registry access, cluster capacity, PostgreSQL, object storage and namespaces before you install the IOMETE Operator.
last_update:
  date: 12/28/2026
  author: Shashank Chaudhary
---

Before you install the IOMETE Operator, prepare access to the IOMETE registry, the cluster capacity, the PostgreSQL database, the object storage and the namespaces the data plane runs in. The operator creates none of them, and the data plane doesn't start until all of them are in place.

## Supported Platforms

The operator runs on Kubernetes and Red Hat OpenShift. See [Supported Platforms](./index.md#supported-platforms) on the overview page for the versions.

## Access and Connectivity

- **Cluster-admin access.** Installing the operator adds a custom resource definition and cluster RBAC, and each data plane adds the Spark CRDs and a cluster-wide Spark mutating webhook.
- **Access to the IOMETE image registries.** The operator image comes from `iomete.azurecr.io`, which allows anonymous pulls, so installing the operator needs no credentials. The data plane images come from the license-gated registry `iometerelease.azurecr.io`, as described in [Registry Access](#registry-access). For a cluster without internet access, see [Air-Gapped Installation](./air-gapped.md).
- **A way to expose the console over HTTPS,** with DNS and TLS for its hostname. The data plane creates no Ingress, Route or VirtualService, so you add one yourself, such as an Istio Gateway ([Configure Ingress](../configure-ingress.md)), a Kubernetes Ingress or an OpenShift Route. See [Accessing the Console](./install.md#accessing-the-console) and, for your own domain, [Configure Custom DNS](../configure-custom-dns.md). Any load balancer or ingress in front of IOMETE must allow requests of at least the larger of `services.gateway.logDownloadTimeout` and `services.gateway.crossPlaneTimeout`, 300 seconds by default, and 3600 seconds is recommended. See [Setting Load Balancer Timeouts](../configure-ingress.md#setting-load-balancer-timeouts).

## Registry Access

From operator 1.1.0 (chart 4.1.0), the data plane images come from the license-gated registry `iometerelease.azurecr.io`, which is also the chart's default `docker.repo`. Your IOMETE license includes a pull token for it, with the username `customer-licensed`. [Request it from IOMETE](https://iomete.com/contact-us) if you don't have it. The operator installs without the token, but data plane pods fail with `ErrImagePull` until the cluster has it.

Give the token to the cluster in one of two ways:

| Route | Where the token goes | What to set in the custom resource |
| -- | -- | -- |
| Image pull Secret, on Kubernetes and OpenShift | A docker-registry Secret named `iomete-pull-secret` in the data plane namespace and in every namespace in `spec.namespaces` | `spec.docker.imagePullSecrets` set to `[{name: iomete-pull-secret}]` |
| Global pull secret, on OpenShift only | The cluster's global pull secret, `pull-secret` in the `openshift-config` namespace, which every node uses for every pull | Nothing |

[Creating a Data Plane](./install.md#creating-a-data-plane) shows how to create the image pull Secret, and [Adding the Token to the Global Pull Secret](../openshift.md#adding-the-token-to-the-global-pull-secret) on the OpenShift page shows the other route. On hosted control plane clusters, the nodes don't always pull with the global pull secret, so use the image pull Secret there.

The chart doesn't copy the Secret between namespaces, so create it in each one. When IOMETE gives you a new token, replace it as described in [Rotating the Registry Token](./configuration.md#rotating-the-registry-token).

## Cluster Sizing

With the chart defaults of operator 1.1.0 (chart 4.1.0, see [Versions in Each Operator Release](./index.md#versions-in-each-operator-release)), the IOMETE services request **~14 vCPU and ~36 GiB of memory** in the data plane namespace. About 11 GiB of that memory is the `iom-spark-connect-driver` pod, the Spark Connect driver that serves the database explorer's lists of namespaces and tables. Each namespace you list in `spec.namespaces` adds ~1.2 vCPU and ~1.2 GiB for its `prefect-worker` and `spark-proxy-server`.

These figures cover only the IOMETE services. Spark jobs, lakehouses and notebooks need capacity on top of them, and on OpenShift so do the cluster's own workloads. Pods that don't fit stay `Pending` with `Insufficient cpu` or `Insufficient memory`, and the installation doesn't complete.

A few services request most of the CPU:

| Workload | CPU request |
| -- | -- |
| `iom-event-stream`, 2 replicas | 3 vCPU each |
| `iom-identity` | 2 vCPU |
| `prefect-worker-<namespace>` | 1 vCPU |
| `iom-maintenance` | 1 vCPU |
| `iom-event-stream-proxy`, only with `features.eventStream.enabled: true` | 1 vCPU, autoscales to 4 replicas |

Turning on event streams adds `iom-event-stream-proxy`, which takes the data plane namespace to ~15 vCPU and ~37 GiB before it scales out.

### Sizing a Small or Evaluation Cluster

On a small or evaluation cluster, lower those requests in the custom resource `spec`. These values bring the data plane namespace down to ~6 vCPU and ~17 GiB:

```yaml title="Lower requests for a small cluster"
spec:
  services:
    identity:
      resources:
        requests:
          cpu: 500m
          memory: 1000Mi
    maintenance:
      resources:
        requests:
          cpu: 250m
          memory: 500Mi
    eventStream:
      resources:
        papyrus:
          requests:
            cpu: 250m
            memory: 1Gi
        papyrusLoader:
          requests:
            cpu: 250m
            memory: 1Gi
    eventStreamProxy:
      resources:
        requests:
          cpu: 250m
          memory: 1Gi
        limits:
          cpu: 250m
          memory: 1Gi
    sparkConnect:
      driver:
        memory: 1024m
```

`services.sparkConnect.driver.memory` is the Spark Connect driver's heap, and the chart adds 40% overhead on top of it, so `1024m` makes the driver pod request about 1.4 GiB instead of 11 GiB.

The `eventStream` keys match chart 4.1.0. Check the `services.eventStream` values on [Artifact Hub](https://artifacthub.io/packages/helm/iomete/iomete-data-plane-enterprise) when your operator bundles a newer chart. `iom-event-stream-proxy` autoscales, so the chart requires its requests and limits to match for both CPU and memory.

Lower requests leave less headroom under load, so keep the defaults for production.

## PostgreSQL

The data plane stores its metadata in PostgreSQL, and the database must be running and reachable from the cluster before you create the data plane. For production, use a PostgreSQL service that is set up for durability, availability and backups. [Backend Databases](../backend-databases.md) gives CPU, memory and disk guidelines by number of users.

You need:

- **A database user for the IOMETE services,** set in `database.user`.
- **Admin credentials,** set in `database.adminCredentials`. With them, IOMETE creates the databases and users it needs, and every database name starts with `database.prefix`.
- **A fully qualified hostname,** such as `postgresql.iomete-system.svc.cluster.local` for a database inside the cluster. Spark jobs in other namespaces resolve the host from their own namespace, where a short name fails.
- **The database's CA in the Java truststore and in a PEM bundle** if you connect over TLS (`database.ssl.enabled: true`). Services that don't run on Java read the PEM bundle. See [Keeping Credentials in Secrets](./configuration.md#keeping-credentials-in-secrets) and [Custom Java Truststore](../truststore.md).

Keep both passwords in Secrets, as [Keeping Credentials in Secrets](./configuration.md#keeping-credentials-in-secrets) describes.

## Object Storage

The lakehouse keeps its data in object storage. The data plane supports these `storage.type` values:

| `storage.type` | Storage |
| -- | -- |
| `s3_compatible` | S3-compatible storage, such as MinIO, Dell ECS or Apache Ozone |
| `aws_s3` | Amazon S3 |
| `gcs` | Google Cloud Storage |
| `azure_gen1`, `azure_gen2` | Azure Data Lake Storage Gen1 or Gen2 |

Before you create the data plane:

- **Create the bucket** you'll set in `storage.bucketName`. The data plane doesn't create it.
- **Give the endpoint as a fully qualified URL** with its scheme and port, such as `http://minio.iomete-system.svc.cluster.local:9000`. A short host such as `minio` resolves only inside its own namespace, and Spark jobs in the other namespaces fail with `UnknownHostException`.
- **Add the storage CA to both `truststore.jks` and the PEM bundle `ca.crt`, and set `javaTrustStore.caCertFileName`,** if the endpoint uses a certificate from a private CA. Services that don't run on Java, such as `iomete-lakehouse-agent`, read only the PEM bundle. See [Keeping Credentials in Secrets](./configuration.md#keeping-credentials-in-secrets) and [Custom Java Truststore](../truststore.md).

To reach cloud storage through workload identity instead of keys, leave out the keys and put the annotation your cloud uses in `serviceAccount.annotations`, such as `eks.amazonaws.com/role-arn` on Amazon EKS or `iam.gke.io/gcp-service-account` on GKE. The cloud identity must trust `lakehouse-service-account` in the data plane namespace and in every namespace in `spec.namespaces`, and `iomete-data-plane-init` in the data plane namespace, which the init job runs as. On Amazon EKS, add them to the IAM role's trust policy; on GKE, grant them `roles/iam.workloadIdentityUser`; on Azure, add a federated credential for each. Otherwise the init job fails with a `403` when it accesses storage.

With workload identity, the chart runs Spark jobs as `lakehouse-service-account` and creates neither the [restricted Spark identities](../on-prem/install.md#restricted-spark-identities) nor the Spark pod admission policy, because the cloud identity trusts accounts by name. To turn them on, also trust `spark-driver-service-account` and `spark-executor-service-account` in the data plane namespace and in every namespace in `spec.namespaces`, then set `serviceAccount.restrictSparkJobs: true` in the custom resource. This needs Kubernetes 1.32 or later; on an older cluster the chart fails the install.

The storage values for each type are on [Artifact Hub](https://artifacthub.io/packages/helm/iomete/iomete-data-plane-enterprise). To run S3-compatible storage yourself, [Apache Ozone](../ozone-deployment.md) lists what a production Ozone installation needs.

## Namespaces

The data plane runs in the namespace where you create the `IometeDataPlaneEnterprise` resource, such as `iomete-system`. To run Spark workloads in more namespaces, list them in `spec.namespaces`, without repeating the data plane namespace.

The operator doesn't create namespaces, so create the data plane namespace and every namespace you list before you create the data plane:

```shell
kubectl create namespace iomete-system
kubectl create namespace <spark-namespace>
```

On OpenShift, use `oc new-project` instead.

The chart selects these namespaces by name, so they need no IOMETE label. If you apply the [IOMETE Namespaces Communication Policy](../network-policies.md#iomete-namespaces-communication-policy), label each IOMETE namespace with `iomete.com/managed=true`, because that policy selects namespaces by this label.

The chart doesn't copy Secrets between namespaces:

- Create the database credential Secrets in the data plane namespace.
- If you keep the S3-compatible storage key in a Secret, create that Secret in the data plane namespace and in every namespace in `spec.namespaces`, because the compute proxy there reads query results from storage with it.
- Create every image pull Secret in `docker.imagePullSecrets` in the data plane namespace and in every namespace in `spec.namespaces`, because Spark pods there use it to pull images.
- If you enable `javaTrustStore`, create its Secret in every namespace as well.

[Keeping Credentials in Secrets](./configuration.md#keeping-credentials-in-secrets) lists the commands.

## Evaluation-Only Dependencies

:::warning Not for production
The deployments in this section run a single PostgreSQL instance and a single MinIO server inside the cluster, with test credentials. Use them only to try IOMETE. For production, use the PostgreSQL and object storage described above.
:::

To evaluate IOMETE on a cluster without a database or object storage, deploy both inside the data plane namespace:

- **PostgreSQL:** follow [PostgreSQL Deployment](../postgresql-deployment.md). It installs the release `postgresql` in `iomete-system`, so the database host is `postgresql.iomete-system.svc.cluster.local`, and the user is `postgres` with the password you set in its values file.
- **MinIO:** follow [MinIO Deployment](../minio-deployment.md). It runs MinIO with the access key `admin` and the secret key `password`, and the endpoint is `http://minio.iomete-system.svc.cluster.local:9000`. It doesn't create a bucket, so create `lakehouse` from inside the cluster:

  ```shell
  kubectl run mc --namespace iomete-system --rm --attach --restart=Never --image=cgr.dev/chainguard/minio-client \
    --env=MC_HOST_m=http://admin:password@minio:9000 -- mb --ignore-existing m/lakehouse
  ```

The MinIO guide doesn't run under OpenShift's default `restricted-v2` SCC, so on OpenShift bring your own object storage. See [Limitations](../openshift.md#limitations) on the OpenShift page.

[Configuration](./configuration.md#evaluation-example) has a custom resource that matches this setup.
