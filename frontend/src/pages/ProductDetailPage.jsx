import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import api, { extractApiError } from '../api/axios';
import PerfumeImage from '../components/PerfumeImage';
import { useCart } from '../context/CartContext';
import { formatGender, formatPrice } from '../utils/formatters';

export default function ProductDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { addItem } = useCart();

  const [product, setProduct] = useState(null);
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [addedFeedback, setAddedFeedback] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');

    api
      .get(`/products/${id}`)
      .then((res) => {
        if (active) {
          setProduct(res.data);
          setSelectedImageIndex(0);
          setQuantity(1);
        }
      })
      .catch((err) => {
        if (active) {
          setError(extractApiError(err, 'Ce parfum est introuvable ou indisponible.'));
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id]);

  const handleAdd = () => {
    if (!product || product.stock <= 0) return;
    addItem(product, quantity);
    setAddedFeedback(true);
    setTimeout(() => setAddedFeedback(false), 2000);
  };

  const handleBuyNow = () => {
    if (!product || product.stock <= 0) return;
    addItem(product, quantity);
    navigate('/panier');
  };

  if (loading) {
    return (
      <div className="page-wrap wide">
        <div className="panel">
          <p className="muted-copy">Chargement de la fiche olfactive...</p>
        </div>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="page-wrap wide">
        <div className="panel">
          <div className="alert alert-error" role="alert">
            {error || 'Parfum introuvable.'}
          </div>
          <Link to="/" className="btn btn-secondary">
            Retour à la collection
          </Link>
        </div>
      </div>
    );
  }

  const outOfStock = product.stock <= 0;
  const gallery =
    Array.isArray(product.imageUrls) && product.imageUrls.length > 0
      ? product.imageUrls
      : [product.imageUrl];
  const activeImage = gallery[selectedImageIndex] || gallery[0] || product.imageUrl;
  const hasPyramid = Boolean(product.topNotes || product.heartNotes || product.baseNotes);

  return (
    <div className="page-wrap wide">
      <nav className="breadcrumb" aria-label="Fil d'Ariane">
        <Link to="/">Collection</Link>
        <span>/</span>
        <span>{product.name}</span>
      </nav>

      <article className="detail-layout">
        <div>
          <div className="detail-visual">
            <PerfumeImage
              src={activeImage}
              images={selectedImageIndex === 0 ? gallery : [activeImage]}
              hoverCycle={selectedImageIndex === 0 && gallery.length > 1}
              alt={product.name}
            />
          </div>
          {gallery.length > 1 && (
            <div className="detail-thumbs" aria-label="Galerie du parfum">
              {gallery.map((url, idx) => (
                <button
                  key={`${url}-${idx}`}
                  type="button"
                  className={`detail-thumb-btn ${idx === selectedImageIndex ? 'is-active' : ''}`}
                  onClick={() => setSelectedImageIndex(idx)}
                  aria-label={`Afficher photo ${idx + 1}`}
                >
                  <PerfumeImage src={url} alt={`${product.name} vue ${idx + 1}`} />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="detail-info">
          <div className="detail-tags">
            <span className="badge-neutral">{formatGender(product.gender)}</span>
            {product.family && <span className="badge-neutral">{product.family}</span>}
            {product.featured && <span className="badge-gold">Sélection Signature</span>}
          </div>

          {product.brand && <p className="detail-brand">{product.brand}</p>}
          <h1 className="detail-title">{product.name}</h1>

          <div className="detail-price-row">
            <span className="detail-price">{formatPrice(product.price)}</span>
            <span className="mono-value">{product.volumeMl} ml</span>
            <span className={`stock-pill ${outOfStock ? 'is-empty' : 'is-available'}`}>
              {outOfStock ? 'Rupture de stock' : `En stock (${product.stock})`}
            </span>
          </div>

          {product.description && <p className="detail-description">{product.description}</p>}

          {hasPyramid && (
            <section className="pyramid-card" aria-label="Pyramide olfactive">
              <h2>Pyramide olfactive</h2>
              <div className="pyramid-grid">
                <div className="pyramid-tier">
                  <span className="tier-label">Notes de tête</span>
                  <p>{product.topNotes || '—'}</p>
                </div>
                <div className="pyramid-tier">
                  <span className="tier-label">Notes de cœur</span>
                  <p>{product.heartNotes || '—'}</p>
                </div>
                <div className="pyramid-tier">
                  <span className="tier-label">Notes de fond</span>
                  <p>{product.baseNotes || '—'}</p>
                </div>
              </div>
            </section>
          )}

          <div className="purchase-box">
            <div className="qty-control">
              <button
                type="button"
                aria-label="Diminuer la quantité"
                disabled={outOfStock || quantity <= 1}
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              >
                −
              </button>
              <span className="mono-value">{quantity}</span>
              <button
                type="button"
                aria-label="Augmenter la quantité"
                disabled={outOfStock || quantity >= product.stock}
                onClick={() => setQuantity((q) => Math.min(product.stock, q + 1))}
              >
                +
              </button>
            </div>

            <button
              type="button"
              disabled={outOfStock}
              onClick={handleAdd}
              className={`btn ${addedFeedback ? 'btn-added' : 'btn-primary'}`}
            >
              {outOfStock
                ? 'Indisponible'
                : addedFeedback
                ? 'Ajouté au panier ✓'
                : 'Ajouter au panier'}
            </button>

            <button
              type="button"
              disabled={outOfStock}
              onClick={handleBuyNow}
              className="btn btn-secondary"
            >
              Commander maintenant
            </button>
          </div>

          <p className="cod-hint">
            Paiement à la livraison (espèces) · Livraison offerte dès 500 MAD.
          </p>
        </div>
      </article>
    </div>
  );
}
