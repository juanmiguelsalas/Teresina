import React from 'react';
import { SEASONS, ERAS } from '../data/gameData.js';
import { getHI } from '../engine/gameState.js';
import NauticalInstruments from './NauticalInstruments.jsx';

const CAST_RANGE_M = 24;

/**
 * HUD mínimo sobre el 3D: barra superior fina, píldora contextual inferior y tooltip de hover 3D.
 */
export default function HudOverlay({
  state: G,
  camLabel,
  seaPhys,
  target,
  seaLocked,
  harborNav,
  nearestDock,
  nearestPort,
  drawerOpen,
  drawerLocked,
  cinematicOpen,
  hoverHit,
  muted,
  onToggleDrawer,
  onToggleMute,
  onEnterDock,
  onEnterPort,
  onOpenTierraMenu,
  onToggleCam,
  onReset,
  onAutopilot,
  onCast,
  onReturn
}) {
  const era = ERAS[G.eraIdx];
  const hi = getHI(G);
  const totalDebt = G.bills.reduce((a, b) => a + b.amount, 0);
  const dist = target ? Math.hypot(target.x - seaPhys.x, target.z - seaPhys.z) : 999;
  const inCastRange = dist < CAST_RANGE_M && G.block < 8;
  const hourStr = `${String(4 + G.block * 2).padStart(2, '0')}:00`;

  return (
    <div inert={cinematicOpen ? '' : undefined}>
      <header className="bridge-bar">
        <div className="bridge-stats">
          <span className="era-tag">{era.name}</span>
          <span className="sep">·</span>
          <span>{SEASONS[G.seasonIdx].name} {G.year} · D{G.day}/{SEASONS[G.seasonIdx].days}</span>
          <span className="sep">·</span>
          <span><strong>{hourStr}</strong> ({Math.min(8, G.block + 1)}/8)</span>
          <span className="sep">·</span>
          <span>Caja <strong>{Math.round(G.money)} m.</strong></span>
          {totalDebt > 0 && (
            <>
              <span className="sep">·</span>
              <span className="warn-txt">Deuda <strong>{totalDebt} m.</strong></span>
            </>
          )}
          <span className="sep">·</span>
          <span>Moral <strong>{Math.round(G.moral)}%</strong></span>
          <span className="sep">·</span>
          <span className={`pill ${hi >= 75 ? 'ok' : hi >= 50 ? 'warn' : 'bad'}`}>HI {hi}%</span>
        </div>

        <div className="bridge-actions">
          <button
            type="button"
            className={drawerOpen ? 'btn-gold' : 'btn-ghost'}
            disabled={drawerLocked}
            onClick={onToggleDrawer}
          >
            {drawerOpen ? 'Ocultar Cuaderno' : 'Cuaderno'}
          </button>
          <button type="button" className="btn-ghost" onClick={onToggleCam}>Cámara: {camLabel}</button>
          <button type="button" className="btn-ghost" onClick={onToggleMute} title="Silenciar / activar sonido">
            {muted ? '🔇' : '🔊'}
          </button>
          <button type="button" className="btn-danger-ghost" onClick={onReset} title="Reiniciar campaña">↺</button>
        </div>
      </header>

      {hoverHit && (
        <div
          className="pick-tooltip"
          style={{
            left: Math.min((typeof window !== 'undefined' ? window.innerWidth : 1280) - 190, Math.max(12, hoverHit.screenX + 14)),
            top: Math.min((typeof window !== 'undefined' ? window.innerHeight : 720) - 60, Math.max(58, hoverHit.screenY - 12))
          }}
        >
          <strong>{hoverHit.label}</strong>
          <span>Clic para interactuar</span>
        </div>
      )}

      {harborNav && (
        <div className="context-dock">
          <span className="dock-hint">Clica en el agua o en un edificio · WASD opcional</span>
          {nearestDock && (
            <button type="button" className="btn-gold" onClick={() => onEnterDock(nearestDock)}>
              Entrar en {nearestDock.name} [E]
            </button>
          )}
          <button type="button" className="btn-primary" onClick={onOpenTierraMenu}>Cuaderno de Tierra</button>
        </div>
      )}

      {G.phase === 'mar' && !seaLocked && (
        <NauticalInstruments state={G} seaPhys={seaPhys} />
      )}

      {G.phase === 'mar' && target && !seaLocked && (
        <div className={`context-dock ${drawerOpen ? 'drawer-shifted' : ''}`}>
          <div className="dock-metric">
            <strong>{nearestPort ? nearestPort.name : target.name}</strong>
            <span>{Math.round(nearestPort ? nearestPort.dist : dist)} m · Tensión {G.dayState.tension}/10</span>
          </div>
          {nearestPort && (
            <button type="button" className="btn-gold pulse-cta" onClick={() => onEnterPort(nearestPort)}>
              Entrar en {nearestPort.shortName} [E]
            </button>
          )}
          <button
            type="button"
            className="btn-ghost"
            disabled={G.block >= 8 || inCastRange}
            onClick={onAutopilot}
          >
            Rumbo Automático
          </button>
          <button
            type="button"
            className={inCastRange ? 'btn-gold pulse-cta' : 'btn-primary'}
            disabled={!inCastRange}
            onClick={onCast}
          >
            Echar Aparejo (1 blq)
          </button>
          <button type="button" className="btn-ghost" onClick={onReturn}>Volver a Puerto</button>
        </div>
      )}
    </div>
  );
}
