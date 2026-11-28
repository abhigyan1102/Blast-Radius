# InsForge deployment

The Blast Radius project serves the React app and FastAPI API together on InsForge Custom Compute. FastAPI proxies browser auth and repository requests to the linked InsForge project, so refresh cookies stay on the app origin. The container includes the released participant workbook and uses the same simulation engine as the offline demo.

## Workspace setup

Use a supported Node.js version and run `npm ci` at the workspace root to install the pinned InsForge CLI. The workspace link is in `.insforge/project.json`, which is ignored by Git and contains a project credential. Authenticate through the [InsForge CLI](https://github.com/InsForge/CLI) before linking a new checkout.

```sh
npx -y @insforge/cli@0.2.8 link --project-id f1c9b5c3-14a5-40e9-9d7e-8d90f20a044a
npx -y @insforge/cli@0.2.8 current
```

The Codex project also uses the official `insforge-cli` and `insforge` skills. For a project-only installation:

```sh
npx -y skills add InsForge/insforge-skills --agent codex --skill insforge-cli --skill insforge --yes
```

## Use the hosted backend from the frontend

The current hosted origin is [blastradius-api](https://blastradius-api-f1c9b5c3-14a5-40e9-9d7e-8d90f20a044a.fly.dev/api/health). Set `BLASTRADIUS_API_URL` in `frontend/.env.insforge.local` to this origin or to the replacement reported by `compute list`. Start `make dev-insforge` and open [the local web app](http://127.0.0.1:5173). Vite proxies `/api` to the hosted service. InsForge login and project credentials are handled exclusively by the CLI. Use `make dev` when you need the local backend.

## Operations

Build the app and deploy through the linked project's CLI with Fly's official build helper available on PATH:

```sh
npm ci --prefix frontend
node scripts/configure-insforge.mjs
npm run build --prefix frontend
npx -y @insforge/cli@0.2.8 compute deploy . --name blastradius-api --port 8080 --region iad --scale-to-zero
npx -y @insforge/cli@0.2.8 compute list
```

The Docker build context includes the production frontend bundle, Python runtime files, and the participant workbook. `configure-insforge.mjs` writes the public browser SDK settings to an ignored environment file. The remote auth allowlist includes the hosted `#login` and `#reset` callbacks, recorded in `insforge.toml`.

The hosted service keeps one in-memory result cache. An idle shutdown or restart clears it. Workbook validation is available in the hosted demo. Changing the active workbook is available in local mode. The first request after idle shutdown may need to wait for the machine to start.
