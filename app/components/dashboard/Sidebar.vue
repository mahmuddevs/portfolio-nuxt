<script lang="ts" setup>
import {
  PhX,
  PhCaretDown,
  PhCaretDoubleLeft,
  PhCaretDoubleRight,
} from '@phosphor-icons/vue'
import { DASHBOARD_NAV_SECTIONS } from '~/libs/dashboard-nav'

const props = defineProps<{
  isCollapsed: boolean
  isMobileOpen: boolean
}>()

const emit = defineEmits<{
  'toggle-collapse': []
  'close-mobile': []
}>()

const route = useRoute()
const siteSettingsStore = useSiteSettingsStore()
const openGroups = ref<Record<string, boolean>>({})

const effectiveCollapsed = computed(() => props.isCollapsed && !props.isMobileOpen)

const itemBase =
  'group flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all'
const itemActive = 'bg-primary text-white! shadow-xs'
const itemInactive =
  'text-foreground/65 hover:text-foreground hover:bg-secondary/80 dark:hover:bg-white/5'

const isItemActive = (href: string) => {
  if (href === '/') {
    return route.path === '/'
  }
  if (href === '/dashboard') {
    return route.path === '/dashboard'
  }
  return route.path.startsWith(href)
}

const isChildActive = (href: string) => {
  if (href === '/dashboard/projects') {
    return (
      route.path === href ||
      /^\/dashboard\/projects\/edit\/[^/]+\/?$/.test(route.path)
    )
  }
  return route.path === href || route.path.startsWith(`${href}/`)
}

const isGroupActive = (item: { href: string; children?: { href: string }[] }) => {
  return (
    isItemActive(item.href) ||
    (item.children?.some((child) => isChildActive(child.href)) ?? false)
  )
}

const isGroupOpen = (name: string, groupActive: boolean) => {
  return openGroups.value[name] ?? groupActive
}

const toggleGroup = (name: string, currentlyOpen: boolean) => {
  const opening = !currentlyOpen
  const next: Record<string, boolean> = {}
  for (const k in openGroups.value) {
    next[k] = false
  }
  next[name] = opening
  openGroups.value = next
}

const handleParentClick = (
  e: MouseEvent,
  item: { name: string; children?: { href: string }[] },
) => {
  if (item.children?.length && effectiveCollapsed.value) {
    e.preventDefault()
    emit('toggle-collapse')
    const next: Record<string, boolean> = {}
    for (const k in openGroups.value) {
      next[k] = false
    }
    next[item.name] = true
    openGroups.value = next
  } else {
    emit('close-mobile')
  }
}
</script>

<template>
  <aside
    class="fixed top-0 bottom-0 inset-s-0 z-50 bg-background border-r border-border/15 dark:border-white/10 flex flex-col transition-all duration-300 ease-in-out"
    :class="[
      isMobileOpen
        ? 'translate-x-0 w-64 shadow-2xl'
        : '-translate-x-full lg:translate-x-0',
      isCollapsed ? 'lg:w-20' : 'lg:w-64',
    ]"
  >
    <!-- Sidebar Top: Logo -->
    <div class="h-16 border-b border-border/15 dark:border-white/10 flex items-center justify-between px-5">
      <NuxtLink
        v-if="effectiveCollapsed"
        to="/"
        class="w-full flex items-center justify-center"
        title="Dashboard"
      >
        <img
          :src="siteSettingsStore.settings.faviconUrl || '/favicon.svg'"
          alt="Dashboard"
          class="h-8 w-8 object-contain rounded"
        />
      </NuxtLink>
      <div v-else class="flex items-center gap-3 w-full min-w-0">
        <CommonLogo variant="horizontal" />
      </div>

      <!-- Mobile close button -->
      <button
        type="button"
        class="lg:hidden p-1.5 rounded-lg text-foreground/50 hover:text-foreground hover:bg-secondary/80 dark:hover:bg-white/5 cursor-pointer transition-colors"
        aria-label="Close sidebar"
        @click="emit('close-mobile')"
      >
        <PhX :size="18" />
      </button>
    </div>

    <!-- Navigation Links -->
    <div class="flex-1 overflow-y-auto px-3 py-4 space-y-6">
      <div v-for="section in DASHBOARD_NAV_SECTIONS" :key="section.title" class="space-y-1">
        <p
          v-if="!effectiveCollapsed"
          class="px-3 pb-2 text-[11px] font-bold font-mono text-foreground/45 uppercase tracking-wider"
        >
          {{ section.title }}
        </p>
        <div v-else class="w-full border-t border-border/15 dark:border-white/10 my-2" />

        <template v-for="item in section.items" :key="item.href">
          <!-- Expandable parent (e.g. Projects): toggle button + sub-links -->
          <div v-if="item.children?.length && !effectiveCollapsed">
            <button
              type="button"
              :aria-expanded="isGroupOpen(item.name, isGroupActive(item))"
              class="w-full cursor-pointer"
              :class="[
                itemBase,
                isGroupActive(item) ? itemActive : itemInactive,
              ]"
              @click="toggleGroup(item.name, isGroupOpen(item.name, isGroupActive(item)))"
            >
              <span
                class="text-lg transition-transform inline-flex items-center"
                :class="[
                  isGroupActive(item)
                    ? 'text-white'
                    : 'text-foreground/60 group-hover:text-foreground',
                ]"
              >
                <component :is="item.icon" :size="18" />
              </span>

              <span class="truncate flex-1 text-start">
                {{ item.name }}
              </span>

              <span
                class="inline-flex transition-transform shrink-0"
                :class="[isGroupOpen(item.name, isGroupActive(item)) ? 'rotate-180' : '']"
              >
                <PhCaretDown
                  :size="12"
                  :class="[isGroupActive(item) ? 'text-white/80' : 'text-foreground/45']"
                />
              </span>
            </button>

            <div
              class="ms-3.5 mt-1 space-y-1 border-s border-border/15 dark:border-white/10 ps-3 overflow-hidden transition-[max-height] duration-300 ease-in-out"
              :class="[isGroupOpen(item.name, isGroupActive(item)) ? 'max-h-150' : 'max-h-0']"
            >
              <NuxtLink
                v-for="child in item.children"
                :key="child.href"
                :to="child.href"
                class="group flex items-center gap-2.5 px-3 py-2 rounded-xl text-[13px] font-medium transition-all"
                :class="[
                  isChildActive(child.href)
                    ? 'bg-primary text-white! shadow-xs'
                    : 'text-foreground/65 hover:text-foreground hover:bg-secondary/80 dark:hover:bg-white/5',
                ]"
                @click="emit('close-mobile')"
              >
                <span
                  class="text-sm transition-transform inline-flex items-center"
                  :class="[
                    isChildActive(child.href)
                      ? 'text-white'
                      : 'text-foreground/60 group-hover:text-foreground',
                  ]"
                >
                  <component :is="child.icon" :size="15" />
                </span>

                <span class="truncate flex-1">
                  {{ child.name }}
                </span>
              </NuxtLink>
            </div>
          </div>

          <!-- Standard Link (or collapsed parent trigger) -->
          <NuxtLink
            v-else
            :to="item.href"
            :title="effectiveCollapsed ? item.name : undefined"
            :class="[
              itemBase,
              isItemActive(item.href) ? itemActive : itemInactive,
              effectiveCollapsed ? 'justify-center px-0' : '',
            ]"
            @click="handleParentClick($event, item)"
          >
            <span
              class="text-lg transition-transform inline-flex items-center"
              :class="[
                isItemActive(item.href)
                  ? 'text-white'
                  : 'text-foreground/60 group-hover:text-foreground',
              ]"
            >
              <component :is="item.icon" :size="18" />
            </span>

            <span v-if="!effectiveCollapsed" class="truncate flex-1">
              {{ item.name }}
            </span>

            <span
              v-if="!effectiveCollapsed && item.badge"
              class="text-[10px] font-semibold px-2 py-0.5 rounded-full"
              :class="[
                isItemActive(item.href)
                  ? 'bg-white/20 text-white'
                  : 'bg-secondary text-foreground/60',
              ]"
            >
              {{ item.badge }}
            </span>
          </NuxtLink>
        </template>
      </div>
    </div>

    <!-- Sidebar Footer: Collapse Toggle (Desktop only) -->
    <div class="hidden lg:block p-3 border-t border-border/15 dark:border-white/10">
      <button
        type="button"
        class="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-foreground/60 hover:text-foreground hover:bg-secondary/80 dark:hover:bg-white/5 transition-colors cursor-pointer"
        :class="[isCollapsed ? 'justify-center' : '']"
        :title="isCollapsed ? 'Expand Sidebar' : 'Collapse Sidebar'"
        @click="emit('toggle-collapse')"
      >
        <PhCaretDoubleRight v-if="isCollapsed" :size="14" />
        <PhCaretDoubleLeft v-else :size="14" />
        <span v-if="!isCollapsed">Collapse Sidebar</span>
      </button>
    </div>
  </aside>
</template>
