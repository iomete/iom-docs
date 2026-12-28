---
title: Installing the IOMETE Operator
sidebar_label: Install
description: Install the IOMETE Operator on Kubernetes or Red Hat OpenShift, verify the installation, reach the console and remove the operator.
last_update:
  date: 12/28/2026
  author: Shashank Chaudhary
---

This page takes you from an empty cluster to a running IOMETE console: you install the operator, create a data plane from one custom resource, check that it came up and expose the console to your users. Before you start, prepare the registry access, database, object storage and cluster capacity listed in [Prerequisites](./prerequisites.md).

## Installing on Kubernetes

On Kubernetes, you install the operator from the `install.yaml` file published for each release. You need:

- Kubernetes 1.31 or later, and cluster-admin access to it.
- `kubectl` pointing at that cluster, and Helm to check the installation afterwards.
- Network access to GitHub and to the IOMETE registries, `iomete.azurecr.io` and `iometerelease.azurecr.io`. The operator image comes from `iomete.azurecr.io` and allows anonymous pulls, so the operator needs no image pull Secret. The data plane needs the pull token from your IOMETE license, as described in [Registry Access](./prerequisites.md#registry-access). For a cluster without internet access, see [Air-Gapped Installation](./air-gapped.md).

1. **Apply `install.yaml`.** The [iomete-artifacts repository](https://github.com/iomete/iomete-artifacts/tree/main/iomete-operator) lists the released versions. This example installs 1.1.0; set `OPERATOR_VERSION` to the latest release:

   ```shell
   export OPERATOR_VERSION="1.1.0"

   kubectl apply --filename "https://raw.githubusercontent.com/iomete/iomete-artifacts/main/iomete-operator/${OPERATOR_VERSION}/install.yaml"
   ```

   The file creates the `iomete-operator-system` namespace, the `IometeDataPlaneEnterprise` custom resource definition (CRD), the operator's ServiceAccount and RBAC, its metrics Service and its Deployment, with the operator image pinned by digest. The operator watches `IometeDataPlaneEnterprise` resources in every namespace.

   The `SparkApplication`, `ScheduledSparkApplication` and `DorisCluster` CRDs aren't in the file, because the bundled chart creates them when it installs your first data plane. If your cluster already has them from an earlier installation outside Helm, the chart leaves them alone. If they came from an older IOMETE version, apply the current ones as described in [Upgrading the Spark Operator CRDs](./operations.md#upgrading-the-spark-operator-crds).

2. **Check the operator Deployment.** Wait for it to roll out, then read its log:

   ```shell
   kubectl rollout status deployment/iomete-operator-controller-manager \
     --namespace iomete-operator-system --timeout=5m
   kubectl logs deployment/iomete-operator-controller-manager --namespace iomete-operator-system
   ```

   The operator is ready when the first command prints `deployment "iomete-operator-controller-manager" successfully rolled out`.

Next, [create a data plane](#creating-a-data-plane).

### Raising the Operator's Resource Limits

The operator pod requests 250m CPU and 64Mi of memory and is limited to 1000m CPU and 256Mi, which is enough for one data plane. With one data plane it already uses about 200Mi, so if you run two or more data planes, or the operator becomes slow or restarts with `OOMKilled`, raise its limits in your own copy of `install.yaml`:

1. Download the file of the version you run:

   ```shell
   curl --fail --location --output install.yaml \
     "https://raw.githubusercontent.com/iomete/iomete-artifacts/main/iomete-operator/${OPERATOR_VERSION}/install.yaml"
   ```

2. In the `iomete-operator-controller-manager` Deployment, raise the limits of the `manager` container, for example the memory limit to 512Mi:

   ```yaml
   resources:
     limits:
       cpu: 1000m
       memory: 512Mi
     requests:
       cpu: 250m
       memory: 64Mi
   ```

3. Apply your copy:

   ```shell
   kubectl apply --filename install.yaml
   ```

Every upgrade applies a new `install.yaml` with the default limits, so make the same change in the file of each later release.

On OpenShift, set the limits in the operator's Subscription instead. Open it with `oc edit subscription iomete-operator --namespace openshift-operators` and add `config.resources` under `spec`. OLM replaces the container's whole `resources` block with it, so include the requests too:

```yaml
spec:
  config:
    resources:
      limits:
        cpu: 1000m
        memory: 512Mi
      requests:
        cpu: 250m
        memory: 64Mi
```

## Installing on OpenShift

On Red Hat OpenShift, you install the operator from the software catalog (OperatorHub), and Operator Lifecycle Manager (OLM) keeps it up to date. Follow [Installing with the IOMETE Operator](../openshift.md#installing-with-the-iomete-operator) on the OpenShift page, which covers the supported versions, the `stable` channel and update approval. Then come back to [create a data plane](#creating-a-data-plane). The commands on this page work the same with `oc`.

## Creating a Data Plane

You describe a data plane in an `IometeDataPlaneEnterprise` resource. Its `spec` takes the values of the `iomete-data-plane-enterprise` Helm chart, listed on [Artifact Hub](https://artifacthub.io/packages/helm/iomete/iomete-data-plane-enterprise) (for the chart version of each operator release, see [Versions in Each Operator Release](./index.md#versions-in-each-operator-release)). The minimal resource below installs a data plane in the `iomete-system` namespace. For a complete example and the values the operator sets for you, see [Configuration](./configuration.md).

1. **Create the registry pull Secret** in the data plane namespace you created in [Namespaces](./prerequisites.md#namespaces), unless you added the token to the OpenShift global pull secret as described in [Adding the Token to the Global Pull Secret](../openshift.md#adding-the-token-to-the-global-pull-secret). In that case, skip this step and leave `docker` out of the resource below. The Secret holds the pull token that comes with your IOMETE license. Read the token first. Paste it and press Enter: `read -rs` shows no prompt and doesn't echo the token, so it stays out of your shell history:

   ```shell
   read -rs IOMETE_REGISTRY_TOKEN
   ```

   Then create the Secret in the data plane namespace and in every namespace you list in `spec.namespaces`, because Spark pods there pull their images with it, and remove the token from the shell. Leave out `<spark-namespace>` if you list none:

   ```shell
   for namespace in iomete-system <spark-namespace>; do
     kubectl create secret docker-registry iomete-pull-secret --namespace "$namespace" \
       --docker-server=iometerelease.azurecr.io --docker-username=customer-licensed \
       --docker-password="$IOMETE_REGISTRY_TOKEN"
   done
   unset IOMETE_REGISTRY_TOKEN
   ```

2. **Create the credential Secrets** in the same namespace. Anyone who can read the custom resource can read the values in it, so keep passwords and keys in Secrets and reference them from the resource:

   ```shell
   kubectl create secret generic iomete-db-credentials --namespace iomete-system \
     --from-literal=password='<database-user-password>'
   kubectl create secret generic iomete-db-admin-credentials --namespace iomete-system \
     --from-literal=password='<database-admin-password>'
   kubectl create secret generic iomete-s3-credentials --namespace iomete-system \
     --from-literal=secret-key='<storage-secret-key>'
   ```

   The admin credentials create the IOMETE databases, and the services use the user credentials at runtime. `iomete-s3-credentials` is only for S3-compatible storage with access keys, so skip it for Amazon S3 with an IAM role. If you create it, also create it, with the same name and key, in every namespace you list in `spec.namespaces`, because the compute proxy there reads query results from storage with it.

3. **Write the custom resource.** Save this as `data-plane.yaml`:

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
     docker:
       imagePullSecrets:
         - name: iomete-pull-secret
   ```

   Replace:

   - `<temporary-password>`: the first password of the `admin` user. It stays in the resource because the chart can't read it from a Secret, and anyone who can read the resource can read it until you change the password in the console, as described in [Signing In for the First Time](#signing-in-for-the-first-time).
   - `<postgresql-host>`, `<database-user>` and `<database-admin-user>`: your PostgreSQL server and its two users.
   - `<bucket>`, `<s3-endpoint-url>` and `<storage-access-key>`: your object storage bucket, which must already exist, its endpoint and access key.

   Use fully qualified hostnames for the database and the storage endpoint, such as `postgresql.iomete-system.svc.cluster.local`, and give the endpoint as a URL with its scheme and port, such as `http://minio.iomete-system.svc.cluster.local:9000`. Spark jobs in the namespaces under `spec.namespaces` resolve these names from their own namespace, so a short name such as `minio` fails there with `UnknownHostException`.

   This storage block fits S3-compatible storage (`s3_compatible`) and Dell ECS (`dell_ecs`). For Amazon S3, see [Complete Example](./configuration.md#complete-example), which also sets the `cloud` values Amazon S3 needs. For Google Cloud Storage or Azure, see the `storage` values on [Artifact Hub](https://artifacthub.io/packages/helm/iomete/iomete-data-plane-enterprise).

4. **Apply the resource:**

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

   `Deployed=True` means Helm installed the release. If `ReleaseFailed` is `True`, its message holds the Helm error. When that message says `job iomete-data-plane-init failed`, the cause is in the job's log:

   ```shell
   kubectl logs job/iomete-data-plane-init --namespace iomete-system
   ```

   Fix the custom resource and apply it again. You don't need to delete anything first, because the operator retries the install by itself. For the events and the operator's view, run `kubectl describe iometedataplaneenterprise iomete --namespace iomete-system` and read the operator log.

2. **Check the Helm release:**

   ```shell
   helm list --namespace iomete-system
   ```

   The `iomete` release shows the status `deployed`. A first install usually moves to revision 2 within two minutes, which is expected. While that upgrade runs, the release is `pending-upgrade` and `helm list` doesn't show it; `helm list --all --namespace iomete-system` does. A reinstall that reuses the Secrets a previous install left can stay at revision 1.

3. **Check the pods.** `deployed` means Helm finished, not that the workloads are healthy. Wait for every pod that hasn't completed:

   ```shell
   kubectl get pods --namespace iomete-system
   kubectl wait --for=condition=Ready pod --all --field-selector=status.phase!=Succeeded,status.phase!=Failed \
     --namespace iomete-system --timeout=10m
   ```

   Run the same two commands with `--namespace <spark-namespace>` for every namespace in `spec.namespaces`, where `prefect-worker-<namespace>` and `spark-proxy-server-<namespace>` run. If a wait times out, the pods it names aren't ready and the installation is incomplete. If it reports `NotFound` for a pod, a rollout replaced that pod while the command ran, so run it again. A few pods can restart once while the services they depend on start.

   Look at all of them, not only the `iom-*` services: the data plane also runs `iomete-lakehouse-agent`, `metastore`, `prefect-server`, `prefect-worker-*`, `spark-history`, `spark-operator*`, `spark-proxy-server-*`, `typesense`, and an `iomete-data-plane-init` job that must reach `Completed`. An `Error` pod of `iomete-data-plane-init` next to a `Completed` one is an attempt that failed and was retried, and it does no harm.

   Pods that stay `Pending` with `Insufficient cpu` or `Insufficient memory` mean the cluster is too small; see [Prerequisites](./prerequisites.md).

## Accessing the Console

The chart creates no Ingress, Route or Istio VirtualService, so nobody outside the cluster can reach the console until you expose it. Users reach the console, the REST API and JDBC clients through the `iom-gateway` Service in the data plane namespace, on port 80, named `http`. Point your ingress at that Service and terminate HTTPS there.

The entry point must serve HTTPS, because the chart's `ingress.httpsEnabled` value, `true` by default, makes the gateway build redirect and sign-in callback URLs with `https` and port 443. To serve the console over plain HTTP on any hostname other than `localhost`, also set `ingress.httpsEnabled: false` in the custom resource `spec`. Otherwise sign-in sends the browser to HTTPS URLs that nothing serves.

On OpenShift, create a Route instead, as described in [Accessing the Console](../openshift.md#accessing-the-console) on the OpenShift page.

### Trying the Console Without an Ingress

To check a new installation before you set up an ingress, forward a local port to the gateway:

```shell
kubectl port-forward svc/iom-gateway 8080:80 --namespace iomete-system
```

Then open `http://localhost:8080`. When the host is `localhost` or `127.0.0.1`, the gateway builds its URLs from the request, so this works over plain HTTP without changing `ingress.httpsEnabled`. Use it only for testing, because the forward stops when you close the command or the gateway pod restarts.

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
  annotations:
    nginx.ingress.kubernetes.io/proxy-read-timeout: "3600"
    nginx.ingress.kubernetes.io/proxy-send-timeout: "3600"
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

Replace `<ingress-class>` with your controller's IngressClass, `<iomete.example.com>` with the console hostname and `<tls-secret>` with a TLS Secret in `iomete-system` that holds the certificate for that hostname. ingress-nginx ends a request that gets no response within 60 seconds, so longer queries fail with `504 Gateway Timeout`, and the two annotations raise that to an hour. Keep them above your longest query and at least the larger of `services.gateway.logDownloadTimeout` and `services.gateway.crossPlaneTimeout`, 300 seconds by default, or with another controller, set its equivalent timeout instead. See [Setting Load Balancer Timeouts](../configure-ingress.md#setting-load-balancer-timeouts). Then apply the Ingress:

```shell
kubectl apply --filename iomete-ingress.yaml
```

### DNS, Certificates and Network Policies

- **DNS.** Create a DNS record that points the console hostname at your ingress. For Istio, see [Configure Custom DNS](../configure-custom-dns.md).
- **Private CA.** If the certificate comes from a private CA, add the CA as described in [Custom Java Truststore](../truststore.md), and put the values that page sets in the custom resource `spec` rather than a Helm values file. If you enable the MCP server, also set `services.mcpServer.urls.public` to the console URL.
- **Network policies.** If you turn on the chart's [Control Plane Policy](../network-policies.md#control-plane-policy) and your ingress controller runs in a namespace outside its default `ingressNamespaces` list, add that namespace first, or the console and API become unreachable.

### Signing In for the First Time

Open `https://<iomete.example.com>` and sign in with the `adminUser.username` and `temporaryPassword` from the custom resource. The console doesn't ask you to choose a new password, and the temporary one stays readable in the custom resource, so change it right away:

1. Open the user menu and click **Admin Portal**.
2. Under **IAM**, click **Users** and select the administrator.
3. Open the user actions menu and click **Reset password**.
4. Enter the new password twice, turn off **Temporary password** and click **Save**.

IOMETE reads `temporaryPassword` only to create the administrator when that user doesn't exist yet, so once you've changed the password, the value in the custom resource no longer signs anyone in.

## Removing the Operator

:::warning Delete the data planes first
Removing the operator with `install.yaml` deletes the `IometeDataPlaneEnterprise` CRD, and with it every `IometeDataPlaneEnterprise` resource still on the cluster. The operator shuts down at the same time, so each of those data planes may be uninstalled, or left running with its resource stuck in `Terminating`. Delete every data plane while the operator is still running, and remove the operator only when none is left.
:::

Deleting a data plane deletes its Helm release, so IOMETE goes down. Follow [Uninstalling](./operations.md#uninstalling) in Operations: it covers saving the encryption key, deleting the data planes, removing the operator on Kubernetes and OpenShift, and what to do when a data plane is stuck deleting. [What Uninstalling Keeps](./operations.md#what-uninstalling-keeps) lists the objects left behind before you reinstall into the same namespace.
