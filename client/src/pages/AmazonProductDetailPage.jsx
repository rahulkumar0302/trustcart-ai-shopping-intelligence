import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  ShoppingBag,
  Star,
  Store,
} from 'lucide-react';
import { api } from '../services/api';
import { addToast } from '../store/slices/uiSlice';
import { PanelSkeleton } from '../components/common/Skeletons';
import { DataSourceBadge, EmptyState, ErrorState } from '../components/common/StateBlocks';
import { Card, CardBody, CardHeader } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { formatPrice } from '../utils/formatPrice';

export default function AmazonProductDetailPage() {
  const { asin } = useParams();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const user = useSelector((state) => state.auth.user);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [data, setData] = useState(null);
  const [selectedImage, setSelectedImage] = useState(0);
  const [importing, setImporting] = useState(false);

  const loadItem = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get(`/products/amazon/items/${asin}`);
      setData(res.data.data);
      setSelectedImage(0);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [asin]);

  useEffect(() => {
    loadItem();
  }, [loadItem]);

  const handleAdminImport = async () => {
    setImporting(true);
    try {
      const res = await api.post(`/products/amazon/items/${asin}/import`, {});
      const imported = res.data.data.product;
      dispatch(
        addToast({
          type: 'success',
          title: res.data.data.updated ? 'Amazon product synced' : 'Imported to TrustCart catalog',
        })
      );
      navigate(`/products/${imported._id}`);
    } catch (err) {
      dispatch(addToast({ type: 'error', title: 'Import failed', message: err.message }));
    } finally {
      setImporting(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        <PanelSkeleton rows={6} />
      </div>
    );
  }

  if (error || !data?.item) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
        <Link
          to="/products"
          className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-ink-secondary transition hover:text-brand"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Catalog
        </Link>
        <ErrorState
          title="Unable to load Amazon.in product"
          message={error || 'Item details are currently unavailable.'}
          onRetry={loadItem}
        />
      </div>
    );
  }

  const { item, syncedAt, dataDisclaimer, fromCache } = data;
  const activeImg = item.images?.[selectedImage] || item.images?.[0];

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/products"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-secondary transition hover:text-brand"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Catalog
        </Link>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-1 text-xs text-ink-secondary">
          <Clock className="h-3.5 w-3.5 text-brand" />
          Updated: {new Date(syncedAt || item.syncedAt).toLocaleString()}
          {fromCache ? ' (cached)' : ' (live)'}
        </span>
      </div>

      <Card>
        <CardBody className="grid gap-8 p-6 lg:grid-cols-12">
          {/* Images */}
          <div className="space-y-3 lg:col-span-5">
            <div className="overflow-hidden rounded-2xl border border-line bg-white p-5">
              {activeImg ? (
                <img
                  src={activeImg}
                  alt={item.name}
                  className="mx-auto h-80 w-full object-contain"
                />
              ) : (
                <div className="flex h-80 items-center justify-center rounded-xl bg-canvas text-sm font-semibold text-ink-muted">
                  <ShoppingBag className="mr-2 h-5 w-5" />
                  No image provided
                </div>
              )}
            </div>
            {item.images?.length > 1 && (
              <div className="flex gap-2 overflow-x-auto pb-1">
                {item.images.map((imgUrl, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setSelectedImage(idx)}
                    className={`h-16 w-16 shrink-0 overflow-hidden rounded-xl border bg-white p-1 transition ${
                      idx === selectedImage
                        ? 'border-brand ring-2 ring-brand/20'
                        : 'border-line hover:border-brand-border'
                    }`}
                  >
                    <img src={imgUrl} alt="" className="h-full w-full object-contain" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Details */}
          <div className="flex flex-col lg:col-span-7">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="brand" className="uppercase tracking-wide">
                {item.brand}
              </Badge>
              <Badge variant="neutral" className="font-mono">
                ASIN: {item.asin}
              </Badge>
              <DataSourceBadge source="live" />
              <Badge variant={item.inStock ? 'success' : 'warning'}>
                {item.availabilityStatus}
              </Badge>
            </div>

            <h1 className="mt-3 text-2xl font-bold tracking-tight text-ink sm:text-3xl">
              {item.name}
            </h1>

            {item.averageRating !== null && (
              <div className="mt-3 flex items-center gap-2.5 text-sm">
                <span className="inline-flex items-center gap-1 rounded-lg bg-warning-soft px-2.5 py-1 font-bold text-amber-800">
                  <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                  {item.averageRating.toFixed(1)}
                </span>
                {item.reviewCount !== null && (
                  <span className="text-ink-secondary">
                    {item.reviewCount.toLocaleString('en-IN')} Amazon ratings
                  </span>
                )}
              </div>
            )}

            <div className="mt-5 flex flex-wrap items-baseline gap-3">
              <span className="text-3xl font-bold tracking-tight text-ink">
                {item.displayPrice ||
                  formatPrice(item.currentPrice, item.currency, 'Check price on Amazon.in')}
              </span>
              {item.originalPrice && item.currentPrice && item.originalPrice > item.currentPrice && (
                <span className="text-base text-ink-muted line-through">
                  {formatPrice(item.originalPrice, item.currency)}
                </span>
              )}
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-line pt-5">
              {item.affiliateUrl && (
                <a
                  href={item.affiliateUrl}
                  target="_blank"
                  rel="noopener noreferrer sponsored"
                  className="inline-flex items-center gap-2 rounded-xl bg-amber-400 px-5 py-2.5 text-sm font-bold text-ink shadow-sm transition hover:bg-amber-300"
                >
                  View on Amazon.in
                  <ExternalLink className="h-4 w-4" />
                </a>
              )}

              {['admin', 'super_admin'].includes(user?.role) && typeof item.currentPrice === 'number' && (
                <Button
                  type="button"
                  variant="primary"
                  onClick={handleAdminImport}
                  disabled={importing}
                >
                  <Download className="h-4 w-4" />
                  {importing ? 'Importing...' : 'Import to TrustCart Catalog'}
                </Button>
              )}
            </div>

            {item.features?.length > 0 && (
              <div className="mt-6">
                <h2 className="mb-2.5 text-xs font-bold uppercase tracking-wider text-ink-secondary">
                  Key Highlights from Amazon.in
                </h2>
                <ul className="space-y-2 text-sm text-ink-secondary">
                  {item.features.map((feat, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {dataDisclaimer && (
              <p className="mt-5 rounded-xl border border-line bg-canvas p-3 text-xs text-ink-secondary">
                {dataDisclaimer}
              </p>
            )}
          </div>
        </CardBody>
      </Card>

      {/* Live Sellers */}
      <Card>
        <CardHeader
          icon={Store}
          title="Live Amazon.in Offers"
          subtitle="Real-time marketplace seller pricing and availability"
        />
        <CardBody>
          {item.sellers?.length > 0 ? (
            <div className="overflow-x-auto rounded-xl border border-line">
              <table className="w-full text-left text-xs">
                <thead className="bg-canvas text-ink-secondary">
                  <tr>
                    <th className="px-4 py-2.5 font-semibold">Seller</th>
                    <th className="px-4 py-2.5 font-semibold">Price</th>
                    <th className="px-4 py-2.5 font-semibold">Availability</th>
                    <th className="px-4 py-2.5 font-semibold">Source</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {item.sellers.map((s, idx) => (
                    <tr key={idx} className="hover:bg-canvas/50">
                      <td className="px-4 py-2.5 font-medium text-ink">
                        {s.url ? (
                          <a
                            href={s.url}
                            target="_blank"
                            rel="noopener noreferrer sponsored"
                            className="inline-flex items-center gap-1 text-brand hover:underline"
                          >
                            {s.sellerName}
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        ) : (
                          s.sellerName
                        )}
                      </td>
                      <td className="px-4 py-2.5 font-bold text-ink">
                        {formatPrice(s.price, item.currency)}
                      </td>
                      <td className="px-4 py-2.5 text-ink-secondary">{s.shipping}</td>
                      <td className="px-4 py-2.5">
                        <DataSourceBadge source={s.dataSource} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyState
              title="No active seller offers returned"
              description="Check the Amazon.in product page directly for current marketplace offers."
            />
          )}
        </CardBody>
      </Card>
    </div>
  );
}
