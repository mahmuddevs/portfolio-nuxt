<script setup lang="ts">
import { PhX } from '@phosphor-icons/vue'

export type ModalSize = 'sm' | 'md' | 'lg' | 'xl' | '2xl' | '3xl' | '4xl' | 'full'

const props = withDefaults(
  defineProps<{
    isOpen?: boolean
    title?: string
    description?: string
    size?: ModalSize
    showCloseButton?: boolean
    closeOnBackdropClick?: boolean
    closeOnEscape?: boolean
    contentClass?: string
    headerClass?: string
    bodyClass?: string
    footerClass?: string
    backdropClass?: string
    containerClass?: string
  }>(),
  {
    isOpen: true,
    title: '',
    description: '',
    size: 'lg',
    showCloseButton: true,
    closeOnBackdropClick: true,
    closeOnEscape: true,
    contentClass: '',
    headerClass: '',
    bodyClass: '',
    footerClass: '',
    backdropClass: '',
    containerClass: '',
  },
)

const emit = defineEmits<{
  close: []
}>()

const sizeClasses: Record<ModalSize, string> = {
  sm: 'max-w-sm',
  md: 'max-w-md',
  lg: 'max-w-lg',
  xl: 'max-w-xl',
  '2xl': 'max-w-2xl',
  '3xl': 'max-w-3xl',
  '4xl': 'max-w-4xl',
  full: 'max-w-[95vw]',
}

const handleClose = () => {
  emit('close')
}

let previousBodyOverflow = ''
let isBodyLocked = false

const lockBodyScroll = () => {
  if (!import.meta.client || isBodyLocked) return
  previousBodyOverflow = document.body.style.overflow
  document.body.style.overflow = 'hidden'
  isBodyLocked = true
}

const unlockBodyScroll = () => {
  if (!import.meta.client || !isBodyLocked) return
  document.body.style.overflow = previousBodyOverflow
  isBodyLocked = false
}

const handleKeyDown = (event: KeyboardEvent) => {
  if (props.closeOnEscape && event.key === 'Escape') {
    handleClose()
  }
}

watch(
  () => props.isOpen,
  (open) => {
    if (!import.meta.client) return
    if (open) {
      lockBodyScroll()
      document.addEventListener('keydown', handleKeyDown)
    } else {
      unlockBodyScroll()
      document.removeEventListener('keydown', handleKeyDown)
    }
  },
  { immediate: true },
)

onUnmounted(() => {
  if (!import.meta.client) return
  unlockBodyScroll()
  document.removeEventListener('keydown', handleKeyDown)
})
</script>

<template>
  <Teleport to="body">
    <Transition name="common-modal" :duration="{ enter: 180, leave: 140 }">
      <div
        v-if="isOpen"
        class="fixed inset-0 z-100 flex items-center justify-center p-4 sm:p-6 overflow-hidden whitespace-normal wrap-break-word text-start"
        :class="containerClass"
        role="dialog"
        aria-modal="true"
      >
        <div
          class="common-modal-backdrop fixed inset-0 bg-black/55 backdrop-blur-xs"
          :class="backdropClass"
          aria-hidden="true"
          @click="closeOnBackdropClick ? handleClose() : undefined"
        />

        <div
          class="common-modal-panel relative z-10 flex w-full flex-col max-h-[calc(100vh-2rem)] sm:max-h-[calc(100vh-3.5rem)] rounded-2xl border border-border/15 dark:border-white/10 bg-background text-foreground shadow-2xl overflow-hidden"
          :class="[sizeClasses[size] || sizeClasses.lg, contentClass]"
          @click.stop
        >
          <!-- Modal Header -->
          <div
            v-if="title || $slots.header || showCloseButton"
            class="relative shrink-0 select-none px-6 py-4 pe-12 border-b border-border/15 dark:border-white/10 flex items-center bg-background"
            :class="headerClass"
          >
            <div class="flex-1 min-w-0">
              <slot name="header">
                <div v-if="title">
                  <div class="flex items-center gap-2.5">
                    <slot name="icon" />
                    <p class="text-base sm:text-lg font-semibold text-foreground truncate">
                      {{ title }}
                    </p>
                  </div>
                  <p
                    v-if="description"
                    class="mt-0.5 text-xs sm:text-sm text-foreground/60 whitespace-pre-line"
                  >
                    {{ description }}
                  </p>
                </div>
              </slot>
            </div>

            <button
              v-if="showCloseButton"
              type="button"
              aria-label="Close modal"
              class="absolute top-3.5 inset-e-3.5 z-10 p-1.5 text-foreground/55 hover:text-foreground hover:bg-secondary/70 dark:hover:bg-white/5 rounded-lg transition-colors cursor-pointer inline-flex items-center justify-center"
              @click="handleClose"
            >
              <PhX :size="18" />
            </button>
          </div>

          <!-- Modal Body -->
          <div
            class="flex-1 min-h-0 overflow-y-auto px-6 py-5 overscroll-contain text-foreground text-sm leading-relaxed"
            :class="bodyClass"
          >
            <slot />
          </div>

          <!-- Modal Footer -->
          <div
            v-if="$slots.footer"
            class="shrink-0 select-none px-6 py-4 border-t border-border/15 dark:border-white/10 flex items-center justify-end gap-3 bg-secondary/20 dark:bg-white/2"
            :class="footerClass"
          >
            <slot name="footer" />
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
/* Animate only the dialog panel, keeping backdrop-filter un-flattened for instant blur */
.common-modal-enter-active .common-modal-panel,
.common-modal-leave-active .common-modal-panel {
  transition: opacity 0.16s cubic-bezier(0.16, 1, 0.3, 1), transform 0.16s cubic-bezier(0.16, 1, 0.3, 1);
}

.common-modal-enter-from .common-modal-panel,
.common-modal-leave-to .common-modal-panel {
  opacity: 0;
  transform: scale(0.96) translateY(6px);
}
</style>
