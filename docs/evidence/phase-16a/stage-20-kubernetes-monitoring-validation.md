# Stage 20 — Kubernetes Monitoring Validation

## Goal

Deploy Prometheus inside the local kind Kubernetes cluster and verify that it scrapes the Kubernetes-deployed LFCS Dashboard app.

## Scope

This is local kind Kubernetes monitoring evidence.

It proves that the Kubernetes-deployed app exposes metrics and that an in-cluster Prometheus can scrape those metrics through Kubernetes DNS.

It is not a production monitoring architecture.

## Files Added Or Edited

- `k8s/base/app-service.yaml`
- `k8s/monitoring/namespace.yaml`
- `k8s/monitoring/prometheus-configmap.yaml`
- `k8s/monitoring/prometheus-deployment.yaml`
- `k8s/monitoring/prometheus-service.yaml`
- `docs/runbooks/kubernetes-monitoring.md`
- `docs/evidence/phase-16a/stage-20-kubernetes-monitoring-validation.md`

## Monitoring Path

Prometheus scrapes:

    lfcs-dashboard.lfcs-dashboard.svc.cluster.local:3000/metrics

## Captured Verification Output


### Date

    $ date -Iseconds
    2026-05-20T21:50:11+03:00

### Branch

    $ git branch --show-current
    phase-16a-kubernetes-monitoring

### Git Status

    $ git status --short
     M k8s/base/app-service.yaml
    ?? docs/evidence/phase-16a/stage-20-kubernetes-monitoring-validation.md
    ?? docs/runbooks/kubernetes-monitoring.md
    ?? k8s/monitoring/

### Kubernetes Context

    $ kubectl config current-context
    kind-lfcs-dashboard

### LFCS Dashboard Namespace

    $ kubectl get all -n lfcs-dashboard
    NAME                                  READY   STATUS    RESTARTS        AGE
    pod/lfcs-dashboard-78dd777d7d-vp8v8   1/1     Running   6 (6m15s ago)   21m
    pod/postgres-fdd894567-t7vsr          1/1     Running   4 (6m46s ago)   31h
    
    NAME                     TYPE        CLUSTER-IP     EXTERNAL-IP   PORT(S)    AGE
    service/lfcs-dashboard   ClusterIP   10.96.146.29   <none>        3000/TCP   178m
    service/postgres         ClusterIP   10.96.48.247   <none>        5432/TCP   31h
    
    NAME                             READY   UP-TO-DATE   AVAILABLE   AGE
    deployment.apps/lfcs-dashboard   1/1     1            1           178m
    deployment.apps/postgres         1/1     1            1           31h
    
    NAME                                        DESIRED   CURRENT   READY   AGE
    replicaset.apps/lfcs-dashboard-6bbbd749b7   0         0         0       21m
    replicaset.apps/lfcs-dashboard-78dd777d7d   1         1         1       178m
    replicaset.apps/postgres-fdd894567          1         1         1       31h

### Monitoring Namespace

    $ kubectl get all -n monitoring
    NAME                              READY   STATUS    RESTARTS   AGE
    pod/prometheus-7c97f5bf9d-kxf4v   1/1     Running   0          4m44s
    
    NAME                 TYPE        CLUSTER-IP     EXTERNAL-IP   PORT(S)    AGE
    service/prometheus   ClusterIP   10.96.42.131   <none>        9090/TCP   4m44s
    
    NAME                         READY   UP-TO-DATE   AVAILABLE   AGE
    deployment.apps/prometheus   1/1     1            1           4m44s
    
    NAME                                    DESIRED   CURRENT   READY   AGE
    replicaset.apps/prometheus-7c97f5bf9d   1         1         1       4m44s

### Prometheus Rollout

    $ kubectl rollout status deployment/prometheus -n monitoring
    deployment "prometheus" successfully rolled out

### App Service Annotations

    $ kubectl get svc lfcs-dashboard -n lfcs-dashboard -o yaml | grep -A6 annotations
      annotations:
        kubectl.kubernetes.io/last-applied-configuration: |
          {"apiVersion":"v1","kind":"Service","metadata":{"annotations":{"prometheus.io/path":"/metrics","prometheus.io/port":"3000","prometheus.io/scrape":"true"},"labels":{"app.kubernetes.io/component":"app","app.kubernetes.io/name":"lfcs-dashboard"},"name":"lfcs-dashboard","namespace":"lfcs-dashboard"},"spec":{"ports":[{"name":"http","port":3000,"targetPort":"http"}],"selector":{"app.kubernetes.io/component":"app","app.kubernetes.io/name":"lfcs-dashboard"},"type":"ClusterIP"}}
        prometheus.io/path: /metrics
        prometheus.io/port: "3000"
        prometheus.io/scrape: "true"
      creationTimestamp: "2026-05-20T15:51:32Z"
      labels:
        app.kubernetes.io/component: app

### Prometheus Config

    $ kubectl get configmap prometheus-config -n monitoring -o yaml
    apiVersion: v1
    data:
      prometheus.yml: |
        global:
          scrape_interval: 15s
          evaluation_interval: 15s
    
        scrape_configs:
          - job_name: prometheus-kubernetes-local
            static_configs:
              - targets:
                  - 127.0.0.1:9090
    
          - job_name: lfcs-dashboard-kubernetes
            metrics_path: /metrics
            static_configs:
              - targets:
                  - lfcs-dashboard.lfcs-dashboard.svc.cluster.local:3000
                labels:
                  service: lfcs-dashboard
                  environment: local-kind
                  deployment: kubernetes
    kind: ConfigMap
    metadata:
      annotations:
        kubectl.kubernetes.io/last-applied-configuration: |
          {"apiVersion":"v1","data":{"prometheus.yml":"global:\n  scrape_interval: 15s\n  evaluation_interval: 15s\n\nscrape_configs:\n  - job_name: prometheus-kubernetes-local\n    static_configs:\n      - targets:\n          - 127.0.0.1:9090\n\n  - job_name: lfcs-dashboard-kubernetes\n    metrics_path: /metrics\n    static_configs:\n      - targets:\n          - lfcs-dashboard.lfcs-dashboard.svc.cluster.local:3000\n        labels:\n          service: lfcs-dashboard\n          environment: local-kind\n          deployment: kubernetes\n"},"kind":"ConfigMap","metadata":{"annotations":{},"labels":{"app.kubernetes.io/component":"monitoring","app.kubernetes.io/name":"prometheus"},"name":"prometheus-config","namespace":"monitoring"}}
      creationTimestamp: "2026-05-20T18:45:27Z"
      labels:
        app.kubernetes.io/component: monitoring
        app.kubernetes.io/name: prometheus
      name: prometheus-config
      namespace: monitoring
      resourceVersion: "86830"
      uid: 141bc5ca-2848-49bd-9cf1-20967060ff6b

### Direct In-Cluster App Metrics Check

    $ kubectl run metrics-client-stage20-1779303010 -n lfcs-dashboard --rm -i --restart=Never --image=curlimages/curl:8.11.1 -- curl -fsS http://lfcs-dashboard:3000/metrics | head
    # HELP lfcs_dashboard_process_cpu_user_seconds_total Total user CPU time spent in seconds.
    # TYPE lfcs_dashboard_process_cpu_user_seconds_total counter
    lfcs_dashboard_process_cpu_user_seconds_total 0.8741579999999999
    
    # HELP lfcs_dashboard_process_cpu_system_seconds_total Total system CPU time spent in seconds.
    # TYPE lfcs_dashboard_process_cpu_system_seconds_total counter
    lfcs_dashboard_process_cpu_system_seconds_total 0.488414
    
    # HELP lfcs_dashboard_process_cpu_seconds_total Total user and system CPU time spent in seconds.
    # TYPE lfcs_dashboard_process_cpu_seconds_total counter

## Prometheus API Verification

Port-forward command used in separate terminal:

    kubectl port-forward -n monitoring service/prometheus 9095:9090

### Prometheus Readiness

    $ curl -fsS http://127.0.0.1:9095/-/ready
    Prometheus Server is Ready.

### Prometheus Target Query

    $ curl -G -fsS http://127.0.0.1:9095/api/v1/query --data-urlencode 'query=up{job="lfcs-dashboard-kubernetes"}'
    {"status":"success","data":{"resultType":"vector","result":[{"metric":{"__name__":"up","deployment":"kubernetes","environment":"local-kind","instance":"lfcs-dashboard.lfcs-dashboard.svc.cluster.local:3000","job":"lfcs-dashboard-kubernetes","service":"lfcs-dashboard"},"value":[1779303013.959,"1"]}]}}
### LFCS Dashboard Metrics Query Through Prometheus

    $ curl -G -fsS http://127.0.0.1:9095/api/v1/query --data-urlencode 'query=lfcs_dashboard_http_requests_total'
    {"status":"success","data":{"resultType":"vector","result":[{"metric":{"__name__":"lfcs_dashboard_http_requests_total","deployment":"kubernetes","environment":"local-kind","instance":"lfcs-dashboard.lfcs-dashboard.svc.cluster.local:3000","job":"lfcs-dashboard-kubernetes","method":"GET","route":"/readyz","service":"lfcs-dashboard","status_code":"200"},"value":[1779303013.985,"67"]},{"metric":{"__name__":"lfcs_dashboard_http_requests_total","deployment":"kubernetes","environment":"local-kind","instance":"lfcs-dashboard.lfcs-dashboard.svc.cluster.local:3000","job":"lfcs-dashboard-kubernetes","method":"GET","route":"/healthz","service":"lfcs-dashboard","status_code":"200"},"value":[1779303013.985,"32"]},{"metric":{"__name__":"lfcs_dashboard_http_requests_total","deployment":"kubernetes","environment":"local-kind","instance":"lfcs-dashboard.lfcs-dashboard.svc.cluster.local:3000","job":"lfcs-dashboard-kubernetes","method":"GET","route":"/metrics","service":"lfcs-dashboard","status_code":"200"},"value":[1779303013.985,"18"]}]}}
### Prometheus Logs

    $ kubectl logs -n monitoring deployment/prometheus --tail=50
    ts=2026-05-20T18:45:41.867Z caller=main.go:627 level=info msg="No time or size retention was set so using the default time retention" duration=15d
    ts=2026-05-20T18:45:41.867Z caller=main.go:671 level=info msg="Starting Prometheus Server" mode=server version="(version=2.55.1, branch=HEAD, revision=6d7569113f1ca814f1e149f74176656540043b8d)"
    ts=2026-05-20T18:45:41.867Z caller=main.go:676 level=info build_context="(go=go1.23.2, platform=linux/amd64, user=root@194e0f5dd5e8, date=20241106-10:08:33, tags=netgo,builtinassets,stringlabels)"
    ts=2026-05-20T18:45:41.867Z caller=main.go:677 level=info host_details="(Linux 6.17.0-23-generic #23~24.04.1-Ubuntu SMP PREEMPT_DYNAMIC Tue Apr 14 16:11:48 UTC 2 x86_64 prometheus-7c97f5bf9d-kxf4v (none))"
    ts=2026-05-20T18:45:41.867Z caller=main.go:678 level=info fd_limits="(soft=1048576, hard=1048576)"
    ts=2026-05-20T18:45:41.867Z caller=main.go:679 level=info vm_limits="(soft=unlimited, hard=unlimited)"
    ts=2026-05-20T18:45:41.869Z caller=web.go:585 level=info component=web msg="Start listening for connections" address=0.0.0.0:9090
    ts=2026-05-20T18:45:41.870Z caller=main.go:1197 level=info msg="Starting TSDB ..."
    ts=2026-05-20T18:45:41.871Z caller=tls_config.go:348 level=info component=web msg="Listening on" address=[::]:9090
    ts=2026-05-20T18:45:41.871Z caller=tls_config.go:351 level=info component=web msg="TLS is disabled." http2=false address=[::]:9090
    ts=2026-05-20T18:45:41.908Z caller=head.go:627 level=info component=tsdb msg="Replaying on-disk memory mappable chunks if any"
    ts=2026-05-20T18:45:41.908Z caller=head.go:714 level=info component=tsdb msg="On-disk memory mappable chunks replay completed" duration=904ns
    ts=2026-05-20T18:45:41.908Z caller=head.go:722 level=info component=tsdb msg="Replaying WAL, this may take a while"
    ts=2026-05-20T18:45:41.908Z caller=head.go:794 level=info component=tsdb msg="WAL segment loaded" segment=0 maxSegment=0
    ts=2026-05-20T18:45:41.908Z caller=head.go:831 level=info component=tsdb msg="WAL replay completed" checkpoint_replay_duration=17.71µs wal_replay_duration=231.615µs wbl_replay_duration=102ns chunk_snapshot_load_duration=0s mmap_chunk_replay_duration=904ns total_replay_duration=267.784µs
    ts=2026-05-20T18:45:41.911Z caller=main.go:1218 level=info fs_type=EXT4_SUPER_MAGIC
    ts=2026-05-20T18:45:41.911Z caller=main.go:1221 level=info msg="TSDB started"
    ts=2026-05-20T18:45:41.911Z caller=main.go:1404 level=info msg="Loading configuration file" filename=/etc/prometheus/prometheus.yml
    ts=2026-05-20T18:45:41.913Z caller=main.go:1441 level=info msg="updated GOGC" old=100 new=75
    ts=2026-05-20T18:45:41.913Z caller=main.go:1452 level=info msg="Completed loading of configuration file" filename=/etc/prometheus/prometheus.yml totalDuration=2.120697ms db_storage=650ns remote_storage=956ns web_handler=331ns query_engine=601ns scrape=1.667227ms scrape_sd=28.536µs notify=691ns notify_sd=500ns rules=1.025µs tracing=3.128µs
    ts=2026-05-20T18:45:41.913Z caller=main.go:1182 level=info msg="Server is ready to receive web requests."
    ts=2026-05-20T18:45:41.913Z caller=manager.go:164 level=info component="rule manager" msg="Starting rule manager..."

## Result

Prometheus deployed successfully inside the local kind Kubernetes cluster.

Prometheus can scrape the Kubernetes-deployed LFCS Dashboard app through Kubernetes DNS.

The Prometheus query up{job="lfcs-dashboard-kubernetes"} returns success and target health.

LFCS Dashboard metrics are queryable through Prometheus.

## Limitations

- This uses static Prometheus scrape configuration.
- This does not use Prometheus Operator or ServiceMonitor.
- Prometheus storage is emptyDir and not durable.
- Alertmanager is not wired to this Kubernetes Prometheus instance.
- Grafana is not connected to this Kubernetes Prometheus instance yet.
- This proves local Kubernetes monitoring mechanics, not production observability architecture.
