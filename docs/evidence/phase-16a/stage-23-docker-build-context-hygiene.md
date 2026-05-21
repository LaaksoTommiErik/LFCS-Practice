# Stage 23 — Docker Build Context Hygiene

## Layer

Docker / container / repository hygiene

## Goal

Reduce Docker build context size so Docker does not send unnecessary local files, Terraform cache, backup artifacts, secret-like files, or generated evidence media into image builds.

## Operational finding addressed

During Stage 22, Docker build output showed:

    transferring context: 891.04MB

That was too large for this project.

## Diagnosis

Local disk inspection showed:

    850M ./infra/aws
    854M .

After excluding the Terraform cache path:

    infra/aws/.terraform

the effective source tree size dropped to:

    4.7M .

Interpretation:

    The Docker build context bloat was caused by local Terraform provider/cache artifacts under infra/aws/.terraform.
    These files are local tooling cache and are not required for building the LFCS Dashboard container image.

## Files changed

    .dockerignore

## Docker build verification

Command:

    docker build --no-cache -t lfcs-dashboard:context-test .

Observed Docker build context:

    #6 transferring context: 626.99kB 0.1s done

Observed final build result:

    #22 exporting to image
    #22 naming to docker.io/library/lfcs-dashboard:context-test 0.0s done

Status:

    Passed

## Container startup smoke test

Command:

    docker run -d --name lfcs-context-test -p 3009:3000 -e DATABASE_URL='postgresql://lfcs:fake-password@postgres-does-not-exist:5432/lfcs_dashboard' -e DB_INIT_RETRIES=1 -e DB_INIT_RETRY_DELAY_MS=100 -e SESSION_SECRET='test-session-secret' lfcs-dashboard:context-test

Expected result:

    The container starts the app entrypoint, attempts database initialization once, logs database_init_failed, then exits clearly.

Observed result:

    
    > lfcs-study-dashboard@0.0.0 start
    > node server.js
    
    ◇ injected env (0) from .env // tip: ⌘ override existing { override: true }
    {"ts":"2026-05-21T12:42:06.485Z","level":"warn","event":"database_init_failed","attempt":1,"max_attempts":1,"retry_delay_ms":0,"error_code":"ENOTFOUND","error_message":"getaddrinfo ENOTFOUND postgres-does-not-exist"}
    file:///app/src/server/db.js:111
      throw new Error(`Database initialization failed after ${maxAttempts} attempts: ${lastError?.message || 'unknown error'}`)
            ^
    
    Error: Database initialization failed after 1 attempts: getaddrinfo ENOTFOUND postgres-does-not-exist
        at initDb (file:///app/src/server/db.js:111:9)
        at process.processTicksAndRejections (node:internal/process/task_queues:103:5)
        at async file:///app/server.js:33:1
    
    Node.js v22.22.3
    npm notice
    npm notice New major version of npm available! 10.9.8 -> 11.15.0
    npm notice Changelog: https://github.com/npm/cli/releases/tag/v11.15.0
    npm notice To update run: npm install -g npm@11.15.0
    npm notice

Status:

    Passed

## Result

Complete.

The Docker build context was reduced from the previous 891.04MB by excluding local Terraform cache, state-like files, backup artifacts, kind temp artifacts, generated media, logs, editor files, and secret-like files from the Docker build context.

## Security note

The updated .dockerignore excludes common local secret, state, backup, cache, and generated artifact patterns from Docker build context.

This does not replace Git secret scanning, dependency scanning, image scanning, SBOM generation, registry workflow, or full supply-chain security. It only controls what Docker receives during image build.
