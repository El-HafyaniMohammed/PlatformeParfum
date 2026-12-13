import { useState } from 'react';
import api, { extractApiError } from '../../api/axios';
import PerfumeImage from '../PerfumeImage';
import { formatPrice, PRESET_BOTTLE_IMAGES } from '../../utils/formatters';

const SITE_ROUTE_TARGETS = [
  { label: 'Catalogue complet', url: '/#catalog' },
  { label: 'Panier', url: '/panier' },
  { label: 'Notre histoire', url: '/#maison-story' },
  { label: 'Matières rares', url: '/#ingredients' },
];

export default function AdminAppearanceTab({
  products = [],
  siteSettings,
  setSiteSettings,
  savingSettings,
  onSaveSiteSettings,
  ads,
  showAdForm,
  editingAdId,
  adForm,
  setAdForm,
  savingAd,
  onOpenCreateAd,
  onOpenEditAd,
  onCloseAdForm,
  onSaveAd,
  onToggleAd,
  onDeleteAd,
  onNotify,
}) {
  const [uploadingHero, setUploadingHero] = useState(false);
  const [uploadingAdImage, setUploadingAdImage] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  const handleSettingsField = (e) => {
    const { name, value } = e.target;
    setSiteSettings((prev) => ({ ...prev, [name]: value }));
  };

  const handleAdField = (e) => {
    const { name, value, type, checked } = e.target;
    setAdForm((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
  };

  const uploadSingleImage = async (file, onSuccess, setLoadingState) => {
    if (!file) return;
    const formData = new FormData();
    formData.append('file', file);
    setLoadingState(true);
    try {
      const { data } = await api.post('/admin/upload', formData);
      onSuccess(data.imageUrl);
      onNotify('success', `Image « ${data.fileName} » enregistrée sur Supabase Storage.`);
    } catch (err) {
      onNotify('error', extractApiError(err, 'Impossible de téléverser cette image.'));
    } finally {
      setLoadingState(false);
    }
  };

  return (
    <div className="admin-appearance">
      <form onSubmit={onSaveSiteSettings} className="product-editor">
        <div className="editor-header-row">
          <div>
            <h3>Image &amp; bannière de la page d&apos;accueil (Home)</h3>
            <p className="muted-copy" style={{ fontSize: '0.84rem' }}>
              Personnalisez l&apos;image principale affichée sur la page d&apos;accueil client.
            </p>
          </div>
          <div className="hero-mini-preview">
            <img
              src={siteSettings.heroImageUrl || '/assets/cuir-sahara.jpg'}
              alt="Aperçu bannière d'accueil"
              className="hero-mini-preview-bg"
            />
            <div className="hero-mini-preview-scrim" />
            <div className="hero-mini-preview-copy">
              <span>{siteSettings.heroEyebrow || 'Nouvelle Collection'}</span>
              <strong>{siteSettings.heroTitle || "Sillage d'Orient"}</strong>
            </div>
          </div>
        </div>

        <div className="editor-grid">
          <div className="field">
            <label htmlFor="hero-preset">Visuel prédéfini (assets)</label>
            <select
              id="hero-preset"
              value={
                PRESET_BOTTLE_IMAGES.some((img) => img.url === siteSettings.heroImageUrl)
                  ? siteSettings.heroImageUrl
                  : ''
              }
              onChange={(e) => {
                if (e.target.value) {
                  setSiteSettings((prev) => ({ ...prev, heroImageUrl: e.target.value }));
                }
              }}
            >
              <option value="">-- Choisir un visuel ou importer ci-contre --</option>
              {PRESET_BOTTLE_IMAGES.map((img) => (
                <option key={img.url} value={img.url}>
                  {img.label}
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label htmlFor="hero-upload">Importer une nouvelle image Home (Supabase)</label>
            <div className="inline-actions">
              <label
                htmlFor="hero-upload"
                className="btn btn-secondary btn-sm"
                style={{ cursor: 'pointer' }}
              >
                {uploadingHero ? 'Téléversement...' : '+ Importer une photo'}
              </label>
              <input
                id="hero-upload"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                disabled={uploadingHero}
                style={{ display: 'none' }}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  uploadSingleImage(
                    file,
                    (url) => setSiteSettings((prev) => ({ ...prev, heroImageUrl: url })),
                    setUploadingHero
                  );
                  e.target.value = '';
                }}
              />
            </div>
          </div>

          <div className="field editor-span-2">
            <label htmlFor="hero-imageUrl">URL de l&apos;image Home</label>
            <input
              id="hero-imageUrl"
              name="heroImageUrl"
              required
              value={siteSettings.heroImageUrl}
              onChange={handleSettingsField}
            />
          </div>

          <div className="field">
            <label htmlFor="hero-eyebrow">Sur-titre</label>
            <input
              id="hero-eyebrow"
              name="heroEyebrow"
              value={siteSettings.heroEyebrow}
              onChange={handleSettingsField}
            />
          </div>

          <div className="field">
            <label htmlFor="hero-title">Titre principal</label>
            <input
              id="hero-title"
              name="heroTitle"
              value={siteSettings.heroTitle}
              onChange={handleSettingsField}
            />
          </div>

          <div className="field">
            <label htmlFor="hero-cta">Texte du bouton</label>
            <input
              id="hero-cta"
              name="heroCtaLabel"
              value={siteSettings.heroCtaLabel}
              onChange={handleSettingsField}
            />
          </div>

          <div className="field">
            <label htmlFor="hero-subtitle">Sous-titre</label>
            <textarea
              id="hero-subtitle"
              name="heroSubtitle"
              rows={2}
              value={siteSettings.heroSubtitle}
              onChange={handleSettingsField}
            />
          </div>
        </div>

        <div className="inline-actions" style={{ marginTop: 14 }}>
          <button type="submit" disabled={savingSettings} className="btn btn-primary btn-sm">
            {savingSettings ? 'Enregistrement...' : 'Enregistrer la bannière Home'}
          </button>
        </div>
      </form>

      <div className="admin-subbar" style={{ justifyContent: 'space-between', marginTop: 22 }}>
        <div>
          <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '1.45rem' }}>
            Publicités &amp; Annonces client (Ads)
          </h3>
          <span className="muted-copy" style={{ fontSize: '0.88rem' }}>
            Les publicités actives apparaissent avec animation côté client et peuvent être cliquées ou fermées (×).
          </span>
        </div>
        <button type="button" onClick={onOpenCreateAd} className="btn btn-primary btn-sm">
          + Nouvelle publicité
        </button>
      </div>

      {showAdForm && (
        <form onSubmit={onSaveAd} className="product-editor">
          <h3>{editingAdId ? 'Modifier la publicité' : 'Ajouter une publicité'}</h3>

          <div className="editor-grid">
            <div className="field">
              <label htmlFor="ad-title">Titre *</label>
              <input
                id="ad-title"
                name="title"
                required
                value={adForm.title}
                onChange={handleAdField}
                placeholder="Ex. Offre Découverte -15%"
              />
            </div>

            <div className="field">
              <label htmlFor="ad-badge">Badge (optionnel)</label>
              <input
                id="ad-badge"
                name="badgeText"
                value={adForm.badgeText}
                onChange={handleAdField}
                placeholder="Ex. PROMO, NOUVEAU, OFFRE"
              />
            </div>

            <div className="field editor-span-2">
              <label htmlFor="ad-subtitle">Message / Sous-titre (optionnel)</label>
              <input
                id="ad-subtitle"
                name="subtitle"
                value={adForm.subtitle}
                onChange={handleAdField}
                placeholder="Ex. Livraison offerte dès 500 MAD sur toute la collection"
              />
            </div>

            <div className="field">
              <label htmlFor="ad-targetPreset">Lien au clic — choisir un parfum ou une page</label>
              <select
                id="ad-targetPreset"
                value={
                  SITE_ROUTE_TARGETS.some((r) => r.url === adForm.targetUrl) ||
                  products.some((p) => `/parfums/${p.id}` === adForm.targetUrl)
                    ? adForm.targetUrl
                    : ''
                }
                onChange={(e) => {
                  const chosenUrl = e.target.value;
                  if (!chosenUrl) return;
                  const matchedProduct = products.find((p) => `/parfums/${p.id}` === chosenUrl);
                  setAdForm((prev) => ({
                    ...prev,
                    targetUrl: chosenUrl,
                    imageUrl:
                      !prev.imageUrl && matchedProduct?.imageUrl
                        ? matchedProduct.imageUrl
                        : prev.imageUrl,
                  }));
                }}
                style={{ marginBottom: 6 }}
              >
                <option value="">-- Choisir un parfum ou une page --</option>
                <optgroup label="Pages du site">
                  {SITE_ROUTE_TARGETS.map((route) => (
                    <option key={route.url} value={route.url}>
                      {route.label} ({route.url})
                    </option>
                  ))}
                </optgroup>
                {products.length > 0 && (
                  <optgroup label={`Parfums du catalogue (${products.length})`}>
                    {products.map((p) => (
                      <option key={p.id} value={`/parfums/${p.id}`}>
                        {p.name}
                        {p.brand ? ` (${p.brand})` : ''} · {p.volumeMl} ml · {formatPrice(p.price)}
                        {p.active ? '' : ' [Inactif]'}
                      </option>
                    ))}
                  </optgroup>
                )}
              </select>
              <input
                id="ad-targetUrl"
                name="targetUrl"
                value={adForm.targetUrl}
                onChange={handleAdField}
                placeholder="Ou saisir une URL libre (ex. /parfums/1 ou https://...)"
                aria-label="URL cible personnalisée"
              />
            </div>

            <div className="field">
              <label htmlFor="ad-cta">Texte du bouton CTA (optionnel)</label>
              <input
                id="ad-cta"
                name="ctaLabel"
                value={adForm.ctaLabel}
                onChange={handleAdField}
                placeholder="Ex. Découvrir"
              />
            </div>

            <div className="field">
              <label htmlFor="ad-style">Style d&apos;affichage animé</label>
              <select
                id="ad-style"
                name="displayStyle"
                value={adForm.displayStyle}
                onChange={handleAdField}
              >
                <option value="FLOATING">Carte animée flottante (bas droite)</option>
                <option value="BANNER">Bandeau animé (haut de page)</option>
              </select>
            </div>

            <div className="field">
              <label htmlFor="ad-upload">Image (optionnel — Supabase ou URL)</label>
              <div className="inline-actions">
                <label
                  htmlFor="ad-upload"
                  className="btn btn-secondary btn-sm"
                  style={{ cursor: 'pointer' }}
                >
                  {uploadingAdImage ? 'Téléversement...' : '+ Importer une image'}
                </label>
                <input
                  id="ad-upload"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  disabled={uploadingAdImage}
                  style={{ display: 'none' }}
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    uploadSingleImage(
                      file,
                      (url) => setAdForm((prev) => ({ ...prev, imageUrl: url })),
                      setUploadingAdImage
                    );
                    e.target.value = '';
                  }}
                />
                <select
                  aria-label="Visuel prédéfini pour publicité"
                  value={
                    PRESET_BOTTLE_IMAGES.some((img) => img.url === adForm.imageUrl)
                      ? adForm.imageUrl
                      : ''
                  }
                  onChange={(e) => setAdForm((prev) => ({ ...prev, imageUrl: e.target.value }))}
                >
                  <option value="">Aucune / Par défaut</option>
                  {PRESET_BOTTLE_IMAGES.map((img) => (
                    <option key={img.url} value={img.url}>
                      {img.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="field editor-span-2">
              <label htmlFor="ad-imageUrl">URL de l&apos;image (optionnel)</label>
              <input
                id="ad-imageUrl"
                name="imageUrl"
                value={adForm.imageUrl}
                onChange={handleAdField}
                placeholder="Laisser vide pour une publicité sans image"
              />
            </div>
          </div>

          <div className="editor-checks">
            <label>
              <input
                type="checkbox"
                name="active"
                checked={adForm.active}
                onChange={handleAdField}
              />
              Publicité active sur le site client
            </label>
          </div>

          <div className="inline-actions" style={{ marginTop: 14 }}>
            <button type="submit" disabled={savingAd} className="btn btn-primary btn-sm">
              {savingAd ? 'Enregistrement...' : 'Enregistrer la publicité'}
            </button>
            <button type="button" onClick={onCloseAdForm} className="btn btn-secondary btn-sm">
              Annuler
            </button>
          </div>
        </form>
      )}

      {ads.length === 0 ? (
        <p className="muted-copy">Aucune publicité configurée pour le moment.</p>
      ) : (
        <div className="table-scroll">
          <table className="users-table">
            <thead>
              <tr>
                <th>Visuel</th>
                <th>Publicité</th>
                <th>Style</th>
                <th>Lien cible</th>
                <th>État</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {ads.map((ad) => (
                <tr key={ad.id}>
                  <td>
                    {ad.imageUrl ? (
                      <PerfumeImage src={ad.imageUrl} alt={ad.title} className="table-thumb" />
                    ) : (
                      <span className="muted-copy">—</span>
                    )}
                  </td>
                  <td>
                    <strong>{ad.title}</strong>
                    {ad.badgeText && (
                      <span className="nav-new-pill" style={{ marginLeft: 8 }}>
                        {ad.badgeText}
                      </span>
                    )}
                    {ad.subtitle && (
                      <div className="muted-copy" style={{ fontSize: '0.82rem' }}>
                        {ad.subtitle}
                      </div>
                    )}
                  </td>
                  <td>{ad.displayStyle === 'BANNER' ? 'Bandeau haut' : 'Carte flottante'}</td>
                  <td className="mono-value">{ad.targetUrl || '—'}</td>
                  <td>
                    <span className={`role-tag ${ad.active ? 'role-admin' : 'role-inactive'}`}>
                      {ad.active ? 'Active' : 'En pause'}
                    </span>
                  </td>
                  <td>
                    <div className="inline-actions">
                      <button
                        type="button"
                        onClick={() => onOpenEditAd(ad)}
                        className="btn btn-secondary btn-sm"
                      >
                        Modifier
                      </button>
                      <button
                        type="button"
                        onClick={() => onToggleAd(ad)}
                        className={`btn btn-sm ${ad.active ? 'btn-danger-outline' : 'btn-secondary'}`}
                      >
                        {ad.active ? 'Désactiver' : 'Activer'}
                      </button>
                      {confirmDeleteId === ad.id ? (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              setConfirmDeleteId(null);
                              onDeleteAd(ad);
                            }}
                            className="btn btn-danger-outline btn-sm"
                          >
                            Confirmer
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="btn btn-secondary btn-sm"
                          >
                            Annuler
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(ad.id)}
                          className="btn btn-danger-outline btn-sm"
                        >
                          Supprimer
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
