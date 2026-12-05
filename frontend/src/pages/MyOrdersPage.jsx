import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { extractApiError } from '../api/axios';
import { formatPrice, ORDER_STATUS_META, PAYMENT_STATUS_META } from '../utils/formatters';

export default function MyOrdersPage() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    api
      .get('/orders/my')
      .then((res) => {
        if (active) setOrders(res.data || []);
      })
      .catch((err) => {
        if (active) setError(extractApiError(err, 'Impossible de charger vos commandes.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="page-wrap wide">
      <section className="panel">
        <div className="panel-head">
          <div>
            <h1 className="panel-title">Mes commandes</h1>
            <p className="panel-subtitle">Historique et suivi de vos commandes passées avec votre compte.</p>
          </div>
          <Link to="/" className="btn btn-secondary">
            Voir la collection
          </Link>
        </div>

        {error && (
          <div className="alert alert-error" role="alert">
            {error}
          </div>
        )}

        {loading ? (
          <p className="muted-copy">Chargement de vos commandes...</p>
        ) : orders.length === 0 ? (
          <div className="empty-state">
            <p className="muted-copy">Vous n&apos;avez encore passé aucune commande avec ce compte.</p>
            <Link to="/" className="btn btn-primary">
              Découvrir nos parfums
            </Link>
          </div>
        ) : (
          <div className="orders-stack">
            {orders.map((order) => {
              const statusMeta = ORDER_STATUS_META[order.status] || {
                label: order.status,
                className: '',
              };
              const payMeta = PAYMENT_STATUS_META[order.paymentStatus] || {
                label: order.paymentStatus,
                className: '',
              };

              return (
                <article key={order.id} className="order-card">
                  <div className="order-card-head">
                    <div>
                      <span className="mono-value order-id">Commande #{order.id}</span>
                      <span className="order-date">
                        {order.createdAt ? new Date(order.createdAt).toLocaleString('fr-FR') : '—'}
                      </span>
                    </div>
                    <div className="order-badges">
                      <span className={`status-pill ${statusMeta.className}`}>{statusMeta.label}</span>
                      <span className={`status-pill ${payMeta.className}`}>{payMeta.label}</span>
                    </div>
                  </div>

                  <div className="order-card-body">
                    <div className="order-items-list">
                      {order.items.map((item) => (
                        <div key={item.id} className="order-item-line">
                          <span>
                            {item.productName} × {item.quantity}
                          </span>
                          <span className="mono-value">{formatPrice(item.lineTotal)}</span>
                        </div>
                      ))}
                    </div>

                    <div className="order-meta-foot">
                      <span className="muted-copy">
                        Livraison : {order.address}, {order.city} ({order.phone})
                      </span>
                      <span className="mono-value order-total">
                        Total : {formatPrice(order.total)}
                      </span>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
