import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import toast from 'react-hot-toast';
import FormField from './FormField';
import Button from './Button';
import { SEVERITIES, SEVERITY_META } from '../utils/constants';
import { applyServerErrors, emptyToNull } from '../utils/forms';

// Mirrors server/src/validators/incident.validators.js (create)
const schema = z.object({
  title: z.string().trim().min(1, 'Title is required').max(150, 'At most 150 characters'),
  description: z.string().trim().max(5000, 'At most 5000 characters'),
  severity: z.enum(SEVERITIES, { message: 'Choose a severity' }),
  service: z.string().min(1, 'Choose a service'),
  assignee: z.string(),
});

export default function IncidentForm({ services, users, onSubmit, onCancel, defaultService = '' }) {
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { title: '', description: '', severity: 'P3', service: defaultService, assignee: '' },
  });

  const submit = async (values) => {
    try {
      await onSubmit({ ...values, assignee: emptyToNull(values.assignee) });
    } catch (err) {
      if (!applyServerErrors(err, setError, Object.keys(schema.shape))) toast.error(err.message);
    }
  };

  return (
    <form onSubmit={handleSubmit(submit)} className="space-y-4" noValidate>
      <FormField label="Title" placeholder="e.g. Checkout returns 500 errors" error={errors.title} registration={register('title')} />
      <FormField
        label="Description"
        as="textarea"
        rows={4}
        placeholder="What is happening, since when, who is affected?"
        error={errors.description}
        registration={register('description')}
      />
      <div className="grid grid-cols-2 gap-4">
        <FormField label="Service" as="select" error={errors.service} registration={register('service')}>
          <option value="">Choose…</option>
          {services.map((s) => <option key={s._id} value={s._id}>{s.name}</option>)}
        </FormField>
        <FormField label="Severity" as="select" error={errors.severity} registration={register('severity')}>
          {SEVERITIES.map((s) => <option key={s} value={s}>{SEVERITY_META[s].label}</option>)}
        </FormField>
      </div>
      <FormField label="Assignee" as="select" error={errors.assignee} registration={register('assignee')}>
        <option value="">Unassigned</option>
        {users.map((u) => <option key={u._id} value={u._id}>{u.name}</option>)}
      </FormField>
      <div className="flex justify-end gap-2 pt-2">
        <Button type="button" variant="secondary" onClick={onCancel}>Cancel</Button>
        <Button type="submit" disabled={isSubmitting}>{isSubmitting ? 'Reporting…' : 'Report incident'}</Button>
      </div>
    </form>
  );
}
