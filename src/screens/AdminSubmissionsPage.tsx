
import { LocaleElement as L } from '../i18n/LocaleProvider';
import { useEffect, useState } from 'react';
import { LocaleLink as Link } from '../i18n/LocaleProvider';
import { FiX, FiCheck, FiArrowRight } from 'react-icons/fi';
import { api } from '../lib/api';
import { SiteImage } from '../components/SiteImage';
import { WorkspaceHeading, WorkspaceNotice, money, humanize } from '../components/WorkspaceUI';

export function AdminSubmissionsPage() {
  const [items, setItems] = useState<any[]>([]), [selected, setSelected] = useState<any>(null);
  const [filter, setFilter] = useState('pending'), [note, setNote] = useState('');
  const [loading, setLoading] = useState(true), [saving, setSaving] = useState(false);
  const [error, setError] = useState(''), [notice, setNotice] = useState('');
  async function load() { setLoading(true); setError(''); try { setItems((await api<{ submissions: any[] }>('/admin/submissions')).submissions); } catch (reason) { setError(reason instanceof Error ? reason.message : 'Unable to load submissions.'); } finally { setLoading(false); } }
  useEffect(() => { void load(); }, []);
  useEffect(() => { if (!selected) return; const escape = (event: { key: string }) => { if (event.key === 'Escape' && !saving) setSelected(null); }; window.addEventListener('keydown', escape); return () => window.removeEventListener('keydown', escape); }, [selected, saving]);
  async function review(decision: 'approved' | 'rejected') {
    if (!selected || saving) return;
    if (decision === 'rejected' && note.trim().length < 3) { setError('Include a reason for rejecting this submission.'); return; }
    setSaving(true); setError('');
    try { await api(`/admin/submissions/${selected.id}/review`, { method: 'PATCH', body: JSON.stringify({ decision, note }) }); setSelected(null); setNotice(decision === 'approved' ? 'Approved and published in Equipments.' : 'Submission rejected. The supplier can read your feedback.'); await load(); }
    catch (reason) { setError(reason instanceof Error ? reason.message : 'Unable to review submission.'); }
    finally { setSaving(false); }
  }
  const matches = items.filter(item => !filter || item.status === filter);
  return <L as="main" className="workspace-dashboard"><WorkspaceHeading label="Catalog approval" title="Supplier submissions" onRefresh={() => void load()} busy={loading}>Review equipment and project packages before they appear in the public equipment catalog.</WorkspaceHeading><WorkspaceNotice error={selected ? '' : error} notice={notice} /><L as="div" className="workspace-filters"><L as="label">Approval status<L as="select" value={filter} onChange={event => setFilter(event.target.value)}><L as="option" value="">All submissions</L><L as="option" value="pending">Pending review</L><L as="option" value="approved">Approved</L><L as="option" value="rejected">Rejected</L></L></L></L>
    {loading ? <L as="p" role="status">Loading submissions…</L> : matches.length === 0 ? <L as="div" className="workspace-empty"><L as="h2">No matching submissions.</L><L as="p">New supplier listings will appear here for review.</L></L> : <L as="div" className="submission-records">{matches.map(item => <L as="article" key={item.id}><L as="div"><L as="span" className="eyebrow">{item.companyName} · {humanize(item.kind)}</L><L as="h2">{item.details.name}</L><L as="p">{money(item.details.price)} · {humanize(item.status)}</L></L><L as="button" className="secondary-button" onClick={() => { setSelected(item); setNote(item.reviewNote || ''); setError(''); }}>{item.status === 'pending' ? 'Review submission' : 'View decision'}<FiArrowRight aria-hidden="true" /></L></L>)}</L>}
    {selected && <L as="div" className="workspace-dialog-backdrop"><L as="section" className="workspace-dialog submission-review-dialog" role="dialog" aria-modal="true" aria-labelledby="submission-review-title"><L as="div" className="workspace-section-heading"><L as="div"><L as="span" className="eyebrow">{selected.companyName} · {selected.kind}</L><L as="h2" id="submission-review-title">{selected.details.name}</L></L><L as="button" autoFocus className="workspace-icon-button" aria-label="Close review" onClick={() => setSelected(null)} disabled={saving}><FiX /></L></L><SiteImage src={selected.details.image} alt={selected.details.name} className="submission-review-image" /><L as="dl" className="workspace-profile">{[['Category', selected.details.category], ['Price', money(selected.details.price)], ['Quantity', selected.details.stock], ['Model', selected.details.model || 'Not provided'], ['Capacity', selected.details.capacity ? `${selected.details.capacity} ${selected.details.capacityUnit}` : 'Not provided'], ['Warranty', selected.details.warranty || 'Not provided'], ['System type', selected.details.projectType || 'Not applicable']].map(([label, value]) => <L as="div" key={label}><L as="dt">{label}</L><L as="dd">{value}</L></L>)}</L><L as="p" className="submission-description">{selected.details.description}</L>{selected.status === 'pending' ? <><L as="label">Review note (required for rejection)<L as="textarea" value={note} onChange={event => setNote(event.target.value)} maxLength={2000} rows={3} disabled={saving} /></L><WorkspaceNotice error={error} /><L as="div" className="workspace-dialog-actions"><L as="button" className="secondary-button" disabled={saving} onClick={() => void review('rejected')}><FiX aria-hidden="true" />Reject</L><L as="button" className="primary-button" disabled={saving} onClick={() => void review('approved')}><FiCheck aria-hidden="true" />{saving ? 'Saving…' : 'Approve & publish'}</L></L></> : <><L as="p">Decision: {humanize(selected.status)}</L><L as="p">{selected.reviewNote}</L>{selected.productId && <Link href={`/products/${selected.productId}`} className="workspace-inline-link">View published listing<FiArrowRight /></Link>}</>}</L></L>}
  </L>;
}
