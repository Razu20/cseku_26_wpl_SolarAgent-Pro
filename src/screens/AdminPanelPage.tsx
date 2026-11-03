
import { LocaleElement as L, useLocale } from '../i18n/LocaleProvider';
import { FiPhone, FiFileText, FiEdit2, FiTrash2, FiSave, FiX, FiBox, FiBriefcase, FiSun, FiWind, FiBattery, FiZap, FiPlus } from 'react-icons/fi';
import { ProjectFeedback } from '../components/ProjectFeedback';
import { WorkspaceHeading, WorkspaceTabs } from '../components/WorkspaceUI';
import { PasswordInput } from '../components/PasswordInput';
import { useEffect, useState, type FormEvent } from 'react';
import { api } from '../lib/api';
import { InstallationDocumentModal } from '../components/InstallationDocumentModal';

export type AdminSection =
  | 'orders'
  | 'users'
  | 'technicians'
  | 'technician_types'
  | 'tech_payments'
  | 'appliances'
  | 'products'
  | 'companies'
  | 'categories'
  | 'packages'
  | 'settings';

interface AdminPanelPageProps {
  section?: AdminSection;
}

const adminPageDetails: Record<AdminSection, { title: string; description: string }> = {
  orders: { title: 'Orders & installation', description: 'Review requests, assign technicians, and track fulfillment.' },
  users: { title: 'User accounts', description: 'Manage account details and access across your organization.' },
  technicians: { title: 'Technicians', description: 'Manage field teams, service areas, and login credentials.' },
  technician_types: { title: 'Technician types', description: 'Organize trades, specializations, and certification roles.' },
  tech_payments: { title: 'Technician payments', description: 'Track commissions, payment records, and disbursements.' },
  appliances: { title: 'Appliances & loads', description: 'Maintain appliance ratings used in energy calculations.' },
  products: { title: 'Equipment catalog', description: 'Update equipment specifications, stock, and pricing.' },
  companies: { title: 'Companies & brands', description: 'Maintain manufacturer details and company relationships.' },
  categories: { title: 'Equipment categories', description: 'Organize the catalog into clear, useful equipment groups.' },
  packages: { title: 'Solar packages', description: 'Manage complete system packages and installation pricing.' },
  settings: { title: 'Settings & pricing', description: 'Maintain engineering rates, project terms, and documentation labels.' },
};

function CategoryIcon({ name }: { name?: string }) {
  const Icon = /solar|sun|panel/i.test(name || '') ? FiSun : /wind/i.test(name || '') ? FiWind : /battery|storage/i.test(name || '') ? FiBattery : /inverter|electric|zap/i.test(name || '') ? FiZap : FiBox;
  return <Icon aria-hidden="true" />;
}

const ADMIN_PAGE_SIZE = 10;

function Pagination({ page, total, onChange }: { page: number; total: number; onChange: (page: number) => void }) {
  const pageCount = Math.max(1, Math.ceil(total / ADMIN_PAGE_SIZE));
  if (pageCount <= 1) return null;
  const start = (page - 1) * ADMIN_PAGE_SIZE + 1;
  const end = Math.min(page * ADMIN_PAGE_SIZE, total);

  return (
    <L as="div" className="admin-pagination" aria-label="Pagination">
      <L as="span">Showing {start}-{end} of {total}</L>
      <L as="div">
        <L as="button" type="button" disabled={page === 1} onClick={() => onChange(page - 1)}>Previous</L>
        <L as="strong">Page {page} of {pageCount}</L>
        <L as="button" type="button" disabled={page === pageCount} onClick={() => onChange(page + 1)}>Next</L>
      </L>
    </L>
  );
}

export function AdminPanelPage({ section }: AdminPanelPageProps) {
  const { t } = useLocale();
  const activeTab = section || 'orders';
  const [tablePage, setTablePage] = useState(1);
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  // ==========================================
  // 1. ORDERS STATE & MODALS
  // ==========================================
  const [orders, setOrders] = useState<any[]>([]);
  const [orderFilterStatus, setOrderFilterStatus] = useState('all');
  const [orderFilterType, setOrderFilterType] = useState('all');
  const [orderSearch, setOrderSearch] = useState('');
  const [selectedOrderDoc, setSelectedOrderDoc] = useState<any | null>(null);
  const [showCreateOrderModal, setShowCreateOrderModal] = useState(false);
  const [editingOrder, setEditingOrder] = useState<any | null>(null);

  const [newOrderForm, setNewOrderForm] = useState({
    customerName: '',
    email: '',
    contactNumber: '',
    division: 'Dhaka',
    district: 'Dhaka',
    upazila: 'Mirpur',
    village: 'Mirpur-10',
    address: '',
    projectType: 'solar',
    systemType: 'on-grid',
    capacityKwp: 3.5,
    totalAmount: 265000,
    paymentMethod: 'cod',
    paymentStatus: 'pending',
    status: 'submitted',
    technicianId: '',
    notes: '',
  });

  // ==========================================
  // 2. USERS STATE & MODALS
  // ==========================================
  const [users, setUsers] = useState<any[]>([]);
  const [userTotal, setUserTotal] = useState(0);
  const [userPage, setUserPage] = useState(1);
  const [userSearch, setUserSearch] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState('all');
  const [selectedUserDetails, setSelectedUserDetails] = useState<any | null>(null);
  const [showCreateUserModal, setShowCreateUserModal] = useState(false);
  const [editingUser, setEditingUser] = useState<any | null>(null);

  const [newUserForm, setNewUserForm] = useState({
    fullName: '',
    email: '',
    password: '',
    role: 'customer',
    contactNumber: '',
    division: 'Dhaka',
    district: 'Dhaka',
    upazila: 'Mirpur',
    village: 'Mirpur-10',
  });

  // ==========================================
  // 3. TECHNICIANS & TYPES STATE & MODALS
  // ==========================================
  const [technicians, setTechnicians] = useState<any[]>([]);
  const [technicianTypes, setTechnicianTypes] = useState<any[]>([]);
  const [techSearch, setTechSearch] = useState('');
  const [techAvailabilityFilter, setTechAvailabilityFilter] = useState('all');
  const [showCreateTechModal, setShowCreateTechModal] = useState(false);
  const [editingTech, setEditingTech] = useState<any | null>(null);
  const [selectedTechOrders, setSelectedTechOrders] = useState<any[] | null>(null);
  const [selectedTechName, setSelectedTechName] = useState('');

  const [techSaving, setTechSaving] = useState(false);
  const [techFormError, setTechFormError] = useState('');
  const [newTech, setNewTech] = useState({
    name: '',
    contactNumber: '',
    email: '',
    password: '',
    address: '',
    technicianTypeId: '',
    serviceArea: 'Dhaka Division',
    experienceYears: 0,
    availability: 'available',
  });

  // Technician Types
  const [showCreateTypeModal, setShowCreateTypeModal] = useState(false);
  const [editingType, setEditingType] = useState<any | null>(null);
  const [newType, setNewType] = useState({ name: '', code: '', description: '' });

  // ==========================================
  // 4. TECHNICIAN PAYMENTS STATE & MODALS
  // ==========================================
  const [techPayments, setTechPayments] = useState<any[]>([]);
  const [paymentStatusFilter, setPaymentStatusFilter] = useState('all');
  const [paymentSearch, setPaymentSearch] = useState('');
  const [showCreatePaymentModal, setShowCreatePaymentModal] = useState(false);
  const [editingPayment, setEditingPayment] = useState<any | null>(null);

  const [newTechPayment, setNewTechPayment] = useState({
    technicianId: '',
    orderId: '',
    amount: 5000,
    paymentType: 'fixed_commission',
    method: 'bank_transfer',
    reference: '',
    notes: '',
  });

  // ==========================================
  // 5. APPLIANCES STATE & MODALS
  // ==========================================
  const [appliances, setAppliances] = useState<any[]>([]);
  const [applianceCategoryFilter, setApplianceCategoryFilter] = useState('all');
  const [applianceSearch, setApplianceSearch] = useState('');
  const [showCreateApplianceModal, setShowCreateApplianceModal] = useState(false);
  const [editingAppliance, setEditingAppliance] = useState<any | null>(null);

  const [newAppliance, setNewAppliance] = useState({
    name: '',
    category: 'Cooling',
    ratedPowerW: 1500,
    defaultHours: 6,
    surgePowerW: 3000,
    description: '',
  });

  // ==========================================
  // 6. PRODUCTS, COMPANIES & CATEGORIES STATE & MODALS
  // ==========================================
  const [products, setProducts] = useState<any[]>([]);
  const [productCompanyFilter, setProductCompanyFilter] = useState('all');
  const [productCategoryFilter, setProductCategoryFilter] = useState('all');
  const [productSearch, setProductSearch] = useState('');
  const [showCreateProductModal, setShowCreateProductModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState<any | null>(null);

  const [newProduct, setNewProduct] = useState({
    sku: '',
    name: '',
    brand: '',
    company: '',
    companyId: '',
    model: '',
    category: 'Solar Panel',
    categoryId: '',
    wattage: 550,
    capacity: 550,
    capacityUnit: 'W',
    price: 18500,
    discountPrice: 0,
    dimensions: '2278 × 1134 × 35 mm',
    efficiency: 21.3,
    warranty: '25 years performance',
    stock: 50,
    availability: 'in_stock',
    featured: false,
    image: '',
    galleryImagesText: '',
    currency: 'BDT',
    unit: 'piece',
    status: 'approved',
    description: '',
  });

  // Companies Management State
  const [companies, setCompanies] = useState<any[]>([]);
  const [companySearch, setCompanySearch] = useState('');
  const [showCreateCompanyModal, setShowCreateCompanyModal] = useState(false);
  const [editingCompany, setEditingCompany] = useState<any | null>(null);
  const [newCompany, setNewCompany] = useState({
    name: '',
    logo: '',
    description: '',
    website: '',
    country: 'China',
    contactInformation: '',
    status: 'active',
  });

  // Categories Management State
  const [categories, setCategories] = useState<any[]>([]);
  const [categorySearch, setCategorySearch] = useState('');
  const [showCreateCategoryModal, setShowCreateCategoryModal] = useState(false);
  const [editingCategory, setEditingCategory] = useState<any | null>(null);
  const [newCategory, setNewCategory] = useState({
    name: '',
    slug: '',
    description: '',
    icon: 'sun',
    image: '',
    status: 'active',
  });

  // ==========================================
  // 7. PACKAGES STATE & MODALS
  // ==========================================
  const [packages, setPackages] = useState<any[]>([]);
  const [showCreatePackageModal, setShowCreatePackageModal] = useState(false);
  const [editingPackage, setEditingPackage] = useState<any | null>(null);

  const [newPackage, setNewPackage] = useState({
    name: '',
    description: '',
    systemType: 'on-grid',
    capacityKwp: 3.0,
    totalPrice: 220000,
    expectedGenerationMonthlyKwh: 360,
    panelQuantity: 6,
    installationPrice: 20000,
    warranty: '5 yr system / 25 yr panel',
    suitableProfile: 'Urban rooftop residence',
  });

  // ==========================================
  // 8. CONTROL PAGE (PRICING, COSTS & LABELS)
  // ==========================================
  const [settings, setSettings] = useState<any>({
    pricing_settings: {
      // 1. Installation Price & Label
      baseInstallationRatePerKwp: 6000,
      installationPriceLabel: 'Turnkey Installation & Engineering Commissioning',

      // 2. Delivery Cost & Label
      deliveryBaseCost: 3500,
      deliveryCostLabel: 'Regional Logistics & Secure Site Transport Fee',

      // 3. Setup Cost & Label
      setupAndEngineeringFee: 5000,
      setupCostLabel: 'System Architecture Design & Grid Net-Metering Setup',

      // 4. Component Cost & Label
      componentCostPerKwp: 4500,
      componentCostLabel: 'Balance of System (BOS), SPD & Safety Disconnects',

      // 5. Documentation & Labels
      documentationAndNemFee: 4000,
      documentationLabel: 'Engineering Drawing & SREDA Net-Metering Documentation',
      documentationTermsLabel: 'Standard Warranty & Interconnection Agreement Terms',
      documentationTerms:
        'Turnkey solar installation governed by BPDB / SREDA Net Energy Metering (NEM) guidelines, 5-year comprehensive workmanship warranty, and BNBC 2020 structural safety compliance.',
      complianceNoticeLabel: 'Technical Standards & Quality Certification Notice',
      complianceNotice:
        'All solar PV modules conform to IEC 61215 / IEC 61730; Inverters certified IEC 62109 / UL 1741; DC surge arrestors certified Type II IEC 61643-31.',

      // 6. Tax & Promo
      vatTaxPercent: 5.0,
      defaultPromotionalDiscountPercent: 2.0,
      currency: 'BDT',
    },
    system_settings: {
      defaultPeakSunHours: 4.2,
      systemPerformanceRatio: 0.8,
      defaultElectricityTariffBdtKwh: 8.5,
      batteryAutonomyDaysDefault: 1.5,
    },
    doc_settings: {
      organizationName: 'SolarAgent Pro Bangladesh Ltd.',
      helplineNumber: '+880 9612-SOLAR (76527)',
      supportEmail: 'support@solaragent.com.bd',
      corporateOffice: 'Level 9, Green Energy Tower, Banani, Dhaka-1213',
    },
  });

  useEffect(() => {
    setTablePage(1);
  }, [
    activeTab,
    orderFilterStatus,
    orderFilterType,
    orderSearch,
    userSearch,
    userRoleFilter,
    techSearch,
    techAvailabilityFilter,
    productSearch,
    productCompanyFilter,
    productCategoryFilter,
    companySearch,
    categorySearch,
    applianceSearch,
    applianceCategoryFilter,
    paymentSearch,
    paymentStatusFilter,
  ]);

  // Load Data on Tab or filter change
  useEffect(() => {
    void loadData();
  }, [
    activeTab,
    orderFilterStatus,
    orderFilterType,
    orderSearch,
    userPage,
    userRoleFilter,
    userSearch,
  ]);

  async function loadData() {
    setLoading(true);
    try {
      if (activeTab === 'orders') {
        const [ordersRes, techRes] = await Promise.all([
          api<{ orders: any[] }>(
            `/admin/orders?status=${orderFilterStatus}&projectType=${orderFilterType}&search=${encodeURIComponent(orderSearch)}`
          ),
          api<{ technicians: any[] }>('/admin/technicians'),
        ]);
        setOrders(ordersRes.orders);
        setTechnicians(techRes.technicians);
      } else if (activeTab === 'users') {
        const res = await api<{ users: any[]; total: number }>(
          `/admin/users?page=${userPage}&role=${userRoleFilter}&query=${encodeURIComponent(userSearch)}`
        );
        setUsers(res.users);
        setUserTotal(res.total);
      } else if (activeTab === 'technicians' || activeTab === 'technician_types') {
        const [techRes, typeRes] = await Promise.all([
          api<{ technicians: any[] }>('/admin/technicians'),
          api<{ technicianTypes: any[] }>('/admin/technician-types'),
        ]);
        setTechnicians(techRes.technicians);
        setTechnicianTypes(typeRes.technicianTypes);
      } else if (activeTab === 'tech_payments') {
        const [paymentsRes, techRes, ordersRes] = await Promise.all([
          api<{ payments: any[] }>('/admin/technician-payments'),
          api<{ technicians: any[] }>('/admin/technicians'),
          api<{ orders: any[] }>('/admin/orders'),
        ]);
        setTechPayments(paymentsRes.payments);
        setTechnicians(techRes.technicians);
        setOrders(ordersRes.orders);
      } else if (activeTab === 'appliances') {
        const res = await api<{ appliances: any[] }>('/admin/appliances');
        setAppliances(res.appliances);
      } else if (activeTab === 'companies') {
        const res = await api<{ companies: any[] }>('/admin/companies');
        setCompanies(res.companies);
      } else if (activeTab === 'categories') {
        const res = await api<{ categories: any[] }>('/admin/categories');
        setCategories(res.categories);
      } else if (activeTab === 'products') {
        const [prodRes, compRes, catRes] = await Promise.all([
          api<{ products: any[] }>('/admin/products'),
          api<{ companies: any[] }>('/admin/companies'),
          api<{ categories: any[] }>('/admin/categories'),
        ]);
        setProducts(prodRes.products);
        setCompanies(compRes.companies);
        setCategories(catRes.categories);
      } else if (activeTab === 'packages') {
        const [pkgRes, prodRes] = await Promise.all([
          api<{ packages: any[] }>('/admin/packages'),
          api<{ products: any[] }>('/admin/products'),
        ]);
        setPackages(pkgRes.packages);
        setProducts(prodRes.products);
      } else if (activeTab === 'settings') {
        const res = await api<{ settings: any }>('/admin/settings');
        if (res.settings) {
          setSettings((prev: any) => ({
            ...prev,
            ...res.settings,
            pricing_settings: {
              ...prev.pricing_settings,
              ...(res.settings.pricing_settings || {}),
            },
          }));
        }
      }
    } catch (err) {
      setMessage((err as Error).message || 'Could not reach the service. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  // ==========================================
  // ORDER ACTIONS
  // ==========================================
  async function createOrder(e: FormEvent) {
    e.preventDefault();
    try {
      await api('/admin/orders', {
        method: 'POST',
        body: JSON.stringify(newOrderForm),
      });
      setMessage('New order successfully created and logged.');
      setShowCreateOrderModal(false);
      void loadData();
    } catch (err) {
      setMessage((err as Error).message);
    }
  }

  async function updateOrder(e: FormEvent) {
    e.preventDefault();
    if (!editingOrder) return;
    try {
      await api(`/admin/orders/${editingOrder.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          status: editingOrder.status,
          technicianId: editingOrder.technicianId || null,
          scheduledDate: editingOrder.scheduledDate,
          paymentStatus: editingOrder.paymentStatus,
          notes: editingOrder.notes,
        }),
      });
      setMessage('Order updated successfully.');
      setEditingOrder(null);
      void loadData();
    } catch (err) {
      setMessage((err as Error).message);
    }
  }

  async function deleteOrder(orderId: string) {
    if (!confirm(t('Are you sure you want to permanently delete this order?'))) return;
    try {
      await api(`/admin/orders/${orderId}`, { method: 'DELETE' });
      setMessage('Order deleted successfully.');
      void loadData();
    } catch (err) {
      setMessage((err as Error).message);
    }
  }

  async function verifyCodPayment(orderId: string) {
    try {
      await api(`/admin/orders/${orderId}`, {
        method: 'PATCH',
        body: JSON.stringify({ paymentStatus: 'verified', status: 'confirmed' }),
      });
      setMessage('Cash on Delivery payment verified & order confirmed.');
      void loadData();
    } catch (err) {
      setMessage((err as Error).message);
    }
  }

  // ==========================================
  // USER ACTIONS
  // ==========================================
  async function createUser(e: FormEvent) {
    e.preventDefault();
    try {
      await api('/admin/users', {
        method: 'POST',
        body: JSON.stringify(newUserForm),
      });
      setMessage('New user account registered successfully.');
      setShowCreateUserModal(false);
      void loadData();
    } catch (err) {
      setMessage((err as Error).message);
    }
  }

  async function updateUser(e: FormEvent) {
    e.preventDefault();
    if (!editingUser) return;
    try {
      await api(`/admin/users/${editingUser.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          fullName: editingUser.fullName,
          contactNumber: editingUser.contactNumber,
          role: editingUser.role,
          isActive: editingUser.isActive,
        }),
      });
      setMessage('User updated successfully.');
      setEditingUser(null);
      void loadData();
    } catch (err) {
      setMessage((err as Error).message);
    }
  }

  async function deleteUser(userId: string) {
    if (!confirm(t('Are you sure you want to permanently delete this user?'))) return;
    try {
      await api(`/admin/users/${userId}`, { method: 'DELETE' });
      setMessage('User deleted.');
      void loadData();
    } catch (err) {
      setMessage((err as Error).message);
    }
  }

  async function toggleUserActive(userId: string, currentActive: boolean) {
    try {
      await api(`/admin/users/${userId}`, {
        method: 'PATCH',
        body: JSON.stringify({ isActive: !currentActive }),
      });
      setMessage(`User account ${!currentActive ? 'activated' : 'suspended'}.`);
      void loadData();
    } catch (err) {
      setMessage((err as Error).message);
    }
  }

  async function viewUserDetails(userId: string) {
    try {
      const res = await api<{ user: any; orders: any[]; requests: any[] }>(`/admin/users/${userId}`);
      setSelectedUserDetails(res);
    } catch (err) {
      setMessage((err as Error).message);
    }
  }

  // ==========================================
  // TECHNICIAN & TYPE ACTIONS
  // ==========================================
  async function createTechnician(e: FormEvent) {
    e.preventDefault(); if (techSaving) return;
    setTechSaving(true); setTechFormError('');
    try {
      await api('/admin/technicians', { method: 'POST', body: JSON.stringify(newTech) });
      setMessage('Technician profile and login account created. They can sign in using their email and the password you set.');
      setShowCreateTechModal(false);
      setNewTech({ name: '', contactNumber: '', email: '', password: '', address: '', technicianTypeId: '', serviceArea: 'Dhaka Division', experienceYears: 0, availability: 'available' });
      void loadData();
    } catch (err) { setTechFormError((err as Error).message); }
    finally { setTechSaving(false); }
  }

  async function updateTechnician(e: FormEvent) {
    e.preventDefault(); if (!editingTech || techSaving) return;
    setTechSaving(true); setTechFormError('');
    try {
      await api(`/admin/technicians/${editingTech.id}`, { method: 'PATCH', body: JSON.stringify({ ...editingTech, password: editingTech.password || undefined }) });
      setMessage('Technician details and linked login account updated.');
      setEditingTech(null); void loadData();
    } catch (err) { setTechFormError((err as Error).message); }
    finally { setTechSaving(false); }
  }

  async function deleteTechnician(id: string) {
    if (!confirm(t('Deactivate this technician?'))) return;
    try {
      await api(`/admin/technicians/${id}`, { method: 'DELETE' });
      setMessage('Technician status updated to inactive.');
      void loadData();
    } catch (err) {
      setMessage((err as Error).message);
    }
  }

  async function viewTechOrders(techId: string, techName: string) {
    try {
      const res = await api<{ orders: any[] }>(`/admin/technicians/${techId}/orders`);
      setSelectedTechOrders(res.orders);
      setSelectedTechName(techName);
    } catch (err) {
      setMessage((err as Error).message);
    }
  }

  // Technician Types
  async function createTechnicianType(e: FormEvent) {
    e.preventDefault();
    try {
      await api('/admin/technician-types', {
        method: 'POST',
        body: JSON.stringify(newType),
      });
      setMessage('Technician type category created.');
      setShowCreateTypeModal(false);
      setNewType({ name: '', code: '', description: '' });
      void loadData();
    } catch (err) {
      setMessage((err as Error).message);
    }
  }

  async function updateTechnicianType(e: FormEvent) {
    e.preventDefault();
    if (!editingType) return;
    try {
      await api(`/admin/technician-types/${editingType.id}`, {
        method: 'PATCH',
        body: JSON.stringify(editingType),
      });
      setMessage('Technician type updated.');
      setEditingType(null);
      void loadData();
    } catch (err) {
      setMessage((err as Error).message);
    }
  }

  async function deleteTechnicianType(id: string) {
    if (!confirm(t('Permanently delete this technician type?'))) return;
    try {
      await api(`/admin/technician-types/${id}`, { method: 'DELETE' });
      setMessage('Technician type deleted.');
      void loadData();
    } catch (err) {
      setMessage((err as Error).message);
    }
  }

  // ==========================================
  // TECHNICIAN PAYMENT ACTIONS
  // ==========================================
  async function createPayment(e: FormEvent) {
    e.preventDefault();
    try {
      await api('/admin/technician-payments', {
        method: 'POST',
        body: JSON.stringify(newTechPayment),
      });
      setMessage('Technician payment voucher recorded.');
      setShowCreatePaymentModal(false);
      setNewTechPayment({
        technicianId: '',
        orderId: '',
        amount: 5000,
        paymentType: 'fixed_commission',
        method: 'bank_transfer',
        reference: '',
        notes: '',
      });
      void loadData();
    } catch (err) {
      setMessage((err as Error).message);
    }
  }

  async function updatePayment(e: FormEvent) {
    e.preventDefault();
    if (!editingPayment) return;
    try {
      await api(`/admin/technician-payments/${editingPayment.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          amount: Number(editingPayment.amount),
          status: editingPayment.status,
          method: editingPayment.method,
          reference: editingPayment.reference,
          notes: editingPayment.notes,
        }),
      });
      setMessage('Payment voucher updated.');
      setEditingPayment(null);
      void loadData();
    } catch (err) {
      setMessage((err as Error).message);
    }
  }

  async function deletePayment(id: string) {
    if (!confirm(t('Permanently delete this technician payment voucher?'))) return;
    try {
      await api(`/admin/technician-payments/${id}`, { method: 'DELETE' });
      setMessage('Payment voucher deleted.');
      void loadData();
    } catch (err) {
      setMessage((err as Error).message);
    }
  }

  // ==========================================
  // APPLIANCE ACTIONS
  // ==========================================
  async function createAppliance(e: FormEvent) {
    e.preventDefault();
    try {
      await api('/admin/appliances', {
        method: 'POST',
        body: JSON.stringify(newAppliance),
      });
      setMessage('Appliance added to load schedule catalog.');
      setShowCreateApplianceModal(false);
      setNewAppliance({
        name: '',
        category: 'Cooling',
        ratedPowerW: 1500,
        defaultHours: 6,
        surgePowerW: 3000,
        description: '',
      });
      void loadData();
    } catch (err) {
      setMessage((err as Error).message);
    }
  }

  async function updateAppliance(e: FormEvent) {
    e.preventDefault();
    if (!editingAppliance) return;
    try {
      await api(`/admin/appliances/${editingAppliance.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          name: editingAppliance.name,
          category: editingAppliance.category,
          ratedPowerW: Number(editingAppliance.ratedPowerW),
          defaultHours: Number(editingAppliance.defaultHours),
          surgePowerW: editingAppliance.surgePowerW ? Number(editingAppliance.surgePowerW) : undefined,
          description: editingAppliance.description,
          active: editingAppliance.active,
        }),
      });
      setMessage('Appliance updated.');
      setEditingAppliance(null);
      void loadData();
    } catch (err) {
      setMessage((err as Error).message);
    }
  }

  async function deleteAppliance(id: string) {
    if (!confirm(t('Deactivate this appliance?'))) return;
    try {
      await api(`/admin/appliances/${id}`, { method: 'DELETE' });
      setMessage('Appliance deactivated.');
      void loadData();
    } catch (err) {
      setMessage((err as Error).message);
    }
  }

  // ==========================================
  // COMPANY ACTIONS (Section 11)
  // ==========================================
  async function createCompany(e: FormEvent) {
    e.preventDefault();
    try {
      await api('/admin/companies', {
        method: 'POST',
        body: JSON.stringify(newCompany),
      });
      setMessage('Company/brand added successfully.');
      setShowCreateCompanyModal(false);
      setNewCompany({
        name: '',
        logo: '',
        description: '',
        website: '',
        country: 'China',
        contactInformation: '',
        status: 'active',
      });
      void loadData();
    } catch (err) {
      setMessage((err as Error).message);
    }
  }

  async function updateCompany(e: FormEvent) {
    e.preventDefault();
    if (!editingCompany) return;
    try {
      await api(`/admin/companies/${editingCompany.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          name: editingCompany.name,
          logo: editingCompany.logo,
          description: editingCompany.description,
          website: editingCompany.website,
          country: editingCompany.country,
          contactInformation: editingCompany.contactInformation,
          status: editingCompany.status,
        }),
      });
      setMessage('Company updated successfully.');
      setEditingCompany(null);
      void loadData();
    } catch (err) {
      setMessage((err as Error).message);
    }
  }

  async function deleteCompany(id: string) {
    if (!confirm(t('Permanently delete this company?'))) return;
    try {
      await api(`/admin/companies/${id}`, { method: 'DELETE' });
      setMessage('Company deleted.');
      void loadData();
    } catch (err) {
      setMessage((err as Error).message);
    }
  }

  // ==========================================
  // CATEGORY ACTIONS (Section 12)
  // ==========================================
  async function createCategory(e: FormEvent) {
    e.preventDefault();
    try {
      await api('/admin/categories', {
        method: 'POST',
        body: JSON.stringify({
          ...newCategory,
          slug: newCategory.slug || newCategory.name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
        }),
      });
      setMessage('Category created successfully.');
      setShowCreateCategoryModal(false);
      setNewCategory({
        name: '',
        slug: '',
        description: '',
        icon: 'sun',
        image: '',
        status: 'active',
      });
      void loadData();
    } catch (err) {
      setMessage((err as Error).message);
    }
  }

  async function updateCategory(e: FormEvent) {
    e.preventDefault();
    if (!editingCategory) return;
    try {
      await api(`/admin/categories/${editingCategory.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          name: editingCategory.name,
          slug: editingCategory.slug,
          description: editingCategory.description,
          icon: editingCategory.icon,
          image: editingCategory.image,
          status: editingCategory.status,
        }),
      });
      setMessage('Category updated.');
      setEditingCategory(null);
      void loadData();
    } catch (err) {
      setMessage((err as Error).message);
    }
  }

  async function deleteCategory(id: string) {
    if (!confirm(t('Permanently delete this category?'))) return;
    try {
      await api(`/admin/categories/${id}`, { method: 'DELETE' });
      setMessage('Category deleted.');
      void loadData();
    } catch (err) {
      setMessage((err as Error).message);
    }
  }

  // ==========================================
  // PRODUCT CATALOG ACTIONS (DIFFERENT COMPANIES)
  // ==========================================
  async function createProduct(e: FormEvent) {
    e.preventDefault();
    try {
      const gallery = newProduct.galleryImagesText
        ? newProduct.galleryImagesText.split('\n').map((s) => s.trim()).filter(Boolean)
        : [];

      await api('/admin/products', {
        method: 'POST',
        body: JSON.stringify({
          sku: newProduct.sku,
          name: newProduct.name,
          brand: newProduct.brand,
          company: newProduct.company || newProduct.brand,
          companyId: newProduct.companyId || null,
          model: newProduct.model,
          category: newProduct.category,
          categoryId: newProduct.categoryId || null,
          wattage: Number(newProduct.wattage || 0),
          capacity: Number(newProduct.capacity || newProduct.wattage || 0),
          capacityUnit: newProduct.capacityUnit || 'W',
          price: Number(newProduct.price),
          discountPrice: newProduct.discountPrice ? Number(newProduct.discountPrice) : null,
          dimensions: newProduct.dimensions,
          efficiency: newProduct.efficiency ? Number(newProduct.efficiency) : null,
          warranty: newProduct.warranty,
          stock: Number(newProduct.stock || 0),
          availability: newProduct.availability,
          featured: Boolean(newProduct.featured),
          image: newProduct.image,
          galleryImages: gallery,
          currency: newProduct.currency || 'BDT',
          unit: newProduct.unit || 'piece',
          status: newProduct.status,
          description: newProduct.description,
        }),
      });
      setMessage('Hardware product added to catalog.');
      setShowCreateProductModal(false);
      void loadData();
    } catch (err) {
      setMessage((err as Error).message);
    }
  }

  async function updateProduct(e: FormEvent) {
    e.preventDefault();
    if (!editingProduct) return;
    try {
      const gallery = typeof editingProduct.galleryImagesText === 'string'
        ? editingProduct.galleryImagesText.split('\n').map((s: string) => s.trim()).filter(Boolean)
        : Array.isArray(editingProduct.galleryImages)
        ? editingProduct.galleryImages
        : [];

      await api(`/admin/products/${editingProduct.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          sku: editingProduct.sku,
          name: editingProduct.name,
          brand: editingProduct.brand,
          company: editingProduct.company?.name || editingProduct.company || editingProduct.brand,
          companyId: editingProduct.companyId || null,
          model: editingProduct.model,
          category: editingProduct.category,
          categoryId: editingProduct.categoryId || null,
          wattage: Number(editingProduct.wattage || 0),
          capacity: Number(editingProduct.capacity || editingProduct.wattage || 0),
          capacityUnit: editingProduct.capacityUnit || 'W',
          price: Number(editingProduct.price),
          discountPrice: editingProduct.discountPrice ? Number(editingProduct.discountPrice) : null,
          dimensions: editingProduct.dimensions,
          efficiency: editingProduct.efficiency ? Number(editingProduct.efficiency) : null,
          warranty: editingProduct.warranty,
          stock: Number(editingProduct.stock || 0),
          availability: editingProduct.availability,
          featured: Boolean(editingProduct.featured),
          image: editingProduct.image,
          galleryImages: gallery,
          currency: editingProduct.currency || 'BDT',
          unit: editingProduct.unit || 'piece',
          status: editingProduct.status,
          description: editingProduct.description,
        }),
      });
      setMessage('Product updated successfully.');
      setEditingProduct(null);
      void loadData();
    } catch (err) {
      setMessage((err as Error).message);
    }
  }

  async function deleteProduct(id: string) {
    if (!confirm(t('Permanently delete this hardware product?'))) return;
    try {
      await api(`/admin/products/${id}`, { method: 'DELETE' });
      setMessage('Product removed from catalog.');
      void loadData();
    } catch (err) {
      setMessage((err as Error).message);
    }
  }

  // Distinct company/brand names for filtering
  const companyList = Array.from(
    new Set([
      ...companies.map((c) => c.name),
      ...products.map((p) => (typeof p.company === 'object' ? p.company?.name : p.company || p.brand)),
    ].filter((b): b is string => Boolean(b && b.trim())))
  ).sort();

  // Filtered products list
  const filteredProducts = products.filter((p) => {
    const pComp = typeof p.company === 'object' ? p.company?.name : p.company || p.brand;
    const pCat = typeof p.categoryItem === 'object' ? p.categoryItem?.name : p.category;
    if (productCompanyFilter !== 'all' && pComp !== productCompanyFilter && p.brand !== productCompanyFilter) return false;
    if (productCategoryFilter !== 'all' && pCat !== productCategoryFilter && p.category !== productCategoryFilter) return false;
    if (productSearch) {
      const q = productSearch.toLowerCase();
      const matchSku = p.sku?.toLowerCase().includes(q);
      const matchName = p.name?.toLowerCase().includes(q);
      const matchBrand = (pComp || p.brand)?.toLowerCase().includes(q);
      const matchModel = p.model?.toLowerCase().includes(q);
      if (!matchSku && !matchName && !matchBrand && !matchModel) return false;
    }
    return true;
  });

  const filteredCompanies = companies.filter((c) => {
    if (!companySearch) return true;
    const q = companySearch.toLowerCase();
    return c.name?.toLowerCase().includes(q) || c.country?.toLowerCase().includes(q);
  });

  const filteredCategories = categories.filter((c) => {
    if (!categorySearch) return true;
    const q = categorySearch.toLowerCase();
    return c.name?.toLowerCase().includes(q) || c.slug?.toLowerCase().includes(q) || c.description?.toLowerCase().includes(q);
  });

  const pageItems = <T,>(items: T[]) => items.slice((tablePage - 1) * ADMIN_PAGE_SIZE, tablePage * ADMIN_PAGE_SIZE);
  const pagedOrders = pageItems(orders);
  const pagedUsers = pageItems(users);
  const technicianInTab = (tech: any, tab: string) => tab === 'all' || (tab === 'inactive' ? !tech.active || !tech.userId : tech.active && tech.userId && tech.availability === tab);
  const filteredTechnicians = technicians.filter(tech => technicianInTab(tech, techAvailabilityFilter) && `${tech.name} ${tech.email} ${tech.serviceArea || ''}`.toLowerCase().includes(techSearch.trim().toLowerCase()));
  const pagedTechnicians = pageItems(filteredTechnicians);
  const pagedTechnicianTypes = pageItems(technicianTypes);
  const pagedTechPayments = pageItems(techPayments);
  const pagedAppliances = pageItems(appliances);
  const pagedProducts = pageItems(filteredProducts);
  const pagedCompanies = pageItems(filteredCompanies);
  const pagedCategories = pageItems(filteredCategories);
  const pagedPackages = pageItems(packages);

  // ==========================================
  // PACKAGE ACTIONS
  // ==========================================
  async function createPackage(e: FormEvent) {
    e.preventDefault();
    try {
      await api('/admin/packages', {
        method: 'POST',
        body: JSON.stringify(newPackage),
      });
      setMessage('Package created successfully.');
      setShowCreatePackageModal(false);
      setNewPackage({
        name: '',
        description: '',
        systemType: 'on-grid',
        capacityKwp: 3.0,
        totalPrice: 220000,
        expectedGenerationMonthlyKwh: 360,
        panelQuantity: 6,
        installationPrice: 20000,
        warranty: '5 yr system / 25 yr panel',
        suitableProfile: 'Urban rooftop residence',
      });
      void loadData();
    } catch (err) {
      setMessage((err as Error).message);
    }
  }

  async function updatePackage(e: FormEvent) {
    e.preventDefault();
    if (!editingPackage) return;
    try {
      await api(`/admin/packages/${editingPackage.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          name: editingPackage.name,
          description: editingPackage.description,
          systemType: editingPackage.systemType,
          capacityKwp: Number(editingPackage.capacityKwp),
          totalPrice: Number(editingPackage.totalPrice),
          expectedGenerationMonthlyKwh: Number(editingPackage.expectedGenerationMonthlyKwh),
          panelQuantity: Number(editingPackage.panelQuantity),
          installationPrice: Number(editingPackage.installationPrice),
          warranty: editingPackage.warranty,
          suitableProfile: editingPackage.suitableProfile,
          active: editingPackage.active,
        }),
      });
      setMessage('Package updated.');
      setEditingPackage(null);
      void loadData();
    } catch (err) {
      setMessage((err as Error).message);
    }
  }

  async function deletePackage(id: string) {
    if (!confirm(t('Deactivate this package?'))) return;
    try {
      await api(`/admin/packages/${id}`, { method: 'DELETE' });
      setMessage('Package deactivated.');
      void loadData();
    } catch (err) {
      setMessage((err as Error).message);
    }
  }

  // ==========================================
  // CONTROL PAGE (PRICING & LABELS SAVE)
  // ==========================================
  async function saveControlSettings() {
    try {
      await api('/admin/settings/pricing_settings', {
        method: 'PATCH',
        body: JSON.stringify({
          category: 'pricing',
          data: settings.pricing_settings,
        }),
      });
      setMessage('All pricing rates, costs, documentation terms & custom labels updated successfully!');
      setTimeout(() => setMessage(''), 5000);
    } catch (err) {
      setMessage((err as Error).message);
    }
  }

  return (
    <L as="div" className="admin-page">
      <WorkspaceHeading label="Administration" title={adminPageDetails[activeTab].title} onRefresh={() => void loadData()} busy={loading}>{adminPageDetails[activeTab].description}</WorkspaceHeading>
      {/* Top Notification Banner */}
      {message && (
        <L as="div" className="info-banner" style={{ marginBottom: '16px', background: '#ebf8ff', color: '#2b6cb0', border: '1px solid #bee3f8', borderRadius: '8px', padding: '12px 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <L as="span">{message}</L>
          <L as="button" className="text-button" onClick={() => setMessage('')} type="button" style={{ padding: '0 8px' }} aria-label="Close"> <FiX aria-hidden="true" /></L>
        </L>
      )}

      {loading && (
        <L as="div" style={{ textAlign: 'center', padding: '12px', color: '#718096', fontSize: '13px' }}>
          Loading workspace data…
        </L>
      )}

      {/* ========================================================================= */}
      {/* 1. ORDER MONITOR PAGE (CRUD)                                             */}
      {/* ========================================================================= */}
      {activeTab === 'orders' && (
        <L as="section" className="panel">
          <L as="div" className="panel-heading" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
            <L as="div">
              <L as="span" className="eyebrow">Operational Monitor</L>
              <L as="h2">Customer Order Pipeline & Fulfillment ({orders.length})</L>
            </L>
            <L as="button" className="primary-button" onClick={() => setShowCreateOrderModal(true)} type="button">
              <FiPlus aria-hidden="true" /> Manual Order Entry
            </L>
          </L>

          {/* Filters Bar */}
          <L as="div" className="filters-bar" style={{ display: 'flex', gap: '10px', margin: '16px 0', flexWrap: 'wrap' }}>
            <L as="input"
              placeholder="Search by Order #, Customer, Phone, District..."
              value={orderSearch}
              onChange={(e) => setOrderSearch(e.target.value)}
              style={{ flex: 1, minWidth: '220px' }}
            />
            <L as="select" value={orderFilterStatus} onChange={(e) => setOrderFilterStatus(e.target.value)}>
              <L as="option" value="all">All Statuses</L>
              <L as="option" value="submitted">Submitted</L>
              <L as="option" value="confirmed">Confirmed</L>
              <L as="option" value="site_survey_scheduled">Site Survey Scheduled</L>
              <L as="option" value="in_progress">In Progress</L>
              <L as="option" value="completed">Completed</L>
              <L as="option" value="cancelled">Cancelled</L>
            </L>
            <L as="select" value={orderFilterType} onChange={(e) => setOrderFilterType(e.target.value)}>
              <L as="option" value="all">All Tech Types</L>
              <L as="option" value="solar">Solar PV</L>
              <L as="option" value="wind">Windmill</L>
              <L as="option" value="hybrid">Solar + Wind Hybrid</L>
            </L>
          </L>

          <L as="div" className="admin-table-scroll" tabIndex={0} role="region" aria-label="Scrollable records"><L as="table" className="doc-table-bordered">
            <L as="thead">
              <L as="tr">
                <L as="th">Order Number</L>
                <L as="th">Customer & Location</L>
                <L as="th">System & Tech</L>
                <L as="th">Total Value</L>
                <L as="th">Payment</L>
                <L as="th">Status</L>
                <L as="th">Assigned Tech</L>
                <L as="th">Actions</L>
              </L>
            </L>
            <L as="tbody">
              {orders.length === 0 ? (
                <L as="tr">
                  <L as="td" colSpan={8} style={{ textAlign: 'center', padding: '24px', color: '#a0aec0' }}>
                    No orders matching selected criteria.
                  </L>
                </L>
              ) : (
                pagedOrders.map((order) => (
                  <L as="tr" key={order.id}>
                    <L as="td">
                      <L as="strong">{order.orderNumber}</L>
                      <L as="div" style={{ fontSize: '11px', color: '#718096' }}>
                        {new Date(order.createdAt).toLocaleDateString()}
                      </L>
                    </L>
                    <L as="td">
                      <L as="strong">{order.customerName}</L>
                      <L as="div" style={{ fontSize: '12px', color: '#4a5568' }}>
                        <FiPhone aria-hidden="true" /> {order.contactNumber}
                      </L>
                      <L as="div" style={{ fontSize: '11px', color: '#718096' }}>
                        {order.village}, {order.upazila}, {order.district}
                      </L>
                    </L>
                    <L as="td">
                      <L as="span" className="pill">{order.projectType?.toUpperCase()}</L>
                      <L as="div" style={{ fontSize: '12px', marginTop: '4px' }}>
                        {order.configuration?.system || 'On-Grid'} · {order.configuration?.capacityKwp || 3.0} kWp
                      </L>
                    </L>
                    <L as="td">
                      <L as="strong">BDT {Number(order.totalAmount).toLocaleString()}</L>
                    </L>
                    <L as="td">
                      <L as="span" className={`pill ${order.paymentStatus === 'paid' || order.paymentStatus === 'verified' ? 'success' : ''}`}>
                        {order.paymentStatus?.toUpperCase()}
                      </L>
                      <L as="div" style={{ fontSize: '11px', color: '#718096', marginTop: '2px' }}>
                        Via {order.paymentMethod?.toUpperCase()}
                      </L>
                      {order.paymentMethod === 'cod' && order.paymentStatus === 'pending' && (
                        <L as="button"
                          className="secondary-button"
                          onClick={() => verifyCodPayment(order.id)}
                          type="button"
                          style={{ marginTop: '4px', fontSize: '11px', padding: '3px 8px' }}
                        >
                          Verify COD
                        </L>
                      )}
                    </L>
                    <L as="td">
                      <L as="span" className="pill success">
                        {order.status?.replace(/_/g, ' ').toUpperCase()}
                      </L>
                    </L>
                    <L as="td">
                      {order.technician ? (
                        <L as="div">
                          <L as="strong">{order.technician.name}</L>
                          <L as="div" style={{ fontSize: '11px', color: '#718096' }}>{order.technician.contactNumber}</L>
                        </L>
                      ) : (
                        <L as="span" style={{ color: '#e53e3e', fontSize: '12px' }}>Unassigned</L>
                      )}
                    </L>
                    <L as="td">
                      <L as="div" style={{ display: 'flex', gap: '6px' }}>
                        <L as="button"
                          className="secondary-button"
                          onClick={() => setSelectedOrderDoc(order)}
                          type="button"
                          title="View Full Turnkey BOM & Spec Document"
                          style={{ padding: '4px 8px', fontSize: '12px' }}
                        >
                          <FiFileText aria-hidden="true" /> Document
                        </L>
                        <L as="button"
                          className="secondary-button"
                          onClick={() => { setMessage(''); setEditingOrder({ ...order }); }}
                          type="button"
                          title="Assign technician or manage project"
                          style={{ padding: '4px 8px', fontSize: '12px' }}
                        >
                          <FiEdit2 aria-hidden="true" /> Manage project
                        </L>
                        <L as="button"
                          className="text-button"
                          onClick={() => deleteOrder(order.id)}
                          type="button"
                          title="Delete Order"
                          style={{ color: '#e53e3e', padding: '4px 8px', fontSize: '12px' }}
                        >
                          <FiTrash2 aria-label="Deactivate" />
                        </L>
                      </L>
                    </L>
                  </L>
                ))
              )}
            </L>
          </L></L>
          <Pagination page={tablePage} total={orders.length} onChange={setTablePage} />
        </L>
      )}

      {/* ========================================================================= */}
      {/* 2. USER MANAGEMENT PAGE                                                  */}
      {/* ========================================================================= */}
      {activeTab === 'users' && (
        <L as="section" className="panel">
          <L as="div" className="panel-heading" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
            <L as="div">
              <L as="span" className="eyebrow">Access & Stakeholder Management</L>
              <L as="h2">Registered Users & Clients ({userTotal})</L>
            </L>
            <L as="button" className="primary-button" onClick={() => setShowCreateUserModal(true)} type="button">
              <FiPlus aria-hidden="true" /> Create User
            </L>
          </L>

          <L as="div" className="filters-bar" style={{ display: 'flex', gap: '10px', margin: '16px 0', flexWrap: 'wrap' }}>
            <L as="input"
              placeholder="Search by name, email, phone, district..."
              value={userSearch}
              onChange={(e) => setUserSearch(e.target.value)}
              style={{ flex: 1, minWidth: '220px' }}
            />
            <L as="select" value={userRoleFilter} onChange={(e) => setUserRoleFilter(e.target.value)}>
              <L as="option" value="all">All Roles</L>
              <L as="option" value="customer">Customers</L>
              <L as="option" value="admin">Administrators</L><L as="option" value="technician">Technicians</L><L as="option" value="supplier">Suppliers</L>
            </L>
          </L>

          <L as="div" className="admin-table-scroll" tabIndex={0} role="region" aria-label="Scrollable records"><L as="table" className="doc-table-bordered">
            <L as="thead">
              <L as="tr">
                <L as="th">User Profile</L>
                <L as="th">Role</L>
                <L as="th">Contact</L>
                <L as="th">Location Hierarchy</L>
                <L as="th">Status</L>
                <L as="th">Joined</L>
                <L as="th">Actions</L>
              </L>
            </L>
            <L as="tbody">
              {pagedUsers.map((user) => (
                <L as="tr" key={user.id}>
                  <L as="td">
                    <L as="strong">{user.fullName || 'Anonymous'}</L>
                    <L as="div" style={{ fontSize: '12px', color: '#718096' }}>{user.email}</L>
                  </L>
                  <L as="td">
                    <L as="span" className={`pill ${user.role === 'admin' ? 'success' : ''}`}>
                      {user.role?.toUpperCase()}
                    </L>
                  </L>
                  <L as="td"><FiPhone aria-hidden="true" /> {user.contactNumber || 'N/A'}</L>
                  <L as="td">
                    {user.division ? `${user.division} > ${user.district} > ${user.upazila || ''}` : 'Location unconfigured'}
                  </L>
                  <L as="td">
                    <L as="span" className={`pill ${user.isActive ? 'success' : ''}`}>
                      {user.isActive ? 'ACTIVE' : 'SUSPENDED'}
                    </L>
                  </L>
                  <L as="td">{new Date(user.createdAt).toLocaleDateString()}</L>
                  <L as="td">
                    <L as="div" style={{ display: 'flex', gap: '6px' }}>
                      <L as="button"
                        className="secondary-button"
                        onClick={() => viewUserDetails(user.id)}
                        type="button"
                        style={{ padding: '4px 8px', fontSize: '12px' }}
                      >
                        Profile
                      </L>
                      <L as="button"
                        className="secondary-button"
                        onClick={() => setEditingUser({ ...user })}
                        type="button"
                        style={{ padding: '4px 8px', fontSize: '12px' }}
                      >
                        Edit
                      </L>
                      <L as="button"
                        className="secondary-button"
                        onClick={() => toggleUserActive(user.id, user.isActive)}
                        type="button"
                        style={{ padding: '4px 8px', fontSize: '12px' }}
                      >
                        {user.isActive ? 'Suspend' : 'Activate'}
                      </L>
                      <L as="button"
                        className="text-button"
                        onClick={() => deleteUser(user.id)}
                        type="button"
                        style={{ color: '#e53e3e', padding: '4px 8px', fontSize: '12px' }}
                      >
                        <FiTrash2 aria-label="Deactivate" />
                      </L>
                    </L>
                  </L>
                </L>
              ))}
            </L>
          </L></L>
          <Pagination page={tablePage} total={users.length} onChange={setTablePage} />

          {/* Pagination */}
          <L as="div" style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '16px' }}>
            <L as="button" className="secondary-button" disabled={userPage <= 1} onClick={() => setUserPage((p) => p - 1)}>
              &larr; Prev
            </L>
            <L as="span" style={{ alignSelf: 'center', fontSize: '13px' }}>Page {userPage}</L>
            <L as="button" className="secondary-button" disabled={users.length < 15} onClick={() => setUserPage((p) => p + 1)}>
              Next &rarr;
            </L>
          </L>
        </L>
      )}

      {/* ========================================================================= */}
      {/* 3. TECHNICIAN MANAGEMENT PAGE (CRUD)                                     */}
      {/* ========================================================================= */}
      {activeTab === 'technicians' && (
        <L as="section" className="panel">
          <L as="div" className="panel-heading" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
            <L as="div">
              <L as="span" className="eyebrow">Field Engineering Force</L>
              <L as="h2">Certified Field Technicians ({technicians.length})</L>
            </L>
            <L as="button" className="primary-button" onClick={() => { setTechFormError(''); setNewTech(current => ({ ...current, password: '' })); setShowCreateTechModal(true); }} type="button">
              <FiPlus aria-hidden="true" /> Register Technician
            </L>
          </L>

          <WorkspaceTabs selected={techAvailabilityFilter} onSelect={setTechAvailabilityFilter} tabs={[['all', 'All technicians'], ['available', 'Available'], ['busy', 'Busy on projects'], ['on_leave', 'On leave'], ['inactive', 'Unavailable']].map(([id, label]) => ({ id, label: `${label} (${technicians.filter(tech => technicianInTab(tech, id)).length})` }))} />
          <L as="label" className="workspace-search"><L as="input" aria-label="Search technicians" placeholder="Search name, email or service area" value={techSearch} onChange={event => setTechSearch(event.target.value)} /></L>
          <L as="div" className="admin-table-scroll" tabIndex={0} role="region" aria-label="Scrollable records"><L as="table" className="doc-table-bordered" style={{ marginTop: '16px' }}>
            <L as="thead">
              <L as="tr">
                <L as="th">Technician</L>
                <L as="th">Trade Type</L>
                <L as="th">Contact</L>
                <L as="th">Service Division</L>
                <L as="th">Experience</L>
                <L as="th">Customer rating</L>
                <L as="th">Availability</L>
                <L as="th">Status</L>
                <L as="th">Actions</L>
              </L>
            </L>
            <L as="tbody">
              {pagedTechnicians.map((tech) => (
                <L as="tr" key={tech.id}>
                  <L as="td">
                    <L as="strong">{tech.name}</L>
                    <L as="div" style={{ fontSize: '11px', color: '#718096' }}>{tech.email}</L><L as="small" className="technician-login-state">{tech.userId ? 'Login configured' : 'Set a password in Edit to enable login'}</L>
                  </L>
                  <L as="td">
                    <L as="span" className="pill">{tech.technicianType?.name || 'Solar PV Installer'}</L>
                  </L>
                  <L as="td"><FiPhone aria-hidden="true" /> {tech.contactNumber}</L>
                  <L as="td">{tech.serviceArea || 'Dhaka'}</L>
                  <L as="td">{tech.experienceYears} Years</L>
                  <L as="td">{Number(tech.rating) > 0 ? `${Number(tech.rating).toFixed(1)} / 5` : 'No reviews yet'}</L>
                  <L as="td">
                    <L as="span" className={`pill ${tech.availability === 'available' ? 'success' : ''}`}>
                      {tech.availability?.toUpperCase()}
                    </L>
                  </L>
                  <L as="td">
                    <L as="span" className={`pill ${tech.active ? 'success' : ''}`}>
                      {tech.active ? 'ACTIVE' : 'INACTIVE'}
                    </L>
                  </L>
                  <L as="td">
                    <L as="div" style={{ display: 'flex', gap: '6px' }}>
                      <L as="button"
                        className="secondary-button"
                        onClick={() => viewTechOrders(tech.id, tech.name)}
                        type="button"
                        style={{ padding: '4px 8px', fontSize: '12px' }}
                      >
                        Orders
                      </L>
                      <L as="button"
                        className="secondary-button"
                        onClick={() => { setTechFormError(''); setEditingTech({ ...tech, password: '' }); }}
                        type="button"
                        style={{ padding: '4px 8px', fontSize: '12px' }}
                      >
                        Edit
                      </L>
                      <L as="button"
                        className="text-button"
                        onClick={() => deleteTechnician(tech.id)}
                        type="button"
                        style={{ color: '#e53e3e', padding: '4px 8px', fontSize: '12px' }}
                      >
                        <FiTrash2 aria-label="Deactivate" />
                      </L>
                    </L>
                  </L>
                </L>
              ))}
            </L>
          </L></L>
          <Pagination page={tablePage} total={filteredTechnicians.length} onChange={setTablePage} />
        </L>
      )}

      {/* ========================================================================= */}
      {/* 4. TECHNICIAN TYPES (CRUD)                                               */}
      {/* ========================================================================= */}
      {activeTab === 'technician_types' && (
        <L as="section" className="panel">
          <L as="div" className="panel-heading" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
            <L as="div">
              <L as="span" className="eyebrow">Field Specializations</L>
              <L as="h2">Technician Types & Certification Roles ({technicianTypes.length})</L>
            </L>
            <L as="button" className="primary-button" onClick={() => setShowCreateTypeModal(true)} type="button">
              + New Technician Type
            </L>
          </L>

          <L as="div" className="admin-table-scroll" tabIndex={0} role="region" aria-label="Scrollable records"><L as="table" className="doc-table-bordered" style={{ marginTop: '16px' }}>
            <L as="thead">
              <L as="tr">
                <L as="th">Role Name</L>
                <L as="th">Trade Code</L>
                <L as="th">Description</L>
                <L as="th">Status</L>
                <L as="th">Actions</L>
              </L>
            </L>
            <L as="tbody">
              {pagedTechnicianTypes.map((t) => (
                <L as="tr" key={t.id}>
                  <L as="td"><L as="strong">{t.name}</L></L>
                  <L as="td"><L as="code">{t.code}</L></L>
                  <L as="td">{t.description || 'No description provided'}</L>
                  <L as="td">
                    <L as="span" className={`pill ${t.active ? 'success' : ''}`}>
                      {t.active ? 'ACTIVE' : 'INACTIVE'}
                    </L>
                  </L>
                  <L as="td">
                    <L as="div" style={{ display: 'flex', gap: '6px' }}>
                      <L as="button"
                        className="secondary-button"
                        onClick={() => setEditingType({ ...t })}
                        type="button"
                        style={{ padding: '4px 8px', fontSize: '12px' }}
                      >
                        Edit
                      </L>
                      <L as="button"
                        className="text-button"
                        onClick={() => deleteTechnicianType(t.id)}
                        type="button"
                        style={{ color: '#e53e3e', padding: '4px 8px', fontSize: '12px' }}
                      >
                        <FiTrash2 aria-label="Deactivate" />
                      </L>
                    </L>
                  </L>
                </L>
              ))}
            </L>
          </L></L>
          <Pagination page={tablePage} total={technicianTypes.length} onChange={setTablePage} />
        </L>
      )}

      {/* ========================================================================= */}
      {/* 5. TECHNICIAN PAYMENT MANAGEMENT (CRUD)                                  */}
      {/* ========================================================================= */}
      {activeTab === 'tech_payments' && (
        <L as="section" className="panel">
          <L as="div" className="panel-heading" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
            <L as="div">
              <L as="span" className="eyebrow">Financial Disbursements</L>
              <L as="h2">Technician Compensation & Ledger ({techPayments.length})</L>
            </L>
            <L as="button" className="primary-button" onClick={() => setShowCreatePaymentModal(true)} type="button">
              + Issue Payment Voucher
            </L>
          </L>

          <L as="div" className="admin-table-scroll" tabIndex={0} role="region" aria-label="Scrollable records"><L as="table" className="doc-table-bordered" style={{ marginTop: '16px' }}>
            <L as="thead">
              <L as="tr">
                <L as="th">Voucher / Trx</L>
                <L as="th">Technician</L>
                <L as="th">Amount (BDT)</L>
                <L as="th">Type</L>
                <L as="th">Method</L>
                <L as="th">Reference</L>
                <L as="th">Status</L>
                <L as="th">Actions</L>
              </L>
            </L>
            <L as="tbody">
              {pagedTechPayments.map((p) => (
                <L as="tr" key={p.id}>
                  <L as="td">
                    <L as="code">{p.id.slice(0, 8)}</L>
                    <L as="div" style={{ fontSize: '11px', color: '#718096' }}>
                      {new Date(p.createdAt).toLocaleDateString()}
                    </L>
                  </L>
                  <L as="td">
                    <L as="strong">{p.technician?.name || 'Technician'}</L>
                    <L as="div" style={{ fontSize: '11px', color: '#718096' }}>
                      <FiPhone aria-hidden="true" /> {p.technician?.contactNumber}
                    </L>
                  </L>
                  <L as="td"><L as="strong">BDT {Number(p.amount).toLocaleString()}</L></L>
                  <L as="td"><L as="span" className="pill">{p.paymentType?.replace(/_/g, ' ').toUpperCase()}</L></L>
                  <L as="td">{p.method?.toUpperCase()}</L>
                  <L as="td"><L as="code">{p.reference || 'N/A'}</L></L>
                  <L as="td">
                    <L as="span" className={`pill ${p.status === 'paid' ? 'success' : ''}`}>
                      {p.status?.toUpperCase()}
                    </L>
                  </L>
                  <L as="td">
                    <L as="div" style={{ display: 'flex', gap: '6px' }}>
                      <L as="button"
                        className="secondary-button"
                        onClick={() => setEditingPayment({ ...p })}
                        type="button"
                        style={{ padding: '4px 8px', fontSize: '12px' }}
                      >
                        Edit
                      </L>
                      <L as="button"
                        className="text-button"
                        onClick={() => deletePayment(p.id)}
                        type="button"
                        style={{ color: '#e53e3e', padding: '4px 8px', fontSize: '12px' }}
                      >
                        <FiTrash2 aria-label="Deactivate" />
                      </L>
                    </L>
                  </L>
                </L>
              ))}
            </L>
          </L></L>
          <Pagination page={tablePage} total={techPayments.length} onChange={setTablePage} />
        </L>
      )}

      {/* ========================================================================= */}
      {/* 6. APPLIANCE & LOAD MANAGEMENT (CRUD)                                    */}
      {/* ========================================================================= */}
      {activeTab === 'appliances' && (
        <L as="section" className="panel">
          <L as="div" className="panel-heading" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
            <L as="div">
              <L as="span" className="eyebrow">Electrical Engineering Parameters</L>
              <L as="h2">Appliance Load Schedules & Surge Ratings ({appliances.length})</L>
            </L>
            <L as="button" className="primary-button" onClick={() => setShowCreateApplianceModal(true)} type="button">
              <FiPlus aria-hidden="true" /> Add Appliance
            </L>
          </L>

          <L as="div" className="admin-table-scroll" tabIndex={0} role="region" aria-label="Scrollable records"><L as="table" className="doc-table-bordered" style={{ marginTop: '16px' }}>
            <L as="thead">
              <L as="tr">
                <L as="th">Appliance</L>
                <L as="th">Category</L>
                <L as="th">Continuous (W)</L>
                <L as="th">Surge Power (W)</L>
                <L as="th">Default Daily Hours</L>
                <L as="th">Status</L>
                <L as="th">Actions</L>
              </L>
            </L>
            <L as="tbody">
              {pagedAppliances.map((a) => (
                <L as="tr" key={a.id}>
                  <L as="td">
                    <L as="strong">{a.name}</L>
                    {a.description && <L as="div" style={{ fontSize: '11px', color: '#718096' }}>{a.description}</L>}
                  </L>
                  <L as="td">{a.category}</L>
                  <L as="td">{a.ratedPowerW} W</L>
                  <L as="td">{a.surgePowerW || a.ratedPowerW} W</L>
                  <L as="td">{a.defaultHours} hrs/day</L>
                  <L as="td">
                    <L as="span" className={`pill ${a.active ? 'success' : ''}`}>
                      {a.active ? 'ACTIVE' : 'INACTIVE'}
                    </L>
                  </L>
                  <L as="td">
                    <L as="div" style={{ display: 'flex', gap: '6px' }}>
                      <L as="button"
                        className="secondary-button"
                        onClick={() => setEditingAppliance({ ...a })}
                        type="button"
                        style={{ padding: '4px 8px', fontSize: '12px' }}
                      >
                        Edit
                      </L>
                      <L as="button"
                        className="text-button"
                        onClick={() => deleteAppliance(a.id)}
                        type="button"
                        style={{ color: '#e53e3e', padding: '4px 8px', fontSize: '12px' }}
                      >
                        <FiTrash2 aria-label="Deactivate" />
                      </L>
                    </L>
                  </L>
                </L>
              ))}
            </L>
          </L></L>
          <Pagination page={tablePage} total={appliances.length} onChange={setTablePage} />
        </L>
      )}

      {/* ========================================================================= */}
      {/* 7. SOLAR PANELS & HARDWARE OF DIFFERENT COMPANIES (CRUD)                */}
      {/* ========================================================================= */}
      {activeTab === 'products' && (
        <L as="section" className="panel">
          <L as="div" className="panel-heading" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
            <L as="div">
              <L as="span" className="eyebrow">Tier-1 Hardware Inventory</L>
              <L as="h2">Renewable Energy Equipment Catalog ({filteredProducts.length})</L>
            </L>
            <L as="button" className="primary-button" onClick={() => setShowCreateProductModal(true)} type="button">
              <FiPlus aria-hidden="true" /> Add Hardware Product
            </L>
          </L>

          {/* Filter Bar */}
          <L as="div" className="filters-bar" style={{ display: 'flex', gap: '10px', margin: '16px 0', flexWrap: 'wrap' }}>
            <L as="input"
              placeholder="Search by SKU, Model, Name, Brand..."
              value={productSearch}
              onChange={(e) => setProductSearch(e.target.value)}
              style={{ flex: 1, minWidth: '200px' }}
            />
            <L as="select" value={productCompanyFilter} onChange={(e) => setProductCompanyFilter(e.target.value)}>
              <L as="option" value="all">All companies</L>
              {companyList.map((company) => (
                <L as="option" key={company} value={company}>{company}</L>
              ))}
            </L>
            <L as="select" value={productCategoryFilter} onChange={(e) => setProductCategoryFilter(e.target.value)}>
              <L as="option" value="all">All categories</L>
              {categories.map((c) => (
                <L as="option" key={c.id} value={c.name}>{c.name}</L>
              ))}
              <L as="option" value="Solar Panel">Solar Panel</L>
              <L as="option" value="Wind Turbine">Wind Turbine</L>
              <L as="option" value="Battery">Battery</L>
              <L as="option" value="Inverter">Inverter</L>
              <L as="option" value="Charge Controller">Charge Controller</L>
              <L as="option" value="Mounting Structure">Mounting Structure</L>
              <L as="option" value="Accessories">Accessories</L>
            </L>
          </L>

          <L as="div" className="admin-table-scroll" tabIndex={0} role="region" aria-label="Scrollable records"><L as="table" className="doc-table-bordered">
            <L as="thead">
              <L as="tr">
                <L as="th" style={{ width: '60px' }}>Image</L>
                <L as="th">SKU & Model</L>
                <L as="th">Manufacturer / Brand</L>
                <L as="th">Product Name</L>
                <L as="th">Category</L>
                <L as="th">Capacity / Specs</L>
                <L as="th">Price & Discount</L>
                <L as="th">Stock / Status</L>
                <L as="th">Featured</L>
                <L as="th">Actions</L>
              </L>
            </L>
            <L as="tbody">
              {filteredProducts.length === 0 ? (
                <L as="tr">
                  <L as="td" colSpan={10} style={{ textAlign: 'center', padding: '28px', color: '#a0aec0' }}>
                    No products found matching the criteria.
                  </L>
                </L>
              ) : (
                pagedProducts.map((p) => {
                  const companyName = typeof p.company === 'object' ? p.company?.name : p.company || p.brand || 'General';
                  const categoryName = typeof p.categoryItem === 'object' ? p.categoryItem?.name : p.category;
                  const hasDiscount = p.discountPrice && Number(p.discountPrice) > 0 && Number(p.discountPrice) < Number(p.price);

                  return (
                    <L as="tr" key={p.id}>
                      <L as="td">
                        <L as="div" style={{ width: '48px', height: '48px', borderRadius: '6px', overflow: 'hidden', background: '#f7fafc', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid #e2e8f0' }}>
                          {p.image ? (
                            <L as="img" src={p.image} alt={p.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} onError={(e) => { (e.target as HTMLElement).style.display = 'none'; }} />
                          ) : (
                            <L as="span" style={{ fontSize: '20px' }}><FiZap aria-hidden="true" /></L>
                          )}
                        </L>
                      </L>
                      <L as="td">
                        <L as="code">{p.sku}</L>
                        {p.model && <L as="div" style={{ fontSize: '11px', color: '#718096' }}>Mod: {p.model}</L>}
                      </L>
                      <L as="td">
                        <L as="strong" style={{ color: '#2b6cb0' }}>{companyName}</L>
                      </L>
                      <L as="td">
                        <L as="strong">{p.name}</L>
                      </L>
                      <L as="td">
                        <L as="span" className="pill">{categoryName}</L>
                      </L>
                      <L as="td">
                        {p.capacity ? `${p.capacity} ${p.capacityUnit || 'W'}` : p.wattage ? `${p.wattage} W` : '—'}
                        {p.efficiency ? <L as="div" style={{ fontSize: '11px', color: '#718096' }}>{p.efficiency}% eff</L> : null}
                      </L>
                      <L as="td">
                        {hasDiscount ? (
                          <L as="div">
                            <L as="strong" style={{ color: '#2f855a' }}>BDT {Number(p.discountPrice).toLocaleString()}</L>
                            <L as="div" style={{ fontSize: '11px', color: '#a0aec0', textDecoration: 'line-through' }}>
                              BDT {Number(p.price).toLocaleString()}
                            </L>
                          </L>
                        ) : (
                          <L as="strong">BDT {Number(p.price).toLocaleString()}</L>
                        )}
                        <L as="span" style={{ fontSize: '11px', color: '#718096' }}> / {p.unit || 'unit'}</L>
                      </L>
                      <L as="td">
                        <L as="span" className={`pill ${p.availability === 'in_stock' ? 'success' : p.availability === 'low_stock' ? 'warning' : ''}`}>
                          {p.availability === 'in_stock' ? 'In Stock' : p.availability === 'low_stock' ? 'Low Stock' : p.availability === 'pre_order' ? 'Pre-Order' : 'Out of Stock'}
                        </L>
                        <L as="div" style={{ fontSize: '11px', color: '#718096', marginTop: '2px' }}>{p.stock ?? 0} units</L>
                      </L>
                      <L as="td">
                        {p.featured ? (
                          <L as="span" title="Featured on home page" style={{ color: '#d69e2e', fontSize: '16px' }}>⭐ Yes</L>
                        ) : (
                          <L as="span" style={{ color: '#cbd5e0', fontSize: '12px' }}>No</L>
                        )}
                      </L>
                      <L as="td">
                        <L as="div" style={{ display: 'flex', gap: '6px' }}>
                          <L as="button"
                            className="secondary-button"
                            onClick={() => {
                              setEditingProduct({
                                ...p,
                                companyId: p.companyId || (typeof p.company === 'object' ? p.company?.id : ''),
                                categoryId: p.categoryId || (typeof p.categoryItem === 'object' ? p.categoryItem?.id : ''),
                                galleryImagesText: Array.isArray(p.galleryImages) ? p.galleryImages.join('\n') : '',
                              });
                            }}
                            type="button"
                            style={{ padding: '4px 8px', fontSize: '12px' }}
                          >
                            Edit
                          </L>
                          <L as="button"
                            className="text-button"
                            onClick={() => deleteProduct(p.id)}
                            type="button"
                            style={{ color: '#e53e3e', padding: '4px 8px', fontSize: '12px' }}
                          >
                            <FiTrash2 aria-label="Deactivate" />
                          </L>
                        </L>
                      </L>
                    </L>
                  );
                })
              )}
            </L>
          </L></L>
          <Pagination page={tablePage} total={filteredProducts.length} onChange={setTablePage} />
        </L>
      )}

      {/* ========================================================================= */}
      {/* 8. COMPANIES & BRANDS MANAGEMENT (Section 11)                           */}
      {/* ========================================================================= */}
      {activeTab === 'companies' && (
        <L as="section" className="panel">
          <L as="div" className="panel-heading" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
            <L as="div">
              <L as="span" className="eyebrow">Brand & Manufacturer Network</L>
              <L as="h2">Companies & Equipment Brands ({filteredCompanies.length})</L>
            </L>
            <L as="button" className="primary-button" onClick={() => setShowCreateCompanyModal(true)} type="button">
              <FiPlus aria-hidden="true" /> Add Company / Brand
            </L>
          </L>

          {/* Filter Bar */}
          <L as="div" className="filters-bar" style={{ display: 'flex', gap: '10px', margin: '16px 0', flexWrap: 'wrap' }}>
            <L as="input"
              placeholder="Search by company name, country..."
              value={companySearch}
              onChange={(e) => setCompanySearch(e.target.value)}
              style={{ flex: 1, minWidth: '220px' }}
            />
          </L>

          <L as="div" className="admin-table-scroll" tabIndex={0} role="region" aria-label="Scrollable records"><L as="table" className="doc-table-bordered">
            <L as="thead">
              <L as="tr">
                <L as="th" style={{ width: '60px' }}>Logo</L>
                <L as="th">Company / Brand Name</L>
                <L as="th">Country of Origin</L>
                <L as="th">Website</L>
                <L as="th">Contact Info</L>
                <L as="th">Products Count</L>
                <L as="th">Status</L>
                <L as="th">Actions</L>
              </L>
            </L>
            <L as="tbody">
              {filteredCompanies.length === 0 ? (
                <L as="tr">
                  <L as="td" colSpan={8} style={{ textAlign: 'center', padding: '28px', color: '#a0aec0' }}>
                    No companies found. Click "+ Add Company / Brand" to register one.
                  </L>
                </L>
              ) : (
                pagedCompanies.map((c) => {
                  const companyProductCount = products.filter((p) => p.companyId === c.id || (typeof p.company === 'string' && p.company === c.name)).length;

                  return (
                    <L as="tr" key={c.id}>
                      <L as="td">
                        <L as="div" style={{ width: '48px', height: '48px', borderRadius: '8px', overflow: 'hidden', background: '#f7fafc', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid #e2e8f0' }}>
                          {c.logo ? (
                            <L as="img" src={c.logo} alt={c.name} style={{ width: '100%', height: '100%', objectFit: 'contain', padding: '4px' }} onError={(e) => { (e.target as HTMLElement).style.display = 'none'; }} />
                          ) : (
                            <L as="span" style={{ fontSize: '18px' }}><FiBriefcase aria-hidden="true" /></L>
                          )}
                        </L>
                      </L>
                      <L as="td">
                        <L as="strong" style={{ fontSize: '14px', color: '#2d3748' }}>{c.name}</L>
                        {c.description && (
                          <L as="div" style={{ fontSize: '11px', color: '#718096', maxWidth: '300px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {c.description}
                          </L>
                        )}
                      </L>
                      <L as="td">
                        <L as="span">{c.country || 'International'}</L>
                      </L>
                      <L as="td">
                        {c.website ? (
                          <L as="a" href={c.website} target="_blank" rel="noopener noreferrer" style={{ color: '#3182ce', textDecoration: 'none', fontSize: '12px' }}>
                            {c.website.replace(/^https?:\/\//, '')} ↗
                          </L>
                        ) : (
                          <L as="span" style={{ color: '#a0aec0', fontSize: '12px' }}>—</L>
                        )}
                      </L>
                      <L as="td">
                        <L as="span" style={{ fontSize: '12px', color: '#4a5568' }}>{c.contactInformation || '—'}</L>
                      </L>
                      <L as="td">
                        <L as="span" className="pill">{companyProductCount} items</L>
                      </L>
                      <L as="td">
                        <L as="span" className={`pill ${c.status === 'active' ? 'success' : ''}`}>
                          {c.status?.toUpperCase() || 'ACTIVE'}
                        </L>
                      </L>
                      <L as="td">
                        <L as="div" style={{ display: 'flex', gap: '6px' }}>
                          <L as="button"
                            className="secondary-button"
                            onClick={() => setEditingCompany({ ...c })}
                            type="button"
                            style={{ padding: '4px 8px', fontSize: '12px' }}
                          >
                            Edit
                          </L>
                          <L as="button"
                            className="text-button"
                            onClick={() => deleteCompany(c.id)}
                            type="button"
                            style={{ color: '#e53e3e', padding: '4px 8px', fontSize: '12px' }}
                          >
                            <FiTrash2 aria-label="Deactivate" />
                          </L>
                        </L>
                      </L>
                    </L>
                  );
                })
              )}
            </L>
          </L></L>
          <Pagination page={tablePage} total={filteredCompanies.length} onChange={setTablePage} />
        </L>
      )}

      {/* ========================================================================= */}
      {/* 9. CATEGORIES MANAGEMENT (Section 12)                                   */}
      {/* ========================================================================= */}
      {activeTab === 'categories' && (
        <L as="section" className="panel">
          <L as="div" className="panel-heading" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
            <L as="div">
              <L as="span" className="eyebrow">Equipment Taxonomy</L>
              <L as="h2">Product Categories ({filteredCategories.length})</L>
            </L>
            <L as="button" className="primary-button" onClick={() => setShowCreateCategoryModal(true)} type="button">
              <FiPlus aria-hidden="true" /> Add Category
            </L>
          </L>

          {/* Filter Bar */}
          <L as="div" className="filters-bar" style={{ display: 'flex', gap: '10px', margin: '16px 0', flexWrap: 'wrap' }}>
            <L as="input"
              placeholder="Search category name, slug, description..."
              value={categorySearch}
              onChange={(e) => setCategorySearch(e.target.value)}
              style={{ flex: 1, minWidth: '220px' }}
            />
          </L>

          <L as="div" className="admin-table-scroll" tabIndex={0} role="region" aria-label="Scrollable records"><L as="table" className="doc-table-bordered">
            <L as="thead">
              <L as="tr">
                <L as="th" style={{ width: '50px' }}>Icon</L>
                <L as="th">Category Name</L>
                <L as="th">URL Slug</L>
                <L as="th">Description</L>
                <L as="th">Products Count</L>
                <L as="th">Status</L>
                <L as="th">Actions</L>
              </L>
            </L>
            <L as="tbody">
              {filteredCategories.length === 0 ? (
                <L as="tr">
                  <L as="td" colSpan={7} style={{ textAlign: 'center', padding: '28px', color: '#a0aec0' }}>
                    No categories found. Click "+ Add Category" to create one.
                  </L>
                </L>
              ) : (
                pagedCategories.map((cat) => {
                  const catProductCount = products.filter((p) => p.categoryId === cat.id || p.category === cat.name).length;

                  return (
                    <L as="tr" key={cat.id}>
                      <L as="td" style={{ textAlign: 'center', fontSize: '24px' }}>
                        <CategoryIcon name={cat.name} />
                      </L>
                      <L as="td">
                        <L as="strong" style={{ fontSize: '14px', color: '#2d3748' }}>{cat.name}</L>
                      </L>
                      <L as="td">
                        <L as="code">{cat.slug}</L>
                      </L>
                      <L as="td">
                        <L as="div" className="admin-category-description">
                          {cat.description || '—'}
                        </L>
                      </L>
                      <L as="td">
                        <L as="span" className="pill">{catProductCount} products</L>
                      </L>
                      <L as="td">
                        <L as="span" className={`pill ${cat.status === 'active' ? 'success' : ''}`}>
                          {cat.status?.toUpperCase() || 'ACTIVE'}
                        </L>
                      </L>
                      <L as="td">
                        <L as="div" style={{ display: 'flex', gap: '6px' }}>
                          <L as="button"
                            className="secondary-button"
                            onClick={() => setEditingCategory({ ...cat })}
                            type="button"
                            style={{ padding: '4px 8px', fontSize: '12px' }}
                          >
                            Edit
                          </L>
                          <L as="button"
                            className="text-button"
                            onClick={() => deleteCategory(cat.id)}
                            type="button"
                            style={{ color: '#e53e3e', padding: '4px 8px', fontSize: '12px' }}
                          >
                            <FiTrash2 aria-label="Deactivate" />
                          </L>
                        </L>
                      </L>
                    </L>
                  );
                })
              )}
            </L>
          </L></L>
          <Pagination page={tablePage} total={filteredCategories.length} onChange={setTablePage} />
        </L>
      )}

      {/* ========================================================================= */}
      {/* 8. SOLAR PACKAGES (CRUD)                                                 */}
      {/* ========================================================================= */}
      {activeTab === 'packages' && (
        <L as="section" className="panel">
          <L as="div" className="panel-heading" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
            <L as="div">
              <L as="span" className="eyebrow">Standard Packages</L>
              <L as="h2">Turnkey Recommended Systems ({packages.length})</L>
            </L>
            <L as="button" className="primary-button" onClick={() => setShowCreatePackageModal(true)} type="button">
              <FiPlus aria-hidden="true" /> Create Package
            </L>
          </L>

          <L as="div" className="packages-grid" style={{ marginTop: '16px' }}>
            {pagedPackages.map((pkg) => (
              <L as="div" key={pkg.id} className="package-card" style={{ position: 'relative' }}>
                <L as="span" className="pill">{pkg.systemType?.toUpperCase()}</L>
                <L as="h3">{pkg.name}</L>
                <L as="div" className="package-capacity">{pkg.capacityKwp} kWp</L>
                <L as="p">{pkg.description}</L>
                <L as="div"><L as="strong">Price:</L> BDT {Number(pkg.totalPrice).toLocaleString()}</L>
                <L as="div"><L as="strong">Expected Monthly:</L> ~{pkg.expectedGenerationMonthlyKwh} kWh</L>
                <L as="div" style={{ marginTop: '12px', display: 'flex', gap: '8px' }}>
                  <L as="button"
                    className="secondary-button"
                    onClick={() => setEditingPackage({ ...pkg })}
                    type="button"
                    style={{ flex: 1 }}
                  >
                    <FiEdit2 aria-hidden="true" /> Edit
                  </L>
                  <L as="button"
                    className="text-button"
                    onClick={() => deletePackage(pkg.id)}
                    type="button"
                    style={{ color: '#e53e3e' }}
                  >
                    <FiTrash2 aria-label="Deactivate" />
                  </L>
                </L>
              </L>
            ))}
          </L>
          <Pagination page={tablePage} total={packages.length} onChange={setTablePage} />
        </L>
      )}

      {/* ========================================================================= */}
      {/* 9. CONTROL PAGE (INSTALLATION, DELIVERY, SETUP, COMPONENT, DOCS & LABELS) */}
      {/* ========================================================================= */}
      {activeTab === 'settings' && (
        <L as="section" className="panel">
          <L as="div" className="panel-heading" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
            <L as="div">
              <L as="span" className="eyebrow">Commercial & Engineering Governance</L>
              <L as="h2">System Control: Rates, Fees, Documentation & Dynamic Labels</L>
            </L>
            <L as="button" className="primary-button" onClick={saveControlSettings} type="button">
              <FiSave aria-hidden="true" /> Save settings
            </L>
          </L>

          <L as="div" className="admin-control-settings-grid">
            
            {/* 1. Installation Price & Label */}
            <L as="div" className="control-card-section">
              <L as="h4">1. Installation Price Configuration</L>
              <L as="div" className="form-grid-2">
                <L as="div">
                  <L as="label" style={{ fontSize: '12px', fontWeight: 600, color: '#4a5568' }}>Customer-Facing Label</L>
                  <L as="input"
                    type="text"
                    value={settings.pricing_settings?.installationPriceLabel || ''}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        pricing_settings: { ...settings.pricing_settings, installationPriceLabel: e.target.value },
                      })
                    }
                    placeholder="e.g. Turnkey Installation & Commissioning"
                  />
                </L>
                <L as="div">
                  <L as="label" style={{ fontSize: '12px', fontWeight: 600, color: '#4a5568' }}>Base Installation Rate (BDT / kWp)</L>
                  <L as="input"
                    type="number"
                    value={settings.pricing_settings?.baseInstallationRatePerKwp || 0}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        pricing_settings: { ...settings.pricing_settings, baseInstallationRatePerKwp: Number(e.target.value) },
                      })
                    }
                  />
                </L>
              </L>
            </L>

            {/* 2. Delivery Cost & Label */}
            <L as="div" className="control-card-section">
              <L as="h4">2. Delivery Cost Configuration</L>
              <L as="div" className="form-grid-2">
                <L as="div">
                  <L as="label" style={{ fontSize: '12px', fontWeight: 600, color: '#4a5568' }}>Customer-Facing Label</L>
                  <L as="input"
                    type="text"
                    value={settings.pricing_settings?.deliveryCostLabel || ''}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        pricing_settings: { ...settings.pricing_settings, deliveryCostLabel: e.target.value },
                      })
                    }
                    placeholder="e.g. Regional Logistics & Transport Fee"
                  />
                </L>
                <L as="div">
                  <L as="label" style={{ fontSize: '12px', fontWeight: 600, color: '#4a5568' }}>Base Delivery Fee (BDT)</L>
                  <L as="input"
                    type="number"
                    value={settings.pricing_settings?.deliveryBaseCost || 0}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        pricing_settings: { ...settings.pricing_settings, deliveryBaseCost: Number(e.target.value) },
                      })
                    }
                  />
                </L>
              </L>
            </L>

            {/* 3. Setup Cost & Label */}
            <L as="div" className="control-card-section">
              <L as="h4">3. Setup Cost Configuration</L>
              <L as="div" className="form-grid-2">
                <L as="div">
                  <L as="label" style={{ fontSize: '12px', fontWeight: 600, color: '#4a5568' }}>Customer-Facing Label</L>
                  <L as="input"
                    type="text"
                    value={settings.pricing_settings?.setupCostLabel || ''}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        pricing_settings: { ...settings.pricing_settings, setupCostLabel: e.target.value },
                      })
                    }
                    placeholder="e.g. System Design & Net-Metering Setup"
                  />
                </L>
                <L as="div">
                  <L as="label" style={{ fontSize: '12px', fontWeight: 600, color: '#4a5568' }}>Setup & Engineering Fee (BDT)</L>
                  <L as="input"
                    type="number"
                    value={settings.pricing_settings?.setupAndEngineeringFee || 0}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        pricing_settings: { ...settings.pricing_settings, setupAndEngineeringFee: Number(e.target.value) },
                      })
                    }
                  />
                </L>
              </L>
            </L>

            {/* 4. Component Cost & Label */}
            <L as="div" className="control-card-section">
              <L as="h4">4. Component Cost (BOS / Electrical Protection)</L>
              <L as="div" className="form-grid-2">
                <L as="div">
                  <L as="label" style={{ fontSize: '12px', fontWeight: 600, color: '#4a5568' }}>Customer-Facing Label</L>
                  <L as="input"
                    type="text"
                    value={settings.pricing_settings?.componentCostLabel || ''}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        pricing_settings: { ...settings.pricing_settings, componentCostLabel: e.target.value },
                      })
                    }
                    placeholder="e.g. Balance of System (BOS) & SPD"
                  />
                </L>
                <L as="div">
                  <L as="label" style={{ fontSize: '12px', fontWeight: 600, color: '#4a5568' }}>Component Rate (BDT / kWp)</L>
                  <L as="input"
                    type="number"
                    value={settings.pricing_settings?.componentCostPerKwp || 4500}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        pricing_settings: { ...settings.pricing_settings, componentCostPerKwp: Number(e.target.value) },
                      })
                    }
                  />
                </L>
              </L>
            </L>

            {/* 5. Documentation & Labels */}
            <L as="div" className="control-card-section documentation-control-section">
              <L as="div" className="control-section-heading">
                <L as="div">
                  <L as="span" className="control-section-number">05</L>
                  <L as="h4">Documentation, Legal Terms & Statutory Compliance</L>
                </L>
                <L as="span" className="control-section-badge">Legal & compliance</L>
              </L>
              <L as="p" className="control-section-description">
                Define the fee label, customer-facing warranty terms, and statutory standards shown on project documents.
              </L>
              <L as="div" className="form-grid-2 documentation-fee-grid">
                <L as="div">
                  <L as="label" style={{ fontSize: '12px', fontWeight: 600, color: '#4a5568' }}>Documentation Fee Label</L>
                  <L as="input"
                    type="text"
                    value={settings.pricing_settings?.documentationLabel || ''}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        pricing_settings: { ...settings.pricing_settings, documentationLabel: e.target.value },
                      })
                    }
                    placeholder="e.g. SREDA Net-Metering & Filing Fee"
                  />
                </L>
                <L as="div">
                  <L as="label" style={{ fontSize: '12px', fontWeight: 600, color: '#4a5568' }}>Documentation Fee (BDT)</L>
                  <L as="input"
                    type="number"
                    value={settings.pricing_settings?.documentationAndNemFee || 0}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        pricing_settings: { ...settings.pricing_settings, documentationAndNemFee: Number(e.target.value) },
                      })
                    }
                  />
                </L>
              </L>

              <L as="div" className="documentation-text-grid">
                <L as="div" className="documentation-field">
                <L as="label" style={{ fontSize: '12px', fontWeight: 600, color: '#4a5568' }}>Warranty & Interconnection Agreement Label</L>
                <L as="input"
                  type="text"
                  value={settings.pricing_settings?.documentationTermsLabel || 'Standard Turnkey Warranty & Interconnection Agreement Terms'}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      pricing_settings: { ...settings.pricing_settings, documentationTermsLabel: e.target.value },
                    })
                  }
                  style={{ marginBottom: '6px' }}
                />
                <L as="textarea"
                  rows={3}
                  value={settings.pricing_settings?.documentationTerms || ''}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      pricing_settings: { ...settings.pricing_settings, documentationTerms: e.target.value },
                    })
                  }
                  placeholder="Official warranty and agreement text rendered on generated Installation Documents..."
                />
                </L>
                <L as="div" className="documentation-field">
                <L as="label" style={{ fontSize: '12px', fontWeight: 600, color: '#4a5568' }}>Standards & Compliance Label</L>
                <L as="input"
                  type="text"
                  value={settings.pricing_settings?.complianceNoticeLabel || 'Technical Standards & Quality Certification Notice'}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      pricing_settings: { ...settings.pricing_settings, complianceNoticeLabel: e.target.value },
                    })
                  }
                  style={{ marginBottom: '6px' }}
                />
                <L as="textarea"
                  rows={2}
                  value={settings.pricing_settings?.complianceNotice || ''}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      pricing_settings: { ...settings.pricing_settings, complianceNotice: e.target.value },
                    })
                  }
                  placeholder="IEC & BNBC compliance notes..."
                />
                </L>
              </L>
            </L>

            {/* 6. Commercial Tax & Discount Settings */}
            <L as="div" className="control-card-section" style={{ gridColumn: '1 / -1' }}>
              <L as="h4">6. Financial Taxation & Promotional Discounts</L>
              <L as="div" className="form-grid-2">
                <L as="div">
                  <L as="label" style={{ fontSize: '12px', fontWeight: 600, color: '#4a5568' }}>Standard VAT / Tax Rate (%)</L>
                  <L as="input"
                    type="number"
                    step="0.1"
                    value={settings.pricing_settings?.vatTaxPercent || 5.0}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        pricing_settings: { ...settings.pricing_settings, vatTaxPercent: Number(e.target.value) },
                      })
                    }
                  />
                </L>
                <L as="div">
                  <L as="label" style={{ fontSize: '12px', fontWeight: 600, color: '#4a5568' }}>Default Promotional Discount (%)</L>
                  <L as="input"
                    type="number"
                    step="0.1"
                    value={settings.pricing_settings?.defaultPromotionalDiscountPercent || 0}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        pricing_settings: { ...settings.pricing_settings, defaultPromotionalDiscountPercent: Number(e.target.value) },
                      })
                    }
                  />
                </L>
              </L>
            </L>

          </L>


        </L>
      )}

      {/* ========================================================================= */}
      {/* MODALS SECTION                                                           */}
      {/* ========================================================================= */}

      {/* 1. Modal: Create Order */}
      {showCreateOrderModal && (
        <L as="div" className="admin-modal-overlay">
          <L as="div" className="admin-modal-card">
            <L as="div" className="admin-modal-header">
              <L as="h3">Create New Manual Order</L>
              <L as="button" className="text-button" onClick={() => setShowCreateOrderModal(false)} aria-label="Close"> <FiX aria-hidden="true" /></L>
            </L>
            <L as="form" onSubmit={createOrder}>
              <L as="div" className="form-grid-2">
                <L as="div">
                  <L as="label">Customer Name</L>
                  <L as="input" required value={newOrderForm.customerName} onChange={(e) => setNewOrderForm({ ...newOrderForm, customerName: e.target.value })} />
                </L>
                <L as="div">
                  <L as="label">Contact Phone</L>
                  <L as="input" required value={newOrderForm.contactNumber} onChange={(e) => setNewOrderForm({ ...newOrderForm, contactNumber: e.target.value })} />
                </L>
                <L as="div">
                  <L as="label">Customer Email</L>
                  <L as="input" type="email" value={newOrderForm.email} onChange={(e) => setNewOrderForm({ ...newOrderForm, email: e.target.value })} />
                </L>
                <L as="div">
                  <L as="label">District</L>
                  <L as="input" required value={newOrderForm.district} onChange={(e) => setNewOrderForm({ ...newOrderForm, district: e.target.value })} />
                </L>
                <L as="div">
                  <L as="label">Upazila</L>
                  <L as="input" required value={newOrderForm.upazila} onChange={(e) => setNewOrderForm({ ...newOrderForm, upazila: e.target.value })} />
                </L>
                <L as="div">
                  <L as="label">Village / Street</L>
                  <L as="input" required value={newOrderForm.village} onChange={(e) => setNewOrderForm({ ...newOrderForm, village: e.target.value })} />
                </L>
                <L as="div">
                  <L as="label">Project Type</L>
                  <L as="select" value={newOrderForm.projectType} onChange={(e) => setNewOrderForm({ ...newOrderForm, projectType: e.target.value })}>
                    <L as="option" value="solar">Solar PV</L>
                    <L as="option" value="wind">Windmill</L>
                    <L as="option" value="hybrid">Solar + Wind Hybrid</L>
                  </L>
                </L>
                <L as="div">
                  <L as="label">System Type</L>
                  <L as="select" value={newOrderForm.systemType} onChange={(e) => setNewOrderForm({ ...newOrderForm, systemType: e.target.value })}>
                    <L as="option" value="on-grid">On-Grid</L>
                    <L as="option" value="off-grid">Off-Grid</L>
                    <L as="option" value="hybrid-grid">High-Grid (Hybrid UPS)</L>
                  </L>
                </L>
                <L as="div">
                  <L as="label">Capacity (kWp)</L>
                  <L as="input" type="number" step="0.1" value={newOrderForm.capacityKwp} onChange={(e) => setNewOrderForm({ ...newOrderForm, capacityKwp: Number(e.target.value) })} />
                </L>
                <L as="div">
                  <L as="label">Total Amount (BDT)</L>
                  <L as="input" type="number" value={newOrderForm.totalAmount} onChange={(e) => setNewOrderForm({ ...newOrderForm, totalAmount: Number(e.target.value) })} />
                </L>
                <L as="div">
                  <L as="label">Payment Method</L>
                  <L as="select" value={newOrderForm.paymentMethod} onChange={(e) => setNewOrderForm({ ...newOrderForm, paymentMethod: e.target.value })}>
                    <L as="option" value="cod">Cash on Delivery (COD)</L>
                    <L as="option" value="sslcommerz">Online (SSLCommerz)</L>
                    <L as="option" value="bank_transfer">Bank Wire</L>
                  </L>
                </L>
                <L as="div">
                  <L as="label">Payment Status</L>
                  <L as="select" value={newOrderForm.paymentStatus} onChange={(e) => setNewOrderForm({ ...newOrderForm, paymentStatus: e.target.value })}>
                    <L as="option" value="pending">Pending</L>
                    <L as="option" value="verified">Verified</L>
                    <L as="option" value="paid">Paid</L>
                  </L>
                </L>
                <L as="div">
                  <L as="label">Assign Technician</L>
                  <L as="select" value={newOrderForm.technicianId} onChange={(e) => setNewOrderForm({ ...newOrderForm, technicianId: e.target.value })}>
                    <L as="option" value="">-- No Technician --</L>
                    {technicians.filter((t) => t.active && t.userId && t.availability === 'available').map((t) => (
                      <L as="option" key={t.id} value={t.id}>{t.name} ({t.serviceArea})</L>
                    ))}
                  </L>
                </L>
                <L as="div">
                  <L as="label">Order Lifecycle Status</L>
                  <L as="select" value={newOrderForm.status} onChange={(e) => setNewOrderForm({ ...newOrderForm, status: e.target.value })}>
                    <L as="option" value="submitted">Submitted</L>
                    <L as="option" value="confirmed">Confirmed</L>
                    <L as="option" value="site_survey_scheduled">Site Survey Scheduled</L>
                    <L as="option" value="in_progress">In Progress</L>
                    <L as="option" value="completed">Completed</L>
                  </L>
                </L>
              </L>
              <L as="div" style={{ marginTop: '12px' }}>
                <L as="label">Engineering & Logistics Notes</L>
                <L as="textarea" rows={2} value={newOrderForm.notes} onChange={(e) => setNewOrderForm({ ...newOrderForm, notes: e.target.value })} />
              </L>
              <L as="div" className="admin-modal-footer">
                <L as="button" className="secondary-button" type="button" onClick={() => setShowCreateOrderModal(false)}>Cancel</L>
                <L as="button" className="primary-button" type="submit">Create Order</L>
              </L>
            </L>
          </L>
        </L>
      )}

      {/* 2. Modal: Edit Order */}
      {editingOrder && (
        <L as="div" className="admin-modal-overlay">
          <L as="div" className="admin-modal-card">
            <L as="div" className="admin-modal-header">
              <L as="h3">Manage project: {editingOrder.orderNumber}</L>
              <L as="button" className="text-button" onClick={() => setEditingOrder(null)} aria-label="Close"> <FiX aria-hidden="true" /></L>
            </L>
            <L as="form" onSubmit={updateOrder}>
              {editingOrder.status === 'completed' && editingOrder.technicianId && <ProjectFeedback order={editingOrder} />}
              {message && <L as="p" className="workspace-notice" role="status">{message}</L>}
              <L as="div" className="form-grid-2">
                <L as="div">
                  <L as="label">Lifecycle Status</L>
                  <L as="select" value={editingOrder.status} onChange={(e) => setEditingOrder({ ...editingOrder, status: e.target.value })}>
                    <L as="option" value="submitted">Submitted</L>
                    <L as="option" value="confirmed">Confirmed</L>
                    <L as="option" value="site_survey_scheduled">Site Survey Scheduled</L>
                    <L as="option" value="assigned">Technician Assigned</L>
                    <L as="option" value="installation_in_progress">Installation In Progress</L>
                    <L as="option" value="in_progress">In Progress</L>
                    <L as="option" value="completed">Completed</L>
                    <L as="option" value="cancelled">Cancelled</L>
                  </L>
                </L>
                <L as="div">
                  <L as="label">Payment Status</L>
                  <L as="select" value={editingOrder.paymentStatus} onChange={(e) => setEditingOrder({ ...editingOrder, paymentStatus: e.target.value })}>
                    <L as="option" value="pending">Pending</L>
                    <L as="option" value="verified">Verified</L>
                    <L as="option" value="paid">Paid</L>
                    <L as="option" value="failed">Failed</L>
                  </L>
                </L>
                <L as="div">
                  <L as="label" htmlFor="admin-order-technician">Assigned Technician</L>
                  <L as="select" id="admin-order-technician" disabled={['completed', 'cancelled', 'refunded', 'in_progress', 'installation_in_progress'].includes(editingOrder.status)} value={editingOrder.technicianId || ''} onChange={(e) => setEditingOrder({ ...editingOrder, technicianId: e.target.value })}>
                    <L as="option" value="">-- No Technician --</L>
                    {technicians.filter((t) => t.active && t.userId && (t.availability === 'available' || t.id === editingOrder.technicianId)).map((t) => (
                      <L as="option" key={t.id} value={t.id}>{t.name} ({t.serviceArea})</L>
                    ))}
                  </L>
                </L>
                <L as="div">
                  <L as="label" htmlFor="admin-order-schedule">Scheduled Date / Window</L>
                  <L as="input" id="admin-order-schedule" type="date" value={editingOrder.scheduledDate || ''} onChange={(e) => setEditingOrder({ ...editingOrder, scheduledDate: e.target.value })} placeholder="e.g. 2026-10-05" />
                </L>
              </L>
              <L as="div" style={{ marginTop: '12px' }}>
                <L as="label">Admin & Field Notes</L>
                <L as="textarea" rows={3} value={editingOrder.notes || ''} onChange={(e) => setEditingOrder({ ...editingOrder, notes: e.target.value })} />
              </L>
              <L as="div" className="admin-modal-footer">
                <L as="button" className="secondary-button" type="button" onClick={() => setEditingOrder(null)}>Cancel</L>
                <L as="button" className="primary-button" type="submit">Save Changes</L>
              </L>
            </L>
          </L>
        </L>
      )}

      {/* 3. Modal: Create User */}
      {showCreateUserModal && (
        <L as="div" className="admin-modal-overlay">
          <L as="div" className="admin-modal-card">
            <L as="div" className="admin-modal-header">
              <L as="h3">Create User Account</L>
              <L as="button" className="text-button" onClick={() => setShowCreateUserModal(false)} aria-label="Close"> <FiX aria-hidden="true" /></L>
            </L>
            <L as="form" onSubmit={createUser}>
              <L as="div" className="form-grid-2">
                <L as="div">
                  <L as="label">Full Name</L>
                  <L as="input" required value={newUserForm.fullName} onChange={(e) => setNewUserForm({ ...newUserForm, fullName: e.target.value })} />
                </L>
                <L as="div">
                  <L as="label">Email Address</L>
                  <L as="input" required type="email" value={newUserForm.email} onChange={(e) => setNewUserForm({ ...newUserForm, email: e.target.value })} />
                </L>
                <L as="div">
                  <L as="label">Password</L>
                  <PasswordInput required minLength={12} maxLength={128} autoComplete="new-password" value={newUserForm.password} onChange={(e) => setNewUserForm({ ...newUserForm, password: e.target.value })} />
                </L>
                <L as="div">
                  <L as="label">Role</L>
                  <L as="select" value={newUserForm.role} onChange={(e) => setNewUserForm({ ...newUserForm, role: e.target.value })}>
                    <L as="option" value="customer">Customer</L>
                    <L as="option" value="admin">Administrator</L>
                  </L>
                </L>
                <L as="div">
                  <L as="label">Contact Phone</L>
                  <L as="input" required value={newUserForm.contactNumber} onChange={(e) => setNewUserForm({ ...newUserForm, contactNumber: e.target.value })} />
                </L>
                <L as="div">
                  <L as="label">Division</L>
                  <L as="input" required value={newUserForm.division} onChange={(e) => setNewUserForm({ ...newUserForm, division: e.target.value })} />
                </L>
                <L as="div">
                  <L as="label">District</L>
                  <L as="input" required value={newUserForm.district} onChange={(e) => setNewUserForm({ ...newUserForm, district: e.target.value })} />
                </L>
                <L as="div">
                  <L as="label">Upazila</L>
                  <L as="input" required value={newUserForm.upazila} onChange={(e) => setNewUserForm({ ...newUserForm, upazila: e.target.value })} />
                </L>
              </L>
              <L as="div" className="admin-modal-footer">
                <L as="button" className="secondary-button" type="button" onClick={() => setShowCreateUserModal(false)}>Cancel</L>
                <L as="button" className="primary-button" type="submit">Create User</L>
              </L>
            </L>
          </L>
        </L>
      )}

      {/* 4. Modal: Edit User */}
      {editingUser && (
        <L as="div" className="admin-modal-overlay">
          <L as="div" className="admin-modal-card">
            <L as="div" className="admin-modal-header">
              <L as="h3">Edit User: {editingUser.email}</L>
              <L as="button" className="text-button" onClick={() => setEditingUser(null)} aria-label="Close"> <FiX aria-hidden="true" /></L>
            </L>
            <L as="form" onSubmit={updateUser}>
              <L as="div" className="form-grid-2">
                <L as="div">
                  <L as="label">Full Name</L>
                  <L as="input" required value={editingUser.fullName} onChange={(e) => setEditingUser({ ...editingUser, fullName: e.target.value })} />
                </L>
                <L as="div">
                  <L as="label">Phone Number</L>
                  <L as="input" required value={editingUser.contactNumber || ''} onChange={(e) => setEditingUser({ ...editingUser, contactNumber: e.target.value })} />
                </L>
                <L as="div">
                  <L as="label">Role</L>
                  <L as="select" value={editingUser.role} onChange={(e) => setEditingUser({ ...editingUser, role: e.target.value })}>
                    <L as="option" value="customer">Customer</L>
                    <L as="option" value="admin">Administrator</L>
                  </L>
                </L>
                <L as="div">
                  <L as="label">Status</L>
                  <L as="select" value={editingUser.isActive ? 'active' : 'suspended'} onChange={(e) => setEditingUser({ ...editingUser, isActive: e.target.value === 'active' })}>
                    <L as="option" value="active">Active</L>
                    <L as="option" value="suspended">Suspended</L>
                  </L>
                </L>
              </L>
              <L as="div" className="admin-modal-footer">
                <L as="button" className="secondary-button" type="button" onClick={() => setEditingUser(null)}>Cancel</L>
                <L as="button" className="primary-button" type="submit">Save Changes</L>
              </L>
            </L>
          </L>
        </L>
      )}

      {/* 5. Modal: View User Details */}
      {selectedUserDetails && (
        <L as="div" className="admin-modal-overlay">
          <L as="div" className="admin-modal-card" style={{ maxWidth: '750px' }}>
            <L as="div" className="admin-modal-header">
              <L as="h3">User Profile: {selectedUserDetails.user.fullName}</L>
              <L as="button" className="text-button" onClick={() => setSelectedUserDetails(null)} aria-label="Close"> <FiX aria-hidden="true" /></L>
            </L>
            <L as="div">
              <L as="p"><L as="strong">Email:</L> {selectedUserDetails.user.email} · <L as="strong">Phone:</L> {selectedUserDetails.user.contactNumber}</L>
              <L as="p"><L as="strong">Location:</L> {selectedUserDetails.user.village}, {selectedUserDetails.user.upazila}, {selectedUserDetails.user.district}, {selectedUserDetails.user.division}</L>
              
              <L as="h4" style={{ marginTop: '16px', borderBottom: '1px solid #e2e8f0', paddingBottom: '6px' }}>
                Associated Orders ({selectedUserDetails.orders?.length || 0})
              </L>
              {selectedUserDetails.orders?.length > 0 ? (
                <L as="div" className="admin-table-scroll" tabIndex={0} role="region" aria-label="Scrollable records"><L as="table" className="doc-table-bordered" style={{ fontSize: '11px' }}>
                  <L as="thead">
                    <L as="tr"><L as="th">Order #</L><L as="th">Type</L><L as="th">Amount</L><L as="th">Status</L></L>
                  </L>
                  <L as="tbody">
                    {selectedUserDetails.orders.map((o: any) => (
                      <L as="tr" key={o.id}>
                        <L as="td">{o.orderNumber}</L>
                        <L as="td">{o.projectType}</L>
                        <L as="td">BDT {Number(o.totalAmount).toLocaleString()}</L>
                        <L as="td"><L as="span" className="pill">{o.status}</L></L>
                      </L>
                    ))}
                  </L>
                </L></L>
              ) : <L as="small" style={{ color: '#718096' }}>No orders placed yet.</L>}
            </L>
            <L as="div" className="admin-modal-footer">
              <L as="button" className="secondary-button" type="button" onClick={() => setSelectedUserDetails(null)}>Close</L>
            </L>
          </L>
        </L>
      )}

      {/* 6. Modal: Create Technician */}
      {showCreateTechModal && (
        <L as="div" className="admin-modal-overlay">
          <L as="div" className="admin-modal-card">
            <L as="div" className="admin-modal-header">
              <L as="h3">Register technician & login</L>
              <L as="button" className="text-button" onClick={() => { if (!techSaving) { setShowCreateTechModal(false); setNewTech(current => ({ ...current, password: '' })); } }} aria-label="Close"> <FiX aria-hidden="true" /></L>
            </L>
            <L as="form" onSubmit={createTechnician}>
              <L as="p" className="professional-account-note">Create the technician profile and its login account together. Use a password of at least 12 characters.</L>
              {techFormError && <L as="p" className="workspace-notice is-error" role="alert">{techFormError}</L>}
              <L as="div" className="form-grid-2">
                <L as="div">
                  <L as="label">Full Name</L>
                  <L as="input" required aria-label="Technician full name" value={newTech.name} onChange={(e) => setNewTech({ ...newTech, name: e.target.value })} />
                </L>
                <L as="div">
                  <L as="label">Contact Phone</L>
                  <L as="input" required aria-label="Technician phone" value={newTech.contactNumber} onChange={(e) => setNewTech({ ...newTech, contactNumber: e.target.value })} />
                </L>
                <L as="div">
                  <L as="label">Email Address</L>
                  <L as="input" required type="email" aria-label="Technician email" autoComplete="off" value={newTech.email} onChange={(e) => setNewTech({ ...newTech, email: e.target.value })} />
                </L>
                <L as="div"><L as="label" htmlFor="technician-create-password">Login password</L><PasswordInput id="technician-create-password" aria-label="Login password" autoComplete="new-password" minLength={12} maxLength={128} required value={newTech.password} onChange={event => setNewTech({ ...newTech, password: event.target.value })} /></L>
                <L as="div">
                  <L as="label">Technician Specialization</L>
                  <L as="select" value={newTech.technicianTypeId} onChange={(e) => setNewTech({ ...newTech, technicianTypeId: e.target.value })}>
                    <L as="option" value="">-- Select Trade Type --</L>
                    {technicianTypes.map((t) => (
                      <L as="option" key={t.id} value={t.id}>{t.name}</L>
                    ))}
                  </L>
                </L>
                <L as="div">
                  <L as="label">Service Area / Division</L>
                  <L as="input" value={newTech.serviceArea} onChange={(e) => setNewTech({ ...newTech, serviceArea: e.target.value })} />
                </L>
                <L as="div">
                  <L as="label">Years of Experience</L>
                  <L as="input" type="number" value={newTech.experienceYears} onChange={(e) => setNewTech({ ...newTech, experienceYears: Number(e.target.value) })} />
                </L>
              </L>
              <L as="div" style={{ marginTop: '12px' }}>
                <L as="label">Station / Residential Address</L>
                <L as="input" value={newTech.address} onChange={(e) => setNewTech({ ...newTech, address: e.target.value })} />
              </L>
              <L as="div" className="admin-modal-footer">
                <L as="button" className="secondary-button" type="button" onClick={() => { if (!techSaving) { setShowCreateTechModal(false); setNewTech(current => ({ ...current, password: '' })); } }}>Cancel</L>
                <L as="button" className="primary-button" type="submit" disabled={techSaving}>{techSaving ? 'Creating…' : 'Create technician account'}</L>
              </L>
            </L>
          </L>
        </L>
      )}

      {/* 7. Modal: Edit Technician */}
      {editingTech && (
        <L as="div" className="admin-modal-overlay">
          <L as="div" className="admin-modal-card">
            <L as="div" className="admin-modal-header">
              <L as="h3">Edit Technician: {editingTech.name}</L>
              <L as="button" className="text-button" onClick={() => setEditingTech(null)} aria-label="Close"> <FiX aria-hidden="true" /></L>
            </L>
            <L as="form" onSubmit={updateTechnician}>
              {techFormError && <L as="p" className="workspace-notice is-error" role="alert">{techFormError}</L>}
              <L as="div" className="form-grid-2">
                <L as="div">
                  <L as="label">Full Name</L>
                  <L as="input" required value={editingTech.name} onChange={(e) => setEditingTech({ ...editingTech, name: e.target.value })} />
                </L>
                <L as="div">
                  <L as="label">Contact Phone</L>
                  <L as="input" required value={editingTech.contactNumber} onChange={(e) => setEditingTech({ ...editingTech, contactNumber: e.target.value })} />
                </L>
                <L as="div">
                  <L as="label">Email Address</L>
                  <L as="input" required type="email" value={editingTech.email} onChange={(e) => setEditingTech({ ...editingTech, email: e.target.value })} />
                </L>
                <L as="div"><L as="label" htmlFor="technician-edit-password">{editingTech.userId ? 'New login password (optional)' : 'Set up login password'}</L><PasswordInput id="technician-edit-password" aria-label="Technician login password" autoComplete="new-password" minLength={12} maxLength={128} required={!editingTech.userId} value={editingTech.password || ''} onChange={event => setEditingTech({ ...editingTech, password: event.target.value })} /><L as="small" className="professional-account-note">{editingTech.userId ? 'Leave empty to keep the current password.' : 'Enter at least 12 characters to create a linked technician login.'}</L></L>
                <L as="div">
                  <L as="label">Specialization</L>
                  <L as="select" value={editingTech.technicianTypeId || ''} onChange={(e) => setEditingTech({ ...editingTech, technicianTypeId: e.target.value })}>
                    <L as="option" value="">-- Select Type --</L>
                    {technicianTypes.map((t) => (
                      <L as="option" key={t.id} value={t.id}>{t.name}</L>
                    ))}
                  </L>
                </L>
                <L as="div">
                  <L as="label">Service Area</L>
                  <L as="input" value={editingTech.serviceArea || ''} onChange={(e) => setEditingTech({ ...editingTech, serviceArea: e.target.value })} />
                </L>
                <L as="div">
                  <L as="label">Availability</L>
                  <L as="select" value={editingTech.availability} onChange={(e) => setEditingTech({ ...editingTech, availability: e.target.value })}>
                    <L as="option" value="available">Available</L>
                    <L as="option" value="busy">Busy</L>
                    <L as="option" value="on_leave">On Leave</L>
                  </L>
                </L>
              </L>
              <L as="div" className="admin-modal-footer">
                <L as="button" className="secondary-button" type="button" onClick={() => setEditingTech(null)}>Cancel</L>
                <L as="button" className="primary-button" type="submit" disabled={techSaving}>{techSaving ? 'Saving…' : 'Save changes'}</L>
              </L>
            </L>
          </L>
        </L>
      )}

      {/* 8. Modal: View Technician Assigned Orders */}
      {selectedTechOrders && (
        <L as="div" className="admin-modal-overlay">
          <L as="div" className="admin-modal-card" style={{ maxWidth: '750px' }}>
            <L as="div" className="admin-modal-header">
              <L as="h3">Assigned Orders: {selectedTechName}</L>
              <L as="button" className="text-button" onClick={() => setSelectedTechOrders(null)} aria-label="Close"> <FiX aria-hidden="true" /></L>
            </L>
            <L as="div">
              {selectedTechOrders.length === 0 ? (
                <L as="p" style={{ color: '#718096' }}>No active field orders assigned currently.</L>
              ) : (
                <L as="div" className="admin-table-scroll" tabIndex={0} role="region" aria-label="Scrollable records"><L as="table" className="doc-table-bordered">
                  <L as="thead">
                    <L as="tr"><L as="th">Order #</L><L as="th">Customer</L><L as="th">Location</L><L as="th">Status</L><L as="th">Scheduled</L></L>
                  </L>
                  <L as="tbody">
                    {selectedTechOrders.map((o) => (
                      <L as="tr" key={o.id}>
                        <L as="td"><L as="strong">{o.orderNumber}</L></L>
                        <L as="td">{o.customerName} (<FiPhone aria-hidden="true" /> {o.contactNumber})</L>
                        <L as="td">{o.upazila}, {o.district}</L>
                        <L as="td"><L as="span" className="pill">{o.status}</L></L>
                        <L as="td">{o.scheduledDate || 'Unscheduled'}</L>
                      </L>
                    ))}
                  </L>
                </L></L>
              )}
            </L>
            <L as="div" className="admin-modal-footer">
              <L as="button" className="secondary-button" type="button" onClick={() => setSelectedTechOrders(null)}>Close</L>
            </L>
          </L>
        </L>
      )}

      {/* 9. Modal: Create Technician Type */}
      {showCreateTypeModal && (
        <L as="div" className="admin-modal-overlay">
          <L as="div" className="admin-modal-card">
            <L as="div" className="admin-modal-header">
              <L as="h3">Create Technician Type</L>
              <L as="button" className="text-button" onClick={() => setShowCreateTypeModal(false)} aria-label="Close"> <FiX aria-hidden="true" /></L>
            </L>
            <L as="form" onSubmit={createTechnicianType}>
              <L as="div" className="form-grid-2">
                <L as="div">
                  <L as="label">Type / Role Name</L>
                  <L as="input" required placeholder="e.g. High-Voltage Substation Lead" value={newType.name} onChange={(e) => setNewType({ ...newType, name: e.target.value })} />
                </L>
                <L as="div">
                  <L as="label">Code</L>
                  <L as="input" required placeholder="e.g. HV_LEAD" value={newType.code} onChange={(e) => setNewType({ ...newType, code: e.target.value.toUpperCase() })} />
                </L>
              </L>
              <L as="div" style={{ marginTop: '12px' }}>
                <L as="label">Description</L>
                <L as="textarea" rows={2} value={newType.description} onChange={(e) => setNewType({ ...newType, description: e.target.value })} />
              </L>
              <L as="div" className="admin-modal-footer">
                <L as="button" className="secondary-button" type="button" onClick={() => setShowCreateTypeModal(false)}>Cancel</L>
                <L as="button" className="primary-button" type="submit">Create Type</L>
              </L>
            </L>
          </L>
        </L>
      )}

      {/* 10. Modal: Edit Technician Type */}
      {editingType && (
        <L as="div" className="admin-modal-overlay">
          <L as="div" className="admin-modal-card">
            <L as="div" className="admin-modal-header">
              <L as="h3">Edit Technician Type: {editingType.name}</L>
              <L as="button" className="text-button" onClick={() => setEditingType(null)} aria-label="Close"> <FiX aria-hidden="true" /></L>
            </L>
            <L as="form" onSubmit={updateTechnicianType}>
              <L as="div" className="form-grid-2">
                <L as="div">
                  <L as="label">Type / Role Name</L>
                  <L as="input" required value={editingType.name} onChange={(e) => setEditingType({ ...editingType, name: e.target.value })} />
                </L>
                <L as="div">
                  <L as="label">Code</L>
                  <L as="input" required value={editingType.code} onChange={(e) => setEditingType({ ...editingType, code: e.target.value })} />
                </L>
              </L>
              <L as="div" style={{ marginTop: '12px' }}>
                <L as="label">Description</L>
                <L as="textarea" rows={2} value={editingType.description || ''} onChange={(e) => setEditingType({ ...editingType, description: e.target.value })} />
              </L>
              <L as="div" className="admin-modal-footer">
                <L as="button" className="secondary-button" type="button" onClick={() => setEditingType(null)}>Cancel</L>
                <L as="button" className="primary-button" type="submit">Save Changes</L>
              </L>
            </L>
          </L>
        </L>
      )}

      {/* 11. Modal: Create Technician Payment */}
      {showCreatePaymentModal && (
        <L as="div" className="admin-modal-overlay">
          <L as="div" className="admin-modal-card">
            <L as="div" className="admin-modal-header">
              <L as="h3">Issue Technician Payment Voucher</L>
              <L as="button" className="text-button" onClick={() => setShowCreatePaymentModal(false)} aria-label="Close"> <FiX aria-hidden="true" /></L>
            </L>
            <L as="form" onSubmit={createPayment}>
              <L as="div" className="form-grid-2">
                <L as="div">
                  <L as="label">Select Technician</L>
                  <L as="select" required value={newTechPayment.technicianId} onChange={(e) => setNewTechPayment({ ...newTechPayment, technicianId: e.target.value })}>
                    <L as="option" value="">-- Choose Technician --</L>
                    {technicians.map((t) => (
                      <L as="option" key={t.id} value={t.id}>{t.name} ({t.contactNumber})</L>
                    ))}
                  </L>
                </L>
                <L as="div">
                  <L as="label">Linked Order (Optional)</L>
                  <L as="select" value={newTechPayment.orderId} onChange={(e) => setNewTechPayment({ ...newTechPayment, orderId: e.target.value })}>
                    <L as="option" value="">-- No Direct Order --</L>
                    {orders.map((o) => (
                      <L as="option" key={o.id} value={o.id}>{o.orderNumber} - {o.customerName}</L>
                    ))}
                  </L>
                </L>
                <L as="div">
                  <L as="label">Disbursement Amount (BDT)</L>
                  <L as="input" required type="number" value={newTechPayment.amount} onChange={(e) => setNewTechPayment({ ...newTechPayment, amount: Number(e.target.value) })} />
                </L>
                <L as="div">
                  <L as="label">Compensation Type</L>
                  <L as="select" value={newTechPayment.paymentType} onChange={(e) => setNewTechPayment({ ...newTechPayment, paymentType: e.target.value })}>
                    <L as="option" value="fixed_commission">Fixed Commission</L>
                    <L as="option" value="milestone">Milestone Disbursement</L>
                    <L as="option" value="hourly">Daily / Hourly Rate</L>
                    <L as="option" value="completion">Completion Bonus</L>
                  </L>
                </L>
                <L as="div">
                  <L as="label">Payment Method</L>
                  <L as="select" value={newTechPayment.method} onChange={(e) => setNewTechPayment({ ...newTechPayment, method: e.target.value })}>
                    <L as="option" value="bank_transfer">BEFTN / Bank Transfer</L>
                    <L as="option" value="bKash">bKash Merchant</L>
                    <L as="option" value="cash">Cash Voucher</L>
                  </L>
                </L>
                <L as="div">
                  <L as="label">Trx / Voucher Reference</L>
                  <L as="input" placeholder="e.g. TR-91823 / BKASH-891" value={newTechPayment.reference} onChange={(e) => setNewTechPayment({ ...newTechPayment, reference: e.target.value })} />
                </L>
              </L>
              <L as="div" style={{ marginTop: '12px' }}>
                <L as="label">Accounting Notes</L>
                <L as="textarea" rows={2} value={newTechPayment.notes} onChange={(e) => setNewTechPayment({ ...newTechPayment, notes: e.target.value })} />
              </L>
              <L as="div" className="admin-modal-footer">
                <L as="button" className="secondary-button" type="button" onClick={() => setShowCreatePaymentModal(false)}>Cancel</L>
                <L as="button" className="primary-button" type="submit">Record Voucher</L>
              </L>
            </L>
          </L>
        </L>
      )}

      {/* 12. Modal: Edit Technician Payment */}
      {editingPayment && (
        <L as="div" className="admin-modal-overlay">
          <L as="div" className="admin-modal-card">
            <L as="div" className="admin-modal-header">
              <L as="h3">Edit Payment Voucher</L>
              <L as="button" className="text-button" onClick={() => setEditingPayment(null)} aria-label="Close"> <FiX aria-hidden="true" /></L>
            </L>
            <L as="form" onSubmit={updatePayment}>
              <L as="div" className="form-grid-2">
                <L as="div">
                  <L as="label">Status</L>
                  <L as="select" value={editingPayment.status} onChange={(e) => setEditingPayment({ ...editingPayment, status: e.target.value })}>
                    <L as="option" value="pending">Pending</L>
                    <L as="option" value="approved">Approved</L>
                    <L as="option" value="paid">Paid</L>
                  </L>
                </L>
                <L as="div">
                  <L as="label">Amount (BDT)</L>
                  <L as="input" type="number" value={editingPayment.amount} onChange={(e) => setEditingPayment({ ...editingPayment, amount: Number(e.target.value) })} />
                </L>
                <L as="div">
                  <L as="label">Method</L>
                  <L as="select" value={editingPayment.method} onChange={(e) => setEditingPayment({ ...editingPayment, method: e.target.value })}>
                    <L as="option" value="bank_transfer">Bank Transfer</L>
                    <L as="option" value="bKash">bKash</L>
                    <L as="option" value="cash">Cash</L>
                  </L>
                </L>
                <L as="div">
                  <L as="label">Reference</L>
                  <L as="input" value={editingPayment.reference || ''} onChange={(e) => setEditingPayment({ ...editingPayment, reference: e.target.value })} />
                </L>
              </L>
              <L as="div" style={{ marginTop: '12px' }}>
                <L as="label">Notes</L>
                <L as="textarea" rows={2} value={editingPayment.notes || ''} onChange={(e) => setEditingPayment({ ...editingPayment, notes: e.target.value })} />
              </L>
              <L as="div" className="admin-modal-footer">
                <L as="button" className="secondary-button" type="button" onClick={() => setEditingPayment(null)}>Cancel</L>
                <L as="button" className="primary-button" type="submit">Save Changes</L>
              </L>
            </L>
          </L>
        </L>
      )}

      {/* 13. Modal: Create Appliance */}
      {showCreateApplianceModal && (
        <L as="div" className="admin-modal-overlay">
          <L as="div" className="admin-modal-card">
            <L as="div" className="admin-modal-header">
              <L as="h3">Add Appliance to Load Schedule</L>
              <L as="button" className="text-button" onClick={() => setShowCreateApplianceModal(false)} aria-label="Close"> <FiX aria-hidden="true" /></L>
            </L>
            <L as="form" onSubmit={createAppliance}>
              <L as="div" className="form-grid-2">
                <L as="div">
                  <L as="label">Appliance Name</L>
                  <L as="input" required placeholder="e.g. Inverter Air Conditioner 1.5 Ton" value={newAppliance.name} onChange={(e) => setNewAppliance({ ...newAppliance, name: e.target.value })} />
                </L>
                <L as="div">
                  <L as="label">Category</L>
                  <L as="select" value={newAppliance.category} onChange={(e) => setNewAppliance({ ...newAppliance, category: e.target.value })}>
                    <L as="option" value="Cooling">Cooling</L>
                    <L as="option" value="Lighting">Lighting</L>
                    <L as="option" value="Kitchen">Kitchen</L>
                    <L as="option" value="Power/Pumps">Power / Water Pumps</L>
                    <L as="option" value="Electronics">Electronics</L>
                    <L as="option" value="Industrial">Industrial Machinery</L>
                  </L>
                </L>
                <L as="div">
                  <L as="label">Continuous Running Power (W)</L>
                  <L as="input" required type="number" value={newAppliance.ratedPowerW} onChange={(e) => setNewAppliance({ ...newAppliance, ratedPowerW: Number(e.target.value) })} />
                </L>
                <L as="div">
                  <L as="label">Starting / Surge Power (W)</L>
                  <L as="input" type="number" value={newAppliance.surgePowerW} onChange={(e) => setNewAppliance({ ...newAppliance, surgePowerW: Number(e.target.value) })} />
                </L>
                <L as="div">
                  <L as="label">Default Daily Operating Hours</L>
                  <L as="input" type="number" step="0.5" value={newAppliance.defaultHours} onChange={(e) => setNewAppliance({ ...newAppliance, defaultHours: Number(e.target.value) })} />
                </L>
              </L>
              <L as="div" style={{ marginTop: '12px' }}>
                <L as="label">Description / Technical Specification</L>
                <L as="textarea" rows={2} value={newAppliance.description} onChange={(e) => setNewAppliance({ ...newAppliance, description: e.target.value })} />
              </L>
              <L as="div" className="admin-modal-footer">
                <L as="button" className="secondary-button" type="button" onClick={() => setShowCreateApplianceModal(false)}>Cancel</L>
                <L as="button" className="primary-button" type="submit">Add Appliance</L>
              </L>
            </L>
          </L>
        </L>
      )}

      {/* 14. Modal: Edit Appliance */}
      {editingAppliance && (
        <L as="div" className="admin-modal-overlay">
          <L as="div" className="admin-modal-card">
            <L as="div" className="admin-modal-header">
              <L as="h3">Edit Appliance: {editingAppliance.name}</L>
              <L as="button" className="text-button" onClick={() => setEditingAppliance(null)} aria-label="Close"> <FiX aria-hidden="true" /></L>
            </L>
            <L as="form" onSubmit={updateAppliance}>
              <L as="div" className="form-grid-2">
                <L as="div">
                  <L as="label">Appliance Name</L>
                  <L as="input" required value={editingAppliance.name} onChange={(e) => setEditingAppliance({ ...editingAppliance, name: e.target.value })} />
                </L>
                <L as="div">
                  <L as="label">Category</L>
                  <L as="input" required value={editingAppliance.category} onChange={(e) => setEditingAppliance({ ...editingAppliance, category: e.target.value })} />
                </L>
                <L as="div">
                  <L as="label">Continuous Power (W)</L>
                  <L as="input" type="number" value={editingAppliance.ratedPowerW} onChange={(e) => setEditingAppliance({ ...editingAppliance, ratedPowerW: Number(e.target.value) })} />
                </L>
                <L as="div">
                  <L as="label">Surge Power (W)</L>
                  <L as="input" type="number" value={editingAppliance.surgePowerW || ''} onChange={(e) => setEditingAppliance({ ...editingAppliance, surgePowerW: Number(e.target.value) })} />
                </L>
                <L as="div">
                  <L as="label">Default Hours</L>
                  <L as="input" type="number" step="0.5" value={editingAppliance.defaultHours} onChange={(e) => setEditingAppliance({ ...editingAppliance, defaultHours: Number(e.target.value) })} />
                </L>
                <L as="div">
                  <L as="label">Active Status</L>
                  <L as="select" value={editingAppliance.active ? 'active' : 'inactive'} onChange={(e) => setEditingAppliance({ ...editingAppliance, active: e.target.value === 'active' })}>
                    <L as="option" value="active">Active</L>
                    <L as="option" value="inactive">Inactive</L>
                  </L>
                </L>
              </L>
              <L as="div" className="admin-modal-footer">
                <L as="button" className="secondary-button" type="button" onClick={() => setEditingAppliance(null)}>Cancel</L>
                <L as="button" className="primary-button" type="submit">Save Changes</L>
              </L>
            </L>
          </L>
        </L>
      )}

      {/* 15. Modal: Create Hardware Product */}
      {showCreateProductModal && (
        <L as="div" className="admin-modal-overlay">
          <L as="div" className="admin-modal-card" style={{ maxWidth: '780px' }}>
            <L as="div" className="admin-modal-header">
              <L as="h3">Add Equipment Product to Catalog</L>
              <L as="button" className="text-button" onClick={() => setShowCreateProductModal(false)} aria-label="Close"> <FiX aria-hidden="true" /></L>
            </L>
            <L as="form" onSubmit={createProduct}>
              <L as="div" className="form-grid-2">
                <L as="div">
                  <L as="label">SKU (Stock Keeping Unit) *</L>
                  <L as="input" required placeholder="e.g. PV-LONGI-585-BIF" value={newProduct.sku} onChange={(e) => setNewProduct({ ...newProduct, sku: e.target.value })} />
                </L>
                <L as="div">
                  <L as="label">Company / Brand *</L>
                  <L as="select"
                    value={newProduct.companyId || ''}
                    onChange={(e) => {
                      const compId = e.target.value;
                      const matched = companies.find((c) => c.id === compId);
                      setNewProduct({
                        ...newProduct,
                        companyId: compId,
                        company: matched ? matched.name : newProduct.company,
                        brand: matched ? matched.name : newProduct.brand,
                      });
                    }}
                  >
                    <L as="option" value="">-- Select Registered Brand or Enter Manual --</L>
                    {companies.map((c) => (
                      <L as="option" key={c.id} value={c.id}>{c.name} ({c.country || 'Global'})</L>
                    ))}
                  </L>
                  <L as="input"
                    style={{ marginTop: '6px' }}
                    placeholder="Or type brand name..."
                    value={newProduct.brand}
                    onChange={(e) => setNewProduct({ ...newProduct, brand: e.target.value, company: e.target.value })}
                  />
                </L>
                <L as="div">
                  <L as="label">Product Display Name *</L>
                  <L as="input" required placeholder="e.g. Hi-MO X6 Explorer 585W Bifacial Solar Panel" value={newProduct.name} onChange={(e) => setNewProduct({ ...newProduct, name: e.target.value })} />
                </L>
                <L as="div">
                  <L as="label">Model Number</L>
                  <L as="input" placeholder="e.g. LR5-72HBD-585M" value={newProduct.model} onChange={(e) => setNewProduct({ ...newProduct, model: e.target.value })} />
                </L>
                <L as="div">
                  <L as="label">Equipment Category *</L>
                  <L as="select"
                    value={newProduct.categoryId || ''}
                    onChange={(e) => {
                      const catId = e.target.value;
                      const matched = categories.find((c) => c.id === catId);
                      setNewProduct({
                        ...newProduct,
                        categoryId: catId,
                        category: matched ? matched.name : newProduct.category,
                      });
                    }}
                  >
                    <L as="option" value="">-- Choose Category --</L>
                    {categories.map((c) => (
                      <L as="option" key={c.id} value={c.id}>{c.name}</L>
                    ))}
                    <L as="option" value="">Solar Panel</L>
                    <L as="option" value="">Wind Turbine</L>
                    <L as="option" value="">Battery</L>
                    <L as="option" value="">Inverter</L>
                    <L as="option" value="">Charge Controller</L>
                    <L as="option" value="">Mounting Structure</L>
                    <L as="option" value="">Accessories</L>
                  </L>
                </L>
                <L as="div">
                  <L as="label">Capacity / Power Rating & Unit</L>
                  <L as="div" style={{ display: 'flex', gap: '8px' }}>
                    <L as="input"
                      type="number"
                      placeholder="e.g. 585"
                      value={newProduct.capacity || newProduct.wattage}
                      onChange={(e) => setNewProduct({ ...newProduct, capacity: Number(e.target.value), wattage: Number(e.target.value) })}
                      style={{ flex: 2 }}
                    />
                    <L as="select"
                      value={newProduct.capacityUnit}
                      onChange={(e) => setNewProduct({ ...newProduct, capacityUnit: e.target.value })}
                      style={{ flex: 1 }}
                    >
                      <L as="option" value="W">W</L>
                      <L as="option" value="kW">kW</L>
                      <L as="option" value="kWh">kWh</L>
                      <L as="option" value="Ah">Ah</L>
                      <L as="option" value="kVA">kVA</L>
                      <L as="option" value="A">A</L>
                    </L>
                  </L>
                </L>
                <L as="div">
                  <L as="label">Regular Price (BDT) *</L>
                  <L as="input" required type="number" value={newProduct.price} onChange={(e) => setNewProduct({ ...newProduct, price: Number(e.target.value) })} />
                </L>
                <L as="div">
                  <L as="label">Discount Price (BDT, Optional)</L>
                  <L as="input" type="number" placeholder="Leave 0 if none" value={newProduct.discountPrice || ''} onChange={(e) => setNewProduct({ ...newProduct, discountPrice: Number(e.target.value) })} />
                </L>
                <L as="div">
                  <L as="label">Availability & Stock</L>
                  <L as="div" style={{ display: 'flex', gap: '8px' }}>
                    <L as="select"
                      value={newProduct.availability}
                      onChange={(e) => setNewProduct({ ...newProduct, availability: e.target.value })}
                      style={{ flex: 1 }}
                    >
                      <L as="option" value="in_stock">In Stock</L>
                      <L as="option" value="low_stock">Low Stock</L>
                      <L as="option" value="pre_order">Pre-Order</L>
                      <L as="option" value="out_of_stock">Out of Stock</L>
                    </L>
                    <L as="input"
                      type="number"
                      placeholder="Units"
                      value={newProduct.stock}
                      onChange={(e) => setNewProduct({ ...newProduct, stock: Number(e.target.value) })}
                      style={{ width: '90px' }}
                    />
                  </L>
                </L>
                <L as="div">
                  <L as="label">Unit Label</L>
                  <L as="input" placeholder="e.g. piece, set, meter" value={newProduct.unit} onChange={(e) => setNewProduct({ ...newProduct, unit: e.target.value })} />
                </L>
                <L as="div">
                  <L as="label">Primary Image URL</L>
                  <L as="input" placeholder="https://images.unsplash.com/..." value={newProduct.image} onChange={(e) => setNewProduct({ ...newProduct, image: e.target.value })} />
                </L>
                <L as="div">
                  <L as="label">Featured on Home Page?</L>
                  <L as="div" style={{ display: 'flex', alignItems: 'center', gap: '10px', marginTop: '8px' }}>
                    <L as="label" style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer', fontWeight: 'normal' }}>
                      <L as="input"
                        type="checkbox"
                        checked={newProduct.featured}
                        onChange={(e) => setNewProduct({ ...newProduct, featured: e.target.checked })}
                      />
                      ⭐ Mark as Featured Showcase Product
                    </L>
                  </L>
                </L>
                <L as="div">
                  <L as="label">Efficiency Rating (%)</L>
                  <L as="input" type="number" step="0.1" placeholder="e.g. 22.6" value={newProduct.efficiency || ''} onChange={(e) => setNewProduct({ ...newProduct, efficiency: Number(e.target.value) })} />
                </L>
                <L as="div">
                  <L as="label">Warranty Terms</L>
                  <L as="input" value={newProduct.warranty} onChange={(e) => setNewProduct({ ...newProduct, warranty: e.target.value })} placeholder="e.g. 25-Year Linear Power Warranty" />
                </L>
                <L as="div">
                  <L as="label">Physical Dimensions</L>
                  <L as="input" value={newProduct.dimensions} onChange={(e) => setNewProduct({ ...newProduct, dimensions: e.target.value })} placeholder="e.g. 2278 × 1134 × 35 mm" />
                </L>
                <L as="div">
                  <L as="label">Approval Status</L>
                  <L as="select" value={newProduct.status} onChange={(e) => setNewProduct({ ...newProduct, status: e.target.value })}>
                    <L as="option" value="approved">Approved</L>
                    <L as="option" value="preferred">Preferred Tier-1</L>
                    <L as="option" value="conditional">Conditional</L>
                    <L as="option" value="blocked">Blocked</L>
                  </L>
                </L>
              </L>
              <L as="div" style={{ marginTop: '12px' }}>
                <L as="label">Gallery Image URLs (one per line)</L>
                <L as="textarea" rows={2} placeholder="https://...\nhttps://..." value={newProduct.galleryImagesText} onChange={(e) => setNewProduct({ ...newProduct, galleryImagesText: e.target.value })} />
              </L>
              <L as="div" style={{ marginTop: '12px' }}>
                <L as="label">Technical Description</L>
                <L as="textarea" rows={2} value={newProduct.description} onChange={(e) => setNewProduct({ ...newProduct, description: e.target.value })} />
              </L>
              <L as="div" className="admin-modal-footer">
                <L as="button" className="secondary-button" type="button" onClick={() => setShowCreateProductModal(false)}>Cancel</L>
                <L as="button" className="primary-button" type="submit">Save Product</L>
              </L>
            </L>
          </L>
        </L>
      )}

      {/* 16. Modal: Edit Hardware Product */}
      {editingProduct && (
        <L as="div" className="admin-modal-overlay">
          <L as="div" className="admin-modal-card" style={{ maxWidth: '780px' }}>
            <L as="div" className="admin-modal-header">
              <L as="h3">Edit Equipment: {editingProduct.sku}</L>
              <L as="button" className="text-button" onClick={() => setEditingProduct(null)} aria-label="Close"> <FiX aria-hidden="true" /></L>
            </L>
            <L as="form" onSubmit={updateProduct}>
              <L as="div" className="form-grid-2">
                <L as="div">
                  <L as="label">SKU (Stock Keeping Unit) *</L>
                  <L as="input" required value={editingProduct.sku} onChange={(e) => setEditingProduct({ ...editingProduct, sku: e.target.value })} />
                </L>
                <L as="div">
                  <L as="label">Company / Brand *</L>
                  <L as="select"
                    value={editingProduct.companyId || ''}
                    onChange={(e) => {
                      const compId = e.target.value;
                      const matched = companies.find((c) => c.id === compId);
                      setEditingProduct({
                        ...editingProduct,
                        companyId: compId,
                        company: matched ? matched.name : editingProduct.company,
                        brand: matched ? matched.name : editingProduct.brand,
                      });
                    }}
                  >
                    <L as="option" value="">-- Select Registered Brand or Enter Manual --</L>
                    {companies.map((c) => (
                      <L as="option" key={c.id} value={c.id}>{c.name} ({c.country || 'Global'})</L>
                    ))}
                  </L>
                  <L as="input"
                    style={{ marginTop: '6px' }}
                    placeholder="Or type brand name..."
                    value={typeof editingProduct.brand === 'string' ? editingProduct.brand : ''}
                    onChange={(e) => setEditingProduct({ ...editingProduct, brand: e.target.value, company: e.target.value })}
                  />
                </L>
                <L as="div">
                  <L as="label">Product Display Name *</L>
                  <L as="input" required value={editingProduct.name} onChange={(e) => setEditingProduct({ ...editingProduct, name: e.target.value })} />
                </L>
                <L as="div">
                  <L as="label">Model Number</L>
                  <L as="input" value={editingProduct.model || ''} onChange={(e) => setEditingProduct({ ...editingProduct, model: e.target.value })} />
                </L>
                <L as="div">
                  <L as="label">Equipment Category *</L>
                  <L as="select"
                    value={editingProduct.categoryId || ''}
                    onChange={(e) => {
                      const catId = e.target.value;
                      const matched = categories.find((c) => c.id === catId);
                      setEditingProduct({
                        ...editingProduct,
                        categoryId: catId,
                        category: matched ? matched.name : editingProduct.category,
                      });
                    }}
                  >
                    <L as="option" value="">-- Choose Category --</L>
                    {categories.map((c) => (
                      <L as="option" key={c.id} value={c.id}>{c.name}</L>
                    ))}
                  </L>
                </L>
                <L as="div">
                  <L as="label">Capacity / Power Rating & Unit</L>
                  <L as="div" style={{ display: 'flex', gap: '8px' }}>
                    <L as="input"
                      type="number"
                      value={editingProduct.capacity || editingProduct.wattage || 0}
                      onChange={(e) => setEditingProduct({ ...editingProduct, capacity: Number(e.target.value), wattage: Number(e.target.value) })}
                      style={{ flex: 2 }}
                    />
                    <L as="select"
                      value={editingProduct.capacityUnit || 'W'}
                      onChange={(e) => setEditingProduct({ ...editingProduct, capacityUnit: e.target.value })}
                      style={{ flex: 1 }}
                    >
                      <L as="option" value="W">W</L>
                      <L as="option" value="kW">kW</L>
                      <L as="option" value="kWh">kWh</L>
                      <L as="option" value="Ah">Ah</L>
                      <L as="option" value="kVA">kVA</L>
                      <L as="option" value="A">A</L>
                    </L>
                  </L>
                </L>
                <L as="div">
                  <L as="label">Regular Price (BDT) *</L>
                  <L as="input" required type="number" value={editingProduct.price} onChange={(e) => setEditingProduct({ ...editingProduct, price: Number(e.target.value) })} />
                </L>
                <L as="div">
                  <L as="label">Discount Price (BDT, Optional)</L>
                  <L as="input" type="number" placeholder="Leave 0 if none" value={editingProduct.discountPrice || ''} onChange={(e) => setEditingProduct({ ...editingProduct, discountPrice: Number(e.target.value) })} />
                </L>
                <L as="div">
                  <L as="label">Availability & Stock</L>
                  <L as="div" style={{ display: 'flex', gap: '8px' }}>
                    <L as="select"
                      value={editingProduct.availability || 'in_stock'}
                      onChange={(e) => setEditingProduct({ ...editingProduct, availability: e.target.value })}
                      style={{ flex: 1 }}
                    >
                      <L as="option" value="in_stock">In Stock</L>
                      <L as="option" value="low_stock">Low Stock</L>
                      <L as="option" value="pre_order">Pre-Order</L>
                      <L as="option" value="out_of_stock">Out of Stock</L>
                    </L>
                    <L as="input"
                      type="number"
                      placeholder="Units"
                      value={editingProduct.stock || 0}
                      onChange={(e) => setEditingProduct({ ...editingProduct, stock: Number(e.target.value) })}
                      style={{ width: '90px' }}
                    />
                  </L>
                </L>
                <L as="div">
                  <L as="label">Unit Label</L>
                  <L as="input" placeholder="e.g. piece, set" value={editingProduct.unit || 'piece'} onChange={(e) => setEditingProduct({ ...editingProduct, unit: e.target.value })} />
                </L>
                <L as="div">
                  <L as="label">Primary Image URL</L>
                  <L as="input" placeholder="https://..." value={editingProduct.image || ''} onChange={(e) => setEditingProduct({ ...editingProduct, image: e.target.value })} />
                </L>
                <L as="div">
                  <L as="label">Featured on Home Page?</L>
                  <L as="div" style={{ display: 'flex', alignItems: 'center', gap: '10px', marginTop: '8px' }}>
                    <L as="label" style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer', fontWeight: 'normal' }}>
                      <L as="input"
                        type="checkbox"
                        checked={Boolean(editingProduct.featured)}
                        onChange={(e) => setEditingProduct({ ...editingProduct, featured: e.target.checked })}
                      />
                      ⭐ Mark as Featured Showcase Product
                    </L>
                  </L>
                </L>
                <L as="div">
                  <L as="label">Efficiency Rating (%)</L>
                  <L as="input" type="number" step="0.1" value={editingProduct.efficiency || ''} onChange={(e) => setEditingProduct({ ...editingProduct, efficiency: Number(e.target.value) })} />
                </L>
                <L as="div">
                  <L as="label">Warranty Terms</L>
                  <L as="input" value={editingProduct.warranty || ''} onChange={(e) => setEditingProduct({ ...editingProduct, warranty: e.target.value })} />
                </L>
                <L as="div">
                  <L as="label">Physical Dimensions</L>
                  <L as="input" value={editingProduct.dimensions || ''} onChange={(e) => setEditingProduct({ ...editingProduct, dimensions: e.target.value })} />
                </L>
                <L as="div">
                  <L as="label">Approval Status</L>
                  <L as="select" value={editingProduct.status} onChange={(e) => setEditingProduct({ ...editingProduct, status: e.target.value })}>
                    <L as="option" value="approved">Approved</L>
                    <L as="option" value="preferred">Preferred Tier-1</L>
                    <L as="option" value="conditional">Conditional</L>
                    <L as="option" value="blocked">Blocked</L>
                  </L>
                </L>
              </L>
              <L as="div" style={{ marginTop: '12px' }}>
                <L as="label">Gallery Image URLs (one per line)</L>
                <L as="textarea" rows={2} value={editingProduct.galleryImagesText || ''} onChange={(e) => setEditingProduct({ ...editingProduct, galleryImagesText: e.target.value })} />
              </L>
              <L as="div" style={{ marginTop: '12px' }}>
                <L as="label">Technical Description</L>
                <L as="textarea" rows={2} value={editingProduct.description || ''} onChange={(e) => setEditingProduct({ ...editingProduct, description: e.target.value })} />
              </L>
              <L as="div" className="admin-modal-footer">
                <L as="button" className="secondary-button" type="button" onClick={() => setEditingProduct(null)}>Cancel</L>
                <L as="button" className="primary-button" type="submit">Save Changes</L>
              </L>
            </L>
          </L>
        </L>
      )}

      {/* Modal: Create Company / Brand */}
      {showCreateCompanyModal && (
        <L as="div" className="admin-modal-overlay">
          <L as="div" className="admin-modal-card">
            <L as="div" className="admin-modal-header">
              <L as="h3">Register Equipment Company / Brand</L>
              <L as="button" className="text-button" onClick={() => setShowCreateCompanyModal(false)} aria-label="Close"> <FiX aria-hidden="true" /></L>
            </L>
            <L as="form" onSubmit={createCompany}>
              <L as="div" className="form-grid-2">
                <L as="div">
                  <L as="label">Company / Brand Name *</L>
                  <L as="input" required placeholder="e.g. LONGi Solar, Growatt, Huawei" value={newCompany.name} onChange={(e) => setNewCompany({ ...newCompany, name: e.target.value })} />
                </L>
                <L as="div">
                  <L as="label">Country of Origin</L>
                  <L as="input" placeholder="e.g. China, Germany, USA" value={newCompany.country} onChange={(e) => setNewCompany({ ...newCompany, country: e.target.value })} />
                </L>
                <L as="div">
                  <L as="label">Official Website</L>
                  <L as="input" placeholder="https://..." value={newCompany.website} onChange={(e) => setNewCompany({ ...newCompany, website: e.target.value })} />
                </L>
                <L as="div">
                  <L as="label">Contact Information / Support</L>
                  <L as="input" placeholder="e.g. bd-support@company.com" value={newCompany.contactInformation} onChange={(e) => setNewCompany({ ...newCompany, contactInformation: e.target.value })} />
                </L>
                <L as="div">
                  <L as="label">Logo Image URL</L>
                  <L as="input" placeholder="https://..." value={newCompany.logo} onChange={(e) => setNewCompany({ ...newCompany, logo: e.target.value })} />
                </L>
                <L as="div">
                  <L as="label">Status</L>
                  <L as="select" value={newCompany.status} onChange={(e) => setNewCompany({ ...newCompany, status: e.target.value })}>
                    <L as="option" value="active">Active</L>
                    <L as="option" value="inactive">Inactive</L>
                  </L>
                </L>
              </L>
              <L as="div" style={{ marginTop: '12px' }}>
                <L as="label">Company Overview & Reputation</L>
                <L as="textarea" rows={2} placeholder="Tier-1 global manufacturer of high-efficiency monocrystalline solar panels..." value={newCompany.description} onChange={(e) => setNewCompany({ ...newCompany, description: e.target.value })} />
              </L>
              <L as="div" className="admin-modal-footer">
                <L as="button" className="secondary-button" type="button" onClick={() => setShowCreateCompanyModal(false)}>Cancel</L>
                <L as="button" className="primary-button" type="submit">Register Company</L>
              </L>
            </L>
          </L>
        </L>
      )}

      {/* Modal: Edit Company */}
      {editingCompany && (
        <L as="div" className="admin-modal-overlay">
          <L as="div" className="admin-modal-card">
            <L as="div" className="admin-modal-header">
              <L as="h3">Edit Company: {editingCompany.name}</L>
              <L as="button" className="text-button" onClick={() => setEditingCompany(null)} aria-label="Close"> <FiX aria-hidden="true" /></L>
            </L>
            <L as="form" onSubmit={updateCompany}>
              <L as="div" className="form-grid-2">
                <L as="div">
                  <L as="label">Company / Brand Name *</L>
                  <L as="input" required value={editingCompany.name} onChange={(e) => setEditingCompany({ ...editingCompany, name: e.target.value })} />
                </L>
                <L as="div">
                  <L as="label">Country of Origin</L>
                  <L as="input" value={editingCompany.country || ''} onChange={(e) => setEditingCompany({ ...editingCompany, country: e.target.value })} />
                </L>
                <L as="div">
                  <L as="label">Official Website</L>
                  <L as="input" value={editingCompany.website || ''} onChange={(e) => setEditingCompany({ ...editingCompany, website: e.target.value })} />
                </L>
                <L as="div">
                  <L as="label">Contact Information</L>
                  <L as="input" value={editingCompany.contactInformation || ''} onChange={(e) => setEditingCompany({ ...editingCompany, contactInformation: e.target.value })} />
                </L>
                <L as="div">
                  <L as="label">Logo Image URL</L>
                  <L as="input" value={editingCompany.logo || ''} onChange={(e) => setEditingCompany({ ...editingCompany, logo: e.target.value })} />
                </L>
                <L as="div">
                  <L as="label">Status</L>
                  <L as="select" value={editingCompany.status || 'active'} onChange={(e) => setEditingCompany({ ...editingCompany, status: e.target.value })}>
                    <L as="option" value="active">Active</L>
                    <L as="option" value="inactive">Inactive</L>
                  </L>
                </L>
              </L>
              <L as="div" style={{ marginTop: '12px' }}>
                <L as="label">Company Overview</L>
                <L as="textarea" rows={2} value={editingCompany.description || ''} onChange={(e) => setEditingCompany({ ...editingCompany, description: e.target.value })} />
              </L>
              <L as="div" className="admin-modal-footer">
                <L as="button" className="secondary-button" type="button" onClick={() => setEditingCompany(null)}>Cancel</L>
                <L as="button" className="primary-button" type="submit">Save Changes</L>
              </L>
            </L>
          </L>
        </L>
      )}

      {/* Modal: Create Category */}
      {showCreateCategoryModal && (
        <L as="div" className="admin-modal-overlay">
          <L as="div" className="admin-modal-card">
            <L as="div" className="admin-modal-header">
              <L as="h3">Add Equipment Category</L>
              <L as="button" className="text-button" onClick={() => setShowCreateCategoryModal(false)} aria-label="Close"> <FiX aria-hidden="true" /></L>
            </L>
            <L as="form" onSubmit={createCategory}>
              <L as="div" className="form-grid-2">
                <L as="div">
                  <L as="label">Category Name *</L>
                  <L as="input" required placeholder="e.g. Solar Panel, Wind Turbine" value={newCategory.name} onChange={(e) => setNewCategory({ ...newCategory, name: e.target.value })} />
                </L>
                <L as="div">
                  <L as="label">URL Slug (Optional)</L>
                  <L as="input" placeholder="e.g. solar-panel (auto if blank)" value={newCategory.slug} onChange={(e) => setNewCategory({ ...newCategory, slug: e.target.value })} />
                </L>
                <L as="div">
                  <L as="label">Icon name</L>
                  <L as="input" placeholder="sun, wind, battery, zap, box" value={newCategory.icon} onChange={(e) => setNewCategory({ ...newCategory, icon: e.target.value })} />
                </L>
                <L as="div">
                  <L as="label">Banner / Header Image URL</L>
                  <L as="input" placeholder="https://..." value={newCategory.image} onChange={(e) => setNewCategory({ ...newCategory, image: e.target.value })} />
                </L>
                <L as="div">
                  <L as="label">Status</L>
                  <L as="select" value={newCategory.status} onChange={(e) => setNewCategory({ ...newCategory, status: e.target.value })}>
                    <L as="option" value="active">Active</L>
                    <L as="option" value="inactive">Inactive</L>
                  </L>
                </L>
              </L>
              <L as="div" style={{ marginTop: '12px' }}>
                <L as="label">Category Description</L>
                <L as="textarea" rows={2} placeholder="High-efficiency photovoltaic modules designed for residential, commercial..." value={newCategory.description} onChange={(e) => setNewCategory({ ...newCategory, description: e.target.value })} />
              </L>
              <L as="div" className="admin-modal-footer">
                <L as="button" className="secondary-button" type="button" onClick={() => setShowCreateCategoryModal(false)}>Cancel</L>
                <L as="button" className="primary-button" type="submit">Create Category</L>
              </L>
            </L>
          </L>
        </L>
      )}

      {/* Modal: Edit Category */}
      {editingCategory && (
        <L as="div" className="admin-modal-overlay">
          <L as="div" className="admin-modal-card">
            <L as="div" className="admin-modal-header">
              <L as="h3">Edit Category: {editingCategory.name}</L>
              <L as="button" className="text-button" onClick={() => setEditingCategory(null)} aria-label="Close"> <FiX aria-hidden="true" /></L>
            </L>
            <L as="form" onSubmit={updateCategory}>
              <L as="div" className="form-grid-2">
                <L as="div">
                  <L as="label">Category Name *</L>
                  <L as="input" required value={editingCategory.name} onChange={(e) => setEditingCategory({ ...editingCategory, name: e.target.value })} />
                </L>
                <L as="div">
                  <L as="label">URL Slug</L>
                  <L as="input" required value={editingCategory.slug} onChange={(e) => setEditingCategory({ ...editingCategory, slug: e.target.value })} />
                </L>
                <L as="div">
                  <L as="label">Icon name</L>
                  <L as="input" value={editingCategory.icon || ''} onChange={(e) => setEditingCategory({ ...editingCategory, icon: e.target.value })} />
                </L>
                <L as="div">
                  <L as="label">Image URL</L>
                  <L as="input" value={editingCategory.image || ''} onChange={(e) => setEditingCategory({ ...editingCategory, image: e.target.value })} />
                </L>
                <L as="div">
                  <L as="label">Status</L>
                  <L as="select" value={editingCategory.status || 'active'} onChange={(e) => setEditingCategory({ ...editingCategory, status: e.target.value })}>
                    <L as="option" value="active">Active</L>
                    <L as="option" value="inactive">Inactive</L>
                  </L>
                </L>
              </L>
              <L as="div" style={{ marginTop: '12px' }}>
                <L as="label">Description</L>
                <L as="textarea" rows={2} value={editingCategory.description || ''} onChange={(e) => setEditingCategory({ ...editingCategory, description: e.target.value })} />
              </L>
              <L as="div" className="admin-modal-footer">
                <L as="button" className="secondary-button" type="button" onClick={() => setEditingCategory(null)}>Cancel</L>
                <L as="button" className="primary-button" type="submit">Save Changes</L>
              </L>
            </L>
          </L>
        </L>
      )}

      {/* 17. Modal: Create Package */}
      {showCreatePackageModal && (
        <L as="div" className="admin-modal-overlay">
          <L as="div" className="admin-modal-card">
            <L as="div" className="admin-modal-header">
              <L as="h3">Create Turnkey Package</L>
              <L as="button" className="text-button" onClick={() => setShowCreatePackageModal(false)} aria-label="Close"> <FiX aria-hidden="true" /></L>
            </L>
            <L as="form" onSubmit={createPackage}>
              <L as="div" className="form-grid-2">
                <L as="div">
                  <L as="label">Package Name</L>
                  <L as="input" required value={newPackage.name} onChange={(e) => setNewPackage({ ...newPackage, name: e.target.value })} />
                </L>
                <L as="div">
                  <L as="label">System Type</L>
                  <L as="select" value={newPackage.systemType} onChange={(e) => setNewPackage({ ...newPackage, systemType: e.target.value })}>
                    <L as="option" value="on-grid">On-Grid</L>
                    <L as="option" value="off-grid">Off-Grid</L>
                    <L as="option" value="hybrid-grid">Hybrid-Grid</L>
                  </L>
                </L>
                <L as="div">
                  <L as="label">Capacity (kWp)</L>
                  <L as="input" type="number" step="0.1" value={newPackage.capacityKwp} onChange={(e) => setNewPackage({ ...newPackage, capacityKwp: Number(e.target.value) })} />
                </L>
                <L as="div">
                  <L as="label">Total Package Price (BDT)</L>
                  <L as="input" type="number" value={newPackage.totalPrice} onChange={(e) => setNewPackage({ ...newPackage, totalPrice: Number(e.target.value) })} />
                </L>
                <L as="div">
                  <L as="label">Expected Monthly Generation (kWh)</L>
                  <L as="input" type="number" value={newPackage.expectedGenerationMonthlyKwh} onChange={(e) => setNewPackage({ ...newPackage, expectedGenerationMonthlyKwh: Number(e.target.value) })} />
                </L>
                <L as="div">
                  <L as="label">Panel Quantity</L>
                  <L as="input" type="number" value={newPackage.panelQuantity} onChange={(e) => setNewPackage({ ...newPackage, panelQuantity: Number(e.target.value) })} />
                </L>
              </L>
              <L as="div" style={{ marginTop: '12px' }}>
                <L as="label">Description & Customer Profile</L>
                <L as="textarea" rows={2} value={newPackage.description} onChange={(e) => setNewPackage({ ...newPackage, description: e.target.value })} />
              </L>
              <L as="div" className="admin-modal-footer">
                <L as="button" className="secondary-button" type="button" onClick={() => setShowCreatePackageModal(false)}>Cancel</L>
                <L as="button" className="primary-button" type="submit">Create Package</L>
              </L>
            </L>
          </L>
        </L>
      )}

      {/* 18. Modal: Edit Package */}
      {editingPackage && (
        <L as="div" className="admin-modal-overlay">
          <L as="div" className="admin-modal-card">
            <L as="div" className="admin-modal-header">
              <L as="h3">Edit Package: {editingPackage.name}</L>
              <L as="button" className="text-button" onClick={() => setEditingPackage(null)} aria-label="Close"> <FiX aria-hidden="true" /></L>
            </L>
            <L as="form" onSubmit={updatePackage}>
              <L as="div" className="form-grid-2">
                <L as="div">
                  <L as="label">Package Name</L>
                  <L as="input" required value={editingPackage.name} onChange={(e) => setEditingPackage({ ...editingPackage, name: e.target.value })} />
                </L>
                <L as="div">
                  <L as="label">System Type</L>
                  <L as="select" value={editingPackage.systemType} onChange={(e) => setEditingPackage({ ...editingPackage, systemType: e.target.value })}>
                    <L as="option" value="on-grid">On-Grid</L>
                    <L as="option" value="off-grid">Off-Grid</L>
                    <L as="option" value="hybrid-grid">Hybrid-Grid</L>
                  </L>
                </L>
                <L as="div">
                  <L as="label">Capacity (kWp)</L>
                  <L as="input" type="number" step="0.1" value={editingPackage.capacityKwp} onChange={(e) => setEditingPackage({ ...editingPackage, capacityKwp: Number(e.target.value) })} />
                </L>
                <L as="div">
                  <L as="label">Total Price (BDT)</L>
                  <L as="input" type="number" value={editingPackage.totalPrice} onChange={(e) => setEditingPackage({ ...editingPackage, totalPrice: Number(e.target.value) })} />
                </L>
                <L as="div">
                  <L as="label">Monthly Gen (kWh)</L>
                  <L as="input" type="number" value={editingPackage.expectedGenerationMonthlyKwh} onChange={(e) => setEditingPackage({ ...editingPackage, expectedGenerationMonthlyKwh: Number(e.target.value) })} />
                </L>
                <L as="div">
                  <L as="label">Active Status</L>
                  <L as="select" value={editingPackage.active ? 'active' : 'inactive'} onChange={(e) => setEditingPackage({ ...editingPackage, active: e.target.value === 'active' })}>
                    <L as="option" value="active">Active</L>
                    <L as="option" value="inactive">Inactive</L>
                  </L>
                </L>
              </L>
              <L as="div" className="admin-modal-footer">
                <L as="button" className="secondary-button" type="button" onClick={() => setEditingPackage(null)}>Cancel</L>
                <L as="button" className="primary-button" type="submit">Save Changes</L>
              </L>
            </L>
          </L>
        </L>
      )}

      {/* 19. Turnkey Installation Document Modal (Preview / Print / Export) */}
      {selectedOrderDoc && (
        <InstallationDocumentModal
          order={selectedOrderDoc}
          onClose={() => setSelectedOrderDoc(null)}
        />
      )}
    </L>
  );
}
