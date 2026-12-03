import { toast } from 'vue-sonner'
import type { ApiError } from '~/utils/api'

export interface UseFormOptions<TValues extends Record<string, any>, TResult = unknown> {
  initialValues: () => TValues
  onSubmit: (values: TValues) => Promise<TResult>
  onSuccess?: (result: TResult, values: TValues) => void | Promise<void>
  successMessage?: string | ((result: TResult) => string)
  errorMessage?: string
  resetOnSuccess?: boolean
}

export function useForm<TValues extends Record<string, any>, TResult = unknown>(
  options: UseFormOptions<TValues, TResult>,
) {
  const values = reactive<TValues>(options.initialValues()) as TValues
  const errors = ref<Record<string, string>>({})
  const serverError = ref('')
  const isSubmitting = ref(false)

  const clearFieldError = (field: keyof TValues | string) => {
    const key = String(field)
    if (errors.value[key]) {
      const next = { ...errors.value }
      delete next[key]
      errors.value = next
    }
    if (serverError.value) {
      serverError.value = ''
    }
  }

  const clearErrors = () => {
    errors.value = {}
    serverError.value = ''
  }

  const reset = (nextValues?: Partial<TValues>) => {
    const fresh = { ...options.initialValues(), ...nextValues }
    for (const key of Object.keys(fresh)) {
      ;(values as Record<string, any>)[key] = (fresh as Record<string, any>)[key]
    }
    clearErrors()
  }

  const handleSubmit = async () => {
    clearErrors()
    isSubmitting.value = true

    try {
      const result = await options.onSubmit({ ...(values as TValues) })

      if (options.successMessage) {
        const msg =
          typeof options.successMessage === 'function'
            ? options.successMessage(result)
            : options.successMessage
        if (msg) toast.success(msg)
      }

      if (options.resetOnSuccess) {
        reset()
      }

      if (options.onSuccess) {
        await options.onSuccess(result, { ...(values as TValues) })
      }

      return { ok: true as const, result }
    } catch (err: any) {
      const apiErr = err as ApiError | undefined
      if (apiErr?.errors && typeof apiErr.errors === 'object') {
        errors.value = { ...apiErr.errors }
      }
      const msg = apiErr?.message || options.errorMessage || 'Something went wrong.'
      serverError.value = msg
      toast.error(msg)
      return { ok: false as const, error: msg }
    } finally {
      isSubmitting.value = false
    }
  }

  return {
    values,
    errors,
    serverError,
    isSubmitting,
    clearFieldError,
    clearErrors,
    reset,
    handleSubmit,
  }
}
