import type { ReactNode } from 'react';
import Link from 'next/link';
import '@/features/auth/components/Auth.css';

export default function AuthLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <main className="auth-page">
      <div className="auth-panel">
        <section className="auth-brand" aria-label="Where To First">
          <Link className="auth-brand-mark" href="/">
            Where To First
          </Link>
          <div>
            <p className="auth-brand-eyebrow">Explore with confidence</p>
            <h2>Plan the trip, then save every place worth visiting.</h2>
            <p>
              Sign in to organize your trips, keep tourist locations in one
              place, and pick up where you left off.
            </p>
          </div>
          <ul className="auth-brand-points">
            <li>Trips with dates and status</li>
            <li>Saved locations with coordinates and categories</li>
            <li>Weekly opening hours and destination timezones</li>
          </ul>
        </section>
        <section className="auth-card">{children}</section>
      </div>
    </main>
  );
}
