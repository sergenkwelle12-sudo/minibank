import { Logo } from './Logo';

/** The two-column layout of the login and register pages. */
export function AuthShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="auth">
      <div className="auth-side">
        <Logo size={90} />
        <h1>Mini<span>Bank</span></h1>
        <p>Simple, secure and trusted banking. Manage your account anytime.</p>
        <p className="demo-note">School project · demo money only</p>
      </div>
      <div className="auth-main">
        <div className="card">{children}</div>
      </div>
    </div>
  );
}
