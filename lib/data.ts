import { cache } from 'react';
import { connectDB } from './db';
import { Setting } from './models/Setting';
import { Service } from './models/Service';
import { Course } from './models/Course';
import { Team } from './models/Team';
import { Portfolio } from './models/Portfolio';
import { Video } from './models/Video';
import { Post } from './models/Post';
import { Faq } from './models/Faq';
import { LandingPage } from './models/LandingPage';
import seedData from '@/database/seed-data.json';

// In-memory TTL cache to eliminate remote MongoDB roundtrips across requests and route navigations
interface CacheEntry<T> {
  data: T;
  expiresAt: number;
}

const globalDataCache: Map<string, CacheEntry<any>> =
  (globalThis as any).__dcsDataCache || new Map<string, CacheEntry<any>>();
(globalThis as any).__dcsDataCache = globalDataCache;

const DEFAULT_TTL_MS = 60_000; // 60 seconds

function getCached<T>(key: string): T | null {
  const entry = globalDataCache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    globalDataCache.delete(key);
    return null;
  }
  return entry.data;
}

function setCached<T>(key: string, data: T, ttlMs: number = DEFAULT_TTL_MS): T {
  globalDataCache.set(key, {
    data,
    expiresAt: Date.now() + ttlMs,
  });
  return data;
}

export function invalidateDataCache(keyPrefix?: string): void {
  if (!keyPrefix) {
    globalDataCache.clear();
    return;
  }
  Array.from(globalDataCache.keys()).forEach((key) => {
    if (key.startsWith(keyPrefix)) {
      globalDataCache.delete(key);
    }
  });
}

// Helper to guarantee plain objects are passed across Server/Client boundary
export function toPlain<T>(data: T): T {
  if (!data) return data;
  return JSON.parse(
    JSON.stringify(data, (key, value) => {
      if (key === '_id' && value) {
        return typeof value === 'object' && value.toString ? value.toString() : String(value);
      }
      if (value && typeof value === 'object') {
        if (
          value._bsontype === 'ObjectID' ||
          value._bsontype === 'ObjectId' ||
          (value.type === 'Buffer' && Array.isArray(value.data))
        ) {
          return value.toString ? value.toString() : String(value);
        }
      }
      return value;
    })
  );
}

export const getSettings = cache(async (): Promise<Record<string, string>> => {
  const cacheKey = 'settings';
  const cached = getCached<Record<string, string>>(cacheKey);
  if (cached) return cached;

  try {
    const conn = await connectDB();
    if (conn) {
      const dbSettings = await Setting.find({}).lean();
      if (dbSettings && dbSettings.length > 0) {
        const map: Record<string, string> = { ...seedData.settings };
        dbSettings.forEach((s) => {
          map[s.key_name] = s.key_value || '';
        });
        const plain = toPlain(map);
        return setCached(cacheKey, plain);
      }
    }
  } catch (err) {
    console.warn('Using fallback settings:', err);
  }
  const fallback = toPlain(seedData.settings as Record<string, string>);
  return setCached(cacheKey, fallback);
});

export const getServices = cache(async (): Promise<any[]> => {
  const cacheKey = 'services';
  const cached = getCached<any[]>(cacheKey);
  if (cached) return cached;

  try {
    const conn = await connectDB();
    if (conn) {
      const items = await Service.find({ status: 'active' }).sort({ order_num: 1 }).lean();
      if (items && items.length > 0) {
        const plain = toPlain(items);
        return setCached(cacheKey, plain);
      }
    }
  } catch (err) {
    console.warn('Using fallback services');
  }
  const fallback = toPlain(seedData.services);
  return setCached(cacheKey, fallback);
});

const SERVICE_ALIASES: Record<string, string> = {
  'cybersecurity': 'cybersecurity-services',
  'cyber-security': 'cybersecurity-services',
  'web-development': 'web-design-development',
  'software-development': 'software-application-development',
  'software': 'software-application-development',
  'cloud-devops': 'cloud-devops-solutions',
  'devops-solutions': 'cloud-devops-solutions',
  'cloud-hosting': 'domain-hosting-it-support',
  'it-support': 'domain-hosting-it-support',
  'ai-automation': 'ai-automation-chatbot-development',
  'ecommerce': 'ecommerce-development',
  'video-motion': 'video-editing-motion-graphics',
  'graphic-design': 'graphic-design-branding',
  'digital-marketing': 'digital-marketing-seo',
  'social-media': 'social-media-management',
};

const COURSE_ALIASES: Record<string, string> = {
  'ai-automation-agents': 'ai-automation',
  'video-editing': 'video-editing-graphic-design',
  'video-design': 'video-editing-graphic-design',
  'graphic-design': 'graphic-designing-with-ai',
  'graphic-design-ai': 'graphic-designing-with-ai',
  'graphic-designing': 'graphic-designing-with-ai',
  'web-dev': 'web-development',
  'web': 'web-development',
  'enterprise-web-dev': 'web-development',
  'computer-basics-office': 'computer-basics',
};

export const getServiceBySlug = cache(async (slug: string): Promise<any | null> => {
  const resolvedSlug = SERVICE_ALIASES[slug] || slug;
  const cacheKey = `service:${resolvedSlug}`;
  const cached = getCached<any | null>(cacheKey);
  if (cached !== null && cached !== undefined) return cached;

  try {
    const conn = await connectDB();
    if (conn) {
      const item = await Service.findOne({
        $or: [{ slug: resolvedSlug }, { slug }],
        status: 'active',
      }).lean();
      if (item) {
        const plain = toPlain(item);
        return setCached(cacheKey, plain);
      }
    }
  } catch (err) {
    console.warn(`Using fallback service for slug: ${slug}`);
  }
  const fallback = seedData.services.find((s) => s.slug === resolvedSlug || s.slug === slug) || null;
  const plainFallback = toPlain(fallback);
  return setCached(cacheKey, plainFallback);
});

export const getCourses = cache(async (): Promise<any[]> => {
  const cacheKey = 'courses';
  const cached = getCached<any[]>(cacheKey);
  if (cached) return cached;

  try {
    const conn = await connectDB();
    if (conn) {
      const items = await Course.find({ status: 'active' }).sort({ order_num: 1 }).lean();
      if (items && items.length > 0) {
        const plain = toPlain(items);
        return setCached(cacheKey, plain);
      }
    }
  } catch (err) {
    console.warn('Using fallback courses');
  }
  const fallback = toPlain(seedData.courses.filter((c: any) => c.status === 'active'));
  return setCached(cacheKey, fallback);
});

export const getCourseBySlug = cache(async (slug: string): Promise<any | null> => {
  const resolvedSlug = COURSE_ALIASES[slug] || slug;
  const cacheKey = `course:${resolvedSlug}`;
  const cached = getCached<any | null>(cacheKey);
  if (cached !== null && cached !== undefined) return cached;

  try {
    const conn = await connectDB();
    if (conn) {
      const item = await Course.findOne({
        $or: [{ slug: resolvedSlug }, { slug }],
      }).lean();
      if (item) {
        if (item.status === 'inactive') {
          return setCached(cacheKey, null);
        }
        const plain = toPlain(item);
        return setCached(cacheKey, plain);
      }
    }
  } catch (err) {
    console.warn(`Using fallback course for slug: ${slug}`);
  }
  const fallback = seedData.courses.find(
    (c: any) => (c.slug === resolvedSlug || c.slug === slug) && c.status === 'active'
  ) || null;
  const plainFallback = toPlain(fallback);
  return setCached(cacheKey, plainFallback);
});

export function slugifyName(text: string): string {
  return (text || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export const getTeam = cache(async (): Promise<any[]> => {
  const cacheKey = 'team';
  const cached = getCached<any[]>(cacheKey);
  if (cached) return cached;

  try {
    const conn = await connectDB();
    if (conn) {
      const items = await Team.find({}).sort({ order_num: 1 }).lean();
      if (items && items.length > 0) {
        const plain = toPlain(
          items.map((m: any) => ({
            ...m,
            slug: m.slug || slugifyName(m.name),
          }))
        );
        return setCached(cacheKey, plain);
      }
    }
  } catch (err) {
    console.warn('Using fallback team');
  }
  const fallback = toPlain(
    (seedData.team as any[]).map((m: any) => ({
      ...m,
      slug: m.slug || slugifyName(m.name),
    }))
  );
  return setCached(cacheKey, fallback);
});

export const getTeamMemberBySlug = cache(async (slug: string): Promise<any | null> => {
  const normalizedSlug = (slug || '').toLowerCase().trim();
  const cacheKey = `team:${normalizedSlug}`;
  const cached = getCached<any | null>(cacheKey);
  if (cached !== null && cached !== undefined) return cached;

  try {
    const conn = await connectDB();
    if (conn) {
      let item = await Team.findOne({ slug: normalizedSlug }).lean() as any;
      if (!item) {
        // fallback: match by auto-generated slug from name
        const all = await Team.find({}).lean() as any[];
        item = all.find(
          (m: any) =>
            (m.slug && m.slug.toLowerCase() === normalizedSlug) ||
            slugifyName(m.name) === normalizedSlug
        ) || null;
      }
      if (item) {
        const plain = toPlain({ ...item, slug: item.slug || slugifyName(item.name) });
        return setCached(cacheKey, plain);
      }
    }
  } catch (err) {
    console.warn(`Using fallback team member for slug: ${slug}`);
  }
  const fallback = (seedData.team as any[]).find(
    (m: any) =>
      (m.slug && m.slug.toLowerCase() === normalizedSlug) ||
      slugifyName(m.name) === normalizedSlug
  );
  const plainFallback = fallback ? toPlain({ ...fallback, slug: fallback.slug || slugifyName(fallback.name) }) : null;
  return setCached(cacheKey, plainFallback);
});

export const getPortfolio = cache(async (category?: string): Promise<any[]> => {
  const cacheKey = `portfolio:${category || 'All'}`;
  const cached = getCached<any[]>(cacheKey);
  if (cached) return cached;

  try {
    const conn = await connectDB();
    if (conn) {
      const query = category && category !== 'All' ? { category } : {};
      const items = await Portfolio.find(query).sort({ order_num: 1 }).lean();
      if (items && items.length > 0) {
        const plain = toPlain(items);
        return setCached(cacheKey, plain);
      }
    }
  } catch (err) {
    console.warn('Using fallback portfolio');
  }
  if (category && category !== 'All') {
    const filtered = toPlain(seedData.portfolio.filter((p) => p.category === category));
    return setCached(cacheKey, filtered);
  }
  const fallback = toPlain(seedData.portfolio);
  return setCached(cacheKey, fallback);
});

export const getVideos = cache(async (category?: string): Promise<any[]> => {
  const cacheKey = `videos:${category || 'All'}`;
  const cached = getCached<any[]>(cacheKey);
  if (cached) return cached;

  try {
    const conn = await connectDB();
    if (conn) {
      const query = category && category !== 'All' ? { category } : {};
      const items = await Video.find(query).sort({ order_num: 1 }).lean();
      if (items && items.length > 0) {
        const plain = toPlain(items);
        return setCached(cacheKey, plain);
      }
    }
  } catch (err) {
    console.warn('Using fallback videos');
  }
  if (category && category !== 'All') {
    const filtered = toPlain(seedData.videos.filter((v) => v.category === category));
    return setCached(cacheKey, filtered);
  }
  const fallback = toPlain(seedData.videos);
  return setCached(cacheKey, fallback);
});

export const getPosts = cache(async (): Promise<any[]> => {
  const cacheKey = 'posts';
  const cached = getCached<any[]>(cacheKey);
  if (cached) return cached;

  try {
    const conn = await connectDB();
    if (conn) {
      const now = new Date();
      const items = await Post.find({
        is_published: true,
        $or: [
          { status: 'published' },
          { status: { $exists: false } },
        ],
        $and: [
          {
            $or: [
              { published_at: { $lte: now } },
              { published_at: { $exists: false } },
            ],
          },
        ],
      })
        .sort({ is_featured: -1, published_at: -1 })
        .lean();
      if (items && items.length > 0) {
        const plain = toPlain(items);
        return setCached(cacheKey, plain);
      }
    }
  } catch (err) {
    console.warn('Using fallback posts');
  }
  const fallback = toPlain(seedData.posts);
  return setCached(cacheKey, fallback);
});

export const getPostBySlug = cache(async (slug: string, options?: { preview?: boolean }): Promise<any | null> => {
  const normalizedSlug = (slug || '').toLowerCase().trim();
  const cacheKey = options?.preview ? '' : `post:${normalizedSlug}`;
  if (cacheKey) {
    const cached = getCached<any | null>(cacheKey);
    if (cached !== null && cached !== undefined) return cached;
  }

  try {
    const conn = await connectDB();
    if (conn) {
      const now = new Date();
      const query: any = { slug: normalizedSlug };

      // If not in preview mode, enforce that article must be published and not scheduled in the future
      if (!options?.preview) {
        query.is_published = true;
        query.$or = [{ status: 'published' }, { status: { $exists: false } }];
        query.$and = [
          {
            $or: [
              { published_at: { $lte: now } },
              { published_at: { $exists: false } },
            ],
          },
        ];
      }

      const item = await Post.findOne(query).lean();
      if (item) {
        const plain = toPlain(item);
        if (cacheKey) setCached(cacheKey, plain);
        return plain;
      }
    }
  } catch (err) {
    console.warn(`Using fallback post for slug: ${slug}`);
  }
  const fallback = (seedData.posts as any[]).find((p) => p.slug === normalizedSlug) || null;
  const plainFallback = toPlain(fallback);
  if (cacheKey) setCached(cacheKey, plainFallback);
  return plainFallback;
});

export const getRelatedPosts = cache(async (currentSlug: string, category?: string, limit = 3): Promise<any[]> => {
  const normalizedSlug = (currentSlug || '').toLowerCase().trim();
  const cacheKey = `related:${normalizedSlug}:${category || 'all'}:${limit}`;
  const cached = getCached<any[]>(cacheKey);
  if (cached) return cached;

  try {
    const conn = await connectDB();
    if (conn) {
      const now = new Date();
      const baseFilter: any = {
        slug: { $ne: normalizedSlug },
        is_published: true,
        $or: [{ status: 'published' }, { status: { $exists: false } }],
        $and: [
          {
            $or: [
              { published_at: { $lte: now } },
              { published_at: { $exists: false } },
            ],
          },
        ],
      };

      if (category) {
        const sameCategory = await Post.find({ ...baseFilter, category })
          .sort({ published_at: -1 })
          .limit(limit)
          .lean();

        if (sameCategory && sameCategory.length >= limit) {
          const plain = toPlain(sameCategory);
          return setCached(cacheKey, plain);
        }

        const existingIds = (sameCategory || []).map((p: any) => p._id);
        const remainingCount = limit - (sameCategory ? sameCategory.length : 0);

        const additional = await Post.find({
          ...baseFilter,
          _id: { $nin: existingIds },
        })
          .sort({ published_at: -1 })
          .limit(remainingCount)
          .lean();

        const plain = toPlain([...(sameCategory || []), ...(additional || [])]);
        return setCached(cacheKey, plain);
      }

      const items = await Post.find(baseFilter).sort({ published_at: -1 }).limit(limit).lean();
      if (items && items.length > 0) {
        const plain = toPlain(items);
        return setCached(cacheKey, plain);
      }
    }
  } catch (err) {
    console.warn('Using fallback related posts');
  }

  const fallbackAll = (seedData.posts as any[]).filter((p) => p.slug !== normalizedSlug);
  const plainFallback = toPlain(fallbackAll.slice(0, limit));
  return setCached(cacheKey, plainFallback);
});

export const getFaqs = cache(async (category?: string): Promise<any[]> => {
  const cacheKey = `faqs:${category || 'All'}`;
  const cached = getCached<any[]>(cacheKey);
  if (cached) return cached;

  try {
    const conn = await connectDB();
    if (conn) {
      const query = category && category !== 'All' ? { category } : {};
      const items = await Faq.find(query).sort({ order_num: 1 }).lean();
      if (items && items.length > 0) {
        const plain = toPlain(items);
        return setCached(cacheKey, plain);
      }
    }
  } catch (err) {
    console.warn('Using fallback faqs');
  }
  if (category && category !== 'All') {
    const filtered = toPlain(seedData.faqs.filter((f) => f.category === category));
    return setCached(cacheKey, filtered);
  }
  const fallback = toPlain(seedData.faqs);
  return setCached(cacheKey, fallback);
});

export const getLandingPageBySlug = cache(async (slug: string): Promise<any | null> => {
  const cacheKey = `landing:${slug}`;
  const cached = getCached<any | null>(cacheKey);
  if (cached !== null && cached !== undefined) return cached;

  try {
    const conn = await connectDB();
    if (conn) {
      const item = await LandingPage.findOne({ slug, is_active: true }).lean();
      if (item) {
        const plain = toPlain(item);
        return setCached(cacheKey, plain);
      }
    }
  } catch (err) {
    console.warn(`Using fallback landing page for slug: ${slug}`);
  }
  const fallback = seedData.landingPages.find((l) => l.slug === slug) || null;
  const plainFallback = toPlain(fallback);
  return setCached(cacheKey, plainFallback);
});
