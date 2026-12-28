---
title: Custom Java Truststore
sidebar_label: Custom Java Truststore
description: Create and use a `truststore.jks` file with custom CA certificates to prevent certificate errors when accessing known websites.
last_update:
  date: 12/28/2026
  author: Abhishek Pathania
---
**Creating and Using `truststore.jks` with Custom CA Certificates**

This documentation provides step-by-step instructions to create and use a `truststore.jks` file with custom CA certificates. This process ensures that your `truststore.jks` file includes global root CA certificates as well as your custom CA certificate, preventing certificate errors when accessing known websites like GitHub and Google.

## Steps to create custom truststore

:::note Ensuring Compatibility with Java 8
It is important to ensure that the `truststore.jks` file is **compatible with Java 8**, as some of the services still run on Java 8 environments.
:::

### 1. Create `truststore.jks` with Global Root CA Certificates

Use the following command to create a `truststore.jks` file that includes default root CA certificates from the Java default `cacerts` file. This step is crucial to prevent certificate errors when accessing known websites.

```bash showLineNumbers
keytool -importkeystore -srckeystore $JAVA_HOME/lib/security/cacerts \
  -destkeystore truststore.jks -deststoretype JKS -keyalg RSA \
  -srcstorepass changeit -deststorepass changeit -noprompt
```

`-srcstorepass` is the password of the Java `cacerts` file, `changeit` unless someone changed it, and `-deststorepass` sets the password of the new `truststore.jks`.

### 2. Add Custom CA Certificate to `truststore.jks`

Once the `truststore.jks` file is created, add your custom CA certificate to it using the following command. Replace `your_ca` with a unique alias for your CA certificate and `your_ca.cer` with the path to your CA certificate file.

```bash
keytool -import -alias your_ca -keystore truststore.jks \
  -file your_ca.cer -storepass changeit -noprompt
```

`keytool -import` reads only the first certificate in a file. A CA bundle with several certificates, such as an Amazon RDS regional bundle, needs one import per certificate, so split it first:

```bash
awk '/BEGIN CERTIFICATE/ {n++} n {print > ("your_ca-" n ".pem")}' your_ca.pem
for cert in your_ca-*.pem; do
  keytool -import -alias "${cert%.pem}" -keystore truststore.jks \
    -file "$cert" -storepass changeit -noprompt
done
```

### 3. Create a Kubernetes Secret with the `truststore.jks` File

Services that don't run on Java can't read `truststore.jks`. They read a PEM bundle from the same Secret instead, the file that `javaTrustStore.caCertFileName` names. `iom-socket` uses it to check the database certificate when the database connection uses TLS, so build `ca.crt` as described in [Setting CA Certificates for the MCP Server](#setting-ca-certificates-for-the-mcp-server), add `--from-file=ca.crt` to the command below and set `javaTrustStore.caCertFileName: ca.crt`.

After creating the `truststore.jks` file with your custom CA certificate, create a Kubernetes secret to use this truststore in IOMETE platform. Use the following commands to delete any existing secret and create a new one:

```bash showLineNumbers
kubectl delete secret java-truststore -n iomete-system
kubectl create secret generic java-truststore \
  --from-file=truststore.jks -n iomete-system
```

## Trusting Your LDAP Server's CA

From IOMETE `4.3.0`, LDAPS connections check the server certificate against this truststore. If your company's own CA signed it, add that CA in step 2. If you already have a `java-truststore` Secret, add the CA to its `truststore.jks` and keep the other files. See [LDAPS Certificate Validation](/user-guide/ldap-configuration#ldaps-certificate-validation).

## Setting CA Certificates for the MCP Server

From IOMETE 4.0.2, the MCP server reads its CA certificates from the `caCertificates` Helm setting. Other services move to it over time; until then they keep using the `javaTrustStore` Helm setting (`javaTrustStore.enabled: true`), which reads the Secret from step 3, so keep that set too.

The MCP server needs a PEM bundle with the public root CAs plus every private CA it connects to. That includes your database's CA when the database connection uses TLS (`database.ssl.enabled: true` and `database.ssl.mode` not `disable`), even if a cloud provider issued it.

If `javaTrustStore.caCertFileName` already names a file with this bundle, skip to the Helm values below and set `pemKey` to that name.

Otherwise, save your CAs as PEM in `your_ca.crt` (convert a DER `.cer` with `openssl x509 -inform der -in your_ca.cer -out your_ca.crt`). Then build the bundle, using your system's public bundle path: `/etc/ssl/certs/ca-certificates.crt` on Debian and Ubuntu, `/etc/pki/tls/certs/ca-bundle.crt` on RHEL and `/etc/ssl/cert.pem` on macOS:

```bash
cat /etc/ssl/certs/ca-certificates.crt your_ca.crt > ca.crt
```

If `javaTrustStore` isn't enabled, put the bundle in its own Secret with `kubectl create secret generic <name> --from-file=ca.crt -n iomete-system`.

If it's enabled, add the bundle to the `java-truststore` Secret from step 3. Recreating the Secret drops every file you don't pass again, so list them first with `kubectl describe secret java-truststore -n iomete-system`. Copy back any file you no longer have, as here for `truststore.jks`:

```bash
kubectl get secret java-truststore -n iomete-system \
  -o jsonpath='{.data.truststore\.jks}' | base64 -d > truststore.jks
```

Then recreate the Secret with every listed file plus `ca.crt`:

```bash showLineNumbers
kubectl delete secret java-truststore -n iomete-system
kubectl create secret generic java-truststore \
  --from-file=truststore.jks --from-file=ca.crt -n iomete-system
```

Whenever you rerun step 3, pass `ca.crt` and the other files too, or the MCP server fails at its next restart.

Then point `caCertificates` at the Secret in your Helm values (`existingSecret` is the Secret's name):

```yaml
caCertificates:
  existingSecret: java-truststore
  pemKey: ca.crt
```

In that case, the MCP server checks the database certificate against this bundle only. The bundle must hold a CA the certificate chains to, one per chain if the pooler and `database.directHost` differ.

After you change the bundle, a `helm upgrade` restarts the MCP server. If you deploy manifests rendered with `helm template`, restart it yourself:

```bash
kubectl rollout restart deployment/iom-mcp-server -n iomete-system
```

`services.mcpServer.iometeTls` is deprecated and will be removed in a future release. It still works until then, and the MCP server ignores it once `caCertificates` is set. If your bundle is in a ConfigMap or inline in `iometeTls`, copy the PEM into the Secret as above and add the public root CAs: `caCertificates` reads only a Secret.

Keep `iometeTls` set while you may still install a version older than 4.0.2, because older versions ignore `caCertificates`. Then remove it. Before you upgrade to a release that drops it, set `caCertificates`: that release no longer reads `iometeTls`.

## Conclusion

By following these steps, you will create a `truststore.jks` file that includes both global root CA certificates and your custom CA certificate, plus a PEM bundle for the MCP server, and you will securely store them as a Kubernetes secret for use in IOMETE platform.
