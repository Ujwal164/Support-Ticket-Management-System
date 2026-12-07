import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { api } from '../api'
import { Icon } from '../components/Icon'
import { TicketModal } from '../components/TicketModal'
import { priorityLabels, statusLabels } from '../constants'
import { useAuth } from '../context/auth-context'

export function TicketList() {
  const { user } = useAuth()
  const navigate = useNavigate()
  // Filters live in the URL (?status=open&search=printer), so refresh and Back keep them.
  const [searchParams, setSearchParams] = useSearchParams()
  const status = searchParams.get('status') || ''
  const priority = searchParams.get('priority') || ''
  const search = searchParams.get('search') || ''

  const [tickets, setTickets] = useState([])
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0 })
  const [searchDraft, setSearchDraft] = useState(search)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [modal, setModal] = useState(false)

  // Changes one filter and keeps the others. `replace` avoids a history entry per keystroke.
  function setFilter(key, value) {
    setSearchParams(
      (current) => {
        const next = new URLSearchParams(current)
        if (value) next.set(key, value)
        else next.delete(key)
        return next
      },
      { replace: true },
    )
  }

  async function load() {
    setLoading(true)
    setError('')
    try {
      const params = new URLSearchParams({ page: '1', limit: '10' })
      if (status) params.set('status', status)
      if (priority) params.set('priority', priority)
      if (search) params.set('search', search)
      const body = await api(`/api/tickets?${params}`)
      setTickets(body.tickets)
      setPagination(body.pagination)
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [status, priority, search])
  // Debounce: update the URL (and so search) 300 ms after the user stops typing.
  useEffect(() => {
    const timer = setTimeout(() => {
      if (searchDraft !== search) setFilter('search', searchDraft)
    }, 300)
    return () => clearTimeout(timer)
  }, [searchDraft])

  const openCount = useMemo(
    () => tickets.filter((ticket) => ticket.status === 'open').length,
    [tickets],
  )

  return (
    <>
      <header className="topbar">
        <div>
          <span className="eyebrow">Overview</span>
          <h1>Tickets</h1>
        </div>
        <button className="primary" onClick={() => setModal(true)}>
          <Icon name="plus" /> New ticket
        </button>
      </header>
      <section className="stats">
        <article>
          <span>All tickets</span>
          <strong>{pagination.total}</strong>
        </article>
        <article>
          <span>Open on this page</span>
          <strong>{openCount}</strong>
        </article>
        <article>
          <span>Your role</span>
          <strong className="capitalize">{user.role}</strong>
        </article>
      </section>
      <section className="ticket-panel">
        <div className="filters">
          <label className="search-box">
            <Icon name="search" />
            <input
              value={searchDraft}
              onChange={(e) => setSearchDraft(e.target.value)}
              placeholder="Search tickets..."
            />
          </label>
          <select
            value={status}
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
            value={priority}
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
        {loading ? (
          <div className="data-state">
            <div className="spinner" />
            <p>Loading tickets...</p>
          </div>
        ) : error ? (
          <div className="data-state">
            <h3>Could not load tickets</h3>
            <p>{error}</p>
            <button className="secondary" onClick={load}>
              Try again
            </button>
          </div>
        ) : tickets.length === 0 ? (
          <div className="data-state">
            <span className="empty-icon">
              <Icon name="ticket" size={28} />
            </span>
            <h3>
              {search || status || priority ? 'No tickets match these filters' : 'No tickets yet'}
            </h3>
            <p>
              {search || status || priority
                ? 'Try removing a filter.'
                : 'Create the first support request.'}
            </p>
          </div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Ticket</th>
                  <th>Status</th>
                  <th>Priority</th>
                  <th>Created</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {tickets.map((ticket) => (
                  <tr key={ticket.id} onClick={() => navigate(`/tickets/${ticket.id}`)}>
                    <td>
                      <strong>
                        #{ticket.id} {ticket.title}
                      </strong>
                      <span>{ticket.creator_name}</span>
                    </td>
                    <td>
                      <span className={`badge status-${ticket.status}`}>
                        {statusLabels[ticket.status]}
                      </span>
                    </td>
                    <td>
                      <span className={`badge priority-${ticket.priority}`}>
                        {priorityLabels[ticket.priority]}
                      </span>
                    </td>
                    <td>{new Date(ticket.created_at).toLocaleDateString()}</td>
                    <td>
                      <Icon name="chevron" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
      {modal && (
        <TicketModal
          onClose={() => setModal(false)}
          onSaved={(ticket) => {
            setModal(false)
            navigate(`/tickets/${ticket.id}`)
          }}
        />
      )}
    </>
  )
}
