# Kubernetes Grafana Runbook

## Layer

Kubernetes / observability / dashboarding

## Purpose

This runbook explains how to operate the local Kubernetes Grafana deployment for the LFCS Dashboard.

Grafana is deployed inside the local kind cluster in the `monitoring` namespace. It uses the in-cluster Prometheus Service as a datasource.

## Components

    k8s/monitoring/grafana-datasource-configmap.yaml
    k8s/monitoring/grafana-dashboard-configmap.yaml
    k8s/monitoring/grafana-deployment.yaml
    k8s/monitoring/grafana-service.yaml

## Architecture

    LFCS Dashboard app
        exposes /metrics
            ↓
    Prometheus in monitoring namespace
        scrapes lfcs-dashboard.lfcs-dashboard.svc.cluster.local:3000
            ↓
    Grafana in monitoring namespace
        queries http://prometheus.monitoring.svc.cluster.local:9090

## Deploy or update Grafana

    kubectl apply -f k8s/monitoring/grafana-datasource-configmap.yaml
    kubectl apply -f k8s/monitoring/grafana-dashboard-configmap.yaml
    kubectl apply -f k8s/monitoring/grafana-deployment.yaml
    kubectl apply -f k8s/monitoring/grafana-service.yaml

## Verify rollout

    kubectl rollout status deployment/grafana -n monitoring
    kubectl get pods -n monitoring -l app.kubernetes.io/name=grafana
    kubectl get svc -n monitoring grafana

## Verify health inside cluster

    kubectl run grafana-health-check -n monitoring --rm -i --restart=Never --image=curlimages/curl:8.10.1 -- curl -fsS http://grafana.monitoring.svc.cluster.local:3000/api/health

## Access Grafana locally

    kubectl port-forward -n monitoring service/grafana 3003:3000

Then open:

    http://127.0.0.1:3003

## Verify datasource

    curl -fsS -u admin:admin http://127.0.0.1:3003/api/datasources | grep -E "Kubernetes Prometheus|kubernetes-prometheus|prometheus.monitoring"

## Verify dashboard

    curl -fsS -u admin:admin http://127.0.0.1:3003/api/search | grep -E "LFCS Dashboard|Kubernetes Local|lfcs-kubernetes-local"

## Generate traffic for panels

    kubectl port-forward -n lfcs-dashboard service/lfcs-dashboard 3004:3000

In another terminal:

    for i in $(seq 1 30); do
      curl -fsS http://127.0.0.1:3004/healthz >/dev/null
      curl -fsS http://127.0.0.1:3004/readyz >/dev/null
      curl -fsS http://127.0.0.1:3004/metrics >/dev/null
      curl -fsSI http://127.0.0.1:3004/ >/dev/null
      sleep 1
    done

## Troubleshooting

If Grafana panels show no data or datasource errors, verify that the datasource UID in the dashboard matches the provisioned datasource UID.

Expected datasource UID:

    kubernetes-prometheus

Check:

    grep -R "kubernetes-prometheus" k8s/monitoring/grafana-*.yaml
    grep -R "PBFA97CFB590B2093" k8s/monitoring/grafana-*.yaml || true

The old hardcoded UID should not appear.

## Security limitations

This local kind Grafana setup is not production-grade.

Current limitations:

    - anonymous viewer access is enabled
    - admin/admin is used only for local demo convenience
    - Grafana has no persistent volume
    - no TLS
    - no Ingress
    - no SSO
    - no external secret management
    - no production dashboard governance

Do not expose this Grafana deployment publicly.
