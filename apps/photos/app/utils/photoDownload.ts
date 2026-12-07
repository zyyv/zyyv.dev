import type { PhotoPreviewVariant } from '#shared/types/photos'

export { getPhotoDownloadFilename } from '#shared/utils/photo-download'

export function getPhotoDownloadUrl(
  photoId: string,
  variant: PhotoPreviewVariant,
  arthash?: string,
): string {
  const encodedPhotoId = encodeURIComponent(photoId)
  if (variant === 'arthash') {
    return `data:text/plain;charset=utf-8,${encodeURIComponent(arthash ?? '')}`
  }
  if (variant === 'origin') return `/api/photos/${encodedPhotoId}/download`
  return `/api/photo-assets/${encodedPhotoId}/${variant}`
}
