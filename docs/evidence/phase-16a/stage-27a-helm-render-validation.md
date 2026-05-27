# Stage 27A — Helm Chart Render Validation

## Scope

This stage creates the initial Helm chart for the LFCS Dashboard application stack.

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

## Commands Run

### Helm lint

Command:

    helm lint charts/lfcs-dashboard

Result:

    helm lint charts/lfcs-dashboard

mkdir -p /tmp/lfcs-helm

helm template lfcs-dashboard charts/lfcs-dashboard \
  --namespace lfcs-dashboard \
  > /tmp/lfcs-helm/rendered.yaml

grep -n '^kind:' /tmp/lfcs-helm/rendered.yaml
grep -n 'DATABASE_URL' /tmp/lfcs-helm/rendered.yaml
grep -n 'prometheus.io/scrape' /tmp/lfcs-helm/rendered.yaml
==> Linting charts/lfcs-dashboard
[INFO] Chart.yaml: icon is recommended

1 chart(s) linted, 0 chart(s) failed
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


### Helm template render

Command:

    mkdir -p /tmp/lfcs-helm
    helm template lfcs-dashboard charts/lfcs-dashboard --namespace lfcs-dashboard > /tmp/lfcs-helm/rendered.yaml

Result:

    PASTE OUTPUT OR WRITE: rendered successfully with exit code 0

### Rendered Kubernetes resource check

Command:

    grep -n '^kind:' /tmp/lfcs-helm/rendered.yaml

Result:

    helm lint charts/lfcs-dashboard

mkdir -p /tmp/lfcs-helm

helm template lfcs-dashboard charts/lfcs-dashboard \
  --namespace lfcs-dashboard \
  > /tmp/lfcs-helm/rendered.yaml

grep -n '^kind:' /tmp/lfcs-helm/rendered.yaml
grep -n 'DATABASE_URL' /tmp/lfcs-helm/rendered.yaml
grep -n 'prometheus.io/scrape' /tmp/lfcs-helm/rendered.yaml
==> Linting charts/lfcs-dashboard
[INFO] Chart.yaml: icon is recommended

1 chart(s) linted, 0 chart(s) failed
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


### DATABASE_URL check

Command:

    grep -n 'DATABASE_URL' /tmp/lfcs-helm/rendered.yaml

Result:

    helm lint charts/lfcs-dashboard

mkdir -p /tmp/lfcs-helm

helm template lfcs-dashboard charts/lfcs-dashboard \
  --namespace lfcs-dashboard \
  > /tmp/lfcs-helm/rendered.yaml

grep -n '^kind:' /tmp/lfcs-helm/rendered.yaml
grep -n 'DATABASE_URL' /tmp/lfcs-helm/rendered.yaml
grep -n 'prometheus.io/scrape' /tmp/lfcs-helm/rendered.yaml
==> Linting charts/lfcs-dashboard
[INFO] Chart.yaml: icon is recommended

1 chart(s) linted, 0 chart(s) failed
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


### Prometheus scrape annotation check

Command:

    grep -n 'prometheus.io/scrape' /tmp/lfcs-helm/rendered.yaml

Result:

    helm lint charts/lfcs-dashboard

mkdir -p /tmp/lfcs-helm

helm template lfcs-dashboard charts/lfcs-dashboard \
  --namespace lfcs-dashboard \
  > /tmp/lfcs-helm/rendered.yaml

grep -n '^kind:' /tmp/lfcs-helm/rendered.yaml
grep -n 'DATABASE_URL' /tmp/lfcs-helm/rendered.yaml
grep -n 'prometheus.io/scrape' /tmp/lfcs-helm/rendered.yaml
==> Linting charts/lfcs-dashboard
[INFO] Chart.yaml: icon is recommended

1 chart(s) linted, 0 chart(s) failed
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


## Validation Checklist

- [ ] Helm chart linted successfully
- [ ] Helm chart rendered successfully
- [ ] Rendered YAML contains Namespace
- [ ] Rendered YAML contains ConfigMap
- [ ] Rendered YAML contains Secret
- [ ] Rendered YAML contains PostgreSQL PVC
- [ ] Rendered YAML contains PostgreSQL Deployment
- [ ] Rendered YAML contains PostgreSQL Service
- [ ] Rendered YAML contains app Deployment
- [ ] Rendered YAML contains app Service
- [ ] Rendered app Deployment contains DATABASE_URL
- [ ] Rendered app Service keeps Prometheus scrape annotations

## Validation Result

Stage 27A is incomplete until the pasted command output proves that linting and rendering both passed.

## Notes

This stage does not prove runtime installation yet.

Runtime proof belongs to Stage 27B:

- helm install
- rollout status
- pod readiness
- /healthz
- /readyz
- /metrics
- helm upgrade
- helm rollback
- helm uninstall

## Follow-up Fix — PostgreSQL Persistence Toggle

PR #79 review found that setting `postgres.persistence.enabled=false` disabled the PVC but left the PostgreSQL Deployment referencing `claimName: postgres-data`.

Fix:

- Default persistent mode renders a PVC and uses `persistentVolumeClaim`.
- Ephemeral mode renders no PVC and uses `emptyDir: {}`.

Verification commands:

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

Result:

    PASTE OUTPUT HERE

Ephemeral mode checks:

    grep -n 'kind: PersistentVolumeClaim' /tmp/lfcs-helm/rendered-ephemeral.yaml || true
    grep -n 'emptyDir' /tmp/lfcs-helm/rendered-ephemeral.yaml
    grep -n 'claimName: postgres-data' /tmp/lfcs-helm/rendered-ephemeral.yaml || true

Result:

    PASTE OUTPUT HERE

Validation result:

- [ ] Persistent mode renders PVC
- [ ] Persistent mode mounts PVC
- [ ] Ephemeral mode does not render PVC
- [ ] Ephemeral mode uses emptyDir
- [ ] Ephemeral mode does not reference missing claimName
