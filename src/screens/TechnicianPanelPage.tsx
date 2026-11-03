
import { LocaleElement as L } from '../i18n/LocaleProvider';
import { ProjectFeedback } from '../components/ProjectFeedback';
/* global KeyboardEvent */
import { useEffect, useState } from 'react';
import { FiTool, FiX, FiArrowRight } from 'react-icons/fi';
import { api } from '../lib/api';
import { WorkspaceHeading, WorkspaceMetrics, WorkspaceNotice, WorkspaceTabs, humanize, money } from '../components/WorkspaceUI';

type Tab = 'jobs' | 'completed' | 'cancelled' | 'earnings' | 'profile';
interface TechnicianData { profile: any; stats: any; recentJobs: any[]; recentPayments: any[] }
export function TechnicianPanelPage() {
  const [data, setData] = useState<TechnicianData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [tab, setTab] = useState<Tab>('jobs');
  const [selected, setSelected] = useState<any>(null);
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  async function load() {
    setLoading(true); setError('');
    try { setData(await api<TechnicianData>('/technician/dashboard')); }
    catch (reason) { setError(reason instanceof Error ? reason.message : 'Unable to load assignments.'); }
    finally { setLoading(false); }
  }
  useEffect(() => { void load(); }, []);
  useEffect(() => {
    if (!selected) return;
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape' && !saving) setSelected(null); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selected, saving]);
  async function update(status: string) {
    if (!selected || saving) return;
    if (status === 'completed' && notes.trim().length < 10) { setError('Add a completion report of at least 10 characters.'); return; }
    setSaving(true); setError(''); setNotice('');
    try {
      await api(`/technician/jobs/${selected.id}/status`, { method: 'PATCH', body: JSON.stringify({ status, completionNotes: notes }) });
      setSelected(null); setNotes(''); setNotice('Assignment updated.'); await load();
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Unable to update this assignment.'); }
    finally { setSaving(false); }
  }
  const jobs = (data?.recentJobs || []).filter(job => tab === 'completed' ? job.status === 'completed' : tab === 'cancelled' ? ['cancelled', 'refunded'].includes(job.status) : !['completed', 'cancelled', 'refunded'].includes(job.status));
  const stats = data?.stats;
  const profile = data?.profile;
  const value = (key: string) => stats?.[key] ?? (loading ? '…' : '—');
  return <L as="main" className="workspace-dashboard technician-overview">
    <WorkspaceHeading label="Technician workspace" title="Your fieldwork, organized." onRefresh={() => void load()} busy={loading}>Review assigned installations, update progress, and follow your earnings.</WorkspaceHeading>
    <WorkspaceNotice error={selected ? '' : error} notice={notice} />{data && <L as="p" className={`technician-work-status${data.profile.availability === 'busy' ? ' is-busy' : ''}`}><FiTool aria-hidden="true" /><L as="strong">{humanize(data.profile.availability)}</L>{data.profile.availability === 'busy' ? 'Finish your current project before taking another assignment.' : 'Your assignment availability is managed by the operations team.'}</L>}
    <WorkspaceMetrics metrics={[{ label: 'Assigned jobs', value: value('totalJobs') }, { label: 'Active jobs', value: value('activeJobs') }, { label: 'Completed', value: value('completedJobs') }, { label: 'Pending earnings', value: stats ? money(stats.pendingEarnings) : '—' }]} />
    <WorkspaceTabs<Tab> selected={tab} onSelect={setTab} tabs={[{ id: 'jobs', label: 'Active projects' }, { id: 'completed', label: 'Completed projects' }, { id: 'cancelled', label: 'Cancelled projects' }, { id: 'earnings', label: 'Earnings & payments' }, { id: 'profile', label: 'My credentials' }]} />
    {loading && !data && <L as="p" role="status">Loading your workspace…</L>}
    {['jobs', 'completed', 'cancelled'].includes(tab) && data && <L as="section" className="workspace-section"><L as="div" className="workspace-section-heading"><L as="h2">{tab === 'completed' ? 'Completed installations' : tab === 'cancelled' ? 'Cancelled projects' : 'Installation assignments'}</L><L as="span">{jobs.length} projects</L></L>{jobs.length === 0 ? <L as="div" className="workspace-empty"><FiTool aria-hidden="true" /><L as="h3">No projects in this view.</L><L as="p">Projects appear here as their status changes.</L></L> : <L as="div" className="workspace-records">{jobs.map(job => <L as="article" key={job.id}><L as="div"><L as="span" className="eyebrow">{humanize(job.projectType)} · {job.orderNumber}</L><L as="h3">{job.customerName}</L><L as="p">{[job.village, job.upazila, job.district].filter(Boolean).join(', ')}</L><L as="a" href={`tel:${job.contactNumber}`}>{job.contactNumber}</L></L><L as="div"><L as="span" className="workspace-status">{humanize(job.status)}</L><L as="p">{job.scheduledDate || 'Schedule pending'}<L as="br" />{humanize(job.scheduledSlot)}</L></L><L as="button" className="secondary-button" onClick={() => { setSelected(job); setNotes(''); setError(''); }}>{job.status === 'completed' ? 'View report & review' : ['cancelled', 'refunded'].includes(job.status) ? 'View project' : 'Manage job'} <FiArrowRight aria-hidden="true" /></L></L>)}</L>}</L>}
    {tab === 'earnings' && data && <L as="section" className="workspace-section"><L as="h2">Earnings & payment history</L><WorkspaceMetrics metrics={[{ label: 'Total earnings', value: money(stats.totalEarnings) }, { label: 'Paid', value: money(stats.paidEarnings) }, { label: 'Pending', value: money(stats.pendingEarnings) }]} />{data.recentPayments.length === 0 ? <L as="p">No payment records yet.</L> : <L as="div" className="workspace-table-scroll"><L as="table" className="workspace-table"><L as="thead"><L as="tr"><L as="th">Payment type</L><L as="th">Amount</L><L as="th">Status</L><L as="th">Method</L></L></L><L as="tbody">{data.recentPayments.map(payment => <L as="tr" key={payment.id}><L as="td">{humanize(payment.paymentType)}</L><L as="td">{money(payment.amount)}</L><L as="td">{humanize(payment.status)}</L><L as="td">{humanize(payment.method)}</L></L>)}</L></L></L>}</L>}
    {tab === 'profile' && profile && <L as="section" className="workspace-section"><L as="h2">Your professional profile</L><L as="dl" className="workspace-profile">{[['Name', profile.name], ['Email', profile.email], ['Phone', profile.contactNumber], ['Service area', profile.serviceArea], ['Availability', humanize(profile.availability)], ['Account status', profile.active ? 'Active' : 'Pending verification'], ['Solar experience', profile.solarExperienceYears == null ? null : `${profile.solarExperienceYears} years`], ['Wind experience', profile.windExperienceYears == null ? null : `${profile.windExperienceYears} years`]].map(([label, value]) => <L as="div" key={label}><L as="dt">{label}</L><L as="dd">{value || 'Not provided'}</L></L>)}</L><L as="h3">Registered skills</L><L as="p">{profile.skills?.length ? profile.skills.join(' · ') : 'No skills recorded yet.'}</L></L>}
    {selected && <L as="div" className="workspace-dialog-backdrop"><L as="section" className="workspace-dialog" role="dialog" aria-modal="true" aria-labelledby="job-title"><L as="div" className="workspace-section-heading"><L as="div"><L as="span" className="eyebrow">Assignment {selected.orderNumber}</L><L as="h2" id="job-title">{selected.status === 'completed' ? 'Completion report & feedback' : 'Update installation progress'}</L></L><L as="button" autoFocus className="workspace-icon-button" aria-label="Close job" onClick={() => setSelected(null)} disabled={saving}><FiX /></L></L><L as="p">{selected.customerName} · {[selected.village, selected.district].filter(Boolean).join(', ')}</L><L as="p">Current status: <L as="strong">{humanize(selected.status)}</L></L>{selected.status === 'completed' ? <ProjectFeedback order={selected} /> : !['cancelled', 'refunded'].includes(selected.status) && <L as="label">Completion report & handover feedback<L as="textarea" rows={4} value={notes} onChange={event => setNotes(event.target.value)} minLength={10} maxLength={4000} placeholder="Describe the completed work, checks, and handover. Required to confirm completion." /></L>}<WorkspaceNotice error={error} /><L as="div" className="workspace-dialog-actions"><L as="button" className="secondary-button" disabled={saving} onClick={() => setSelected(null)}>Cancel</L>{selected.status === 'assigned' && <L as="button" className="primary-button" disabled={saving} onClick={() => void update('installation_in_progress')}>Start installation</L>}{['installation_in_progress', 'in_progress'].includes(selected.status) && <L as="button" className="primary-button" disabled={saving} onClick={() => void update('completed')}>Confirm completion</L>}</L></L></L>}
  </L>;
}
