import type { MaybeRefOrGetter } from 'vue'
import { apiFetch } from '~/utils/api'

export interface ApiQueryConfig<TData = any> {
  key: MaybeRefOrGetter<string>
  url: MaybeRefOrGetter<string>
  isPrivate?: MaybeRefOrGetter<boolean>
  queryParams?: MaybeRefOrGetter<Record<string, any>>
  watch?: any[]
  immediate?: boolean
}

export function useApiQuery<TData = any>(config: ApiQueryConfig<TData>) {
  const authStore = useAuthStore()
  const { key, url, isPrivate, queryParams, watch: watchSources = [], immediate = true } = config

  const shouldFetch = computed(() => {
    const priv = toValue(isPrivate)
    if (priv) {
      return authStore.isAuthenticated
    }
    return immediate
  })

  const asyncData = useAsyncData<TData | null>(
    () => toValue(key),
    async () => {
      if (!shouldFetch.value) {
        return null
      }
      const res = await apiFetch<{ data: TData }>(toValue(url), {
        method: 'GET',
        private: toValue(isPrivate),
        query: toValue(queryParams),
      })
      return res?.data ?? null
    },
    {
      watch: [...watchSources, () => toValue(url), () => toValue(queryParams), shouldFetch],
      immediate,
    },
  )

  const isLoading = computed(() => asyncData.status.value === 'pending' && !asyncData.data.value)
  const isFetching = computed(() => asyncData.status.value === 'pending')

  return {
    ...asyncData,
    isLoading,
    isFetching,
    refetch: asyncData.refresh,
  }
}
