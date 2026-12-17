'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ArrowUpRight, Compass, LogOut } from 'lucide-react';
import { logoutAction } from '@/features/auth/actions';
import type { SessionUser } from '@/types/auth';

type SiteHeaderProps = { user?: SessionUser | null };

export default function SiteHeader({ user }: SiteHeaderProps) {
  const pathname = usePathname();
  const homeActive = pathname === '/';
  const tripsActive = pathname === '/trips' || pathname.startsWith('/trips/');

  return (
    <header className="app-header">
      <Link className="app-brand" href="/" aria-label="Where To First home">
        <span className="app-brand-mark"><Compass aria-hidden="true" size={21} /></span>
        <span className="app-brand-name">Where To First<span className="app-brand-dot">.</span></span>
      </Link>
      <nav className="nav-tabs" aria-label="Main navigation">
        <Link className={`nav-tab ${homeActive ? 'active' : ''}`} href="/" aria-current={homeActive ? 'page' : undefined}>Overview</Link>
        <Link className={`nav-tab ${tripsActive ? 'active' : ''}`} href="/trips" aria-current={tripsActive ? 'page' : undefined}>My trips</Link>
      </nav>
      {user ? (
        <div className="user-menu">
          <div className="user-avatar" aria-hidden="true">{(user.name || user.email).slice(0, 1).toUpperCase()}</div>
          <div className="user-details"><span className="user-name">{user.name || user.email}</span><span className="user-email">{user.email}</span></div>
          <form action={logoutAction}>
            <button className="logout-button" type="submit" aria-label="Sign out"><LogOut aria-hidden="true" size={17} /><span>Sign out</span><ArrowUpRight className="logout-arrow" aria-hidden="true" size={14} /></button>
          </form>
        </div>
      ) : null}
    </header>
  );
}
