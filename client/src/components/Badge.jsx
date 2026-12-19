import { SEVERITY_META, STATUS_META } from '../utils/constants';

function Badge({ className, children }) {
  return (
    <span className={`inline-flex items-center whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${className}`}>
      {children}
    </span>
  );
}

export const SeverityBadge = ({ severity }) => <Badge className={SEVERITY_META[severity].className}>{SEVERITY_META[severity].label}</Badge>;

export const StatusBadge = ({ status }) => <Badge className={STATUS_META[status].className}>{STATUS_META[status].label}</Badge>;
