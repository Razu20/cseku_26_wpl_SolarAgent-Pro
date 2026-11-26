'use client';
import { LocaleElement as L } from '../i18n/LocaleProvider';

import { CinematicVideo } from '../components/CinematicVideo';
import { SolarCalculatorPage } from './SolarCalculatorPage';
import { PublicMotion } from '../components/PublicMotion';
import { ExistingWorks } from '../components/ExistingWorks';
import { HomePage } from './HomePage';
import { SiteFooter } from '../components/SiteFooter';
import { HowWeWork } from '../components/HowWeWork';
import { SiteImage } from '../components/SiteImage';
/* global HTMLFormElement, FormData, HTMLButtonElement */

import { useEffect, useMemo, useRef, useState } from 'react';
import { LocaleLink as Link } from '../i18n/LocaleProvider';
import { LanguageSwitcher } from '../i18n/LocaleProvider';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { FiArrowRight, FiSun, FiWind, FiZap, FiLayers, FiShield, FiTool, FiMenu, FiX, FiShoppingBag, FiSearch, FiGitMerge, FiPlus, FiSliders, FiCheck } from 'react-icons/fi';
import type { IconType } from 'react-icons';
import { api } from '../lib/api';
import { dashboardPath } from '../lib/workspace';
import { addToProjectCart, getProjectCart } from '../lib/projectCart';
import { addToComparison, getComparisonList } from '../lib/comparisonStore';
import { ProjectDrawer } from '../components/ProjectDrawer';
import { ProductComparisonModal } from '../components/ProductComparisonModal';

const navigation = [['/', 'Home'], ['/about', 'About us'], ['/project-types', 'Project types'], ['/equipments', 'Equipments'], ['/solar-calculator', 'Solar Calculator'], ['/how-we-work', 'How we work'], ['/contact', 'Contact us']];
const types: { name: string; description: string; category: string; Icon: IconType }[] = [
  { name: 'Solar energy', description: 'Make use of your rooftop or available land. Explore panels and inverters for grid-connected or standalone systems.', category: 'Solar Panel', Icon: FiSun },
  { name: 'Wind energy', description: 'Explore turbines for locations with a suitable wind resource. Site conditions and measured wind speed guide the design.', category: 'Wind Turbine', Icon: FiWind },
  { name: 'Hybrid systems', description: 'Combine generation and battery storage around your energy needs, available space, and backup priorities.', category: '', Icon: FiGitMerge },
];
const photo = '/images/solar-installation.jpg';

function Action({ href, children }: { href: string; children: React.ReactNode }) {
  return <Link className="public-button" href={href}>{children}<FiArrowRight aria-hidden="true" /></Link>;
}
function Intro({ label, title, children }: { label: string; title: string; children: React.ReactNode }) {
  return <L as="section" className="public-intro public-container cinematic-intro"><CinematicVideo kind={label === 'Project types' || label === 'Contact us' ? 'wind' : 'solar'} /><L as="div" className="cinematic-intro-copy"><L as="span" className="public-eyebrow">{label}</L><L as="h1">{title}</L><L as="p">{children}</L></L></L>;
}

export function LandingPage({ children }: { children?: React.ReactNode } = {}) {
  const pathname = usePathname();
  const router = useRouter();
  const [menu, setMenu] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const [comparison, setComparison] = useState(false);
  const [cartCount, setCartCount] = useState(0);
  const [compareCount, setCompareCount] = useState(0);
  const [account, setAccount] = useState('/login');
  const [bagPulse, setBagPulse] = useState(false);
  const [toast, setToast] = useState<{ name: string; id: number } | null>(null);
  const [flyers, setFlyers] = useState<{ id: number; startX: number; startY: number; dx: number; dy: number }[]>([]);
  const bagBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const update = () => { setCartCount(getProjectCart().items.reduce((n, item) => n + item.quantity, 0)); setCompareCount(getComparisonList().length); };
    update();
    if (localStorage.getItem('solaragent.token')) setAccount(dashboardPath(localStorage.getItem('solaragent.role')));
    window.addEventListener('solaragent:project-updated', update);
    window.addEventListener('solaragent:compare-updated', update);
    return () => { window.removeEventListener('solaragent:project-updated', update); window.removeEventListener('solaragent:compare-updated', update); };
  }, []);
  useEffect(() => { setMenu(false); }, [pathname]);

  function triggerAddAnimation(productName: string, sourceEl?: HTMLElement | null) {
    const id = Date.now() + Math.random();
    const bagRect = bagBtnRef.current?.getBoundingClientRect();
    const srcRect = sourceEl?.getBoundingClientRect();

    if (bagRect && srcRect) {
      const startX = srcRect.left + srcRect.width / 2;
      const startY = srcRect.top + srcRect.height / 2;
      const dx = bagRect.left + bagRect.width / 2 - startX;
      const dy = bagRect.top + bagRect.height / 2 - startY;
      setFlyers(prev => [...prev, { id, startX, startY, dx, dy }]);
      window.setTimeout(() => {
        setFlyers(prev => prev.filter(f => f.id !== id));
        setBagPulse(true);
        window.setTimeout(() => setBagPulse(false), 550);
      }, 480);
    } else {
      setBagPulse(true);
      window.setTimeout(() => setBagPulse(false), 550);
    }

    setToast({ name: productName, id });
    window.setTimeout(() => {
      setToast(current => (current?.id === id ? null : current));
    }, 3200);
  }

  return <L as="div" className="public-site" id="site-top">
    <L as="a" className="public-skip" href="#main-content">Skip to content</L>
    <L as="header" className="public-header"><L as="div" className="public-container public-header-top">
      <Link href="/" className="public-brand"><FiSun aria-hidden="true" />SolarAgent<L as="span">Pro</L></Link>
      <L as="div" className="public-header-actions"><LanguageSwitcher /><Link href={account}>{account === '/login' ? 'Sign in' : 'My portal'}</Link><L as="button" ref={bagBtnRef} className={`public-bag-button ${bagPulse ? 'is-pulsing' : ''}`} onClick={() => setDrawer(true)} aria-label={`Open project equipment, ${cartCount} items`}><FiShoppingBag /> <L as="span">{cartCount}</L></L><L as="button" className="public-menu-toggle" onClick={() => setMenu(!menu)} aria-expanded={menu} aria-controls="public-navigation" aria-label={menu ? 'Close navigation' : 'Open navigation'}>{menu ? <FiX /> : <FiMenu />}<L as="span">Menu</L></L></L>
    </L><L as="nav" id="public-navigation" aria-label="Main navigation" className={`public-navigation public-container ${menu ? 'is-open' : ''}`}>{navigation.map(([href, label]) => <Link href={href} key={href} aria-current={pathname === href ? 'page' : undefined}>{label}</Link>)}</L></L>
    <L as="main" id="main-content"><PublicMotion route={pathname}>
      {children}
      {pathname === '/' && <HomePage />}
      {pathname === '/about' && <><Intro label="About SolarAgent Pro" title="Make informed energy decisions.">A place to plan renewable energy projects and choose equipment with a clearer understanding of your needs.</Intro><L as="section" className="public-container public-split public-section"><L as="figure" className="public-film-feature"><CinematicVideo /><L as="figcaption">Renewable energy in motion</L></L><L as="div"><L as="h2">Planning and equipment, brought together.</L><L as="p">SolarAgent Pro connects system planning with an equipment catalog and project workspace. Compare components, organize your equipment list, and keep track of your project as it develops.</L><L as="p">Our approach begins with practical questions: what you need to power, where the system will operate, and what matters to your budget.</L><Action href="/project-types">Explore your options</Action></L></L><L as="section" className="public-band"><L as="div" className="public-container public-split"><L as="h2">Clarity at every step.</L><L as="div"><L as="p">Equipment specifications, system requirements, and project costs should be easy to review. We help you bring those decisions together before moving forward.</L><Link className="public-text-link" href="/how-we-work">Our process <FiArrowRight /></Link></L></L></L><ExistingWorks /></>}
      {pathname === '/project-types' && <><Intro label="Project types" title="Find the energy system that fits.">Start with your site and energy needs. Explore the available approaches, then take a closer look at the equipment.</Intro><L as="section" className="public-container public-section">{types.map(({ name, description, category, Icon }, i) => <L as="article" className="public-detail-row" key={name}><L as="div" className="public-row-number">0{i + 1}<Icon aria-hidden="true" /></L><L as="h2">{name}</L><L as="div"><L as="p">{description}</L><Link className="public-text-link" href={`/equipments${category ? `?category=${encodeURIComponent(category)}` : ''}`}>Explore equipment <FiArrowRight /></Link></L></L>)}</L><PublicCTA /></>}
      {pathname === '/equipments' && <EquipmentCatalog onCompare={() => setComparison(true)} compareCount={compareCount} onDetails={(id) => router.push(`/products/${id}`)} onAdded={triggerAddAnimation} />}
      {pathname === '/how-we-work' && <HowWeWork />}
      {pathname === '/solar-calculator' && <SolarCalculatorPage />}
      {pathname === '/contact' && <Contact />}
    </PublicMotion></L>
    <SiteFooter portalHref={account} />
    {flyers.map(f => (
      <span
        key={f.id}
        className="equipment-fly-pill"
        aria-hidden="true"
        style={{
          left: f.startX,
          top: f.startY,
          ['--fly-dx' as string]: `${f.dx}px`,
          ['--fly-dy' as string]: `${f.dy}px`,
        }}
      >
        <FiShoppingBag /> +1
      </span>
    ))}
    {toast && (
      <div className="equipment-added-toast" role="status" aria-live="polite">
        <span className="equipment-toast-check"><FiCheck aria-hidden="true" /></span>
        <div>
          <strong>{toast.name}</strong>
          <small>Added to your project equipment list ({cartCount})</small>
        </div>
        <button type="button" onClick={() => { setToast(null); setDrawer(true); }}>
          View list <FiArrowRight aria-hidden="true" />
        </button>
      </div>
    )}
    <ProjectDrawer isOpen={drawer} onClose={() => setDrawer(false)} onOpenCompare={() => { setDrawer(false); setComparison(true); }} />
    {comparison && <ProductComparisonModal onClose={() => setComparison(false)} />}
  </L>;
}
function PublicCTA() { return <L as="section" className="public-container public-cta"><L as="h2">Let’s plan your next step.</L><Action href="/contact">Discuss your project</Action></L>; }

function EquipmentCatalog({ onCompare, compareCount, onDetails, onAdded }: { onCompare: () => void; compareCount: number; onDetails: (id: string) => void; onAdded: (name: string, el?: HTMLElement | null) => void }) {
  const [products, setProducts] = useState<any[]>([]);
  const [categoryDirectory, setCategoryDirectory] = useState<any[]>([]);
  const params = useSearchParams();
  const queryCategory = params.get('category') || '';
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('');
  const [brand, setBrand] = useState('');
  const [availability, setAvailability] = useState('');
  const [sort, setSort] = useState('');
  const [status, setStatus] = useState('loading');
  const [attempt, setAttempt] = useState(0);
  const [notice, setNotice] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [addedIds, setAddedIds] = useState<Record<string, boolean>>({});
  const [cartQtyMap, setCartQtyMap] = useState<Record<string, number>>({});

  useEffect(() => {
    const syncCart = () => {
      const map: Record<string, number> = {};
      for (const item of getProjectCart().items) map[item.product.id] = item.quantity;
      setCartQtyMap(map);
    };
    syncCart();
    window.addEventListener('solaragent:project-updated', syncCart);
    return () => window.removeEventListener('solaragent:project-updated', syncCart);
  }, []);
  useEffect(() => { setCategory(queryCategory); }, [queryCategory]);
  useEffect(() => { let active = true; api<{ categories: any[] }>('/categories').then(data => { if (active) setCategoryDirectory(data.categories || []); }).catch(() => {}); return () => { active = false; }; }, [attempt]);
  useEffect(() => { let active = true; setStatus('loading'); api<{ products: any[] }>('/products').then(data => { if (active) { setProducts(data.products || []); setStatus('ready'); } }).catch(() => { if (active) setStatus('error'); }); return () => { active = false; }; }, [attempt]);
  const categories = [...new Set([...categoryDirectory.map(c => c.name), ...products.map(p => p.category)].filter(Boolean))];
  const brands = [...new Set(products.map(p => p.company_name || p.brand).filter(Boolean))];
  const price = (p: any) => Number(p.discountPrice || p.discount_price || p.price || p.regularPrice || 0);
  const inStock = (p: any) => p.availability !== 'out_of_stock' && p.availability !== 'pre_order' && (p.stock === undefined || p.stock > 0);
  const results = useMemo(() => {
    const filtered = products.filter(p => (!category || p.category?.toLowerCase() === category.toLowerCase()) && (!brand || (p.company_name || p.brand) === brand) && (!availability || (availability === 'in_stock' ? inStock(p) : p.availability === availability)) && [p.name, p.brand, p.model, p.category, p.company_name].filter(Boolean).join(' ').toLowerCase().includes(query.toLowerCase().trim()));
    return sort ? filtered.sort((a, b) => sort === 'asc' ? price(a) - price(b) : price(b) - price(a)) : filtered;
  }, [products, query, category, brand, availability, sort]);
  const activeFilters = [brand, availability, sort].filter(Boolean).length;
  const hasFilters = Boolean(query || category || brand || availability || sort);
  function resetFilters() { setQuery(''); setCategory(''); setBrand(''); setAvailability(''); setSort(''); }
  return <L as="div" className="equipment-page">
    <Intro label="Equipment catalog" title="Equipment for your next project.">Compare specifications, find your components, and build your equipment list.</Intro>
    <L as="section" className="public-container public-section equipment-browser">
      <L as="div" id="categories" className="equipment-category-directory"><L as="div" className="equipment-category-tabs" role="group" aria-label="Equipment categories"><L as="button" type="button" aria-pressed={!category} onClick={() => setCategory('')}>All equipment</L>{categories.map(name => <L as="button" key={name} type="button" aria-pressed={category === name} onClick={() => setCategory(name)}>{name}</L>)}</L></L>
      <L as="div" className="public-catalog-tools"><L as="label" className="public-search"><FiSearch aria-hidden="true" /><L as="input" aria-label="Search equipment" placeholder="Search equipment, model or brand" value={query} onChange={e => setQuery(e.target.value)} /></L><L as="button" type="button" className="public-button public-button-light equipment-filter-toggle" aria-expanded={showFilters} aria-controls="equipment-filters" onClick={() => setShowFilters(!showFilters)}><FiSliders aria-hidden="true" />Filters{activeFilters > 0 && ` (${activeFilters})`}</L><L as="button" type="button" className="public-button public-button-light" onClick={onCompare}>Compare ({compareCount})</L></L>
      <L as="div" id="equipment-filters" className="public-filters equipment-refine" hidden={!showFilters}>
        <L as="label">Brand<L as="select" value={brand} onChange={e => setBrand(e.target.value)}><L as="option" value="">All brands</L>{brands.map(b => <L as="option" key={b}>{b}</L>)}</L></L>
        <L as="label">Availability<L as="select" value={availability} onChange={e => setAvailability(e.target.value)}><L as="option" value="">All equipment</L><L as="option" value="in_stock">In stock</L><L as="option" value="pre_order">Pre-order</L></L></L>
        <L as="label">Sort by<L as="select" value={sort} onChange={e => setSort(e.target.value)}><L as="option" value="">Default</L><L as="option" value="asc">Price: low to high</L><L as="option" value="desc">Price: high to low</L></L></L>
      </L>
      <L as="p" role="status" className="public-notice">{notice}</L>
      {status === 'loading' ? <L as="p" role="status">Loading equipment…</L> : status === 'error' ? <L as="div" role="alert"><L as="p">Equipment is unavailable right now. Please try again.</L><L as="button" className="public-button" onClick={() => setAttempt(attempt + 1)}>Try again</L></L> : <>
        <L as="div" className="equipment-results-heading"><L as="p" className="public-result-count">{results.length} {results.length === 1 ? 'item' : 'items'}{category && ` · ${category}`}</L>{hasFilters && <L as="button" className="public-text-link" onClick={resetFilters}>Clear filters</L>}</L>
        {results.length === 0 && <L as="div" className="equipment-empty"><L as="h2">No equipment found.</L><L as="p">Try another search or reset your filters.</L><L as="button" className="public-button" onClick={resetFilters}>Reset filters</L></L>}
        <L as="div" className="equipment-results">{results.map(p => <L as="article" key={p.id} className="public-equipment-row">
          <L as="div" className="public-equipment-image"><SiteImage src={p.image} alt={p.name} width={72} height={72} loading="lazy" /></L>
          <L as="div" className="equipment-item-copy"><L as="span" className="public-eyebrow">{p.company_name || p.brand || p.category}</L><L as="h2"><Link href={`/products/${p.id}`}>{p.name}</Link></L><L as="p">{[p.model, p.capacity ? `${p.capacity} ${p.capacityUnit || 'W'}` : null, p.category].filter(Boolean).join(' · ')}</L><L as="span" className="equipment-stock">{inStock(p) ? 'In stock' : p.availability === 'pre_order' ? 'Pre-order' : 'Out of stock'}</L></L>
          <L as="div" className="public-equipment-actions"><L as="strong">৳{price(p).toLocaleString()}<L as="small"> / {p.unit || 'unit'}</L></L><L as="button" className={`public-button public-add-btn ${addedIds[p.id] ? 'is-added' : ''}`} disabled={!inStock(p) && p.availability !== 'pre_order'} onClick={(event) => { addToProjectCart(p); setNotice(`${p.name} added to your project.`); setAddedIds(prev => ({ ...prev, [p.id]: true })); onAdded(p.name, event.currentTarget); window.setTimeout(() => setAddedIds(prev => ({ ...prev, [p.id]: false })), 1500); }}>{addedIds[p.id] ? <FiCheck aria-hidden="true" /> : <FiPlus aria-hidden="true" />}{addedIds[p.id] ? 'Added!' : cartQtyMap[p.id] ? `Add more (${cartQtyMap[p.id]} in list)` : 'Add to project'}</L><L as="div"><L as="button" className="public-text-link" onClick={() => onDetails(p.id)}>Details</L><L as="button" className="public-text-link" onClick={() => { const result = addToComparison(p); setNotice(result.added ? `${p.name} added to comparison.` : result.reason || 'Already in comparison.'); }}>Compare</L></L></L>
        </L>)}</L>
      </>}
    </L>
  </L>;
}

function Contact() {
  const [status, setStatus] = useState('');
  const [sending, setSending] = useState(false);
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); const form = event.currentTarget; const data = new FormData(form); setSending(true); setStatus('');
    try { await api('/contact', { method: 'POST', body: JSON.stringify(Object.fromEntries(data)) }); setStatus('Thank you. Your enquiry has been received.'); form.reset(); } catch (error) { setStatus(error instanceof Error ? error.message : 'Unable to send your enquiry. Please try again.'); } finally { setSending(false); }
  }
  return <><Intro label="Contact us" title="Let’s talk about your energy needs.">Tell us where you are, what you need to power, and how we can reach you.</Intro><L as="section" className="public-container public-split public-section public-contact"><L as="div"><FiSun className="public-editorial-icon" /><L as="h2">A clear starting point for your project.</L><L as="p">Use this form for project planning and equipment enquiries. Include your location so your requirements have the right context.</L><L as="p">Already have a project?</L><Link className="public-text-link" href="/customer">Open your project portal <FiArrowRight /></Link></L><L as="form" onSubmit={submit}><L as="label">Full name<L as="input" name="name" autoComplete="name" required maxLength={120} /></L><L as="label">Email address<L as="input" name="email" type="email" autoComplete="email" required maxLength={254} /></L><L as="label">Phone number<L as="input" name="phone" type="tel" autoComplete="tel" required minLength={5} maxLength={30} /></L><L as="label">Project location<L as="input" name="location" autoComplete="address-level2" required maxLength={200} /></L><L as="label">What would you like to discuss?<L as="textarea" name="message" rows={5} required minLength={10} maxLength={2000} /></L><L as="button" className="public-button" disabled={sending}>{sending ? 'Sending…' : 'Send enquiry'}<FiArrowRight /></L>{status && <L as="p" role="status">{status}</L>}</L></L></>;
}
