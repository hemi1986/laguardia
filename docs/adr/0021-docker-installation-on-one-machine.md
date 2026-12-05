---
status: proposed
date: 2026-12-05
---

# 0021 – La Guardia runs as a Docker installation on one machine; Vercel, Neon and AWS S3 are gone

Once accepted, this supersedes the hosting part of `docs/adr/0012-s3-compatible-object-storage.md` (AWS S3 in
Frankfurt for previews and production, credentials through Vercel's OIDC role) and what still held of
`docs/adr/0006-hosting-verified-vercel-pro-neon-private-blob.md` (Vercel in `fra1`, Neon PostgreSQL). ADR 0012's
storage seam, the one S3 adapter, presigned addresses and the bucket's CORS rule hold unchanged.

## Context and Problem
The Vercel project was on Hobby, and the user will buy neither Vercel Pro nor Neon (user, 2026-11-01). On 2026-12-05
Git deployments were turned off (PR #242: "ich brauch vercel nimmer"), and the user decided to run "alles einfach
lokal erstmal": La Guardia in Docker on their own machine, reached only from that machine, starting with empty data
(no migration from Neon or AWS S3). Two parts of the code still depended on Vercel: the database pool
(`attachDatabasePool` from `@vercel/functions`) and the S3 credentials of production (`awsCredentialsProvider` from
`@vercel/functions/oidc`, an IAM role assumed with Vercel's OIDC token). Server code derived its own address from
`VERCEL_ENV`, `VERCEL_URL` and `VERCEL_PROJECT_PRODUCTION_URL`.

## Decision
1. **One Docker installation**, `docker-compose.app.yml` (project `laguardia-app`): PostgreSQL with pgvector (ADR 0003,
   ADR 0014 – the image of development), SeaweedFS as the S3 store (ADR 0012 – the image of development), a one-off
   migration step, and the app from the `Dockerfile` – Next.js' standalone output (`output: "standalone"`) running as
   an unprivileged user. Its volumes, ports (`127.0.0.1:8080` for the app, `127.0.0.1:8334` for the store) and
   secrets (`.env.app`, template `.env.app.example`) are its own, so development (`docker-compose.yml`, `npm run dev`,
   the tests) never touches the installation's data. Every port is bound to `127.0.0.1`.
2. **No Vercel package.** The pool is a plain `pg` pool per server process. S3 credentials are keys only
   (`S3_ACCESS_KEY_ID` / `S3_SECRET_ACCESS_KEY`); the role path is removed. The installation's SeaweedFS gets one
   identity whose keys come from `.env.app` instead of the fixed development identity in the repository.
3. **The browser's address of the store** may differ from the server's: `S3_PUBLIC_ENDPOINT`
   (`http://localhost:8334`) is what presigned addresses and the content security policy use, while the server talks
   to `S3_ENDPOINT` (`http://seaweedfs:8333`). Without it both are `S3_ENDPOINT`, as in development.
4. **Own addresses come from the installation's settings**, never from a provider: `BETTER_AUTH_URL` is La Guardia's
   origin (login, the own hosts web fetching refuses); the AI worker calls itself at `AI_WORK_ORIGIN` or
   `http://localhost:$PORT`. The guard that keeps OpenRouter's key from another host (`OPENROUTER_BASE_URL` ignored)
   holds for every production build (`NODE_ENV=production`) instead of only on Vercel production.

## Consequences
- **Operating is the user's job now**: backups (database dump and the store's volume), updates of the images and of
  La Guardia itself – `docs/operations/docker-installation.md`. This departs from the vision's "no self-operated
  servers or backups" (`docs/product/vision.md`, Constraints); the user chose it. ADR 0003 asked to revisit SQLite for a
  single self-managed server: PostgreSQL stays, because the AI index lives in pgvector (ADR 0014) and development
  already runs the same PostgreSQL in Docker.
- **Only this machine** reaches it, over plain `http://localhost` – the session cookie is not `Secure`, which browsers
  accept on localhost. Phones in the museum, QR stickers (`QR_DOMAIN`, ST-060) and HTTPS need a follow-up decision
  (a reverse proxy with a certificate and an address other devices can reach).
- **AI work** no longer has a 300-second limit around it (`maxDuration` only counts on Vercel): the installation sets
  the budget per run to 3600 s (`AI_WORK_BUDGET_SECONDS`, ADR 0015), so a long PDF is no longer cut off after one run.
  The code's default of 250 and the literal `maxDuration` stay until someone changes them on purpose.
- Still in the repository for now: `vercel.json` (`git.deploymentEnabled: false` – it keeps Git deployments off as long
  as the Vercel project exists), the browser tests' deployment-protection bypass (`e2e/fixtures.ts`, unused without
  `BASE_URL`) and Sentry/Better Stack from ADR 0008, which are not set up for the installation.
