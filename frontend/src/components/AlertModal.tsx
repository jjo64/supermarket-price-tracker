import { useState } from 'react';
import { alertService } from '../services/alertService';
import { T } from '../tokens';

interface Props {
  product: {
    id: string;
    name: string;
    brand: string;
    image: string;
    price: number;
    unit: string;
  };
  onClose: () => void;
}

export default function AlertModal({ product, onClose }: Props) {
  const [target, setTarget] = useState(product.price * 0.92);
  const [emailNotif, setEmailNotif] = useState(true);
  const [pushNotif, setPushNotif] = useState(false);
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSave = async () => {
    setSaving(true);
    setError(null);
    try {
      await alertService.createAlert(product.id, target);
      setSaved(true);
    } catch (err: any) {
      setError(err.message || 'Error al guardar la alerta');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 100,
      backgroundColor: 'rgba(0,0,0,0.75)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      padding: 24,
    }}
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div style={{
        width: '100%', maxWidth: 560,
        backgroundColor: T.bg,
        border: T.border,
        boxShadow: '8px 8px 0px #111111',
        overflow: 'hidden',
      }}>
        {!saved ? (
          <>
            {/* Header */}
            <div style={{
              padding: '20px 28px',
              borderBottom: T.border,
              backgroundColor: T.bgWhite,
              display: 'flex', alignItems: 'center', justifyContent: 'space-between',
            }}>
              <div>
                <p style={{ ...T.labelStyle, color: T.ink2, marginBottom: 4 }}>Nueva alerta de precio</p>
                <h2 style={{ fontFamily: T.fontDisplay, fontSize: 22, fontWeight: 900, color: T.ink }}>
                  Configura tu alerta
                </h2>
              </div>
              <button onClick={onClose} style={{
                background: 'none', border: T.border, color: T.ink,
                fontSize: 18, cursor: 'pointer', lineHeight: 1,
                width: 32, height: 32, display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}>×</button>
            </div>

            <div style={{ padding: '24px 28px', display: 'flex', flexDirection: 'column', gap: 24 }}>
              {/* Product */}
              <div style={{
                display: 'flex', alignItems: 'center', gap: 14,
                backgroundColor: T.bgWhite, border: T.border,
                padding: '12px 16px',
              }}>
                <div style={{ width: 56, height: 56, border: T.borderThin, overflow: 'hidden', flexShrink: 0 }}>
                  <img src={product.image} alt={product.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                </div>
                <div style={{ flex: 1 }}>
                  <p style={{ fontFamily: T.fontDisplay, fontSize: 15, fontWeight: 700, color: T.ink }}>{product.name}</p>
                  <p style={{ fontFamily: T.fontBody, fontSize: 12, color: T.ink2 }}>{product.brand}</p>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <p style={{ ...T.labelStyle, marginBottom: 2 }}>Mejor precio hoy</p>
                  <p style={{ fontFamily: T.fontMono, fontSize: 18, fontWeight: 700, color: T.red }}>
                    €{product.price.toFixed(2)}{product.unit}
                  </p>
                </div>
              </div>

              {/* Target slider */}
              <div>
                <p style={{ fontFamily: T.fontBody, fontSize: 13, fontWeight: 600, color: T.ink, marginBottom: 12 }}>
                  Avísame cuando baje de
                </p>
                <input
                  type="range"
                  min={product.price * 0.7}
                  max={product.price}
                  step={0.05}
                  value={target}
                  onChange={e => setTarget(Number(e.target.value))}
                  style={{ width: '100%', accentColor: T.red, marginBottom: 10 }}
                />
                <span style={{ fontFamily: T.fontMono, fontSize: 36, fontWeight: 700, color: T.red }}>
                  €{target.toFixed(2)}
                </span>
                <span style={{ fontFamily: T.fontMono, fontSize: 14, color: T.ink2, marginLeft: 6 }}>{product.unit}</span>
                <p style={{ fontFamily: T.fontBody, fontSize: 12, color: T.ink2, marginTop: 8 }}>
                  Mínimo histórico estimado: €{(product.price * 0.88).toFixed(2)}{product.unit}
                </p>
              </div>

              {/* Notifications */}
              <div>
                <p style={{ fontFamily: T.fontBody, fontSize: 13, fontWeight: 600, color: T.ink, marginBottom: 12 }}>
                  Cómo notificarte
                </p>
                {[
                  { key: 'email', label: 'Email', desc: 'a sara@email.com', value: emailNotif, toggle: () => setEmailNotif(v => !v) },
                  { key: 'push', label: 'Push', desc: 'en este navegador', value: pushNotif, toggle: () => setPushNotif(v => !v) },
                ].map(n => (
                  <div key={n.key} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 0', borderBottom: T.borderThin }}>
                    <div>
                      <p style={{ fontFamily: T.fontBody, fontSize: 13, fontWeight: 600, color: T.ink }}>{n.label}</p>
                      <p style={{ fontFamily: T.fontBody, fontSize: 12, color: T.ink2 }}>{n.desc}</p>
                    </div>
                    <button onClick={n.toggle} style={{
                      width: 42, height: 22, border: T.border,
                      backgroundColor: n.value ? T.ink : 'transparent',
                      cursor: 'pointer', position: 'relative', flexShrink: 0,
                    }}>
                      <span style={{
                        position: 'absolute', top: 3, width: 14, height: 14,
                        backgroundColor: n.value ? T.bg : T.ink,
                        transition: 'left 0.15s',
                        left: n.value ? 24 : 3,
                      }} />
                    </button>
                  </div>
                ))}
              </div>

              {error && (
                <p style={{ fontFamily: T.fontBody, fontSize: 12, color: T.red, fontWeight: 600 }}>{error}</p>
              )}

              {/* Actions */}
              <div style={{ display: 'flex', gap: 10 }}>
                <button onClick={onClose} style={{
                  flex: 1, padding: '12px',
                  border: T.border, backgroundColor: 'transparent',
                  fontFamily: T.fontBody, fontSize: 11, fontWeight: 700,
                  letterSpacing: '0.1em', cursor: 'pointer', color: T.ink,
                }}>CANCELAR</button>
                <button onClick={handleSave} disabled={saving} style={{
                  flex: 2, padding: '12px',
                  border: T.border, backgroundColor: T.red,
                  color: '#fff',
                  fontFamily: T.fontBody, fontSize: 11, fontWeight: 700,
                  letterSpacing: '0.1em', cursor: 'pointer',
                  boxShadow: T.shadowHard,
                  opacity: saving ? 0.7 : 1,
                }}>
                  {saving ? 'GUARDANDO...' : 'GUARDAR ALERTA'}
                </button>
              </div>
            </div>
          </>
        ) : (
          <div style={{ padding: '60px 28px', textAlign: 'center' }}>
            <div style={{
              width: 72, height: 72, border: T.border,
              backgroundColor: T.greenStamp, margin: '0 auto 24px',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <svg width="32" height="28" viewBox="0 0 32 28" fill="none">
                <path d="M2 14L12 24L30 2" stroke="white" strokeWidth="4" strokeLinecap="square" />
              </svg>
            </div>
            <p style={{ ...T.labelStyle, color: T.greenStamp, marginBottom: 8 }}>Alerta guardada</p>
            <h2 style={{ fontFamily: T.fontDisplay, fontSize: 28, fontWeight: 900, color: T.ink, marginBottom: 12 }}>
              ¡Alerta creada!
            </h2>
            <p style={{ fontFamily: T.fontBody, fontSize: 14, color: T.ink2, marginBottom: 32, lineHeight: 1.6 }}>
              Te avisaremos cuando {product.name.toLowerCase()} baje de{' '}
              <strong style={{ fontFamily: T.fontMono, color: T.red }}>€{target.toFixed(2)}{product.unit}</strong>
            </p>
            <div style={{ display: 'flex', gap: 12, justifyContent: 'center' }}>
              <button onClick={() => { onClose(); window.location.href = '/alertas'; }} style={{
                padding: '10px 20px', backgroundColor: T.ink, color: T.bg,
                border: T.border, fontFamily: T.fontBody, fontSize: 11,
                fontWeight: 700, letterSpacing: '0.1em', cursor: 'pointer',
              }}>VER MIS ALERTAS</button>
              <button onClick={onClose} style={{
                padding: '10px 20px', backgroundColor: 'transparent',
                border: T.border, color: T.ink,
                fontFamily: T.fontBody, fontSize: 11, fontWeight: 700,
                letterSpacing: '0.1em', cursor: 'pointer',
              }}>CERRAR</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
