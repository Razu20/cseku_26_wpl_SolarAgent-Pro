import { LocaleElement as L } from '../i18n/LocaleProvider';
import { useState, type FormEvent } from 'react';
import { api } from '../lib/api';

type Package = {
  id: string;
  capacity: string;
  batteryCapacity: string;
  price: number;
  objective: string;
  score: { technical_fit: number; budget_fit: number };
};

export function RecommendationPage() {
  const [form, setForm] = useState({ customerName: '', objective: 'balanced', monthlyBill: '', roofArea: '', backupHours: '' });
  const [packages, setPackages] = useState<Package[]>([]);
  const [caseId, setCaseId] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [generating, setGenerating] = useState(false);
  const [selectingPackage, setSelectingPackage] = useState('');
  const [selectedPackage, setSelectedPackage] = useState('');

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (generating) return;
    setError('');
    setNotice('');
    setCaseId('');
    setPackages([]);
    setSelectedPackage('');
    setGenerating(true);
    try {
      const intake = await api<{ recommendation: { id: string } }>('/recommendations/intake', {
        method: 'POST',
        body: JSON.stringify({
          ...form,
          monthlyBill: Number(form.monthlyBill) || undefined,
          roofArea: Number(form.roofArea) || undefined,
          backupHours: Number(form.backupHours) || undefined,
          wantsBattery: true,
        }),
      });
      setCaseId(intake.recommendation.id);
      const result = await api<{ packages: Package[] }>('/recommendations/packages', {
        method: 'POST',
        body: JSON.stringify({ caseId: intake.recommendation.id, objective: form.objective }),
      });
      setPackages(result.packages);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Unable to generate packages.');
    } finally {
      setGenerating(false);
    }
  }

  async function selectPackage(packageId: string) {
    setError('');
    setNotice('');
    setSelectingPackage(packageId);
    try {
      const result = await api<{ selected: string }>(`/recommendations/${caseId}/select`, {
        method: 'POST',
        body: JSON.stringify({ packageId }),
      });
      setSelectedPackage(result.selected);
      setNotice('Package selected for this recommendation.');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Unable to select this package.');
    } finally {
      setSelectingPackage('');
    }
  }

  return <L as="main" className="workspace-page">
    <L as="div" className="page-heading">
      <L as="div">
        <L as="span" className="eyebrow">Decision engine</L>
        <L as="h1">Recommendation workbench</L>
        <L as="p">Turn customer priorities into comparable solar packages with visible assumptions.</L>
      </L>
      {caseId && <L as="span" className="role-badge">Case {caseId}</L>}
    </L>
    <L as="section" className="panel">
      <L as="div" className="panel-heading">
        <L as="div">
          <L as="h2">Requirement intake</L>
          <L as="p">Start with the facts the customer can provide.</L>
        </L>
      </L>
      <L as="form" className="lead-form" onSubmit={submit}>
        <L as="input" placeholder="Customer name" value={form.customerName} onChange={(event) => setForm({ ...form, customerName: event.target.value })} required />
        <L as="select" value={form.objective} onChange={(event) => setForm({ ...form, objective: event.target.value })}>
          <L as="option" value="budget">Budget focused</L>
          <L as="option" value="balanced">Balanced</L>
          <L as="option" value="performance">Performance</L>
          <L as="option" value="backup">Backup first</L>
        </L>
        <L as="input" type="number" placeholder="Monthly bill" value={form.monthlyBill} onChange={(event) => setForm({ ...form, monthlyBill: event.target.value })} />
        <L as="input" type="number" placeholder="Roof area (sqm)" value={form.roofArea} onChange={(event) => setForm({ ...form, roofArea: event.target.value })} />
        <L as="button" className="primary-button" type="submit" disabled={generating}>{generating ? 'Generating…' : 'Generate packages'}</L>
      </L>
    </L>
    {error && <L as="div" className="notice" role="alert">{error}</L>}
    {notice && <L as="p" role="status">{notice}</L>}
    <L as="section" className="package-grid">
      {packages.length === 0 ? <L as="div" className="panel empty-state">Your package comparison will appear here after intake.</L> : packages.map((item) => <L as="article" className="package-option" key={item.id}>
        <L as="span" className="pill success">{item.objective}</L>
        <L as="h2">{item.capacity}</L>
        <L as="p">{item.batteryCapacity} battery capacity</L>
        <L as="div" className="package-line"><L as="span">Technical fit</L><L as="strong">{Math.round(item.score.technical_fit * 100)}%</L></L>
        <L as="div" className="package-line"><L as="span">Budget fit</L><L as="strong">{Math.round(item.score.budget_fit * 100)}%</L></L>
        <L as="div" className="package-price">BDT {item.price.toLocaleString()}</L>
        <L as="button" className="primary-button" type="button" disabled={Boolean(selectingPackage) || selectedPackage === item.id} onClick={() => void selectPackage(item.id)}>
          {selectedPackage === item.id ? 'Selected' : selectingPackage === item.id ? 'Selecting…' : 'Select package'}
        </L>
      </L>)}
    </L>
  </L>;
}
