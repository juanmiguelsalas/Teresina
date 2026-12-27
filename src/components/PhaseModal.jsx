import React, { useState, useEffect } from 'react';
import { SEASONS, ERAS, ZONES, HERALDRY_COLORS, HERALDRY_GEOM, HERALDRY_EMBLEMS } from '../data/gameData.js';
import { SABERES } from '../data/narrativeData.js';
import { getHI, computeLegacyScore, loadLegacy, hasLegacyDebt } from '../engine/gameState.js';

export default function PhaseModal({ modal, state: G, actions }) {
  const [prepZone, setPrepZone] = useState(G.eraIdx === 3 ? 'uso' : 'sotto');
  const [prepCriba, setPrepCriba] = useState('strict');
  const [prepRations, setPrepRations] = useState('standard');
  const [prepParanza, setPrepParanza] = useState(false);
  const [prepFuel, setPrepFuel] = useState(3);

  const [heraldry, setHeraldry] = useState(G.ship.heraldry);

  // Resincroniza estado local del formulario al abrir preparativos, cambiar de era o reiniciar.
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
  }, [modal?.type, G.eraIdx, G.dayState.paranzaDaysUsed, G.clamBanks]);

  useEffect(() => {
    setHeraldry(G.ship.heraldry);
  }, [G.ship.heraldry, G.year]);

  if (!modal || modal.type === 'hidden') { return null; }

  const renderContent = () => {
    switch (modal.type) {
      case 'prologue': {
        const legacy = loadLegacy();
        return (
          <>
            <h1>Teresina — Murano, Abril de 1948</h1>
            <div className="quote">
              "Este barco recordará cada golpe de mar y cada mano que lo gobierne. Trátalo con respeto, Bepi." — Mastro Anzolo
            </div>
            <div className="grid-2">
              <div className="subcard"><h3>El Bragozzo</h3><p>9,80 m, roble del Alpago, alerce del Cadore y moneda de 10 liras de 1947 bajo la varenga.</p></div>
              <div className="subcard"><h3>Campaña (1948–1990)</h3><p>Caja inicial: <strong>25 monedas</strong> · Deuda: <strong>6 letras de 24 monedas</strong>.</p></div>
            </div>
            {hasLegacyDebt(legacy) && (
              <div className="subcard">
                <strong>Herencia del mar:</strong> la dinastía anterior sobrepescó. Los bancos arrancan más flacos
                (sotto {legacy.fishDebt.sotto || 0}%, mezzo {legacy.fishDebt.mezzo || 0}%, largo {legacy.fishDebt.largo || 0}% menos de tope).
              </div>
            )}
            {legacy.runs > 0 && <p><small>Dinastías previas: {legacy.runs} · Mejor legado: {legacy.bestScore} pts</small></p>}
            <div className="row-actions"><button className="primary" onClick={actions.startAlba}>Soltar Amarras</button></div>
          </>
        );
      }

      case 'alba':
        return (
          <>
            <h2>Alba — 04:00 · {SEASONS[G.seasonIdx].name} {G.year} (Día {G.day}/{SEASONS[G.seasonIdx].days})</h2>
            <p>Patrón <strong>{ERAS[G.eraIdx].patron}</strong> · Señal flotilla: <strong>{Math.round(G.dayState.flotillaRatio * 100)}%</strong>.</p>
            <div className="grid-3">
              {G.dayState.forecast.map((c, idx) => (
                <div className="weather-card" key={idx}>
                  <strong>Carta {idx + 1}: {c.name}</strong><p>{c.desc}</p><small>F{c.force} · Tensión +{c.bonus}</small>
                </div>
              ))}
            </div>
            <div className="row-actions">
              <button className="primary" onClick={() => actions.openPrep()}>Salir a Faenar</button>
              <button onClick={actions.stayInPort}>Quedarse en Tierra (–2 mon.)</button>
            </div>
          </>
        );

      case 'event': {
        const ev = modal.payload;
        return (
          <>
            <h2>Crónica del Adriático — {ev.title}</h2>
            <p>{ev.text}</p>
            <div className="row-actions">
              <button className="primary" onClick={() => actions.resolveEvent('A')}>{ev.optA.label}</button>
              <button onClick={() => actions.resolveEvent('B')}>{ev.optB.label}</button>
            </div>
          </>
        );
      }

      case 'dilemma': {
        const d = modal.payload;
        return (
          <>
            <h2>Dilema de Faena — {d.title}</h2>
            <p>{d.text}</p>
            <div className="row-actions">
              <button className="primary" onClick={() => actions.resolveDilemma('A')}>{d.optA.label}</button>
              <button onClick={() => actions.resolveDilemma('B')}>{d.optB.label}</button>
            </div>
          </>
        );
      }

      case 'prep': {
        const isEra4 = G.eraIdx === 3;
        const allClamsClosed = isEra4 && G.clamBanks.every((b) => b.closed);
        return (
          <>
            <h2>Preparativos</h2>
            {allClamsClosed && (
              <p className="badge bad" style={{ marginBottom: 10 }}>
                Todos los bancos de chirlas están cerrados. Quédate en tierra hasta la próxima temporada.
              </p>
            )}
            <div className="grid-2">
              <div className="subcard">
                <label><strong>Caladero / Banco:</strong></label>
                <select value={prepZone} disabled={allClamsClosed} onChange={e => setPrepZone(e.target.value)} style={{ width: '100%', marginTop: 6 }}>
                  {isEra4
                    ? G.clamBanks.map(b => <option key={b.id} value={b.id} disabled={b.closed}>{b.name} ({Math.round(b.biomass)}/{b.cap}){b.closed ? ' [CERRADO]' : ''}</option>)
                    : Object.values(ZONES).map(z => <option key={z.id} value={z.id}>{z.name} — Banco {Math.round(G.fishBankHealth[z.id])}%</option>)
                  }
                </select>
                {isEra4 && (
                  <select value={prepCriba} onChange={e => setPrepCriba(e.target.value)} style={{ width: '100%', marginTop: 8 }}>
                    <option value="strict">Criba Estricta (75%)</option>
                    <option value="loose">Criba Suelta (100%, drena ×1,5)</option>
                  </select>
                )}
              </div>
              <div className="subcard">
                <label><strong>Raciones:</strong></label>
                <select value={prepRations} onChange={e => setPrepRations(e.target.value)} style={{ width: '100%', marginTop: 6 }}>
                  <option value="standard">Estándar (2 mon.)</option>
                  <option value="scarce">Escasas (0 mon.)</option>
                </select>
                {G.eraIdx === 0 && (
                  <label style={{ display: 'block', marginTop: 8 }}>
                    <input type="checkbox" checked={prepParanza} disabled={G.dayState.paranzaDaysUsed >= 2} onChange={e => setPrepParanza(e.target.checked)} /> Paranza con Assunta
                  </label>
                )}
                {G.ship.hasMotor && (
                  <div style={{ marginTop: 8 }}>
                    Combustible: <input type="number" min="0" max="8" value={prepFuel} onChange={e => setPrepFuel(parseInt(e.target.value) || 0)} style={{ width: 65 }} />
                  </div>
                )}
              </div>
            </div>
            <div className="row-actions">
              <button className="primary" disabled={allClamsClosed} onClick={() => actions.depart({ zoneId: prepZone, rations: prepRations, paranza: prepParanza, cribaMode: isEra4 ? prepCriba : null, fuelReq: prepFuel })}>
                Zarpar (3D)
              </button>
              <button onClick={actions.backToAlba}>Volver</button>
            </div>
          </>
        );
      }

      case 'criba': {
        const { juveniles, zoneId } = modal.payload;
        return (
          <>
            <h3>Criba en Cubierta</h3>
            <p>Han subido <strong>{juveniles}</strong> lotes pequeños. ¿Devolver menudos al mar?</p>
            <div className="row-actions">
              <button className="primary" onClick={() => actions.resolveCriba(true, juveniles, zoneId)}>Devolver al mar (+Flotilla)</button>
              <button onClick={() => actions.resolveCriba(false, juveniles, zoneId)}>Conservar todo</button>
            </div>
          </>
        );
      }

      case 'storm': {
        const { weather, baseDmg, hasEscort, escortName } = modal.payload;
        return (
          <>
            <h2 style={{ color: 'var(--bad)' }}>¡TEMPORAL! ({weather.name})</h2>
            <p>
              Daño estimado: <strong>{Math.round(baseDmg)} pts</strong>{' '}
              {hasEscort && <span className="badge ok">Escolta: {escortName || 'Flotilla'} (–50% daño)</span>}
            </p>
            <div className="row-actions">
              <button className="primary" onClick={() => actions.resolveStorm(baseDmg, true, weather.wind)}>Aligerar Bodega (–50% daño)</button>
              <button className="danger" onClick={() => actions.resolveStorm(baseDmg, false, weather.wind)}>Capear Temporal</button>
            </div>
          </>
        );
      }

      case 'patrol':
        return (
          <>
            <h2>Alto de la Capitanería de Puerto</h2>
            <p>{modal.payload.reason} {modal.payload.fine > 0 ? <span className="badge bad">Multa –{modal.payload.fine} m.</span> : <span className="badge ok">En regla</span>}</p>
            <div className="row-actions"><button className="primary" onClick={actions.closeModal}>Continuar</button></div>
          </>
        );

      case 'lonja': {
        const { vL, vT, vH } = actions.getLonjaPrices();
        return (
          <>
            <h2>Lonja (Pescheria) — Subasta</h2>
            <div className="grid-3">
              <div className="subcard"><strong>Lonja</strong><p>{vL} mon.</p><button className="primary" onClick={() => actions.sell(vL, 'Pescheria', 'Lonja')}>Vender</button></div>
              <div className="subcard"><strong>Trattoria</strong><p>{vT} mon.</p><button className="primary" onClick={() => actions.sell(vT, 'Pueblo', 'Trattoria')}>Vender</button></div>
              <div className="subcard"><strong>Hoteles</strong><p>{vH} mon.</p><button className="primary" disabled={G.eraIdx < 2} onClick={() => actions.sell(vH, 'Hoteleros', 'Hoteles')}>Entregar</button></div>
            </div>
          </>
        );
      }

      case 'tierra':
        return (
          <>
            <h2>En Tierra ({G.dayState.tierraActionsLeft}/3)</h2>
            {modal.payload && <p className="badge warn">{modal.payload}</p>}
            <div className="grid-3">
              <div className="subcard"><strong>Casa Scarpa</strong><p>+6 Moral</p><button onClick={() => actions.tierraAct('casa')}>Descansar</button></div>
              <div className="subcard"><strong>Muelle</strong><p>+15% aparejos</p><button onClick={() => actions.tierraAct('muelle')}>Remendar</button></div>
              <div className="subcard"><strong>Pueblo</strong><p>+4 Pueblo</p><button onClick={() => actions.tierraAct('pueblo')}>Visitar</button></div>
              <div className="subcard">
                <strong>Squero (Astillero)</strong><p>Reparar casco, velas, motor</p>
                <div className="row-actions" style={{ marginTop: 6 }}>
                  <button className="gold" onClick={() => actions.sailToDock('squero')}>Ir navegando</button>
                  <button onClick={actions.openSquero}>Entrar</button>
                </div>
              </div>
              <div className="subcard">
                <strong>Veleria (Taller 3D)</strong><p>Diseñar y pintar velas</p>
                <div className="row-actions" style={{ marginTop: 6 }}>
                  <button className="gold" onClick={() => actions.sailToDock('veleria')}>Ir navegando</button>
                  <button onClick={actions.openVeleria}>Entrar</button>
                </div>
              </div>
              <div className="subcard"><strong>Trattoria</strong><p>8 mon. (+5 Flotilla)</p><button disabled={G.money < 8} onClick={() => actions.tierraAct('trattoria')}>Invitar</button></div>
              <div className="subcard">
                <strong>Enseñar a {G.heir.name}</strong><p>Mar:{G.heir.seaCall} Tierra:{G.heir.landCall}</p>
                <button disabled={G.heir.taughtThisSeason} onClick={() => actions.teachHeir('sea')}>Mar</button>{' '}
                <button disabled={G.heir.taughtThisSeason} onClick={() => actions.teachHeir('land')}>Tierra</button>
              </div>
            </div>
            <div className="row-actions">
              <button className="gold" onClick={actions.exploreHarbor}>Navegar por el Puerto (3D)</button>
              <button className="primary" onClick={actions.endDay}>Dormir y Cerrar Día</button>
            </div>
          </>
        );

      case 'squero':
        return (
          <>
            <h2>Squero — Astillero (HI: {getHI(G)}%)</h2>
            <p>
              Casco: <strong>{Math.round(G.ship.casco)}%</strong> · Jarcia: <strong>{Math.round(G.ship.jarcia)}%</strong> ·
              Velas: <strong>{Math.round(G.ship.velas)}%</strong> · Pintura: <strong>{Math.round(G.ship.pintura)}%</strong>
            </p>
            <div className="subcard">
              <button disabled={G.money < 18 || G.dayState.tierraActionsLeft <= 0} onClick={() => actions.squeroAction('trad')}>
                Reparación Tradicional (18 mon., 1 acc., +25 todo)
              </button><br /><br />
              <button disabled={G.money < 9 || G.dayState.tierraActionsLeft <= 0} onClick={() => actions.squeroAction('fast')}>
                Parche Rápido (9 mon., 1 acc., +20 casco, –4 pintura)
              </button><br /><br />
              {G.eraIdx >= 1 && !G.ship.hasMotor && (
                <button className="gold" onClick={() => actions.squeroAction('motor')}>
                  Motor Ansaldo (180 m. / pagaré)
                </button>
              )}
            </div>
            <div className="row-actions">
              <button className="gold" onClick={actions.exploreHarbor}>Zarpar al Puerto (3D)</button>
              <button onClick={actions.backToTierra}>Menú de Tierra</button>
            </div>
          </>
        );

      case 'veleria': {
        const updateHeraldry = (patch) => {
          const next = { ...heraldry, ...patch };
          setHeraldry(next);
          actions.previewHeraldry(next);
        };
        return (
          <>
            <h2>Veleria — Heráldica 3D</h2>
            <p><small>Vista previa en vivo sobre la Teresina (6 mon., 1 acc., +25 pintura).</small></p>
            <div className="subcard" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <label>
                <strong>Color base:</strong><br />
                <select value={heraldry.base} onChange={e => updateHeraldry({ base: e.target.value })} style={{ width: '100%' }}>
                  {HERALDRY_COLORS.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </label>
              <label>
                <strong>Color acento:</strong><br />
                <select value={heraldry.accent} onChange={e => updateHeraldry({ accent: e.target.value })} style={{ width: '100%' }}>
                  {HERALDRY_COLORS.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </label>
              <label>
                <strong>Geometría:</strong><br />
                <select value={heraldry.geom} onChange={e => updateHeraldry({ geom: e.target.value })} style={{ width: '100%' }}>
                  {HERALDRY_GEOM.map(g => <option key={g} value={g}>{g}</option>)}
                </select>
              </label>
              <label>
                <strong>Emblema:</strong><br />
                <select value={heraldry.emblem} onChange={e => updateHeraldry({ emblem: e.target.value })} style={{ width: '100%' }}>
                  {HERALDRY_EMBLEMS.map(e => <option key={e} value={e}>{e}</option>)}
                </select>
              </label>
              <button
                className="primary"
                disabled={G.money < 6 || G.dayState.tierraActionsLeft <= 0}
                onClick={() => actions.paintHeraldry(heraldry)}
              >
                Repintar Velas 3D (6 mon.)
              </button>
            </div>
            <div className="row-actions">
              <button className="gold" onClick={actions.exploreHarbor}>Volver al Puerto (3D)</button>
              <button onClick={actions.backToTierra}>Menú de Tierra</button>
            </div>
          </>
        );
      }

      case 'settlement':
        return (
          <>
            <h2>Liquidación Estacional</h2>
            <ul>{modal.payload.notes.map((n, i) => <li key={i}>{n}</li>)}</ul>
            <div className="row-actions"><button className="primary" onClick={actions.nextSeason}>Comenzar {SEASONS[G.seasonIdx].name} {G.year}</button></div>
          </>
        );

      case 'interlude': {
        const { notes, skipped, net, eraChanged } = modal.payload;
        return (
          <>
            <h2>{eraChanged ? `Traspaso: ${ERAS[G.eraIdx].name}` : `Interludio hasta ${G.year}`}</h2>
            <p><strong>Patrón:</strong> {ERAS[G.eraIdx].patron}</p>
            <ul>
              {notes.map((n, i) => <li key={i}>{n}</li>)}
              {skipped > 0 && <li>Auto-simulados {skipped} años: {net >= 0 ? '+' : ''}{net} mon.</li>}
            </ul>
            <div className="row-actions"><button className="primary" onClick={actions.startAlba}>Zarpar en {G.year}</button></div>
          </>
        );
      }

      case 'epilogue': {
        const score = computeLegacyScore(G);
        const best = Math.max(loadLegacy().bestScore, score.total);
        return (
          <>
            <h1>Epílogo — 1990+: Museo de la Laguna</h1>
            <div className="quote">"Lo que queda: el casco, las velas, las cuentas saldadas, el nombre en la proa." — Marta Scarpa</div>
            <div className="subcard"><ul>
              <li>Integridad Histórica (HI): <strong>{getHI(G)}%</strong></li>
              <li>Cicatrices: <strong>{G.ship.scars.length}</strong></li>
              <li>Unidad Familiar: <strong>{G.heir.familyUnity}%</strong></li>
              <li>Saberes: <strong>{G.knowledge.map(id => SABERES[id]?.name).join(', ')}</strong></li>
            </ul></div>
            <h2>Legado: {score.total} pts — {score.rank}</h2>
            <div className="subcard"><ul>
              {score.parts.map(p => <li key={p.label}>{p.label}: <strong>{p.value}</strong>/100</li>)}
            </ul>
              <small>Récord: {best} pts · Los bancos que dejes exhaustos heredarán la siguiente dinastía.</small>
            </div>
            <div className="row-actions"><button className="primary" onClick={actions.reset}>Nueva Dinastía (1948)</button></div>
          </>
        );
      }

      case 'defeat': {
        const score = computeLegacyScore(G);
        return (
          <>
            <h1 style={{ color: 'var(--bad)' }}>Fin de la Travesía ({G.year})</h1>
            <p>{G.stats.sunk ? 'La Teresina se hundió en el temporal.' : 'Embargo judicial: aparejos a 0.'}</p>
            <p>Legado: <strong>{score.total} pts</strong> — {score.rank}. El mar recordará lo que sacaste de él.</p>
            <div className="row-actions"><button className="danger" onClick={actions.reset}>Reintentar (1948)</button></div>
          </>
        );
      }

      case 'factions':
        return (
          <>
            <h2>Facciones, Saberes y Cicatrices</h2>
            <div className="grid-2">
              <div className="subcard">{Object.entries(G.factions).map(([k, v]) => <div key={k}><strong>{k}:</strong> {v}/100</div>)}</div>
              <div className="subcard">
                <strong>Saberes ({G.knowledge.length}/6):</strong>
                <ul>{G.knowledge.map(id => <li key={id}><strong>{SABERES[id]?.name}</strong></li>)}</ul>
                <strong>Reliquias:</strong> {G.heirlooms.join(', ')}
              </div>
            </div>
            <div className="row-actions"><button className="primary" onClick={actions.closeFactions}>Cerrar</button></div>
          </>
        );

      default:
        return null;
    }
  };

  const isSidePanel = modal.type === 'veleria';

  return (
    <div id="modal-overlay" className={isSidePanel ? 'side-mode' : ''}>
      <div id="modal-box" className={isSidePanel ? 'side-panel' : ''}>{renderContent()}</div>
    </div>
  );
}