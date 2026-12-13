import { useEffect, useState } from 'react';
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
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  const handleLogout = () => {
    setMobileMenuOpen(false);
    logout();
    navigate('/', { replace: true, state: { success: 'Vous avez été déconnecté.' } });
  };

  const scrollToSection = (sectionId, focusSearch = false) => {
    setMobileMenuOpen(false);
    const runScroll = () => {
      const el = document.getElementById(sectionId);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
      if (focusSearch) {
        setTimeout(() => {
          document.getElementById('catalog-search')?.focus();
        }, 280);
      }
    };

    if (location.pathname !== '/') {
      navigate('/');
      setTimeout(runScroll, 120);
    } else {
      runScroll();
    }
  };

  return (
    <header className="topbar">
      <div className="topbar-inner editorial-topbar">
        <div className="editorial-brand-group">
          <button
            type="button"
            className="mobile-menu-toggle"
            aria-label={mobileMenuOpen ? 'Fermer le menu' : 'Ouvrir le menu'}
            aria-expanded={mobileMenuOpen}
            aria-controls="main-nav-menu"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
          >
            {mobileMenuOpen ? (
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" />
              </svg>
            ) : (
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M4 7h16M4 12h16M4 17h16" strokeLinecap="round" />
              </svg>
            )}
          </button>

          <Link to="/" className="brand" aria-label="SILLAGE Accueil" onClick={() => setMobileMenuOpen(false)}>
            <span className="brand-mark">SILLAGE</span>
          </Link>
        </div>

        <nav
          id="main-nav-menu"
          className={`editorial-nav-center ${mobileMenuOpen ? 'is-open' : ''}`}
          aria-label="Navigation principale"
        >
          <button
            type="button"
            onClick={() => scrollToSection('catalog')}
            className={`editorial-nav-link ${location.pathname === '/' ? 'is-active' : ''}`}
          >
            NOUVEAUTÉS
            <span className="nav-new-pill">NEW</span>
          </button>

          <Link
            to="/"
            onClick={() => setMobileMenuOpen(false)}
            className={`editorial-nav-link ${location.pathname.startsWith('/parfums') ? 'is-active' : ''}`}
          >
            PARFUMS
          </Link>

          <button
            type="button"
            onClick={() => scrollToSection('maison-story')}
            className="editorial-nav-link"
          >
            NOTRE HISTOIRE
          </button>

          <button
            type="button"
            onClick={() => scrollToSection('ingredients')}
            className="editorial-nav-link"
          >
            MATIÈRES
            <span className="nav-new-pill">NEW</span>
          </button>

          {isAuthenticated && (
            <Link
              to="/orders"
              onClick={() => setMobileMenuOpen(false)}
              className={`editorial-nav-link ${location.pathname === '/orders' ? 'is-active' : ''}`}
            >
              COMMANDES
            </Link>
          )}

          {isAuthenticated && user?.role === 'ADMIN' && (
            <Link
              to="/admin"
              onClick={() => setMobileMenuOpen(false)}
              className={`editorial-nav-link ${location.pathname === '/admin' ? 'is-active' : ''}`}
            >
              DASHBOARD ADMIN
            </Link>
          )}

          <div className="nav-auth-mobile">
            {isAuthenticated ? (
              <button type="button" onClick={handleLogout} className="btn btn-secondary btn-sm btn-full">
                Déconnexion
              </button>
            ) : (
              <Link
                to="/register"
                onClick={() => setMobileMenuOpen(false)}
                className="btn btn-primary btn-sm btn-full"
              >
                Inscription
              </Link>
            )}
          </div>
        </nav>

        <div className="editorial-nav-actions">
          <button
            type="button"
            onClick={() => scrollToSection('catalog', true)}
            className="icon-nav-btn"
            aria-label="Rechercher un parfum"
            title="Rechercher"
          >
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8">
              <circle cx="11" cy="11" r="7" />
              <path d="M20 20l-3.5-3.5" strokeLinecap="round" />
            </svg>
          </button>

          <Link
            to={isAuthenticated ? '/dashboard' : '/login'}
            className={`icon-nav-btn ${location.pathname === '/dashboard' || location.pathname === '/login' ? 'is-active' : ''}`}
            aria-label={isAuthenticated ? 'Mon compte' : 'Connexion'}
            title={isAuthenticated ? 'Mon compte' : 'Connexion'}
          >
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8">
              <circle cx="12" cy="8" r="4" />
              <path d="M4 20c0-3.8 3.6-6 8-6s8 2.2 8 6" strokeLinecap="round" />
            </svg>
          </Link>

          <Link
            to="/panier"
            className={`icon-nav-btn cart-icon-btn ${location.pathname === '/panier' ? 'is-active' : ''}`}
            aria-label="Panier"
            title="Panier"
          >
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8">
              <path d="M6 8h12l1 12H5L6 8z" strokeLinejoin="round" />
              <path d="M9 8V6a3 3 0 0 1 6 0v2" strokeLinecap="round" />
            </svg>
            {itemCount > 0 && (
              <span key={itemCount} className="cart-badge">
                {itemCount}
              </span>
            )}
          </Link>

          <button
            type="button"
            onClick={toggleTheme}
            className="theme-toggle-btn"
            aria-label={isDark ? 'Passer en mode clair' : 'Passer en mode sombre'}
            title={isDark ? 'Passer en mode clair' : 'Passer en mode sombre'}
          >
            <span aria-hidden="true">{isDark ? '☀' : '☾'}</span>
          </button>

          <div className="nav-auth-desktop">
            {isAuthenticated ? (
              <button type="button" onClick={handleLogout} className="btn btn-secondary btn-sm">
                Déconnexion
              </button>
            ) : (
              <Link to="/register" className="btn btn-primary btn-sm">
                Inscription
              </Link>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
