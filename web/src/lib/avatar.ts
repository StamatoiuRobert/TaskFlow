/** Helpers for profile pictures: the initials fallback and shrinking an uploaded photo. */

/** "Ana Maria Popescu" → "AP" (first and last word); a single word → its first two letters. */
export function initialsOf(name: string) {
  const words = name.trim().split(/\s+/).filter(Boolean)
  if (words.length === 0) return '?'
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase()
  return (words[0][0] + words[words.length - 1][0]).toUpperCase()
}

/** Same name → same colour, every time: a hash of the name picks the hue. */
export function avatarColor(name: string) {
  let hash = 0
  for (const ch of name) hash = (hash * 31 + ch.codePointAt(0)!) | 0
  return `hsl(${Math.abs(hash) % 360} 55% 45%)`
}

const AVATAR_SIZE = 256   // px; shown at most ~96px, so this stays sharp on high-DPI screens

/**
 * Crops the picture to a centred square and shrinks it to 256×256 JPEG, as a data URL
 * (~20–40 KB), which is what the backend stores. Rejects files the browser can't read as an image.
 */
export async function toAvatarDataUrl(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file).catch(() => {
    throw new Error("That file isn't an image this browser can read")
  })
  const side = Math.min(bitmap.width, bitmap.height)
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = AVATAR_SIZE
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#fff'   // transparent PNGs get a white background instead of black
  ctx.fillRect(0, 0, AVATAR_SIZE, AVATAR_SIZE)
  ctx.drawImage(
    bitmap,
    (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side,   // centred square of the original
    0, 0, AVATAR_SIZE, AVATAR_SIZE,
  )
  bitmap.close()
  return canvas.toDataURL('image/jpeg', 0.85)
}
