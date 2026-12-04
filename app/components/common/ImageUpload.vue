<script setup lang="ts">
import {
  PhCaretLeft,
  PhCaretRight,
  PhImages,
  PhPlusCircle,
  PhTrash,
  PhUploadSimple,
} from '@phosphor-icons/vue'

interface GalleryEntry {
  key: string
  kind: 'existing' | 'new'
  kindIndex: number
  src: string
  alt: string
}

const props = withDefaults(
  defineProps<{
    id?: string
    label?: string
    required?: boolean
    files?: File[]
    existingUrls?: string[]
    multiple?: boolean
    maxFiles?: number
    maxSizeMb?: number
    accept?: string
    error?: string
    disabled?: boolean
    columnsClass?: string
  }>(),
  {
    id: 'image-upload',
    label: '',
    required: false,
    files: () => [],
    existingUrls: () => [],
    multiple: true,
    maxFiles: 10,
    maxSizeMb: 10,
    accept: 'image/jpeg,image/png,image/webp,image/svg+xml,.jpg,.jpeg,.png,.webp,.svg',
    error: '',
    disabled: false,
    columnsClass: 'grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4',
  },
)

const emit = defineEmits<{
  'update:files': [files: File[]]
  'update:existingUrls': [urls: string[]]
}>()

const inputRef = ref<HTMLInputElement | null>(null)
const isDragging = ref(false)
const internalError = ref('')

// Track object URLs by File identity so reordering does not recreate or revoke active URLs
const previewUrlMap = reactive(new Map<File, string>())

watch(
  () => props.files,
  (nextFiles) => {
    const activeSet = new Set(nextFiles)
    for (const [file, url] of previewUrlMap.entries()) {
      if (!activeSet.has(file)) {
        URL.revokeObjectURL(url)
        previewUrlMap.delete(file)
      }
    }
    if (import.meta.client) {
      for (const file of nextFiles) {
        if (!previewUrlMap.has(file)) {
          previewUrlMap.set(file, URL.createObjectURL(file))
        }
      }
    }
  },
  { immediate: true },
)

onUnmounted(() => {
  for (const url of previewUrlMap.values()) {
    URL.revokeObjectURL(url)
  }
  previewUrlMap.clear()
})

const effectiveMaxFiles = computed(() => (props.multiple ? props.maxFiles : 1))
const totalCount = computed(() => props.existingUrls.length + props.files.length)
const remainingSlots = computed(() => Math.max(0, effectiveMaxFiles.value - totalCount.value))
const displayError = computed(() => props.error || internalError.value)

const entries = computed<GalleryEntry[]>(() => {
  const existing = props.existingUrls.map((url, idx) => ({
    key: `existing-${idx}-${url}`,
    kind: 'existing' as const,
    kindIndex: idx,
    src: url,
    alt: `Uploaded image ${idx + 1}`,
  }))

  const added = props.files.map((file, idx) => ({
    key: `file-${idx}-${file.name}-${file.size}-${file.lastModified}`,
    kind: 'new' as const,
    kindIndex: idx,
    src: previewUrlMap.get(file) || '',
    alt: file.name || `Selected image ${existing.length + idx + 1}`,
  }))

  return [...existing, ...added]
})

const triggerPicker = () => {
  if (props.disabled || remainingSlots.value <= 0) return
  inputRef.value?.click()
}

const isAcceptedImage = (file: File): boolean => {
  if (file.type.startsWith('image/')) return true
  const ext = file.name.split('.').pop()?.toLowerCase()
  return Boolean(ext && ['jpg', 'jpeg', 'png', 'webp', 'svg', 'gif'].includes(ext))
}

const addSelectedFiles = (rawFiles: File[]) => {
  if (props.disabled || rawFiles.length === 0) return
  internalError.value = ''

  const maxBytes = props.maxSizeMb * 1024 * 1024
  const validFiles: File[] = []
  const problems: string[] = []

  for (const file of rawFiles) {
    if (!isAcceptedImage(file)) {
      problems.push(`"${file.name}" is not a supported image format.`)
      continue
    }
    if (file.size > maxBytes) {
      problems.push(`"${file.name}" exceeds the ${props.maxSizeMb}MB limit.`)
      continue
    }
    validFiles.push(file)
  }

  if (!props.multiple) {
    const firstValid = validFiles[0]
    if (firstValid) {
      if (props.existingUrls.length > 0) {
        emit('update:existingUrls', [])
      }
      emit('update:files', [firstValid])
    }
    if (problems.length > 0) {
      internalError.value = problems[0] || ''
    }
    return
  }

  const available = remainingSlots.value
  if (validFiles.length > available) {
    problems.push(`Maximum of ${effectiveMaxFiles.value} images allowed.`)
  }

  const acceptedSlice = validFiles.slice(0, available)
  if (acceptedSlice.length > 0) {
    emit('update:files', [...props.files, ...acceptedSlice])
  }

  if (problems.length > 0) {
    internalError.value = problems[0] || ''
  }
}

const handleInputChange = (event: Event) => {
  const input = event.target as HTMLInputElement
  const picked = input.files ? Array.from(input.files) : []
  // Clear input so re-selecting the same file still fires change
  input.value = ''
  addSelectedFiles(picked)
}

const handleDragOver = (event: DragEvent) => {
  event.preventDefault()
  if (!props.disabled) {
    isDragging.value = true
  }
}

const handleDragLeave = () => {
  isDragging.value = false
}

const handleDrop = (event: DragEvent) => {
  event.preventDefault()
  isDragging.value = false
  if (props.disabled || !event.dataTransfer?.files) return
  addSelectedFiles(Array.from(event.dataTransfer.files))
}

const removeEntry = (entry: GalleryEntry) => {
  if (props.disabled) return
  internalError.value = ''

  if (entry.kind === 'existing') {
    const next = [...props.existingUrls]
    next.splice(entry.kindIndex, 1)
    emit('update:existingUrls', next)
  } else {
    const next = [...props.files]
    next.splice(entry.kindIndex, 1)
    emit('update:files', next)
  }
}

const canMoveLeft = (entry: GalleryEntry) => entry.kindIndex > 0

const canMoveRight = (entry: GalleryEntry) => {
  if (entry.kind === 'existing') {
    return entry.kindIndex < props.existingUrls.length - 1
  }
  return entry.kindIndex < props.files.length - 1
}

const moveEntry = (entry: GalleryEntry, delta: -1 | 1) => {
  if (props.disabled) return
  const from = entry.kindIndex
  const to = from + delta

  if (entry.kind === 'existing') {
    if (to < 0 || to >= props.existingUrls.length) return
    const next = [...props.existingUrls]
    const item = next[from]
    const target = next[to]
    if (item === undefined || target === undefined) return
    next[from] = target
    next[to] = item
    emit('update:existingUrls', next)
  } else {
    if (to < 0 || to >= props.files.length) return
    const next = [...props.files]
    const item = next[from]
    const target = next[to]
    if (!item || !target) return
    next[from] = target
    next[to] = item
    emit('update:files', next)
  }
}
</script>

<template>
  <div class="space-y-2.5">
    <span
      v-if="label"
      class="block text-xs font-semibold text-foreground/75 uppercase tracking-wider"
    >
      {{ label }}
      <span v-if="required" class="text-red-500"> *</span>
    </span>

    <input
      :id="id"
      ref="inputRef"
      type="file"
      :multiple="multiple"
      :accept="accept"
      :disabled="disabled"
      class="hidden"
      @change="handleInputChange"
    />

    <!-- Empty State Dropzone -->
    <div
      v-if="entries.length === 0"
      role="button"
      tabindex="0"
      class="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-8 text-center select-none transition-all"
      :class="[
        isDragging
          ? 'border-primary bg-primary/10 dark:bg-primary/15'
          : 'border-sky-400/75 bg-sky-50/45 hover:border-primary hover:bg-sky-50/75 dark:border-primary/45 dark:bg-primary/5 dark:hover:border-primary/70 dark:hover:bg-primary/10',
        disabled ? 'cursor-not-allowed opacity-60' : 'cursor-pointer',
      ]"
      @click="triggerPicker"
      @keydown.enter.prevent="triggerPicker"
      @keydown.space.prevent="triggerPicker"
      @dragover="handleDragOver"
      @dragleave="handleDragLeave"
      @drop="handleDrop"
    >
      <div
        class="mb-3 flex size-11 items-center justify-center rounded-full bg-sky-100 text-sky-600 dark:bg-primary/15 dark:text-primary"
      >
        <PhImages :size="22" weight="duotone" />
      </div>

      <p class="text-sm font-semibold text-foreground">
        {{ multiple ? 'Click to select or upload images' : 'Click to select or upload image' }}
      </p>
      <p class="mt-1 text-xs text-foreground/60">
        {{
          multiple
            ? `Upload up to ${maxFiles} images (JPG, PNG, WebP, SVG). Max ${maxSizeMb}MB each.`
            : `Upload an image (JPG, PNG, WebP, SVG). Max ${maxSizeMb}MB.`
        }}
      </p>

      <span
        class="mt-4 inline-flex items-center gap-2 rounded-lg border border-border/20 bg-background px-4 py-2 text-xs font-semibold text-foreground shadow-xs transition-colors hover:bg-secondary/70 dark:border-white/12 dark:bg-zinc-900 dark:hover:bg-zinc-800"
      >
        <PhUploadSimple :size="14" class="text-foreground/75" />
        <span>{{ multiple ? 'Browse Multiple Images' : 'Browse Image' }}</span>
      </span>
    </div>

    <!-- Populated Gallery Grid -->
    <div v-else class="grid gap-3.5" :class="columnsClass">
      <div
        v-for="(entry, index) in entries"
        :key="entry.key"
        class="group relative aspect-16/10 overflow-hidden rounded-xl bg-secondary/30 dark:bg-white/3"
        :class="[
          index === 0
            ? 'border-2 border-primary shadow-sm shadow-primary/15'
            : 'border border-border/20 dark:border-white/10',
        ]"
      >
        <img :src="entry.src" :alt="entry.alt" class="h-full w-full object-cover" />

        <!-- Top-left index badge -->
        <span
          class="absolute top-2.5 inset-s-2.5 rounded-md bg-black/75 px-2 py-0.5 text-[11px] font-semibold leading-tight text-white backdrop-blur-xs"
        >
          #{{ index + 1 }}
        </span>

        <!-- Top-right delete button -->
        <button
          type="button"
          :disabled="disabled"
          aria-label="Remove image"
          title="Remove image"
          class="absolute top-2.5 inset-e-2.5 flex size-7 items-center justify-center rounded-full bg-white/95 text-red-500 shadow-sm transition-transform hover:scale-105 hover:bg-white dark:bg-zinc-900/90 dark:hover:bg-zinc-900 cursor-pointer disabled:cursor-not-allowed disabled:opacity-50"
          @click.stop="removeEntry(entry)"
        >
          <PhTrash :size="14" />
        </button>

        <!-- Bottom-right reorder controls -->
        <div
          v-if="canMoveLeft(entry) || canMoveRight(entry)"
          class="absolute bottom-2.5 inset-e-2.5 flex items-center gap-1"
        >
          <button
            type="button"
            :disabled="disabled || !canMoveLeft(entry)"
            aria-label="Move image left"
            title="Move left"
            class="flex size-6 items-center justify-center rounded-full bg-black/50 text-white backdrop-blur-xs transition-colors hover:bg-black/75 cursor-pointer disabled:cursor-not-allowed disabled:opacity-35"
            @click.stop="moveEntry(entry, -1)"
          >
            <PhCaretLeft :size="12" weight="bold" />
          </button>
          <button
            type="button"
            :disabled="disabled || !canMoveRight(entry)"
            aria-label="Move image right"
            title="Move right"
            class="flex size-6 items-center justify-center rounded-full bg-black/50 text-white backdrop-blur-xs transition-colors hover:bg-black/75 cursor-pointer disabled:cursor-not-allowed disabled:opacity-35"
            @click.stop="moveEntry(entry, 1)"
          >
            <PhCaretRight :size="12" weight="bold" />
          </button>
        </div>
      </div>

      <!-- Add More Tile -->
      <div
        v-if="multiple && remainingSlots > 0"
        role="button"
        tabindex="0"
        class="flex aspect-16/10 flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-dashed px-4 text-center select-none transition-all"
        :class="[
          isDragging
            ? 'border-primary bg-primary/10'
            : 'border-border/25 bg-background/40 hover:border-primary/60 hover:bg-primary/5 dark:border-white/15 dark:bg-white/2',
          disabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer',
        ]"
        @click="triggerPicker"
        @keydown.enter.prevent="triggerPicker"
        @keydown.space.prevent="triggerPicker"
        @dragover="handleDragOver"
        @dragleave="handleDragLeave"
        @drop="handleDrop"
      >
        <PhPlusCircle :size="22" class="text-foreground/55" />
        <span class="text-xs font-semibold text-foreground/80">Add Images</span>
        <span class="text-[11px] text-foreground/50">{{ remainingSlots }} left</span>
      </div>
    </div>

    <p v-if="displayError" role="alert" class="text-xs text-red-500">
      {{ displayError }}
    </p>
  </div>
</template>
