<script setup lang="ts">
import { PhMagnifyingGlass, PhX } from '@phosphor-icons/vue'

export interface SearchFieldProps {
  paramName?: string
  resetPageParam?: string | false
  placeholder?: string
  debounceMs?: number
  className?: string
}

const props = withDefaults(defineProps<SearchFieldProps>(), {
  paramName: 'search',
  resetPageParam: 'page',
  placeholder: 'Search...',
  debounceMs: 300,
  className: '',
})

const route = useRoute()
const router = useRouter()
const inputRef = ref<HTMLInputElement | null>(null)

const readParamFromRoute = (): string => {
  const raw = route.query[props.paramName]
  if (typeof raw === 'string') return raw
  if (Array.isArray(raw)) return raw[0] ?? ''
  return ''
}

const searchText = ref(readParamFromRoute())
let debounceTimer: ReturnType<typeof setTimeout> | undefined

// Keep input synced when URL query changes via browser history or external reset
watch(
  () => route.query[props.paramName],
  () => {
    const next = readParamFromRoute()
    if (next !== searchText.value.trim()) {
      searchText.value = next
    }
  },
)

const applySearchToUrl = (rawValue: string) => {
  const trimmed = rawValue.trim()
  const current = readParamFromRoute().trim()
  if (trimmed === current) return

  const nextQuery: Record<string, any> = { ...route.query }
  if (trimmed) {
    nextQuery[props.paramName] = trimmed
  } else {
    delete nextQuery[props.paramName]
  }

  if (props.resetPageParam && nextQuery[props.resetPageParam] !== undefined) {
    delete nextQuery[props.resetPageParam]
  }

  void router.replace({ query: nextQuery })
}

const handleInput = (val: string) => {
  searchText.value = val
  if (debounceTimer) clearTimeout(debounceTimer)
  debounceTimer = setTimeout(() => {
    applySearchToUrl(val)
  }, props.debounceMs)
}

const handleSubmit = () => {
  if (debounceTimer) clearTimeout(debounceTimer)
  applySearchToUrl(searchText.value)
}

const handleClear = () => {
  if (debounceTimer) clearTimeout(debounceTimer)
  searchText.value = ''
  applySearchToUrl('')
  inputRef.value?.focus()
}

onUnmounted(() => {
  if (debounceTimer) clearTimeout(debounceTimer)
})
</script>

<template>
  <form
    class="relative w-full sm:w-72"
    :class="className"
    @submit.prevent="handleSubmit"
  >
    <PhMagnifyingGlass
      :size="16"
      class="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-foreground/45"
    />
    <input
      ref="inputRef"
      type="search"
      :value="searchText"
      :placeholder="placeholder"
      :aria-label="placeholder"
      autocomplete="off"
      class="w-full pl-9 pr-9 py-2 rounded-lg border border-border/15 dark:border-white/10 bg-background/60 text-sm text-foreground placeholder:text-foreground/45 focus:outline-none focus:border-primary transition-colors [&::-webkit-search-cancel-button]:hidden"
      @input="handleInput(($event.target as HTMLInputElement).value)"
    />
    <button
      v-if="searchText"
      type="button"
      aria-label="Clear search"
      class="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded-md text-foreground/45 hover:text-foreground hover:bg-secondary/60 transition-colors cursor-pointer"
      @click="handleClear"
    >
      <PhX :size="14" />
    </button>
  </form>
</template>
