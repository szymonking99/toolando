"use client";

import {
  MAX_UPLOAD_BYTES,
  isOverUploadLimit,
  uploadTooLargePayload,
} from "@/lib/upload-limit";
import { prepareFilesForUpload } from "@/lib/client-image-prep";

export type ProcessOptions = {
  file: File;
  endpoint: string;
  id: string;
  /** Extra scalar fields (e.g. { quality: "80" }). */
  fields?: Record<string, string>;
  /** Kept for callers. Direct uploads have no separate progress events. */
  onUploadProgress?: (percentage: number) => void;
};

function tooLargeResponse(): Response {
  return new Response(JSON.stringify(uploadTooLargePayload()), {
    status: 413,
    headers: { "Content-Type": "application/json" },
  });
}

/**
 * Sends a file to a processing endpoint as multipart form data.
 * Oversized raster images are shrunk in the browser first when possible.
 */
export async function uploadAndProcess({
  file,
  endpoint,
  id,
  fields,
}: ProcessOptions): Promise<Response> {
  let payload = file;
  if (isOverUploadLimit(file.size)) {
    const prepared = await prepareFilesForUpload([file]);
    payload = prepared.files[0] ?? file;
    if (isOverUploadLimit(payload.size)) return tooLargeResponse();
  }

  const body = new FormData();
  body.append("file", payload);
  for (const [k, v] of Object.entries(fields ?? {})) body.append(k, v);
  return fetch(`${endpoint}?id=${id}`, { method: "POST", body });
}

/**
 * Sends several files (merge-style tools) in one multipart POST.
 * Images over the ceiling are prepared locally; combined size still
 * must fit {@link MAX_UPLOAD_BYTES}.
 */
export async function uploadManyAndProcess({
  files,
  endpoint,
  id,
  fields,
}: {
  files: File[];
  endpoint: string;
  id: string;
  fields?: Record<string, string>;
  onUploadProgress?: (percentage: number) => void;
}): Promise<Response> {
  const prepared = await prepareFilesForUpload(files);
  const totalBytes = prepared.files.reduce((sum, f) => sum + f.size, 0);
  if (totalBytes > MAX_UPLOAD_BYTES) return tooLargeResponse();

  const body = new FormData();
  for (const f of prepared.files) body.append("file", f);
  for (const [k, v] of Object.entries(fields ?? {})) body.append(k, v);
  return fetch(`${endpoint}?id=${id}`, { method: "POST", body });
}
