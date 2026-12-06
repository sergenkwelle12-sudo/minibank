import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="container" style={{ textAlign: 'center', paddingTop: 80 }}>
      <h2 className="welcome">Page not found</h2>
      <Link href="/">Back to MiniBank</Link>
    </div>
  );
}
