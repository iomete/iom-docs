---
title: "Spark Job Failure Alerts: From Polling the UI to Webhooks"
description: "Four ways to get alerted when a Spark job fails: History Server REST API, listeners, metrics, and signed platform webhooks to Slack, Teams or PagerDuty."
keywords: [spark job failure alert, spark job monitoring, spark history server rest api, spark webhook notification, spark slack alert, spark pagerduty, spark job notifications]
slug: spark-job-failure-alerts-webhooks
authors: aytan
tags2: [Technical, Educational]
topic: engine
format: guide
cover:
  theme: reef
  big: "Spark job alerts"
  caption: "Know before users do"
date: 12/07/2026
hide_table_of_contents: false
last_update:
  date: 2026-12-07
  author: Aytan Jalilova
---

import FAQSection from '@site/src/components/FAQSection';

To get alerted when a Spark job fails, you need something outside the job that notices the failure and tells a person. You can poll the Spark History Server REST API, register a listener inside the application, scrape metrics into your monitoring stack, or let the platform that runs the job send a webhook. Each option catches different failures.

This guide compares the four for data and platform engineers who run scheduled Spark jobs, with the trade-offs of each.

{/* truncate */}

## Why Teams Ask for This

Without alerts, someone finds the failed job when a report is empty. Platform users ask for this regularly. In October 2026, a Cloudera Data Engineering user asked for [a notification bell for job runs](https://community.cloudera.com/q-a-19/notification-bell-with-job-execution-counter-in-cloudera-data-engineering-120113), because "it's easy to miss completions and failures" when jobs run from schedules. In September 2026, another team asked how to [monitor Spark from the command line](https://community.cloudera.com/q-a-19/comprehensive-monitoring-command-line-spark-3x-120057), because their goal was scripted alerting and the driver UI on port 4040 wasn't reachable.

The second thread names the core problem. The driver UI exists only while the application runs, so it can't tell you about a job that has already died.

## Option 1: Poll the Spark History Server REST API

The Spark History Server keeps finished applications and serves them over a REST API, by default at `http://<server>:18080/api/v1`, per the [Spark monitoring guide](https://spark.apache.org/docs/latest/monitoring.html). A cron job can poll it and alert on failures.

```bash
# Applications that finished
curl -s "http://history:18080/api/v1/applications?status=completed"

# Jobs that failed inside one application
curl -s "http://history:18080/api/v1/applications/<app-id>/jobs?status=failed"
```

This works with any Spark deployment, and it needs no change to your jobs. It has two gaps. It reports failed Spark jobs inside an application, not a driver that never started. It also alerts only as often as you poll, and you must remember which failures you have already reported.

## Option 2: Register a Listener Inside the Application

Spark calls every class listed in `spark.extraListeners` on events such as job end and application end. A listener can post to a chat webhook the moment a job fails.

This is the fastest signal, and it can include application details such as the failed job ID. It also lives inside the thing that is failing. If the driver runs out of memory or the pod is evicted, the listener dies with it. Every job also needs the listener on its classpath, so you maintain one more artifact.

## Option 3: Scrape Metrics Into Your Monitoring Stack

Spark exposes metrics in Prometheus format, including executor metrics at `/metrics/executors/prometheus` on the driver UI, per the [Spark monitoring guide](https://spark.apache.org/docs/latest/monitoring.html). Prometheus or a similar system scrapes them and alerts on rules you write.

Metrics answer "is it healthy?" better than "did it finish?". Use them for memory pressure, slow stages and stuck streaming jobs. For a short batch job, the application can end between two scrapes, so pair metrics with one of the other options.

## Option 4: Let the Platform Send the Alert

The scheduler or platform that starts a job knows its final state, even when the driver never came up. That makes it the most reliable place to raise an alert. Airflow, for example, runs failure callbacks on the task that submitted the job. A data platform can do the same for every job it runs.

Whatever sends it, a production webhook needs six properties:

- [ ] **Events beyond failure:** startup timeouts, execution timeouts and aborts, not only failed runs
- [ ] **A stable event ID** so a retried delivery doesn't page someone twice
- [ ] **Retries** when the receiver is down, with a visible delivery status
- [ ] **A signature** so your receiver can reject forged requests
- [ ] **Silencing** for planned maintenance
- [ ] **Resolution:** the next successful run closes the incident it opened

## Comparing the Four Options

| Option | Catches a driver that never started | Needs code in each job | Delay |
|---|---|---|---|
| History Server REST API | No | No | Your polling interval |
| Listener | No | Yes | Immediate |
| Metrics | No | No | Your scrape interval |
| Platform webhook | Yes | No | Immediate, with retries |

Most teams combine two: platform alerts for job outcomes, and metrics for health while jobs run.

## Spark Job Alerts in IOMETE

IOMETE sends Spark job and compute alerts as [webhook notifications](/resources/user-guide/webhook-notifications) to Slack, Microsoft Teams, PagerDuty or any HTTPS endpoint, since release 4.0.2. You subscribe a job on its **Notifications** tab and pick the events: success, failure, abort, startup timeout, execution timeout, suspend and resume. Computes send an event when IOMETE restarts them automatically.

The webhooks cover the checklist above:

- **Deduplication:** each event carries an `id` that stays the same on every retry.
- **Retries:** IOMETE retries for about a day on timeouts, `408`, `429` and `5xx` answers, and shows the last delivery status for each webhook.
- **Signatures:** Generic webhooks carry an `X-Iomete-Signature` header, an HMAC-SHA256 of the timestamp and raw body. The docs include a verification function in Python.
- **PagerDuty incidents:** each job has at most one open incident, and the next successful run resolves it if you subscribe to **On Success**.
- **Silencing:** a job's alerts can be silenced from 15 minutes to a week, for email and webhooks alike. See [Spark job notifications](/resources/user-guide/spark-jobs/notifications).

A failed run sends a payload with the job name, run ID, start and end times, the error and a link to the run:

```json
{
  "type": "job.run.failed",
  "resourceType": "SPARK_JOB",
  "data": {
    "jobName": "daily-sales-etl",
    "runId": "a7c3...",
    "error": "...",
    "runUrl": "https://<your-iomete-host>/..."
  }
}
```

Finished runs stay inspectable after an alert. Since 4.1.0, opening the Spark UI of a large finished run shows a loading page while Spark History prepares it, instead of timing out. For the bigger picture of operating Spark this way, see [Spark on Kubernetes in a self-hosted lakehouse](/resources/blog/self-hosted-data-lakehouse-kubernetes).

## Sources

- [Apache Spark: Monitoring and Instrumentation](https://spark.apache.org/docs/latest/monitoring.html)
- [Apache Spark: Configuration (`spark.extraListeners`)](https://spark.apache.org/docs/latest/configuration.html)
- [IOMETE: Webhook Notifications](/resources/user-guide/webhook-notifications)
- [IOMETE: Spark Job Notifications](/resources/user-guide/spark-jobs/notifications)
- [IOMETE release notes](/resources/deployment/on-prem/release-notes)

<FAQSection faqs={[
  {
    "question": "How do I get an alert when a Spark job fails?",
    "answer": "Use something outside the job that knows its final state: a scheduler callback, a platform webhook, or a script that polls the Spark History Server REST API. A listener inside the application is faster but dies if the driver crashes. IOMETE sends a webhook for failed runs, startup timeouts and execution timeouts to Slack, Teams, PagerDuty or any HTTPS endpoint.",
    "answerContent": "Use something outside the job that knows its final state: a scheduler callback, a platform webhook, or a script that polls the Spark History Server REST API. A listener inside the application is faster but dies if the driver crashes. IOMETE sends a webhook for failed runs, startup timeouts and execution timeouts to Slack, Teams, PagerDuty or any HTTPS endpoint."
  },
  {
    "question": "How do I monitor Spark jobs from the command line?",
    "answer": "Query the Spark History Server REST API, for example /api/v1/applications?status=completed for finished applications and /api/v1/applications/<app-id>/jobs?status=failed for failed jobs. The driver UI on port 4040 exists only while the application runs. In IOMETE, the Spark UI and Spark History of each run stay available from the console, also on remote data planes.",
    "answerContent": "Query the Spark History Server REST API, for example /api/v1/applications?status=completed for finished applications and /api/v1/applications/<app-id>/jobs?status=failed for failed jobs. The driver UI on port 4040 exists only while the application runs. In IOMETE, the Spark UI and Spark History of each run stay available from the console, also on remote data planes."
  },
  {
    "question": "Can Spark send alerts to Slack or Microsoft Teams?",
    "answer": "Spark itself has no built-in chat alerts, but a listener or the platform that runs the job can post to an incoming webhook. A platform is the more reliable sender because it sees failures even when the driver never starts. IOMETE supports Slack and Microsoft Teams webhooks natively, with a test message when you add one.",
    "answerContent": "Spark itself has no built-in chat alerts, but a listener or the platform that runs the job can post to an incoming webhook. A platform is the more reliable sender because it sees failures even when the driver never starts. IOMETE supports Slack and Microsoft Teams webhooks natively, with a test message when you add one."
  },
  {
    "question": "How do I avoid duplicate alerts from webhook retries?",
    "answer": "Give every event a stable ID and have the receiver skip IDs it has already processed. Retries are necessary, because receivers go down, but without an ID each retry looks like a new failure. IOMETE webhook events carry an id field that stays the same on every retry, and Generic webhooks are signed with HMAC-SHA256.",
    "answerContent": "Give every event a stable ID and have the receiver skip IDs it has already processed. Retries are necessary, because receivers go down, but without an ID each retry looks like a new failure. IOMETE webhook events carry an id field that stays the same on every retry, and Generic webhooks are signed with HMAC-SHA256."
  },
  {
    "question": "Should a successful run close the alert for a failed one?",
    "answer": "Yes. Auto-resolving an incident when the next run succeeds keeps on-call queues accurate and stops stale pages. It requires the alerting system to receive success events too. With IOMETE's PagerDuty integration, a job's next successful run resolves its open incident when the job is subscribed to On Success.",
    "answerContent": "Yes. Auto-resolving an incident when the next run succeeds keeps on-call queues accurate and stops stale pages. It requires the alerting system to receive success events too. With IOMETE's PagerDuty integration, a job's next successful run resolves its open incident when the job is subscribed to On Success."
  }
]} />
