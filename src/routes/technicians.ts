// @ts-nocheck
import { assignOrderTechnician, refreshTechnicianAvailability, activeTechnicianOrder, TechnicianWorkflowError } from '../services/technicianWorkflow';
import { Router } from '../lib/router';
import { z } from 'zod';
import { desc, eq, and, sql } from 'drizzle-orm';
import { db } from '../db/client';
import { technicians, technicianAssignments, orders, technicianPayments, users, notifications } from '../db/schema';
import { deductStockForInstallation } from './inventory';
import { requireAuth, requireRole, type AuthenticatedRequest } from './auth';
import { canTransitionOrderStatus } from '../lib/orderLifecycle';

export const technicianRoutes = new Router();

// ==========================================
// 1. CONFLICT CHECKING & ASSIGNMENT RECOMMENDATION
// ==========================================

// Check if a technician has a schedule conflict
technicianRoutes.post('/technicians/check-conflict', async (req, res) => {
  try {
    const schema = z.object({
      technicianId: z.string().uuid(),
      scheduledDate: z.string().min(8), // YYYY-MM-DD
      scheduledSlot: z.string().optional().default('full_day'),
      excludeOrderId: z.string().optional(),
    });

    const parsed = schema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });

    const { technicianId, scheduledDate, scheduledSlot, excludeOrderId } = parsed.data;

    const assignments = await db.select().from(orders).where(activeTechnicianOrder(technicianId));
    const conflict = assignments.find(order => order.id !== excludeOrderId);
    if (conflict) return res.json({ hasConflict: true, conflictingOrder: { orderNumber: conflict.orderNumber, customerName: conflict.customerName, district: conflict.district, scheduledDate: conflict.scheduledDate, scheduledSlot: conflict.scheduledSlot }, message: 'This technician has an active project and cannot take another until completion.' });
    const [technician] = await db.select().from(technicians).where(eq(technicians.id, technicianId));
    if (!technician?.active || !technician.userId || technician.availability !== 'available') return res.json({ hasConflict: true, message: 'This technician is unavailable.' });
    return res.json({
      hasConflict: false,
      message: 'Technician is fully available for this date and time slot.',
    });
  } catch (err) {
    return res.status(500).json({ error: (err as Error).message });
  }
});

// Recommend suitable technicians for a project
technicianRoutes.get('/technicians/recommend', async (req, res) => {
  try {
    const division = (req.query.division as string || '').toLowerCase();
    const district = (req.query.district as string || '').toLowerCase();
    const projectType = (req.query.projectType as string || 'solar').toLowerCase();
    const scheduledDate = req.query.scheduledDate as string;
    const scheduledSlot = (req.query.scheduledSlot as string || 'full_day');

    const allTechs = await db.select().from(technicians).where(eq(technicians.active, true));

    const activeOrders = await db.select({ technicianId: orders.technicianId }).from(orders).where(sql`${orders.technicianId} IS NOT NULL AND ${orders.status} NOT IN ('completed', 'cancelled', 'refunded')`);
    const bookedTechIds = new Set(activeOrders.map(order => order.technicianId));
    const scored = allTechs.filter(tech => tech.userId && tech.availability === 'available' && !bookedTechIds.has(tech.id)).map((tech) => {
      let score = 50; // base score
      const isBooked = bookedTechIds.has(tech.id);
      if (isBooked) score -= 100; // heavy penalty for conflict

      // Location match
      const techDiv = (tech.division || tech.serviceArea || '').toLowerCase();
      const techDist = (tech.district || '').toLowerCase();
      if (district && techDist.includes(district)) {
        score += 40;
      } else if (division && techDiv.includes(division)) {
        score += 25;
      }

      // Skill match
      const skills = (tech.skills as string[]) || [];
      const skillsStr = skills.join(' ').toLowerCase();
      if (projectType === 'solar' && (skillsStr.includes('solar') || tech.solarExperienceYears! > 0)) {
        score += 20;
      }
      if (projectType === 'wind' && (skillsStr.includes('wind') || tech.windExperienceYears! > 0)) {
        score += 25;
      }
      if (projectType === 'hybrid' && (skillsStr.includes('hybrid') || tech.hybridExperienceYears! > 0)) {
        score += 25;
      }

      // Rating bonus
      score += Number(tech.rating || 4.5) * 4;

      // Workload deduction
      score -= Math.min(20, (tech.activeJobs || 0) * 5);

      return {
        ...tech,
        hasConflict: isBooked,
        recommendationScore: Math.max(0, score),
      };
    });

    scored.sort((a, b) => b.recommendationScore - a.recommendationScore);

    return res.json({ technicians: scored });
  } catch (err) {
    return res.status(500).json({ error: (err as Error).message });
  }
});

// ==========================================
// 2. ASSIGN TECHNICIAN TO ORDER (WITH CONFLICT PREVENTION)
// ==========================================
technicianRoutes.post('/admin/assign-technician', requireAuth, requireRole(['admin']), async (req, res) => {
  const parsed = z.object({ orderId: z.string().uuid(), technicianId: z.string().uuid(), scheduledDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), scheduledSlot: z.enum(['full_day', 'morning', 'afternoon']).default('full_day'), notes: z.string().max(2000).optional() }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
  try {
    const result = await db.transaction(async tx => {
      const [order] = await tx.select().from(orders).where(eq(orders.id, parsed.data.orderId)).for('update');
      if (!order) throw new TechnicianWorkflowError('Project not found.', 404);
      return assignOrderTechnician(tx, order, parsed.data.technicianId, parsed.data.scheduledDate, parsed.data.scheduledSlot, parsed.data.notes);
    });
    return res.json({ success: true, ...result });
  } catch (error) { return res.status(error instanceof TechnicianWorkflowError ? error.status : 503).json({ message: error instanceof TechnicianWorkflowError ? error.message : 'Unable to assign this technician.' }); }
});

// ==========================================
// 3. TECHNICIAN PORTAL APIs (FOR LOGGED-IN TECHNICIAN)
// ==========================================

// Technician Dashboard Stats
technicianRoutes.get('/technician/dashboard', requireAuth, requireRole(['technician']), async (req: AuthenticatedRequest, res) => {
  try {
    const userId = req.user!.id;
    let [tech] = await db.select().from(technicians).where(eq(technicians.userId, userId));

    // Fallback: match by email
    if (!tech) {
      [tech] = await db.select().from(technicians).where(eq(technicians.email, req.user!.email));
    }

    if (!tech) {
      return res.status(404).json({ error: 'technician_profile_not_found' });
    }

    // Fetch assigned jobs
    const assignedOrders = await db.select().from(orders).where(eq(orders.technicianId, tech.id)).orderBy(desc(orders.createdAt));

    // Fetch payments / earnings
    const payments = await db.select().from(technicianPayments).where(eq(technicianPayments.technicianId, tech.id));

    const totalEarnings = payments.reduce((sum, p) => sum + Number(p.amount), 0);
    const paidEarnings = payments.filter((p) => p.status === 'completed' || p.status === 'paid').reduce((sum, p) => sum + Number(p.amount), 0);
    const pendingEarnings = totalEarnings - paidEarnings;

    const completedJobs = assignedOrders.filter((o) => o.status === 'completed' || o.installationStatus === 'completed').length;
    const activeJobs = assignedOrders.filter(o => !['completed', 'cancelled', 'refunded'].includes(o.status)).length;
    const pendingJobs = assignedOrders.filter((o) => o.status === 'submitted' || o.status === 'awaiting_payment').length;

    return res.json({
      profile: { ...tech, activeJobs, availability: activeJobs ? 'busy' : tech.availability === 'on_leave' ? 'on_leave' : 'available' },
      stats: {
        totalJobs: assignedOrders.length,
        completedJobs: Math.max(completedJobs, tech.completedJobs || 0),
        activeJobs,
        pendingJobs,
        totalEarnings,
        paidEarnings,
        pendingEarnings,
        rating: Number(tech.rating || 4.85),
      },
      recentJobs: assignedOrders,
      recentPayments: payments.slice(0, 10),
    });
  } catch (err) {
    return res.status(500).json({ error: (err as Error).message });
  }
});

// Technician Job Status Update (e.g. En Route -> Installation in progress -> Completed)
technicianRoutes.patch('/technician/jobs/:orderId/status', requireAuth, requireRole(['technician']), async (req: AuthenticatedRequest, res) => {
  try {
    const id = z.string().uuid().safeParse(req.params.orderId);
    const parsed = z.object({ status: z.enum(['installation_in_progress', 'completed']), completionNotes: z.string().trim().max(4000).optional() }).safeParse(req.body);
    if (!id.success || !parsed.success) return res.status(400).json({ message: 'Invalid project update.' });
    const { status, completionNotes } = parsed.data;
    if (status === 'completed' && (!completionNotes || completionNotes.length < 10)) return res.status(400).json({ message: 'Add a completion report of at least 10 characters before confirming this project.' });
    return await db.transaction(async (tx) => {
    const orderId = id.data;

    const [order] = await tx.select().from(orders).where(eq(orders.id, String(orderId))).for('update');
    if (!order) return res.status(404).json({ error: 'order_not_found' });

    let [tech] = await tx.select().from(technicians).where(eq(technicians.userId, req.user!.id)).for('update');
    if (!tech || order.technicianId !== tech.id) {
      return res.status(403).json({ error: 'job_assignment_access_denied' });
    }
    if (!['installation_in_progress', 'completed'].includes(status)) {
      return res.status(400).json({ error: 'invalid_technician_status' });
    }
    if (!canTransitionOrderStatus(order.status, status)) {
      return res.status(409).json({ error: 'invalid_order_status_transition', from: order.status, to: status });
    }

    if (order.status === status) return res.json({ success: true, message: 'Status already applied.' });
    if (status === 'completed') {
      // 1. Mark Order Completed
      await tx.update(orders).set({
        status: 'completed',
        installationStatus: 'completed',
        completionFeedback: completionNotes,
        completedAt: new Date(),
        notes: completionNotes ? `${order.notes || ''}\n[Completion Note]: ${completionNotes}` : order.notes,
        updatedAt: new Date(),
      }).where(eq(orders.id, order.id));

      // 2. Mark Assignment Completed
      await tx.update(technicianAssignments).set({
        status: 'completed',
        updatedAt: new Date(),
      }).where(eq(technicianAssignments.orderId, order.id));

      // 3. Update Technician Stats
      if (tech) {
        await tx.update(technicians).set({
          completedJobs: (tech.completedJobs || 0) + 1,

          updatedAt: new Date(),
        }).where(eq(technicians.id, tech.id));

        // 4. Generate Technician Earning Record (e.g. 5,000 BDT or 5% of project amount)
        const commissionAmount = Math.max(5000, Math.round(Number(order.totalAmount) * 0.05));
        await tx.insert(technicianPayments).values({
          technicianId: tech.id,
          orderId: order.id,
          amount: String(commissionAmount),
          paymentType: 'installation_commission',
          status: 'pending', // Pending payout approval by admin
          method: 'bank_transfer',
          notes: `Earned from completion of project #${order.orderNumber} (${order.projectType.toUpperCase()})`,
        });
      }

      await refreshTechnicianAvailability(tx, tech.id);

      // 5. Automatically Deduct Hardware Stock from Warehouse
      await deductStockForInstallation(order.id, tx);

      // 6. Notify Customer & Admin
      if (order.userId) {
        await tx.insert(notifications).values({
          role: 'customer',
          userId: order.userId,
          title: `Installation Completed: Order #${order.orderNumber}`,
          message: `Your ${order.projectType.toUpperCase()} system installation has been successfully commissioned. You can now review your technician in your project workspace.`,
          type: 'order',
          link: '/customer',
        });
      }

      await tx.insert(notifications).values({
        role: 'admin',
        title: `Job Completed: Order #${order.orderNumber}`,
        message: `Technician ${tech?.name || 'Assigned Tech'} completed physical installation of Order #${order.orderNumber}. Hardware deducted from inventory.`,
        type: 'order',
        link: '/admin/orders',
      });

      return res.json({ success: true, message: 'Installation successfully marked as completed!' });
    } else {
      // Ongoing status update (e.g. installation_in_progress)
      await tx.update(orders).set({
        status: status,
        installationStatus: status,
        updatedAt: new Date(),
      }).where(eq(orders.id, order.id));

      await tx.update(technicianAssignments).set({
        status: status,
        updatedAt: new Date(),
      }).where(eq(technicianAssignments.orderId, order.id));

      await tx.update(technicians).set({
        availability: 'busy',
        updatedAt: new Date(),
      }).where(eq(technicians.id, tech.id));

      return res.json({ success: true, message: `Status updated to ${status}`, technician: { id: tech.id, availability: 'busy' } });
    }
    });
  } catch (err) {
    return res.status(500).json({ error: (err as Error).message });
  }
});




