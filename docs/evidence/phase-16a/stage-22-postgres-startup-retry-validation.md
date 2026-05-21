# Stage 22 — PostgreSQL Startup Retry/Backoff Validation

## Layer

backend / database reliability / Kubernetes startup resilience

## Goal

Add bounded retry/backoff around PostgreSQL initialization so temporary DNS or database unavailability does not immediately crash the LFCS Dashboard during Kubernetes startup.

## Operational finding addressed

Stage 21 found previous Kubernetes app logs with:

    Error: getaddrinfo EAI_AGAIN postgres
    hostname: 'postgres'

This indicated that the app could fail immediately if PostgreSQL DNS/service discovery was temporarily unavailable during startup.

## Implementation summary

Changed:

    src/server/db.js
    k8s/base/app-deployment.yaml

Added configurable database initialization retry settings:

    DB_INIT_RETRIES
    DB_INIT_RETRY_DELAY_MS

Behavior:

    - Retry database initialization for a bounded number of attempts.
    - Log each failed attempt as structured JSON.
    - Wait between attempts.
    - Exit clearly if all attempts fail.
    - Do not retry forever.

## Local build verification

Command:

    npm run build

Result:

    vite v5.4.21 building for production...
    42 modules transformed.
    dist/index.html                   0.41 kB
    dist/assets/index-8irvi4UY.css    3.68 kB
    dist/assets/index-g8w3Ynwl.js   183.41 kB
    built in 1.14s

Status:

    Passed

## Bounded failure verification

Command:

    DB_INIT_RETRIES=2 DB_INIT_RETRY_DELAY_MS=250 DATABASE_URL='postgresql://lfcs:fake-password@postgres-does-not-exist:5432/lfcs_dashboard' SESSION_SECRET='test-session-secret' node server.js

Observed result:

    {"level":"warn","event":"database_init_failed","attempt":1,"max_attempts":2,"retry_delay_ms":250,"error_code":"EAI_AGAIN","error_message":"getaddrinfo EAI_AGAIN postgres-does-not-exist"}
    {"level":"warn","event":"database_init_failed","attempt":2,"max_attempts":2,"retry_delay_ms":0,"error_code":"EAI_AGAIN","error_message":"getaddrinfo EAI_AGAIN postgres-does-not-exist"}
    Error: Database initialization failed after 2 attempts: getaddrinfo EAI_AGAIN postgres-does-not-exist

Status:

    Passed

Interpretation:

    The application did not fail immediately.
    It retried database initialization twice.
    It exited clearly after the configured retry limit.
    This proves the retry is bounded and does not hide permanent bad configuration.

## Docker image rebuild and kind image load

Commands:

    docker build -t lfcs-dashboard:kind .
    TMPDIR="$PWD/.kind-tmp" kind load docker-image lfcs-dashboard:kind --name lfcs-dashboard
    rm -rf .kind-tmp
    docker exec lfcs-dashboard-control-plane crictl images | grep lfcs-dashboard

Observed result:

    docker build completed successfully.
    kind loaded docker.io/library/lfcs-dashboard:kind into the lfcs-dashboard-control-plane node.
    crictl showed docker.io/library/lfcs-dashboard kind image present inside the kind node.

Status:

    Passed

Note:

    kind image loading initially failed because Docker could not write to a temporary /tmp path.
    Using a stable local TMPDIR resolved the local tooling issue.
    This was a Docker/kind temp directory issue, not an application code issue.

## Kubernetes rollout verification

Commands:

    kubectl apply -f k8s/base/app-deployment.yaml
    kubectl rollout restart deployment/lfcs-dashboard -n lfcs-dashboard
    kubectl rollout status deployment/lfcs-dashboard -n lfcs-dashboard

Observed result:

    deployment.apps/lfcs-dashboard configured
    deployment.apps/lfcs-dashboard restarted
    deployment "lfcs-dashboard" successfully rolled out

Status:

    Passed

## Pod and log verification

Commands:

    kubectl get pods -n lfcs-dashboard -l app.kubernetes.io/component=app
    kubectl logs -n lfcs-dashboard deployment/lfcs-dashboard --tail=80

Observed result:

    NAME                             READY   STATUS    RESTARTS   AGE
    lfcs-dashboard-94cc48cd5-9rd4j   1/1     Running   0          86s

Application logs showed:

    {"level":"info","event":"server_started","service":"lfcs-study-dashboard","port":3000}
    {"level":"info","event":"http_request","method":"GET","path":"/readyz","status":200}
    {"level":"info","event":"http_request","method":"GET","path":"/healthz","status":200}
    {"level":"info","event":"http_request","method":"GET","path":"/metrics","status":200,"user_agent":"Prometheus/2.55.1"}

Status:

    Passed

Interpretation:

    The new application container started successfully.
    Kubernetes readiness and liveness probes were successful.
    Prometheus scraped the application metrics endpoint successfully.
    No database retry was needed during this specific rollout because PostgreSQL was already available.

## Service endpoint verification

Commands:

    curl -fsS http://127.0.0.1:3000/healthz
    curl -fsS http://127.0.0.1:3000/readyz
    curl -fsS http://127.0.0.1:3000/metrics | grep -m 1 lfcs_dashboard_http_requests_total
    curl -fsSI http://127.0.0.1:3000/ | head

Observed result:

    {"ok":true,"service":"lfcs-study-dashboard","status":"healthy"}
    {"ok":true,"service":"lfcs-study-dashboard","status":"ready","checks":{"database":"ok"}}
    # HELP lfcs_dashboard_http_requests_total Total number of HTTP requests
    HTTP/1.1 200 OK

Status:

    Passed

## Kubernetes Prometheus scrape verification

Commands:

    curl -fsS 'http://127.0.0.1:9095/api/v1/query?query=up%7Bjob%3D%22lfcs-dashboard-kubernetes%22%7D'
    curl -fsS 'http://127.0.0.1:9095/api/v1/query?query=lfcs_dashboard_http_requests_total'

Observed result:

    up{job="lfcs-dashboard-kubernetes"} returned value 1.

Prometheus also returned request metrics for:

    route="/readyz", status_code="200"
    route="/metrics", status_code="200"
    route="/healthz", status_code="200"
    route="/", status_code="200"

Status:

    Passed

## Result

Complete.

Stage 22 successfully added bounded PostgreSQL startup retry/backoff and verified that the application still builds, starts, deploys to local Kubernetes, passes readiness/health checks, exposes metrics, and remains visible to Kubernetes Prometheus.

## Limitations

This does not prove production-grade database availability.

This does not replace:

    - managed PostgreSQL
    - external secrets management
    - production DNS/TLS
    - durable Prometheus storage
    - production incident response
    - multi-replica database-safe application behavior

This fix specifically improves startup resilience against temporary PostgreSQL DNS/database unavailability in the local Kubernetes environment.
