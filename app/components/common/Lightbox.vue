<script setup lang="ts">
import {
  PhCaretLeft,
  PhCaretRight,
  PhMinus,
  PhPlus,
  PhSpinner,
  PhX,
} from '@phosphor-icons/vue'
import type { LightboxImage } from '~/types/lightbox'

export interface LightboxProps {
  images: LightboxImage[]
  initialIndex?: number
  open?: boolean
}

const props = withDefaults(defineProps<LightboxProps>(), {
  initialIndex: 0,
  open: true,
})

const emit = defineEmits<{
  close: []
}>()

const MIN_ZOOM = 1
const MAX_ZOOM = 4
const ZOOM_STEP = 0.5

const clampZoom = (z: number) => Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, z))

const CTRL =
  'flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-white/25 bg-black/60 text-white shadow-[0_4px_16px_rgba(0,0,0,.5)] backdrop-blur-sm transition-colors hover:bg-black/80 disabled:cursor-not-allowed disabled:opacity-40'

const mounted = ref(false)
const currentIndex = ref(props.initialIndex)
const zoom = ref(1)
const dragging = ref(false)
const imageLoading = ref(false)

const scrollerRef = ref<HTMLElement | null>(null)
const contentRef = ref<HTMLElement | null>(null)

let dragActive = false
let zoomVal = 1
let wheelAnchor: {
  ptX: number
  ptY: number
  relX: number
  relY: number
  prevZoom: number
} | null = null
const drag = { x: 0, y: 0, left: 0, top: 0 }
let previousBodyOverflow = ''

const isVisible = computed(() => mounted.value && props.open && props.images.length > 0)
const current = computed(() => props.images[currentIndex.value])

watch(
  () => props.initialIndex,
  (idx) => {
    currentIndex.value = idx
    zoom.value = 1
  },
)

watch(
  () => [props.open, currentIndex.value],
  () => {
    const img = current.value
    imageLoading.value = Boolean(img?.src && !img.videoId && !img.videoUrl && !img.render)
  },
  { immediate: true },
)

const close = () => {
  emit('close')
}

const goNext = () => {
  if (!props.images.length) return
  currentIndex.value = (currentIndex.value + 1) % props.images.length
  zoom.value = 1
}

const goPrev = () => {
  if (!props.images.length) return
  currentIndex.value = (currentIndex.value - 1 + props.images.length) % props.images.length
  zoom.value = 1
}

const zoomIn = () => {
  zoom.value = clampZoom(zoom.value + ZOOM_STEP)
}

const zoomOut = () => {
  zoom.value = clampZoom(zoom.value - ZOOM_STEP)
}

const handleKeyDown = (e: KeyboardEvent) => {
  if (!isVisible.value) return
  if (e.key === 'Escape') close()
  if (e.key === 'ArrowRight') goNext()
  if (e.key === 'ArrowLeft') goPrev()
  if (e.key === '+' || e.key === '=') zoomIn()
  if (e.key === '-') zoomOut()
  if (e.key === '0') zoom.value = 1
}

const handleWheel = (e: WheelEvent) => {
  const el = scrollerRef.value
  if (!el || e.deltaY === 0) return
  e.preventDefault()

  const prevZoom = zoomVal
  const lineMultiplier = e.deltaMode === 1 ? 24 : 1
  const delta = Math.max(-0.5, Math.min(0.5, -e.deltaY * lineMultiplier * 0.0025))
  const nextZoom = clampZoom(Math.round((prevZoom + delta) * 1000) / 1000)
  if (nextZoom === prevZoom) return

  const elRect = el.getBoundingClientRect()
  const contentRect = contentRef.value?.getBoundingClientRect()
  if (contentRect) {
    wheelAnchor = {
      ptX: e.clientX - contentRect.left,
      ptY: e.clientY - contentRect.top,
      relX: e.clientX - elRect.left,
      relY: e.clientY - elRect.top,
      prevZoom,
    }
  }
  zoom.value = nextZoom
}

watch(zoom, async (nextZ) => {
  zoomVal = nextZ
  await nextTick()
  const anchor = wheelAnchor
  const el = scrollerRef.value
  wheelAnchor = null
  if (!anchor || !el || nextZ === anchor.prevZoom) return
  const scale = nextZ / anchor.prevZoom
  el.scrollLeft = anchor.ptX * scale - anchor.relX
  el.scrollTop = anchor.ptY * scale - anchor.relY
})

const onPointerDown = (e: PointerEvent) => {
  const el = scrollerRef.value
  if (!el || zoom.value <= MIN_ZOOM || e.pointerType !== 'mouse') return
  e.preventDefault()
  drag.x = e.clientX
  drag.y = e.clientY
  drag.left = el.scrollLeft
  drag.top = el.scrollTop
  dragActive = true
  el.setPointerCapture(e.pointerId)
  dragging.value = true
}

const onPointerMove = (e: PointerEvent) => {
  const el = scrollerRef.value
  if (!dragActive || !el) return
  el.scrollLeft = drag.left - (e.clientX - drag.x)
  el.scrollTop = drag.top - (e.clientY - drag.y)
}

const endDrag = () => {
  dragActive = false
  dragging.value = false
}

const attachWheelListener = (el: HTMLElement | null, prevEl: HTMLElement | null) => {
  if (prevEl) {
    prevEl.removeEventListener('wheel', handleWheel)
  }
  if (el) {
    el.addEventListener('wheel', handleWheel, { passive: false })
  }
}

watch(scrollerRef, (el, prevEl) => {
  attachWheelListener(el, prevEl)
})

const applyScrollLock = (lock: boolean) => {
  if (!import.meta.client) return
  if (lock) {
    previousBodyOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
  } else {
    document.body.style.overflow = previousBodyOverflow
  }
}

watch(isVisible, (visible) => {
  applyScrollLock(visible)
})

onMounted(() => {
  mounted.value = true
  document.addEventListener('keydown', handleKeyDown)
  if (props.open && props.images.length > 0) {
    applyScrollLock(true)
  }
})

onUnmounted(() => {
  if (!import.meta.client) return
  document.removeEventListener('keydown', handleKeyDown)
  scrollerRef.value?.removeEventListener('wheel', handleWheel)
  applyScrollLock(false)
})
</script>

<template>
  <Teleport to="body">
    <div
      v-if="isVisible && current"
      class="fixed inset-0 z-200 flex items-center justify-center bg-black/90"
      @click="close"
    >
      <!-- Top bar: item action, zoom, close -->
      <div
        class="absolute top-4 inset-e-4 z-10 flex items-center gap-2"
        @click.stop
      >
        <slot name="action" :item="current" :index="currentIndex" />

        <button
          type="button"
          :class="CTRL"
          :disabled="zoom <= MIN_ZOOM"
          aria-label="Zoom out"
          @click="zoomOut"
        >
          <PhMinus :size="18" />
        </button>
        <button
          type="button"
          :class="CTRL"
          :disabled="zoom >= MAX_ZOOM"
          aria-label="Zoom in"
          @click="zoomIn"
        >
          <PhPlus :size="18" />
        </button>
        <button
          type="button"
          :class="CTRL"
          aria-label="Close lightbox"
          @click="close"
        >
          <PhX :size="20" />
        </button>
      </div>

      <!-- Prev -->
      <button
        v-if="images.length > 1"
        type="button"
        :class="`${CTRL} absolute top-1/2 inset-s-2 z-10 -translate-y-1/2 sm:inset-s-4`"
        aria-label="Previous image"
        @click.stop="goPrev"
      >
        <PhCaretLeft :size="18" />
      </button>

      <!-- Next -->
      <button
        v-if="images.length > 1"
        type="button"
        :class="`${CTRL} absolute top-1/2 inset-e-2 z-10 -translate-y-1/2 sm:inset-e-4`"
        aria-label="Next image"
        @click.stop="goNext"
      >
        <PhCaretRight :size="18" />
      </button>

      <!-- Media: custom slot/render, video, or image. Scrolls when zoomed in. -->
      <div
        class="relative flex h-full max-h-full w-full max-w-full flex-col items-center justify-center gap-3 px-1 pt-16 pb-14 sm:max-h-[92vh] sm:max-w-[96vw] sm:px-12"
        @click.stop
      >
        <div class="flex min-h-0 w-full flex-1 overflow-hidden">
          <div
            ref="scrollerRef"
            class="flex h-full w-full overflow-auto [&_img]:pointer-events-none"
            :class="[
              zoom > MIN_ZOOM
                ? dragging
                  ? 'cursor-grabbing select-none'
                  : 'cursor-grab'
                : '',
            ]"
            style="scrollbar-width: none"
            @pointerdown="onPointerDown"
            @pointermove="onPointerMove"
            @pointerup="endDrag"
            @pointercancel="endDrag"
            @dragstart.prevent
          >
            <div ref="contentRef" class="m-auto" :style="{ zoom }">
              <slot name="media" :item="current" :index="currentIndex">
                <component :is="current.render" v-if="current.render" />

                <div
                  v-else-if="current.videoId"
                  class="relative aspect-video w-[min(56rem,90vw)] overflow-hidden bg-black shadow-2xl"
                >
                  <iframe
                    :src="`https://www.youtube.com/embed/${current.videoId}?autoplay=1`"
                    :title="current.alt"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowfullscreen
                    class="h-full w-full border-0"
                  />
                </div>

                <div
                  v-else-if="current.videoUrl"
                  class="relative flex aspect-video w-[min(56rem,90vw)] items-center justify-center overflow-hidden bg-black shadow-2xl"
                >
                  <video
                    :src="current.videoUrl"
                    controls
                    autoplay
                    playsinline
                    :poster="current.src"
                    class="h-full w-full object-contain"
                  />
                </div>

                <div v-else class="relative flex items-center justify-center">
                  <PhSpinner
                    v-if="imageLoading"
                    :size="28"
                    class="animate-spin text-white/75 absolute"
                  />
                  <img
                    :src="current.src"
                    :alt="current.alt"
                    class="max-h-[calc(100dvh-11rem)] sm:max-h-[calc(92vh-12rem)] max-w-full object-contain transition-opacity duration-200"
                    :class="[imageLoading ? 'opacity-0' : 'opacity-100']"
                    @load="imageLoading = false"
                    @error="imageLoading = false"
                  />
                </div>
              </slot>
            </div>
          </div>
        </div>

        <p
          v-if="current.caption || current.alt"
          class="max-w-2xl rounded-full bg-black/40 px-4 py-1.5 text-center text-sm text-white/90 backdrop-blur-xs"
        >
          {{ current.caption || current.alt }}
        </p>
      </div>

      <!-- Counter -->
      <div
        v-if="images.length > 1"
        class="absolute bottom-4 inset-s-1/2 -translate-x-1/2 bg-white/10 backdrop-blur-sm px-3 py-1 rounded-full text-white text-sm"
      >
        {{ currentIndex + 1 }} / {{ images.length }}
      </div>
    </div>
  </Teleport>
</template>
