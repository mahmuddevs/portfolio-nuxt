<script setup lang="ts">
import {
  PhArrowSquareOut,
  PhCircleNotch,
  PhFilePdf,
  PhTrash,
  PhUploadSimple,
} from '@phosphor-icons/vue'

const props = withDefaults(
  defineProps<{
    id?: string
    label: string
    required?: boolean
    file?: File | null
    preview?: File | null
    existingUrl?: string | null
    existingPreviewUrl?: string | null
    rendering?: boolean
    error?: string
    disabled?: boolean
    removable?: boolean
    hint?: string
  }>(),
  {
    id: 'pdf-upload',
    required: false,
    file: null,
    preview: null,
    existingUrl: null,
    existingPreviewUrl: null,
    rendering: false,
    error: '',
    disabled: false,
    removable: false,
    hint: 'PDF only, max 10MB. The first page is used as preview.',
  },
)

const emit = defineEmits<{
  pick: [file: File]
  remove: []
}>()

const inputRef = ref<HTMLInputElement | null>(null)
const objectUrl = ref<string | null>(null)

watch(
  () => props.preview,
  (nextPreview, _prev, onCleanup) => {
    if (objectUrl.value) {
      URL.revokeObjectURL(objectUrl.value)
      objectUrl.value = null
    }
    if (nextPreview && import.meta.client) {
      const nextUrl = URL.createObjectURL(nextPreview)
      objectUrl.value = nextUrl
      onCleanup(() => {
        URL.revokeObjectURL(nextUrl)
      })
    }
  },
  { immediate: true },
)

onUnmounted(() => {
  if (objectUrl.value) {
    URL.revokeObjectURL(objectUrl.value)
    objectUrl.value = null
  }
})

// A newly picked file hides the stored preview even before its own render finishes
const shownPreviewUrl = computed(() =>
  props.file ? objectUrl.value : (props.existingPreviewUrl ?? null),
)

const hasFile = computed(() => Boolean(props.file || props.existingUrl))

const handleFileChange = (event: Event) => {
  const input = event.target as HTMLInputElement
  const next = input.files?.[0]
  // Clear so picking the exact same file again still fires change
  input.value = ''
  if (next) {
    emit('pick', next)
  }
}
</script>

<template>
  <div class="flex flex-col gap-2">
    <span class="text-xs font-semibold text-foreground/75 uppercase tracking-wider">
      {{ label }}
      <span v-if="required" class="text-red-500"> *</span>
    </span>

    <div class="flex items-start gap-4">
      <div
        class="relative grid h-40 w-28 shrink-0 place-items-center overflow-hidden rounded-xl border border-border/20 dark:border-white/10 bg-secondary/40 dark:bg-white/3 text-foreground/45"
      >
        <img
          v-if="shownPreviewUrl"
          :src="shownPreviewUrl"
          alt="PDF preview"
          class="h-full w-full object-contain bg-white"
        />
        <PhCircleNotch v-else-if="rendering" :size="26" class="animate-spin text-primary" />
        <PhFilePdf v-else :size="28" weight="duotone" class="text-foreground/45" />
      </div>

      <div class="flex min-w-0 flex-1 flex-col items-start gap-2.5">
        <input
          :id="id"
          ref="inputRef"
          type="file"
          accept="application/pdf,.pdf"
          :disabled="disabled"
          class="hidden"
          @change="handleFileChange"
        />

        <div class="flex flex-wrap items-center gap-2">
          <button
            type="button"
            :disabled="disabled || rendering"
            class="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-border/20 dark:border-white/10 bg-background/80 px-3.5 py-2 text-xs font-semibold text-foreground transition-colors hover:bg-secondary/70 dark:hover:bg-white/5 disabled:cursor-not-allowed disabled:opacity-50"
            @click="inputRef?.click()"
          >
            <PhUploadSimple :size="15" class="text-primary" />
            <span>{{ hasFile ? 'Change PDF' : 'Choose PDF' }}</span>
          </button>

          <button
            v-if="removable && hasFile"
            type="button"
            :disabled="disabled || rendering"
            class="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-red-500/25 px-3 py-2 text-xs font-semibold text-red-500 transition-colors hover:bg-red-500/10 disabled:cursor-not-allowed disabled:opacity-50"
            @click="emit('remove')"
          >
            <PhTrash :size="14" />
            <span>Remove</span>
          </button>
        </div>

        <p v-if="file" class="max-w-full truncate text-xs font-medium text-foreground">
          {{ file.name }}
        </p>
        <a
          v-else-if="existingUrl"
          :href="existingUrl"
          target="_blank"
          rel="noopener noreferrer"
          class="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
        >
          <span>View current PDF</span>
          <PhArrowSquareOut :size="13" />
        </a>

        <p class="text-xs text-foreground/55" aria-live="polite">
          {{ rendering ? 'Creating preview...' : hint }}
        </p>

        <p v-if="error" role="alert" class="text-xs text-red-500">
          {{ error }}
        </p>
      </div>
    </div>
  </div>
</template>
