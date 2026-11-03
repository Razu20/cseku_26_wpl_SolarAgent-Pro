
import { LocaleElement as L } from '../i18n/LocaleProvider';
import { useEffect, useState, type FormEvent } from 'react';
import { LocaleLink as Link } from '../i18n/LocaleProvider';
import { FiArrowRight, FiPlus, FiClock, FiCheckCircle } from 'react-icons/fi';
import { api } from '../lib/api';
import { WorkspaceHeading, WorkspaceNotice, money, humanize } from '../components/WorkspaceUI';

const initial = { name: '', category: '', description: '', price: '', stock: '1', image: '', model: '', capacity: '', capacityUnit: 'W', projectType: 'solar', warranty: '' };
export function SupplierSubmissionPage({ kind }: { kind?: 'equipment' | 'project' }) {
  const [form, setForm] = useState(initial);
  const [submissions, setSubmissions] = useState<any[]>([]);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  async function load() {
    setLoading(true); setError('');
    try { setSubmissions((await api<{ submissions: any[] }>('/supplier/submissions')).submissions); }
    catch (reason) { setError(reason instanceof Error ? reason.message : 'Unable to load submissions.'); }
    finally { setLoading(false); }
  }
  useEffect(() => { if (!kind) void load(); }, [kind]);
  async function submit(event: FormEvent) {
    event.preventDefault(); if (busy) return;
    setBusy(true); setError(''); setNotice('');
    try {
      await api('/supplier/submissions', { method: 'POST', body: JSON.stringify({ ...form, kind, price: Number(form.price), stock: Number(form.stock), capacity: form.capacity ? Number(form.capacity) : undefined, projectType: kind === 'project' ? form.projectType : undefined }) });
      setNotice('Submission received. It will appear in Equipments after admin approval.'); setForm(initial);
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Unable to submit your listing.'); }
    finally { setBusy(false); }
  }
  const field = (name: keyof typeof initial) => ({ value: form[name], onChange: (event: { target: { value: string } }) => setForm(current => ({ ...current, [name]: event.target.value })) });
  return <L as="main" className="workspace-dashboard supplier-submissions-page"><WorkspaceHeading label="Supplier publishing" title={kind ? kind === 'project' ? 'Add a project package.' : 'Add equipment.' : 'Your submissions.'} onRefresh={kind ? undefined : () => void load()} busy={loading}>{kind ? kind === 'project' ? 'Submit a complete system package for the equipment catalog. Admin approval is required before publication.' : 'Submit equipment specifications and pricing for admin review before publication.' : 'Track approval decisions and open your published equipment or project listings.'}</WorkspaceHeading><WorkspaceNotice error={error} notice={notice} />
    {kind ? <L as="form" className="supplier-listing-form" onSubmit={submit} aria-busy={busy}><L as="fieldset" disabled={busy}><L as="legend">Listing details</L><L as="div" className="supplier-listing-fields">
      <L as="label">Listing name<L as="input" {...field('name')} required minLength={3} maxLength={160} /></L>
      <L as="label">Category<L as="input" {...field('category')} placeholder={kind === 'project' ? 'e.g. Solar system packages' : 'e.g. Solar Panel'} required minLength={2} maxLength={80} /></L>
      {kind === 'project' && <L as="label" htmlFor="supplier-project-system">System type<L as="select" id="supplier-project-system" {...field('projectType')}><L as="option" value="solar">Solar</L><L as="option" value="wind">Wind</L><L as="option" value="hybrid">Hybrid</L></L></L>}
      <L as="label">{kind === 'project' ? 'Package price (BDT)' : 'Unit price (BDT)'}<L as="input" type="number" min="0.01" max="999999999" step="0.01" {...field('price')} required /></L>
      <L as="label">Available quantity<L as="input" type="number" min="0" max="1000000" step="1" {...field('stock')} required /></L>
      <L as="label">Model (optional)<L as="input" {...field('model')} maxLength={100} /></L>
      <L as="label">Capacity (optional)<L as="input" type="number" min="0.01" max="10000000" step="0.01" {...field('capacity')} /></L>
      <L as="label" htmlFor="supplier-capacity-unit">Capacity unit<L as="select" id="supplier-capacity-unit" {...field('capacityUnit')}>{['W','kW','kWp','Wh','kWh','Ah'].map(unit => <L as="option" key={unit}>{unit}</L>)}</L></L>
      <L as="label">Warranty (optional)<L as="input" {...field('warranty')} maxLength={200} /></L>
      <L as="label" className="listing-field-wide">Image URL (optional)<L as="input" type="url" {...field('image')} placeholder="https://example.com/equipment.jpg" /><L as="small">Use an image you have permission to publish.</L></L>
      <L as="label" className="listing-field-wide">{kind === 'project' ? 'Package description & included equipment' : 'Description & specifications'}<L as="textarea" {...field('description')} required minLength={20} maxLength={4000} rows={5} /></L>
    </L></L><L as="div" className="supplier-listing-actions"><L as="span"><FiClock aria-hidden="true" />Reviewed by the admin before publication</L><L as="button" className="primary-button" type="submit" disabled={busy}>{busy ? 'Submitting…' : 'Submit for approval'}<FiArrowRight aria-hidden="true" /></L></L></L> : <>
      <L as="div" className="supplier-publish-actions"><Link className="primary-button" href="/supplier/add-equipment"><FiPlus aria-hidden="true" />Add equipment</Link><Link className="secondary-button" href="/supplier/add-project"><FiPlus aria-hidden="true" />Add project package</Link></L>
      {loading ? <L as="p" role="status">Loading submissions…</L> : submissions.length === 0 ? <L as="div" className="workspace-empty"><FiCheckCircle aria-hidden="true" /><L as="h2">No submissions yet.</L><L as="p">Add your first equipment or complete system package for review.</L></L> : <L as="div" className="submission-records">{submissions.map(item => <L as="article" key={item.id}><L as="div"><L as="span" className="eyebrow">{humanize(item.kind)} · {humanize(item.status)}</L><L as="h2">{item.details.name}</L><L as="p">{item.details.category} · {money(item.details.price)}</L>{item.reviewNote && <L as="p" className="submission-review-note">Admin feedback: {item.reviewNote}</L>}</L>{item.status === 'approved' && item.productId ? <Link className="workspace-inline-link" href={`/products/${item.productId}`}>View listing<FiArrowRight aria-hidden="true" /></Link> : <L as="span" className="workspace-status">{humanize(item.status)}</L>}</L>)}</L>}
    </>}
  </L>;
}
