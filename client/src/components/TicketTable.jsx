import { useLocation, useNavigate } from 'react-router'
import { priorityLabels, statusLabels } from '../constants'
import { Icon } from './Icon'

// The ticket list with its loading, error and empty states. Pass `onStatusChange`
// (admin only) to show a status dropdown in each row instead of a badge.
export function TicketTable({
  tickets,
  loading,
  error,
  onRetry,
  empty,
  onStatusChange,
  updatingId,
}) {
  const navigate = useNavigate()
  const location = useLocation()

  if (loading)
    return (
      <div className="data-state">
        <div className="spinner" />
        <p>Loading tickets...</p>
      </div>
    )
  if (error)
    return (
      <div className="data-state">
        <h3>Could not load tickets</h3>
        <p>{error}</p>
        <button className="secondary" onClick={onRetry}>
          Try again
        </button>
      </div>
    )
  if (tickets.length === 0)
    return (
      <div className="data-state">
        <span className="empty-icon">
          <Icon name="ticket" size={28} />
        </span>
        <h3>{empty.title}</h3>
        <p>{empty.text}</p>
      </div>
    )

  return (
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
            <tr
              key={ticket.id}
              // `from` lets the detail page's Back link return to this exact list and page.
              onClick={() => navigate(`/tickets/${ticket.id}`, { state: { from: location } })}
            >
              <td>
                <strong>
                  #{ticket.id} {ticket.title}
                </strong>
                <span>{ticket.creator_name}</span>
              </td>
              <td>
                {onStatusChange ? (
                  <select
                    className={`status-select status-${ticket.status}`}
                    value={ticket.status}
                    disabled={updatingId === ticket.id}
                    aria-label={`Status of ticket #${ticket.id}`}
                    onClick={(e) => e.stopPropagation()}
                    onChange={(e) => onStatusChange(ticket, e.target.value)}
                  >
                    {Object.entries(statusLabels).map(([value, label]) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ))}
                  </select>
                ) : (
                  <span className={`badge status-${ticket.status}`}>
                    {statusLabels[ticket.status]}
                  </span>
                )}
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
  )
}
