import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import RadarBadge from '../components/RadarBadge';
import ProductCard from '../components/ProductCard';
import { productService, type ProductDetail as IProductDetail, type ProductSummary } from '../services/productService';
import AlertModal from '../components/AlertModal';
import { T } from '../tokens';

const LINE_COLORS: Record<string, string> = {
  mercadona: '#2B5C2B', carrefour: '#004A97', dia: '#C8102E', alcampo: '#E87722', aldi: '#888', lidl: '#1F2937'
};

export default function ProductDetail() {
  const { id } = useParams<{ id: string }>();
  
  const [product, setProduct] = useState<IProductDetail | null>(null);
  const [related, setRelated] = useState<ProductSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [alertOpen, setAlertOpen] = useState(false);
  const [alertTarget, setAlertTarget] = useState(0);

  useEffect(() => {
    if (!id) return;
    const productId = id;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const detail = await productService.getProductDetail(productId);
        setProduct(detail);
        setAlertTarget(detail.cheapestPrice * 0.92);

        // Fetch related products in the same category
        const relData = await productService.getProducts({ category: detail.category, limit: 5 });
        setRelated(relData.results.filter(p => p.id !== detail.id).slice(0, 4));
      } catch (err: any) {
        setError(err.message || 'Error cargando detalle del producto');
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [id]);

  const sectionTitle = (title: string) => (
    <h2 style={{ fontFamily: T.fontDisplay, fontSize: 22, fontWeight: 900, color: T.ink, marginBottom: 24, borderBottom: `2px solid ${T.ink}`, paddingBottom: 10 }}>
      {title}
    </h2>
  );

  if (loading) {
    return (
      <div style={{ backgroundColor: T.bg, minHeight: 'calc(100vh - 64px)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <p style={{ fontFamily: T.fontBody, color: T.ink2 }}>Cargando detalles del producto...</p>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div style={{ backgroundColor: T.bg, minHeight: 'calc(100vh - 64px)', padding: 40 }}>
        <div style={{ padding: '20px', backgroundColor: '#fff', border: T.border, color: T.red }}>
          {error || 'El producto no pudo ser cargado.'}
        </div>
        <Link to="/" style={{ display: 'block', marginTop: 20, color: T.ink, fontWeight: 700 }}>← Volver al inicio</Link>
      </div>
    );
  }

  return (
    <div style={{ backgroundColor: T.bg, minHeight: 'calc(100vh - 64px)', paddingBottom: 80 }}>
      {alertOpen && <AlertModal product={{ ...product, price: product.cheapestPrice }} onClose={() => setAlertOpen(false)} />}

      <div style={{ maxWidth: 1280, margin: '0 auto', padding: '0 32px' }}>
        {/* Breadcrumb */}
        <nav style={{ padding: '20px 0', display: 'flex', gap: 8, alignItems: 'center' }}>
          <Link to="/" style={{ fontFamily: T.fontBody, fontSize: 12, color: T.ink2, textDecoration: 'none' }}>Inicio</Link>
          <span style={{ color: T.ink2 }}>›</span>
          <Link to={`/buscar?category=${encodeURIComponent(product.category)}`} style={{ fontFamily: T.fontBody, fontSize: 12, color: T.ink2, textDecoration: 'none' }}>{product.category}</Link>
          <span style={{ color: T.ink2 }}>›</span>
          <span style={{ fontFamily: T.fontBody, fontSize: 12, color: T.ink }}>{product.name}</span>
        </nav>

        {/* Hero */}
        <div style={{
          display: 'grid', gridTemplateColumns: '220px 1fr',
          gap: 48, padding: '24px 0 48px', alignItems: 'start',
          borderBottom: T.border, marginBottom: 48,
        }}>
          <div style={{
            width: 220, height: 220, border: T.border,
            overflow: 'hidden', backgroundColor: '#f0ebe0',
            boxShadow: T.shadowHardRed,
          }}>
            <img src={product.image} alt={product.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          </div>

          <div>
            <p style={{ ...T.labelStyle, color: T.ink2, marginBottom: 8 }}>{product.brand}</p>
            <h1 style={{
              fontFamily: T.fontDisplay, fontSize: 36, fontWeight: 900, color: T.ink,
              letterSpacing: '-0.02em', lineHeight: 1.1, marginBottom: 20,
            }}>{product.name}</h1>

            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, border: T.border, padding: '6px 14px', marginBottom: 24 }}>
              <span style={{ fontFamily: T.fontBody, fontSize: 12, color: T.ink2 }}>Precio por</span>
              <span style={{ fontFamily: T.fontMono, fontSize: 13, fontWeight: 700, color: T.ink }}>
                {product.unit === '/L' ? 'LITRO' : product.unit === '/kg' ? 'KG' : 'UNIDAD'}
              </span>
            </div>

            <div style={{ marginBottom: 12 }}>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 12, marginBottom: 6 }}>
                <span style={{ fontFamily: T.fontMono, fontSize: 56, fontWeight: 700, color: T.red, lineHeight: 1 }}>
                  €{product.cheapestPrice.toFixed(2)}
                </span>
                <span style={{ fontFamily: T.fontMono, fontSize: 22, color: T.ink2 }}>{product.unit}</span>
              </div>
              <p style={{ fontFamily: T.fontBody, fontSize: 14, color: T.ink2, marginBottom: 12 }}>
                {product.cheapestMarket.toUpperCase()} · Disponible en tu zona (28045)
              </p>
              {product.isHistoricMin && <RadarBadge label="MÍNIMO HISTÓRICO DETECTADO" size="md" />}
            </div>

            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginTop: 28 }}>
              <button onClick={() => setAlertOpen(true)} style={{
                display: 'inline-flex', alignItems: 'center', gap: 10,
                backgroundColor: T.red, color: '#fff', border: T.border,
                padding: '12px 24px', fontFamily: T.fontBody, fontSize: 11, fontWeight: 700,
                letterSpacing: '0.1em', cursor: 'pointer',
                boxShadow: T.shadowHard,
              }}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="square">
                  <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" /><path d="M13.73 21a2 2 0 0 1-3.46 0" />
                </svg>
                CREAR ALERTA DE PRECIO
              </button>
            </div>
          </div>
        </div>

        {/* Comparison table */}
        <section style={{ marginBottom: 56 }}>
          {sectionTitle('Precio hoy en cada cadena')}
          <div style={{ border: T.border, overflow: 'hidden', backgroundColor: T.bgWhite }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ borderBottom: T.border, backgroundColor: T.bg }}>
                  {['Supermercado', 'Precio total', 'Precio unitario', 'Variación 7 días', 'Estado', 'Enlace'].map(h => (
                    <th key={h} style={{ padding: '12px 20px', textAlign: 'left', ...T.labelStyle }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {product.prices.map((p) => {
                  const isWinner = p.supermarket_id === product.cheapestMarket;
                  return (
                    <tr key={p.supermarket_id} style={{
                      borderBottom: T.borderThin,
                      backgroundColor: isWinner ? '#fff8f0' : T.bgWhite,
                    }}
                    >
                      <td style={{ padding: '14px 20px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <span style={{ fontFamily: T.fontBody, fontSize: 14, fontWeight: 600, color: T.ink }}>
                            {p.name}
                          </span>
                          {isWinner && <RadarBadge size="sm" label="MÁS BARATO" />}
                        </div>
                      </td>
                      <td style={{ padding: '14px 20px' }}>
                        <span style={{ fontFamily: T.fontMono, fontSize: 16, fontWeight: 700, color: isWinner ? T.red : T.ink }}>
                          €{p.price.toFixed(2)}
                        </span>
                      </td>
                      <td style={{ padding: '14px 20px' }}>
                        <span style={{ fontFamily: T.fontMono, fontSize: 14, color: T.ink2 }}>
                          {p.price_per_unit ? `€${p.price_per_unit.toFixed(2)}/${p.unit_name || 'ud'}` : '—'}
                        </span>
                      </td>
                      <td style={{ padding: '14px 20px' }}>
                        <span style={{ fontFamily: T.fontMono, fontSize: 13, fontWeight: 700, color: p.sevenDayChange < 0 ? T.greenStamp : p.sevenDayChange > 0 ? T.red : T.ink2 }}>
                          {p.sevenDayChange < 0 ? '▼' : p.sevenDayChange > 0 ? '▲' : '—'} {p.sevenDayChange !== 0 ? `${Math.abs(p.sevenDayChange)}%` : ''}
                        </span>
                      </td>
                      <td style={{ padding: '14px 20px' }}>
                        <span style={{ fontFamily: T.fontMono, fontSize: 14, color: p.inZone ? T.greenStamp : T.ink2 }}>
                          {p.inZone ? '✓ Disponible' : '✗ Sin stock'}
                        </span>
                      </td>
                      <td style={{ padding: '14px 20px' }}>
                        {p.product_url ? (
                          <a href={p.product_url} target="_blank" rel="noopener noreferrer" style={{
                            border: T.border, background: 'none', padding: '4px 10px',
                            fontFamily: T.fontBody, fontSize: 11, color: T.ink, cursor: 'pointer', textDecoration: 'none', display: 'inline-block'
                          }}>VER TIENDA ↗</a>
                        ) : '—'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        {/* Chart */}
        <section style={{ marginBottom: 56 }}>
          {sectionTitle('Evolución del precio')}
          <div style={{ border: T.border, backgroundColor: T.bgWhite, padding: '28px' }}>
            <ResponsiveContainer width="100%" height={260}>
              <LineChart data={product.history} margin={{ top: 4, right: 20, bottom: 4, left: 0 }}>
                <CartesianGrid strokeDasharray="2 2" stroke="#e0dbd0" />
                <XAxis dataKey="month" tick={{ fontFamily: T.fontBody, fontSize: 11, fill: T.ink2 }} axisLine={{ stroke: T.ink }} tickLine={false} />
                <YAxis domain={['auto', 'auto']} tickFormatter={v => `€${v}`}
                  tick={{ fontFamily: T.fontMono, fontSize: 11, fill: T.ink2 }}
                  axisLine={{ stroke: T.ink }} tickLine={false} />
                <Tooltip
                  contentStyle={{ backgroundColor: T.bgWhite, border: `2px solid ${T.ink}`, fontFamily: T.fontBody }}
                  labelStyle={{ color: T.ink2, fontSize: 12 }}
                  formatter={(value: any) => [`€${Number(value).toFixed(2)}`, '']}
                />
                <Legend wrapperStyle={{ fontFamily: T.fontBody, fontSize: 12 }}
                  formatter={v => v.toUpperCase()} />
                {Object.keys(LINE_COLORS).map(market => (
                  product.history.some(h => h[market] !== undefined) && (
                    <Line key={market} type="monotone" dataKey={market}
                      stroke={LINE_COLORS[market]} strokeWidth={2}
                      dot={{ fill: LINE_COLORS[market], r: 3 }}
                      activeDot={{ r: 5 }} />
                  )
                ))}
              </LineChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Alert config */}
        <section style={{ marginBottom: 56 }}>
          {sectionTitle('Configura tu alerta')}
          <div style={{
            border: T.border, backgroundColor: T.bgWhite,
            padding: '28px', display: 'grid',
            gridTemplateColumns: '1fr auto', gap: 32, alignItems: 'center',
          }}>
            <div>
              <p style={{ fontFamily: T.fontBody, fontSize: 13, color: T.ink2, marginBottom: 16 }}>
                Avísame cuando el precio baje de:
              </p>
              <input type="range" min={product.cheapestPrice * 0.7} max={product.cheapestPrice} step={0.05}
                value={alertTarget} onChange={e => setAlertTarget(Number(e.target.value))}
                style={{ width: '100%', maxWidth: 400, accentColor: T.red, marginBottom: 12 }} />
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
                <span style={{ fontFamily: T.fontMono, fontSize: 36, fontWeight: 700, color: T.red }}>
                  €{alertTarget.toFixed(2)}
                </span>
                <span style={{ fontFamily: T.fontMono, fontSize: 16, color: T.ink2 }}>{product.unit}</span>
              </div>
            </div>
            <button onClick={() => setAlertOpen(true)} style={{
              backgroundColor: T.red, color: '#fff', border: T.border,
              padding: '14px 28px', fontFamily: T.fontBody, fontSize: 11, fontWeight: 700,
              letterSpacing: '0.1em', cursor: 'pointer', boxShadow: T.shadowHard,
              whiteSpace: 'nowrap',
            }}>GUARDAR ALERTA</button>
          </div>
        </section>

        {/* Related */}
        {related.length > 0 && (
          <section>
            {sectionTitle('Productos relacionados')}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: 20 }}>
              {related.map(p => (
                <ProductCard key={p.id} id={p.id} name={p.name} brand={p.brand} image={p.image}
                  price={p.price} unit={p.unit}
                  variation={p.variation} isHistoricMin={p.isHistoricMin} />
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
