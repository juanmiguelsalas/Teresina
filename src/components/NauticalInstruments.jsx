import React from 'react';
import { getDepthAt } from '../engine/harborNav.js';
import { SAIL_POINT } from '../engine/sailPhysics.js';

const SHALLOW_LIMIT_M = 2.6;

const POINT_LABELS = Object.freeze({
  [SAIL_POINT.CALM]: 'Calma',
  [SAIL_POINT.IN_IRONS]: 'Proa al viento',
  [SAIL_POINT.CLOSE_HAULED]: 'Ceñida',
  [SAIL_POINT.BEAM_REACH]: 'Través',
  [SAIL_POINT.BROAD_REACH]: 'Largo',
  [SAIL_POINT.RUNNING]: 'Empopada'
});

export function normalizeHeadingDeg(headingRad) {
  const raw = Math.round((-(headingRad || 0) * 180) / Math.PI);
  return ((raw % 360) + 360) % 360;
}

export function windFromDeg(windDx, windDz) {
  return Math.round((Math.atan2(-(windDx || 0), windDz || 0) * 180) / Math.PI);
}

/**
 * Instrumentación náutica diegética (brújula + viento, barómetro y sonda de profundidad).
 */
export default function NauticalInstruments({ state: G, seaPhys }) {
  const depth = getDepthAt(seaPhys.x || 0, seaPhys.z || 0);
  const shallow = depth < SHALLOW_LIMIT_M;

  const headingDeg = normalizeHeadingDeg(seaPhys.heading);
  const windDeg = windFromDeg(seaPhys.windDx, seaPhys.windDz);

  const forecast = G.dayState.forecast || [];
  const active = G.dayState.activeWeather;
  const nextWeather = forecast[Math.min(forecast.length - 1, Math.floor((G.block + 1) / 3))] || active;
  const stormIncoming = (nextWeather?.force || 0) >= 3 || (active?.force || 0) >= 3;
  const hpa = stormIncoming ? 994 : (active?.force === 2 ? 1007 : 1018);
  const baroDeg = stormIncoming ? -48 : (active?.force === 2 ? -10 : 32);

  const pointLabel = POINT_LABELS[seaPhys.sailPoint] || 'Vela';
  const effPct = Math.round((seaPhys.sailEfficiency ?? 1) * 100);

  return (
    <div className="instruments-strip" aria-label="Instrumentos náuticos">
      <div className="inst-dial" title={`Rumbo ${headingDeg}° · ${pointLabel} (${effPct}%)`}>
        <svg viewBox="0 0 54 54" className="inst-svg">
          <circle cx="27" cy="27" r="24" fill="#18232c" stroke="#c89e52" strokeWidth="2.2" />
          <text x="27" y="10" textAnchor="middle" fontSize="7" fill="#e8d8b5" fontWeight="bold">N</text>
          <g transform={`rotate(${windDeg} 27 27)`}>
            <line x1="27" y1="11" x2="27" y2="22" stroke="#6cc4e8" strokeWidth="1.8" />
            <polygon points="27,25 24,19 30,19" fill="#6cc4e8" />
          </g>
          <g transform={`rotate(${headingDeg} 27 27)`}>
            <polygon points="27,10 30,27 27,24 24,27" fill="#e0533c" />
            <polygon points="27,44 30,27 27,30 24,27" fill="#e8e0cf" />
          </g>
          <circle cx="27" cy="27" r="2.2" fill="#c89e52" />
        </svg>
        <div className="inst-meta">
          <strong>{String(headingDeg).padStart(3, '0')}°</strong>
          <span className={seaPhys.luffing ? 'warn-txt' : ''}>{pointLabel}</span>
        </div>
      </div>

      <div className="inst-dial" title="Barómetro aneroide">
        <svg viewBox="0 0 54 54" className="inst-svg">
          <circle cx="27" cy="27" r="24" fill="#1f1b16" stroke="#c89e52" strokeWidth="2.2" />
          <path d="M 11 33 A 18 18 0 0 1 43 33" fill="none" stroke="rgba(232,216,181,0.35)" strokeWidth="2" />
          <g transform={`rotate(${baroDeg} 27 27)`}>
            <line x1="27" y1="27" x2="27" y2="11" stroke={stormIncoming ? '#e0533c' : '#e8d8b5'} strokeWidth="2" />
          </g>
          <circle cx="27" cy="27" r="2.5" fill="#c89e52" />
        </svg>
        <div className="inst-meta">
          <strong className={stormIncoming ? 'warn-txt' : ''}>{hpa} hPa</strong>
          <span>{stormIncoming ? 'Baja · Temporal' : 'Estable'}</span>
        </div>
      </div>

      <div className={`inst-depth ${shallow ? 'shallow' : ''}`} title="Sonda de profundidad (Scandaglio)">
        <span className="inst-lbl">Sonda</span>
        <strong>{depth.toFixed(1)} m</strong>
        <span>{shallow ? '¡Bajos!' : 'Fondo franco'}</span>
      </div>
    </div>
  );
}
