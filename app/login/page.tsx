import Link from 'next/link';
import { redirect } from 'next/navigation';
import { currentUser } from '@/lib/auth';
import { login } from '@/app/actions/auth';
import { ActionForm, Submit } from '@/components/ActionForm';
import { AuthShell } from '@/components/AuthShell';

export const metadata = { title: 'Login' };

export default async function Login({ searchParams }: { searchParams: Promise<{ registered?: string }> }) {
  if (await currentUser()) redirect('/');
  const { registered } = await searchParams;
  return (
    <AuthShell>
      <h2>Welcome back</h2>
      <p className="sub">Log in to your account</p>
      {registered && <p className="msg ok">Account created. You can log in now.</p>}
      <ActionForm action={login} resetOnSuccess={false}>
        <input type="email" name="email" placeholder="Email" required autoComplete="email" />
        <input type="password" name="password" placeholder="Password" required autoComplete="current-password" />
        <Submit>Log in</Submit>
      </ActionForm>
      <Link className="link" href="/register">Create an account</Link>
      <div className="demo">
        <strong>Demo accounts</strong> (password: <code>password</code>)<br />
        admin@minibank.test · alice@minibank.test · bob@minibank.test
      </div>
    </AuthShell>
  );
}
