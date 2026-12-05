import { useEffect, useMemo, useState } from 'react';

const FALLBACK_IMAGE = '/assets/oud-imperial.jpg';

function normalizeImageUrl(url) {
  if (!url) return FALLBACK_IMAGE;
  if (url.startsWith('/perfumes/') && url.endsWith('.svg')) {
    return url.replace('/perfumes/', '/assets/').replace(/\.svg$/, '.jpg');
  }
  return url;
}

export default function PerfumeImage({
  src,
  images,
  hoverCycle = false,
  showDots = false,
  alt,
  className = '',
}) {
  const gallery = useMemo(() => {
    const rawList = Array.isArray(images) && images.length > 0 ? images : [src || FALLBACK_IMAGE];
    const normalized = rawList.map(normalizeImageUrl).filter(Boolean);
    return normalized.length > 0 ? normalized : [FALLBACK_IMAGE];
  }, [images, src]);

  const [activeIndex, setActiveIndex] = useState(0);
  const [hovered, setHovered] = useState(false);
  const [failedUrls, setFailedUrls] = useState({});

  useEffect(() => {
    setActiveIndex(0);
  }, [gallery]);

  useEffect(() => {
    if (!hoverCycle || !hovered || gallery.length <= 1) {
      return undefined;
    }
    setActiveIndex((prev) => (prev === 0 ? 1 : prev));
    if (gallery.length <= 2) {
      return undefined;
    }
    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % gallery.length);
    }, 1250);
    return () => clearInterval(timer);
  }, [hoverCycle, hovered, gallery.length]);

  const handleMouseEnter = () => {
    if (hoverCycle) {
      setHovered(true);
      if (gallery.length > 1) {
        setActiveIndex(1);
      }
    }
  };

  const handleMouseLeave = () => {
    if (hoverCycle) {
      setHovered(false);
      setActiveIndex(0);
    }
  };

  const resolveUrl = (url) => (failedUrls[url] ? FALLBACK_IMAGE : url);

  const handleImageError = (url) => {
    if (url !== FALLBACK_IMAGE && !failedUrls[url]) {
      setFailedUrls((prev) => ({ ...prev, [url]: true }));
    }
  };

  if (!hoverCycle && gallery.length <= 1) {
    const onlyUrl = gallery[0] || FALLBACK_IMAGE;
    return (
      <img
        src={resolveUrl(onlyUrl)}
        alt={alt}
        className={className}
        onError={() => handleImageError(onlyUrl)}
      />
    );
  }

  return (
    <div
      className={`perfume-image-wrap ${className} ${hovered ? 'is-hovered' : ''}`}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      {gallery.map((url, idx) => {
        const isBase = idx === 0;
        const isActive = idx === activeIndex;
        return (
          <img
            key={`${url}-${idx}`}
            src={resolveUrl(url)}
            alt={isBase ? alt : ''}
            aria-hidden={!isBase}
            className={`perfume-layer ${isBase ? 'is-base' : 'is-overlay'} ${
              isActive ? 'is-active' : ''
            }`}
            onError={() => handleImageError(url)}
          />
        );
      })}

      {showDots && gallery.length > 1 && (
        <div className="gallery-dots" aria-hidden="true">
          {gallery.map((url, idx) => (
            <span
              key={`dot-${url}-${idx}`}
              className={`gallery-dot ${idx === activeIndex ? 'is-active' : ''}`}
            />
          ))}
        </div>
      )}
    </div>
  );
}
