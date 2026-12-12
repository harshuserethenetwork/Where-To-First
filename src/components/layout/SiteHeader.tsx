'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LogOut } from 'lucide-react';
import { logoutAction } from '@/features/auth/actions';
import type { SessionUser } from '@/types/auth';

type SiteHeaderProps = {
  user?: SessionUser | null;
};

function SiteHeader({ user }: SiteHeaderProps) {
  const pathname = usePathname();
  const isHome = pathname === '/';
  const isTrips = pathname.startsWith('/trips');

  return (
    <div className="app-header">
      <div className="app-header-top">
        <h1 className="app-title">Where To First</h1>
        {user ? (
          <div className="user-menu">
            <div className="user-details">
              <span className="user-name">{user.name || user.email}</span>
              <span className="user-email">{user.email}</span>
            </div>
            <form action={logoutAction}>
              <button className="logout-button" type="submit">
                <LogOut aria-hidden="true" size={16} />
                Sign out
              </button>
            </form>
          </div>
        ) : null}
      </div>
      <div className="nav-tabs">
        <Link className={`nav-tab ${isHome ? 'active' : ''}`} href="/">
          Home
        </Link>
        <Link className={`nav-tab ${isTrips ? 'active' : ''}`} href="/trips">
          Trips
        </Link>
      </div>
    </div>
  );
}

export default SiteHeader;
