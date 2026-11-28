# Homepage, authentication and repository workspace

The application opens on a public homepage. Email signup, verification, login, reset and signout use InsForge. The private workspace saves repository inspections behind owner-only Postgres RLS. The benchmark simulator remains a public, separately labeled demonstration backed by the fixed participant workbook.

## Local setup

After `npm install` at the workspace root and `npm ci --prefix frontend`:

```sh
npx -y @insforge/cli link --project-id f1c9b5c3-14a5-40e9-9d7e-8d90f20a044a
node scripts/configure-insforge.mjs
```

This writes the real project URL and public anon key to ignored `frontend/.env.local`. It never exposes the CLI admin key to the frontend. Restart Vite after environment changes. Run `make dev` for the local engine, or configure `BLASTRADIUS_API_URL` in `frontend/.env.insforge.local` and use `make dev-insforge` for the hosted engine.

The SDK resolves absolute API paths from the site origin. Vite sends `/api/auth/*`, `/api/database/records/repository_inspections` and `/functions/inspect-repository` to InsForge before the benchmark `/api` proxy. The FastAPI runtime includes the equivalent narrow same-origin gateway for a built frontend. Refresh cookies stay first-party; access tokens stay in SDK memory. The app confirms server logout before clearing its local session because SDK 1.5.2 otherwise suppresses logout network errors.

## InsForge resources

- Migration: `migrations/20261128060925_repository-workspaces.sql`.
- Table: `public.repository_inspections`, indexed by `(user_id, full_name)`.
- RLS: separate SELECT, INSERT, UPDATE and DELETE policies, each scoped to `auth.uid()`. INSERT/UPDATE check ownership; UPDATE grants do not allow changing owner or repository identity. Anonymous access revoked.
- Function: `inspect-repository`. Source is assembled by `node scripts/build-repository-function.mjs` from `backend/repositories/inspect.mjs` and `handler.mjs`.
- Deploy: `npx -y @insforge/cli functions deploy inspect-repository --file insforge/functions/inspect-repository.js`.
- Email verification and reset currently use six-digit codes. Link flows are handled too. `insforge.toml` lists exact local callback URLs. Add the actual production origin through CLI config before a frontend production deployment.

## Public and private repositories

Paste the repository's `https://github.com/owner/repository` URL. Private repositories require a fine-grained personal access token scoped to that repository with **Contents: read** and any required organization approval. A token can also raise the public GitHub API rate limit. It is submitted only to the authenticated inspection function and GitHub, cleared from the form immediately, and never put in application storage, saved reports or application logs. A reinspection requires entering it again. No persistent GitHub App installation or background synchronization is implemented.

The inspector accepts only github.com repository URLs, constructs fixed api.github.com requests, and rejects redirects. It reads a commit-pinned tree and at most eight package.json / requirements manifests, capped at 128 KB each. It never executes repository code or scripts. It stores package names and dependency kinds, not raw manifests or potentially credential-bearing dependency URLs. It reports truncation and skipped files. Infrastructure signals are file-presence observations, not verified runtime services. Repository reports are **not** vulnerability audits or infrastructure blast-radius predictions.

## Verification and remaining limits

- 34 Python tests and 10 repository/handler tests pass.
- Ten Chrome smoke tests pass: five live benchmark tests and five mocked-platform onboarding tests, including verification gating, reset, restored session, logout, private token clearing, saved reports and 320/390/1280px layouts.
- Live checks: public GitHub sample; private InnoVedam default branch; anonymous function rejection; invalid-login and anonymous table denial through the real gateway. Deployed RLS/grants inspected.
- No real email-verification inbox or two-user authenticated RLS test was exercised. CLI SQL disallows transaction-control statements, so attempted role-switch validation was not treated as proof. A release should complete these two checks with dedicated test accounts.
- SDK 1.5.2 inherits the Zod advisory GHSA-mrhx-c7xc-m3w5 via shared-schemas. npm reports three high entries for this one chain and no compatible fix. Do not claim zero known advisories; a forced Zod major upgrade has not been validated.
- Vite reports an externalized optional Node crypto import from the SDK; the tested browser flows build and run. The Python TestClient reports an existing deprecation warning.
