# Helm Release Workflow Runbook

## Scope

This runbook documents the local Helm release workflow for the LFCS Study Dashboard application stack.

The Helm chart packages:

- LFCS Dashboard application Deployment
- LFCS Dashboard application Service
- PostgreSQL Deployment
- PostgreSQL Service
- PostgreSQL PersistentVolumeClaim
- ConfigMap
- Secret template
- Namespace template

The monitoring stack is intentionally outside this chart for now.

## Prerequisites

Required tools:

- Docker
- kind
- kubectl
- Helm

RRequired local image:

    lfcs-dashboard:kind

Build the image:

    docker build -t lfcs-dashboard:kind .

Load the image into the kind node:

    kind load docker-image lfcs-dashboard:kind --name lfcs-dashboard

If `kind load docker-image` fails because Docker cannot save to a generated `/tmp` path, use an explicit archive under the user's home directory:

    mkdir -p "$HOME/lfcs-kind-images"
    docker save lfcs-dashboard:kind -o "$HOME/lfcs-kind-images/lfcs-dashboard-kind.tar"
    kind load image-archive "$HOME/lfcs-kind-images/lfcs-dashboard-kind.tar" --name lfcs-dashboard

Verify the image inside the kind node:

    docker exec lfcs-dashboard-control-plane crictl images | grep lfcs-dashboard

## Render Validation

    mkdir -p "$HOME/lfcs-helm"

    helm lint charts/lfcs-dashboard

    helm template lfcs-dashboard charts/lfcs-dashboard \
      --namespace lfcs-dashboard-helm \
      --set namespace.name=lfcs-dashboard-helm \
      > "$HOME/lfcs-helm/stage-27b-rendered.yaml"

## Install

For local runtime validation, let Helm create the release namespace and disable the chart Namespace template:

    helm install lfcs-dashboard charts/lfcs-dashboard \
      --namespace lfcs-dashboard-helm \
      --create-namespace \
      --set namespace.create=false \
      --set namespace.name=lfcs-dashboard-helm

Do not use `sudo` with Helm or kubectl in this local user kubeconfig workflow.

## Verify Rollout

    helm status lfcs-dashboard -n lfcs-dashboard-helm
    helm history lfcs-dashboard -n lfcs-dashboard-helm

    kubectl -n lfcs-dashboard-helm rollout status deployment/postgres --timeout=180s
    kubectl -n lfcs-dashboard-helm rollout status deployment/lfcs-dashboard --timeout=180s

    kubectl get all -n lfcs-dashboard-helm
    kubectl get pvc -n lfcs-dashboard-helm

## Verify Endpoints

Port-forward:

    kubectl -n lfcs-dashboard-helm port-forward svc/lfcs-dashboard 13000:3000

Check endpoints:

    curl -fsS http://127.0.0.1:13000/healthz
    curl -fsS http://127.0.0.1:13000/readyz
    curl -fsS http://127.0.0.1:13000/metrics | head -n 20
    bash scripts/smoke-test.sh http://127.0.0.1:13000

Expected result:

    Smoke test result: OK

## Upgrade

Example harmless value change:

    helm upgrade lfcs-dashboard charts/lfcs-dashboard \
      --namespace lfcs-dashboard-helm \
      --set namespace.create=false \
      --set namespace.name=lfcs-dashboard-helm \
      --set app.env.dbInitRetryDelayMs="1500"

Verify:

    helm history lfcs-dashboard -n lfcs-dashboard-helm
    kubectl -n lfcs-dashboard-helm rollout status deployment/lfcs-dashboard --timeout=180s
    kubectl -n lfcs-dashboard-helm get deployment lfcs-dashboard -o yaml | grep -A2 DB_INIT_RETRY_DELAY_MS

## Rollback

Rollback to revision 1:

    helm rollback lfcs-dashboard 1 -n lfcs-dashboard-helm

Verify:

    helm history lfcs-dashboard -n lfcs-dashboard-helm
    kubectl -n lfcs-dashboard-helm rollout status deployment/lfcs-dashboard --timeout=180s
    kubectl -n lfcs-dashboard-helm get deployment lfcs-dashboard -o yaml | grep -A2 DB_INIT_RETRY_DELAY_MS

Run smoke test again through port-forward:

    bash scripts/smoke-test.sh http://127.0.0.1:13000

## Uninstall

    helm uninstall lfcs-dashboard -n lfcs-dashboard-helm

Verify:

    helm list -n lfcs-dashboard-helm
    kubectl get all -n lfcs-dashboard-helm
    kubectl get pvc -n lfcs-dashboard-helm
    kubectl get secret,configmap -n lfcs-dashboard-helm

It is acceptable for `configmap/kube-root-ca.crt` to remain. Kubernetes automatically maintains it for the namespace.

## Known Limitations

This Helm workflow is local kind validation.

Current limitations:

- image is manually loaded into kind
- no image registry promotion yet
- no Ingress
- no TLS
- no external secret manager
- no production PostgreSQL service
- no GitOps controller yet
- monitoring stack is not packaged into this chart
