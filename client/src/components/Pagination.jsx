export function Pagination({ page, limit, total, onPageChange }) {
  const pageCount = Math.ceil(total / limit)
  if (pageCount <= 1) return null

  const first = (page - 1) * limit + 1
  const last = Math.min(page * limit, total)
  return (
    <nav className="pagination" aria-label="Pagination">
      <span>{first <= total ? `${first}–${last} of ${total}` : `${total} tickets`}</span>
      <div>
        <button
          className="secondary"
          disabled={page <= 1}
          // A page past the end (e.g. typed into the URL) goes back to the last real page.
          onClick={() => onPageChange(Math.min(page - 1, pageCount))}
        >
          Previous
        </button>
        <span>
          Page {page} of {pageCount}
        </span>
        <button
          className="secondary"
          disabled={page >= pageCount}
          onClick={() => onPageChange(page + 1)}
        >
          Next
        </button>
      </div>
    </nav>
  )
}
