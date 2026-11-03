/** Match a registered supplier's whole email, never a substring or another company. */
export function findSupplierCompany<T extends { contactInformation?: string | null }>(companies: T[], email: string): T | undefined {
  const target = email.trim().toLowerCase();
  if (!target) return undefined;
  const matches = companies.filter(company => {
    const emails: string[] = company.contactInformation?.match(/[A-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi) || [];
    return emails.some(value => value.toLowerCase() === target);
  });
  return matches.length === 1 ? matches[0] : undefined;
}

export function canShipPurchaseOrder(status: string) {
  return status === 'approved';
}
