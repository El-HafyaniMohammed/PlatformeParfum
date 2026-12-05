import { useEffect, useMemo, useState } from 'react';
import api, { extractApiError } from '../../api/axios';
import PerfumeImage from '../PerfumeImage';
import {
  COMMON_BASE_NOTES,
  COMMON_FAMILIES,
  COMMON_HEART_NOTES,
  COMMON_TOP_NOTES,
  formatGender,
  formatPrice,
  PRESET_BOTTLE_IMAGES,
  VOLUME_PRESETS,
} from '../../utils/formatters';

function parseNoteList(rawValue) {
  return (rawValue || '')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
}

function toggleNoteInValue(rawValue, note) {
  const existing = parseNoteList(rawValue);
  const exists = existing.some((item) => item.toLowerCase() === note.toLowerCase());
  const next = exists
    ? existing.filter((item) => item.toLowerCase() !== note.toLowerCase())
    : [...existing, note];
  return next.join(', ');
}

function NoteChipPicker({ label, fieldName, value, presets, onChangeField }) {
  const activeNotes = parseNoteList(value).map((n) => n.toLowerCase());
  return (
    <div className="note-chips-wrap" aria-label={`Suggestions pour ${label}`}>
      {presets.map((note) => {
        const isSelected = activeNotes.includes(note.toLowerCase());
        return (
          <button
            key={note}
            type="button"
            className={`note-chip ${isSelected ? 'is-selected' : ''}`}
            onClick={() => onChangeField(fieldName, toggleNoteInValue(value, note))}
          >
            {isSelected ? `✓ ${note}` : `+ ${note}`}
          </button>
        );
      })}
    </div>
  );
}

export default function AdminProductsTab({
  products,
  showForm,
  editingProductId,
  productForm,
  setProductForm,
  savingProduct,
  onOpenCreate,
  onOpenEdit,
  onDuplicate,
  onCloseForm,
  onSaveProduct,
  onToggleActive,
  onAdjustStock,
  onToggleFeatured,
  onDeletePermanent,
  onNotify,
}) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [stockFilter, setStockFilter] = useState('ALL');
  const [uploadingImage, setUploadingImage] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [customUrlInput, setCustomUrlInput] = useState('');
  const [presetToAdd, setPresetToAdd] = useState(PRESET_BOTTLE_IMAGES[0].url);
  const [customVolumeMode, setCustomVolumeMode] = useState(false);

  const presetValues = useMemo(() => VOLUME_PRESETS.map((v) => String(v.value)), []);

  useEffect(() => {
    if (!showForm) return;
    setCustomVolumeMode(!presetValues.includes(String(productForm.volumeMl)));
  }, [showForm, editingProductId, presetValues, productForm.volumeMl]);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (statusFilter === 'ACTIVE' && !p.active) return false;
      if (statusFilter === 'INACTIVE' && p.active) return false;

      if (stockFilter === 'OUT' && p.stock > 0) return false;
      if (stockFilter === 'LOW' && (p.stock === 0 || p.stock > 5)) return false;
      if (stockFilter === 'IN_STOCK' && p.stock <= 0) return false;

      if (!q) return true;
      return (
        p.name?.toLowerCase().includes(q) ||
        p.brand?.toLowerCase().includes(q) ||
        p.family?.toLowerCase().includes(q) ||
        p.topNotes?.toLowerCase().includes(q) ||
        p.heartNotes?.toLowerCase().includes(q) ||
        p.baseNotes?.toLowerCase().includes(q)
      );
    });
  }, [products, search, statusFilter, stockFilter]);

  const gallery =
    Array.isArray(productForm.imageUrls) && productForm.imageUrls.length > 0
      ? productForm.imageUrls
      : productForm.imageUrl
      ? [productForm.imageUrl]
      : [];

  const handleProductField = (e) => {
    const { name, value, type, checked } = e.target;
    setProductForm((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
  };

  const setFieldValue = (name, value) => {
    setProductForm((prev) => ({ ...prev, [name]: value }));
  };

  const appendImageUrl = (url) => {
    const clean = (url || '').trim();
    if (!clean) return;
    setProductForm((prev) => {
      const current = Array.isArray(prev.imageUrls) ? prev.imageUrls : [];
      if (current.includes(clean)) return prev;
      const next = [...current, clean];
      return { ...prev, imageUrls: next, imageUrl: next[0] };
    });
  };

  const setAsPrimaryImage = (index) => {
    setProductForm((prev) => {
      const current = [...(prev.imageUrls || [])];
      if (index < 0 || index >= current.length) return prev;
      const [chosen] = current.splice(index, 1);
      const next = [chosen, ...current];
      return { ...prev, imageUrls: next, imageUrl: next[0] };
    });
  };

  const removeImageAt = (index) => {
    setProductForm((prev) => {
      const current = [...(prev.imageUrls || [])];
      current.splice(index, 1);
      return {
        ...prev,
        imageUrls: current,
        imageUrl: current[0] || '/assets/oud-imperial.jpg',
      };
    });
  };

  const handleImageFilesUpload = async (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    setUploadingImage(true);
    try {
      const uploadedNames = [];
      for (const file of files) {
        const formData = new FormData();
        formData.append('file', file);
        const { data } = await api.post('/admin/upload', formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        appendImageUrl(data.imageUrl);
        uploadedNames.push(data.fileName);
      }
      onNotify(
        'success',
        uploadedNames.length > 1
          ? `${uploadedNames.length} images ajoutées à la galerie (${uploadedNames.join(', ')}).`
          : `Image « ${uploadedNames[0]} » ajoutée à la galerie.`
      );
    } catch (err) {
      onNotify('error', extractApiError(err, 'Impossible de téléverser les images.'));
    } finally {
      setUploadingImage(false);
      e.target.value = '';
    }
  };

  return (
    <div>
      <div className="admin-subbar" style={{ justifyContent: 'space-between' }}>
        <div className="admin-filters-row">
          <input
            type="search"
            className="admin-search-input"
            placeholder="Rechercher parfum, maison, famille, notes..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Rechercher dans le catalogue admin"
          />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filtrer par état"
          >
            <option value="ALL">Tous les états</option>
            <option value="ACTIVE">Actifs uniquement</option>
            <option value="INACTIVE">Inactifs uniquement</option>
          </select>
          <select
            value={stockFilter}
            onChange={(e) => setStockFilter(e.target.value)}
            aria-label="Filtrer par stock"
          >
            <option value="ALL">Tous les stocks</option>
            <option value="IN_STOCK">En stock (&gt; 0)</option>
            <option value="LOW">Stock faible (1–5)</option>
            <option value="OUT">Rupture (0)</option>
          </select>
        </div>

        <button type="button" onClick={onOpenCreate} className="btn btn-primary btn-sm">
          + Nouveau parfum
        </button>
      </div>

      {showForm && (
        <form onSubmit={onSaveProduct} className="product-editor">
          <div className="editor-header-row">
            <div>
              <h3>{editingProductId ? 'Modifier le parfum' : 'Ajouter un nouveau parfum'}</h3>
              <p className="muted-copy" style={{ fontSize: '0.84rem' }}>
                Seuls le nom, le prix, le format, le genre et le stock sont obligatoires.
              </p>
            </div>
            <div className="editor-preview-box">
              <PerfumeImage
                src={gallery[0] || productForm.imageUrl}
                images={gallery}
                hoverCycle={gallery.length > 1}
                alt={productForm.name || 'Aperçu du flacon'}
                className="editor-preview-img"
              />
              <div>
                <span className="muted-copy" style={{ fontSize: '0.78rem', display: 'block' }}>
                  Aperçu ({gallery.length} photo{gallery.length > 1 ? 's' : ''})
                </span>
                {gallery.length > 1 && (
                  <span className="muted-copy" style={{ fontSize: '0.72rem' }}>
                    Survolez pour tester
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="editor-grid">
            <div className="field">
              <label htmlFor="prod-name">Nom du parfum *</label>
              <input
                id="prod-name"
                name="name"
                required
                value={productForm.name}
                onChange={handleProductField}
              />
            </div>

            <div className="field">
              <label htmlFor="prod-brand">Maison / Marque (optionnel)</label>
              <input
                id="prod-brand"
                name="brand"
                value={productForm.brand}
                onChange={handleProductField}
                placeholder="Ex. Maison Sillage"
              />
            </div>

            <div className="field">
              <label htmlFor="prod-price">Prix (MAD) *</label>
              <input
                id="prod-price"
                name="price"
                type="number"
                min="1"
                step="0.01"
                required
                value={productForm.price}
                onChange={handleProductField}
              />
            </div>

            <div className="field">
              <label htmlFor="prod-stock">Stock *</label>
              <input
                id="prod-stock"
                name="stock"
                type="number"
                min="0"
                required
                value={productForm.stock}
                onChange={handleProductField}
              />
            </div>

            <div className="field editor-span-2">
              <label>Format / Volume *</label>
              <div className="volume-selector-row">
                {VOLUME_PRESETS.map((preset) => {
                  const isActive =
                    !customVolumeMode && String(productForm.volumeMl) === String(preset.value);
                  return (
                    <button
                      key={preset.value}
                      type="button"
                      className={`pill-btn ${isActive ? 'is-active' : ''}`}
                      onClick={() => {
                        setCustomVolumeMode(false);
                        setFieldValue('volumeMl', String(preset.value));
                      }}
                    >
                      {preset.label}
                    </button>
                  );
                })}
                <button
                  type="button"
                  className={`pill-btn ${customVolumeMode ? 'is-active' : ''}`}
                  onClick={() => setCustomVolumeMode(true)}
                >
                  Personnalisé
                </button>
              </div>
              {customVolumeMode && (
                <div style={{ marginTop: 8, maxWidth: 220 }}>
                  <input
                    id="prod-volume"
                    name="volumeMl"
                    type="number"
                    min="1"
                    required
                    value={productForm.volumeMl}
                    onChange={handleProductField}
                    placeholder="Volume en ml (ex. 50)"
                    aria-label="Volume personnalisé en ml"
                  />
                </div>
              )}
            </div>

            <div className="field">
              <label htmlFor="prod-gender">Genre *</label>
              <select
                id="prod-gender"
                name="gender"
                value={productForm.gender}
                onChange={handleProductField}
              >
                <option value="FEMME">Femme</option>
                <option value="HOMME">Homme</option>
                <option value="MIXTE">Mixte</option>
              </select>
            </div>

            <div className="field">
              <label htmlFor="prod-family">Famille olfactive (optionnel)</label>
              <div className="inline-actions" style={{ marginBottom: 6 }}>
                <select
                  aria-label="Choisir une famille olfactive commune"
                  value={COMMON_FAMILIES.includes(productForm.family) ? productForm.family : ''}
                  onChange={(e) => {
                    if (e.target.value) setFieldValue('family', e.target.value);
                  }}
                >
                  <option value="">-- Liste des familles communes --</option>
                  {COMMON_FAMILIES.map((fam) => (
                    <option key={fam} value={fam}>
                      {fam}
                    </option>
                  ))}
                </select>
              </div>
              <input
                id="prod-family"
                name="family"
                value={productForm.family}
                onChange={handleProductField}
                placeholder="Ou saisir une famille personnalisée..."
              />
            </div>

            <div className="field editor-span-2">
              <label>Galerie photos (plusieurs images possibles — affichage au survol)</label>
              <div className="gallery-manager-controls">
                <div className="gallery-add-row">
                  <select
                    aria-label="Choisir un visuel dans assets"
                    value={presetToAdd}
                    onChange={(e) => setPresetToAdd(e.target.value)}
                  >
                    {PRESET_BOTTLE_IMAGES.map((img) => (
                      <option key={img.url} value={img.url}>
                        {img.label}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => appendImageUrl(presetToAdd)}
                  >
                    + Ajouter visuel
                  </button>
                </div>

                <div className="gallery-add-row">
                  <input
                    type="text"
                    value={customUrlInput}
                    onChange={(e) => setCustomUrlInput(e.target.value)}
                    placeholder="Ajouter une URL d'image (ex. /assets/mon-flacon.jpg)"
                    aria-label="URL d'image supplémentaire"
                  />
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => {
                      appendImageUrl(customUrlInput);
                      setCustomUrlInput('');
                    }}
                  >
                    + Ajouter URL
                  </button>
                </div>

                <div className="gallery-add-row">
                  <label htmlFor="prod-upload" className="btn btn-secondary btn-sm" style={{ cursor: 'pointer' }}>
                    {uploadingImage ? 'Téléversement...' : '+ Importer une ou plusieurs photos'}
                  </label>
                  <input
                    id="prod-upload"
                    type="file"
                    multiple
                    accept="image/jpeg,image/png,image/webp"
                    disabled={uploadingImage}
                    onChange={handleImageFilesUpload}
                    style={{ display: 'none' }}
                  />
                </div>
              </div>

              {gallery.length > 0 && (
                <div className="gallery-thumbs-strip">
                  {gallery.map((url, idx) => (
                    <div key={`${url}-${idx}`} className="gallery-thumb-item">
                      <PerfumeImage src={url} alt={`Photo ${idx + 1}`} className="gallery-thumb-img" />
                      <div className="gallery-thumb-actions">
                        {idx === 0 ? (
                          <span className="role-tag role-admin">Principale</span>
                        ) : (
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => setAsPrimaryImage(idx)}
                          >
                            Principale
                          </button>
                        )}
                        <button
                          type="button"
                          className="btn btn-danger-outline btn-sm"
                          onClick={() => removeImageAt(idx)}
                          aria-label={`Retirer la photo ${idx + 1}`}
                        >
                          ×
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="field editor-span-2">
              <label htmlFor="prod-desc">Description (optionnel)</label>
              <textarea
                id="prod-desc"
                name="description"
                rows={3}
                value={productForm.description}
                onChange={handleProductField}
                placeholder="Laissez vide si vous souhaitez l'ajouter plus tard..."
              />
            </div>

            <div className="field editor-span-2">
              <label htmlFor="prod-top">Notes de tête (optionnel)</label>
              <input
                id="prod-top"
                name="topNotes"
                value={productForm.topNotes}
                onChange={handleProductField}
                placeholder="Cliquez sur les notes ci-dessous ou saisissez librement..."
              />
              <NoteChipPicker
                label="notes de tête"
                fieldName="topNotes"
                value={productForm.topNotes}
                presets={COMMON_TOP_NOTES}
                onChangeField={setFieldValue}
              />
            </div>

            <div className="field editor-span-2">
              <label htmlFor="prod-heart">Notes de cœur (optionnel)</label>
              <input
                id="prod-heart"
                name="heartNotes"
                value={productForm.heartNotes}
                onChange={handleProductField}
                placeholder="Cliquez sur les notes ci-dessous ou saisissez librement..."
              />
              <NoteChipPicker
                label="notes de cœur"
                fieldName="heartNotes"
                value={productForm.heartNotes}
                presets={COMMON_HEART_NOTES}
                onChangeField={setFieldValue}
              />
            </div>

            <div className="field editor-span-2">
              <label htmlFor="prod-base">Notes de fond (optionnel)</label>
              <input
                id="prod-base"
                name="baseNotes"
                value={productForm.baseNotes}
                onChange={handleProductField}
                placeholder="Cliquez sur les notes ci-dessous ou saisissez librement..."
              />
              <NoteChipPicker
                label="notes de fond"
                fieldName="baseNotes"
                value={productForm.baseNotes}
                presets={COMMON_BASE_NOTES}
                onChangeField={setFieldValue}
              />
            </div>
          </div>

          <div className="editor-checks">
            <label>
              <input
                type="checkbox"
                name="featured"
                checked={productForm.featured}
                onChange={handleProductField}
              />
              Mettre en avant (Signature)
            </label>
            <label>
              <input
                type="checkbox"
                name="active"
                checked={productForm.active}
                onChange={handleProductField}
              />
              Actif dans le catalogue public
            </label>
          </div>

          <div className="inline-actions" style={{ marginTop: 14 }}>
            <button type="submit" disabled={savingProduct} className="btn btn-primary btn-sm">
              {savingProduct ? 'Enregistrement...' : 'Enregistrer'}
            </button>
            <button type="button" onClick={onCloseForm} className="btn btn-secondary btn-sm">
              Annuler
            </button>
          </div>
        </form>
      )}

      {filteredProducts.length === 0 ? (
        <p className="muted-copy">Aucun parfum ne correspond à votre recherche.</p>
      ) : (
        <div className="table-scroll">
          <table className="users-table">
            <thead>
              <tr>
                <th>Flacon</th>
                <th>Parfum</th>
                <th>Genre / Famille</th>
                <th>Prix</th>
                <th>Stock</th>
                <th>Signature</th>
                <th>État</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredProducts.map((p) => {
                const imgs = Array.isArray(p.imageUrls) && p.imageUrls.length > 0 ? p.imageUrls : [p.imageUrl];
                return (
                  <tr key={p.id}>
                    <td>
                      <PerfumeImage
                        src={p.imageUrl}
                        images={imgs}
                        hoverCycle={imgs.length > 1}
                        alt={p.name}
                        className="table-thumb"
                      />
                    </td>
                    <td>
                      <strong>{p.name}</strong>
                      <div className="muted-copy" style={{ fontSize: '0.82rem' }}>
                        {p.brand ? `${p.brand} · ` : ''}
                        {p.volumeMl} ml
                        {imgs.length > 1 ? ` · ${imgs.length} photos` : ''}
                      </div>
                    </td>
                    <td>
                      {formatGender(p.gender)}
                      {p.family ? ` · ${p.family}` : ''}
                    </td>
                    <td className="mono-value">{formatPrice(p.price)}</td>
                    <td>
                      <div className="stock-stepper">
                        <button
                          type="button"
                          className="stepper-btn"
                          disabled={p.stock <= 0}
                          onClick={() => onAdjustStock(p, Math.max(0, p.stock - 1))}
                          aria-label={`Diminuer le stock de ${p.name}`}
                        >
                          −
                        </button>
                        <span className={`mono-value ${p.stock === 0 ? 'text-danger' : ''}`}>
                          {p.stock}
                        </span>
                        <button
                          type="button"
                          className="stepper-btn"
                          onClick={() => onAdjustStock(p, p.stock + 1)}
                          aria-label={`Augmenter le stock de ${p.name}`}
                        >
                          +
                        </button>
                      </div>
                    </td>
                    <td>
                      <button
                        type="button"
                        onClick={() => onToggleFeatured(p)}
                        className={`btn btn-sm ${p.featured ? 'btn-primary' : 'btn-secondary'}`}
                      >
                        {p.featured ? '★ Signature' : 'Standard'}
                      </button>
                    </td>
                    <td>
                      <span className={`role-tag ${p.active ? 'role-admin' : 'role-inactive'}`}>
                        {p.active ? 'Actif' : 'Inactif'}
                      </span>
                    </td>
                    <td>
                      <div className="inline-actions">
                        <button
                          type="button"
                          onClick={() => onOpenEdit(p)}
                          className="btn btn-secondary btn-sm"
                        >
                          Modifier
                        </button>
                        <button
                          type="button"
                          onClick={() => onDuplicate(p)}
                          className="btn btn-secondary btn-sm"
                        >
                          Dupliquer
                        </button>
                        <button
                          type="button"
                          onClick={() => onToggleActive(p)}
                          className={`btn btn-sm ${p.active ? 'btn-danger-outline' : 'btn-secondary'}`}
                        >
                          {p.active ? 'Désactiver' : 'Activer'}
                        </button>
                        {confirmDeleteId === p.id ? (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                setConfirmDeleteId(null);
                                onDeletePermanent(p);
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
                            onClick={() => setConfirmDeleteId(p.id)}
                            className="btn btn-danger-outline btn-sm"
                          >
                            Supprimer
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
