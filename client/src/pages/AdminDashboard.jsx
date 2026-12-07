import { useState } from 'react'
import { api } from '../api'
import { Pagination } from '../components/Pagination'
import { StatCards } from '../components/StatCards'
import { TicketFilters } from '../components/TicketFilters'
import { TicketTable } from '../components/TicketTable'
import { statusLabels } from '../constants'
import { useApi } from '../hooks/useApi'
import { useTicketFilters } from '../hooks/useTicketFilters'

// Every ticket from every user, with counts per status and a status dropdown per row.
export function AdminDashboard() {
  const { filters, hasFilters, setFilter, setPage, apiQuery } = useTicketFilters()
  const list = useApi(`/api/tickets?${apiQuery}`)
  const stats = useApi('/api/tickets/stats')
  const [updatingId, setUpdatingId] = useState(null)
  const [toast, setToast] = useState(null)

  async function changeStatus(ticket, status) {
    setUpdatingId(ticket.id)
    setToast(null)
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
      setToast({ type: 'success', message: `Ticket #${ticket.id} is now ${statusLabels[status]}` })
    } catch (error) {
      setToast({ type: 'error', message: error.message })
    } finally {
      setUpdatingId(null)
    }
  }

  return (
    <>
      <header className="topbar">
        <div>
          <span className="eyebrow">Admin</span>
          <h1>All tickets</h1>
        </div>
      </header>
      <StatCards stats={stats.data?.stats} />
      {toast && (
        <div
          className={`toast${toast.type === 'error' ? ' error' : ''}`}
          role={toast.type === 'error' ? 'alert' : 'status'}
        >
          {toast.message}
        </div>
      )}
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
    </>
  )
}
