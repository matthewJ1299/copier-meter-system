export default function Pagination({ meta, onPageChange }) {
  if (!meta || meta.totalPages <= 1) return null;
  const { page, totalPages } = meta;

  return (
    <nav className="flex items-center justify-center gap-2 py-4" aria-label="Pagination">
      <button
        type="button"
        onClick={() => onPageChange?.(page - 1)}
        disabled={page <= 1}
        className="rounded border border-gray-300 bg-white px-3 py-1 disabled:opacity-50 dark:border-gray-600 dark:bg-gray-800"
      >
        Previous
      </button>
      <span className="text-sm text-gray-600 dark:text-gray-400">
        Page {page} of {totalPages}
      </span>
      <button
        type="button"
        onClick={() => onPageChange?.(page + 1)}
        disabled={page >= totalPages}
        className="rounded border border-gray-300 bg-white px-3 py-1 disabled:opacity-50 dark:border-gray-600 dark:bg-gray-800"
      >
        Next
      </button>
    </nav>
  );
}
