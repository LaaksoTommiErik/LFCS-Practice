# Security and Secrets Policy

## Purpose

This document describes the current security posture of the LFCS Study Dashboard.

The purpose is not to claim enterprise-grade security. The purpose is to document practical security hygiene for a small self-built DevOps / Observability / Platform portfolio project.

This is a portfolio service, not a production system with real users.

## Current Scope

The current project includes:

- React / Vite frontend
- Express / Node backend
- PostgreSQL persistence
- PostgreSQL-backed session storage
- session-based authentication
- CSRF protection
- Argon2id password hashing
- health and readiness endpoints
- Prometheus metrics
- structured JSON logging
- Docker runtime
- Docker Compose local operations stack
- GitHub Actions CI
- Trivy image scanning
- Terraform-managed AWS EC2 baseline deployment
- local Kubernetes deployment with kind
- Helm chart for the application stack
- Kubernetes Secrets for local/dev-like Kubernetes configuration
- Loki/Alloy centralized Kubernetes log path

## Current Security Controls

| Area | Current control |
|---|---|
| Password storage | Argon2id password hashing |
| Session handling | Express session middleware with PostgreSQL-backed session store |
| CSRF protection | CSRF middleware for state-changing requests |
| HTTP headers | Helmet dependency is present |
| Brute-force reduction | express-rate-limit dependency is present |
| Secrets in Git | `.env` is ignored by `.gitignore` |
| Docker runtime | Docker image runs as non-root `node` user |
| Build verification | GitHub Actions runs install, syntax checks, build, DB-backed smoke tests, Docker build, and Compose endpoint checks |
| Dependency updates | Dependabot checks npm and GitHub Actions dependencies |
| Image scanning | Trivy scans the Docker image in CI as a non-blocking report |
| AWS baseline | SSH restricted to operator public IP `/32`, IMDSv2 required, root EBS encrypted |
| Kubernetes config | non-secret config in ConfigMaps, sensitive local/dev-like values in Kubernetes Secrets |
| Helm chart | local/dev-like Secret template and documented limitations |

## Secrets Policy

Real secrets must not be committed to Git.

Files that must not contain real secrets:

```text
.env
.env.*
local override files
database files
terminal transcripts containing passwords
screenshots containing passwords
kubeconfig files
Terraform variable files containing secrets
cloud credentials
```

The repository may include example or demo values only when they are clearly marked as local/demo values.

The repository includes `.env.example` only as documentation.

## Required Local Environment Variables

Typical local variables include:

```text
PORT
SESSION_SECRET
DATABASE_URL
ADMIN_EMAIL
ADMIN_INITIAL_PASSWORD
GRAFANA_ADMIN_USER
GRAFANA_ADMIN_PASSWORD
```

The exact required variables depend on the runtime path.

## Generate a Session Secret

Use:

```bash
openssl rand -base64 48
```

Example usage:

```bash
cp .env.example .env
nano .env
```

Then replace demo values with local-only generated values.

## Docker Compose Credentials

The Compose stack supports local `.env` overrides.

Defaults in Compose files are demo-only fallbacks. They are acceptable for local portfolio development but must not be used for public deployment.

Production-like deployments should inject secrets through a proper mechanism such as:

- GitHub Actions secrets
- AWS SSM Parameter Store
- AWS Secrets Manager
- Docker secrets
- Kubernetes Secrets
- External Secrets Operator
- sealed-secrets
- ECS task secrets

## Kubernetes and Helm Secrets

The local Kubernetes and Helm paths use Kubernetes Secret objects for local/dev-like validation.

Current limitations:

- secrets are not integrated with a cloud secret manager
- local Helm values may contain demo-only secret values
- no sealed-secrets or External Secrets Operator yet
- no production-grade secret rotation process
- no production cluster is used

Rule:

> Demo values are acceptable for local kind validation. Real credentials are not acceptable in Git.

## AWS Baseline Security

The AWS EC2 baseline demonstrates basic cloud security hygiene:

- SSH ingress restricted to the operator public IP `/32`
- public ingress limited to HTTP port 80 for the dashboard
- EC2 instance metadata service requires IMDSv2
- root EBS volume is encrypted
- Terraform destroy evidence is collected after validation

Current AWS limitations:

- no TLS
- no DNS
- no ALB
- no WAF
- no RDS
- no Secrets Manager integration
- no remote Terraform state
- no multi-AZ design
- no production hardening claim

## Dependency and Image Hygiene

Dependabot is enabled for:

- npm dependencies
- GitHub Actions

GitHub Actions also runs a Trivy image scan after building the Docker image.

The current Trivy scan is non-blocking. This is intentional for the current project stage. A later improvement is to decide which severities should fail CI.

## Current Production-Style Practices

Current production-style practices:

```text
non-root Docker runtime
health/readiness endpoints
PostgreSQL-backed readiness check
CI build and smoke checks
Docker image build verification
Docker Compose endpoint verification
dependency update automation
image vulnerability scanning report
documented secrets policy
AWS baseline ingress restrictions
Kubernetes ConfigMap/Secret separation
Helm release workflow documentation
backup/restore verification
incident drill and postmortem evidence
```

## Current Demo-Grade Practices

Current demo-grade practices:

```text
local Docker Compose credentials unless overridden
local kind cluster only
local/dev-like Kubernetes Secrets
no public TLS deployment
no cloud secret manager
no production identity provider
no external WAF
no external incident management integration
no production Kubernetes cluster
no production PostgreSQL service
no formal vulnerability management SLA
no branch protection policy enforced in repository settings
Grafana local credentials are demo-grade unless overridden
```

## Known Limitations

This project is not production-secure.

Known limitations:

```text
No public TLS deployment yet
No cloud secret manager yet
No production identity provider
No external WAF
No formal vulnerability management SLA
No branch protection policy enforced in repository settings yet
No production-grade secret rotation
No production Kubernetes NetworkPolicy baseline yet
No image signing or provenance workflow yet
No registry promotion workflow yet
```

Backup/restore is no longer a missing control: PostgreSQL backup and restore testing exists and is documented.

SQLite is no longer the current runtime persistence layer: PostgreSQL is the current database.

## Incident and Vulnerability Response

For this portfolio project:

1. Identify the affected dependency, image, configuration, or runtime path.
2. Reproduce the finding locally or in CI.
3. Create a small PR with the fix.
4. Confirm CI and relevant local checks pass.
5. Document the fix in the PR body.
6. If the issue affected a deployed environment, write an incident note or evidence file.
7. Update README or docs if behavior changed.

## Security Review Checklist

Before merging infrastructure or runtime changes:

```text
[ ] No real secrets committed
[ ] .env remains ignored
[ ] Docker image still runs as non-root
[ ] /healthz still works
[ ] /readyz still works and checks PostgreSQL in DB-backed mode
[ ] /metrics still works
[ ] CI passes
[ ] Docker Compose endpoint verification passes if Compose changed
[ ] Helm lint/template passes if chart changed
[ ] Trivy scan reviewed
[ ] README or docs updated if behavior changed
```

## Recommended Next Security Improvements

High-value next improvements:

1. Add CI Helm lint/template checks.
2. Add Kubernetes NetworkPolicy.
3. Add GHCR or ECR image registry workflow.
4. Add image tag/version promotion workflow.
5. Add external secret management path.
6. Add TLS/DNS for the AWS baseline.
7. Decide which Trivy severities should fail CI.
8. Add branch protection rules if not already enabled in repository settings.
9. Add basic SBOM or provenance evidence.
