import Link from 'next/link';
import { redirect } from 'next/navigation';
import { currentUser } from '@/lib/auth';
import { register } from '@/app/actions/auth';
import { ActionForm, Submit } from '@/components/ActionForm';
import { AuthShell } from '@/components/AuthShell';

export const metadata = { title: 'Register' };

export default async function Register() {
  if (await currentUser()) redirect('/');
  return (
    <AuthShell>
      <h2>Create an account</h2>
      <p className="sub">Open your MiniBank account in seconds</p>
      <ActionForm action={register} resetOnSuccess={false}>
        <input type="text" name="name" placeholder="Full name" required maxLength={100} autoComplete="name" />
        <input type="email" name="email" placeholder="Email" required autoComplete="email" />
        <input type="password" name="password" placeholder="Password (min 6 characters)" required minLength={6} autoComplete="new-password" />
        <Submit>Register</Submit>
      </ActionForm>
      <Link className="link" href="/login">Already have an account? Log in</Link>
    </AuthShell>
  );
}
