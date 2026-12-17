'use client';

import Link from 'next/link';
import {
  Compass,
  Home,
  LogOut,
  Map,
  Plus,
  Settings2,
  UserRound,
} from 'lucide-react';
import { logoutAction } from '@/features/auth/actions';

type HomeSidebarProps = {
  userName: string;
  userEmail: string;
  isOpen: boolean;
  onClose: () => void;
  onCreateTrip: () => void;
};

export default function HomeSidebar({
  userName,
  userEmail,
  isOpen,
  onClose,
  onCreateTrip,
}: HomeSidebarProps) {
  const firstName = userName.split(' ')[0] || userEmail;

  return (
    <aside id="home-sidebar" className={`home-sidebar${isOpen ? ' home-sidebar-open' : ''}`} aria-label="Dashboard sidebar">
      <Link className="home-sidebar-brand" href="/" onClick={onClose} aria-label="Where To First overview">
        <span className="home-brand-mark"><Compass aria-hidden="true" size={20} /></span>
        <span>Where To First<span className="home-brand-period">.</span></span>
      </Link>

      <p className="home-sidebar-label">Workspace</p>
      <nav className="home-sidebar-nav" aria-label="Dashboard navigation">
        <Link className="home-sidebar-link home-sidebar-link-active" href="/" aria-current="page" onClick={onClose}>
          <Home aria-hidden="true" size={18} />
          <span>Overview</span>
        </Link>
        <Link className="home-sidebar-link" href="/trips" onClick={onClose}>
          <Map aria-hidden="true" size={18} />
          <span>My Trips</span>
        </Link>
        <button className="home-sidebar-link home-sidebar-create" type="button" onClick={() => { onCreateTrip(); onClose(); }}>
          <Plus aria-hidden="true" size={18} />
          <span>Create Trip</span>
        </button>
        <span className="home-sidebar-link home-sidebar-disabled" aria-disabled="true" title="Profile settings are not available yet">
          <UserRound aria-hidden="true" size={18} />
          <span>Profile</span>
          <span className="home-sidebar-soon">Soon</span>
        </span>
        <span className="home-sidebar-link home-sidebar-disabled" aria-disabled="true" title="Settings are not available yet">
          <Settings2 aria-hidden="true" size={18} />
          <span>Settings</span>
          <span className="home-sidebar-soon">Soon</span>
        </span>
      </nav>

      <div className="home-sidebar-bottom">
        <div className="home-sidebar-user">
          <span className="home-user-avatar" aria-hidden="true">{firstName.slice(0, 1).toUpperCase()}</span>
          <span className="home-user-copy">
            <span className="home-user-name">{userName || userEmail}</span>
            <span className="home-user-email">{userEmail}</span>
          </span>
        </div>
        <form action={logoutAction}>
          <button className="home-sidebar-link home-sidebar-logout" type="submit">
            <LogOut aria-hidden="true" size={18} />
            <span>Logout</span>
          </button>
        </form>
      </div>
    </aside>
  );
}
