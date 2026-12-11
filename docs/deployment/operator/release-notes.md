---
title: IOMETE Operator Release Notes
sidebar_label: Release Notes
description: Release notes for the IOMETE Operator. Learn which IOMETE chart each operator release bundles and what changed for you in each release.
last_update:
  date: 12/11/2026
  author: Abhishek Pathania
---

import Mailer from '@site/src/components/Mailer';
import { Release, NewFeatures, Improvements, BugFixes, ReleaseDescription, BreakingChanges } from '@site/src/components/Release';

<Mailer/>

Each IOMETE Operator release bundles one IOMETE Data Plane Enterprise chart, so the operator version you run decides which IOMETE version runs. This page covers what changed in the operator itself. For what changed in IOMETE, read the [platform release notes](../on-prem/release-notes/index.md) for the chart version a release bundles, listed in [Versions in Each Operator Release](./index.md#versions-in-each-operator-release).

<Release version="1.1.0" date="December 11, 2026">
  <ReleaseDescription>
    Operator 1.1.0 bundles chart 4.1.0, so upgrading from 1.0.x upgrades every data plane from IOMETE 4.0.3 to 4.1.0. Before you approve or apply the upgrade, give the cluster the registry pull token and back up PostgreSQL, as described in [Upgrading from 1.0.x to 1.1.0](./operations.md#upgrading-from-10x-to-110). This release was validated on Red Hat OpenShift 4.22 and 5.0, and on Amazon EKS with arm64 (Graviton) nodes.
  </ReleaseDescription>

  <BreakingChanges>
    - **License-Gated Registry**: The data plane images and the chart moved to `iometerelease.azurecr.io`, which is also the chart's default `docker.repo`, `iometerelease.azurecr.io/iomete`. Pulling from it needs the pull token that comes with your IOMETE license, either in an `iomete-pull-secret` Secret listed in `spec.docker.imagePullSecrets` or, on OpenShift, in the global pull secret. Without it, data plane pods fail with `ErrImagePull`. The operator and bundle images stayed on `iomete.azurecr.io` and pull anonymously, so installing the operator needs no token. See [Registry Access](./prerequisites.md#registry-access).
    - **Public Registry for Existing Data Planes**: A data plane whose custom resource sets `spec.docker.repo` to `iomete.azurecr.io/iomete` keeps pulling from the public registry, which works only until that registry stops allowing anonymous pulls. The two registries can hold different images under the same Spark tag, and the license-gated registry is the supported source. Switch `spec.docker.repo` to `iometerelease.azurecr.io/iomete` after the upgrade.
  </BreakingChanges>

  <NewFeatures>
    - **IOMETE 4.1.0**: Bundled the IOMETE Data Plane Enterprise chart 4.1.0. See the [platform release notes](../on-prem/release-notes/index.md) for what changed in IOMETE.
    - **arm64 Support**: Declared support for amd64 and arm64 nodes, on Kubernetes and OpenShift. The software catalog lists both architectures. arm64 was validated on Amazon EKS with Graviton nodes, and OpenShift arm64 nodes run the same multi-architecture images.
  </NewFeatures>

  <Improvements>
    - **Supported Architectures**: Built the operator image for amd64 and arm64 only. IBM Z (s390x) and IBM Power (ppc64le) aren't supported, and the data plane never ran on them.
    - **Spark Versions**: Stopped setting `docker.defaultSparkVersion`, because chart 4.1.0 defaults to `4.2.1-v1`. The operator still sets `docker.additionalSparkVersions` to `[3.5.9-v1]`, which removes `4.1.3-v3` from the chart's list because that image doesn't run as the arbitrary user ID OpenShift assigns. Remove `spec.docker.defaultSparkVersion` from your custom resource if it's set, because 1.1.0 now applies it.
    - **Software Catalog Entry**: Listed the license prerequisite and both ways to give the cluster the pull token in the operator's description in the OpenShift software catalog. The operator's valid subscription is **IOMETE License**.
    - **Example Custom Resource**: Changed the example the software catalog offers to keep the database and storage credentials in Secrets, and to set `docker.repo` and the `iomete-pull-secret` image pull Secret for the license-gated registry.
    - **Spark Admission Policy**: Allowed the operator to create the `ValidatingAdmissionPolicy` and `ValidatingAdmissionPolicyBinding` that chart 4.1.0 adds for Spark on Kubernetes 1.32 and later, when the restricted Spark identities are on. With workload identity, they stay off unless you set `serviceAccount.restrictSparkJobs: true`, which needs Kubernetes 1.32 or later, as described in [Object Storage](./prerequisites.md#object-storage).
    - **Spark Operator CRDs Unchanged**: Charts 4.0.3 and 4.1.0 ship the same Spark Operator and Doris CRDs, so the upgrade from 1.0.x needs no CRD apply.
  </Improvements>

  <BugFixes>
    - **Operator Icon**: Replaced the icon in the operator's ClusterServiceVersion with a valid SVG. The previous PNG failed to decode.
  </BugFixes>
</Release>

<Release version="1.0.2" date="December 10, 2026">
  <ReleaseDescription>
    Operator 1.0.2 bundles chart 4.0.3, the same as 1.0.1, so upgrading replaces only the operator pod and no data plane pod restarts.
  </ReleaseDescription>

  <Improvements>
    - **Operator Image Base Packages**: Updated the operating system packages of the operator image, which brought it to health grade A in the Red Hat Ecosystem Catalog.
  </Improvements>
</Release>

<Release version="1.0.1" date="December 9, 2026">
  <ReleaseDescription>
    Operator 1.0.1 bundles chart 4.0.3, the same as 1.0.0, so upgrading replaces only the operator pod and no data plane pod restarts.
  </ReleaseDescription>

  <Improvements>
    - **Red Hat Certification**: Added a `/licenses` directory with the license terms to the operator image, as Red Hat certification requires.
  </Improvements>
</Release>

<Release version="1.0.0" date="November 20, 2026">
  <ReleaseDescription>
    The first release of the IOMETE Operator. It bundles chart 4.0.3, IOMETE 4.0.3.
  </ReleaseDescription>

  <NewFeatures>
    - **IOMETE Operator**: Added the operator, which installs the IOMETE data plane from one `IometeDataPlaneEnterprise` custom resource and keeps it matching that resource. See the [IOMETE Operator overview](./index.md).
    - **Kubernetes and OpenShift**: Published an `install.yaml` for each release for Kubernetes 1.31 and later, and the operator in the `certified-operators` catalog, channel `stable`, for Red Hat OpenShift 4.18 and later.
    - **Spark Versions**: Set Spark `4.2.1-v1` as the default version for compute clusters and Spark jobs, with `3.5.9-v1` as an additional version. Both run as the arbitrary user ID OpenShift assigns.
  </NewFeatures>
</Release>
