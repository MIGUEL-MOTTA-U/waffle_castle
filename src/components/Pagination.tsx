interface PaginationProps {
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}

export default function Pagination({ page, totalPages, onPageChange }: PaginationProps) {
  if (totalPages <= 1) return null;

  return (
    <div className="pagination">
      <button
        className="btn"
        disabled={page <= 1}
        onClick={() => onPageChange(page - 1)}
      >
        ‹ Anterior
      </button>
      <span>Página {page} de {totalPages}</span>
      <button
        className="btn"
        disabled={page >= totalPages}
        onClick={() => onPageChange(page + 1)}
      >
        Siguiente ›
      </button>
    </div>
  );
}
