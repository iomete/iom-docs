---
title: Workspaces
description: Organize SQL worksheets using workspaces with custom folders, storage backends, and access permissions in the IOMETE SQL Editor.
sidebar_label: Workspaces
last_update:
  date: 12/17/2026
  author: Abhishek Pathania
---

import { DotsThreeVertical } from "@phosphor-icons/react";
import Img from '@site/src/components/Img';

Workspaces in IOMETE provide a powerful way to organize and manage your SQL worksheets within the SQL Editor. Think of workspaces as containers that group related worksheets and folders, with configurable storage backends and access permissions.

## Viewing Workspaces

In the SQL Editor, you can view all workspaces in the left sidebar under the **Worksheets** section. The workspace list includes:

- **My Workspace**: Your personal workspace (always visible)
- **Shared**: The shared workspace accessible to all users (always visible)
- **Custom Workspaces**: Any additional workspaces where you have `VIEW` or `PUT` permissions (configured via resource bundles)

<Img src="/img/user-guide/workspaces/workspace-sidebar.png" alt="Worksheets sidebar showing My Workspace, Shared, and Repositories" maxWidth="360px" />

All users can see "My Workspace" and "Shared Workspace" regardless of permissions. Other workspaces appear if you have at least `VIEW` or `PUT` permission.

## Creating a New Workspace

To create a new workspace:

1. Click the three-dot menu <DotsThreeVertical size={16} weight="duotone"/> next to **Worksheets** in the SQL Editor.
2. Select **New workspace** from the menu.
3. Fill in the workspace details in the dialog.

<Img src="/img/user-guide/workspaces/workspace-create-dialog.png" alt="Create workspace form with Name, Storage configuration, and Resource bundle fields" maxWidth="672px" centered />

### Workspace Configuration

When creating a workspace, you need to configure:

**Basic Information:**

- **Name**: A unique identifier for your workspace. Choose descriptive names that reflect the workspace purpose (e.g., "Data Analytics", "Marketing Reports")

:::warning Workspace Name Uniqueness
The workspace name must be unique across the entire IOMETE instance to ensure there is no overlap in file paths.
:::

**Storage Configuration:**

- **Storage Config**: Select from available [storage configurations](/user-guide/storage-configs) based on your permissions. Only storage configs that you have access to through resource bundles will be visible in the dropdown.

**Access Control:**

- **Resource Bundle**: Select the required [resource bundle](/user-guide/ras/resource-bundles) to manage workspace access permissions

:::warning Access Control
Only **domain owners** can create workspaces. The selected resource bundle determines who can access the workspace and what level of permissions they have.
:::

## Managing Folders

Folders help organize worksheets within workspaces. You can create hierarchical folder structures to better categorize your SQL scripts.

### Adding Folders

To create a new folder:

1. Right-click on a workspace or existing folder.
2. Select **New folder** from the context menu (visible only if you have `PUT` permission).
3. Enter a name for the folder and confirm.

<div class="row">
    <div class="col col--6">
      <Img src="/img/user-guide/workspaces/workspace-folder-access.png" alt="My Workspace menu with New folder alongside worksheet, dashboard, and import actions" maxWidth="366px" />
    </div>
    <div class="col col--6">
      <Img src="/img/user-guide/workspaces/workspace-folder-name.png" alt="Entering Analytics as the name of a new folder in My Workspace" maxWidth="366px" />
    </div>
  </div>

The folder will be created inside the selected workspace or parent folder.

### Moving Folders

To move a folder to a different location:

1. Right-click on the folder and select **Move**.
2. A dialog will show available target workspaces (only workspaces where you have `PUT` permission).
3. Select the target workspace and optionally choose a destination folder.
4. Confirm the move.

:::warning Name Conflicts
If a folder with the same name already exists in the destination, the move operation will fail. You'll need to rename one of the folders before proceeding.
:::

### Deleting Folders

To delete a folder:

1. Right-click on the folder and select **Delete** (only workspaces where you have `PUT` permission).
2. Confirm the deletion.

:::danger Permanent Deletion
When you delete a folder, all worksheets and subfolders inside it will be permanently removed. This action cannot be undone.
:::

## Managing Worksheets

Worksheets are SQL documents that contain your queries and scripts. They can be organized within folders and moved between workspaces.

### Adding Worksheets

To create a new worksheet:

1. Right-click on a workspace or folder.
2. Select **New worksheet**.
3. Enter a name for the worksheet and confirm.

### Moving Worksheets

To move a worksheet to a different location:

1. Right-click on the worksheet and select **Move**.
2. Choose from available workspaces.
3. Optionally select a destination folder or subfolder.
4. Confirm the move.

<Img src="/img/user-guide/workspaces/worksheet-move-dialog.png" alt="Move worksheet dialog with Analytics selected as the destination for Welcome.sql" maxWidth="906px" />

### Deleting Worksheets

To delete a worksheet:

1. Right-click on the worksheet and select **Delete**.
2. Confirm deletion.

The worksheet will be permanently removed.

## Access Permissions

Workspace access is controlled through [resource bundle](/user-guide/ras/resource-bundles) and follows a hierarchical permission model:

### Workspace

- **CREATE**: Only Domain Owners can create new workspaces

### Folders & Worksheets

**Domain Owners**: Have all permissions by default

**Bundle-based Access**: Permissions are assigned to selected people or groups through resource bundles

#### VIEW Permission

- View all folders and worksheets inside the workspace
- Execute the contents of worksheets

#### PUT Permission

- Create new folders and worksheets inside the workspace.
- Rename and duplicate existing worksheets.
- Move folders and worksheets within the same workspace or from other workspaces (where they have `PUT` access).
- Delete folders and worksheets inside the workspace.
- Cannot edit the contents of files.

<Img src="/img/user-guide/workspaces/workspace-worksheet-content-disable.png" alt="Worksheet Content Update Disabled" />

Editing worksheet contents within custom workspaces is planned for a future release.

## Storage Integration

Workspaces use [storage configs](/user-guide/storage-configs) to determine where worksheets are physically stored. This allows you to:

- Store different workspaces in different storage backends.
- Organize data based on compliance or business needs.

Each workspace is associated with a specific storage configuration during creation, and all worksheets within that workspace are stored in the configured storage backend.

## How to Enable Workspaces

From IOMETE 4.0.0, workspaces are always on and the `onboardWorkspaceRas` feature flag is no longer configurable. On 3.12.x through 3.19.x, your platform administrator controls the workspace feature through that flag. To enable it, add the following to the Helm `values.yaml`:

```yaml
features:
  onboardWorkspaceRas:
    enabled: true
```
