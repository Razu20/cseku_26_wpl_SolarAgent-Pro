'use client';

import { useEffect, useRef, useState } from 'react';
import { FiArrowRight, FiBattery, FiCalendar, FiCheckCircle, FiCpu, FiDollarSign, FiHome, FiSun, FiTrendingDown, FiTrendingUp, FiZap } from 'react-icons/fi';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { LocaleLink as Link, useLocale } from '../i18n/LocaleProvider';
import { localizeDigits, type Locale } from '../i18n/translate';
import { LoadSetupCalculator } from '../components/calculator/LoadSetupCalculator';

// ─── Constants ────────────────────────────────────────────────────────────────
const ELECTRICITY_RATE = 10; // BDT per kWh

// ─── Types ────────────────────────────────────────────────────────────────────
type CustomerType = 'residential' | 'commercial';

interface CalcResult {
  monthlyConsumption: number;
  systemSizeKW: number;
  roofAreaSqFt: number;
  installationCost: number;
  monthlySavings: number;
  annualSavings: number;
  roiYears: number;
  monthlyBill: number;
  afterSolarBill: number;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────
function formatBdt(n: number, locale: Locale) {
  const formatted = '৳' + Math.round(n).toLocaleString('en-BD');
  return locale === 'bn' ? localizeDigits(formatted) : formatted;
}
function formatNum(n: number, decimals: number, locale: Locale) {
  const formatted = n.toLocaleString('en-BD', { maximumFractionDigits: decimals, minimumFractionDigits: decimals });
  return locale === 'bn' ? localizeDigits(formatted) : formatted;
}

function calculate(monthlyBill: number): CalcResult {
  const monthlyConsumption = monthlyBill / ELECTRICITY_RATE;
  const systemSizeKW       = monthlyConsumption / 120;
  const roofAreaSqFt       = systemSizeKW * 100;
  const installationCost   = systemSizeKW * 70_000;
  const monthlySavings     = monthlyBill * 0.9;
  const annualSavings      = monthlySavings * 12;
  const roiYears           = installationCost / annualSavings;
  const afterSolarBill     = monthlyBill * 0.1;
  return { monthlyConsumption, systemSizeKW, roofAreaSqFt, installationCost, monthlySavings, annualSavings, roiYears, monthlyBill, afterSolarBill };
}

// ─── Animated counter hook ───────────────────────────────────────────────────
function useCountUp(target: number, duration = 900) {
  const [value, setValue] = useState(0);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    const start = performance.now();
    const from  = 0;

    function tick(now: number) {
      const elapsed  = now - start;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setValue(from + (target - from) * eased);
      if (progress < 1) rafRef.current = window.requestAnimationFrame(tick);
    }

    rafRef.current = window.requestAnimationFrame(tick);
    return () => { if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current); };
  }, [target, duration]);

  return value;
}

// ─── Result card ─────────────────────────────────────────────────────────────
interface ResultCardProps {
  icon: React.ReactNode;
  label: string;
  rawValue: number;
  format: (n: number) => string;
  accent?: 'solar' | 'green' | 'blue' | 'gold';
  note?: string;
}
function ResultCard({ icon, label, rawValue, format, accent = 'blue', note }: ResultCardProps) {
  const animated = useCountUp(rawValue);
  return (
    <div className={`calc-result-card calc-result-card--${accent}`}>
      <span className="calc-result-icon">{icon}</span>
      <span className="calc-result-label">{label}</span>
      <strong className="calc-result-value">{format(animated)}</strong>
      {note && <small className="calc-result-note">{note}</small>}
    </div>
  );
}

// ─── Custom tooltip for the chart ────────────────────────────────────────────
function ChartTooltip({ active, payload, label, locale }: { active?: boolean; payload?: { value: number; name: string }[]; label?: string; locale: Locale }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="calc-chart-tooltip">
      <strong>{label}</strong>
      {payload.map((entry, i) => (
        <span key={i}>
          {entry.name}: <b>{formatBdt(entry.value, locale)}</b>
        </span>
      ))}
    </div>
  );
}

// ─── Main page ────────────────────────────────────────────────────────────────
export function SolarCalculatorPage() {
  const { locale, t } = useLocale();
  const [bill, setBill]         = useState('');
  const [type, setType]         = useState<CustomerType>('residential');
  const [result, setResult]     = useState<CalcResult | null>(null);
  const [error, setError]       = useState('');
  const [submitted, setSubmitted] = useState(false);
  const resultsRef = useRef<HTMLDivElement>(null);

  function handleCalculate(event: React.FormEvent) {
    event.preventDefault();
    setSubmitted(true);
    const n = Number(bill);
    if (!bill.trim() || isNaN(n) || n <= 0) {
      setError('Please enter a valid monthly bill amount greater than zero.');
      setResult(null);
      return;
    }
    setError('');
    setResult(calculate(n));
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
    });
  }

  function handleReset() {
    setBill('');
    setType('residential');
    setResult(null);
    setError('');
    setSubmitted(false);
  }

  const chartData = result
    ? [
        { name: t('Before Solar'), bill: result.monthlyBill, fill: '#dc2626' },
        { name: t('After Solar'),  bill: result.afterSolarBill, fill: '#16a34a' },
      ]
    : [];

  const hasError = submitted && error;
  const kwhUnit = t('kWh');
  const kwUnit = t('kW');
  const sqftUnit = t('sq ft');
  const yearsUnit = t('years');

  return (
    <div className="public-site">
      {/* ── Hero intro ── */}
      <section className="calc-hero public-container">
        <span className="public-eyebrow">{t('Free Estimation Tool')}</span>
        <h1>{t('Solar ROI Calculator')}</h1>
        <p>
          {t('Find out how much solar can save you. Enter your monthly electricity bill and get an instant estimate of system size, installation cost, and payback period — tailored for Bangladesh households and businesses.')}
        </p>
        <div className="calc-mode-jumps">
          <a href="#bill-calculator" className="calc-jump-pill">{t('1. Calculate by Monthly Bill (ROI)')}</a>
          <a href="#load-calculator" className="calc-jump-pill">{t('2. Calculate by Appliance Load (Setup Plan)')}</a>
        </div>
      </section>

      {/* ── Calculator card ── */}
      <section id="bill-calculator" className="public-container calc-section">
        <div className="calc-card">
          <div className="calc-card-header">
            <FiSun aria-hidden="true" className="calc-card-icon" />
            <div>
              <h2>{t('Your Solar Estimate')}</h2>
              <p>{t('Takes less than 30 seconds.')}</p>
            </div>
          </div>

          <form className="calc-form" onSubmit={handleCalculate} noValidate>
            {/* Bill input */}
            <div className="calc-field">
              <label htmlFor="calc-bill">
                {t('Monthly Electricity Bill')}
                <span className="calc-required" aria-hidden="true">*</span>
              </label>
              <div className={`calc-input-wrap ${hasError ? 'calc-input-wrap--error' : ''}`}>
                <span className="calc-input-prefix">৳</span>
                <input
                  id="calc-bill"
                  type="number"
                  inputMode="numeric"
                  min="1"
                  step="1"
                  placeholder={t('e.g. 3000')}
                  value={bill}
                  aria-describedby="calc-bill-hint calc-bill-error"
                  aria-invalid={hasError ? 'true' : 'false'}
                  onChange={e => { setBill(e.target.value); if (submitted) setError(''); }}
                />
                <span className="calc-input-suffix">{t('BDT / month')}</span>
              </div>
              <small id="calc-bill-hint" className="calc-hint">
                {t('Check your latest BPDB, DESCO, or NESCO bill for the total amount.')}
              </small>
              {hasError && (
                <span id="calc-bill-error" role="alert" className="calc-error">{t(error)}</span>
              )}
            </div>

            {/* Customer type */}
            <div className="calc-field">
              <span className="calc-label">{t('Customer Type')}</span>
              <div className="calc-segment" role="radiogroup" aria-label={t('Customer Type')}>
                {(['residential', 'commercial'] as CustomerType[]).map(opt => (
                  <label key={opt} className={`calc-segment-option ${type === opt ? 'calc-segment-option--active' : ''}`}>
                    <input
                      type="radio"
                      name="customer-type"
                      value={opt}
                      checked={type === opt}
                      onChange={() => setType(opt)}
                      className="calc-sr-only"
                    />
                    {opt === 'residential' ? <FiHome aria-hidden="true" /> : <FiCpu aria-hidden="true" />}
                    {t(opt === 'residential' ? 'Residential' : 'Commercial')}
                  </label>
                ))}
              </div>
              <small className="calc-hint">
                {type === 'residential'
                  ? t('Standard residential tariff at ৳10 / kWh assumed.')
                  : t('Commercial systems often achieve faster payback due to higher daytime usage.')}
              </small>
            </div>

            <div className="calc-form-actions">
              <button type="submit" className="public-button calc-submit">
                <FiZap aria-hidden="true" /> {t('Calculate my savings')}
              </button>
              {result && (
                <button type="button" className="calc-reset" onClick={handleReset}>
                  {t('Reset')}
                </button>
              )}
            </div>
          </form>
        </div>
      </section>

      {/* ── Results ── */}
      {result && (
        <div ref={resultsRef} className="calc-results-wrapper public-container">
          {/* Summary banner */}
          <div className="calc-banner">
            <FiCheckCircle aria-hidden="true" />
            <span>
              {t('Your estimate is ready. A {0} kW system can reduce your monthly bill from {1} to {2}.')
                .replace('{0}', formatNum(result.systemSizeKW, 1, locale))
                .replace('{1}', formatBdt(result.monthlyBill, locale))
                .replace('{2}', formatBdt(result.afterSolarBill, locale))}
            </span>
          </div>

          {/* Result grid (8 cards = 2x4 grid) */}
          <div className="calc-results-grid">
            <ResultCard
              icon={<FiZap />}
              label={t('Monthly Consumption')}
              rawValue={result.monthlyConsumption}
              format={n => `${formatNum(n, 1, locale)} ${kwhUnit}`}
              accent="blue"
              note={t('Based on ৳10 per kWh tariff')}
            />
            <ResultCard
              icon={<FiSun />}
              label={t('Recommended System Size')}
              rawValue={result.systemSizeKW}
              format={n => `${formatNum(n, 2, locale)} ${kwUnit}`}
              accent="solar"
              note={t('Grid-tied / hybrid configuration')}
            />
            <ResultCard
              icon={<FiHome />}
              label={t('Required Roof Space')}
              rawValue={result.roofAreaSqFt}
              format={n => `${formatNum(n, 0, locale)} ${sqftUnit}`}
              accent="blue"
              note={t('Approximate shadow-free area needed')}
            />
            <ResultCard
              icon={<FiBattery />}
              label={t('Estimated Installation Cost')}
              rawValue={result.installationCost}
              format={n => formatBdt(n, locale)}
              accent="gold"
              note={t('Includes panels, inverter & labour')}
            />
            <ResultCard
              icon={<FiDollarSign />}
              label={t('New Monthly Bill (After Solar)')}
              rawValue={result.afterSolarBill}
              format={n => formatBdt(n, locale)}
              accent="blue"
              note={t('Down from {0} / month').replace('{0}', formatBdt(result.monthlyBill, locale))}
            />
            <ResultCard
              icon={<FiTrendingDown />}
              label={t('Estimated Monthly Savings')}
              rawValue={result.monthlySavings}
              format={n => formatBdt(n, locale)}
              accent="green"
              note={t('~90% bill reduction')}
            />
            <ResultCard
              icon={<FiTrendingUp />}
              label={t('Estimated Annual Savings')}
              rawValue={result.annualSavings}
              format={n => formatBdt(n, locale)}
              accent="green"
              note={t('Compounding over system lifetime')}
            />
            <ResultCard
              icon={<FiCalendar />}
              label={t('ROI / Payback Period')}
              rawValue={result.roiYears}
              format={n => `${formatNum(n, 1, locale)} ${yearsUnit}`}
              accent="solar"
              note={t('Typical systems last 25+ years')}
            />
          </div>

          {/* Chart */}
          <div className="calc-chart-card">
            <h3>{t('Monthly Bill: Before vs. After Solar')}</h3>
            <p>{t('See the dramatic difference solar generation makes on your monthly electricity spend.')}</p>
            <div className="calc-chart-wrap">
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={chartData} barCategoryGap="40%" barGap={12}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis dataKey="name" tick={{ fill: '#475569', fontSize: 13, fontWeight: 600 }} axisLine={false} tickLine={false} />
                  <YAxis
                    tickFormatter={v => {
                      const lbl = `৳${(v / 1000).toFixed(0)}k`;
                      return locale === 'bn' ? localizeDigits(`৳${(v / 1000).toFixed(0)} হাজার`) : lbl;
                    }}
                    tick={{ fill: '#94a3b8', fontSize: 12 }}
                    axisLine={false}
                    tickLine={false}
                    width={64}
                  />
                  <Tooltip content={<ChartTooltip locale={locale} />} cursor={{ fill: 'rgba(37,99,235,0.06)' }} />
                  <Legend
                    formatter={value => <span style={{ color: '#475569', fontSize: 13 }}>{value}</span>}
                    iconType="circle"
                    iconSize={9}
                  />
                  <Bar dataKey="bill" name={t('Monthly Bill (BDT)')} radius={[6, 6, 0, 0]}>
                    {chartData.map((entry, index) => (
                      <Cell key={index} fill={entry.fill} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="calc-chart-legend">
              <span><i className="calc-dot" style={{ background: '#dc2626' }} />{t('Before solar — full grid cost')}</span>
              <span><i className="calc-dot" style={{ background: '#16a34a' }} />{t('After solar — residual grid draw (10%)')}</span>
            </div>
          </div>

          {/* CTA */}
          <div className="calc-cta-card">
            <div className="calc-cta-copy">
              <h2>{t('Ready for a Detailed Solar Proposal?')}</h2>
              <p>
                {t('This calculator provides an estimate. Contact us for a site survey and an exact quotation — including shading analysis, actual panel layout, and financing options.')}
              </p>
            </div>
            <div className="calc-cta-actions">
              <Link href="/contact" className="public-button">
                {t('Request Free Survey')} <FiArrowRight aria-hidden="true" />
              </Link>
              <Link href="/contact" className="public-button calc-cta-secondary">
                {t('Get Quotation')} <FiArrowRight aria-hidden="true" />
              </Link>
            </div>
          </div>

          {/* Assumptions footnote */}
          <p className="calc-disclaimer">
            <strong>{t('Assumptions:')}</strong>{' '}
            {t('Electricity rate ৳10/kWh · 120 kWh/month per kW capacity · 100 sq ft roof area per kW · ৳70,000/kW installed cost · 90% bill offset. Actual results vary by location, shading, usage patterns, and equipment selection. Values are indicative only — always obtain a professional site survey.')}
          </p>
        </div>
      )}

      {/* ── Parallel Appliance Load & Setup Calculator (from Setup Plan PDF) ── */}
      <LoadSetupCalculator />

      {/* ── Why choose solar band ── */}
      <section className="public-band calc-why-band">
        <div className="public-container">
          <span className="public-eyebrow">{t('Why go solar in Bangladesh?')}</span>
          <h2>{t('The numbers make sense.')}</h2>
          <div className="calc-why-grid">
            {[
              { Icon: FiSun,       title: '5+ peak sun hours',      body: 'Bangladesh receives excellent solar irradiance, among the highest in South Asia, making rooftop PV highly productive.' },
              { Icon: FiZap,       title: 'Rising electricity costs', body: 'Grid tariffs have increased significantly in recent years. Solar locks in your energy cost for 25+ years.' },
              { Icon: FiBattery,   title: 'Reliable backup power',   body: 'Battery-backed hybrid systems keep your home powered through load-shedding and grid outages.' },
              { Icon: FiCalendar,  title: 'Short payback period',    body: 'Most residential systems in Bangladesh pay back within 4–7 years, then generate free energy for two more decades.' },
            ].map(({ Icon, title, body }) => (
              <article key={title} className="calc-why-card">
                <Icon aria-hidden="true" className="calc-why-icon" />
                <h3>{t(title)}</h3>
                <p>{t(body)}</p>
              </article>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
