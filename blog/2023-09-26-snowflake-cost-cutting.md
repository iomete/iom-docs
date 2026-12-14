---
title: Snowflake cost cutting
description: "Practical ways to control Snowflake costs with its own built-in tools, what the Instacart filings showed, and when a self-hosted lakehouse is worth a look."
slug: snowflake-cost-cutting
hide_table_of_contents: true
tags2: [Engineering]
last_update:
  date: 2026-12-14
  author: Aytan Jalilova
topic: migration
format: guide
authors: aytan
banner_description: How to cut your Snowflake bills
cover:
  theme: lake
  big: "Cutting Snowflake costs"
  size: md
  caption: "A practical guide"
---

import FAQSection from '@site/src/components/FAQSection';

Cloud data warehouse costs grow with usage, so cost control is an ongoing job rather than a one-time fix. Snowflake includes several tools for it, and most savings come from using them well. This guide covers those tools, what one public example showed, and when a different architecture is worth evaluating.

<!-- truncate -->

## What the Instacart Filings Showed

Instacart's 2023 IPO filing brought data warehouse spending into the headlines. The filing reported payments to Snowflake of about $13 million, $28 million, and $51 million in 2020, 2021, and 2022. In an amended filing, Instacart clarified that these cash payments were largely prepayments for future services and didn't reflect usage in each year. [CNBC reported](https://www.cnbc.com/2023/09/02/instacart-ipo-filing-fans-controversy-between-snowflake-databricks-.html) that its recorded usage expense was $28 million in both 2021 and 2022. Snowflake also published its own response.

The lesson for other teams is simple: track usage, not just invoices, and review it as your workloads change.

## Use Snowflake's Built-In Cost Controls

Snowflake documents several settings that directly affect what you pay. Start with these:

1. **Auto-suspend and auto-resume.** A warehouse stops consuming credits when it suspends. Set auto-suspend to match the gaps between your queries, and let auto-resume start it again when work arrives.
2. **Right-size warehouses.** Each size up roughly doubles credits per hour. Test whether a smaller warehouse meets your latency targets before scaling up.
3. **Resource monitors and budgets.** Set credit quotas that notify you, or suspend warehouses, when spending passes a limit.
4. **Separate workloads.** Give ETL, BI, and ad-hoc users their own warehouses, so you can size and monitor each one on its own.
5. **Reuse results.** Snowflake can return cached results for repeated queries when the underlying data hasn't changed, which avoids running the same work twice.

Snowflake's [cost management documentation](https://docs.snowflake.com/en/guides-overview-cost) explains each of these in detail.

## When a Self-Hosted Lakehouse Is Worth Evaluating

Tuning helps most teams. Some teams also have constraints that a managed service doesn't address, and for them a self-hosted [data lakehouse](/glossary/data-lakehouse) is worth a look:

- **Data must stay in your own infrastructure**, such as an on-premises data center or an air-gapped network.
- **You already pay for capacity** in the form of hardware, reserved instances, or cloud agreements that the platform could use.
- **You want open storage** in Apache Iceberg tables that several engines can read.

IOMETE is one such platform. It runs on Kubernetes in your environment and includes:

1. **Query federation** to query external databases where the data lives.
2. **Separate scaling** of storage and compute.
3. **Data security policies** for row filters, column masking, and tag-based access.
4. **A SQL editor and Jupyter notebooks** for exploring data.

Compare options on your own workloads before you decide. Our guide to [comparing self-hosted and SaaS lakehouse TCO](/blog/fortune-500-cost-reduction-self-hosted-vs-saas-tco) includes a worksheet.

## Sources

- [Snowflake: Managing cost](https://docs.snowflake.com/en/guides-overview-cost)
- [Snowflake: Understanding compute cost](https://docs.snowflake.com/en/user-guide/cost-understanding-compute)
- [CNBC: Instacart IPO filing and Snowflake payments (September 2, 2023)](https://www.cnbc.com/2023/09/02/instacart-ipo-filing-fans-controversy-between-snowflake-databricks-.html)
- [CNBC: Instacart clarifies its Snowflake payments (September 11, 2023)](https://www.cnbc.com/2023/09/11/instacart-clarifies-its-snowflake-payments-in-updated-ipo-prospectus.html)

---

<FAQSection faqs={[
  {
    question: "Why do cloud data warehouse bills grow so quickly?",
    answer: "Cloud data warehouse bills grow quickly because consumption-based pricing charges for every hour of compute, so rising query volume, concurrency, and larger warehouses compound costs. Idle or oversized clusters and frequent real-time querying add further spend. As adoption spreads across teams, usage climbs faster than many organizations expect. Controlling this requires active management of how much compute runs and for how long, which is where architecture and pricing model both matter."
  },
  {
    question: "How can organizations reduce data warehouse costs?",
    answer: "Organizations can reduce data warehouse costs by suspending idle compute, right-sizing clusters, setting spending limits, and separating workloads so each can be sized on its own. Reusing cached results avoids running the same query twice. IOMETE lets teams scale storage and compute separately and query data in place through federation."
  },
  {
    question: "What is query federation and how does it cut cost?",
    answer: "Query federation is the ability to query data directly from its source systems without first copying it into a central warehouse. By reading from relational databases, object stores, and files in place, it avoids the storage duplication and ETL overhead that drive up cost. This keeps fewer redundant copies and reduces pipeline maintenance. IOMETE offers query federation so teams can compute over data where it lives rather than migrating it first."
  },
  {
    question: "When should a company consider a lakehouse alternative to a managed warehouse?",
    answer: "A company should consider a lakehouse alternative when warehouse compute costs climb faster than the value delivered, when it wants direct control over compute resources, or when data must stay on-premises for compliance. Lakehouses store data in open formats and separate storage from compute, which can lower cost and reduce lock-in for the right workloads. IOMETE is a self-hosted lakehouse that runs on infrastructure the organization controls, including on-premises."
  }
]} />

---

*Snowflake is a trademark of Snowflake Inc. Instacart is a trademark of Maplebear Inc. All other marks are the property of their respective owners. References here are for identification only and do not imply endorsement or affiliation.*
