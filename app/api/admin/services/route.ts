import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { requireApiPermission } from '@/lib/auth';
import { connectDB } from '@/lib/db';
import { Service } from '@/lib/models/Service';
import { invalidateDataCache } from '@/lib/data';

export async function GET() {
  const auth = await requireApiPermission('services', 'view');
  if ('error' in auth) return auth.error;

  await connectDB();
  const services = await Service.find().sort({ order_num: 1 }).lean();
  return NextResponse.json(services);
}

export async function POST(req: Request) {
  const data = await req.json();
  const action = data._id ? 'edit' : 'create';
  const auth = await requireApiPermission('services', action);
  if ('error' in auth) return auth.error;

  await connectDB();

  if (!data.slug) {
    data.slug = data.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '');
  }

  let result;
  if (data._id) {
    result = await Service.findByIdAndUpdate(data._id, data, { new: true });
  } else {
    delete data._id;
    result = await Service.create(data);
  }

  try {
    invalidateDataCache('service');
    revalidatePath('/', 'layout');
    revalidatePath('/services');
    if (data.slug) revalidatePath(`/services/${data.slug}`);
  } catch (err) {
    console.warn('Revalidation error:', err);
  }

  return NextResponse.json(result);
}

export async function DELETE(req: Request) {
  const auth = await requireApiPermission('services', 'delete');
  if ('error' in auth) return auth.error;

  const { searchParams } = new URL(req.url);
  const id = searchParams.get('id');
  await connectDB();
  const service = await Service.findByIdAndDelete(id);

  try {
    invalidateDataCache('service');
    revalidatePath('/', 'layout');
    revalidatePath('/services');
    if (service?.slug) revalidatePath(`/services/${service.slug}`);
  } catch (err) {
    console.warn('Revalidation error:', err);
  }

  return NextResponse.json({ success: true });
}
