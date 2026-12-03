<script setup lang="ts">
import {
  PhCaretDown,
  PhCheck,
  PhMagnifyingGlass,
  PhSpinner,
  PhX,
} from '@phosphor-icons/vue'
import type { LoadOptions, SelectOptionItem } from '~/types/select'

interface AsyncState {
  items: SelectOptionItem[]
  search: string
  page: number
  hasMore: boolean
  status: 'loading' | 'loading-more' | 'idle'
  error: string | null
}

export interface SelectProps {
  modelValue?: string | string[]
  value?: string | string[]
  multiple?: boolean
  options?: SelectOptionItem[]
  loadOptions?: LoadOptions
  searchable?: boolean
  searchPlaceholder?: string
  debounceMs?: number
  pageSize?: number
  selectedLabel?: string
  noOptionsMessage?: string
  loadingMessage?: string
  placeholder?: string
  defaultOptionLabel?: string
  hasDefaultOption?: boolean
  prefix?: string
  error?: string
  disabled?: boolean
  className?: string
  triggerClassName?: string
  size?: 'sm' | 'md' | 'lg'
}

const props = withDefaults(defineProps<SelectProps>(), {
  modelValue: undefined,
  value: undefined,
  multiple: false,
  options: undefined,
  loadOptions: undefined,
  searchable: undefined,
  searchPlaceholder: 'Search options...',
  debounceMs: 300,
  pageSize: 10,
  selectedLabel: undefined,
  noOptionsMessage: 'No options found',
  loadingMessage: 'Loading options...',
  placeholder: 'Select an option',
  defaultOptionLabel: undefined,
  hasDefaultOption: false,
  prefix: undefined,
  error: undefined,
  disabled: false,
  className: '',
  triggerClassName: '',
  size: 'md',
})

const emit = defineEmits<{
  'update:modelValue': [value: any]
  change: [value: any]
}>()

// Slot-based <CommonSelectOption> registry
const slotOptionsMap = reactive(new Map<symbol, SelectOptionItem>())
provide('common-select-register', (id: symbol, item: SelectOptionItem) => {
  slotOptionsMap.set(id, item)
})
provide('common-select-unregister', (id: symbol) => {
  slotOptionsMap.delete(id)
})

const activeValue = computed(() => props.modelValue ?? props.value)
const selected = computed<string[]>(() => {
  const v = activeValue.value
  return Array.isArray(v) ? v : v ? [v] : []
})
const hasValue = computed(() => selected.value.length > 0)
const isAsync = computed(() => Boolean(props.loadOptions))
const isSearchable = computed(() => props.searchable ?? isAsync.value)

const search = ref('')
const initialAsyncState = (): AsyncState => ({
  items: [],
  search: '',
  page: 1,
  hasMore: false,
  status: 'loading',
  error: null,
})
const remote = ref<AsyncState>(initialAsyncState())
const pickedLabels = ref<Record<string, string>>({})

const searchInputRef = ref<HTMLInputElement | null>(null)
const containerRef = ref<HTMLElement | null>(null)
const menuRef = ref<HTMLElement | null>(null)

let debounceTimer: ReturnType<typeof setTimeout> | undefined
let requestCounter = 0

const isOpen = ref(false)
const openDirection = ref<'down' | 'up'>('down')
const horizontalAlign = ref<'left' | 'right'>('left')
const menuMaxHeight = ref(240)
const anchor = ref<{
  top: number
  bottom: number
  left: number
  right: number
  width: number
} | null>(null)

const mounted = ref(false)
onMounted(() => {
  mounted.value = true
})

function getBoundary(el: HTMLElement) {
  const box = el.closest<HTMLElement>('.cont, main')
  if (!box) return { left: 16, right: window.innerWidth - 16 }
  const rect = box.getBoundingClientRect()
  const style = getComputedStyle(box)
  return {
    left: rect.left + parseFloat(style.paddingLeft),
    right: rect.right - parseFloat(style.paddingRight),
  }
}

const calculatePlacement = () => {
  if (!containerRef.value || !import.meta.client) return
  const rect = containerRef.value.getBoundingClientRect()
  const spaceBelow = window.innerHeight - rect.bottom - 12
  const spaceAbove = rect.top - 12
  const preferredHeight = isSearchable.value ? 300 : 240

  anchor.value = {
    top: rect.top,
    bottom: rect.bottom,
    left: rect.left,
    right: rect.right,
    width: rect.width,
  }

  if (spaceBelow < preferredHeight && spaceAbove > spaceBelow) {
    openDirection.value = 'up'
    menuMaxHeight.value = Math.min(preferredHeight, Math.max(120, spaceAbove))
  } else {
    openDirection.value = 'down'
    menuMaxHeight.value = Math.min(preferredHeight, Math.max(120, spaceBelow))
  }

  const boundary = getBoundary(containerRef.value)
  const spaceOnRight = boundary.right - rect.left
  const spaceOnLeft = rect.right - boundary.left
  const estimatedMenuWidth = isSearchable.value
    ? Math.max(rect.width, 260)
    : menuRef.value?.offsetWidth || 230

  if (spaceOnRight < estimatedMenuWidth && spaceOnLeft >= spaceOnRight) {
    horizontalAlign.value = 'right'
  } else {
    horizontalAlign.value = 'left'
  }
}

const fetchPage = (term: string, page: number) => {
  if (!props.loadOptions) return
  const request = ++requestCounter
  remote.value = {
    ...(page === 1 ? initialAsyncState() : remote.value),
    status: page === 1 ? 'loading' : 'loading-more',
    error: null,
  }

  props.loadOptions({ search: term, page, limit: props.pageSize }).then(
    (result) => {
      if (request !== requestCounter) return
      remote.value = {
        items: page === 1 ? result.options : [...remote.value.items, ...result.options],
        search: term,
        page,
        hasMore: result.hasMore,
        status: 'idle',
        error: null,
      }
    },
    (err: unknown) => {
      if (request !== requestCounter) return
      remote.value = {
        ...remote.value,
        search: term,
        status: 'idle',
        error: err instanceof Error ? err.message : 'Failed to load options',
      }
    },
  )
}

const handleSearch = (next: string) => {
  search.value = next
  if (!isAsync.value) return
  if (debounceTimer) clearTimeout(debounceTimer)
  requestCounter++
  remote.value = initialAsyncState()
  debounceTimer = setTimeout(() => fetchPage(next.trim(), 1), props.debounceMs)
}

const handleScroll = (event: Event) => {
  if (
    !isAsync.value ||
    !remote.value.hasMore ||
    remote.value.status !== 'idle' ||
    remote.value.error
  ) {
    return
  }
  const el = event.currentTarget as HTMLElement
  if (el.scrollHeight - el.scrollTop - el.clientHeight < 45) {
    fetchPage(remote.value.search, remote.value.page + 1)
  }
}

const handleToggle = () => {
  if (props.disabled) return
  if (!isOpen.value) {
    search.value = ''
    calculatePlacement()
    isOpen.value = true
    fetchPage('', 1)
  } else {
    isOpen.value = false
  }
}

// Track trigger movement while searchable menu is open
let rafId = 0
const stopTracking = () => {
  if (rafId) {
    cancelAnimationFrame(rafId)
    rafId = 0
  }
}

const startTracking = () => {
  stopTracking()
  let previous = ''
  const track = () => {
    const rect = containerRef.value?.getBoundingClientRect()
    if (rect) {
      const next = [
        rect.top,
        rect.left,
        rect.width,
        rect.height,
        window.innerWidth,
        window.innerHeight,
      ].join()
      if (next !== previous) {
        previous = next
        calculatePlacement()
      }
    }
    rafId = requestAnimationFrame(track)
  }
  track()
}

const handleClickOutside = (event: MouseEvent) => {
  const target = event.target as Node
  if (
    containerRef.value &&
    !containerRef.value.contains(target) &&
    !menuRef.value?.contains(target)
  ) {
    isOpen.value = false
  }
}

const handlePageMove = (event: Event) => {
  if (isSearchable.value) return
  const target = event.target
  if (target instanceof Node && menuRef.value?.contains(target)) return
  isOpen.value = false
}

const handleKeyDown = (event: KeyboardEvent) => {
  if (event.key === 'Escape' && isOpen.value) {
    isOpen.value = false
  }
}

watch(isOpen, async (open) => {
  if (!import.meta.client) return
  if (open) {
    document.addEventListener('mousedown', handleClickOutside)
    window.addEventListener('keydown', handleKeyDown)
    window.addEventListener('scroll', handlePageMove, true)
    window.addEventListener('resize', handlePageMove)

    await nextTick()
    if (isSearchable.value) {
      searchInputRef.value?.focus({ preventScroll: true })
      startTracking()
    } else if (containerRef.value && menuRef.value) {
      const rect = containerRef.value.getBoundingClientRect()
      const menuWidth = menuRef.value.offsetWidth
      const boundary = getBoundary(containerRef.value)
      const spaceOnRight = boundary.right - rect.left
      if (spaceOnRight < menuWidth && rect.right - boundary.left >= menuWidth) {
        horizontalAlign.value = 'right'
      } else if (spaceOnRight >= menuWidth) {
        horizontalAlign.value = 'left'
      }
    }
  } else {
    if (debounceTimer) clearTimeout(debounceTimer)
    requestCounter++
    stopTracking()
    document.removeEventListener('mousedown', handleClickOutside)
    window.removeEventListener('keydown', handleKeyDown)
    window.removeEventListener('scroll', handlePageMove, true)
    window.removeEventListener('resize', handlePageMove)
  }
})

onUnmounted(() => {
  if (!import.meta.client) return
  if (debounceTimer) clearTimeout(debounceTimer)
  stopTracking()
  document.removeEventListener('mousedown', handleClickOutside)
  window.removeEventListener('keydown', handleKeyDown)
  window.removeEventListener('scroll', handlePageMove, true)
  window.removeEventListener('resize', handlePageMove)
})

const sourceItems = computed<SelectOptionItem[]>(() => {
  if (isAsync.value) return remote.value.items
  if (props.options) return props.options
  return Array.from(slotOptionsMap.values())
})

const items = computed<SelectOptionItem[]>(() => {
  const seen = new Set<string>(props.hasDefaultOption ? [''] : [])
  return sourceItems.value.filter((item) => {
    if (seen.has(item.value)) return false
    seen.add(item.value)
    return true
  })
})

const visibleItems = computed<SelectOptionItem[]>(() => {
  const q = isAsync.value || !isSearchable.value ? '' : search.value.trim().toLowerCase()
  if (!q) return items.value
  return items.value.filter((item) =>
    (item.searchText ?? item.label ?? item.value).toLowerCase().includes(q),
  )
})

const selectedValueLabel = computed(() => {
  const labels = new Map<string, string>()
  for (const item of items.value) {
    if (selected.value.includes(item.value)) {
      labels.set(item.value, item.searchText ?? item.label)
    }
  }
  for (const v of selected.value) {
    if (!labels.has(v) && v in pickedLabels.value) {
      labels.set(v, pickedLabels.value[v]!)
    }
  }
  if (labels.size > 0) {
    return Array.from(labels.values()).join(', ')
  }
  if (hasValue.value) {
    return props.selectedLabel
  }
  return props.hasDefaultOption ? (props.defaultOptionLabel || props.placeholder) : null
})

const handleSelect = (optionValue: string) => {
  const picked = isAsync.value
    ? items.value.find((item) => item.value === optionValue)
    : undefined
  if (picked) {
    pickedLabels.value = {
      ...pickedLabels.value,
      [optionValue]: picked.searchText ?? picked.label,
    }
  }

  if (props.multiple) {
    const next =
      optionValue === ''
        ? []
        : selected.value.includes(optionValue)
          ? selected.value.filter((v) => v !== optionValue)
          : [...selected.value, optionValue]
    emit('update:modelValue', next)
    emit('change', next)
    return
  }

  emit('update:modelValue', optionValue)
  emit('change', optionValue)
  isOpen.value = false
}

const triggerComputedClasses = computed(() => {
  const bgClass = props.triggerClassName
    ? props.triggerClassName
    : props.className.includes('bg-')
      ? ''
      : 'bg-background'

  const hasCustomRounded = props.triggerClassName.includes('rounded-')
  const hasCustomHeight =
    props.triggerClassName.includes('h-') || props.triggerClassName.includes('min-h-')

  const sizeMap = {
    sm: `px-3.5 py-2 text-xs ${hasCustomRounded ? '' : 'rounded-xl'} ${hasCustomHeight ? '' : 'h-[36px] min-h-[36px]'}`,
    md: `px-4 py-2.5 text-sm ${hasCustomRounded ? '' : 'rounded-xl'} ${hasCustomHeight ? '' : 'h-[42px] min-h-[42px]'}`,
    lg: `px-4 py-3 text-sm ${hasCustomRounded ? '' : 'rounded-xl'} ${hasCustomHeight ? '' : 'h-[46px] min-h-[46px]'}`,
  }[props.size]

  const defaultBorder = props.error
    ? 'border-red-500/60 focus:ring-2 focus:ring-red-500/20'
    : isOpen.value
      ? 'border-primary ring-1 ring-primary/20 shadow-xs'
      : 'border-border/15 dark:border-white/10 hover:border-border/35 dark:hover:border-white/20 focus:border-primary focus:ring-1 focus:ring-primary/20'

  const hasCustomBorderColor =
    props.triggerClassName.includes('border-') || /\bborder\b/.test(props.triggerClassName)
  const hasBorderNone = /\bborder-0\b/.test(props.triggerClassName)
  const borderWidth = hasBorderNone ? '' : 'border'

  const borderClass = hasCustomBorderColor
    ? props.error
      ? `${borderWidth} border-red-500/60 focus:border-red-500 focus:ring-2 focus:ring-red-500/20`
      : borderWidth
    : `${borderWidth} ${defaultBorder}`

  return [
    sizeMap,
    borderClass,
    bgClass,
    props.disabled ? 'opacity-60 cursor-not-allowed' : '',
  ]
})

const menuStyle = computed(() => {
  if (!anchor.value || !import.meta.client) return {}
  return {
    maxHeight: `${menuMaxHeight.value}px`,
    minWidth: `${anchor.value.width}px`,
    ...(isSearchable.value ? { width: `${Math.max(anchor.value.width, 260)}px` } : {}),
    ...(openDirection.value === 'up'
      ? { bottom: `${window.innerHeight - anchor.value.top + 8}px` }
      : { top: `${anchor.value.bottom + 8}px` }),
    ...(horizontalAlign.value === 'right'
      ? { right: `${window.innerWidth - anchor.value.right}px` }
      : { left: `${anchor.value.left}px` }),
  }
})
</script>

<template>
  <div
    ref="containerRef"
    class="relative"
    :class="[className ? className : 'w-full', isOpen ? 'z-60' : '']"
  >
    <!-- Slot registration mount -->
    <slot />

    <!-- Trigger Button -->
    <button
      type="button"
      :disabled="disabled"
      class="w-full text-left outline-none transition-all flex items-center justify-between cursor-pointer select-none"
      :class="triggerComputedClasses"
      @click="handleToggle"
    >
      <span class="flex items-center gap-1.5 truncate me-2">
        <span v-if="prefix || $slots.prefix" class="text-foreground/55 font-medium shrink-0">
          <slot name="prefix">{{ prefix }}</slot>
        </span>
        <span
          class="truncate font-normal"
          :class="[!hasValue ? 'text-foreground/45' : 'text-foreground']"
        >
          {{ selectedValueLabel || placeholder }}
        </span>
      </span>
      <span class="inline-flex items-center shrink-0 ms-auto">
        <PhCaretDown
          :size="14"
          class="transition-transform duration-200 shrink-0"
          :class="[isOpen ? 'rotate-180 text-primary' : 'text-foreground/50']"
        />
      </span>
    </button>

    <span v-if="error" class="text-red-500 text-xs mt-1 block">{{ error }}</span>

    <!-- Portalled Menu -->
    <Teleport to="body">
      <div
        v-if="mounted && isOpen && anchor"
        ref="menuRef"
        :style="menuStyle"
        class="fixed z-110 flex w-max max-w-[calc(100vw-32px)] flex-col overflow-hidden bg-background border border-border/20 dark:border-white/10 rounded-xl shadow-2xl p-1.5"
      >
        <div v-if="isSearchable" class="relative mb-1.5 shrink-0">
          <PhMagnifyingGlass
            :size="15"
            class="pointer-events-none absolute top-1/2 -translate-y-1/2 inset-s-3 text-foreground/45"
          />
          <input
            ref="searchInputRef"
            type="text"
            role="searchbox"
            :value="search"
            :placeholder="searchPlaceholder"
            :aria-label="searchPlaceholder"
            autocomplete="off"
            class="h-9 w-full rounded-lg border border-border/20 dark:border-white/10 bg-secondary/30 dark:bg-white/5 ps-9 pe-9 text-sm text-foreground outline-none transition-all placeholder:text-foreground/45 focus:border-primary focus:ring-1 focus:ring-primary/20"
            @input="handleSearch(($event.target as HTMLInputElement).value)"
          />
          <button
            v-if="search"
            type="button"
            aria-label="Clear search"
            class="absolute inset-y-0 inset-e-1 my-auto flex size-7 cursor-pointer items-center justify-center rounded-full text-foreground/45 transition-colors hover:bg-secondary hover:text-foreground"
            @click="
              () => {
                handleSearch('')
                searchInputRef?.focus()
              }
            "
          >
            <PhX :size="14" />
          </button>
        </div>

        <div class="min-h-0 flex-1 overflow-y-auto" @scroll="handleScroll">
          <!-- Default empty option -->
          <button
            v-if="hasDefaultOption && !search"
            type="button"
            class="w-full text-left px-3 py-2 text-sm rounded-lg transition-all flex items-center justify-between cursor-pointer"
            :class="[
              !hasValue
                ? 'bg-primary/10 text-primary font-semibold'
                : 'text-foreground/60 hover:bg-secondary/60 dark:hover:bg-white/5 hover:text-foreground',
            ]"
            @click="handleSelect('')"
          >
            <span class="truncate">{{ defaultOptionLabel || placeholder }}</span>
            <PhCheck v-if="!hasValue" :size="14" class="text-primary shrink-0 ms-2" />
          </button>

          <button
            v-for="item in visibleItems"
            :key="item.value"
            type="button"
            :disabled="item.disabled"
            class="w-full text-left px-3 py-2 text-sm rounded-lg transition-all flex items-center justify-between cursor-pointer gap-2 disabled:cursor-not-allowed disabled:opacity-50"
            :class="[
              selected.includes(item.value)
                ? 'bg-primary/10 text-primary font-semibold'
                : 'text-foreground hover:bg-secondary/60 dark:hover:bg-white/5',
            ]"
            @click="handleSelect(item.value)"
          >
            <span class="truncate">
              <component :is="item.render" v-if="item.render" />
              <template v-else>{{ item.label }}</template>
            </span>
            <PhCheck
              v-if="selected.includes(item.value)"
              :size="14"
              class="text-primary shrink-0 ms-2"
            />
          </button>

          <div
            v-if="isAsync && remote.status !== 'idle'"
            role="status"
            class="flex items-center justify-center gap-2 py-4 text-xs text-foreground/55"
          >
            <PhSpinner :size="16" class="animate-spin text-primary" />
            <span>
              {{ remote.status === 'loading' ? loadingMessage : 'Loading more...' }}
            </span>
          </div>

          <div
            v-else-if="isAsync && remote.error"
            role="alert"
            class="px-3 py-4 text-center text-xs text-red-500"
          >
            <p class="mb-2">{{ remote.error }}</p>
            <button
              type="button"
              class="cursor-pointer rounded-lg border border-border/20 px-3 py-1.5 font-semibold text-foreground hover:bg-secondary"
              @click="
                fetchPage(
                  remote.search,
                  remote.items.length ? remote.page + 1 : 1,
                )
              "
            >
              Retry
            </button>
          </div>

          <CommonNoData
            v-else-if="visibleItems.length === 0"
            :icon="PhMagnifyingGlass"
            :title="noOptionsMessage"
            :message="search ? 'Try a different search term.' : ''"
            class="my-2! py-5! px-3! border-0! bg-transparent!"
          />
        </div>
      </div>
    </Teleport>
  </div>
</template>
