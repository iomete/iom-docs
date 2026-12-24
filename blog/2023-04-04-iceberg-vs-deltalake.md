---
title: Apache Iceberg vs Delta Lake case study
description: A case study article about IOMETE's decision to chose Apache Iceberg over Delta Lake and the unique experience and key takeaways that came out of it
slug: apache-iceberg-delta-lake
image: img/blog/2023-04-04-iceberg-vs-deltalake/cover.png
cover:
  theme: racing
  big: "Iceberg vs Delta Lake"
  caption: "Case study"
hide_table_of_contents: true
tags2: [Engineering]
topic: iceberg
format: deep-dive
authors: vusal
banner_description: Why IOMETE chooses Apache Iceberg over Delta Lake?
---

import FAQSection from '@site/src/components/FAQSection';

import MiniCard from "@site/src/components/MiniCard";

When it comes to storing and managing large amounts of data, the choice of technology can make all the difference. At IOMETE, we have evaluated several options and ultimately decided to use [Apache Iceberg](https://iomete.com/iceberg) over Delta Lake. In this blog post, we will explain why we chose Iceberg over Delta Lake.

<!-- truncate -->

## **Engine Agnostic**

Its engine agnostic nature and complete independence from Apache Spark is one of the reasons we selected Apache Iceberg. This means that Iceberg can be used with any engine, including [Apache Spark](/glossary/apache-spark), Apache Flink, Apache Presto, and others. This is a big advantage over Delta Lake, which is tightly coupled with Apache Spark.

In the beginning, Delta Lake's tight coupling provided a competitive advantage, as it could take advantage of many Spark optimizations. However, Iceberg has closed that gap over the last few years.. With Iceberg, we have the flexibility to choose the best engine for our specific use case.

## **Fully Open Source Apache Iceberg**

In addition to its open-source nature, Apache Iceberg is also a part of the Apache Software Foundation. This means that Iceberg is a fully open-source project governed by the Apache Software Foundation. Delta Lake is also open source: Databricks created it and contributed it to the Linux Foundation in 2019, and Databricks remains a major contributor.

Being fully open source means that Iceberg is community-driven and has a wider range of contributors. This can lead to faster development and more innovation.

## **Becoming a Standard in the Industry**

While Databricks is the main contributor to Delta Lake, Iceberg is backed by many companies, including Netflix, Adobe, Alibaba, and many others. This means that Iceberg is becoming a standard in the industry. Wider open source commitment and adoption are huge by the industry.

Many vendors are already baking Iceberg support. For example, DuckDB, Snowflake, ClickHouse, and many others have announced Iceberg support. This means that Iceberg is a safe choice for the future, as it is likely to be supported by many different platforms.

## **Limitations of Iceberg**

While we believe that Apache Iceberg is the best choice for our use case, it is important to note that it does have some limitations. One of the main limitations was streaming support, which was a bit behind other engines like Delta Lake and Hudi.

However, Iceberg has recently added support for [merge-on-read](/blog/merge-on-read-vs-copy-on-write) functionality, which is a huge step forward. This means that stream updates could cause a lot of small files because the default strategy is copy-on-write. But with the merge-on-read strategy, you will end up with fewer files, which is a huge improvement in streaming write (update/delete) performance.

<!-- <MiniCard link="https://sandbox.iomete.com/auth/realms/iomete/protocol/openid-connect/registrations?client_id=app&response_type=code&scope=openid&redirect_uri=http://sandbox.iomete.com" linkName="Try Sandbox">Discovering the data lakehouse platform?</MiniCard> -->

## **Conclusion**

In conclusion, Apache Iceberg is a great open-source project and is becoming a standard in the industry. At IOMETE, we are big fans of Apache Iceberg. Our main product is a fully managed [lakehouse platform](/glossary/data-lakehouse) based on Apache Spark + Iceberg. With the IOMETE Lakehouse Platform, you can set up a lakehouse platform in a few minutes and get all the amazing functionalities like Virtual Lakehouse Clusters, Spark Job Service, Notebook service, Advanced Data Access Control, and many other functionalities. If you want to learn more [book a discovery call](https://calendly.com/iomete/iomete-discovery-call) with us. If you want to reach more about Apache Iceberg you can access the [Ultimate Guide to Apache Iceberg](https://iomete.com/the-ultimate-guide-to-apache-iceberg).

---

<FAQSection faqs={[
  {
    question: "What is the difference between a table format and a file format?",
    answer: "A table format is a metadata layer that tracks which data files belong to a table, while a file format like Parquet or ORC defines how individual records are physically stored. Table formats such as Apache Iceberg add transactional guarantees, schema evolution, and snapshot history on top of those underlying files. IOMETE builds its lakehouse on Apache Iceberg tables stored as Parquet, so queries see consistent data while the storage stays in open formats."
  },
  {
    question: "Is Apache Iceberg engine-agnostic?",
    answer: "Yes, Apache Iceberg is designed to work with multiple processing engines rather than being tied to a single one. The same Iceberg tables can be read and written by Apache Spark, Flink, Presto, Trino, and other engines, which avoids locking data into one compute system. IOMETE runs Iceberg tables on Apache Spark while keeping them accessible to other Iceberg-compatible engines."
  },
  {
    question: "Why do companies choose open table formats for data lakes?",
    answer: "Companies choose open table formats so their data is not bound to a single vendor and can be queried by many tools over time. Open formats backed by a neutral foundation tend to attract broad contributor communities and wide platform support, which lowers long-term migration risk. IOMETE adopts Apache Iceberg as its core table format precisely to keep customer data portable across engines and clouds."
  },
  {
    question: "What is merge-on-read in Apache Iceberg?",
    answer: "Merge-on-read is a write strategy where updates and deletes are recorded as separate delete files and applied at query time, rather than rewriting whole data files. This reduces write amplification for frequent updates and improves streaming write performance compared with copy-on-write, at the cost of slightly more work during reads. IOMETE supports Iceberg merge-on-read to handle update and delete heavy workloads more efficiently."
  }
]} />

---

*Snowflake is a trademark of Snowflake Inc. Databricks is a trademark of Databricks, Inc. Delta Lake is a trademark of LF Projects, LLC. All other marks are the property of their respective owners. References here are for identification only and do not imply endorsement or affiliation.*
