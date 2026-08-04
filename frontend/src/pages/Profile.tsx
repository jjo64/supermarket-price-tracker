import { useState } from 'react';
import { T } from '../tokens';

const SUPERMARKET_LIST = [
  { id: 'mercadona', name: 'Mercadona' },
  { id: 'carrefour', name: 'Carrefour' },
  { id: 'dia', name: 'Dia' },
  { id: 'alcampo', name: 'Alcampo' },
  { id: 'aldi', name: 'Aldi' },
  { id: 'lidl', name: 'Lidl' },
];

export default function Profile() {
  const [cp, setCp] = useState('28045');
  const [editingCp, setEditingCp] = useState(false);
  const [tempCp, setTempCp] = useState('28045');
  const [favMarkets, setFavMarkets] = useState<string[]>(['mercadona', 'carrefour', 'dia']);
  const [emailNotif, setEmailNotif] = useState(true);
  const [pushNotif, setPushNotif] = useState(false);
  const [weeklyDigest, setWeeklyDigest] = useState(true);
  const [activeSection, setActiveSection] = useState('general');

  const toggleMarket = (id: string) =>
    setFavMarkets(p => p.includes(id) ? p.filter(m => m !== id) : [...p, id]);

  const SECTIONS = [
    { id: 'general', label: 'GENERAL' },
    { id: 'supermercados', label: 'SUPERMERCADOS' },
    { id: 'notificaciones', label: 'NOTIFICACIONES' },
    { id: 'cuenta', label: 'CUENTA' },
  ];

  const Toggle = ({ value, onToggle }: { value: boolean; onToggle: () => void }) => (
    <button onClick={onToggle} style={{
      width: 42, height: 22, border: T.border,
      backgroundColor: value ? T.ink : 'transparent',
      cursor: 'pointer', position: 'relative', flexShrink: 0,
    }}>
      <span style={{
        position: 'absolute', top: 3, width: 14, height: 14,
        backgroundColor: value ? T.bg : T.ink,
        transition: 'left 0.15s', left: value ? 24 : 3,
      }} />
    </button>
  );

  return (
    <div style={{ backgroundColor: T.bg, minHeight: 'calc(100vh - 64px)', paddingBottom: 80 }}>
      <div style={{ maxWidth: 1280, margin: '0 auto', padding: '48px 32px' }}>
        <div style={{ marginBottom: 36, borderBottom: T.border, paddingBottom: 20 }}>
          <p style={{ ...T.labelStyle, color: T.ink2, marginBottom: 8 }}>Mi cuenta</p>
          <h1 style={{ fontFamily: T.fontDisplay, fontSize: 36, fontWeight: 900, color: T.ink }}>
            Configuración del perfil
          </h1>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '240px 1fr', gap: 32 }}>
          {/* Sidebar */}
          <nav>
            <div style={{ border: T.border, backgroundColor: T.bgWhite, overflow: 'hidden' }}>
              {/* User info */}
              <div style={{ padding: '20px', borderBottom: T.border, display: 'flex', alignItems: 'center', gap: 14 }}>
                <div style={{
                  width: 44, height: 44, backgroundColor: T.ink,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontFamily: T.fontMono, fontSize: 18, fontWeight: 700, color: T.bg, flexShrink: 0,
                }}>S</div>
                <div>
                  <p style={{ fontFamily: T.fontDisplay, fontSize: 15, fontWeight: 700, color: T.ink }}>Sara G.</p>
                  <p style={{ fontFamily: T.fontBody, fontSize: 12, color: T.ink2 }}>sara@email.com</p>
                </div>
              </div>
              {SECTIONS.map(s => (
                <button key={s.id} onClick={() => setActiveSection(s.id)} style={{
                  display: 'flex', alignItems: 'center', width: '100%', padding: '12px 20px',
                  background: activeSection === s.id ? T.ink : 'none',
                  border: 'none', borderBottom: T.borderThin,
                  borderLeft: `4px solid ${activeSection === s.id ? T.red : 'transparent'}`,
                  cursor: 'pointer', textAlign: 'left',
                  fontFamily: T.fontBody, fontSize: 11, fontWeight: 700, letterSpacing: '0.1em',
                  color: activeSection === s.id ? T.bg : T.ink,
                }}>{s.label}</button>
              ))}
            </div>
          </nav>

          {/* Content */}
          <div style={{ border: T.border, backgroundColor: T.bgWhite, padding: '32px' }}>
            {activeSection === 'general' && (
              <>
                <h2 style={{ fontFamily: T.fontDisplay, fontSize: 22, fontWeight: 900, color: T.ink, marginBottom: 28, borderBottom: T.border, paddingBottom: 10 }}>
                  Preferencias generales
                </h2>
                {/* CP */}
                <div style={{ marginBottom: 32 }}>
                  <p style={{ ...T.labelStyle, marginBottom: 8 }}>Código postal</p>
                  <p style={{ fontFamily: T.fontBody, fontSize: 13, color: T.ink2, marginBottom: 12 }}>
                    Usado para filtrar supermercados en tu zona
                  </p>
                  {editingCp ? (
                    <div style={{ display: 'flex', gap: 10 }}>
                      <input value={tempCp} onChange={e => setTempCp(e.target.value)} maxLength={5} style={{
                        border: T.border, padding: '10px 14px',
                        fontFamily: T.fontMono, fontSize: 16, color: T.ink, outline: 'none', width: 100,
                        backgroundColor: T.bg,
                      }} />
                      <button onClick={() => { setCp(tempCp); setEditingCp(false); }} style={{
                        backgroundColor: T.red, color: '#fff', border: T.border,
                        padding: '10px 20px', fontFamily: T.fontBody, fontSize: 11, fontWeight: 700, letterSpacing: '0.08em', cursor: 'pointer',
                      }}>GUARDAR</button>
                      <button onClick={() => setEditingCp(false)} style={{
                        border: T.border, background: 'none', padding: '10px 16px',
                        fontFamily: T.fontBody, fontSize: 11, fontWeight: 700, letterSpacing: '0.08em', cursor: 'pointer', color: T.ink2,
                      }}>CANCELAR</button>
                    </div>
                  ) : (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                      <span style={{ fontFamily: T.fontMono, fontSize: 28, fontWeight: 700, color: T.ink, border: T.border, padding: '8px 16px', backgroundColor: T.bg }}>
                        {cp}
                      </span>
                      <button onClick={() => { setTempCp(cp); setEditingCp(true); }} style={{
                        border: T.border, background: 'none', padding: '8px 16px',
                        fontFamily: T.fontBody, fontSize: 11, fontWeight: 700, letterSpacing: '0.08em', cursor: 'pointer', color: T.ink,
                      }}>✏ CAMBIAR</button>
                    </div>
                  )}
                </div>
              </>
            )}

            {activeSection === 'supermercados' && (
              <>
                <h2 style={{ fontFamily: T.fontDisplay, fontSize: 22, fontWeight: 900, color: T.ink, marginBottom: 8, borderBottom: T.border, paddingBottom: 10 }}>
                  Supermercados favoritos
                </h2>
                <p style={{ fontFamily: T.fontBody, fontSize: 13, color: T.ink2, marginBottom: 24 }}>
                  Solo se mostrarán en las comparativas por defecto.
                </p>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: 8 }}>
                  {SUPERMARKET_LIST.map(m => (
                    <button key={m.id} onClick={() => toggleMarket(m.id)} style={{
                      display: 'flex', alignItems: 'center', gap: 10, padding: '12px 16px',
                      border: T.border,
                      backgroundColor: favMarkets.includes(m.id) ? T.ink : 'transparent',
                      cursor: 'pointer', textAlign: 'left',
                      boxShadow: favMarkets.includes(m.id) ? T.shadowHard : 'none',
                    }}>
                      <div style={{
                        width: 16, height: 16, border: `2px solid ${favMarkets.includes(m.id) ? T.bg : T.ink}`,
                        backgroundColor: favMarkets.includes(m.id) ? T.bg : 'transparent', flexShrink: 0,
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                      }}>
                        {favMarkets.includes(m.id) && (
                          <svg width="9" height="7" viewBox="0 0 9 7" fill="none">
                            <path d="M1 3.5L3.5 6L8 1" stroke={T.ink} strokeWidth="2" strokeLinecap="square" />
                          </svg>
                        )}
                      </div>
                      <span style={{ fontFamily: T.fontBody, fontSize: 13, fontWeight: 700, color: favMarkets.includes(m.id) ? T.bg : T.ink }}>
                        {m.name.toUpperCase()}
                      </span>
                    </button>
                  ))}
                </div>
              </>
            )}

            {activeSection === 'notificaciones' && (
              <>
                <h2 style={{ fontFamily: T.fontDisplay, fontSize: 22, fontWeight: 900, color: T.ink, marginBottom: 28, borderBottom: T.border, paddingBottom: 10 }}>
                  Notificaciones
                </h2>
                {[
                  { key: 'email', label: 'Email', desc: 'a sara@email.com', value: emailNotif, toggle: () => setEmailNotif(v => !v) },
                  { key: 'push', label: 'Push', desc: 'en este navegador', value: pushNotif, toggle: () => setPushNotif(v => !v) },
                  { key: 'digest', label: 'Resumen semanal', desc: 'cada lunes con bajadas de precios', value: weeklyDigest, toggle: () => setWeeklyDigest(v => !v) },
                ].map((n, idx, arr) => (
                  <div key={n.key} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '18px 0', borderBottom: idx < arr.length - 1 ? T.borderThin : 'none' }}>
                    <div>
                      <p style={{ fontFamily: T.fontBody, fontSize: 14, fontWeight: 600, color: T.ink, marginBottom: 2 }}>{n.label}</p>
                      <p style={{ fontFamily: T.fontBody, fontSize: 13, color: T.ink2 }}>{n.desc}</p>
                    </div>
                    <Toggle value={n.value} onToggle={n.toggle} />
                  </div>
                ))}
              </>
            )}

            {activeSection === 'cuenta' && (
              <>
                <h2 style={{ fontFamily: T.fontDisplay, fontSize: 22, fontWeight: 900, color: T.ink, marginBottom: 28, borderBottom: T.border, paddingBottom: 10 }}>
                  Información de cuenta
                </h2>
                {[
                  { label: 'Nombre', value: 'Sara García' },
                  { label: 'Email', value: 'sara@email.com' },
                  { label: 'Miembro desde', value: 'Enero 2025' },
                  { label: 'Plan', value: 'Gratuito' },
                ].map(field => (
                  <div key={field.label} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px 0', borderBottom: T.borderThin }}>
                    <div>
                      <p style={{ ...T.labelStyle, marginBottom: 3 }}>{field.label}</p>
                      <p style={{ fontFamily: T.fontBody, fontSize: 15, color: T.ink }}>{field.value}</p>
                    </div>
                    <button style={{ border: T.border, background: 'none', padding: '6px 14px', fontFamily: T.fontBody, fontSize: 11, fontWeight: 700, letterSpacing: '0.08em', cursor: 'pointer', color: T.ink }}>EDITAR</button>
                  </div>
                ))}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
