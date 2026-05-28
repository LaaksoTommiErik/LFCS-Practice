# GHCR Image Publishing Runbook

This runbook documents how the LFCS Study Dashboard Docker image is built and published to GitHub Container Registry.

## Scope

The GHCR workflow publishes the application Docker image as a release artifact for the repository.

The workflow is intentionally limited to image publishing. It does not deploy the image to Kubernetes or update the Helm chart automatically.

## Workflow

Workflow file:

```text
.github/workflows/ghcr-publish.yml
```

Container image:

```text
ghcr.io/laaksotommierik/lfcs-practice-dashboard
```

## Trigger behavior

| Trigger | Behavior |
|---|---|
| Pull request to `main` | Builds the Docker image but does not push it |
| Push to `main` | Builds and pushes the Docker image |
| Push tag matching `v*` | Builds and pushes versioned image tags |
| Manual `workflow_dispatch` | Builds and pushes from the selected ref |

## Tagging behavior

The workflow uses `docker/metadata-action` to generate image tags.

Expected tag types include:

| Tag type | Example | Purpose |
|---|---|---|
| Default branch latest | `latest` | Latest image from `main` |
| Branch | `main` | Branch-identifiable image |
| Pull request | `pr-123` | PR build validation tag, not pushed |
| Semantic version | `1.2.3` | Versioned release tag from Git tag |
| Major/minor | `1.2` | Minor release line tag |
| Commit SHA | `sha-abcdef1` | Immutable commit-identifiable image |

## Authentication

The workflow authenticates to GitHub Container Registry using:

```text
secrets.GITHUB_TOKEN
```

Required workflow permissions:

```yaml
permissions:
  contents: read
  packages: write
```

No personal access token is required for the normal same-repository GHCR publish path.

## Validation

After merging a workflow change or pushing to `main`, verify:

1. The `Publish Docker image to GHCR` workflow completes successfully.
2. The workflow summary shows generated image tags.
3. The repository package exists under GitHub Packages.
4. The image can be pulled with Docker if package visibility and permissions allow it.

Example pull command:

```bash
docker pull ghcr.io/laaksotommierik/lfcs-practice-dashboard:latest
```

Example inspection command:

```bash
docker image inspect ghcr.io/laaksotommierik/lfcs-practice-dashboard:latest
```

## Current limitation

The Helm chart still defaults to the local kind-oriented image values:

```yaml
app:
  image:
    repository: lfcs-dashboard
    tag: kind
```

A later stage should update the Helm release workflow so it can consume the GHCR image explicitly, for example:

```bash
helm upgrade --install lfcs-dashboard charts/lfcs-dashboard \
  --namespace lfcs-dashboard \
  --set app.image.repository=ghcr.io/laaksotommierik/lfcs-practice-dashboard \
  --set app.image.tag=latest
```

Do not claim that Kubernetes deployment consumes GHCR by default until that path is tested and documented.
