import PerfumeImage from '../PerfumeImage';
import { formatPrice, ORDER_STATUS_META } from '../../utils/formatters';

export default function AdminOverviewTab({
  stats,
  orders,
  products,
  users,
  onNavigateTab,
  onQuickCreateProduct,
  onQuickCreateUser,
  onEditProduct,
  onQuickRestock,
  onUpdateOrderStatus,
  updatingOrderId,
}) {
  const activeProductsCount = products.filter((p) => p.active).length;
  const lowStockProducts = products.filter((p) => p.active && p.stock <= 5);
  const adminCount = users.filter((u) => u.role === 'ADMIN').length;
  const deliveredOrders = orders.filter((o) => o.status === 'DELIVERED');
  const averageOrderValue =
    deliveredOrders.length > 0 && stats
      ? Number(stats.revenueDelivered || 0) / deliveredOrders.length
      : 0;

  const statusBreakdown = Object.entries(ORDER_STATUS_META).map(([key, meta]) => {
    const count = orders.filter((o) => o.status === key).length;
    const pct = orders.length > 0 ? Math.round((count / orders.length) * 100) : 0;
    return { key, label: meta.label, className: meta.className, count, pct };
  });

  const recentOrders = orders.slice(0, 5);

  return (
    <div className="admin-overview">
      <div className="overview-actions-bar">
        <span className="muted-copy">Actions rapides :</span>
        <div className="inline-actions">
          <button type="button" onClick={onQuickCreateProduct} className="btn btn-primary btn-sm">
            + Nouveau parfum
          </button>
          <button type="button" onClick={onQuickCreateUser} className="btn btn-secondary btn-sm">
            + Nouvel utilisateur
          </button>
          <button
            type="button"
            onClick={() => onNavigateTab('orders', 'PENDING')}
            className="btn btn-secondary btn-sm"
          >
            Commandes en attente ({stats?.pendingOrders ?? 0})
          </button>
        </div>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <span className="stat-label">Parfums actifs / Total</span>
          <strong className="stat-value mono-value">
            {activeProductsCount} / {products.length}
          </strong>
        </div>
        <div className="stat-card">
          <span className="stat-label">Stock faible (≤ 5)</span>
          <strong className="stat-value mono-value">{lowStockProducts.length}</strong>
        </div>
        <div className="stat-card">
          <span className="stat-label">Panier moyen livré</span>
          <strong className="stat-value mono-value">{formatPrice(averageOrderValue)}</strong>
        </div>
        <div className="stat-card">
          <span className="stat-label">Comptes (Admins)</span>
          <strong className="stat-value mono-value">
            {users.length} ({adminCount})
          </strong>
        </div>
      </div>

      <div className="overview-grid">
        <section className="overview-card" aria-label="Répartition des commandes">
          <div className="overview-card-head">
            <h3>Répartition des commandes</h3>
            <button
              type="button"
              onClick={() => onNavigateTab('orders', '')}
              className="btn btn-secondary btn-sm"
            >
              Tout voir
            </button>
          </div>

          <div className="status-bars">
            {statusBreakdown.map((item) => (
              <div key={item.key} className="status-bar-row">
                <div className="status-bar-meta">
                  <span className={`status-pill ${item.className}`}>{item.label}</span>
                  <span className="mono-value">
                    {item.count} ({item.pct}%)
                  </span>
                </div>
                <div className="status-bar-track">
                  <div className="status-bar-fill" style={{ width: `${item.pct}%` }} />
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="overview-card" aria-label="Alertes de stock">
          <div className="overview-card-head">
            <h3>Alertes de stock ({lowStockProducts.length})</h3>
            <button
              type="button"
              onClick={() => onNavigateTab('products')}
              className="btn btn-secondary btn-sm"
            >
              Catalogue
            </button>
          </div>

          {lowStockProducts.length === 0 ? (
            <p className="muted-copy">Tous les parfums actifs disposent d&apos;un stock confortable.</p>
          ) : (
            <div className="alerts-list">
              {lowStockProducts.map((p) => (
                <div key={p.id} className="stock-alert-row">
                  <div className="stock-alert-info">
                    <PerfumeImage src={p.imageUrl} alt={p.name} className="table-thumb" />
                    <div>
                      <strong>{p.name}</strong>
                      <div className="muted-copy" style={{ fontSize: '0.82rem' }}>
                        {p.brand} ·{' '}
                        <span className={p.stock === 0 ? 'text-danger' : ''}>
                          {p.stock === 0 ? 'Rupture' : `${p.stock} restant(s)`}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="inline-actions">
                    <button
                      type="button"
                      onClick={() => onQuickRestock(p, p.stock + 5)}
                      className="btn btn-secondary btn-sm"
                      title="Ajouter 5 unités au stock"
                    >
                      +5 stock
                    </button>
                    <button
                      type="button"
                      onClick={() => onEditProduct(p)}
                      className="btn btn-primary btn-sm"
                    >
                      Modifier
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      <section className="overview-card" style={{ marginTop: 20 }} aria-label="Dernières commandes">
        <div className="overview-card-head">
          <h3>Dernières commandes</h3>
          <button
            type="button"
            onClick={() => onNavigateTab('orders', '')}
            className="btn btn-secondary btn-sm"
          >
            Gérer les commandes
          </button>
        </div>

        {recentOrders.length === 0 ? (
          <p className="muted-copy">Aucune commande enregistrée pour le moment.</p>
        ) : (
          <div className="table-scroll">
            <table className="users-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Client</th>
                  <th>Ville</th>
                  <th>Total</th>
                  <th>Statut</th>
                  <th>Action rapide</th>
                </tr>
              </thead>
              <tbody>
                {recentOrders.map((order) => {
                  const meta = ORDER_STATUS_META[order.status] || {
                    label: order.status,
                    className: '',
                    next: [],
                  };
                  const primaryNext = meta.next.find((n) => n !== 'CANCELLED');
                  return (
                    <tr key={order.id}>
                      <td className="mono-value">#{order.id}</td>
                      <td>
                        <strong>{order.fullName}</strong>
                        <div className="muted-copy" style={{ fontSize: '0.8rem' }}>
                          {order.phone}
                        </div>
                      </td>
                      <td>{order.city}</td>
                      <td className="mono-value">{formatPrice(order.total)}</td>
                      <td>
                        <span className={`status-pill ${meta.className}`}>{meta.label}</span>
                      </td>
                      <td>
                        {primaryNext ? (
                          <button
                            type="button"
                            disabled={updatingOrderId === order.id}
                            onClick={() => onUpdateOrderStatus(order.id, primaryNext)}
                            className="btn btn-primary btn-sm"
                          >
                            Passer à : {ORDER_STATUS_META[primaryNext]?.label}
                          </button>
                        ) : (
                          <span className="muted-copy">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
