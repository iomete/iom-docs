---
title: Encrypting Traffic Between IOMETE Services
sidebar_label: Encryption in Transit
description: Encrypt traffic between IOMETE services, Spark and Doris pods with Istio ambient mode.
last_update:
  date: 12/29/2026
  author: maksym-iomete
---

IOMETE encrypts traffic between its services through [Istio ambient mode](https://istio.io/latest/docs/ambient/overview/). Ambient mode runs an agent on each node that encrypts connections between pods with mutual TLS (mTLS). You keep your IOMETE version.

## What Gets Encrypted

| Traffic | Encrypted by |
| --- | --- |
| Between IOMETE services, Spark pods and Doris pods in namespaces you add to the mesh | The mesh (this page) |
| From an Istio ingress gateway on the same Istio version to IOMETE | The mesh |
| From users to your ingress | [Your ingress TLS certificate](./configure-ingress.md) |
| To your database, object storage, LDAP and email servers | Each connection's own TLS settings. The mesh doesn't cover them. See [Custom Java Truststore](./truststore.md) for private certificate authorities. |
| From the Kubernetes API server to IOMETE webhooks | HTTPS, without the mesh |
| Pods on the host network, and pods in namespaces outside the mesh | Not covered |

The mesh covers one cluster. Repeat these steps on every cluster that runs IOMETE.

## Before You Start

- IOMETE 4.1.0 or later.
- A [supported Istio release](https://istio.io/latest/docs/releases/supported-releases/), 1.31 or later. These steps use 1.32.2, which IOMETE has tried on Amazon EKS.
- Permission to install node agents on the cluster. By default they reserve about 0.3 CPU and 0.6 GiB of memory on each node.
- Use ambient mode only. IOMETE doesn't support sidecar injection, so remove any `istio-injection` label from IOMETE namespaces.

Try this on a test environment first, including your Spark jobs, Jupyter Containers and Doris computes.

## 1. Installing Istio in Ambient Mode

If you already run an older Istio, such as the one from [Configure ISTIO Ingress](./configure-ingress.md), read [Istio's upgrade guide](https://istio.io/latest/docs/setup/upgrade/helm/) first. Istio doesn't support skipping many releases at once. If Helm then says a custom resource definition already exists, add `--take-ownership` (Helm 3.17 or later) to the `base` command.

```bash
helm repo add istio https://istio-release.storage.googleapis.com/charts
helm repo update

helm upgrade --install base istio/base -n istio-system --create-namespace --version 1.32.2 --wait
helm upgrade --install istiod istio/istiod -n istio-system --version 1.32.2 --set profile=ambient --wait
helm upgrade --install istio-cni istio/cni -n istio-system --version 1.32.2 --set profile=ambient --wait
helm upgrade --install ztunnel istio/ztunnel -n istio-system --version 1.32.2 --wait
```

If you use an Istio ingress gateway, upgrade it to the same version, so that it encrypts traffic to IOMETE:

```bash
helm upgrade istio-ingress istio/gateway -n istio-system --version 1.32.2 --wait
```

Some platforms, such as OpenShift, GKE and k3s, need extra settings. Check [Istio's platform prerequisites](https://istio.io/latest/docs/ambient/install/platform-prerequisites/) before you install.

## 2. Allowing Mesh Traffic in Your Network Policies

Skip this step if you have no NetworkPolicies and don't use Doris computes.

Meshed pods receive traffic on TCP port `15008`, and Kubernetes health checks arrive from `169.254.7.127`. Policies that don't allow both block the platform. **Apply only the parts that match what you use.** A part you don't need can cut off pods that are open today.

On IPv6 or dual-stack clusters, also allow `fd16:9254:7127:1337:ffff:ffff:ffff:ffff/128` wherever you allow `169.254.7.127/32`.

In the files below, replace:

- `<iomete-namespace>` with the namespace of the IOMETE Helm release
- `<helm-release-name>` with the release name (`helm list -n <iomete-namespace>`)
- `<gateway-app>` with `iom-gateway-dp`, or with `iom-gateway` if `kubectl get pods -n <iomete-namespace> -l app=iom-gateway-dp` finds no pods

### If You Turned On the Control Plane Policy

Add the health check address to your values file and run `helm upgrade`. If `extraIngress` already has entries, add this one to the list:

```yaml title="values.yaml"
networkPolicies:
  controlPlane:
    enabled: true
    extraIngress:
      - from:
          - ipBlock:
              cidr: 169.254.7.127/32
```

Then let workloads reach the three platform services they call:

```yaml title="ambient-control-plane.yaml"
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: istio-ambient-gateway-metastore
spec:
  podSelector:
    matchLabels:
      app.kubernetes.io/instance: <helm-release-name>
    matchExpressions:
      - key: app
        operator: In
        values: [<gateway-app>, metastore]
  policyTypes: [Ingress]
  ingress:
    - from:
        - namespaceSelector: {}
          podSelector:
            matchExpressions:
              - key: iomete.com/appType
                operator: Exists
      ports:
        - protocol: TCP
          port: 15008
---
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: istio-ambient-lakehouse-agent
spec:
  podSelector:
    matchLabels:
      app.kubernetes.io/instance: <helm-release-name>
      service: iomete-lakehouse-agent
  policyTypes: [Ingress]
  ingress:
    - from:
        - namespaceSelector: {}
          podSelector:
            matchExpressions:
              - key: iomete.com/appType
                operator: Exists
      ports:
        - protocol: TCP
          port: 15008
```

```bash
kubectl apply -f ambient-control-plane.yaml -n <iomete-namespace>
```

### If You Turned On the Data Plane Workloads Policy

```yaml title="ambient-workloads.yaml"
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: istio-ambient-workloads-egress
spec:
  podSelector:
    matchExpressions:
      - key: iomete.com/appType
        operator: In
        values: [compute, sparkApp, scheduledSparkApp, eventStream]
  policyTypes: [Egress]
  egress:
    - to:
        - namespaceSelector:
            matchLabels:
              kubernetes.io/metadata.name: <iomete-namespace>
          podSelector:
            matchExpressions:
              - key: app
                operator: In
                values: [<gateway-app>, metastore, presidio-analyzer]
        - namespaceSelector:
            matchLabels:
              kubernetes.io/metadata.name: <iomete-namespace>
          podSelector:
            matchLabels:
              service: iomete-lakehouse-agent
      ports:
        - protocol: TCP
          port: 15008
---
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: istio-ambient-workloads-probes
spec:
  podSelector:
    matchExpressions:
      - key: iomete.com/appType
        operator: In
        values: [compute, sparkApp, scheduledSparkApp, eventStream]
      - key: iomete.com/engine
        operator: NotIn
        values: [doris]
  policyTypes: [Ingress]
  ingress:
    - from:
        - ipBlock:
            cidr: 169.254.7.127/32
```

Apply it to the IOMETE namespace and every Spark namespace:

```bash
kubectl apply -f ambient-workloads.yaml -n <namespace>
```

### If You Turned On the Jupyter Containers Policy

```yaml title="ambient-jupyter.yaml"
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: istio-ambient-jupyter
spec:
  podSelector:
    matchLabels:
      iomete.com/appType: jupyterContainer
  policyTypes: [Ingress]
  ingress:
    - from:
        - namespaceSelector:
            matchLabels:
              kubernetes.io/metadata.name: <iomete-namespace>
          podSelector:
            matchExpressions:
              - key: app
                operator: In
                values: [iom-gateway, iom-gateway-dp]
      ports:
        - protocol: TCP
          port: 15008
    - from:
        - ipBlock:
            cidr: 169.254.7.127/32
```

Apply it to the IOMETE namespace and every Spark namespace.

### If You Use Doris Computes

IOMETE creates a [network policy for each Doris compute](./network-policies.md#networkpolicy-enforcement-is-a-prerequisite-for-doris-computes). Add this one next to it. Keep the `network-policy-canary` line: without it, IOMETE can't check that your cluster enforces policies and refuses Doris computes.

```yaml title="ambient-doris.yaml"
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: istio-ambient-doris
spec:
  podSelector:
    matchLabels:
      iomete.com/engine: doris
    matchExpressions:
      - key: iomete.com/network-policy-canary
        operator: DoesNotExist
  policyTypes: [Ingress]
  ingress:
    - from:
        - podSelector:
            matchLabels:
              service: spark-proxy-server
        - namespaceSelector:
            matchLabels:
              kubernetes.io/metadata.name: <iomete-namespace>
          podSelector:
            matchLabels:
              service: doris-operator
        - namespaceSelector:
            matchExpressions:
              - key: kubernetes.io/metadata.name
                operator: In
                values: [<iomete-namespace>, monitoring]
          podSelector:
            matchLabels:
              app.kubernetes.io/name: prometheus
      ports:
        - protocol: TCP
          port: 15008
    - from:
        - ipBlock:
            cidr: 169.254.7.127/32
```

Apply it to every namespace that runs Doris computes.

### Your Own Policies

- Where a policy limits ports, also allow TCP `15008` from the same sources, or to the same destinations.
- Where a policy limits incoming traffic, also allow `169.254.7.127/32`. This includes the `iomete-ingress-egress` and `iomete-spark-operator` policies from [Network Policies](./network-policies.md).
- If you turned on `services.ratelimiter.networkPolicy`, allow TCP `15008` from `app: iom-rest-catalog` to `app: iom-ratelimiter`.

:::warning The mesh weakens network isolation
Meshed pods send everything through port `15008`, so a NetworkPolicy can't tell which application port a connection is for. Policies still control which pods can connect, but no longer to which port. For example:

- A Spark driver or executor that may reach the gateway can reach every port on the gateway pods.
- The compute proxy, doris-operator and Prometheus can reach every Doris port, including the internal ones that accept no login.

To limit ports again, write [Istio authorization policies](https://istio.io/latest/docs/ambient/usage/l4-policy/). IOMETE doesn't provide them yet.
:::

## 3. Adding the IOMETE Namespaces to the Mesh

Label the IOMETE namespace and every Spark namespace, including [connected namespaces](./connect-namespace.md):

```bash
kubectl label namespace <namespace> istio.io/dataplane-mode=ambient
```

Label new Spark namespaces the same way when you add them.

Connections that were open before you added the label can stay unencrypted. Restart IOMETE, then restart your running computes and jobs from the console:

```bash
kubectl rollout restart deployment,statefulset -n <iomete-namespace>
```

## 4. Checking That Traffic Is Encrypted

1. Check that IOMETE pods are ready:

   ```bash
   kubectl get pods -n <namespace>
   ```

2. List the workloads in the mesh. The `PROTOCOL` column shows `HBONE` for encrypted workloads:

   ```bash
   istioctl ztunnel-config workloads | grep <namespace>
   ```

3. Run a query, then look at the connection logs. Encrypted connections show `src.identity` and `dst.identity`:

   ```bash
   kubectl logs -n istio-system -l app=ztunnel --tail=50 --max-log-requests=100 | grep "connection complete"
   ```

## Troubleshooting

| Symptom | Check |
| --- | --- |
| Pods stay not ready after you label the namespace | A policy blocks health checks from `169.254.7.127`. |
| Connections between services time out | A policy blocks TCP `15008`. |
| IOMETE refuses to create or start Doris computes | The Doris policy is missing the `network-policy-canary` line. Fix it, then restart the lakehouse agent. |

To turn encryption off, remove the label:

```bash
kubectl label namespace <namespace> istio.io/dataplane-mode-
```

## Good to Know

- Connections from pods outside the mesh are still accepted without encryption. Don't switch Istio to strict mTLS without first adding an exception for the webhooks on port `9443`. IOMETE hasn't tried strict mode.
- Upgrading Istio can reset long-running connections. Upgrade when no Spark jobs are running.
- The mesh adds a little delay. At very high request rates it can limit throughput, so test under your own load.
