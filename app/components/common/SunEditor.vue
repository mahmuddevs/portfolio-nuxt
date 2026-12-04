<script setup lang="ts">
import type {} from 'suneditor'
import 'suneditor/css/editor'
import 'suneditor/css/contents'
import 'suneditor/src/themes/dark.css'

export type SunEditorPreset = 'minimal' | 'standard' | 'full'
export type SunEditorMode =
  | 'classic'
  | 'inline'
  | 'balloon'
  | 'balloon-always'
  | 'classic:bottom'
  | 'inline:bottom'

const props = withDefaults(
  defineProps<{
    modelValue?: string
    label?: string
    required?: boolean
    hint?: string
    error?: string
    placeholder?: string
    height?: string | number
    minHeight?: string | number
    maxHeight?: string | number
    width?: string | number
    mode?: SunEditorMode
    theme?: 'auto' | 'default' | 'dark' | 'cobalt' | 'cream' | 'midnight' | string
    preset?: SunEditorPreset
    buttonList?: SunEditor.UI.ButtonList
    plugins?: Record<string, any> | Array<Record<string, any>>
    excludedPlugins?: string[]
    options?: Partial<SunEditor.InitOptions>
    readonly?: boolean
    disabled?: boolean
    statusbar?: boolean
    charCounter?: boolean
    charCounterMax?: number | null
    wordCounter?: boolean
    events?: Partial<SunEditor.Event.Handlers>
  }>(),
  {
    modelValue: '',
    label: '',
    required: false,
    hint: '',
    error: '',
    placeholder: 'Write here...',
    height: '260px',
    minHeight: '180px',
    maxHeight: undefined,
    width: '100%',
    mode: 'classic',
    theme: 'auto',
    preset: 'standard',
    buttonList: undefined,
    plugins: undefined,
    excludedPlugins: undefined,
    options: undefined,
    readonly: false,
    disabled: false,
    statusbar: true,
    charCounter: false,
    charCounterMax: null,
    wordCounter: false,
    events: undefined,
  },
)

const emit = defineEmits<{
  'update:modelValue': [value: string]
  change: [value: string]
  focus: []
  blur: []
  ready: [instance: SunEditor.Instance]
}>()

const themeStore = useThemeStore()
const targetRef = ref<HTMLElement | null>(null)
const editorInstance = shallowRef<SunEditor.Instance | null>(null)
const isReady = ref(false)

let isUnmounted = false
let lastEmittedHtml = props.modelValue || ''

const PRESET_BUTTON_LISTS: Record<SunEditorPreset, SunEditor.UI.ButtonList> = {
  minimal: [
    ['undo', 'redo'],
    ['bold', 'italic', 'underline', 'strike'],
    ['list_bulleted', 'list_numbered'],
    ['link', 'removeFormat'],
  ],
  standard: [
    ['undo', 'redo'],
    ['blockStyle', 'fontSize'],
    ['bold', 'underline', 'italic', 'strike', 'subscript', 'superscript'],
    ['fontColor', 'backgroundColor'],
    ['removeFormat'],
    ['outdent', 'indent'],
    ['align', 'list_bulleted', 'list_numbered', 'lineHeight'],
    ['blockquote', 'codeBlock', 'hr', 'link', 'table'],
    ['fullScreen', 'showBlocks', 'codeView', 'preview'],
  ],
  full: [
    ['undo', 'redo'],
    ['blockStyle', 'font', 'fontSize', 'paragraphStyle', 'textStyle'],
    ['bold', 'underline', 'italic', 'strike', 'subscript', 'superscript'],
    ['fontColor', 'backgroundColor'],
    ['removeFormat'],
    ['outdent', 'indent'],
    ['align', 'list_bulleted', 'list_numbered', 'lineHeight'],
    ['blockquote', 'codeBlock', 'hr', 'table', 'link', 'image', 'video', 'embed'],
    ['fullScreen', 'showBlocks', 'codeView', 'preview'],
  ],
}

const resolvedTheme = computed(() => {
  if (props.theme === 'auto') {
    return themeStore.activeTheme === 'dark' ? 'dark' : ''
  }
  return props.theme === 'default' ? '' : props.theme
})

const resolvedButtonList = computed<SunEditor.UI.ButtonList>(
  () => props.buttonList ?? PRESET_BUTTON_LISTS[props.preset],
)

function buildEditorOptions(defaultPlugins: Record<string, any>): SunEditor.InitOptions {
  const customEvents = props.events ?? {}

  const mergedEvents: SunEditor.Event.Handlers = {
    ...customEvents,
    onload: (params) => {
      customEvents.onload?.(params)
      const instance = editorInstance.value
      if (!instance) return
      if (props.readonly) instance.$.ui.readOnly(true)
      if (props.disabled) instance.$.ui.disable()
      isReady.value = true
      emit('ready', instance)
    },
    onChange: (params) => {
      lastEmittedHtml = params.data
      emit('update:modelValue', params.data)
      emit('change', params.data)
      customEvents.onChange?.(params)
    },
    onFocus: (params) => {
      emit('focus')
      customEvents.onFocus?.(params)
    },
    onBlur: (params) => {
      emit('blur')
      customEvents.onBlur?.(params)
    },
  }

  return {
    plugins: props.plugins ?? defaultPlugins,
    ...(props.excludedPlugins ? { excludedPlugins: props.excludedPlugins } : {}),
    ...(props.options ?? {}),
    value: props.modelValue || '',
    placeholder: props.placeholder,
    width: props.width,
    height: props.height,
    minHeight: props.minHeight,
    ...(props.maxHeight !== undefined ? { maxHeight: props.maxHeight } : {}),
    mode: props.mode,
    ...(resolvedTheme.value ? { theme: resolvedTheme.value } : {}),
    buttonList: resolvedButtonList.value,
    statusbar: props.statusbar,
    charCounter: props.charCounter,
    ...(props.charCounterMax !== null ? { charCounter_max: props.charCounterMax } : {}),
    wordCounter: props.wordCounter,
    events: mergedEvents,
  }
}

let cachedDefaultPlugins: Record<string, any> | null = null

async function initEditor() {
  if (!import.meta.client || !targetRef.value) return

  const [{ default: suneditor }, { default: allPlugins }] = await Promise.all([
    import('suneditor'),
    import('suneditor/plugins'),
  ])

  if (isUnmounted || !targetRef.value) return

  cachedDefaultPlugins = allPlugins
  const instance = suneditor.create(targetRef.value, buildEditorOptions(allPlugins))
  editorInstance.value = instance

  if (props.readonly) instance.$.ui.readOnly(true)
  if (props.disabled) instance.$.ui.disable()
  isReady.value = true
}

onMounted(() => {
  void initEditor()
})

onUnmounted(() => {
  isUnmounted = true
  editorInstance.value?.destroy()
  editorInstance.value = null
})

// Sync external v-model changes without disturbing cursor during normal typing
watch(
  () => props.modelValue,
  (nextValue) => {
    const instance = editorInstance.value
    if (!instance) return
    const normalized = nextValue || ''
    if (normalized === lastEmittedHtml) return
    const currentHtml = instance.$.html.get()
    if (currentHtml !== normalized) {
      lastEmittedHtml = normalized
      instance.$.html.set(normalized)
    }
  },
)

// Lightweight runtime UI state updates without destroying the editor
watch(resolvedTheme, (nextTheme) => {
  editorInstance.value?.$.ui.setTheme(nextTheme)
})

watch(
  () => props.readonly,
  (isReadonly) => {
    editorInstance.value?.$.ui.readOnly(isReadonly)
  },
)

watch(
  () => props.disabled,
  (isDisabled) => {
    const ui = editorInstance.value?.$.ui
    if (!ui) return
    if (isDisabled) ui.disable()
    else ui.enable()
  },
)

// Structural option changes trigger SunEditor resetOptions cleanly
watch(
  () => [
    props.preset,
    props.buttonList,
    props.plugins,
    props.excludedPlugins,
    props.mode,
    props.height,
    props.minHeight,
    props.maxHeight,
    props.width,
    props.placeholder,
    props.statusbar,
    props.charCounter,
    props.charCounterMax,
    props.wordCounter,
    props.options,
  ],
  () => {
    const instance = editorInstance.value
    if (!instance || !cachedDefaultPlugins) return
    instance.resetOptions(buildEditorOptions(cachedDefaultPlugins))
    if (props.readonly) instance.$.ui.readOnly(true)
    if (props.disabled) instance.$.ui.disable()
  },
  { deep: true },
)

const getHtml = () => editorInstance.value?.$.html.get() ?? props.modelValue ?? ''
const setHtml = (html: string) => {
  lastEmittedHtml = html
  editorInstance.value?.$.html.set(html)
}
const focus = () => {
  editorInstance.value?.$.focusManager.focus()
}
const clear = () => {
  setHtml('')
}

defineExpose({
  editor: editorInstance,
  getHtml,
  setHtml,
  focus,
  clear,
})
</script>

<template>
  <div class="space-y-1.5">
    <label
      v-if="label"
      class="block text-xs font-semibold text-foreground/75 uppercase tracking-wider"
    >
      {{ label }}
      <span v-if="required" class="text-red-500"> *</span>
    </label>

    <div
      class="suneditor-host rounded-xl overflow-hidden border transition-colors"
      :class="[
        error
          ? 'border-red-500'
          : 'border-border/20 dark:border-white/10 focus-within:border-primary',
      ]"
    >
      <div
        v-if="!isReady"
        class="w-full animate-pulse bg-secondary/30 dark:bg-white/3"
        :style="{ minHeight: typeof minHeight === 'number' ? `${minHeight}px` : minHeight }"
      />
      <div ref="targetRef" class="w-full" />
    </div>

    <p v-if="hint && !error" class="text-xs text-foreground/55">
      {{ hint }}
    </p>
    <p v-if="error" role="alert" class="text-xs text-red-500">
      {{ error }}
    </p>
  </div>
</template>

<style scoped>
.suneditor-host :deep(.sun-editor) {
  border: none;
  border-radius: 0;
  font-family: inherit;
}

.suneditor-host :deep(.sun-editor.se-theme-dark) {
  --se-main-out-color: rgba(255, 255, 255, 0.03);
  --se-main-background-color: var(--background);
  --se-edit-background-color: transparent;
  --se-main-border-color: rgba(255, 255, 255, 0.1);
  --se-main-divider-color: rgba(255, 255, 255, 0.08);
}
</style>
