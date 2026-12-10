import { z } from 'zod';

export const amazonSearchQuerySchema = z.object({
  keywords: z.string().trim().min(2, 'Search keywords must be at least 2 characters').max(120),
  searchIndex: z.string().trim().min(1).max(60).optional(),
  minPrice: z.coerce.number().min(0).optional(),
  maxPrice: z.coerce.number().min(0).optional(),
  page: z.coerce.number().int().min(1).max(10).default(1),
  limit: z.coerce.number().int().min(1).max(10).default(10),
  sortBy: z
    .enum([
      'AvgCustomerReviews',
      'Featured',
      'NewestArrivals',
      'Price:HighToLow',
      'Price:LowToHigh',
      'Relevance',
    ])
    .optional(),
});

export const asinParamsSchema = z.object({
  asin: z
    .string()
    .trim()
    .regex(/^[A-Za-z0-9]{10}$/, 'Invalid ASIN format (expected 10 alphanumeric characters)')
    .transform((v) => v.toUpperCase()),
});

export const amazonImportBodySchema = z.object({
  categoryId: z.string().trim().optional(),
});
