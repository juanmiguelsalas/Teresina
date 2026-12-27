import React, { useState, useEffect } from 'react';
import { SEASONS, ERAS, ZONES, WEATHER_DECK, PORTS } from '../data/gameData.js';
import { SABERES } from '../data/narrativeData.js';
import { getHI, computeLegacyScore, loadLegacy, hasLegacyDebt } from '../engine/gameState.js';
import NauticalChart from './NauticalChart.jsx';
import VeleriaControls from './VeleriaControls.jsx';

export const DRAWER_TAB = Object.freeze({
  PHASE: 'phase',
  SHIP: 'ship',
  FACTIONS: 'factions',
  LOG: 'log'
});

const CINEMATIC_MODALS = new Set(['prologue', 'epilogue', 'defeat']);
const LOCKED_MODALS = new Set(['alba', 'prep', 'event', 'dilemma', 'criba', 'storm', 'patrol', 'lonja', 'settlement', 'interlude']);
const MAX_FUEL = 8;

export function isCinematicModal(type) {
  return CINEMATIC_MODALS.has(type);
}

export function isDrawerLocked(type) {
  return LOCKED_MODALS.has(type);
}

// Pestaña de estado del bragozzo y bodega actual.
function ShipTab({ state: G }) {
  const hi = getHI(G);
  const parts = [
    ['Casco', G.ship.casco],
    ['Jarcia', G.ship.jarcia],
    ['Velas', G.ship.velas],
    ['Pintura', G.ship.pintura],
    ['Aparejos', G.ship.aparejos]
  ];
  if (G.ship.hasMotor) { parts.push(['Motor Ansaldo', G.ship.motor]); }

  return (
    <div className="drawer-section">
      <div className="section-head">
        <h3>Bragozzo "Teresina"</h3>
        <span className={`pill ${hi >= 75 ? 'ok' : hi >= 50 ? 'warn' : 'bad'}`}>HI {hi}%</span>
      </div>

      <div className="bars-box">
        {parts.map(([label, val]) => {
          const lvl = val >= 70 ? 'ok' : val >= 40 ? 'warn' : 'bad';
          return (
            <div className="bar-row" key={label}>
              <div className="bar-label">
                <span>{label}</span>
                <span>{Math.round(val)}%</span>
              </div>
              <div className="bar-bg">
                <div className={`bar-fill ${lvl}`} style={{ width: `${Math.max(0, Math.min(100, val))}%` }} />
              </div>
            </div>
          );
        })}
      </div>

      <div className="meta-strip">
        <span>Cicatrices: <strong>{G.ship.scars.length}</strong></span>
        <span>Rec. velas: <strong>{G.ship.recognition}</strong></span>
      </div>

      <div className="subpanel">
        <div className="field-title">Bodega / Captura</div>
        {G.dayState.hold.length === 0 ? (
          <p className="muted">Bodega vacía.</p>
        ) : (
          <ul className="clean-list">
            {G.dayState.hold.map((h, i) => (
              <li key={i}>
                <span>{h.qty}× {h.name} ({h.size})</span>
                <strong>~{Math.round(h.qty * h.unitValue)} m.</strong>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

// Pestaña de facciones, saberes y reliquias.
function FactionsTab({ state: G }) {
  return (
    <div className="drawer-section">
      <h3>Facciones del Adriático</h3>
      <div className="bars-box">
        {Object.entries(G.factions).map(([name, val]) => (
          <div className="bar-row" key={name}>
            <div className="bar-label">
              <span>{name}</span>
              <span>{val}/100</span>
            </div>
            <div className="bar-bg">
              <div className="bar-fill sea" style={{ width: `${Math.max(0, Math.min(100, val))}%` }} />
            </div>
          </div>
        ))}
      </div>

      <div className="subpanel">
        <div className="field-title">Saberes ({G.knowledge.length}/6)</div>
        {G.knowledge.length === 0 ? (
          <p className="muted">Sin saberes registrados aún.</p>
        ) : (
          <ul className="clean-list">
            {G.knowledge.map((id) => <li key={id}><strong>{SABERES[id]?.name || id}</strong></li>)}
          </ul>
        )}
      </div>

      <div className="subpanel">
        <div className="field-title">Reliquias</div>
        <p className="muted">{G.heirlooms.length > 0 ? G.heirlooms.join(' · ') : 'Ninguna'}</p>
      </div>
    </div>
  );
}

// Pestaña de historial de bitácora.
function LogTab({ logs }) {
  return (
    <div className="drawer-section">
      <h3>Cuaderno de Bitácora</h3>
      <div className="log-stream">
        {logs.map((msg, i) => <p key={i}>{msg}</p>)}
      </div>
    </div>
  );
}

/**
 * Cuaderno lateral único no bloqueante + vistas cinematográficas de inicio/fin.
 */
export default function LogbookDrawer({
  modal,
  state: G,
  logs,
  seaPhys,
  target,
  dockDistances,
  open,
  activeTab,
  onTabChange,
  onCloseDrawer,
  actions
}) {
  const [prepZone, setPrepZone] = useState(G.eraIdx === 3 ? 'uso' : 'sotto');
  const [prepCriba, setPrepCriba] = useState('strict');
  const [prepRations, setPrepRations] = useState('standard');
  const [prepParanza, setPrepParanza] = useState(false);
  const [prepFuel, setPrepFuel] = useState(3);
  const [heraldry, setHeraldry] = useState(G.ship.heraldry);

  // Resincroniza selección de zona al cambiar fase, era o cierre de bancos.
  useEffect(() => {
    if (G.eraIdx === 3) {
      const openBank = G.clamBanks.find((b) => !b.closed);
      if (openBank && !G.clamBanks.some((b) => b.id === prepZone && !b.closed)) {
        setPrepZone(openBank.id);
      }
    } else if (!ZONES[prepZone]) {
      setPrepZone('sotto');
    }
    if (G.eraIdx !== 0 || G.dayState.paranzaDaysUsed >= 2) {
      setPrepParanza(false);
    }
  }, [modal?.type, G.eraIdx, G.dayState.paranzaDaysUsed, G.clamBanks, prepZone]);

  useEffect(() => {
    setHeraldry(G.ship.heraldry);
  }, [G.ship.heraldry, G.year, modal?.type, open]);

  if (modal && isCinematicModal(modal.type)) {
    return (
      <div className="cinematic-overlay">
        <div className="cinematic-card">
          {renderCinematic(modal.type, G, actions)}
        </div>
      </div>
    );
  }

  const canFold = !isDrawerLocked(modal?.type);
  const activeWeather = G.dayState.activeWeather || WEATHER_DECK[0];

  const renderPhaseBody = () => {
    const type = modal?.type || 'hidden';

    switch (type) {
      case 'alba':
        return (
          <div className="drawer-section">
            <div className="eyebrow">Alba · 04:00 · {SEASONS[G.seasonIdx].name} {G.year}</div>
            <h2>Día {G.day} de {SEASONS[G.seasonIdx].days}</h2>
            <p className="muted">
              Patrón <strong>{ERAS[G.eraIdx].patron}</strong> · Señal flotilla <strong>{Math.round(G.dayState.flotillaRatio * 100)}%</strong>
            </p>

            <div className="forecast-stack">
              {G.dayState.forecast.map((c, idx) => (
                <div className="forecast-card" key={idx}>
                  <div className="forecast-head">
                    <strong>{c.name}</strong>
                    <span className={`pill ${c.force >= 3 ? 'bad' : c.force === 2 ? 'warn' : 'ok'}`}>
                      F{c.force} · T+{c.bonus}
                    </span>
                  </div>
                  <p>{c.desc}</p>
                </div>
              ))}
            </div>

            <div className="action-stack">
              <button type="button" className="btn-primary" onClick={actions.openPrep}>Abrir Carta y Preparar Salida</button>
              <button type="button" className="btn-ghost" onClick={actions.stayInPort}>Quedarse en Puerto (–2 mon.)</button>
            </div>
          </div>
        );

      case 'prep': {
        const isEra4 = G.eraIdx === 3;
        const allClosed = isEra4 && G.clamBanks.every((b) => b.closed);
        return (
          <div className="drawer-section">
            <div className="eyebrow">Carta Náutica · Preparativos</div>
            <h2>Elegir Caladero y Pertrechos</h2>

            {allClosed && (
              <div className="alert-strip bad">Todos los bancos de chirlas están cerrados. Quédate en puerto.</div>
            )}

            <NauticalChart state={G} selectedId={prepZone} onSelect={setPrepZone} />

            {isEra4 && (
              <div className="field-block">
                <div className="field-title">Criba de draga</div>
                <div className="choice-grid">
                  <button type="button" className={`choice-card ${prepCriba === 'strict' ? 'active' : ''}`} onClick={() => setPrepCriba('strict')}>
                    <strong>Estricta</strong>
                    <span>75% · cuida banco</span>
                  </button>
                  <button type="button" className={`choice-card ${prepCriba === 'loose' ? 'active' : ''}`} onClick={() => setPrepCriba('loose')}>
                    <strong>Suelta</strong>
                    <span>100% · drena ×1,5</span>
                  </button>
                </div>
              </div>
            )}

            <div className="field-block">
              <div className="field-title">Raciones de a bordo</div>
              <div className="choice-grid">
                <button type="button" className={`choice-card ${prepRations === 'standard' ? 'active' : ''}`} onClick={() => setPrepRations('standard')}>
                  <strong>Estándar</strong>
                  <span>2 mon. · moral estable</span>
                </button>
                <button type="button" className={`choice-card ${prepRations === 'scarce' ? 'active' : ''}`} onClick={() => setPrepRations('scarce')}>
                  <strong>Escasas</strong>
                  <span>0 mon. · desgasta moral</span>
                </button>
              </div>
            </div>

            {G.eraIdx === 0 && (
              <button
                type="button"
                className={`toggle-card ${prepParanza ? 'active' : ''}`}
                disabled={G.dayState.paranzaDaysUsed >= 2}
                onClick={() => setPrepParanza((v) => !v)}
              >
                <span>
                  Paranza con la <em>Assunta</em> ({2 - G.dayState.paranzaDaysUsed}/2 · ×2 captura, 50% venta, ×1,5 temporal)
                </span>
                <strong>{prepParanza ? 'Activa' : 'No'}</strong>
              </button>
            )}

            {G.ship.hasMotor && (() => {
              const motorBroken = G.ship.motor <= 10;
              const maxFuel = motorBroken ? 0 : Math.min(MAX_FUEL, Math.floor(G.money));
              const shownFuel = Math.min(prepFuel, maxFuel);
              return (
                <div className="stepper-row">
                  <span>{motorBroken ? 'Motor averiado (≤10%)' : 'Combustible (1 m./blq)'}</span>
                  <div className="stepper-ctrl">
                    <button
                      type="button"
                      disabled={motorBroken || shownFuel <= 0}
                      onClick={() => setPrepFuel((f) => Math.max(0, Math.min(f, maxFuel) - 1))}
                    >−</button>
                    <strong>{shownFuel}</strong>
                    <button
                      type="button"
                      disabled={motorBroken || shownFuel >= maxFuel}
                      onClick={() => setPrepFuel((f) => Math.min(maxFuel, f + 1))}
                    >+</button>
                  </div>
                </div>
              );
            })()}

            <div className="action-row">
              <button type="button" className="btn-ghost" onClick={actions.backToAlba}>Volver</button>
              <button
                type="button"
                className="btn-gold grow"
                disabled={allClosed}
                onClick={() => actions.depart({
                  zoneId: prepZone,
                  rations: prepRations,
                  paranza: prepParanza,
                  cribaMode: isEra4 ? prepCriba : null,
                  fuelReq: prepFuel
                })}
              >
                Zarpar a la Mar
              </button>
            </div>
          </div>
        );
      }

      case 'event': {
        const ev = modal.payload;
        if (!ev) { return null; }
        return (
          <div className="drawer-section">
            <div className="eyebrow">Crónica del Adriático</div>
            <h2>{ev.title}</h2>
            <p className="story-text">{ev.text}</p>
            <div className="action-stack">
              <button type="button" className="btn-primary" onClick={() => actions.resolveEvent('A')}>{ev.optA.label}</button>
              <button type="button" className="btn-ghost" onClick={() => actions.resolveEvent('B')}>{ev.optB.label}</button>
            </div>
          </div>
        );
      }

      case 'dilemma': {
        const d = modal.payload;
        if (!d) { return null; }
        const canA = !(d.optA.fx?.money < 0 && G.money < Math.abs(d.optA.fx.money));
        const canB = !(d.optB.fx?.money < 0 && G.money < Math.abs(d.optB.fx.money));
        return (
          <div className="drawer-section">
            <div className="eyebrow">Dilema de Faena</div>
            <h2>{d.title}</h2>
            <p className="story-text">{d.text}</p>
            <div className="action-stack">
              <button type="button" className="btn-primary" disabled={!canA} onClick={() => actions.resolveDilemma('A')}>
                {d.optA.label}
              </button>
              <button type="button" className="btn-ghost" disabled={!canB} onClick={() => actions.resolveDilemma('B')}>
                {d.optB.label}
              </button>
            </div>
          </div>
        );
      }

      case 'criba': {
        const { juveniles = 0, zoneId = 'sotto' } = modal.payload || {};
        return (
          <div className="drawer-section">
            <div className="eyebrow">Criba en Cubierta</div>
            <h2>{juveniles} lotes pequeños</h2>
            <p className="story-text">¿Devolver los menudos al mar o guardar toda la captura?</p>
            <div className="action-stack">
              <button type="button" className="btn-primary" onClick={() => actions.resolveCriba(true, juveniles, zoneId)}>
                Devolver al mar (+Flotilla)
              </button>
              <button type="button" className="btn-ghost" onClick={() => actions.resolveCriba(false, juveniles, zoneId)}>
                Conservar todo
              </button>
            </div>
          </div>
        );
      }

      case 'storm': {
        const { weather = WEATHER_DECK[0], baseDmg = 0, hasEscort = false, escortName = null } = modal.payload || {};
        return (
          <div className="drawer-section">
            <div className="eyebrow danger-txt">Temporal en la Mar</div>
            <h2>{weather.name}</h2>
            <p className="story-text">
              Daño estimado al barco: <strong>{Math.round(baseDmg)} pts</strong>.
            </p>
            {hasEscort && (
              <div className="alert-strip ok">Escolta: {escortName || 'Flotilla'} (–50% daño)</div>
            )}
            <div className="action-stack">
              <button
                type="button"
                className="btn-gold"
                disabled={G.dayState.hold.length === 0}
                onClick={() => actions.resolveStorm(baseDmg, true, weather.wind)}
              >
                Aligerar Bodega (–50% daño)
              </button>
              <button type="button" className="btn-danger" onClick={() => actions.resolveStorm(baseDmg, false, weather.wind)}>
                Capear el Temporal
              </button>
            </div>
          </div>
        );
      }

      case 'patrol': {
        const { reason = 'Inspección en curso.', fine = 0 } = modal.payload || {};
        return (
          <div className="drawer-section">
            <div className="eyebrow">Capitanería de Puerto</div>
            <h2>Inspección en la Mar</h2>
            <p className="story-text">{reason}</p>
            <div className={`alert-strip ${fine > 0 ? 'bad' : 'ok'}`}>
              {fine > 0 ? `Multa impuesta: –${fine} monedas` : 'Documentación y arte en regla'}
            </div>
            <button type="button" className="btn-primary full-w" onClick={actions.closeModal}>Continuar</button>
          </div>
        );
      }

      case 'lonja': {
        const { vL, vT, vH } = actions.getLonjaPrices();
        return (
          <div className="drawer-section">
            <div className="eyebrow">Pescheria · Subasta</div>
            <h2>Venta de la Captura</h2>
            <div className="action-stack">
              <button type="button" className="buyer-card" onClick={() => actions.sell(vL, 'Pescheria', 'Lonja')}>
                <div><strong>Lonja (Pescheria)</strong><span>Precio de subasta</span></div>
                <span className="price-tag">{vL} m.</span>
              </button>
              <button type="button" className="buyer-card" onClick={() => actions.sell(vT, 'Pueblo', 'Trattoria')}>
                <div><strong>Trattoria del Pueblo</strong><span>+Relación Pueblo</span></div>
                <span className="price-tag">{vT} m.</span>
              </button>
              <button
                type="button"
                className="buyer-card"
                disabled={G.eraIdx < 2}
                onClick={() => actions.sell(vH, 'Hoteleros', 'Hoteles')}
              >
                <div><strong>Contratos Hoteleros</strong><span>{G.eraIdx < 2 ? 'Disponible Era III' : '+Relación Hoteleros'}</span></div>
                <span className="price-tag">{vH} m.</span>
              </button>
            </div>
          </div>
        );
      }

      case 'tierra':
        return (
          <div className="drawer-section">
            <div className="section-head">
              <h2>En Tierra</h2>
              <span className="pill gold">{G.dayState.tierraActionsLeft}/3 acciones</span>
            </div>
            {modal.payload && <div className="alert-strip warn">{modal.payload}</div>}

            <p className="muted">Clica edificios en el 3D o elige tarea desde el cuaderno.</p>

            <div className="tierra-grid">
              <button type="button" className="tierra-card" onClick={() => actions.tierraAct('casa')}>
                <strong>Casa Scarpa</strong><span>+6 Moral</span>
              </button>
              <button type="button" className="tierra-card" onClick={() => actions.tierraAct('muelle')}>
                <strong>Remendar Redes</strong><span>+15% aparejos</span>
              </button>
              <button type="button" className="tierra-card" onClick={() => actions.tierraAct('pueblo')}>
                <strong>Visitar Pueblo</strong><span>+4 Pueblo</span>
              </button>
              <button type="button" className="tierra-card" disabled={G.money < 8} onClick={() => actions.tierraAct('trattoria')}>
                <strong>Trattoria (8 m.)</strong><span>+5 Flotilla</span>
              </button>
            </div>

            <div className="subpanel">
              <div className="field-title">Astilleros y Talleres en 3D</div>
              <div className="action-row">
                <button type="button" className="btn-gold grow" onClick={() => actions.sailToDock('squero')}>Ir al Squero</button>
                <button type="button" className="btn-ghost" onClick={actions.openSquero}>Abrir</button>
              </div>
              <div className="action-row" style={{ marginTop: 6 }}>
                <button type="button" className="btn-gold grow" onClick={() => actions.sailToDock('veleria')}>Ir a Veleria</button>
                <button type="button" className="btn-ghost" onClick={actions.openVeleria}>Abrir</button>
              </div>
            </div>

            <div className="subpanel">
              <div className="field-title">Enseñar a {G.heir.name} (Mar {G.heir.seaCall} · Tierra {G.heir.landCall})</div>
              <div className="action-row">
                <button type="button" className="btn-ghost grow" disabled={G.heir.taughtThisSeason} onClick={() => actions.teachHeir('sea')}>
                  Oficio del Mar
                </button>
                <button type="button" className="btn-ghost grow" disabled={G.heir.taughtThisSeason} onClick={() => actions.teachHeir('land')}>
                  Oficio de Tierra
                </button>
              </div>
            </div>

            <div className="action-row">
              <button type="button" className="btn-ghost" onClick={actions.exploreHarbor}>Navegar 3D</button>
              <button type="button" className="btn-primary grow" onClick={actions.endDay}>Dormir y Cerrar Día</button>
            </div>
          </div>
        );

      case 'squero':
        return (
          <div className="drawer-section">
            <div className="section-head">
              <h2>Squero · Astillero</h2>
              <span className="pill gold">HI {getHI(G)}%</span>
            </div>
            <div className="meta-strip">
              <span>Casco <strong>{Math.round(G.ship.casco)}%</strong></span>
              <span>Jarcia <strong>{Math.round(G.ship.jarcia)}%</strong></span>
              <span>Velas <strong>{Math.round(G.ship.velas)}%</strong></span>
              <span>Pintura <strong>{Math.round(G.ship.pintura)}%</strong></span>
              {G.ship.hasMotor && <span>Motor <strong>{Math.round(G.ship.motor)}%</strong></span>}
            </div>

            <div className="action-stack">
              <button
                type="button"
                className="buyer-card"
                disabled={G.money < 18 || G.dayState.tierraActionsLeft <= 0}
                onClick={() => actions.squeroAction('trad')}
              >
                <div>
                  <strong>Reparación Tradicional</strong>
                  <span>1 acc. · +25 casco/jarcia/velas/pintura{G.ship.hasMotor ? ' (+30 motor)' : ''}</span>
                </div>
                <span className="price-tag">18 m.</span>
              </button>

              <button
                type="button"
                className="buyer-card"
                disabled={G.money < 9 || G.dayState.tierraActionsLeft <= 0}
                onClick={() => actions.squeroAction('fast')}
              >
                <div><strong>Parche Rápido</strong><span>1 acc. · +20 casco, –4 pintura</span></div>
                <span className="price-tag">9 m.</span>
              </button>

              {G.eraIdx >= 1 && !G.ship.hasMotor && (
                <button
                  type="button"
                  className="buyer-card highlight"
                  disabled={G.dayState.tierraActionsLeft <= 0}
                  onClick={() => actions.squeroAction('motor')}
                >
                  <div><strong>Motor Ansaldo</strong><span>1 acc. · Propulsión diésel (o pagaré)</span></div>
                  <span className="price-tag">180 m.</span>
                </button>
              )}
            </div>

            <div className="action-row">
              <button type="button" className="btn-ghost grow" onClick={actions.exploreHarbor}>Zarpar al Puerto</button>
              <button type="button" className="btn-ghost" onClick={actions.backToTierra}>Tierra</button>
            </div>
          </div>
        );

      case 'veleria': {
        const updateHeraldry = (patch) => {
          const next = { ...heraldry, ...patch };
          setHeraldry(next);
          actions.previewHeraldry(next);
        };
        return (
          <div className="drawer-section">
            <div className="eyebrow">Veleria · Heráldica en Vivo</div>
            <h2>Taller de Velas</h2>
            <VeleriaControls
              heraldry={heraldry}
              onChange={updateHeraldry}
              canPaint={G.money >= 6 && G.dayState.tierraActionsLeft > 0}
              onPaint={() => actions.paintHeraldry(heraldry)}
            />
            <div className="action-row">
              <button type="button" className="btn-ghost grow" onClick={actions.exploreHarbor}>Volver al Puerto</button>
              <button type="button" className="btn-ghost" onClick={actions.backToTierra}>Tierra</button>
            </div>
          </div>
        );
      }

      case 'settlement': {
        const notes = modal.payload?.notes || [];
        return (
          <div className="drawer-section">
            <div className="eyebrow">Cierre de Temporada</div>
            <h2>Liquidación Estacional</h2>
            <ul className="bullet-list">{notes.map((n, i) => <li key={i}>{n}</li>)}</ul>
            <button type="button" className="btn-primary full-w" onClick={actions.nextSeason}>
              Comenzar {SEASONS[G.seasonIdx].name} {G.year}
            </button>
          </div>
        );
      }

      case 'secondary_port': {
        const port = PORTS[modal.payload?.portId] || PORTS.cesenatico;
        const rawHold = G.dayState.hold.reduce((acc, h) => {
          const mult = h.unitValue >= 8 ? port.fineMult : port.fishMult;
          const fresh = (h.freshness ?? 100) / 100;
          return acc + h.qty * h.unitValue * fresh * mult;
        }, 0);
        const holdValue = Math.round(G.dayState.paranza ? rawHold * 0.5 : rawHold);
        return (
          <div className="drawer-section">
            <div className="eyebrow">Escala en la Riviera</div>
            <h2>{port.name}</h2>
            <p className="story-text">{port.desc}</p>
            <div className="meta-strip">
              <span>Bodega: <strong>{G.dayState.hold.length} lotes</strong></span>
              <span>Estimación: <strong>{holdValue} mon.</strong></span>
              <span>Tensión: <strong>{G.dayState.tension}/10</strong></span>
            </div>
            <div className="action-stack">
              <button
                type="button"
                className="btn-gold full-w"
                disabled={G.dayState.hold.length === 0}
                onClick={() => actions.sellAtPort(port.id)}
              >
                Vender captura aquí (+{holdValue} mon.)
              </button>
              <button
                type="button"
                className="btn-primary full-w"
                disabled={G.money < port.repairCost || G.block >= 8}
                onClick={() => actions.repairAtPort(port.id)}
              >
                Calafateo rápido (–{port.repairCost} mon., 1 blq)
              </button>
              <button
                type="button"
                className="btn-ghost full-w"
                disabled={G.block >= 8}
                onClick={() => actions.shelterAtPort(port.id)}
              >
                Capear temporal / Descansar (–3 tensión, 1 blq)
              </button>
              <button type="button" className="btn-ghost full-w" onClick={onCloseDrawer}>
                Volver a la mar
              </button>
            </div>
          </div>
        );
      }

      case 'interlude': {
        const { notes = [], skipped = 0, net = 0, eraChanged = false } = modal.payload || {};
        return (
          <div className="drawer-section">
            <div className="eyebrow">{eraChanged ? 'Cambio de Generación' : 'Paso de los Años'}</div>
            <h2>{eraChanged ? ERAS[G.eraIdx].name : `Año ${G.year}`}</h2>
            <p className="muted">Patrón: <strong>{ERAS[G.eraIdx].patron}</strong></p>
            <ul className="bullet-list">
              {notes.map((n, i) => <li key={i}>{n}</li>)}
              {skipped > 0 && <li>Auto-simulados {skipped} años: {net >= 0 ? '+' : ''}{net} mon.</li>}
            </ul>
            <button type="button" className="btn-gold full-w" onClick={actions.nextSeason}>Zarpar en {G.year}</button>
          </div>
        );
      }

      default:
        // Vista en vivo cuando el cuaderno se abre durante navegación en mar o puerto.
        if (G.phase === 'mar' && target) {
          return (
            <div className="drawer-section">
              <div className="eyebrow">Carta de Navegación</div>
              <h2>Rumbo a {target.name}</h2>
              <NauticalChart
                state={G}
                selectedId={target.id}
                boatPos={seaPhys}
                onSailPort={actions.sailToPort}
                onAddMark={actions.addChartMark}
                onRemoveMark={actions.removeChartMark}
              />
              <div className="meta-strip">
                <span>Clima: <strong>{activeWeather.name}</strong></span>
                <span>Tensión: <strong>{G.dayState.tension}/10</strong></span>
                {G.ship.hasMotor && <span>Fuel: <strong>{G.dayState.fuelBought} blq</strong></span>}
              </div>
              <p className="muted">Clica en el mar, en una boya o en ⚓ Cesenatico/Rimini para navegar.</p>
            </div>
          );
        }
        return (
          <div className="drawer-section">
            <div className="eyebrow">Dársena de Murano</div>
            <h2>Puerto ({G.dayState.tierraActionsLeft}/3 acc.)</h2>
            <p className="muted">Clica un edificio en 3D o usa un rumbo rápido:</p>
            <div className="action-stack">
              {(dockDistances || []).map((d) => (
                <button key={d.id} type="button" className="buyer-card" onClick={() => actions.sailToDock(d.id)}>
                  <div><strong>{d.name}</strong><span>Rumbo automático</span></div>
                  <span className="price-tag">{Math.round(d.dist)} m</span>
                </button>
              ))}
            </div>
          </div>
        );
    }
  };

  const phaseTabLabel = modal?.type === 'storm' ? 'Temporal'
    : modal?.type === 'criba' ? 'Criba'
    : modal?.type === 'patrol' ? 'Patrulla'
    : G.phase === 'mar' ? 'Carta'
    : 'Faena';

  return (
    <aside
      className={`logbook-drawer ${open ? 'open' : ''}`}
      aria-label="Cuaderno de bitácora"
      aria-hidden={!open}
      inert={!open ? '' : undefined}
    >
      <div className="drawer-tabs">
        <button
          type="button"
          className={activeTab === DRAWER_TAB.PHASE ? 'active' : ''}
          onClick={() => onTabChange(DRAWER_TAB.PHASE)}
        >
          {phaseTabLabel}
        </button>
        <button
          type="button"
          className={activeTab === DRAWER_TAB.SHIP ? 'active' : ''}
          onClick={() => onTabChange(DRAWER_TAB.SHIP)}
        >
          Barco
        </button>
        <button
          type="button"
          className={activeTab === DRAWER_TAB.FACTIONS ? 'active' : ''}
          onClick={() => onTabChange(DRAWER_TAB.FACTIONS)}
        >
          Facciones
        </button>
        <button
          type="button"
          className={activeTab === DRAWER_TAB.LOG ? 'active' : ''}
          onClick={() => onTabChange(DRAWER_TAB.LOG)}
        >
          Bitácora
        </button>
        {canFold && (
          <button type="button" className="drawer-close" title="Plegar cuaderno" onClick={onCloseDrawer}>
            ✕
          </button>
        )}
      </div>

      <div className="drawer-body">
        {activeTab === DRAWER_TAB.PHASE && renderPhaseBody()}
        {activeTab === DRAWER_TAB.SHIP && <ShipTab state={G} />}
        {activeTab === DRAWER_TAB.FACTIONS && <FactionsTab state={G} />}
        {activeTab === DRAWER_TAB.LOG && <LogTab logs={logs} />}
      </div>
    </aside>
  );
}

// Pantallas cinematográficas de inicio (1948), epílogo (1990+) y derrota.
function renderCinematic(type, G, actions) {
  if (type === 'prologue') {
    const legacy = loadLegacy();
    return (
      <>
        <div className="eyebrow">Murano · Abril de 1948</div>
        <h1>Teresina</h1>
        <blockquote className="quote-box">
          "Este barco recordará cada golpe de mar y cada mano que lo gobierne. Trátalo con respeto, Bepi." — Mastro Anzolo
        </blockquote>
        <div className="cine-grid">
          <div className="subpanel">
            <div className="field-title">El Bragozzo</div>
            <p className="muted">9,80 m en roble del Alpago, alerce del Cadore y moneda de 10 liras de 1947 bajo la varenga.</p>
          </div>
          <div className="subpanel">
            <div className="field-title">Campaña (1948–1990)</div>
            <p className="muted">Caja inicial: <strong>25 mon.</strong> · Deuda: <strong>6 letras de 24 mon.</strong></p>
          </div>
        </div>
        {hasLegacyDebt(legacy) && (
          <div className="alert-strip warn">
            Herencia del mar: bancos agotados por la dinastía anterior (
            {[
              ...Object.entries(legacy.fishDebt || {}).filter(([, v]) => v > 0).map(([k, v]) => `${k} –${v}%`),
              ...Object.entries(legacy.clamDebt || {}).filter(([, v]) => v > 0).map(([k, v]) => `${k} –${v}`)
            ].join(', ')}
            ).
          </div>
        )}
        {legacy.runs > 0 && <p className="muted">Dinastías previas: {legacy.runs} · Mejor legado: {legacy.bestScore} pts</p>}
        <button type="button" className="btn-gold full-w" onClick={actions.startAlba}>Soltar Amarras</button>
      </>
    );
  }

  if (type === 'epilogue') {
    const score = computeLegacyScore(G);
    const best = Math.max(loadLegacy().bestScore, score.total);
    return (
      <>
        <div className="eyebrow">1990+ · Museo de la Laguna</div>
        <h1>Legado: {score.total} pts — {score.rank}</h1>
        <blockquote className="quote-box">
          "Lo que queda: el casco, las velas, las cuentas saldadas, el nombre en la proa." — Marta Scarpa
        </blockquote>
        <div className="cine-grid">
          <div className="subpanel">
            <ul className="clean-list">
              <li><span>Integridad (HI)</span><strong>{getHI(G)}%</strong></li>
              <li><span>Cicatrices</span><strong>{G.ship.scars.length}</strong></li>
              <li><span>Unidad Familiar</span><strong>{G.heir.familyUnity}%</strong></li>
            </ul>
          </div>
          <div className="subpanel">
            <ul className="clean-list">
              {score.parts.map((p) => <li key={p.label}><span>{p.label}</span><strong>{p.value}/100</strong></li>)}
            </ul>
          </div>
        </div>
        <p className="muted">Récord: {best} pts · Saberes: {G.knowledge.map((id) => SABERES[id]?.name).join(', ') || '—'}</p>
        <button type="button" className="btn-gold full-w" onClick={actions.reset}>Nueva Dinastía (1948)</button>
      </>
    );
  }

  const score = computeLegacyScore(G);
  return (
    <>
      <div className="eyebrow danger-txt">Fin de la Travesía · {G.year}</div>
      <h1>{G.stats.sunk ? 'Naufragio en el Adriático' : 'Embargo Judicial'}</h1>
      <p className="story-text">
        {G.stats.sunk ? 'La Teresina se hundió en el temporal.' : 'Aparejos al 0% y cuentas sin saldar.'}
        {' '}Legado: <strong>{score.total} pts</strong> ({score.rank}).
      </p>
      <button type="button" className="btn-danger full-w" onClick={actions.reset}>Reintentar desde 1948</button>
    </>
  );
}
