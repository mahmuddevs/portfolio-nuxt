<script lang="ts" setup>
import {
  PhArrowsOutSimple,
  PhArrowUpRight,
  PhCaretLeft,
  PhCaretRight,
  PhImages,
} from '@phosphor-icons/vue'

const props = defineProps<{
  images: string[]
  title: string
  liveUrl: string
}>()

const emit = defineEmits<{
  'open-lightbox': [index: number]
}>()

const activeIndex = ref(0)

watch(
  () => props.images,
  () => {
    activeIndex.value = 0
  },
)

const activeImage = computed(() => props.images[activeIndex.value] || props.images[0] || '')
const hasMultiple = computed(() => props.images.length > 1)

const liveHost = computed(() => {
  try {
    return new URL(props.liveUrl).hostname.replace(/^www\./, '')
  } catch {
    return props.liveUrl
  }
})

const goPrev = () => {
  if (!hasMultiple.value) return
  activeIndex.value = (activeIndex.value - 1 + props.images.length) % props.images.length
}

const goNext = () => {
  if (!hasMultiple.value) return
  activeIndex.value = (activeIndex.value + 1) % props.images.length
}
</script>

<template>
  <section
    v-if="activeImage"
    class="relative rounded-3xl border border-border/15 dark:border-white/10 bg-secondary/30 dark:bg-secondary/20 p-3.5 sm:p-5 lg:p-6 backdrop-blur-md shadow-sm overflow-hidden"
  >
    <!-- Subtle Ambient Accent Glow -->
    <div
      class="pointer-events-none absolute -top-24 left-1/3 h-64 w-64 rounded-full bg-primary/10 blur-[90px]"
    />

    <div
      class="relative z-10 grid gap-4 items-stretch"
      :class="hasMultiple ? 'grid-cols-1 lg:grid-cols-[minmax(0,1fr)_230px] xl:grid-cols-[minmax(0,1fr)_250px]' : 'max-w-4xl mx-auto'"
    >
      <!-- Main Browser-Framed Stage -->
      <div
        class="group relative flex flex-col rounded-2xl border border-border/15 dark:border-white/10 bg-background/80 dark:bg-background/60 shadow-xl overflow-hidden"
      >
        <!-- Compact Browser Chrome -->
        <div
          class="flex items-center justify-between gap-3 px-3.5 py-2.5 bg-secondary/70 dark:bg-secondary/50 border-b border-border/10 dark:border-white/8"
        >
          <div class="flex items-center gap-1.5 shrink-0">
            <span class="w-2.5 h-2.5 rounded-full bg-foreground/20 dark:bg-white/20" />
            <span class="w-2.5 h-2.5 rounded-full bg-foreground/20 dark:bg-white/20" />
            <span class="w-2.5 h-2.5 rounded-full bg-foreground/20 dark:bg-white/20" />
          </div>

          <CommonExternalLink
            v-if="liveUrl"
            :href="liveUrl"
            class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-background/80 dark:bg-background/50 border border-border/15 dark:border-white/8 text-[11px] font-mono text-foreground/70 hover:text-primary transition-colors max-w-[55%] truncate"
          >
            <span class="truncate">{{ liveHost }}</span>
            <PhArrowUpRight :size="11" class="shrink-0" />
          </CommonExternalLink>

          <div class="flex items-center gap-2 shrink-0">
            <span
              v-if="hasMultiple"
              class="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-background/70 dark:bg-white/5 text-[11px] font-semibold text-foreground/70"
            >
              {{ activeIndex + 1 }} / {{ images.length }}
            </span>
            <button
              type="button"
              aria-label="Open full-screen preview"
              class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-background/80 dark:bg-white/5 border border-border/15 dark:border-white/10 text-xs font-semibold text-foreground/80 hover:text-primary hover:border-primary/40 transition-colors cursor-pointer"
              @click="emit('open-lightbox', activeIndex)"
            >
              <PhArrowsOutSimple :size="13" />
              <span class="hidden sm:inline">Zoom</span>
            </button>
          </div>
        </div>

        <!-- Constrained Stage Viewport (never stretches oversized) -->
        <div
          class="relative flex items-center justify-center w-full h-60 sm:h-85 lg:h-105 bg-secondary/20 dark:bg-black/25 overflow-hidden p-2 sm:p-3"
        >
          <img
            :src="activeImage"
            :alt="`${title} preview ${activeIndex + 1}`"
            class="max-h-full max-w-full w-auto h-auto object-contain rounded-lg shadow-md cursor-zoom-in transition-transform duration-300 group-hover:scale-[1.01]"
            @click="emit('open-lightbox', activeIndex)"
          />

          <!-- Prev / Next Controls -->
          <template v-if="hasMultiple">
            <button
              type="button"
              aria-label="Previous screenshot"
              class="absolute left-3 top-1/2 -translate-y-1/2 flex h-9 w-9 items-center justify-center rounded-full bg-background/90 dark:bg-black/70 text-foreground dark:text-white border border-border/20 dark:border-white/15 shadow-lg backdrop-blur-sm opacity-90 sm:opacity-0 sm:group-hover:opacity-100 hover:border-primary hover:text-primary transition-all cursor-pointer"
              @click.stop="goPrev"
            >
              <PhCaretLeft :size="16" />
            </button>
            <button
              type="button"
              aria-label="Next screenshot"
              class="absolute right-3 top-1/2 -translate-y-1/2 flex h-9 w-9 items-center justify-center rounded-full bg-background/90 dark:bg-black/70 text-foreground dark:text-white border border-border/20 dark:border-white/15 shadow-lg backdrop-blur-sm opacity-90 sm:opacity-0 sm:group-hover:opacity-100 hover:border-primary hover:text-primary transition-all cursor-pointer"
              @click.stop="goNext"
            >
              <PhCaretRight :size="16" />
            </button>
          </template>
        </div>
      </div>

      <!-- Right / Bottom Filmstrip Rail -->
      <div
        v-if="hasMultiple"
        class="flex flex-col rounded-2xl border border-border/15 dark:border-white/10 bg-background/60 dark:bg-background/40 p-3 gap-3 min-h-0"
      >
        <div class="flex items-center justify-between px-1">
          <span class="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-foreground/65">
            <PhImages :size="14" class="text-primary" />
            Screens
          </span>
          <span class="text-[11px] font-semibold text-foreground/50">
            {{ images.length }} shots
          </span>
        </div>

        <div
          class="flex lg:flex-col gap-2.5 overflow-x-auto lg:overflow-x-hidden lg:overflow-y-auto lg:max-h-92 pr-0.5 pb-1 lg:pb-0"
        >
          <button
            v-for="(img, idx) in images"
            :key="`${img}-${idx}`"
            type="button"
            :aria-label="`View screenshot ${idx + 1}`"
            class="group/thumb relative flex items-center gap-2.5 shrink-0 w-36 lg:w-full p-1.5 rounded-xl border text-left transition-all duration-200 cursor-pointer"
            :class="
              idx === activeIndex
                ? 'border-primary bg-primary/10 dark:bg-primary/15 shadow-xs'
                : 'border-border/15 dark:border-white/8 bg-background/50 dark:bg-white/2 opacity-75 hover:opacity-100 hover:border-primary/40'
            "
            @click="activeIndex = idx"
          >
            <div class="relative aspect-16/10 w-16 sm:w-18 shrink-0 rounded-lg overflow-hidden bg-secondary/40 border border-border/10 dark:border-white/5">
              <img
                :src="img"
                :alt="`${title} thumbnail ${idx + 1}`"
                class="w-full h-full object-cover object-top"
                loading="lazy"
              />
            </div>

            <div class="min-w-0 flex-1 pr-1">
              <span
                class="block text-[11px] font-mono font-semibold"
                :class="idx === activeIndex ? 'text-primary' : 'text-foreground/50'"
              >
                {{ String(idx + 1).padStart(2, '0') }}
              </span>
              <span class="block text-xs font-medium text-foreground/80 truncate">
                Screen {{ idx + 1 }}
              </span>
            </div>
          </button>
        </div>

        <button
          type="button"
          class="hidden lg:inline-flex items-center justify-center gap-1.5 w-full py-2 rounded-xl border border-border/20 dark:border-white/10 bg-background/70 dark:bg-white/5 text-xs font-semibold text-foreground/80 hover:text-primary hover:border-primary/40 transition-colors cursor-pointer mt-auto"
          @click="emit('open-lightbox', activeIndex)"
        >
          <PhArrowsOutSimple :size="14" />
          <span>Full Screen Lightbox</span>
        </button>
      </div>
    </div>
  </section>
</template>
