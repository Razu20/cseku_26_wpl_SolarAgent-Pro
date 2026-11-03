import { Router } from '../lib/router';
import { requireAuth, requireRole, type AuthenticatedRequest } from './auth';
import { db } from '../db/client';
import { companies, supplierSubmissions, leads, auditLog } from '../db/schema';
import { and, desc, eq, sql } from 'drizzle-orm';
import { z } from 'zod';
import { submissionSchema, reviewSchema, submitSupplierListing, reviewSupplierListing, SubmissionError } from '../services/supplierSubmissions';

export const supplierSubmissionRoutes = new Router();
supplierSubmissionRoutes.use('/supplier', requireAuth, requireRole(['supplier']));
supplierSubmissionRoutes.use('/admin', requireAuth, requireRole(['admin']));
function failure(error: unknown, res: any) {
  return res.status(error instanceof SubmissionError ? error.status : 503).json({ message: error instanceof SubmissionError ? error.message : 'Unable to save your changes. Please try again.' });
}
supplierSubmissionRoutes.get('/supplier/submissions', async (req: AuthenticatedRequest, res) => {
  try { return res.json({ submissions: await db.select().from(supplierSubmissions).where(eq(supplierSubmissions.supplierId, req.user!.id)).orderBy(desc(supplierSubmissions.createdAt)) }); }
  catch (error) { return failure(error, res); }
});
supplierSubmissionRoutes.post('/supplier/submissions', async (req: AuthenticatedRequest, res) => {
  const parsed = submissionSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
  try { return res.status(201).json(await submitSupplierListing(req.user!, parsed.data)); }
  catch (error) { return failure(error, res); }
});
supplierSubmissionRoutes.get('/admin/submissions', async (_req, res) => {
  try {
    const submissions = await db.select({ id: supplierSubmissions.id, kind: supplierSubmissions.kind, status: supplierSubmissions.status, details: supplierSubmissions.details, reviewNote: supplierSubmissions.reviewNote, createdAt: supplierSubmissions.createdAt, productId: supplierSubmissions.productId, companyName: companies.name }).from(supplierSubmissions).innerJoin(companies, eq(supplierSubmissions.companyId, companies.id)).orderBy(desc(supplierSubmissions.createdAt));
    return res.json({ submissions });
  } catch (error) { return failure(error, res); }
});
supplierSubmissionRoutes.patch('/admin/submissions/:id/review', async (req: AuthenticatedRequest, res) => {
  const id = z.string().uuid().safeParse(req.params.id), parsed = reviewSchema.safeParse(req.body);
  if (!id.success || !parsed.success) return res.status(400).json({ message: 'Choose an approval decision and include a reason when rejecting.' });
  try { return res.json(await reviewSupplierListing(id.data, req.user!.id, parsed.data)); }
  catch (error) { return failure(error, res); }
});
// Contact submissions are already stored atomically as a lead and its enquiry audit entry.
supplierSubmissionRoutes.get('/admin/enquiries', async (_req, res) => {
  try {
    const enquiries = await db.select({ id: leads.id, name: leads.name, email: leads.email, phone: leads.phone, status: leads.status, createdAt: leads.createdAt, enquiry: auditLog.metadata }).from(leads).innerJoin(auditLog, and(sql`${auditLog.entityId} = ${leads.id}::text`, eq(auditLog.action, 'contact_enquiry'))).where(eq(leads.source, 'website-contact')).orderBy(desc(leads.createdAt));
    return res.json({ enquiries });
  } catch (error) { return failure(error, res); }
});
supplierSubmissionRoutes.patch('/admin/enquiries/:id', async (req, res) => {
  const id = z.string().uuid().safeParse(req.params.id), body = z.object({ status: z.enum(['new', 'in_progress', 'resolved']) }).safeParse(req.body);
  if (!id.success || !body.success) return res.status(400).json({ message: 'Invalid enquiry update.' });
  try {
    const [enquiry] = await db.update(leads).set({ status: body.data.status, updatedAt: new Date() }).where(and(eq(leads.id, id.data), eq(leads.source, 'website-contact'))).returning();
    return enquiry ? res.json({ enquiry }) : res.status(404).json({ message: 'Enquiry not found.' });
  } catch (error) { return failure(error, res); }
});
