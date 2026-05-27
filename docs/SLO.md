# LFCS Study Dashboard — Service Level Objectives

## Purpose

This document defines basic Service Level Objectives for the LFCS Study Dashboard portfolio service.

The purpose is to connect application metrics to reliability expectations. Metrics are useful when they help the operator decide whether the service is behaving acceptably.

These are intentionally simple portfolio SLOs. They are not contractual production SLOs.

## Scope

These SLOs apply to the LFCS Study Dashboard web application.

The `/metrics` endpoint is excluded from request-based SLOs because it is scraped by Prometheus and does not represent normal user-facing application traffic.

The main user-facing paths are:

- frontend root `/`
- authenticated API paths
- progress API paths
- login/logout/current-user paths

Operational paths such as `/healthz`, `/readyz`, and `/metrics` are treated separately.

## Service Summary

| Field | Value |
|---|---|
| Service | LFCS Study Dashboard |
| Runtime | Express / Node |
| Frontend | Vite / React production build |
| Database | PostgreSQL |
| Local Linux deployment | Ubuntu VM, systemd, Nginx |
| Container deployment | Docker, Docker Compose |
| Cloud baseline | AWS EC2 through Terraform |
| Kubernetes deployment | local kind cluster |
| Kubernetes packaging | Helm |
| Metrics backend | Prometheus |
| Dashboarding | Grafana |
| Alerting | Prometheus alert rules and Alertmanager |
| Logs | structured JSON logs, journald, Loki/Alloy in Kubernetes path |

## SLIs and SLOs

| Area | SLI | SLO |
|---|---|---|
| Availability | Ratio of non-5xx responses to total non-`/metrics` requests | 99.0% successful requests over 7 days |
| Error ratio | Ratio of 5xx responses to total non-`/metrics` requests | Less than 5% over 5 minutes |
| Latency | p95 request duration for non-`/metrics` requests | p95 below 300ms over 5 minutes |
| Readiness | `/readyz` confirms application readiness and PostgreSQL connectivity | Ready during normal DB-backed operation |
| Synthetic availability | Blackbox probe success for selected endpoints | Probe success during normal operation |

## Availability SLI

```promql
1 - (
  sum(rate(lfcs_dashboard_http_requests_total{status_code=~"5..",route!="/metrics"}[5m]))
  /
  sum(rate(lfcs_dashboard_http_requests_total{route!="/metrics"}[5m]))
)
```

Interpretation:

- closer to `1` is better
- excludes `/metrics`
- focuses on application responses rather than Prometheus scrape traffic

## Error Ratio SLI

```promql
sum(rate(lfcs_dashboard_http_requests_total{status_code=~"5..",route!="/metrics"}[5m]))
/
sum(rate(lfcs_dashboard_http_requests_total{route!="/metrics"}[5m]))
```

Suggested alert relationship:

- alert when error ratio is greater than `0.05` for 5 minutes

## Latency SLI

```promql
histogram_quantile(
  0.95,
  sum by (le) (
    rate(lfcs_dashboard_http_request_duration_seconds_bucket{route!="/metrics"}[5m])
  )
)
```

Suggested alert relationship:

- alert when p95 latency is greater than `0.3` seconds for 5 minutes

## Readiness SLI

Application readiness endpoint:

```text
GET /readyz
```

Expected normal result:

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

Prometheus-style readiness signal can be represented through scrape target availability:

```promql
up{job="lfcs-dashboard"} == 1
```

Readiness is not identical to liveness:

- `/healthz` proves the process can respond
- `/readyz` proves the app can serve normal DB-backed traffic

## Synthetic Availability SLI

Synthetic probes should verify selected user-facing and operational endpoints.

Examples:

- `/`
- `/healthz`
- `/readyz`

Blackbox probe success can be expressed through probe metrics, depending on the configured job labels.

Example shape:

```promql
probe_success{job=~".*blackbox.*"} == 1
```

The exact label set depends on the Prometheus Blackbox configuration.

## Alert Relationship

| Alert | Related SLO |
|---|---|
| `LFCSDashboardDown` | Availability / readiness |
| `LFCSDashboardHighErrorRatio` | Error ratio |
| `LFCSDashboardHighLatencyP95` | Latency |
| synthetic probe failure alerts | Synthetic availability |
| database readiness failure alert | Readiness |

## Error Budget

For a simple 99.0% availability target over 7 days:

```text
7 days = 168 hours
1% allowed failure = 1.68 hours
```

This is not a production commitment. It is a learning target used to reason about reliability.

## Current Limitations

These SLOs are intentionally basic.

Known limitations:

- no real production users
- no real production traffic profile
- no production on-call process
- no long-term historical SLO reporting
- no multi-window burn-rate alerting yet
- no formal error-budget policy
- no distributed tracing yet
- no production-grade external synthetic monitoring

## Next SLO Improvements

High-value improvements:

1. Add multi-window burn-rate alerting.
2. Add explicit dashboard panels for SLO compliance.
3. Add a database-readiness incident drill where `/healthz` stays healthy but `/readyz` fails.
4. Add OpenTelemetry traces and link latency investigations to traces.
5. Add external notification routing for alerts.
6. Add a written error-budget policy for portfolio demonstration.

## Notes

These SLOs are suitable for a single-user portfolio service. They can be made stricter and more production-like after DNS/TLS, production-like cloud edge, registry promotion, and external alert notification paths are added.
