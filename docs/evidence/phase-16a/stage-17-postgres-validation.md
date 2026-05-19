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

## Captured Verification Output


### Date

    2026-05-19T15:20:25+03:00

### Branch

    main

### Git status

     M docs/evidence/phase-16a/stage-17-postgres-validation.md

### Kubernetes Context

    $ kubectl config current-context
    kind-lfcs-dashboard

### Kubernetes Nodes

    $ kubectl get nodes
    NAME                           STATUS   ROLES           AGE   VERSION
    lfcs-dashboard-control-plane   Ready    control-plane   21h   v1.35.0

### Namespace

    $ kubectl get namespace lfcs-dashboard --show-labels
    NAME             STATUS   AGE   LABELS
    lfcs-dashboard   Active   21h   app.kubernetes.io/name=lfcs-dashboard,app.kubernetes.io/part-of=lfcs-dashboard,kubernetes.io/metadata.name=lfcs-dashboard

### Secret Presence

    $ kubectl get secret lfcs-dashboard-secret -n lfcs-dashboard
    NAME                    TYPE     DATA   AGE
    lfcs-dashboard-secret   Opaque   3      72m

### PersistentVolumeClaim

    $ kubectl get pvc -n lfcs-dashboard
    NAME            STATUS   VOLUME                                     CAPACITY   ACCESS MODES   STORAGECLASS   VOLUMEATTRIBUTESCLASS   AGE
    postgres-data   Bound    pvc-1ba0f345-479d-41de-b694-89855b950c65   1Gi        RWO            standard       <unset>                 71m

### PostgreSQL Rollout

    $ kubectl rollout status deployment/postgres -n lfcs-dashboard
    deployment "postgres" successfully rolled out

### PostgreSQL Pod

    $ kubectl get pods -n lfcs-dashboard -l app.kubernetes.io/component=postgres
    NAME                       READY   STATUS    RESTARTS       AGE
    postgres-fdd894567-t7vsr   1/1     Running   1 (105s ago)   71m

### PostgreSQL Service

    $ kubectl get svc -n lfcs-dashboard
    NAME       TYPE        CLUSTER-IP     EXTERNAL-IP   PORT(S)    AGE
    postgres   ClusterIP   10.96.48.247   <none>        5432/TCP   69m

### Namespace Resources

    $ kubectl get all -n lfcs-dashboard
    NAME                           READY   STATUS    RESTARTS       AGE
    pod/postgres-fdd894567-t7vsr   1/1     Running   1 (105s ago)   71m
    
    NAME               TYPE        CLUSTER-IP     EXTERNAL-IP   PORT(S)    AGE
    service/postgres   ClusterIP   10.96.48.247   <none>        5432/TCP   69m
    
    NAME                       READY   UP-TO-DATE   AVAILABLE   AGE
    deployment.apps/postgres   1/1     1            1           71m
    
    NAME                                 DESIRED   CURRENT   READY   AGE
    replicaset.apps/postgres-fdd894567   1         1         1       71m

### In-Cluster PostgreSQL Connection Test

    $ kubectl run postgres-client -n lfcs-dashboard --rm -i --restart=Never --image=postgres:16-alpine --env=PGPASSWORD=<redacted> -- psql -h postgres -U lfcs -d lfcs_dashboard -c "SELECT current_database(), current_user;"
     current_database | current_user 
    ------------------+--------------
     lfcs_dashboard   | lfcs
    (1 row)
    
    pod "postgres-client" deleted from lfcs-dashboard namespace

## Result

PostgreSQL deployed successfully in the local kind cluster.

## Limitations

- This is a single-replica local PostgreSQL deployment.
- It does not prove production-grade database operations.
- It does not include backup, restore, failover, TLS, network policies, or managed secrets.
- It is suitable Kubernetes learning and portfolio evidence, not production database architecture.
