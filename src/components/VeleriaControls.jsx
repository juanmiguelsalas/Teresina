import React from 'react';
import { HERALDRY_COLORS, HERALDRY_GEOM, HERALDRY_EMBLEMS } from '../data/gameData.js';

function getHex(colorId) {
  const found = HERALDRY_COLORS.find((c) => c.id === colorId);
  return found ? found.hex : HERALDRY_COLORS[0].hex;
}

// Miniatura SVG de la geometría de la vela con los colores actuales.
function GeomThumb({ geom, baseHex, accHex }) {
  return (
    <svg viewBox="0 0 36 42" className="veleria-thumb" aria-hidden="true">
      <rect x="2" y="2" width="32" height="38" rx="2" fill={baseHex} stroke="rgba(0,0,0,0.35)" strokeWidth="1" />
      {geom === 'Franja doble' && (
        <>
          <rect x="2" y="8" width="32" height="6" fill={accHex} />
          <rect x="2" y="28" width="32" height="6" fill={accHex} />
        </>
      )}
      {geom === 'Diagonal' && <polygon points="2,2 34,26 34,40 2,14" fill={accHex} />}
      {geom === 'Cuartelado' && (
        <>
          <rect x="2" y="2" width="16" height="19" fill={accHex} />
          <rect x="18" y="21" width="16" height="19" fill={accHex} />
        </>
      )}
      {geom === 'Partido vertical' && <rect x="18" y="2" width="16" height="38" fill={accHex} />}
      {geom === 'Bordura' && (
        <rect x="5" y="5" width="26" height="32" fill="none" stroke={accHex} strokeWidth="4" />
      )}
    </svg>
  );
}

// Icono SVG minimalista para cada emblema tradicional adriático.
function EmblemIcon({ emblem }) {
  return (
    <svg viewBox="0 0 28 28" className="veleria-emblem-ico" aria-hidden="true">
      {emblem === 'Rueda solar Scarpa' && (
        <g stroke="currentColor" strokeWidth="1.6" fill="none">
          <circle cx="14" cy="14" r="7" />
          <line x1="14" y1="3" x2="14" y2="25" />
          <line x1="3" y1="14" x2="25" y2="14" />
          <line x1="6" y1="6" x2="22" y2="22" />
          <line x1="22" y1="6" x2="6" y2="22" />
        </g>
      )}
      {emblem === 'Estrella 7 mares' && (
        <polygon points="14,3 17,11 25,11 19,16 21,24 14,19 7,24 9,16 3,11 11,11" fill="currentColor" />
      )}
      {emblem === 'Cruz / Ancla' && (
        <g stroke="currentColor" strokeWidth="1.8" fill="none" strokeLinecap="round">
          <line x1="14" y1="4" x2="14" y2="22" />
          <line x1="8" y1="10" x2="20" y2="10" />
          <path d="M 7 18 Q 14 26 21 18" />
        </g>
      )}
      {emblem === 'Ojo apotropaico' && (
        <g stroke="currentColor" strokeWidth="1.6" fill="none">
          <path d="M 3 14 Q 14 5 25 14 Q 14 23 3 14 Z" />
          <circle cx="14" cy="14" r="3.5" fill="currentColor" />
        </g>
      )}
      {emblem === 'Caballa' && (
        <path d="M 4 14 Q 13 6 22 14 Q 13 22 4 14 Z M 21 14 L 26 9 L 26 19 Z" fill="currentColor" />
      )}
      {emblem === 'Media luna' && (
        <path d="M 18 5 A 9 9 0 1 0 18 23 A 6.5 6.5 0 1 1 18 5 Z" fill="currentColor" />
      )}
    </svg>
  );
}

/**
 * Controles visuales de la Veleria: swatches de color y miniaturas SVG con vista previa 3D en vivo.
 */
export default function VeleriaControls({ heraldry, onChange, canPaint, onPaint }) {
  const baseHex = getHex(heraldry.base);
  const accHex = getHex(heraldry.accent);

  const renderSwatches = (field) => (
    <div className="swatch-row">
      {HERALDRY_COLORS.map((c) => {
        const active = heraldry[field] === c.id;
        return (
          <button
            key={c.id}
            type="button"
            className={`swatch-btn ${active ? 'active' : ''}`}
            title={c.name}
            onClick={() => onChange({ [field]: c.id })}
          >
            <span className="swatch-dot" style={{ background: c.hex }} />
            <span className="swatch-name">{c.name.split(' ')[0]}</span>
          </button>
        );
      })}
    </div>
  );

  return (
    <div className="veleria-panel">
      <div className="field-block">
        <div className="field-title">Tinte base</div>
        {renderSwatches('base')}
      </div>

      <div className="field-block">
        <div className="field-title">Tinte acento</div>
        {renderSwatches('accent')}
      </div>

      <div className="field-block">
        <div className="field-title">Geometría</div>
        <div className="thumb-grid">
          {HERALDRY_GEOM.map((g) => (
            <button
              key={g}
              type="button"
              className={`thumb-card ${heraldry.geom === g ? 'active' : ''}`}
              onClick={() => onChange({ geom: g })}
            >
              <GeomThumb geom={g} baseHex={baseHex} accHex={accHex} />
              <span>{g}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="field-block">
        <div className="field-title">Emblema</div>
        <div className="emblem-grid">
          {HERALDRY_EMBLEMS.map((e) => (
            <button
              key={e}
              type="button"
              className={`emblem-card ${heraldry.emblem === e ? 'active' : ''}`}
              onClick={() => onChange({ emblem: e })}
            >
              <EmblemIcon emblem={e} />
              <span>{e}</span>
            </button>
          ))}
        </div>
      </div>

      <button type="button" className="btn-primary full-w" disabled={!canPaint} onClick={onPaint}>
        Pintar Velas 3D (6 mon. · +25 pintura)
      </button>
    </div>
  );
}
