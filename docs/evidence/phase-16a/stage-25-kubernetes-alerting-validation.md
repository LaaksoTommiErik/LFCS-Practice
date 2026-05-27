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

## Port-forward note

Local port 9090 was already used by another Prometheus instance during validation, so Stage 25 Kubernetes evidence uses:

- Kubernetes Prometheus: http://127.0.0.1:19090
- Kubernetes Alertmanager: http://127.0.0.1:19093


## Git branch

main

## Monitoring resources

NAME                                 READY   STATUS    RESTARTS      AGE
alertmanager-77cd9b4f6-rnccg         1/1     Running   0             45m
blackbox-exporter-579d78f7bd-z7sv2   1/1     Running   0             45m
grafana-6584c7cb9c-85dc9             1/1     Running   3 (57m ago)   46h
prometheus-576fb44d78-9p6bm          1/1     Running   0             27m

NAME                TYPE        CLUSTER-IP      EXTERNAL-IP   PORT(S)    AGE
alertmanager        ClusterIP   10.96.14.188    <none>        9093/TCP   45m
blackbox-exporter   ClusterIP   10.96.12.143    <none>        9115/TCP   45m
grafana             ClusterIP   10.96.189.147   <none>        3000/TCP   47h
prometheus          ClusterIP   10.96.42.131    <none>        9090/TCP   6d14h

## Application resources after recovery

NAME                                READY   STATUS      RESTARTS       AGE
lfcs-dashboard-94cc48cd5-zz79k      1/1     Running     0              82s
metrics-client-stage20-1779303010   0/1     Completed   0              6d14h
postgres-fdd894567-t7vsr            1/1     Running     10 (57m ago)   7d22h

NAME             TYPE        CLUSTER-IP     EXTERNAL-IP   PORT(S)    AGE
lfcs-dashboard   ClusterIP   10.96.146.29   <none>        3000/TCP   6d17h

NAME             ENDPOINTS          AGE
lfcs-dashboard   10.244.0.17:3000   6d17h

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

## Healthy target state before controlled failure

{"status":"success","data":{"activeTargets":[{"discoveredLabels":{"__address__":"alertmanager.monitoring.svc.cluster.local:9093","__metrics_path__":"/metrics","__scheme__":"http","__scrape_interval__":"15s","__scrape_timeout__":"10s","deployment":"kubernetes","environment":"local-kind","job":"alertmanager-kubernetes-local","service":"alertmanager"},"labels":{"deployment":"kubernetes","environment":"local-kind","instance":"alertmanager.monitoring.svc.cluster.local:9093","job":"alertmanager-kubernetes-local","service":"alertmanager"},"scrapePool":"alertmanager-kubernetes-local","scrapeUrl":"http://alertmanager.monitoring.svc.cluster.local:9093/metrics","globalUrl":"http://alertmanager.monitoring.svc.cluster.local:9093/metrics","lastError":"","lastScrape":"2026-05-27T09:18:43.043985091Z","lastScrapeDuration":0.002663744,"health":"up","scrapeInterval":"15s","scrapeTimeout":"10s"},{"discoveredLabels":{"__address__":"blackbox-exporter.monitoring.svc.cluster.local:9115","__metrics_path__":"/metrics","__scheme__":"http","__scrape_interval__":"15s","__scrape_timeout__":"10s","deployment":"kubernetes","environment":"local-kind","job":"blackbox-exporter-kubernetes-local","service":"blackbox-exporter"},"labels":{"deployment":"kubernetes","environment":"local-kind","instance":"blackbox-exporter.monitoring.svc.cluster.local:9115","job":"blackbox-exporter-kubernetes-local","service":"blackbox-exporter"},"scrapePool":"blackbox-exporter-kubernetes-local","scrapeUrl":"http://blackbox-exporter.monitoring.svc.cluster.local:9115/metrics","globalUrl":"http://blackbox-exporter.monitoring.svc.cluster.local:9115/metrics","lastError":"","lastScrape":"2026-05-27T09:18:51.411275671Z","lastScrapeDuration":0.001239602,"health":"up","scrapeInterval":"15s","scrapeTimeout":"10s"},{"discoveredLabels":{"__address__":"lfcs-dashboard.lfcs-dashboard.svc.cluster.local:3000","__metrics_path__":"/metrics","__scheme__":"http","__scrape_interval__":"15s","__scrape_timeout__":"10s","deployment":"kubernetes","environment":"local-kind","job":"lfcs-dashboard-kubernetes","service":"lfcs-dashboard"},"labels":{"deployment":"kubernetes","environment":"local-kind","instance":"lfcs-dashboard.lfcs-dashboard.svc.cluster.local:3000","job":"lfcs-dashboard-kubernetes","service":"lfcs-dashboard"},"scrapePool":"lfcs-dashboard-kubernetes","scrapeUrl":"http://lfcs-dashboard.lfcs-dashboard.svc.cluster.local:3000/metrics","globalUrl":"http://lfcs-dashboard.lfcs-dashboard.svc.cluster.local:3000/metrics","lastError":"","lastScrape":"2026-05-27T09:18:52.275098386Z","lastScrapeDuration":0.006747605,"health":"up","scrapeInterval":"15s","scrapeTimeout":"10s"},{"discoveredLabels":{"__address__":"http://lfcs-dashboard.lfcs-dashboard.svc.cluster.local:3000/readyz","__metrics_path__":"/probe","__param_module":"http_2xx","__scheme__":"http","__scrape_interval__":"15s","__scrape_timeout__":"10s","deployment":"kubernetes","environment":"local-kind","job":"lfcs-dashboard-readyz","probe":"readyz","service":"lfcs-dashboard"},"labels":{"deployment":"kubernetes","environment":"local-kind","instance":"http://lfcs-dashboard.lfcs-dashboard.svc.cluster.local:3000/readyz","job":"lfcs-dashboard-readyz","probe":"readyz","service":"lfcs-dashboard"},"scrapePool":"lfcs-dashboard-readyz","scrapeUrl":"http://blackbox-exporter.monitoring.svc.cluster.local:9115/probe?module=http_2xx\u0026target=http%3A%2F%2Flfcs-dashboard.lfcs-dashboard.svc.cluster.local%3A3000%2Freadyz","globalUrl":"http://blackbox-exporter.monitoring.svc.cluster.local:9115/probe?module=http_2xx\u0026target=http%3A%2F%2Flfcs-dashboard.lfcs-dashboard.svc.cluster.local%3A3000%2Freadyz","lastError":"","lastScrape":"2026-05-27T09:18:47.865051819Z","lastScrapeDuration":0.003197788,"health":"up","scrapeInterval":"15s","scrapeTimeout":"10s"},{"discoveredLabels":{"__address__":"127.0.0.1:9090","__metrics_path__":"/metrics","__scheme__":"http","__scrape_interval__":"15s","__scrape_timeout__":"10s","deployment":"kubernetes","environment":"local-kind","job":"prometheus-kubernetes-local","service":"prometheus"},"labels":{"deployment":"kubernetes","environment":"local-kind","instance":"127.0.0.1:9090","job":"prometheus-kubernetes-local","service":"prometheus"},"scrapePool":"prometheus-kubernetes-local","scrapeUrl":"http://127.0.0.1:9090/metrics","globalUrl":"http://prometheus-576fb44d78-9p6bm:9090/metrics","lastError":"","lastScrape":"2026-05-27T09:18:42.469252161Z","lastScrapeDuration":0.005300624,"health":"up","scrapeInterval":"15s","scrapeTimeout":"10s"}],"droppedTargets":[],"droppedTargetCounts":{"alertmanager-kubernetes-local":0,"blackbox-exporter-kubernetes-local":0,"lfcs-dashboard-kubernetes":0,"lfcs-dashboard-readyz":0,"prometheus-kubernetes-local":0}}}
## App metrics target before failure

{"status":"success","data":{"resultType":"vector","result":[{"metric":{"__name__":"up","deployment":"kubernetes","environment":"local-kind","instance":"lfcs-dashboard.lfcs-dashboard.svc.cluster.local:3000","job":"lfcs-dashboard-kubernetes","service":"lfcs-dashboard"},"value":[1779873536.101,"1"]}]}}
## Synthetic /readyz probe before failure

{"status":"success","data":{"resultType":"vector","result":[{"metric":{"__name__":"probe_success","deployment":"kubernetes","environment":"local-kind","instance":"http://lfcs-dashboard.lfcs-dashboard.svc.cluster.local:3000/readyz","job":"lfcs-dashboard-readyz","probe":"readyz","service":"lfcs-dashboard"},"value":[1779873536.113,"1"]}]}}
## Failure injection

Original replicas:
1

Pods during failure:
NAME                                READY   STATUS        RESTARTS       AGE
lfcs-dashboard-94cc48cd5-j958w      1/1     Terminating   0              4m20s
metrics-client-stage20-1779303010   0/1     Completed     0              6d14h
postgres-fdd894567-t7vsr            1/1     Running       10 (54m ago)   7d22h

## Prometheus firing-alert evidence from controlled failure

{"status":"success","data":{"alerts":[{"labels":{"alertname":"LFCSDashboardKubernetesTargetDown","deployment":"kubernetes","environment":"local-kind","instance":"lfcs-dashboard.lfcs-dashboard.svc.cluster.local:3000","job":"lfcs-dashboard-kubernetes","service":"lfcs-dashboard","severity":"critical"},"annotations":{"description":"Prometheus cannot scrape the LFCS Dashboard /metrics endpoint for more than 1 minute.","runbook_url":"docs/runbooks/kubernetes-alerting.md#lfcsdashboardkubernetestargetdown","summary":"LFCS Dashboard Kubernetes metrics target is down"},"state":"firing","activeAt":"2026-05-27T09:19:08.326475848Z","value":"0e+00"},{"labels":{"alertname":"LFCSDashboardKubernetesReadyzFailure","deployment":"kubernetes","environment":"local-kind","instance":"http://lfcs-dashboard.lfcs-dashboard.svc.cluster.local:3000/readyz","job":"lfcs-dashboard-readyz","probe":"readyz","service":"lfcs-dashboard","severity":"critical"},"annotations":{"description":"The synthetic readiness probe for /readyz has failed for more than 1 minute. This may indicate app, database, service DNS, or readiness logic failure.","runbook_url":"docs/runbooks/kubernetes-alerting.md#lfcsdashboardkubernetesreadyzfailure","summary":"LFCS Dashboard Kubernetes /readyz probe is failing"},"state":"firing","activeAt":"2026-05-27T09:19:08.326475848Z","value":"0e+00"}]}}
## Alertmanager routed-alert evidence from controlled failure

[{"annotations":{"description":"The synthetic readiness probe for /readyz has failed for more than 1 minute. This may indicate app, database, service DNS, or readiness logic failure.","runbook_url":"docs/runbooks/kubernetes-alerting.md#lfcsdashboardkubernetesreadyzfailure","summary":"LFCS Dashboard Kubernetes /readyz probe is failing"},"endsAt":"2026-05-27T09:24:08.326Z","fingerprint":"03b21f52d840b46d","receivers":[{"name":"local-alertmanager-ui"}],"startsAt":"2026-05-27T09:20:08.326Z","status":{"inhibitedBy":[],"mutedBy":[],"silencedBy":[],"state":"active"},"updatedAt":"2026-05-27T09:20:08.328Z","generatorURL":"http://prometheus-576fb44d78-9p6bm:9090/graph?g0.expr=probe_success%7Bjob%3D%22lfcs-dashboard-readyz%22%7D+%3D%3D+0\u0026g0.tab=1","labels":{"alertname":"LFCSDashboardKubernetesReadyzFailure","deployment":"kubernetes","environment":"local-kind","instance":"http://lfcs-dashboard.lfcs-dashboard.svc.cluster.local:3000/readyz","job":"lfcs-dashboard-readyz","probe":"readyz","service":"lfcs-dashboard","severity":"critical"}},{"annotations":{"description":"Prometheus cannot scrape the LFCS Dashboard /metrics endpoint for more than 1 minute.","runbook_url":"docs/runbooks/kubernetes-alerting.md#lfcsdashboardkubernetestargetdown","summary":"LFCS Dashboard Kubernetes metrics target is down"},"endsAt":"2026-05-27T09:24:08.326Z","fingerprint":"358ce27c235e6a43","receivers":[{"name":"local-alertmanager-ui"}],"startsAt":"2026-05-27T09:20:08.326Z","status":{"inhibitedBy":[],"mutedBy":[],"silencedBy":[],"state":"active"},"updatedAt":"2026-05-27T09:20:08.328Z","generatorURL":"http://prometheus-576fb44d78-9p6bm:9090/graph?g0.expr=up%7Bjob%3D%22lfcs-dashboard-kubernetes%22%7D+%3D%3D+0\u0026g0.tab=1","labels":{"alertname":"LFCSDashboardKubernetesTargetDown","deployment":"kubernetes","environment":"local-kind","instance":"lfcs-dashboard.lfcs-dashboard.svc.cluster.local:3000","job":"lfcs-dashboard-kubernetes","service":"lfcs-dashboard","severity":"critical"}}]

## App metrics target after recovery

{"status":"success","data":{"resultType":"vector","result":[{"metric":{"__name__":"up","deployment":"kubernetes","environment":"local-kind","instance":"lfcs-dashboard.lfcs-dashboard.svc.cluster.local:3000","job":"lfcs-dashboard-kubernetes","service":"lfcs-dashboard"},"value":[1779873725.337,"1"]}]}}
## Synthetic /readyz probe after recovery

{"status":"success","data":{"resultType":"vector","result":[{"metric":{"__name__":"probe_success","deployment":"kubernetes","environment":"local-kind","instance":"http://lfcs-dashboard.lfcs-dashboard.svc.cluster.local:3000/readyz","job":"lfcs-dashboard-readyz","probe":"readyz","service":"lfcs-dashboard"},"value":[1779873725.350,"1"]}]}}
## Recovery verification

deployment "lfcs-dashboard" successfully rolled out
