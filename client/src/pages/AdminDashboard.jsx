import { useState } from 'react'
import { api } from '../api'
import { Pagination } from '../components/Pagination'
import { StatusSummary } from '../components/StatusSummary'
import { TicketFilters } from '../components/TicketFilters'
import { TicketTable } from '../components/TicketTable'
import { statusLabels } from '../constants'
import { useApi } from '../hooks/useApi'
import { useTicketFilters } from '../hooks/useTicketFilters'
import { useToast } from '../context/toast-context'

// Every ticket from every user, with counts per status and a status dropdown per row.
export function AdminDashboard() {
  const { filters, hasFilters, setFilter, setPage, apiQuery } = useTicketFilters()
  const list = useApi(`/api/tickets?${apiQuery}`)
  const stats = useApi('/api/tickets/stats')
  const [updatingId, setUpdatingId] = useState(null)
  const toast = useToast()

  async function changeStatus(ticket, status) {
    setUpdatingId(ticket.id)
    try {
      const body = await api(`/api/tickets/${ticket.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      })
      // Update the row in place (the PATCH response has no creator_name, so merge),
      // and refresh only the counts.
      list.setData((data) => ({
        ...data,
        tickets: data.tickets.map((row) =>
          row.id === ticket.id ? { ...row, ...body.ticket } : row,
        ),
      }))
      stats.reload()
      toast.success(`Ticket #${ticket.id} changed to ${statusLabels[status]}`)
    } catch (error) {
      toast.error(error.message)
    } finally {
      setUpdatingId(null)
    }
  }

  return (
    <div className="list-page">
      <header className="topbar">
        <div>
          <h1>All tickets</h1>
        </div>
      </header>
      <StatusSummary stats={stats.data?.stats} />
      <section className="ticket-panel">
        <TicketFilters filters={filters} setFilter={setFilter} />
        <TicketTable
          tickets={list.data?.tickets ?? []}
          loading={list.loading}
          error={list.error}
          onRetry={list.reload}
          onStatusChange={changeStatus}
          updatingId={updatingId}
          empty={
            hasFilters || filters.page > 1
              ? { title: 'No tickets match these filters', text: 'Try removing a filter.' }
              : { title: 'No tickets yet', text: 'Tickets created by users will appear here.' }
          }
        />
        {list.data && (
          <Pagination {...list.data.pagination} page={filters.page} onPageChange={setPage} />
        )}
      </section>
    </div>
  )
}
