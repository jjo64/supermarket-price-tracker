import { useState, useEffect } from 'react';
import { Link } from 'react-router';
import RadarBadge from '../components/RadarBadge';
import ProductCard from '../components/ProductCard';
import { productService, type ProductSummary, type Stats } from '../services/productService';
import { alertService, type Alert } from '../services/alertService';
import { T } from '../tokens';

const sectionTitle = (title: string) => (
  <h2 style={{ fontFamily: T.fontDisplay, fontSize: 22, fontWeight: 900, color: T.ink, borderBottom: T.border, paddingBottom: 10, marginBottom: 20 }}>
    {title}
  </h2>
);

export default function Dashboard() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [tracked, setTracked] = useState<ProductSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [seenAlerts, setSeenAlerts] = useState<string[]>([]);

  useEffect(() => {
    async function loadDashboard() {
      try {
        const [statsData, alertsData, productsData] = await Promise.all([
          productService.getStats(),
          alertService.getAlerts(),
          productService.getProducts({ limit: 8 }),
        ]);
        
        setStats(statsData);
        setAlerts(alertsData);
        setTracked(productsData.results);
      } catch (err) {
        console.error('Error loading dashboard data', err);
      } finally {
        setLoading(false);
      }
    }
    loadDashboard();
  }, []);

  const triggeredAlerts = alerts.filter(a => a.status === 'triggered' || a.status === 'below');
  const activeAlerts = alerts;

  if (loading) {
    return (
      <div style={{ backgroundColor: T.bg, minHeight: 'calc(100vh - 64px)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <p style={{ fontFamily: T.fontBody, color: T.ink2 }}>Cargando panel...</p>
      </div>
    );
  }

  return (
    <div style={{ backgroundColor: T.bg, minHeight: 'calc(100vh - 64px)', paddingBottom: 80 }}>
      <div style={{ maxWidth: 1280, margin: '0 auto', padding: '48px 32px' }}>
        {/* Greeting */}
        <div style={{ marginBottom: 48, borderBottom: T.border, paddingBottom: 28 }}>
          <p style={{ ...T.labelStyle, color: T.ink2, marginBottom: 10 }}>Panel de usuario</p>
          <h1 style={{ fontFamily: T.fontDisplay, fontSize: 40, fontWeight: 900, color: T.ink, letterSpacing: '-0.02em', marginBottom: 8 }}>
            Buenos días, Sara.
          </h1>
          <p style={{ fontFamily: T.fontBody, fontSize: 15, color: T.ink2 }}>
            Hay <span style={{ fontFamily: T.fontMono, color: T.red, fontWeight: 700 }}>{stats?.active_alerts || 0} alertas activas</span> configuradas.
          </p>
        </div>

        {/* Metrics */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 3, marginBottom: 56 }}>
          {[
            { label: 'Alertas activas', value: stats?.active_alerts || 0, sub: `${stats?.below_target || 0} por debajo del objetivo` },
            { label: 'Bajadas registradas', value: stats?.price_drops_month || 0, sub: 'En los últimos 30 días' },
            { label: 'En seguimiento', value: tracked.length, sub: 'Catálogo de muestra rápida' },
          ].map(m => (
            <div key={m.label} style={{ backgroundColor: T.bgWhite, border: T.border, padding: '28px', boxShadow: T.shadowCard }}>
              <p style={{ ...T.labelStyle, color: T.ink2, marginBottom: 12 }}>{m.label}</p>
              <p style={{ fontFamily: T.fontMono, fontSize: 48, fontWeight: 700, color: T.ink, lineHeight: 1, marginBottom: 8 }}>{m.value}</p>
              <p style={{ fontFamily: T.fontBody, fontSize: 13, color: T.ink2 }}>{m.sub}</p>
            </div>
          ))}
        </div>

        {/* Triggered alerts */}
        <section style={{ marginBottom: 56 }}>
          <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 20 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <h2 style={{ fontFamily: T.fontDisplay, fontSize: 22, fontWeight: 900, color: T.ink }}>
                Alertas disparadas
              </h2>
              <span style={{
                backgroundColor: T.red, color: '#fff', border: T.borderThin,
                padding: '1px 8px', fontFamily: T.fontMono, fontSize: 12, fontWeight: 700,
              }}>{triggeredAlerts.length}</span>
            </div>
            <Link to="/alertas" style={{
              fontFamily: T.fontBody, fontSize: 11, fontWeight: 700, letterSpacing: '0.08em',
              color: T.ink, textDecoration: 'none', border: T.border, padding: '6px 14px',
            }}>VER TODAS →</Link>
          </div>
          <div style={{ borderTop: T.border }}>
            {triggeredAlerts.length === 0 ? (
              <div style={{ padding: '24px', backgroundColor: T.bgWhite, borderBottom: T.border, fontFamily: T.fontBody, color: T.ink2 }}>
                Ninguna de tus alertas está por debajo del precio objetivo hoy.
              </div>
            ) : (
              triggeredAlerts.map(alert => {
                const isSeen = seenAlerts.includes(alert.id);
                return (
                  <div key={alert.id} style={{
                    display: 'flex', alignItems: 'center', gap: 16,
                    padding: '16px 20px', backgroundColor: !isSeen ? '#fffaf5' : T.bgWhite,
                    borderBottom: T.border,
                    borderLeft: `4px solid ${!isSeen ? T.red : 'transparent'}`,
                  }}>
                    <div style={{ flex: 1 }}>
                      <p style={{ fontFamily: T.fontBody, fontSize: 14, color: T.ink }}>
                        <strong style={{ fontFamily: T.fontDisplay }}>{alert.product_name}</strong>{' '}bajó a{' '}
                        <span style={{ fontFamily: T.fontMono, color: T.red, fontWeight: 700 }}>€{alert.current.toFixed(2)}{alert.unit}</span>{' '}
                        en <strong>{alert.market.toUpperCase()}</strong>
                      </p>
                      <p style={{ fontFamily: T.fontBody, fontSize: 12, color: T.ink2, marginTop: 2 }}>Creada el {alert.created}</p>
                    </div>
                    <span style={{
                      ...T.labelStyle,
                      color: !isSeen ? '#fff' : T.ink2,
                      backgroundColor: !isSeen ? T.red : '#e0dbd0',
                      border: T.borderThin,
                      padding: '3px 10px',
                    }}>{!isSeen ? 'NUEVA BAJADA' : 'VISTO'}</span>
                    <Link to={`/producto/${alert.product_id}`} style={{
                      fontFamily: T.fontBody, fontSize: 11, fontWeight: 700, letterSpacing: '0.06em',
                      color: T.ink, textDecoration: 'none', border: T.border, padding: '5px 12px',
                    }} onClick={() => setSeenAlerts(p => [...p, alert.id])}>
                      VER COMPARATIVA
                    </Link>
                  </div>
                );
              })
            )}
          </div>
        </section>

        {/* Active alerts table */}
        <section style={{ marginBottom: 56 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
            {sectionTitle('Mis alertas activas')}
            <Link to="/buscar" style={{
              backgroundColor: T.red, color: '#fff', border: T.border,
              padding: '8px 16px', fontFamily: T.fontBody, fontSize: 11,
              fontWeight: 700, letterSpacing: '0.08em', cursor: 'pointer',
              boxShadow: T.shadowHard, textDecoration: 'none'
            }}>+ NUEVA ALERTA</Link>
          </div>
          <div style={{ border: T.border, backgroundColor: T.bgWhite, overflow: 'hidden' }}>
            {activeAlerts.length === 0 ? (
              <div style={{ padding: '24px', fontFamily: T.fontBody, color: T.ink2, textAlign: 'center' }}>
                No tienes ninguna alerta configurada. Busca un producto para añadir alertas.
              </div>
            ) : (
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ borderBottom: T.border, backgroundColor: T.bg }}>
                    {['Producto', 'Mi objetivo', 'Precio actual', 'Supermercado', 'Estado', ''].map(h => (
                      <th key={h} style={{ padding: '12px 20px', textAlign: 'left', ...T.labelStyle }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {activeAlerts.map(alert => (
                    <tr key={alert.id} style={{ borderBottom: T.borderThin }}
                      onMouseEnter={e => (e.currentTarget.style.backgroundColor = '#f9f5ed')}
                      onMouseLeave={e => (e.currentTarget.style.backgroundColor = 'transparent')}
                    >
                      <td style={{ padding: '14px 20px' }}>
                        <p style={{ fontFamily: T.fontBody, fontSize: 13, fontWeight: 600, color: T.ink }}>{alert.product_name}</p>
                      </td>
                      <td style={{ padding: '14px 20px' }}>
                        <span style={{ fontFamily: T.fontMono, fontSize: 14, color: T.ink2 }}>€{alert.target.toFixed(2)}{alert.unit}</span>
                      </td>
                      <td style={{ padding: '14px 20px' }}>
                        <span style={{ fontFamily: T.fontMono, fontSize: 14, fontWeight: 700, color: alert.current <= alert.target ? T.greenStamp : T.ink }}>
                          €{alert.current.toFixed(2)}{alert.unit}
                        </span>
                      </td>
                      <td style={{ padding: '14px 20px' }}>
                        <span style={{ fontFamily: T.fontBody, fontSize: 13, color: T.ink2 }}>{alert.market.toUpperCase()}</span>
                      </td>
                      <td style={{ padding: '14px 20px' }}>
                        {alert.current <= alert.target
                          ? <RadarBadge size="sm" label="¡POR DEBAJO!" />
                          : <span style={{ ...T.labelStyle, backgroundColor: '#e0dbd0', border: T.borderThin, padding: '3px 8px' }}>
                              ESPERANDO
                            </span>
                        }
                      </td>
                      <td style={{ padding: '14px 20px' }}>
                        <div style={{ display: 'flex', gap: 6 }}>
                          <Link to={`/producto/${alert.product_id}`} style={{ border: T.border, textDecoration: 'none', padding: '4px 8px', color: T.ink, fontSize: 12 }}>✏</Link>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </section>

        {/* Tracked products */}
        <section>
          {sectionTitle('Productos en seguimiento')}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 16 }}>
            {tracked.map(product => (
              <ProductCard key={product.id} id={product.id} name={product.name} brand={product.brand}
                image={product.image} price={product.price} unit={product.unit}
                variation={product.variation} isHistoricMin={product.isHistoricMin} compact />
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
