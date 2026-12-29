import imageCompression from 'browser-image-compression'

export const avatarAccept = 'image/jpeg,image/png,image/webp'
export const avatarHelpText = 'JPEG, PNG, or WebP, up to 8 MB'

const allowedAvatarTypes = new Set(['image/jpeg', 'image/png', 'image/webp'])
const maxAvatarBytes = 8 * 1024 * 1024

export function validateAvatarFile(file: File) {
  if (!allowedAvatarTypes.has(file.type)) return 'Choose a JPEG, PNG, or WebP image.'
  if (file.size > maxAvatarBytes) return 'Choose an image smaller than 8 MB.'
  return null
}

export async function compressAvatarFile(file: File) {
  const compressed = await imageCompression(file, {
    maxWidthOrHeight: 1024,
    maxSizeMB: 1.5,
    useWebWorker: true,
    fileType: 'image/webp',
  })
  return new File([compressed], `${file.name.replace(/\.[^.]+$/, '')}.webp`, {
    type: 'image/webp',
  })
}
