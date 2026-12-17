import type { ReactNode } from 'react';
import Link from 'next/link';
import { Compass, MapPin, Sparkles } from 'lucide-react';
import '@/features/auth/components/Auth.css';

export default function AuthLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <main className="auth-page">
      <Link className="auth-home-link" href="/" aria-label="Where To First home"><Compass aria-hidden="true" size={20} /> Where To First<span>.</span></Link>
      <div className="auth-panel">
        <section className="auth-brand" aria-label="Where To First">
          <div className="auth-brand-top"><span className="auth-brand-kicker"><Sparkles aria-hidden="true" size={14} /> A calmer way to travel</span></div>
          <div className="auth-brand-copy">
            <p className="auth-brand-eyebrow">Make room for wonder</p>
            <h2>Start with a place. Find your way from there.</h2>
            <p>Keep the details in hand, so you can be present for the journey.</p>
          </div>
          <div className="auth-brand-location"><MapPin aria-hidden="true" size={16} /><span>Vrindavan, Uttar Pradesh</span></div>
        </section>
        <section className="auth-card">{children}</section>
      </div>
      <p className="auth-footnote">A little less logistics. A little more looking around.</p>
    </main>
  );
}
