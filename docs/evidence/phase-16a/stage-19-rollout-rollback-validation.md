# Stage 19 — Kubernetes Rollout and Rollback Validation

## Goal

Prove that the LFCS Dashboard Kubernetes Deployment can be rolled out, observed, rolled back, and verified after rollback.

## Scope

This is local kind Kubernetes evidence.

The rollout uses a harmless temporary environment variable called `ROLLOUT_MARKER` to change the Deployment pod template and create a new ReplicaSet.

No application code or committed Kubernetes manifest is changed by the rollout itself.

## Files Added

- `docs/runbooks/kubernetes-rollout-rollback.md`
- `docs/evidence/phase-16a/stage-19-rollout-rollback-validation.md`

## Success Criteria

- Current Deployment state is captured.
- Previous Deployment revision is captured.
- Temporary rollout is triggered.
- Rollout completes successfully.
- New ReplicaSet / pod state is visible.
- Service works after rollout.
- Rollback completes successfully.
- Temporary rollout marker is absent after rollback.
- Service works after rollback.

## Captured Verification Output


### Date

    $ date -Iseconds
    2026-05-20T21:28:30+03:00

### Branch

    $ git branch --show-current
    phase-16a-kubernetes-rollout-rollback

### Git Status

    $ git status --short
    ?? docs/evidence/phase-16a/stage-19-rollout-rollback-validation.md
    ?? docs/runbooks/kubernetes-rollout-rollback.md

### Kubernetes Context

    $ kubectl config current-context
    kind-lfcs-dashboard

### Initial Namespace Resources

    $ kubectl get all -n lfcs-dashboard
    NAME                                  READY   STATUS    RESTARTS       AGE
    pod/lfcs-dashboard-78dd777d7d-k6b26   1/1     Running   0              156m
    pod/postgres-fdd894567-t7vsr          1/1     Running   2 (3h9m ago)   31h
    
    NAME                     TYPE        CLUSTER-IP     EXTERNAL-IP   PORT(S)    AGE
    service/lfcs-dashboard   ClusterIP   10.96.146.29   <none>        3000/TCP   156m
    service/postgres         ClusterIP   10.96.48.247   <none>        5432/TCP   31h
    
    NAME                             READY   UP-TO-DATE   AVAILABLE   AGE
    deployment.apps/lfcs-dashboard   1/1     1            1           156m
    deployment.apps/postgres         1/1     1            1           31h
    
    NAME                                        DESIRED   CURRENT   READY   AGE
    replicaset.apps/lfcs-dashboard-78dd777d7d   1         1         1       156m
    replicaset.apps/postgres-fdd894567          1         1         1       31h

### Initial App Rollout Status

    $ kubectl rollout status deployment/lfcs-dashboard -n lfcs-dashboard
    deployment "lfcs-dashboard" successfully rolled out

### Initial Rollout History

    $ kubectl rollout history deployment/lfcs-dashboard -n lfcs-dashboard
    deployment.apps/lfcs-dashboard 
    REVISION  CHANGE-CAUSE
    1         <none>
    

### Captured Previous Revision

    $ kubectl get deployment lfcs-dashboard -n lfcs-dashboard -o jsonpath='{.metadata.annotations.deployment\.kubernetes\.io/revision}'
    1

### Trigger Rollout

    $ kubectl set env deployment/lfcs-dashboard -n lfcs-dashboard ROLLOUT_MARKER=stage19-rollout
    deployment.apps/lfcs-dashboard env updated

### Rollout Status After Change

    $ kubectl rollout status deployment/lfcs-dashboard -n lfcs-dashboard
    Waiting for deployment "lfcs-dashboard" rollout to finish: 0 out of 1 new replicas have been updated...
    Waiting for deployment "lfcs-dashboard" rollout to finish: 1 old replicas are pending termination...
    Waiting for deployment "lfcs-dashboard" rollout to finish: 1 old replicas are pending termination...
    deployment "lfcs-dashboard" successfully rolled out

### Revision After Rollout

    2

### ReplicaSets After Rollout

    $ kubectl get rs -n lfcs-dashboard
    NAME                        DESIRED   CURRENT   READY   AGE
    lfcs-dashboard-6bbbd749b7   1         1         1       13s
    lfcs-dashboard-78dd777d7d   0         0         0       157m
    postgres-fdd894567          1         1         1       31h

### App Pods After Rollout

    $ kubectl get pods -n lfcs-dashboard -l app.kubernetes.io/component=app
    NAME                              READY   STATUS        RESTARTS   AGE
    lfcs-dashboard-6bbbd749b7-9825x   1/1     Running       0          13s
    lfcs-dashboard-78dd777d7d-k6b26   1/1     Terminating   0          157m

### Verify Rollout Marker Is Present

    $ kubectl get deployment lfcs-dashboard -n lfcs-dashboard -o jsonpath='{range .spec.template.spec.containers[0].env[*]}{.name}{"="}{.value}{"\n"}{end}' | grep ROLLOUT_MARKER
    ROLLOUT_MARKER=stage19-rollout

### Start Port Forward

    $ kubectl port-forward -n lfcs-dashboard service/lfcs-dashboard 3018:3000
    port-forward pid: 154642

### Service Verification After Rollout

    $ curl -fsS http://127.0.0.1:3018/healthz
    {"ok":true,"service":"lfcs-study-dashboard","status":"healthy"}
    $ curl -fsS http://127.0.0.1:3018/readyz
    {"ok":true,"service":"lfcs-study-dashboard","status":"ready","checks":{"database":"ok"}}
    $ curl -fsS http://127.0.0.1:3018/metrics | head
    # HELP lfcs_dashboard_process_cpu_user_seconds_total Total user CPU time spent in seconds.
    # TYPE lfcs_dashboard_process_cpu_user_seconds_total counter
    lfcs_dashboard_process_cpu_user_seconds_total 0.103938
    
    # HELP lfcs_dashboard_process_cpu_system_seconds_total Total system CPU time spent in seconds.
    # TYPE lfcs_dashboard_process_cpu_system_seconds_total counter
    lfcs_dashboard_process_cpu_system_seconds_total 0.014836
    
    # HELP lfcs_dashboard_process_cpu_seconds_total Total user and system CPU time spent in seconds.
    # TYPE lfcs_dashboard_process_cpu_seconds_total counter

    $ curl -fsSI http://127.0.0.1:3018/
    HTTP/1.1 200 OK
    X-Request-Id: c7a5aca1-347d-46fc-accf-ac4ee8b8dc0b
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
    Date: Wed, 20 May 2026 18:28:47 GMT
    Connection: keep-alive
    Keep-Alive: timeout=5
    

### Roll Back To Previous Revision

    $ kubectl rollout undo deployment/lfcs-dashboard -n lfcs-dashboard --to-revision=1
    deployment.apps/lfcs-dashboard rolled back

### Rollback Status

    $ kubectl rollout status deployment/lfcs-dashboard -n lfcs-dashboard
    Waiting for deployment "lfcs-dashboard" rollout to finish: 1 old replicas are pending termination...
    Waiting for deployment "lfcs-dashboard" rollout to finish: 1 old replicas are pending termination...
    deployment "lfcs-dashboard" successfully rolled out

### Revision After Rollback

    3

Note: Kubernetes may create a new revision number for the rollback while restoring the previous pod template.

### Rollout History After Rollback

    $ kubectl rollout history deployment/lfcs-dashboard -n lfcs-dashboard
    deployment.apps/lfcs-dashboard 
    REVISION  CHANGE-CAUSE
    2         <none>
    3         <none>
    

### ReplicaSets After Rollback

    $ kubectl get rs -n lfcs-dashboard
    NAME                        DESIRED   CURRENT   READY   AGE
    lfcs-dashboard-6bbbd749b7   0         0         0       28s
    lfcs-dashboard-78dd777d7d   1         1         1       157m
    postgres-fdd894567          1         1         1       31h

### App Pods After Rollback

    $ kubectl get pods -n lfcs-dashboard -l app.kubernetes.io/component=app
    NAME                              READY   STATUS        RESTARTS   AGE
    lfcs-dashboard-6bbbd749b7-9825x   1/1     Terminating   0          28s
    lfcs-dashboard-78dd777d7d-vp8v8   1/1     Running       0          12s

### Verify Rollout Marker Is Absent After Rollback

    $ kubectl get deployment lfcs-dashboard -n lfcs-dashboard -o jsonpath='{range .spec.template.spec.containers[0].env[*]}{.name}{"\n"}{end}' | grep ROLLOUT_MARKER || echo OK
    OK: ROLLOUT_MARKER absent after rollback

### Service Verification After Rollback

    $ curl -fsS http://127.0.0.1:3018/healthz
    {"ok":true,"service":"lfcs-study-dashboard","status":"healthy"}
    $ curl -fsS http://127.0.0.1:3018/readyz
    {"ok":true,"service":"lfcs-study-dashboard","status":"ready","checks":{"database":"ok"}}
    $ curl -fsS http://127.0.0.1:3018/metrics | head
    # HELP lfcs_dashboard_process_cpu_user_seconds_total Total user CPU time spent in seconds.
    # TYPE lfcs_dashboard_process_cpu_user_seconds_total counter
    lfcs_dashboard_process_cpu_user_seconds_total 0.155282
    
    # HELP lfcs_dashboard_process_cpu_system_seconds_total Total system CPU time spent in seconds.
    # TYPE lfcs_dashboard_process_cpu_system_seconds_total counter
    lfcs_dashboard_process_cpu_system_seconds_total 0.025831
    
    # HELP lfcs_dashboard_process_cpu_seconds_total Total user and system CPU time spent in seconds.
    # TYPE lfcs_dashboard_process_cpu_seconds_total counter

    $ curl -fsSI http://127.0.0.1:3018/
    HTTP/1.1 200 OK
    X-Request-Id: 638826a3-6522-4d6c-97f6-570e5b70b09c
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
    Date: Wed, 20 May 2026 18:29:00 GMT
    Connection: keep-alive
    Keep-Alive: timeout=5
    

### Port Forward Log
    Forwarding from 127.0.0.1:3018 -> 3000
    Forwarding from [::1]:3018 -> 3000
    Handling connection for 3018
    Handling connection for 3018
    Handling connection for 3018
    Handling connection for 3018
    Handling connection for 3018
    Handling connection for 3018
    Handling connection for 3018
    Handling connection for 3018

## Result

The LFCS Dashboard Deployment was rolled out with a temporary pod-template change, verified, rolled back to the previous revision, and verified again.

## Limitations

- This is local kind rollout evidence.
- The rollout used a harmless environment variable, not a real application version change.
- This does not prove canary deployment, blue/green deployment, automated rollback, or production release governance.
- This does prove basic Kubernetes Deployment rollout, ReplicaSet, rollback, and post-rollback verification mechanics.
