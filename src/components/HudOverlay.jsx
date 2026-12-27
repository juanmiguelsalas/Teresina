import React, { useState } from 'react';
import { SEASONS, ERAS, WEATHER_DECK } from '../data/gameData.js';
import { getHI } from '../engine/gameState.js';

export default function HudOverlay({
  state: G,
  logs,
  camLabel,
  seaPhys,
  target,
  harborNav,
  nearestDock,
  dockDistances,
  onEnterDock,
  onSailToDock,
  onOpenTierraMenu,
  onToggleCam,
  onOpenFactions,
  onReset,
  onHelmKey,
  onAutopilot,
  onCast,
  onReturn
}) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const era = ERAS[G.eraIdx];
  const hi = getHI(G);
  const totalDebt = G.bills.reduce((a, b) => a + b.amount, 0);

  const helmBind = (key) => ({
    onMouseDown: () => onHelmKey(key, true),
    onMouseUp: () => onHelmKey(key, false),
    onMouseLeave: () => onHelmKey(key, false),
    onBlur: () => onHelmKey(key, false),
    onTouchStart: (e) => { e.preventDefault(); onHelmKey(key, true); },
    onTouchEnd: () => onHelmKey(key, false),
    onTouchCancel: () => onHelmKey(key, false)
  });

  const parts = [
    ['Casco', G.ship.casco],
    ['Jarcia', G.ship.jarcia],
    ['Velas', G.ship.velas],
    ['Pintura', G.ship.pintura],
    ['Aparejos', G.ship.aparejos]
  ];
  if (G.ship.hasMotor) parts.push(['Motor Ansaldo', G.ship.motor]);

  const dist = target ? Math.hypot(target.x - seaPhys.x, target.z - seaPhys.z) : 999;
  const distPort = Math.hypot(seaPhys.x, 6 - seaPhys.z);
  const activeWeather = G.dayState.activeWeather || WEATHER_DECK[0];

  return (
    <>
      <div id="hud-top">
        <div className="card hud-grid">
          <div><span className="badge">{era.name}</span></div>
          <div className="stat">Patrón: <strong>{era.patron}</strong></div>
          <div className="stat">Fecha: <strong>{SEASONS[G.seasonIdx].name} {G.year} · Día {G.day}/{SEASONS[G.seasonIdx].days}</strong></div>
          <div className="stat">Hora: <strong>{String(4 + G.block * 2).padStart(2, '0')}:00 (Bloque {Math.min(8, G.block + 1)}/8)</strong></div>
          <div className="stat">Caja: <strong>{Math.round(G.money)}</strong> mon.</div>
          <div className="stat">Letras: <strong>{G.bills.length > 0 ? `${G.bills.length} (${totalDebt} m.)` : 'Saldada'}</strong></div>
          <div className="stat">Moral: <strong>{Math.round(G.moral)}</strong>%</div>
        </div>

        <div className="card hud-actions">
          <button className="hud-drawer-toggle" onClick={() => setDrawerOpen((v) => !v)}>
            {drawerOpen ? 'Ocultar Barco' : 'Barco / Mar'}
          </button>
          <button onClick={onToggleCam}>Cámara: {camLabel}</button>
          <button onClick={onOpenFactions}>Facciones y Saberes</button>
          <button className="danger" onClick={onReset}>Reiniciar</button>
        </div>
      </div>

      <div id="hud-right" className={drawerOpen ? 'open' : ''}>
        <div className="card">
          <div className="card-header">
            <strong>Bragozzo "Teresina"</strong>
            <span className={`badge ${hi >= 75 ? 'ok' : hi >= 50 ? 'warn' : 'bad'}`}>HI {hi}%</span>
          </div>
          {parts.map(([label, val]) => {
            const cls = val >= 70 ? '' : val >= 40 ? 'mid' : 'low';
            return (
              <div className="bar-row" key={label}>
                <div className="bar-label"><span>{label}</span><span>{Math.round(val)}%</span></div>
                <div className="bar-bg"><div className={`bar-fill ${cls}`} style={{ width: `${Math.max(0, val)}%` }} /></div>
              </div>
            );
          })}
          <div className="ship-meta">
            Cicatrices: <strong>{G.ship.scars.length}</strong> · Rec. velas: <strong>{G.ship.recognition}</strong>
          </div>
        </div>

        <div className="card">
          <strong>Bodega / Captura</strong>
          <div className="hold-list">
            {G.dayState.hold.length === 0 ? 'Vacía' : G.dayState.hold.map((h, i) => (
              <div key={i}>• {h.qty}× {h.name} ({h.size}) — ~{Math.round(h.qty * h.unitValue)} m.</div>
            ))}
          </div>
        </div>

        {G.phase === 'mar' && target && (
          <div className="card">
            <strong>Situación en la Mar</strong>
            <div className="sea-info">
              <div>Clima: <strong>{activeWeather.name}</strong></div>
              <div>Destino: <strong>{target.name}</strong> ({Math.round(dist)} m)</div>
              <div>Dist. Puerto: <strong>{Math.round(distPort)} m</strong></div>
              <div>Tensión: <strong>{G.dayState.tension}/10</strong></div>
              {G.ship.hasMotor && <div>Combustible: <strong>{G.dayState.fuelBought} blq</strong></div>}
            </div>
          </div>
        )}
        {harborNav && dockDistances && (
          <div className="card">
            <strong>Dársena del Puerto</strong>
            <div className="sea-info">
              {dockDistances.map((d) => (
                <div key={d.id}>
                  {d.name}: <strong>{Math.round(d.dist)} m</strong>
                </div>
              ))}
              <div>Acciones en tierra: <strong>{G.dayState.tierraActionsLeft}/3</strong></div>
            </div>
          </div>
        )}
      </div>

      <div id="hud-bottom">
        <div className="card" id="log-box">
          {logs.map((msg, idx) => <p key={idx}>{msg}</p>)}
        </div>

        {harborNav && (
          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 6, alignItems: 'flex-end' }}>
            {nearestDock && (
              <button className="gold" onClick={() => onEnterDock(nearestDock)}>
                Atracado: Entrar en {nearestDock.name} [E]
              </button>
            )}
            <div className="helm-hint">
              <strong>W/S</strong> avante · <strong>A/D</strong> timón · Navega al Squero o la Veleria
            </div>
            <div className="helm-pad">
              <button {...helmBind('a')}>◄ Babor (A)</button>
              <button className="primary" {...helmBind('w')}>▲ Avante (W)</button>
              <button {...helmBind('d')}>Estribor (D) ►</button>
              <button className="gold" onClick={() => onSailToDock('squero')}>Rumbo Squero</button>
              <button className="gold" onClick={() => onSailToDock('veleria')}>Rumbo Veleria</button>
              <button onClick={() => onSailToDock('muelle')}>Muelle</button>
              <button className="primary" onClick={onOpenTierraMenu}>Menú de Tierra</button>
            </div>
          </div>
        )}

        {G.phase === 'mar' && (
          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 6, alignItems: 'flex-end' }}>
            <div className="helm-hint">
              <strong>W/S</strong> avante · <strong>A/D</strong> timón · Arrastra ratón para orbitar · Rueda para zoom
            </div>
            <div className="helm-pad">
              <button {...helmBind('a')}>◄ Babor (A)</button>
              <button className="primary" {...helmBind('w')}>▲ Avante (W)</button>
              <button {...helmBind('d')}>Estribor (D) ►</button>
              <button className="gold" onClick={onAutopilot}>Rumbo Automático</button>
              <button className="primary" disabled={dist >= 24 || G.block >= 8} onClick={onCast}>Echar Aparejo (1 blq)</button>
              <button onClick={onReturn}>Regresar a Puerto</button>
            </div>
          </div>
        )}
      </div>
    </>
  );
}