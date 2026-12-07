import { useEffect, useRef, useState } from 'react';
import './LazyImage.css';

export interface LazyImageProps {
  src: string;
  alt: string;
  /** Shown when `src` fails to load. */
  fallbackSrc?: string;
  /** CSS aspect-ratio of the frame, e.g. "4 / 3". Reserves space so nothing jumps. */
  aspectRatio?: string;
  /** Start loading this far before the image reaches the viewport. */
  rootMargin?: string;
  className?: string;
}

/**
 * Requests the image only once its frame is near the viewport
 * (IntersectionObserver, with native `loading="lazy"` as a second layer),
 * shows a skeleton until it loads, then fades it in.
 */
export function LazyImage({
  src,
  alt,
  fallbackSrc = '/products/placeholder.svg',
  aspectRatio = '4 / 3',
  rootMargin = '200px',
  className,
}: LazyImageProps) {
  const frame = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(() => typeof IntersectionObserver === 'undefined');
  const [status, setStatus] = useState<'loading' | 'loaded' | 'error'>('loading');

  useEffect(() => {
    const element = frame.current;
    if (inView || !element) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setInView(true);
          observer.disconnect();
        }
      },
      { rootMargin },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [inView, rootMargin]);

  return (
    <div
      ref={frame}
      className={['lazy-image', status !== 'loaded' && 'lazy-image--pending', className].filter(Boolean).join(' ')}
      style={{ aspectRatio }}
      data-state={inView ? status : 'idle'}
    >
      {inView && (
        <img
          src={status === 'error' ? fallbackSrc : src}
          alt={alt}
          loading="lazy"
          decoding="async"
          onLoad={() => setStatus((s) => (s === 'error' ? s : 'loaded'))}
          onError={() => setStatus('error')}
        />
      )}
    </div>
  );
}
