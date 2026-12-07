import { useCallback } from 'react'
import { useSearchParams } from 'react-router'

const PAGE_SIZE = 10

// List filters live in the URL (?status=open&search=printer&page=2), so a refresh,
// the Back button or a shared link all show the same list.
export function useTicketFilters() {
  const [searchParams, setSearchParams] = useSearchParams()
  const filters = {
    status: searchParams.get('status') || '',
    priority: searchParams.get('priority') || '',
    search: searchParams.get('search') || '',
    page: Math.max(1, Number.parseInt(searchParams.get('page'), 10) || 1),
  }

  const update = useCallback(
    (changes, options) => {
      setSearchParams((current) => {
        const next = new URLSearchParams(current)
        for (const [key, value] of Object.entries(changes)) {
          if (value) next.set(key, value)
          else next.delete(key)
        }
        return next
      }, options)
    },
    [setSearchParams],
  )

  // A new filter changes the results, so start again at page 1. `replace` stops each
  // keystroke in the search box from adding a history entry.
  const setFilter = useCallback(
    (key, value) => update({ [key]: value, page: '' }, { replace: true }),
    [update],
  )
  // Page changes do add history entries, so Back returns to the previous page.
  const setPage = useCallback((page) => update({ page: page > 1 ? String(page) : '' }), [update])

  const query = new URLSearchParams({ page: String(filters.page), limit: String(PAGE_SIZE) })
  for (const key of ['status', 'priority', 'search']) {
    if (filters[key]) query.set(key, filters[key])
  }

  const hasFilters = Boolean(filters.status || filters.priority || filters.search)
  return { filters, hasFilters, setFilter, setPage, apiQuery: query.toString() }
}
