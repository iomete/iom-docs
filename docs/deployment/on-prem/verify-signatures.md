---
title: Verifying Signatures
sidebar_label: Verify Signatures
description: Check that the IOMETE Helm charts and container images you install were published by IOMETE and have not been changed.
last_update:
  date: 12/04/2026
  author: Maksym Kryvchun
---

IOMETE signs its Helm charts and its container images. Checking a signature confirms that the chart or image came from IOMETE and was not changed on the way, for example in a mirror or a proxy registry.

This is optional. Installing IOMETE works the same whether you check signatures or not.

| What | Signed with | Signed from version |
| -- | -- | -- |
| Helm charts | GPG, as a Helm provenance file | 3.0.0 |
| Container images tagged with the IOMETE version | [cosign](https://docs.sigstore.dev/cosign/system_config/installation/) | 4.0.0 |

Images that carry their own version, such as the Spark images, `iom-catalog-sync` and the marketplace job images, are not signed yet.

## Getting the Public Keys

Download both keys:

```shell title="Download the IOMETE public keys"
curl -fsSLO https://iomete.com/resources/keys/iomete-enterprise.gpg
curl -fsSLO https://iomete.com/resources/keys/iomete-cosign.pub
```

`iomete-enterprise.gpg` is the chart key, in the binary keyring format that Helm reads. Its fingerprint is:

```
98EB2C12A2B26037F6A395F39907F4E16F751C8C
```

To compare, run `gpg --show-keys iomete-enterprise.gpg`. The same key is on the [Ubuntu key server](https://keyserver.ubuntu.com/pks/lookup?op=get&search=0x98eb2c12a2b26037f6a395f39907f4e16f751c8c).

`iomete-cosign.pub` is the image key:

```
-----BEGIN PUBLIC KEY-----
MFkwEwYHKoZIzj0CAQYIKoZIzj0DAQcDQgAEgZIa4vg2pNyydrfLtfVQvy+kqzaf
+KA84g9EGjZBv8sdmF7IwuMqv6Y8ROA4dpzknLt3yLplZ84zho0s8SyaHw==
-----END PUBLIC KEY-----
```

## Verifying a Helm Chart

Add `--verify` and the keyring to `helm pull`:

```shell title="Verify the data plane chart"
helm pull iomete/iomete-data-plane-enterprise --version "$IOMETE_VERSION" \
  --verify --keyring iomete-enterprise.gpg
```

A valid chart prints the signer and the hash it checked:

```
Signed by: IOMETE Enterprise <support@iomete.com>
Using Key With Fingerprint: 98EB2C12A2B26037F6A395F39907F4E16F751C8C
Chart Hash Verified: sha256:...
```

The same flags work on `helm install` and `helm upgrade`, which then refuse to install a chart that does not verify. To check `iomete-lakehouse-runtime`, use the same command with that chart name.

## Verifying a Container Image

You need cosign v3 or newer. Check one image:

```shell title="Verify one image"
cosign verify --key iomete-cosign.pub --insecure-ignore-tlog \
  iomete.azurecr.io/iomete/iom-core:"$IOMETE_VERSION"
```

A valid image prints the checks that passed, followed by the signature details. The warning about `--insecure-ignore-tlog` is expected: IOMETE signs with its own key and does not publish to the public Sigstore log. The signature is still checked against the key.

If your registry needs credentials, run `cosign login <registry>` or `docker login <registry>` first.

### Checking Every Image in a Version

Each version's image list is published in the [iomete-deployment](https://github.com/iomete/iomete-deployment/tree/main/on-prem/helm/docker-images) repository. Each line names an image by tag and digest, so this checks the exact images IOMETE released. It works for 4.0.0 and later, and keeps only the images tagged with the IOMETE version, which are the signed ones:

```shell title="Verify every signed image in a version"
curl -fsSL "https://raw.githubusercontent.com/iomete/iomete-deployment/main/on-prem/helm/docker-images/${IOMETE_VERSION}/images.list" > images.list
grep -F ":${IOMETE_VERSION}@" images.list > signed-images.list
total=$(grep -c . signed-images.list)
failed=0
while read -r image; do
  if cosign verify --key iomete-cosign.pub --insecure-ignore-tlog "$image" >/dev/null 2>&1; then
    echo "OK      $image"
  else
    echo "FAILED  $image"
    failed=$((failed + 1))
  fi
done < signed-images.list
echo "Checked $total images, $failed failed"
[ "$total" -gt 0 ] && [ "$failed" -eq 0 ]
```

The last line makes the command fail when any image fails, so you can use it in a script. If it checked 0 images, `IOMETE_VERSION` is not set or the version is older than 4.0.0. To see why an image failed, run the single-image command above for it.

## Mirroring Images

A signature is stored next to its image in the registry, and copying an image into another registry often leaves the signature behind. If you mirror IOMETE images into your own registry, verify them against the IOMETE registry before you copy them. Tools that copy an image as it is, such as `skopeo copy --all` or `crane copy`, keep its digest, so you can check that your mirror holds the exact images you verified. `docker pull` followed by `docker push` keeps only one platform and changes the digest.

## If a Check Fails

- **`no signatures found`**: the image is from before 4.0.0 or is one of the images that carry their own version, the tag does not exist, or you are on cosign v2, which looks for signatures in an older place. Check with `cosign version`. In a mirror, the signature was probably not copied, so check the image in the IOMETE registry instead.
- **`failed to fetch provenance`**: the chart repository has no signature file for that chart.
- **A signature is found but does not verify**: the chart or image is not the one IOMETE published. Do not install it, and contact IOMETE support.
