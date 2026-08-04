import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import RadarBadge from '../components/RadarBadge';
import ProductCard from '../components/ProductCard';
import { useProducts } from '../hooks/useProducts';
import { T } from '../tokens';

const SORT_OPTIONS = [
  { id: 'price', label: 'Precio más bajo' },
  { id: 'price_kg', label: 'Precio/kg más bajo' },
  { id: 'variation', label: 'Mayor bajada reciente' },
];

const SUPERMARKETS = [
  { id: 'mercadona', name: 'Mercadona' },
  { id: 'carrefour', name: 'Carrefour' },
  { id: 'dia', name: 'Dia' },
  { id: 'alcampo', name: 'Alcampo' },
];

export default function Search() {
  const [searchParams, setSearchParams] = useSearchParams();
  const q = searchParams.get('q') || '';
  const category = searchParams.get('category') || '';
  
  const [selectedMarket, setSelectedMarket] = useState<string>('');
  const [sortBy, setSortBy] = useState('price');
  const [maxPrice, setMaxPrice] = useState(15);
  const [view, setView] = useState<'list' | 'cards'>('list');

  const { products, loading, error, updateParams } = useProducts({
    q,
    category,
    supermarket: selectedMarket || undefined,
    max_price: maxPrice,
    sort: sortBy,
    limit: 30,
  });

  // Sync state with URL params
  useEffect(() => {
    updateParams({ q, category });
  }, [q, category, updateParams]);

  const handleCategoryClear = () => {
    setSearchParams(prev => {
      prev.delete('category');
      return prev;
    });
  };

  const sidebarLabel: React.CSSProperties = { ...T.labelStyle, marginBottom: 12, display: 'block' };

  return (
    <div style={{ backgroundColor: T.bg, minHeight: 'calc(100vh - 64px)', display: 'flex' }}>
      {/* Sidebar */}
      <aside style={{
        width: 280, flexShrink: 0,
        borderRight: T.border,
        padding: '28px 20px',
        position: 'sticky', top: 64, height: 'calc(100vh - 64px)', overflowY: 'auto',
        backgroundColor: T.bgWhite,
      }}>
        <h2 style={{ fontFamily: T.fontDisplay, fontSize: 18, fontWeight: 900, color: T.ink, marginBottom: 28 }}>
          Filtrar resultados
        </h2>

        {/* Supermercados */}
        <div style={{ marginBottom: 28, paddingBottom: 28, borderBottom: T.borderThin }}>
          <span style={sidebarLabel}>Supermercado</span>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer' }}>
              <input type="radio" checked={selectedMarket === ''} onChange={() => { setSelectedMarket(''); updateParams({ supermarket: undefined }); }} name="supermarket" />
              <span style={{ fontFamily: T.fontBody, fontSize: 13, color: T.ink }}>Todos</span>
            </label>
            {SUPERMARKETS.map(m => (
              <label key={m.id} style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer' }}>
                <input
                  type="radio"
                  name="supermarket"
                  checked={selectedMarket === m.id}
                  onChange={() => { setSelectedMarket(m.id); updateParams({ supermarket: m.id }); }}
                />
                <span style={{ fontFamily: T.fontBody, fontSize: 13, color: T.ink }}>{m.name}</span>
              </label>
            ))}
          </div>
        </div>

        {/* Ordenar */}
        <div style={{ marginBottom: 28, paddingBottom: 28, borderBottom: T.borderThin }}>
          <span style={sidebarLabel}>Ordenar por</span>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {SORT_OPTIONS.map(opt => (
              <label key={opt.id} onClick={() => { setSortBy(opt.id); updateParams({ sort: opt.id }); }} style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer' }}>
                <div style={{
                  width: 16, height: 16, border: T.border, flexShrink: 0,
                  backgroundColor: sortBy === opt.id ? T.ink : 'transparent',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}>
                  {sortBy === opt.id && <div style={{ width: 6, height: 6, backgroundColor: T.bg }} />}
                </div>
                <span style={{ fontFamily: T.fontBody, fontSize: 13, color: T.ink }}>{opt.label}</span>
              </label>
            ))}
          </div>
        </div>

        {/* Precio máx */}
        <div style={{ marginBottom: 28, paddingBottom: 28, borderBottom: T.borderThin }}>
          <span style={sidebarLabel}>Precio máximo</span>
          <input type="range" min={1} max={30} step={0.5} value={maxPrice}
            onChange={e => { setMaxPrice(Number(e.target.value)); updateParams({ max_price: Number(e.target.value) }); }}
            style={{ width: '100%', accentColor: T.red }} />
          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 6 }}>
            <span style={{ fontFamily: T.fontMono, fontSize: 12, color: T.ink2 }}>€1</span>
            <span style={{ fontFamily: T.fontMono, fontSize: 12, fontWeight: 700, color: T.red }}>€{maxPrice.toFixed(2)}</span>
          </div>
        </div>
      </aside>

      {/* Main */}
      <main style={{ flex: 1, padding: '28px 32px', minWidth: 0, backgroundColor: T.bg }}>
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24, flexWrap: 'wrap', gap: 12 }}>
          <div>
            <h1 style={{ fontFamily: T.fontDisplay, fontSize: 24, fontWeight: 900, color: T.ink }}>
              {loading ? 'Buscando...' : `${products.length} resultados`} {q && <>para <span style={{ color: T.red }}>&ldquo;{q}&rdquo;</span></>}
            </h1>
            {category && (
              <span style={{
                display: 'inline-flex', alignItems: 'center', gap: 6,
                backgroundColor: T.ink, color: T.bg, padding: '2px 8px',
                fontFamily: T.fontBody, fontSize: 11, fontWeight: 600, marginTop: 4
              }}>
                CATEGORÍA: {category.toUpperCase()}
                <button onClick={handleCategoryClear} style={{ border: 'none', background: 'none', color: T.red, cursor: 'pointer', fontWeight: 700, paddingLeft: 4 }}>×</button>
              </span>
            )}
          </div>
          <div style={{ display: 'flex', gap: 0, border: T.border }}>
            {(['list', 'cards'] as const).map(v => (
              <button key={v} onClick={() => setView(v)} style={{
                padding: '6px 16px', border: 'none', cursor: 'pointer',
                borderRight: v === 'list' ? T.border : 'none',
                backgroundColor: view === v ? T.ink : 'transparent',
                color: view === v ? T.bg : T.ink,
                fontFamily: T.fontBody, fontSize: 11, fontWeight: 700, letterSpacing: '0.08em',
              }}>
                {v === 'list' ? 'LISTA' : 'TARJETAS'}
              </button>
            ))}
          </div>
        </div>

        {/* Error message */}
        {error && (
          <div style={{ padding: '20px', backgroundColor: '#fff', border: T.border, color: T.red, marginBottom: 20 }}>
            {error}
          </div>
        )}

        {/* Results */}
        {loading ? (
          <p style={{ fontFamily: T.fontBody, color: T.ink2 }}>Cargando catálogo...</p>
        ) : products.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '80px 24px' }}>
            <p style={{ fontFamily: T.fontDisplay, fontSize: 22, fontWeight: 700, color: T.ink, marginBottom: 8 }}>
              Sin resultados
            </p>
            <p style={{ fontFamily: T.fontBody, fontSize: 14, color: T.ink2 }}>
              Prueba con otra palabra clave, categoría o ajusta el precio máximo.
            </p>
          </div>
        ) : view === 'list' ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            {/* Header row */}
            <div style={{
              display: 'grid', gridTemplateColumns: '72px 1fr 130px 1fr 180px 44px',
              gap: 16, padding: '8px 16px', borderBottom: T.border,
            }}>
              {['', 'Producto', 'Precio/kg o L', 'Comparativa', 'Más barato', ''].map((h, i) => (
                <span key={i} style={T.labelStyle}>{h}</span>
              ))}
            </div>

            {products.map((product) => {
              return (
                <Link to={`/producto/${product.id}`} key={product.id} style={{ textDecoration: 'none' }}>
                  <div style={{
                    display: 'grid', gridTemplateColumns: '72px 1fr 130px 1fr 180px 44px',
                    gap: 16, padding: '14px 16px',
                    backgroundColor: T.bgWhite,
                    border: T.border,
                    marginBottom: 6,
                    alignItems: 'center',
                    transition: 'box-shadow 0.1s',
                  }}
                    onMouseEnter={e => (e.currentTarget.style.boxShadow = T.shadowCard)}
                    onMouseLeave={e => (e.currentTarget.style.boxShadow = 'none')}
                  >
                    <div style={{ width: 64, height: 64, border: T.borderThin, overflow: 'hidden', backgroundColor: '#f0ebe0' }}>
                      <img src={product.image} alt={product.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    </div>
                    <div>
                      <p style={{ fontFamily: T.fontDisplay, fontSize: 15, fontWeight: 700, color: T.ink, marginBottom: 2 }}>{product.name}</p>
                      <p style={{ fontFamily: T.fontBody, fontSize: 11, color: T.ink2 }}>{product.brand}</p>
                    </div>
                    <div>
                      <span style={{ fontFamily: T.fontMono, fontSize: 20, fontWeight: 700, color: T.ink }}>
                        €{product.price.toFixed(2)}
                      </span>
                      <span style={{ fontFamily: T.fontBody, fontSize: 11, color: T.ink2, display: 'block' }}>{product.unit}</span>
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                      {Object.entries(product.prices).map(([m, price]) => (
                        <span key={m} style={{
                          padding: '3px 8px', border: T.borderThin,
                          backgroundColor: T.bg,
                          fontFamily: T.fontMono, fontSize: 12, color: T.ink,
                        }}>
                          {m.slice(0, 3).toUpperCase()} €{price.toFixed(2)}
                        </span>
                      ))}
                    </div>
                    <div>
                      {product.isHistoricMin ? (
                        <RadarBadge size="sm" label="MÁS BARATO" />
                      ) : (
                        <span style={{ fontFamily: T.fontBody, fontSize: 12, color: T.ink2 }}>{product.cheapestAt}</span>
                      )}
                    </div>
                    <button onClick={e => e.preventDefault()} style={{
                      background: 'none', border: T.border, cursor: 'pointer', padding: 6, color: T.ink,
                    }}>
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="square">
                        <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
                        <path d="M13.73 21a2 2 0 0 1-3.46 0" />
                      </svg>
                    </button>
                  </div>
                </Link>
              );
            })}
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: 20 }}>
            {products.map(product => (
              <ProductCard
                key={product.id}
                id={product.id}
                name={product.name}
                brand={product.brand}
                image={product.image}
                price={product.price}
                unit={product.unit}
                variation={product.variation}
                isHistoricMin={product.isHistoricMin}
                cheapestAt={product.cheapestAt}
              />
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
