---
title: Encrypting Traffic Between IOMETE Services
sidebar_label: Encryption in Transit
description: Encrypt traffic between IOMETE services and Spark pods with Istio ambient mode.
last_update:
  date: 12/29/2026
  author: maksym-iomete
---

You can encrypt the traffic between IOMETE services with [Istio ambient mode](https://istio.io/latest/docs/ambient/overview/). Istio runs a small agent on each node that encrypts connections between pods.

## What Gets Encrypted

| Traffic | Encrypted? |
| --- | --- |
| Between IOMETE services and Spark pods | Yes, with this setup |
| From an Istio ingress gateway to IOMETE | Yes, with this setup |
| From users to your ingress | Yes, with [your ingress certificate](./configure-ingress.md) |
| To your database, object storage, LDAP and email | Only if you set up TLS for each one. See [private certificates](./truststore.md). |
| From Kubernetes to IOMETE webhooks | Yes, they already use HTTPS |
| Pods outside the mesh or on the host network | No |

## Before You Start

- IOMETE 4.3.0 or later.
- Istio 1.31 or later, from a [supported release](https://istio.io/latest/docs/releases/supported-releases/). IOMETE tested 1.32.2 on Amazon EKS.
- Rights to install node agents. They reserve about 0.3 CPU and 0.6 GiB of memory on each node.
- No Istio sidecars. IOMETE doesn't support them, so remove any `istio-injection` label from IOMETE namespaces.
- [`internalAuth.mode`](./on-prem/install.md#private-domain-requirements) set to `enforce`, so internal services reject unknown callers. Use `warn` first, and switch once [the logs](./on-prem/install.md#upgrading-private-domains-to-420) show no `internal-auth would reject`.
- [`istioctl`](https://istio.io/latest/docs/ops/diagnostic-tools/istioctl/), to check the result.

Try it on a test environment first, including your Spark jobs and Jupyter Containers. Doris computes aren't tested with the mesh yet. Repeat the steps on every cluster that runs IOMETE.

## 1. Install Istio

On OpenShift, GKE, EKS or k3s, or using Cilium? Check [Istio's platform requirements](https://istio.io/latest/docs/ambient/install/platform-prerequisites/) first.

:::warning Already run Istio?
Don't run the commands below as they are. [Configure Istio Ingress](./configure-ingress.md) installs an older Istio, so you may be many releases behind.

- Follow [Istio's upgrade guide](https://istio.io/latest/docs/setup/upgrade/helm/), one minor version at a time.
- Once you are on 1.31 or later, run the commands below to add ambient mode. If you run a version later than 1.32.2, use your version in them. Pass your own values files with `-f`, or `helm upgrade` can drop your settings.
- If Helm says a resource already exists, add `--take-ownership` (Helm 3.17 or later) to the `base` command.
:::

```bash
helm repo add istio https://istio-release.storage.googleapis.com/charts
helm repo update

helm upgrade --install base istio/base -n istio-system --create-namespace --version 1.32.2 --wait
helm upgrade --install istiod istio/istiod -n istio-system --version 1.32.2 --set profile=ambient --wait
helm upgrade --install istio-cni istio/cni -n istio-system --version 1.32.2 --set profile=ambient --wait
helm upgrade --install ztunnel istio/ztunnel -n istio-system --version 1.32.2 --wait
```

If you use an Istio ingress gateway, upgrade it to the same version:

```bash
helm upgrade istio-ingress istio/gateway -n istio-system --version 1.32.2 --wait
```

## 2. Update Your Network Policies

Skip this step if you have no NetworkPolicies.

Your policies must allow two things: mesh traffic on TCP port `15008`, and health checks from `169.254.7.127`. On IPv6 clusters, also allow `fd16:9254:7127:1337:ffff:ffff:ffff:ffff/128`.

For the policies that the IOMETE Helm chart installs, turn on one setting in your values file and run `helm upgrade`:

```yaml title="values.yaml"
networkPolicies:
  istioAmbient:
    enabled: true
```

If you run separate data planes (`iomete-lakehouse-runtime` releases), set the same value on each.

With the [IOMETE Operator](./operator/configuration.md), set it under `spec` in your custom resource. The operator doesn't support this setting yet when `networkPolicies.controlPlane` or `networkPolicies.dataPlaneWorkloads` is on, because it can't create the Istio rules.

If you applied files from [Network Policies](./network-policies.md), remove `# ` from the lines under each `Istio ambient only` note and apply the files again.

In policies you wrote yourself, including `extraIngress` and `extraEgress` entries:

- Where a policy limits ports, also allow TCP `15008`.
- Where a policy limits incoming traffic, also allow the health check address.

IOMETE's policies don't cover [waypoint proxies](https://istio.io/latest/docs/ambient/usage/waypoint/). If you use one, allow traffic to and from its pods yourself.

:::warning Network policies become less strict
With the mesh, a policy still controls which pods can connect, but no longer to which port.

With `networkPolicies.controlPlane` or `networkPolicies.dataPlaneWorkloads` on, the Helm setting above also adds Istio rules. They keep Spark on the same ports of the gateway, metastore and lakehouse agent as before.

- The rules work only where Spark runs as its [restricted identities](./on-prem/install.md#restricted-spark-identities). Notebooks and event streams outside private domains aren't limited.
- The rules also block other ports of these services that you opened to Spark with `extraIngress` or `extraEgress`.

To limit other ports, use [Istio authorization policies](https://istio.io/latest/docs/ambient/usage/l4-policy/).
:::

## 3. Turn On Encryption

1. Label the IOMETE namespace and every Spark namespace, including [connected namespaces](./connect-namespace.md). Do the same for new ones later.

   ```bash
   kubectl label namespace <namespace> istio.io/dataplane-mode=ambient
   ```

2. Restart IOMETE, because open connections can stay unencrypted. Run this for the IOMETE namespace and every connected namespace. `helm list -n <iomete-namespace>` shows the release name. With Argo CD, use the `releaseName` from your Application. If that finds nothing, use the Application name.

   ```bash
   kubectl rollout restart deployment,statefulset -n <namespace> -l app.kubernetes.io/instance=<helm-release-name>
   ```

3. Restart your running computes, jobs, Jupyter Containers and event streams from the console. Warn users first, because notebooks lose their running kernels.

## 4. Check That It Works

1. Check that the pods are ready:

   ```bash
   kubectl get pods -n <namespace>
   ```

2. Check that the `PROTOCOL` column shows `HBONE`, which means encrypted:

   ```bash
   istioctl ztunnel-config workloads | grep <namespace>
   ```

3. Run a query, then check that the connection logs show `src.identity` and `dst.identity`:

   ```bash
   kubectl logs -n istio-system -l app=ztunnel --tail=50 --max-log-requests=100 | grep "connection complete"
   ```

## Troubleshooting

| Problem | Likely cause |
| --- | --- |
| Pods stay not ready | A policy blocks health checks from `169.254.7.127`. |
| Connections time out | A policy blocks TCP `15008`. |

To turn encryption off, remove the label:

```bash
kubectl label namespace <namespace> istio.io/dataplane-mode-
```

## Good to Know

- Pods outside the mesh can still connect without encryption.
- Don't turn on strict mTLS without an exception for the webhooks on port `9443`. IOMETE hasn't tested strict mode.
- Upgrading Istio can drop long connections. Upgrade when no Spark jobs are running.
- The mesh adds a little delay. Very high request rates can lower throughput, so test with your own load.
