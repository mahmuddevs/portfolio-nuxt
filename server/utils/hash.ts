import bcrypt from 'bcryptjs'
import { getServerEnv } from './env'

export const hashData = async (data: string): Promise<string> => {
  const { hashSaltRounds } = getServerEnv()
  return await bcrypt.hash(data, hashSaltRounds)
}

export const compareHash = async (data: string, hash: string): Promise<boolean> => {
  return await bcrypt.compare(data, hash)
}
