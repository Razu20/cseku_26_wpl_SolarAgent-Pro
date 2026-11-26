'use client';

import { useMemo, useState } from 'react';
import { FiBattery, FiCheckCircle, FiCpu, FiDownload, FiShield, FiSun, FiZap } from 'react-icons/fi';
import { useLocale } from '../../i18n/LocaleProvider';
import { localizeDigits, type Locale } from '../../i18n/translate';

type BatteryType = 'tubular' | 'lithium';

interface LoadItem {
  id: string;
  name: string;
  watts: number;
  quantity: number;
  unitLabel: string;
}

const DEFAULT_LOADS: LoadItem[] = [
  { id: 'fan', name: 'Ceiling Fan', watts: 75, quantity: 4, unitLabel: 'pcs' },
  { id: 'light', name: 'LED Light', watts: 15, quantity: 6, unitLabel: 'pcs' },
  { id: 'fridge', name: 'Medium Fridge (Inverter)', watts: 150, quantity: 1, unitLabel: 'pcs' },
  { id: 'tv_router', name: 'TV & Wi-Fi Router', watts: 100, quantity: 1, unitLabel: 'set' },
  { id: 'pump', name: 'Water Pump (0.5 HP)', watts: 370, quantity: 0, unitLabel: 'pcs' },
  { id: 'ac', name: 'Inverter AC (1.5 Ton)', watts: 1200, quantity: 0, unitLabel: 'pcs' },
];

function nFmt(n: number, locale: Locale, decimals = 0) {
  const s = n.toLocaleString('en-BD', { maximumFractionDigits: decimals, minimumFractionDigits: decimals });
  return locale === 'bn' ? localizeDigits(s) : s;
}

function getInverterRecommendation(runningLoadW: number) {
  const minRequiredW = runningLoadW * 1.3; // At least 30% headroom per PDF guide
  if (minRequiredW <= 0) return { label: '0 kW', watts: 0, systemVoltage: 12 };
  if (minRequiredW <= 1000) return { label: '1.2 kW – 2 kW', watts: 1500, systemVoltage: 24 };
  if (minRequiredW <= 1600) return { label: '2 kW', watts: 2000, systemVoltage: 24 };
  if (minRequiredW <= 2600) return { label: '3 kW – 3.6 kW', watts: 3200, systemVoltage: 24 };
  if (minRequiredW <= 4500) return { label: '5 kW', watts: 5000, systemVoltage: 48 };
  const kw = Math.ceil(minRequiredW / 1000);
  return { label: `${kw} kW`, watts: kw * 1000, systemVoltage: 48 };
}

function getSetupCostRange(inverterWatts: number, batteryType: BatteryType) {
  if (inverterWatts <= 0) return { min: 0, max: 0 };
  if (inverterWatts <= 1500) {
    return batteryType === 'lithium' ? { min: 85_000, max: 115_000 } : { min: 65_000, max: 90_000 };
  }
  if (inverterWatts <= 3600) {
    return batteryType === 'lithium' ? { min: 195_000, max: 255_000 } : { min: 160_000, max: 220_000 };
  }
  return batteryType === 'lithium' ? { min: 360_000, max: 490_000 } : { min: 320_000, max: 450_000 };
}

export function LoadSetupCalculator() {
  const { locale, t } = useLocale();
  const [loads, setLoads] = useState<LoadItem[]>(DEFAULT_LOADS);
  const [backupHours, setBackupHours] = useState(3);
  const [panelWatts, setPanelWatts] = useState(580);
  const [batteryType, setBatteryType] = useState<BatteryType>('tubular');

  function adjustQty(id: string, delta: number) {
    setLoads(prev =>
      prev.map(item => (item.id === id ? { ...item, quantity: Math.max(0, Math.min(30, item.quantity + delta)) } : item)),
    );
  }

  const calc = useMemo(() => {
    const runningLoadW = loads.reduce((sum, item) => sum + item.quantity * item.watts, 0);
    const inverter = getInverterRecommendation(runningLoadW);
    const panelCount = runningLoadW > 0 ? Math.max(1, Math.ceil(inverter.watts / panelWatts)) : 0;
    const totalSolarW = panelCount * panelWatts;
    const backupEnergyWh = runningLoadW * backupHours;

    // 150Ah 12V tubular ≈ 1800Wh nominal (70% DoD ≈ 1260Wh usable); 24V 100Ah lithium ≈ 2400Wh (85% DoD ≈ 2040Wh usable)
    const tubularCount =
      backupEnergyWh > 0
        ? Math.max(inverter.systemVoltage / 12, Math.ceil(backupEnergyWh / 1260))
        : 0;
    const lithiumCount =
      backupEnergyWh > 0 ? Math.max(1, Math.ceil(backupEnergyWh / 2040)) : 0;

    const costRange = getSetupCostRange(inverter.watts, batteryType);

    return {
      runningLoadW,
      minInverterW: Math.round(runningLoadW * 1.3),
      inverter,
      panelCount,
      totalSolarW,
      backupEnergyWh,
      tubularCount,
      lithiumCount,
      costRange,
    };
  }, [loads, backupHours, panelWatts, batteryType]);

  return (
    <section id="load-calculator" className="public-container calc-section load-calc-section">
      <div className="load-calc-header">
        <div>
          <span className="public-eyebrow">{t('Parallel Load & Setup Calculation')}</span>
          <h2>{t('Appliance Load & Hybrid Setup Calculator')}</h2>
          <p>
            {t('Calculate exact inverter capacity, solar panel count, battery backup, and estimated market setup cost directly from your household appliances.')}
          </p>
        </div>
        <a
          href="/documents/Solar_Wind_Setup_Plan_and_Calculation.pdf"
          target="_blank"
          rel="noopener noreferrer"
          className="public-button public-button-light load-pdf-link"
        >
          <FiDownload aria-hidden="true" /> {t('View Setup Guide PDF')}
        </a>
      </div>

      <div className="load-calc-grid">
        {/* Left: Appliance Load Table & Controls */}
        <div className="calc-card load-calc-card">
          <div className="calc-card-header">
            <FiZap aria-hidden="true" className="calc-card-icon" />
            <div>
              <h2>{t('1. Appliance Load Schedule')}</h2>
              <p>{t('Adjust quantities to match your home or office.')}</p>
            </div>
          </div>

          <div className="load-table-wrap">
            <table className="load-table">
              <thead>
                <tr>
                  <th>{t('Appliance')}</th>
                  <th>{t('Quantity')}</th>
                  <th>{t('Each')}</th>
                  <th>{t('Total (W)')}</th>
                </tr>
              </thead>
              <tbody>
                {loads.map(item => (
                  <tr key={item.id}>
                    <td><strong>{t(item.name)}</strong></td>
                    <td>
                      <div className="appliance-qty">
                        <button
                          type="button"
                          onClick={() => adjustQty(item.id, -1)}
                          aria-label={`${t('Decrease')} ${t(item.name)}`}
                        >
                          −
                        </button>
                        <span>{nFmt(item.quantity, locale)}</span>
                        <button
                          type="button"
                          onClick={() => adjustQty(item.id, 1)}
                          aria-label={`${t('Increase')} ${t(item.name)}`}
                        >
                          +
                        </button>
                      </div>
                    </td>
                    <td>{nFmt(item.watts, locale)}W</td>
                    <td><strong>{nFmt(item.quantity * item.watts, locale)}W</strong></td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <td colSpan={3}><strong>{t('Total Running Load')}</strong></td>
                  <td><strong className="load-total-watts">{nFmt(calc.runningLoadW, locale)} W</strong></td>
                </tr>
              </tfoot>
            </table>
          </div>

          <div className="load-options-grid">
            <label className="calc-field">
              <span className="calc-label">{t('Backup Duration (Hours)')}</span>
              <input
                type="number"
                min={1}
                max={24}
                value={backupHours}
                onChange={e => setBackupHours(Math.max(1, Math.min(24, Number(e.target.value) || 1)))}
                className="load-number-input"
              />
            </label>
            <label className="calc-field">
              <span className="calc-label">{t('Panel Rating (Tier-1)')}</span>
              <select
                value={panelWatts}
                onChange={e => setPanelWatts(Number(e.target.value))}
                className="load-number-input"
              >
                <option value={580}>{nFmt(580, locale)} W (N-Type Mono)</option>
                <option value={600}>{nFmt(600, locale)} W (N-Type Mono)</option>
                <option value={625}>{nFmt(625, locale)} W (N-Type Mono)</option>
              </select>
            </label>
            <div className="calc-field">
              <span className="calc-label">{t('Battery Type')}</span>
              <div className="calc-segment">
                <button
                  type="button"
                  className={`calc-segment-option ${batteryType === 'tubular' ? 'calc-segment-option--active' : ''}`}
                  onClick={() => setBatteryType('tubular')}
                >
                  {t('Tubular 150Ah')}
                </button>
                <button
                  type="button"
                  className={`calc-segment-option ${batteryType === 'lithium' ? 'calc-segment-option--active' : ''}`}
                  onClick={() => setBatteryType('lithium')}
                >
                  {t('LiFePO4 Lithium')}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Right: Live Engineering Calculation Results */}
        <div className="load-results-col">
          <div className="load-formula-cards">
            <div className="calc-result-card calc-result-card--blue">
              <span className="calc-result-icon"><FiCpu /></span>
              <span className="calc-result-label">{t('Inverter Capacity (+30% Margin)')}</span>
              <strong className="calc-result-value">{locale === 'bn' ? localizeDigits(calc.inverter.label) : calc.inverter.label} MPPT</strong>
              <small className="calc-result-note">
                {t('Minimum {0} W required for {1} W load')
                  .replace('{0}', nFmt(calc.minInverterW, locale))
                  .replace('{1}', nFmt(calc.runningLoadW, locale))}
              </small>
            </div>

            <div className="calc-result-card calc-result-card--solar">
              <span className="calc-result-icon"><FiSun /></span>
              <span className="calc-result-label">{t('Solar Panel Sizing')}</span>
              <strong className="calc-result-value">
                {nFmt(calc.panelCount, locale)} × {nFmt(panelWatts, locale)}W = {nFmt(calc.totalSolarW, locale)}W
              </strong>
              <small className="calc-result-note">{t('Matched to inverter capacity (Jinko / Longi / Trina)')}</small>
            </div>

            <div className="calc-result-card calc-result-card--green">
              <span className="calc-result-icon"><FiBattery /></span>
              <span className="calc-result-label">{t('Battery Backup Requirement')}</span>
              <strong className="calc-result-value">
                {nFmt(calc.backupEnergyWh, locale)} Wh ({nFmt(calc.inverter.systemVoltage, locale)}V)
              </strong>
              <small className="calc-result-note">
                {batteryType === 'tubular'
                  ? t('{0} × 150Ah Solar Tubular Battery').replace('{0}', nFmt(calc.tubularCount, locale))
                  : t('{0} × 24V 100Ah LiFePO4 Lithium').replace('{0}', nFmt(calc.lithiumCount, locale))}
              </small>
            </div>

            <div className="calc-result-card calc-result-card--gold">
              <span className="calc-result-icon"><FiShield /></span>
              <span className="calc-result-label">{t('Estimated Complete Setup Cost')}</span>
              <strong className="calc-result-value">
                ৳{nFmt(calc.costRange.min, locale)} – ৳{nFmt(calc.costRange.max, locale)}
              </strong>
              <small className="calc-result-note">{t('Includes panels, MPPT inverter, battery, cables & SPD/MCB protection')}</small>
            </div>
          </div>

          {/* Market Rate Reference Summary */}
          <div className="load-market-card">
            <h3><FiCheckCircle aria-hidden="true" /> {t('Recommended Equipment & Market Rates (BDT)')}</h3>
            <ul>
              <li>
                <span>{t('Solar Panel (Tier-1 580W–625W)')}</span>
                <strong>{locale === 'bn' ? '৳১২,৫০০ – ৳১৪,৫০০ / পিস' : '৳12,500 – ৳14,500 / pc'}</strong>
              </li>
              <li>
                <span>{t('MPPT Hybrid Inverter (Deye / Growatt / Knox)')}</span>
                <strong>{locale === 'bn' ? '১.৫kW: ৳১৮,০০০–২৬,০০০ · ৩kW: ৳২৫,০০০–৬০,০০০' : '1.5kW: ৳18k–26k · 3kW: ৳25k–60k'}</strong>
              </li>
              <li>
                <span>{t('Battery Bank (Tubular 150Ah / LiFePO4 24V)')}</span>
                <strong>{locale === 'bn' ? 'টিউবুলার: ৳২২–২৮k · লিথিয়াম: ৳৫৫–৭৫k' : 'Tubular: ৳22k–28k · Lithium: ৳55k–75k'}</strong>
              </li>
              <li>
                <span>{t('Safety & Cables (DC MCB, SPD, Earthing, Tinned Copper)')}</span>
                <strong>{locale === 'bn' ? '৳৩,৫০০ – ৳৬,৫০০ + কেবল' : '৳3,500 – ৳6,500 + cables'}</strong>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
