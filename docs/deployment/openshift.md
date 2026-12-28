---
title: Deploying IOMETE on Red Hat OpenShift
sidebar_label: Red Hat OpenShift
description: Install IOMETE Data Plane Enterprise on Red Hat OpenShift 4.18 and later with the IOMETE Operator or Helm, validated on 4.22 and 5.0 with IOMETE Operator 1.1.0.
last_update:
  date: 12/11/2026
  author: Abhishek Pathania
---

:::info Red Hat OpenShift
IOMETE Data Plane Enterprise is supported on Red Hat OpenShift 4.18 and later, validated on 4.22 and 5.0 with IOMETE Operator 1.1.0. IOMETE Operator is certified on the [Red Hat Ecosystem Catalog](https://catalog.redhat.com/en/software/container-stacks/detail/69fa4dafbbd551bf132c144e), which lists the certified operator versions.
:::

IOMETE ships as an operator in the OpenShift software catalog. Every IOMETE pod runs under OpenShift's default `restricted-v2` security context constraint (SCC) with a user ID that OpenShift assigns, so no additional SCCs are needed.

For how the operator works and the platforms it supports, see the [IOMETE Operator overview](./operator/index.md).

## Supported Versions

IOMETE supports these versions on OpenShift:

| Component | Supported versions |
| -- | -- |
| Red Hat OpenShift Container Platform | 4.18 and later, validated on 4.22 and 5.0 with IOMETE Operator 1.1.0 |
| IOMETE Operator | 1.0.0 and later |
| IOMETE Data Plane Enterprise (Helm installs) | 4.0.3 and later |
| Node architecture | amd64 (x86_64) and arm64 (AArch64). IBM Z (s390x) and IBM Power (ppc64le) aren't supported |

## Prerequisites

- An OpenShift 4.18 or later cluster, and `oc` logged in to it. The IOMETE services request ~14 vCPU and ~36 GiB of memory in the data plane project; see [Prerequisites](./operator/prerequisites.md#cluster-sizing) for the breakdown. OpenShift's own workloads, lakehouses, Spark jobs and notebooks need capacity on top of that.
- Cluster-admin access.
- An IOMETE license. It includes the pull token for the license-gated registry `iometerelease.azurecr.io`, where the data plane images come from. The operator installs without it, but data plane pods fail with `ErrImagePull` until the cluster has it. See [Registry Access](./operator/prerequisites.md#registry-access). The software catalog lists it as **IOMETE License** under the operator's valid subscriptions.
- The Helm CLI, which the verification step uses to check the release.
- A PostgreSQL database and supported object storage, both reachable from the cluster.

## Installing with the IOMETE Operator

The operator installs the data plane from a single custom resource, and Operator Lifecycle Manager (OLM) keeps the operator up to date.

1. **Install the operator.** In the web console, open **Ecosystem** > **Software Catalog** (**Operators** > **OperatorHub** on OpenShift 4.18 and 4.19) and search for **IOMETE Operator**. Install it from the `stable` channel with **All namespaces on the cluster** selected. The operator runs in `openshift-operators`. Don't install the 0.0.x versions on the `alpha` channel.

   To install from the CLI instead, apply this Subscription:

   ```yaml
   apiVersion: operators.coreos.com/v1alpha1
   kind: Subscription
   metadata:
     name: iomete-operator
     namespace: openshift-operators
   spec:
     channel: stable
     name: iomete-operator
     source: certified-operators
     sourceNamespace: openshift-marketplace
     installPlanApproval: Manual
   ```

   With `installPlanApproval: Manual`, OLM waits for your approval before it installs anything, including this first install. Approve the InstallPlan for the `iomete-operator.v<version>` you're installing:

   ```shell
   oc get installplan --namespace openshift-operators
   oc patch installplan <install-plan> --namespace openshift-operators \
     --type merge -p '{"spec":{"approved":true}}'
   ```

   To install a specific version rather than the newest in the channel, also set `startingCSV: iomete-operator.v<version>` in the Subscription.

   The install is done when the operator's ClusterServiceVersion reports `Succeeded`. It can take a minute to appear:

   ```shell
   oc get csv --namespace openshift-operators
   ```

   An operator release can bundle a newer chart version, and then an operator update also upgrades the data plane. Keep the update approval on **Manual** for production and approve each update after reading the release notes, as described in [Upgrading on OpenShift](./operator/operations.md#upgrading-on-openshift). In the web console, select **Manual** under **Update approval** on the install page.

2. **Give the cluster the registry token.** Either add it to the global pull secret, as described in [Adding the Token to the Global Pull Secret](#adding-the-token-to-the-global-pull-secret), or create the `iomete-pull-secret` Secret in the next step.

3. **Create the data plane.** Create the data plane project first with `oc new-project iomete-system`, as described in [Namespaces](./operator/prerequisites.md#namespaces). Then follow [Creating a Data Plane](./operator/install.md#creating-a-data-plane) in the operator guide. Its commands work the same with `oc`.

4. **Verify the installation.** Check the custom resource, the Helm release and the pods as described in [Verifying the Installation](./operator/install.md#verifying-the-installation).

Once the pods are up, give users access with a Route, as shown in [Accessing the Console](#accessing-the-console). To remove the operator later, see [Removing the Operator](./operator/install.md#removing-the-operator).

### Adding the Token to the Global Pull Secret

Every node pulls images with the cluster's global pull secret, `pull-secret` in the `openshift-config` namespace. Add the IOMETE registry to it, and every IOMETE pod in every project can pull the data plane images, with no `iomete-pull-secret` and no `docker.imagePullSecrets` in the custom resource. On hosted control plane clusters, the nodes don't always pull with this secret, so create `iomete-pull-secret` there instead.

1. **Add the token to a copy of the secret.** Read the pull token from your IOMETE license first. Paste it and press Enter: `read -rs` shows no prompt and doesn't echo the token, so it stays out of your shell history:

   ```shell
   read -rs IOMETE_REGISTRY_TOKEN
   ```

   Then copy the secret into a file that only you can read, and add the entry for `iometerelease.azurecr.io` to it. `oc registry login` keeps the other entries:

   ```shell
   PULL_SECRET=$(mktemp)
   oc get secret/pull-secret --namespace openshift-config \
     --template='{{index .data ".dockerconfigjson" | base64decode}}' > "$PULL_SECRET"
   oc registry login --registry=iometerelease.azurecr.io \
     --auth-basic="customer-licensed:$IOMETE_REGISTRY_TOKEN" --to="$PULL_SECRET"
   unset IOMETE_REGISTRY_TOKEN
   ```

2. **Check the token.** `oc registry login` saves a wrong token without complaint, and a typo would only show up later as `ErrImagePull`. Read an IOMETE image with the copy:

   ```shell
   oc image info iometerelease.azurecr.io/iomete/iom-core:4.1.0 \
     --registry-config="$PULL_SECRET" --filter-by-os=linux/amd64
   ```

   The command prints the image's digest and layers. If it reports `unauthorized`, run step 1 again with the right token. The file holds every registry credential of the cluster, so if you stop here, delete it with `rm "$PULL_SECRET"`.

3. **Update the cluster's secret** and delete the copy:

   ```shell
   oc set data secret/pull-secret --namespace openshift-config \
     --from-file=.dockerconfigjson="$PULL_SECRET"
   rm "$PULL_SECRET"
   ```

   The update rolls out to every node, which can take several minutes, and pulls from `iometerelease.azurecr.io` fail on a node until it has the update.

To replace the token later, follow the same steps with the new one.

## Installing with Helm

Alternatively, install with Helm by following the [On-Premises Deployment Guide](./on-prem/install.md). Set the additional Spark versions that operator 1.1.0 uses in your values file, because their images run as the arbitrary user ID that OpenShift assigns, and the chart's own list also includes `4.1.3-v3`, which doesn't. [Versions in Each Operator Release](./operator/index.md#versions-in-each-operator-release) lists them for each release:

```yaml title="data-plane-values.yaml"
docker:
  additionalSparkVersions:
    - 3.5.9-v1
```

Chart 4.1.0 already defaults to Spark `4.2.1-v1`, so `docker.defaultSparkVersion` needs no override. With chart 4.0.3, also set `docker.defaultSparkVersion: 4.2.1-v1`. From 4.2.0, private domains need newer versions than these. See [Private Domain Requirements](./on-prem/install.md#private-domain-requirements).

Set `platform: openshift` when you render the chart without cluster access, such as with `helm template` or [Argo CD](./argocd.md). Skip the guide's Istio step and expose the console with a Route instead.

## Accessing the Console

The chart doesn't expose the console, so create an edge Route to the gateway. The OpenShift router terminates HTTPS and redirects plain HTTP requests to HTTPS:

```shell
oc create route edge iomete --service=iom-gateway --port=http --insecure-policy=Redirect --namespace iomete-system
```

By default, the router ends a request that gets no response within 30 seconds, so longer queries fail with `504 Gateway Timeout`. Raise the timeout on the Route above your longest query:

```shell
oc annotate route iomete --namespace iomete-system haproxy.router.openshift.io/timeout=1h
```

On a cloud provider, the load balancer in front of the router has its own idle timeout, so raise that too. On AWS, the Classic Load Balancer closes idle connections after 60 seconds unless you set `spec.endpointPublishingStrategy.loadBalancer.providerParameters.aws.classicLoadBalancer.connectionIdleTimeout` on the IngressController.

Then print the console URL:

```shell
echo "https://$(oc get route iomete --namespace iomete-system --output=jsonpath='{.spec.host}')"
```

The Route uses the cluster's default ingress certificate, which browsers don't trust unless your administrator replaced it. For your own hostname and certificate, add `--hostname`, `--cert` and `--key` to the `oc create route` command, plus `--ca-cert` with the intermediate certificates if your certificate has any, and create a DNS record that points the hostname at the router. If the certificate comes from a private CA, or you enable the MCP server with the default certificate, add the CA as described in [Custom Java Truststore](./truststore.md). The MCP server also needs `services.mcpServer.urls.public` set to the Route URL.

This Route serves the console, the REST API and JDBC clients, but not Arrow Flight or Spark Connect clients. To connect those, see [Connecting Arrow Flight and Spark Connect Clients](#connecting-arrow-flight-and-spark-connect-clients).

### Connecting Arrow Flight and Spark Connect Clients

Arrow Flight and Spark Connect clients use gRPC, which needs HTTP/2. The OpenShift router offers HTTP/2 only when it's enabled and the Route has its own certificate. The cluster's default ingress certificate never qualifies.

1. **Enable HTTP/2 on the router.** This applies to every Route that has its own certificate and restarts the router pods, so agree it with your cluster administrator:

   ```shell
   oc annotate ingresses.config/cluster ingress.operator.openshift.io/default-enable-http2=true
   ```

2. **Give the Route its own hostname and certificate.** Delete the Route you created above, create it again with `--hostname`, `--cert` and `--key`, then set the timeout again:

   ```shell
   oc delete route iomete --namespace iomete-system
   oc create route edge iomete --service=iom-gateway --port=http --insecure-policy=Redirect \
     --hostname=<iomete.example.com> --cert=<tls.crt> --key=<tls.key> --namespace iomete-system
   oc annotate route iomete --namespace iomete-system haproxy.router.openshift.io/timeout=1h
   ```

   Don't use this certificate on any other Route. When two Routes share a certificate, the router turns HTTP/2 off for both, so a wildcard certificate reused across Routes breaks these clients.

3. **Connect on port 443.** The connection strings the console shows already include it. Clients must trust the certificate's CA. gRPC clients don't read the browser's trust store, so if the CA is private, add it to each client.

## Limitations

- Doris compute isn't supported on OpenShift. Leave `features.doris.enabled` off, which is the default.
- Lakehouses and Spark jobs use EmptyDir volumes by default on OpenShift, and Host Path volumes are rejected. For large shuffle or spill data, attach an [On-Demand PVC volume](/user-guide/volumes#on-demand-pvc).
- The [MinIO](./minio-deployment.md) and [Apache Ozone](./ozone-deployment.md) installation guides don't run under `restricted-v2`. Bring your own PostgreSQL database and object storage.

## Known Issues

### SQL Doesn't Reach a Restarted Lakehouse

After a lakehouse restarts, SQL queries to it can hang and end with `504 Gateway Timeout`. Restart `spark-proxy-server-<namespace>` in the lakehouse's namespace, and queries reach it again:

```shell
kubectl rollout restart deployment/spark-proxy-server-<namespace> --namespace <namespace>
```
