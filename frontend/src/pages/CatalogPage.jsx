import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import api, { extractApiError } from '../api/axios';
import PerfumeImage from '../components/PerfumeImage';
import { useCart } from '../context/CartContext';
import { formatGender, formatPrice } from '../utils/formatters';

const DEFAULT_HERO_SETTINGS = {
  heroImageUrl: '/assets/cuir-sahara.jpg',
  heroEyebrow: 'Nouvelle Collection',
  heroTitle: "Sillage d'Orient",
  heroSubtitle:
    'Extraits de parfum rares, bois précieux & décants sur mesure.\nPaiement à la livraison au Maroc · Offerte dès 500 MAD.',
  heroCtaLabel: 'DÉCOUVRIR',
};

export default function CatalogPage() {
  const { addItem } = useCart();
  const location = useLocation();

  const [heroSettings, setHeroSettings] = useState(DEFAULT_HERO_SETTINGS);
  const [products, setProducts] = useState([]);
  const [families, setFamilies] = useState([]);
  const [pageInfo, setPageInfo] = useState({ page: 0, totalPages: 1, totalElements: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [addedId, setAddedId] = useState(null);

  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [gender, setGender] = useState('');
  const [family, setFamily] = useState('');
  const [sort, setSort] = useState('');
  const [page, setPage] = useState(0);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(0);
    }, 260);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    let active = true;
    api
      .get('/products/families')
      .then((res) => {
        if (active) setFamilies(res.data || []);
      })
      .catch(() => {});
    api
      .get('/site/settings')
      .then((res) => {
        if (active && res.data) {
          setHeroSettings({
            heroImageUrl: res.data.heroImageUrl || DEFAULT_HERO_SETTINGS.heroImageUrl,
            heroEyebrow: res.data.heroEyebrow || DEFAULT_HERO_SETTINGS.heroEyebrow,
            heroTitle: res.data.heroTitle || DEFAULT_HERO_SETTINGS.heroTitle,
            heroSubtitle: res.data.heroSubtitle || DEFAULT_HERO_SETTINGS.heroSubtitle,
            heroCtaLabel: res.data.heroCtaLabel || DEFAULT_HERO_SETTINGS.heroCtaLabel,
          });
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');

    const params = { page, size: 9 };
    if (debouncedSearch.trim()) params.search = debouncedSearch.trim();
    if (gender) params.gender = gender;
    if (family) params.family = family;
    if (sort) params.sort = sort;

    api
      .get('/products', { params })
      .then((res) => {
        if (!active) return;
        setProducts(res.data.content || []);
        setPageInfo({
          page: res.data.page ?? 0,
          totalPages: Math.max(1, res.data.totalPages ?? 1),
          totalElements: res.data.totalElements ?? 0,
        });
      })
      .catch((err) => {
        if (active) {
          setError(extractApiError(err, 'Impossible de charger le catalogue des parfums.'));
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [debouncedSearch, gender, family, sort, page]);

  const handleAddToCart = (product) => {
    addItem(product, 1);
    setAddedId(product.id);
    setTimeout(() => {
      setAddedId((prev) => (prev === product.id ? null : prev));
    }, 1500);
  };

  const resetFilters = () => {
    setSearch('');
    setDebouncedSearch('');
    setGender('');
    setFamily('');
    setSort('');
    setPage(0);
  };

  const scrollToCatalog = () => {
    document.getElementById('catalog')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="storefront">
      <div className="hero-editorial-frame">
        <section className="hero-editorial" aria-label="Collection mise en avant">
          <img
            src={heroSettings.heroImageUrl || DEFAULT_HERO_SETTINGS.heroImageUrl}
            alt={heroSettings.heroTitle || "Sillage d'Orient"}
            className="hero-editorial-bg"
          />
          <div className="hero-editorial-scrim" aria-hidden="true" />
          <div className="hero-editorial-content">
            <p className="hero-editorial-eyebrow">{heroSettings.heroEyebrow}</p>
            <h1 className="hero-editorial-title">{heroSettings.heroTitle}</h1>
            <p className="hero-editorial-lead" style={{ whiteSpace: 'pre-line' }}>
              {heroSettings.heroSubtitle}
            </p>
            <div className="hero-editorial-actions">
              <button type="button" onClick={scrollToCatalog} className="hero-ghost-btn">
                {heroSettings.heroCtaLabel || 'DÉCOUVRIR'}
              </button>
            </div>
          </div>
          <a href="#catalog" className="hero-floating-pill">
            Paiement à la livraison · Maroc
          </a>
        </section>
      </div>

      <div id="catalog" className="page-wrap wide">
        {location.state?.success && (
          <div className="alert alert-success" role="status">
            {location.state.success}
          </div>
        )}

        <section className="catalog-toolbar" aria-label="Filtres du catalogue">
          <div className="toolbar-row">
            <div className="search-box">
              <label htmlFor="catalog-search" className="sr-only">
                Rechercher un parfum, une marque ou une note
              </label>
              <input
                id="catalog-search"
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Rechercher un parfum, une maison, une note (oud, rose, cèdre)..."
              />
            </div>

            <div className="filter-group">
              <select
                aria-label="Filtrer par famille olfactive"
                value={family}
                onChange={(e) => {
                  setFamily(e.target.value);
                  setPage(0);
                }}
              >
                <option value="">Toutes les familles</option>
                {families.map((fam) => (
                  <option key={fam} value={fam}>
                    {fam}
                  </option>
                ))}
              </select>

              <select
                aria-label="Trier les parfums"
                value={sort}
                onChange={(e) => {
                  setSort(e.target.value);
                  setPage(0);
                }}
              >
                <option value="">Sélection signature</option>
                <option value="newest">Nouveautés</option>
                <option value="price_asc">Prix croissant</option>
                <option value="price_desc">Prix décroissant</option>
                <option value="name_asc">Nom A–Z</option>
              </select>
            </div>
          </div>

          <div className="gender-pills" role="group" aria-label="Filtrer par genre">
            {[
              { value: '', label: 'Tous' },
              { value: 'FEMME', label: 'Femme' },
              { value: 'HOMME', label: 'Homme' },
              { value: 'MIXTE', label: 'Mixte' },
            ].map((option) => (
              <button
                key={option.label}
                type="button"
                className={`pill-btn ${gender === option.value ? 'is-active' : ''}`}
                onClick={() => {
                  setGender(option.value);
                  setPage(0);
                }}
              >
                {option.label}
              </button>
            ))}

            <span className="result-count">
              {pageInfo.totalElements} {pageInfo.totalElements > 1 ? 'fragrances' : 'fragrance'}
            </span>
          </div>
        </section>

        {error && (
          <div className="alert alert-error" role="alert">
            {error}
          </div>
        )}

        {loading ? (
          <div className="panel">
            <p className="muted-copy">Chargement de la collection...</p>
          </div>
        ) : products.length === 0 ? (
          <div className="panel empty-state">
            <h2>Aucun parfum ne correspond à votre recherche</h2>
            <p className="muted-copy">
              Essayez d&apos;élargir vos critères olfactifs ou réinitialisez les filtres.
            </p>
            <button type="button" onClick={resetFilters} className="btn btn-secondary">
              Réinitialiser les filtres
            </button>
          </div>
        ) : (
          <>
            <div className="product-grid">
              {products.map((product, index) => {
                const outOfStock = product.stock <= 0;
                const isAdded = addedId === product.id;

                return (
                  <article
                    key={product.id}
                    className="product-card"
                    style={{ '--stagger': Math.min(index, 11) }}
                  >
                    <Link to={`/parfums/${product.id}`} className="product-media">
                      <PerfumeImage
                        src={product.imageUrl}
                        images={product.imageUrls}
                        hoverCycle
                        showDots
                        alt={product.name}
                      />
                      <div className="product-badges">
                        <span className="badge-neutral">{formatGender(product.gender)}</span>
                        {product.featured && <span className="badge-gold">Signature</span>}
                        {outOfStock && <span className="badge-danger">Rupture</span>}
                      </div>
                    </Link>

                    <div className="product-body">
                      <div className="product-meta">
                        <span className="product-brand">{product.brand || 'Sillage'}</span>
                        <span className="mono-value">{product.volumeMl} ml</span>
                      </div>

                      <h2 className="product-name">
                        <Link to={`/parfums/${product.id}`}>{product.name}</Link>
                      </h2>

                      {product.family && <p className="product-family">{product.family}</p>}
                      {(product.topNotes || product.heartNotes) && (
                        <p className="product-notes">
                          <strong>Notes :</strong>{' '}
                          {[product.topNotes, product.heartNotes].filter(Boolean).join(' · ')}
                        </p>
                      )}

                      <div className="product-footer">
                        <span className="product-price">{formatPrice(product.price)}</span>
                        <button
                          type="button"
                          disabled={outOfStock}
                          onClick={() => handleAddToCart(product)}
                          className={`btn btn-sm ${isAdded ? 'btn-added' : 'btn-primary'}`}
                        >
                          {outOfStock ? 'Épuisé' : isAdded ? 'Ajouté ✓' : 'Ajouter'}
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>

            {pageInfo.totalPages > 1 && (
              <nav className="pagination" aria-label="Pagination du catalogue">
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={pageInfo.page === 0}
                  onClick={() => setPage((p) => Math.max(0, p - 1))}
                >
                  Précédent
                </button>
                <span className="mono-value">
                  Page {pageInfo.page + 1} / {pageInfo.totalPages}
                </span>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={pageInfo.page + 1 >= pageInfo.totalPages}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Suivant
                </button>
              </nav>
            )}
          </>
        )}

        <section id="maison-story" className="editorial-story-grid" aria-label="Notre histoire">
          <div className="editorial-story-card">
            <p className="eyebrow">Notre Histoire</p>
            <h2 className="panel-title">Une parfumerie d&apos;auteur, ancrée au Maroc.</h2>
            <p className="muted-copy" style={{ marginTop: 10 }}>
              SILLAGE compose et sélectionne des extraits à forte tenue à partir de matières
              nobles : oud résineux, rose centifolia de l&apos;Atlas, néroli d&apos;oranger et
              ambre chaud. Chaque flacon est préparé à la demande ou proposé en décant 3 à 15 ml.
            </p>
          </div>
          <div id="ingredients" className="editorial-materials-grid">
            <article className="material-card">
              <span className="tier-label">01 · Résines</span>
              <h3>Oud &amp; Ambre Gris</h3>
              <p className="muted-copy">
                Bois d&apos;agar fumé et ambre doré pour un sillage profond du matin jusqu&apos;au soir.
              </p>
            </article>
            <article className="material-card">
              <span className="tier-label">02 · Floraux</span>
              <h3>Rose de l&apos;Atlas &amp; Néroli</h3>
              <p className="muted-copy">
                Récoltes matinales distillées avec douceur pour préserver leur éclat lumineux.
              </p>
            </article>
            <article className="material-card">
              <span className="tier-label">03 · Service</span>
              <h3>Paiement à la livraison</h3>
              <p className="muted-copy">
                Expédition rapide partout au Maroc, règlement en espèces à la réception, offerte dès 500 MAD.
              </p>
            </article>
          </div>
        </section>
      </div>
    </div>
  );
}
