'use client';
import { LocaleElement as L } from '../i18n/LocaleProvider';


import { useEffect, useState } from 'react';
import { LocaleLink as Link } from '../i18n/LocaleProvider';
import { FiArrowRight, FiArrowUpRight, FiSun, FiWind, FiGitMerge, FiMapPin, FiLayers, FiTool, FiSliders, FiCheck } from 'react-icons/fi';
import { CinematicVideo } from '../components/CinematicVideo';
import { SiteImage } from '../components/SiteImage';
import { api } from '../lib/api';

const solutions = [
  { id: 'solar', label: 'Solar', Icon: FiSun, title: 'Power your space.', accent: 'Plan your future.', description: 'Turn available roof or land into a starting point for cleaner energy. Plan your system and choose the equipment with confidence.', image: '/images/home-solar-rooftop.webp', alt: 'Illustrative rooftop solar installation with navy panels and a green urban landscape', caption: 'Rooftop solar · A considered use of your space', equipment: 'Solar Panel', action: 'Explore solar equipment', match: ['solar', 'panel', 'module'] },
  { id: 'wind', label: 'Wind', Icon: FiWind, title: 'A new direction.', accent: 'Powered by wind.', description: 'Explore wind energy for sites with the right conditions. Start with your location, understand the requirements, and review turbine options.', image: '/images/home-wind-landscape.jpg', alt: 'Wind turbines across an open green landscape', caption: 'Wind energy · Planning around your location', equipment: 'Wind Turbine', action: 'Explore wind equipment', match: ['wind', 'turbine'] },
  { id: 'hybrid', label: 'Hybrid', Icon: FiGitMerge, title: 'More connected.', accent: 'Better balanced.', description: 'Bring solar, wind, and storage into one project plan. Match your generation and backup choices to how you use energy.', image: '/images/home-solar-rooftop.webp', alt: 'Illustrative solar generation equipment for a hybrid energy project', caption: 'Hybrid planning · Generation and storage, together', equipment: '', action: 'Explore hybrid equipment', match: [] },
] as const;
const journey = [
  { name: 'Your needs', text: 'Location, use & priorities', href: '/how-we-work#requirements' },
  { name: 'Site review', text: 'Space & conditions', href: '/how-we-work#site-review' },
  { name: 'System design', text: 'Equipment & estimate', href: '/how-we-work#design' },
  { name: 'Installation', text: 'Coordinate & commission', href: '/how-we-work#installation' },
  { name: 'Aftercare', text: 'Records & support', href: '/how-we-work#aftercare' },
];
function listedPrice(product: any) {
  const regular = Number(product.price ?? product.regularPrice ?? 0);
  const discount = Number(product.discountPrice ?? product.discount_price);
  return `৳${(discount > 0 && discount < regular ? discount : regular).toLocaleString('en-BD')}`;
}

export function HomePage() {
  const [active, setActive] = useState<'solar' | 'wind' | 'hybrid'>('solar');
  const [products, setProducts] = useState<any[]>([]);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [attempt, setAttempt] = useState(0);
  const solution = solutions.find(item => item.id === active)!;
  const equipmentHref = `/equipments${solution.equipment ? `?category=${encodeURIComponent(solution.equipment)}` : ''}`;
  const matching = products.filter(product => !solution.match.length || solution.match.some(term => String(product.category || '').toLowerCase().includes(term)));
  const preview = [...matching].sort((a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured))).slice(0, 3);

  useEffect(() => {
    let current = true;
    setStatus('loading');
    api<{ products: any[] }>('/products').then(data => { if (current) { setProducts(data.products || []); setStatus('ready'); } }).catch(() => { if (current) setStatus('error'); });
    return () => { current = false; };
  }, [attempt]);

  return <L as="div" className="home-refresh">
    <L as="section" className="public-container home-hero cinematic-home" aria-label="Renewable energy solutions"><CinematicVideo key={active} kind={active} />
      <L as="div" className="home-hero-copy"><L as="span" className="public-eyebrow">A clearer path to clean energy</L><L as="div" className="home-energy-switch" role="group" aria-label="Choose your energy solution">{solutions.map(({ id, label, Icon }, index) => <L as="button" type="button" key={id} aria-pressed={id === active} onClick={() => setActive(id)}><Icon aria-hidden="true" /><L as="span">{label}<L as="small">{['Roof & land', 'Open spaces', 'Generation & storage'][index]}</L></L><FiArrowUpRight className="energy-choice-arrow" aria-hidden="true" /></L>)}</L>
        <L as="div" key={active} className="home-solution-copy" aria-live="polite" aria-atomic="true"><L as="h1">{solution.title}<L as="span">{solution.accent}</L></L><L as="p">{solution.description}</L></L>
        <L as="div" className="home-hero-actions"><Link className="public-button" href={equipmentHref}>{solution.action}<FiArrowRight aria-hidden="true" /></Link><Link className="home-inline-link" href="/customer">Plan your project <FiArrowUpRight aria-hidden="true" /></Link></L>
        <L as="span" className="home-site-note"><FiMapPin aria-hidden="true" />For homes, businesses & agricultural sites</L>
      </L>
      <L as="div" className="home-film-caption"><solution.Icon aria-hidden="true" /><L as="span">{solution.caption}</L><L as="small">SolarAgent Pro</L></L>
    </L>
    <L as="section" className="home-service-line"><L as="div" className="public-container">{[{ Icon: FiSliders, title: 'Plan with purpose', text: 'Start with your requirements.', href: '/project-types' }, { Icon: FiLayers, title: 'Choose with clarity', text: 'Compare equipment and costs.', href: '/equipments' }, { Icon: FiTool, title: 'Know the next step', text: 'Understand the installation process.', href: '/how-we-work' }].map(({ Icon, title, text, href }) => <Link href={href} key={title}><Icon aria-hidden="true" /><L as="div"><L as="h2">{title}</L><L as="p">{text}</L></L><FiArrowUpRight aria-hidden="true" /></Link>)}</L></L>
    <L as="section" className="public-container home-hybrid-story" aria-labelledby="hybrid-heading">
      <L as="div" className="home-hybrid-visual"><SiteImage src="/images/video-hybrid-poster.webp" alt="Solar panels and wind turbines shown side by side" width={1280} height={720} loading="lazy" /><L as="div" className="home-hybrid-labels"><L as="span"><FiSun aria-hidden="true" />Solar</L><L as="span"><FiWind aria-hidden="true" />Wind</L></L></L>
      <L as="div"><L as="span" className="public-eyebrow">Two sources. One plan.</L><L as="h2" id="hybrid-heading">Solar and wind.<L as="br" />Better planned together.</L><L as="p">A hybrid project combines solar and wind generation. Storage can be included to support your backup needs, with the system designed around your site and energy use.</L><L as="ul">{['Solar generation from available sunlight', 'Wind generation where site conditions are suitable', 'Compatible controls and optional battery storage'].map(text => <L as="li" key={text}><FiCheck aria-hidden="true" />{text}</L>)}</L><Link className="home-inline-link" href="/customer">Plan a hybrid project <FiArrowUpRight aria-hidden="true" /></Link></L>
    </L>
    <L as="section" className="home-site-guide" aria-labelledby="site-guide-heading"><L as="div" className="public-container"><L as="div" className="home-site-guide-heading"><L as="span" className="public-eyebrow">Start with your space</L><L as="h2" id="site-guide-heading">Different places.<L as="br" />Different energy needs.</L><L as="p">Choose a starting point. We’ll help you consider the space, equipment, and installation requirements.</L></L><L as="div" className="home-site-guide-list">{[
      { title: 'Homes & rooftops', text: 'Plan around everyday appliances, roof space, and the backup you need.', Icon: FiSun },
      { title: 'Businesses & workplaces', text: 'Match operating hours and electrical loads to a practical system plan.', Icon: FiLayers },
      { title: 'Farms & open land', text: 'Consider pumping, available land, and whether local wind conditions suit your project.', Icon: FiWind },
    ].map(({ title, text, Icon }) => <Link key={title} href="/project-types"><Icon aria-hidden="true" /><L as="div"><L as="h3">{title}</L><L as="p">{text}</L></L><FiArrowUpRight aria-hidden="true" /></Link>)}</L></L></L>
    <L as="section" className="public-container home-equipment-preview" aria-labelledby="home-equipment-title"><L as="div" className="home-equipment-intro"><L as="span" className="public-eyebrow">From the equipment catalog</L><L as="h2" id="home-equipment-title">The right parts.<L as="br" />A more complete plan.</L><L as="p">Explore {active === 'hybrid' ? 'generation and storage' : active} equipment, compare the specifications, and build your project list.</L><Link className="home-inline-link" href={equipmentHref}>Browse {solution.label.toLowerCase()} equipment <FiArrowRight aria-hidden="true" /></Link></L>
      <L as="div" className="home-equipment-live" aria-live="polite" aria-busy={status === 'loading'}>{status === 'loading' ? <L as="div" className="home-catalog-state" role="status"><L as="span">Loading the equipment catalog…</L><L as="div" className="home-preview-skeleton" aria-hidden="true" /><L as="div" className="home-preview-skeleton" aria-hidden="true" /><L as="div" className="home-preview-skeleton" aria-hidden="true" /></L> : status === 'error' ? <L as="div" className="home-catalog-state"><L as="h3">Explore the equipment catalog.</L><L as="p">Current items couldn’t be loaded. Try again or browse the catalog directly.</L><L as="button" type="button" className="home-inline-link" onClick={() => setAttempt(attempt + 1)}>Reload equipment <FiArrowRight aria-hidden="true" /></L></L> : preview.length === 0 ? <L as="div" className="home-catalog-state"><L as="h3">Your project starts with the right components.</L><L as="p">No {active === 'hybrid' ? '' : `${active} `}equipment is listed here at the moment.</L><Link className="home-inline-link" href="/equipments">Explore all equipment <FiArrowRight aria-hidden="true" /></Link></L> : preview.map(product => <Link className="home-live-product" key={product.id} href={`/products/${product.id}`}><SiteImage src={product.image} alt="" width={64} height={64} loading="lazy" /><L as="div"><L as="span">{product.company_name || product.brand || product.category}</L><L as="h3">{product.name}</L><L as="p">{product.capacity != null ? `${product.capacity} ${product.capacityUnit || 'W'}` : product.category}</L></L><L as="strong">{listedPrice(product)}<L as="small">/{product.unit || 'unit'}</L></L><FiArrowUpRight aria-hidden="true" /></Link>)}</L>
    </L>
    <L as="section" className="home-process"><L as="div" className="public-container"><L as="div" className="home-process-heading"><L as="div"><L as="span" className="public-eyebrow">A process you can follow</L><L as="h2">Good decisions come before installation.</L></L><Link href="/how-we-work" className="home-inline-link">How we work <FiArrowRight aria-hidden="true" /></Link></L><L as="ol">{journey.map((step, index) => <L as="li" key={step.name}><Link href={step.href}><L as="span" className="home-step-index">0{index + 1}</L><L as="h3">{step.name}</L><L as="p">{step.text}</L></Link></L>)}</L></L></L>
    <L as="section" className="public-container home-project-callout"><L as="div"><L as="span" className="public-eyebrow">Start with a conversation</L><L as="h2">Your space. Your energy needs.<L as="br" />Let’s build a clear plan.</L><L as="p"><FiCheck aria-hidden="true" />Bring your location, a bill or appliance list, and your priorities.</L></L><Link href="/contact" className="public-button">Discuss your project <FiArrowRight aria-hidden="true" /></Link></L>
  </L>;
}
