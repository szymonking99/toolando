/**
 * Ceiling for a file that still travels through a Vercel Function.
 *
 * Hobby Fast Origin Transfer is limited; stay on a direct multipart upload
 * under the ~4.5 MB function body. Images that are larger can often be
 * prepared in the browser first (see client-image-prep).
 */
export const MAX_UPLOAD_BYTES = 4 * 1024 * 1024

export const MAX_UPLOAD_LABEL = "4 MB"

export function formatUploadLimit(): string {
  return MAX_UPLOAD_LABEL
}

export type TooLargePayload = {
  error: string
  code: "FILE_TOO_LARGE"
  limitBytes: number
  suggestions: { id: string; href: string }[]
}

/** Structured 413 body — UI can show next-step links. */
export function uploadTooLargePayload(): TooLargePayload {
  return {
    error: `Plik jest za duży (limit ${MAX_UPLOAD_LABEL} na narzędzia serwerowe).`,
    code: "FILE_TOO_LARGE",
    limitBytes: MAX_UPLOAD_BYTES,
    suggestions: [
      { id: "przygotuj-do-maila", href: "/tools/przygotuj-do-maila" },
      { id: "kompresor-obrazow", href: "/tools/kompresor-obrazow" },
      { id: "kompresja-pdf", href: "/tools/kompresja-pdf" },
      { id: "rozdziel-skan", href: "/tools/rozdziel-skan" },
      { id: "otworz", href: "/otworz" },
    ],
  }
}

export function uploadTooLargeMessage(): string {
  return uploadTooLargePayload().error
}

export function isOverUploadLimit(bytes: number): boolean {
  return bytes > MAX_UPLOAD_BYTES
}
