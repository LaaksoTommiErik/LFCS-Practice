# Stage 27A — Helm Chart Render Validation

## Scope

This stage validates static Helm chart rendering for the LFCS Dashboard application stack.

Included in Helm scope:

- LFCS Dashboard application Deployment
- LFCS Dashboard application Service
- PostgreSQL Deployment
- PostgreSQL Service
- PostgreSQL PersistentVolumeClaim
- ConfigMap
- Secret template
- Namespace template

Excluded from Helm scope for this stage:

- Prometheus
- Grafana
- Alertmanager
- Blackbox Exporter
- Loki
- Grafana Alloy

Monitoring remains managed by existing Kubernetes manifests for now.

## Helm Lint

Command:

    helm lint charts/lfcs-dashboard

Result:

    ==> Linting charts/lfcs-dashboard
    [INFO] Chart.yaml: icon is recommended

    1 chart(s) linted, 0 chart(s) failed

Conclusion:

    Helm lint passed. The missing icon recommendation is non-blocking.

## Helm Template Render

Commands:

    mkdir -p /tmp/lfcs-helm

    helm template lfcs-dashboard charts/lfcs-dashboard \
      --namespace lfcs-dashboard \
      > /tmp/lfcs-helm/rendered.yaml

    grep -n '^kind:' /tmp/lfcs-helm/rendered.yaml
    grep -n 'DATABASE_URL' /tmp/lfcs-helm/rendered.yaml
    grep -n 'prometheus.io/scrape' /tmp/lfcs-helm/rendered.yaml

Result:

    4:kind: Namespace
    16:kind: Secret
    35:kind: ConfigMap
    55:kind: PersistentVolumeClaim
    75:kind: Service
    102:kind: Service
    125:kind: Deployment
    234:kind: Deployment
    195:            - name: DATABASE_URL
    86:    prometheus.io/scrape: "true"

Conclusion:

    Helm template rendered successfully.
    The rendered output contains the expected Kubernetes resource types.
    The application Deployment contains DATABASE_URL.
    The application Service keeps the Prometheus scrape annotation.

## Rendered Resource Validation

Validated rendered resources:

- Namespace
- Secret
- ConfigMap
- PostgreSQL PersistentVolumeClaim
- PostgreSQL Service
- LFCS Dashboard Service
- PostgreSQL Deployment
- LFCS Dashboard Deployment

Validated rendered application configuration:

- DATABASE_URL is present in the application Deployment.
- prometheus.io/scrape is present on the application Service.

## Follow-up Fix — PostgreSQL Persistence Toggle

PR #79 review found that setting:

    postgres.persistence.enabled=false

disabled the PostgreSQL PVC but left the PostgreSQL Deployment referencing:

    claimName: postgres-data

That would make the PostgreSQL pod unschedulable in ephemeral mode because the referenced PVC would not exist.

Fix implemented in PR #80:

- Default persistent mode renders a PVC and uses persistentVolumeClaim.
- Ephemeral mode renders no PVC and uses emptyDir: {}.
- Ephemeral mode no longer references claimName: postgres-data.

Verification commands used for the fix:

    helm lint charts/lfcs-dashboard

    helm template lfcs-dashboard charts/lfcs-dashboard \
      --namespace lfcs-dashboard \
      > /tmp/lfcs-helm/rendered-persistent.yaml

    helm template lfcs-dashboard charts/lfcs-dashboard \
      --namespace lfcs-dashboard \
      --set postgres.persistence.enabled=false \
      > /tmp/lfcs-helm/rendered-ephemeral.yaml

Persistent mode checks:

    grep -n 'kind: PersistentVolumeClaim' /tmp/lfcs-helm/rendered-persistent.yaml
    grep -n 'persistentVolumeClaim' /tmp/lfcs-helm/rendered-persistent.yaml
    grep -n 'claimName: postgres-data' /tmp/lfcs-helm/rendered-persistent.yaml

Ephemeral mode checks:

    grep -n 'kind: PersistentVolumeClaim' /tmp/lfcs-helm/rendered-ephemeral.yaml || true
    grep -n 'emptyDir' /tmp/lfcs-helm/rendered-ephemeral.yaml
    grep -n 'claimName: postgres-data' /tmp/lfcs-helm/rendered-ephemeral.yaml || true

Validation result:

- Persistent mode renders PVC.
- Persistent mode mounts the PVC.
- Ephemeral mode does not render a PVC.
- Ephemeral mode uses emptyDir.
- Ephemeral mode does not reference a missing claimName.

## Validation Checklist

- [x] Helm chart linted successfully
- [x] Helm chart rendered successfully
- [x] Rendered YAML contains Namespace
- [x] Rendered YAML contains ConfigMap
- [x] Rendered YAML contains Secret
- [x] Rendered YAML contains PostgreSQL PVC
- [x] Rendered YAML contains PostgreSQL Deployment
- [x] Rendered YAML contains PostgreSQL Service
- [x] Rendered YAML contains app Deployment
- [x] Rendered YAML contains app Service
- [x] Rendered app Deployment contains DATABASE_URL
- [x] Rendered app Service keeps Prometheus scrape annotations
- [x] PostgreSQL persistence toggle review finding was fixed
- [x] Ephemeral PostgreSQL mode uses emptyDir instead of a missing PVC

## Validation Result

Stage 27A passed.

This stage proves static Helm linting and rendering. It does not prove runtime installation.

Runtime proof is documented separately in:

    docs/evidence/phase-16a/stage-27b-helm-runtime-validation.md
