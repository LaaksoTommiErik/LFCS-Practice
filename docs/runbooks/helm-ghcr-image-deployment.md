# Helm Deployment with GHCR Image

This runbook documents how to deploy the LFCS Dashboard Helm chart using the GitHub Container Registry image.

## Scope

The default Helm values remain optimized for local kind image loading:

```yaml
app:
  image:
    repository: lfcs-dashboard
    tag: kind
```

The GHCR deployment path is enabled through an optional values file:

```text
charts/lfcs-dashboard/values-ghcr.yaml
```

This keeps the local kind workflow stable while giving the project a documented path for using a registry-published image.

## Image

```text
ghcr.io/laaksotommierik/lfcs-practice-dashboard:latest
```

## Render validation

Render the chart with the GHCR values file:

```bash
helm template lfcs-dashboard charts/lfcs-dashboard \
  --namespace lfcs-dashboard \
  -f charts/lfcs-dashboard/values-ghcr.yaml \
  > /tmp/lfcs-dashboard-ghcr-render.yaml
```

Verify the rendered Deployment uses the GHCR image:

```bash
grep -n 'ghcr.io/laaksotommierik/lfcs-practice-dashboard:latest' /tmp/lfcs-dashboard-ghcr-render.yaml
```

Expected result: one rendered image reference for the LFCS Dashboard application container.

## Runtime validation prerequisites

Before runtime deployment, confirm that the GHCR workflow has successfully published the image.

Check GitHub Actions:

```text
Actions -> Publish Docker image to GHCR
```

Then confirm the image can be pulled from the environment where Kubernetes runs:

```bash
docker pull ghcr.io/laaksotommierik/lfcs-practice-dashboard:latest
```

If the package is private, authenticate first:

```bash
echo '<GITHUB_TOKEN>' | docker login ghcr.io -u <GITHUB_USERNAME> --password-stdin
```

## Install or upgrade with GHCR image

Create or reuse the namespace:

```bash
kubectl create namespace lfcs-dashboard --dry-run=client -o yaml | kubectl apply -f -
```

Install or upgrade the release:

```bash
helm upgrade --install lfcs-dashboard charts/lfcs-dashboard \
  --namespace lfcs-dashboard \
  -f charts/lfcs-dashboard/values-ghcr.yaml
```

Watch rollout status:

```bash
kubectl -n lfcs-dashboard rollout status deployment/lfcs-dashboard
kubectl -n lfcs-dashboard rollout status deployment/postgres
```

Verify pods:

```bash
kubectl -n lfcs-dashboard get pods -o wide
```

Verify the image in the running Deployment:

```bash
kubectl -n lfcs-dashboard get deployment lfcs-dashboard \
  -o jsonpath='{.spec.template.spec.containers[0].image}{"\n"}'
```

Expected output:

```text
ghcr.io/laaksotommierik/lfcs-practice-dashboard:latest
```

## Endpoint validation

Port-forward the application Service:

```bash
kubectl -n lfcs-dashboard port-forward service/lfcs-dashboard 3000:3000
```

In another terminal, verify:

```bash
curl -fsS http://127.0.0.1:3000/healthz
curl -fsS http://127.0.0.1:3000/readyz
curl -fsS http://127.0.0.1:3000/metrics | head
```

## Evidence to collect

For portfolio evidence, capture:

```bash
helm template lfcs-dashboard charts/lfcs-dashboard --namespace lfcs-dashboard -f charts/lfcs-dashboard/values-ghcr.yaml | grep 'ghcr.io/laaksotommierik/lfcs-practice-dashboard'
kubectl -n lfcs-dashboard get deployment lfcs-dashboard -o jsonpath='{.spec.template.spec.containers[0].image}{"\n"}'
kubectl -n lfcs-dashboard rollout status deployment/lfcs-dashboard
kubectl -n lfcs-dashboard get pods -o wide
curl -fsS http://127.0.0.1:3000/healthz
curl -fsS http://127.0.0.1:3000/readyz
```

## Current limitation

This runbook documents the GHCR-backed Helm deployment path. It does not prove that every future image tag is good. Runtime validation must still verify rollout, readiness, and endpoint behavior after each image change.
