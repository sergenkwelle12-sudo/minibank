import Link from 'next/link';
import { logout } from '@/app/actions/auth';
import type { User } from '@/lib/auth';
import { Logo } from './Logo';

export function Nav({ user }: { user: User }) {
  const admin = user.role === 'admin';
  return (
    <div className="topbar">
      <Link href={admin ? '/admin' : '/dashboard'} className="brand"><Logo />MiniBank</Link>
      <div className="nav">
        {admin ? (
          <>
            <Link href="/admin">Dashboard</Link>
            <Link href="/admin/loans">Loans</Link>
          </>
        ) : (
          <>
            <Link href="/dashboard">Home</Link>
            <Link href="/loans">Loans</Link>
          </>
        )}
        <form action={logout}><button className="nav-btn">Log out</button></form>
      </div>
    </div>
  );
}
