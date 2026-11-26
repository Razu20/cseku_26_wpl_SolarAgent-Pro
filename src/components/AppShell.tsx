'use client';
/* global HTMLButtonElement, KeyboardEvent */
import { LocaleElement as L, useLocale } from '../i18n/LocaleProvider';


import { useEffect, useRef, useState, type ReactNode } from 'react';
import { LocaleLink as Link } from '../i18n/LocaleProvider';
import { LanguageSwitcher } from '../i18n/LocaleProvider';
import { FiSearch, FiMenu, FiX, FiSun, FiGrid, FiUsers, FiClipboard, FiTool, FiTruck, FiAward, FiCreditCard, FiZap, FiBox, FiBriefcase, FiLayers, FiPackage, FiSettings, FiExternalLink, FiLogOut, FiActivity, FiPlus, FiInbox, FiCheckSquare, FiUser, FiHelpCircle, FiStar, FiMonitor } from 'react-icons/fi';
import { dashboardPath, canOpenWorkspace } from '../lib/workspace';
import { api } from '../lib/api';
import { usePathname, useRouter } from 'next/navigation';

const adminLinks = [
  { label: 'Overview', path: '/admin/dashboard', Icon: FiGrid, group: 'Workspace' },
  { label: 'Existing works', path: '/admin/works', Icon: FiLayers, group: 'Workspace' },
  { label: 'Enquiries', path: '/admin/enquiries', Icon: FiInbox, group: 'Workspace' },
  { label: 'Supplier approvals', path: '/admin/submissions', Icon: FiCheckSquare, group: 'Workspace' },
  { label: 'Orders', path: '/admin/orders', Icon: FiClipboard, group: 'Workspace' },
  { label: 'Users', path: '/admin/users', Icon: FiUsers, group: 'People & partners' },
  { label: 'Technicians', path: '/admin/technicians', Icon: FiTool, group: 'People & partners' },
  { label: 'Suppliers', path: '/admin/suppliers', Icon: FiTruck, group: 'People & partners' },
  { label: 'Technician types', path: '/admin/technician-types', Icon: FiAward, group: 'People & partners' },
  { label: 'Technician payments', path: '/admin/technician-payments', Icon: FiCreditCard, group: 'People & partners' },
  { label: 'Equipment', path: '/admin/products', Icon: FiBox, group: 'Catalog & pricing' },
  { label: 'Companies & brands', path: '/admin/companies', Icon: FiBriefcase, group: 'Catalog & pricing' },
  { label: 'Categories', path: '/admin/categories', Icon: FiLayers, group: 'Catalog & pricing' },
  { label: 'Solar packages', path: '/admin/packages', Icon: FiPackage, group: 'Catalog & pricing' },
  { label: 'Appliances & loads', path: '/admin/appliances', Icon: FiZap, group: 'Catalog & pricing' },
  { label: 'Settings & pricing', path: '/admin/control', Icon: FiSettings, group: 'Catalog & pricing' },
];

const supplierLinks = [
  { label: 'Dashboard', path: '/supplier', Icon: FiTruck, group: 'Supplier workspace' },
  { label: 'Add equipment', path: '/supplier/add-equipment', Icon: FiPlus, group: 'Supplier workspace' },
  { label: 'Add project', path: '/supplier/add-project', Icon: FiLayers, group: 'Supplier workspace' },
  { label: 'My submissions', path: '/supplier/submissions', Icon: FiClipboard, group: 'Supplier workspace' },
  { label: 'Equipment catalog', path: '/equipments', Icon: FiBox, group: 'Supplier workspace' },
];

const customerLinks = [
  { label: 'Plan', path: '/customer#plan', Icon: FiZap, group: 'Customer workspace' },
  { label: 'Simulation', path: '/simulation', Icon: FiMonitor, group: 'Customer workspace' },
  { label: 'Orders', path: '/customer#orders', Icon: FiPackage, group: 'Customer workspace' },
  { label: 'Packages', path: '/customer#packages', Icon: FiStar, group: 'Customer workspace' },
  { label: 'Support', path: '/customer#support', Icon: FiHelpCircle, group: 'Customer workspace' },
  { label: 'Profile', path: '/customer#profile', Icon: FiUser, group: 'Customer workspace' },
];

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const [navSearch, setNavSearch] = useState('');
  const sidebarRef = useRef<HTMLElement>(null);
  const { t } = useLocale();
  const [role, setRole] = useState<'admin' | 'customer' | 'technician' | 'supplier' | null>(pathname.startsWith('/admin') ? 'admin' : pathname === '/technician' ? 'technician' : pathname.startsWith('/supplier') ? 'supplier' : 'customer');
  const [currentHash, setCurrentHash] = useState('');
  const links = role === 'admin' ? adminLinks : role === 'supplier' ? supplierLinks : role === 'technician' ? [
    { label: 'Dashboard', path: '/technician', Icon: FiTool, group: 'Workspace' },
    { label: 'Equipment catalog', path: '/equipments', Icon: FiBox, group: 'Workspace' },
  ] : customerLinks;
  const isCurrent = (path: string) => path.includes('#') ? pathname === '/customer' && (currentHash || '#plan') === `#${path.split('#')[1]}` : pathname === path;
  const visibleLinks = role === 'admin' ? links.filter(link => `${t(link.label)} ${t(link.group)} ${link.label}`.toLowerCase().includes(navSearch.trim().toLowerCase())) : links;
  const currentPage = links.find(link => isCurrent(link.path))?.label || 'Workspace';
  useEffect(() => {
    const update = () => setCurrentHash(window.location.hash);
    update();
    window.addEventListener('hashchange', update);
    window.addEventListener('popstate', update);
    window.addEventListener('solaragent:customer-tab', update);
    return () => { window.removeEventListener('hashchange', update); window.removeEventListener('popstate', update); window.removeEventListener('solaragent:customer-tab', update); };
  }, []);

  useEffect(() => {
    const stored = localStorage.getItem('solaragent.role');
    setRole(['admin', 'technician', 'supplier'].includes(stored || '') ? stored as 'admin' | 'technician' | 'supplier' : 'customer');
    setMenuOpen(false);
  }, []);

  useEffect(() => {
    setMenuOpen(false);
    if (role && !canOpenWorkspace(role, pathname)) router.replace(dashboardPath(role));
  }, [pathname, router, role]);


  useEffect(() => {
    if (!menuOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const opener = document.activeElement as HTMLElement | null;
    const focusFrame = window.requestAnimationFrame(() => sidebarRef.current?.querySelector<HTMLButtonElement>('.workspace-menu-close')?.focus());
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuOpen(false);
      if (event.key !== 'Tab') return;
      const items = Array.from(sidebarRef.current?.querySelectorAll<HTMLElement>('a[href], button, input') || []).filter(el => el.getClientRects().length > 0);
      const first = items[0], last = items[items.length - 1];
      if (event.shiftKey && (document.activeElement === first || !sidebarRef.current?.contains(document.activeElement))) { event.preventDefault(); last?.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
    };
    document.addEventListener('keydown', closeOnEscape);
    return () => { window.cancelAnimationFrame(focusFrame); document.body.style.overflow = previous; document.removeEventListener('keydown', closeOnEscape); opener?.focus(); };
  }, [menuOpen]);


  function navigateWorkspace(event: { preventDefault: () => void; metaKey: boolean; ctrlKey: boolean; shiftKey: boolean; altKey: boolean }, path: string) {
    setMenuOpen(false);
    if (pathname === '/customer' && path.startsWith('/customer#') && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
      event.preventDefault();
      window.location.hash = path.split('#')[1];
    }
  }

  function signOut() {
    localStorage.removeItem('solaragent.token');
    localStorage.removeItem('solaragent.role');
    localStorage.removeItem('solaragent.user');
    router.replace('/login');
  }

  return (
    <L as="div" className={`app-shell operations-shell${(['/customer', '/technician', '/supplier'].includes(pathname) || pathname.startsWith('/supplier/')) ? ' customer-shell' : ''}${pathname.startsWith('/admin') ? ' admin-shell' : ''}${pathname === '/technician' ? ' technician-shell' : ''}${pathname === '/customer' ? ' customer-portal-shell' : ''}${pathname.startsWith('/supplier') ? ' supplier-shell' : ''}${menuOpen ? ' mobile-menu-open' : ''}`}>
      {menuOpen && <L as="button" className="sidebar-backdrop" aria-label="Close navigation menu" onClick={() => setMenuOpen(false)} />}
      <L as="aside" ref={sidebarRef} className="sidebar" id="workspace-navigation">
        <Link href={role === 'technician' ? '/technician' : role === 'supplier' ? '/supplier' : role === 'customer' ? '/customer#plan' : '/'} className="brand-mark" onClick={event => navigateWorkspace(event, role === 'customer' ? '/customer#plan' : role === 'technician' ? '/technician' : role === 'supplier' ? '/supplier' : '/')}><FiSun aria-hidden="true" /><L as="div"><L as="strong">SolarAgent Pro</L><L as="small">{role === 'technician' ? 'Technician portal' : role === 'supplier' ? 'Supplier portal' : role === 'customer' ? 'Customer portal' : 'Project workspace'}</L></L></Link><L as="button" className="workspace-menu-close" type="button" aria-label="Close navigation" onClick={() => setMenuOpen(false)}><FiX /></L>
        {role === 'admin' && <L as="label" className="workspace-nav-search"><FiSearch aria-hidden="true" /><L as="input" type="search" value={navSearch} onChange={event => setNavSearch(event.target.value)} placeholder="Find a page" aria-label="Find an admin page" /></L>}
        <L as="nav" className="nav-list" aria-label="Primary navigation">
          {[...new Set(visibleLinks.map(link => link.group))].map(group => <L as="div" className="workspace-nav-group" key={group}><L as="span" className="nav-section-label">{group}</L>{visibleLinks.filter(link => link.group === group).map(({ label, path, Icon }) => <Link key={path} href={path} prefetch={false} scroll={false} onClick={event => navigateWorkspace(event, path)} aria-current={isCurrent(path) ? 'page' : undefined} className={isCurrent(path) ? 'nav-link active' : 'nav-link'}><Icon aria-hidden="true" /><L as="span">{label}</L></Link>)}</L>)}
          {visibleLinks.length === 0 && <L as="p" className="workspace-nav-empty" role="status">No matching pages.</L>}
        </L>
        <L as="div" className="sidebar-bottom"><LanguageSwitcher />{role === 'admin' ? <Link href="/" className="nav-link"><FiExternalLink aria-hidden="true" /><L as="span">View website</L></Link> : <L as="button" className={['technician', 'supplier', 'customer'].includes(role || '') ? 'workspace-logout technician-logout' : 'nav-link nav-button'} aria-label="Log out" onClick={signOut}><FiLogOut aria-hidden="true" /><L as="span">{['technician', 'supplier', 'customer'].includes(role || '') ? 'Log out' : 'Sign out'}</L></L>}</L>
      </L>
      <L as="section" className="app-content">
        <L as="header" className="topbar"><L as="button" className="mobile-menu-toggle" type="button" aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"} aria-controls="workspace-navigation" aria-expanded={menuOpen} onClick={() => setMenuOpen((open) => !open)}>{menuOpen ? <FiX /> : <FiMenu />}<L as="span">Menu</L></L><L as="div"><L as="span" className="eyebrow">{role === 'admin' ? 'Administration' : role === 'technician' ? 'Technician portal' : role === 'supplier' ? 'Supplier portal' : 'Customer portal'}</L><L as="strong">{role === 'admin' ? currentPage : role === 'technician' ? 'Fieldwork & installation' : currentPage}</L></L><L as="div" className="topbar-actions"><LanguageSwitcher /><L as="span" className="status-dot">Workspace</L><L as="span" className="avatar">{role === 'admin' ? 'AD' : role === 'technician' ? 'TE' : role === 'supplier' ? 'SU' : 'CU'}</L>{role === 'admin' && <L as="button" type="button" className="workspace-logout" aria-label="Log out" onClick={signOut}><FiLogOut aria-hidden="true" /><L as="span">Log out</L></L>}</L></L>
        <L as="div" className="page-frame">{children}</L>
      </L>
    </L>
  );
}

export function ProtectedRoute({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [role, setRole] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    setError('');
    if (!localStorage.getItem('solaragent.token')) { router.replace('/login'); return; }
    api<{ user: { role: string } }>('/auth/me').then(({ user }) => {
      if (!active) return;
      localStorage.setItem('solaragent.role', user.role);
      let previous = {};
      try { previous = JSON.parse(localStorage.getItem('solaragent.user') || '{}'); } catch { /* Refresh invalid cached account details. */ }
      localStorage.setItem('solaragent.user', JSON.stringify({ ...previous, ...user }));
      if (!canOpenWorkspace(user.role, pathname)) router.replace(dashboardPath(user.role));
      setRole(user.role);
    }).catch(() => {
      if (!active) return;
      if (!localStorage.getItem('solaragent.token')) router.replace('/login');
      else setError('Unable to verify your account. Please try again.');
    });
    return () => { active = false; };
  }, [router, pathname, attempt]);

  if (error) return <L as="main" className="workspace-access-state"><L as="p" role="alert">{error}</L><L as="button" className="primary-button" onClick={() => setAttempt(attempt + 1)}>Try again</L></L>;
  return role && canOpenWorkspace(role, pathname) ? <>{children}</> : <L as="p" className="workspace-access-state" role="status">Opening your workspace…</L>;
}

/** Keep admin and supplier navigation mounted while route content changes. */
export function AdminWorkspaceLayout({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  return (pathname.startsWith('/admin') || pathname === '/supplier' || pathname.startsWith('/supplier/')) ? <ProtectedRoute><AppShell>{children}</AppShell></ProtectedRoute> : <>{children}</>;
}
