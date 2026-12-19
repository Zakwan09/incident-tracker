// Mirrors server/src/models/Incident.js and Service.js. Keep the two in step.
export const SEVERITIES = ['P1', 'P2', 'P3', 'P4'];
export const STATUSES = ['open', 'investigating', 'resolved'];
export const ENVIRONMENTS = ['production', 'staging', 'development'];

export const ALLOWED_TRANSITIONS = {
  open: ['investigating', 'resolved'],
  investigating: ['open', 'resolved'],
  resolved: ['open'],
};

export const SEVERITY_META = {
  P1: { label: 'P1 · Critical', className: 'bg-red-100 text-red-700 ring-red-200' },
  P2: { label: 'P2 · High', className: 'bg-orange-100 text-orange-700 ring-orange-200' },
  P3: { label: 'P3 · Medium', className: 'bg-amber-100 text-amber-700 ring-amber-200' },
  P4: { label: 'P4 · Low', className: 'bg-slate-100 text-slate-600 ring-slate-200' },
};

export const STATUS_META = {
  open: { label: 'Open', className: 'bg-rose-50 text-rose-700 ring-rose-200' },
  investigating: { label: 'Investigating', className: 'bg-sky-50 text-sky-700 ring-sky-200' },
  resolved: { label: 'Resolved', className: 'bg-emerald-50 text-emerald-700 ring-emerald-200' },
};

// Button text for moving to a status, worded from the user's point of view.
export const TRANSITION_LABEL = {
  investigating: 'Start investigating',
  resolved: 'Mark resolved',
  open: 'Reopen',
};
