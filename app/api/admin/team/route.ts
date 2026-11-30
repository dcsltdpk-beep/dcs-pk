import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { requireApiPermission } from '@/lib/auth';
import { connectDB } from '@/lib/db';
import { Team } from '@/lib/models/Team';
import { invalidateDataCache } from '@/lib/data';

function slugify(text: string): string {
  return (text || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export async function GET() {
  const auth = await requireApiPermission('team', 'view');
  if ('error' in auth) return auth.error;

  await connectDB();
  const team = await Team.find().sort({ order_num: 1 }).lean();
  // Ensure slug is always present in API response
  const teamWithSlugs = (team as any[]).map((m: any) => ({
    ...m,
    slug: m.slug || slugify(m.name),
  }));
  return NextResponse.json(teamWithSlugs);
}

export async function POST(req: Request) {
  const data = await req.json();
  const action = data._id ? 'edit' : 'create';
  const auth = await requireApiPermission('team', action);
  if ('error' in auth) return auth.error;

  await connectDB();

  // Auto-generate slug from name if not provided
  if (!data.slug || data.slug.trim() === '') {
    data.slug = slugify(data.name);
  } else {
    data.slug = slugify(data.slug);
  }

  let result;
  if (data._id) {
    result = await Team.findByIdAndUpdate(data._id, data, { new: true });
  } else {
    delete data._id;
    // Ensure slug uniqueness by appending a suffix if needed
    let slug = data.slug;
    let attempt = 0;
    while (await Team.findOne({ slug })) {
      attempt++;
      slug = `${data.slug}-${attempt}`;
    }
    data.slug = slug;
    result = await Team.create(data);
  }

  try {
    invalidateDataCache('team');
    revalidatePath('/', 'layout');
    revalidatePath('/team');
    if (data.slug) revalidatePath(`/team/${data.slug}`);
  } catch (err) {
    console.warn('Revalidation error:', err);
  }

  return NextResponse.json(result);
}

export async function DELETE(req: Request) {
  const auth = await requireApiPermission('team', 'delete');
  if ('error' in auth) return auth.error;

  const { searchParams } = new URL(req.url);
  const id = searchParams.get('id');
  await connectDB();
  const teamMember = await Team.findByIdAndDelete(id);

  try {
    invalidateDataCache('team');
    revalidatePath('/', 'layout');
    revalidatePath('/team');
    if (teamMember?.slug) revalidatePath(`/team/${teamMember.slug}`);
  } catch (err) {
    console.warn('Revalidation error:', err);
  }

  return NextResponse.json({ success: true });
}
