import { z } from 'zod';
import { and, asc, desc, eq, sql } from 'drizzle-orm';
import { Router } from '../lib/router';
import { db } from '../db/client';
import { existingWorks, orders, technicians, technicianReviews } from '../db/schema';
import { requireAuth, requireRole, type AuthenticatedRequest } from './auth';
import { TechnicianWorkflowError } from '../services/technicianWorkflow';

export const worksFeedbackRoutes = new Router();
worksFeedbackRoutes.use('/admin', requireAuth, requireRole(['admin']));
export const workSchema = z.object({
  title: z.string().trim().min(3).max(160), description: z.string().trim().min(20).max(3000),
  location: z.string().trim().min(2).max(160), projectType: z.enum(['solar', 'wind', 'hybrid']),
  image: z.string().url().refine(value => /^https?:\/\//i.test(value), 'Use an HTTP or HTTPS image URL.'),
  capacity: z.string().trim().max(80).default(''), completedOn: z.union([z.literal(''), z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(value => !Number.isNaN(Date.parse(value)), 'Enter a valid completion date.')]).default(''),
  published: z.boolean().default(false), sortOrder: z.number().int().min(0).max(10000).default(0),
});
export const technicianReviewSchema = z.object({ rating: z.number().int().min(1).max(5), feedback: z.string().trim().min(10).max(2000) });
worksFeedbackRoutes.get('/works', async (_req, res) => {
  try { return res.json({ works: await db.select().from(existingWorks).where(eq(existingWorks.published, true)).orderBy(asc(existingWorks.sortOrder), desc(existingWorks.createdAt)) }); }
  catch { return res.status(503).json({ message: 'Existing works are temporarily unavailable.' }); }
});
worksFeedbackRoutes.get('/admin/works', async (_req, res) => {
  try { return res.json({ works: await db.select().from(existingWorks).orderBy(asc(existingWorks.sortOrder), desc(existingWorks.createdAt)) }); }
  catch { return res.status(503).json({ message: 'Unable to load existing works.' }); }
});
worksFeedbackRoutes.post('/admin/works', async (req, res) => {
  const parsed = workSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
  try { const [work] = await db.insert(existingWorks).values(parsed.data as any).returning(); return res.status(201).json({ work }); }
  catch { return res.status(503).json({ message: 'Unable to save this work.' }); }
});
worksFeedbackRoutes.patch('/admin/works/:id', async (req, res) => {
  const id = z.string().uuid().safeParse(req.params.id), parsed = workSchema.partial().safeParse(req.body);
  if (!id.success || !parsed.success) return res.status(400).json({ message: 'Check the work details.' });
  try { const [work] = await db.update(existingWorks).set({ ...parsed.data, updatedAt: new Date() }).where(eq(existingWorks.id, id.data)).returning(); return work ? res.json({ work }) : res.status(404).json({ message: 'Work not found.' }); }
  catch { return res.status(503).json({ message: 'Unable to update this work.' }); }
});
worksFeedbackRoutes.delete('/admin/works/:id', async (req, res) => {
  const id = z.string().uuid().safeParse(req.params.id);
  if (!id.success) return res.status(400).json({ message: 'Invalid work ID.' });
  try { const [work] = await db.delete(existingWorks).where(eq(existingWorks.id, id.data)).returning(); return work ? res.json({ deleted: true }) : res.status(404).json({ message: 'Work not found.' }); }
  catch { return res.status(503).json({ message: 'Unable to delete this work.' }); }
});
worksFeedbackRoutes.post('/orders/:id/feedback', requireAuth, requireRole(['customer']), async (req: AuthenticatedRequest, res) => {
  const id = z.string().uuid().safeParse(req.params.id), parsed = technicianReviewSchema.safeParse(req.body);
  if (!id.success || !parsed.success) return res.status(400).json({ message: 'Choose a rating from 1 to 5 and include at least 10 characters of feedback.' });
  try {
    const result = await db.transaction(async tx => {
      const [order] = await tx.select().from(orders).where(eq(orders.id, id.data)).for('update');
      if (!order || order.userId !== req.user!.id) throw new TechnicianWorkflowError('Project not found.', 404);
      if (order.status !== 'completed' || !order.technicianId) throw new TechnicianWorkflowError('Feedback is available after the technician completes your project.');
      await tx.select().from(technicians).where(eq(technicians.id, order.technicianId)).for('update');
      const [existing] = await tx.select().from(technicianReviews).where(eq(technicianReviews.orderId, order.id));
      if (existing) throw new TechnicianWorkflowError('You have already reviewed this technician for this project.');
      const [review] = await tx.insert(technicianReviews).values({ orderId: order.id, technicianId: order.technicianId, customerId: req.user!.id, rating: parsed.data.rating!, feedback: parsed.data.feedback! }).returning();
      const [average] = await tx.select({ value: sql<string>`round(avg(${technicianReviews.rating})::numeric, 2)` }).from(technicianReviews).where(eq(technicianReviews.technicianId, order.technicianId));
      await tx.update(technicians).set({ rating: average.value, updatedAt: new Date() }).where(eq(technicians.id, order.technicianId));
      return { review };
    });
    return res.status(201).json(result);
  } catch (error) { return res.status(error instanceof TechnicianWorkflowError ? error.status : 503).json({ message: error instanceof TechnicianWorkflowError ? error.message : 'Unable to save your review.' }); }
});
worksFeedbackRoutes.get('/orders/:id/feedback', requireAuth, async (req: AuthenticatedRequest, res) => {
  const id = z.string().uuid().safeParse(req.params.id);
  if (!id.success) return res.status(400).json({ message: 'Invalid project ID.' });
  try {
    const [order] = await db.select().from(orders).where(eq(orders.id, id.data));
    if (!order) return res.status(404).json({ message: 'Project not found.' });
    let permitted = req.user!.role === 'admin' || order.userId === req.user!.id;
    if (req.user!.role === 'technician') {
      const [tech] = await db.select().from(technicians).where(and(eq(technicians.userId, req.user!.id), eq(technicians.id, order.technicianId!)));
      permitted = Boolean(tech);
    }
    if (!permitted) return res.status(403).json({ message: 'Project access denied.' });
    const [review] = await db.select().from(technicianReviews).where(eq(technicianReviews.orderId, order.id));
    return res.json({ review: review || null, completionFeedback: order.completionFeedback, completedAt: order.completedAt });
  } catch { return res.status(503).json({ message: 'Unable to load feedback.' }); }
});
