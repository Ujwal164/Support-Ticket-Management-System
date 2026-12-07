import { useEffect, useState } from 'react'
import { priorityLabels, statusLabels } from '../constants'
import { Icon } from './Icon'

export function TicketFilters({ filters, setFilter }) {
  const [searchDraft, setSearchDraft] = useState(filters.search)

  // If the URL changes from outside (Back button), show its search text in the box.
  const [urlSearch, setUrlSearch] = useState(filters.search)
  if (filters.search !== urlSearch) {
    setUrlSearch(filters.search)
    setSearchDraft(filters.search)
  }

  // Debounce: search 300 ms after the user stops typing, not on every key.
  useEffect(() => {
    if (searchDraft === filters.search) return
    const timer = setTimeout(() => setFilter('search', searchDraft), 300)
    return () => clearTimeout(timer)
  }, [searchDraft, filters.search, setFilter])

  return (
    <div className="filters">
      <label className="search-box">
        <Icon name="search" />
        <input
          value={searchDraft}
          onChange={(e) => setSearchDraft(e.target.value)}
          placeholder="Search tickets..."
          aria-label="Search tickets"
        />
      </label>
      <select
        value={filters.status}
        onChange={(e) => setFilter('status', e.target.value)}
        aria-label="Filter by status"
      >
        <option value="">All statuses</option>
        {Object.entries(statusLabels).map(([value, label]) => (
          <option key={value} value={value}>
            {label}
          </option>
        ))}
      </select>
      <select
        value={filters.priority}
        onChange={(e) => setFilter('priority', e.target.value)}
        aria-label="Filter by priority"
      >
        <option value="">All priorities</option>
        {Object.entries(priorityLabels).map(([value, label]) => (
          <option key={value} value={value}>
            {label}
          </option>
        ))}
      </select>
    </div>
  )
}
