<script setup lang="ts">
import { PhArrowRight, PhEnvelopeSimple, PhGithubLogo, PhLinkedinLogo } from '@phosphor-icons/vue'

const VueTypewriterEffect = defineAsyncComponent(() => import('vue-typewriter-effect'))
</script>

<template>
  <section class="cont sec-margin grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-16 items-center">
    <!-- Left Column: Copy & Links -->
    <div class="space-y-4">
      <div class="text-lg md:text-xl leading-7 md:leading-8 min-h-7 md:min-h-8 flex items-center gap-2 text-primary font-semibold">
        <CommonLine />
        <span class="inline-flex items-center min-h-7 md:min-h-8">
          <ClientOnly>
            <VueTypewriterEffect :strings="['Hello, I\'m Mahmud', 'I\'m a Web Developer']" />
            <template #fallback>
              <span>Hello, I'm Mahmud</span>
            </template>
          </ClientOnly>
        </span>
      </div>
      <h1 class="capitalize">
        Build amazing
        <span>
          digital experiences
        </span>
      </h1>
      <p class="md:text-xl max-w-2xl text-foreground/80 dark:text-foreground/75 leading-relaxed">
        I craft high-performance web applications with React and Next.js. Specialized in converting designs to
        pixel-perfect, fully functional interfaces.
      </p>
      <div class="flex items-center gap-4 mt-8">
        <NuxtLink to="/projects">
          <CommonButton type="primary">
            Explore Works
            <template #posticon>
              <PhArrowRight
                :size="20"
                class="icon-center group-hover:translate-x-1 transition-transform ease-in-out duration-300"
              />
            </template>
          </CommonButton>
        </NuxtLink>
        <NuxtLink to="/contact">
          <CommonButton type="secondary">
            Get in Touch
          </CommonButton>
        </NuxtLink>
      </div>
      <div class="flex items-center gap-4 mt-8">
        <CommonExternalLink
          href="https://github.com/mahmuddevs"
          aria-label="GitHub Profile"
          class="p-2 hover:bg-primary/20 rounded-md transition-all duration-300 ease-in-out icon-center border border-primary hover:-translate-y-1"
        >
          <PhGithubLogo class="text-lg md:text-2xl" />
        </CommonExternalLink>
        <CommonExternalLink
          href="https://www.linkedin.com/in/themahmudrashid"
          aria-label="Linkedin Profile"
          class="p-2 hover:bg-primary/20 rounded-md transition-all duration-300 ease-in-out icon-center border border-primary hover:-translate-y-1"
        >
          <PhLinkedinLogo class="text-lg md:text-2xl" />
        </CommonExternalLink>
        <CommonExternalLink
          href="mailto:mahmudrashid574@gmail.com"
          aria-label="Email"
          class="p-2 hover:bg-primary/20 rounded-md transition-all duration-300 ease-in-out icon-center border border-primary hover:-translate-y-1"
        >
          <PhEnvelopeSimple class="text-lg md:text-2xl" />
        </CommonExternalLink>
      </div>
    </div>

    <!-- Right Column: Interactive IDE/Terminal Visual mockup -->
    <div class="w-full">
      <HomeHeroVisual />
    </div>
  </section>
</template>
