import { useState } from 'react';
import { Link } from 'react-router';
import RadarBadge from './RadarBadge';
import { T } from '../tokens';

interface Props {
  id: string;
  name: string;
  brand: string;
  image: string;
  price: number;
  unit: string;
  pricePerKg?: number;
  variation?: number;
  cheapestAt?: string;
  isHistoricMin?: boolean;
  compact?: boolean;
}

export default function ProductCard({ id, name, brand, image, price, unit, pricePerKg, variation, cheapestAt, isHistoricMin, compact }: Props) {
  const [hovered, setHovered] = useState(false);
  return (
    <Link to={`/producto/${id}`} style={{ textDecoration: 'none', display: 'block', height: '100%' }}>
      <div
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        style={{
          backgroundColor: T.bgWhite,
          border: T.border,
          overflow: 'hidden',
          transition: 'box-shadow 0.1s',
          boxShadow: hovered ? T.shadowCardHover : T.shadowCard,
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        {/* Image */}
        <div style={{
          height: compact ? 100 : 160,
          position: 'relative',
          borderBottom: T.border,
          overflow: 'hidden',
          backgroundColor: '#f0ebe0',
        }}>
          <img src={image} alt={name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          {variation !== undefined && variation !== null && (
            <span style={{
              position: 'absolute', top: 0, right: 0,
              backgroundColor: variation < 0 ? T.red : T.ink,
              color: '#fff',
              borderLeft: T.border,
              borderBottom: T.border,
              padding: '3px 8px',
              fontFamily: T.fontMono,
              fontSize: 11, fontWeight: 700,
            }}>
              {variation < 0 ? '▼' : '▲'} {Math.abs(variation)}%
            </span>
          )}
        </div>

        {/* Content */}
        <div style={{ padding: compact ? '10px 12px' : '14px 16px', flex: 1, display: 'flex', flexDirection: 'column', gap: 6 }}>
          <p style={{ ...T.labelStyle, color: T.ink2 }}>{brand}</p>
          <p style={{
            fontFamily: T.fontDisplay,
            fontSize: compact ? 15 : 17,
            fontWeight: 700,
            color: T.ink,
            lineHeight: 1.25,
          }}>{name}</p>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, marginTop: 4 }}>
            <span style={{ fontFamily: T.fontMono, fontSize: compact ? 20 : 26, fontWeight: 700, color: T.red }}>
              €{price.toFixed(2)}
            </span>
            <span style={{ fontFamily: T.fontMono, fontSize: 13, color: T.ink2 }}>{unit}</span>
          </div>
          {pricePerKg && (
            <p style={{ fontFamily: T.fontMono, fontSize: 12, color: T.ink2 }}>€{pricePerKg.toFixed(2)}/kg</p>
          )}
          {cheapestAt && (
            <p style={{ fontFamily: T.fontBody, fontSize: 12, color: T.ink2 }}>
              Más barato en <strong style={{ color: T.ink }}>{cheapestAt}</strong>
            </p>
          )}
          {isHistoricMin && <div style={{ marginTop: 6 }}><RadarBadge size="sm" /></div>}
        </div>
      </div>
    </Link>
  );
}
