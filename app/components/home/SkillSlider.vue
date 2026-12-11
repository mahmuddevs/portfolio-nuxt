<script setup lang="ts">
import { PhSpinner } from '@phosphor-icons/vue'
import type { SkillsResponse } from '~/types/skills'
import staticSkills from '~/utils/skills'

const { data, isLoading, error } = useApiQuery<SkillsResponse>({
  key: 'home-skills',
  url: '/skills',
  queryParams: {
    limit: 100,
    sort: 'createdAt',
  },
})

const skills = computed(() => {
  const dbSkills = data.value?.skills
  if (Array.isArray(dbSkills) && dbSkills.length > 0) {
    return dbSkills.map((item) => ({
      id: item._id,
      name: item.name,
      icon: item.logoUrl,
    }))
  }
  if (error.value) {
    return staticSkills.map((item) => ({
      id: item.name,
      name: item.name,
      icon: item.icon,
    }))
  }
  return []
})
</script>

<template>
  <section class="border-y border-border/10 dark:border-white/5 sec-padding space-y-8">
    <div class="cont">
      <CommonSectionHeading>
        <template #subheading>Experties</template>
        <template #heading>
          <h2 class="capitalize">Technical Skills</h2>
        </template>
      </CommonSectionHeading>
    </div>

    <!-- Loading State -->
    <div v-if="isLoading" class="cont flex items-center justify-center gap-3 py-8 text-foreground/60">
      <PhSpinner class="animate-spin text-primary" :size="24" />
      <span class="text-sm font-medium">Loading skills...</span>
    </div>

    <!-- Skill Slider -->
    <div v-else-if="skills.length > 0" class="cont relative overflow-hidden">
      <div class="absolute left-0 top-0 bottom-0 w-20 bg-linear-to-r from-background to-transparent z-10 pointer-events-none" />
      <div class="absolute right-0 top-0 bottom-0 w-20 bg-linear-to-l from-background to-transparent z-10 pointer-events-none" />
      <div class="skill-marquee flex w-max items-center">
        <div
          v-for="copy in 2"
          :key="copy"
          :aria-hidden="copy === 2"
          class="flex items-center gap-8 pr-8 shrink-0"
        >
          <div
            v-for="skill in skills"
            :key="`${copy}-${skill.id}`"
            class="flex flex-col items-center gap-3 shrink-0"
          >
            <img
              :src="skill.icon"
              :alt="skill.name"
              width="64"
              height="64"
              class="h-16 w-16 object-contain"
              loading="lazy"
            />
            <span class="text-center text-sm font-medium whitespace-nowrap">
              {{ skill.name }}
            </span>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.skill-marquee {
  animation: skill-marquee 25s linear infinite;
  will-change: transform;
}

.skill-marquee:hover {
  animation-play-state: paused;
}

@keyframes skill-marquee {
  0% {
    transform: translate3d(0, 0, 0);
  }

  100% {
    transform: translate3d(-50%, 0, 0);
  }
}
</style>
