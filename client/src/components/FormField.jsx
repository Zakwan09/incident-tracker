/** A labelled input that shows its react-hook-form validation error underneath. */
export default function FormField({ label, error, registration, as = 'input', children, ...props }) {
  const Tag = as;
  const base = 'mt-1 w-full rounded-md border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500';
  return (
    <label className="block">
      <span className="text-sm font-medium text-slate-700">{label}</span>
      <Tag className={`${base} ${error ? 'border-red-400' : 'border-slate-300'}`} {...registration} {...props}>
        {children}
      </Tag>
      {error && <span className="mt-1 block text-xs text-red-600">{error.message}</span>}
    </label>
  );
}
