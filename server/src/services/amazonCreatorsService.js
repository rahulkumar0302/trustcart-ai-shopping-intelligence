import { createRequire } from 'node:module';
import { env } from '../config/env.js';
import { logger } from '../config/logger.js';
import { AppError } from '../utils/errors.js';

const require = createRequire(import.meta.url);

let cachedSdkModule = null;
function loadOfficialSdk() {
  if (!cachedSdkModule) {
    cachedSdkModule = require('../../vendor/creatorsapi-nodejs-sdk/dist/index.js');
  }
  return cachedSdkModule;
}

const SEARCH_RESOURCES = [
  'images.primary.large',
  'images.primary.medium',
  'images.variants.medium',
  'itemInfo.title',
  'itemInfo.byLineInfo',
  'itemInfo.features',
  'itemInfo.classifications',
  'offersV2.listings.availability',
  'offersV2.listings.condition',
  'offersV2.listings.isBuyBoxWinner',
  'offersV2.listings.merchantInfo',
  'offersV2.listings.price',
  'customerReviews.count',
  'customerReviews.starRating',
];

const ITEM_RESOURCES = [
  ...SEARCH_RESOURCES,
  'itemInfo.productInfo',
  'itemInfo.technicalInfo',
  'browseNodeInfo.browseNodes',
];

/**
 * Class managing official Amazon Creators API SDK interactions, OAuth2 token reuse,
 * response TTL caching, and outbound 1-req/sec throttling for www.amazon.in.
 */
class AmazonCreatorsService {
  constructor() {
    this.sdkInstance = null;
    this.sdkConfigSignature = '';
    this.responseCache = new Map();
    this.throttleQueue = Promise.resolve();
    this.lastOutboundCallAt = 0;
    this.minIntervalMs = 1050;
    this.testApiOverride = null;
    this.configOverride = null;
  }

  getConfig() {
    return this.configOverride ? { ...env.amazon, ...this.configOverride } : env.amazon;
  }

  setTestOverrides({ apiOverride = null, configOverride = null, minIntervalMs } = {}) {
    this.testApiOverride = apiOverride;
    this.configOverride = configOverride;
    if (typeof minIntervalMs === 'number') {
      this.minIntervalMs = minIntervalMs;
    }
    this.sdkInstance = null;
    this.sdkConfigSignature = '';
    this.responseCache.clear();
  }

  resetForTest() {
    this.testApiOverride = null;
    this.configOverride = null;
    this.minIntervalMs = 1050;
    this.sdkInstance = null;
    this.sdkConfigSignature = '';
    this.responseCache.clear();
    this.lastOutboundCallAt = 0;
    this.throttleQueue = Promise.resolve();
  }

  isConfigured() {
    const cfg = this.getConfig();
    return Boolean(
      cfg.credentialId?.trim() && cfg.credentialSecret?.trim() && cfg.partnerTag?.trim()
    );
  }

  getStatus() {
    const cfg = this.getConfig();
    return {
      enabled: this.isConfigured(),
      marketplace: cfg.marketplace,
      version: cfg.version,
      cacheTtlSeconds: cfg.cacheTtlSeconds,
    };
  }

  getSdkClient() {
    if (this.testApiOverride) {
      return { api: this.testApiOverride, sdk: loadOfficialSdk(), cfg: this.getConfig() };
    }

    const cfg = this.getConfig();
    if (!this.isConfigured()) {
      throw new AppError(
        'Amazon Creators API credentials and Partner Tag are not configured on this server',
        503,
        'AMAZON_NOT_CONFIGURED'
      );
    }

    const sig = `${cfg.credentialId.length}:${cfg.version}:${cfg.marketplace}:${cfg.partnerTag}`;
    if (!this.sdkInstance || this.sdkConfigSignature !== sig) {
      const sdk = loadOfficialSdk();
      const apiClient = new sdk.ApiClient();
      apiClient.credentialId = cfg.credentialId;
      apiClient.credentialSecret = cfg.credentialSecret;
      apiClient.version = cfg.version;
      apiClient.timeout = 15000;

      // ApiClient holds OAuth2TokenManager internally and caches Bearer tokens until expiry
      this.sdkInstance = {
        api: new sdk.DefaultApi(apiClient),
        apiClient,
        sdk,
      };
      this.sdkConfigSignature = sig;
    }

    return { ...this.sdkInstance, cfg };
  }

  getFromCache(key) {
    const entry = this.responseCache.get(key);
    if (!entry) return null;
    if (Date.now() > entry.expiresAt) {
      this.responseCache.delete(key);
      return null;
    }
    return entry.value;
  }

  setInCache(key, value, ttlSeconds) {
    const ttlMs = Math.max(60, Math.min(86400, Number(ttlSeconds) || 3600)) * 1000;
    this.responseCache.set(key, {
      value,
      expiresAt: Date.now() + ttlMs,
    });
    if (this.responseCache.size > 200) {
      const oldestKey = this.responseCache.keys().next().value;
      if (oldestKey) this.responseCache.delete(oldestKey);
    }
  }

  /**
   * Serializes outbound Amazon Creators API requests to respect the 1 req/sec baseline limit.
   */
  enqueueThrottledCall(fn) {
    const run = async () => {
      const elapsed = Date.now() - this.lastOutboundCallAt;
      if (elapsed < this.minIntervalMs) {
        await new Promise((resolve) => setTimeout(resolve, this.minIntervalMs - elapsed));
      }
      this.lastOutboundCallAt = Date.now();
      return fn();
    };
    const next = this.throttleQueue.then(run, run);
    this.throttleQueue = next.catch(() => {});
    return next;
  }

  mapSdkError(err, operation) {
    const status = err?.status || err?.statusCode || err?.response?.status;
    const rawMsg =
      err?.response?.body?.message ||
      err?.response?.body?.errors?.[0]?.message ||
      err?.body?.message ||
      err?.message ||
      'Amazon Creators API request failed';

    const sanitizedMsg = String(rawMsg).replace(/Bearer\s+[A-Za-z0-9._-]+/gi, 'Bearer [REDACTED]');

    logger.warn('Amazon Creators API error', {
      operation,
      status: status || 'unknown',
      message: sanitizedMsg.slice(0, 220),
    });

    if (
      status === 429 ||
      /throttle|too many requests|rate limit/i.test(sanitizedMsg) ||
      err?.name === 'ThrottleException'
    ) {
      return new AppError(
        'Amazon Creators API rate limit reached. Please retry shortly.',
        429,
        'AMAZON_THROTTLED'
      );
    }

    if (
      status === 401 ||
      status === 403 ||
      /unauthorized|access\s*denied|invalid_client|oauth|token/i.test(sanitizedMsg)
    ) {
      return new AppError(
        'Amazon Creators API authentication or authorization failed. Verify server credentials and partner eligibility.',
        502,
        'AMAZON_AUTH_FAILED'
      );
    }

    if (status === 400 || /validation|invalid parameter/i.test(sanitizedMsg)) {
      return new AppError(
        `Invalid Amazon catalog query: ${sanitizedMsg}`,
        400,
        'AMAZON_VALIDATION_ERROR'
      );
    }

    if (status === 404) {
      return new AppError('Amazon item was not found', 404, 'AMAZON_ITEM_NOT_FOUND');
    }

    return new AppError(
      'Unable to fetch live product data from Amazon Creators API right now',
      502,
      'AMAZON_UPSTREAM_ERROR'
    );
  }

  normalizeItem(item, marketplace) {
    if (!item) return null;

    const listings = item.offersV2?.listings || [];
    const primaryListing = listings.find((l) => l.isBuyBoxWinner) || listings[0] || null;
    const money = primaryListing?.price?.money || null;
    const savingBasisMoney = primaryListing?.price?.savingBasis?.money || null;

    const primaryImage =
      item.images?.primary?.large?.url ||
      item.images?.primary?.medium?.url ||
      item.images?.primary?.small?.url ||
      '';
    const variantImages = (item.images?.variants || [])
      .map((v) => v?.large?.url || v?.medium?.url || v?.small?.url)
      .filter(Boolean);
    const images = [...new Set([primaryImage, ...variantImages].filter(Boolean))];

    const features = item.itemInfo?.features?.displayValues || [];
    const title = item.itemInfo?.title?.displayValue || '';
    const brand =
      item.itemInfo?.byLineInfo?.brand?.displayValue ||
      item.itemInfo?.byLineInfo?.manufacturer?.displayValue ||
      'Amazon';
    const categoryName =
      item.browseNodeInfo?.browseNodes?.[0]?.displayName ||
      item.itemInfo?.classifications?.productGroup?.displayValue ||
      'General';

    const availabilityMessage = primaryListing?.availability?.message || '';
    const availabilityType = primaryListing?.availability?.type || '';
    const inStock =
      availabilityType === 'Now' ||
      /in stock/i.test(availabilityMessage) ||
      Boolean(money?.amount);

    const sellerOffers = listings
      .filter((l) => typeof l?.price?.money?.amount === 'number')
      .map((l) => ({
        sellerName: l.merchantInfo?.name || 'Amazon.in Seller',
        price: l.price.money.amount,
        shipping: l.availability?.message || 'Check Amazon.in for delivery',
        inStock: l.availability?.type === 'Now' || /in stock/i.test(l.availability?.message || ''),
        url: item.detailPageURL || '',
        dataSource: 'live',
      }));

    return {
      asin: item.asin,
      name: title,
      brand,
      categoryName,
      description: features.join(' • ') || title,
      features,
      currentPrice: typeof money?.amount === 'number' ? money.amount : null,
      displayPrice: money?.displayAmount || null,
      originalPrice: typeof savingBasisMoney?.amount === 'number' ? savingBasisMoney.amount : null,
      currency: money?.currency || 'INR',
      images,
      affiliateUrl: item.detailPageURL || '',
      availabilityStatus: availabilityMessage || availabilityType || 'Check Amazon.in',
      inStock,
      averageRating:
        typeof item.customerReviews?.starRating?.value === 'number'
          ? item.customerReviews.starRating.value
          : null,
      reviewCount:
        typeof item.customerReviews?.count === 'number' ? item.customerReviews.count : null,
      sellers: sellerOffers,
      marketplace,
      externalProvider: 'amazon_in',
      dataSource: 'live',
      syncedAt: new Date().toISOString(),
    };
  }

  async searchItems({
    keywords,
    searchIndex,
    minPrice,
    maxPrice,
    page = 1,
    limit = 10,
    sortBy,
  }) {
    if (!this.isConfigured() && !this.testApiOverride) {
      throw new AppError(
        'Amazon Creators API credentials and Partner Tag are not configured on this server',
        503,
        'AMAZON_NOT_CONFIGURED'
      );
    }

    const cfg = this.getConfig();
    const cacheKey = JSON.stringify({
      op: 'search',
      m: cfg.marketplace,
      keywords,
      searchIndex: searchIndex || '',
      minPrice: minPrice ?? '',
      maxPrice: maxPrice ?? '',
      page,
      limit,
      sortBy: sortBy || '',
    });

    const cached = this.getFromCache(cacheKey);
    if (cached) {
      return { ...cached, fromCache: true };
    }

    const { api, sdk } = this.getSdkClient();
    const request = new sdk.SearchItemsRequestContent(cfg.partnerTag);
    request.keywords = keywords;
    request.itemCount = Math.min(10, Math.max(1, Number(limit) || 10));
    request.itemPage = Math.min(10, Math.max(1, Number(page) || 1));
    request.resources = SEARCH_RESOURCES;
    if (searchIndex) request.searchIndex = searchIndex;
    if (minPrice !== undefined) request.minPrice = Math.round(Number(minPrice) * 100);
    if (maxPrice !== undefined) request.maxPrice = Math.round(Number(maxPrice) * 100);
    if (sortBy) request.sortBy = sortBy;

    try {
      const response = await this.enqueueThrottledCall(() =>
        api.searchItems(cfg.marketplace, request)
      );

      const rawItems = response?.searchResult?.items || [];
      const items = rawItems
        .map((it) => this.normalizeItem(it, cfg.marketplace))
        .filter(Boolean);

      const result = {
        marketplace: cfg.marketplace,
        totalResultCount: response?.searchResult?.totalResultCount ?? items.length,
        searchURL: response?.searchResult?.searchURL || '',
        page: request.itemPage,
        limit: request.itemCount,
        items,
        syncedAt: new Date().toISOString(),
        dataDisclaimer:
          'Product prices and availability are accurate as of the indicated timestamp from Amazon Creators API and are subject to change on Amazon.in.',
      };

      this.setInCache(cacheKey, result, cfg.cacheTtlSeconds);
      return { ...result, fromCache: false };
    } catch (err) {
      if (err instanceof AppError) throw err;
      throw this.mapSdkError(err, 'SearchItems');
    }
  }

  async getItemByAsin(asin) {
    if (!this.isConfigured() && !this.testApiOverride) {
      throw new AppError(
        'Amazon Creators API credentials and Partner Tag are not configured on this server',
        503,
        'AMAZON_NOT_CONFIGURED'
      );
    }

    const normalizedAsin = String(asin).trim().toUpperCase();
    const cfg = this.getConfig();
    const cacheKey = `item:${cfg.marketplace}:${normalizedAsin}`;

    const cached = this.getFromCache(cacheKey);
    if (cached) {
      return { ...cached, fromCache: true };
    }

    const { api, sdk } = this.getSdkClient();
    const request = new sdk.GetItemsRequestContent(cfg.partnerTag, [normalizedAsin]);
    request.resources = ITEM_RESOURCES;

    try {
      const response = await this.enqueueThrottledCall(() =>
        api.getItems(cfg.marketplace, request)
      );

      const rawItem = response?.itemsResult?.items?.[0];
      if (!rawItem) {
        throw new AppError(
          `No Amazon.in item returned for ASIN ${normalizedAsin}`,
          404,
          'AMAZON_ITEM_NOT_FOUND'
        );
      }

      const item = this.normalizeItem(rawItem, cfg.marketplace);
      const result = {
        marketplace: cfg.marketplace,
        item,
        syncedAt: item.syncedAt,
        dataDisclaimer:
          'Product prices and availability are accurate as of the indicated timestamp from Amazon Creators API and are subject to change on Amazon.in.',
      };

      this.setInCache(cacheKey, result, cfg.cacheTtlSeconds);
      return { ...result, fromCache: false };
    } catch (err) {
      if (err instanceof AppError) throw err;
      throw this.mapSdkError(err, 'GetItems');
    }
  }
}

export const amazonCreatorsService = new AmazonCreatorsService();
