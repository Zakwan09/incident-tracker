import { Link } from 'react-router-dom';

export default function NotFoundPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-3">
      <h1 className="text-4xl font-bold">404</h1>
      <p className="text-slate-500">This page does not exist.</p>
      <Link to="/" className="text-indigo-600">Back to dashboard</Link>
    </div>
  );
}
