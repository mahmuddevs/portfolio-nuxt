<script setup lang="ts">
import type { LoadOptions, SelectOptionItem } from '~/types/select'

export interface FilterSelectProps {
  paramName: string
  resetPageParam?: string | false
  options?: SelectOptionItem[]
  loadOptions?: LoadOptions
  multiple?: boolean
  searchable?: boolean
  searchPlaceholder?: string
  placeholder?: string
  defaultOptionLabel?: string
  hasDefaultOption?: boolean
  prefix?: string
  disabled?: boolean
  className?: string
  triggerClassName?: string
  size?: 'sm' | 'md' | 'lg'
}

const props = withDefaults(defineProps<FilterSelectProps>(), {
  resetPageParam: 'page',
  options: undefined,
  loadOptions: undefined,
  multiple: false,
  searchable: undefined,
  searchPlaceholder: 'Search options...',
  placeholder: 'Filter',
  defaultOptionLabel: 'All',
  hasDefaultOption: true,
  prefix: undefined,
  disabled: false,
  className: 'w-full sm:w-48',
  triggerClassName: 'h-[38px] min-h-[38px] rounded-lg bg-background/60',
  size: 'md',
})

const route = useRoute()
const router = useRouter()

const currentValue = computed<string | string[]>(() => {
  const raw = route.query[props.paramName]
  if (props.multiple) {
    if (Array.isArray(raw)) {
      return raw.flatMap((v) => (typeof v === 'string' ? v.split(',') : [])).filter(Boolean)
    }
    if (typeof raw === 'string' && raw.trim()) {
      return raw.split(',').map((v) => v.trim()).filter(Boolean)
    }
    return []
  }

  if (typeof raw === 'string') return raw
  if (Array.isArray(raw)) return raw[0] ?? ''
  return ''
})

const handleChange = (next: string | string[]) => {
  const nextQuery: Record<string, any> = { ...route.query }

  if (Array.isArray(next)) {
    const cleaned = next.map((v) => v.trim()).filter(Boolean)
    if (cleaned.length > 0) {
      nextQuery[props.paramName] = cleaned.join(',')
    } else {
      delete nextQuery[props.paramName]
    }
  } else {
    const trimmed = next.trim()
    if (trimmed) {
      nextQuery[props.paramName] = trimmed
    } else {
      delete nextQuery[props.paramName]
    }
  }

  if (props.resetPageParam && nextQuery[props.resetPageParam] !== undefined) {
    delete nextQuery[props.resetPageParam]
  }

  void router.replace({ query: nextQuery })
}
</script>

<template>
  <CommonSelect
    :model-value="currentValue"
    :multiple="multiple"
    :options="options"
    :load-options="loadOptions"
    :searchable="searchable"
    :search-placeholder="searchPlaceholder"
    :placeholder="placeholder"
    :default-option-label="defaultOptionLabel"
    :has-default-option="hasDefaultOption"
    :prefix="prefix"
    :disabled="disabled"
    :class-name="className"
    :trigger-class-name="triggerClassName"
    :size="size"
    @update:model-value="handleChange"
  >
    <slot />
  </CommonSelect>
</template>
