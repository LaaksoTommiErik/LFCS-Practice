# LFCS Study Dashboard

![CI](https://github.com/LaaksoTommiErik/LFCS-Practice/actions/workflows/ci.yml/badge.svg)

## Overview

LFCS Study Dashboard is an operations-focused DevOps / Observability / Platform Engineering portfolio project.

It started as a personal Linux Foundation Certified System Administrator study tracker, but has been expanded into a production-style service operations case study around a real web application.

The project demonstrates the operational loop:

```text
build -> package -> publish -> deploy -> observe -> alert -> fail -> recover -> document -> automate
```

This is a portfolio environment with local, Linux, container, AWS, Kubernetes, Helm, GHCR image publishing, observability, recovery, and incident-response evidence. It is not a claim of real production on-call experience.

## What This Project Proves

The repository is intended to show that a service can be:

- built as a full-stack web application
- packaged into a Docker image
- published as a container image artifact through GitHub Container Registry
- run through Docker Compose
- deployed on Linux with systemd and Nginx
- deployed to an AWS EC2 baseline through Terraform
- deployed to local Kubernetes with kind
- packaged and validated through Helm
- constrained with Kubernetes NetworkPolicy
- instrumented with Prometheus metrics
- visualized through Grafana dashboards
- monitored with synthetic checks
- alerted on through Prometheus and Alertmanager
- backed up and restored with PostgreSQL procedures
- broken intentionally through controlled incident drills
- recovered and documented through runbooks, evidence files, and postmortems
- extended with centralized Kubernetes logs through Grafana Alloy and Loki

The strongest target roles for this project are:

- Junior Observability Engineer
- Junior DevOps Engineer
- Junior Platform Engineer
- Cloud Operations Engineer
- SRE-adjacent junior role

## Current Project Highlights

- Full-stack web service built with React, Vite, Express, Node.js, and PostgreSQL.
- Session-based authentication with CSRF protection and Argon2id password hashing.
- PostgreSQL-backed persistence for users, sessions, and LFCS progress records.
- Docker production-style image and Docker Compose operations stack.
- GitHub Actions CI for build, smoke testing, Docker validation, PostgreSQL-backed verification, security scanning, and Helm validation.
- GitHub Container Registry workflow for Docker image publishing.
- Prometheus `/metrics` endpoint with request counters and latency histograms.
- Grafana dashboards and SLO-oriented Prometheus alert rules.
- Blackbox synthetic monitoring for endpoint-level availability checks.
- Alertmanager routing to a local webhook receiver for alert-delivery evidence.
- PostgreSQL backup and destructive restore testing.
- Controlled incident drill with detection, alert routing, recovery, verification, and postmortem documentation.
- Terraform-managed AWS EC2 baseline deployment with Docker Compose and public health/readiness verification.
- Local Kubernetes deployment with kind, Deployments, Services, ConfigMaps, Secrets, PVCs, probes, resource limits, rollout evidence, and rollback evidence.
- Kubernetes monitoring with Prometheus.
- Kubernetes centralized log path using Grafana Alloy and Loki.
- Helm chart for the application stack with lint, template/render, install, upgrade, rollback, uninstall, and CI validation.
- Kubernetes NetworkPolicy restricting PostgreSQL ingress to LFCS Dashboard application pods.
- Operational documentation including runbooks, SLOs, security notes, architecture docs, evidence files, and incident reports.

## Architecture Summary

| Layer | Technology / Tooling |
|---|---|
| Frontend | React, Vite |
| Backend | Node.js, Express |
| Database | PostgreSQL, `pg` |
| Authentication | `express-session`, PostgreSQL session store, CSRF protection |
| Password security | Argon2id |
| Local Linux runtime | Ubuntu VM, systemd, Nginx |
| Container runtime | Docker |
| Container registry | GitHub Container Registry |
| Local operations stack | Docker Compose |
| CI / security evidence | GitHub Actions, Trivy |
| Metrics | Prometheus, `prom-client` |
| Dashboards | Grafana |
| Synthetic monitoring | Prometheus Blackbox Exporter |
| Alerting | Prometheus alert rules, Alertmanager |
| Alert evidence | Local Node.js webhook receiver |
| Logs | Structured JSON logs, journald, Grafana Alloy, Loki |
| Load testing | k6 smoke-load test |
| Recovery | PostgreSQL backup, restore, destructive restore test |
| Cloud baseline | AWS EC2 |
| Infrastructure as Code | Terraform |
| Kubernetes | kind, Deployments, Services, ConfigMaps, Secrets, PVCs, probes, NetworkPolicy |
| Kubernetes packaging | Helm |
| Documentation | Architecture docs, runbooks, SLOs, incident notes, evidence files |

Full architecture document:

```text
docs/ARCHITECTURE.md
```

## Runtime and Deployment Paths

| Runtime path | Purpose | Status |
|---|---|---|
| Local Node runtime | Fast local application verification | Implemented |
| Ubuntu + systemd + Nginx | Linux service-management and reverse-proxy evidence | Implemented |
| Docker image | Repeatable application packaging | Implemented |
| GHCR image publishing | Published container artifact workflow | Implemented |
| Docker Compose | Local app + PostgreSQL + observability stack | Implemented |
| AWS EC2 + Terraform | Baseline cloud deployment evidence | Implemented |
| Kubernetes manifests on kind | Local Kubernetes operations evidence | Implemented |
| Helm chart on kind | Local Kubernetes release workflow evidence | Implemented |

## Docker Compose Operations Stack

The Docker Compose path runs the application, PostgreSQL, and the local observability stack.

| Service | Purpose |
|---|---|
| `lfcs-dashboard` | Express / Node app serving the React production build |
| `postgres` | PostgreSQL database |
| `prometheus` | Metrics scraping and alert-rule evaluation |
| `grafana` | Dashboarding and visualization |
| `blackbox` | Synthetic endpoint checks |
| `alertmanager` | Alert grouping, routing, and notification dispatch |
| `alert-webhook` | Local webhook receiver for alert-delivery evidence |
| `k6` | Smoke-load testing |

Start the stack:

```bash
docker compose up -d --build
```

Create an admin user for local login testing. Replace the example email and password before using the command:

```bash
docker compose exec -T \
  -e ADMIN_EMAIL=admin@example.com \
  -e ADMIN_INITIAL_PASSWORD='change-me-local-only' \
  lfcs-dashboard npm run create-admin-user
```

Verify core endpoints on the default Compose host port:

```bash
curl -fsS http://127.0.0.1:3000/healthz
curl -fsS http://127.0.0.1:3000/readyz
curl -fsS http://127.0.0.1:3000/metrics | head
```

Use an alternate app host port when local port `3000` is already in use:

```bash
LFCS_DASHBOARD_PORT=3002 docker compose up -d --build
```

If using the alternate port example, verify core endpoints on port `3002`:

```bash
curl -fsS http://127.0.0.1:3002/healthz
curl -fsS http://127.0.0.1:3002/readyz
curl -fsS http://127.0.0.1:3002/metrics | head
```

## Published Container Image

The GHCR workflow builds the Docker image on pull requests and publishes it on trusted repository events.

Workflow file:

```text
.github/workflows/ghcr-publish.yml
```

Container image:

```text
ghcr.io/laaksotommierik/lfcs-practice-dashboard
```

Trigger behavior:

| Trigger | Behavior |
|---|---|
| Pull request to `main` | Build only; no push |
| Push to `main` | Build and push |
| Push tag matching `v*` | Build and push versioned tags |
| Manual `workflow_dispatch` | Build and push from the selected ref |

Runbook:

```text
docs/runbooks/ghcr-image-publishing.md
```

Current limitation: the Helm chart still defaults to the local kind-oriented image values. A later stage should test and document Helm deployment using the GHCR image explicitly.

## Operational Endpoints

| Endpoint | Purpose |
|---|---|
| `/healthz` | Process-level health check |
| `/readyz` | Readiness check including PostgreSQL connectivity |
| `/metrics` | Prometheus metrics |
| `/api/csrf-token` | CSRF token |
| `/api/login` | Login |
| `/api/logout` | Logout |
| `/api/current-user` | Current authenticated user |
| `/api/progress` | User progress persistence |

Health and readiness are intentionally separate:

- `/healthz` proves the process is alive.
- `/readyz` proves the app can serve normal DB-backed traffic.

## Observability Capabilities

| Capability | Status | Main evidence |
|---|---|---|
| Structured JSON request logs | Implemented | `RUNBOOK.md` |
| Prometheus `/metrics` endpoint | Implemented | `docs/OBSERVABILITY-EVIDENCE.md` |
| Grafana dashboarding | Implemented | `ops/grafana/` |
| SLO documentation | Implemented | `docs/SLO.md` |
| Prometheus alert rules | Implemented | `ops/prometheus/alerts/` |
| Synthetic monitoring | Implemented | `docs/SYNTHETIC-MONITORING.md` |
| Alertmanager routing | Implemented | `docs/evidence/phase-14a/alertmanager-routing-test.md` |
| Controlled outage drill | Implemented | `docs/evidence/phase-14b/incident-app-outage-evidence.md` |
| Incident postmortem | Implemented | `docs/incidents/INCIDENT-001-lfcs-dashboard-outage-drill.md` |
| PostgreSQL backup/restore | Implemented | `docs/evidence/phase-13/restore-test.md` |
| AWS EC2 deployment evidence | Implemented | `docs/evidence/phase-15a/aws-ec2-deployment-evidence.md` |
| Kubernetes deployment evidence | Implemented | `docs/evidence/phase-16a/` |
| Kubernetes monitoring | Implemented | `docs/evidence/phase-16a/stage-20-kubernetes-monitoring-validation.md` |
| Kubernetes centralized logs | Implemented | Loki / Grafana Alloy evidence under `docs/evidence/phase-16a/` |
| Helm render validation | Implemented | `docs/evidence/phase-16a/stage-27a-helm-render-validation.md` |
| Helm runtime validation | Implemented | `docs/evidence/phase-16a/stage-27b-helm-runtime-validation.md` |
| Helm CI validation | Implemented | `.github/workflows/ci.yml` |
| Kubernetes NetworkPolicy | Implemented | `charts/lfcs-dashboard/templates/postgres-ingress-policy.yaml` |
| GHCR image publishing | Implemented | `.github/workflows/ghcr-publish.yml` |

## SLO and Alerting Model

Request-based SLOs exclude operational probe paths:

```promql
route!~"^/(metrics|healthz|readyz|health)$"
```

The current SLO chain is:

```text
docs/SLO.md
-> direct Prometheus alerts
-> Prometheus recording rules
-> Grafana-consumed recorded series
-> Kubernetes alert rules
```

Core alert areas:

- dashboard down
- high error ratio
- high p95 latency
- synthetic endpoint failure
- database readiness failure

Alert path:

```text
Prometheus alert rule
-> Alertmanager
-> local webhook receiver
-> evidence file
```

## Reliability and Recovery

The project includes a tested PostgreSQL recovery workflow.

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

Recovery documentation:

```text
docs/runbooks/backup-restore.md
docs/runbooks/rollback.md
docs/evidence/phase-13/restore-test.md
```

## AWS / Terraform Baseline

The AWS baseline uses Terraform to provision one Ubuntu EC2 host.

The EC2 path proves:

- Terraform can provision the baseline infrastructure.
- SSH ingress can be restricted to the operator public IP `/32`.
- Public HTTP ingress can expose the dashboard on port `80`.
- The EC2 instance can require IMDSv2.
- The root EBS volume can be encrypted.
- Docker can be installed through EC2 `user_data`.
- The Docker Compose stack can run on the EC2 host.
- Public `/healthz` and `/readyz` verification can be collected.
- Observability services can be verified from the EC2 host-local network.
- Terraform teardown can be executed after evidence collection.

AWS documentation and evidence:

| Document | Purpose |
|---|---|
| `infra/aws/README.md` | Terraform baseline documentation |
| `docs/runbooks/aws-ec2-deployment.md` | AWS EC2 deployment and teardown runbook |
| `docs/evidence/phase-15a/aws-ec2-deployment-evidence.md` | Public endpoint, Compose, metrics, observability, and security group evidence |
| `docs/evidence/phase-15a/aws-ec2-teardown-evidence.md` | Terraform destroy evidence |

Current AWS limitations:

- no DNS/TLS public production URL yet
- no ALB yet
- no RDS yet
- no ECS/EKS yet
- no S3 backup path yet
- no Secrets Manager integration yet
- no remote Terraform state yet
- no multi-AZ architecture

## Kubernetes and Helm

The local Kubernetes path uses kind.

Implemented Kubernetes areas include:

- namespace separation
- PostgreSQL Deployment, Service, and PVC
- LFCS Dashboard Deployment and Service
- ConfigMap-based application configuration
- Kubernetes Secret for local/dev-like sensitive values
- liveness probe using `/healthz`
- readiness probe using `/readyz`
- CPU and memory requests/limits
- rollout and rollback validation
- in-cluster Prometheus monitoring
- Kubernetes alerting
- centralized Kubernetes logs through Grafana Alloy and Loki
- PostgreSQL ingress restriction through Kubernetes NetworkPolicy

The Helm chart packages the application stack:

```text
charts/lfcs-dashboard/
```

The Helm workflow validates:

- `helm lint`
- `helm template`
- PostgreSQL persistence toggle rendering
- NetworkPolicy render toggle
- `helm install`
- PostgreSQL rollout
- application rollout
- `/healthz`, `/readyz`, and `/metrics` verification through port-forwarding
- smoke test through Kubernetes Service
- `helm upgrade`
- `helm rollback`
- `helm uninstall`

Helm runbook and evidence:

```text
docs/runbooks/helm-release-workflow.md
docs/evidence/phase-16a/stage-27a-helm-render-validation.md
docs/evidence/phase-16a/stage-27b-helm-runtime-validation.md
```

## Documentation Map

| Document | Purpose |
|---|---|
| `docs/ARCHITECTURE.md` | Current architecture and runtime paths |
| `docs/OBSERVABILITY-EVIDENCE.md` | Observability and operational evidence index |
| `docs/SLO.md` | SLOs, SLIs, PromQL, and alert relationships |
| `docs/SECURITY.md` | Security posture, secrets, known gaps, and scope boundaries |
| `docs/SYNTHETIC-MONITORING.md` | Blackbox / synthetic monitoring notes |
| `docs/runbooks/` | Operational procedures |
| `docs/incidents/` | Incident postmortems |
| `docs/evidence/` | Phase-by-phase verification evidence |
| `infra/aws/README.md` | AWS EC2 / Terraform baseline documentation |
| `charts/lfcs-dashboard/` | Helm chart for local Kubernetes release workflow |
| `.github/workflows/ghcr-publish.yml` | GHCR image publishing workflow |

## Current Limitations

This project is intentionally honest about what it is and is not.

Current limitations:

- no real production users
- no real production on-call rotation
- no production Kubernetes cluster
- no managed PostgreSQL such as RDS
- no DNS/TLS public production URL
- no cloud load balancer edge such as ALB
- Helm does not yet consume the GHCR image by default
- no GitOps controller yet
- no distributed tracing yet
- no external notification integration such as Slack, PagerDuty, Opsgenie, or incident.io
- no multi-AZ / high-availability architecture

## Current Roadmap

Next high-value improvements:

1. Test and document Helm deployment using the GHCR image.
2. Add GitOps / Argo CD.
3. Add OpenTelemetry tracing with Tempo or Jaeger.
4. Add DNS/TLS public deployment path.
5. Add stronger cloud-native deployment path through ECS or EKS.

## Interview Framing

Good one-sentence summary:

```text
I built an operations-focused DevOps/platform portfolio service around a React, Node, and PostgreSQL application, then operated it through Docker Compose, AWS EC2/Terraform, local Kubernetes, and Helm while adding CI, GHCR image publishing, metrics, dashboards, alerting, synthetic monitoring, centralized logs, backup/restore testing, incident drills, runbooks, Kubernetes NetworkPolicy, and evidence documentation.
```

Honest limitation statement:

```text
I do not claim production on-call experience yet. This project is evidence that I have deliberately practiced the mechanics of operating services and I want to move into real platform, DevOps, observability, or SRE-adjacent work under senior guidance.
```
