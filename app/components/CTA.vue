<script setup lang="ts">
import { PhArrowRight } from '@phosphor-icons/vue'
</script>

<template>
  <section class="w-11/12 max-w-2xl md:max-w-3xl mx-auto sec-margin space-y-6">
    <CommonSectionHeading :center="true">
      <template #heading>
        <h2 class="capitalize">Ready to build something <span>exceptional</span>?</h2>
      </template>
      <template #paragraph>
        <p>Let's collaborate on your next project. Get in touch and let's create something amazing together.</p>
      </template>
    </CommonSectionHeading>
    <div class="flex items-center justify-center gap-4">
      <NuxtLink to="/contact">
        <CommonButton type="primary">
          Start A Project
          <template #posticon>
            <PhArrowRight
              :size="20"
              class="icon-center group-hover:translate-x-1 transition-transform ease-in-out duration-300"
            />
          </template>
        </CommonButton>
      </NuxtLink>
      <CommonExternalLink href="mailto:mahmudrashid574@gmail.com">
        <CommonButton type="secondary">
          Send Email
        </CommonButton>
      </CommonExternalLink>
    </div>
  </section>
</template>
