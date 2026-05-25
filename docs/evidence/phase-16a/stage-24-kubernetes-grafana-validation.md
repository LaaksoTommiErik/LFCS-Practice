kubectl rollout status deployment/grafana -n monitoring
kubectl get pods -n monitoring -l app.kubernetes.io/name=grafana
kubectl get svc -n monitoring grafana

kubectl run grafana-health-check \
  -n monitoring \
  --rm -i --restart=Never \
  --image=curlimages/curl:8.10.1 \
  -- curl -fsS http://grafana.monitoring.svc.cluster.local:3000/api/health

curl -fsS -u admin:admin http://127.0.0.1:3003/api/datasources | grep -E "Kubernetes Prometheus|kubernetes-prometheus|prometheus.monitoring"

curl -fsS -u admin:admin http://127.0.0.1:3003/api/search | grep -E "LFCS Dashboard|Kubernetes Local|lfcs-kubernetes-local"
deployment "grafana" successfully rolled out
NAME                       READY   STATUS    RESTARTS   AGE
grafana-6584c7cb9c-85dc9   1/1     Running   0          3m22s
NAME      TYPE        CLUSTER-IP      EXTERNAL-IP   PORT(S)    AGE
grafana   ClusterIP   10.96.189.147   <none>        3000/TCP   46m
{
  "database": "ok",
  "version": "11.5.2",
  "commit": "598e0338d5374d6bc404b02a58094132c5eeceb8"
}pod "grafana-health-check" deleted from monitoring namespace
[{"id":1,"uid":"kubernetes-prometheus","orgId":1,"name":"Kubernetes Prometheus","type":"prometheus","typeName":"Prometheus","typeLogoUrl":"public/app/plugins/datasource/prometheus/img/prometheus_logo.svg","access":"proxy","url":"http://prometheus.monitoring.svc.cluster.local:9090","user":"","database":"","basicAuth":false,"isDefault":true,"jsonData":{},"readOnly":false}]
[{"id":1,"uid":"ffn4fd5vu7htsd","orgId":1,"title":"LFCS Dashboard","uri":"db/lfcs-dashboard","url":"/dashboards/f/ffn4fd5vu7htsd/lfcs-dashboard","slug":"","type":"dash-folder","tags":[],"isStarred":false,"sortMeta":0,"isDeleted":false},{"id":2,"uid":"lfcs-kubernetes-local","orgId":1,"title":"LFCS Dashboard — Kubernetes Local","uri":"db/lfcs-dashboard-e28094-kubernetes-local","url":"/d/lfcs-kubernetes-local/lfcs-dashboard-e28094-kubernetes-local","slug":"","type":"dash-db","tags":["kubernetes","lfcs-dashboard","prometheus"],"isStarred":false,"folderId":1,"folderUid":"ffn4fd5vu7htsd","folderTitle":"LFCS Dashboard","folderUrl":"/dashboards/f/ffn4fd5vu7htsd/LFCS Dashboard","sortMeta":0,"isDeleted":false}]


## Troubleshooting note

Initial dashboard panels showed no data because the dashboard referenced a datasource UID that did not match the provisioned Prometheus datasource.

Fix:

    - Added stable datasource UID: kubernetes-prometheus
    - Updated dashboard panels to use datasource UID: kubernetes-prometheus
    - Re-applied ConfigMaps
    - Restarted Grafana Deployment

Result:

    Grafana loaded the datasource and dashboard correctly after restart.
