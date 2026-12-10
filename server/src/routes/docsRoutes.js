import { Router } from 'express';

const router = Router();

const openApiSpec = {
  openapi: '3.0.3',
  info: {
    title: 'TrustCart AI Shopping Intelligence API',
    version: '1.0.0',
    description:
      'REST API for TrustCart: authentication, product catalog, price intelligence, Gemini AI review analyzer, comparison engine, shopping assistant, wishlist alerts, user & admin dashboards.',
  },
  servers: [{ url: '/api', description: 'API Base Path' }],
  tags: [
    { name: 'Health', description: 'Service health & capability status' },
    { name: 'Auth', description: 'Registration, login, JWT profile, reset password, Google OAuth' },
    { name: 'Products', description: 'Catalog, filters, reviews, price intelligence' },
    { name: 'AI', description: 'Review analyzer, product comparison, shopping assistant' },
    { name: 'Wishlist', description: 'Saved products and target price alerts' },
    { name: 'Notifications', description: 'In-app & email notification center' },
    { name: 'Dashboard', description: 'User shopping intelligence summary' },
    { name: 'Admin', description: 'Role-protected platform management & analytics' },
    { name: 'Super Admin', description: 'Super Admin governance, entitlements, AI usage, security & audit logs' },
  ],
  paths: {
    '/health': { get: { tags: ['Health'], summary: 'Health check and DB status' } },
    '/auth/providers': { get: { tags: ['Auth'], summary: 'Check configured OAuth, SMTP, and Gemini providers' } },
    '/auth/register': { post: { tags: ['Auth'], summary: 'Register a new user account' } },
    '/auth/login': { post: { tags: ['Auth'], summary: 'Authenticate and receive JWT' } },
    '/auth/forgot-password': { post: { tags: ['Auth'], summary: 'Issue password reset token' } },
    '/auth/reset-password': { post: { tags: ['Auth'], summary: 'Reset password using token' } },
    '/auth/me': { get: { tags: ['Auth'], summary: 'Get authenticated user profile' } },
    '/auth/profile': { patch: { tags: ['Auth'], summary: 'Update profile and shopping priorities' } },
    '/products': {
      get: { tags: ['Products'], summary: 'List products with search, filters, sorting, and pagination' },
      post: { tags: ['Products'], summary: 'Create product (Admin only)' },
    },
    '/products/meta': { get: { tags: ['Products'], summary: 'Get active categories and brands' } },
    '/products/{id}': {
      get: { tags: ['Products'], summary: 'Get product details, reviews, and similar products' },
      patch: { tags: ['Products'], summary: 'Update product & trigger price alerts (Admin only)' },
      delete: { tags: ['Products'], summary: 'Delete product (Admin only)' },
    },
    '/products/{id}/price-intelligence': {
      get: { tags: ['Products'], summary: 'Get price history, high/low stats, and seller offers' },
    },
    '/products/{id}/reviews': { post: { tags: ['Products'], summary: 'Submit a product review (Auth)' } },
    '/products/amazon/status': { get: { tags: ['Products'], summary: 'Get Amazon India Creators API status' } },
    '/products/amazon/search': { get: { tags: ['Products'], summary: 'Search live Amazon.in products (Auth)' } },
    '/products/amazon/items/{asin}': { get: { tags: ['Products'], summary: 'Get live Amazon.in item by ASIN (Auth)' } },
    '/products/amazon/items/{asin}/import': { post: { tags: ['Products'], summary: 'Import live Amazon.in ASIN into catalog (Admin)' } },
    '/ai/reviews/{productId}/analyze': {
      post: { tags: ['AI'], summary: 'Run or retrieve cached AI review analysis' },
    },
    '/ai/reviews/{productId}/history': {
      get: { tags: ['AI'], summary: 'Get saved review analysis history for a product' },
    },
    '/ai/compare': {
      post: { tags: ['AI'], summary: 'Compare 2-4 products with AI report & personalized winner' },
    },
    '/ai/assistant/chat': {
      post: { tags: ['AI'], summary: 'Chat with AI shopping assistant (budget & catalog grounded)' },
    },
    '/wishlist': {
      get: { tags: ['Wishlist'], summary: 'Get user wishlist items' },
      post: { tags: ['Wishlist'], summary: 'Add or update wishlist item with target price' },
    },
    '/wishlist/check-alerts': {
      post: { tags: ['Wishlist'], summary: 'Evaluate target price alerts across wishlist' },
    },
    '/notifications': { get: { tags: ['Notifications'], summary: 'List user notifications' } },
    '/dashboard': { get: { tags: ['Dashboard'], summary: 'Get user dashboard stats & activity' } },
    '/admin/analytics': { get: { tags: ['Admin'], summary: 'Get platform analytics & AI usage stats' } },
    '/admin/users': { get: { tags: ['Admin'], summary: 'List platform users' } },
    '/admin/reviews': { get: { tags: ['Admin'], summary: 'List reviews for moderation' } },
    '/super-admin/overview': { get: { tags: ['Super Admin'], summary: 'Super Admin platform & security overview' } },
    '/super-admin/users': { get: { tags: ['Super Admin'], summary: 'Paginated & filterable platform users' } },
    '/super-admin/users/{id}': { patch: { tags: ['Super Admin'], summary: 'Update user role, status, tier, or AI quota' } },
    '/super-admin/users/{id}/revoke-sessions': { post: { tags: ['Super Admin'], summary: 'Invalidate all active JWT sessions for a user' } },
    '/super-admin/subscriptions': { get: { tags: ['Super Admin'], summary: 'List entitlement/subscription records and tier counts' } },
    '/super-admin/subscriptions/{userId}': { patch: { tags: ['Super Admin'], summary: 'Grant or update complimentary/manual entitlements' } },
    '/super-admin/ai-usage': { get: { tags: ['Super Admin'], summary: 'Filterable AIUsageLog analytics & logs' } },
    '/super-admin/audit-logs': { get: { tags: ['Super Admin'], summary: 'Searchable append-only audit logs' } },
    '/super-admin/audit-logs/export': { get: { tags: ['Super Admin'], summary: 'Sanitized CSV export of filtered audit logs' } },
    '/super-admin/security-summary': { get: { tags: ['Super Admin'], summary: 'Real DB-backed security & failed-login telemetry' } },
    '/super-admin/products': { get: { tags: ['Super Admin'], summary: 'Paginated catalog management listing for Super Admin' } },
    '/super-admin/products/import': { post: { tags: ['Super Admin'], summary: 'Validated bulk product import with deduplication & audit log' } },
    '/super-admin/products/export': { get: { tags: ['Super Admin'], summary: 'Sanitized CSV/JSON product catalog export' } },
  },
};

router.get('/', (_req, res) => {
  res.json({
    success: true,
    data: openApiSpec,
  });
});

export default router;
