---
title: Installing the IOMETE Operator
sidebar_label: Install
description: Install the IOMETE Operator on Kubernetes or Red Hat OpenShift, verify the installation, reach the console and remove the operator.
last_update:
  date: 12/08/2026
  author: Abhishek Pathania
---

This page takes you from an empty cluster to a running IOMETE console: you install the operator, create a data plane from one custom resource, check that it came up and expose the console to your users. Before you start, prepare the database, object storage and cluster capacity listed in [Prerequisites](./prerequisites.md).

## Installing on Kubernetes

On Kubernetes, you install the operator from the `install.yaml` file published for each release. You need:

- Kubernetes 1.31 or later, and cluster-admin access to it.
- `kubectl` pointing at that cluster, and Helm to check the installation afterwards.
- Network access to GitHub and to the IOMETE registry, `iomete.azurecr.io`. The operator image allows anonymous pulls, so the operator needs no image pull Secret. For a cluster without internet access, see [Air-Gapped Installation](./air-gapped.md).

1. **Apply `install.yaml`.** The [iomete-artifacts repository](https://github.com/iomete/iomete-artifacts/tree/main/iomete-operator) lists the released versions. This example installs 1.0.0:

   ```shell
   export OPERATOR_VERSION="1.0.0"

   kubectl apply --filename "https://raw.githubusercontent.com/iomete/iomete-artifacts/main/iomete-operator/${OPERATOR_VERSION}/install.yaml"
   ```

   The file creates the `iomete-operator-system` namespace, the `IometeDataPlaneEnterprise` custom resource definition (CRD), the operator's ServiceAccount and RBAC, its metrics Service and its Deployment, with the operator image pinned by digest. The operator watches `IometeDataPlaneEnterprise` resources in every namespace. The `SparkApplication`, `ScheduledSparkApplication` and `DorisCluster` CRDs aren't in the file, because the bundled chart creates them when it installs your first data plane. If your cluster already has them from an earlier installation outside Helm, the chart leaves them alone.

2. **Check the operator Deployment.** Wait for it to roll out, then read its log:

   ```shell
   kubectl rollout status deployment/iomete-operator-controller-manager \
     --namespace iomete-operator-system --timeout=5m
   kubectl logs deployment/iomete-operator-controller-manager --namespace iomete-operator-system
   ```

   The operator is ready when the first command prints `deployment "iomete-operator-controller-manager" successfully rolled out`.

Next, [create a data plane](#creating-a-data-plane).

### Raising the Operator's Resource Limits

The operator pod requests 250m CPU and 64Mi of memory and is limited to 1000m CPU and 256Mi, which is enough for one data plane. If you run many data planes and the operator becomes slow or restarts with `OOMKilled`, raise its limits in your own copy of `install.yaml`:

1. Download the file of the version you run:

   ```shell
   curl --fail --location --output install.yaml \
     "https://raw.githubusercontent.com/iomete/iomete-artifacts/main/iomete-operator/${OPERATOR_VERSION}/install.yaml"
   ```

2. In the `iomete-operator-controller-manager` Deployment, raise the limits of the `manager` container:

   ```yaml
   resources:
     limits:
       cpu: 1000m
       memory: 256Mi
     requests:
       cpu: 250m
       memory: 64Mi
   ```

3. Apply your copy:

   ```shell
   kubectl apply --filename install.yaml
   ```

Every upgrade applies a new `install.yaml` with the default limits, so make the same change in the file of each later release. On OpenShift, set the limits in `spec.config.resources` of the operator's Subscription instead.

## Installing on OpenShift

On Red Hat OpenShift, you install the operator from the software catalog (OperatorHub), and Operator Lifecycle Manager (OLM) keeps it up to date. Follow [Installing with the IOMETE Operator](../openshift.md#installing-with-the-iomete-operator) on the OpenShift page, which covers the supported versions, the `stable` channel and update approval. Then come back to [create a data plane](#creating-a-data-plane). The commands on this page work the same with `oc`.

## Creating a Data Plane

You describe a data plane in an `IometeDataPlaneEnterprise` resource. Its `spec` takes the values of the `iomete-data-plane-enterprise` Helm chart, listed on [Artifact Hub](https://artifacthub.io/packages/helm/iomete/iomete-data-plane-enterprise) (operator 1.0.0 bundles chart 4.0.3). The minimal resource below installs a data plane in the `iomete-system` namespace. For a complete example and the values the operator sets for you, see [Configuration](./configuration.md).

1. **Create the namespace and the credential Secrets.** Anyone who can read the custom resource can read the values in it, so keep passwords and keys in Secrets in the data plane namespace and reference them from the resource:

   ```shell
   kubectl create namespace iomete-system
   kubectl create secret generic iomete-db-credentials --namespace iomete-system \
     --from-literal=password='<database-user-password>'
   kubectl create secret generic iomete-db-admin-credentials --namespace iomete-system \
     --from-literal=password='<database-admin-password>'
   kubectl create secret generic iomete-s3-credentials --namespace iomete-system \
     --from-literal=secret-key='<storage-secret-key>'
   ```

   The admin credentials create the IOMETE databases, and the services use the user credentials at runtime. The operator doesn't create namespaces, so also create every namespace you list in `spec.namespaces`.

2. **Write the custom resource.** Save this as `data-plane.yaml`:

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
       email: admin@example.com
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
     storage:
       type: s3_compatible
       bucketName: <bucket>
       s3CompatibleSettings:
         endpoint: <s3-endpoint-url>
         accessKey: <storage-access-key>
         secretKeySecret:
           name: iomete-s3-credentials
           key: secret-key
   ```

   Replace:

   - `<temporary-password>`: the first password of the `admin` user. It stays in the resource because the chart can't read it from a Secret, and it's valid only until the administrator changes it at first sign-in.
   - `<postgresql-host>`, `<database-user>` and `<database-admin-user>`: your PostgreSQL server and its two users.
   - `<bucket>`, `<s3-endpoint-url>` and `<storage-access-key>`: your object storage bucket, which must already exist, its endpoint and access key.

   Use fully qualified hostnames for the database and the storage endpoint, such as `postgresql.iomete-system.svc.cluster.local`, and give the endpoint as a URL with its scheme and port, such as `http://minio.iomete-system.svc.cluster.local:9000`. Spark jobs in the namespaces under `spec.namespaces` resolve these names from their own namespace, so a short name such as `minio` fails there with `UnknownHostException`. This storage block fits S3-compatible storage (`s3_compatible`) and Dell ECS (`dell_ecs`). For AWS S3, Google Cloud Storage or Azure, see the `storage` values on [Artifact Hub](https://artifacthub.io/packages/helm/iomete/iomete-data-plane-enterprise).

3. **Apply the resource:**

   ```shell
   kubectl apply --filename data-plane.yaml
   ```

   The operator installs the bundled chart as a Helm release with the same name as the resource, `iomete`, in the `iomete-system` namespace.

## Verifying the Installation

The commands below use the `iomete` resource in `iomete-system`, so replace both if you chose other names.

1. **Check the custom resource.** Print its conditions:

   ```shell
   kubectl get iometedataplaneenterprise iomete --namespace iomete-system \
     --output=jsonpath='{range .status.conditions[*]}{.type}={.status}: {.message}{"\n"}{end}'
   ```

   `Deployed=True` means Helm installed the release. If `ReleaseFailed` is `True`, its message holds the Helm error. For the events and the operator's view, run `kubectl describe iometedataplaneenterprise iomete --namespace iomete-system` and read the operator log.

2. **Check the Helm release:**

   ```shell
   helm list --namespace iomete-system
   ```

   The `iomete` release shows the status `deployed`. A new install moves to revision 2 right after the first, which is expected.

3. **Check the pods.** `deployed` means Helm finished, not that the workloads are healthy. Wait for every pod that hasn't completed:

   ```shell
   kubectl get pods --namespace iomete-system
   kubectl wait --for=condition=Ready pod --all --field-selector=status.phase!=Succeeded \
     --namespace iomete-system --timeout=10m
   ```

   If the wait times out, the pods it names aren't ready and the installation is incomplete. A few pods can restart once while the services they depend on start. Look at all of them, not only the `iom-*` services: the data plane also runs `iomete-lakehouse-agent`, `metastore`, `prefect-server`, `prefect-worker-*`, `spark-history`, `spark-operator*`, `spark-proxy-server-*`, `typesense`, and an `iomete-data-plane-init` job that must reach `Completed`. Pods that stay `Pending` with `Insufficient cpu` or `Insufficient memory` mean the cluster is too small; see [Prerequisites](./prerequisites.md).

## Accessing the Console

The chart creates no Ingress, Route or Istio VirtualService, so nobody outside the cluster can reach the console until you expose it. Users reach the console, the REST API and JDBC clients through the `iom-gateway` Service in the data plane namespace, on port 80, named `http`. Point your ingress at that Service and terminate HTTPS there.

The entry point must serve HTTPS, because the chart's `ingress.httpsEnabled` value, `true` by default, makes the gateway build redirect and sign-in callback URLs with `https` and port 443. Serve the console over plain HTTP only if you also set `ingress.httpsEnabled: false` in the custom resource `spec`. Otherwise sign-in sends the browser to HTTPS URLs that nothing serves.

On OpenShift, create a Route instead, as described in [Accessing the Console](../openshift.md#accessing-the-console) on the OpenShift page.

### Using Istio

Follow [Configure Ingress](../configure-ingress.md) to install Istio and apply its gateway. Its VirtualService routes to `iom-gateway.iomete-system.svc.cluster.local`, so change that host if your data plane runs in another namespace.

### Using a Kubernetes Ingress

With an Ingress controller such as ingress-nginx or Traefik, create an Ingress for the gateway:

```yaml title="iomete-ingress.yaml"
apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: iomete
  namespace: iomete-system
spec:
  ingressClassName: <ingress-class>
  tls:
    - hosts:
        - <iomete.example.com>
      secretName: <tls-secret>
  rules:
    - host: <iomete.example.com>
      http:
        paths:
          - path: /
            pathType: Prefix
            backend:
              service:
                name: iom-gateway
                port:
                  number: 80
```

Replace `<ingress-class>` with your controller's IngressClass, `<iomete.example.com>` with the console hostname and `<tls-secret>` with a TLS Secret in `iomete-system` that holds the certificate for that hostname. Then apply it:

```shell
kubectl apply --filename iomete-ingress.yaml
```

### DNS, Certificates and Network Policies

- **DNS.** Create a DNS record that points the console hostname at your ingress. For Istio, see [Configure Custom DNS](../configure-custom-dns.md).
- **Private CA.** If the certificate comes from a private CA, add the CA as described in [Custom Java Truststore](../truststore.md), and put the values that page sets in the custom resource `spec` rather than a Helm values file. If you enable the MCP server, also set `services.mcpServer.urls.public` to the console URL.
- **Network policies.** If you turn on the chart's [Control Plane Policy](../network-policies.md#control-plane-policy) and your ingress controller runs in a namespace outside its default `ingressNamespaces` list, add that namespace first, or the console and API become unreachable.

Open `https://<iomete.example.com>` and sign in with the `adminUser.username` and `temporaryPassword` from the custom resource. IOMETE asks you to choose a new password at first sign-in.

## Removing the Operator

:::warning Delete the data planes first
Deleting the `IometeDataPlaneEnterprise` CRD deletes every `IometeDataPlaneEnterprise` resource still on the cluster, and with it the data plane it manages. Removing the operator with `install.yaml` deletes the CRD, so delete every data plane while the operator is still running, and remove the operator only when none is left.
:::

Deleting a data plane deletes its Helm release, so IOMETE goes down. If you plan to reinstall against the same database, read [Uninstalling](./operations.md#uninstalling) in Operations before you delete anything.

1. **Delete every data plane.** The operator must uninstall each Helm release before the custom resource can go away:

   ```shell
   kubectl delete iometedataplaneenterprise --all --all-namespaces
   ```

2. **Wait until no data plane is left.** Repeat this until it finds no resources:

   ```shell
   kubectl get iometedataplaneenterprises --all-namespaces
   ```

3. **Remove the operator.** On Kubernetes, delete the `install.yaml` of the version you run, or your own copy if you changed it:

   ```shell
   export OPERATOR_VERSION="<version>"

   kubectl delete --filename "https://raw.githubusercontent.com/iomete/iomete-artifacts/main/iomete-operator/${OPERATOR_VERSION}/install.yaml"
   ```

   This removes the operator Deployment, its RBAC, the `iomete-operator-system` namespace and the `IometeDataPlaneEnterprise` CRD.

   On OpenShift, delete the operator's Subscription and ClusterServiceVersion:

   ```shell
   CSV=$(oc get subscription iomete-operator --namespace openshift-operators --output=jsonpath='{.status.installedCSV}')
   oc delete subscription iomete-operator --namespace openshift-operators
   oc delete csv "$CSV" --namespace openshift-operators
   ```

   OLM leaves the CRD in place. Delete it once no data plane is left:

   ```shell
   oc delete crd iometedataplaneenterprises.charts.iomete.com
   ```

If you removed the operator before its data planes, their custom resources stay in `Terminating`, because each one waits for the operator to uninstall its Helm release. On OpenShift, where the CRD stays, install the operator again and the deletion completes. After a `kubectl delete` of `install.yaml`, the CRD is stuck in `Terminating` too, so remove the finalizer from each resource:

```shell
kubectl patch iometedataplaneenterprise <name> --namespace <namespace> \
  --type=merge -p '{"metadata":{"finalizers":null}}'
```

This deletes only the custom resource. The Helm release and everything it created stay on the cluster, so find the release with `helm list --namespace <namespace>` and remove it with `helm uninstall <release> --namespace <namespace>`.

Removing the data planes and the operator leaves some objects behind, such as Secrets, the event stream's PersistentVolumeClaims and the Spark CRDs. See [What Uninstalling Keeps](./operations.md#what-uninstalling-keeps) before you reinstall into the same namespace.
