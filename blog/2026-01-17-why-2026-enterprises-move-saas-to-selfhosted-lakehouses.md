---
title: "Why Enterprises Move from SaaS to Self-Hosted Lakehouses"
title_meta: "Why Enterprises Move from SaaS to Self-Hosted Lakehouses"
description: "How DORA, the EU AI Act and data-residency rules are changing lakehouse decisions in 2026, and what moving from SaaS to self-hosted involves in practice."
slug: why-2026-enterprises-move-saas-to-selfhosted-lakehouses
authors: aytan
tags2: ["Technical", "Company"]
topic: architecture
format: explainer
hide_table_of_contents: true
date: 01/17/2026
cover:
  theme: white
  big: "SaaS → self-hosted"
  caption: "Why enterprises move"
last_update:
  date: 2026-12-14
  author: Aytan Jalilova
---

import FAQSection from '@site/src/components/FAQSection';
import DemoCta from '@site/src/components/DemoCta';

# Why Enterprises Move from SaaS to Self-Hosted Lakehouses

Regulated enterprises are asking new questions about where their data platform runs. DORA has applied to EU financial firms since January 2025. The EU AI Act's high-risk obligations apply from 2 December 2027. Data residency rules keep spreading across Asia and the Middle East.

None of these rules bans managed SaaS. They do ask you to document your dependence on outside providers, plan your exit, and prove who can reach your data. For some teams, the simplest way to answer those questions is to run the lakehouse inside their own infrastructure.

This post covers what changed, what self-hosted means in practice, and how to decide which model fits.

<!-- truncate -->

<DemoCta variant="C" refId="blog-why-2026-enterprises-move-saas-to-selfhosted-lakehouses" position="intro" />

---

## What Changed in the Regulations

Regulators now look at the infrastructure behind your data, not just your contracts. Here are the rules that drive most conversations.

**[DORA (Digital Operational Resilience Act)](/blog/data-sovereignty-compliance-2026-dora-ai-act)** has applied since 17 January 2025. EU financial entities must manage ICT third-party risk (Article 28), assess concentration risk before they sign (Article 29), and include specific terms in their contracts, such as audit rights and exit support (Article 30). They also keep a register of information on every ICT provider.

**The EU AI Act** applies to high-risk systems listed in Annex III from 2 December 2027, after the Digital Omnibus on AI ([Regulation (EU) 2026/1744](https://eur-lex.europa.eu/eli/reg/2026/1744/oj/eng/xhtml)) moved the date from August 2026. High-risk systems need data governance, automatic logging, and human oversight. If your lakehouse feeds such a system, you need to show where training data came from and who accessed it.

**The EU Data Act** has applied since 12 September 2025. Its cloud switching rules require providers to support customers who move to another service, and switching charges, including data egress, must be withdrawn from 12 January 2027.

**Data residency laws** in countries such as India, Saudi Arabia, and China restrict some cross-border transfers or require local storage for certain data.

**The US [CLOUD Act](/blog/cloud-act-reality-check)** lets US authorities request data from providers under US jurisdiction, wherever the data is stored. Many EU organizations factor this into their risk assessments, alongside the safeguards their providers offer.

## Data Residency Is Not Data Sovereignty

Data residency is about where data is stored. [Data sovereignty](/blog/data-residency-vs-data-sovereignty) is about who controls it and which laws apply. A provider's EU region gives you residency. Whether it also gives you the level of control your regulator expects depends on the provider's terms, its technical safeguards, and your own risk assessment.

Many managed platforms now offer regional and sovereign cloud options to address these needs. Evaluate each one on its documented terms. A self-hosted platform takes a different route: the platform vendor never operates the infrastructure your data runs on, so there's one fewer party to assess.

## What Self-Hosted Means in 2026

Self-hosted means you control the environment the platform runs in. That can be your own data center, a private cloud, a sovereign cloud, or your own account with a public cloud provider.

With a self-hosted [data lakehouse](/glossary/data-lakehouse) such as IOMETE, you decide:

- **Where data lives:** on-premises, in your cloud account, in a sovereign region, or in an air-gapped network
- **Who can access it:** through your own identity provider, access policies, and audit logs
- **Who holds the keys:** your encryption keys stay in your key management system
- **When upgrades happen:** you test new versions in staging and roll out on your schedule

A typical self-hosted lakehouse uses open components:

- **[Apache Iceberg](/blog/why-apache-iceberg-is-winning-table-format)** tables with [ACID transactions](/glossary/acid-transactions), schema evolution, and [time travel](/reference/iceberg-tables/time-travel) on Parquet files
- **[Apache Spark](/glossary/apache-spark)** for batch and streaming compute
- **[Kubernetes](/blog/kubernetes-native-data-engineering-architecture)** for scheduling, autoscaling, and workload isolation
- **Object storage** such as S3, Azure Blob Storage, or an on-premises S3-compatible store
- **An Iceberg REST catalog** so other engines, such as Trino or Flink, can read the same tables

Because the tables are open Iceberg, you can add or change engines later without converting your data.

## How the Cost Picture Differs

The two models bill differently, so neither is cheaper by default. Managed SaaS platforms usually charge for consumption in a vendor-defined unit. Self-hosted platforms charge a software license and let you pay for infrastructure directly.

That difference matters most when workloads run many hours a day, or when you already have cloud discounts or hardware to reuse. It matters less for small or occasional workloads, where the convenience of a managed service often wins.

Our guide to [comparing self-hosted and SaaS lakehouse TCO](/blog/fortune-500-cost-reduction-self-hosted-vs-saas-tco) walks through a worksheet you can fill in with your own numbers.

## Who Is Making the Move

The teams that move first share one trait: a regulator or a security team asks where the data runs.

**Financial services** firms use self-hosted platforms to simplify their DORA third-party documentation and keep data in their own perimeter. Tier-1 banks and national central banks run IOMETE on their own infrastructure, as described in our [proof-at-scale story](/blog/sovereign-lakehouse-proof-at-scale).

**Government and defense** teams often need air-gapped deployments with no outside network connection. A self-hosted platform can run fully inside an isolated network.

**Healthcare** organizations keep patient data inside environments they already govern and audit.

**Manufacturers** bring sensor and production data into one lakehouse without sending it outside the company.

## How to Decide

Pick the model that matches your obligations and your team, not the one that sounds most modern.

A managed SaaS platform fits well when your team prefers not to run infrastructure, your workloads are modest, and your regulators accept the provider's terms and safeguards.

A self-hosted platform fits well when you already run Kubernetes, your data must stay in your own infrastructure, you need air-gapped deployment, or you want to control upgrade timing.

Many enterprises run both, keeping sensitive workloads in their own environment and using managed services where the rules allow.

<FAQSection faqs={[
  {
    question: "What does data sovereignty mean in practice?",
    answer: "Data sovereignty means your data is governed by the laws you choose and that you control who can access it. It goes further than data residency, which only covers where data is stored. With a self-hosted platform such as IOMETE, you hold the encryption keys, manage authentication, and keep audit logs inside your own infrastructure.",
    answerContent: (
      <>
        <p>Data sovereignty means your data is governed by the laws you choose and that you control who can access it. It goes further than <strong>data residency</strong>, which only covers where data is stored.</p>
        <p>With a self-hosted platform such as IOMETE, you hold the encryption keys, manage authentication, and keep audit logs inside your own infrastructure.</p>
      </>
    )
  },
  {
    question: "Can a self-hosted lakehouse handle enterprise scale?",
    answer: "Yes. Self-hosted lakehouses use the same building blocks as many managed platforms: open table formats, distributed compute, and object storage. The difference is who operates them. Dell Technologies runs IOMETE in production across four data centers, as described in IOMETE's published customer story.",
    answerContent: (
      <>
        <p>Yes. Self-hosted lakehouses use the same building blocks as many managed platforms: open table formats, distributed compute, and object storage. The difference is who operates them.</p>
        <p>Dell Technologies runs IOMETE in production across four data centers, as described in IOMETE's published customer story.</p>
      </>
    )
  },
  {
    question: "Does DORA prohibit managed SaaS data platforms?",
    answer: "No. DORA allows financial entities to use ICT third-party providers, including SaaS, as long as they manage the risk, assess concentration, and include the required contract terms such as audit rights and exit plans. A self-hosted platform such as IOMETE reduces the number of providers that operate your data infrastructure, which can simplify that work.",
    answerContent: (
      <>
        <p>No. DORA allows financial entities to use ICT third-party providers, including SaaS, as long as they manage the risk, assess concentration, and include the required contract terms such as audit rights and exit plans.</p>
        <p>A self-hosted platform such as IOMETE reduces the number of providers that operate your data infrastructure, which can simplify that work.</p>
      </>
    )
  },
  {
    question: "How do you migrate from a SaaS platform to a self-hosted lakehouse?",
    answer: "Export your data to object storage, load it into Apache Iceberg tables, translate any platform-specific SQL, and rebuild access policies. Run both platforms side by side and move workloads one at a time once results match. IOMETE can run next to your current platform during this period.",
    answerContent: (
      <>
        <p>Export your data to object storage, load it into Apache Iceberg tables, translate any platform-specific SQL, and rebuild access policies.</p>
        <p>Run both platforms side by side and move workloads one at a time once results match. IOMETE can run next to your current platform during this period.</p>
      </>
    )
  },
  {
    question: "Is a self-hosted lakehouse cheaper than SaaS?",
    answer: "It depends on your workloads. Self-hosted often costs less for workloads that run many hours a day, especially when you can reuse cloud discounts or hardware. SaaS often costs less for small or occasional workloads. IOMETE's 60-day free trial runs in your own environment, so you can measure your own numbers.",
    answerContent: (
      <>
        <p>It depends on your workloads. Self-hosted often costs less for workloads that run many hours a day, especially when you can reuse cloud discounts or hardware. SaaS often costs less for small or occasional workloads.</p>
        <p>IOMETE's 60-day free trial runs in your own environment, so you can measure your own numbers.</p>
      </>
    )
  },
  {
    question: "Can a lakehouse run in an air-gapped environment?",
    answer: "Yes, if it's self-hosted. An air-gapped network has no outside connection, so the platform and all its dependencies must run inside it. IOMETE can be installed and operated in fully isolated networks.",
    answerContent: (
      <>
        <p>Yes, if it's self-hosted. An air-gapped network has no outside connection, so the platform and all its dependencies must run inside it.</p>
        <p>IOMETE can be installed and operated in fully isolated networks.</p>
      </>
    )
  },
  {
    question: "Who controls upgrades on a self-hosted platform?",
    answer: "You do. You test new versions in a staging environment and roll them out to production on your own schedule. IOMETE customers typically keep separate development, staging, and production environments for this reason.",
    answerContent: (
      <>
        <p>You do. You test new versions in a staging environment and roll them out to production on your own schedule.</p>
        <p>IOMETE customers typically keep separate development, staging, and production environments for this reason.</p>
      </>
    )
  }
]} />

## Sources

- [Regulation (EU) 2022/2554 (DORA)](https://eur-lex.europa.eu/eli/reg/2022/2554/oj/eng)
- [Regulation (EU) 2026/1744 (Digital Omnibus on AI)](https://eur-lex.europa.eu/eli/reg/2026/1744/oj/eng/xhtml)
- [Regulation (EU) 2023/2854 (Data Act)](https://eur-lex.europa.eu/eli/reg/2023/2854/oj/eng)
- [IOMETE proof-at-scale story](/blog/sovereign-lakehouse-proof-at-scale)
