import { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import api from '../api/axios';
import PerfumeImage from './PerfumeImage';

const DISMISSED_ADS_KEY = 'sillage_dismissed_ads_v1';

function loadDismissedIds() {
  try {
    const raw = sessionStorage.getItem(DISMISSED_ADS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function AdsShowcase() {
  const location = useLocation();
  const navigate = useNavigate();

  const [ads, setAds] = useState([]);
  const [dismissedIds, setDismissedIds] = useState(loadDismissedIds);
  const [floatingIndex, setFloatingIndex] = useState(0);
  const [bannerIndex, setBannerIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  const isAdminRoute = location.pathname.startsWith('/admin');

  useEffect(() => {
    if (isAdminRoute) return undefined;
    let active = true;
    api
      .get('/site/ads')
      .then((res) => {
        if (active) setAds(Array.isArray(res.data) ? res.data : []);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [isAdminRoute, location.pathname]);

  const visibleAds = useMemo(
    () => ads.filter((ad) => !dismissedIds.includes(ad.id)),
    [ads, dismissedIds]
  );

  const bannerAds = useMemo(
    () => visibleAds.filter((ad) => ad.displayStyle === 'BANNER'),
    [visibleAds]
  );

  const floatingAds = useMemo(
    () => visibleAds.filter((ad) => ad.displayStyle !== 'BANNER'),
    [visibleAds]
  );

  useEffect(() => {
    if (paused || floatingAds.length <= 1) return undefined;
    const timer = setInterval(() => {
      setFloatingIndex((prev) => (prev + 1) % floatingAds.length);
    }, 5000);
    return () => clearInterval(timer);
  }, [paused, floatingAds.length]);

  useEffect(() => {
    if (paused || bannerAds.length <= 1) return undefined;
    const timer = setInterval(() => {
      setBannerIndex((prev) => (prev + 1) % bannerAds.length);
    }, 5000);
    return () => clearInterval(timer);
  }, [paused, bannerAds.length]);

  if (isAdminRoute || visibleAds.length === 0) {
    return null;
  }

  const dismissAd = (e, adId) => {
    e.stopPropagation();
    const next = [...new Set([...dismissedIds, adId])];
    setDismissedIds(next);
    try {
      sessionStorage.setItem(DISMISSED_ADS_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage errors
    }
  };

  const openAdTarget = (ad) => {
    const target = (ad?.targetUrl || '').trim();
    if (!target) {
      navigate('/');
      return;
    }
    if (target.startsWith('http://') || target.startsWith('https://')) {
      window.open(target, '_blank', 'noopener,noreferrer');
      return;
    }
    if (target.startsWith('/#') || target.startsWith('#')) {
      const anchor = target.replace(/^\/?#/, '');
      if (location.pathname !== '/') {
        navigate('/');
        setTimeout(() => {
          document.getElementById(anchor)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 140);
      } else {
        document.getElementById(anchor)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
      return;
    }
    navigate(target);
  };

  const activeBanner = bannerAds[bannerIndex % Math.max(1, bannerAds.length)];
  const activeFloating = floatingAds[floatingIndex % Math.max(1, floatingAds.length)];

  return (
    <>
      {activeBanner && (
        <div
          key={`banner-${activeBanner.id}`}
          className="ad-banner-strip"
          role="region"
          aria-label="Annonce promotionnelle"
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
          onClick={() => openAdTarget(activeBanner)}
        >
          <div className="ad-banner-inner">
            {activeBanner.badgeText && <span className="nav-new-pill">{activeBanner.badgeText}</span>}
            <strong className="ad-banner-title">{activeBanner.title}</strong>
            {activeBanner.subtitle && (
              <span className="ad-banner-sub">{activeBanner.subtitle}</span>
            )}
            {activeBanner.ctaLabel && (
              <span className="ad-banner-cta">{activeBanner.ctaLabel} →</span>
            )}
          </div>
          <button
            type="button"
            className="ad-close-btn"
            aria-label="Fermer l'annonce"
            title="Fermer"
            onClick={(e) => dismissAd(e, activeBanner.id)}
          >
            ×
          </button>
        </div>
      )}

      {activeFloating && (
        <aside
          key={`floating-${activeFloating.id}`}
          className="ad-floating-card"
          role="region"
          aria-label="Publicité"
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
          onClick={() => openAdTarget(activeFloating)}
        >
          <button
            type="button"
            className="ad-close-btn ad-floating-close"
            aria-label="Fermer la publicité"
            title="Fermer"
            onClick={(e) => dismissAd(e, activeFloating.id)}
          >
            ×
          </button>

          <div className="ad-floating-body">
            {activeFloating.imageUrl && (
              <PerfumeImage
                src={activeFloating.imageUrl}
                alt={activeFloating.title}
                className="ad-floating-thumb"
              />
            )}
            <div className="ad-floating-copy">
              {activeFloating.badgeText && (
                <span className="nav-new-pill">{activeFloating.badgeText}</span>
              )}
              <h4 className="ad-floating-title">{activeFloating.title}</h4>
              {activeFloating.subtitle && (
                <p className="ad-floating-sub">{activeFloating.subtitle}</p>
              )}
              <span className="ad-floating-cta">
                {activeFloating.ctaLabel || 'Voir l’offre'} →
              </span>
            </div>
          </div>

          {floatingAds.length > 1 && (
            <div className="ad-floating-dots" aria-hidden="true">
              {floatingAds.map((ad, idx) => (
                <span
                  key={ad.id}
                  className={`gallery-dot ${
                    idx === floatingIndex % floatingAds.length ? 'is-active' : ''
                  }`}
                />
              ))}
            </div>
          )}
        </aside>
      )}
    </>
  );
}
