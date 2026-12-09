import { useGame } from '../context/GameContext.jsx';
import { SEASONS, ERAS } from '../data/constants.js';

export function HUDTop() {
  const { state, dispatch } = useGame();
  
  const era = ERAS[state.eraIdx];
  const season = SEASONS[state.seasonIdx];
  const debtCount = state.bills.length;
  const debtAmount = debtCount > 0 ? state.bills[0].amount : 0;
  
  const moralClass = state.moral >= 60 ? 'ok' : state.moral >= 30 ? 'warn' : 'bad';
  const hiClass = state.ship.hi >= 60 ? 'ok' : state.ship.hi >= 30 ? 'warn' : 'bad';

  return (
    <div id="hud-top" className="hud-top">
      <div className="card hud-grid">
        <div><span className="badge">{era.name}</span></div>
        <div className="stat">Patrón: <strong>{era.patron}</strong></div>
        <div className="stat">Fecha: <strong>{season.name} {state.year} · Día {state.dayState.day}/{season.days}</strong></div>
        <div className="stat">Hora: <strong>{4 + state.dayState.timeBlock * 1.5}:00 (Bloque {state.dayState.timeBlock + 1}/8)</strong></div>
        <div className="stat">Caja: <strong>{state.money}</strong> mon.</div>
        <div className="stat">Letras: <strong>{debtCount} × {debtAmount}</strong></div>
        <div className="stat">Moral: <strong className={moralClass}>{state.moral}%</strong></div>
      </div>
      <div className="card" style={{display: 'flex', gap: '6px', alignItems: 'center', flexWrap: 'wrap'}}>
        <button id="btn-cam" onClick={() => dispatch({ type: 'TOGGLE_CAMERA' })}>
          Cámara: {state.cameraMode === 'orbit' ? 'Órbita' : state.cameraMode === 'chase' ? 'Persecución' : 'Primera persona'}
        </button>
        <button id="btn-audio" onClick={() => dispatch({ type: 'SET_AUDIO', payload: !state.audioEnabled })}>
          Audio: {state.audioEnabled ? 'ON' : 'OFF'}
        </button>
        <button id="btn-factions" onClick={() => dispatch({ type: 'SHOW_FACTIONS_MODAL' })}>
          Facciones y Saberes
        </button>
        <button id="btn-reset" className="danger" onClick={() => dispatch({ type: 'RESET_GAME' })}>
          Reiniciar
        </button>
      </div>
    </div>
  );
}