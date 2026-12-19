import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import FormField from '../components/FormField';
import AuthCard from './AuthCard';

// Mirrors the server rules in server/src/validators/auth.validators.js
const schema = z
  .object({
    name: z.string().trim().min(1, 'Name is required').max(60),
    email: z.string().trim().email('Enter a valid email'),
    password: z.string().min(8, 'At least 8 characters'),
    confirm: z.string(),
  })
  .refine((v) => v.password === v.confirm, { message: 'Passwords do not match', path: ['confirm'] });

export default function RegisterPage() {
  const { user, register: registerUser } = useAuth();
  const navigate = useNavigate();
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({ resolver: zodResolver(schema) });

  if (user) return <Navigate to="/" replace />;

  const onSubmit = async ({ name, email, password }) => {
    try {
      const created = await registerUser({ name, email, password });
      toast.success(created.role === 'admin' ? 'Welcome! You are the first user, so you are the admin.' : 'Account created');
      navigate('/', { replace: true });
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <AuthCard title="Create your account" footer={<>Already registered? <Link className="text-indigo-600" to="/login">Sign in</Link></>}>
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <FormField label="Name" error={errors.name} registration={register('name')} />
        <FormField label="Email" type="email" error={errors.email} registration={register('email')} />
        <FormField label="Password" type="password" error={errors.password} registration={register('password')} />
        <FormField label="Confirm password" type="password" error={errors.confirm} registration={register('confirm')} />
        <button disabled={isSubmitting} className="w-full rounded-md bg-indigo-600 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-60">
          {isSubmitting ? 'Creating…' : 'Create account'}
        </button>
      </form>
    </AuthCard>
  );
}
