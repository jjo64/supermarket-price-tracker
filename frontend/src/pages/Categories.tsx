import { useState, useEffect } from 'react';
import { Link } from 'react-router';
import { productService, type Category, type ProductSummary } from '../services/productService';
import { T } from '../tokens';

const TREND_BADGE = {
  down: { label: '▼ BAJANDO', color: '#fff', bg: T.greenStamp },
  up: { label: '▲ SUBIENDO', color: '#fff', bg: T.red },
  stable: { label: '— ESTABLE', color: T.ink, bg: '#e0dbd0' },
};

export default function Categories() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [catProducts, setCatProducts] = useState<ProductSummary[]>([]);
  const [loadingCats, setLoadingCats] = useState(true);
  const [loadingProds, setLoadingProds] = useState(false);
  const [query, setQuery] = useState('');

  // Load all categories on mount
  useEffect(() => {
    async function load() {
      try {
        const data = await productService.getCategories();
        setCategories(data);
      } catch (err) {
        console.error('Error fetching categories', err);
      } finally {
        setLoadingCats(false);
      }
    }
    load();
  }, []);

  // Load products for the active category
  useEffect(() => {
    if (!activeCategory) return;
    const active = categories.find(c => c.id === activeCategory);
    if (!active) return;
    const categoryLabel = active.label;

    async function loadProducts() {
      setLoadingProds(true);
      try {
        const data = await productService.getProducts({ category: categoryLabel, limit: 15 });
        setCatProducts(data.results);
      } catch (err) {
        console.error('Error loading products for category', err);
      } finally {
        setLoadingProds(false);
      }
    }
    loadProducts();
  }, [activeCategory, categories]);

  const active = categories.find(c => c.id === activeCategory);

  if (activeCategory && active) {
    return (
      <div style={{ backgroundColor: T.bg, minHeight: 'calc(100vh - 64px)' }}>
        <div style={{ maxWidth: 1280, margin: '0 auto', padding: '28px 32px' }}>
          <nav style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 28 }}>
            <button onClick={() => setActiveCategory(null)} style={{ background: 'none', border: 'none', fontFamily: T.fontBody, fontSize: 12, color: T.ink2, cursor: 'pointer', padding: 0 }}>Inicio</button>
            <span style={{ color: T.ink2 }}>›</span>
            <span style={{ fontFamily: T.fontBody, fontSize: 12, color: T.ink }}>{active.label}</span>
          </nav>
          <h1 style={{ fontFamily: T.fontDisplay, fontSize: 32, fontWeight: 900, color: T.ink, marginBottom: 28, borderBottom: T.border, paddingBottom: 12 }}>
            {active.label.toUpperCase()}
          </h1>

          <div style={{ display: 'flex', gap: 32 }}>
            <div style={{ flex: 1 }}>
              {loadingProds ? (
                <p style={{ fontFamily: T.fontBody, color: T.ink2 }}>Cargando productos de la categoría...</p>
              ) : catProducts.length === 0 ? (
                <p style={{ fontFamily: T.fontBody, color: T.ink2 }}>No se encontraron productos en esta categoría.</p>
              ) : (
                catProducts.map((product, idx) => (
                  <Link to={`/producto/${product.id}`} key={product.id} style={{ textDecoration: 'none', display: 'block', marginBottom: 6 }}>
                    <div style={{
                      display: 'flex', alignItems: 'center', gap: 16,
                      padding: '14px 16px', backgroundColor: T.bgWhite,
                      border: T.border,
                      borderLeft: `4px solid ${idx === 0 ? T.red : 'transparent'}`,
                    }}>
                      <div style={{ width: 52, height: 52, border: T.borderThin, overflow: 'hidden', flexShrink: 0, backgroundColor: '#f0ebe0' }}>
                        <img src={product.image} alt={product.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      </div>
                      <div style={{ flex: 1 }}>
                        <p style={{ fontFamily: T.fontDisplay, fontSize: 14, fontWeight: 700, color: T.ink }}>{product.name}</p>
                        <p style={{ fontFamily: T.fontBody, fontSize: 12, color: T.ink2 }}>{product.brand}</p>
                      </div>
                      <span style={{ fontFamily: T.fontMono, fontSize: 20, fontWeight: 700, color: idx === 0 ? T.red : T.ink }}>
                        €{product.price.toFixed(2)}
                        <span style={{ fontSize: 12, color: T.ink2, fontWeight: 400 }}>{product.unit}</span>
                      </span>
                    </div>
                  </Link>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={{ backgroundColor: T.bg, minHeight: 'calc(100vh - 64px)', paddingBottom: 80 }}>
      <div style={{ maxWidth: 1280, margin: '0 auto', padding: '40px 32px' }}>
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', marginBottom: 40, flexWrap: 'wrap', gap: 16, borderBottom: T.border, paddingBottom: 20 }}>
          <div>
            <h1 style={{ fontFamily: T.fontDisplay, fontSize: 36, fontWeight: 900, color: T.ink, letterSpacing: '-0.02em', marginBottom: 6 }}>
              Explorar por categoría
            </h1>
            <p style={{ fontFamily: T.fontBody, fontSize: 13, color: T.ink2 }}>
              Categorías de productos disponibles en el radar de precios
            </p>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 0, border: T.border, backgroundColor: T.bgWhite }}>
            <span style={{ padding: '0 14px', color: T.ink2, lineHeight: '40px', borderRight: T.borderThin }}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="square">
                <circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/>
              </svg>
            </span>
            <input value={query} onChange={e => setQuery(e.target.value)}
              placeholder="Buscar categoría..."
              style={{ border: 'none', outline: 'none', padding: '10px 14px', fontFamily: T.fontBody, fontSize: 14, color: T.ink, backgroundColor: 'transparent', width: 220 }}
            />
          </div>
        </div>

        {/* Grid */}
        {loadingCats ? (
          <p style={{ fontFamily: T.fontBody, color: T.ink2 }}>Cargando categorías...</p>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 3, marginBottom: 56 }}>
            {categories.filter(c => !query || c.label.toLowerCase().includes(query.toLowerCase())).map(cat => {
              const trend = TREND_BADGE[cat.trend] || TREND_BADGE.stable;
              return (
                <button
                  key={cat.id}
                  onClick={() => setActiveCategory(cat.id)}
                  style={{
                    position: 'relative', overflow: 'hidden',
                    border: T.border, cursor: 'pointer',
                    height: 200, textAlign: 'left', padding: 0,
                    transition: 'box-shadow 0.1s',
                  }}
                  onMouseEnter={e => (e.currentTarget.style.boxShadow = T.shadowCard)}
                  onMouseLeave={e => (e.currentTarget.style.boxShadow = 'none')}
                >
                  <div style={{ position: 'absolute', inset: 0 }}>
                    <img src={cat.image} alt={cat.label} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to top, rgba(26,26,26,0.88) 0%, rgba(26,26,26,0.3) 55%, rgba(26,26,26,0.1) 100%)' }} />
                  </div>
                  <div style={{ position: 'relative', padding: '14px 18px', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'flex-end' }}>
                    <span style={{
                      position: 'absolute', top: 12, right: 12,
                      backgroundColor: trend.bg, color: trend.color,
                      border: T.borderThin, padding: '3px 8px',
                      fontFamily: T.fontBody, fontSize: 10, fontWeight: 700, letterSpacing: '0.1em',
                    }}>{trend.label}</span>
                    <h3 style={{ fontFamily: T.fontDisplay, fontSize: 18, fontWeight: 700, color: '#fff', marginBottom: 4 }}>
                      {cat.label}
                    </h3>
                    <p style={{ fontFamily: T.fontMono, fontSize: 12, color: 'rgba(255,255,255,0.7)' }}>
                      {cat.count} productos registrados
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
