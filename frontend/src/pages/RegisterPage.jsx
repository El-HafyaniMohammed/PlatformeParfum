import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { extractApiError } from '../api/axios';
import { useAuth } from '../context/AuthContext';

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    const trimmedUsername = username.trim();
    const trimmedEmail = email.trim();

    if (trimmedUsername.length < 3) {
      setError("Le nom d'utilisateur doit contenir au moins 3 caractères.");
      return;
    }
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setError('Saisissez une adresse email valide (ex. nom@domaine.fr).');
      return;
    }
    if (password.length < 6) {
      setError('Le mot de passe doit contenir au moins 6 caractères.');
      return;
    }

    setSubmitting(true);
    try {
      await register(trimmedUsername, trimmedEmail, password);
      setSuccess('Compte créé. Redirection vers la page de connexion...');
      setTimeout(() => {
        navigate('/login', {
          replace: true,
          state: { success: 'Compte créé avec succès. Vous pouvez vous connecter.' },
        });
      }, 800);
    } catch (err) {
      setError(extractApiError(err, 'Vérifiez les informations saisies et réessayez.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-stage">
      <section className="auth-sheet" aria-labelledby="register-title">
        <aside className="auth-aside">
          <div>
            <h1 id="register-title" className="auth-title">
              Inscription
            </h1>
            <p className="auth-lead">
              Créez votre compte client pour suivre vos commandes et retrouver vos parfums favoris.
            </p>
          </div>
          <p className="auth-switch">
            Déjà un compte ? <Link to="/login">Se connecter</Link>
          </p>
        </aside>

        <div className="auth-main">
          {success && (
            <div className="alert alert-success" role="status">
              {success}
            </div>
          )}
          {error && (
            <div className="alert alert-error" role="alert">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="auth-form" noValidate>
            <div className="field">
              <label htmlFor="username">Nom d&apos;utilisateur</label>
              <input
                id="username"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="ex. camille"
                autoComplete="username"
                required
              />
            </div>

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
                placeholder="6 caractères minimum"
                autoComplete="new-password"
                required
              />
            </div>

            <button type="submit" className="btn btn-primary btn-full" disabled={submitting}>
              {submitting ? 'Création en cours...' : 'Créer mon compte'}
            </button>
          </form>
        </div>
      </section>
    </div>
  );
}
