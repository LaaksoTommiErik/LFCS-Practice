# Kubernetes Rollout and Rollback Runbook

## Purpose

This runbook documents how to perform and verify a basic Kubernetes Deployment rollout and rollback for the LFCS Study Dashboard in the local kind environment.

## Scope

This runbook applies to the local kind Kubernetes deployment.

It is not a production deployment procedure. A production deployment would normally include image registry promotion, CI/CD approval gates, alert monitoring, rollback criteria, and post-deployment observation windows.

## Preconditions

- Kubernetes context is `kind-lfcs-dashboard`.
- Namespace `lfcs-dashboard` exists.
- PostgreSQL Deployment is available.
- LFCS Dashboard Deployment is available.
- LFCS Dashboard Service exists.
- The app image is already available inside the kind node.

## Check Current State

    kubectl config current-context
    kubectl get all -n lfcs-dashboard
    kubectl rollout status deployment/lfcs-dashboard -n lfcs-dashboard
    kubectl rollout history deployment/lfcs-dashboard -n lfcs-dashboard

## Trigger a Safe Rollout

For local rollout testing, change a harmless environment variable on the Deployment pod template:

    kubectl set env deployment/lfcs-dashboard -n lfcs-dashboard ROLLOUT_MARKER=stage19-rollout

Then verify rollout completion:

    kubectl rollout status deployment/lfcs-dashboard -n lfcs-dashboard
    kubectl get rs -n lfcs-dashboard
    kubectl get pods -n lfcs-dashboard -l app.kubernetes.io/component=app

## Verify Service Health

Use port-forwarding:

    kubectl port-forward -n lfcs-dashboard service/lfcs-dashboard 3018:3000

Then test:

    curl -fsS http://127.0.0.1:3018/healthz
    curl -fsS http://127.0.0.1:3018/readyz
    curl -fsS http://127.0.0.1:3018/metrics | head
    curl -fsSI http://127.0.0.1:3018/

## Roll Back

Capture the previous revision before rollout when possible.

Rollback command:

    kubectl rollout undo deployment/lfcs-dashboard -n lfcs-dashboard --to-revision=<previous-revision>

If no specific revision is needed:

    kubectl rollout undo deployment/lfcs-dashboard -n lfcs-dashboard

Then verify:

    kubectl rollout status deployment/lfcs-dashboard -n lfcs-dashboard
    kubectl rollout history deployment/lfcs-dashboard -n lfcs-dashboard
    kubectl get pods -n lfcs-dashboard -l app.kubernetes.io/component=app

## Success Criteria

- Rollout completes successfully.
- A new ReplicaSet is created.
- App remains healthy after rollout.
- Rollback completes successfully.
- App remains healthy after rollback.
- The temporary rollout marker is absent after rollback.
- `/healthz`, `/readyz`, `/metrics`, and frontend HTTP response all work.

## Common Failure Modes

### ImagePullBackOff

The image is not available inside kind.

Fix:

    docker exec lfcs-dashboard-control-plane crictl images | grep lfcs-dashboard

If missing, reload the image into kind.

### Readiness probe fails

The app cannot reach PostgreSQL or startup failed.

Inspect:

    kubectl logs -n lfcs-dashboard deployment/lfcs-dashboard --tail=100
    kubectl get svc -n lfcs-dashboard
    kubectl get endpoints -n lfcs-dashboard

### Port-forward fails

The local port is already in use.

Fix by choosing a different local port:

    kubectl port-forward -n lfcs-dashboard service/lfcs-dashboard 3019:3000

## Limitations

This local test proves basic rollout and rollback mechanics. It does not prove production release management, progressive delivery, canarying, blue/green deployment, automated rollback, or real user impact handling.
