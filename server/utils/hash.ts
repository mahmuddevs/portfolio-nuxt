import bcrypt from 'bcryptjs'
import { getServerEnv } from './env'

// Pre-computed 12-round bcrypt hash used for constant-time rejection when an email does not exist
const DUMMY_BCRYPT_HASH = '$2b$12$C6UzMDM.H6dfI/f/IKxGhu6S3bN6J8O7d7fJ0K8l9mN0oPqRsTuVW'

export const hashPassword = async (password: string): Promise<string> => {
  const { hashSaltRounds } = getServerEnv()
  const rounds = Math.max(hashSaltRounds, 12)
  return await bcrypt.hash(password, rounds)
}

export const comparePassword = async (password: string, hash: string): Promise<boolean> => {
  return await bcrypt.compare(password, hash)
}

export const comparePasswordDummy = async (password: string): Promise<boolean> => {
  return await bcrypt.compare(password, DUMMY_BCRYPT_HASH)
}

export const hashData = hashPassword
export const compareHash = comparePassword
