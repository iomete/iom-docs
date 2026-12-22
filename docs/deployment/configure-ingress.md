---
title: Configure ISTIO Ingress
sidebar_label: Configure Ingress
description: Configure ISTIO as an ingress controller on a Kubernetes cluster and configure it for use with IOMETE
last_update:
  date: 12/18/2026
  author: Maksym Kryvchun
---

This guide walks you through the process of installing ISTIO as an ingress controller on a Kubernetes cluster and configuring it for use with IOMETE.

## Deploying ISTIO

:::note
For AWS, GCP, and Azure deployments, terraform script is already deployed ISTIO as an ingress controller. If that's the case, you can skip this section.
:::

### Adding the ISTIO Helm Repository

```shell
helm repo add istio https://istio-release.storage.googleapis.com/charts
helm repo update
```

### Deploy ISTIO Components via Helm

Execute these commands to install the necessary ISTIO components:

```shell
helm upgrade --install -n istio-system base istio/base --version 1.17.2
helm upgrade --install -n istio-system istiod istio/istiod --version 1.17.2
helm upgrade --install -n istio-system istio-ingress istio/gateway --version 1.17.2
```

## Configuring the Gateway

You need to configure the ISTIO ingress gateway to access the IOMETE Data Plane UI.

---
### For HTTP (Non-TLS Mode)

Apply the following configuration for an HTTP gateway:


Required file: [gateway-http.yaml](https://github.com/iomete/iomete-deployment/blob/main/istio-ingress/gateway-http.yaml)

```shell showLineNumbers
# Download the HTTP gateway configuration:
wget https://raw.githubusercontent.com/iomete/iomete-deployment/main/istio-ingress/gateway-http.yaml

# Apply the HTTP gateway configuration:
kubectl -n istio-system apply -f gateway-http.yaml
```

---
### For HTTPS (TLS Mode)


To set up a secure gateway using TLS:
1. **Create a TLS Secret:** Use the template below, replacing placeholder values with your actual base64 encoded certificate and key.
2. **Deploy the HTTPS Gateway:** After creating the secret, apply the HTTPS gateway configuration.

#### Prerequisites

Before you begin, ensure you have the following ready:
- **DNS Configuration**: The DNS for your IOMETE Data Plane must be set up. See [Configure Custom DNS for IOMETE Data Plane](/deployment/configure-custom-dns).
- **TLS Certificate and Private Key**: You need a TLS certificate and a private key, valid for your IOMETE Data Plane's DNS name.

:::info Why do I need a custom DNS?
In order to set up HTTPS, you need to have a DNS address. This ensures that the TLS certificate is valid for the DNS name. 
Technically, you can enable HTTPs without a DNS, but creating TLS certificates for IP addresses is not recommended.
:::

:::info Where can I get a TLS certificate?
You can obtain a TLS certificate from a certificate authority (CA) or generate a self-signed certificate. Please, ask your network administrator or IT department for assistance. Alternatively, you can use services like [Let's Encrypt](https://letsencrypt.org/) to get a free TLS certificate.
:::


#### Create a TLS Secret

Once you have your TLS certificate and private key, you need to create a Kubernetes secret to store them. This secret will be used by the ISTIO ingress gateway to enable TLS traffic.

Given that the certificate and key are stored in `tls.crt` and `tls.key` files, respectively. You can create a secret using the following command:

```shell showLineNumbers
kubectl -n istio-system \
  create secret tls tls-secret \
   --key tls.key --cert tls.crt
```


Alternatively, you can create a secret using a YAML file with the following content:
```yaml showLineNumbers title="tls-secret.yaml"
apiVersion: v1
kind: Secret
metadata:
  name: tls-secret # Replace with your secret name
  namespace: istio-system
type: kubernetes.io/tls
data:
  tls.crt: <base64-encoded certificate>
  tls.key: <base64-encoded key>
```

#### Deploy the HTTPS Gateway

After creating the secret, apply the HTTPS gateway configuration. If you use a different secret name, update the `tls-secret` value in the gateway-https.yaml file.

Required file: [gateway-https.yaml](https://github.com/iomete/iomete-deployment/blob/main/istio-ingress/gateway-https.yaml)

```shell showLineNumbers
# Download the HTTPS gateway configuration:
wget https://raw.githubusercontent.com/iomete/iomete-deployment/main/istio-ingress/gateway-https.yaml

# Apply the HTTPS gateway configuration:
kubectl -n istio-system apply -f gateway-https.yaml
```

Also, make sure in the `ingress.httpsEnabled=true` in the data plane values. If not set, set it to `true` and upgrade the data plane.

---
## Setting Load Balancer Timeouts

Some IOMETE requests take minutes, such as log downloads, and some connections stay open for a long time, such as SQL result streams and notebooks. If a load balancer or ingress in front of IOMETE closes them sooner, users see a bare error such as `504 Gateway Timeout`.

Set the request or idle timeout on every load balancer and ingress in front of IOMETE:

- **Recommended:** 3600 seconds (1 hour).
- **Minimum:** the larger of the data plane settings `services.gateway.logDownloadTimeout` and `services.gateway.crossPlaneTimeout`, which are both 300 seconds (5 minutes) by default. Also keep it above your longest query.

Istio routes have no timeout by default, so with the Istio gateway on this page you only need to check the load balancer in front of Istio. That includes the cloud load balancer the Istio gateway's `LoadBalancer` Service gets, which you set with annotations on that Service. Common settings:

| Load balancer or ingress | Setting for 3600 seconds | Default |
| -- | -- | -- |
| ingress-nginx | Ingress annotations `nginx.ingress.kubernetes.io/proxy-read-timeout: "3600"` and `nginx.ingress.kubernetes.io/proxy-send-timeout: "3600"` | 60 seconds |
| AWS Application Load Balancer | Connection idle timeout `idle_timeout.timeout_seconds=3600`. With the AWS Load Balancer Controller, use the Ingress annotation `alb.ingress.kubernetes.io/load-balancer-attributes: idle_timeout.timeout_seconds=3600` | 60 seconds |
| Azure Application Gateway | Request time-out `3600` in the backend settings. With the Application Gateway Ingress Controller, use the Ingress annotation `appgw.ingress.kubernetes.io/request-timeout: "3600"` | 20 seconds |
| Google Cloud Application Load Balancer | Backend service timeout `3600`. On GKE Ingress, set `timeoutSec: 3600` in a BackendConfig and attach it to the Service with the annotation `cloud.google.com/backend-config: '{"default": "<backendconfig-name>"}'` | 30 seconds |
| Azure Load Balancer (Istio gateway Service) | Service annotation `service.beta.kubernetes.io/azure-load-balancer-tcp-idle-timeout: "60"`, in minutes | 4 minutes |
| AWS Classic Load Balancer (Istio gateway Service) | Service annotation `service.beta.kubernetes.io/aws-load-balancer-connection-idle-timeout: "3600"` | 60 seconds |
| AWS Network Load Balancer (Istio gateway Service) | TCP listener attribute `tcp.idle_timeout.seconds=3600`. The default already meets a 300 second minimum | 350 seconds |
| HAProxy (on-premises) | `timeout client 3600s`, `timeout server 3600s` and `timeout tunnel 3600s` | None, but the sample config uses 50 seconds |
| NGINX (on-premises) | `proxy_read_timeout 3600s` and `proxy_send_timeout 3600s`. With `grpc_pass`, `grpc_read_timeout 3600s` and `grpc_send_timeout 3600s`. In a `stream` server, `proxy_timeout 3600s` | 60 seconds, 10 minutes in a `stream` server |
| F5 BIG-IP (on-premises) | Idle Timeout `3600` in the TCP or Fast L4 profile of the virtual server | 300 seconds |
| MetalLB (Istio gateway Service) | Nothing to set. MetalLB only routes traffic to the nodes and does not hold connections | No timeout |

For another product, set its request timeout and idle timeout to the same values. To check an Ingress, run `kubectl get ingress <name> --namespace <namespace> --output yaml` and confirm the annotation is there. For a cloud load balancer, confirm the value in its settings.

---
## Passing gRPC Through a Load Balancer

Arrow Flight and Spark Connect clients use gRPC, which needs HTTP/2 all the way from the client to the IOMETE gateway.

**Symptom:** Arrow Flight or Spark Connect clients fail or drop at random while the console works.

**Fix:** set the load balancer up in one of the two modes below. In either mode, also set its idle timeout longer than your longest query, since a gRPC connection can stay quiet while a query runs. See [Setting Load Balancer Timeouts](#setting-load-balancer-timeouts).

### Using TCP Mode (Recommended)

In TCP (layer 4) mode, the load balancer forwards connections without reading them, so HTTP/2 passes through unchanged.

| Load balancer | How to set it up |
| -- | -- |
| MetalLB | Works as is |
| HAProxy | `mode tcp` |
| NGINX | A `stream` server |
| F5 BIG-IP | A virtual server with a Fast L4 profile |
| AWS Network Load Balancer | A TCP listener |
| Azure Load Balancer | Works as is |

### Using HTTP Mode

Many HTTP (layer 7) load balancers accept HTTP/2 from clients but send HTTP/1.1 to the backend, which breaks gRPC. To use HTTP mode, send these two paths to the backend over HTTP/2:

- `/spark.connect.SparkConnectService/`
- `/arrow.flight.protocol.FlightService/`

Keep all other paths on HTTP/1.1 for the console and notebooks.

| Load balancer | How to set it up |
| -- | -- |
| NGINX | Enable HTTP/2 on the listening server (`http2 on;`) and send the two paths with `grpc_pass` |
| HAProxy | Add `alpn h2,http/1.1` to the frontend `bind` line. Send the two paths to a separate backend, and add `proto h2` to its `server` line, or `alpn h2` when the backend uses TLS |
| AWS Application Load Balancer | A target group with protocol version `GRPC`, behind an HTTPS listener |
| Azure Application Gateway | Not supported, it only sends HTTP/1.1 to the backend. Use an Azure Load Balancer in TCP mode |

---
## Follow-Up Steps

If you want to set up a custom DNS for your IOMETE Data Plane, refer to the [Configure Custom DNS](../deployment/configure-custom-dns.md) guide.