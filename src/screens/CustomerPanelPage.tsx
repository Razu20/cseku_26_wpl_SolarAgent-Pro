
import { LocaleElement as L } from '../i18n/LocaleProvider';
import { getSiteIssue, getLoadIssue, type PlannerIssue } from '../lib/customerPlanner';
/* global Event */
import { LocaleLink as Link } from '../i18n/LocaleProvider';
import { ProjectFeedback } from '../components/ProjectFeedback';
import { FiZap, FiPackage, FiStar, FiTool, FiUser, FiRefreshCw, FiFileText, FiCreditCard, FiDollarSign, FiMessageSquare, FiPhone, FiShield, FiSun, FiWind, FiGitMerge, FiArrowRight, FiArrowLeft, FiCloud, FiPlus, FiTrash2, FiX } from 'react-icons/fi';
import { useEffect, useState, useMemo, useRef } from 'react';
import { useSearchParams } from 'next/navigation';
import { api } from '../lib/api';
import {
  BANGLADESH_DIVISIONS,
  getDistrictsByDivision,
  getUpazilas,
} from '../data/bangladeshLocations';
import { ChatbotWidget } from '../components/ChatbotWidget';
import { InstallationDocumentModal } from '../components/InstallationDocumentModal';
import { PackageCustomizerModal } from '../components/PackageCustomizerModal';

type ProjectType = 'solar' | 'wind' | 'hybrid';
type SystemType = 'on-grid' | 'off-grid' | 'hybrid-grid';
const CUSTOMER_PAGE_SIZE = 10;

function CustomerPagination({ page, total, onChange }: { page: number; total: number; onChange: (page: number) => void }) {
  const pageCount = Math.max(1, Math.ceil(total / CUSTOMER_PAGE_SIZE));
  if (pageCount <= 1) return null;
  return (
    <L as="div" className="customer-pagination">
      <L as="span">Showing {(page - 1) * CUSTOMER_PAGE_SIZE + 1}-{Math.min(page * CUSTOMER_PAGE_SIZE, total)} of {total}</L>
      <L as="div">
        <L as="button" type="button" disabled={page === 1} onClick={() => onChange(page - 1)}>Previous</L>
        <L as="strong">Page {page} of {pageCount}</L>
        <L as="button" type="button" disabled={page === pageCount} onClick={() => onChange(page + 1)}>Next</L>
      </L>
    </L>
  );
}

interface Appliance {
  id: string;
  name: string;
  category: string;
  ratedPowerW: number;
  defaultHours: string;
  surgePowerW?: number;
}

interface Selection {
  applianceId: string;
  name?: string;
  category?: string;
  ratedPowerW?: number;
  surgePowerW?: number;
  quantity: number;
  dailyHours: number;
}

interface WeatherInfo {
  temperatureC: number;
  relativeHumidity: number;
  windSpeedKmh: number;
  windDirectionDeg: number;
  windGustsKmh?: number;
  cloudCoverPercent: number;
  timestamp: string;
  dataSource: string;
  solarPlanningBenchmark: {
    peakSunHoursPerDay: number;
    standardPerformanceRatio: number;
    note: string;
  };
  windPlanningBenchmark: {
    averageAnnualWindKmh: number;
    note: string;
  };
  disclaimer: string;
}

export function CustomerPanelPage() {
  const searchParams = useSearchParams();
  const paymentStatusParam = searchParams.get('payment');
  const tranIdParam = searchParams.get('tran_id');

  // Navigation tab: 'request' | 'orders' | 'packages' | 'support' | 'profile'
  const [activeTab, setActiveTab] = useState<'request' | 'orders' | 'packages' | 'support' | 'profile'>(() => { const hash = typeof window === 'undefined' ? '' : window.location.hash.slice(1); return ['orders', 'packages', 'support', 'profile'].includes(hash) ? hash as 'orders' | 'packages' | 'support' | 'profile' : 'request'; });

  const [projectType, setProjectType] = useState<ProjectType>('solar');

  // Three steps: site and weather, energy needs, then system and checkout.
  const [wizardStep, setWizardStep] = useState<number>(1);

  // Catalogs
  const [appliancesCatalog, setAppliancesCatalog] = useState<Appliance[]>([]);
  const [productsCatalog, setProductsCatalog] = useState<any[]>([]);
  const [packagesCatalog, setPackagesCatalog] = useState<any[]>([]);
  const [ordersList, setOrdersList] = useState<any[]>([]);
  const [customerPage, setCustomerPage] = useState(1);

  // User Profile
  const [storedUser] = useState(() => {
    if (typeof window === 'undefined') return null;
    try { return JSON.parse(localStorage.getItem('solaragent.user') || 'null'); } catch { return null; }
  });
  const [userProfile, setUserProfile] = useState({
    fullName: storedUser?.fullName || '',
    contactNumber: storedUser?.contactNumber || '',
    email: storedUser?.email || '',
    division: storedUser?.division || 'Dhaka',
    district: storedUser?.district || 'Dhaka',
    upazila: storedUser?.upazila || 'Gulshan',
    village: storedUser?.village || '',
  });

  // Wizard Form State
  const [location, setLocation] = useState({
    division: storedUser?.division || 'Dhaka',
    district: storedUser?.district || 'Dhaka',
    upazila: storedUser?.upazila || 'Gulshan',
    village: storedUser?.village || '',
  });

  const [configuration, setConfiguration] = useState({
    system: 'on-grid' as SystemType,
    locationType: 'urban' as 'urban' | 'rural' | 'city',
    rooftopType: 'concrete' as 'concrete' | 'metal' | 'tile' | 'other',
    rooftopAreaSqFt: '500',
    towerHeightM: '18',
    terrainType: 'plain' as 'open_coastal' | 'plain' | 'suburban' | 'obstructed',
  });

  const [selections, setSelections] = useState<Selection[]>([]);
  const [customAppliance, setCustomAppliance] = useState({ name: '', category: 'Custom', ratedPowerW: 100, surgePowerW: 150, quantity: 1, dailyHours: 4 });
  const [showCustomForm, setShowCustomForm] = useState(false);
  const [plannerIssue, setPlannerIssue] = useState<PlannerIssue | null>(null);
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [catalogErrors, setCatalogErrors] = useState<string[]>([]);
  const catalogRequest = useRef(0);

  // Weather data
  const [weather, setWeather] = useState<WeatherInfo | null>(null);
  const [weatherLoading, setWeatherLoading] = useState(false);
  const [weatherError, setWeatherError] = useState('');
  const weatherRequest = useRef(0);

  // Selected equipment overrides
  const [selectedPanelId, setSelectedPanelId] = useState<string>('');
  const [selectedInverterId, setSelectedInverterId] = useState<string>('');
  const [selectedBatteryId, setSelectedBatteryId] = useState<string>('');
  const [selectedTurbineId, setSelectedTurbineId] = useState<string>('');

  // Engineering Estimate
  const [estimate, setEstimate] = useState<any | null>(null);
  const [calcLoading, setCalcLoading] = useState(false);
  const calculationVersion = useRef(0);
  const [estimateError, setEstimateError] = useState('');
  const [estimateAttempt, setEstimateAttempt] = useState(0);
  const orderPending = useRef(false);
  const checkoutAttempt = useRef<{ signature: string; order: any } | null>(null);
  const [errorMessage, setErrorMessage] = useState('');
  const [successNotice, setSuccessNotice] = useState('');
  useEffect(() => {
    if (errorMessage) document.querySelector('.customer-inline-notice.is-error')?.scrollIntoView({ block: 'center', behavior: 'auto' });
  }, [errorMessage]);

  // Confirmation & Checkout
  const [confirmedTerms, setConfirmedTerms] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<'sslcommerz' | 'cod'>('cod');
  const [submittingOrder, setSubmittingOrder] = useState(false);
  const [editingContact, setEditingContact] = useState(false);

  // Modals
  const [viewingOrderDoc, setViewingOrderDoc] = useState<any | null>(null);
  const [customizingPackage, setCustomizingPackage] = useState<any | null>(null);

  useEffect(() => {
    setCustomerPage(1);
  }, [activeTab]);

  const pagedCustomerOrders = ordersList.slice((customerPage - 1) * CUSTOMER_PAGE_SIZE, customerPage * CUSTOMER_PAGE_SIZE);
  const pagedCustomerPackages = packagesCatalog.slice((customerPage - 1) * CUSTOMER_PAGE_SIZE, customerPage * CUSTOMER_PAGE_SIZE);

  async function loadCatalogs() {
    const request = ++catalogRequest.current;
    setCatalogLoading(true); setCatalogErrors([]);
    const results = await Promise.allSettled([
      api<{ appliances: Appliance[] }>('/renewable/appliances'),
      api<{ products: any[] }>('/renewable/products'),
      api<{ packages: any[] }>('/renewable/packages'),
    ]);
    if (request !== catalogRequest.current) return;
    const errors: string[] = [];
    const [appliances, products, packages] = results;
    if (appliances.status === 'fulfilled') setAppliancesCatalog(appliances.value.appliances || []);
    else errors.push('The appliance list could not load. You can still add a custom appliance.');
    if (products.status === 'fulfilled') setProductsCatalog(products.value.products || []);
    else errors.push('Equipment options could not load. Retry to choose specific equipment.');
    if (packages.status === 'fulfilled') setPackagesCatalog(packages.value.packages || []);
    else errors.push('System packages could not load.');
    setCatalogErrors(errors); setCatalogLoading(false);
  }
  useEffect(() => {
    void loadCatalogs(); void loadUserOrders();
    if (paymentStatusParam === 'success') { setSuccessNotice('Payment confirmed. View your project in Orders.'); setActiveTab('orders'); }
    else if (paymentStatusParam === 'failed') setErrorMessage('Payment did not complete. Open Orders to review your project.');
    return () => { catalogRequest.current += 1; };
  }, []);

  useEffect(() => {
    if (productsCatalog.length === 0) return;
    const rawPendingProject = localStorage.getItem('solaragent.pending_project');
    if (!rawPendingProject) return;

    try {
      const pendingProject = JSON.parse(rawPendingProject) as {
        projectType?: ProjectType;
        items?: Array<{ product?: { id?: string; category?: string } }>;
      };
      const pendingItems = pendingProject.items || [];
      const findProductId = (terms: string[]) => {
        const item = pendingItems.find((entry) => terms.some((term) => (entry.product?.category || '').toLowerCase().includes(term)));
        return item?.product?.id || '';
      };

      setProjectType(pendingProject.projectType || 'solar');
      setSelectedPanelId(findProductId(['panel', 'module', 'solar']));
      setSelectedInverterId(findProductId(['inverter']));
      setSelectedBatteryId(findProductId(['battery', 'storage']));
      setSelectedTurbineId(findProductId(['wind', 'turbine']));
      setWizardStep(getSiteIssue(location, pendingProject.projectType || 'solar', configuration.rooftopAreaSqFt) ? 1 : getLoadIssue(selections) ? 2 : 3);
      setSuccessNotice('Equipment imported. Complete your site and appliance details, then calculate your estimate.');
      localStorage.removeItem('solaragent.pending_project');
    } catch (error) {
      console.error('Failed to sync pending equipment builder configuration:', error);
      localStorage.removeItem('solaragent.pending_project');
    }
  }, [productsCatalog.length]);

  async function loadUserOrders() {
    try {
      const res = await api<{ orders: any[] }>('/renewable/orders');
      setOrdersList(res.orders);
    } catch {
      // ignore
    }
  }

  // Location selector helpers
  const availableDistricts = useMemo(() => getDistrictsByDivision(location.division), [location.division]);
  const availableUpazilas = useMemo(() => getUpazilas(location.district), [location.district]);

  function onDivisionChange(div: string) {
    setLocation({ ...location, division: div, district: '', upazila: '' });
  }

  function onDistrictChange(dist: string) {
    setLocation({ ...location, district: dist, upazila: '' });
  }

  async function loadWeather() {
    if (!location.district) return;
    const request = ++weatherRequest.current;
    setWeatherLoading(true); setWeatherError('');
    try {
      const result = await api<{ weather: WeatherInfo }>(`/renewable/weather?district=${encodeURIComponent(location.district)}&division=${encodeURIComponent(location.division)}`);
      if (request === weatherRequest.current) setWeather(result.weather);
    } catch {
      if (request === weatherRequest.current) { setWeather(null); setWeatherError('Live weather is unavailable. You can continue with regional planning data.'); }
    } finally { if (request === weatherRequest.current) setWeatherLoading(false); }
  }

  useEffect(() => {
    const update = () => { const hash = window.location.hash.slice(1); setActiveTab(['orders', 'packages', 'support', 'profile'].includes(hash) ? hash as 'orders' | 'packages' | 'support' | 'profile' : 'request'); };
    window.addEventListener('hashchange', update); window.addEventListener('popstate', update);
    return () => { window.removeEventListener('hashchange', update); window.removeEventListener('popstate', update); };
  }, []);
  useEffect(() => {
    const hash = activeTab === 'request' ? 'plan' : activeTab;
    if (window.location.hash !== `#${hash}`) window.history.replaceState(null, '', `/customer#${hash}`);
    window.dispatchEvent(new Event('solaragent:customer-tab'));
    if (activeTab === 'orders') void loadUserOrders();
  }, [activeTab]);
  useEffect(() => {
    weatherRequest.current += 1; setWeather(null); setWeatherLoading(false); setWeatherError('');
    const timer = window.setTimeout(() => { if (location.district) void loadWeather(); }, 300);
    return () => { window.clearTimeout(timer); weatherRequest.current += 1; };
  }, [location.district, location.division]);


  function addAppliance(applianceId: string) {
    if (!applianceId) return;
    if (selections.some((s) => s.applianceId === applianceId)) {
      setErrorMessage('This appliance is already in your load schedule. You can adjust its quantity below.');
      return;
    }
    const item = appliancesCatalog.find((a) => a.id === applianceId);
    if (!item) return;

    setSelections([
      ...selections,
      {
        applianceId: item.id,
        name: item.name,
        category: item.category,
        ratedPowerW: item.ratedPowerW,
        surgePowerW: item.surgePowerW || item.ratedPowerW,
        quantity: 1,
        dailyHours: Number(item.defaultHours) || 4,
      },
    ]);
    setErrorMessage('');
  }

  function addCustomApplianceItem() {
    if (!customAppliance.name.trim() || !Number.isFinite(customAppliance.ratedPowerW) || customAppliance.ratedPowerW <= 0 || !Number.isInteger(customAppliance.quantity) || customAppliance.quantity < 1 || customAppliance.quantity > 100 || !Number.isFinite(customAppliance.dailyHours) || customAppliance.dailyHours < 0.1 || customAppliance.dailyHours > 24) {
      setErrorMessage('Enter a name, positive power rating, quantity from 1 to 100, and daily hours from 0.1 to 24.');
      return;
    }
    const customId = `custom-${Date.now()}`;
    setSelections([
      ...selections,
      {
        applianceId: customId,
        name: customAppliance.name,
        category: customAppliance.category,
        ratedPowerW: customAppliance.ratedPowerW,
        surgePowerW: customAppliance.surgePowerW || customAppliance.ratedPowerW,
        quantity: customAppliance.quantity,
        dailyHours: customAppliance.dailyHours,
      },
    ]);
    setCustomAppliance({ name: '', category: 'Custom', ratedPowerW: 100, surgePowerW: 150, quantity: 1, dailyHours: 4 });
    setShowCustomForm(false);
    setErrorMessage('');
  }

  function updateSelection(index: number, patch: Partial<Selection>) {
    setSelections(selections.map((s, idx) => (idx === index ? { ...s, ...patch } : s)));
  }

  function removeSelection(index: number) {
    setSelections(selections.filter((_, idx) => idx !== index));
  }

  // Live Load Calculations
  const loadSummary = useMemo(() => {
    const totalWatts = selections.reduce((sum, s) => sum + (s.ratedPowerW || 50) * s.quantity, 0);
    const dailyKwh = selections.reduce((sum, s) => sum + ((s.ratedPowerW || 50) * s.quantity * s.dailyHours) / 1000, 0);
    const peakDemandKw = Number(((totalWatts * 0.75) / 1000).toFixed(2));
    const maxSurgeW = Math.max(...selections.map((s) => (s.surgePowerW || s.ratedPowerW || 50) * s.quantity), totalWatts * 1.3);

    return {
      totalWatts,
      dailyKwh: Number(dailyKwh.toFixed(2)),
      peakDemandKw,
      maxSurgeW: Math.round(maxSurgeW),
    };
  }, [selections]);

  const siteIssue = getSiteIssue(location, projectType, configuration.rooftopAreaSqFt);
  const loadIssue = getLoadIssue(selections);
  const siteValid = !siteIssue;
  const contactValid = userProfile.fullName.trim().length >= 2 && userProfile.contactNumber.trim().length >= 7;
  const loadsValid = !loadIssue;
  function showPlannerIssue(issue: PlannerIssue) {
    setPlannerIssue(issue); setWizardStep(issue.step);
    window.requestAnimationFrame(() => {
      const field = document.getElementById(issue.field);
      field?.focus();
      field?.scrollIntoView({ block: 'center', behavior: 'auto' });
    });
  }
  function goToStep(step: number) {
    const issue = step > 1 ? siteIssue || (step > 2 ? loadIssue : null) : null;
    if (issue) { showPlannerIssue(issue); return false; }
    setPlannerIssue(null); setErrorMessage(''); setWizardStep(step); return true;
  }
  useEffect(() => { setPlannerIssue(null); }, [location, configuration, selections]);
  useEffect(() => {
    if (activeTab !== 'request') return;
    document.getElementById('customer-planner-heading')?.focus({ preventScroll: true });
    document.querySelector('.customer-planner-steps')?.scrollIntoView({ block: 'start', behavior: 'auto' });
  }, [wizardStep]);

  const calculationPayload = useMemo(() => ({
    type: projectType,
    location,
    configuration: {
      system: configuration.system, locationType: configuration.locationType,
      rooftopType: configuration.rooftopType,
      rooftopAreaSqFt: configuration.rooftopAreaSqFt ? Number(configuration.rooftopAreaSqFt) : undefined,
      towerHeightM: Number(configuration.towerHeightM), terrainType: configuration.terrainType,
    },
    appliances: selections,
    selectedPanelId: selectedPanelId || undefined,
    selectedInverterId: selectedInverterId || undefined,
    selectedBatteryId: selectedBatteryId || undefined,
    selectedTurbineId: selectedTurbineId || undefined,
  }), [projectType, location, configuration, selections, selectedPanelId, selectedInverterId, selectedBatteryId, selectedTurbineId]);

  // Cancel old requests and debounce edits so only the latest valid plan is priced.
  useEffect(() => {
    const version = ++calculationVersion.current;
    setEstimate(null); setConfirmedTerms(false); setEstimateError('');
    if (!siteValid || !loadsValid) { setCalcLoading(false); return; }
    const controller = new AbortController();
    setCalcLoading(true);
    const timer = window.setTimeout(async () => {
      const timeout = window.setTimeout(() => controller.abort(), 30_000);
      try {
        const result = await api<{ estimate: any }>('/renewable/estimate', { method: 'POST', body: JSON.stringify(calculationPayload), signal: controller.signal });
        if (version === calculationVersion.current && !controller.signal.aborted) setEstimate(result.estimate);
      } catch (reason) {
        if (version === calculationVersion.current) setEstimateError(controller.signal.aborted ? 'The estimate took too long. Please try again.' : reason instanceof Error ? reason.message : 'Unable to update the estimate. Please try again.');
      } finally {
        window.clearTimeout(timeout);
        if (version === calculationVersion.current) setCalcLoading(false);
      }
    }, 450);
    return () => { calculationVersion.current += 1; window.clearTimeout(timer); controller.abort(); };
  }, [calculationPayload, siteValid, loadsValid, estimateAttempt]);

  // Order Submission
  async function submitProjectOrder() {
    if (orderPending.current || !goToStep(3)) return;
    if (!contactValid) { setEditingContact(true); showPlannerIssue({ step: 3, field: userProfile.fullName.trim().length < 2 ? 'planner-customer-name' : 'planner-customer-phone', message: 'Add your name and phone number in the order summary before placing an order.' }); return; }
    if (!estimate) { showPlannerIssue({ step: 3, field: 'planner-estimate-status', message: calcLoading ? 'Your estimate is updating. Please wait a moment.' : 'An up-to-date estimate is required. Retry the automatic estimate below.' }); return; }
    if (!confirmedTerms) { showPlannerIssue({ step: 3, field: 'planner-consent', message: 'Confirm that this estimate is subject to site verification before ordering.' }); return; }

    orderPending.current = true; setSubmittingOrder(true);
    setErrorMessage('');

    try {
      const payload = {
        type: projectType,
        location,
        configuration: {
          system: configuration.system,
          locationType: configuration.locationType,
          rooftopType: configuration.rooftopType,
          rooftopAreaSqFt: configuration.rooftopAreaSqFt ? Number(configuration.rooftopAreaSqFt) : undefined,
          towerHeightM: Number(configuration.towerHeightM),
          terrainType: configuration.terrainType,
        },
        appliances: selections,
        selectedPanelId: selectedPanelId || undefined,
        selectedInverterId: selectedInverterId || undefined,
        selectedBatteryId: selectedBatteryId || undefined,
        selectedTurbineId: selectedTurbineId || undefined,
        customerName: userProfile.fullName,
        contactNumber: userProfile.contactNumber,
        email: userProfile.email || undefined,
        address: `${location.village}, ${location.upazila}, ${location.district}`,
        paymentMethod,
      };

      const signature = JSON.stringify(payload);
      let newOrder = checkoutAttempt.current?.signature === signature ? checkoutAttempt.current.order : null;
      if (!newOrder) {
        const res = await api<{ order: any }>('/renewable/requests', { method: 'POST', body: signature });
        newOrder = res.order;
        checkoutAttempt.current = { signature, order: newOrder };
      }
      if (paymentMethod === 'sslcommerz') {
        // Initialize SSLCommerz session
        const initRes = await api<{ gatewayUrl: string }>('/payments/sslcommerz/init', {
          method: 'POST',
          body: JSON.stringify({ orderId: newOrder.id }),
        });
        window.location.href = initRes.gatewayUrl;
        return;
      } else {
        checkoutAttempt.current = null;
        setSuccessNotice(`Order ${newOrder.orderNumber} placed. Track its progress in Orders.`);
        await loadUserOrders();
        setActiveTab('orders');
      }
    } catch (err) {
      setErrorMessage((err as Error).message || 'Could not place order. Please try again.');
    } finally {
      orderPending.current = false; setSubmittingOrder(false);
    }
  }

  // Profile Update
  async function saveProfile() {
    try {
      await api('/auth/me', {
        method: 'PATCH',
        body: JSON.stringify(userProfile),
      });
      localStorage.setItem('solaragent.user', JSON.stringify({ ...storedUser, ...userProfile }));
      setSuccessNotice('Your customer profile and installation location have been updated.');
    } catch (err) {
      setErrorMessage((err as Error).message);
    }
  }

  return (
    <L as="main" className="workspace-page customer-page compact-customer-page">
      <L as="header" className="customer-compact-heading"><L as="div"><L as="span" className="eyebrow">Customer workspace</L><L as="h1">{activeTab === 'request' ? 'Plan your energy system.' : activeTab === 'orders' ? 'Your project orders.' : activeTab === 'packages' ? 'Explore system packages.' : activeTab === 'support' ? 'How can we help?' : 'Your account details.'}</L></L>{activeTab === 'request' && <L as="span">Three steps to your project estimate</L>}</L>
      {(successNotice || errorMessage) && <L as="div" className={`customer-inline-notice${errorMessage ? ' is-error' : ''}`} role={errorMessage ? 'alert' : 'status'}><L as="p">{errorMessage || successNotice}</L><L as="button" type="button" aria-label="Dismiss notification" onClick={() => { setSuccessNotice(''); setErrorMessage(''); }}><FiX aria-hidden="true" /></L></L>}

      {activeTab === 'request' && <L as="div" className="request-flow customer-planner">
        <L as="div" className="customer-energy-switch" role="group" aria-label="Energy source">{([{ id: 'solar', label: 'Solar', Icon: FiSun }, { id: 'wind', label: 'Wind', Icon: FiWind }, { id: 'hybrid', label: 'Hybrid', Icon: FiGitMerge }] as const).map(({ id, label, Icon }) => <L as="button" key={id} type="button" aria-pressed={projectType === id} onClick={() => setProjectType(id)}><Icon aria-hidden="true" />{label}</L>)}<L as="button" className="customer-browse-packages" type="button" onClick={() => setActiveTab('packages')}>Browse packages<FiArrowRight aria-hidden="true" /></L></L>
        <L as="nav" className="customer-planner-steps" aria-label="Project planning steps">{[{ id: 1, label: 'Site & weather' }, { id: 2, label: 'Energy needs' }, { id: 3, label: 'System & checkout' }].map(step => <L as="button" key={step.id} type="button" aria-current={wizardStep === step.id ? 'step' : undefined} onClick={() => goToStep(step.id)}><L as="span">{step.id}</L>{step.label}</L>)}</L>
        {catalogErrors.length > 0 && <L as="div" className="customer-catalog-notice" role="status">{catalogErrors.map(message => <L as="p" key={message}>{message}</L>)}<L as="button" type="button" className="text-button" disabled={catalogLoading} onClick={() => void loadCatalogs()}>{catalogLoading ? 'Loading…' : 'Retry lists'}</L></L>}
        {plannerIssue && <L as="p" className="customer-step-error" role="alert">{plannerIssue.message}</L>}
        {wizardStep === 1 && <L as="section" className="customer-planner-section"><L as="header"><L as="span" className="eyebrow">Step 1 of 3</L><L as="h2" id="customer-planner-heading" tabIndex={-1}>Site & weather</L><L as="p">Set your installation location and available space.</L></L><L as="div" className="customer-compact-fields">
          <L as="label" htmlFor="planner-division">Division<L as="select" id="planner-division" value={location.division} onChange={event => onDivisionChange(event.target.value)} required><L as="option" value="">Select division</L>{BANGLADESH_DIVISIONS.map(division => <L as="option" key={division}>{division}</L>)}</L></L>
          <L as="label" htmlFor="planner-district">District<L as="select" id="planner-district" value={location.district} onChange={event => onDistrictChange(event.target.value)} required disabled={!location.division}><L as="option" value="">Select district</L>{availableDistricts.map(district => <L as="option" key={district.name} value={district.name}>{district.name}</L>)}</L></L>
          <L as="label" htmlFor="planner-upazila">Upazila / Thana<L as="select" id="planner-upazila" value={location.upazila} onChange={event => setLocation({ ...location, upazila: event.target.value })} required disabled={!location.district}><L as="option" value="">Select upazila</L>{availableUpazilas.map(upazila => <L as="option" key={upazila}>{upazila}</L>)}</L></L>
          <L as="label" htmlFor="planner-address">Area / Address<L as="input" id="planner-address" value={location.village} onChange={event => setLocation({ ...location, village: event.target.value })} placeholder="Area, road or village" maxLength={200} required /></L>
          <L as="label" htmlFor="planner-setting">Site setting<L as="select" id="planner-setting" value={configuration.locationType} onChange={event => setConfiguration({ ...configuration, locationType: event.target.value as any })}><L as="option" value="urban">Residential</L><L as="option" value="city">Dense city</L><L as="option" value="rural">Rural / open land</L></L></L>
          {projectType !== 'wind' && <><L as="label" htmlFor="planner-roof">Roof type<L as="select" id="planner-roof" value={configuration.rooftopType} onChange={event => setConfiguration({ ...configuration, rooftopType: event.target.value as any })}><L as="option" value="concrete">Concrete</L><L as="option" value="metal">Metal sheet</L><L as="option" value="tile">Tile</L><L as="option" value="other">Ground / other</L></L></L><L as="label" htmlFor="planner-roof-area">Available roof area (sq ft)<L as="input" id="planner-roof-area" type="number" min="50" max="50000" value={configuration.rooftopAreaSqFt} onChange={event => setConfiguration({ ...configuration, rooftopAreaSqFt: event.target.value })} required /></L></>}
          {projectType !== 'solar' && <><L as="label" htmlFor="planner-tower">Tower height<L as="select" id="planner-tower" value={configuration.towerHeightM} onChange={event => setConfiguration({ ...configuration, towerHeightM: event.target.value })}>{[12,18,24].map(height => <L as="option" value={height} key={height}>{height} m</L>)}</L></L><L as="label" htmlFor="planner-terrain">Terrain<L as="select" id="planner-terrain" value={configuration.terrainType} onChange={event => setConfiguration({ ...configuration, terrainType: event.target.value as any })}><L as="option" value="open_coastal">Coastal / island</L><L as="option" value="plain">Open plain</L><L as="option" value="suburban">Suburban</L><L as="option" value="obstructed">Built-up area</L></L></L></>}
        </L><L as="div" className="customer-weather-inline"><L as="div" className="customer-inline-heading"><L as="h3"><FiCloud aria-hidden="true" />Local weather</L><L as="button" type="button" className="text-button" disabled={weatherLoading || !location.district} onClick={() => void loadWeather()}><FiRefreshCw aria-hidden="true" />{weatherLoading ? 'Loading…' : 'Refresh'}</L></L>{weather ? <><L as="dl"><L as="div"><L as="dt">Temperature</L><L as="dd">{weather.temperatureC}°C</L></L><L as="div"><L as="dt">Wind</L><L as="dd">{weather.windSpeedKmh} km/h</L></L><L as="div"><L as="dt">Cloud cover</L><L as="dd">{weather.cloudCoverPercent}%</L></L></L><L as="small">Current weather is a snapshot. System estimates use regional planning benchmarks.</L></> : <L as="p" role="status">{weatherLoading ? 'Loading local conditions…' : weatherError || 'Choose a district to view local conditions. You can continue without live weather.'}</L>}</L><L as="div" className="customer-planner-actions"><L as="span">Next: appliances and daily use</L><L as="button" type="button" className="primary-button" onClick={() => goToStep(2)}>Continue<FiArrowRight aria-hidden="true" /></L></L></L>}
        {wizardStep === 2 && <L as="section" className="customer-planner-section"><L as="header"><L as="span" className="eyebrow">Step 2 of 3</L><L as="h2" id="customer-planner-heading" tabIndex={-1}>Energy needs</L><L as="p">Add what you want to power and its daily usage.</L></L><L as="div" className="customer-appliance-tools"><L as="label" htmlFor="planner-appliance">Add appliance<L as="select" id="planner-appliance" value="" onChange={event => addAppliance(event.target.value)}><L as="option" value="">{catalogLoading ? 'Loading appliances…' : appliancesCatalog.length ? 'Select an appliance' : 'No catalog appliances — use Custom appliance'}</L>{appliancesCatalog.map(appliance => <L as="option" key={appliance.id} value={appliance.id}>{appliance.name} · {appliance.ratedPowerW} W</L>)}</L></L><L as="button" type="button" className="secondary-button" aria-expanded={showCustomForm} onClick={() => setShowCustomForm(!showCustomForm)}><FiPlus aria-hidden="true" />{showCustomForm ? 'Close custom form' : 'Custom appliance'}</L></L>
          {showCustomForm && <L as="div" className="customer-custom-load"><L as="div" className="customer-compact-fields"><L as="label">Appliance name<L as="input" value={customAppliance.name} onChange={event => setCustomAppliance({ ...customAppliance, name: event.target.value })} maxLength={120} /></L><L as="label">Rated power (W)<L as="input" type="number" min="1" value={customAppliance.ratedPowerW} onChange={event => setCustomAppliance({ ...customAppliance, ratedPowerW: Number(event.target.value) })} /></L><L as="label">Startup power (W)<L as="input" type="number" min="1" value={customAppliance.surgePowerW} onChange={event => setCustomAppliance({ ...customAppliance, surgePowerW: Number(event.target.value) })} /></L><L as="label">Quantity<L as="input" type="number" min="1" max="100" value={customAppliance.quantity} onChange={event => setCustomAppliance({ ...customAppliance, quantity: Number(event.target.value) })} /></L><L as="label">Hours / day<L as="input" type="number" min="0.1" max="24" step="0.1" value={customAppliance.dailyHours} onChange={event => setCustomAppliance({ ...customAppliance, dailyHours: Number(event.target.value) })} /></L></L><L as="button" type="button" className="secondary-button" onClick={addCustomApplianceItem}>Add appliance</L></L>}
          {selections.length === 0 ? <L as="p" className="customer-empty-inline">No appliances selected. Add one to continue.</L> : <L as="div" className="customer-load-rows">{selections.map((selection, index) => <L as="article" key={selection.applianceId}><L as="div"><L as="h3">{selection.name}</L><L as="span">{selection.ratedPowerW} W · {(((selection.ratedPowerW || 0) * selection.quantity * selection.dailyHours) / 1000).toFixed(2)} kWh/day</L></L><L as="label">Quantity<L as="input" id={`planner-quantity-${index}`} aria-label={`Quantity for ${selection.name}`} type="number" min="1" max="100" step="1" value={selection.quantity} onChange={event => updateSelection(index, { quantity: Number(event.target.value) })} /></L><L as="label">Hours / day<L as="input" id={`planner-hours-${index}`} aria-label={`Daily hours for ${selection.name}`} type="number" min="0.1" max="24" step="0.1" value={selection.dailyHours} onChange={event => updateSelection(index, { dailyHours: Number(event.target.value) })} /></L><L as="button" type="button" className="customer-remove-load" aria-label={`Remove ${selection.name}`} onClick={() => removeSelection(index)}><FiTrash2 aria-hidden="true" /></L></L>)}</L>}
          <L as="p" className="customer-live-estimate-note" role="status">{calcLoading ? 'Updating your estimate…' : estimate ? `Estimated total: ৳${Number(estimate.pricing?.finalTotal).toLocaleString()}` : 'Your estimate updates automatically as you edit.'}</L><L as="dl" className="customer-load-summary"><L as="div"><L as="dt">Connected load</L><L as="dd">{loadSummary.totalWatts.toLocaleString()} W</L></L><L as="div"><L as="dt">Daily energy</L><L as="dd">{loadSummary.dailyKwh} kWh</L></L></L><L as="div" className="customer-planner-actions"><L as="button" type="button" className="text-button" onClick={() => setWizardStep(1)}><FiArrowLeft aria-hidden="true" />Back</L><L as="button" type="button" className="primary-button" onClick={() => goToStep(3)}>System & checkout<FiArrowRight aria-hidden="true" /></L></L></L>}
        {wizardStep === 3 && <L as="section" className="customer-planner-section"><L as="header"><L as="span" className="eyebrow">Step 3 of 3</L><L as="h2" id="customer-planner-heading" tabIndex={-1}>System & checkout</L><L as="p">Choose your configuration, calculate the estimate, and place your order.</L></L><L as="div" className="customer-checkout-layout"><L as="div" className="customer-system-options"><L as="label" htmlFor="planner-system">System configuration<L as="select" id="planner-system" value={configuration.system} onChange={event => setConfiguration({ ...configuration, system: event.target.value as SystemType })}><L as="option" value="on-grid">On-grid · connected to utility</L><L as="option" value="off-grid">Off-grid · independent with storage</L><L as="option" value="hybrid-grid">Hybrid grid · utility and battery backup</L></L></L>
          <L as="details" className="customer-planner-details"><L as="summary">Choose equipment (optional)</L><L as="div" className="customer-compact-fields">{projectType !== 'wind' && <L as="label" htmlFor="planner-panel">Solar panel<L as="select" id="planner-panel" value={selectedPanelId} onChange={event => setSelectedPanelId(event.target.value)}><L as="option" value="">Recommended panel</L>{productsCatalog.filter(product => /solar|panel|module/i.test(product.category || '')).map(product => <L as="option" value={product.id} key={product.id}>{product.name}</L>)}</L></L>}<L as="label" htmlFor="planner-inverter">Inverter<L as="select" id="planner-inverter" value={selectedInverterId} onChange={event => setSelectedInverterId(event.target.value)}><L as="option" value="">Recommended inverter</L>{productsCatalog.filter(product => /inverter/i.test(product.category || '')).map(product => <L as="option" value={product.id} key={product.id}>{product.name}</L>)}</L></L>{configuration.system !== 'on-grid' && <L as="label" htmlFor="planner-battery">Battery<L as="select" id="planner-battery" value={selectedBatteryId} onChange={event => setSelectedBatteryId(event.target.value)}><L as="option" value="">Recommended battery</L>{productsCatalog.filter(product => /battery/i.test(product.category || '')).map(product => <L as="option" value={product.id} key={product.id}>{product.name}</L>)}</L></L>}{projectType !== 'solar' && <L as="label" htmlFor="planner-turbine">Wind turbine<L as="select" id="planner-turbine" value={selectedTurbineId} onChange={event => setSelectedTurbineId(event.target.value)}><L as="option" value="">Recommended turbine</L>{productsCatalog.filter(product => /wind|turbine/i.test(product.category || '')).map(product => <L as="option" value={product.id} key={product.id}>{product.name}</L>)}</L></L>}</L></L>
          <L as="div" className="customer-auto-estimate" id="planner-estimate-status" tabIndex={-1} aria-live="polite" aria-busy={calcLoading}><FiRefreshCw aria-hidden="true" className={calcLoading ? 'is-spinning' : ''} /><L as="span">{calcLoading ? 'Updating your estimate…' : estimateError ? 'Estimate could not be updated.' : estimate ? 'Estimate updated automatically.' : 'Add valid site and appliance details for an automatic estimate.'}</L>{estimateError && <><L as="p" role="alert">{estimateError}</L><L as="button" type="button" className="text-button" onClick={() => setEstimateAttempt(value => value + 1)}>Retry estimate</L></>}</L>
          {estimate && <>{estimate.systemSizing?.roofAreaSufficient === false && <L as="p" className="customer-space-notice">The suggested system needs more roof space than entered. <L as="button" type="button" onClick={() => setWizardStep(1)}>Review your site</L></L>}<L as="dl" className="customer-estimate-metrics"><L as="div"><L as="dt">System capacity</L><L as="dd">{estimate.systemSizing?.totalSystemCapacityKwp ?? '—'} kWp</L></L><L as="div"><L as="dt">Monthly generation</L><L as="dd">{estimate.generationEstimates?.monthlyKwh ?? '—'} kWh</L></L></L><L as="details" className="customer-planner-details"><L as="summary">Equipment & cost breakdown</L><L as="div" className="customer-bom-list">{estimate.billOfMaterials?.map((item: any, index: number) => <L as="div" key={index}><L as="span">{item.quantity} × {item.component}<L as="small">{item.manufacturer} · {item.specification}</L></L><L as="strong">৳{Number(item.totalPrice).toLocaleString()}</L></L>)}</L><L as="dl" className="customer-price-lines">{[['Delivery', estimate.pricing?.transportation?.total ?? estimate.pricing?.delivery?.total], ['Documentation', estimate.pricing?.documentation?.total], ['Tax', estimate.pricing?.taxes]].filter(([, value]) => value !== undefined && Number(value) > 0).map(([label, value]) => <L as="div" key={String(label)}><L as="dt">{label}</L><L as="dd">৳{Number(value).toLocaleString()}</L></L>)}</L></L></>}
        </L><L as="div" className="customer-order-review"><L as="h3">Order summary</L><L as="dl"><L as="div"><L as="dt">Project</L><L as="dd">{projectType === 'hybrid' ? 'Solar + wind' : projectType === 'wind' ? 'Wind' : 'Solar'}</L></L><L as="div"><L as="dt">Location</L><L as="dd">{[location.village, location.upazila, location.district].filter(Boolean).join(', ')}</L></L><L as="div"><L as="dt">Customer</L><L as="dd">{userProfile.fullName}<L as="small">{userProfile.contactNumber}</L></L></L><L as="div" className="customer-review-total"><L as="dt">Estimated total</L><L as="dd">{estimate ? `৳${Number(estimate.pricing?.finalTotal).toLocaleString()}` : 'Your estimate updates automatically as you edit.'}</L></L></L>{(!contactValid || editingContact) && <L as="div" className="customer-checkout-contact" onFocus={() => setEditingContact(true)}><L as="p">Add your contact details to place this order.</L><L as="label" htmlFor="planner-customer-name">Customer name<L as="input" id="planner-customer-name" value={userProfile.fullName === 'Valued Customer' ? '' : userProfile.fullName} onChange={event => setUserProfile({ ...userProfile, fullName: event.target.value })} autoComplete="name" required minLength={2} /></L><L as="label" htmlFor="planner-customer-phone">Phone number<L as="input" id="planner-customer-phone" type="tel" value={userProfile.contactNumber} onChange={event => setUserProfile({ ...userProfile, contactNumber: event.target.value })} autoComplete="tel" required minLength={7} /></L></L>}<L as="fieldset" className="customer-payment-choice" disabled={submittingOrder}><L as="legend">Payment</L><L as="label"><L as="input" type="radio" name="customer-payment" value="cod" checked={paymentMethod === 'cod'} onChange={() => setPaymentMethod('cod')} /><FiDollarSign aria-hidden="true" />Pay on site</L><L as="label"><L as="input" type="radio" name="customer-payment" value="sslcommerz" checked={paymentMethod === 'sslcommerz'} onChange={() => setPaymentMethod('sslcommerz')} /><FiCreditCard aria-hidden="true" />Online payment</L></L><L as="label" className="customer-compact-terms"><L as="input" id="planner-consent" type="checkbox" checked={confirmedTerms} disabled={submittingOrder} onChange={event => setConfirmedTerms(event.target.checked)} /><L as="span">I understand this estimate is subject to site verification.</L></L><L as="button" type="button" className="primary-button customer-place-order" disabled={submittingOrder || calcLoading} onClick={() => void submitProjectOrder()}>{submittingOrder ? 'Placing order…' : paymentMethod === 'sslcommerz' ? 'Continue to payment' : 'Place order'}<FiArrowRight aria-hidden="true" /></L></L></L><L as="div" className="customer-planner-actions"><L as="button" type="button" className="text-button" onClick={() => setWizardStep(2)}><FiArrowLeft aria-hidden="true" />Back to energy needs</L><L as="span">Final system design is confirmed after the site survey.</L></L></L>}
      </L>}

      {/* TAB 2: MY ORDERS & TRACKING */}
      {activeTab === 'orders' && (
        <L as="section" className="panel">
          <L as="div" className="panel-heading">
            <L as="div">
              <L as="span" className="eyebrow">Lifecycle Tracking & Documents</L>
              <L as="h2">My Registered Project Orders ({ordersList.length})</L>
              <L as="p">Track order status, payment verification, assigned technician, and view official documents.</L>
            </L>
            <L as="button" className="secondary-button" onClick={() => void loadUserOrders()} type="button">
              <FiRefreshCw aria-hidden="true" /> Refresh Orders
            </L>
          </L>

          {ordersList.length === 0 ? (
            <L as="div" className="empty-state">
              You haven't submitted any renewable project orders yet. Use the 'Plan a project' tab to configure your first system!
            </L>
          ) : (
            <>
            <L as="div" className="orders-grid">
              {pagedCustomerOrders.map((ord) => (
                <L as="div" key={ord.id} className="order-summary-card">
                  <L as="div" className="order-card-header">
                    <L as="div">
                      <L as="span" className="order-number">{ord.orderNumber}</L>
                      <L as="h3" style={{ margin: '4px 0' }}>{ord.projectType?.toUpperCase()} System</L>
                      <L as="small" style={{ color: '#718096' }}>Placed on: {new Date(ord.createdAt).toLocaleDateString()}</L>
                    </L>
                    <L as="div" style={{ textAlign: 'right' }}>
                      <L as="span" className={`pill ${ord.status === 'completed' || ord.status === 'confirmed' ? 'success' : ''}`}>
                        {ord.status?.replace('_', ' ').toUpperCase()}
                      </L>
                      <L as="div" style={{ marginTop: '6px' }}>
                        <L as="span" className={`pill ${ord.paymentStatus === 'verified' ? 'success' : 'amber'}`}>
                          Payment: {ord.paymentStatus?.toUpperCase()} ({ord.paymentMethod?.toUpperCase()})
                        </L>
                      </L>
                    </L>
                  </L>

                  <L as="div" className="order-card-body">
                    <L as="div"><L as="strong">Location:</L> {ord.village}, {ord.upazila}, {ord.district}</L>
                    <L as="div"><L as="strong">Total Estimate:</L> BDT {Number(ord.totalAmount).toLocaleString()}</L>
                    <L as="div">
                      <L as="strong">Technician Assignment:</L>{' '}
                      {ord.technicianId ? (
                        <L as="span" style={{ color: '#2b6cb0', fontWeight: 'bold' }}>{ord.technician?.name || 'Technician assigned'}</L>
                      ) : (
                        'Under Engineering Dispatch Review'
                      )}
                    </L>
                    {ord.scheduledDate && (
                      <L as="div"><L as="strong">Scheduled Site Visit:</L> {ord.scheduledDate}</L>
                    )}
                  </L>

                  {ord.status === 'completed' && ord.technicianId && <ProjectFeedback order={ord} customer />}
                  <L as="div" className="order-card-footer">
                    <L as="button"
                      className="primary-button"
                      onClick={() => setViewingOrderDoc(ord)}
                      type="button"
                    >
                      <FiFileText aria-hidden="true" /> View Installation Document & BOM
                    </L>
                  </L>
                </L>
              ))}
            </L>
            <CustomerPagination page={customerPage} total={ordersList.length} onChange={setCustomerPage} />
            </>
          )}
        </L>
      )}

      {/* TAB 3: RECOMMENDED PACKAGES CATALOG */}
      {activeTab === 'packages' && (
        <L as="section" className="panel">
          <L as="div" className="panel-heading">
            <L as="div">
              <L as="span" className="eyebrow">Engineered Renewable Packages</L>
              <L as="h2">Pre-Configured Solar Packages</L>
              <L as="p">Explore our pre-configured turn-key packages or customize any package to your exact needs.</L>
            </L>
          </L>

          <L as="div" className="recommended-packages-grid">
            {pagedCustomerPackages.map((pkg) => (
              <L as="div" key={pkg.id} className="package-card">
                <L as="div" className="package-card-header">
                  <L as="span" className="pill">{pkg.systemType?.toUpperCase()}</L>
                  <L as="h3">{pkg.name}</L>
                  <L as="div" className="package-capacity">{pkg.capacityKwp} kWp</L>
                </L>

                <L as="p" className="package-desc">{pkg.description}</L>

                <L as="div" className="package-specs">
                  <L as="div"><L as="strong">Monthly Generation:</L> ~{pkg.expectedGenerationMonthlyKwh} kWh</L>
                  <L as="div"><L as="strong">Warranty:</L> {pkg.warranty}</L>
                  <L as="div"><L as="strong">Ideal For:</L> {pkg.suitableProfile}</L>
                </L>

                <L as="div" className="package-price-row">
                  <L as="span">Price (All Inclusive):</L>
                  <L as="strong">BDT {Number(pkg.totalPrice).toLocaleString()}</L>
                </L>

                <L as="div" className="package-card-actions">
                  <L as="button"
                    className="primary-button"
                    onClick={() => setCustomizingPackage(pkg)}
                    type="button"
                  >
                    <FiTool aria-hidden="true" /> Customize package
                  </L>
                </L>
              </L>
            ))}
          </L>
          <CustomerPagination page={customerPage} total={packagesCatalog.length} onChange={setCustomerPage} />
        </L>
      )}

      {/* TAB 4: SUPPORT & TECHNICAL ASSISTANCE */}
      {activeTab === 'support' && <L as="section" className="customer-support-compact"><L as="h2">Help with your project</L><L as="p">Contact us about planning, equipment, payments, or installation.</L><L as="div"><Link href="/contact" className="primary-button"><FiMessageSquare aria-hidden="true" />Contact support</Link><L as="button" type="button" className="secondary-button" onClick={() => setActiveTab('orders')}><FiPackage aria-hidden="true" />Track your order</L></L></L>}

      {/* TAB 5: MY PROFILE */}
      {activeTab === 'profile' && (
        <L as="section" className="panel assessment-panel" style={{ maxWidth: '650px' }}>
          <L as="div" className="panel-heading">
            <L as="div">
              <L as="span" className="eyebrow">Account Settings</L>
              <L as="h2">Customer Profile & Installation Address</L>
            </L>
          </L>

          <L as="form"
            className="customer-form"
            onSubmit={(e) => {
              e.preventDefault();
              void saveProfile();
            }}
          >
            <L as="label">
              Full Name
              <L as="input"
                value={userProfile.fullName}
                onChange={(e) => setUserProfile({ ...userProfile, fullName: e.target.value })}
                required
              />
            </L>

            <L as="label">
              Contact Number
              <L as="input"
                value={userProfile.contactNumber}
                onChange={(e) => setUserProfile({ ...userProfile, contactNumber: e.target.value })}
                required
              />
            </L>

            <L as="label">
              Email Address
              <L as="input"
                type="email"
                value={userProfile.email}
                onChange={(e) => setUserProfile({ ...userProfile, email: e.target.value })}
                required
              />
            </L>

            <L as="label">
              Division
              <L as="select"
                value={userProfile.division}
                onChange={(e) => {
                  setUserProfile({ ...userProfile, division: e.target.value, district: '', upazila: '' });
                }}
                required
              >
                {BANGLADESH_DIVISIONS.map((div) => (
                  <L as="option" key={div} value={div}>{div}</L>
                ))}
              </L>
            </L>

            <L as="label">
              District
              <L as="select"
                value={userProfile.district}
                onChange={(e) => {
                  setUserProfile({ ...userProfile, district: e.target.value, upazila: '' });
                }}
                required
              >
                <L as="option" value="">Select District</L>
                {getDistrictsByDivision(userProfile.division).map((d) => (
                  <L as="option" key={d.name} value={d.name}>{d.name}</L>
                ))}
              </L>
            </L>

            <L as="label">
              Upazila / Thana
              <L as="select"
                value={userProfile.upazila}
                onChange={(e) => setUserProfile({ ...userProfile, upazila: e.target.value })}
                required
              >
                <L as="option" value="">Select Upazila</L>
                {getUpazilas(userProfile.district).map((u) => (
                  <L as="option" key={u} value={u}>{u}</L>
                ))}
              </L>
            </L>

            <L as="label">
              Village / Area / Street
              <L as="input"
                value={userProfile.village}
                onChange={(e) => setUserProfile({ ...userProfile, village: e.target.value })}
                required
              />
            </L>

            <L as="div" style={{ marginTop: '16px' }}>
              <L as="button" className="primary-button" type="submit">
                Save Profile Changes
              </L>
            </L>
          </L>
        </L>
      )}

      {/* MODAL: Full Installation Document Preview & Download */}
      {viewingOrderDoc && (
        <InstallationDocumentModal
          order={viewingOrderDoc}
          onClose={() => setViewingOrderDoc(null)}
        />
      )}

      {/* MODAL: Package Customizer */}
      {customizingPackage && (
        <PackageCustomizerModal
          originalPackage={customizingPackage}
          availableProducts={productsCatalog}
          onClose={() => setCustomizingPackage(null)}
          onProceed={(customizedData) => {
            setCustomizingPackage(null);
            // Preload customized package into the estimate state
            setProjectType('solar');

            setSelectedPanelId(customizedData.panelProduct?.id || '');
            setSelectedInverterId(customizedData.inverterProduct?.id || '');
            if (customizedData.batteryProduct) {
              setSelectedBatteryId(customizedData.batteryProduct.id);
            }
            setConfiguration({
              ...configuration,
              system: customizedData.systemType,
              rooftopAreaSqFt: String(customizedData.requiredRooftopAreaSqFt * 1.2),
            });
            setActiveTab('request');
            setSuccessNotice(`Loaded customized ${customizedData.originalPackageName} configuration (${customizedData.capacityKwp} kWp). Your estimate will update automatically.`);
            setWizardStep(!siteValid ? 1 : !loadsValid ? 2 : 3);
          }}
        />
      )}

      {/* FLOATING CONTEXT-AWARE CHATBOT */}
      <ChatbotWidget
        context={{
          page: '/customer',
          step: wizardStep,
          projectType,
          systemType: configuration.system,
          connectedLoadW: loadSummary.totalWatts,
          dailyConsumptionKwh: loadSummary.dailyKwh,
          rooftopAreaSqFt: Number(configuration.rooftopAreaSqFt) || undefined,
          rooftopType: configuration.rooftopType,
          validationError: errorMessage || undefined,
        }}
      />
    </L>
  );
}
