import { z } from 'zod';

const sellerOfferSchema = z.object({
  sellerName: z.string().trim().min(1).max(80),
  price: z.coerce.number().min(0),
  shipping: z.string().trim().max(80).optional(),
  inStock: z.boolean().optional(),
  sellerRating: z.coerce.number().min(0).max(5).optional(),
  url: z.string().trim().max(500).optional(),
  dataSource: z.enum(['sample', 'live', 'verified_partner']).optional(),
});

export const createProductSchema = z.object({
  name: z.string().trim().min(2).max(160),
  brand: z.string().trim().min(1).max(80),
  categoryId: z.string().min(1),
  description: z.string().trim().min(10).max(4000),
  currentPrice: z.coerce.number().min(0),
  originalPrice: z.coerce.number().min(0).optional(),
  currency: z.string().trim().max(8).default('INR'),
  availabilityStatus: z.string().trim().max(60).optional(),
  images: z.array(z.string().trim().url()).max(8).optional(),
  specifications: z.record(z.string(), z.string()).optional(),
  tags: z.array(z.string().trim().min(1).max(40)).max(15).optional(),
  sellers: z.array(sellerOfferSchema).max(10).optional(),
  dataSource: z.enum(['sample', 'live', 'admin_curated']).default('admin_curated'),
});

export const updateProductSchema = createProductSchema.partial().extend({
  isActive: z.boolean().optional(),
});

export const productQuerySchema = z.object({
  search: z.string().trim().max(120).optional(),
  category: z.string().trim().optional(),
  brand: z.string().trim().optional(),
  minPrice: z.coerce.number().min(0).optional(),
  maxPrice: z.coerce.number().min(0).optional(),
  minRating: z.coerce.number().min(0).max(5).optional(),
  availability: z.string().trim().max(60).optional(),
  dataSource: z.enum(['sample', 'live', 'admin_curated']).optional(),
  sort: z
    .enum(['newest', 'price_asc', 'price_desc', 'rating_desc', 'popular'])
    .default('newest'),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(48).default(12),
});

export const createReviewSchema = z.object({
  rating: z.coerce.number().int().min(1).max(5),
  title: z.string().trim().min(3).max(140),
  comment: z.string().trim().min(10).max(2500),
  verifiedPurchase: z.boolean().optional(),
});

export const flagReviewSchema = z.object({
  reason: z.string().trim().min(3).max(300),
});
