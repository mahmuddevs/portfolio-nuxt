<script lang="ts" setup>
const route = useRoute();
const isCollapsed = ref(false);
const isMobileOpen = ref(false);

// Close mobile drawer on route change
watch(
  () => route.path,
  () => {
    isMobileOpen.value = false;
  },
);

// Lock body scroll while mobile drawer is open, and release past lg breakpoint
watch(isMobileOpen, (open) => {
  if (!import.meta.client) return;
  document.body.style.overflow = open ? "hidden" : "";
});

onMounted(() => {
  const mediaQuery = window.matchMedia("(min-width: 1024px)");
  const handleChange = () => {
    if (mediaQuery.matches) {
      isMobileOpen.value = false;
    }
  };
  mediaQuery.addEventListener("change", handleChange);

  onUnmounted(() => {
    mediaQuery.removeEventListener("change", handleChange);
    document.body.style.overflow = "";
  });
});

const handleToggleCollapse = () => {
  isCollapsed.value = !isCollapsed.value;
};

const handleOpenMobile = () => {
  isMobileOpen.value = true;
};

const handleCloseMobile = () => {
  isMobileOpen.value = false;
};
</script>

<template>
  <div
    class="dashboard-layout bg-secondary/25 dark:bg-background text-foreground flex flex-col font-sans antialiased"
  >
    <!-- Mobile Drawer Backdrop -->
    <div
      v-if="isMobileOpen"
      class="fixed inset-0 z-40 bg-black/40 backdrop-blur-xs lg:hidden transition-opacity"
      @click="handleCloseMobile"
    />

    <!-- Main Wrapper -->
    <div class="flex flex-1 min-h-screen">
      <!-- Sidebar -->
      <DashboardSidebar
        :is-collapsed="isCollapsed"
        :is-mobile-open="isMobileOpen"
        @toggle-collapse="handleToggleCollapse"
        @close-mobile="handleCloseMobile"
      />

      <!-- Content Area -->
      <div
        class="flex-1 flex flex-col min-w-0 transition-all duration-300 ease-in-out"
        :class="[isCollapsed ? 'lg:ms-20' : 'lg:ms-64']"
      >
        <!-- Top Header -->
        <DashboardHeader
          :is-collapsed="isCollapsed"
          @toggle-collapse="handleToggleCollapse"
          @toggle-mobile="handleOpenMobile"
        />

        <!-- Page Main Content -->
        <main class="flex-1 p-4 sm:p-6">
          <slot />
        </main>
      </div>
    </div>
  </div>
</template>

<style>
.fade-slide-enter-active,
.fade-slide-leave-active {
  transition:
    opacity 0.2s ease,
    transform 0.2s ease;
}

.fade-slide-enter-from {
  opacity: 0;
  transform: translateY(6px);
}

.fade-slide-leave-to {
  opacity: 0;
  transform: translateY(-6px);
}
</style>
