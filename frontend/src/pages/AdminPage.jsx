import { useCallback, useEffect, useMemo, useState } from 'react';
import api, { extractApiError } from '../api/axios';
import AdminAppearanceTab from '../components/admin/AdminAppearanceTab';
import AdminOrdersTab from '../components/admin/AdminOrdersTab';
import AdminOverviewTab from '../components/admin/AdminOverviewTab';
import AdminProductsTab from '../components/admin/AdminProductsTab';
import AdminUsersTab from '../components/admin/AdminUsersTab';
import { useAuth } from '../context/AuthContext';
import { formatPrice, ORDER_STATUS_META } from '../utils/formatters';

const EMPTY_PRODUCT_FORM = {
  name: '',
  brand: '',
  description: '',
  price: '750',
  volumeMl: '100',
  gender: 'MIXTE',
  family: '',
  topNotes: '',
  heartNotes: '',
  baseNotes: '',
  stock: '10',
  imageUrl: '/assets/oud-imperial.jpg',
  imageUrls: ['/assets/oud-imperial.jpg'],
  featured: false,
  active: true,
};

const EMPTY_USER_FORM = {
  username: '',
  email: '',
  password: '',
  role: 'USER',
};

const EMPTY_SITE_SETTINGS = {
  heroImageUrl: '/assets/cuir-sahara.jpg',
  heroEyebrow: 'Nouvelle Collection',
  heroTitle: "Sillage d'Orient",
  heroSubtitle:
    'Extraits de parfum rares, bois précieux & décants sur mesure.\nPaiement à la livraison au Maroc · Offerte dès 500 MAD.',
  heroCtaLabel: 'DÉCOUVRIR',
};

const EMPTY_AD_FORM = {
  title: '',
  subtitle: '',
  badgeText: 'PROMO',
  imageUrl: '',
  targetUrl: '/#catalog',
  ctaLabel: 'Découvrir',
  displayStyle: 'FLOATING',
  active: true,
};

function toProductForm(product, asCopy = false) {
  const gallery =
    Array.isArray(product.imageUrls) && product.imageUrls.length > 0
      ? product.imageUrls
      : [product.imageUrl || '/assets/oud-imperial.jpg'];
  return {
    name: asCopy ? `${product.name || ''} (Copie)` : product.name || '',
    brand: product.brand || '',
    description: product.description || '',
    price: String(product.price ?? ''),
    volumeMl: String(product.volumeMl ?? '100'),
    gender: product.gender || 'MIXTE',
    family: product.family || '',
    topNotes: product.topNotes || '',
    heartNotes: product.heartNotes || '',
    baseNotes: product.baseNotes || '',
    stock: String(product.stock ?? '0'),
    imageUrl: gallery[0],
    imageUrls: gallery,
    featured: Boolean(product.featured),
    active: Boolean(product.active),
  };
}

export default function AdminPage() {
  const { user, refreshProfile } = useAuth();
  const [activeTab, setActiveTab] = useState('overview');
  const [stats, setStats] = useState(null);
  const [orders, setOrders] = useState([]);
  const [orderFilter, setOrderFilter] = useState('');
  const [products, setProducts] = useState([]);
  const [users, setUsers] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const [editingProductId, setEditingProductId] = useState(null);
  const [showProductForm, setShowProductForm] = useState(false);
  const [productForm, setProductForm] = useState(EMPTY_PRODUCT_FORM);
  const [savingProduct, setSavingProduct] = useState(false);

  const [editingUserId, setEditingUserId] = useState(null);
  const [showUserForm, setShowUserForm] = useState(false);
  const [userForm, setUserForm] = useState(EMPTY_USER_FORM);
  const [savingUser, setSavingUser] = useState(false);

  const [siteSettings, setSiteSettings] = useState(EMPTY_SITE_SETTINGS);
  const [savingSettings, setSavingSettings] = useState(false);
  const [ads, setAds] = useState([]);
  const [editingAdId, setEditingAdId] = useState(null);
  const [showAdForm, setShowAdForm] = useState(false);
  const [adForm, setAdForm] = useState(EMPTY_AD_FORM);
  const [savingAd, setSavingAd] = useState(false);

  const [updatingOrderId, setUpdatingOrderId] = useState(null);

  const notify = (type, message) => {
    if (type === 'success') {
      setError('');
      setFeedback(message);
    } else {
      setFeedback('');
      setError(message);
    }
  };

  const loadAll = useCallback(async () => {
    setError('');
    try {
      const [statsRes, ordersRes, productsRes, usersRes, settingsRes, adsRes] = await Promise.all([
        api.get('/admin/stats'),
        api.get('/admin/orders'),
        api.get('/admin/products'),
        api.get('/admin/users'),
        api.get('/site/settings'),
        api.get('/admin/ads'),
      ]);
      setStats(statsRes.data);
      setOrders(ordersRes.data || []);
      setProducts(productsRes.data || []);
      setUsers(usersRes.data || []);
      if (settingsRes.data) {
        setSiteSettings({
          heroImageUrl: settingsRes.data.heroImageUrl || EMPTY_SITE_SETTINGS.heroImageUrl,
          heroEyebrow: settingsRes.data.heroEyebrow || '',
          heroTitle: settingsRes.data.heroTitle || '',
          heroSubtitle: settingsRes.data.heroSubtitle || '',
          heroCtaLabel: settingsRes.data.heroCtaLabel || '',
        });
      }
      setAds(adsRes.data || []);
    } catch (err) {
      setError(
        extractApiError(err, 'Accès refusé ou impossible de charger le tableau de bord.')
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const filteredOrdersByStatus = useMemo(() => {
    if (!orderFilter) return orders;
    return orders.filter((o) => o.status === orderFilter);
  }, [orders, orderFilter]);

  const handleOrderStatusChange = async (orderId, nextStatus) => {
    setError('');
    setFeedback('');
    setUpdatingOrderId(orderId);
    try {
      await api.patch(`/admin/orders/${orderId}/status`, { status: nextStatus });
      setFeedback(
        `Commande #${orderId} mise à jour (${ORDER_STATUS_META[nextStatus]?.label || nextStatus}).`
      );
      await loadAll();
    } catch (err) {
      setError(extractApiError(err, 'Impossible de modifier le statut de la commande.'));
    } finally {
      setUpdatingOrderId(null);
    }
  };

  const openCreateProduct = () => {
    setActiveTab('products');
    setEditingProductId(null);
    setProductForm(EMPTY_PRODUCT_FORM);
    setShowProductForm(true);
    setFeedback('');
    setError('');
  };

  const openEditProduct = (product) => {
    setActiveTab('products');
    setEditingProductId(product.id);
    setProductForm(toProductForm(product, false));
    setShowProductForm(true);
    setFeedback('');
    setError('');
  };

  const openDuplicateProduct = (product) => {
    setActiveTab('products');
    setEditingProductId(null);
    setProductForm(toProductForm(product, true));
    setShowProductForm(true);
    setFeedback('');
    setError('');
  };

  const handleSaveProduct = async (e) => {
    e.preventDefault();
    setSavingProduct(true);
    setError('');
    setFeedback('');

    const cleanedGallery = (productForm.imageUrls || [])
      .map((u) => (u || '').trim())
      .filter(Boolean);
    if (cleanedGallery.length === 0 && productForm.imageUrl?.trim()) {
      cleanedGallery.push(productForm.imageUrl.trim());
    }
    if (cleanedGallery.length === 0) {
      cleanedGallery.push('/assets/oud-imperial.jpg');
    }

    const payload = {
      name: productForm.name.trim(),
      brand: productForm.brand.trim(),
      description: productForm.description.trim(),
      price: Number(productForm.price),
      volumeMl: Number(productForm.volumeMl),
      gender: productForm.gender,
      family: productForm.family.trim(),
      topNotes: productForm.topNotes.trim(),
      heartNotes: productForm.heartNotes.trim(),
      baseNotes: productForm.baseNotes.trim(),
      stock: Number(productForm.stock),
      imageUrl: cleanedGallery[0],
      imageUrls: cleanedGallery,
      featured: productForm.featured,
      active: productForm.active,
    };

    try {
      if (editingProductId) {
        await api.put(`/admin/products/${editingProductId}`, payload);
        setFeedback(`Parfum « ${payload.name} » mis à jour.`);
      } else {
        await api.post('/admin/products', payload);
        setFeedback(`Parfum « ${payload.name} » ajouté au catalogue.`);
      }
      setShowProductForm(false);
      setEditingProductId(null);
      await loadAll();
    } catch (err) {
      setError(extractApiError(err, 'Impossible d’enregistrer le parfum.'));
    } finally {
      setSavingProduct(false);
    }
  };

  const handleToggleProductActive = async (product) => {
    setError('');
    setFeedback('');
    try {
      if (product.active) {
        await api.delete(`/admin/products/${product.id}`);
        setFeedback(`Parfum « ${product.name} » désactivé du catalogue public.`);
      } else {
        await api.patch(`/admin/products/${product.id}/activate`);
        setFeedback(`Parfum « ${product.name} » réactivé dans le catalogue public.`);
      }
      await loadAll();
    } catch (err) {
      setError(extractApiError(err, 'Impossible de modifier l’état de ce parfum.'));
    }
  };

  const handleAdjustProductStock = async (product, nextStock) => {
    setError('');
    setFeedback('');
    try {
      await api.patch(`/admin/products/${product.id}/stock`, { stock: nextStock });
      setFeedback(`Stock de « ${product.name} » ajusté à ${nextStock}.`);
      await loadAll();
    } catch (err) {
      setError(extractApiError(err, 'Impossible de modifier le stock.'));
    }
  };

  const handleToggleProductFeatured = async (product) => {
    setError('');
    setFeedback('');
    try {
      await api.patch(`/admin/products/${product.id}/toggle-featured`);
      setFeedback(
        product.featured
          ? `« ${product.name} » retiré des parfums Signature.`
          : `« ${product.name} » mis en avant (Signature).`
      );
      await loadAll();
    } catch (err) {
      setError(extractApiError(err, 'Impossible de modifier la mise en avant.'));
    }
  };

  const handleDeleteProductPermanent = async (product) => {
    setError('');
    setFeedback('');
    try {
      await api.delete(`/admin/products/${product.id}/permanent`);
      setFeedback(`Parfum « ${product.name} » supprimé définitivement.`);
      await loadAll();
    } catch (err) {
      setError(extractApiError(err, 'Impossible de supprimer ce parfum.'));
    }
  };

  const openCreateUser = () => {
    setActiveTab('users');
    setEditingUserId(null);
    setUserForm(EMPTY_USER_FORM);
    setShowUserForm(true);
    setFeedback('');
    setError('');
  };

  const openEditUser = (u) => {
    setActiveTab('users');
    setEditingUserId(u.id);
    setUserForm({
      username: u.username || '',
      email: u.email || '',
      password: '',
      role: u.role || 'USER',
    });
    setShowUserForm(true);
    setFeedback('');
    setError('');
  };

  const handleSaveUser = async (e) => {
    e.preventDefault();
    setSavingUser(true);
    setError('');
    setFeedback('');

    const payload = {
      username: userForm.username.trim(),
      email: userForm.email.trim(),
      role: userForm.role,
      ...(userForm.password.trim() ? { password: userForm.password } : {}),
    };

    try {
      if (editingUserId) {
        await api.put(`/admin/users/${editingUserId}`, payload);
        setFeedback(`Compte « ${payload.username} » mis à jour.`);
        if (user && editingUserId === user.id) {
          await refreshProfile().catch(() => {});
        }
      } else {
        await api.post('/admin/users', { ...payload, password: userForm.password });
        setFeedback(`Compte « ${payload.username} » créé avec succès.`);
      }
      setShowUserForm(false);
      setEditingUserId(null);
      await loadAll();
    } catch (err) {
      setError(extractApiError(err, 'Impossible d’enregistrer le compte utilisateur.'));
    } finally {
      setSavingUser(false);
    }
  };

  const handleDeleteUser = async (u) => {
    setError('');
    setFeedback('');
    try {
      await api.delete(`/admin/users/${u.id}`);
      setFeedback(`Compte « ${u.username} » supprimé.`);
      await loadAll();
    } catch (err) {
      setError(extractApiError(err, 'Impossible de supprimer ce compte utilisateur.'));
    }
  };

  const handleSaveSiteSettings = async (e) => {
    e.preventDefault();
    setSavingSettings(true);
    setError('');
    setFeedback('');
    try {
      await api.put('/admin/site-settings', {
        heroImageUrl: siteSettings.heroImageUrl.trim(),
        heroEyebrow: siteSettings.heroEyebrow.trim(),
        heroTitle: siteSettings.heroTitle.trim(),
        heroSubtitle: siteSettings.heroSubtitle.trim(),
        heroCtaLabel: siteSettings.heroCtaLabel.trim(),
      });
      setFeedback('Bannière de la page d’accueil mise à jour.');
      await loadAll();
    } catch (err) {
      setError(extractApiError(err, 'Impossible d’enregistrer la bannière d’accueil.'));
    } finally {
      setSavingSettings(false);
    }
  };

  const openCreateAd = () => {
    setActiveTab('appearance');
    setEditingAdId(null);
    setAdForm(EMPTY_AD_FORM);
    setShowAdForm(true);
    setFeedback('');
    setError('');
  };

  const openEditAd = (ad) => {
    setActiveTab('appearance');
    setEditingAdId(ad.id);
    setAdForm({
      title: ad.title || '',
      subtitle: ad.subtitle || '',
      badgeText: ad.badgeText || '',
      imageUrl: ad.imageUrl || '',
      targetUrl: ad.targetUrl || '',
      ctaLabel: ad.ctaLabel || '',
      displayStyle: ad.displayStyle || 'FLOATING',
      active: Boolean(ad.active),
    });
    setShowAdForm(true);
    setFeedback('');
    setError('');
  };

  const handleSaveAd = async (e) => {
    e.preventDefault();
    setSavingAd(true);
    setError('');
    setFeedback('');
    const payload = {
      title: adForm.title.trim(),
      subtitle: adForm.subtitle.trim(),
      badgeText: adForm.badgeText.trim(),
      imageUrl: adForm.imageUrl.trim(),
      targetUrl: adForm.targetUrl.trim(),
      ctaLabel: adForm.ctaLabel.trim(),
      displayStyle: adForm.displayStyle,
      active: adForm.active,
    };
    try {
      if (editingAdId) {
        await api.put(`/admin/ads/${editingAdId}`, payload);
        setFeedback(`Publicité « ${payload.title} » mise à jour.`);
      } else {
        await api.post('/admin/ads', payload);
        setFeedback(`Publicité « ${payload.title} » ajoutée.`);
      }
      setShowAdForm(false);
      setEditingAdId(null);
      await loadAll();
    } catch (err) {
      setError(extractApiError(err, 'Impossible d’enregistrer la publicité.'));
    } finally {
      setSavingAd(false);
    }
  };

  const handleToggleAd = async (ad) => {
    setError('');
    setFeedback('');
    try {
      await api.patch(`/admin/ads/${ad.id}/toggle`);
      setFeedback(
        ad.active ? `Publicité « ${ad.title} » mise en pause.` : `Publicité « ${ad.title} » activée.`
      );
      await loadAll();
    } catch (err) {
      setError(extractApiError(err, 'Impossible de modifier l’état de la publicité.'));
    }
  };

  const handleDeleteAd = async (ad) => {
    setError('');
    setFeedback('');
    try {
      await api.delete(`/admin/ads/${ad.id}`);
      setFeedback(`Publicité « ${ad.title} » supprimée.`);
      await loadAll();
    } catch (err) {
      setError(extractApiError(err, 'Impossible de supprimer la publicité.'));
    }
  };

  const handleNavigateTab = (tab, status = '') => {
    if (tab === 'orders') {
      setOrderFilter(status);
    }
    setActiveTab(tab);
  };

  return (
    <div className="page-wrap wide">
      <section className="panel" aria-labelledby="admin-title">
        <div className="panel-head">
          <div>
            <h1 id="admin-title" className="panel-title">
              Dashboard Administration SILLAGE
            </h1>
            <p className="panel-subtitle">
              Gestion complète du catalogue, des stocks, des commandes et des utilisateurs.
            </p>
          </div>
          <div className="inline-actions">
            <button type="button" onClick={openCreateProduct} className="btn btn-primary btn-sm">
              + Nouveau parfum
            </button>
            <button type="button" onClick={loadAll} className="btn btn-secondary btn-sm">
              Actualiser
            </button>
          </div>
        </div>

        {stats && (
          <div className="stats-grid">
            <div className="stat-card">
              <span className="stat-label">Commandes totales</span>
              <strong className="stat-value mono-value">{stats.totalOrders}</strong>
            </div>
            <div className="stat-card">
              <span className="stat-label">Revenu livré</span>
              <strong className="stat-value mono-value">{formatPrice(stats.revenueDelivered)}</strong>
            </div>
            <div className="stat-card">
              <span className="stat-label">En attente</span>
              <strong className="stat-value mono-value">{stats.pendingOrders}</strong>
            </div>
            <div className="stat-card">
              <span className="stat-label">Ruptures de stock</span>
              <strong className="stat-value mono-value">{stats.outOfStockProducts}</strong>
            </div>
          </div>
        )}

        <div className="admin-tabs" role="tablist" aria-label="Sections d'administration">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'overview'}
            className={`tab-btn ${activeTab === 'overview' ? 'is-active' : ''}`}
            onClick={() => setActiveTab('overview')}
          >
            Vue d&apos;ensemble
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'products'}
            className={`tab-btn ${activeTab === 'products' ? 'is-active' : ''}`}
            onClick={() => setActiveTab('products')}
          >
            Catalogue parfums ({products.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'orders'}
            className={`tab-btn ${activeTab === 'orders' ? 'is-active' : ''}`}
            onClick={() => setActiveTab('orders')}
          >
            Commandes ({orders.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'users'}
            className={`tab-btn ${activeTab === 'users' ? 'is-active' : ''}`}
            onClick={() => setActiveTab('users')}
          >
            Utilisateurs ({users.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'appearance'}
            className={`tab-btn ${activeTab === 'appearance' ? 'is-active' : ''}`}
            onClick={() => setActiveTab('appearance')}
          >
            Bannière &amp; Ads ({ads.length})
          </button>
        </div>

        {feedback && (
          <div className="alert alert-success" role="status">
            {feedback}
          </div>
        )}
        {error && (
          <div className="alert alert-error" role="alert">
            {error}
          </div>
        )}

        {loading ? (
          <p className="muted-copy">Chargement des données...</p>
        ) : activeTab === 'overview' ? (
          <AdminOverviewTab
            stats={stats}
            orders={orders}
            products={products}
            users={users}
            onNavigateTab={handleNavigateTab}
            onQuickCreateProduct={openCreateProduct}
            onQuickCreateUser={openCreateUser}
            onEditProduct={openEditProduct}
            onQuickRestock={handleAdjustProductStock}
            onUpdateOrderStatus={handleOrderStatusChange}
            updatingOrderId={updatingOrderId}
          />
        ) : activeTab === 'products' ? (
          <AdminProductsTab
            products={products}
            showForm={showProductForm}
            editingProductId={editingProductId}
            productForm={productForm}
            setProductForm={setProductForm}
            savingProduct={savingProduct}
            onOpenCreate={openCreateProduct}
            onOpenEdit={openEditProduct}
            onDuplicate={openDuplicateProduct}
            onCloseForm={() => setShowProductForm(false)}
            onSaveProduct={handleSaveProduct}
            onToggleActive={handleToggleProductActive}
            onAdjustStock={handleAdjustProductStock}
            onToggleFeatured={handleToggleProductFeatured}
            onDeletePermanent={handleDeleteProductPermanent}
            onNotify={notify}
          />
        ) : activeTab === 'orders' ? (
          <AdminOrdersTab
            orders={filteredOrdersByStatus}
            orderFilter={orderFilter}
            setOrderFilter={setOrderFilter}
            updatingOrderId={updatingOrderId}
            onOrderStatusChange={handleOrderStatusChange}
          />
        ) : activeTab === 'users' ? (
          <AdminUsersTab
            users={users}
            currentUserEmail={user?.email}
            showForm={showUserForm}
            editingUserId={editingUserId}
            userForm={userForm}
            setUserForm={setUserForm}
            savingUser={savingUser}
            onOpenCreate={openCreateUser}
            onOpenEdit={openEditUser}
            onCloseForm={() => setShowUserForm(false)}
            onSaveUser={handleSaveUser}
            onDeleteUser={handleDeleteUser}
          />
        ) : (
          <AdminAppearanceTab
            products={products}
            siteSettings={siteSettings}
            setSiteSettings={setSiteSettings}
            savingSettings={savingSettings}
            onSaveSiteSettings={handleSaveSiteSettings}
            ads={ads}
            showAdForm={showAdForm}
            editingAdId={editingAdId}
            adForm={adForm}
            setAdForm={setAdForm}
            savingAd={savingAd}
            onOpenCreateAd={openCreateAd}
            onOpenEditAd={openEditAd}
            onCloseAdForm={() => setShowAdForm(false)}
            onSaveAd={handleSaveAd}
            onToggleAd={handleToggleAd}
            onDeleteAd={handleDeleteAd}
            onNotify={notify}
          />
        )}
      </section>
    </div>
  );
}
