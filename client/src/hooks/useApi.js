import { useCallback, useEffect, useState } from 'react'
import { api } from '../api'

// Loads `path` and loads it again whenever it changes. A response that arrives after
// the path has changed is ignored, so a slow old request cannot overwrite newer results.
export function useApi(path) {
  const [reloads, setReloads] = useState(0)
  const requestKey = `${path}#${reloads}`
  const [result, setResult] = useState({ key: null, data: null, error: '' })

  useEffect(() => {
    let ignore = false
    api(path)
      .then((data) => {
        if (!ignore) setResult({ key: requestKey, data, error: '' })
      })
      .catch((error) => {
        if (!ignore) setResult({ key: requestKey, data: null, error: error.message })
      })
    return () => {
      ignore = true
    }
  }, [path, requestKey])

  const reload = useCallback(() => setReloads((count) => count + 1), [])
  // Update the loaded data in place, e.g. after a PATCH, without fetching again.
  const setData = useCallback(
    (update) => setResult((current) => ({ ...current, data: update(current.data) })),
    [],
  )

  return {
    data: result.data,
    error: result.error,
    loading: result.key !== requestKey,
    reload,
    setData,
  }
}
