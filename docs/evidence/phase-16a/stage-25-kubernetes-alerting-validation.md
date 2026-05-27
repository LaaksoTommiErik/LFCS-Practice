# Stage 25 — Kubernetes Alerting with Alertmanager Validation

Layer: Kubernetes / alerting / incident detection

## Goal

Add local Kubernetes alerting for the LFCS Study Dashboard using Prometheus alert rules, Alertmanager, and Blackbox readiness probing.

## What changed

- Added Alertmanager ConfigMap, Deployment, and Service.
- Added Blackbox Exporter ConfigMap, Deployment, and Service.
- Added Prometheus alert rules.
- Updated Prometheus config to load rules and send alerts to Alertmanager.
- Updated Prometheus Deployment to mount alert rules.
- Added Kubernetes alerting runbook.

## Important limitation

This is local portfolio alerting. It is not production-grade paging or real on-call experience.


## Git branch

add-kubernetes-alerting

## Git status

 M k8s/monitoring/prometheus-configmap.yaml
 M k8s/monitoring/prometheus-deployment.yaml
?? docs/evidence/phase-16a/stage-25-kubernetes-alerting-validation.md
?? docs/runbooks/kubernetes-alerting.md
?? k8s/monitoring/alertmanager-configmap.yaml
?? k8s/monitoring/alertmanager-deployment.yaml
?? k8s/monitoring/alertmanager-service.yaml
?? k8s/monitoring/blackbox-configmap.yaml
?? k8s/monitoring/blackbox-deployment.yaml
?? k8s/monitoring/blackbox-service.yaml
?? k8s/monitoring/prometheus-rules-configmap.yaml

## Monitoring resources

NAME                                 READY   STATUS    RESTARTS      AGE
alertmanager-77cd9b4f6-rnccg         1/1     Running   0             30m
blackbox-exporter-579d78f7bd-z7sv2   1/1     Running   0             30m
grafana-6584c7cb9c-85dc9             1/1     Running   3 (41m ago)   46h
prometheus-576fb44d78-9p6bm          1/1     Running   0             12m

NAME                TYPE        CLUSTER-IP      EXTERNAL-IP   PORT(S)    AGE
alertmanager        ClusterIP   10.96.14.188    <none>        9093/TCP   30m
blackbox-exporter   ClusterIP   10.96.12.143    <none>        9115/TCP   30m
grafana             ClusterIP   10.96.189.147   <none>        3000/TCP   46h
prometheus          ClusterIP   10.96.42.131    <none>        9090/TCP   6d14h

## Application resources

NAME                                READY   STATUS      RESTARTS       AGE
lfcs-dashboard-94cc48cd5-bbf9h      1/1     Running     0              26m
metrics-client-stage20-1779303010   0/1     Completed   0              6d14h
postgres-fdd894567-t7vsr            1/1     Running     10 (41m ago)   7d21h

NAME             TYPE        CLUSTER-IP     EXTERNAL-IP   PORT(S)    AGE
lfcs-dashboard   ClusterIP   10.96.146.29   <none>        3000/TCP   6d17h

NAME             ENDPOINTS          AGE
lfcs-dashboard   10.244.0.12:3000   6d17h

## Kubernetes Prometheus port-forward

Forwarding from 127.0.0.1:19090 -> 9090
Forwarding from [::1]:19090 -> 9090
Handling connection for 19090
Handling connection for 19090
Handling connection for 19090
Handling connection for 19090
Handling connection for 19090
Handling connection for 19090
Handling connection for 19090
Handling connection for 19090
Handling connection for 19090
Handling connection for 19090

## Kubernetes Alertmanager port-forward

Forwarding from 127.0.0.1:19093 -> 9093
Forwarding from [::1]:19093 -> 9093
Handling connection for 19093
Handling connection for 19093

## Loaded Prometheus rules

LFCSDashboardKubernetesTargetDown
LFCSDashboardKubernetesReadyzFailure
LFCSDashboardKubernetesHigh5xxRate
LFCSDashboardKubernetesHighLatencyP95

## Prometheus target health after recovery

{"status":"success","data":{"activeTargets":[{"discoveredLabels":{"__address__":"alertmanager.monitoring.svc.cluster.local:9093","__metrics_path__":"/metrics","__scheme__":"http","__scrape_interval__":"15s","__scrape_timeout__":"10s","deployment":"kubernetes","environment":"local-kind","job":"alertmanager-kubernetes-local","service":"alertmanager"},"labels":{"deployment":"kubernetes","environment":"local-kind","instance":"alertmanager.monitoring.svc.cluster.local:9093","job":"alertmanager-kubernetes-local","service":"alertmanager"},"scrapePool":"alertmanager-kubernetes-local","scrapeUrl":"http://alertmanager.monitoring.svc.cluster.local:9093/metrics","globalUrl":"http://alertmanager.monitoring.svc.cluster.local:9093/metrics","lastError":"","lastScrape":"2026-05-27T09:06:43.040691323Z","lastScrapeDuration":0.003875902,"health":"up","scrapeInterval":"15s","scrapeTimeout":"10s"},{"discoveredLabels":{"__address__":"blackbox-exporter.monitoring.svc.cluster.local:9115","__metrics_path__":"/metrics","__scheme__":"http","__scrape_interval__":"15s","__scrape_timeout__":"10s","deployment":"kubernetes","environment":"local-kind","job":"blackbox-exporter-kubernetes-local","service":"blackbox-exporter"},"labels":{"deployment":"kubernetes","environment":"local-kind","instance":"blackbox-exporter.monitoring.svc.cluster.local:9115","job":"blackbox-exporter-kubernetes-local","service":"blackbox-exporter"},"scrapePool":"blackbox-exporter-kubernetes-local","scrapeUrl":"http://blackbox-exporter.monitoring.svc.cluster.local:9115/metrics","globalUrl":"http://blackbox-exporter.monitoring.svc.cluster.local:9115/metrics","lastError":"","lastScrape":"2026-05-27T09:06:36.411275671Z","lastScrapeDuration":0.002474498,"health":"up","scrapeInterval":"15s","scrapeTimeout":"10s"},{"discoveredLabels":{"__address__":"lfcs-dashboard.lfcs-dashboard.svc.cluster.local:3000","__metrics_path__":"/metrics","__scheme__":"http","__scrape_interval__":"15s","__scrape_timeout__":"10s","deployment":"kubernetes","environment":"local-kind","job":"lfcs-dashboard-kubernetes","service":"lfcs-dashboard"},"labels":{"deployment":"kubernetes","environment":"local-kind","instance":"lfcs-dashboard.lfcs-dashboard.svc.cluster.local:3000","job":"lfcs-dashboard-kubernetes","service":"lfcs-dashboard"},"scrapePool":"lfcs-dashboard-kubernetes","scrapeUrl":"http://lfcs-dashboard.lfcs-dashboard.svc.cluster.local:3000/metrics","globalUrl":"http://lfcs-dashboard.lfcs-dashboard.svc.cluster.local:3000/metrics","lastError":"","lastScrape":"2026-05-27T09:06:37.275098386Z","lastScrapeDuration":0.012997693,"health":"up","scrapeInterval":"15s","scrapeTimeout":"10s"},{"discoveredLabels":{"__address__":"http://lfcs-dashboard.lfcs-dashboard.svc.cluster.local:3000/readyz","__metrics_path__":"/probe","__param_module":"http_2xx","__scheme__":"http","__scrape_interval__":"15s","__scrape_timeout__":"10s","deployment":"kubernetes","environment":"local-kind","job":"lfcs-dashboard-readyz","probe":"readyz","service":"lfcs-dashboard"},"labels":{"deployment":"kubernetes","environment":"local-kind","instance":"http://lfcs-dashboard.lfcs-dashboard.svc.cluster.local:3000/readyz","job":"lfcs-dashboard-readyz","probe":"readyz","service":"lfcs-dashboard"},"scrapePool":"lfcs-dashboard-readyz","scrapeUrl":"http://blackbox-exporter.monitoring.svc.cluster.local:9115/probe?module=http_2xx\u0026target=http%3A%2F%2Flfcs-dashboard.lfcs-dashboard.svc.cluster.local%3A3000%2Freadyz","globalUrl":"http://blackbox-exporter.monitoring.svc.cluster.local:9115/probe?module=http_2xx\u0026target=http%3A%2F%2Flfcs-dashboard.lfcs-dashboard.svc.cluster.local%3A3000%2Freadyz","lastError":"","lastScrape":"2026-05-27T09:06:47.865051819Z","lastScrapeDuration":0.004812429,"health":"up","scrapeInterval":"15s","scrapeTimeout":"10s"},{"discoveredLabels":{"__address__":"127.0.0.1:9090","__metrics_path__":"/metrics","__scheme__":"http","__scrape_interval__":"15s","__scrape_timeout__":"10s","deployment":"kubernetes","environment":"local-kind","job":"prometheus-kubernetes-local","service":"prometheus"},"labels":{"deployment":"kubernetes","environment":"local-kind","instance":"127.0.0.1:9090","job":"prometheus-kubernetes-local","service":"prometheus"},"scrapePool":"prometheus-kubernetes-local","scrapeUrl":"http://127.0.0.1:9090/metrics","globalUrl":"http://prometheus-576fb44d78-9p6bm:9090/metrics","lastError":"","lastScrape":"2026-05-27T09:06:42.469252161Z","lastScrapeDuration":0.006330154,"health":"up","scrapeInterval":"15s","scrapeTimeout":"10s"}],"droppedTargets":[],"droppedTargetCounts":{"alertmanager-kubernetes-local":0,"blackbox-exporter-kubernetes-local":0,"lfcs-dashboard-kubernetes":0,"lfcs-dashboard-readyz":0,"prometheus-kubernetes-local":0}}}
## App metrics target after recovery

{"status":"success","data":{"resultType":"vector","result":[{"metric":{"__name__":"up","deployment":"kubernetes","environment":"local-kind","instance":"lfcs-dashboard.lfcs-dashboard.svc.cluster.local:3000","job":"lfcs-dashboard-kubernetes","service":"lfcs-dashboard"},"value":[1779872785.770,"1"]}]}}
## Synthetic /readyz probe after recovery

{"status":"success","data":{"resultType":"vector","result":[{"metric":{"__name__":"probe_success","deployment":"kubernetes","environment":"local-kind","instance":"http://lfcs-dashboard.lfcs-dashboard.svc.cluster.local:3000/readyz","job":"lfcs-dashboard-readyz","probe":"readyz","service":"lfcs-dashboard"},"value":[1779872785.781,"1"]}]}}
## Prometheus firing-alert evidence from controlled failure

{"status":"success","data":{"alerts":[]}}
## Alertmanager routed-alert evidence from controlled failure

[]

## Recovery verification

deployment "lfcs-dashboard" successfully rolled out
