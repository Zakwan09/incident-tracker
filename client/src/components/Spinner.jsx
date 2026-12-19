export default function Spinner({ fullPage = false }) {
  const spinner = <div className="h-8 w-8 animate-spin rounded-full border-4 border-slate-200 border-t-indigo-600" />;
  if (!fullPage) return <div className="flex justify-center py-10">{spinner}</div>;
  return <div className="flex min-h-screen items-center justify-center">{spinner}</div>;
}
