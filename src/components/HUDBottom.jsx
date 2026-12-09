import { useGame } from '../context/GameContext.jsx';
import { ZONES } from '../data/constants.js';

export function HUDBottom() {
  const { state, dispatch } = useGame();
  
  const canCast = state.fishingState === 'fishing' && state.dayState.timeBlock < 8;
  const canReturn = state.fishingState !== 'idle';
  const zone = state.currentZone ? ZONES[state.currentZone.id] : null;
  
  const handleKeyDown = (e) => {
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT' || e.target.tagName === 'TEXTAREA') return;
    const bp = { current: { targetHeading: 0, targetSpeed: 0 } }; // Will be handled by Scene3D
  };

  return (
    <div id="hud-bottom" className="hud-bottom">
      <div className="card" id="log-box" aria-live="polite" aria-atomic="false">
        {state.lastLog.map((line, i) => (
          <p key={i}>{line}</p>
        ))}
      </div>
      
      <div className="card" id="sea-controls" style={{display: state.showSeaControls ? 'flex' : 'none'}}>
        <div style={{fontSize: '11.5px', marginBottom: '2px'}}>
          <strong>W/S</strong> avante · <strong>A/D</strong> timón · Arrastra ratón para orbitar · Rueda para zoom
        </div>
        <div className="helm-pad">
          <button 
            id="btn-left" 
            aria-label="Virar a babor (tecla A)"
            onMouseDown={() => { /* handled by Scene3D */ }}
            onTouchStart={() => { /* handled by Scene3D */ }}
          >
            ◄ Babor (A)
          </button>
          <button 
            id="btn-fwd" 
            className="primary" 
            aria-label="Avanzar (tecla W)"
            onMouseDown={() => { /* handled by Scene3D */ }}
            onTouchStart={() => { /* handled by Scene3D */ }}
          >
            ▲ Avante (W)
          </button>
          <button 
            id="btn-right" 
            aria-label="Virar a estribor (tecla D)"
            onMouseDown={() => { /* handled by Scene3D */ }}
            onTouchStart={() => { /* handled by Scene3D */ }}
          >
            Estribor (D) ►
          </button>
          <button 
            id="btn-autopilot" 
            className="gold" 
            aria-label="Activar rumbo automático al caladero"
            onClick={() => dispatch({ type: 'TOGGLE_AUTOPILOT' })}
          >
            {state.autopilot ? 'Rumbo: ON' : 'Rumbo Automático'}
          </button>
          <button 
            id="btn-cast" 
            className="primary" 
            disabled={!canCast}
            aria-label="Echar aparejo de pesca (consume 1 bloque)"
            onClick={() => dispatch({ type: 'ADVANCE_TIME_BLOCK' })}
          >
            Echar Aparejo (1 blq)
          </button>
          <button 
            id="btn-return" 
            disabled={!canReturn}
            aria-label="Regresar a puerto y terminar jornada"
            onClick={() => dispatch({ type: 'RETURN_TO_PORT' })}
          >
            Regresar a Puerto
          </button>
        </div>
        
        {state.fishingState === 'idle' && state.showSeaControls && (
          <div style={{marginTop: '10px'}}>
            <strong>Seleccionar caladero:</strong>
            <div style={{display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: '6px'}}>
              {Object.values(ZONES).map(z => (
                <button
                  key={z.id}
                  className={state.selectedZoneId === z.id ? 'primary' : ''}
                  onClick={() => dispatch({ type: 'SELECT_ZONE', payload: z.id })}
                  style={{fontSize: '11px', padding: '4px 8px'}}
                >
                  {z.name} ({z.blocks} blq)
                </button>
              ))}
            </div>
            <button 
              className="primary" 
              style={{marginTop: '8px', width: '100%'}}
              onClick={() => dispatch({ type: 'SET_SAIL' })}
              disabled={state.dayState.timeBlock + (zone?.blocks || 1) > 8}
            >
              Zarpar
            </button>
          </div>
        )}
        
        {state.fishingState !== 'idle' && (
          <div style={{marginTop: '10px', fontSize: '12px', textAlign: 'center'}}>
            Bloque: {state.dayState.timeBlock}/8 · 
            {state.fishingState === 'traveling' && zone ? `Viaje: ${state.travelProgress}/${calcTravelBlocks(zone, state.ship)}` : ''}
            {state.fishingState === 'fishing' ? ' · Pescando...' : ''}
            {state.fishingState === 'returning' && zone ? ` · Vuelta: ${state.travelProgress}/${calcTravelBlocks(zone, state.ship)}` : ''}
          </div>
        )}
      </div>
    </div>
  );
}

function calcTravelBlocks(zone, ship) {
  if (ship.hasMotor && ship.motor > 0) return Math.max(1, zone.blocks - 1);
  return zone.blocks;
}