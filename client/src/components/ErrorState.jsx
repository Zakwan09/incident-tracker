export default function ErrorState({ message, onRetry }) {
  return (
    <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
      {message}
      {onRetry && <button onClick={onRetry} className="ml-3 font-medium underline">Try again</button>}
    </div>
  );
}
