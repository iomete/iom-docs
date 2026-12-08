---
title: Kubernetes Network Policies
sidebar_label: Network Policies
description: Learn how to configure network policies for IOMETE services in a Kubernetes cluster.
last_update:
  date: 12/08/2026
  author: Maksym Kryvchun
---

IOMETE services rely on specific network configurations to function properly in a Kubernetes cluster. These network policies govern how different components communicate securely and efficiently.

## Spark Operator Webhook Policy

The webhook service plays a critical role in managing IOMETE resources. If resource creation times out or fails, there could be a connectivity issue between the Kubernetes API server and the webhook. This is often due to restrictive network policies that block incoming traffic.

Kubernetes API server requires access to the Spark Operator webhook service. This policy allows controlled ingress traffic to the webhook while restricting external access.

```yaml title="iomete-spark-operator.yaml"
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: iomete-spark-operator
spec:
  podSelector:
    matchLabels:
      service: spark-operator
  ingress:
    - from:
        - ipBlock:
            cidr: [API_SERVER_IP]/32  # Replace with your API server's IP
  egress:
    - {}
  policyTypes:
    - Ingress
    - Egress
```

**How to Find API Server IP**
Use the following command to retrieve the API server IP and update the policy:

```bash
kubectl cluster-info | grep -iE 'control plane|master'
```

Replace `[API_SERVER_IP]` in the YAML file with the actual IP address.

---

## IOMETE Namespaces Communication Policy

This policy ensures that all IOMETE control plane and data plane services can communicate securely across namespaces, using the label `iomete.com/managed: "true"`.

It leaves out Jupyter Container pods. Kubernetes combines policies by allowing anything any of them allows, so a policy that selects every pod would cancel out the [Jupyter Containers policy](#jupyter-containers-policy).

Use the `NotIn` selector below only when the Jupyter Containers policy is installed. Without it, notebooks match no policy and become fully open, so keep `podSelector: {}` instead.

With the [Control Plane Policy](#control-plane-policy) on, also exclude the platform's pods, as shown [there](#if-you-applied-iomete-ingress-egress), every time you apply this file.

```yaml title="iomete-ingress-egress.yaml"
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: iomete-ingress-egress
spec:
  podSelector:
    matchExpressions:
      - key: iomete.com/appType
        operator: NotIn
        values:
          - jupyterContainer
  ingress:
    - from:
        - namespaceSelector:
            matchLabels:
              iomete.com/managed: "true"
  egress:
    - {}
  policyTypes:
    - Ingress
    - Egress
```

---

## Jupyter Containers Policy

Jupyter Containers run user code, so the data plane Helm chart can install a policy named `iomete-jupyter-containers` in the data plane namespace and every Spark namespace. It's off by default. To turn it on, set this in `values.yaml` and run the Helm upgrade:

```yaml title="values.yaml"
networkPolicies:
  jupyterContainers:
    enabled: true
```

The policy only restricts traffic when your cluster's network plugin enforces NetworkPolicies, so check that before relying on it.

With it:

- Only the IOMETE gateway can reach notebooks.
- Notebooks can reach DNS, your ingress controller and the internet over IPv4 and IPv6.
- Apart from DNS, your ingress controller and any `extraEgress` entries, notebooks can't reach private, link-local (cloud metadata) or carrier-grade NAT addresses.

If you applied `iomete-ingress-egress` before, it may still select every pod and cancel this policy. Re-apply the [updated version](#iomete-namespaces-communication-policy) and check its `podSelector` uses `NotIn jupyterContainer`:

```bash
kubectl get networkpolicy iomete-ingress-egress -n <namespace> -o yaml
```

Notebooks connect to compute clusters through your ingress controller. The policy allows the `istio-system`, `istio-ingress`, `ingress-nginx`, `openshift-ingress` and `traefik` namespaces. If your controller runs elsewhere, or your platform host resolves to a private IP, adjust the policy in `values.yaml`:

```yaml title="values.yaml"
networkPolicies:
  jupyterContainers:
    ingressNamespaces:
      - my-ingress
    extraEgress:
      - to:
          - ipBlock:
              cidr: 10.20.30.40/32 # internal load balancer or private data source
        ports:
          - protocol: TCP
            port: 443
```

| Setting | Use it to |
|---|---|
| `ingressNamespaces` | List the namespaces of the ingress controller serving the platform host. Setting it replaces the default list. |
| `extraEgress` | Allow an internal address notebooks need. |
| `blockedCidrs` | Change which IPv4 and IPv6 ranges count as internal. |
| `dnsPorts` | Change the ports notebooks use for DNS, for example add `5353` on OpenShift. |
| `enabled` | Turn the policy on. |

If notebooks open but can't connect to a compute cluster, add your ingress controller's namespace to `ingressNamespaces`.

To apply the policy yourself instead of through the chart, save it as `iomete-jupyter-containers.yaml`, replace `<iomete-namespace>` with the data plane namespace, and apply it to the data plane namespace and every Spark namespace:

```yaml title="iomete-jupyter-containers.yaml"
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: iomete-jupyter-containers
spec:
  podSelector:
    matchLabels:
      iomete.com/appType: jupyterContainer
  policyTypes:
    - Ingress
    - Egress
  ingress:
    - from:
        - namespaceSelector:
            matchLabels:
              kubernetes.io/metadata.name: <iomete-namespace>
          podSelector:
            matchExpressions:
              - key: app
                operator: In
                values:
                  - iom-gateway
                  - iom-gateway-dp
      ports:
        - protocol: TCP
          port: 8888
  egress:
    - ports:
        - protocol: UDP
          port: 53
        - protocol: TCP
          port: 53
    - to:
        - namespaceSelector:
            matchExpressions:
              - key: kubernetes.io/metadata.name
                operator: In
                values:
                  - istio-system
                  - istio-ingress
                  - ingress-nginx
                  - openshift-ingress
                  - traefik
    - to:
        - ipBlock:
            cidr: 0.0.0.0/0
            except:
              - 10.0.0.0/8
              - 172.16.0.0/12
              - 192.168.0.0/16
              - 169.254.0.0/16
              - 100.64.0.0/10
        - ipBlock:
            cidr: "::/0"
            except:
              - fc00::/7
              - fe80::/10
```

```bash
kubectl apply -f iomete-jupyter-containers.yaml -n <iomete-namespace>
kubectl apply -f iomete-jupyter-containers.yaml -n <spark-namespace>
```

---

## Data Plane Workloads Policy

Spark compute, Spark jobs and event streams run user code, so this policy keeps them away from the platform's internal services. They can still reach the data plane gateway, the metastore, the lakehouse agent, DNS, the Kubernetes API, and public addresses.

This policy only limits what the workloads can send. It does not lock down the platform pods themselves. For that, also turn on the [Control Plane Policy](#control-plane-policy).

The policy is off by default. To turn it on, set this in your values file and apply it with `helm upgrade`:

```yaml title="values.yaml"
networkPolicies:
  dataPlaneWorkloads:
    enabled: true
```

**Two things to check first.**

- The policy does not apply to pods that `iomete-ingress-egress` also selects, because Kubernetes adds up what matching policies allow and that one allows all egress. If you applied it, exclude the workloads from its `podSelector` by adding `compute`, `sparkApp`, `scheduledSparkApp` and `eventStream` next to `jupyterContainer` in the `NotIn` list, and keep them there when you re-apply it later.
- The policy blocks private addresses (anything in `10.x`, `172.16-31.x` or `192.168.x`), except on the Kubernetes API ports `443` and `6443`, which stay open to any address until you set `kubernetesApi.cidrs`. If your object storage or any data source sits on a private address, list it under `extraEgress`, or Spark jobs will not be able to reach it:

```yaml title="values.yaml"
networkPolicies:
  dataPlaneWorkloads:
    enabled: true
    extraEgress:
      - to:
          - ipBlock:
              cidr: 10.20.30.40/32   # your object storage, database, etc.
        ports:
          - protocol: TCP
            port: 443
```

| Setting | Use it to |
|---|---|
| `enabled` | Turn the policy on. |
| `extraEgress` | Allow a private address the workloads need, such as object storage or a database. |
| `kubernetesApi.cidrs` | Pin the API-server egress to these addresses (the IPs from `kubectl get endpoints kubernetes -n default`). Left empty, ports `443` and `6443` stay open to any address, private ones included. |
| `blockedCidrs` | Change which ranges count as private. Setting it replaces the default list. |
| `monitoringNamespaces` | Allow extra namespaces to scrape Spark metrics, besides `monitoring`. |

If Spark jobs fail after you turn this on, it is almost always a private address missing from `extraEgress`.

### Control Plane Policy

This policy restricts who can reach the platform's own pods. They accept traffic only from each other, your ingress controller, monitoring, and the Kubernetes API's webhook calls. User workloads can reach only the gateway, the metastore and the lakehouse agent.

It has its own switch and is off by default, even when the workloads policy is on. Installs with private domains turned on (`features.privateDomains.enabled: true`) must turn it on, or the upgrade stops with an error. The policy keeps user workloads away from the shared Spark Connect, which can read every private domain's catalogs, as long as no other policy opens the platform's pods again (see [below](#if-you-applied-iomete-ingress-egress)).

```yaml title="values.yaml"
networkPolicies:
  controlPlane:
    enabled: true
```

**One thing to check first.** If your ingress controller runs in a namespace that is not listed under `ingressNamespaces`, the console and API become unreachable. Add that namespace before you turn this on.

#### If you applied `iomete-ingress-egress`

The [`iomete-ingress-egress` policy](#iomete-namespaces-communication-policy) cancels this one, because it lets every IOMETE namespace, Spark namespaces included, reach the platform's pods. The Helm upgrade can't detect it. After the upgrade that turns this policy on, add your Helm release name to its `podSelector` so it skips the platform's pods, and re-apply it:

```yaml title="iomete-ingress-egress.yaml"
spec:
  podSelector:
    matchExpressions:
      - key: iomete.com/appType
        operator: NotIn
        values:
          - jupyterContainer
      - key: app.kubernetes.io/instance
        operator: NotIn
        values:
          - data-plane # your Helm release name
```

Keep any other values already in the `iomete.com/appType` list, and keep the release name there whenever you re-apply the policy later. Don't make this change while this policy is off, or the platform's pods match no policy and become fully open.

| Setting | Use it to |
|---|---|
| `enabled` | Turn the policy on. |
| `ingressNamespaces` | List the namespaces your ingress controller runs in. Defaults to `istio-system`, `istio-ingress`, `ingress-nginx`, `openshift-ingress` and `traefik`. |
| `monitoringNamespaces` | Allow extra namespaces to scrape platform metrics, besides `monitoring`. |
| `webhookPorts` | Ports the platform's admission webhooks listen on. They stay open to any source. Defaults to `9443`. |
| `extraIngress` | Add your own ingress rules, for a client that is not covered above. |

---

## Applying Network Policies

The following steps explain how to apply network policies to IOMETE control plane and data plane namespaces.

1. Save both `iomete-spark-operator.yaml` and `iomete-ingress-egress.yaml` files.
2. In the `iomete-spark-operator.yaml`, replace: `[API_SERVER_IP]` with your Kubernetes API server's IP address (obtain this using `kubectl cluster-info | grep -iE 'control plane|master'`).
3. Apply the policies using `kubectl` to the respective namespaces:
```bash
kubectl apply -f iomete-spark-operator.yaml -n <iomete-namespace>
kubectl apply -f iomete-ingress-egress.yaml -n <iomete-namespace>
```

Ensure that both policies have been applied successfully

---

## Troubleshooting

If issues arise, follow these troubleshooting steps:

1. **Verify Policy Application**:
Ensure the policies are correctly applied:
```bash
kubectl get networkpolicies -n <namespace>
```

2. **Check API Server Access**:
Confirm that the API server can reach the webhook:
```bash
kubectl cluster-info | grep -iE 'control plane|master'
```

3. **Connectivity Issues**:
If errors persist, review your network policies and consult with your networking team or system administrator for potential misconfigurations.

---

## Conclusion

Ensuring proper network communication between IOMETE components is essential for the platform's security and performance. By applying the correct network policies and monitoring connectivity, you can maintain a secure and efficient IOMETE deployment.