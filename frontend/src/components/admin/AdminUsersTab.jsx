import { useMemo, useState } from 'react';

export default function AdminUsersTab({
  users,
  currentUserEmail,
  showForm,
  editingUserId,
  userForm,
  setUserForm,
  savingUser,
  onOpenCreate,
  onOpenEdit,
  onCloseForm,
  onSaveUser,
  onDeleteUser,
}) {
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      if (roleFilter !== 'ALL' && u.role !== roleFilter) return false;
      if (!q) return true;
      return (
        u.username?.toLowerCase().includes(q) ||
        u.email?.toLowerCase().includes(q) ||
        String(u.id).includes(q)
      );
    });
  }, [users, search, roleFilter]);

  const handleField = (e) => {
    const { name, value } = e.target;
    setUserForm((prev) => ({ ...prev, [name]: value }));
  };

  return (
    <div>
      <div className="admin-subbar" style={{ justifyContent: 'space-between' }}>
        <div className="admin-filters-row">
          <input
            type="search"
            className="admin-search-input"
            placeholder="Rechercher par nom, email ou ID..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Rechercher un utilisateur"
          />
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            aria-label="Filtrer par rôle"
          >
            <option value="ALL">Tous les rôles</option>
            <option value="ADMIN">Administrateurs</option>
            <option value="USER">Clients (USER)</option>
          </select>
        </div>

        <button type="button" onClick={onOpenCreate} className="btn btn-primary btn-sm">
          + Nouvel utilisateur
        </button>
      </div>

      {showForm && (
        <form onSubmit={onSaveUser} className="product-editor">
          <h3>{editingUserId ? 'Modifier le compte utilisateur' : 'Créer un compte utilisateur'}</h3>

          <div className="editor-grid">
            <div className="field">
              <label htmlFor="user-username">Nom d&apos;utilisateur</label>
              <input
                id="user-username"
                name="username"
                minLength={3}
                maxLength={50}
                required
                value={userForm.username}
                onChange={handleField}
              />
            </div>

            <div className="field">
              <label htmlFor="user-email">Adresse email</label>
              <input
                id="user-email"
                name="email"
                type="email"
                required
                value={userForm.email}
                onChange={handleField}
              />
            </div>

            <div className="field">
              <label htmlFor="user-password">
                {editingUserId
                  ? 'Nouveau mot de passe (laisser vide pour conserver)'
                  : 'Mot de passe (min. 6 caractères)'}
              </label>
              <input
                id="user-password"
                name="password"
                type="password"
                minLength={editingUserId ? undefined : 6}
                required={!editingUserId}
                value={userForm.password}
                onChange={handleField}
                placeholder={editingUserId ? '••••••••' : ''}
              />
            </div>

            <div className="field">
              <label htmlFor="user-role">Rôle</label>
              <select
                id="user-role"
                name="role"
                value={userForm.role}
                onChange={handleField}
              >
                <option value="USER">USER (Client)</option>
                <option value="ADMIN">ADMIN (Administrateur)</option>
              </select>
            </div>
          </div>

          <div className="inline-actions" style={{ marginTop: 14 }}>
            <button type="submit" disabled={savingUser} className="btn btn-primary btn-sm">
              {savingUser ? 'Enregistrement...' : 'Enregistrer'}
            </button>
            <button type="button" onClick={onCloseForm} className="btn btn-secondary btn-sm">
              Annuler
            </button>
          </div>
        </form>
      )}

      {filteredUsers.length === 0 ? (
        <p className="muted-copy">Aucun compte ne correspond à votre recherche.</p>
      ) : (
        <div className="table-scroll">
          <table className="users-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Nom d&apos;utilisateur</th>
                <th>Adresse email</th>
                <th>Rôle</th>
                <th>Créé le</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredUsers.map((u) => {
                const isSelf =
                  currentUserEmail &&
                  u.email?.toLowerCase() === currentUserEmail.toLowerCase();
                return (
                  <tr key={u.id}>
                    <td className="mono-value">{u.id}</td>
                    <td>
                      <strong>{u.username}</strong>
                      {isSelf && (
                        <span className="muted-copy" style={{ fontSize: '0.8rem', marginLeft: 6 }}>
                          (Vous)
                        </span>
                      )}
                    </td>
                    <td>{u.email}</td>
                    <td>
                      <span className={`role-tag ${u.role === 'ADMIN' ? 'role-admin' : 'role-user'}`}>
                        {u.role}
                      </span>
                    </td>
                    <td className="mono-value">
                      {u.createdAt ? new Date(u.createdAt).toLocaleString('fr-FR') : '—'}
                    </td>
                    <td>
                      <div className="inline-actions">
                        <button
                          type="button"
                          onClick={() => onOpenEdit(u)}
                          className="btn btn-secondary btn-sm"
                        >
                          Modifier
                        </button>
                        {!isSelf &&
                          (confirmDeleteId === u.id ? (
                            <>
                              <button
                                type="button"
                                onClick={() => {
                                  setConfirmDeleteId(null);
                                  onDeleteUser(u);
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
                              onClick={() => setConfirmDeleteId(u.id)}
                              className="btn btn-danger-outline btn-sm"
                            >
                              Supprimer
                            </button>
                          ))}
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
