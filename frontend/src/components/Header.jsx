import { Link, useNavigate } from 'react-router-dom';
import { ShoppingBag, Menu, Sun, Moon, User, Search, X } from 'lucide-react';
import { useState } from 'react';
import { useAppStore, useCartTotals } from '../store/useStore';

export default function Header() {
  const { theme, toggleTheme, country, setCountry, currency, openCart, user, logout } = useAppStore();
  const { count } = useCartTotals();
  const [menuOpen, setMenuOpen] = useState(false);
  const navigate = useNavigate();

  return (
    <header className="sticky top-0 z-40 backdrop-blur-xl bg-[var(--bg)]/85 border-b" style={{ borderColor: 'var(--border-color)' }} data-testid="site-header">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between h-16">
        {/* Logo */}
        <Link to="/" className="flex items-center gap-2 font-display text-2xl tracking-tight" data-testid="logo-link">
          <span style={{ color: 'var(--text-primary)' }}>NEWME</span>
          <span style={{ color: 'var(--primary)' }}>·</span>
          <span style={{ color: 'var(--text-primary)' }}>CAPS</span>
        </Link>

        {/* Desktop nav */}
        <nav className="hidden md:flex items-center gap-8 text-sm uppercase tracking-widest font-medium">
          <Link to="/" className="hover:opacity-70 transition-opacity" data-testid="nav-home">Inicio</Link>
          <Link to="/catalogo" className="hover:opacity-70 transition-opacity" data-testid="nav-catalog">Catálogo</Link>
          <Link to="/rastreo" className="hover:opacity-70 transition-opacity" data-testid="nav-tracking">Rastreo</Link>
          {user?.is_admin && (
            <Link to="/admin" className="hover:opacity-70 transition-opacity" style={{ color: 'var(--primary)' }} data-testid="nav-admin">Admin</Link>
          )}
        </nav>

        {/* Actions */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Country selector */}
          <select
            value={country}
            onChange={(e) => setCountry(e.target.value)}
            className="hidden sm:block text-xs uppercase tracking-widest bg-transparent border rounded-sm px-2 py-1.5 font-bold cursor-pointer"
            style={{ borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
            data-testid="country-selector"
          >
            <option value="Mexico">🇲🇽 MX · MXN</option>
            <option value="USA">🇺🇸 US · USD</option>
          </select>

          <button onClick={toggleTheme} className="p-2 hover:opacity-70 transition-opacity" aria-label="toggle-theme" data-testid="theme-toggle">
            {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
          </button>

          {user ? (
            <button onClick={() => { logout(); navigate('/'); }} className="hidden sm:flex items-center gap-1 text-xs uppercase tracking-widest font-bold hover:opacity-70" data-testid="logout-btn">
              <User size={16} /> {user.name?.split(' ')[0] || 'Logout'}
            </button>
          ) : (
            <Link to="/auth" className="hidden sm:flex items-center gap-1 text-xs uppercase tracking-widest font-bold hover:opacity-70" data-testid="login-link">
              <User size={16} /> Cuenta
            </Link>
          )}

          <button onClick={openCart} className="relative p-2 hover:opacity-70 transition-opacity" aria-label="open-cart" data-testid="open-cart-btn">
            <ShoppingBag size={20} />
            {count > 0 && (
              <span className="absolute -top-0.5 -right-0.5 text-[10px] font-bold rounded-full w-5 h-5 flex items-center justify-center" style={{ background: 'var(--primary)', color: '#000' }} data-testid="cart-count">
                {count}
              </span>
            )}
          </button>

          <button className="md:hidden p-2" onClick={() => setMenuOpen(!menuOpen)} aria-label="menu-toggle" data-testid="mobile-menu-toggle">
            {menuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      {menuOpen && (
        <div className="md:hidden border-t" style={{ borderColor: 'var(--border-color)' }}>
          <div className="px-4 py-4 flex flex-col gap-3 text-sm uppercase tracking-widest font-medium">
            <Link to="/" onClick={() => setMenuOpen(false)} data-testid="mnav-home">Inicio</Link>
            <Link to="/catalogo" onClick={() => setMenuOpen(false)} data-testid="mnav-catalog">Catálogo</Link>
            <Link to="/rastreo" onClick={() => setMenuOpen(false)} data-testid="mnav-tracking">Rastreo</Link>
            {user?.is_admin && <Link to="/admin" onClick={() => setMenuOpen(false)} style={{ color: 'var(--primary)' }} data-testid="mnav-admin">Admin</Link>}
            {!user && <Link to="/auth" onClick={() => setMenuOpen(false)} data-testid="mnav-login">Iniciar Sesión</Link>}
            <select
              value={country}
              onChange={(e) => setCountry(e.target.value)}
              className="text-xs uppercase tracking-widest bg-transparent border rounded-sm px-2 py-1.5 font-bold w-fit"
              style={{ borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
              data-testid="mobile-country-selector"
            >
              <option value="Mexico">🇲🇽 MX · MXN</option>
              <option value="USA">🇺🇸 US · USD</option>
            </select>
          </div>
        </div>
      )}
    </header>
  );
}
