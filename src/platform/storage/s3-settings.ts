/**
 * Where the S3 adapter of the storage seam stores content (ST-099, ADR 0012, ADR 0021) – read only from the environment:
 * - `S3_BUCKET`, `S3_REGION` – always;
 * - `S3_ENDPOINT` – only for a store other than AWS (SeaweedFS, e.g. `http://localhost:8333`), addressed path-style;
 *   without it the regional AWS endpoint (`s3.<region>.amazonaws.com`), virtual-hosted – never the global one, which
 *   can redirect a new bucket's requests and so break the browser's CORS preflight;
 * - `S3_PUBLIC_ENDPOINT` – only when the browser reaches that store at another address than the server (in Docker the
 *   server says `http://seaweedfs:8333`, the browser `http://localhost:8334`): presigned addresses and the content
 *   security policy use it; without it they use `S3_ENDPOINT`;
 * - credentials: `S3_ACCESS_KEY_ID` / `S3_SECRET_ACCESS_KEY`.
 * No SDK here: the content security policy needs the store's origin on every page request.
 */
export type S3Settings = {
  bucket: string;
  region: string;
  endpoint: string | undefined;
  /** The browser's address of an own endpoint, when it is not `endpoint`. */
  publicEndpoint?: string;
  credentials: { accessKeyId: string; secretAccessKey: string };
};

export function s3Settings(environment: Record<string, string | undefined> = process.env): S3Settings | undefined {
  const value = (name: string) => environment[name]?.trim() || undefined;
  const bucket = value("S3_BUCKET");
  const region = value("S3_REGION");
  const accessKeyId = value("S3_ACCESS_KEY_ID");
  const secretAccessKey = value("S3_SECRET_ACCESS_KEY");
  if (!bucket || !region || !accessKeyId || !secretAccessKey) return undefined;
  const endpoint = value("S3_ENDPOINT");
  const publicEndpoint = endpoint && value("S3_PUBLIC_ENDPOINT");
  return {
    bucket,
    region,
    endpoint,
    ...(publicEndpoint ? { publicEndpoint } : {}),
    credentials: { accessKeyId, secretAccessKey },
  };
}

/**
 * The origin every address of the bucket that a browser gets starts with – what the content security policy allows
 * for photos, uploads and downloads, exactly this one (ST-099). Path-style at an own endpoint (scheme and port
 * included, e.g. `http://localhost:8333`; its public address when it has one), virtual-hosted at AWS
 * (`https://<bucket>.s3.<region>.amazonaws.com`) – the same addressing the adapter signs with (`s3-storage.ts`), and a
 * test holds both together.
 */
export function storeOrigin({ bucket, region, endpoint, publicEndpoint }: S3Settings): string {
  const browserEndpoint = publicEndpoint ?? endpoint;
  return browserEndpoint ? new URL(browserEndpoint).origin : `https://${bucket}.s3.${region}.amazonaws.com`;
}
