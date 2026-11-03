import { and, eq, sql } from 'drizzle-orm';
import { orders, technicians, technicianAssignments, users, notifications } from '../db/schema';

export const terminalOrderStatuses = ['completed', 'cancelled', 'refunded'];
export const activeTechnicianOrder = (technicianId: string) => sql`${orders.technicianId} = ${technicianId} AND ${orders.status} NOT IN ('completed', 'cancelled', 'refunded')`;
export class TechnicianWorkflowError extends Error { constructor(message: string, public status = 409) { super(message); } }
export async function refreshTechnicianAvailability(tx: any, technicianId: string) {
  const [tech] = await tx.select().from(technicians).where(eq(technicians.id, technicianId)).for('update');
  if (!tech) return;
  const jobs = await tx.select({ id: orders.id }).from(orders).where(activeTechnicianOrder(technicianId));
  await tx.update(technicians).set({ activeJobs: jobs.length, availability: jobs.length ? 'busy' : tech.availability === 'on_leave' ? 'on_leave' : 'available', updatedAt: new Date() }).where(eq(technicians.id, technicianId));
}
/** Caller holds the order lock. Every assignment writer locks the technician before checking workload. */
export async function assignOrderTechnician(tx: any, order: any, technicianId: string | null, scheduledDate?: string | null, scheduledSlot = 'full_day', notes?: string) {
  if (terminalOrderStatuses.includes(order.status)) throw new TechnicianWorkflowError('Completed or cancelled projects cannot be assigned.');
  if (['in_progress', 'installation_in_progress'].includes(order.status) && order.technicianId !== technicianId) throw new TechnicianWorkflowError('A project already in progress cannot be transferred.');
  const ids = [...new Set([order.technicianId, technicianId].filter(Boolean))].sort() as string[];
  const locked = new Map<string, any>();
  for (const id of ids) {
    const [tech] = await tx.select().from(technicians).where(eq(technicians.id, id)).for('update');
    if (tech) locked.set(id, tech);
  }
  const target = technicianId ? locked.get(technicianId) : null;
  if (technicianId) {
    if (!target?.active || !target.userId) throw new TechnicianWorkflowError('Select an active technician with a configured login.');
    const [account] = await tx.select().from(users).where(eq(users.id, target.userId));
    if (!account?.isActive || account.role !== 'technician') throw new TechnicianWorkflowError('This technician’s login is inactive.');
    if (target.availability === 'on_leave') throw new TechnicianWorkflowError('This technician is on leave.');
    const conflicts = await tx.select({ id: orders.id }).from(orders).where(and(activeTechnicianOrder(technicianId), sql`${orders.id} <> ${order.id}`));
    if (conflicts.length || (order.technicianId !== technicianId && target.availability === 'busy')) throw new TechnicianWorkflowError('This technician is busy on another project. Complete that project before assigning another.');
  }
  const date = scheduledDate === undefined ? order.scheduledDate : scheduledDate;
  await tx.update(technicianAssignments).set({ status: 'cancelled', updatedAt: new Date() }).where(eq(technicianAssignments.orderId, order.id));
  const [updated] = await tx.update(orders).set({ technicianId, scheduledDate: date, scheduledSlot, status: technicianId ? ['in_progress', 'installation_in_progress'].includes(order.status) ? order.status : 'assigned' : order.status === 'assigned' ? 'confirmed' : order.status, installationStatus: technicianId ? order.installationStatus === 'installation_in_progress' ? 'installation_in_progress' : 'assigned' : 'pending', updatedAt: new Date() }).where(eq(orders.id, order.id)).returning();
  if (technicianId && date) await tx.insert(technicianAssignments).values({ technicianId, orderId: order.id, scheduledDate: date, scheduledSlot, status: updated.status === 'installation_in_progress' ? 'installation_in_progress' : 'assigned', notes });
  for (const id of ids) await refreshTechnicianAvailability(tx, id);
  if (target && order.technicianId !== technicianId) {
    await tx.insert(notifications).values({ userId: target.userId, role: 'technician', title: `Project assigned: ${order.orderNumber}`, message: 'A project has been assigned to you. Review the project in your technician workspace.', type: 'assignment', link: '/technician' });
    if (order.userId) await tx.insert(notifications).values({ userId: order.userId, role: 'customer', title: `Technician assigned: ${order.orderNumber}`, message: `${target.name} will work on your project.`, type: 'assignment', link: '/customer' });
  }
  return { order: updated, technician: target };
}
