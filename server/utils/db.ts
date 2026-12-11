import mongoose from 'mongoose'
import { getServerEnv } from './env'

interface MongooseCache {
  conn: typeof mongoose | null
  promise: Promise<typeof mongoose> | null
}

const globalWithMongoose = globalThis as typeof globalThis & {
  __mongooseCache?: MongooseCache
}

const cache: MongooseCache = globalWithMongoose.__mongooseCache || {
  conn: null,
  promise: null,
}

globalWithMongoose.__mongooseCache = cache

export async function connectDB(): Promise<typeof mongoose> {
  if (cache.conn && mongoose.connection.readyState === 1) {
    return cache.conn
  }

  const { dbUri } = getServerEnv()
  if (!dbUri) {
    throw createError({
      statusCode: 503,
      statusMessage: 'Database is not configured. Update MongoDB credentials in .env.',
      data: { message: 'Database is not configured. Update MongoDB credentials in .env.' },
    })
  }

  if (!cache.promise) {
    cache.promise = mongoose
      .connect(dbUri, {
        maxPoolSize: 10,
        serverSelectionTimeoutMS: 5000,
        socketTimeoutMS: 20000,
      })
      .catch((err) => {
      cache.promise = null
      throw createError({
        statusCode: 503,
        statusMessage: 'Failed to connect to MongoDB.',
        data: { message: (err as Error).message || 'Failed to connect to MongoDB.' },
      })
    })
  }

  cache.conn = await cache.promise
  return cache.conn
}
