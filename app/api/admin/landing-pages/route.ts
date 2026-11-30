import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { requireApiPermission } from '@/lib/auth';
import { connectDB } from '@/lib/db';
import { LandingPage } from '@/lib/models/LandingPage';
import { invalidateDataCache } from '@/lib/data';

export async function GET() {
  const auth = await requireApiPermission('landing-pages', 'view');
  if ('error' in auth) return auth.error;

  await connectDB();
  const pages = await LandingPage.find().sort({ createdAt: -1 }).lean();
  return NextResponse.json(pages);
}

export async function POST(req: Request) {
  const data = await req.json();
  const action = data._id ? 'edit' : 'create';
  const auth = await requireApiPermission('landing-pages', action);
  if ('error' in auth) return auth.error;

  await connectDB();

  if (!data.slug) {
    data.slug = data.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '');
  }

  let result;
  if (data._id) {
    result = await LandingPage.findByIdAndUpdate(data._id, data, { new: true });
  } else {
    delete data._id;
    result = await LandingPage.create(data);
  }

  try {
    invalidateDataCache('landing');
    revalidatePath('/', 'layout');
    if (data.slug) revalidatePath(`/landing/${data.slug}`);
  } catch (err) {
    console.warn('Revalidation error:', err);
  }

  return NextResponse.json(result);
}

export async function DELETE(req: Request) {
  const auth = await requireApiPermission('landing-pages', 'delete');
  if ('error' in auth) return auth.error;

  const { searchParams } = new URL(req.url);
  const id = searchParams.get('id');
  await connectDB();
  const landingPage = await LandingPage.findByIdAndDelete(id);

  try {
    invalidateDataCache('landing');
    revalidatePath('/', 'layout');
    if (landingPage?.slug) revalidatePath(`/landing/${landingPage.slug}`);
  } catch (err) {
    console.warn('Revalidation error:', err);
  }

  return NextResponse.json({ success: true });
}
