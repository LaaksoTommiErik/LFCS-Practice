# Stage 27B — Helm Runtime Validation

## Scope

This stage validates that the LFCS Dashboard Helm chart can run the application stack in Kubernetes.

Validated workflow:

- Existing kind cluster reuse
- Docker image build
- Manual image archive creation
- kind image archive load
- Helm lint
- Helm template
- Helm install
- PostgreSQL rollout
- LFCS Dashboard rollout
- /healthz verification
- /readyz verification with database ok
- /metrics verification
- smoke test through Kubernetes Service port-forward
- Helm upgrade
- Helm rollback
- Helm uninstall

Namespace used:

    lfcs-dashboard-helm

## Runtime Note — Existing kind Cluster

Initial cluster creation was attempted with:

    kind create cluster \
      --name lfcs-dashboard \
      --config k8s/kind/lfcs-dashboard-kind.yaml

Result:

    ERROR: failed to create cluster: node(s) already exist for a cluster with the name "lfcs-dashboard"

This was not a failure for Stage 27B. It confirmed that the expected kind cluster already existed.

Cluster verification:

    kubectl config current-context
    kubectl get nodes

Result:

    kind-lfcs-dashboard
    NAME                           STATUS   ROLES           AGE   VERSION
    lfcs-dashboard-control-plane   Ready    control-plane   9d    v1.35.0

Conclusion:

    The existing kind cluster was reused for Helm runtime validation.

## Image Build and Load

Image build command:

    docker build -t lfcs-dashboard:kind .

Result:

    Docker build completed successfully and tagged the image as:

        docker.io/library/lfcs-dashboard:kind

Initial kind image load command:

    kind load docker-image lfcs-dashboard:kind --name lfcs-dashboard

Initial result:

    Image: "lfcs-dashboard:kind" with ID "sha256:6f880d4d065661880790140e7eec41c887726c2f21f7c8067cc0b01978b9aa71" not yet present on node "lfcs-dashboard-control-plane", loading...
    ERROR: command "docker save -o /tmp/images-tar4093804236/images.tar lfcs-dashboard:kind" failed with error: exit status 1
    Command Output: failed to save image: invalid output path: stat /tmp/images-tar4093804236: no such file or directory

Diagnosis:

    The image build was valid, but kind failed while trying to export the image through a generated /tmp archive path.

Resolution:

    The image was manually saved under the user's home directory and loaded into kind from that archive.

Commands:

    mkdir -p "$HOME/lfcs-kind-images"
    rm -f "$HOME/lfcs-kind-images/lfcs-dashboard-kind.tar"
    docker save lfcs-dashboard:kind -o "$HOME/lfcs-kind-images/lfcs-dashboard-kind.tar"
    ls -lh "$HOME/lfcs-kind-images/lfcs-dashboard-kind.tar"
    kind load image-archive "$HOME/lfcs-kind-images/lfcs-dashboard-kind.tar" --name lfcs-dashboard
    docker exec lfcs-dashboard-control-plane crictl images | grep lfcs-dashboard

Result:

    -rw------- 1 tommi tommi 99M May 27 19:24 /home/tommi/lfcs-kind-images/lfcs-dashboard-kind.tar
    docker.io/library/lfcs-dashboard                kind                                    f62e1dc17d716       104MB

Conclusion:

    The LFCS Dashboard image was successfully built, archived, loaded into the kind cluster, and verified inside the kind node runtime.

## Helm Lint and Template

Commands:

    mkdir -p "$HOME/lfcs-helm"

    helm lint charts/lfcs-dashboard

    helm template lfcs-dashboard charts/lfcs-dashboard \
      --namespace lfcs-dashboard-helm \
      --set namespace.name=lfcs-dashboard-helm \
      > "$HOME/lfcs-helm/stage-27b-rendered.yaml"

    grep -n '^kind:' "$HOME/lfcs-helm/stage-27b-rendered.yaml"
    grep -n 'namespace: lfcs-dashboard-helm' "$HOME/lfcs-helm/stage-27b-rendered.yaml"
    grep -n 'image: "lfcs-dashboard:kind"' "$HOME/lfcs-helm/stage-27b-rendered.yaml"
    grep -n 'DATABASE_URL' "$HOME/lfcs-helm/stage-27b-rendered.yaml"

Result:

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
    19:  namespace: lfcs-dashboard-helm
    38:  namespace: lfcs-dashboard-helm
    58:  namespace: lfcs-dashboard-helm
    78:  namespace: lfcs-dashboard-helm
    105:  namespace: lfcs-dashboard-helm
    128:  namespace: lfcs-dashboard-helm
    237:  namespace: lfcs-dashboard-helm
    149:          image: "lfcs-dashboard:kind"
    195:            - name: DATABASE_URL

Conclusion:

    Helm lint passed and the chart rendered the expected Kubernetes resources for the lfcs-dashboard-helm namespace.

## Helm Install Namespace Issue

Initial install command:

    helm install lfcs-dashboard charts/lfcs-dashboard \
      --namespace lfcs-dashboard-helm \
      --set namespace.name=lfcs-dashboard-helm

Initial result:

    Error: INSTALLATION FAILED: create: failed to create: namespaces "lfcs-dashboard-helm" not found

Diagnosis:

    Helm could render the Namespace manifest, but Helm also needs the release namespace to exist before it can store release metadata in that namespace.

Invalid retry:

    sudo helm install lfcs-dashboard charts/lfcs-dashboard \
      --namespace lfcs-dashboard-helm \
      --set namespace.name=lfcs-dashboard-helm

Invalid retry result:

    level=ERROR msg="cluster reachability check failed: kubernetes cluster unreachable: Get \"http://localhost:8080/version\": dial tcp [::1]:8080: connect: connection refused"
    Error: INSTALLATION FAILED: cluster reachability check failed: kubernetes cluster unreachable: Get "http://localhost:8080/version": dial tcp [::1]:8080: connect: connection refused

Diagnosis:

    The sudo retry was invalid because root did not use the normal user's kubeconfig. Helm attempted to contact the default localhost:8080 Kubernetes endpoint.

Resolution:

    The release was installed with Helm creating the namespace and the chart Namespace template disabled for this runtime install.

Correct install command:

    helm install lfcs-dashboard charts/lfcs-dashboard \
      --namespace lfcs-dashboard-helm \
      --create-namespace \
      --set namespace.create=false \
      --set namespace.name=lfcs-dashboard-helm

Conclusion:

    The namespace issue was a Helm release-namespace behavior issue, not an application or Kubernetes workload failure.
    The correct operational rule is: do not use sudo for helm/kubectl in this local user kubeconfig workflow.

## Kubernetes Rollout

Commands:

    kubectl get all -n lfcs-dashboard-helm
    kubectl get pvc -n lfcs-dashboard-helm
    kubectl get secret,configmap -n lfcs-dashboard-helm

Result:

    NAME                                  READY   STATUS    RESTARTS   AGE
    pod/lfcs-dashboard-6bb5f6854c-7qzv8   1/1     Running   0          5m
    pod/postgres-fdd894567-8vq24          1/1     Running   0          5m

    NAME                     TYPE        CLUSTER-IP    EXTERNAL-IP   PORT(S)    AGE
    service/lfcs-dashboard   ClusterIP   10.96.90.98   <none>        3000/TCP   5m
    service/postgres         ClusterIP   10.96.167.8   <none>        5432/TCP   5m

    NAME                             READY   UP-TO-DATE   AVAILABLE   AGE
    deployment.apps/lfcs-dashboard   1/1     1            1           5m
    deployment.apps/postgres         1/1     1            1           5m

    NAME                                        DESIRED   CURRENT   READY   AGE
    replicaset.apps/lfcs-dashboard-6bb5f6854c   1         1         1       5m
    replicaset.apps/postgres-fdd894567          1         1         1       5m

    NAME            STATUS   VOLUME                                     CAPACITY   ACCESS MODES   STORAGECLASS   VOLUMEATTRIBUTESCLASS   AGE
    postgres-data   Bound    pvc-f2d471f5-aab6-4a50-b4cc-432761d08a81   1Gi        RWO            standard       <unset>                 5m

    NAME                                          TYPE                 DATA   AGE
    secret/lfcs-dashboard-secret                  Opaque               3      5m
    secret/sh.helm.release.v1.lfcs-dashboard.v1   helm.sh/release.v1   1      5m

    NAME                              DATA   AGE
    configmap/kube-root-ca.crt        1      5m
    configmap/lfcs-dashboard-config   5      5m

Commands:

    kubectl -n lfcs-dashboard-helm rollout status deployment/postgres --timeout=180s
    kubectl -n lfcs-dashboard-helm rollout status deployment/lfcs-dashboard --timeout=180s
    kubectl get pods -n lfcs-dashboard-helm -o wide

Result:

    deployment "postgres" successfully rolled out
    deployment "lfcs-dashboard" successfully rolled out

    NAME                              READY   STATUS    RESTARTS   AGE    IP            NODE                           NOMINATED NODE   READINESS GATES
    lfcs-dashboard-6bb5f6854c-7qzv8   1/1     Running   0          5m7s   10.244.0.13   lfcs-dashboard-control-plane   <none>           <none>
    postgres-fdd894567-8vq24          1/1     Running   0          5m7s   10.244.0.15   lfcs-dashboard-control-plane   <none>           <none>

Conclusion:

    Helm successfully installed the LFCS Dashboard application stack into Kubernetes.
    PostgreSQL rolled out successfully.
    The application rolled out successfully.
    Both pods reached 1/1 Running with zero restarts.
    The PostgreSQL PVC was Bound.

## Runtime Endpoint Verification

Port-forward command:

    kubectl -n lfcs-dashboard-helm port-forward svc/lfcs-dashboard 13000:3000

Endpoint verification commands:

    curl -fsS http://127.0.0.1:13000/healthz
    echo

    curl -fsS http://127.0.0.1:13000/readyz
    echo

    curl -fsS http://127.0.0.1:13000/metrics | head -n 20

Result:

    {"ok":true,"service":"lfcs-study-dashboard","status":"healthy"}
    {"ok":true,"service":"lfcs-study-dashboard","status":"ready","checks":{"database":"ok"}}
    # HELP lfcs_dashboard_process_cpu_user_seconds_total Total user CPU time spent in seconds.
    # TYPE lfcs_dashboard_process_cpu_user_seconds_total counter
    lfcs_dashboard_process_cpu_user_seconds_total 1.133298

    # HELP lfcs_dashboard_process_cpu_system_seconds_total Total system CPU time spent in seconds.
    # TYPE lfcs_dashboard_process_cpu_system_seconds_total counter
    lfcs_dashboard_process_cpu_system_seconds_total 0.511095

    # HELP lfcs_dashboard_process_cpu_seconds_total Total user and system CPU time spent in seconds.
    # TYPE lfcs_dashboard_process_cpu_seconds_total counter
    lfcs_dashboard_process_cpu_seconds_total 1.644393

    # HELP lfcs_dashboard_process_start_time_seconds Start time of the process since unix epoch in seconds.
    # TYPE lfcs_dashboard_process_start_time_seconds gauge
    lfcs_dashboard_process_start_time_seconds 1779899418

    # HELP lfcs_dashboard_process_resident_memory_bytes Resident memory size in bytes.
    # TYPE lfcs_dashboard_process_resident_memory_bytes gauge
    lfcs_dashboard_process_resident_memory_bytes 46223360

Smoke test command:

    bash scripts/smoke-test.sh http://127.0.0.1:13000

Smoke test result:

    Running LFCS Study Dashboard smoke test
    Base URL: http://127.0.0.1:13000

    === Frontend root ===
    URL: http://127.0.0.1:13000/
    HTTP status: 200
    Result: OK

    === Health endpoint ===
    URL: http://127.0.0.1:13000/healthz
    HTTP status: 200
    Expected content: healthy
    Result: OK

    === Readiness endpoint ===
    URL: http://127.0.0.1:13000/readyz
    HTTP status: 200
    Expected content: ready
    Result: OK

    === Metrics endpoint ===
    URL: http://127.0.0.1:13000/metrics
    HTTP status: 200
    Result: OK

    === Metrics content ===
    URL: http://127.0.0.1:13000/metrics
    HTTP status: 200
    Expected content: lfcs_dashboard_http_requests_total
    Result: OK

    Smoke test result: OK

Conclusion:

    The Helm-installed LFCS Dashboard release served the frontend, health endpoint, readiness endpoint, and Prometheus metrics endpoint successfully through a Kubernetes Service port-forward.
    /healthz returned healthy.
    /readyz returned ready with database ok.
    /metrics exposed Prometheus-compatible metrics.
    The smoke test passed against the Helm release.

## Helm Upgrade

Upgrade command:

    helm upgrade lfcs-dashboard charts/lfcs-dashboard \
      --namespace lfcs-dashboard-helm \
      --set namespace.create=false \
      --set namespace.name=lfcs-dashboard-helm \
      --set app.env.dbInitRetryDelayMs="1500"

Verification commands:

    helm history lfcs-dashboard -n lfcs-dashboard-helm

    kubectl -n lfcs-dashboard-helm rollout status deployment/lfcs-dashboard --timeout=180s

    kubectl -n lfcs-dashboard-helm get deployment lfcs-dashboard -o yaml | grep -A2 DB_INIT_RETRY_DELAY_MS

Result:

    REVISION    UPDATED                     STATUS       CHART                  APP VERSION    DESCRIPTION
    1           Wed May 27 19:30:14 2026    superseded   lfcs-dashboard-0.1.0   0.1.0          Install complete
    2           Wed May 27 19:41:19 2026    deployed     lfcs-dashboard-0.1.0   0.1.0          Upgrade complete

    Waiting for deployment "lfcs-dashboard" rollout to finish: 1 old replicas are pending termination...
    Waiting for deployment "lfcs-dashboard" rollout to finish: 1 old replicas are pending termination...
    deployment "lfcs-dashboard" successfully rolled out

            - name: DB_INIT_RETRY_DELAY_MS
              value: "1500"
            - name: ENABLE_HTTPS

Conclusion:

    Helm upgrade created revision 2.
    Revision 1 was superseded.
    Revision 2 became the deployed release.
    The application Deployment rolled out successfully after the upgrade.
    The upgraded value DB_INIT_RETRY_DELAY_MS=1500 appeared in the Kubernetes Deployment.

## Helm Rollback

Rollback command:

    helm rollback lfcs-dashboard 1 -n lfcs-dashboard-helm

Result:

    Rollback was a success! Happy Helming!

Verification commands:

    helm history lfcs-dashboard -n lfcs-dashboard-helm

    kubectl -n lfcs-dashboard-helm rollout status deployment/lfcs-dashboard --timeout=180s

    kubectl -n lfcs-dashboard-helm get deployment lfcs-dashboard -o yaml | grep -A2 DB_INIT_RETRY_DELAY_MS

Result:

    REVISION    UPDATED                     STATUS       CHART                  APP VERSION    DESCRIPTION
    1           Wed May 27 19:30:14 2026    superseded   lfcs-dashboard-0.1.0   0.1.0          Install complete
    2           Wed May 27 19:41:19 2026    superseded   lfcs-dashboard-0.1.0   0.1.0          Upgrade complete
    3           Wed May 27 19:42:33 2026    deployed     lfcs-dashboard-0.1.0   0.1.0          Rollback to 1

    deployment "lfcs-dashboard" successfully rolled out

            - name: DB_INIT_RETRY_DELAY_MS
              value: "2000"
            - name: ENABLE_HTTPS

Post-rollback smoke test command:

    bash scripts/smoke-test.sh http://127.0.0.1:13000

Post-rollback smoke test result:

    Running LFCS Study Dashboard smoke test
    Base URL: http://127.0.0.1:13000

    === Frontend root ===
    URL: http://127.0.0.1:13000/
    HTTP status: 200
    Result: OK

    === Health endpoint ===
    URL: http://127.0.0.1:13000/healthz
    HTTP status: 200
    Expected content: healthy
    Result: OK

    === Readiness endpoint ===
    URL: http://127.0.0.1:13000/readyz
    HTTP status: 200
    Expected content: ready
    Result: OK

    === Metrics endpoint ===
    URL: http://127.0.0.1:13000/metrics
    HTTP status: 200
    Result: OK

    === Metrics content ===
    URL: http://127.0.0.1:13000/metrics
    HTTP status: 200
    Expected content: lfcs_dashboard_http_requests_total
    Result: OK

    Smoke test result: OK

Conclusion:

    Helm rollback succeeded.
    Helm created revision 3 as the deployed rollback revision.
    The application Deployment rolled out successfully after rollback.
    The changed value DB_INIT_RETRY_DELAY_MS returned from 1500 to the default 2000.
    The smoke test passed after rollback.

## Helm Uninstall

Before uninstall, the port-forward session was stopped with Ctrl+C.

Uninstall command:

    helm uninstall lfcs-dashboard -n lfcs-dashboard-helm

Result:

    release "lfcs-dashboard" uninstalled

Verification commands:

    helm list -n lfcs-dashboard-helm

    kubectl get all -n lfcs-dashboard-helm
    kubectl get pvc -n lfcs-dashboard-helm
    kubectl get secret,configmap -n lfcs-dashboard-helm

Result:

    NAME    NAMESPACE    REVISION    UPDATED    STATUS    CHART    APP VERSION

    No resources found in lfcs-dashboard-helm namespace.
    No resources found in lfcs-dashboard-helm namespace.

    NAME                         DATA   AGE
    configmap/kube-root-ca.crt   1      15m

Conclusion:

    Helm uninstall removed the LFCS Dashboard release.
    No application Pods, Deployments, Services, Secrets, or PVCs remained.
    The only remaining object was kube-root-ca.crt, which is automatically maintained by Kubernetes for the namespace.

## Validation Checklist

- [x] Existing kind cluster was reused
- [x] Docker image built successfully
- [x] Docker image archive was created under the home directory
- [x] Docker image loaded into kind with kind load image-archive
- [x] Image was verified inside the kind node runtime
- [x] Helm lint passed
- [x] Helm template rendered expected resources
- [x] Helm install succeeded
- [x] PostgreSQL Deployment rolled out
- [x] LFCS Dashboard Deployment rolled out
- [x] PostgreSQL PVC was Bound
- [x] /healthz returned healthy
- [x] /readyz returned ready with database ok
- [x] /metrics returned Prometheus metrics
- [x] smoke test passed through port-forward
- [x] Helm upgrade created a new revision
- [x] upgraded value appeared in rendered Deployment
- [x] Helm rollback succeeded
- [x] rolled-back value returned to default
- [x] post-rollback smoke test passed
- [x] Helm uninstall removed the release
- [x] no application Pods, Deployments, Services, Secrets, or PVCs remained after uninstall

## Validation Result

Stage 27B passed.

The LFCS Dashboard Helm chart was validated as a working runtime deployment path in local Kubernetes using kind.
