---
slug: /ldap-configuration
title: LDAP Configuration
description: Connect IOMETE to an LDAP or Active Directory server to import users and groups and authenticate sign-ins against the directory.
sidebar_label: LDAP Configuration
last_update:
  date: 12/28/2026
  author: Maksym Kryvchun
---

import Img from '@site/src/components/Img';

## LDAP Configuration Overview

If your organization already manages users in LDAP or Active Directory, you can connect IOMETE to that directory to import users and groups and let LDAP users sign in with their existing credentials.

Open **Settings → IAM → LDAP** to configure the integration. Only users with the **IAM Manager** admin role can access this page.

:::info
Each IOMETE installation supports a single, platform-wide LDAP configuration. The configuration is shared across all workspaces and clusters in the installation.
:::

## Configuration

### General Options

The **General Options** section includes the following settings:

- **Connection URL**: The URL to connect to your LDAP server. Example: `ldap://openldap.infra.svc:389`. Use `ldaps://` to encrypt the connection, for example `ldaps://ds.example.com:636`, and see [LDAPS Certificate Validation](#ldaps-certificate-validation). Without a port, IOMETE uses `389` for `ldap://` and `636` for `ldaps://`.
- **Bind DN**: The distinguished name (DN) used for binding to the LDAP server. This bind DN must have the necessary permissions on the LDAP directory. Example: `cn=admin,dc=iomete,dc=com`
- **Bind credential**: The password for the bind DN.

<Img src="/img/user-guide/iam/ldap/ldap-general-options.png" alt="LDAP general options with Connection URL, Bind DN, and Bind credential fields" maxWidth="600px" />

Use **Test connection** after entering the **Connection URL** to verify that IOMETE can reach the LDAP server.

Use **Test authentication** after entering the **Connection URL**, **Bind DN**, and **Bind credential** to verify that the bind credentials work.

### User Searching and Updating

Defines the LDAP query parameters for locating and filtering users in the directory.

#### User Search

- **Users DN**: The full DN where the users are located in the LDAP directory. This DN is the parent of LDAP users. Example: `ou=users,dc=iomete,dc=com`.
- **User object classes**: A comma-separated list of object classes that identify LDAP user objects. Example: `inetOrgPerson, organizationalPerson`.
- **Custom user LDAP filter** _(Optional)_: Add a custom filter to refine user search. Enter one LDAP filter per line in the editor.

<Img src="/img/user-guide/iam/ldap/ldap-user-setting.png" alt="LDAP configuration User Search section with Users DN, User object classes, and Custom user LDAP filter" maxWidth="600px" />

Use **Validate user filters** to check each non-empty filter line before saving. See [Validating LDAP Filters](#validating-ldap-filters) for details.

#### User Attribute Mappings

Map each IOMETE user attribute to the corresponding LDAP attribute so that user information is correctly retrieved from the directory.

- **username**: LDAP attribute mapped as the IOMETE username. Commonly `uid` for many LDAP servers, and `sAMAccountName` or `cn` for Active Directory.
- **email**: LDAP attribute mapped as the IOMETE email. Typically `mail` for most LDAP servers.
- **firstName**: LDAP attribute mapped as the IOMETE first name. Default `cn` (common name).
- **lastName**: LDAP attribute mapped as the IOMETE last name. Commonly `sn` (surname).

<Img src="/img/user-guide/iam/ldap/ldap-user-attribute-mapping.png" alt="LDAP user attribute mappings with username, email, firstName, and lastName fields" maxWidth="600px" />

To mark some imported users as service accounts based on an LDAP attribute, enable **Use service-account**. Three columns appear:

- **User attribute**: Always `userType` (read-only). This is the IOMETE-side identifier.
- **LDAP attribute**: The LDAP attribute that IOMETE inspects on each user. Example: `employeeType`.
- **Attribute value**: The value that marks the user as a service account. Example: `Service`.

Imported users whose LDAP attribute equals this value are created as service accounts instead of person accounts. You can manage their API access with [service account access tokens](../access-tokens/service-account.md).

<Img src="/img/user-guide/iam/ldap/ldap-service-account.png" alt="LDAP user attribute mappings with Use service-account enabled and the userType, LDAP attribute, and Attribute value columns" maxWidth="600px" />

### Group Search

Defines how LDAP groups are searched and mapped, including the DN base, object classes, filter, and group attribute mappings. This section is optional.

Select **Group searching and updating** to enable group sync. When the checkbox is unchecked, the rest of the group fields are hidden and IOMETE only syncs users.

- **Groups DN**: Defines the LDAP tree where groups are located. Example: `ou=groups,dc=iomete,dc=com`.
- **Group object classes**: A comma-separated list of object classes that identify LDAP group objects. Example: `groupOfNames`.
- **Custom group LDAP filter** _(Optional)_: Add a custom filter to refine group searches. Enter one LDAP filter per line in the editor.

<Img src="/img/user-guide/iam/ldap/ldap-group-setting.png" alt="LDAP Group Search section with Group searching and updating enabled, Groups DN, Group object classes, and Custom group LDAP filter" maxWidth="600px" />

Use **Validate group filters** to check group filter lines before saving.

#### Group Attribute Mappings

Fill these attributes for the LDAP group records you want to import from the directory.

- **name**: The LDAP attribute used for group names and RDN is typically `cn`. For example, a group's DN might look like `cn=Group1,ou=groups,dc=example,dc=org`.
- **membership**: The LDAP attribute used for group membership mapping is typically `member`.
- **membershipAttributeType**: Specifies the type of the membership attribute. Choose `DN` or `UID`. `DN` represents the full path to the user in the directory, while `UID` refers to the user's unique identifier.

<Img src="/img/user-guide/iam/ldap/ldap-group-attribute-mapping.png" alt="LDAP group attribute mappings with name, membership, and membershipAttributeType fields" maxWidth="600px" />

### Sync Settings

Use **Periodic full sync** to control whether IOMETE regularly synchronizes LDAP users and groups. When enabled, enter the full sync period in seconds. The minimum is `5` seconds, and the default is `86400` seconds (24 hours).

<Img src="/img/user-guide/iam/ldap/ldap-sync-settings.png" alt="LDAP sync settings with Periodic full sync enabled and a 86400 second interval" maxWidth="600px" />

After filling in all required information, click **Save**.

## LDAPS Certificate Validation

From IOMETE `4.3.0`, every `ldaps://` connection checks the LDAP server's certificate. This covers **Test connection**, **Test authentication**, filter validation, saving the settings, user sign-in, and sync.

The connection is refused unless:

- A trusted certificate authority (CA) signed the certificate, directly or through intermediate certificates.
- The certificate is within its validity dates.
- The certificate lists the host name (or IP address) from your **Connection URL**.

IOMETE does not check revocation lists (CRL or OCSP), so it can accept a revoked certificate. `ldap://` connections are not encrypted and have no certificate to check.

### Trusting a Company CA

Certificates from public CAs work without extra setup. If your company's own CA signed the certificate, or it is self-signed:

1. Create a `truststore.jks` with the public CAs plus yours, and store it in a Kubernetes Secret. Follow [Custom Java Truststore](/deployment/truststore). If you already have this Secret, add your CA to its `truststore.jks` instead of building a new one, and keep its other files.
2. Point your Helm values at the Secret and run `helm upgrade`:

   ```yaml
   javaTrustStore:
     enabled: true
     secretName: java-truststore
     fileName: truststore.jks
     password: changeit
   ```

3. If you later change only the Secret, restart the identity service:

   ```bash
   kubectl rollout restart deployment/iom-identity -n iomete-system
   ```

If you set `caCertificates.jvm`, the identity service reads that JKS instead of `javaTrustStore`, so add your CA there. A PEM bundle alone (`caCertificates.pemKey`) is not enough.

### Checking Your Server Before Upgrading

Run this from a machine that can reach the LDAP server (OpenSSL 1.1.1 or later). Add `-CAfile your_ca.crt` for a company CA. For an IP address, use `-verify_ip` instead of `-verify_hostname`.

```bash
openssl s_client -connect ds.example.com:636 -servername ds.example.com \
  -verify_hostname ds.example.com -verify_return_error </dev/null
```

A passing check prints `Verification: OK` and no `verify error` lines. `openssl` trusts this machine's CAs, not IOMETE's, so a company-signed certificate still needs the truststore step above.

### Fixing a Refused Certificate

**Test connection** and **Test authentication** name the reason. Users see a normal failed sign-in. For sign-in and sync, find the reason in the `iom-identity` log.

| Reason | What to do |
| ------ | ---------- |
| The certificate is not trusted | Add the CA to the truststore. Also check that the server sends its intermediate certificates. |
| The certificate has expired or is not yet valid | Renew the certificate on the LDAP server. |
| The certificate is for another host | Use a host name listed in the certificate in the **Connection URL**, or reissue the certificate. |
| The certificate was rejected: revoked, badly signed or using a weak algorithm | Reissue the certificate. |

### Turning Validation Off Temporarily

If an upgrade locks LDAP users out before you can fix the certificate, set this Helm value and run `helm upgrade`:

```yaml
services:
  identity:
    ldap:
      trustAnyCertificate: true
```

:::warning
With this on, IOMETE accepts any certificate for any host, so another machine can pose as your LDAP server and collect passwords. Turn it off as soon as the certificate works. The setting will be removed in the next minor release.
:::

Local (non-LDAP) accounts sign in as before, so one with the **IAM Manager** role can still open the settings page.

## Validating LDAP Filters

You can validate custom user and group filters before you save the configuration.

<Img src="/img/user-guide/iam/ldap/ldap-validate-user-filters.png" alt="Validated custom user LDAP filter showing 12 valid lines and 1 warning for a filter line with no results" maxWidth="600px" />

- Use **Validate user filters** or **Validate group filters** above the relevant filter editor.
- Enter one LDAP filter per line. Blank lines are ignored.
- Each validated line shows a status in the editor:
  - Green means the line returned results.
  - Yellow means the line returned no results.
  - Red means the line produced an LDAP error.
- If the DN format is invalid, IOMETE shows an inline error on the DN field.
- If the LDAP server can't find the configured object path, IOMETE shows **No such object. Check DN and object classes.**

## LDAP Actions

After saving the integration, you can manage LDAP from the same page.

<Img src="/img/user-guide/iam/ldap/ldap-sync-actions.png" alt="LDAP action buttons: Sync all users and groups, Disable LDAP, and a menu with Remove all users and groups and Delete LDAP" maxWidth="600px" />

### Syncing All Users and Groups

Click **Sync all users** or **Sync all users and groups** to synchronize the current LDAP users and groups with the IOMETE user and group database.

### Removing Imported Users and Groups

Click **Remove all users** or **Remove all users and groups** to delete previously imported LDAP data from IOMETE without deleting the LDAP configuration itself.

### Enabling or Disabling LDAP

Use **Enable LDAP** or **Disable LDAP** to turn the integration on or off. When LDAP is disabled, imported LDAP users can no longer sign in until it is enabled again.

### Deleting LDAP

Click **Delete LDAP** to permanently remove the LDAP configuration and the LDAP users and groups imported through it.

## Soft-Delete Behavior

When the `identitySoftDelete` feature flag is enabled, LDAP sync uses an archive-and-restore flow instead of hard-deleting imported LDAP records.

- **Full sync**: Existing LDAP users and groups are updated, previously archived LDAP users and groups are restored, new LDAP users and groups are created, and LDAP users and groups that no longer exist in the directory are archived. Before rebuilding the current LDAP state, IOMETE also soft-deletes LDAP user-group, user-role, group-role, and group-to-group mappings, then recreates the current mappings from the latest sync result.
- **Remove all users** or **Remove all users and groups**: IOMETE soft-deletes all LDAP-origin users, groups, and LDAP mappings, but keeps the LDAP integration settings so you can sync again later.
- **Delete LDAP**: IOMETE soft-deletes the LDAP integration record and soft-deletes all LDAP-origin users, groups, and LDAP mappings. After the delete completes, the page returns to create mode.
- **Event logs**: Full sync still writes the standard **LDAP Sync** audit entry. In the soft-delete path, IOMETE also writes `iam-users` / `USERS_SYNCED` and `iam-groups` / `GROUPS_SYNCED` event-log entries with `created`, `updated`, `restored`, and `archived` lists.

When the feature flag is disabled, full sync hard-cleans and re-imports LDAP data, and the remove/delete actions hard-delete imported LDAP users, groups, and mappings.

## Access Permissions

All operations on the LDAP page require the **IAM Manager** admin role.

| Admin role     | View | Create | Update | Enable/Disable | Sync | Remove imported | Delete |
| -------------- | ---- | ------ | ------ | -------------- | ---- | --------------- | ------ |
| IAM Manager    | Yes  | Yes    | Yes    | Yes            | Yes  | Yes             | Yes    |
| Any other role | No   | No     | No     | No             | No   | No              | No     |

## Auditing LDAP

To audit LDAP operations, go to **Administration → Event Logs** in Admin Portal. Here, you can view who performed LDAP-related actions and when.

<Img src="/img/user-guide/iam/ldap/ldap-audit.png" alt="LDAP audit logs" />

Click the `+` icon on the left of any entry to inspect the payload for that action.

<Img src="/img/user-guide/iam/ldap/ldap-audit-payload.png" alt="Expanded LDAP Sync event log entry showing the JSON payload with user and group search parameters and attribute mappings" />
