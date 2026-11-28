# BlastRadius engineering instructions

- Build a working, deterministic engineering tool for INNOVEDAM 2026 PS-04.
- Use the participant challenge book and workbook Rules as the authority. Preserve the original dataset and keep jury validation separate.
- Prioritize simulator correctness, evidence, and reproducible offline demonstration. Describe simulation exposure and observed evidence precisely.
- Keep the engine pure, identifiers stable, and sandbox comparisons isolated. Update tests for benchmark behavior changes.
- Update PROGRESS.md after milestones. Run relevant checks before incremental local commits. Preserve teammate changes. Push only with explicit authorization.
- Be direct about defects, unknowns, decisions and measured results. Record actual individual contributions and tool disclosures.

<!-- INSFORGE:START -->
## InsForge backend

This project uses [InsForge](https://insforge.dev): an all-in-one, open-source Postgres-based backend (BaaS) that gives this app a database, authentication, file storage, edge functions, realtime, an AI model gateway, and payments through one platform.

- **Project:** **Blast Radius** (API base `https://w93up4vk.us-east.insforge.app`)
- **Skills:** these InsForge skills are installed for supported coding agents. Reach for them before implementing any InsForge feature instead of guessing the API:
  - `insforge`: app code with the `@insforge/sdk` client (database CRUD, auth, storage, edge functions, realtime, AI, email, and Stripe payments).
  - `insforge-cli`: backend and infrastructure via the `insforge` CLI (projects, SQL, migrations, RLS policies, storage buckets, functions, secrets, payment setup, schedules, deploys).
  - `insforge-debug`: diagnosing failures (SDK/HTTP errors, RLS denials, auth and OAuth issues) and running security or performance audits.
  - `insforge-integrations`: wiring external auth providers (Clerk, Auth0, WorkOS, Better Auth, etc.) for JWT-based RLS, or the OKX x402 payment facilitator.
  - `find-skills`: discovering additional skills on demand.
- **Credentials:** the CLI reads its local link from `.insforge/project.json`. The FastAPI container and Vite proxy use no InsForge credentials. Never hardcode or commit keys.

Key patterns:

- Database inserts take an array: `insert([{ ... }])`.
- Reference users with `auth.users(id)`; use `auth.uid()` in RLS policies.
- For storage uploads, persist both the returned `url` and `key`.
<!-- INSFORGE:END -->
