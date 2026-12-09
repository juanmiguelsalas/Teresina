import { useGame } from '../context/GameContext.jsx';
import { CLAM_BANKS_INIT } from '../data/constants.js';

function BarRow({ label, value, max = 100, unit = '%' }) {
  const pct = Math.max(0, Math.min(100, (value / max) * 100));
  const fillClass = pct >= 60 ? '' : pct >= 30 ? 'mid' : 'low';
  return (
    <div className="bar-row">
      <div className="bar-label"><span>{label}</span><span>{value}{unit}</span></div>
      <div className="bar-bg"><div className={`bar-fill ${fillClass}`} style={{width: `${pct}%`}} /></div>
    </div>
  );
}

export function HUDRight() {
  const { state } = useGame();
  
  if (window.innerWidth <= 820) return null; // Hidden on mobile per CSS
  
  const totalWeight = state.hold.fish.reduce((sum, f) => sum + f.weight, 0);
  const holdPct = (totalWeight / state.hold.maxWeight) * 100;
  
  const seaStatusVisible = state.fishingState !== 'idle' && state.currentZone;
  
  return (
    <div id="hud-right" className="hud-right">
      <div className="card">
        <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px'}}>
          <strong>Bragozzo "Teresina"</strong>
          <span className={`badge ${hiClass(state.ship.hi)}`}>HI {state.ship.hi}%</span>
        </div>
        <div id="ui-bars">
          <BarRow label="HI" value={state.ship.hi} max={state.ship.maxHI} />
          <BarRow label="Velas" value={state.ship.sails} />
          <BarRow label="Jarcia" value={state.ship.rigging} />
          {state.ship.hasMotor && <BarRow label="Motor" value={100 - state.ship.engineWear} />}
        </div>
        <div style={{marginTop: '6px', fontSize: '11px'}}>
          Cicatrices: <strong>{(state.ship.maxHI - 100) / 50}</strong> · 
          Rec. velas: <strong>{state.ship.recognition}</strong>
        </div>
      </div>
      
      <div className="card">
        <strong>Bodega / Captura</strong>
        <div style={{marginTop: '4px', fontSize: '12px'}}>
          {state.hold.fish.length === 0 ? 'Vacía' : (
            <div>
              {state.hold.fish.map((f, i) => (
                <div key={i}>{f.species} ({f.size}) {f.value} mon · {f.weight}kg</div>
              ))}
              <div style={{marginTop: '4px', fontWeight: 'bold'}}>
                Total: {state.hold.fish.reduce((s, f) => s + f.value, 0)} mon · {totalWeight}/{state.hold.maxWeight}kg
              </div>
            </div>
          )}
        </div>
      </div>
      
      {seaStatusVisible && (
        <div className="card" id="ui-sea-status">
          <strong>Situación en la Mar</strong>
          <div style={{marginTop: '4px', fontSize: '12px'}}>
            <div>Zona: {state.currentZone.name}</div>
            <div>Estado: {state.fishingState === 'traveling' ? `Navegando (${state.travelProgress}/${calcTravelBlocks(state.currentZone, state.ship)})` : 
                        state.fishingState === 'fishing' ? 'Pescando...' : 'Regresando...'}</div>
            <div>Tiempo: {state.currentWeather?.name || 'Desconocido'}</div>
          </div>
        </div>
      )}
    </div>
  );
}

function hiClass(hi) {
  return hi >= 60 ? 'ok' : hi >= 30 ? 'warn' : 'bad';
}

function calcTravelBlocks(zone, ship) {
  if (ship.hasMotor && ship.motor > 0) return Math.max(1, zone.blocks - 1);
  return zone.blocks;
}