# AI work in the background – `AI_WORK_SECRET` and the run budget

Indexing files for AI and writing AI assessments run in the background (`docs/adr/0015-background-ai-work-with-state-in-the-database.md`,
ST-112). The server starts a run by calling its own worker route `/api/ai-work`; the route accepts only calls that carry
the **worker secret**. About 5 minutes per environment.

There is **no scheduled job** (no cron) and **no automatic retry**. A run is started only after something made work:
a change to the AI settings (not a save that changes nothing, not removing the key), requesting an AI assessment,
attaching a file, „Erneut versuchen“ – or a page that sees a piece of work whose hold ran out (the defect page, the form
„KI“). To start a run by hand when work waits with no hold behind it, type the key again: that always counts as a change. A run that has more work than its budget calls the worker
route again before it ends, so a long queue is a chain of runs.

## `AI_WORK_SECRET` – create it

```sh
openssl rand -base64 32
```

At least 32 characters; one value per environment – never the same value twice:

| Environment | Where |
|---|---|
| Local (`npm run dev`) | `.env.development.local` (`AI_WORK_SECRET=…`, see `.env.example`) |
| Local browser tests | nothing to do – `scripts/e2e-server.ts` sets a fixed secret and its own address |
| The Docker installation | `.env.app` (`AI_WORK_SECRET=…`, see `.env.app.example` and `docs/operations/docker-installation.md`) – a value of its own; `npm run app:up` restarts the app with it |

The secret never leaves the server: pages, links and the browser never see it. Never put it in a chat, a ticket or a
commit.

## Where the server calls itself

From its own environment, never from a request: `AI_WORK_ORIGIN` when set, otherwise `http://localhost:$PORT` (3000) –
the dev server, the browser tests' server and the Docker container all answer themselves there (ADR 0021).

## `AI_WORK_BUDGET_SECONDS` – the run budget

How long a run may take new work, in whole seconds. A piece of work already started is finished, never stored in part;
the hold on a piece lasts **twice the budget**, so a run never outlives its own hold.

| Where | Value |
|---|---|
| Local (`npm run dev`) | leave it unset – the default is **250** |
| The Docker installation | **3600** – `docker-compose.app.yml` sets it; `AI_WORK_BUDGET_SECONDS` in `.env.app` overrides it |

The route's `maxDuration` of 300 s only ever counted on Vercel. With 250 s a PDF that needs more than one run (more than
about 280 pages, ST-105) is cut off with its run and, once its hold has run out, fails as *broken off* („abgebrochen“);
it is tried again only by hand. Stopping the installation (`npm run app:down`) while a run is busy breaks it off the
same way.

## When something is missing or goes wrong

- **`AI_WORK_SECRET` missing (or shorter than 32 characters):** no run starts – the start is skipped and logged
  (`AI work: AI_WORK_SECRET is not set`), and the worker route refuses every call. Requested AI assessments stay „wird
  geschrieben“, files stay waiting. Set the secret and restart the app (`npm run app:up` for the Docker installation); the next start (any of the triggers above) takes all
  of it.
- **A call of the worker route fails** (a deployment in between, the route not reachable): the chain stops and is
  logged (`AI work: the worker route …`). Nothing is lost – what was not taken stays waiting for the next start.
- **A run is cut off** (a crash, a deployment, the time limit): the pieces it held fail as *broken off* once their hold
  has run out – noticed by the next run, whatever starts it. A run cut off never calls the worker route for the rest of
  the queue, so that rest waits for the next start too. A technician taps „Erneut versuchen“ on the file; a team
  member requests a new AI assessment.
- **A crafted file can use a run's whole budget.** A PDF with a very high page count, or one whose pages carry megabytes
  of text, keeps the worker busy until its run's budget is used up (D1); with the installation's 3600 s that takes
  long, with the default 250 s the file then fails as *broken off* and each retry costs again. This is the same limit as a genuine 568-page manual and not a
  separate cap – a ceiling would stop that manual on a server of its own.

## PDFs and page images

Indexing a PDF (ST-106) parses it with `pdfjs-dist` and renders each page with `@napi-rs/canvas` – both kept as server
packages of their own (`next.config.ts`). pdfjs' **wasm** decoders (JBIG2, JPEG 2000), **ICC** profiles, standard fonts
and CMaps are traced into the worker route and so into the Docker image's standalone output; without them a scanned page
renders blank and only logs a warning (ST-105). Both packages come as prebuilt binaries – no system library is needed
locally or in the image (`node:24-bookworm-slim`).

## Rotating the secret

Set a new value and restart the app (`npm run app:up`). A run in flight during the restart is cut off like any other run.
