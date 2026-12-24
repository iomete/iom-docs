---
title: How to build secure data processing architecture?
# description: First hand experience on how to securely process and analyse data in cost-friendly way
description: Unlocking Cost-Effective Data Processing - A Firsthand Guide to Securely Analyzing Data with Efficiency
slug: secure-data-processing
image: img/blog/2023-05-27-secure-data-processing/secure-data-processing.jpg
hide_table_of_contents: true
tags2: [Engineering]
topic: security
format: guide
authors: lakshmi
banner_description: First hand experience on how to securely process and analyse data in cost-friendly way
cover:
  theme: dark
  big: "Secure data processing"
  caption: "Architecture"
---

import FAQSection from '@site/src/components/FAQSection';

Financial Services, Health Care Services, and Government organizations deal with lots and lots of data on a regular basis. But these industries are highly regulated as well, so they need to be very careful with their data setups. In this blog, I'll share my practices based on my experience in a couple of financial organizations.

## Secure data processing architecture

In order to serve the security purposes of the data, the data sometimes doesn’t move from the On-Prem / Private Data centers into the cloud to take advantage of the awesome tools such as [Snowflake](/blog/snowflake-iomete) / [Databricks](/blog/databricks-alternatives), etc.

Even when they push the data into the cloud, the data goes through a security-first setup with Demilitarized Zone (DMZ) in between before it hits the VNet of the client from the service provider. DMZ is set up as a spoke in a Hub-Spoke architecture for the network. So all communication goes from spoke to Hub to spoke where other resources are going to stay. Hub is used to monitor the data packets coming from the external world and then go through the firewall to review for any abnormal packets.

![secure data processing architecture](/img/blog/2023-05-27-secure-data-processing/secure-data-processing-architecture.png)

The above architecture is based on real-world scenarios in several financial organizations to which the author has worked and had exposure.

The architecture has three significant impacts:

1. Data needs to travel through several Networks before it can be a process
   1. Adding Latency (albeit minimal due to backbone setups, if done correctly)
   2. Adding cost for each hop on the network (this can be avoided using a single VNet and subnets, but that won’t provide the required security setup)
2. Real decoupling of the data and processing is no longer possible
   1. No use in storing the data in an Iceberg / Delta format
   2. Processing layers wait on each other to process data
3. [On-Prem](https://iomete.com/blog/cloud-prem-lakehouse) / Private Datacenter data is not really processed

## Ingress/Egress charges on data analysis

The above challenges don’t look immediately in the face when the client is onboarding. But over time, network and data transfer charges can become a noticeable part of a SaaS bill, depending on how data moves between sites, regions, and services. Managed streaming services can also bill for data written as well as data read, so check each provider's pricing for both directions before you design the pipeline.

## Secure data processing without migration

IOMETE provides a clean solution to using Open Table [Iceberg](/blog/cheat-sheet-for-apache-iceberg) format while storing the data in your own Data Lake storage for processing the data. Processing is happening on the VMs orchestrated inside your VNet rather than outside. Provides an intuitive interface for querying the data. For making an open, managed, and SUSTAINABLE solution look forward to [IOMETE](https://iomete.com/).

---

<FAQSection faqs={[
  {
    question: "What is a secure data processing architecture?",
    answer: "A secure data processing architecture controls how data moves and is analyzed so sensitive information stays protected and compliant throughout its lifecycle. In regulated industries it often uses network isolation, such as a demilitarized zone and hub-and-spoke design, with firewalls inspecting traffic between zones. The goal is to process data without exposing it to untrusted networks. A self-hosted lakehouse like IOMETE supports this by running processing on VMs inside your own network rather than outside it."
  },
  {
    question: "Why do regulated industries avoid moving data to the cloud?",
    answer: "Finance, healthcare, and government organizations often keep data in on-premises or private data centers because regulations and security policies restrict moving sensitive data to external services. Even when data does reach the cloud, it usually passes through layered network controls first. Crossing many network hops can add latency and cost and complicate decoupling storage from processing. IOMETE lets these organizations process data in place using the open Iceberg format on storage they own."
  },
  {
    question: "What are data ingress and egress charges?",
    answer: "Ingress and egress charges are fees some cloud and SaaS services apply for moving data into or out of their platform. Costs can climb quickly when architectures route data across multiple networks or when both directions are billed rather than egress alone. These charges often surprise teams after onboarding as data volumes grow. Processing data where it already resides, as a self-hosted platform like IOMETE does, reduces the data movement that drives these fees."
  },
  {
    question: "Can you process data securely without migrating it?",
    answer: "Yes, you can process data in place by running an open table format and query engine against storage you already control, avoiding a move to an external platform. This keeps data inside your own network and trust perimeter while still supporting analytics. Open formats like Apache Iceberg make in-place processing portable across engines. IOMETE applies this approach, storing data in your own data lake and processing it on VMs inside your network."
  }
]} />

---

*Snowflake is a trademark of Snowflake Inc. Databricks is a trademark of Databricks, Inc. Delta Lake is a trademark of LF Projects, LLC. Confluent is a trademark of Confluent, Inc. All other marks are the property of their respective owners. References here are for identification only and do not imply endorsement or affiliation.*
