# Argo CD GitOps Baseline Runbook

This runbook documents the first GitOps baseline for the LFCS Study Dashboard.

## Scope

This stage adds Argo CD manifests for managing the LFCS Dashboard Helm chart from Git.

It does not claim a production GitOps setup. The baseline is intentionally local and conservative:

- local Kubernetes cluster
- Argo CD installed in the `argocd` namespace
- one Argo CD AppProject
- one Argo CD Application
- manual sync by default
- no auto-prune or self-heal yet
- no external SSO, RBAC hardening, or production HA Argo CD setup yet

## Files

```text
ops/argocd/lfcs-dashboard-project.yaml
ops/argocd/lfcs-dashboard-application.yaml
```

## Install Argo CD

Create the Argo CD namespace:

```bash
kubectl create namespace argocd
```

Install Argo CD with the upstream install manifest:

```bash
kubectl apply -n argocd -f https://raw.githubusercontent.com/argoproj/argo-cd/stable/manifests/install.yaml
```

Wait for Argo CD pods:

```bash
kubectl -n argocd get pods
kubectl -n argocd rollout status deployment/argocd-server
kubectl -n argocd rollout status deployment/argocd-repo-server
kubectl -n argocd rollout status statefulset/argocd-application-controller
```

## Access Argo CD locally

Port-forward the Argo CD server:

```bash
kubectl -n argocd port-forward service/argocd-server 8080:443
```

Initial admin password:

```bash
kubectl -n argocd get secret argocd-initial-admin-secret \
  -o jsonpath='{.data.password}' | base64 -d; echo
```

Local UI:

```text
https://127.0.0.1:8080
```

Username:

```text
admin
```

## Repository access

If the GitHub repository is public, Argo CD can read it directly.

If the repository is private, configure repository credentials in Argo CD before applying the Application. One option is to use the Argo CD CLI:

```bash
argocd repo add https://github.com/LaaksoTommiErik/LFCS-Practice.git \
  --username <GITHUB_USERNAME> \
  --password <GITHUB_TOKEN>
```

The token must have read access to the repository.

## GHCR access

If the GHCR package is public, no image pull secret is required.

If the GHCR package is private, create a Kubernetes pull secret in the application namespace:

```bash
kubectl create namespace lfcs-dashboard --dry-run=client -o yaml | kubectl apply -f -

kubectl -n lfcs-dashboard create secret docker-registry ghcr-pull-secret \
  --docker-server=ghcr.io \
  --docker-username=<GITHUB_USERNAME> \
  --docker-password=<GITHUB_TOKEN> \
  --docker-email=<EMAIL>
```

Then update the Argo CD Application manifest or use a follow-up Git commit so Helm receives:

```yaml
app:
  imagePullSecrets:
    - name: ghcr-pull-secret
```

Do not rely on local `docker login` for Kubernetes Pods.

## Apply the Argo CD project and application

Apply the AppProject first:

```bash
kubectl apply -f ops/argocd/lfcs-dashboard-project.yaml
```

Apply the Application:

```bash
kubectl apply -f ops/argocd/lfcs-dashboard-application.yaml
```

Verify Argo CD objects:

```bash
kubectl -n argocd get appproject lfcs-dashboard
kubectl -n argocd get application lfcs-dashboard
```

## Sync the application

The baseline Application intentionally does not enable automated sync.

Manual sync through CLI:

```bash
argocd app sync lfcs-dashboard
```

Manual sync through UI:

```text
Applications -> lfcs-dashboard -> Sync
```

Check status:

```bash
argocd app get lfcs-dashboard
```

Expected state after a successful sync:

```text
Sync Status: Synced
Health Status: Healthy
```

## Verify Kubernetes resources

```bash
kubectl -n lfcs-dashboard get all
kubectl -n lfcs-dashboard get pvc
kubectl -n lfcs-dashboard get networkpolicy
kubectl -n lfcs-dashboard get deployment lfcs-dashboard -o jsonpath='{.spec.template.spec.containers[0].image}{"\n"}'
```

Expected image when using the GHCR values path:

```text
ghcr.io/laaksotommierik/lfcs-practice-dashboard:latest
```

## Endpoint validation

Port-forward the application service:

```bash
kubectl -n lfcs-dashboard port-forward service/lfcs-dashboard 3000:3000
```

In another terminal:

```bash
curl -fsS http://127.0.0.1:3000/healthz
curl -fsS http://127.0.0.1:3000/readyz
curl -fsS http://127.0.0.1:3000/metrics | head
```

## Drift experiment

After the first successful sync, create a controlled drift:

```bash
kubectl -n lfcs-dashboard scale deployment lfcs-dashboard --replicas=2
```

Check Argo CD status:

```bash
argocd app get lfcs-dashboard
```

Expected result: Argo CD reports the app as OutOfSync.

Manually restore desired state:

```bash
argocd app sync lfcs-dashboard
```

Verify replica count returns to the Git-defined value:

```bash
kubectl -n lfcs-dashboard get deployment lfcs-dashboard
```

## Rollback model

For this baseline, rollback is Git-based:

1. Revert or change the desired state in Git.
2. Merge the PR to `main`.
3. Sync the Argo CD Application.
4. Verify rollout and endpoints.

This matches GitOps control flow: Git is the desired-state source.

## Evidence to collect

Capture:

```bash
kubectl -n argocd get application lfcs-dashboard
argocd app get lfcs-dashboard
kubectl -n lfcs-dashboard get all
kubectl -n lfcs-dashboard get networkpolicy
kubectl -n lfcs-dashboard get deployment lfcs-dashboard -o jsonpath='{.spec.template.spec.containers[0].image}{"\n"}'
curl -fsS http://127.0.0.1:3000/healthz
curl -fsS http://127.0.0.1:3000/readyz
```

Optional drift evidence:

```bash
kubectl -n lfcs-dashboard scale deployment lfcs-dashboard --replicas=2
argocd app get lfcs-dashboard
argocd app sync lfcs-dashboard
kubectl -n lfcs-dashboard get deployment lfcs-dashboard
```

## Current limitations

- manual sync only
- no automated prune
- no self-heal
- no SSO/RBAC hardening
- no HA Argo CD
- no production cluster
- no automated image tag promotion yet
- no separate environment overlays yet
