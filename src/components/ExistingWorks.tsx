
import { LocaleElement as L } from '../i18n/LocaleProvider';
import { useEffect, useState } from 'react';
import { FiMapPin, FiArrowRight } from 'react-icons/fi';
import { LocaleLink as Link } from '../i18n/LocaleProvider';
import { SiteImage } from './SiteImage';
import { api } from '../lib/api';
export function ExistingWorks() {
  const [works, setWorks] = useState<any[]>([]), [state, setState] = useState('loading');
  const [attempt, setAttempt] = useState(0);
  useEffect(() => { let active = true; setState('loading'); api<{ works: any[] }>('/works').then(data => { if (active) { setWorks(data.works); setState('ready'); } }).catch(() => { if (active) setState('error'); }); return () => { active = false; }; }, [attempt]);
  return <L as="section" className="public-container public-section existing-works" id="existing-works"><L as="div" className="existing-works-heading"><L as="div"><L as="span" className="public-eyebrow">Existing works</L><L as="h2">Projects brought to life.</L></L><L as="p">Explore completed installations and the work behind them.</L></L>
    {state === 'loading' ? <L as="p" role="status">Loading existing works…</L> : state === 'error' ? <L as="div" role="alert"><L as="p">Existing works are unavailable right now.</L><L as="button" className="public-text-link" onClick={() => setAttempt(attempt + 1)}>Try again<FiArrowRight aria-hidden="true" /></L></L> : works.length === 0 ? <L as="div" className="existing-works-empty"><L as="p">Our completed project showcase is being prepared.</L><Link className="public-text-link" href="/contact">Discuss your project<FiArrowRight aria-hidden="true" /></Link></L> : <L as="div" className="existing-works-list">{works.map(work => <L as="article" key={work.id}><SiteImage src={work.image} alt={work.title} loading="lazy" width={900} height={600} /><L as="div"><L as="span" className="public-eyebrow">{work.projectType} {work.capacity && `· ${work.capacity}`}</L><L as="h3">{work.title}</L><L as="p" className="existing-work-location"><FiMapPin aria-hidden="true" />{work.location}{work.completedOn && <L as="span">Completed {work.completedOn}</L>}</L><L as="p" className="existing-work-description">{work.description}</L></L></L>)}</L>}
  </L>;
}
