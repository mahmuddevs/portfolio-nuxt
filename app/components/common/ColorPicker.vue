<script setup lang="ts">
import { PhCaretDown } from '@phosphor-icons/vue'

export interface ColorPickerProps {
  modelValue?: string
  value?: string
  placeholder?: string
  disabled?: boolean
  className?: string
  presets?: string[]
  variant?: 'auto' | 'light' | 'dark'
}

const DEFAULT_PRESETS = [
  '#000000', // Black
  '#FFFFFF', // White
  '#64748B', // Slate
  '#EF4444', // Red
  '#F97316', // Orange
  '#F59E0B', // Amber
  '#10B981', // Emerald
  '#06B6D4', // Cyan
  '#3B82F6', // Blue
  '#1E3A8A', // Navy
  '#8B5CF6', // Violet
  '#EC4899', // Pink
]

const props = withDefaults(defineProps<ColorPickerProps>(), {
  modelValue: undefined,
  value: '',
  placeholder: 'Select color',
  disabled: false,
  className: '',
  presets: () => DEFAULT_PRESETS,
  variant: 'auto',
})

const emit = defineEmits<{
  'update:modelValue': [color: string]
  change: [color: string]
}>()

const isOpen = ref(false)
const containerRef = ref<HTMLElement | null>(null)
const hexInputRef = ref<HTMLInputElement | null>(null)

const activeValue = computed(() => props.modelValue ?? props.value ?? '')

function isValidHex(hex: string): boolean {
  return /^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/.test(hex.trim())
}

const currentColor = computed(() =>
  isValidHex(activeValue.value) ? activeValue.value : '#000000',
)

const emitColor = (color: string) => {
  emit('update:modelValue', color)
  emit('change', color)
}

watch(activeValue, (val) => {
  if (hexInputRef.value && hexInputRef.value.value !== val) {
    hexInputRef.value.value = val
  }
})

const handleClickOutside = (event: MouseEvent) => {
  if (containerRef.value && !containerRef.value.contains(event.target as Node)) {
    isOpen.value = false
  }
}

watch(isOpen, (open) => {
  if (!import.meta.client) return
  if (open) {
    document.addEventListener('mousedown', handleClickOutside)
    nextTick(() => {
      if (hexInputRef.value) {
        hexInputRef.value.value = activeValue.value
      }
    })
  } else {
    document.removeEventListener('mousedown', handleClickOutside)
  }
})

onUnmounted(() => {
  if (import.meta.client) {
    document.removeEventListener('mousedown', handleClickOutside)
  }
})

const handleHexInput = (e: Event) => {
  const val = (e.target as HTMLInputElement).value
  if (isValidHex(val)) {
    emitColor(val)
  }
}

const handleNativeColorChange = (e: Event) => {
  emitColor((e.target as HTMLInputElement).value)
}

const handleSelectPreset = (preset: string) => {
  emitColor(preset)
  isOpen.value = false
}

const handleClear = () => {
  emitColor('')
  isOpen.value = false
}

const triggerClasses = computed(() => {
  if (props.variant === 'light') {
    if (props.disabled) return 'opacity-50 cursor-not-allowed border-zinc-200 bg-zinc-50 text-zinc-400'
    if (isOpen.value) return 'bg-white border-primary ring-2 ring-primary/15 shadow-xs text-zinc-900'
    return 'bg-white border-zinc-200 hover:border-zinc-300 hover:bg-zinc-50/60 shadow-xs text-zinc-900'
  }
  if (props.variant === 'dark') {
    if (props.disabled) return 'opacity-50 cursor-not-allowed border-white/10 bg-zinc-900 text-zinc-400'
    if (isOpen.value) return 'bg-zinc-900 border-primary ring-2 ring-primary/20 text-zinc-100'
    return 'bg-zinc-900 border-white/15 hover:border-white/25 text-zinc-100'
  }
  if (props.disabled) {
    return 'opacity-50 cursor-not-allowed border-border/20 dark:border-white/10 bg-secondary/30 text-foreground/45'
  }
  if (isOpen.value) {
    return 'bg-background border-primary ring-2 ring-primary/20 shadow-xs text-foreground'
  }
  return 'bg-background border-border/20 dark:border-white/10 hover:border-border/40 dark:hover:border-white/20 shadow-xs text-foreground'
})

const popoverClasses = computed(() => {
  if (props.variant === 'light') {
    return 'bg-white border border-zinc-200 text-zinc-900'
  }
  if (props.variant === 'dark') {
    return 'bg-zinc-900 border border-white/15 text-zinc-100'
  }
  return 'bg-background border border-border/20 dark:border-white/10 text-foreground'
})
</script>

<template>
  <div ref="containerRef" class="relative inline-block w-full" :class="className">
    <button
      type="button"
      :disabled="disabled"
      class="w-full flex items-center gap-2.5 px-4 py-2.5 h-10.5 min-h-10.5 border rounded-xl cursor-pointer transition-all text-left"
      :class="triggerClasses"
      @click="!disabled && (isOpen = !isOpen)"
    >
      <span
        class="w-5 h-5 rounded-full shrink-0 shadow-xs border border-border/30 dark:border-white/20"
        :style="{
          backgroundColor: isValidHex(activeValue) ? activeValue : 'transparent',
        }"
      />
      <span class="text-sm font-mono font-medium truncate flex-1">
        {{ activeValue || placeholder }}
      </span>
      <PhCaretDown
        :size="14"
        class="shrink-0 text-foreground/50 transition-transform duration-200"
        :class="{ 'rotate-180 text-primary': isOpen }"
      />
    </button>

    <transition
      enter-active-class="transition duration-150 ease-out"
      enter-from-class="opacity-0 scale-95"
      enter-to-class="opacity-100 scale-100"
      leave-active-class="transition duration-100 ease-in"
      leave-from-class="opacity-100 scale-100"
      leave-to-class="opacity-0 scale-95"
    >
      <div
        v-if="isOpen"
        class="absolute z-50 mt-1.5 p-3.5 rounded-2xl shadow-xl w-68 space-y-3"
        :class="popoverClasses"
      >
        <div class="flex items-center gap-2">
          <div
            class="relative w-8 h-8 rounded-lg overflow-hidden shrink-0 shadow-xs cursor-pointer border border-border/25 dark:border-white/15"
          >
            <input
              type="color"
              :value="currentColor"
              class="absolute -top-2 -inset-s-2 w-12 h-12 cursor-pointer border-0"
              @input="handleNativeColorChange"
            />
          </div>
          <div class="flex-1">
            <input
              ref="hexInputRef"
              type="text"
              :value="activeValue"
              placeholder="#000000"
              maxlength="7"
              class="w-full px-2.5 py-1.5 text-xs font-mono rounded-lg transition-colors focus:outline-none border border-border/20 dark:border-white/15 bg-secondary/30 dark:bg-white/5 focus:border-primary focus:ring-1 focus:ring-primary/25"
              @input="handleHexInput"
            />
          </div>
          <button
            v-if="activeValue"
            type="button"
            class="text-xs transition-colors px-1 cursor-pointer font-medium text-foreground/55 hover:text-red-500"
            title="Clear color"
            @click="handleClear"
          >
            Clear
          </button>
        </div>

        <div>
          <span class="text-[10px] font-bold uppercase tracking-wider block mb-1.5 text-foreground/50">
            Presets
          </span>
          <div class="grid grid-cols-6 gap-1.5">
            <button
              v-for="preset in presets"
              :key="preset"
              type="button"
              class="w-7 h-7 rounded-lg border transition-transform hover:scale-110 shadow-xs cursor-pointer"
              :class="[
                activeValue.toLowerCase() === preset.toLowerCase()
                  ? 'border-primary ring-2 ring-primary/30 scale-105'
                  : 'border-border/25 dark:border-white/15 hover:border-border/50',
              ]"
              :style="{ backgroundColor: preset }"
              :title="preset"
              @click="handleSelectPreset(preset)"
            />
          </div>
        </div>
      </div>
    </transition>
  </div>
</template>
