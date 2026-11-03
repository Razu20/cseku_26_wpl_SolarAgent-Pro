
import { LocaleElement as L } from '../i18n/LocaleProvider';
import { useEffect, useState } from 'react';
import { api } from '../lib/api';

type Lead = { id: string; status: string; name: string };
type Product = { id: string; name: string; status: string };
type Utility = { id: string; name: string; status: string };

export function DashboardPage() {
  const [data, setData] = useState<{ leads: Lead[]; products: Product[]; utilities: Utility[] } | null>(null);
  const [error, setError] = useState('');
  useEffect(() => { Promise.all([api<{ leads: Lead[] }>('/leads'), api<{ products: Product[] }>('/products'), api<{ utilities: Utility[] }>('/utilities')]).then(([leads, products, utilities]) => setData({ leads: leads.leads, products: products.products, utilities: utilities.utilities })).catch((reason: Error) => setError(reason.message)); }, []);
  const leads = data?.leads || [];
  return <L as="main" className="workspace-page"><L as="div" className="page-heading"><L as="div"><L as="span" className="eyebrow">Operations overview</L><L as="h1">Autonomy Center</L><L as="p">A live view of demand, catalog readiness, and the work moving through SolarAgent Pro.</L></L><L as="button" className="secondary-button" onClick={() => window.location.reload()}>Refresh data</L></L>{error && <L as="div" className="notice">{error}. Please retry or check database availability.</L>}<L as="section" className="metric-grid"><Metric label="Customer leads" value={data ? leads.length : '--'} tone="teal" /><Metric label="Qualified" value={data ? leads.filter((lead) => lead.status === 'qualified').length : '--'} tone="amber" /><Metric label="Catalog items" value={data ? data.products.length : '--'} tone="blue" /><Metric label="Utilities" value={data ? data.utilities.length : '--'} tone="green" /></L><L as="section" className="dashboard-grid"><L as="section" className="panel"><L as="div" className="panel-heading"><L as="div"><L as="h2">Recent demand</L><L as="p">Latest records from the customer pipeline.</L></L></L>{leads.length === 0 ? <L as="div" className="empty-state">No live leads available.</L> : <L as="div" className="data-list">{leads.slice(0, 5).map((lead) => <L as="div" className="record-row" key={lead.id}><L as="div"><L as="strong">{lead.name}</L><L as="small">Lead status</L></L><L as="span" className="pill success">{lead.status}</L></L>)}</L>}</L><L as="section" className="panel readiness-panel"><L as="div" className="panel-heading"><L as="div"><L as="h2">System readiness</L><L as="p">Connected operational foundations.</L></L></L><Readiness label="Database connection" value={data ? 'Connected' : 'Waiting'} active={Boolean(data)} /><Readiness label="Admin catalog" value={data ? `${data.products.length} products` : 'Waiting'} active={Boolean(data?.products)} /><Readiness label="Utility registry" value={data ? `${data.utilities.length} utilities` : 'Waiting'} active={Boolean(data?.utilities)} /></L></L></L>;
}
function Metric({ label, value, tone }: { label: string; value: string | number; tone: string }) { return <L as="div" className={`metric-card ${tone}`}><L as="span">{label}</L><L as="strong">{value}</L><L as="small">Live workspace data</L></L>; }
function Readiness({ label, value, active }: { label: string; value: string; active: boolean }) { return <L as="div" className="readiness-row"><L as="span" className={active ? 'readiness-check active' : 'readiness-check'}>{active ? '✓' : '·'}</L><L as="div"><L as="strong">{label}</L><L as="small">{value}</L></L></L>; }
