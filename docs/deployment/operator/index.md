---
title: IOMETE Operator
sidebar_label: Overview
description: The IOMETE Operator installs and manages the IOMETE data plane on Kubernetes and Red Hat OpenShift from a single custom resource.
last_update:
  date: 12/11/2026
  author: Abhishek Pathania
---

The IOMETE Operator installs the IOMETE data plane and keeps it running on Kubernetes and Red Hat OpenShift. You describe the data plane in one `IometeDataPlaneEnterprise` custom resource, and the operator installs it and keeps it matching that resource, so you don't run Helm commands yourself.

The operator installs without credentials, but the data plane needs an IOMETE license: from operator 1.1.0, the data plane images come from the license-gated registry `iometerelease.azurecr.io`, and your license includes the pull token for it. See [Registry Access](./prerequisites.md#registry-access).

## How the Operator Works

The `spec` of an `IometeDataPlaneEnterprise` resource takes the values of the `iomete-data-plane-enterprise` Helm chart, the same values you would otherwise put in a Helm values file. The full list is on [Artifact Hub](https://artifacthub.io/packages/helm/iomete/iomete-data-plane-enterprise). When you create or change the resource, the operator installs or upgrades the chart with those values. If someone edits or deletes an object the operator created, the operator puts back what the resource defines.

Each operator version bundles exactly one chart version, so the operator version you install decides which IOMETE version runs. Upgrading the operator to a release with a newer chart upgrades every data plane it manages, while editing the custom resource changes chart values but never selects a newer chart.

### Versions in Each Operator Release

Each operator release bundles one chart version and fixes the Spark versions that compute clusters and Spark jobs run:

| Operator | Chart | Default Spark version | Additional Spark versions |
| -- | -- | -- | -- |
| 1.1.0 | 4.1.0 | `4.2.1-v1` | `3.5.9-v1` |
| 1.0.2 | 4.0.3 | `4.2.1-v1` | `3.5.9-v1` |
| 1.0.1 | 4.0.3 | `4.2.1-v1` | `3.5.9-v1` |
| 1.0.0 | 4.0.3 | `4.2.1-v1` | `3.5.9-v1` |

Install the latest release. The examples on these pages use 1.1.0, so replace that version with the latest one. The [operator release notes](./release-notes.md) list what changed in each operator release, and the [platform release notes](../on-prem/release-notes/index.md) what changed in each chart version. For a release that isn't in the table yet, print its versions from the operator image, as described in [Finding the Versions for Another Release](./air-gapped.md#finding-the-versions-for-another-release).

## Supported Platforms

| Platform | Supported versions |
| -- | -- |
| Kubernetes | 1.31 and later |
| Red Hat OpenShift Container Platform | 4.18 and later, validated on 4.22 and 5.0 with IOMETE Operator 1.1.0 |

On both platforms, the operator and the data plane run on amd64 (x86_64) and arm64 (AArch64) nodes. IBM Z (s390x) and IBM Power (ppc64le) aren't supported. arm64 is validated on Amazon EKS. On OpenShift, arm64 nodes run the same multi-architecture images, and the operator's software catalog entry lists arm64 as supported.

Air-gapped clusters are supported on both platforms by mirroring the IOMETE images to a registry inside your network.

The data plane also needs a PostgreSQL database, supported object storage and enough cluster capacity: the IOMETE services alone request ~14 vCPU and ~36 GiB of memory. See [Prerequisites](./prerequisites.md#cluster-sizing) for sizing.

## Installing the Operator

You install the operator in one of two ways, depending on your platform. Both need cluster-admin access, because the operator adds a cluster-wide custom resource definition and watches `IometeDataPlaneEnterprise` resources in every namespace.

| Platform | Install from | Operator runs in |
| -- | -- | -- |
| Kubernetes | The `install.yaml` published for each release in [iomete-artifacts](https://github.com/iomete/iomete-artifacts/tree/main/iomete-operator). For 1.1.0: `https://raw.githubusercontent.com/iomete/iomete-artifacts/main/iomete-operator/1.1.0/install.yaml` | `iomete-operator-system` |
| Red Hat OpenShift | The OpenShift software catalog (OperatorHub), catalog source `certified-operators`, channel `stable` ([Red Hat Ecosystem Catalog listing](https://catalog.redhat.com/en/software/container-stacks/detail/69fa4dafbbd551bf132c144e)). See [Deploying IOMETE on Red Hat OpenShift](../openshift.md) | `openshift-operators` |

To install the chart with Helm and manage upgrades yourself instead, follow the [On-Premises Deployment Guide](../on-prem/install.md). These pages don't cover moving an existing Helm installation to the operator, so keep managing such an installation with Helm.

## Pages in This Section

| Page | What it covers |
| -- | -- |
| [Prerequisites](./prerequisites.md) | Registry access, cluster sizing, PostgreSQL, object storage and namespaces to prepare before you install |
| [Install](./install.md) | Installing the operator on Kubernetes or OpenShift, verifying the installation, reaching the console and removing the operator |
| [Configuration](./configuration.md) | How the custom resource maps to chart values, keeping credentials in Secrets and a complete example |
| [Air-Gapped Installation](./air-gapped.md) | Mirroring the images and pointing IOMETE at your registry |
| [Operations](./operations.md) | Checking health, upgrading and uninstalling |
| [Release Notes](./release-notes.md) | What changed in each operator release |
