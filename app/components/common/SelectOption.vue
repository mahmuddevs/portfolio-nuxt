<script setup lang="ts">
import type { SelectOptionItem } from '~/types/select'

export interface SelectOptionProps {
  value: string
  /** Plain-text name, used for search and the trigger. */
  label?: string
  disabled?: boolean
}

const props = withDefaults(defineProps<SelectOptionProps>(), {
  label: undefined,
  disabled: false,
})

const slots = useSlots()

const registerOption = inject<
  ((id: symbol, item: SelectOptionItem) => void) | undefined
>('common-select-register', undefined)
const unregisterOption = inject<((id: symbol) => void) | undefined>(
  'common-select-unregister',
  undefined,
)

const instanceKey = Symbol('select-option')

function extractText(nodes: any): string {
  if (!Array.isArray(nodes)) return ''
  return nodes
    .map((n) => {
      if (typeof n.children === 'string') return n.children
      if (Array.isArray(n.children)) return extractText(n.children)
      return ''
    })
    .join('')
    .trim()
}

const syncOption = () => {
  if (!registerOption) return
  const slotNodes = slots.default ? slots.default() : []
  const textLabel = props.label || extractText(slotNodes) || props.value
  registerOption(instanceKey, {
    value: props.value,
    label: textLabel,
    searchText: props.label || textLabel,
    disabled: props.disabled,
    render: slots.default ? () => slots.default?.() : undefined,
  })
}

watchEffect(syncOption)

onUnmounted(() => {
  unregisterOption?.(instanceKey)
})
</script>

<template>
  <!-- Declarative option registration only; Select renders the rows -->
</template>
