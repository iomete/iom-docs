---
title: On-premise Analytics Platform case study
description: This use case demonstrates how the separation of storage and compute can benefit organizations with diverse analytics needs in an on-premises environment
slug: on-premise-case-study
hide_table_of_contents: true
tags2: [Engineering]
topic: architecture
format: deep-dive
authors: aytan
banner_description: Step-by-step on-premise use case
cover:
  theme: stone
  big: "On-premise analytics"
  caption: "Case study"
---

import FAQSection from '@site/src/components/FAQSection';

import MiniCard from "@site/src/components/MiniCard";

**Background:**
A large organization operates an on-premise/self hosted storage that processes vast amounts of customer and internal data for various purposes, including payments, billing, and operations and sales optimization. The organization faces challenges with data silos, performance bottlenecks, and the need to accommodate different analytics tools and frameworks.

<!-- truncate -->

**Challenges:**

1. **Data Silos:** Data is stored in different formats and locations across the organization, leading to data silos and inefficiencies.
2. **Performance:** As data volumes grow, the performance of analytics queries using their existing tightly coupled database system is degrading.
3. **Tool Diversity:** The organization uses a variety of analytics tools, including SQL-based queries, machine learning libraries, and custom scripts. Each tool requires different data formats and access methods.

<!-- <MiniCard link="https://sandbox.iomete.com/auth/realms/iomete/protocol/openid-connect/registrations?client_id=app&response_type=code&scope=openid&redirect_uri=http://sandbox.iomete.com" linkName="Try Sandbox">Discovering the data lakehouse platform?</MiniCard> -->

## **Solution: Single [Kubernetes](/blog/kubernetes-data-engineering-benefits) Cluster**

Let's go step-by-step on how IOMETE solves a challange:

**Step 1: Kubernetes Cluster**

- The organization sets up a single Kubernetes cluster for managing all analytics workloads.
- Kubernetes provides orchestration, scalability, and resource management capabilities for different types of analytics tasks.

**Step 2: Data Transformation and Open Formats**

- Data stored in various formats across the organization is transformed and standardized into open table formats like [Apache Iceberg](/reference/iceberg-tables/getting-started).
- The organization adopts a [data lake](/blog/data-lake-benefits-2023) approach, where all data is stored in shared storage accessible from the Kubernetes cluster using network-attached storage (NAS).

**Step 3: Access Control and Security**

- Access control and security measures are implemented at both the storage (NAS) and compute (Kubernetes) layers. Role-based access control (RBAC) ensures that only authorized users and processes can access sensitive patient data.

**Step 4: Integration with Analytics Tools**

- The Kubernetes cluster is configured to integrate with popular analytics tools:
  - SQL-based analytics tools can use Kubernetes pods running SQL query engines.
  - Machine learning workloads can be orchestrated as Kubernetes jobs using GPU-enabled nodes.
  - Custom scripting and data processing tasks can be run as Kubernetes pods using general-purpose containers.
    ![IOMETE architecture](/img/blog/2023-09-26-on-premise-data-lakehouse-case-study/iomete-architecture.jpg)
    ![IOMETE componentarchitecture](/img/blog/2023-09-26-on-premise-data-lakehouse-case-study/iomete-component-architecture.jpg)

**Benefits:**

1. **Reduced Data Silos:** All data is stored in a centralized data lake using open formats, eliminating data silos and making it accessible to various analytics tools.
2. **Consolidated Management:** All analytics workloads are managed within a single Kubernetes cluster, simplifying resource allocation and management.
3. **Improved Performance:** Kubernetes allows for scaling resources based on demand, improving query and processing performance.
4. **Flexibility:** The organization can use the right tool for the job within the Kubernetes cluster, whether it's SQL queries, machine learning, or custom scripting, without copying or moving data.
5. **Security and Compliance:** Access controls are enforced consistently, ensuring patient data remains secure and compliant with healthcare regulations.
6. **Scalability:** The architecture allows for easy scaling of compute resources to handle growing data volumes and changing analytics requirements.

By consolidating analytics workloads into a single Kubernetes cluster while maintaining a centralized data lake, the organization achieves greater flexibility, performance, and data accessibility while simplifying management. This approach can be particularly beneficial for organizations looking to streamline their analytics infrastructure in an on-premises environment.

### Conclusion

By separating storage and compute the organization achieves greater flexibility, performance, and data accessibility while maintaining strict security and compliance standards. This use case demonstrates how the separation of storage and compute can benefit organizations with diverse analytics needs in an on-premises environment.

---

<FAQSection faqs={[
  {
    question: "What is a data lakehouse?",
    answer: "A data lakehouse is an architecture that combines the open, low-cost storage of a data lake with the management features and transactional consistency of a data warehouse. It stores data in open table formats so multiple analytics tools can query the same data without copying it. This lets organizations run SQL analytics, machine learning, and custom processing on one shared dataset. IOMETE provides a lakehouse that can run on-premises on Kubernetes."
  },
  {
    question: "How does separating storage and compute help analytics?",
    answer: "Separating storage and compute lets data sit in one shared layer while compute resources scale independently based on workload demand. This removes the data silos and rigidity of tightly coupled database systems, so teams can spin up the right engine for each task without duplicating or moving data. It improves performance and flexibility as data volumes grow. IOMETE applies this pattern by running elastic compute on Kubernetes over shared on-premises storage."
  },
  {
    question: "Can a data lakehouse run on-premises?",
    answer: "Yes, a data lakehouse can run entirely on-premises by using a local Kubernetes cluster for compute and network-attached or object storage for the shared data layer. This keeps sensitive data inside the organization's own facilities while still providing cloud-style separation of storage and compute. It suits regulated workloads that cannot move to public cloud. IOMETE is built to deploy this way, running its lakehouse on a single on-premises Kubernetes cluster."
  },
  {
    question: "How is access control enforced in an on-premises lakehouse?",
    answer: "Access control in an on-premises lakehouse is enforced at both the storage and compute layers, often using role-based access control so only authorized users and processes reach sensitive data. Applying controls consistently across both layers keeps data secure and helps meet regulatory requirements such as those in healthcare. IOMETE implements role-based access control across its storage and Kubernetes compute layers to keep on-premises data governed."
  }
]} />
