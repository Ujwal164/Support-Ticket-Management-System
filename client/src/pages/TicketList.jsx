import { useState } from 'react'
import { useNavigate } from 'react-router'
import { Icon } from '../components/Icon'
import { Pagination } from '../components/Pagination'
import { StatusSummary } from '../components/StatusSummary'
import { TicketFilters } from '../components/TicketFilters'
import { TicketModal } from '../components/TicketModal'
import { TicketTable } from '../components/TicketTable'
import { useApi } from '../hooks/useApi'
import { useTicketFilters } from '../hooks/useTicketFilters'
import { useToast } from '../context/toast-context'

// A user's own tickets. The server only returns tickets the signed-in user created.
export function TicketList() {
  const navigate = useNavigate()
  const { filters, hasFilters, setFilter, setPage, apiQuery } = useTicketFilters()
  const list = useApi(`/api/tickets?${apiQuery}`)
  const stats = useApi('/api/tickets/stats')
  const [creating, setCreating] = useState(false)
  const toast = useToast()

  return (
    <div className="list-page">
      <header className="topbar">
        <div>
          <h1>My tickets</h1>
        </div>
        <button className="primary" onClick={() => setCreating(true)}>
          <Icon name="plus" /> New ticket
        </button>
      </header>
      <StatusSummary stats={stats.data?.stats} />
      <section className="ticket-panel">
        <TicketFilters filters={filters} setFilter={setFilter} />
        <TicketTable
          tickets={list.data?.tickets ?? []}
          loading={list.loading}
          error={list.error}
          onRetry={list.reload}
          empty={
            hasFilters || filters.page > 1
              ? { title: 'No tickets match these filters', text: 'Try removing a filter.' }
              : { title: 'No tickets yet', text: 'Create your first support request.' }
          }
        />
        {list.data && (
          <Pagination {...list.data.pagination} page={filters.page} onPageChange={setPage} />
        )}
      </section>
      {creating && (
        <TicketModal
          onClose={() => setCreating(false)}
          onSaved={(ticket) => {
            toast.success('Ticket created')
            navigate(`/tickets/${ticket.id}`)
          }}
        />
      )}
    </div>
  )
}
