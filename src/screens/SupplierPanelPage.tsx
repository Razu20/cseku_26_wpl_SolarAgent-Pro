
import { LocaleElement as L } from '../i18n/LocaleProvider';
import { LocaleLink as Link } from '../i18n/LocaleProvider';
import { useEffect, useState } from 'react';
import { FiTruck, FiSearch, FiPlus, FiLayers, FiClipboard } from 'react-icons/fi';
import { api } from '../lib/api';
import { SiteImage } from '../components/SiteImage';
import { WorkspaceHeading, WorkspaceMetrics, WorkspaceNotice, WorkspaceTabs, humanize, money } from '../components/WorkspaceUI';

type Tab = 'orders' | 'products' | 'company';
interface SupplierData { company: any; stats: any; purchaseOrders: any[]; products: any[] }
export function SupplierPanelPage() {
  const [data, setData] = useState<SupplierData | null>(null);
  const [tab, setTab] = useState<Tab>('orders');
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(true);
  const [shipping, setShipping] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  async function load() {
    setLoading(true); setError('');
    try { setData(await api<SupplierData>('/supplier/dashboard')); }
    catch (reason) { setError(reason instanceof Error ? reason.message : 'Unable to load your supplier workspace.'); }
    finally { setLoading(false); }
  }
  useEffect(() => { void load(); }, []);
  async function ship(id: string) {
    setShipping(id); setError(''); setNotice('');
    try { await api(`/supplier/purchase-orders/${id}/ship`, { method: 'PATCH', body: '{}' }); setNotice('Shipment marked as dispatched.'); await load(); }
    catch (reason) { setError(reason instanceof Error ? reason.message : 'Unable to update this shipment.'); }
    finally { setShipping(''); }
  }
  const value = (key: string) => data?.stats?.[key] ?? (loading ? '…' : '—');
  const orders = (data?.purchaseOrders || []).filter(order => (!status || order.status === status) && `${order.poNumber} ${order.notes || ''}`.toLowerCase().includes(query.toLowerCase().trim()));
  return <L as="main" className="workspace-dashboard supplier-overview">
    <WorkspaceHeading label="Supplier workspace" title="Your supply operations, connected." onRefresh={() => void load()} busy={loading}>Follow purchase orders, prepare shipments, and review your equipment catalog.</WorkspaceHeading>
    <WorkspaceNotice error={error} notice={notice} /><L as="div" className="supplier-publish-actions"><Link href="/supplier/add-equipment" className="primary-button"><FiPlus aria-hidden="true" />Add equipment</Link><Link href="/supplier/add-project" className="secondary-button"><FiLayers aria-hidden="true" />Add project</Link><Link href="/supplier/submissions" className="workspace-inline-link"><FiClipboard aria-hidden="true" />My submissions</Link></L>
    <WorkspaceMetrics metrics={[{ label: 'Purchase orders', value: value('totalOrders') }, { label: 'Awaiting fulfillment', value: value('pendingOrders') }, { label: 'Delivered', value: value('deliveredOrders') }, { label: 'Catalog products', value: value('catalogProductsCount') }]} />
    <WorkspaceTabs<Tab> selected={tab} onSelect={id => { setTab(id); setQuery(''); }} tabs={[{ id: 'orders', label: 'Purchase orders' }, { id: 'products', label: 'Equipment catalog' }, { id: 'company', label: 'Company profile' }]} />
    {loading && !data && <L as="p" role="status">Loading your supplier workspace…</L>}
    {tab === 'orders' && data && <L as="section" className="workspace-section"><L as="div" className="workspace-section-heading"><L as="h2">Orders to your company</L><L as="span">Total order value: {money(data.stats.totalOrderValue)}</L></L><L as="div" className="workspace-filters"><L as="label" className="workspace-search"><FiSearch aria-hidden="true" /><L as="input" aria-label="Search purchase orders" placeholder="Search purchase orders" value={query} onChange={event => setQuery(event.target.value)} /></L><L as="label">Status<L as="select" value={status} onChange={event => setStatus(event.target.value)}><L as="option" value="">All statuses</L>{['pending', 'approved', 'shipped', 'delivered', 'cancelled'].map(item => <L as="option" key={item} value={item}>{humanize(item)}</L>)}</L></L></L>{orders.length === 0 ? <L as="div" className="workspace-empty"><FiTruck aria-hidden="true" /><L as="h3">No matching purchase orders.</L><L as="p">Orders placed with your company will appear here.</L></L> : <L as="div" className="workspace-records">{orders.map(order => <L as="article" key={order.id}><L as="div"><L as="span" className="eyebrow">Purchase order</L><L as="h3">{order.poNumber}</L><L as="p">Expected delivery: {order.expectedDeliveryDate ? new Date(order.expectedDeliveryDate).toLocaleDateString('en-GB', { timeZone: 'Asia/Dhaka' }) : 'Not scheduled'}</L><L as="details"><L as="summary">View order items</L><L as="ul">{(Array.isArray(order.items) ? order.items : []).map((item: any, i: number) => <L as="li" key={`${item.productId}-${i}`}>{item.productName} · {item.quantity} × {money(item.unitPrice)}</L>)}</L>{order.notes && <L as="p">{order.notes}</L>}</L></L><L as="div"><L as="span" className="workspace-status">{humanize(order.status)}</L><L as="p">{money(order.totalAmount)}</L></L>{order.status === 'approved' && <L as="button" className="primary-button" disabled={Boolean(shipping)} onClick={() => void ship(order.id)}>{shipping === order.id ? 'Updating…' : 'Mark as shipped'}</L>}</L>)}</L>}</L>}
    {tab === 'products' && data && <L as="section" className="workspace-section"><L as="h2">Your company’s equipment</L><L as="label" className="workspace-search"><FiSearch aria-hidden="true" /><L as="input" aria-label="Search supplied equipment" placeholder="Search equipment" value={query} onChange={event => setQuery(event.target.value)} /></L>{data.products.length === 0 && <L as="p">No equipment is linked to your company yet.</L>}<L as="div" className="supplier-equipment-list">{data.products.filter(product => `${product.name} ${product.model || ''}`.toLowerCase().includes(query.toLowerCase())).map(product => <L as="article" key={product.id}><SiteImage src={product.image} alt={product.name} loading="lazy" /><L as="div"><L as="span" className="eyebrow">{product.category}</L><L as="h3">{product.name}</L><L as="p">{product.model || 'Model not provided'} · {product.stock ?? 0} in stock</L></L><L as="strong">{money(product.price)}</L></L>)}</L></L>}
    {tab === 'company' && data && <L as="section" className="workspace-section"><L as="h2">{data.company.name}</L><L as="p">{data.company.description}</L><L as="dl" className="workspace-profile">{[['Contact', data.company.contactInformation], ['Country', data.company.country], ['Website', data.company.website], ['Status', humanize(data.company.status)], ['Verification', data.company.verified ? 'Verified' : 'Pending verification'], ['Lead time', data.company.leadTimeDays == null ? null : `${data.company.leadTimeDays} days`]].map(([label, value]) => <L as="div" key={label}><L as="dt">{label}</L><L as="dd">{value || 'Not provided'}</L></L>)}</L><L as="p">Contact the operations team to update your company details. Submit new equipment and project packages from the navigation above.</L></L>}
  </L>;
}
