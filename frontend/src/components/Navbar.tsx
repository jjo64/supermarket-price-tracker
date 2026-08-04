import { Link, useLocation } from 'react-router';
import { T } from '../tokens';

const NAV_LINKS = [
  { to: '/buscar', label: 'BUSCAR' },
  { to: '/categorias', label: 'CATEGORÍAS' },
  { to: '/dashboard', label: 'MI PANEL' },
  { to: '/alertas', label: 'ALERTAS' },
];

export default function Navbar() {
  const location = useLocation();
  const isLoggedIn = ['/dashboard', '/alertas', '/perfil'].includes(location.pathname);

  return (
    <nav style={{
      position: 'sticky', top: 0, zIndex: 50,
      backgroundColor: T.bg,
      borderBottom: T.border,
    }}>
      <div style={{
        maxWidth: 1280, margin: '0 auto', padding: '0 32px',
        display: 'flex', alignItems: 'center', height: 64, gap: 40,
      }}>
        {/* Logo */}
        <Link to="/" style={{ textDecoration: 'none', display: 'flex', alignItems: 'baseline', gap: 2, flexShrink: 0 }}>
          <span style={{ fontFamily: T.fontDisplay, fontSize: 22, fontWeight: 900, color: T.ink, letterSpacing: '-0.01em' }}>
            CESTA
          </span>
          <span style={{ fontFamily: T.fontMono, fontSize: 22, fontWeight: 700, color: T.red, letterSpacing: '-0.02em' }}>
            RADAR
          </span>
        </Link>

        {/* Nav links */}
        <div style={{ flex: 1, display: 'flex', gap: 32, alignItems: 'center' }}>
          {NAV_LINKS.map(link => (
            <Link key={link.to} to={link.to} style={{
              fontFamily: T.fontBody,
              fontSize: 11, fontWeight: 600,
              letterSpacing: '0.12em',
              color: location.pathname === link.to ? T.ink : T.ink2,
              textDecoration: location.pathname === link.to ? 'underline' : 'none',
              textDecorationThickness: 2,
              textUnderlineOffset: 4,
              transition: 'color 0.1s',
            }}
            >
              {link.label}
            </Link>
          ))}
        </div>

        {/* Auth */}
        <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
          {isLoggedIn ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
              <Link to="/alertas" style={{ position: 'relative', textDecoration: 'none', display: 'flex', alignItems: 'center' }}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#111" strokeWidth="2" strokeLinecap="square">
                  <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
                  <path d="M13.73 21a2 2 0 0 1-3.46 0" />
                </svg>
                <span style={{
                  position: 'absolute', top: -5, right: -5,
                  backgroundColor: T.red, color: '#fff', fontSize: 9, fontWeight: 700,
                  fontFamily: T.fontMono,
                  width: 15, height: 15, display: 'flex', alignItems: 'center', justifyContent: 'center',
                  border: T.borderThin,
                }}>3</span>
              </Link>
              <Link to="/perfil" style={{ textDecoration: 'none' }}>
                <div style={{
                  width: 34, height: 34,
                  backgroundColor: T.ink, color: T.bg,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontFamily: T.fontMono, fontSize: 13, fontWeight: 700,
                  border: T.border,
                }}>S</div>
              </Link>
            </div>
          ) : (
            <>
              <Link to="/dashboard" style={{
                fontFamily: T.fontBody, fontSize: 11, fontWeight: 600, letterSpacing: '0.08em',
                color: T.ink, textDecoration: 'none',
                padding: '8px 16px',
              }}
              >
                INICIAR SESIÓN
              </Link>
              <Link to="/dashboard" style={{
                fontFamily: T.fontBody, fontSize: 11, fontWeight: 700, letterSpacing: '0.08em',
                color: '#fff', textDecoration: 'none',
                padding: '9px 20px',
                backgroundColor: T.red,
                border: T.border,
                boxShadow: T.shadowHard,
              }}
              >
                REGISTRARSE
              </Link>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}
