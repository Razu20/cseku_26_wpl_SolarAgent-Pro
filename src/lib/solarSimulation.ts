export type SystemType = 'off-grid' | 'hybrid' | 'grid-connected';

export type Appliance = {
  id: string;
  name: string;
  category: string;
  quantity: number;
  watts: number;
  hours: number;
  start: number;
  end: number;
  enabled: boolean;
  dutyCycle?: number;
};

export type SimulationConfig = {
  panelWatts: number;
  panelCount: number;
  batteryKwh: number;
  batterySoc: number;
  inverterKw: number;
  systemType: SystemType;
  peakSunHours: number;
  cloudCover: number;
  batteryMinSoc: number;
  appliances: Appliance[];
};

export type SimulationResult = {
  irradiance: number;
  solarPower: number;
  dcVoltage: number;
  dcCurrent: number;
  loadPower: number;
  connectedLoad: number;
  activeAppliances: Appliance[];
  batterySoc: number;
  batteryPower: number;
  gridPower: number;
  exportedPower: number;
  acPower: number;
  efficiency: number;
};

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

export function isApplianceOn(appliance: Appliance, hour: number) {
  if (!appliance.enabled) return false;
  const inWindow = appliance.start <= appliance.end
    ? hour >= appliance.start && hour < appliance.end
    : hour >= appliance.start || hour < appliance.end;
  return inWindow;
}

export function calculateSimulation(config: SimulationConfig, hour: number, minutesElapsed = 0): SimulationResult {
  const solarAngle = Math.max(0, Math.sin(((hour - 6) / 12) * Math.PI));
  const irradiance = Math.round(1000 * solarAngle * (1 - config.cloudCover / 100));
  const performanceFactor = 0.82;
  const solarPower = Math.round(config.panelWatts * config.panelCount * (irradiance / 1000) * performanceFactor);
  const activeAppliances = config.appliances.filter(appliance => isApplianceOn(appliance, hour));
  const connectedLoad = config.appliances.reduce((sum, appliance) => sum + appliance.quantity * appliance.watts, 0);
  const loadPower = Math.round(activeAppliances.reduce((sum, appliance) => {
    const duty = appliance.dutyCycle ?? 1;
    return sum + appliance.quantity * appliance.watts * duty;
  }, 0));
  const acSolar = Math.round(solarPower * 0.94);
  const deficit = loadPower - acSolar;
  const batteryEnergy = config.batteryKwh * (config.batterySoc / 100);
  const minimumEnergy = config.batteryKwh * (config.batteryMinSoc / 100);
  const stepHours = minutesElapsed / 60;
  let batteryPower = 0;
  let batterySoc = config.batterySoc;
  let gridPower = 0;
  let exportedPower = 0;

  if (config.systemType === 'grid-connected') {
    batteryPower = 0;
    if (deficit < 0) {
      exportedPower = -deficit;
    } else if (deficit > 0) {
      gridPower = deficit;
    }
  } else if (deficit < 0) {
    const chargePower = Math.min(-deficit, config.batteryKwh * 0.5);
    const stored = chargePower * 0.9 * stepHours;
    batteryPower = Math.round(chargePower);
    batterySoc = clamp(batterySoc + (stored / config.batteryKwh) * 100, batterySoc, 100);
    exportedPower = config.systemType === 'off-grid' ? 0 : Math.max(0, -deficit - chargePower);
  } else if (deficit > 0) {
    const available = Math.max(0, batteryEnergy - minimumEnergy);
    const dischargePower = Math.min(deficit, config.batteryKwh * 0.5, stepHours > 0 ? available / stepHours : deficit);
    batteryPower = -Math.round(dischargePower);
    batterySoc = clamp(batterySoc - ((dischargePower * stepHours) / 0.92 / config.batteryKwh) * 100, config.batteryMinSoc, batterySoc);
    const remaining = deficit - dischargePower;
    gridPower = config.systemType === 'off-grid' ? 0 : Math.round(remaining);
  }

  const acPower = Math.min(config.inverterKw * 1000, loadPower, acSolar + Math.max(0, -batteryPower) + gridPower);
  return {
    irradiance,
    solarPower,
    dcVoltage: solarPower ? 380 : 0,
    dcCurrent: solarPower ? Math.round(solarPower / 380) : 0,
    loadPower,
    connectedLoad,
    activeAppliances,
    batterySoc: Math.round(batterySoc * 10) / 10,
    batteryPower,
    gridPower,
    exportedPower,
    acPower,
    efficiency: solarPower ? 94 : 0,
  };
}

export function dailyEnergy(appliances: Appliance[]) {
  return appliances.reduce((sum, appliance) => sum + appliance.quantity * appliance.watts * appliance.hours / 1000, 0);
}
