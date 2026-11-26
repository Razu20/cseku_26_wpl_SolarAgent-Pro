'use client';
import { AdminWorksPage } from '../../src/screens/AdminWorksPage';
import { AdminSubmissionsPage } from '../../src/screens/AdminSubmissionsPage';
import { AdminEnquiriesPage } from '../../src/screens/AdminEnquiriesPage';
import { SupplierSubmissionPage } from '../../src/screens/SupplierSubmissionPage';

import { usePathname, notFound } from 'next/navigation';
import { LandingPage } from '../../src/screens/LandingPage';
import { DashboardPage } from '../../src/screens/DashboardPage';
import { LeadsPage } from '../../src/screens/LeadsPage';
import { ProjectsPage } from '../../src/screens/ProjectsPage';
import { EngineeringPage } from '../../src/screens/EngineeringPage';
import { InventoryPage } from '../../src/screens/InventoryPage';
import { TicketsPage } from '../../src/screens/TicketsPage';
import { RecommendationPage } from '../../src/screens/RecommendationPage';
import { MonitoringPage } from '../../src/screens/MonitoringPage';
import { SimulationPage } from '../../src/screens/SimulationPage';
import { SolarCalculatorPage } from '../../src/screens/SolarCalculatorPage';
import { AuditPage } from '../../src/screens/AuditPage';
import { AdminPanelPage } from '../../src/screens/AdminPanelPage';
import { CustomerPanelPage } from '../../src/screens/CustomerPanelPage';
import { AdminSuppliersPage } from '../../src/screens/AdminSuppliersPage';
import { AdminDashboardPage } from '../../src/screens/AdminDashboardPage';
import { RecoveryPage } from '../../src/screens/RecoveryPage';
import { SupplierPanelPage } from '../../src/screens/SupplierPanelPage';
import { TechnicianPanelPage } from '../../src/screens/TechnicianPanelPage';
import { AuthPage } from '../../src/screens/AuthPage';
import { ProductDetailsPage } from '../../src/screens/ProductDetailsPage';
import { AppShell, ProtectedRoute } from '../../src/components/AppShell';

const adminSections: Record<string, Parameters<typeof AdminPanelPage>[0]['section']> = {
  admin: 'orders',
  users: 'users',
  orders: 'orders',
  technicians: 'technicians',
  'technician-types': 'technician_types',
  'technician-payments': 'tech_payments',
  appliances: 'appliances',
  products: 'products',
  companies: 'companies',
  categories: 'categories',
  packages: 'packages',
  control: 'settings',
};

function Protected({ children }: { children: React.ReactNode }) {
  return <ProtectedRoute>{children}</ProtectedRoute>;
}

export default function Page() {
  const pathname = usePathname();
  const segments = pathname.split('/').filter(Boolean);

  if (['/', '/about', '/project-types', '/equipments', '/how-we-work', '/contact', '/solar-calculator'].includes(pathname)) return <LandingPage key={pathname} />;
  if (segments[0] === 'products' && segments[1]) return <LandingPage><ProductDetailsPage id={segments[1]} /></LandingPage>;
  if (pathname === '/forgot-password') return <RecoveryPage />;
  if (pathname === '/reset-password') return <RecoveryPage reset />;
  if (pathname === '/login' || pathname === '/signup') {
    return <AuthPage mode={pathname === '/signup' ? 'signup' : 'login'} />;
  }

  let content: React.ReactNode;
  switch (pathname) {
    case '/dashboard': content = <DashboardPage />; break;
    case '/leads': content = <LeadsPage />; break;
    case '/projects': content = <ProjectsPage />; break;
    case '/engineering': content = <EngineeringPage />; break;
    case '/inventory': content = <InventoryPage />; break;
    case '/tickets': content = <TicketsPage />; break;
    case '/recommendations': content = <RecommendationPage />; break;
    case '/monitoring': content = <MonitoringPage />; break;
    case '/simulation': content = <SimulationPage />; break;
    case '/audit': content = <AuditPage />; break;
    case '/supplier/add-equipment': content = <SupplierSubmissionPage key={pathname} kind="equipment" />; break;
    case '/supplier/add-project': content = <SupplierSubmissionPage key={pathname} kind="project" />; break;
    case '/supplier/submissions': content = <SupplierSubmissionPage key={pathname} />; break;
    case '/admin/works': content = <AdminWorksPage />; break;
    case '/admin/submissions': content = <AdminSubmissionsPage />; break;
    case '/admin/enquiries': content = <AdminEnquiriesPage />; break;
    case '/supplier': content = <SupplierPanelPage />; break;
    case '/technician': content = <TechnicianPanelPage />; break;
    case '/customer': content = <CustomerPanelPage />; break;
    case '/admin/suppliers': content = <AdminSuppliersPage />; break;
    case '/admin/dashboard': content = <AdminDashboardPage />; break;
    default:
      if (segments[0] === 'admin' && adminSections[segments[1] || 'admin']) {
        content = <AdminPanelPage key={pathname} section={adminSections[segments[1] || 'admin']} />;
      } else {
        notFound();
      }
  }

  if (segments[0] === 'admin' || segments[0] === 'supplier') return content;
  return <Protected><AppShell>{content}</AppShell></Protected>;
}
