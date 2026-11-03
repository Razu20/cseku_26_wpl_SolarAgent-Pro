import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '../../../src/db/client';
import { leads, auditLog } from '../../../src/db/schema';
import { allowRequest } from '../../../src/lib/rateLimit';

const enquiry = z.object({
  name: z.string().trim().min(1).max(120),
  email: z.string().trim().email().max(254),
  phone: z.string().trim().min(5).max(30),
  location: z.string().trim().min(1).max(200),
  message: z.string().trim().min(10).max(2000),
});
export async function POST(request: NextRequest) {
  const origin = request.headers.get('origin');
  const expectedOrigin = process.env.APP_URL ? new URL(process.env.APP_URL).origin : request.nextUrl.origin;
  if (origin && origin !== expectedOrigin) return NextResponse.json({ message: 'Origin not allowed.' }, { status: 403 });
  if (!allowRequest('public-contact', 20)) return NextResponse.json({ message: 'Too many enquiries. Please try again shortly.' }, { status: 429 });
  const reader = request.body?.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  if (reader) {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > 16_384) { await reader.cancel(); return NextResponse.json({ message: 'Enquiry is too large.' }, { status: 413 }); }
      chunks.push(value);
    }
  }
  let body: unknown;
  try { body = JSON.parse(Buffer.concat(chunks).toString('utf8')); } catch { return NextResponse.json({ message: 'Invalid enquiry.' }, { status: 400 }); }
  const parsed = enquiry.safeParse(body);
  if (!parsed.success) return NextResponse.json({ message: 'Please check your contact details and include a message of at least 10 characters.' }, { status: 400 });
  try {
    const { message, ...contact } = parsed.data;
    await db.transaction(async tx => {
      const [lead] = await tx.insert(leads).values({ name: contact.name!, phone: contact.phone!, email: contact.email, source: 'website-contact', status: 'new' }).returning();
      // Keep the enquiry alongside the lead in its existing audit history.
      await tx.insert(auditLog).values({ actor: 'website', action: 'contact_enquiry', entityType: 'lead', entityId: lead.id, metadata: { message, location: contact.location } });
    });
    return NextResponse.json({ received: true }, { status: 201 });
  } catch {
    return NextResponse.json({ message: 'Your enquiry could not be saved. Please try again later.' }, { status: 503 });
  }
}
