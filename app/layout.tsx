import type { Metadata, Viewport } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: { default: 'MiniBank', template: '%s - MiniBank' },
  description: 'MiniBank: a simple banking school project. Demo money only.',
};

export const viewport: Viewport = { themeColor: '#0b1f3a' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
