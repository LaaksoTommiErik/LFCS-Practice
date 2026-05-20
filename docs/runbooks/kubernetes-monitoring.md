# Kubernetes Monitoring Runbook

## Purpose

This runbook documents how the LFCS Dashboard is monitored inside the local kind Kubernetes environment.

## Scope

This applies to the local kind Kubernetes deployment.

It is not a production monitoring architecture. A production setup would normally use a more complete monitoring stack, persistent Prometheus storage, Alertmanager integration, dashboards, service discovery, and possibly Prometheus Operator or managed monitoring.

## Architecture

Prometheus runs inside Kubernetes in the `monitoring` namespace.

It scrapes the LFCS Dashboard app through Kubernetes DNS:

    lfcs-dashboard.lfcs-dashboard.svc.cluster.local:3000/metrics

The LFCS Dashboard app runs in the `lfcs-dashboard` namespace.

## Files

- `k8s/monitoring/namespace.yaml`
- `k8s/monitoring/prometheus-configmap.yaml`
- `k8s/monitoring/prometheus-deployment.yaml`
- `k8s/monitoring/prometheus-service.yaml`
- `k8s/base/app-service.yaml`

## Deploy Monitoring

    kubectl apply -f k8s/monitoring/namespace.yaml
    kubectl apply -f k8s/monitoring/prometheus-configmap.yaml
    kubectl apply -f k8s/monitoring/prometheus-deployment.yaml
    kubectl apply -f k8s/monitoring/prometheus-service.yaml

## Verify Prometheus

    kubectl rollout status deployment/prometheus -n monitoring
    kubectl get all -n monitoring

## Verify App Metrics From Inside Kubernetes

    kubectl run metrics-client \
      -n lfcs-dashboard \
      --rm -i \
      --restart=Never \
      --image=curlimages/curl:8.11.1 \
      -- curl -fsS http://lfcs-dashboard:3000/metrics | head

## Port-Forward Prometheus

    kubectl port-forward -n monitoring service/prometheus 9095:9090

Then verify:

    curl -fsS http://127.0.0.1:9095/-/ready

Query target health:

    curl -G -fsS http://127.0.0.1:9095/api/v1/query \
      --data-urlencode 'query=up{job="lfcs-dashboard-kubernetes"}'

Query app metrics:

    curl -G -fsS http://127.0.0.1:9095/api/v1/query \
      --data-urlencode 'query=lfcs_dashboard_http_requests_total'

## Success Criteria

- Prometheus Deployment is available.
- Prometheus Service exists.
- Prometheus readiness endpoint returns ready.
- Prometheus can scrape the LFCS Dashboard Kubernetes Service.
- `up{job="lfcs-dashboard-kubernetes"}` returns `1`.
- LFCS Dashboard metrics are queryable through Prometheus.

## Common Failure Modes

### Prometheus target is down

Check service DNS and app health:

    kubectl get svc -n lfcs-dashboard
    kubectl get endpoints -n lfcs-dashboard
    kubectl logs -n monitoring deployment/prometheus --tail=100

### Prometheus pod is not ready

Inspect:

    kubectl describe pod -n monitoring -l app.kubernetes.io/name=prometheus
    kubectl logs -n monitoring deployment/prometheus --tail=100

### Port-forward fails

Local port is probably already in use. Use another local port:

    kubectl port-forward -n monitoring service/prometheus 9096:9090

## Limitations

- This uses static scrape configuration, not Kubernetes service discovery.
- Prometheus data uses `emptyDir`, so metrics history is lost when the pod is recreated.
- Alertmanager is not wired into this Kubernetes Prometheus instance.
- Grafana is not yet connected to this Kubernetes Prometheus instance.
- This proves local Kubernetes monitoring mechanics, not production observability architecture.
