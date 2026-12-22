---
title: Private Docker Registry
sidebar_label: Private Docker Registry
description: Connect private Docker registries to IOMETE so Spark jobs and other workloads can pull images from Docker Hub, AWS ECR, GCP, DigitalOcean, and Quay.io.
last_update:
  date: 12/16/2026
  author: Maksym Kryvchun
---

import Img from '@site/src/components/Img';

## Overview

When running Spark jobs or other workloads on IOMETE, you may need to pull images from a private Docker registry. The **Docker Settings** page lets you register credentials for any container registry so the platform can authenticate on your behalf.

Navigate to the **Admin Portal**, then open **Docker Settings** in the left sidebar under **Compute** to see your configured registries.

<Img src="/img/user-guide/docker-registries/docker-registries.png" alt="Docker Registries list" />

Each registry entry shows its **Name**, **Host**, and the Kubernetes **Namespaces** it is deployed to. One registry can serve several namespaces, so you only need to add each registry once.

## Adding a Registry

Click **New Docker registry** to open the **Create Docker registry** drawer.

<Img src="/img/user-guide/docker-registries/docker-registries-create.png" alt="Create Docker registry drawer" />

Fill in the following fields:

| Field | Description |
|-------|-------------|
| **Name** | A unique identifier for this registry. Cannot be changed after creation. |
| **Host** | The registry server URL (e.g. `docker.io` for Docker Hub). |
| **Deploy to Kubernetes namespaces** | One or more namespaces. If you have several data planes, each namespace is shown with its data plane. The pull secret is created in every selected namespace. |
| **Username** | Your registry account username or access token. |
| **Password** | Your registry account password or access token. |

Click **Create** to save. The new registry appears in the table immediately.

If a namespace you add already has a Kubernetes Secret with the registry's name, IOMETE saves the registry for the namespaces it can update and shows a warning listing the conflicting namespace. If no selected namespace can be updated, nothing is saved and an error names the namespace. Remove the conflicting Secret or pick other namespaces, then save again.

## Configuring a Registry

Click the **⋮** menu on any row and select **Configure**.

<Img src="/img/user-guide/docker-registries/docker-registries-actions.png" alt="Registry row actions menu" />

The **Configure Docker registry** drawer is pre-filled with the current values, except the password.

1. Change what you need, for example add or remove namespaces. Jobs in a removed namespace can no longer pull from this registry.
2. Retype the **Password**. This is the only field you must fill in every time.
3. Click **Save**.

<Img src="/img/user-guide/docker-registries/docker-registries-edit.png" alt="Configure Docker registry drawer" />

## When Some Namespaces Fail

This applies when you create or configure a registry.

- If some namespaces can't be updated, IOMETE still saves the registry and shows a warning listing them. To retry, open **Configure** again, retype the password and click **Save**.
- If you removed a namespace and IOMETE couldn't clean it up, that namespace stays on the registry's list until a later save succeeds.
- If no namespace can be updated, nothing is saved and an error is shown.

## Deleting a Registry

Click the **⋮** menu on any row and select **Delete**. Confirm in the dialog that appears.

<Img src="/img/user-guide/docker-registries/docker-registries-delete.png" alt="Delete Docker Registry confirmation" />

This action cannot be undone. Running or scheduled Spark jobs that use this registry become invalid and fail to pull their images.

If IOMETE can't remove the registry from one of its namespaces, the delete fails. Try again.

## Using a Registry in a Spark Job

When creating or editing a Spark job, go to the **Application** section. Pick the registry in **Docker registry**, then enter the full image path in **Docker image**.

The **Docker registry** dropdown only lists registries deployed to the job's namespace on its data plane. If you change the namespace, a registry that doesn't serve it is switched back to `default`.

## Merging Registry Copies

In older versions, each registry served one namespace, so you may have added the same registry several times. To merge these copies into one:

1. Configure one of the copies, or create a new registry, and add every namespace that needs it.
2. Point each job that uses an old copy at this registry.
3. Delete the old copies.

Keep the copy whose name most jobs already use, so fewer jobs need repointing.

## Registry-Specific Setup

### Docker Hub

**Host**: `docker.io`  
**Username**: your Docker Hub username  
**Password**: your Docker Hub password or access token

### AWS ECR

AWS ECR uses short-lived tokens. Generate one before adding the registry:

```bash
aws ecr get-login-password --region YOUR_REGION
```

**Host**: `YOUR_AWS_ACCOUNT_ID.dkr.ecr.YOUR_REGION.amazonaws.com`  
**Username**: `AWS`  
**Password**: the token output by the command above

For details, see the [AWS ECR authentication docs](https://docs.aws.amazon.com/AmazonECR/latest/userguide/registry_auth.html).

### Quay.io

**Host**: `quay.io`  
**Username**: your Quay.io username  
**Password**: your Quay.io password

### DigitalOcean

Create an API token with **Read** access in the DigitalOcean control panel under **API → Tokens/Keys**, then use the token for both username and password.

**Host**: `registry.digitalocean.com`  
**Username**: your API token  
**Password**: your API token

See [DigitalOcean container registry docs](https://docs.digitalocean.com/products/container-registry/how-to/use-registry-docker-kubernetes/) for more.

### GCP / Google Container Registry

**Host**: `gcr.io` (US region; see [GCR docs](https://cloud.google.com/container-registry/docs/pushing-and-pulling) for other regions)  
**Username**: `_json_key`  
**Password**: the full contents of your GCP service account JSON key file

The service account must have the **Storage Object Viewer** IAM role on the `artifacts.YOUR_GCP_PROJECT.appspot.com` bucket.

See [GCR advanced authentication](https://cloud.google.com/container-registry/docs/advanced-authentication) for details.

## Resources

- [Kubernetes: Pull an Image from a Private Registry](https://kubernetes.io/docs/tasks/configure-pod-container/pull-image-private-registry/)
- [AWS ECR Registry Authentication](https://docs.aws.amazon.com/AmazonECR/latest/userguide/registry_auth.html)
- [DigitalOcean Container Registry with Kubernetes](https://docs.digitalocean.com/products/container-registry/how-to/use-registry-docker-kubernetes/)
