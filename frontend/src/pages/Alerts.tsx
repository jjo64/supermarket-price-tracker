import { useState, useEffect } from 'react';
import { Link } from 'react-router';
import RadarBadge from '../components/RadarBadge';
import { alertService, type Alert } from '../services/alertService';
import { T } from '../tokens';

type FilterStatus = 'all' | 'active' | 'below';

export default function Alerts() {
  const [filter, setFilter] = useState<FilterStatus>('all');
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Load user alerts
  useEffect(() => {
    async function loadAlerts() {
      try {
        const data = await alertService.getAlerts();
        setAlerts(data);
      } catch (err: any) {
        setError(err.message || 'Error cargando alertas');
      } finally {
        setLoading(false);
      }
    }
    loadAlerts();
  }, []);

  const handleDelete = async (id: string) => {
    try {
      await alertService.deleteAlert(id);
      setAlerts(prev => prev.filter(a => a.id !== id));
    } catch (err) {
      console.error('Error deleting alert', err);
      alert('No se pudo borrar la alerta.');
    }
  };

  const filtered = filter === 'all' ? alerts
    : filter === 'below' ? alerts.filter(a => a.status === 'below' || a.status === 'triggered')
    : alerts.filter(a => a.status === 'waiting');

  if (loading) {
    return (
      <div style={{ backgroundColor: T.bg, minHeight: 'calc(100vh - 64px)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <p style={{ fontFamily: T.fontBody, color: T.ink2 }}>Cargando tus alertas...</p>
      </div>
    );
  }

  return (
    <div style={{ backgroundColor: T.bg, minHeight: 'calc(100vh - 64px)', paddingBottom: 80 }}>
      <div style={{ maxWidth: 1280, margin: '0 auto', padding: '48px 32px' }}>
        <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', marginBottom: 36, borderBottom: T.border, paddingBottom: 20, flexWrap: 'wrap', gap: 16 }}>
          <div>
            <p style={{ ...T.labelStyle, color: T.ink2, marginBottom: 8 }}>Gestión de alertas</p>
            <h1 style={{ fontFamily: T.fontDisplay, fontSize: 36, fontWeight: 900, color: T.ink }}>
              Mis alertas
            </h1>
            <p style={{ fontFamily: T.fontBody, fontSize: 13, color: T.ink2, marginTop: 6 }}>
              {alerts.length} configuradas · {alerts.filter(a => a.status !== 'waiting').length} por debajo del objetivo
            </p>
          </div>
          <Link to="/buscar" style={{
            backgroundColor: T.red, color: '#fff', border: T.border,
            padding: '12px 24px', fontFamily: T.fontBody, fontSize: 11, fontWeight: 700,
            letterSpacing: '0.1em', cursor: 'pointer', boxShadow: T.shadowHard, textDecoration: 'none'
          }}>+ NUEVA ALERTA</Link>
        </div>

        {error && (
          <div style={{ padding: '20px', backgroundColor: '#fff', border: T.border, color: T.red, marginBottom: 20 }}>
            {error}
          </div>
        )}

        {/* Filter tabs */}
        <div style={{ display: 'flex', borderBottom: T.border, marginBottom: 28 }}>
          {([
            { id: 'all', label: `TODAS (${alerts.length})` },
            { id: 'active', label: `ACTIVAS (${alerts.filter(a => a.status === 'waiting').length})` },
            { id: 'below', label: `POR DEBAJO (${alerts.filter(a => a.status !== 'waiting').length})` },
          ] as const).map(tab => (
            <button key={tab.id} onClick={() => setFilter(tab.id)} style={{
              padding: '8px 18px', background: 'none', border: 'none', cursor: 'pointer',
              borderBottom: filter === tab.id ? `3px solid ${T.red}` : '3px solid transparent',
              marginBottom: -2, fontFamily: T.fontBody, fontSize: 11, fontWeight: 700,
              letterSpacing: '0.08em', color: filter === tab.id ? T.ink : T.ink2,
            }}>{tab.label}</button>
          ))}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 360px', gap: 32 }}>
          {/* Table */}
          <div style={{ border: T.border, backgroundColor: T.bgWhite, overflow: 'hidden' }}>
            {filtered.length === 0 ? (
              <div style={{ padding: '60px 24px', textAlign: 'center' }}>
                <p style={{ fontFamily: T.fontDisplay, fontSize: 18, color: T.ink2 }}>No hay alertas en esta sección.</p>
              </div>
            ) : (
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ borderBottom: T.border, backgroundColor: T.bg }}>
                    {['Producto', 'Objetivo', 'Precio actual', 'Supermercado', 'Estado', ''].map(h => (
                      <th key={h} style={{ padding: '12px 20px', textAlign: 'left', ...T.labelStyle }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filtered.map(alert => (
                    <tr key={alert.id} style={{ borderBottom: T.borderThin }}
                      onMouseEnter={e => (e.currentTarget.style.backgroundColor = '#f9f5ed')}
                      onMouseLeave={e => (e.currentTarget.style.backgroundColor = 'transparent')}
                    >
                      <td style={{ padding: '14px 20px' }}>
                        <p style={{ fontFamily: T.fontBody, fontSize: 13, fontWeight: 600, color: T.ink }}>{alert.product_name}</p>
                        <p style={{ fontFamily: T.fontBody, fontSize: 11, color: T.ink2 }}>{alert.brand || 'Genérico'} · {alert.created}</p>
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
                          : <span style={{ ...T.labelStyle, backgroundColor: '#e0dbd0', border: T.borderThin, padding: '3px 8px' }}>ESPERANDO</span>
                        }
                      </td>
                      <td style={{ padding: '14px 20px' }}>
                        <div style={{ display: 'flex', gap: 6 }}>
                          <button onClick={() => handleDelete(alert.id)} style={{ border: T.border, background: 'none', padding: '4px 8px', cursor: 'pointer', color: T.red, fontSize: 12 }}>✕</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          {/* History / Info Panel */}
          <div>
            <h2 style={{ fontFamily: T.fontDisplay, fontSize: 18, fontWeight: 900, color: T.ink, marginBottom: 16 }}>
              Radar de Bajadas
            </h2>
            <div style={{ border: T.border, backgroundColor: T.bgWhite, padding: '20px', marginBottom: 16 }}>
              <p style={{ fontFamily: T.fontBody, fontSize: 14, lineHeight: 1.6, color: T.ink }}>
                Cesta Radar comprueba cada día a las 06:00 AM los precios en los supermercados españoles y actualiza tus objetivos. 
                Si el precio actual desciende de tu objetivo, recibirás un correo electrónico.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
