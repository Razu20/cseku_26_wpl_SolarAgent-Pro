
import { LocaleElement as L } from '../i18n/LocaleProvider';
import { LocaleLink as Link } from '../i18n/LocaleProvider';
import { useEffect, useState } from 'react';
import { FiArrowRight, FiBox, FiUsers, FiTool, FiSettings, FiTruck, FiLayers } from 'react-icons/fi';
import { api } from '../lib/api';
import { WorkspaceHeading, WorkspaceMetrics, WorkspaceNotice } from '../components/WorkspaceUI';

interface AdminStats {
  totalProducts: number; totalCompanies: number; totalCategories: number; activeProducts: number;
  outOfStockProducts: number; totalUsers: number; totalProjects: number; pendingRequests: number;
}
const operations = [
  { href: '/admin/works', label: 'Existing works', description: 'Manage completed projects shown on About us.', Icon: FiLayers },
  { href: '/admin/submissions', label: 'Supplier approvals', description: 'Review equipment and project packages before publishing.', Icon: FiBox },
  { href: '/admin/enquiries', label: 'Website enquiries', description: 'Read contact messages and track follow-up status.', Icon: FiUsers },
  { href: '/admin/orders', label: 'Orders & installation', description: 'Review requests, payment status, and installation assignments.', Icon: FiTruck },
  { href: '/admin/products', label: 'Equipment & pricing', description: 'Manage specifications, availability, and catalog prices.', Icon: FiBox },
  { href: '/admin/technicians', label: 'Technicians', description: 'Coordinate field teams, service areas, and availability.', Icon: FiTool },
  { href: '/admin/suppliers', label: 'Supplier accounts', description: 'Create supplier logins and connect them to company profiles.', Icon: FiTruck },
  { href: '/admin/companies', label: 'Companies & brands', description: 'Maintain company details and equipment relationships.', Icon: FiLayers },
  { href: '/admin/users', label: 'User accounts', description: 'Manage access for customers and professional accounts.', Icon: FiUsers },
  { href: '/admin/control', label: 'Project settings', description: 'Review installation, delivery, and engineering rates.', Icon: FiSettings },
];
export function AdminDashboardPage() {
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  async function load() {
    setLoading(true); setError('');
    try { setStats(await api<AdminStats>('/admin/stats')); }
    catch (reason) { setError(reason instanceof Error ? reason.message : 'Unable to load the dashboard.'); }
    finally { setLoading(false); }
  }
  useEffect(() => { void load(); }, []);
  const value = (key: keyof AdminStats) => stats?.[key] ?? (loading ? '…' : '—');
  return <L as="main" className="workspace-dashboard admin-overview">
    <WorkspaceHeading label="Administration" title="Your operations overview" onRefresh={() => void load()} busy={loading}>Manage equipment, people, and the next steps in every project.</WorkspaceHeading>
    <WorkspaceNotice error={error} />
    <WorkspaceMetrics metrics={[
      { label: 'Project requests', value: value('totalProjects'), href: '/admin/orders' },
      { label: 'Awaiting review', value: value('pendingRequests'), href: '/admin/orders' },
      { label: 'Registered users', value: value('totalUsers'), href: '/admin/users' },
      { label: 'Out of stock', value: value('outOfStockProducts'), href: '/admin/products' },
    ]} />
    <L as="section" className="workspace-section"><L as="div" className="workspace-section-heading"><L as="div"><L as="span" className="eyebrow">Manage the workspace</L><L as="h2">Keep projects moving.</L></L><Link href="/equipments" className="workspace-inline-link">View equipment <FiArrowRight /></Link></L><L as="div" className="workspace-operation-list">{operations.map(({ href, label, description, Icon }) => <Link key={href} href={href}><Icon aria-hidden="true" /><L as="div"><L as="h3">{label}</L><L as="p">{description}</L></L><FiArrowRight aria-hidden="true" /></Link>)}</L></L>
    <L as="section" className="workspace-section"><L as="div" className="workspace-section-heading"><L as="div"><L as="span" className="eyebrow">Catalog overview</L><L as="h2">Your equipment network.</L></L></L><WorkspaceMetrics metrics={[
      { label: 'Equipment items', value: value('totalProducts'), href: '/admin/products' },
      { label: 'Active items', value: value('activeProducts'), href: '/admin/products' },
      { label: 'Companies', value: value('totalCompanies'), href: '/admin/companies' },
      { label: 'Categories', value: value('totalCategories'), href: '/admin/categories' },
    ]} /></L>
  </L>;
}
