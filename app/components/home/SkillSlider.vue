<script setup lang="ts">
import skills from '~/utils/skills'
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
    <!-- skill slider -->
    <div class="cont relative overflow-hidden">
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
            :key="`${copy}-${skill.name}`"
            class="flex flex-col items-center gap-3 shrink-0"
          >
            <img :src="skill.icon" :alt="skill.name" width="64" height="64" class="h-16 w-16 object-contain" />
            <span class="text-center text-sm font-medium capitalize whitespace-nowrap">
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
