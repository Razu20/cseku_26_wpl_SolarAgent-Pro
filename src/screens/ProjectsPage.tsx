
import { LocaleElement as L } from '../i18n/LocaleProvider';
import { useEffect, useState, type FormEvent } from 'react';
import { api } from '../lib/api';
type Project = { id: string; leadId: string; siteId: string; status: string };

export function ProjectsPage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [form, setForm] = useState({ leadId: '', siteId: '' });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  async function load() {
    setLoading(true);
    setError('');
    try {
      const data = await api<{ projects: Project[] }>('/projects');
      setProjects(data.projects);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Unable to load projects.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void load(); }, []);

  async function create(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError('');
    setNotice('');
    try {
      await api('/projects', { method: 'POST', body: JSON.stringify(form) });
      setForm({ leadId: '', siteId: '' });
      setNotice('Project created.');
      await load();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Unable to create the project.');
    } finally {
      setSaving(false);
    }
  }

  async function remove(id: string) {
    setDeletingId(id);
    setError('');
    setNotice('');
    try {
      await api(`/projects/${id}`, { method: 'DELETE' });
      setProjects((current) => current.filter((project) => project.id !== id));
      setNotice('Project deleted.');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Unable to delete the project.');
    } finally {
      setDeletingId('');
    }
  }

  return <L as="main" className="workspace-page">
    <L as="div" className="page-heading">
      <L as="div">
        <L as="span" className="eyebrow">Delivery pipeline</L>
        <L as="h1">Projects</L>
        <L as="p">Move approved opportunities from design through installation.</L>
      </L>
      <L as="span" className="role-badge">{projects.length} projects</L>
    </L>
    {error && <L as="div" className="notice" role="alert">{error}</L>}
    {notice && <L as="p" role="status">{notice}</L>}
    <L as="section" className="panel create-panel">
      <L as="div" className="panel-heading">
        <L as="div"><L as="h2">Open a project</L><L as="p">Link a customer lead to a surveyed site.</L></L>
      </L>
      <L as="form" className="lead-form" onSubmit={create}>
        <L as="input" placeholder="Lead ID" value={form.leadId} onChange={(event) => setForm({ ...form, leadId: event.target.value })} required />
        <L as="input" placeholder="Site ID" value={form.siteId} onChange={(event) => setForm({ ...form, siteId: event.target.value })} required />
        <L as="button" className="primary-button" type="submit" disabled={saving}>{saving ? 'Creating…' : 'Create project'}</L>
      </L>
    </L>
    <L as="section" className="panel">
      <L as="div" className="panel-heading">
        <L as="h2">Project register</L>
        <L as="button" className="text-button" type="button" onClick={() => void load()} disabled={loading}>{loading ? 'Loading…' : 'Refresh'}</L>
      </L>
      {loading ? <L as="p" role="status">Loading projects…</L> : projects.length === 0 ? <L as="div" className="empty-state">No projects yet. Create one above to start delivery tracking.</L> : <L as="div" className="data-list">{projects.map((project) => <L as="div" className="lead-row" key={project.id}>
        <L as="div" className="lead-initial">P</L>
        <L as="div" className="lead-info"><L as="strong">{project.id}</L><L as="span">Lead {project.leadId} · Site {project.siteId}</L></L>
        <L as="span" className="pill success">{project.status}</L>
        <L as="button" className="icon-button" type="button" onClick={() => void remove(project.id)} disabled={Boolean(deletingId)} aria-label="Delete project">{deletingId === project.id ? '…' : '×'}</L>
      </L>)}</L>}
    </L>
  </L>;
}
