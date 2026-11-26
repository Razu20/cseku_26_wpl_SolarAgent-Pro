'use client';
/* global HTMLInputElement */

import dynamic from 'next/dynamic';
import { useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react';
import { FiBattery, FiCloud, FiCpu, FiHome, FiPause, FiPlay, FiPlus, FiSun, FiZap } from 'react-icons/fi';
import { Appliance, calculateSimulation, dailyEnergy, type SimulationConfig, type SystemType } from '../lib/solarSimulation';

const ThreeDHouseScene = dynamic(
  () => import('../components/simulation/ThreeDHouseScene').then(module => module.ThreeDHouseScene),
  { ssr: false },
);

const initialAppliances: Appliance[] = [
  { id: 'fan', name: 'Ceiling fan', category: 'Cooling', quantity: 3, watts: 75, hours: 8, start: 18, end: 23, enabled: true },
  { id: 'light', name: 'LED bulb', category: 'Lighting', quantity: 6, watts: 12, hours: 6, start: 18, end: 24, enabled: true },
  { id: 'tv', name: 'Television', category: 'Entertainment', quantity: 1, watts: 100, hours: 5, start: 19, end: 24, enabled: true },
  { id: 'fridge', name: 'Refrigerator', category: 'Kitchen', quantity: 1, watts: 150, hours: 24, start: 0, end: 24, enabled: true, dutyCycle: .35 },
  { id: 'pump', name: 'Water pump', category: 'Utility', quantity: 1, watts: 500, hours: 1, start: 7, end: 8, enabled: true },
];
const presets = { Morning: 8, Midday: 12, Afternoon: 16, Evening: 19, Night: 23 };
const fmt = (n: number, digits = 0) => n.toLocaleString(undefined, { maximumFractionDigits: digits });

export function SimulationPage() {
  const [config, setConfig] = useState<SimulationConfig>({ panelWatts: 450, panelCount: 8, batteryKwh: 5, batterySoc: 65, inverterKw: 3, systemType: 'hybrid', peakSunHours: 5, cloudCover: 15, batteryMinSoc: 20, appliances: initialAppliances });
  const [time, setTime] = useState(12);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(5);
  const [cutaway, setCutaway] = useState(false);
  const [photo, setPhoto] = useState('');
  const [newName, setNewName] = useState('');
  const [roof, setRoof] = useState({ length: 10, width: 7, orientation: 'South', tilt: 15, obstructions: 'Water tank' });
  const photoRef = useRef<HTMLInputElement>(null);
  const result = useMemo(() => calculateSimulation(config, time), [config, time]);
  const dailyLoad = dailyEnergy(config.appliances);
  const pvCapacity = config.panelWatts * config.panelCount / 1000;
  const timeLabel = `${String(Math.floor(time)).padStart(2, '0')}:${String(Math.floor(time % 1 * 60)).padStart(2, '0')}`;

  useEffect(() => {
    if (!playing) return;
    const timer = window.setInterval(() => setTime(current => (current + speed / 60) % 24), 1000);
    return () => window.clearInterval(timer);
  }, [playing, speed]);

  function updateAppliance(id: string) {
    setConfig(current => ({ ...current, appliances: current.appliances.map(a => a.id === id ? { ...a, enabled: !a.enabled } : a) }));
  }
  function updateApplianceQty(id: string, delta: number) {
    setConfig(current => ({
      ...current,
      appliances: current.appliances.map(a => a.id === id ? { ...a, quantity: Math.max(0, Math.min(12, a.quantity + delta)) } : a),
    }));
  }
  function addAppliance() {
    if (!newName.trim()) return;
    setConfig(current => ({ ...current, appliances: [...current.appliances, { id: `custom-${Date.now()}`, name: newName.trim(), category: 'Custom', quantity: 1, watts: 100, hours: 1, start: 18, end: 19, enabled: true }] }));
    setNewName('');
  }
  function loadPhoto(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (file && ['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) setPhoto(URL.createObjectURL(file));
  }

  return (
    <main className="workspace-page simulation-page">
      <div className="page-heading"><div><span className="eyebrow">Engineering playground</span><h1>Solar simulation</h1><p>Explore how sunlight, storage and household demand work together in a Bangladesh-ready residential system.</p></div><span className="role-badge"><FiZap /> Live model · {config.systemType}</span></div>
      <section className="simulation-toolbar panel">
        <div className="simulation-toolbar-group"><span className="control-label">System topology</span><div className="segmented-control">{(['off-grid', 'hybrid', 'grid-connected'] as SystemType[]).map(type => <button key={type} className={config.systemType === type ? 'selected' : ''} onClick={() => setConfig({ ...config, systemType: type })}>{type}</button>)}</div></div>
        <div className="simulation-toolbar-group"><span className="control-label">House view</span><div className="segmented-control"><button className={!cutaway ? 'selected' : ''} onClick={() => setCutaway(false)}>Exterior</button><button className={cutaway ? 'selected' : ''} onClick={() => setCutaway(true)}>Cutaway</button></div></div>
        <div className="simulation-play"><button className="primary-button" onClick={() => setPlaying(!playing)}>{playing ? <FiPause /> : <FiPlay />}{playing ? 'Pause' : 'Play simulation'}</button><select value={speed} onChange={event => setSpeed(Number(event.target.value))} aria-label="Simulation speed">{[1, 5, 15, 60].map(value => <option key={value} value={value}>{value}x speed</option>)}</select></div>
      </section>

      <div className="simulation-layout">
        <section className="panel simulation-stage"><div className="panel-heading"><div><h2>{cutaway ? 'Cutaway electrical view' : 'Residential energy system'}</h2><p>{cutaway ? 'Interior circuits stay synchronized with the exterior system.' : 'Three-quarter view of the same configured home.'}</p></div><span className="pill success">{result.solarPower || result.batteryPower ? 'Energy flowing' : 'System idle'}</span></div>
          <ThreeDHouseScene result={result} panelCount={config.panelCount} cutaway={cutaway} systemType={config.systemType} appliances={config.appliances} />
          <div className="scene-legend"><span><i className="legend-dot dc" /> DC generation</span><span><i className="legend-dot ac" /> AC distribution</span>{config.systemType !== 'grid-connected' && <span><i className="legend-dot battery" /> Battery flow</span>}{config.systemType !== 'off-grid' && <span><i className="legend-dot grid" /> Utility grid</span>}</div>
        </section>
        <aside className="simulation-sidebar">
          <section className="panel"><div className="panel-heading"><div><h2>Live telemetry</h2><p>Values from the simulation engine.</p></div></div><div className="telemetry-grid"><Telemetry icon={<FiSun />} label="Solar generation" value={`${fmt(result.solarPower)} W`} detail={`${fmt(result.irradiance)} W/m² · ${fmt(result.dcVoltage)} V DC`} tone="solar" /><Telemetry icon={<FiZap />} label="Household load" value={`${fmt(result.loadPower)} W`} detail={`${result.activeAppliances.length} active · ${fmt(result.connectedLoad)} W connected`} tone="load" /><Telemetry icon={<FiBattery />} label={config.systemType === 'grid-connected' ? 'Grid exchange' : 'Battery SOC'} value={config.systemType === 'grid-connected' ? (result.exportedPower > 0 ? `+${fmt(result.exportedPower)} W` : `${fmt(result.gridPower)} W`) : `${fmt(result.batterySoc, 1)}%`} detail={config.systemType === 'grid-connected' ? (result.exportedPower > 0 ? 'Exporting to grid' : result.gridPower > 0 ? 'Importing from grid' : 'Balanced') : (result.batteryPower >= 0 ? `Charging ${fmt(result.batteryPower)} W` : `Discharging ${fmt(Math.abs(result.batteryPower))} W`)} tone="battery" /><Telemetry icon={<FiCpu />} label="Inverter output" value={`${fmt(result.acPower)} W`} detail={`${result.efficiency}% efficiency · 230 V / 50 Hz`} tone="inverter" /></div></section>
          <section className="panel"><div className="panel-heading"><div><h2>Appliance circuits</h2><p>Toggle loads or adjust counts to see them update live.</p></div></div><div className="appliance-list">{config.appliances.map(appliance => <div className="appliance-row" key={appliance.id}><button className={`appliance-switch ${appliance.enabled ? 'on' : ''}`} onClick={() => updateAppliance(appliance.id)} aria-label={`Turn ${appliance.name} ${appliance.enabled ? 'off' : 'on'}`}><span /></button><div><strong>{appliance.name}</strong><small>{appliance.quantity} × {appliance.watts} W · {appliance.hours} h/day</small></div><div className="appliance-qty" aria-label={`${appliance.name} quantity`}><button type="button" onClick={() => updateApplianceQty(appliance.id, -1)} aria-label={`Decrease ${appliance.name} count`}>−</button><span>{appliance.quantity}</span><button type="button" onClick={() => updateApplianceQty(appliance.id, 1)} aria-label={`Increase ${appliance.name} count`}>+</button></div><span className={appliance.enabled && appliance.quantity > 0 && result.activeAppliances.some(a => a.id === appliance.id) ? 'pill success' : 'pill'}>{appliance.enabled && appliance.quantity > 0 && result.activeAppliances.some(a => a.id === appliance.id) ? 'ON' : 'OFF'}</span></div>)}</div><div className="add-appliance"><input placeholder="Add custom appliance" value={newName} onChange={event => setNewName(event.target.value)} onKeyDown={event => event.key === 'Enter' && addAppliance()} /><button className="secondary-button" onClick={addAppliance}><FiPlus /> Add</button></div></section>
        </aside>
      </div>

      <section className="simulation-controls panel"><div className="time-control"><div className="control-heading"><div><span className="control-label">Simulation clock</span><strong>{timeLabel}</strong></div><div className="preset-buttons">{Object.entries(presets).map(([label, value]) => <button key={label} onClick={() => setTime(value)}>{label}</button>)}</div></div><input className="time-slider" type="range" min="0" max="23.99" step=".01" value={time} onChange={event => setTime(Number(event.target.value))} aria-label="Time of day" /><div className="slider-labels"><span>00:00</span><span>06:00</span><span>12:00</span><span>18:00</span><span>23:59</span></div></div><div className="environment-controls"><label><FiCloud /> Cloud cover <strong>{config.cloudCover}%</strong><input type="range" min="0" max="100" value={config.cloudCover} onChange={event => setConfig({ ...config, cloudCover: Number(event.target.value) })} /></label><label><FiSun /> Peak sun hours <strong>{config.peakSunHours} h</strong><input type="range" min="3" max="7" step=".5" value={config.peakSunHours} onChange={event => setConfig({ ...config, peakSunHours: Number(event.target.value) })} /></label></div></section>
      <div className="simulation-grid-lower">
        <section className="panel"><div className="panel-heading"><div><h2>System sizing</h2><p>Adjust installation assumptions for this house.</p></div></div><div className="sizing-grid"><Field label="Panel count" value={config.panelCount} suffix="modules" onChange={value => setConfig({ ...config, panelCount: Math.max(1, value) })} /><Field label="Panel wattage" value={config.panelWatts} suffix="Wp" onChange={value => setConfig({ ...config, panelWatts: Math.max(100, value) })} /><Field label="Battery capacity" value={config.batteryKwh} suffix="kWh" onChange={value => setConfig({ ...config, batteryKwh: Math.max(.5, value) })} /><Field label="Inverter rating" value={config.inverterKw} suffix="kW" onChange={value => setConfig({ ...config, inverterKw: Math.max(.5, value) })} /></div><div className="sizing-summary"><span>PV capacity<strong>{pvCapacity.toFixed(2)} kWp</strong></span><span>Daily load<strong>{dailyLoad.toFixed(2)} kWh</strong></span><span>Est. daily PV<strong>{(pvCapacity * config.peakSunHours * .82 * (1 - config.cloudCover / 200)).toFixed(2)} kWh</strong></span></div></section>
        <section className="panel site-form"><div className="panel-heading"><div><h2>Site reference</h2><p>Approximate inputs only; a photo is not a measurement.</p></div></div><label>Rooftop photo<input ref={photoRef} type="file" accept=".jpg,.jpeg,.png,.webp" onChange={loadPhoto} /></label>{photo ? <div className="photo-preview"><img src={photo} alt="Uploaded rooftop reference" /><button className="text-button" onClick={() => { setPhoto(''); if (photoRef.current) photoRef.current.value = ''; }}>Remove photo</button></div> : <button className="photo-drop" onClick={() => photoRef.current?.click()}><FiHome /> Upload JPG, PNG or WEBP</button>}<div className="site-inputs"><Field label="Length" value={roof.length} suffix="m" onChange={value => setRoof({ ...roof, length: value })} /><Field label="Width" value={roof.width} suffix="m" onChange={value => setRoof({ ...roof, width: value })} /><label>Orientation<select value={roof.orientation} onChange={event => setRoof({ ...roof, orientation: event.target.value })}><option>South</option><option>South-east</option><option>South-west</option><option>East</option><option>West</option></select></label><Field label="Tilt" value={roof.tilt} suffix="°" onChange={value => setRoof({ ...roof, tilt: value })} /></div><label>Visible obstructions<input value={roof.obstructions} onChange={event => setRoof({ ...roof, obstructions: event.target.value })} /></label></section>
      </div>
    </main>
  );
}

function Telemetry({ icon, label, value, detail, tone }: { icon: React.ReactNode; label: string; value: string; detail: string; tone: string }) {
  return <div className={`telemetry-card ${tone}`}><span className="telemetry-icon">{icon}</span><span>{label}</span><strong>{value}</strong><small>{detail}</small></div>;
}
function Field({ label, value, suffix, onChange }: { label: string; value: number; suffix: string; onChange: (value: number) => void }) {
  return <label>{label}<span className="input-with-suffix"><input type="number" min="0" value={value} onChange={event => onChange(Number(event.target.value))} /><span>{suffix}</span></span></label>;
}
