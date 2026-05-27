# Kubernetes Alerting Runbook

This runbook covers local Kubernetes alerting for the LFCS Study Dashboard.

## Scope

Environment: local kind cluster  
Namespace: monitoring  
Alert source: Prometheus  
Alert router: Alertmanager  
Synthetic readiness probing: Blackbox Exporter  
Application namespace: lfcs-dashboard

This is local portfolio alerting. It is not production-grade paging.

## Components

- Prometheus evaluates alert rules.
- Alertmanager groups and displays active alerts.
- Blackbox Exporter probes the LFCS Dashboard /readyz endpoint.
- LFCS Dashboard exposes /metrics for application RED metrics.

## Access

Prometheus:

    kubectl -n monitoring port-forward svc/prometheus 19090:9090

Alertmanager:

    kubectl -n monitoring port-forward svc/alertmanager 19093:9093

Port note:

    Use non-default local ports such as 19090 and 19093 if 9090 or 9093 are already used by another local Prometheus or Alertmanager instance.

Blackbox Exporter:

    kubectl -n monitoring port-forward svc/blackbox-exporter 9115:9115

## Alert: LFCSDashboardKubernetesTargetDown

Meaning:

Prometheus cannot scrape the LFCS Dashboard /metrics endpoint.

Likely causes:

- app pod is down
- app Service selector is wrong
- app is not listening on port 3000
- network or DNS issue inside the cluster
- /metrics route is broken

Commands:

    kubectl -n lfcs-dashboard get pods
    kubectl -n lfcs-dashboard get svc lfcs-dashboard
    kubectl -n lfcs-dashboard describe deployment lfcs-dashboard
    kubectl -n lfcs-dashboard logs deployment/lfcs-dashboard --tail=100
    kubectl -n monitoring logs deployment/prometheus --tail=100

Recovery depends on cause. If the app was deliberately scaled down:

    kubectl -n lfcs-dashboard scale deployment/lfcs-dashboard --replicas=1
    kubectl -n lfcs-dashboard rollout status deployment/lfcs-dashboard

Verification:

    curl -sG --data-urlencode 'query=up{job="lfcs-dashboard-kubernetes"}' http://127.0.0.1:19090/api/v1/query

Expected result:

    value is 1

## Alert: LFCSDashboardKubernetesReadyzFailure

Meaning:

The synthetic /readyz probe is failing.

Likely causes:

- app is down
- PostgreSQL is unavailable
- app cannot reach PostgreSQL
- readiness code is returning HTTP 503
- Service DNS or network path is broken

Commands:

    kubectl -n lfcs-dashboard get pods
    kubectl -n lfcs-dashboard logs deployment/lfcs-dashboard --tail=100
    kubectl -n lfcs-dashboard logs deployment/postgres --tail=100
    kubectl -n monitoring logs deployment/blackbox-exporter --tail=100

Verification:

    curl -sG --data-urlencode 'query=probe_success{job="lfcs-dashboard-readyz"}' http://127.0.0.1:19090/api/v1/query

Expected result:

    value is 1

## Alert: LFCSDashboardKubernetesHigh5xxRate

Meaning:

The app is returning elevated 5xx responses.

Likely causes:

- unhandled backend error
- database error
- bad deployment
- resource pressure
- broken route handler

Commands:

    kubectl -n lfcs-dashboard logs deployment/lfcs-dashboard --tail=200
    kubectl -n lfcs-dashboard describe pod -l app.kubernetes.io/name=lfcs-dashboard
    kubectl -n monitoring port-forward svc/prometheus 19090:9090

Prometheus query:

    sum by (service, environment, deployment) (rate(lfcs_dashboard_http_requests_total{job="lfcs-dashboard-kubernetes", route!="/metrics", status_code=~"5.."}[5m]))

## Alert: LFCSDashboardKubernetesHighLatencyP95

Meaning:

The app p95 request latency is above 500ms.

Likely causes:

- slow backend route
- database slowness
- CPU pressure
- excessive load
- broken dependency

Prometheus query:

    histogram_quantile(0.95, sum by (le, route, service, environment, deployment) (rate(lfcs_dashboard_http_request_duration_seconds_bucket{job="lfcs-dashboard-kubernetes", route!="/metrics"}[5m])))

## Controlled failure drill

Inject failure:

    ORIGINAL_REPLICAS=$(kubectl -n lfcs-dashboard get deployment lfcs-dashboard -o jsonpath='{.spec.replicas}')
    kubectl -n lfcs-dashboard scale deployment/lfcs-dashboard --replicas=0

Wait at least 90 seconds.

Verify firing alerts in Prometheus:

    curl -s http://127.0.0.1:19090/api/v1/alerts

Verify routed alerts in Alertmanager:

    curl -s http://127.0.0.1:19093/api/v2/alerts

Recover:

    kubectl -n lfcs-dashboard scale deployment/lfcs-dashboard --replicas="${ORIGINAL_REPLICAS:-1}"
    kubectl -n lfcs-dashboard rollout status deployment/lfcs-dashboard

## Limitations

- Alertmanager is local-only.
- No Slack, PagerDuty, email, or external notification target.
- No production paging policy.
- No burn-rate alerting yet.
- No Prometheus Operator or AlertmanagerConfig resources.
- Prometheus storage is still ephemeral.
- This proves local alert routing and controlled failure detection, not real on-call experience.
