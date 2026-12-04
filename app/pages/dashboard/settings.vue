<script lang="ts" setup>
import {
  PhArrowCounterClockwise,
  PhImage,
  PhSpinner,
  PhTrash,
  PhUploadSimple,
} from '@phosphor-icons/vue'
import { toast } from 'vue-sonner'
import { apiFetch } from '~/utils/api'
import {
  DEFAULT_BRAND_COLORS,
  type SiteSettingsData,
} from '../../../shared/utils/site-settings'

definePageMeta({
  layout: 'dashboard',
  middleware: ['admin-auth'],
  pageTransition: { name: 'fade-slide', mode: 'out-in' },
})

const siteSettingsStore = useSiteSettingsStore()

// Brand colors form state
const primaryColor = ref(siteSettingsStore.settings.primaryColor)
const secondaryColor = ref(siteSettingsStore.settings.secondaryColor)
const accentColor = ref(siteSettingsStore.settings.accentColor)
const isSavingColors = ref(false)
const colorErrors = ref<Record<string, string>>({})

watch(
  () => siteSettingsStore.settings,
  (next) => {
    primaryColor.value = next.primaryColor
    secondaryColor.value = next.secondaryColor
    accentColor.value = next.accentColor
  },
  { immediate: true },
)

const colorsDirty = computed(() => {
  const s = siteSettingsStore.settings
  return (
    primaryColor.value.toUpperCase() !== s.primaryColor.toUpperCase() ||
    secondaryColor.value.toUpperCase() !== s.secondaryColor.toUpperCase() ||
    accentColor.value.toUpperCase() !== s.accentColor.toUpperCase()
  )
})

const discardColorChanges = () => {
  const s = siteSettingsStore.settings
  primaryColor.value = s.primaryColor
  secondaryColor.value = s.secondaryColor
  accentColor.value = s.accentColor
  colorErrors.value = {}
}

const handleSaveColors = async () => {
  colorErrors.value = {}
  isSavingColors.value = true
  try {
    const res = await apiFetch<{ message: string; data: SiteSettingsData }>('/settings', {
      method: 'PATCH',
      private: true,
      body: {
        primaryColor: primaryColor.value,
        secondaryColor: secondaryColor.value,
        accentColor: accentColor.value,
      },
    })
    siteSettingsStore.applySettings(res.data)
    toast.success(res.message || 'Brand colors updated.')
  } catch (err: any) {
    if (err?.errors) colorErrors.value = err.errors
    toast.error(err?.message || 'Failed to save brand colors.')
  } finally {
    isSavingColors.value = false
  }
}

// Logo & Favicon form state
const logoInputRef = ref<HTMLInputElement | null>(null)
const faviconInputRef = ref<HTMLInputElement | null>(null)

const selectedLogoFile = ref<File | null>(null)
const logoObjectUrl = ref<string | null>(null)
const removeLogo = ref(false)

const selectedFaviconFile = ref<File | null>(null)
const faviconObjectUrl = ref<string | null>(null)
const removeFavicon = ref(false)

const isSavingLogos = ref(false)
const logoErrors = ref<Record<string, string>>({})

const bindObjectUrl = (
  fileRef: Ref<File | null>,
  urlRef: Ref<string | null>,
) => {
  watch(
    fileRef,
    (nextFile, _prev, onCleanup) => {
      if (urlRef.value) {
        URL.revokeObjectURL(urlRef.value)
        urlRef.value = null
      }
      if (nextFile && import.meta.client) {
        const nextUrl = URL.createObjectURL(nextFile)
        urlRef.value = nextUrl
        onCleanup(() => {
          URL.revokeObjectURL(nextUrl)
        })
      }
    },
    { immediate: true },
  )
}

bindObjectUrl(selectedLogoFile, logoObjectUrl)
bindObjectUrl(selectedFaviconFile, faviconObjectUrl)

onUnmounted(() => {
  if (logoObjectUrl.value) URL.revokeObjectURL(logoObjectUrl.value)
  if (faviconObjectUrl.value) URL.revokeObjectURL(faviconObjectUrl.value)
})

const displayedLogoUrl = computed(() => {
  if (logoObjectUrl.value) return logoObjectUrl.value
  if (removeLogo.value) return null
  return siteSettingsStore.settings.logoUrl
})

const displayedFaviconUrl = computed(() => {
  if (faviconObjectUrl.value) return faviconObjectUrl.value
  if (removeFavicon.value) return null
  return siteSettingsStore.settings.faviconUrl
})

const logosDirty = computed(
  () =>
    Boolean(selectedLogoFile.value) ||
    Boolean(selectedFaviconFile.value) ||
    removeLogo.value ||
    removeFavicon.value,
)

const handlePickLogo = (event: Event) => {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file) return

  delete logoErrors.value.logo
  const ext = file.name.split('.').pop()?.toLowerCase()
  const allowed = ['jpg', 'jpeg', 'png', 'webp', 'svg']
  if (!file.type.startsWith('image/') && (!ext || !allowed.includes(ext))) {
    logoErrors.value.logo = 'Logo must be a JPG, PNG, WebP, or SVG file.'
    return
  }
  if (file.size > 10 * 1024 * 1024) {
    logoErrors.value.logo = 'Logo image must be 10MB or smaller.'
    return
  }

  selectedLogoFile.value = file
  removeLogo.value = false
}

const handlePickFavicon = (event: Event) => {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file) return

  delete logoErrors.value.favicon
  const ext = file.name.split('.').pop()?.toLowerCase()
  const allowed = ['jpg', 'jpeg', 'png', 'webp', 'svg', 'ico']
  if (!file.type.startsWith('image/') && (!ext || !allowed.includes(ext))) {
    logoErrors.value.favicon = 'Favicon must be a JPG, PNG, WebP, SVG, or ICO file.'
    return
  }
  if (file.size > 5 * 1024 * 1024) {
    logoErrors.value.favicon = 'Favicon file must be 5MB or smaller.'
    return
  }

  selectedFaviconFile.value = file
  removeFavicon.value = false
}

const handleRemoveLogo = () => {
  selectedLogoFile.value = null
  removeLogo.value = Boolean(siteSettingsStore.settings.logoUrl)
  delete logoErrors.value.logo
}

const handleRemoveFavicon = () => {
  selectedFaviconFile.value = null
  removeFavicon.value = Boolean(siteSettingsStore.settings.faviconUrl)
  delete logoErrors.value.favicon
}

const discardLogoChanges = () => {
  selectedLogoFile.value = null
  selectedFaviconFile.value = null
  removeLogo.value = false
  removeFavicon.value = false
  logoErrors.value = {}
}

const handleSaveLogos = async () => {
  logoErrors.value = {}
  isSavingLogos.value = true
  try {
    const formData = new FormData()
    if (selectedLogoFile.value) {
      formData.append('logo', selectedLogoFile.value)
    } else if (removeLogo.value) {
      formData.append('removeLogo', 'true')
    }

    if (selectedFaviconFile.value) {
      formData.append('favicon', selectedFaviconFile.value)
    } else if (removeFavicon.value) {
      formData.append('removeFavicon', 'true')
    }

    const res = await apiFetch<{ message: string; data: SiteSettingsData }>('/settings', {
      method: 'PATCH',
      private: true,
      body: formData,
    })

    siteSettingsStore.applySettings(res.data)
    discardLogoChanges()
    toast.success(res.message || 'Logos updated.')
  } catch (err: any) {
    if (err?.errors) logoErrors.value = err.errors
    toast.error(err?.message || 'Failed to save logo settings.')
  } finally {
    isSavingLogos.value = false
  }
}
</script>

<template>
  <div class="space-y-6">
    <!-- Page Heading -->
    <div>
      <h4>Settings</h4>
      <p class="text-sm text-foreground/55">
        Global brand colors, main logo, and favicon across the website and dashboard.
      </p>
    </div>

    <div class="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
      <!-- Brand Colors Section -->
      <section class="xl:col-span-7 space-y-3">
        <div>
          <h5 class="dash-h5">Brand colors</h5>
          <p class="text-xs sm:text-sm text-foreground/55">
            The theme colors the rest of the site's palette is derived from.
          </p>
        </div>

        <form
          novalidate
          class="rounded-2xl border border-border/15 dark:border-white/10 bg-background/60 backdrop-blur-md shadow-xs overflow-hidden"
          @submit.prevent="handleSaveColors"
        >
        <div class="p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
          <!-- Primary Color -->
          <div class="space-y-1.5">
            <label class="text-xs font-semibold text-foreground/80">Primary</label>
            <div class="flex items-center gap-2">
              <CommonColorPicker
                v-model="primaryColor"
                placeholder="Select primary color"
                :disabled="isSavingColors"
              />
              <button
                type="button"
                title="Reset to default"
                aria-label="Reset primary color"
                :disabled="isSavingColors"
                class="size-10 shrink-0 inline-flex items-center justify-center rounded-lg border border-border/20 dark:border-white/10 bg-background hover:bg-secondary/70 dark:hover:bg-white/5 text-foreground/65 hover:text-foreground transition-colors cursor-pointer disabled:opacity-50"
                @click="primaryColor = DEFAULT_BRAND_COLORS.primary"
              >
                <PhArrowCounterClockwise :size="15" />
              </button>
            </div>
            <p class="text-xs text-foreground/50">
              Links, buttons, and highlights. Default: {{ DEFAULT_BRAND_COLORS.primary }}
            </p>
            <p v-if="colorErrors.primaryColor" class="text-xs text-red-500">
              {{ colorErrors.primaryColor }}
            </p>
          </div>

          <!-- Secondary Color -->
          <div class="space-y-1.5">
            <label class="text-xs font-semibold text-foreground/80">Secondary</label>
            <div class="flex items-center gap-2">
              <CommonColorPicker
                v-model="secondaryColor"
                placeholder="Select secondary color"
                :disabled="isSavingColors"
              />
              <button
                type="button"
                title="Reset to default"
                aria-label="Reset secondary color"
                :disabled="isSavingColors"
                class="size-10 shrink-0 inline-flex items-center justify-center rounded-lg border border-border/20 dark:border-white/10 bg-background hover:bg-secondary/70 dark:hover:bg-white/5 text-foreground/65 hover:text-foreground transition-colors cursor-pointer disabled:opacity-50"
                @click="secondaryColor = DEFAULT_BRAND_COLORS.secondary"
              >
                <PhArrowCounterClockwise :size="15" />
              </button>
            </div>
            <p class="text-xs text-foreground/50">
              Secondary surfaces and containers. Default: {{ DEFAULT_BRAND_COLORS.secondary }}
            </p>
            <p v-if="colorErrors.secondaryColor" class="text-xs text-red-500">
              {{ colorErrors.secondaryColor }}
            </p>
          </div>

          <!-- Accent Color -->
          <div class="space-y-1.5">
            <label class="text-xs font-semibold text-foreground/80">Accent</label>
            <div class="flex items-center gap-2">
              <CommonColorPicker
                v-model="accentColor"
                placeholder="Select accent color"
                :disabled="isSavingColors"
              />
              <button
                type="button"
                title="Reset to default"
                aria-label="Reset accent color"
                :disabled="isSavingColors"
                class="size-10 shrink-0 inline-flex items-center justify-center rounded-lg border border-border/20 dark:border-white/10 bg-background hover:bg-secondary/70 dark:hover:bg-white/5 text-foreground/65 hover:text-foreground transition-colors cursor-pointer disabled:opacity-50"
                @click="accentColor = DEFAULT_BRAND_COLORS.accent"
              >
                <PhArrowCounterClockwise :size="15" />
              </button>
            </div>
            <p class="text-xs text-foreground/50">
              Soft highlights and hover accents. Default: {{ DEFAULT_BRAND_COLORS.accent }}
            </p>
            <p v-if="colorErrors.accentColor" class="text-xs text-red-500">
              {{ colorErrors.accentColor }}
            </p>
          </div>
        </div>

        <div
          class="px-6 py-4 border-t border-border/10 dark:border-white/10 bg-secondary/15 dark:bg-white/[0.02] flex items-center justify-end gap-3"
        >
          <button
            type="button"
            :disabled="!colorsDirty || isSavingColors"
            class="px-4 py-2 rounded-lg border border-border/20 dark:border-white/10 bg-background text-xs font-semibold text-foreground/80 hover:bg-secondary/70 dark:hover:bg-white/5 transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-45"
            @click="discardColorChanges"
          >
            Discard changes
          </button>
          <button
            type="submit"
            :disabled="!colorsDirty || isSavingColors"
            class="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary hover:bg-primary/90 text-white text-xs font-semibold shadow-xs shadow-primary/20 transition-all cursor-pointer disabled:cursor-not-allowed disabled:opacity-45"
          >
            <PhSpinner v-if="isSavingColors" :size="14" class="animate-spin" />
            <span>{{ isSavingColors ? 'Saving...' : 'Save changes' }}</span>
          </button>
        </div>
      </form>
      </section>

      <!-- Logo & Favicon Section -->
      <section class="xl:col-span-5 space-y-3">
        <div>
          <h5 class="dash-h5">Logo</h5>
          <p class="text-xs sm:text-sm text-foreground/55">
            Shown in the header, footer, dashboard, and browser tab.
          </p>
        </div>

        <form
          novalidate
          class="rounded-2xl border border-border/15 dark:border-white/10 bg-background/60 backdrop-blur-md shadow-xs overflow-hidden"
          @submit.prevent="handleSaveLogos"
        >
        <div class="p-6 space-y-8">
          <!-- Main Logo -->
          <div class="space-y-2.5">
            <div>
              <p class="text-xs font-semibold text-foreground/85">Logo</p>
              <p class="text-xs text-foreground/50">
                Main brand logo shown in the website header and footer. Remove to use the built-in logo.
              </p>
            </div>

            <div class="flex items-start gap-4">
              <div
                class="size-24 shrink-0 rounded-xl border border-border/20 dark:border-white/10 bg-secondary/40 dark:bg-white/[0.03] flex items-center justify-center overflow-hidden p-2"
              >
                <img
                  v-if="displayedLogoUrl"
                  :src="displayedLogoUrl"
                  alt="Site logo preview"
                  class="max-h-full max-w-full object-contain"
                />
                <PhImage v-else :size="24" class="text-foreground/35" />
              </div>

              <div class="space-y-2">
                <input
                  ref="logoInputRef"
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/svg+xml,.jpg,.jpeg,.png,.webp,.svg"
                  class="hidden"
                  @change="handlePickLogo"
                />

                <div class="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    :disabled="isSavingLogos"
                    class="inline-flex items-center gap-2 rounded-lg border border-border/20 dark:border-white/10 bg-background px-3.5 py-2 text-xs font-semibold text-foreground hover:bg-secondary/70 dark:hover:bg-white/5 transition-colors cursor-pointer disabled:opacity-50"
                    @click="logoInputRef?.click()"
                  >
                    <PhUploadSimple :size="14" class="text-primary" />
                    <span>{{ displayedLogoUrl ? 'Change Image' : 'Choose Image' }}</span>
                  </button>

                  <button
                    v-if="displayedLogoUrl"
                    type="button"
                    :disabled="isSavingLogos"
                    class="inline-flex items-center gap-1.5 rounded-lg border border-red-500/25 px-3 py-2 text-xs font-semibold text-red-500 hover:bg-red-500/10 transition-colors cursor-pointer disabled:opacity-50"
                    @click="handleRemoveLogo"
                  >
                    <PhTrash :size="14" />
                    <span>Remove</span>
                  </button>
                </div>

                <p class="text-xs text-foreground/50">
                  JPG, PNG, WebP or SVG. Max 10MB.
                </p>
                <p v-if="logoErrors.logo" class="text-xs text-red-500">
                  {{ logoErrors.logo }}
                </p>
              </div>
            </div>
          </div>

          <!-- Favicon / Small Logo -->
          <div class="space-y-2.5">
            <div>
              <p class="text-xs font-semibold text-foreground/85">Favicon (Small logo)</p>
              <p class="text-xs text-foreground/50">
                Used for the browser tab icon and compact sidebar logo mark. If empty, the built-in favicon is used.
              </p>
            </div>

            <div class="flex items-start gap-4">
              <div
                class="size-24 shrink-0 rounded-xl border border-border/20 dark:border-white/10 bg-secondary/40 dark:bg-white/[0.03] flex items-center justify-center overflow-hidden p-4"
              >
                <img
                  v-if="displayedFaviconUrl"
                  :src="displayedFaviconUrl"
                  alt="Favicon preview"
                  class="max-h-full max-w-full object-contain"
                />
                <PhImage v-else :size="24" class="text-foreground/35" />
              </div>

              <div class="space-y-2">
                <input
                  ref="faviconInputRef"
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/svg+xml,image/x-icon,.jpg,.jpeg,.png,.webp,.svg,.ico"
                  class="hidden"
                  @change="handlePickFavicon"
                />

                <div class="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    :disabled="isSavingLogos"
                    class="inline-flex items-center gap-2 rounded-lg border border-border/20 dark:border-white/10 bg-background px-3.5 py-2 text-xs font-semibold text-foreground hover:bg-secondary/70 dark:hover:bg-white/5 transition-colors cursor-pointer disabled:opacity-50"
                    @click="faviconInputRef?.click()"
                  >
                    <PhUploadSimple :size="14" class="text-primary" />
                    <span>{{ displayedFaviconUrl ? 'Change Image' : 'Choose Image' }}</span>
                  </button>

                  <button
                    v-if="displayedFaviconUrl"
                    type="button"
                    :disabled="isSavingLogos"
                    class="inline-flex items-center gap-1.5 rounded-lg border border-red-500/25 px-3 py-2 text-xs font-semibold text-red-500 hover:bg-red-500/10 transition-colors cursor-pointer disabled:opacity-50"
                    @click="handleRemoveFavicon"
                  >
                    <PhTrash :size="14" />
                    <span>Remove</span>
                  </button>
                </div>

                <p class="text-xs text-foreground/50">
                  JPG, PNG, WebP, SVG or ICO. Max 5MB.
                </p>
                <p v-if="logoErrors.favicon" class="text-xs text-red-500">
                  {{ logoErrors.favicon }}
                </p>
              </div>
            </div>
          </div>
        </div>

        <div
          class="px-6 py-4 border-t border-border/10 dark:border-white/10 bg-secondary/15 dark:bg-white/[0.02] flex items-center justify-end gap-3"
        >
          <button
            type="button"
            :disabled="!logosDirty || isSavingLogos"
            class="px-4 py-2 rounded-lg border border-border/20 dark:border-white/10 bg-background text-xs font-semibold text-foreground/80 hover:bg-secondary/70 dark:hover:bg-white/5 transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-45"
            @click="discardLogoChanges"
          >
            Discard changes
          </button>
          <button
            type="submit"
            :disabled="!logosDirty || isSavingLogos"
            class="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary hover:bg-primary/90 text-white text-xs font-semibold shadow-xs shadow-primary/20 transition-all cursor-pointer disabled:cursor-not-allowed disabled:opacity-45"
          >
            <PhSpinner v-if="isSavingLogos" :size="14" class="animate-spin" />
            <span>{{ isSavingLogos ? 'Saving...' : 'Save changes' }}</span>
          </button>
        </div>
        </form>
      </section>
    </div>
  </div>
</template>
