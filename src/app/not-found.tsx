import Link from 'next/link';
import AppShell from '@/components/layout/AppShell';

export default function NotFound() {
  return (
    <AppShell>
      <div className="app-header">
        <h1 className="app-title">Page Not Found</h1>
        <p style={{ marginBottom: '16px' }}>
          The page you are looking for does not exist.
        </p>
        <Link className="nav-tab active" href="/">
          Back to home
        </Link>
      </div>
    </AppShell>
  );
}
