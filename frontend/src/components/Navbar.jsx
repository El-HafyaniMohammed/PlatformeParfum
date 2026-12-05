import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useTheme } from '../context/ThemeContext';

export default function Navbar() {
  const { user, isAuthenticated, logout } = useAuth();
  const { itemCount } = useCart();
  const { isDark, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = () => {
    logout();
    navigate('/', { replace: true, state: { success: 'Vous avez été déconnecté.' } });
  };

  return (
    <header className="topbar">
      <div className="topbar-inner">
        <Link to="/" className="brand">
          <span className="brand-mark">SILLAGE</span>
          <span className="brand-sub">Haute Parfumerie</span>
        </Link>

        <nav className="topnav" aria-label="Navigation principale">
          <Link
            to="/"
            className={`topnav-link ${location.pathname === '/' || location.pathname.startsWith('/parfums') ? 'is-active' : ''}`}
          >
            Collection
          </Link>

          <Link
            to="/panier"
            className={`topnav-link cart-pill ${location.pathname === '/panier' ? 'is-active' : ''}`}
          >
            Panier
            {itemCount > 0 && (
              <span key={itemCount} className="cart-badge">
                {itemCount}
              </span>
            )}
          </Link>

          {isAuthenticated ? (
            <>
              <Link
                to="/orders"
                className={`topnav-link ${location.pathname === '/orders' ? 'is-active' : ''}`}
              >
                Mes commandes
              </Link>
              <Link
                to="/dashboard"
                className={`topnav-link ${location.pathname === '/dashboard' ? 'is-active' : ''}`}
              >
                Mon compte
              </Link>
              {user?.role === 'ADMIN' && (
                <Link
                  to="/admin"
                  className={`topnav-link ${location.pathname === '/admin' ? 'is-active' : ''}`}
                >
                  Dashboard Admin
                </Link>
              )}
              <button type="button" onClick={handleLogout} className="btn btn-secondary btn-sm">
                Déconnexion
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className={`topnav-link ${location.pathname === '/login' ? 'is-active' : ''}`}
              >
                Connexion
              </Link>
              <Link
                to="/register"
                className="btn btn-primary btn-sm"
              >
                Créer un compte
              </Link>
            </>
          )}

          <button
            type="button"
            onClick={toggleTheme}
            className="theme-toggle-btn"
            aria-label={isDark ? 'Passer en mode clair' : 'Passer en mode sombre'}
            title={isDark ? 'Passer en mode clair' : 'Passer en mode sombre'}
          >
            <span aria-hidden="true">{isDark ? '☀' : '☾'}</span>
            <span>{isDark ? 'Clair' : 'Sombre'}</span>
          </button>
        </nav>
      </div>
    </header>
  );
}
