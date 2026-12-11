/**
 * components/SiteHeader/SiteHeader.tsx
 * Sticky top bar: your name (home), navigation and the X-ray switch.
 * Links start with "/" (e.g. "/#work"), so they work from every page, including /lab.
 * next/link switches pages without a full reload.
 * Server Component; only the XrayToggle inside it runs in the browser.
 * Used by: app/layout.tsx.
 */
import Link from 'next/link';
import { site } from '@/content/site';
import { XrayToggle } from '@/xray/XrayToggle';
import styles from './SiteHeader.module.css';

export function SiteHeader() {
  return (
    <header className={styles.header}>
      <div className={`container ${styles.inner}`}>
        <Link className={styles.logo} href="/" data-xray-label="Root layout, Server Component">
          {site.name}
        </Link>
        <nav className={styles.nav} aria-label="Main">
          <Link href="/#guestbook">Notes</Link>
          <Link href="/#work">Work</Link>
          <Link href="/#stack">Stack</Link>
          <Link href="/lab">Lab</Link>
        </nav>
        <XrayToggle />
      </div>
    </header>
  );
}
