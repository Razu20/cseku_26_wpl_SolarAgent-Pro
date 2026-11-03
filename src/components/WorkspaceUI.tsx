
import { LocaleElement as L } from '../i18n/LocaleProvider';
import type { ReactNode } from 'react';
import { FiArrowRight, FiRefreshCw } from 'react-icons/fi';
import { LocaleLink as Link } from '../i18n/LocaleProvider';

export function WorkspaceHeading({ label, title, children, onRefresh, busy }: { label: string; title: string; children: ReactNode; onRefresh?: () => void; busy?: boolean }) {
  return <L as="header" className="workspace-heading"><L as="div"><L as="span" className="eyebrow">{label}</L><L as="h1">{title}</L><L as="p">{children}</L></L>{onRefresh && <L as="button" type="button" className="secondary-button" onClick={onRefresh} disabled={busy}><FiRefreshCw aria-hidden="true" />{busy ? 'Refreshing…' : 'Refresh'}</L>}</L>;
}
export function WorkspaceMetrics({ metrics }: { metrics: { label: string; value: ReactNode; href?: string }[] }) {
  return <L as="dl" className="workspace-metrics">{metrics.map(({ label, value, href }) => <L as="div" key={label}><L as="dt">{label}</L><L as="dd">{href ? <Link href={href}>{value}<FiArrowRight aria-hidden="true" /></Link> : value}</L></L>)}</L>;
}
export function WorkspaceNotice({ error, notice }: { error?: string; notice?: string }) {
  return <>{error && <L as="p" className="workspace-notice is-error" role="alert">{error}</L>}{notice && <L as="p" className="workspace-notice" role="status">{notice}</L>}</>;
}
export function WorkspaceTabs<T extends string>({ tabs, selected, onSelect }: { tabs: { id: T; label: string }[]; selected: T; onSelect: (id: T) => void }) {
  return <L as="nav" className="workspace-tabs" aria-label="Dashboard sections">{tabs.map(tab => <L as="button" type="button" key={tab.id} aria-pressed={selected === tab.id} className={selected === tab.id ? 'is-active' : ''} onClick={() => onSelect(tab.id)}>{tab.label}</L>)}</L>;
}
export const money = (value: unknown) => `৳${Number(value || 0).toLocaleString('en-BD')}`;
export const humanize = (value?: string) => value ? value.replace(/_/g, ' ') : 'Not provided';
