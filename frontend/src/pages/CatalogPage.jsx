import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import api, { extractApiError } from '../api/axios';
import PerfumeImage from '../components/PerfumeImage';
import { useCart } from '../context/CartContext';
import { formatGender, formatPrice } from '../utils/formatters';

export default function CatalogPage() {
  const { addItem } = useCart();
  const location = useLocation();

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

  return (
    <div className="storefront">
      <section className="hero-banner">
        <div className="hero-inner">
          <div className="hero-copy">
            <p className="eyebrow">Maison de Haute Parfumerie — Maroc</p>
            <h1 className="hero-title">L&apos;art du sillage, composé avec des matières rares.</h1>
            <p className="hero-lead">
              Extraits de parfum, eaux florales de l&apos;Atlas et bois précieux. Commandez en ligne
              et réglez en toute sérénité à la livraison.
            </p>
            <div className="hero-perks">
              <span>Paiement à la livraison</span>
              <span>Livraison offerte dès 500 MAD</span>
              <span>Flacons authentiques 50–100 ml</span>
            </div>
          </div>
          <div className="hero-card">
            <img src="/assets/oud-imperial.jpg" alt="Oud Impérial Signature" className="hero-bottle" />
          </div>
        </div>
      </section>

      <div className="page-wrap wide">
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
      </div>
    </div>
  );
}
