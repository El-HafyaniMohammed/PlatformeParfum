import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { extractApiError } from '../api/axios';
import { useAuth } from '../context/AuthContext';

export default function DashboardPage() {
  const { user, refreshProfile, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const [profile, setProfile] = useState(user);
  const [error, setError] = useState(location.state?.error || '');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    async function fetchProfile() {
      try {
        const freshUser = await refreshProfile();
        if (active) setProfile(freshUser);
      } catch (err) {
        if (active) {
          setError(extractApiError(err, 'Impossible de récupérer votre profil. Reconnectez-vous.'));
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    fetchProfile();
    return () => {
      active = false;
    };
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true, state: { success: 'Vous avez été déconnecté.' } });
  };

  const formattedDate = profile?.createdAt
    ? new Date(profile.createdAt).toLocaleString('fr-FR')
    : '—';

  return (
    <div className="page-wrap">
      <section className="panel" aria-labelledby="dashboard-title">
        <div className="panel-head">
          <div>
            <h1 id="dashboard-title" className="panel-title">
              Mon profil
            </h1>
            <p className="panel-subtitle">Informations enregistrées pour votre compte.</p>
          </div>
          <button type="button" onClick={handleLogout} className="btn btn-secondary">
            Se déconnecter
          </button>
        </div>

        {error && (
          <div className="alert alert-error" role="alert">
            {error}
          </div>
        )}

        {loading && !profile ? (
          <p className="muted-copy">Chargement du profil...</p>
        ) : (
          <dl className="ledger">
            <div className="ledger-row">
              <dt>Identifiant</dt>
              <dd className="mono-value">{profile?.id}</dd>
            </div>
            <div className="ledger-row">
              <dt>Nom d&apos;utilisateur</dt>
              <dd>{profile?.username}</dd>
            </div>
            <div className="ledger-row">
              <dt>Adresse email</dt>
              <dd>{profile?.email}</dd>
            </div>
            <div className="ledger-row">
              <dt>Rôle</dt>
              <dd>
                <span className={`role-tag ${profile?.role === 'ADMIN' ? 'role-admin' : 'role-user'}`}>
                  {profile?.role}
                </span>
              </dd>
            </div>
            <div className="ledger-row">
              <dt>Créé le</dt>
              <dd className="mono-value">{formattedDate}</dd>
            </div>
          </dl>
        )}

        <div className="panel-actions inline-actions">
          <Link to="/orders" className="btn btn-secondary">
            Mes commandes
          </Link>
          {profile?.role === 'ADMIN' && (
            <Link to="/admin" className="btn btn-primary">
              Accéder à l&apos;administration
            </Link>
          )}
        </div>
      </section>
    </div>
  );
}
