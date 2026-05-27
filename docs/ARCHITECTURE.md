# LFCS Study Dashboard — Architecture

## Purpose

This document describes the current architecture of the LFCS Study Dashboard portfolio project.

The project is not only a web application. It is an operations-focused service case study that demonstrates local Linux service operation, Docker packaging, Docker Compose orchestration, AWS EC2 baseline deployment, local Kubernetes deployment, Helm release workflow, observability, alerting, backup/restore, incident response, and operational documentation.

This is a portfolio environment, not a production service with real users or real on-call responsibility.

## Current High-Level Architecture

```mermaid
flowchart TD
    User[Browser / User] --> Entry[HTTP entrypoint]

    Entry --> Express[Express / Node application]
    Express --> React[Built React frontend served from dist/]
    Express --> API[Auth + Progress API]
    Express --> Postgres[(PostgreSQL)]
    Express --> Health[/healthz/]
    Express --> Readiness[/readyz/]
    Express --> Metrics[/metrics/]

    Metrics --> Prometheus[Prometheus]
    Prometheus --> Grafana[Grafana dashboards]
    Prometheus --> Alerts[Prometheus alert rules]
    Alerts --> Alertmanager[Alertmanager]
    Alertmanager --> Webhook[Local alert webhook evidence receiver]

    Express --> Stdout[Structured JSON logs to stdout]
    Stdout --> Journald[journald in Linux/systemd path]
    Stdout --> Alloy[Grafana Alloy in Kubernetes path]
    Alloy --> Loki[Loki]
    Loki --> Grafana

    Docker[Docker image] --> Compose[Docker Compose stack]
    Docker --> Kubernetes[Kubernetes Deployments]
    Kubernetes --> Helm[Helm release workflow]
    Terraform[Terraform] --> EC2[AWS EC2 baseline]
    Compose --> EC2
```

## Application Components

| Component | Purpose |
|---|---|
| React / Vite | Frontend study dashboard UI |
| Express / Node | Backend API, auth, health checks, readiness checks, metrics, and static frontend serving |
| PostgreSQL | Persistence for users, sessions, and progress records |
| `pg` | PostgreSQL client integration |
| `express-session` | Session management |
| CSRF middleware | Protection for state-changing requests |
| Argon2id | Password hashing |
| `prom-client` | Prometheus metrics instrumentation |

## Runtime and Deployment Paths

The project has several runtime paths. They are intentionally staged from simple to more operationally realistic.

| Runtime path | Purpose | Status |
|---|---|---|
| Local Node runtime | Fast local verification of application behavior | Implemented |
| Ubuntu + systemd + Nginx | Linux service management and reverse proxy evidence | Implemented |
| Docker image | Repeatable application packaging | Implemented |
| Docker Compose | Local app + PostgreSQL + observability stack | Implemented |
| AWS EC2 + Terraform | Baseline cloud deployment evidence | Implemented |
| Kubernetes manifests on kind | Local Kubernetes operations evidence | Implemented |
| Helm chart on kind | Local Kubernetes release workflow evidence | Implemented |

## Docker Compose Architecture

The Docker Compose path runs the application with PostgreSQL and the local observability stack.

| Service | Purpose |
|---|---|
| `lfcs-dashboard` | Express/Node app serving the React production build |
| `postgres` | PostgreSQL database |
| `prometheus` | Metrics scraping and alert rule evaluation |
| `grafana` | Dashboarding |
| `blackbox` | Synthetic endpoint checks |
| `alertmanager` | Alert routing |
| `alert-webhook` | Local webhook receiver for alert evidence |
| `k6` | Smoke-load testing |

## AWS Baseline Architecture

The AWS baseline uses Terraform to provision one Ubuntu EC2 host.

The EC2 host:

- installs Docker through `user_data`
- runs the existing Docker Compose stack
- exposes the dashboard over public HTTP port 80
- restricts SSH ingress to the operator public IP `/32`
- requires IMDSv2
- uses encrypted root EBS storage
- verifies the app and observability endpoints from the EC2 host-local network
- is destroyed after evidence collection

This is not a production AWS architecture. It intentionally does not include ALB, Route 53, ACM TLS, RDS, ECS, EKS, Secrets Manager, S3 backups, remote Terraform state, or multi-AZ design.

## Kubernetes Architecture

The local Kubernetes path uses kind.

Implemented Kubernetes resources include:

| Area | Resource |
|---|---|
| Cluster | local kind cluster |
| Namespace | `lfcs-dashboard` for baseline manifests, `lfcs-dashboard-helm` for Helm runtime validation |
| Database | PostgreSQL Deployment, Service, and PersistentVolumeClaim |
| Application | LFCS Dashboard Deployment and Service |
| Configuration | ConfigMap |
| Secrets | Kubernetes Secret for local/dev-like sensitive values |
| Probes | application liveness `/healthz`, application readiness `/readyz`, PostgreSQL checks |
| Resources | CPU and memory requests/limits |
| Access | `kubectl port-forward` |
| Monitoring | in-cluster Prometheus scrape path |
| Alerting | Kubernetes alerting path with Alertmanager |
| Logs | centralized Kubernetes logs through Grafana Alloy and Loki |
| Release workflow | Helm chart for the application stack |

## Helm Architecture

The Helm chart packages the application stack:

- Namespace template
- ConfigMap
- Secret template
- PostgreSQL Deployment
- PostgreSQL Service
- PostgreSQL PersistentVolumeClaim
- LFCS Dashboard Deployment
- LFCS Dashboard Service
- Helm notes

The monitoring stack is intentionally outside the chart for now.

Helm validation proves:

- static linting with `helm lint`
- static rendering with `helm template`
- persistence toggle behavior for PostgreSQL
- runtime installation with `helm install`
- PostgreSQL rollout
- application rollout
- endpoint verification through Kubernetes Service port-forward
- release upgrade with `helm upgrade`
- release rollback with `helm rollback`
- release removal with `helm uninstall`

Related files:

| File | Purpose |
|---|---|
| `charts/lfcs-dashboard/` | Helm chart |
| `docs/runbooks/helm-release-workflow.md` | Helm release workflow runbook |
| `docs/evidence/phase-16a/stage-27a-helm-render-validation.md` | Helm render validation |
| `docs/evidence/phase-16a/stage-27b-helm-runtime-validation.md` | Helm runtime validation |

## Request Flow

Normal app request flow:

1. A user opens the app in a browser.
2. The selected runtime entrypoint receives HTTP traffic.
3. Express serves the built React frontend or handles API requests.
4. Authenticated API requests read from or write to PostgreSQL.
5. Express emits structured JSON request logs to stdout.
6. Prometheus scrapes `/metrics`.
7. Grafana visualizes Prometheus metrics.
8. Alert rules evaluate service health, error ratio, and latency.
9. Alertmanager routes alerts to the local alert webhook receiver in local evidence workflows.

## Health, Readiness, and Metrics

| Endpoint | Purpose |
|---|---|
| `/healthz` | Confirms the application process is alive |
| `/readyz` | Confirms the application is ready and PostgreSQL is reachable |
| `/metrics` | Exposes Prometheus-compatible metrics |
| `/health` | Legacy/simple health endpoint |

Health and readiness are intentionally separate.

`/healthz` answers whether the process is healthy enough to respond.

`/readyz` answers whether the service is ready to serve normal traffic, including database readiness.

## Observability Architecture

| Signal | Implementation |
|---|---|
| Metrics | Prometheus metrics from `/metrics` |
| Dashboards | Grafana |
| Alert rules | Prometheus alert rules |
| Alert routing | Alertmanager |
| Synthetic checks | Blackbox Exporter |
| Structured logs | JSON logs emitted to stdout |
| Linux logs | journald for systemd path |
| Kubernetes logs | Grafana Alloy to Loki |
| Incident evidence | generated evidence files and postmortems |

## Reliability and Recovery

The project includes:

- application health checks
- database-backed readiness checks
- PostgreSQL startup retry/backoff
- Docker and Compose verification
- CI smoke tests
- PostgreSQL backup and restore scripts
- destructive restore test
- controlled outage drill
- alert delivery verification
- incident postmortem
- Kubernetes rollout and rollback evidence
- Helm upgrade and rollback evidence

## Current Scope

In scope:

- local development
- Linux service operation
- Docker packaging
- Docker Compose operations stack
- PostgreSQL persistence
- Prometheus metrics
- Grafana dashboarding
- Alertmanager routing
- Blackbox synthetic monitoring
- Loki/Alloy centralized Kubernetes logs
- backup and restore testing
- incident simulation
- AWS EC2 baseline deployment
- Terraform baseline infrastructure
- local Kubernetes with kind
- Helm application-stack release workflow
- operational evidence files and runbooks

Out of scope for the current state:

- real production users
- real production on-call rotation
- production Kubernetes
- managed PostgreSQL such as RDS
- DNS/TLS public production URL
- ALB / cloud load balancer edge
- image registry promotion workflow
- GitOps controller
- distributed tracing
- external notification integration such as Slack, PagerDuty, Opsgenie, or incident.io
- multi-AZ / high availability architecture

## Interview Summary

A concise explanation:

> I built the LFCS Study Dashboard as a production-style operations portfolio project around a React/Node/PostgreSQL service. I started with local Linux service operation under systemd and Nginx, then added Docker, Docker Compose, Prometheus, Grafana, Alertmanager, Blackbox synthetic monitoring, PostgreSQL backup/restore, controlled incident drills, Terraform-based AWS EC2 baseline deployment, local Kubernetes with kind, Loki/Alloy centralized logs, and a Helm release workflow with install, upgrade, rollback, and uninstall evidence. It is not real production employment experience, but it demonstrates practical operating mechanics across deployment, observability, reliability, and recovery.
