# Stage 18 — Kubernetes LFCS Dashboard App Deployment Validation

## Goal

Deploy the LFCS Dashboard application into the local kind Kubernetes cluster and connect it to the PostgreSQL Service.

## Scope

This is local Kubernetes evidence using kind. It proves basic Kubernetes application deployment, service discovery, health checks, readiness checks, metrics exposure, and database connectivity.

It is not a production Kubernetes deployment.

## Files Added

- `k8s/base/app-deployment.yaml`
- `k8s/base/app-service.yaml`

## Image Strategy

The app image was built locally as:

- `lfcs-dashboard:kind`

The image was loaded into the local kind cluster.

Because this VM uses Snap Docker, `kind load docker-image` had path-handling problems. The image was loaded through an archive-based workaround and verified inside the kind node with `crictl images`.

This is acceptable for local kind development. A real cloud deployment would normally use a registry such as ECR, GHCR, or Docker Hub.

## Configuration Strategy

Non-secret configuration comes from:

- `k8s/base/configmap.yaml`

Secret values come from the uncommitted local Secret:

- `k8s/local/secret.yaml`

The app receives `DATABASE_URL` from Kubernetes environment variable expansion using PostgreSQL host, port, database, user, and password values.

## Captured Verification Output


### Date

    $ date -Iseconds
    2026-05-20T18:57:23+03:00

### Branch

    $ git branch --show-current
    phase-16a-kubernetes-app

### Git Status

    $ git status --short
    ?? docs/evidence/phase-16a/stage-18-app-deployment-validation.md
    ?? k8s/base/app-deployment.yaml
    ?? k8s/base/app-service.yaml

### Docker Image

    $ docker images | grep lfcs-dashboard
    lfcs-dashboard-ci:local                                                                aa5ec6e90b85        536MB          132MB        
    lfcs-dashboard:kind                                                                    432b8a8d0d19        439MB          104MB        
    lfcs-dashboard:local                                                                   0e9bf2f543a9        439MB          104MB   U    
    lfcs-dashboard:phase7                                                                  46e4e46acd8d        536MB          132MB        

### Image Loaded Inside Kind

    $ docker exec lfcs-dashboard-control-plane crictl images | grep lfcs-dashboard
    docker.io/library/lfcs-dashboard                kind                                    a1c111d70c901       104MB

### Kubernetes Context

    $ kubectl config current-context
    kind-lfcs-dashboard

### App Rollout

    $ kubectl rollout status deployment/lfcs-dashboard -n lfcs-dashboard
    deployment "lfcs-dashboard" successfully rolled out

### App Pod

    $ kubectl get pods -n lfcs-dashboard -l app.kubernetes.io/component=app
    NAME                              READY   STATUS    RESTARTS   AGE
    lfcs-dashboard-78dd777d7d-k6b26   1/1     Running   0          5m55s

### Services

    $ kubectl get svc -n lfcs-dashboard
    NAME             TYPE        CLUSTER-IP     EXTERNAL-IP   PORT(S)    AGE
    lfcs-dashboard   ClusterIP   10.96.146.29   <none>        3000/TCP   5m55s
    postgres         ClusterIP   10.96.48.247   <none>        5432/TCP   28h

### Namespace Resources

    $ kubectl get all -n lfcs-dashboard
    NAME                                  READY   STATUS    RESTARTS      AGE
    pod/lfcs-dashboard-78dd777d7d-k6b26   1/1     Running   0             5m55s
    pod/postgres-fdd894567-t7vsr          1/1     Running   2 (38m ago)   28h
    
    NAME                     TYPE        CLUSTER-IP     EXTERNAL-IP   PORT(S)    AGE
    service/lfcs-dashboard   ClusterIP   10.96.146.29   <none>        3000/TCP   5m55s
    service/postgres         ClusterIP   10.96.48.247   <none>        5432/TCP   28h
    
    NAME                             READY   UP-TO-DATE   AVAILABLE   AGE
    deployment.apps/lfcs-dashboard   1/1     1            1           5m55s
    deployment.apps/postgres         1/1     1            1           28h
    
    NAME                                        DESIRED   CURRENT   READY   AGE
    replicaset.apps/lfcs-dashboard-78dd777d7d   1         1         1       5m55s
    replicaset.apps/postgres-fdd894567          1         1         1       28h

### Recent App Logs

    $ kubectl logs -n lfcs-dashboard deployment/lfcs-dashboard --tail=30
    {"ts":"2026-05-20T15:55:49.707Z","level":"info","event":"http_request","request_id":"e27c6d72-3cff-4bf0-af08-22984ecf530b","method":"GET","path":"/readyz","status":200,"duration_ms":0.84,"ip":"::ffff:10.244.0.1","user_agent":"kube-probe/1.35"}
    {"ts":"2026-05-20T15:55:52.974Z","level":"info","event":"http_request","request_id":"a2440cf2-6cf6-4d10-9f21-21af677e86c4","method":"GET","path":"/healthz","status":200,"duration_ms":0.57,"ip":"::ffff:10.244.0.1","user_agent":"kube-probe/1.35"}
    {"ts":"2026-05-20T15:55:54.706Z","level":"info","event":"http_request","request_id":"f1b1c254-a57d-497b-b4ac-b63858d78898","method":"GET","path":"/readyz","status":200,"duration_ms":0.92,"ip":"::ffff:10.244.0.1","user_agent":"kube-probe/1.35"}
    {"ts":"2026-05-20T15:55:59.705Z","level":"info","event":"http_request","request_id":"d4410e11-1ced-4a1d-b9e2-c5a670b37ec7","method":"GET","path":"/readyz","status":200,"duration_ms":0.85,"ip":"::ffff:10.244.0.1","user_agent":"kube-probe/1.35"}
    {"ts":"2026-05-20T15:56:02.973Z","level":"info","event":"http_request","request_id":"7cd927fe-109d-4cbe-92dd-0498c023757a","method":"GET","path":"/healthz","status":200,"duration_ms":0.53,"ip":"::ffff:10.244.0.1","user_agent":"kube-probe/1.35"}
    {"ts":"2026-05-20T15:56:04.706Z","level":"info","event":"http_request","request_id":"bad8547a-d363-4ab2-994a-8a198c4a7524","method":"GET","path":"/readyz","status":200,"duration_ms":0.87,"ip":"::ffff:10.244.0.1","user_agent":"kube-probe/1.35"}
    {"ts":"2026-05-20T15:56:09.706Z","level":"info","event":"http_request","request_id":"80531d69-1d4e-4822-a039-a06511b38972","method":"GET","path":"/readyz","status":200,"duration_ms":0.81,"ip":"::ffff:10.244.0.1","user_agent":"kube-probe/1.35"}
    {"ts":"2026-05-20T15:56:12.973Z","level":"info","event":"http_request","request_id":"d0b65d4f-3aca-4d40-b4fa-d0067ffea1df","method":"GET","path":"/healthz","status":200,"duration_ms":0.54,"ip":"::ffff:10.244.0.1","user_agent":"kube-probe/1.35"}
    {"ts":"2026-05-20T15:56:14.706Z","level":"info","event":"http_request","request_id":"d1863f5d-dc5e-42ee-b19c-fade93723550","method":"GET","path":"/readyz","status":200,"duration_ms":0.82,"ip":"::ffff:10.244.0.1","user_agent":"kube-probe/1.35"}
    {"ts":"2026-05-20T15:56:19.707Z","level":"info","event":"http_request","request_id":"176b80f5-7e54-435c-941b-76dbc35310ba","method":"GET","path":"/readyz","status":200,"duration_ms":0.84,"ip":"::ffff:10.244.0.1","user_agent":"kube-probe/1.35"}
    {"ts":"2026-05-20T15:56:22.974Z","level":"info","event":"http_request","request_id":"85a17a4b-64b8-427c-861b-5af2e78e3482","method":"GET","path":"/healthz","status":200,"duration_ms":0.63,"ip":"::ffff:10.244.0.1","user_agent":"kube-probe/1.35"}
    {"ts":"2026-05-20T15:56:24.707Z","level":"info","event":"http_request","request_id":"97f78bec-aaa4-4388-82d4-be3f92a6ead0","method":"GET","path":"/readyz","status":200,"duration_ms":1.14,"ip":"::ffff:10.244.0.1","user_agent":"kube-probe/1.35"}
    {"ts":"2026-05-20T15:56:29.707Z","level":"info","event":"http_request","request_id":"b083dff8-b9c9-4e2f-a9b1-3f0eefa160fb","method":"GET","path":"/readyz","status":200,"duration_ms":0.79,"ip":"::ffff:10.244.0.1","user_agent":"kube-probe/1.35"}
    {"ts":"2026-05-20T15:56:32.972Z","level":"info","event":"http_request","request_id":"a0f53754-02b1-4f75-ac68-aaeec91b983a","method":"GET","path":"/healthz","status":200,"duration_ms":0.49,"ip":"::ffff:10.244.0.1","user_agent":"kube-probe/1.35"}
    {"ts":"2026-05-20T15:56:34.706Z","level":"info","event":"http_request","request_id":"1c89c64f-875b-4140-a69c-7420e8522cfb","method":"GET","path":"/readyz","status":200,"duration_ms":0.82,"ip":"::ffff:10.244.0.1","user_agent":"kube-probe/1.35"}
    {"ts":"2026-05-20T15:56:39.706Z","level":"info","event":"http_request","request_id":"b170fa14-20f5-4368-96cb-76b88428cfd5","method":"GET","path":"/readyz","status":200,"duration_ms":0.89,"ip":"::ffff:10.244.0.1","user_agent":"kube-probe/1.35"}
    {"ts":"2026-05-20T15:56:42.972Z","level":"info","event":"http_request","request_id":"79087cc2-5ee9-4c01-a2fd-51e331f20f67","method":"GET","path":"/healthz","status":200,"duration_ms":0.6,"ip":"::ffff:10.244.0.1","user_agent":"kube-probe/1.35"}
    {"ts":"2026-05-20T15:56:44.706Z","level":"info","event":"http_request","request_id":"3c8e1783-861e-4c28-89b7-cb1b1c2ff693","method":"GET","path":"/readyz","status":200,"duration_ms":0.82,"ip":"::ffff:10.244.0.1","user_agent":"kube-probe/1.35"}
    {"ts":"2026-05-20T15:56:49.706Z","level":"info","event":"http_request","request_id":"4b73e827-8d43-4f1a-834b-44f22ea497d0","method":"GET","path":"/readyz","status":200,"duration_ms":0.98,"ip":"::ffff:10.244.0.1","user_agent":"kube-probe/1.35"}
    {"ts":"2026-05-20T15:56:52.973Z","level":"info","event":"http_request","request_id":"af482739-f55b-46ff-b026-af6706ff0ee2","method":"GET","path":"/healthz","status":200,"duration_ms":0.58,"ip":"::ffff:10.244.0.1","user_agent":"kube-probe/1.35"}
    {"ts":"2026-05-20T15:56:54.705Z","level":"info","event":"http_request","request_id":"7eda0e6d-ad03-4ea3-9dba-ae978d99a218","method":"GET","path":"/readyz","status":200,"duration_ms":0.82,"ip":"::ffff:10.244.0.1","user_agent":"kube-probe/1.35"}
    {"ts":"2026-05-20T15:56:59.707Z","level":"info","event":"http_request","request_id":"a960b0d2-6bce-4fac-b497-eb4e27654309","method":"GET","path":"/readyz","status":200,"duration_ms":0.86,"ip":"::ffff:10.244.0.1","user_agent":"kube-probe/1.35"}
    {"ts":"2026-05-20T15:57:02.974Z","level":"info","event":"http_request","request_id":"9b9c6274-4773-46ba-a9e4-a8b556542855","method":"GET","path":"/healthz","status":200,"duration_ms":0.44,"ip":"::ffff:10.244.0.1","user_agent":"kube-probe/1.35"}
    {"ts":"2026-05-20T15:57:04.706Z","level":"info","event":"http_request","request_id":"b5d7c3df-6baf-4b15-9cc1-c691eb9fc373","method":"GET","path":"/readyz","status":200,"duration_ms":0.75,"ip":"::ffff:10.244.0.1","user_agent":"kube-probe/1.35"}
    {"ts":"2026-05-20T15:57:09.706Z","level":"info","event":"http_request","request_id":"3e86cce9-d040-46ab-85e6-510dca1a2327","method":"GET","path":"/readyz","status":200,"duration_ms":1.01,"ip":"::ffff:10.244.0.1","user_agent":"kube-probe/1.35"}
    {"ts":"2026-05-20T15:57:12.974Z","level":"info","event":"http_request","request_id":"e1b0900c-742c-422a-9da8-5337ce360882","method":"GET","path":"/healthz","status":200,"duration_ms":0.76,"ip":"::ffff:10.244.0.1","user_agent":"kube-probe/1.35"}
    {"ts":"2026-05-20T15:57:14.707Z","level":"info","event":"http_request","request_id":"45ab7e79-0b6f-4791-853a-2545fbfb30fb","method":"GET","path":"/readyz","status":200,"duration_ms":1.02,"ip":"::ffff:10.244.0.1","user_agent":"kube-probe/1.35"}
    {"ts":"2026-05-20T15:57:19.707Z","level":"info","event":"http_request","request_id":"d3e806d0-7b32-4a8f-b59c-deee4d6c30a8","method":"GET","path":"/readyz","status":200,"duration_ms":2.01,"ip":"::ffff:10.244.0.1","user_agent":"kube-probe/1.35"}
    {"ts":"2026-05-20T15:57:22.973Z","level":"info","event":"http_request","request_id":"d13e857a-751b-4b6f-aae2-71380b6477fc","method":"GET","path":"/healthz","status":200,"duration_ms":0.63,"ip":"::ffff:10.244.0.1","user_agent":"kube-probe/1.35"}
    {"ts":"2026-05-20T15:57:24.706Z","level":"info","event":"http_request","request_id":"c6b548d4-ecf0-4e86-96ba-a4a6b6f3a931","method":"GET","path":"/readyz","status":200,"duration_ms":0.77,"ip":"::ffff:10.244.0.1","user_agent":"kube-probe/1.35"}

## Port-Forward Verification

Port-forward command used in separate terminal:

    kubectl port-forward -n lfcs-dashboard service/lfcs-dashboard 3000:3000

### /healthz

    $ curl -fsS http://127.0.0.1:3000/healthz
    {"ok":true,"service":"lfcs-study-dashboard","status":"healthy"}
### /readyz

    $ curl -fsS http://127.0.0.1:3000/readyz
    {"ok":true,"service":"lfcs-study-dashboard","status":"ready","checks":{"database":"ok"}}
### /metrics

    $ curl -fsS http://127.0.0.1:3000/metrics | head
    # HELP lfcs_dashboard_process_cpu_user_seconds_total Total user CPU time spent in seconds.
    # TYPE lfcs_dashboard_process_cpu_user_seconds_total counter
    lfcs_dashboard_process_cpu_user_seconds_total 0.930844
    
    # HELP lfcs_dashboard_process_cpu_system_seconds_total Total system CPU time spent in seconds.
    # TYPE lfcs_dashboard_process_cpu_system_seconds_total counter
    lfcs_dashboard_process_cpu_system_seconds_total 0.32109000000000004
    
    # HELP lfcs_dashboard_process_cpu_seconds_total Total user and system CPU time spent in seconds.
    # TYPE lfcs_dashboard_process_cpu_seconds_total counter

### Frontend HTTP Response

    $ curl -fsSI http://127.0.0.1:3000/
    HTTP/1.1 200 OK
    X-Request-Id: 91287443-27f2-40cf-af84-daf78881eafe
    Content-Security-Policy: default-src 'self';base-uri 'self';font-src 'self' https: data:;form-action 'self';frame-ancestors 'self';img-src 'self' data:;object-src 'none';script-src 'self';script-src-attr 'none';style-src 'self' https: 'unsafe-inline'
    Cross-Origin-Opener-Policy: same-origin
    Cross-Origin-Resource-Policy: same-origin
    Origin-Agent-Cluster: ?1
    Referrer-Policy: no-referrer
    X-Content-Type-Options: nosniff
    X-DNS-Prefetch-Control: off
    X-Download-Options: noopen
    X-Frame-Options: SAMEORIGIN
    X-Permitted-Cross-Domain-Policies: none
    X-XSS-Protection: 0
    Access-Control-Allow-Origin: http://localhost:3000
    Vary: Origin
    Access-Control-Allow-Credentials: true
    Accept-Ranges: bytes
    Cache-Control: public, max-age=0
    Last-Modified: Wed, 20 May 2026 15:37:04 GMT
    ETag: W/"195-19e46088500"
    Content-Type: text/html; charset=UTF-8
    Content-Length: 405
    Date: Wed, 20 May 2026 15:57:27 GMT
    Connection: keep-alive
    Keep-Alive: timeout=5
    

## Result

The LFCS Dashboard application deployed successfully into the local kind Kubernetes cluster.

The app Service is reachable through port-forwarding.

/healthz returns healthy.

/readyz returns ready and confirms PostgreSQL connectivity.

/metrics exposes Prometheus metrics.

The frontend returns HTTP 200.

## Limitations

- This uses a local kind-loaded image, not a registry-pulled image.
- There is no Ingress yet.
- There is no TLS termination yet.
- There is no HorizontalPodAutoscaler yet.
- This is local Kubernetes portfolio evidence, not production Kubernetes operations.
