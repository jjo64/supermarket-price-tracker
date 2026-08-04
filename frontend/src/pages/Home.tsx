import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router';
import ProductCard from '../components/ProductCard';
import RadarBadge from '../components/RadarBadge';
import { productService, type ProductSummary } from '../services/productService';
import { T } from '../tokens';

const QUICK_CATS = [
  { label: 'Aceites y vinagres', slug: 'Aceites y vinagres' },
  { label: 'Lácteos', slug: 'Lácteos' },
  { label: 'Pan y bollería', slug: 'Pan y bollería' },
  { label: 'Carnes y aves', slug: 'Carnes y aves' },
  { label: 'Pescado y marisco', slug: 'Pescado y marisco' },
  { label: 'Arroces y pastas', slug: 'Arroces y pastas' },
];

const HOW_IT_WORKS = [
  { num: '1', title: 'Busca el producto', desc: 'En cualquier supermercado de tu zona' },
  { num: '2', title: 'Compara precios normalizados', desc: 'Precio por kg o litro para comparar igual a igual' },
  { num: '3', title: 'Activa alertas de bajada', desc: 'Te avisamos cuando baje de tu precio objetivo' },
];

export default function Home() {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [cp, setCp] = useState('28045');
  const [discounted, setDiscounted] = useState<ProductSummary[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadDeals() {
      try {
        const data = await productService.getProducts({ has_price_drop: true, limit: 3 });
        setDiscounted(data.results);
      } catch (err) {
        console.error('Error loading deals', err);
      } finally {
        setLoading(false);
      }
    }
    loadDeals();
  }, []);

  const handleSearch = () => {
    navigate(`/buscar${query.trim() ? `?q=${encodeURIComponent(query)}` : ''}`);
  };

  return (
    <div style={{ backgroundColor: T.bg }}>
      {/* HERO */}
      <section style={{
        maxWidth: 1280, margin: '0 auto',
        padding: '72px 32px 80px',
        display: 'grid',
        gridTemplateColumns: '55% 1fr',
        gap: 40,
        alignItems: 'center',
      }}>
        {/* Left column */}
        <div>
          <p style={{ ...T.labelStyle, color: T.ink2, marginBottom: 24 }}>
            Comparador de precios · España
          </p>

          <h1 style={{
            fontFamily: T.fontDisplay,
            fontSize: 'clamp(44px, 6vw, 72px)',
            fontWeight: 900,
            color: T.ink,
            lineHeight: 1.0,
            letterSpacing: '-0.02em',
            marginBottom: 28,
          }}>
            ¿Dónde está<br />
            más barato<br />
            el <span style={{ color: T.red }}>aceite?</span>
          </h1>

          <p style={{
            fontFamily: T.fontBody,
            fontSize: 16,
            color: T.ink2,
            lineHeight: 1.6,
            maxWidth: 480,
            marginBottom: 36,
          }}>
            Precios actualizados cada día en Mercadona, Carrefour, Dia, Alcampo, Aldi y más.
          </p>

          {/* Search bar */}
          <div style={{
            display: 'flex',
            border: T.border,
            backgroundColor: T.bgWhite,
            marginBottom: 16,
            boxShadow: T.shadowHard,
          }}>
            <input
              value={query}
              onChange={e => setQuery(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleSearch()}
              placeholder="Busca arroz, leche, aceite de oliva..."
              style={{
                flex: 1,
                background: 'none',
                border: 'none',
                outline: 'none',
                fontFamily: T.fontBody,
                fontSize: 15,
                color: T.ink,
                padding: '14px 18px',
              }}
            />
            <button
              onClick={handleSearch}
              style={{
                backgroundColor: T.red,
                color: '#fff',
                border: 'none',
                borderLeft: T.border,
                padding: '14px 28px',
                fontFamily: T.fontBody,
                fontSize: 11,
                fontWeight: 700,
                letterSpacing: '0.12em',
                cursor: 'pointer',
                boxShadow: 'inset -2px 0 0 #111',
                transition: 'background-color 0.1s',
              }}
              onMouseEnter={e => (e.currentTarget.style.backgroundColor = '#a00d24')}
              onMouseLeave={e => (e.currentTarget.style.backgroundColor = T.red)}
            >
              BUSCAR
            </button>
          </div>

          {/* Postal code */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 32 }}>
            <span style={{ ...T.labelStyle }}>ZONA:</span>
            <input
              value={cp}
              onChange={e => setCp(e.target.value)}
              placeholder="28045"
              maxLength={5}
              style={{
                border: T.border, backgroundColor: T.bgWhite,
                padding: '5px 10px',
                fontFamily: T.fontMono, fontSize: 14, color: T.ink,
                outline: 'none', width: 80,
              }}
            />
          </div>

          {/* Category chips */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {QUICK_CATS.map(cat => (
              <button
                key={cat.slug}
                onClick={() => navigate(`/buscar?category=${encodeURIComponent(cat.slug)}`)}
                style={{
                  padding: '6px 14px',
                  border: T.border,
                  backgroundColor: 'transparent',
                  color: T.ink,
                  fontFamily: T.fontBody,
                  fontSize: 11, fontWeight: 700,
                  letterSpacing: '0.1em',
                  cursor: 'pointer',
                  transition: 'background-color 0.1s, color 0.1s',
                }}
                onMouseEnter={e => {
                  e.currentTarget.style.backgroundColor = T.ink;
                  e.currentTarget.style.color = T.bg;
                }}
                onMouseLeave={e => {
                  e.currentTarget.style.backgroundColor = 'transparent';
                  e.currentTarget.style.color = T.ink;
                }}
              >
                {cat.label.toUpperCase()}
              </button>
            ))}
          </div>
        </div>

        {/* Right column — giant price tag */}
        <div style={{ display: 'flex', justifyContent: 'center' }}>
          <div style={{
            backgroundColor: T.bgWhite,
            border: T.border,
            boxShadow: T.shadowHardRed,
            padding: '36px 40px 32px',
            textAlign: 'center',
            position: 'relative',
          }}>
            {/* Hole punch */}
            <div style={{
              position: 'absolute', top: -16, left: '50%', transform: 'translateX(-50%)',
              width: 28, height: 28, borderRadius: '50%',
              border: T.border, backgroundColor: T.bg,
              outline: '4px solid ' + T.bg,
            }} />

            <p style={{ ...T.labelStyle, color: T.ink2, marginBottom: 12 }}>
              PRECIO MÁS BAJO ESTA SEMANA
            </p>
            <div style={{
              fontFamily: T.fontMono,
              fontSize: 'clamp(56px, 8vw, 96px)',
              fontWeight: 700,
              color: T.ink,
              lineHeight: 1,
              marginBottom: 8,
              letterSpacing: '-0.03em',
            }}>
              €3.89<span style={{ fontSize: '0.4em', color: T.ink2, verticalAlign: 'middle' }}>/L</span>
            </div>
            <div style={{
              width: '100%', height: 2, backgroundColor: T.ink, marginBottom: 14,
            }} />
            <p style={{ ...T.labelStyle, color: T.ink, fontSize: 12 }}>
              ACEITE DE OLIVA · MERCADONA
            </p>
            <div style={{ marginTop: 14 }}>
              <RadarBadge label="MÍNIMO HISTÓRICO" size="sm" />
            </div>
          </div>
        </div>
      </section>

      {/* BAJADAS DE HOY */}
      <section style={{
        backgroundColor: T.bgWhite,
        borderTop: T.border,
        padding: '64px 32px',
      }}>
        <div style={{ maxWidth: 1280, margin: '0 auto' }}>
          <div style={{ marginBottom: 36 }}>
            <p style={{ ...T.labelStyle, color: T.ink2, marginBottom: 10 }}>
              — actualizado hoy en tiempo real
            </p>
            <h2 style={{
              fontFamily: T.fontDisplay,
              fontSize: 36, fontWeight: 900, color: T.ink,
              display: 'inline-block',
              borderBottom: `3px solid ${T.red}`,
              paddingBottom: 6,
            }}>
              BAJADAS DESTACADAS
            </h2>
          </div>

          {loading ? (
            <p style={{ fontFamily: T.fontBody, color: T.ink2 }}>Cargando ofertas del día...</p>
          ) : discounted.length === 0 ? (
            <p style={{ fontFamily: T.fontBody, color: T.ink2 }}>No hay bajadas de precio significativas registradas hoy.</p>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 24 }}>
              {discounted.map(product => (
                <ProductCard
                  key={product.id}
                  id={product.id}
                  name={product.name}
                  brand={product.brand}
                  image={product.image}
                  price={product.price}
                  unit={product.unit}
                  pricePerKg={product.pricePerKg}
                  variation={product.variation}
                  isHistoricMin={product.isHistoricMin}
                  cheapestAt={product.cheapestAt}
                />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* CÓMO FUNCIONA */}
      <section style={{
        backgroundColor: T.bgDark,
        borderTop: T.border,
        padding: '72px 32px',
      }}>
        <div style={{ maxWidth: 1280, margin: '0 auto' }}>
          <h2 style={{
            fontFamily: T.fontDisplay,
            fontSize: 36, fontWeight: 900, color: '#fff',
            marginBottom: 56, letterSpacing: '-0.01em',
          }}>
            CÓMO FUNCIONA
          </h2>

          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(3, 1fr)',
            borderLeft: '1px solid #333',
          }}>
            {HOW_IT_WORKS.map((step) => (
              <div key={step.num} style={{
                padding: '0 40px 0 32px',
                borderRight: '1px solid #333',
                position: 'relative',
              }}>
                <span style={{
                  fontFamily: T.fontMono,
                  fontSize: 80, fontWeight: 700,
                  color: T.red,
                  opacity: 0.25,
                  lineHeight: 1,
                  display: 'block',
                  marginBottom: -12,
                  userSelect: 'none',
                }}>
                  {step.num}
                </span>
                <h3 style={{
                  fontFamily: T.fontDisplay,
                  fontSize: 20, fontWeight: 700, color: '#fff',
                  marginBottom: 10, position: 'relative',
                }}>
                  {step.title}
                </h3>
                <p style={{
                  fontFamily: T.fontBody,
                  fontSize: 14, color: '#999', lineHeight: 1.6,
                }}>
                  {step.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer style={{
        backgroundColor: T.bg,
        borderTop: T.border,
        padding: '40px 32px',
      }}>
        <div style={{ maxWidth: 1280, margin: '0 auto' }}>
          <p style={{
            textAlign: 'center',
            fontFamily: T.fontBody,
            fontSize: 12, color: T.ink2,
          }}>
            Precios actualizados diariamente. Sin afiliación con ninguna cadena.
          </p>
        </div>
      </footer>
    </div>
  );
}
