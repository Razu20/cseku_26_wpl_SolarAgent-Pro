import { z } from 'zod';
import { eq } from 'drizzle-orm';
import { db } from '../db/client';
import { users, technicians, companies } from '../db/schema';
import { hashPassword } from '../lib/password';
import { findSupplierCompany } from '../lib/supplierAccess';

export const accountPassword = z.string().min(12, 'Use at least 12 characters for the login password.').max(128);
export const technicianSchema = z.object({
  name: z.string().trim().min(2),
  contactNumber: z.string().trim().min(7),
  email: z.string().trim().toLowerCase().email().max(254),
  address: z.string().optional(),
  technicianTypeId: z.preprocess(value => value === '' ? null : value, z.string().uuid().nullable().optional()),
  skills: z.array(z.string()).default([]),
  experienceYears: z.number().int().min(0).max(70).default(0),
  availability: z.enum(['available', 'busy', 'on_leave']).default('available'),
  serviceArea: z.string().trim().min(2).default('Bangladesh'),
  paymentInfo: z.record(z.any()).optional(),
  active: z.boolean().default(true),
});
export const createTechnicianSchema = technicianSchema.extend({ password: accountPassword });
export const updateTechnicianSchema = technicianSchema.partial().extend({ password: accountPassword.optional() });
export const createSupplierSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  email: z.string().trim().toLowerCase().email().max(254),
  password: accountPassword,
  contactNumber: z.string().trim().min(7).max(30),
  companyId: z.preprocess(value => value === '' ? undefined : value, z.string().uuid().optional()),
  companyName: z.string().trim().max(160).optional(),
  country: z.string().trim().min(2).max(80).default('Bangladesh'),
  website: z.union([z.string().url().max(500), z.literal('')]).optional(),
}).refine(data => Boolean(data.companyId || (data.companyName && data.companyName.length >= 2)), { path: ['companyName'], message: 'Enter a company name or select an existing company.' });

export class ProfessionalAccountError extends Error {
  constructor(message: string, public status = 409) { super(message); }
}
async function ensureEmailAvailable(tx: any, email: string, ownerId?: string) {
  const [existing] = await tx.select().from(users).where(eq(users.email, email));
  if (existing && existing.id !== ownerId) throw new ProfessionalAccountError('An account already uses this email. Use a different email or manage the existing account under Users.');
}

export async function createTechnicianAccount(input: z.infer<typeof createTechnicianSchema>, database: any = db) {
  const { password, ...profile } = input;
  const passwordHash = hashPassword(password);
  return database.transaction(async (tx: any) => {
    await ensureEmailAvailable(tx, profile.email!);
    const [existingProfile] = await tx.select().from(technicians).where(eq(technicians.email, profile.email!));
    if (existingProfile) throw new ProfessionalAccountError('A technician profile already uses this email. Edit that technician to set up its login.');
    const [user] = await tx.insert(users).values({ email: profile.email, passwordHash, fullName: profile.name, contactNumber: profile.contactNumber, role: 'technician', isActive: profile.active }).returning();
    const [technician] = await tx.insert(technicians).values({ ...profile, userId: user.id, rating: '0.00', solarExperienceYears: 0, windExperienceYears: 0, hybridExperienceYears: 0 }).returning();
    return { technician, account: { id: user.id, email: user.email, role: user.role } };
  });
}

export async function updateTechnicianAccount(id: string, input: z.infer<typeof updateTechnicianSchema>, database: any = db) {
  const { password, ...changes } = input;
  const passwordHash = password ? hashPassword(password) : undefined;
  return database.transaction(async (tx: any) => {
    const [existing] = await tx.select().from(technicians).where(eq(technicians.id, id)).for('update');
    if (!existing) throw new ProfessionalAccountError('Technician not found.', 404);
    const email = (changes.email || existing.email).trim().toLowerCase();
    let userId = existing.userId;
    if (userId || passwordHash) {
      await ensureEmailAvailable(tx, email, userId);
      if (userId) {
        const [account] = await tx.select().from(users).where(eq(users.id, userId));
        if (!account || account.role !== 'technician') throw new ProfessionalAccountError('This profile is not linked to a technician account. Review the account under Users.');
        await tx.update(users).set({ email, ...(changes.name !== undefined ? { fullName: changes.name } : {}), ...(changes.contactNumber !== undefined ? { contactNumber: changes.contactNumber } : {}), ...(changes.active !== undefined ? { isActive: changes.active } : {}), ...(passwordHash ? { passwordHash } : {}), updatedAt: new Date() }).where(eq(users.id, userId));
      } else {
        const [account] = await tx.insert(users).values({ email, passwordHash, fullName: changes.name || existing.name, contactNumber: changes.contactNumber || existing.contactNumber, role: 'technician', isActive: changes.active ?? existing.active }).returning();
        userId = account.id;
      }
    }
    const [technician] = await tx.update(technicians).set({ ...changes, email, userId, updatedAt: new Date() }).where(eq(technicians.id, id)).returning();
    return { technician };
  });
}

export async function createSupplierAccount(input: z.infer<typeof createSupplierSchema>, database: any = db) {
  const passwordHash = hashPassword(input.password);
  return database.transaction(async (tx: any) => {
    await ensureEmailAvailable(tx, input.email!);
    let company: any;
    if (input.companyId) {
      [company] = await tx.select().from(companies).where(eq(companies.id, input.companyId)).for('update');
      if (!company) throw new ProfessionalAccountError('The selected company was not found.', 404);
      const supplierAccounts = await tx.select().from(users).where(eq(users.role, 'supplier'));
      if (supplierAccounts.some((account: any) => findSupplierCompany([company], account.email))) throw new ProfessionalAccountError('This company already has a supplier login. Manage that account under Users.');
    }
    const [user] = await tx.insert(users).values({ email: input.email, passwordHash, fullName: input.fullName, contactNumber: input.contactNumber, role: 'supplier', isActive: true }).returning();
    const contactInformation = [company?.contactInformation, `${input.contactNumber} / ${input.email}`].filter(Boolean).join(' · ');
    if (company) {
      [company] = await tx.update(companies).set({ contactInformation, updatedAt: new Date() }).where(eq(companies.id, company.id)).returning();
    } else {
      [company] = await tx.insert(companies).values({ name: input.companyName, country: input.country, website: input.website || '', contactInformation, status: 'active', verified: false, rating: '0.00', categoriesSupplied: [] }).returning();
    }
    return { supplier: { id: user.id, email: user.email, fullName: user.fullName, contactNumber: user.contactNumber, isActive: user.isActive, company } };
  });
}
