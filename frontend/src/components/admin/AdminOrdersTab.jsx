import { useMemo, useState } from 'react';
import { formatPrice, ORDER_STATUS_META, PAYMENT_STATUS_META } from '../../utils/formatters';

export default function AdminOrdersTab({
  orders,
  orderFilter,
  setOrderFilter,
  updatingOrderId,
  onOrderStatusChange,
}) {
  const [search, setSearch] = useState('');

  const filteredOrders = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return orders;
    return orders.filter((o) => {
      return (
        String(o.id).includes(q) ||
        o.fullName?.toLowerCase().includes(q) ||
        o.phone?.toLowerCase().includes(q) ||
        o.city?.toLowerCase().includes(q) ||
        o.userEmail?.toLowerCase().includes(q)
      );
    });
  }, [orders, search]);

  return (
    <div>
      <div className="admin-subbar" style={{ justifyContent: 'space-between' }}>
        <div className="admin-filters-row">
          <input
            type="search"
            className="admin-search-input"
            placeholder="Rechercher #ID, client, téléphone, ville, email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Rechercher une commande"
          />
          <select
            id="order-status-filter"
            value={orderFilter}
            onChange={(e) => setOrderFilter(e.target.value)}
            aria-label="Filtrer par statut de commande"
          >
            <option value="">Tous les statuts</option>
            {Object.entries(ORDER_STATUS_META).map(([key, meta]) => (
              <option key={key} value={key}>
                {meta.label}
              </option>
            ))}
          </select>
        </div>
        <span className="muted-copy mono-value">{filteredOrders.length} commande(s)</span>
      </div>

      {filteredOrders.length === 0 ? (
        <p className="muted-copy">Aucune commande enregistrée pour ces critères.</p>
      ) : (
        <div className="orders-stack">
          {filteredOrders.map((order) => {
            const statusMeta = ORDER_STATUS_META[order.status] || {
              label: order.status,
              className: '',
              next: [],
            };
            const payMeta = PAYMENT_STATUS_META[order.paymentStatus] || {
              label: order.paymentStatus,
              className: '',
            };

            return (
              <article key={order.id} className="order-card">
                <div className="order-card-head">
                  <div>
                    <span className="mono-value order-id">#{order.id}</span>
                    <strong>{order.fullName}</strong>
                    <span className="order-date">
                      {order.phone} · {order.city}
                    </span>
                    {order.createdAt && (
                      <span className="order-date mono-value">
                        · {new Date(order.createdAt).toLocaleString('fr-FR')}
                      </span>
                    )}
                  </div>
                  <div className="order-badges">
                    <span className={`status-pill ${statusMeta.className}`}>{statusMeta.label}</span>
                    <span className={`status-pill ${payMeta.className}`}>{payMeta.label}</span>
                  </div>
                </div>

                <div className="order-card-body">
                  <p className="muted-copy" style={{ fontSize: '0.9rem', marginBottom: 8 }}>
                    Adresse : {order.address}
                    {order.note ? ` — Note : « ${order.note} »` : ''}
                    {order.userEmail ? ` (${order.userEmail})` : ' (Commande invité)'}
                  </p>

                  <div className="order-items-list">
                    {order.items.map((item) => (
                      <div key={item.id} className="order-item-line">
                        <span>
                          {item.productName} × {item.quantity}{' '}
                          <span className="muted-copy">({formatPrice(item.unitPrice)} / u)</span>
                        </span>
                        <span className="mono-value">{formatPrice(item.lineTotal)}</span>
                      </div>
                    ))}
                    <div className="order-item-line muted-copy" style={{ fontSize: '0.86rem' }}>
                      <span>Livraison</span>
                      <span className="mono-value">
                        {Number(order.shippingFee) === 0 ? 'Offerte' : formatPrice(order.shippingFee)}
                      </span>
                    </div>
                  </div>

                  <div className="order-meta-foot">
                    <div className="inline-actions">
                      {statusMeta.next.map((nextStatus) => (
                        <button
                          key={nextStatus}
                          type="button"
                          disabled={updatingOrderId === order.id}
                          onClick={() => onOrderStatusChange(order.id, nextStatus)}
                          className={`btn btn-sm ${
                            nextStatus === 'CANCELLED' ? 'btn-danger-outline' : 'btn-primary'
                          }`}
                        >
                          Passer à : {ORDER_STATUS_META[nextStatus]?.label || nextStatus}
                        </button>
                      ))}
                    </div>
                    <span className="mono-value order-total">Total : {formatPrice(order.total)}</span>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
