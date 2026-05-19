# Stage 17 — Kubernetes PostgreSQL Deployment and Service Validation

## Goal

Deploy PostgreSQL inside the local kind Kubernetes cluster for the LFCS Study Dashboard.

This stage proves that the project can run a database workload inside Kubernetes with namespace separation, ConfigMap-based non-secret configuration, Secret-based credentials, persistent storage, probes, resource limits, and an internal ClusterIP Service.

## Scope

This is local Kubernetes evidence using kind. It is not production database hosting.

For real production, PostgreSQL should normally run as a managed database service such as AWS RDS, or be managed by a mature Kubernetes operator with backup, restore, upgrade, and failover procedures.

## Files Added

- `k8s/base/postgres-pvc.yaml`
- `k8s/base/postgres-deployment.yaml`
- `k8s/base/postgres-service.yaml`

## Secret Handling

The real local Secret file was created as:

- `k8s/local/secret.yaml`

This file is ignored by Git and must not be committed.

Only the example template is committed:

- `k8s/local/secret.example.yaml`

## Verification Commands

    kubectl config current-context
    kubectl get nodes
    kubectl get namespace lfcs-dashboard --show-labels
    kubectl get secret lfcs-dashboard-secret -n lfcs-dashboard
    kubectl get pvc -n lfcs-dashboard
    kubectl rollout status deployment/postgres -n lfcs-dashboard
    kubectl get pods -n lfcs-dashboard -l app.kubernetes.io/component=postgres
    kubectl get svc -n lfcs-dashboard
    kubectl get all -n lfcs-dashboard

## Expected Results

- Kubernetes context is `kind-lfcs-dashboard`.
- Namespace `lfcs-dashboard` exists.
- Secret `lfcs-dashboard-secret` exists with three keys.
- PVC `postgres-data` is Bound.
- PostgreSQL Deployment successfully rolls out.
- PostgreSQL Pod is Running and Ready.
- PostgreSQL Service exists as a ClusterIP service.
- In-cluster PostgreSQL connection succeeds.
- Query returns database `lfcs_dashboard` and user `lfcs`.

## Captured Verification Output

EOF

{
  echo
  echo "### Kubernetes Context"
  echo
  echo "    $ kubectl config current-context"
  kubectl config current-context | sed 's/^/    /'

  echo
  echo "### Kubernetes Nodes"
  echo
  echo "    $ kubectl get nodes"
  kubectl get nodes | sed 's/^/    /'

  echo
  echo "### Namespace"
  echo
  echo "    $ kubectl get namespace lfcs-dashboard --show-labels"
  kubectl get namespace lfcs-dashboard --show-labels | sed 's/^/    /'

  echo
  echo "### Secret Presence"
  echo
  echo "    $ kubectl get secret lfcs-dashboard-secret -n lfcs-dashboard"
  kubectl get secret lfcs-dashboard-secret -n lfcs-dashboard | sed 's/^/    /'

  echo
  echo "### PersistentVolumeClaim"
  echo
  echo "    $ kubectl get pvc -n lfcs-dashboard"
  kubectl get pvc -n lfcs-dashboard | sed 's/^/    /'

  echo
  echo "### PostgreSQL Rollout"
  echo
  echo "    $ kubectl rollout status deployment/postgres -n lfcs-dashboard"
  kubectl rollout status deployment/postgres -n lfcs-dashboard | sed 's/^/    /'

  echo
  echo "### PostgreSQL Pod"
  echo
  echo "    $ kubectl get pods -n lfcs-dashboard -l app.kubernetes.io/component=postgres"
  kubectl get pods -n lfcs-dashboard -l app.kubernetes.io/component=postgres | sed 's/^/    /'

  echo
  echo "### PostgreSQL Service"
  echo
  echo "    $ kubectl get svc -n lfcs-dashboard"
  kubectl get svc -n lfcs-dashboard | sed 's/^/    /'

  echo
  echo "### Namespace Resources"
  echo
  echo "    $ kubectl get all -n lfcs-dashboard"
  kubectl get all -n lfcs-dashboard | sed 's/^/    /'

  echo
  echo "### In-Cluster PostgreSQL Connection Test"
  echo
  echo "    $ kubectl run postgres-client -n lfcs-dashboard --rm -i --restart=Never --image=postgres:16-alpine --env=PGPASSWORD=<redacted> -- psql -h postgres -U lfcs -d lfcs_dashboard -c \"SELECT current_database(), current_user;\""

  POSTGRES_PASSWORD="$(kubectl get secret lfcs-dashboard-secret -n lfcs-dashboard -o jsonpath='{.data.POSTGRES_PASSWORD}' | base64 -d)"

  kubectl delete pod postgres-client -n lfcs-dashboard --ignore-not-found=true >/dev/null 2>&1

  kubectl run postgres-client \
    -n lfcs-dashboard \
    --rm -i \
    --restart=Never \
    --image=postgres:16-alpine \
    --env="PGPASSWORD=${POSTGRES_PASSWORD}" \
    -- psql -h postgres -U lfcs -d lfcs_dashboard -c "SELECT current_database(), current_user;" | sed 's/^/    /'

  unset POSTGRES_PASSWORD

  echo
  echo "## Result"
  echo
  echo "PostgreSQL deployed successfully in the local kind cluster."
  echo
  echo "## Limitations"
  echo
  echo "- This is a single-replica local PostgreSQL deployment."
  echo "- It does not prove production-grade database operations."
  echo "- It does not include backup, restore, failover, TLS, network policies, or managed secrets."
  echo "- It is suitable Kubernetes learning and portfolio evidence, not production database architecture."
