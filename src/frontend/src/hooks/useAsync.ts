import { useEffect, useState } from 'react'

export interface AsyncState<T> {
  data: T | null
  loading: boolean
  error: Error | null
}

type AsyncResult<T> =
  | { skipped: true }
  | { skipped: false; data: T }

export function useAsync<T>(
  fn: () => Promise<T>,
  deps: readonly unknown[],
): AsyncState<T> {
  const [state, setState] = useState<AsyncState<T>>({
    data: null,
    loading: true,
    error: null,
  })

  useEffect(() => {
    let active = true

    setState((current) => ({
      ...current,
      loading: true,
      error: null,
    }))

    void Promise.resolve()
      .then((): Promise<AsyncResult<T>> => {
        if (!active) {
          return Promise.resolve<AsyncResult<T>>({ skipped: true })
        }

        return fn().then(
          (data): AsyncResult<T> => ({
            skipped: false,
            data,
          }),
        )
      })
      .then((result) => {
        if (active && !result.skipped) {
          setState({ data: result.data, loading: false, error: null })
        }
      })
      .catch((reason: unknown) => {
        if (active) {
          const error =
            reason instanceof Error ? reason : new Error(String(reason))

          setState({ data: null, loading: false, error })
        }
      })

    return () => {
      active = false
    }
    // fn se vuelve a ejecutar cuando cambian deps; deben incluirse sus valores capturados.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)

  return state
}
