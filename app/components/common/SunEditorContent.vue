<script setup lang="ts">
import type { Config } from 'isomorphic-dompurify'
import { ensureClientDomPurify, sanitizeRichHtml } from '~/utils/sanitize-html'

const props = withDefaults(
  defineProps<{
    content?: string | null
    tag?: 'div' | 'article' | 'section'
    fallback?: string
    allowTables?: boolean
    allowMedia?: boolean
    config?: Config
    class?: string
  }>(),
  {
    content: '',
    tag: 'div',
    fallback: '',
    allowTables: true,
    allowMedia: true,
    config: undefined,
    class: '',
  },
)

const domPurifyReady = ref(false)

onMounted(async () => {
  domPurifyReady.value = await ensureClientDomPurify()
})

const sanitizedHtml = computed(() => {
  void domPurifyReady.value
  return sanitizeRichHtml(props.content, {
    allowTables: props.allowTables,
    allowMedia: props.allowMedia,
    config: props.config,
  })
})

const hasVisibleContent = computed(() => Boolean(sanitizedHtml.value.trim()))
</script>

<template>
  <component
    :is="tag"
    v-if="hasVisibleContent"
    class="editor-content"
    :class="props.class"
    v-html="sanitizedHtml"
  />
  <p v-else-if="fallback" class="text-sm text-foreground/55">
    {{ fallback }}
  </p>
</template>
