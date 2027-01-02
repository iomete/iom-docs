---
title: "Data Sovereignty in 2026: DORA & EU AI Act Guide"
title_meta: "Data Sovereignty in 2026: DORA & EU AI Act Guide | IOMETE"
description: "What DORA and the EU AI Act mean for your data platform: third-party ICT risk, exit strategies, audit rights and data residency."
slug: data-sovereignty-compliance-2026-dora-ai-act
authors: aytan
tags2: ["Technical", "Company"]
topic: sovereignty
format: guide
series: data-sovereignty
hide_table_of_contents: true
date: 01/18/2026
cover:
  theme: stone
  big: "DORA & EU AI Act"
  caption: "Data sovereignty in 2026"
last_update:
  date: 2026-12-14
  author: Aytan Jalilova
---

import FAQSection from '@site/src/components/FAQSection';
import DemoCta from '@site/src/components/DemoCta';

# Data Sovereignty in 2026: DORA and the EU AI Act

DORA has applied to EU financial entities since 17 January 2025. It asks a direct question of every data platform: can you keep critical functions running, and prove it, when a provider you depend on has a problem? The EU AI Act adds a second question from 2 December 2027: can you show where the data behind a high-risk AI system came from and who touched it?

This guide maps both regulations to concrete data platform decisions. It covers what each one requires, where the deployment model makes a difference, and how to plan the work.

<!-- truncate -->

<DemoCta variant="C" refId="blog-data-sovereignty-compliance-2026-dora-ai-act" position="intro" />

---

## DORA in Five Pillars

DORA (Regulation (EU) 2022/2554) turns operational resilience into a set of documented duties. Each of its five pillars touches your data platform.

### 1. ICT Risk Management

Financial entities need a framework to identify, protect, detect, respond to, and recover from ICT risks. For a data platform, that means knowing which components you run, which ones a provider runs, and how each is monitored.

With a managed service, part of that monitoring sits with the provider, and you rely on its reports and contract terms. With a self-hosted platform such as IOMETE, the platform runs in your own Kubernetes cluster, so it plugs into the monitoring stack you already use, such as Prometheus, Grafana, and your SIEM. See the [IOMETE platform security](/blog/data-platform-security) approach for details.

### 2. Incident Reporting

DORA requires you to classify major ICT-related incidents and report them to your competent authority on fixed timelines. When an incident starts at a provider, your report depends partly on what the provider tells you and how fast.

That's why incident notification terms belong in every ICT contract. In a self-hosted deployment, your own logs and alerts cover the platform layer, which shortens the path from detection to report.

### 3. Digital Operational Resilience Testing

DORA requires regular resilience testing, and some entities must run threat-led penetration testing (TLPT). For services a provider runs, testing usually happens through the provider's own program, pooled testing, or the rights in your contract.

On a self-hosted platform you can test the platform layer directly. You can fail nodes, interrupt jobs, and run [disaster recovery drills](/blog/iceberg-disaster-recovery), then record recovery times from real results.

### 4. ICT Third-Party Risk

This pillar has the most direct effect on platform choice. Under Articles 28 to 30, you must:

- Keep a register of information on all ICT third-party arrangements
- Assess concentration risk before you sign a new contract (Article 29)
- Include key contract terms, such as service locations, audit and access rights, incident support, and exit support (Article 30)
- Have tested exit strategies for services that support critical or important functions

None of this prohibits managed services. It does mean every provider in your data path adds documentation, assessment, and exit planning. A self-hosted platform still appears in your register as a software provider, but the vendor doesn't operate the infrastructure your data runs on.

Separately, the European Supervisory Authorities oversee a short list of designated critical ICT third-party providers. The first list, published on 18 November 2025, named 19 providers, including major cloud and technology companies.

### 5. Information Sharing

DORA encourages financial entities to share cyber threat intelligence through trusted arrangements. Whatever your platform, make sure your security team can apply shared indicators to the systems that hold your data.

## The EU AI Act and Your Data Layer

The AI Act's obligations for high-risk systems listed in Annex III apply from 2 December 2027, after the Digital Omnibus on AI ([Regulation (EU) 2026/1744](https://eur-lex.europa.eu/eli/reg/2026/1744/oj/eng/xhtml)) moved the date from August 2026. Its prohibitions, AI literacy duty, rules for general-purpose AI models, and transparency obligations follow their own timelines.

For high-risk systems, such as credit scoring, the Act asks for:

- **Data governance** for training, validation, and test data (Article 10)
- **Automatic logging** of events while the system runs (Article 12)
- **Human oversight** measures (Article 14)
- **Technical documentation** that explains how the system was built

Fines depend on the breach. They reach up to €35 million or 7% of worldwide annual turnover for prohibited practices, and up to €15 million or 3% for most other obligations.

Your data platform carries much of this evidence. Lineage, access logs, and versioned tables let you show where data came from and how it changed. Apache Iceberg's snapshots and time travel let you reproduce the exact data a model was trained on. On a self-hosted platform, those records stay inside your own infrastructure.

## Data Residency Laws Beyond the EU

Data rules outside the EU add their own requirements:

- **India's Digital Personal Data Protection Act** lets the government restrict transfers of personal data to certain countries.
- **Saudi Arabia's Personal Data Protection Law** sets conditions for transferring personal data abroad.
- **China's Personal Information Protection Law** requires security assessments or other mechanisms before certain transfers.
- **The US [CLOUD Act](/blog/cloud-act-reality-check)** lets US authorities request data from providers under US jurisdiction, wherever the data is stored.

Organizations that operate in several countries often need the same platform deployed in several places, each under local control. A self-hosted platform can be deployed in each jurisdiction, with data kept in that jurisdiction's infrastructure.

## Where the Deployment Model Makes a Difference

Both managed and self-hosted platforms can be part of a compliant setup. The difference is how much of the evidence you produce yourself and how much you get from a provider.

| Requirement | Managed service | Self-hosted platform |
|---|---|---|
| Monitoring and logs | Provider reports plus your own logs | Your own monitoring stack |
| Incident detection | Shared with the provider | Your own alerts on the platform layer |
| Resilience testing | Through provider programs and contract rights | Directly on your own deployment |
| Third-party register | Provider operates infrastructure | Software license, infrastructure is yours |
| Exit planning | Depends on export options and contract terms | Data stays in your storage in open formats |

Self-hosted also brings work: you operate Kubernetes, apply upgrades, and staff the platform. Weigh that against the documentation and assessment you'd otherwise do for a provider.

## Planning the Work

A move between platforms is a project of its own, so plan it against your audit calendar. A typical sequence looks like this:

1. **Assess.** List the data platforms in your register, the functions they support, and their exit options.
2. **Pilot.** Copy a few representative tables to the target platform and test one batch job, one dashboard, and one table with strict access policies.
3. **Run in parallel.** Keep both platforms live while you move workloads one at a time.
4. **Cut over and document.** Update your register, exit plans, and resilience test results.

The time it takes depends on the number of tables, how much SQL needs translating, and how many access policies you rebuild. A pilot gives you a realistic estimate.

<FAQSection faqs={[
  {
    question: "What does DORA require for ICT third-party providers?",
    answer: "DORA requires financial entities to manage ICT third-party risk, keep a register of information on all ICT arrangements, assess concentration risk before contracting, and include key terms such as audit rights, incident support, and exit support. Running a platform such as IOMETE on your own infrastructure keeps the platform vendor out of the infrastructure your data runs on.",
    answerContent: (
      <>
        <p>DORA requires financial entities to manage ICT third-party risk, keep a register of information on all ICT arrangements, assess concentration risk before contracting, and include key terms such as audit rights, incident support, and exit support.</p>
        <p>Running a platform such as IOMETE on your own infrastructure keeps the platform vendor out of the infrastructure your data runs on.</p>
      </>
    )
  },
  {
    question: "Can a managed SaaS data platform be used under DORA?",
    answer: "Yes. DORA doesn't ban managed services. It requires you to manage the risk, assess concentration, include the required contract terms, and plan a tested exit for services that support critical or important functions. A self-hosted platform such as IOMETE is one way to reduce the number of providers in your data path.",
    answerContent: (
      <>
        <p>Yes. DORA doesn't ban managed services. It requires you to manage the risk, assess concentration, include the required contract terms, and plan a tested exit for services that support critical or important functions.</p>
        <p>A self-hosted platform such as IOMETE is one way to reduce the number of providers in your data path.</p>
      </>
    )
  },
  {
    question: "How does the EU AI Act affect data platforms?",
    answer: "For high-risk AI systems, the AI Act requires data governance, automatic logging, human oversight, and technical documentation. Your data platform supplies much of that evidence through lineage, access logs, and versioned data. IOMETE stores data in Apache Iceberg tables, whose snapshots let you reproduce the exact data a model was trained on.",
    answerContent: (
      <>
        <p>For high-risk AI systems, the AI Act requires data governance, automatic logging, human oversight, and technical documentation. Your data platform supplies much of that evidence through lineage, access logs, and versioned data.</p>
        <p>IOMETE stores data in Apache Iceberg tables, whose snapshots let you reproduce the exact data a model was trained on.</p>
      </>
    )
  },
  {
    question: "When do DORA and the AI Act apply?",
    answer: "DORA has applied since 17 January 2025. The AI Act's high-risk obligations for Annex III systems apply from 2 December 2027, and for Annex I systems from 2 August 2028, after the Digital Omnibus on AI moved both dates. Its prohibitions, AI literacy duty, general-purpose AI rules, and transparency obligations follow their own timelines.",
    answerContent: (
      <>
        <p>DORA has applied since <strong>17 January 2025</strong>. The AI Act's high-risk obligations for Annex III systems apply from <strong>2 December 2027</strong>, and for Annex I systems from 2 August 2028, after the Digital Omnibus on AI moved both dates.</p>
        <p>Its prohibitions, AI literacy duty, general-purpose AI rules, and transparency obligations follow their own timelines.</p>
      </>
    )
  },
  {
    question: "How do you run resilience tests on a data platform under DORA?",
    answer: "Test failure scenarios on a schedule and record the results: node failures, interrupted jobs, network faults, and full disaster recovery drills. For services a provider runs, use the provider's testing program and your contract rights. On a self-hosted platform such as IOMETE, you can run these tests directly on your own deployment.",
    answerContent: (
      <>
        <p>Test failure scenarios on a schedule and record the results: node failures, interrupted jobs, network faults, and full disaster recovery drills. For services a provider runs, use the provider's testing program and your contract rights.</p>
        <p>On a self-hosted platform such as IOMETE, you can run these tests directly on your own deployment.</p>
      </>
    )
  },
  {
    question: "Can one data platform meet data residency laws in several countries?",
    answer: "Yes, if you can deploy it in each country and keep each deployment's data local. IOMETE runs on Kubernetes in your own infrastructure, so you can deploy it in each jurisdiction, and since IOMETE 4.0 one control plane can manage several data planes.",
    answerContent: (
      <>
        <p>Yes, if you can deploy it in each country and keep each deployment's data local.</p>
        <p>IOMETE runs on Kubernetes in your own infrastructure, so you can deploy it in each jurisdiction, and since IOMETE 4.0 one control plane can manage several data planes.</p>
      </>
    )
  }
]} />

## Sources

- [Regulation (EU) 2022/2554 (DORA)](https://eur-lex.europa.eu/eli/reg/2022/2554/oj/eng)
- [Regulation (EU) 2024/1689 (AI Act)](https://eur-lex.europa.eu/eli/reg/2024/1689/oj/eng)
- [Regulation (EU) 2026/1744 (Digital Omnibus on AI)](https://eur-lex.europa.eu/eli/reg/2026/1744/oj/eng/xhtml)
- [ESAs designate critical ICT third-party providers (18 November 2025)](https://www.esma.europa.eu/press-news/esma-news/european-supervisory-authorities-designate-critical-ict-third-party-providers)
