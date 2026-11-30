import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { requireApiPermission } from '@/lib/auth';
import { connectDB } from '@/lib/db';
import { Faq } from '@/lib/models/Faq';
import { invalidateDataCache } from '@/lib/data';

export async function GET() {
  const auth = await requireApiPermission('faqs', 'view');
  if ('error' in auth) return auth.error;

  await connectDB();
  const faqs = await Faq.find().sort({ order_num: 1 }).lean();
  return NextResponse.json(faqs);
}

export async function POST(req: Request) {
  const data = await req.json();
  const action = data._id ? 'edit' : 'create';
  const auth = await requireApiPermission('faqs', action);
  if ('error' in auth) return auth.error;

  await connectDB();

  let result;
  if (data._id) {
    result = await Faq.findByIdAndUpdate(data._id, data, { new: true });
  } else {
    delete data._id;
    result = await Faq.create(data);
  }

  try {
    invalidateDataCache('faqs');
    revalidatePath('/', 'layout');
    revalidatePath('/faq');
  } catch (err) {
    console.warn('Revalidation error:', err);
  }

  return NextResponse.json(result);
}

export async function DELETE(req: Request) {
  const auth = await requireApiPermission('faqs', 'delete');
  if ('error' in auth) return auth.error;

  const { searchParams } = new URL(req.url);
  const id = searchParams.get('id');
  await connectDB();
  await Faq.findByIdAndDelete(id);

  try {
    invalidateDataCache('faqs');
    revalidatePath('/', 'layout');
    revalidatePath('/faq');
  } catch (err) {
    console.warn('Revalidation error:', err);
  }

  return NextResponse.json({ success: true });
}
