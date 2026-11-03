
import { LocaleElement as L } from '../i18n/LocaleProvider';
import { useEffect, useState } from 'react';
import { FiSearch, FiMail, FiPhone, FiMapPin } from 'react-icons/fi';
import { api } from '../lib/api';
import { WorkspaceHeading, WorkspaceNotice, humanize } from '../components/WorkspaceUI';
export function AdminEnquiriesPage() {
  const [items, setItems] = useState<any[]>([]), [query, setQuery] = useState(''), [filter, setFilter] = useState('');
  const [loading, setLoading] = useState(true), [saving, setSaving] = useState(''), [error, setError] = useState(''), [notice, setNotice] = useState('');
  async function load() { setLoading(true); setError(''); try { setItems((await api<{ enquiries: any[] }>('/admin/enquiries')).enquiries); } catch (reason) { setError(reason instanceof Error ? reason.message : 'Unable to load enquiries.'); } finally { setLoading(false); } }
  useEffect(() => { void load(); }, []);
  async function update(id: string, status: string) {
    setSaving(id); setError(''); setNotice('');
    try { await api(`/admin/enquiries/${id}`, { method: 'PATCH', body: JSON.stringify({ status }) }); setItems(current => current.map(item => item.id === id ? { ...item, status } : item)); setNotice(`Enquiry marked ${humanize(status)}.`); }
    catch (reason) { setError(reason instanceof Error ? reason.message : 'Unable to update enquiry.'); }
    finally { setSaving(''); }
  }
  const matches = items.filter(item => (!filter || item.status === filter) && `${item.name} ${item.email} ${item.phone} ${item.enquiry?.message || ''} ${item.enquiry?.location || ''}`.toLowerCase().includes(query.toLowerCase().trim()));
  return <L as="main" className="workspace-dashboard"><WorkspaceHeading label="Contact inbox" title="Website enquiries" onRefresh={() => void load()} busy={loading}>Read messages submitted through Contact us and track follow-up progress.</WorkspaceHeading><WorkspaceNotice error={error} notice={notice} /><L as="div" className="workspace-filters"><L as="label" className="workspace-search"><FiSearch aria-hidden="true" /><L as="input" aria-label="Search enquiries" placeholder="Search name, email, location or message" value={query} onChange={event => setQuery(event.target.value)} /></L><L as="label">Enquiry status<L as="select" value={filter} onChange={event => setFilter(event.target.value)}><L as="option" value="">All statuses</L>{['new','in_progress','resolved'].map(status => <L as="option" key={status} value={status}>{humanize(status)}</L>)}</L></L></L>{loading ? <L as="p" role="status">Loading enquiries…</L> : matches.length === 0 ? <L as="div" className="workspace-empty"><FiMail aria-hidden="true" /><L as="h2">No matching enquiries.</L><L as="p">Messages from the Contact us form will appear here.</L></L> : <L as="div" className="enquiry-records">{matches.map(item => <L as="article" key={item.id}><L as="div" className="enquiry-heading"><L as="div"><L as="span" className="eyebrow">{new Date(item.createdAt).toLocaleDateString('en-GB', { timeZone: 'Asia/Dhaka' })}</L><L as="h2">{item.name}</L></L><L as="label">Status for {item.name}<L as="select" aria-label={`Status for ${item.name}`} value={item.status} disabled={Boolean(saving)} onChange={event => void update(item.id, event.target.value)}>{['new','in_progress','resolved'].map(status => <L as="option" key={status} value={status}>{humanize(status)}</L>)}</L></L></L><L as="div" className="enquiry-contact"><L as="a" href={`mailto:${item.email}`}><FiMail aria-hidden="true" />{item.email}</L><L as="a" href={`tel:${item.phone}`}><FiPhone aria-hidden="true" />{item.phone}</L><L as="span"><FiMapPin aria-hidden="true" />{item.enquiry?.location}</L></L><L as="p" className="enquiry-message">{item.enquiry?.message || 'Message unavailable.'}</L></L>)}</L>}</L>;
}
