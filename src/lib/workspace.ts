export type WorkspaceRole = 'admin' | 'customer' | 'technician' | 'supplier';

export function dashboardPath(role: string | null | undefined) {
  if (role === 'admin') return '/admin/dashboard';
  if (role === 'technician') return '/technician';
  if (role === 'supplier') return '/supplier';
  return '/customer';
}

export function canOpenWorkspace(role: string, pathname: string) {
  if (pathname.startsWith('/admin')) return role === 'admin';
  if (pathname === '/technician') return role === 'technician';
  if (pathname === '/supplier' || pathname.startsWith('/supplier/')) return role === 'supplier';
  if (pathname === '/customer') return role === 'customer';
  return true;
}
