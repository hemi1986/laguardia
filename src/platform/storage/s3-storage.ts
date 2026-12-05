import "server-only";
import {
  DeleteObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  PutObjectCommand,
  S3Client,
  S3ServiceException,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { systemClock, type Clock } from "@/platform/clock";
import { contentDisposition } from "./content-disposition";
import type { ContentStorage } from ".";
import { s3Settings, type S3Settings } from "./s3-settings";

/**
 * The S3 adapter of the storage seam (ST-099, ADR 0012, ADR 0021) – SeaweedFS in development and in the Docker
 * installation, any S3 store with keys. The only file that may import the S3 SDK (lint). Content goes into the private
 * bucket under the caller's name and is read only through presigned addresses, signed here without a request to the
 * store – for the store's public address when the browser reaches it at another one than the server. Configured only
 * from the environment (`s3-settings.ts`); the clock gives the signing date, so tests can sign in the past.
 */
export function s3Storage({
  settings = s3Settings(),
  clock = systemClock,
}: { settings?: S3Settings; clock?: Clock } = {}): ContentStorage {
  let client: S3Client | undefined;
  let signer: S3Client | undefined;
  const configured = () => {
    if (!settings)
      throw new Error("No object store configured: set S3_BUCKET, S3_REGION and credentials (.env.example)");
    return settings;
  };
  /** The client that talks to the store from this server. */
  const store = () => {
    const current = configured();
    client ??= clientFor(current, current.endpoint);
    return { client, bucket: current.bucket };
  };
  /** The client that signs the addresses a browser opens – the same unless the store has a public address. */
  const signing = () => {
    const current = configured();
    if (!current.publicEndpoint) return store();
    signer ??= clientFor(current, current.publicEndpoint);
    return { client: signer, bucket: current.bucket };
  };
  const secondsUntil = (validUntil: Date) =>
    Math.max(1, Math.floor((validUntil.getTime() - clock.now().getTime()) / 1000));

  return {
    async write(name, bytes, contentType) {
      const { client, bucket } = store();
      await client.send(new PutObjectCommand({ Bucket: bucket, Key: name, Body: bytes, ContentType: contentType }));
    },
    async delete(name) {
      const { client, bucket } = store();
      await client.send(new DeleteObjectCommand({ Bucket: bucket, Key: name }));
    },
    async viewAddresses(names, validUntil, { download = false, fileName } = {}) {
      const disposition = (fileName && contentDisposition(download ? "attachment" : "inline", fileName)) || (download ? "attachment" : undefined);
      const { client, bucket } = signing();
      const signed = await Promise.all(
        names.map(async (name) => {
          // The disposition is part of the signature: the store sends the content to be saved, never opened (ST-037).
          const command = new GetObjectCommand({
            Bucket: bucket,
            Key: name,
            ResponseContentDisposition: disposition,
          });
          const address = await getSignedUrl(client, command, {
            expiresIn: secondsUntil(validUntil),
            signingDate: clock.now(),
          });
          return [name, address] as const;
        }),
      );
      return new Map(signed);
    },
    async uploadAddress(name, { size, contentType, validUntil }) {
      const { client, bucket } = signing();
      // A plain presigned PUT has no size range: the signature binds the exact length the browser declared, the media
      // type, and that nothing is stored under the name yet – the store refuses any other request (ADR 0012).
      const command = new PutObjectCommand({
        Bucket: bucket,
        Key: name,
        ContentLength: size,
        ContentType: contentType,
        IfNoneMatch: "*",
      });
      const url = await getSignedUrl(client, command, {
        expiresIn: secondsUntil(validUntil),
        signingDate: clock.now(),
        signableHeaders: new Set(["content-length", "content-type", "if-none-match"]),
      });
      return { url, headers: { "Content-Type": contentType, "If-None-Match": "*" } };
    },
    async details(name) {
      const { client, bucket } = store();
      try {
        const head = await client.send(new HeadObjectCommand({ Bucket: bucket, Key: name }));
        return { size: head.ContentLength ?? 0, contentType: head.ContentType ?? "application/octet-stream" };
      } catch (error) {
        if (error instanceof S3ServiceException && error.$metadata.httpStatusCode === 404) return undefined;
        throw error;
      }
    },
    async readContent(name) {
      const { client, bucket } = store();
      try {
        const object = await client.send(new GetObjectCommand({ Bucket: bucket, Key: name }));
        if (!object.Body) return undefined;
        return await object.Body.transformToByteArray();
      } catch (error) {
        if (error instanceof S3ServiceException && error.$metadata.httpStatusCode === 404) return undefined;
        throw error;
      }
    },
  };
}

function clientFor({ region, credentials }: S3Settings, endpoint: string | undefined): S3Client {
  return new S3Client({
    region,
    endpoint,
    // An own endpoint (SeaweedFS) is addressed path-style, AWS virtual-hosted – as `storeOrigin` derives the host.
    forcePathStyle: endpoint !== undefined,
    // No checksum the browser would have to compute and send with its PUT.
    requestChecksumCalculation: "WHEN_REQUIRED",
    responseChecksumValidation: "WHEN_REQUIRED",
    credentials,
  });
}
