export default function EmptyState({ message = 'No data found', action }) {
  return (
    <div className="flex flex-col items-center justify-center py-12 text-gray-500">
      <p className="text-center">{message}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
