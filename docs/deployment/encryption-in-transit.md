---
title: Encrypting Traffic Between IOMETE Services
sidebar_label: Encryption in Transit
description: Encrypt traffic between IOMETE services, Spark and Doris pods with Istio ambient mode.
last_update:
  date: 12/29/2026
  author: maksym-iomete
---

You can encrypt the traffic between IOMETE services with [Istio ambient mode](https://istio.io/latest/docs/ambient/overview/). Istio runs a small agent on each node that encrypts connections between pods.

## What Gets Encrypted

| Traffic | Encrypted? |
| --- | --- |
| Between IOMETE services, Spark and Doris pods | Yes, with this setup |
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

Try it on a test environment first, including your Spark jobs, Jupyter Containers and Doris computes. Repeat the steps on every cluster that runs IOMETE.

## 1. Install Istio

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

- **Already run an older Istio?** Read [Istio's upgrade guide](https://istio.io/latest/docs/setup/upgrade/helm/) first and don't skip many releases at once. If Helm says a resource already exists, add `--take-ownership` (Helm 3.17 or later) to the `base` command.
- **On OpenShift, GKE or k3s?** Check [Istio's platform requirements](https://istio.io/latest/docs/ambient/install/platform-prerequisites/) first.

## 2. Update Your Network Policies

Skip this step if you have no NetworkPolicies and no Doris computes.

Your policies must allow two things: mesh traffic on TCP port `15008`, and health checks from `169.254.7.127`. On IPv6 clusters, also allow `fd16:9254:7127:1337:ffff:ffff:ffff:ffff/128`.

**Open only the sections that match your setup.** Extra policies can block pods that work today. In the files, replace:

- `<iomete-namespace>`: the namespace where IOMETE is installed
- `<helm-release-name>`: the release name, from `helm list -n <iomete-namespace>`
- `<gateway-app>`: `iom-gateway-dp`, or `iom-gateway` if you have no `iom-gateway-dp` pods

<details>
<summary>You turned on the control plane policy</summary>

Allow health checks in your values file and run `helm upgrade`. If `extraIngress` already has entries, add this one to the list.

```yaml title="values.yaml"
networkPolicies:
  controlPlane:
    enabled: true
    extraIngress:
      - from:
          - ipBlock:
              cidr: 169.254.7.127/32
```

Then let workloads reach the platform services:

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

</details>

<details>
<summary>You turned on the data plane workloads policy</summary>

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

</details>

<details>
<summary>You turned on the Jupyter Containers policy</summary>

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

</details>

<details>
<summary>You use Doris computes</summary>

Add this next to the [policy IOMETE creates](./network-policies.md#networkpolicy-enforcement-is-a-prerequisite-for-doris-computes) for each Doris compute. Keep the `network-policy-canary` lines, or IOMETE refuses Doris computes.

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

</details>

<details>
<summary>You have your own policies</summary>

- Where a policy limits ports, also allow TCP `15008`.
- Where a policy limits incoming traffic, also allow `169.254.7.127/32`. This includes `iomete-ingress-egress` and `iomete-spark-operator` from [Network Policies](./network-policies.md).
- If you turned on `services.ratelimiter.networkPolicy`, allow TCP `15008` from `app: iom-rest-catalog` to `app: iom-ratelimiter`.

</details>

:::warning Network policies become less strict
With the mesh, a policy still controls which pods can connect, but no longer to which port. For example, a Spark pod that can reach the gateway can reach all of its ports. The compute proxy, doris-operator and Prometheus can reach every Doris port, including internal ones that need no login.

To limit ports again, use [Istio authorization policies](https://istio.io/latest/docs/ambient/usage/l4-policy/). IOMETE doesn't provide them yet.
:::

## 3. Turn On Encryption

1. Label the IOMETE namespace and every Spark namespace, including [connected namespaces](./connect-namespace.md). Do the same for new ones later.

   ```bash
   kubectl label namespace <namespace> istio.io/dataplane-mode=ambient
   ```

2. Restart IOMETE, because open connections can stay unencrypted:

   ```bash
   kubectl rollout restart deployment,statefulset -n <iomete-namespace>
   ```

3. Restart your running computes and jobs from the console.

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
| Doris computes are refused | The `network-policy-canary` lines are missing. Add them and restart the lakehouse agent. |

To turn encryption off, remove the label:

```bash
kubectl label namespace <namespace> istio.io/dataplane-mode-
```

## Good to Know

- Pods outside the mesh can still connect without encryption.
- Don't turn on strict mTLS without an exception for the webhooks on port `9443`. IOMETE hasn't tested strict mode.
- Upgrading Istio can drop long connections. Upgrade when no Spark jobs are running.
- The mesh adds a little delay. Very high request rates can lower throughput, so test with your own load.
