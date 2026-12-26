---
title: Supported Releases
sidebar_label: Supported Releases
description: Which IOMETE releases are supported, and when their support ends.
last_update:
  date: 12/25/2026
  author: Maksym Kryvchun
---

Starting with 4.1.0, the first minor release of each month is an **STS (short-term support) release**:

- It is supported for 3 months from its release date.
- It gets security and critical fixes as patch releases, for example 4.3.1.
- Other releases get fixes only through the next release.

If you don't upgrade to every release, install an STS release, and move to a newer STS release before support for yours ends.

{/* supported-releases:start */}

| Release | Released | End of support |
| --- | --- | --- |
| 4.2.0 (STS) | December 26, 2026 | March 26, 2027 |
| 4.1.0 (STS) | November 30, 2026 | February 28, 2027 |
| 3.19.x | Earlier | February 28, 2027 |

{/* supported-releases:end */}

3.19.x is an exception while the policy starts, supported until the same date as 4.1.0. 4.0.x is no longer supported: upgrade to 4.1.0 or a newer STS release to keep getting fixes.

[Marketplace jobs](./marketplace-jobs.md) are not included: 4.0.x and 3.19.x get no new job versions or fixes.

A release past its end of support gets no more fixes. To keep getting them, upgrade to a supported STS release.
