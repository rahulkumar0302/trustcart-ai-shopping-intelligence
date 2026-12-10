import { useEffect, useMemo, useState } from 'react';
import { Package } from 'lucide-react';

/**
 * Reusable responsive product image component with multi-URL fallback retry,
 * async decoding, lazy loading defaults, and graceful branded fallback UI.
 */
export default function ProductImage({
  src,
  images,
  alt = 'Product image',
  brand = '',
  fit = 'cover',
  loading = 'lazy',
  decoding = 'async',
  className = '',
  containerClassName = '',
  fallbackClassName = '',
  compact = false,
}) {
  const sources = useMemo(() => {
    const rawList = Array.isArray(images) ? [...images, src] : [src];
    return [...new Set(rawList.filter((item) => typeof item === 'string' && item.trim().length > 0))];
  }, [images, src]);

  const sourcesKey = sources.join('|');
  const [candidateIdx, setCandidateIdx] = useState(0);
  const [exhausted, setExhausted] = useState(sources.length === 0);

  useEffect(() => {
    setCandidateIdx(0);
    setExhausted(sources.length === 0);
  }, [sourcesKey, sources.length]);

  const handleError = () => {
    if (candidateIdx + 1 < sources.length) {
      setCandidateIdx((prev) => prev + 1);
      return;
    }
    setExhausted(true);
  };

  const fitClass = fit === 'contain' ? 'object-contain' : 'object-cover';
  const currentUrl = !exhausted ? sources[candidateIdx] : null;

  if (!currentUrl) {
    return (
      <div
        className={`flex h-full w-full flex-col items-center justify-center gap-1.5 bg-brand-soft/70 px-3 text-center text-brand ${containerClassName} ${fallbackClassName}`}
        role="img"
        aria-label={alt || brand || 'Product placeholder'}
      >
        <Package className={compact ? 'h-4 w-4 opacity-80' : 'h-6 w-6 opacity-80'} />
        {!compact && (
          <span className="line-clamp-1 text-xs font-semibold tracking-tight">
            {brand || 'TrustCart'}
          </span>
        )}
      </div>
    );
  }

  return (
    <img
      src={currentUrl}
      alt={alt}
      loading={loading}
      decoding={decoding}
      draggable={false}
      onError={handleError}
      className={`h-full w-full ${fitClass} ${className}`}
    />
  );
}
