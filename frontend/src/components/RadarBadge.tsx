import { T } from '../tokens';

interface Props {
  label?: string;
  size?: 'sm' | 'md';
}

export default function RadarBadge({ label = 'MÍNIMO HISTÓRICO', size = 'md' }: Props) {
  return (
    <span style={{
      display: 'inline-flex',
      alignItems: 'center',
      gap: 6,
      backgroundColor: T.greenStamp,
      color: '#fff',
      border: T.borderThin,
      padding: size === 'sm' ? '1px 8px' : '4px 12px',
      fontFamily: T.fontMono,
      fontSize: size === 'sm' ? 10 : 12,
      fontWeight: 700,
      letterSpacing: '0.08em',
      boxShadow: size === 'sm' ? '1px 1px 0px #111' : '2px 2px 0px #111',
    }}>
      <span style={{
        width: size === 'sm' ? 6 : 8,
        height: size === 'sm' ? 6 : 8,
        borderRadius: '50%',
        backgroundColor: '#fff',
      }} />
      {label}
    </span>
  );
}
