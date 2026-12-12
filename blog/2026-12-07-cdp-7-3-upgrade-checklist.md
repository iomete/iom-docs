---
title: "CDP 7.1.9 to 7.3 Upgrade: A Planning Checklist for 2026"
description: "Plan your CDP 7.1.9 to 7.3 upgrade: support dates, direct upgrade paths, the JDK 17 move, Cloudera Manager versions, Hive 3, and the new release rhythm."
keywords: [cdp 7.3 upgrade, cdp 7.1.9 end of support, cloudera 7.3.2 upgrade, jdk 17 cloudera, cloudera manager 7.13, hive 3 end of life, cloudera upgrade checklist]
slug: cdp-7-3-upgrade-checklist
authors: aytan
tags2: [Technical, Educational]
topic: migration
format: guide
cover:
  theme: apricot
  kicker: Upgrade guide
  big: "CDP 7.3 upgrade"
  caption: "Plan it in order"
date: 12/07/2026
hide_table_of_contents: false
last_update:
  date: 2026-12-07
  author: Aytan Jalilova
---

import FAQSection from '@site/src/components/FAQSection';

If you run CDP Private Cloud Base 7.1.9, you have until October 2028 before support ends. If you run 7.3.1, you have until the end of December 2026. The 7.3 line from 7.3.2 onward is supported until March 2032, so most teams now plan a move to 7.3.x.

This checklist is for platform teams planning that upgrade. It puts the steps in the order that avoids the failures other teams have reported, with Cloudera's own documentation linked at each step.

{/* truncate */}

## Start From the Support Dates

The support dates tell you how much time you have, and the [Cloudera Support Lifecycle Policy](https://www.cloudera.com/services-and-support/support-lifecycle-policy.html) is the place to read them. Cloudera treats each date as the last day of that month, and says future dates may move later but not earlier.

| Your current release | End of support | Suggested timing |
|---|---|---|
| 7.1.7 or 7.1.8 | Already ended (August 2025, August 2024) | Now |
| 7.3.1 | December 2026 | Now |
| 7.1.9 | October 2028 | 2027, leaving a buffer before the JDK 17 question below |
| 7.3.2 and later | March 2032 | Keep current within 7.3.x |

Put the date in your risk register. A known end date is easier to defend in a budget meeting than a vague "soon".

## Check That You Have a Direct Upgrade Path

A direct, one-step, in-place upgrade to Runtime 7.3.2 is supported only from 7.1.7 SP3, 7.1.9 SP1, 7.3.1 and 7.2.18, per the [7.3.2 release summary](https://docs.cloudera.com/cdp-private-cloud/latest/release-summaries/topics/announcement-202603-732.html). Any other version first needs an upgrade to one of these bridge versions.

So the first task is a precise inventory:

- [ ] Runtime version, service pack and cumulative hotfix on every cluster
- [ ] Cloudera Manager version on every cluster
- [ ] Every installed service, including add-ons such as Cloudera Flow Management
- [ ] Custom Java code, UDFs, connectors and third-party agents running on cluster hosts

A cluster that is one service pack short of a bridge version adds a full upgrade cycle to your plan. Find that out in week one.

## Move Every Host to JDK 17 First

From Runtime 7.3.2 and Cloudera Manager 7.13.2, JDK 17 is mandatory. Cloudera advises you to move to a JDK 17 compatible release, install JDK 17, and only then upgrade, per its [JDK upgrade path guide](https://docs.cloudera.com/cdp-private-cloud-upgrade/latest/upgrade-cdp/topics/ug_jdk8-cdp.html). Version 7.3.2 drops JDK 8 and JDK 11 entirely.

Plan for three things that a JDK change touches:

1. **Truststores.** The default `cacerts` location changes with the JDK. Custom certificates, such as those for TLS to Active Directory or LDAP, don't move on their own. Re-import them, or sign-in and service connections fail.
2. **Your own Java code.** UDFs, custom connectors and agents must run on JDK 17. Cloudera's 7.3.2 upgrade advisor notes that rolling back to an earlier Java version after the upgrade is not possible, so test this code before, not after.
3. **JVM options.** Old flags such as `-XX:+UseConcMarkSweepGC` fail on JDK 17. Search your safety valves and scripts for them.

If you start from 7.1.9 or 7.3.1 with Cloudera Manager 7.11.3 CHF7 or later, you can switch to JDK 17 before the runtime upgrade. That gives you a clean point to test custom code with a known rollback.

## Upgrade Cloudera Manager Before the Runtime

Cloudera Manager 7.13.2 runs only on JDK 17, so finish the JDK move above before you upgrade it. Then bring Cloudera Manager to a version that supports your target runtime. Cloudera Manager 7.13.2 is the minimum for Runtime 7.3.2, and later service packs need later Cloudera Manager releases, per [Cloudera Manager version information](https://docs.cloudera.com/cloudera-manager/7.13.2/cloudera-manager-installation/topics/cdpdc-cm-version-information.html).

One public case shows why Cloudera Manager goes before the runtime. A team upgraded a test cluster from 7.1.9 to 7.3.2 while still on Cloudera Manager 7.11.3. [Atlas would not start](https://community.cloudera.com/q-a-19/atlas-fails-to-start-after-upgrade-cdh-7-1-9-7-3-2-0-ga-119898): its JVM command still carried CMS garbage collector flags that JDK 17 rejects (May 2026). Configuration overrides did not help. Moving to Cloudera Manager 7.13 fixed it.

Check the host prerequisites for the Cloudera Manager version too. Cloudera Manager 7.13.2 needs Python 3.11 on all hosts, and 7.13.2 SP1 accepts Python 3.11 or 3.12.

## Plan for the Two-Week Release Rhythm

Since November 13, 2026, Cloudera no longer releases service packs for 7.3. New releases increment the third digit, such as 7.3.3 and 7.3.4, about every two weeks. Fixes arrive only in the latest 7.3.x release.

This changes how you operate after the upgrade:

- [ ] Decide how often you take a new 7.3.x release (for example, monthly or quarterly)
- [ ] Automate the test suite that gates each release
- [ ] Keep a staging cluster that matches production versions
- [ ] Track which fix you need and which release contains it

Teams used to one big upgrade every few years now need a small one on a regular schedule.

## Know What Stays on Hive 3

Upgrading to 7.3 doesn't move you to Hive 4. Apache declared the Hive 3.x line end of life on October 8, 2024, and CDP 7.3.1 is still based on Hive 3. When a user asked about Hive 4 in February 2026, Cloudera staff replied that the product team [had not decided yet](https://community.cloudera.com/q-a-19/when-will-cloudera-on-base-support-hive-4-118638). Many Hive 4 fixes are backported.

If a specific Hive fix matters to you, ask whether its JIRA is backported to your target release. Cloudera support answered that kind of question in the same thread.

## Check Dependencies in Two Places

Check each external dependency against both the [support matrix](https://supportmatrix.cloudera.com/) and the release notes. They can disagree. In December 2026 a user found the matrix listing Oracle 19c as supported for 7.3.2 and 7.3.3, while the release notes said it wasn't. Cloudera [confirmed the matrix was right](https://community.cloudera.com/q-a-19/oracle-19c-compatibility-with-7-3-2-and-7-3-3-120210) and corrected the notes the next day.

Write down every answer you get, with the date. Your auditors and your successor will ask.

## Watch the Dates Under Your Platform

Your platform's support date is only as good as the support dates of what it runs on. In June 2026 a user noted that 7.1.9 depends on OpenJDK 17, whose support they expected to end on December 31, 2027, before 7.1.9 itself ends in October 2028. Cloudera staff replied that [no runtime supports JDK 21 yet](https://community.cloudera.com/q-a-19/support-of-openjdk-17-119984), that work on it is underway, and that Cloudera would communicate before any end of support.

Check your own JDK vendor's dates and your operating system's dates. If one of them ends before your platform does, that is your real deadline.

## Decide Whether to Upgrade, Move, or Both

The 7.3 upgrade is a project of its own: inventory, bridge versions, JDK 17, Cloudera Manager, testing. Before you staff it, compare it against one alternative evaluated with the same rigor. Many teams do both: upgrade the clusters that must stay, and move the workloads that fit a different platform.

If you evaluate an alternative, use the same three workloads for both paths: one heavy batch job, one interactive dashboard, and one table with strict access policies. Our guide to [Cloudera and Hadoop alternatives](/resources/blog/cloudera-alternatives) compares the main paths.

IOMETE is one option in that comparison. It is a self-hosted lakehouse on Apache Iceberg and Apache Spark that deploys onto your own [Kubernetes or OpenShift cluster](/resources/deployment/on-prem/install), next to your existing platform. Its 4.1.0 release can connect an external Iceberg REST catalog per domain, which helps when you compare engines on the same tables. You can test it for 60 days with the [free trial](https://iomete.com/pricing/free-trial).

## Sources

- [Cloudera Support Lifecycle Policy](https://www.cloudera.com/services-and-support/support-lifecycle-policy.html)
- [Cloudera Base on premises 7.3.2 Release Summary](https://docs.cloudera.com/cdp-private-cloud/latest/release-summaries/topics/announcement-202603-732.html)
- [Cloudera JDK upgrade path options](https://docs.cloudera.com/cdp-private-cloud-upgrade/latest/upgrade-cdp/topics/ug_jdk8-cdp.html)
- [Cloudera Manager version information](https://docs.cloudera.com/cloudera-manager/7.13.2/cloudera-manager-installation/topics/cdpdc-cm-version-information.html)
- [Upgrading to Cloudera Runtime 7.3.2 (upgrade advisor)](https://docs.cloudera.com/cdp-public-cloud/cloud/cdp-upgrade-advisor/topics/mc-upgrading_to_runtime_7_3_2.html)
- [Apache Hive downloads and release status](https://hive.apache.org/general/downloads/)

<FAQSection faqs={[
  {
    "question": "When does CDP 7.1.9 support end?",
    "answer": "CDP Private Cloud Base 7.1.9 support ends in October 2028, according to Cloudera's support lifecycle policy, which counts the date as the last day of that month. CDP 7.3.1 support ends in December 2026, and the 7.3 line from 7.3.2 is supported until March 2032. If you evaluate an alternative in parallel, IOMETE can run next to your cluster during that time.",
    "answerContent": "CDP Private Cloud Base 7.1.9 support ends in October 2028, according to Cloudera's support lifecycle policy, which counts the date as the last day of that month. CDP 7.3.1 support ends in December 2026, and the 7.3 line from 7.3.2 is supported until March 2032. If you evaluate an alternative in parallel, IOMETE can run next to your cluster during that time."
  },
  {
    "question": "Can I upgrade directly from CDP 7.1.9 to 7.3.2?",
    "answer": "Yes, from 7.1.9 SP1. Cloudera supports a direct in-place upgrade to Runtime 7.3.2 from 7.1.7 SP3, 7.1.9 SP1, 7.3.1 and 7.2.18, using Cloudera Manager 7.13.2. Other versions first need a bridge upgrade. When you compare the upgrade against a move, IOMETE gives you a separate environment on your own Kubernetes to test the same workloads.",
    "answerContent": "Yes, from 7.1.9 SP1. Cloudera supports a direct in-place upgrade to Runtime 7.3.2 from 7.1.7 SP3, 7.1.9 SP1, 7.3.1 and 7.2.18, using Cloudera Manager 7.13.2. Other versions first need a bridge upgrade. When you compare the upgrade against a move, IOMETE gives you a separate environment on your own Kubernetes to test the same workloads."
  },
  {
    "question": "Does Cloudera 7.3.2 require JDK 17?",
    "answer": "Yes. Starting with Cloudera Runtime 7.3.2 and Cloudera Manager 7.13.2, JDK 17 is mandatory, and JDK 8 and 11 are no longer supported. Install JDK 17 on all hosts and re-import custom truststore certificates before the runtime upgrade. IOMETE workloads run in containers, so their Java version comes with the Spark image rather than from host packages.",
    "answerContent": "Yes. Starting with Cloudera Runtime 7.3.2 and Cloudera Manager 7.13.2, JDK 17 is mandatory, and JDK 8 and 11 are no longer supported. Install JDK 17 on all hosts and re-import custom truststore certificates before the runtime upgrade. IOMETE workloads run in containers, so their Java version comes with the Spark image rather than from host packages."
  },
  {
    "question": "Which Cloudera Manager version do I need for Runtime 7.3.2?",
    "answer": "Cloudera Manager 7.13.2 is the minimum for Runtime 7.3.2, and later 7.3.2 service packs need matching 7.13.2 service packs. Running an older Cloudera Manager can send wrong settings to services, as one team saw with Atlas on 7.11.3. IOMETE, by comparison, installs and upgrades with Helm charts on your own Kubernetes cluster.",
    "answerContent": "Cloudera Manager 7.13.2 is the minimum for Runtime 7.3.2, and later 7.3.2 service packs need matching 7.13.2 service packs. Running an older Cloudera Manager can send wrong settings to services, as one team saw with Atlas on 7.11.3. IOMETE, by comparison, installs and upgrades with Helm charts on your own Kubernetes cluster."
  },
  {
    "question": "Does CDP 7.3 include Hive 4?",
    "answer": "No. CDP 7.3.1 is based on Hive 3, and in February 2026 Cloudera staff said the product team had not yet decided on Hive 4, while many Hive 4 fixes are backported. Apache declared the Hive 3.x line end of life on October 8, 2024. IOMETE stores tables in Apache Iceberg format behind an Iceberg REST catalog.",
    "answerContent": "No. CDP 7.3.1 is based on Hive 3, and in February 2026 Cloudera staff said the product team had not yet decided on Hive 4, while many Hive 4 fixes are backported. Apache declared the Hive 3.x line end of life on October 8, 2024. IOMETE stores tables in Apache Iceberg format behind an Iceberg REST catalog."
  },
  {
    "question": "How often does Cloudera release 7.3 updates?",
    "answer": "Since November 13, 2026, Cloudera releases new 7.3 versions about every two weeks, incrementing the third digit, such as 7.3.3 and 7.3.4, instead of shipping service packs. Fixes arrive only in the latest 7.3.x release, so plan a regular patch routine. IOMETE publishes its own release notes with every version, so you can compare change rates during an evaluation.",
    "answerContent": "Since November 13, 2026, Cloudera releases new 7.3 versions about every two weeks, incrementing the third digit, such as 7.3.3 and 7.3.4, instead of shipping service packs. Fixes arrive only in the latest 7.3.x release, so plan a regular patch routine. IOMETE publishes its own release notes with every version, so you can compare change rates during an evaluation."
  }
]} />

---

*Cloudera is a trademark of Cloudera, Inc. Apache, Apache Hive, Apache Atlas, Apache Iceberg and Apache Spark are trademarks of the Apache Software Foundation. References here are for identification purposes only and do not imply endorsement or affiliation.*
