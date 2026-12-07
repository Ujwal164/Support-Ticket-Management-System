const CARDS = [
  ['total', 'Total'],
  ['open', 'Open'],
  ['in_progress', 'In progress'],
  ['resolved', 'Resolved'],
]

// Ticket counts per status, shown above the list.
export function StatusSummary({ stats }) {
  return (
    <section className="status-summary" aria-label="Tickets by status">
      {CARDS.map(([key, label]) => (
        <div key={key}>
          <span>{label}</span>
          <strong>{stats ? stats[key] : '–'}</strong>
        </div>
      ))}
    </section>
  )
}
