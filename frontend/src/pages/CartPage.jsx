import { useState } from 'react';
import { Link } from 'react-router-dom';
import api, { extractApiError } from '../api/axios';
import PerfumeImage from '../components/PerfumeImage';
import { useAuth } from '../context/AuthContext';
import { FREE_SHIPPING_THRESHOLD, useCart } from '../context/CartContext';
import { formatPrice } from '../utils/formatters';

const MOROCCAN_CITIES = [
  'Casablanca',
  'Rabat',
  'Marrakech',
  'Tanger',
  'Fès',
  'Agadir',
  'Meknès',
  'Oujda',
  'Kénitra',
  'Tétouan',
];

export default function CartPage() {
  const { isAuthenticated, user } = useAuth();
  const {
    items,
    subtotal,
    shippingFee,
    total,
    updateQuantity,
    removeItem,
    clearCart,
  } = useCart();

  const [form, setForm] = useState({
    fullName: user?.username || '',
    phone: '',
    city: 'Casablanca',
    address: '',
    note: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmedOrder, setConfirmedOrder] = useState(null);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (items.length === 0) return;

    setError('');
    setSubmitting(true);

    try {
      const payload = {
        fullName: form.fullName.trim(),
        phone: form.phone.trim(),
        city: form.city.trim(),
        address: form.address.trim(),
        note: form.note.trim() || null,
        items: items.map((item) => ({
          productId: item.id,
          quantity: item.quantity,
        })),
      };

      const response = await api.post('/orders', payload);
      setConfirmedOrder(response.data);
      clearCart();
    } catch (err) {
      setError(extractApiError(err, 'Impossible de valider votre commande.'));
    } finally {
      setSubmitting(false);
    }
  };

  if (confirmedOrder) {
    return (
      <div className="page-wrap">
        <section className="panel confirmation-panel">
          <p className="eyebrow">Commande enregistrée</p>
          <h1 className="panel-title">Merci, {confirmedOrder.fullName}</h1>
          <p className="panel-subtitle">
            Votre commande <strong className="mono-value">#{confirmedOrder.id}</strong> a bien été
            transmise. Notre équipe vous contactera par téléphone pour confirmer la livraison.
          </p>

          <dl className="ledger" style={{ marginTop: 20 }}>
            <div className="ledger-row">
              <dt>Mode de paiement</dt>
              <dd>Paiement à la livraison (Cash on Delivery)</dd>
            </div>
            <div className="ledger-row">
              <dt>Adresse de livraison</dt>
              <dd>
                {confirmedOrder.address}, {confirmedOrder.city} — {confirmedOrder.phone}
              </dd>
            </div>
            <div className="ledger-row">
              <dt>Total à régler</dt>
              <dd className="mono-value">
                <strong>{formatPrice(confirmedOrder.total)}</strong>
              </dd>
            </div>
          </dl>

          <div className="confirmation-items">
            <h3>Articles commandés</h3>
            <ul>
              {confirmedOrder.items.map((item) => (
                <li key={item.id}>
                  <span>
                    {item.productName} × {item.quantity}
                  </span>
                  <span className="mono-value">{formatPrice(item.lineTotal)}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="panel-actions inline-actions">
            <Link to="/" className="btn btn-primary">
              Continuer mes achats
            </Link>
            {isAuthenticated && (
              <Link to="/orders" className="btn btn-secondary">
                Suivre mes commandes
              </Link>
            )}
          </div>
        </section>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="page-wrap">
        <section className="panel empty-state">
          <h1 className="panel-title">Votre panier est vide</h1>
          <p className="muted-copy">
            Découvrez nos extraits et eaux de parfum pour composer votre sélection.
          </p>
          <Link to="/" className="btn btn-primary">
            Explorer la collection
          </Link>
        </section>
      </div>
    );
  }

  const remainingForFreeShipping = Math.max(0, FREE_SHIPPING_THRESHOLD - subtotal);

  return (
    <div className="page-wrap wide">
      <div className="checkout-grid">
        <section className="panel">
          <div className="panel-head">
            <div>
              <h1 className="panel-title">Votre panier</h1>
              <p className="panel-subtitle">
                {remainingForFreeShipping === 0
                  ? 'Félicitations ! La livraison est offerte sur cette commande.'
                  : `Ajoutez ${formatPrice(remainingForFreeShipping)} pour bénéficier de la livraison offerte.`}
              </p>
            </div>
            <button type="button" onClick={clearCart} className="btn btn-secondary btn-sm">
              Vider le panier
            </button>
          </div>

          <div className="cart-list">
            {items.map((item) => (
              <div key={item.id} className="cart-row">
                <Link to={`/parfums/${item.id}`} className="cart-thumb">
                  <PerfumeImage src={item.imageUrl} alt={item.name} />
                </Link>

                <div className="cart-details">
                  <p className="product-brand">{item.brand}</p>
                  <Link to={`/parfums/${item.id}`} className="cart-name">
                    {item.name}
                  </Link>
                  <p className="muted-copy" style={{ fontSize: '0.88rem' }}>
                    {item.volumeMl} ml · {formatPrice(item.price)} / flacon
                  </p>
                </div>

                <div className="qty-control compact">
                  <button
                    type="button"
                    aria-label={`Diminuer ${item.name}`}
                    onClick={() => updateQuantity(item.id, item.quantity - 1)}
                  >
                    −
                  </button>
                  <span className="mono-value">{item.quantity}</span>
                  <button
                    type="button"
                    aria-label={`Augmenter ${item.name}`}
                    disabled={item.quantity >= item.stock}
                    onClick={() => updateQuantity(item.id, item.quantity + 1)}
                  >
                    +
                  </button>
                </div>

                <div className="cart-line-total">
                  <span className="mono-value">{formatPrice(item.price * item.quantity)}</span>
                  <button
                    type="button"
                    className="link-danger"
                    onClick={() => removeItem(item.id)}
                  >
                    Retirer
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="panel checkout-card">
          <div className="panel-head">
            <div>
              <h2 className="panel-title">Livraison &amp; Paiement</h2>
              <p className="panel-subtitle">Règlement en espèces à la réception.</p>
            </div>
          </div>

          {error && (
            <div className="alert alert-error" role="alert">
              {error}
            </div>
          )}

          <div className="summary-lines">
            <div>
              <span>Sous-total</span>
              <span className="mono-value">{formatPrice(subtotal)}</span>
            </div>
            <div>
              <span>Livraison</span>
              <span className="mono-value">
                {shippingFee === 0 ? 'Offerte' : formatPrice(shippingFee)}
              </span>
            </div>
            <div className="summary-total">
              <span>Total à payer à la livraison</span>
              <span className="mono-value">{formatPrice(total)}</span>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="auth-form" style={{ marginTop: 20 }}>
            <div className="field">
              <label htmlFor="fullName">Nom complet</label>
              <input
                id="fullName"
                name="fullName"
                type="text"
                required
                value={form.fullName}
                onChange={handleChange}
                placeholder="Ex. Salma Bennani"
              />
            </div>

            <div className="field">
              <label htmlFor="phone">Téléphone</label>
              <input
                id="phone"
                name="phone"
                type="tel"
                required
                minLength={8}
                value={form.phone}
                onChange={handleChange}
                placeholder="Ex. 06 12 34 56 78"
              />
            </div>

            <div className="field">
              <label htmlFor="city">Ville</label>
              <input
                id="city"
                name="city"
                type="text"
                list="moroccan-cities"
                required
                value={form.city}
                onChange={handleChange}
                placeholder="Casablanca"
              />
              <datalist id="moroccan-cities">
                {MOROCCAN_CITIES.map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
            </div>

            <div className="field">
              <label htmlFor="address">Adresse complète</label>
              <input
                id="address"
                name="address"
                type="text"
                required
                value={form.address}
                onChange={handleChange}
                placeholder="Quartier, rue, immeuble, appartement..."
              />
            </div>

            <div className="field">
              <label htmlFor="note">Instructions pour le livreur (optionnel)</label>
              <input
                id="note"
                name="note"
                type="text"
                value={form.note}
                onChange={handleChange}
                placeholder="Ex. Appeler avant de passer"
              />
            </div>

            <button type="submit" disabled={submitting} className="btn btn-primary btn-full">
              {submitting ? 'Validation en cours...' : `Confirmer la commande (${formatPrice(total)})`}
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
