
import { LocaleElement as L } from '../i18n/LocaleProvider';
import { useEffect, useState, type FormEvent } from 'react';
import { LocaleLink as Link } from '../i18n/LocaleProvider';
import { FiPlus, FiX, FiSearch } from 'react-icons/fi';
import { api } from '../lib/api';
import { PasswordInput } from '../components/PasswordInput';
import { WorkspaceHeading, WorkspaceNotice } from '../components/WorkspaceUI';

const emptyForm = { fullName: '', email: '', password: '', contactNumber: '', companyId: '', companyName: '', country: 'Bangladesh', website: '' };
export function AdminSuppliersPage() {
  const [suppliers, setSuppliers] = useState<any[]>([]);
  const [companies, setCompanies] = useState<any[]>([]);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState('');
  const [formError, setFormError] = useState('');
  const [notice, setNotice] = useState('');
  async function load() {
    setLoading(true); setError('');
    try { const [accounts, directory] = await Promise.all([api<{ suppliers: any[] }>('/admin/suppliers'), api<{ companies: any[] }>('/admin/companies')]); setSuppliers(accounts.suppliers || []); setCompanies(directory.companies || []); }
    catch (reason) { setError(reason instanceof Error ? reason.message : 'Unable to load suppliers.'); }
    finally { setLoading(false); }
  }
  useEffect(() => { void load(); }, []);
  function close() { if (!saving) { setShowForm(false); setForm(emptyForm); setFormError(''); } }
  async function create(event: FormEvent) {
    event.preventDefault(); if (saving) return;
    setSaving(true); setFormError('');
    try {
      await api('/admin/suppliers', { method: 'POST', body: JSON.stringify(form) });
      setNotice(`Supplier account created for ${form.email}. They can sign in with their email and the password you set.`);
      setShowForm(false); setForm(emptyForm); await load();
    } catch (reason) { setFormError(reason instanceof Error ? reason.message : 'Unable to create the supplier account.'); }
    finally { setSaving(false); }
  }
  const linkedIds = new Set(suppliers.map(supplier => supplier.company?.id).filter(Boolean));
  const matches = suppliers.filter(supplier => `${supplier.fullName || ''} ${supplier.email} ${supplier.company?.name || ''}`.toLowerCase().includes(query.toLowerCase().trim()));
  return <L as="main" className="workspace-dashboard admin-suppliers-page"><WorkspaceHeading label="Supplier management" title="Supplier accounts & companies" onRefresh={() => void load()} busy={loading}>Create a supplier login and connect it to a new or existing company.</WorkspaceHeading><WorkspaceNotice error={error} notice={notice} />
    <L as="div" className="workspace-filters"><L as="label" className="workspace-search"><FiSearch aria-hidden="true" /><L as="input" aria-label="Search suppliers" placeholder="Search company, contact or email" value={query} onChange={event => setQuery(event.target.value)} /></L><L as="button" type="button" className="primary-button" onClick={() => { setForm(emptyForm); setFormError(''); setShowForm(true); }}><FiPlus aria-hidden="true" />Add supplier</L></L>
    {loading ? <L as="p" role="status">Loading supplier accounts…</L> : matches.length === 0 ? <L as="div" className="workspace-empty"><L as="h2">No supplier accounts found.</L><L as="p">Add a supplier to give them access to purchase orders and their company’s equipment.</L></L> : <L as="div" className="workspace-table-scroll"><L as="table" className="workspace-table"><L as="thead"><L as="tr"><L as="th">Company</L><L as="th">Contact person</L><L as="th">Login email</L><L as="th">Phone</L><L as="th">Account</L></L></L><L as="tbody">{matches.map(supplier => <L as="tr" key={supplier.id}><L as="td">{supplier.company?.name || 'No company linked'}</L><L as="td">{supplier.fullName || 'Not provided'}</L><L as="td">{supplier.email}</L><L as="td">{supplier.contactNumber || 'Not provided'}</L><L as="td">{supplier.isActive ? 'Active' : 'Suspended'}</L></L>)}</L></L></L>}
    <L as="p" className="professional-account-note">Company details are managed under <Link href="/admin/companies">Companies & brands</Link>. Account access is managed under <Link href="/admin/users">User management</Link>.</L>
    {showForm && <L as="div" className="workspace-dialog-backdrop"><L as="section" className="workspace-dialog supplier-account-dialog" role="dialog" aria-modal="true" aria-labelledby="supplier-account-title"><L as="div" className="workspace-section-heading"><L as="div"><L as="span" className="eyebrow">Company & login</L><L as="h2" id="supplier-account-title">Add supplier account</L></L><L as="button" type="button" className="workspace-icon-button" aria-label="Close supplier form" onClick={close} disabled={saving}><FiX /></L></L><L as="form" onSubmit={create}><L as="div" className="professional-account-form"><L as="label" htmlFor="supplier-company">Company<L as="select" id="supplier-company" value={form.companyId} onChange={event => setForm({ ...form, companyId: event.target.value })}><L as="option" value="">Create a new company</L>{companies.filter(company => !linkedIds.has(company.id)).map(company => <L as="option" key={company.id} value={company.id}>{company.name}</L>)}</L></L>
      {!form.companyId && <><L as="label" htmlFor="supplier-company-name">Company name<L as="input" id="supplier-company-name" value={form.companyName} onChange={event => setForm({ ...form, companyName: event.target.value })} required minLength={2} maxLength={160} /></L><L as="label" htmlFor="supplier-country">Country<L as="input" id="supplier-country" value={form.country} onChange={event => setForm({ ...form, country: event.target.value })} required maxLength={80} /></L><L as="label" htmlFor="supplier-website">Website (optional)<L as="input" id="supplier-website" type="url" placeholder="https://example.com" value={form.website} onChange={event => setForm({ ...form, website: event.target.value })} /></L></>}
      <L as="label" htmlFor="supplier-contact-name">Contact person<L as="input" id="supplier-contact-name" value={form.fullName} onChange={event => setForm({ ...form, fullName: event.target.value })} required minLength={2} maxLength={120} /></L><L as="label" htmlFor="supplier-phone">Phone number<L as="input" id="supplier-phone" type="tel" value={form.contactNumber} onChange={event => setForm({ ...form, contactNumber: event.target.value })} required minLength={7} maxLength={30} /></L><L as="label" htmlFor="supplier-email">Login email<L as="input" id="supplier-email" type="email" autoComplete="off" value={form.email} onChange={event => setForm({ ...form, email: event.target.value })} required maxLength={254} /></L><L as="label" htmlFor="supplier-password">Login password<PasswordInput id="supplier-password" autoComplete="new-password" value={form.password} onChange={event => setForm({ ...form, password: event.target.value })} required minLength={12} maxLength={128} /></L></L><L as="p" className="professional-account-note">Use at least 12 characters. The supplier signs in with this email and password and opens their supplier dashboard automatically.</L><WorkspaceNotice error={formError} /><L as="div" className="workspace-dialog-actions"><L as="button" type="button" className="secondary-button" onClick={close} disabled={saving}>Cancel</L><L as="button" type="submit" className="primary-button" disabled={saving}>{saving ? 'Creating…' : 'Create supplier account'}</L></L></L></L></L>}
  </L>;
}
