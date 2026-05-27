# Kubernetes Logs with Loki Runbook

Layer: Kubernetes / centralized logging

## Scope

This runbook covers local Kubernetes pod log collection for the LFCS Study Dashboard.

Components:

- Loki stores and queries logs.
- Grafana Alloy collects pod logs from Kubernetes nodes.
- Grafana provides a Loki datasource for log exploration.
- LFCS Dashboard emits structured JSON request logs to stdout.
- Kubernetes writes container stdout/stderr logs under node log paths.
- Alloy tails those log files and pushes them to Loki.

This is local portfolio logging. It is not production-grade log retention or compliance logging.

## Access

Loki:

    kubectl -n monitoring port-forward svc/loki 19100:3100

Grafana:

    kubectl -n monitoring port-forward svc/grafana 13001:3000

Alloy pod status:

    kubectl -n monitoring get daemonset alloy
    kubectl -n monitoring get pods -l app.kubernetes.io/name=alloy

## Health checks

Loki readiness:

    curl -sS http://127.0.0.1:19100/ready

Loki labels:

    curl -sS http://127.0.0.1:19100/loki/api/v1/labels | jq .

Expected useful labels include:

- namespace
- pod
- container
- app
- component

## Query LFCS Dashboard logs

Recent LFCS Dashboard log lines:

    curl -sS -G \
      --data-urlencode 'query={namespace="lfcs-dashboard", app="lfcs-dashboard"}' \
      --data-urlencode 'limit=20' \
      http://127.0.0.1:19100/loki/api/v1/query_range | jq .

Request logs only:

    curl -sS -G \
      --data-urlencode 'query={namespace="lfcs-dashboard", app="lfcs-dashboard"} |= "http_request"' \
      --data-urlencode 'limit=20' \
      http://127.0.0.1:19100/loki/api/v1/query_range | jq .

## Generate fresh logs

Run health and readiness requests through the Kubernetes Service:

    kubectl -n monitoring run loki-log-test \
      --rm -i --restart=Never \
      --image=curlimages/curl:8.10.1 \
      -- sh -c 'curl -sS http://lfcs-dashboard.lfcs-dashboard.svc.cluster.local:3000/healthz && echo && curl -sS http://lfcs-dashboard.lfcs-dashboard.svc.cluster.local:3000/readyz && echo'

Then query Loki again.

## Troubleshooting

If Loki is not ready:

    kubectl -n monitoring get pods -l app.kubernetes.io/name=loki
    kubectl -n monitoring describe pod -l app.kubernetes.io/name=loki
    kubectl -n monitoring logs deployment/loki --tail=100

If Alloy is not collecting logs:

    kubectl -n monitoring get daemonset alloy
    kubectl -n monitoring get pods -l app.kubernetes.io/name=alloy
    kubectl -n monitoring logs daemonset/alloy --tail=150

If Loki has no labels:

    curl -sS http://127.0.0.1:19100/loki/api/v1/labels | jq .
    kubectl -n monitoring logs daemonset/alloy --tail=150

Likely causes:

- Alloy cannot read host log path.
- Alloy RBAC cannot discover pods.
- Loki is not reachable from Alloy.
- Log labels do not match the query.
- Logs have not been generated since Alloy started.

## Limitations

- Loki storage uses emptyDir and is erased when the pod is recreated.
- Alloy image uses latest in this local stage; pin the version later.
- There is no object storage backend.
- There is no retention policy.
- There is no log-based alerting yet.
- There is no production authentication, TLS, or multi-tenancy.
- This proves local centralized Kubernetes log collection, not production logging operations.
