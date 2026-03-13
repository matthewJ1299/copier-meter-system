export default function LoadingSpinner({ size = 'md' }) {
  const sizeClass = size === 'sm' ? 'h-6 w-6 border-2' : size === 'lg' ? 'h-12 w-12 border-2' : 'h-8 w-8 border-2';
  return (
    <div
      className={`animate-spin rounded-full border-red-600 border-b-transparent ${sizeClass}`}
      role="status"
      aria-label="Loading"
    />
  );
}
