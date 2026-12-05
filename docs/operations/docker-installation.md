# The Docker installation – start, first account, backup, update

La Guardia runs on this machine in Docker (`docs/adr/0021-docker-installation-on-one-machine.md`): PostgreSQL,
SeaweedFS as the object store and the app, started by `docker-compose.app.yml` as the project `laguardia-app`. It is
separate from development – its own volumes, ports and secrets –, so `npm run dev`, the tests and `npm run db:up` never
touch its data. Only this machine reaches it: http://localhost:8080.

## First start

```sh
cp .env.app.example .env.app      # then fill in every empty value, each with its own `openssl rand -base64 32`
chmod 600 .env.app
npm run app:up                    # builds the images, migrates the database, waits until the app answers
npm run app:first-technician      # asks for name, username and password of the first technician
```

Then open http://localhost:8080 and log in. `app:first-technician` refuses once any account exists – further accounts
are made in La Guardia („Team“).

`.env.app` holds every secret of the installation and is never committed (`.env*` is ignored). Keep a copy of it with the
backups: without `POSTGRES_PASSWORD` the database volume cannot be opened by a new container, without
`AI_SETTINGS_ENCRYPTION_KEY` the saved OpenRouter key is lost (`docs/operations/ai-settings-encryption-key.md`),
without `BETTER_AUTH_SECRET` everybody is logged out.

## Everyday

| What | Command |
|---|---|
| Start (also after a reboot – the containers restart by themselves while Docker runs) | `npm run app:up` |
| Stop – the data stays in the volumes | `npm run app:down` |
| Follow the app's log | `npm run app:logs` |
| What runs | `docker compose -f docker-compose.app.yml --env-file .env.app ps` |

Ports: the app on `127.0.0.1:8080`, the object store on `127.0.0.1:8334` (the browser loads photos and files from there
with signed addresses). `APP_PORT` / `S3_PORT` in `.env.app` change them; `npm run app:up` then also gives the bucket the
CORS rule of the new address.

## Update to a newer La Guardia

```sh
git pull
npm run app:up      # rebuilds the images; the migration step brings the database to the new schema before the app starts
```

Make a backup first. Stop the installation only when no AI work is running – a run cut off by a stop fails as *broken
off* (`docs/operations/ai-work.md`).

## Backup

Two things hold data: the database and the object store's volume. In the repository, with the installation running
(the function works in bash and zsh):

```sh
laguardia() { docker compose -f docker-compose.app.yml --env-file .env.app "$@"; }
backups=~/laguardia-backups; stamp=$(date +%F); mkdir -p $backups
laguardia exec -T db pg_dump -U laguardia -Fc laguardia > $backups/laguardia-$stamp.dump
docker run --rm -v laguardia-app_seaweedfs-data:/data:ro -v $backups:/backup busybox \
  tar czf /backup/laguardia-files-$stamp.tar.gz -C /data .
```

Keep the backups (and a copy of `.env.app`) somewhere other than this machine.

## Restore

With the same function, into an installation that was started once (`npm run app:up`), from the backup of `$stamp`:

```sh
npm run app:down
laguardia up -d --wait db
laguardia exec -T db pg_restore -U laguardia -d laguardia --clean --if-exists < $backups/laguardia-$stamp.dump
docker run --rm -v laguardia-app_seaweedfs-data:/data -v $backups:/backup busybox \
  sh -c "rm -rf /data/* && tar xzf /backup/laguardia-files-$stamp.tar.gz -C /data"
npm run app:up
```

## Start over with empty data

`docker compose -f docker-compose.app.yml --env-file .env.app down -v` deletes the volumes – **every machine, defect,
photo and file of the installation is gone**. Only for a test installation.
