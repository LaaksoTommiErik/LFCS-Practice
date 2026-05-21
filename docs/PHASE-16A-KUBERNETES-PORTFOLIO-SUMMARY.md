# Phase 16A — Kubernetes Portfolio Summary

## Summary

Phase 16A adds a local Kubernetes deployment path for the LFCS Study Dashboard using kind.

The project now demonstrates Kubernetes fundamentals for running, operating, rolling back, and monitoring the service in a local cluster.

## What This Phase Proves

This phase proves that the LFCS Study Dashboard can run inside Kubernetes with:

- local kind cluster
- project namespace
- ConfigMap-based non-secret configuration
- Secret-based sensitive configuration
- PostgreSQL Deployment
- PostgreSQL PersistentVolumeClaim
- PostgreSQL ClusterIP Service
- LFCS Dashboard Deployment
- LFCS Dashboard ClusterIP Service
- application readiness probe using `/readyz`
- application liveness probe using `/healthz`
- PostgreSQL readiness and liveness checks
- CPU and memory requests/limits
- local image loading into kind
- service access through port-forwarding
- frontend HTTP 200 verification
- `/healthz` verification
- `/readyz` verification with database connectivity
- `/metrics` verification
- Kubernetes rollout and rollback evidence
- in-cluster Prometheus scraping of the Kubernetes-deployed app
- Prometheus API query evidence
- restart investigation and operational cleanup evidence

## Kubernetes Resource Summary

| Area | Resource |
|---|---|
| Cluster | local kind cluster |
| App namespace | `lfcs-dashboard` |
| Monitoring namespace | `monitoring` |
| Database | PostgreSQL Deployment + PVC + Service |
| Application | LFCS Dashboard Deployment + Service |
| Monitoring | Prometheus Deployment + Service |
| Configuration | ConfigMap |
| Secrets | local ignored Secret manifest |
| Access | `kubectl port-forward` |
| Metrics | `/metrics` scraped by in-cluster Prometheus |

## Best Evidence Files

| Evidence | File |
|---|---|
| kind cluster baseline | `docs/evidence/phase-16a/stage-15b-kind-cluster-validation.md` |
| namespace/config baseline | `docs/evidence/phase-16a/stage-16-namespace-config-validation.md` |
| PostgreSQL deployment | `docs/evidence/phase-16a/stage-17-postgres-validation.md` |
| app deployment | `docs/evidence/phase-16a/stage-18-app-deployment-validation.md` |
| rollout/rollback | `docs/evidence/phase-16a/stage-19-rollout-rollback-validation.md` |
| Kubernetes monitoring | `docs/evidence/phase-16a/stage-20-kubernetes-monitoring-validation.md` |
| operational cleanup | `docs/evidence/phase-16a/stage-21-kubernetes-operational-summary.md` |

## Related Runbooks

| Runbook | File |
|---|---|
| rollout and rollback | `docs/runbooks/kubernetes-rollout-rollback.md` |
| monitoring | `docs/runbooks/kubernetes-monitoring.md` |
| operations | `docs/runbooks/kubernetes-operations.md` |

## What This Does Not Prove

This phase does not prove production Kubernetes operation.

Current limitations:

- local kind only
- image loaded manually into kind
- no image registry promotion
- no Ingress
- no TLS
- no cloud load balancer
- no HorizontalPodAutoscaler
- no NetworkPolicy
- no persistent Prometheus storage
- no Prometheus Operator
- no ServiceMonitor
- no Kubernetes Alertmanager integration
- no Kubernetes Grafana dashboard integration
- no centralized logs
- no distributed traces
- no managed Kubernetes such as EKS
- no real production users
- no real on-call responsibility

## Operational Finding

Stage 21 investigated elevated restart counts.

The current service state was healthy, but previous app logs showed:

    Error: getaddrinfo EAI_AGAIN postgres

This indicates the app tried to resolve the `postgres` Kubernetes Service before DNS/service discovery was available after local kind/container sandbox disruption.

A future improvement is to add application startup retry/backoff for PostgreSQL DNS and database availability.

## Interview Explanation

A concise explanation:

> I extended the LFCS Study Dashboard from Docker Compose and AWS EC2 baseline deployment into a local Kubernetes environment using kind. I created Kubernetes manifests for namespace separation, ConfigMaps, Secrets, PostgreSQL with persistent storage, the app Deployment and Service, health and readiness probes, resource requests and limits, rollout and rollback evidence, and an in-cluster Prometheus scrape path. I also investigated Kubernetes restart behavior and documented the operational findings. The Kubernetes phase is local portfolio evidence, not production Kubernetes experience, but it demonstrates the core mechanics of deploying and operating a service in Kubernetes.

## Recommended Next Improvements

High-value next steps:

1. Add application startup retry/backoff for PostgreSQL DNS/database availability.
2. Connect Grafana to the Kubernetes Prometheus instance.
3. Add Kubernetes alert rules and Alertmanager routing.
4. Add centralized logs with Loki.
5. Add OpenTelemetry traces.
6. Add image registry workflow such as GHCR or ECR.
7. Add Ingress and TLS later.
8. Move production-like database hosting to RDS or a mature PostgreSQL operator.
9. Consider EKS only after the local Kubernetes workflow is solid.

## Stage 22 — PostgreSQL startup retry/backoff

Stage 22 added bounded PostgreSQL startup retry/backoff to the backend database initialization path.

This addressed the Stage 21 finding where a previous app container failed with:

    Error: getaddrinfo EAI_AGAIN postgres

The app now retries database initialization for a bounded number of attempts, logs failed attempts as structured JSON, waits between attempts, and exits clearly if the database remains unavailable.

Verification proved:

    - local production build still passes
    - invalid database hostname test fails only after bounded retries
    - Docker image rebuild succeeds
    - image loads into the local kind node
    - Kubernetes rollout succeeds
    - app pod runs with zero restarts after rollout
    - /healthz returns healthy
    - /readyz returns ready with database ok
    - /metrics exposes Prometheus metrics
    - frontend returns HTTP 200
    - Kubernetes Prometheus still scrapes the app successfully

This is a reliability improvement, not a new tool addition. It converts a real operational finding into a concrete backend/database resilience fix.
