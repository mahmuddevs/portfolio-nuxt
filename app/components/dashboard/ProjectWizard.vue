<script lang="ts" setup>
import {
  PhArrowLeft,
  PhArrowRight,
  PhCheck,
  PhFloppyDisk,
  PhListChecks,
  PhPaperPlaneTilt,
  PhPlus,
  PhSpinner,
  PhStar,
  PhX,
} from '@phosphor-icons/vue'
import { toast } from 'vue-sonner'
import type { Project, ProjectStatus } from '~/types/projects'
import { apiFetch } from '~/utils/api'

const props = withDefaults(
  defineProps<{
    mode?: 'create' | 'edit'
    initialProject?: Project | null
  }>(),
  {
    mode: 'create',
    initialProject: null,
  },
)

const STEPS = [
  {
    id: 'basics',
    title: 'Basics & Media',
    subtitle: 'Title, role, timeline & images',
  },
  {
    id: 'case-study',
    title: 'Case Study',
    subtitle: 'Overview, challenges & solution',
  },
  {
    id: 'stack',
    title: 'Stack & Features',
    subtitle: 'Technologies & key features',
  },
  {
    id: 'publish',
    title: 'Links & Publish',
    subtitle: 'Live URLs, visibility & status',
  },
] as const

const STEP_FIELDS: Record<number, string[]> = {
  0: ['title', 'role', 'timeline', 'description', 'images'],
  1: ['overview', 'challenges', 'solution'],
  2: ['tags', 'features'],
  3: ['liveUrl', 'githubFrontendUrl', 'githubBackendUrl'],
}

const currentStep = ref(0)
const submittingMode = ref<ProjectStatus | null>(null)
const serverError = ref('')
const fieldErrors = ref<Record<string, string>>({})

// Form fields
const title = ref('')
const description = ref('')
const role = ref('')
const timeline = ref('')
const existingImages = ref<string[]>([])
const imageFiles = ref<File[]>([])

const overview = ref('')
const challenges = ref('')
const solution = ref('')

const tags = ref<string[]>([])
const newTag = ref('')
const features = ref<string[]>([])
const newFeature = ref('')

const liveUrl = ref('')
const githubFrontendUrl = ref('')
const githubBackendUrl = ref('')
const featured = ref(false)
const currentStatus = ref<ProjectStatus>('published')

const isSubmitting = computed(() => submittingMode.value !== null)
const totalImagesCount = computed(() => existingImages.value.length + imageFiles.value.length)

watch(
  () => props.initialProject,
  (proj) => {
    if (!proj) return
    title.value = proj.title || ''
    description.value = proj.description || ''
    role.value = proj.role || ''
    timeline.value = proj.timeline || ''
    existingImages.value = Array.isArray(proj.images) ? [...proj.images] : []
    imageFiles.value = []
    overview.value = proj.overview || ''
    challenges.value = proj.challenges || ''
    solution.value = proj.solution || ''
    tags.value = Array.isArray(proj.tags) ? [...proj.tags] : []
    features.value = Array.isArray(proj.features) ? [...proj.features] : []
    liveUrl.value = proj.liveUrl || ''
    githubFrontendUrl.value = proj.githubFrontendUrl || ''
    githubBackendUrl.value = proj.githubBackendUrl || ''
    featured.value = Boolean(proj.featured)
    currentStatus.value = proj.status ?? 'published'
  },
  { immediate: true },
)

const clearError = (field: string) => {
  if (fieldErrors.value[field]) {
    const next = { ...fieldErrors.value }
    delete next[field]
    fieldErrors.value = next
  }
  if (serverError.value) {
    serverError.value = ''
  }
}

watch([existingImages, imageFiles], () => {
  if (totalImagesCount.value > 0) clearError('images')
})
watch(overview, (v) => {
  if (hasRichText(v)) clearError('overview')
})
watch(challenges, (v) => {
  if (hasRichText(v)) clearError('challenges')
})
watch(solution, (v) => {
  if (hasRichText(v)) clearError('solution')
})

function hasRichText(html: string): boolean {
  const plain = html
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .trim()
  return plain.length > 0
}

const addTags = () => {
  const incoming = newTag.value
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean)
  if (incoming.length === 0) return

  for (const tag of incoming) {
    if (!tags.value.some((t) => t.toLowerCase() === tag.toLowerCase())) {
      tags.value.push(tag)
    }
  }
  newTag.value = ''
  clearError('tags')
}

const removeTag = (index: number) => {
  tags.value.splice(index, 1)
}

const addFeature = () => {
  const trimmed = newFeature.value.trim()
  if (!trimmed) return
  features.value.push(trimmed)
  newFeature.value = ''
  clearError('features')
}

const removeFeature = (index: number) => {
  features.value.splice(index, 1)
}

function validateStep(stepIndex: number): boolean {
  const nextErrors = { ...fieldErrors.value }
  for (const key of STEP_FIELDS[stepIndex] || []) {
    delete nextErrors[key]
  }

  let valid = true
  const setErr = (field: string, msg: string) => {
    nextErrors[field] = msg
    valid = false
  }

  if (stepIndex === 0) {
    if (!title.value.trim()) setErr('title', 'Title is required.')
    if (!role.value.trim()) setErr('role', 'Role is required.')
    if (!timeline.value.trim()) setErr('timeline', 'Timeline is required.')
    if (!description.value.trim()) setErr('description', 'Description is required.')
    if (totalImagesCount.value === 0) setErr('images', 'At least one project image is required.')
  } else if (stepIndex === 1) {
    if (!hasRichText(overview.value)) setErr('overview', 'Overview is required.')
    if (!hasRichText(challenges.value)) setErr('challenges', 'Challenges description is required.')
    if (!hasRichText(solution.value)) setErr('solution', 'Solution description is required.')
  } else if (stepIndex === 2) {
    if (tags.value.length === 0) setErr('tags', 'Add at least one technology tag.')
    if (features.value.length === 0) setErr('features', 'Add at least one key feature.')
  } else if (stepIndex === 3) {
    if (!liveUrl.value.trim()) setErr('liveUrl', 'Live URL is required.')
  }

  fieldErrors.value = nextErrors
  return valid
}

const isStepCompleted = (stepIndex: number): boolean => {
  if (stepIndex === 0) {
    return (
      Boolean(title.value.trim()) &&
      Boolean(role.value.trim()) &&
      Boolean(timeline.value.trim()) &&
      Boolean(description.value.trim()) &&
      totalImagesCount.value > 0
    )
  }
  if (stepIndex === 1) {
    return (
      hasRichText(overview.value) &&
      hasRichText(challenges.value) &&
      hasRichText(solution.value)
    )
  }
  if (stepIndex === 2) {
    return tags.value.length > 0 && features.value.length > 0
  }
  if (stepIndex === 3) {
    return Boolean(liveUrl.value.trim())
  }
  return false
}

const stepHasErrors = (stepIndex: number): boolean => {
  return (STEP_FIELDS[stepIndex] || []).some((key) => Boolean(fieldErrors.value[key]))
}

const goToNextStep = () => {
  if (!validateStep(currentStep.value)) {
    toast.error('Please fill in all required fields in this step before continuing.')
    return
  }
  if (currentStep.value < STEPS.length - 1) {
    currentStep.value += 1
  }
}

const goToPrevStep = () => {
  if (currentStep.value > 0) {
    currentStep.value -= 1
  }
}

const jumpToStep = (targetStep: number) => {
  if (isSubmitting.value || targetStep === currentStep.value) return
  if (targetStep < currentStep.value) {
    currentStep.value = targetStep
    return
  }

  for (let s = currentStep.value; s < targetStep; s += 1) {
    if (!validateStep(s)) {
      currentStep.value = s
      toast.error('Complete the required fields in the current step first.')
      return
    }
  }
  currentStep.value = targetStep
}

const locateFirstErrorStep = (errors: Record<string, string>) => {
  for (let s = 0; s < STEPS.length; s += 1) {
    const keys = STEP_FIELDS[s] || []
    if (keys.some((k) => Boolean(errors[k]))) {
      currentStep.value = s
      return
    }
  }
}

const submitProject = async (targetStatus: ProjectStatus) => {
  serverError.value = ''

  // Flush any pending typed tag or feature before submitting
  if (newTag.value.trim()) addTags()
  if (newFeature.value.trim()) addFeature()

  if (targetStatus === 'draft') {
    fieldErrors.value = {}
    if (!title.value.trim()) {
      fieldErrors.value = { title: 'Title is required to save a draft.' }
      currentStep.value = 0
      toast.error('Please enter a project title before saving a draft.')
      return
    }
  } else {
    fieldErrors.value = {}
    for (let s = 0; s < STEPS.length; s += 1) {
      if (!validateStep(s)) {
        currentStep.value = s
        toast.error(`Please complete required fields in Step ${s + 1} (${STEPS[s]?.title}).`)
        return
      }
    }
  }

  submittingMode.value = targetStatus
  try {
    const formData = new FormData()
    formData.append('title', title.value.trim())
    formData.append('description', description.value.trim())
    formData.append('role', role.value.trim())
    formData.append('timeline', timeline.value.trim())
    formData.append('liveUrl', liveUrl.value.trim())
    formData.append('githubFrontendUrl', githubFrontendUrl.value.trim())
    formData.append('githubBackendUrl', githubBackendUrl.value.trim())
    formData.append('featured', String(featured.value))
    formData.append('status', targetStatus)
    formData.append('overview', overview.value)
    formData.append('challenges', challenges.value)
    formData.append('solution', solution.value)
    formData.append('tags', JSON.stringify(tags.value))
    formData.append('features', JSON.stringify(features.value))

    if (props.mode === 'edit') {
      formData.append('images', JSON.stringify(existingImages.value))
    }
    for (const file of imageFiles.value) {
      formData.append('images', file)
    }

    if (props.mode === 'edit' && props.initialProject) {
      await apiFetch(`/projects/${props.initialProject.slug}`, {
        method: 'PATCH',
        private: true,
        body: formData,
      })
      toast.success(
        targetStatus === 'draft' ? 'Project saved as draft.' : 'Project updated & published.',
      )
    } else {
      await apiFetch('/projects/add', {
        method: 'POST',
        private: true,
        body: formData,
      })
      toast.success(
        targetStatus === 'draft' ? 'Project saved as draft.' : 'Project published successfully.',
      )
    }

    await navigateTo('/dashboard/projects')
  } catch (err: any) {
    if (err?.errors && typeof err.errors === 'object') {
      fieldErrors.value = err.errors
      locateFirstErrorStep(err.errors)
    }
    serverError.value = err?.message || 'Failed to save project.'
    toast.error(serverError.value)
  } finally {
    submittingMode.value = null
  }
}
</script>

<template>
  <div class="space-y-6">
    <!-- Stepper Bar -->
    <nav
      aria-label="Project wizard steps"
      class="rounded-2xl border border-border/15 dark:border-white/10 bg-background/60 backdrop-blur-md p-3 sm:p-4 shadow-xs"
    >
      <ol class="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
        <li v-for="(step, idx) in STEPS" :key="step.id">
          <button
            type="button"
            :disabled="isSubmitting"
            class="w-full flex items-center gap-3 rounded-xl border p-3 text-left transition-all cursor-pointer disabled:opacity-60"
            :class="[
              currentStep === idx
                ? 'border-primary bg-primary/10 shadow-xs'
                : stepHasErrors(idx)
                  ? 'border-red-500/45 bg-red-500/5 hover:border-red-500/60'
                  : isStepCompleted(idx)
                    ? 'border-emerald-500/30 bg-emerald-500/5 hover:border-emerald-500/50'
                    : 'border-border/15 dark:border-white/10 hover:bg-secondary/40 dark:hover:bg-white/3',
            ]"
            @click="jumpToStep(idx)"
          >
            <span
              class="flex size-8 shrink-0 items-center justify-center rounded-full text-xs font-bold transition-colors"
              :class="[
                currentStep === idx
                  ? 'bg-primary text-white'
                  : stepHasErrors(idx)
                    ? 'bg-red-500/15 text-red-500'
                    : isStepCompleted(idx)
                      ? 'bg-emerald-500/15 text-emerald-500'
                      : 'bg-secondary text-foreground/65',
              ]"
            >
              <PhCheck v-if="isStepCompleted(idx) && currentStep !== idx && !stepHasErrors(idx)" :size="15" weight="bold" />
              <span v-else>{{ idx + 1 }}</span>
            </span>

            <span class="min-w-0 flex-1">
              <span class="block truncate text-xs sm:text-sm font-semibold text-foreground">
                {{ step.title }}
              </span>
              <span class="block truncate text-[11px] text-foreground/55">
                {{ step.subtitle }}
              </span>
            </span>
          </button>
        </li>
      </ol>
    </nav>

    <!-- Server Error Banner -->
    <div
      v-if="serverError"
      class="p-3.5 rounded-xl bg-red-500/10 border border-red-500/25 text-red-500 text-xs sm:text-sm flex items-center justify-between gap-3"
    >
      <span>{{ serverError }}</span>
      <button type="button" class="cursor-pointer" @click="serverError = ''">
        <PhX :size="16" />
      </button>
    </div>

    <!-- Step Panels Card -->
    <div
      class="rounded-2xl border border-border/15 dark:border-white/10 bg-background/60 backdrop-blur-md shadow-xs overflow-hidden"
    >
      <div class="p-6 space-y-6">
        <!-- STEP 1: Basics & Media -->
        <div v-show="currentStep === 0" class="space-y-5">
          <div class="border-b border-border/10 dark:border-white/10 pb-3">
            <h5 class="dash-h5">Basics &amp; Media</h5>
            <p class="text-xs text-foreground/55">
              Core identity and gallery visuals for your project card.
            </p>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div class="space-y-1.5 md:col-span-1">
              <label class="text-xs font-semibold text-foreground/75 uppercase tracking-wider">
                Project Title <span class="text-red-500">*</span>
              </label>
              <input
                v-model="title"
                type="text"
                placeholder="E.g., Sales Analytics Suite"
                class="w-full px-3 py-2.5 rounded-lg border bg-background/50 focus:outline-none focus:ring-1 text-sm"
                :class="[
                  fieldErrors.title
                    ? 'border-red-500 focus:border-red-500 focus:ring-red-500/30'
                    : 'border-border/20 dark:border-white/10 focus:border-primary focus:ring-primary/30',
                ]"
                @input="clearError('title')"
              />
              <p v-if="fieldErrors.title" class="text-xs text-red-500">
                {{ fieldErrors.title }}
              </p>
            </div>

            <div class="space-y-1.5">
              <label class="text-xs font-semibold text-foreground/75 uppercase tracking-wider">
                Role <span class="text-red-500">*</span>
              </label>
              <input
                v-model="role"
                type="text"
                placeholder="E.g., Full-Stack Developer"
                class="w-full px-3 py-2.5 rounded-lg border bg-background/50 focus:outline-none focus:ring-1 text-sm"
                :class="[
                  fieldErrors.role
                    ? 'border-red-500 focus:border-red-500 focus:ring-red-500/30'
                    : 'border-border/20 dark:border-white/10 focus:border-primary focus:ring-primary/30',
                ]"
                @input="clearError('role')"
              />
              <p v-if="fieldErrors.role" class="text-xs text-red-500">
                {{ fieldErrors.role }}
              </p>
            </div>

            <div class="space-y-1.5">
              <label class="text-xs font-semibold text-foreground/75 uppercase tracking-wider">
                Timeline <span class="text-red-500">*</span>
              </label>
              <input
                v-model="timeline"
                type="text"
                placeholder="E.g., Q1 2026"
                class="w-full px-3 py-2.5 rounded-lg border bg-background/50 focus:outline-none focus:ring-1 text-sm"
                :class="[
                  fieldErrors.timeline
                    ? 'border-red-500 focus:border-red-500 focus:ring-red-500/30'
                    : 'border-border/20 dark:border-white/10 focus:border-primary focus:ring-primary/30',
                ]"
                @input="clearError('timeline')"
              />
              <p v-if="fieldErrors.timeline" class="text-xs text-red-500">
                {{ fieldErrors.timeline }}
              </p>
            </div>
          </div>

          <div class="space-y-1.5">
            <label class="text-xs font-semibold text-foreground/75 uppercase tracking-wider">
              Short Description <span class="text-red-500">*</span>
            </label>
            <textarea
              v-model="description"
              rows="3"
              placeholder="Concise summary displayed on project cards..."
              class="w-full px-3 py-2.5 rounded-lg border bg-background/50 focus:outline-none focus:ring-1 text-sm resize-y"
              :class="[
                fieldErrors.description
                  ? 'border-red-500 focus:border-red-500 focus:ring-red-500/30'
                  : 'border-border/20 dark:border-white/10 focus:border-primary focus:ring-primary/30',
              ]"
              @input="clearError('description')"
            />
            <p v-if="fieldErrors.description" class="text-xs text-red-500">
              {{ fieldErrors.description }}
            </p>
          </div>

          <CommonImageUpload
            id="wizard-project-images"
            v-model:files="imageFiles"
            v-model:existing-urls="existingImages"
            label="Project Media"
            required
            :max-files="10"
            :max-size-mb="10"
            :disabled="isSubmitting"
            :error="fieldErrors.images"
            columns-class="grid-cols-1 sm:grid-cols-2 lg:grid-cols-4"
          />
        </div>

        <!-- STEP 2: Case Study Details -->
        <div v-show="currentStep === 1" class="space-y-5">
          <div class="border-b border-border/10 dark:border-white/10 pb-3">
            <h5 class="dash-h5">Case Study Details</h5>
            <p class="text-xs text-foreground/55">
              Rich-text narrative explaining scope, obstacles, and architectural solutions.
            </p>
          </div>

          <CommonSunEditor
            v-model="overview"
            label="Overview"
            required
            preset="minimal"
            min-height="130px"
            height="170px"
            placeholder="High-level summary and project objectives..."
            :disabled="isSubmitting"
            :error="fieldErrors.overview"
          />

          <div class="grid grid-cols-1 xl:grid-cols-2 gap-5">
            <CommonSunEditor
              v-model="challenges"
              label="Challenges"
              required
              preset="minimal"
              min-height="160px"
              height="210px"
              placeholder="Complex bottlenecks and technical problems faced..."
              :disabled="isSubmitting"
              :error="fieldErrors.challenges"
            />

            <CommonSunEditor
              v-model="solution"
              label="Solution"
              required
              preset="minimal"
              min-height="160px"
              height="210px"
              placeholder="How those challenges were solved architecturally..."
              :disabled="isSubmitting"
              :error="fieldErrors.solution"
            />
          </div>
        </div>

        <!-- STEP 3: Stack & Features -->
        <div v-show="currentStep === 2" class="space-y-6">
          <div class="border-b border-border/10 dark:border-white/10 pb-3">
            <h5 class="dash-h5">Tech Stack &amp; Key Features</h5>
            <p class="text-xs text-foreground/55">
              Technologies used and standout functional highlights.
            </p>
          </div>

          <!-- Technologies / Tags -->
          <div class="space-y-2">
            <label class="text-xs font-semibold text-foreground/75 uppercase tracking-wider">
              Technologies &amp; Tags <span class="text-red-500">*</span>
            </label>

            <div class="flex gap-2">
              <input
                v-model="newTag"
                type="text"
                placeholder="Type one or comma-separated tags (e.g. Nuxt 4, TypeScript, MongoDB) and press Enter"
                class="flex-1 px-3 py-2.5 rounded-lg border bg-background/50 focus:outline-none focus:ring-1 text-sm"
                :class="[
                  fieldErrors.tags
                    ? 'border-red-500 focus:border-red-500 focus:ring-red-500/30'
                    : 'border-border/20 dark:border-white/10 focus:border-primary focus:ring-primary/30',
                ]"
                @keydown.enter.prevent="addTags"
              />
              <button
                type="button"
                class="px-4 py-2.5 bg-secondary hover:bg-secondary/80 text-foreground rounded-lg font-medium text-sm transition-colors border border-border/20 dark:border-white/10 inline-flex items-center gap-1.5 cursor-pointer"
                @click="addTags"
              >
                <PhPlus :size="16" />
                <span>Add</span>
              </button>
            </div>

            <p v-if="fieldErrors.tags" class="text-xs text-red-500">
              {{ fieldErrors.tags }}
            </p>

            <div v-if="tags.length > 0" class="flex flex-wrap gap-2 pt-1">
              <span
                v-for="(tag, idx) in tags"
                :key="`${tag}-${idx}`"
                class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/10 text-primary border border-primary/20 text-xs font-medium"
              >
                <span>{{ tag }}</span>
                <button
                  type="button"
                  aria-label="Remove tag"
                  class="hover:text-red-500 cursor-pointer"
                  @click="removeTag(idx)"
                >
                  <PhX :size="12" />
                </button>
              </span>
            </div>
          </div>

          <!-- Key Features -->
          <div class="space-y-2">
            <label class="text-xs font-semibold text-foreground/75 uppercase tracking-wider">
              Key Architectural Features <span class="text-red-500">*</span>
            </label>

            <div class="flex gap-2">
              <input
                v-model="newFeature"
                type="text"
                placeholder="Describe a key feature and press Enter..."
                class="flex-1 px-3 py-2.5 rounded-lg border bg-background/50 focus:outline-none focus:ring-1 text-sm"
                :class="[
                  fieldErrors.features
                    ? 'border-red-500 focus:border-red-500 focus:ring-red-500/30'
                    : 'border-border/20 dark:border-white/10 focus:border-primary focus:ring-primary/30',
                ]"
                @keydown.enter.prevent="addFeature"
              />
              <button
                type="button"
                class="px-4 py-2.5 bg-secondary hover:bg-secondary/80 text-foreground rounded-lg font-medium text-sm transition-colors border border-border/20 dark:border-white/10 inline-flex items-center gap-1.5 cursor-pointer"
                @click="addFeature"
              >
                <PhPlus :size="16" />
                <span>Add</span>
              </button>
            </div>

            <p v-if="fieldErrors.features" class="text-xs text-red-500">
              {{ fieldErrors.features }}
            </p>

            <div v-if="features.length > 0" class="space-y-2 pt-1">
              <div
                v-for="(feat, idx) in features"
                :key="`${feat}-${idx}`"
                class="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-lg bg-secondary/40 dark:bg-white/3 border border-border/15 dark:border-white/10 text-sm"
              >
                <span class="flex items-center gap-2 min-w-0">
                  <PhListChecks :size="16" class="text-primary shrink-0" />
                  <span class="truncate">{{ feat }}</span>
                </span>
                <button
                  type="button"
                  aria-label="Remove feature"
                  class="text-red-500/75 hover:text-red-500 cursor-pointer shrink-0"
                  @click="removeFeature(idx)"
                >
                  <PhX :size="15" />
                </button>
              </div>
            </div>
          </div>
        </div>

        <!-- STEP 4: Links & Visibility -->
        <div v-show="currentStep === 3" class="space-y-6">
          <div class="border-b border-border/10 dark:border-white/10 pb-3">
            <h5 class="dash-h5">Links, Visibility &amp; Publish</h5>
            <p class="text-xs text-foreground/55">
              Deployment links, homepage showcase flag, and publish readiness.
            </p>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div class="space-y-1.5">
              <label class="text-xs font-semibold text-foreground/75 uppercase tracking-wider">
                Live URL <span class="text-red-500">*</span>
              </label>
              <input
                v-model="liveUrl"
                type="url"
                placeholder="https://example.com"
                class="w-full px-3 py-2.5 rounded-lg border bg-background/50 focus:outline-none focus:ring-1 text-sm"
                :class="[
                  fieldErrors.liveUrl
                    ? 'border-red-500 focus:border-red-500 focus:ring-red-500/30'
                    : 'border-border/20 dark:border-white/10 focus:border-primary focus:ring-primary/30',
                ]"
                @input="clearError('liveUrl')"
              />
              <p v-if="fieldErrors.liveUrl" class="text-xs text-red-500">
                {{ fieldErrors.liveUrl }}
              </p>
            </div>

            <div class="space-y-1.5">
              <label class="text-xs font-semibold text-foreground/75 uppercase tracking-wider">
                GitHub Frontend Repo
              </label>
              <input
                v-model="githubFrontendUrl"
                type="url"
                placeholder="https://github.com/..."
                class="w-full px-3 py-2.5 rounded-lg border border-border/20 dark:border-white/10 bg-background/50 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/30 text-sm"
              />
            </div>

            <div class="space-y-1.5">
              <label class="text-xs font-semibold text-foreground/75 uppercase tracking-wider">
                GitHub Backend Repo
              </label>
              <input
                v-model="githubBackendUrl"
                type="url"
                placeholder="https://github.com/..."
                class="w-full px-3 py-2.5 rounded-lg border border-border/20 dark:border-white/10 bg-background/50 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/30 text-sm"
              />
            </div>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <!-- Featured Option -->
            <label
              class="flex items-start justify-between gap-4 rounded-xl border border-border/15 dark:border-white/10 bg-secondary/20 dark:bg-white/2 p-4 cursor-pointer hover:border-primary/40 transition-colors"
            >
              <div class="space-y-1">
                <span class="flex items-center gap-2 text-sm font-semibold text-foreground">
                  <PhStar :size="16" :weight="featured ? 'fill' : 'regular'" class="text-amber-500" />
                  <span>Feature on Homepage</span>
                </span>
                <p class="text-xs text-foreground/55">
                  Highlight this project in the homepage Featured Projects section (when published).
                </p>
              </div>
              <input
                v-model="featured"
                type="checkbox"
                class="mt-1 h-4 w-4 rounded accent-primary cursor-pointer shrink-0"
              />
            </label>

            <!-- Summary Card -->
            <div
              class="rounded-xl border border-border/15 dark:border-white/10 bg-secondary/20 dark:bg-white/2 p-4 space-y-2 text-xs"
            >
              <div class="flex items-center justify-between">
                <span class="font-semibold text-foreground">Summary Check</span>
                <span
                  class="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border"
                  :class="
                    currentStatus === 'draft'
                      ? 'bg-amber-500/10 text-amber-500 border-amber-500/25'
                      : 'bg-emerald-500/10 text-emerald-500 border-emerald-500/25'
                  "
                >
                  {{ currentStatus === 'draft' ? 'Currently Draft' : 'Ready / Published' }}
                </span>
              </div>
              <p class="text-foreground/60">
                {{ totalImagesCount }} image(s) · {{ tags.length }} tag(s) · {{ features.length }} feature(s)
              </p>
              <p class="text-foreground/55">
                Drafted projects are saved in your dashboard and stay hidden from the public website until published.
              </p>
            </div>
          </div>
        </div>
      </div>

      <!-- Wizard Footer Bar -->
      <div
        class="px-6 py-4 border-t border-border/15 dark:border-white/10 bg-secondary/15 dark:bg-white/2 flex flex-wrap items-center justify-between gap-3"
      >
        <div class="flex items-center gap-2">
          <button
            v-if="currentStep > 0"
            type="button"
            :disabled="isSubmitting"
            class="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-border/20 dark:border-white/10 bg-background text-xs sm:text-sm font-semibold text-foreground/80 hover:bg-secondary/70 dark:hover:bg-white/5 transition-colors cursor-pointer disabled:opacity-50"
            @click="goToPrevStep"
          >
            <PhArrowLeft :size="15" />
            <span>Previous</span>
          </button>

          <NuxtLink
            v-else
            to="/dashboard/projects"
            class="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-border/20 dark:border-white/10 bg-background text-xs sm:text-sm font-semibold text-foreground/80 hover:bg-secondary/70 dark:hover:bg-white/5 transition-colors cursor-pointer"
          >
            Cancel
          </NuxtLink>
        </div>

        <div class="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            :disabled="isSubmitting"
            class="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-amber-500/35 bg-amber-500/10 text-amber-600 dark:text-amber-400 hover:bg-amber-500/15 text-xs sm:text-sm font-semibold transition-colors cursor-pointer disabled:opacity-50"
            @click="submitProject('draft')"
          >
            <PhSpinner v-if="submittingMode === 'draft'" :size="15" class="animate-spin" />
            <PhFloppyDisk v-else :size="15" />
            <span>{{ submittingMode === 'draft' ? 'Saving Draft...' : 'Save as Draft' }}</span>
          </button>

          <button
            v-if="currentStep < STEPS.length - 1"
            type="button"
            :disabled="isSubmitting"
            class="inline-flex items-center gap-1.5 px-5 py-2 rounded-lg bg-primary hover:bg-primary/90 text-white text-xs sm:text-sm font-semibold shadow-sm shadow-primary/20 transition-all cursor-pointer disabled:opacity-50"
            @click="goToNextStep"
          >
            <span>Next Step</span>
            <PhArrowRight :size="15" />
          </button>

          <button
            v-else
            type="button"
            :disabled="isSubmitting"
            class="inline-flex items-center gap-1.5 px-5 py-2 rounded-lg bg-primary hover:bg-primary/90 text-white text-xs sm:text-sm font-semibold shadow-sm shadow-primary/20 transition-all cursor-pointer disabled:opacity-50"
            @click="submitProject('published')"
          >
            <PhSpinner v-if="submittingMode === 'published'" :size="15" class="animate-spin" />
            <PhPaperPlaneTilt v-else :size="15" />
            <span>
              {{
                submittingMode === 'published'
                  ? mode === 'edit'
                    ? 'Publishing...'
                    : 'Creating...'
                  : mode === 'edit'
                    ? 'Publish Changes'
                    : 'Publish Project'
              }}
            </span>
          </button>
        </div>
      </div>
    </div>
  </div>
</template>
