#!/bin/sh
# The object store of the Docker installation (docker-compose.app.yml, ADR 0021): SeaweedFS with one identity whose
# keys come from the installation's settings (.env.app) instead of the fixed development identity in s3.json. The
# config is written into the container only, never into the repository or a volume.
set -eu

: "${S3_ACCESS_KEY_ID:?S3_ACCESS_KEY_ID is not set}"
: "${S3_SECRET_ACCESS_KEY:?S3_SECRET_ACCESS_KEY is not set}"

umask 077
printf '{"identities":[{"name":"laguardia","credentials":[{"accessKey":"%s","secretKey":"%s"}],"actions":["Admin","Read","Write","List","Tagging"]}]}\n' \
  "$S3_ACCESS_KEY_ID" "$S3_SECRET_ACCESS_KEY" >/tmp/s3.json

exec /usr/bin/weed -logtostderr=true mini -dir=/data -s3.config=/tmp/s3.json -s3.iam=false -admin.ui=false \
  -webdav=false -master.telemetry=false -s3.port.iceberg=0 -s3.port.lance=0
