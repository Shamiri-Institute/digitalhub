import "server-only";

import { captureHandledError } from "#/lib/capture-error";
import { deleteObject, headObject } from "#/lib/s3/s3.service";
import { base64Checksum } from "#/lib/s3/utils/checksum";
import type { S3Bucket } from "#/lib/s3/s3.types";
import { type UploadClaim, verifyUploadToken } from "#/lib/s3/utils/upload-token";

export async function discardOrphanedUpload(key: string, bucket: S3Bucket): Promise<void> {
  await deleteObject({ Key: key }, bucket).catch((error) => {
    console.error("Failed to delete orphaned upload:", bucket, key, error);
    captureHandledError(error, "s3-upload", { tags: { s3_bucket: bucket } });
  });
}

export function verifyUploadClaim(
  token: string,
  expected: { bucket: S3Bucket; uploaderId: string; key: string },
): UploadClaim | null {
  let claim: UploadClaim;
  try {
    claim = verifyUploadToken(token);
  } catch {
    return null;
  }

  if (
    claim.bucket !== expected.bucket ||
    claim.uploaderId !== expected.uploaderId ||
    claim.key !== expected.key
  ) {
    return null;
  }

  return claim;
}

export type HeadOutcome =
  | {
      status: "ok";
      contentLength: number;
      contentType: string | undefined;
      checksumSha256: string | undefined;
    }
  | { status: "not-found" }
  | { status: "error" };

function isNotFoundError(error: unknown): boolean {
  if (typeof error !== "object" || error === null) return false;
  const name = (error as { name?: unknown }).name;
  const httpStatus = (error as { $metadata?: { httpStatusCode?: number } }).$metadata
    ?.httpStatusCode;
  return name === "NotFound" || name === "NoSuchKey" || httpStatus === 404;
}

/** Whether an object S3 holds is exactly this file: its size, type and checksum. */
export function isStoredAs(
  stored: Extract<HeadOutcome, { status: "ok" }>,
  file: { byteSize: number; sha256: string; contentType: string },
) {
  return (
    stored.contentLength === file.byteSize &&
    stored.contentType === file.contentType &&
    stored.checksumSha256 === base64Checksum(file.sha256)
  );
}

export async function verifyUploadedObject(
  key: string,
  bucket: S3Bucket,
  options?: { withChecksum?: boolean },
): Promise<HeadOutcome> {
  try {
    const head = await headObject(key, bucket, options);
    if (head.contentLength === undefined) {
      return { status: "error" };
    }
    return {
      status: "ok",
      contentLength: head.contentLength,
      contentType: head.contentType,
      checksumSha256: head.checksumSha256,
    };
  } catch (error) {
    if (isNotFoundError(error)) {
      return { status: "not-found" };
    }
    // Callers show a retry message, so the S3 failure is reported here or nowhere.
    captureHandledError(error, "s3-upload");
    return { status: "error" };
  }
}
