<script setup lang="ts">
import { PhPaperPlaneTilt, PhSpinner } from '@phosphor-icons/vue'
import { apiFetch } from '~/utils/api'

const {
  values,
  errors,
  isSubmitting,
  clearFieldError,
  handleSubmit,
} = useForm({
  initialValues: () => ({
    name: '',
    email: '',
    subject: '',
    message: '',
  }),
  onSubmit: async (payload) => {
    return await apiFetch<{ message: string }>('/contact', {
      method: 'POST',
      body: payload,
    })
  },
  successMessage: (res) => res?.message || 'Your message has been sent successfully!',
  errorMessage: 'Failed to send message. Please check your inputs.',
  resetOnSuccess: true,
})
</script>

<template>
  <div class="w-full max-w-2xl mx-auto space-y-8 mt-10">
    <div class="space-y-2">
      <h5 class="font-bold">Send A Message</h5>
      <p class="text-sm text-foreground/60 font-sans">
        I typically respond within 24 hours. Let's create something awesome.
      </p>
    </div>

    <!-- novalidate delegates all field validation to server-side Zod -->
    <form class="space-y-5" novalidate @submit.prevent="handleSubmit">
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-5">
        <!-- Name Input -->
        <div class="space-y-1.5 text-left">
          <label for="contact-name" class="text-sm font-medium text-foreground/80 font-sans">
            Name <span class="text-primary">*</span>
          </label>
          <input
            id="contact-name"
            v-model="values.name"
            type="text"
            placeholder="John Doe"
            :aria-invalid="Boolean(errors.name)"
            class="w-full px-4 py-3 bg-secondary/30 dark:bg-secondary/20 border rounded-md focus:ring-1 focus:outline-hidden transition-all duration-300 font-sans text-sm text-foreground placeholder-foreground/30"
            :class="[
              errors.name
                ? 'border-red-500 focus:border-red-500 focus:ring-red-500/30'
                : 'border-border/20 focus:border-primary focus:ring-primary',
            ]"
            @input="clearFieldError('name')"
          />
          <p v-if="errors.name" class="text-xs text-red-500 font-sans">
            {{ errors.name }}
          </p>
        </div>

        <!-- Email Input -->
        <div class="space-y-1.5 text-left">
          <label for="contact-email" class="text-sm font-medium text-foreground/80 font-sans">
            Email <span class="text-primary">*</span>
          </label>
          <input
            id="contact-email"
            v-model="values.email"
            type="email"
            placeholder="john@example.com"
            :aria-invalid="Boolean(errors.email)"
            class="w-full px-4 py-3 bg-secondary/30 dark:bg-secondary/20 border rounded-md focus:ring-1 focus:outline-hidden transition-all duration-300 font-sans text-sm text-foreground placeholder-foreground/30"
            :class="[
              errors.email
                ? 'border-red-500 focus:border-red-500 focus:ring-red-500/30'
                : 'border-border/20 focus:border-primary focus:ring-primary',
            ]"
            @input="clearFieldError('email')"
          />
          <p v-if="errors.email" class="text-xs text-red-500 font-sans">
            {{ errors.email }}
          </p>
        </div>
      </div>

      <!-- Subject Input -->
      <div class="space-y-1.5 text-left">
        <label for="contact-subject" class="text-sm font-medium text-foreground/80 font-sans">
          Subject <span class="text-primary">*</span>
        </label>
        <input
          id="contact-subject"
          v-model="values.subject"
          type="text"
          placeholder="Project Inquiry / Job Opportunity"
          :aria-invalid="Boolean(errors.subject)"
          class="w-full px-4 py-3 bg-secondary/30 dark:bg-secondary/20 border rounded-md focus:ring-1 focus:outline-hidden transition-all duration-300 font-sans text-sm text-foreground placeholder-foreground/30"
          :class="[
            errors.subject
              ? 'border-red-500 focus:border-red-500 focus:ring-red-500/30'
              : 'border-border/20 focus:border-primary focus:ring-primary',
          ]"
          @input="clearFieldError('subject')"
        />
        <p v-if="errors.subject" class="text-xs text-red-500 font-sans">
          {{ errors.subject }}
        </p>
      </div>

      <!-- Message Textarea -->
      <div class="space-y-1.5 text-left">
        <label for="contact-message" class="text-sm font-medium text-foreground/80 font-sans">
          Message <span class="text-primary">*</span>
        </label>
        <textarea
          id="contact-message"
          v-model="values.message"
          rows="5"
          placeholder="Tell me about your project, goals, and timeline..."
          :aria-invalid="Boolean(errors.message)"
          class="w-full px-4 py-3 bg-secondary/30 dark:bg-secondary/20 border rounded-md focus:ring-1 focus:outline-hidden transition-all duration-300 font-sans text-sm text-foreground placeholder-foreground/30 resize-none"
          :class="[
            errors.message
              ? 'border-red-500 focus:border-red-500 focus:ring-red-500/30'
              : 'border-border/20 focus:border-primary focus:ring-primary',
          ]"
          @input="clearFieldError('message')"
        />
        <p v-if="errors.message" class="text-xs text-red-500 font-sans">
          {{ errors.message }}
        </p>
      </div>

      <!-- Submit Button -->
      <div class="flex justify-center sm:justify-end pt-2">
        <CommonButton
          type="primary"
          :disabled="isSubmitting"
          class="w-full flex justify-center disabled:opacity-60 disabled:cursor-not-allowed"
        >
          <span>{{ isSubmitting ? 'Sending...' : 'Send Message' }}</span>
          <template #posticon>
            <PhSpinner v-if="isSubmitting" :size="18" class="animate-spin" />
            <PhPaperPlaneTilt
              v-else
              :size="18"
              class="group-hover:translate-x-1 group-hover:-translate-y-0.5 transition-transform duration-300"
            />
          </template>
        </CommonButton>
      </div>
    </form>
  </div>
</template>
