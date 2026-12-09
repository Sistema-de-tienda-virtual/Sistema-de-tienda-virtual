interface PaginationProps {
  page: number
  pageCount: number
  onChange: (page: number) => void
}

export function Pagination({
  page,
  pageCount,
  onChange,
}: PaginationProps) {
  return (
    <nav className="pagination" aria-label="Paginación">
      <button
        disabled={page <= 1}
        onClick={() => onChange(page - 1)}
      >
        {'\u2039'}
      </button>

      {Array.from(
        { length: pageCount },
        (_, index) => index + 1,
      ).map((currentPage) => (
        <button
          key={currentPage}
          aria-current={
            currentPage === page ? 'page' : undefined
          }
          onClick={() => onChange(currentPage)}
        >
          {currentPage}
        </button>
      ))}

      <button
        disabled={page >= pageCount}
        onClick={() => onChange(page + 1)}
      >
        {'\u203A'}
      </button>
    </nav>
  )
}
