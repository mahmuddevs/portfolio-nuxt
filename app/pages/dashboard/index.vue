<script setup lang="ts">
import {
  PhChartLineUp,
  PhChatCircleDots,
  PhEnvelopeSimple,
  PhFolderSimple,
  PhGlobe,
  PhPlusCircle,
  PhShieldCheck,
  PhUserCircle,
  PhUsers,
} from "@phosphor-icons/vue";
import type { DashboardStats } from "~/types/dashboard";

definePageMeta({
  layout: "dashboard",
  middleware: ["admin-auth"],
  pageTransition: { name: "fade-slide", mode: "out-in" },
});

const authStore = useAuthStore();

const {
  data: stats,
  isLoading,
  error,
  refetch,
} = useApiQuery<DashboardStats>({
  key: "dashboard-stats",
  url: "/dashboard/stats",
  isPrivate: true,
});

const displayName = computed(() => {
  const user = authStore.user;
  if (!user) return "Admin";
  if (user.name?.trim()) return user.name.trim();
  const fullName = [user.firstName, user.lastName]
    .filter(Boolean)
    .join(" ")
    .trim();
  return fullName || "Admin";
});

const kpiCards = computed(() => [
  {
    key: "visitors",
    label: "Unique visitors this month",
    value: stats.value?.uniqueVisitorsThisMonth ?? 0,
    icon: PhUsers,
    iconBoxClass:
      "bg-sky-500/10 text-sky-700 dark:bg-sky-400/12 dark:text-sky-300",
    to: undefined,
  },
  {
    key: "unread-contacts",
    label: "Unread contact messages",
    value: stats.value?.unreadContacts ?? 0,
    icon: PhEnvelopeSimple,
    iconBoxClass:
      "bg-amber-500/12 text-amber-700 dark:bg-amber-400/12 dark:text-amber-300",
    to: "/dashboard/contacts?status=unread",
  },
  {
    key: "total-contacts",
    label: "Total contact messages",
    value: stats.value?.totalContacts ?? 0,
    icon: PhChatCircleDots,
    iconBoxClass:
      "bg-cyan-500/10 text-cyan-700 dark:bg-cyan-400/12 dark:text-cyan-300",
    to: "/dashboard/contacts",
  },
  {
    key: "published-projects",
    label: "Published projects",
    value: stats.value?.publishedProjects ?? 0,
    icon: PhFolderSimple,
    iconBoxClass:
      "bg-indigo-500/10 text-indigo-700 dark:bg-indigo-400/12 dark:text-indigo-300",
    to: "/dashboard/projects",
  },
]);

const visitorLabels = computed(
  () => stats.value?.monthlyVisitors.map((item) => item.label) ?? [],
);

const visitorCounts = computed(
  () => stats.value?.monthlyVisitors.map((item) => item.count) ?? [],
);

const quickLinks = [
  {
    label: "Projects",
    to: "/dashboard/projects",
    icon: PhFolderSimple,
  },
  {
    label: "Add project",
    to: "/dashboard/projects/add",
    icon: PhPlusCircle,
  },
  {
    label: "Contacts",
    to: "/dashboard/contacts",
    icon: PhEnvelopeSimple,
  },
  {
    label: "Profile",
    to: "/dashboard/profile",
    icon: PhUserCircle,
  },
  {
    label: "Security",
    to: "/dashboard/security",
    icon: PhShieldCheck,
  },
  {
    label: "View site",
    to: "/",
    icon: PhGlobe,
  },
];
</script>

<template>
  <div class="space-y-5">
    <!-- Welcome Banner -->
    <section
      class="rounded-2xl border border-border/15 bg-background/70 px-6 py-6 shadow-xs backdrop-blur-md dark:border-white/8 dark:bg-background/50"
    >
      <h1 class="tracking-tight text-foreground">
        Welcome back, {{ displayName }}!
      </h1>
      <p class="mt-1.5 text-sm text-foreground/65">
        Track website visitors, follow up on contact enquiries, and manage your
        portfolio projects.
      </p>
    </section>

    <!-- KPI Cards -->
    <section class="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <component
        :is="card.to ? resolveComponent('NuxtLink') : 'div'"
        v-for="card in kpiCards"
        :key="card.key"
        :to="card.to"
        class="group flex items-center gap-3.5 rounded-2xl border border-border/15 bg-background/70 px-5 py-4 shadow-xs backdrop-blur-md transition-colors dark:border-white/8 dark:bg-background/50"
        :class="
          card.to
            ? 'hover:border-primary/35 hover:bg-background/90 dark:hover:border-white/15'
            : ''
        "
      >
        <div
          class="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl"
          :class="card.iconBoxClass"
        >
          <component :is="card.icon" class="h-5 w-5" weight="duotone" />
        </div>

        <div class="min-w-0">
          <p class="truncate text-xs font-medium text-foreground/60">
            {{ card.label }}
          </p>
          <div
            v-if="isLoading && !stats"
            class="mt-1.5 h-6 w-12 animate-pulse rounded bg-foreground/10"
          />
          <p
            v-else
            class="mt-0.5 text-2xl font-bold tracking-tight text-foreground"
          >
            {{ card.value.toLocaleString() }}
          </p>
        </div>
      </component>
    </section>

    <!-- Analytics Chart & Quick Links -->
    <section class="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
      <!-- Monthly Visitors Chart Card -->
      <div
        class="flex flex-col rounded-2xl border border-border/15 bg-background/70 p-5 shadow-xs backdrop-blur-md dark:border-white/8 dark:bg-background/50 lg:col-span-8"
      >
        <div class="mb-4 flex items-center justify-between gap-3">
          <div class="flex items-center gap-3">
            <div
              class="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-500/10 text-sky-700 dark:bg-sky-400/12 dark:text-sky-300"
            >
              <PhChartLineUp class="h-4.5 w-4.5" weight="duotone" />
            </div>
            <h2 class="dash-h5">Monthly visitors</h2>
          </div>

          <span
            class="text-[11px] font-semibold tracking-wider text-foreground/45 uppercase"
          >
            Last 12 months
          </span>
        </div>

        <div
          v-if="isLoading && !stats"
          class="h-72 w-full animate-pulse rounded-xl bg-foreground/5"
        />

        <div
          v-else-if="error && !stats"
          class="flex h-72 flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-border/20 text-center"
        >
          <p class="text-sm text-foreground/65">
            Unable to load visitor analytics.
          </p>
          <button
            type="button"
            class="rounded-lg border border-border/20 px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-foreground/5"
            @click="() => refetch()"
          >
            Try again
          </button>
        </div>

        <ClientOnly v-else>
          <CommonAreaChart
            :labels="visitorLabels"
            :data="visitorCounts"
            series-name="Unique visitors"
            height-class="h-72"
          />
          <template #fallback>
            <div class="h-72 w-full animate-pulse rounded-xl bg-foreground/5" />
          </template>
        </ClientOnly>

        <div class="mt-2 pt-2">
          <p class="text-sm font-medium text-foreground">
            Unique visitors per month
          </p>
          <p class="text-xs text-foreground/60">
            <span class="font-semibold text-foreground">
              {{ (stats?.totalVisitorsLast12Months ?? 0).toLocaleString() }}
            </span>
            unique visitors in the last 12 months
          </p>
        </div>
      </div>

      <!-- Quick Links Card -->
      <div
        class="@container rounded-2xl border border-border/15 bg-background/70 p-5 shadow-xs backdrop-blur-md dark:border-white/8 dark:bg-background/50 lg:col-span-4"
      >
        <div class="border-b border-border/15 pb-3 dark:border-white/8">
          <h2
            class="text-xs font-semibold tracking-wider text-foreground/55 uppercase"
          >
            Quick links
          </h2>
        </div>

        <div class="mt-4 grid grid-cols-2 gap-3 @max-xs:grid-cols-1">
          <NuxtLink
            v-for="item in quickLinks"
            :key="item.to"
            :to="item.to"
            class="group flex flex-col justify-between gap-4 rounded-xl border border-border/15 bg-background/60 p-4 transition-all hover:border-primary/40 hover:bg-primary/5 dark:border-white/8 dark:bg-white/2 dark:hover:border-primary/40 dark:hover:bg-white/5 @max-xs:flex-row @max-xs:items-center @max-xs:justify-start @max-xs:gap-3"
          >
            <div
              class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-sky-500/10 text-sky-700 transition-transform group-hover:scale-105 dark:bg-sky-400/12 dark:text-sky-300"
            >
              <component :is="item.icon" class="h-4.5 w-4.5" weight="duotone" />
            </div>

            <span class="text-sm font-semibold text-foreground">
              {{ item.label }}
            </span>
          </NuxtLink>
        </div>
      </div>
    </section>
  </div>
</template>
