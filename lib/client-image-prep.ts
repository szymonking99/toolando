/**
 * Shrink oversized raster images in the browser before a server upload.
 * HEIC/AVIF may fail in some browsers — callers should fall back to the
 * structured too-large error.
 */

import { MAX_UPLOAD_BYTES } from "@/lib/upload-limit"

const RASTER_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/bmp",
])

const RASTER_EXT = /\.(jpe?g|png|webp|gif|bmp)$/i

export function isBrowserPreparableImage(file: File): boolean {
  if (RASTER_TYPES.has(file.type)) return true
  if (!file.type || file.type === "application/octet-stream") {
    return RASTER_EXT.test(file.name)
  }
  return false
}

async function loadImage(file: File): Promise<HTMLImageElement | ImageBitmap> {
  if (typeof createImageBitmap === "function") {
    try {
      return await createImageBitmap(file)
    } catch {
      /* fall through */
    }
  }
  const url = URL.createObjectURL(file)
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image()
      el.onload = () => resolve(el)
      el.onerror = () => reject(new Error("image load failed"))
      el.src = url
    })
    return img
  } finally {
    URL.revokeObjectURL(url)
  }
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  type: string,
  quality: number,
): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, type, quality))
}

/**
 * Returns a smaller File when possible, otherwise the original.
 * Target: under MAX_UPLOAD_BYTES with readable quality.
 */
export async function prepareImageForUpload(file: File): Promise<{
  file: File
  prepared: boolean
  note?: string
}> {
  if (file.size <= MAX_UPLOAD_BYTES) {
    return { file, prepared: false }
  }
  if (!isBrowserPreparableImage(file)) {
    return { file, prepared: false }
  }

  try {
    const source = await loadImage(file)
    const srcW =
      "width" in source
        ? (source as HTMLImageElement | ImageBitmap).width
        : 0
    const srcH =
      "height" in source
        ? (source as HTMLImageElement | ImageBitmap).height
        : 0
    if (!srcW || !srcH) return { file, prepared: false }

    const preferPng =
      file.type === "image/png" || /\.png$/i.test(file.name)
    const mime = preferPng ? "image/png" : "image/jpeg"
    const qualities = preferPng ? [0.92] : [0.82, 0.7, 0.58, 0.45]
    const maxEdges = [2560, 1920, 1600, 1280, 1024]

    for (const maxEdge of maxEdges) {
      const scale = Math.min(1, maxEdge / Math.max(srcW, srcH))
      const w = Math.max(1, Math.round(srcW * scale))
      const h = Math.max(1, Math.round(srcH * scale))
      const canvas = document.createElement("canvas")
      canvas.width = w
      canvas.height = h
      const ctx = canvas.getContext("2d")
      if (!ctx) continue
      ctx.drawImage(source as CanvasImageSource, 0, 0, w, h)

      for (const q of qualities) {
        const blob = await canvasToBlob(canvas, mime, q)
        if (!blob || blob.size <= 0) continue
        if (blob.size <= MAX_UPLOAD_BYTES) {
          const ext = mime === "image/png" ? "png" : "jpg"
          const base = file.name.replace(/\.[^.]+$/, "") || "image"
          const next = new File([blob], `${base}-lekki.${ext}`, {
            type: mime,
            lastModified: Date.now(),
          })
          if ("close" in source && typeof source.close === "function") {
            source.close()
          }
          return {
            file: next,
            prepared: true,
            note: `Obraz zmniejszony lokalnie do ${Math.round(blob.size / 1024)} KB przed wysyłką (limit ${Math.round(MAX_UPLOAD_BYTES / 1024 / 1024)} MB).`,
          }
        }
      }
    }

    if ("close" in source && typeof source.close === "function") {
      source.close()
    }
  } catch {
    /* keep original */
  }

  return { file, prepared: false }
}

/** Prepare each image; leave non-images untouched. */
export async function prepareFilesForUpload(files: File[]): Promise<{
  files: File[]
  notes: string[]
}> {
  const out: File[] = []
  const notes: string[] = []
  for (const f of files) {
    if (isBrowserPreparableImage(f) && f.size > MAX_UPLOAD_BYTES) {
      const result = await prepareImageForUpload(f)
      out.push(result.file)
      if (result.note) notes.push(result.note)
    } else {
      out.push(f)
    }
  }
  return { files: out, notes }
}
