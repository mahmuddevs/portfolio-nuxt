import { apiFetch } from '~/utils/api'

export type CloudinaryFolder =
  | 'projects'
  | 'avatars'
  | 'resumes'
  | 'resumes/previews'
  | 'skills'
  | 'settings'

export interface DirectCloudinaryUploadOptions {
  folder: CloudinaryFolder
  resourceType?: 'image' | 'raw'
  publicId?: string
}

interface SignatureResponse {
  status: string
  data: {
    signature: string
    timestamp: number
    cloudName: string
    apiKey: string
    folder: string
    resourceType: 'image' | 'raw'
    publicId?: string
  }
}

/**
 * Uploads a file directly from the browser to Cloudinary using a short-lived
 * admin-signed token so large PDFs and multi-image batches bypass serverless body limits.
 */
export async function uploadFileToCloudinary(
  file: File,
  options: DirectCloudinaryUploadOptions,
): Promise<string> {
  const sigRes = await apiFetch<SignatureResponse>('/cloudinary/signature', {
    method: 'POST',
    private: true,
    body: {
      folder: options.folder,
      resourceType: options.resourceType ?? 'image',
      ...(options.publicId ? { publicId: options.publicId } : {}),
    },
  })

  const { signature, timestamp, cloudName, apiKey, folder, resourceType, publicId } = sigRes.data

  const formData = new FormData()
  formData.append('file', file)
  formData.append('api_key', apiKey)
  formData.append('timestamp', String(timestamp))
  formData.append('signature', signature)
  formData.append('folder', folder)
  if (publicId) {
    formData.append('public_id', publicId)
  }

  const uploadRes = await fetch(
    `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/${resourceType}/upload`,
    {
      method: 'POST',
      body: formData,
    },
  )

  const payload = await uploadRes.json().catch(() => ({}))
  if (!uploadRes.ok || !payload?.secure_url) {
    throw new Error(payload?.error?.message || 'Direct file upload to Cloudinary failed.')
  }

  return payload.secure_url as string
}
