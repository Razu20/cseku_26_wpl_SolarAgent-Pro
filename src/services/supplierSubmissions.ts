import { z } from 'zod';
import { eq } from 'drizzle-orm';
import { db } from '../db/client';
import { companies, supplierSubmissions, productCatalog } from '../db/schema';
import { findSupplierCompany } from '../lib/supplierAccess';

export const submissionSchema = z.object({
  kind: z.enum(['equipment', 'project']),
  name: z.string().trim().min(3).max(160),
  category: z.string().trim().min(2).max(80),
  description: z.string().trim().min(20).max(4000),
  price: z.number().positive().max(999999999),
  stock: z.number().int().min(0).max(1000000).default(1),
  image: z.union([z.string().url().refine(value => /^https?:\/\//i.test(value), 'Use an HTTP or HTTPS image URL.'), z.literal('')]).optional(),
  model: z.string().trim().max(100).default(''),
  capacity: z.number().positive().max(10000000).optional(),
  capacityUnit: z.enum(['W', 'kW', 'kWp', 'Wh', 'kWh', 'Ah']).default('W'),
  projectType: z.enum(['solar', 'wind', 'hybrid']).optional(),
  warranty: z.string().trim().max(200).default(''),
}).superRefine((value, context) => {
  if (value.kind === 'project' && !value.projectType) context.addIssue({ code: z.ZodIssueCode.custom, path: ['projectType'], message: 'Select the project system type.' });
});
export const reviewSchema = z.object({ decision: z.enum(['approved', 'rejected']), note: z.string().trim().max(2000).default('') }).refine(value => value.decision !== 'rejected' || value.note.length >= 3, { path: ['note'], message: 'Provide a reason for rejecting this submission.' });
export class SubmissionError extends Error { constructor(message: string, public status = 409) { super(message); } }
export async function submitSupplierListing(user: { id: string; email: string }, input: z.infer<typeof submissionSchema>, database: any = db) {
  return database.transaction(async (tx: any) => {
    const company = findSupplierCompany<any>(await tx.select().from(companies), user.email);
    if (!company || company.status !== 'active') throw new SubmissionError('An active supplier company is required to submit listings.', 403);
    const [submission] = await tx.insert(supplierSubmissions).values({ supplierId: user.id, companyId: company.id, kind: input.kind, details: input, status: 'pending' }).returning();
    return { submission };
  });
}
export async function reviewSupplierListing(id: string, adminId: string, review: z.infer<typeof reviewSchema>, database: any = db) {
  return database.transaction(async (tx: any) => {
    const [submission] = await tx.select().from(supplierSubmissions).where(eq(supplierSubmissions.id, id)).for('update');
    if (!submission) throw new SubmissionError('Submission not found.', 404);
    if (submission.status !== 'pending') throw new SubmissionError('This submission has already been reviewed.');
    let productId: string | null = null;
    if (review.decision === 'approved') {
      const details = submissionSchema.parse(submission.details);
      const [company] = await tx.select().from(companies).where(eq(companies.id, submission.companyId)).for('update');
      if (!company || company.status !== 'active') throw new SubmissionError('The supplier company must be active before publication.');
      const [product] = await tx.insert(productCatalog).values({
        sku: `SUP-${submission.id}`, name: details.name, companyId: company.id, company: company.name, brand: company.name,
        category: details.category, description: details.description, regularPrice: String(details.price),
        stock: details.stock, availability: details.stock > 0 ? 'in_stock' : 'out_of_stock',
        image: details.image || '', model: details.model, warranty: details.warranty,
        capacity: details.capacity ? String(details.capacity) : null, capacityUnit: details.capacityUnit,
        unit: submission.kind === 'project' ? 'system' : 'piece', status: 'approved', featured: false,
        specifications: { listingType: submission.kind, ...(details.projectType ? { projectType: details.projectType } : {}) },
      }).returning();
      productId = product.id;
    }
    const [updated] = await tx.update(supplierSubmissions).set({ status: review.decision, reviewNote: review.note, reviewedBy: adminId, reviewedAt: new Date(), productId }).where(eq(supplierSubmissions.id, id)).returning();
    return { submission: updated };
  });
}
