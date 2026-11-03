
import { LocaleElement as L } from '../i18n/LocaleProvider';
import { useEffect, useState, type FormEvent } from 'react';
import { api } from '../lib/api';

type Lead = { id: string; name: string; phone: string; email?: string; source: string; status: string; location?: string };

export function LeadsPage() {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [form, setForm] = useState({ name: '', phone: '', email: '', source: 'web', location: '' });
  const load = () => { setLoading(true); api<{ leads: Lead[] }>('/leads').then((data) => setLeads(data.leads)).catch((reason: Error) => setError(reason.message)).finally(() => setLoading(false)); };
  useEffect(load, []);
  async function createLead(event: FormEvent) { event.preventDefault(); await api('/leads', { method: 'POST', body: JSON.stringify(form) }); setForm({ name: '', phone: '', email: '', source: 'web', location: '' }); load(); }
  async function removeLead(id: string) { await api(`/leads/${id}`, { method: 'DELETE' }); setLeads((current) => current.filter((lead) => lead.id !== id)); }

  return <L as="main" className="workspace-page"><L as="div" className="page-heading"><L as="div"><L as="span" className="eyebrow">CRM pipeline</L><L as="h1">Leads</L><L as="p">Every conversation, source, and next action in one working queue.</L></L><L as="span" className="role-badge">{leads.length} records</L></L><L as="section" className="panel create-panel"><L as="div" className="panel-heading"><L as="div"><L as="h2">Add a lead</L><L as="p">New customer requests are saved directly to PostgreSQL.</L></L></L><L as="form" className="lead-form" onSubmit={createLead}><L as="input" placeholder="Full name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /><L as="input" placeholder="Phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} required /><L as="input" placeholder="Email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /><L as="input" placeholder="Location" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} /><L as="button" className="primary-button" type="submit">Create lead</L></L></L>{error && <L as="div" className="notice">{error}</L>}<L as="section" className="panel"><L as="div" className="panel-heading"><L as="h2">Active pipeline</L><L as="button" className="text-button" onClick={load}>Refresh</L></L>{loading ? <L as="div" className="loading-state">Loading live leads...</L> : leads.length === 0 ? <L as="div" className="empty-state">No leads yet. Create the first customer request above.</L> : <L as="div" className="data-list">{leads.map((lead) => <L as="div" className="lead-row" key={lead.id}><L as="div" className="lead-initial">{lead.name.slice(0, 1).toUpperCase()}</L><L as="div" className="lead-info"><L as="strong">{lead.name}</L><L as="span">{lead.phone}{lead.location ? ` · ${lead.location}` : ''}</L></L><L as="span" className="pill success">{lead.status}</L><L as="span" className="source-label">{lead.source}</L><L as="button" className="icon-button" onClick={() => removeLead(lead.id)} aria-label={`Delete ${lead.name}`}>×</L></L>)}</L>}</L></L>;
}
