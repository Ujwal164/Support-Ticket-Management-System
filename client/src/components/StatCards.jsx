export function StatCards({ stats }) {
  const cards = [
    ['Total', stats?.total],
    ['Open', stats?.open],
    ['In progress', stats?.in_progress],
    ['Resolved', stats?.resolved],
  ]
  return (
    <section className="stats">
      {cards.map(([label, value]) => (
        <article key={label}>
          <span>{label}</span>
          <strong>{value ?? '–'}</strong>
        </article>
      ))}
    </section>
  )
}
