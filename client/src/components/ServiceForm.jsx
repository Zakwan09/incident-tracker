import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import toast from 'react-hot-toast';
import FormField from './FormField';
import Button from './Button';
import { ENVIRONMENTS } from '../utils/constants';
import { applyServerErrors, emptyToNull } from '../utils/forms';

const schema = z.object({
  name: z.string().trim().min(1, 'Service name is required').max(80, 'At most 80 characters'),
  description: z.string().trim().max(500, 'At most 500 characters'),
  environment: z.enum(ENVIRONMENTS),
  owner: z.string(),
});

/** Create or edit a service. Pass `service` to edit. */
export default function ServiceForm({ service, users, onSubmit, onCancel }) {
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      name: service?.name ?? '',
      description: service?.description ?? '',
      environment: service?.environment ?? 'production',
      owner: service?.owner?._id ?? '',
    },
  });

  const submit = async (values) => {
    try {
      await onSubmit({ ...values, owner: emptyToNull(values.owner) });
    } catch (err) {
      if (!applyServerErrors(err, setError, Object.keys(schema.shape))) {
        // A duplicate name comes back as 409 without field details: show it on the name field.
        if (err.status === 409) setError('name', { type: 'server', message: err.message });
        else toast.error(err.message);
      }
    }
  };

  return (
    <form onSubmit={handleSubmit(submit)} className="space-y-4" noValidate>
      <FormField label="Name" placeholder="e.g. Payments API" error={errors.name} registration={register('name')} />
      <FormField label="Description" as="textarea" rows={3} error={errors.description} registration={register('description')} />
      <div className="grid grid-cols-2 gap-4">
        <FormField label="Environment" as="select" error={errors.environment} registration={register('environment')}>
          {ENVIRONMENTS.map((env) => <option key={env} value={env}>{env}</option>)}
        </FormField>
        <FormField label="Owner" as="select" error={errors.owner} registration={register('owner')}>
          <option value="">No owner</option>
          {users.map((u) => <option key={u._id} value={u._id}>{u.name}</option>)}
        </FormField>
      </div>
      <div className="flex justify-end gap-2 pt-2">
        <Button type="button" variant="secondary" onClick={onCancel}>Cancel</Button>
        <Button type="submit" disabled={isSubmitting}>{isSubmitting ? 'Saving…' : service ? 'Save changes' : 'Create service'}</Button>
      </div>
    </form>
  );
}
