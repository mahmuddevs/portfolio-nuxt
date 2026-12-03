import { v2 as cloudinary } from 'cloudinary'
import { Readable } from 'node:stream'
import { getServerEnv, isPlaceholder } from './env'

export async function uploadBufferToCloudinary(buffer: Buffer, folder = 'projects'): Promise<string> {
  const { cloudinaryCloudName, cloudinaryApiKey, cloudinaryApiSecret } = getServerEnv()

  if (
    isPlaceholder(cloudinaryCloudName) ||
    isPlaceholder(cloudinaryApiKey) ||
    isPlaceholder(cloudinaryApiSecret)
  ) {
    throw createError({
      statusCode: 503,
      statusMessage: 'Cloudinary is not configured. Update Cloudinary credentials in .env.',
      data: { message: 'Cloudinary is not configured. Update Cloudinary credentials in .env.' },
    })
  }

  cloudinary.config({
    cloud_name: cloudinaryCloudName,
    api_key: cloudinaryApiKey,
    api_secret: cloudinaryApiSecret,
  })

  const uploadResult = await new Promise<{ secure_url: string }>((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream({ folder }, (error, result) => {
      if (error || !result) {
        return reject(error || new Error('Cloudinary upload failed'))
      }
      resolve(result)
    })

    Readable.from(buffer).pipe(uploadStream)
  })

  return uploadResult.secure_url
}
