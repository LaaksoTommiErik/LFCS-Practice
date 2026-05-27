# LFCS Study Dashboard — Observability Evidence

## Purpose

This document indexes the observability and operational evidence for the LFCS Study Dashboard portfolio project.

The goal is to show that this is not only a web application, but an operated service with:

- health checks
- readiness checks
- structured logs
- Prometheus metrics
- Grafana dashboards
- SLOs
- alert rules
- Alertmanager routing
- synthetic monitoring
- centralized Kubernetes logs
- backup/restore evidence
- incident-response evidence
- Kubernetes and Helm runtime evidence

This is portfolio evidence, not a claim of real production on-call experience.

## Service Summary

| Field | Value |
|---|---|
| Project | LFCS Study Dashboard |
| Purpose | Personal Linux / LFCS study tracking dashboard and DevOps/SRE operations case study |
| Frontend | Vite / React |
| Backend | Express / Node |
| Database | PostgreSQL |
| Local Linux runtime | Ubuntu VM, systemd, Nginx |
| Container runtime | Docker |
| Local operations stack | Docker Compose |
| Cloud baseline | Terraform-managed AWS EC2 |
| Local Kubernetes | kind |
| Kubernetes packaging | Helm |
| Metrics | Prometheus |
| Dashboarding | Grafana |
| Synthetic monitoring | Blackbox Exporter |
| Alerting | Prometheus alert rules and Alertmanager |
| Logs | Structured JSON logs, journald, Loki, Grafana Alloy |
| Incident evidence | controlled outage drill and postmortem |
| Recovery evidence | PostgreSQL backup and restore test |

## Evidence Index

| Area | Status | Evidence |
|---|---|---|
| `/healthz` response | Implemented | local, Compose, AWS, Kubernetes, and Helm evidence |
| `/readyz` response with PostgreSQL check | Implemented | local, Compose, AWS, Kubernetes, and Helm evidence |
| `/metrics` endpoint | Implemented | `docs/OBSERVABILITY-EVIDENCE.md`, Prometheus evidence |
| Structured JSON request logs | Implemented | `RUNBOOK.md`, journald commands |
| Prometheus target UP | Implemented | Prometheus target/API evidence |
| Grafana dashboarding | Implemented | `ops/grafana/` |
| SLO documentation | Implemented | `docs/SLO.md` |
| Prometheus alert rules | Implemented | `ops/prometheus/alerts/` |
| Synthetic monitoring | Implemented | `docs/SYNTHETIC-MONITORING.md` |
| Alertmanager routing | Implemented | `docs/evidence/phase-14a/alertmanager-routing-test.md` |
| Controlled incident drill | Implemented | `docs/evidence/phase-14b/incident-app-outage-evidence.md` |
| Incident postmortem | Implemented | `docs/incidents/INCIDENT-001-lfcs-dashboard-outage-drill.md` |
| PostgreSQL backup/restore | Implemented | `docs/evidence/phase-13/restore-test.md` |
| AWS EC2 deployment | Implemented | `docs/evidence/phase-15a/aws-ec2-deployment-evidence.md` |
| AWS EC2 teardown | Implemented | `docs/evidence/phase-15a/aws-ec2-teardown-evidence.md` |
| Kubernetes deployment | Implemented | `docs/evidence/phase-16a/` |
| Kubernetes monitoring | Implemented | `docs/evidence/phase-16a/stage-20-kubernetes-monitoring-validation.md` |
| Kubernetes alerting | Implemented | phase-16a Kubernetes alerting evidence |
| Kubernetes centralized logs | Implemented | phase-16a Loki / Grafana Alloy evidence |
| Helm render validation | Implemented | `docs/evidence/phase-16a/stage-27a-helm-render-validation.md` |
| Helm runtime validation | Implemented | `docs/evidence/phase-16a/stage-27b-helm-runtime-validation.md` |

## Health Check Evidence

Endpoint:

```text
GET /healthz
```

Expected result:

```json
{
  "ok": true,
  "service": "lfcs-study-dashboard",
  "status": "healthy"
}
```

Purpose:

- proves the application process is alive
- suitable for liveness-style checks
- does not by itself prove database readiness

## Readiness Check Evidence

Endpoint:

```text
GET /readyz
```

Expected result during normal DB-backed operation:

```json
{
  "ok": true,
  "service": "lfcs-study-dashboard",
  "status": "ready",
  "checks": {
    "database": "ok"
  }
}
```

Purpose:

- proves the app can serve normal traffic
- verifies PostgreSQL connectivity
- supports Kubernetes readiness probe behavior
- distinguishes process health from dependency readiness

## Metrics Evidence

Endpoint:

```text
GET /metrics
```

The application exports Prometheus metrics, including HTTP request counters and request-duration histograms.

Important metric names:

```text
lfcs_dashboard_http_requests_total
lfcs_dashboard_http_request_duration_seconds
```

Useful local check:

```bash
curl -fsS http://127.0.0.1:3000/metrics | grep -E 'lfcs_dashboard_http_requests_total|lfcs_dashboard_http_request_duration_seconds'
```

## Prometheus Evidence

Prometheus should show the LFCS Dashboard target as UP.

Useful browser URL:

```text
http://127.0.0.1:9090/classic/targets
```

Useful API verification:

```bash
curl -fsS http://127.0.0.1:9090/api/v1/targets | grep -A20 lfcs-dashboard
```

Useful alert API checks:

```bash
curl -fsS http://127.0.0.1:9090/api/v1/alerts
curl -fsS http://127.0.0.1:9090/api/v1/rules
```

## Grafana Evidence

Grafana dashboard evidence should show at minimum:

- request rate
- error ratio
- p95 latency
- service health/readiness
- Prometheus target status
- alert state if available

Grafana assets live under:

```text
ops/grafana/
```

## Structured Logging Evidence

The application emits structured JSON request logs to stdout.

In the Linux/systemd path, logs are available through journald.

Useful command:

```bash
sudo journalctl -u lfcs-dashboard -n 50 --no-pager
```

More focused command:

```bash
sudo journalctl -u lfcs-dashboard -n 100 --no-pager | grep '"event":"http_request"'
```

Expected fields:

```text
ts
level
event
request_id
method
path
status
duration_ms
ip
user_agent
```

## Kubernetes Centralized Logs

The Kubernetes logging phase adds a centralized log path using Grafana Alloy and Loki.

Purpose:

- collect Kubernetes app logs centrally
- query logs without attaching directly to a pod
- support observability workflows beyond local terminal inspection
- prepare for future metrics/logs/traces correlation

Current limitation:

- distributed tracing is not implemented yet

## Alerting Evidence

Current alerting areas:

| Alert area | Purpose |
|---|---|
| Dashboard down | Detect unavailable application target |
| High error ratio | Detect elevated 5xx responses |
| High latency p95 | Detect slow request behavior |
| Synthetic endpoint failure | Detect health/readiness/frontend failure through Blackbox checks |

Alert path:

```text
Prometheus alert rule
-> Alertmanager
-> local webhook receiver
-> evidence file
```

Verification command:

```bash
npm run test:alertmanager-routing
```

## Synthetic Monitoring Evidence

Synthetic monitoring uses Blackbox Exporter to probe service endpoints.

Relevant endpoints:

- `/`
- `/healthz`
- `/readyz`
- `/metrics` where appropriate for internal checks

Synthetic monitoring documentation:

```text
docs/SYNTHETIC-MONITORING.md
```

## Incident Response Evidence

Incident drill command:

```bash
npm run test:incident-app-outage
```

The incident drill proves:

- controlled service outage
- Prometheus detects `LFCSDashboardDown`
- Alertmanager routes the alert
- webhook receiver records the alert
- service is restarted
- `/readyz` returns ready after recovery
- postmortem is generated

Incident documentation:

```text
docs/runbooks/incident-response.md
docs/incidents/README.md
docs/incidents/INCIDENT-001-lfcs-dashboard-outage-drill.md
docs/evidence/phase-14b/incident-app-outage-evidence.md
```

## Recovery Evidence

Backup script:

```text
scripts/backup-postgres.sh
```

Restore script:

```text
scripts/restore-postgres.sh
```

Automated restore test:

```bash
npm run test:postgres-restore
```

The restore test proves:

- marker data exists before backup
- backup file is created
- marker data is deleted
- restore is executed
- required PostgreSQL tables exist after restore
- `/readyz` returns ready after restore
- deleted marker data returns after restore

## Kubernetes and Helm Evidence

Kubernetes evidence under `docs/evidence/phase-16a/` includes:

- kind cluster validation
- namespace/config validation
- PostgreSQL validation
- app deployment validation
- rollout/rollback validation
- Kubernetes monitoring validation
- Kubernetes alerting validation
- centralized logs validation
- Helm render validation
- Helm runtime validation

Helm runtime validation proves:

- Docker image build
- image load into kind
- `helm lint`
- `helm template`
- `helm install`
- PostgreSQL rollout
- app rollout
- `/healthz`
- `/readyz` with database ok
- `/metrics`
- smoke test through Kubernetes Service port-forward
- `helm upgrade`
- `helm rollback`
- `helm uninstall`

## Known Observability Gaps

Current gaps:

- no distributed tracing pipeline yet
- no OpenTelemetry instrumentation yet
- no external notification integration such as Slack, PagerDuty, Opsgenie, or incident.io
- no production on-call process
- no real production users
- no long-term production telemetry retention policy
- no multi-environment observability promotion workflow

## Interview Summary

A concise explanation:

> I implemented observability around a React/Node/PostgreSQL service using Prometheus metrics, Grafana dashboards, SLO documentation, alert rules, Alertmanager routing, Blackbox synthetic checks, structured JSON logs, Loki/Alloy centralized Kubernetes logs, backup/restore evidence, and controlled incident drills. The project is portfolio evidence rather than production on-call experience, but it demonstrates how I think about operating, monitoring, alerting, and recovering a service.
