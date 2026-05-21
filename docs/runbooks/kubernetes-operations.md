# Kubernetes Operations Runbook

## Purpose

This runbook documents the local kind Kubernetes operational workflow for the LFCS Study Dashboard.

## Scope

This applies to the local kind Kubernetes deployment.

It is not a production Kubernetes operations runbook.

## Namespaces

| Namespace | Purpose |
|---|---|
| `lfcs-dashboard` | Application and PostgreSQL workloads |
| `monitoring` | In-cluster Prometheus |

## Core Resources

Application namespace:

    kubectl get all -n lfcs-dashboard

Monitoring namespace:

    kubectl get all -n monitoring

## Health Checks

Port-forward the app Service:

    kubectl port-forward -n lfcs-dashboard service/lfcs-dashboard 3021:3000

Verify:

    curl -fsS http://127.0.0.1:3021/healthz
    curl -fsS http://127.0.0.1:3021/readyz
    curl -fsS http://127.0.0.1:3021/metrics | head
    curl -fsSI http://127.0.0.1:3021/

Expected:

- `/healthz` returns healthy.
- `/readyz` returns ready and database ok.
- `/metrics` returns Prometheus metrics.
- `/` returns HTTP 200.

## Prometheus Checks

Port-forward Prometheus:

    kubectl port-forward -n monitoring service/prometheus 9095:9090

Verify:

    curl -fsS http://127.0.0.1:9095/-/ready

    curl -G -fsS http://127.0.0.1:9095/api/v1/query \
      --data-urlencode 'query=up{job="lfcs-dashboard-kubernetes"}'

    curl -G -fsS http://127.0.0.1:9095/api/v1/query \
      --data-urlencode 'query=lfcs_dashboard_http_requests_total'

Expected:

- Prometheus readiness returns ready.
- `up{job="lfcs-dashboard-kubernetes"}` returns `1`.
- LFCS Dashboard metrics are queryable.

## Restart Investigation

Check pod restart counts:

    kubectl get pods -n lfcs-dashboard
    kubectl get pods -n monitoring

Describe app pod:

    kubectl describe pod -n lfcs-dashboard -l app.kubernetes.io/component=app

Describe PostgreSQL pod:

    kubectl describe pod -n lfcs-dashboard -l app.kubernetes.io/component=postgres

Check events:

    kubectl get events -n lfcs-dashboard --sort-by=.lastTimestamp | tail -n 50
    kubectl get events -n monitoring --sort-by=.lastTimestamp | tail -n 30

Investigate especially:

- `OOMKilled`
- `Liveness probe failed`
- `Readiness probe failed`
- `BackOff`
- `Error`
- `Killing`
- `NodeNotReady`

## Rollout / Rollback

See:

    docs/runbooks/kubernetes-rollout-rollback.md

## Monitoring

See:

    docs/runbooks/kubernetes-monitoring.md

## Known Limitations

This local Kubernetes setup does not include:

- image registry deployment
- Ingress
- TLS
- cloud load balancer
- HorizontalPodAutoscaler
- production secrets management
- network policies
- durable Prometheus storage
- Prometheus Operator / ServiceMonitor
- Kubernetes Alertmanager routing
- Kubernetes Grafana dashboard integration
- managed Kubernetes such as EKS

## Production Direction

A production-grade path would normally add:

- image registry such as ECR or GHCR
- CI/CD image publishing
- managed PostgreSQL such as RDS
- Ingress or cloud load balancer
- TLS
- external DNS
- secrets manager
- persistent monitoring storage
- alert routing
- log aggregation
- distributed tracing
