import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { extractApiError } from '../api/axios';
import { useAuth } from '../context/AuthContext';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState(location.state?.success || '');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMessage('');

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setError('Saisissez votre adresse email.');
      return;
    }
    if (!trimmedEmail.includes('@')) {
      setError('Saisissez une adresse email valide (ex. nom@domaine.fr).');
      return;
    }
    if (!password) {
      setError('Saisissez votre mot de passe.');
      return;
    }

    setSubmitting(true);
    try {
      await login(trimmedEmail, password);
      navigate('/', { replace: true });
    } catch (err) {
      setError(extractApiError(err, 'Email ou mot de passe incorrect.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-stage">
      <section className="auth-sheet" aria-labelledby="login-title">
        <aside className="auth-aside">
          <div>
            <h1 id="login-title" className="auth-title">
              Connexion
            </h1>
            <p className="auth-lead">
              Retrouvez votre historique de commandes SILLAGE et suivez vos livraisons.
            </p>
          </div>
          <p className="auth-switch">
            Pas encore inscrit ? <Link to="/register">Créer mon compte</Link>
          </p>
        </aside>

        <div className="auth-main">
          {successMessage && (
            <div className="alert alert-success" role="status">
              {successMessage}
            </div>
          )}
          {error && (
            <div className="alert alert-error" role="alert">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="auth-form" noValidate>
            <div className="field">
              <label htmlFor="email">Adresse email</label>
              <input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nom@exemple.com"
                autoComplete="email"
                required
              />
            </div>

            <div className="field">
              <label htmlFor="password">Mot de passe</label>
              <input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Saisissez votre mot de passe"
                autoComplete="current-password"
                required
              />
            </div>

            <button type="submit" className="btn btn-primary btn-full" disabled={submitting}>
              {submitting ? 'Connexion en cours...' : 'Se connecter'}
            </button>
          </form>
        </div>
      </section>
    </div>
  );
}
