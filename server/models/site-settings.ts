import mongoose, { Schema, model, type Model } from 'mongoose'
import { DEFAULT_BRAND_COLORS } from '../../shared/utils/site-settings'

export interface ISiteSettings {
  _id: string
  primaryColor: string
  secondaryColor: string
  accentColor: string
  logoUrl: string | null
  faviconUrl: string | null
  updatedAt: Date
}

const SiteSettingsSchema = new Schema<ISiteSettings>(
  {
    _id: {
      type: String,
      default: 'default',
    },
    primaryColor: {
      type: String,
      default: DEFAULT_BRAND_COLORS.primary,
      trim: true,
    },
    secondaryColor: {
      type: String,
      default: DEFAULT_BRAND_COLORS.secondary,
      trim: true,
    },
    accentColor: {
      type: String,
      default: DEFAULT_BRAND_COLORS.accent,
      trim: true,
    },
    logoUrl: {
      type: String,
      default: null,
    },
    faviconUrl: {
      type: String,
      default: null,
    },
  },
  {
    timestamps: { createdAt: false, updatedAt: true },
    _id: false,
    versionKey: false,
  },
)

export const SiteSettings =
  (mongoose.models.SiteSettings as Model<ISiteSettings>) ||
  model<ISiteSettings>('SiteSettings', SiteSettingsSchema)
