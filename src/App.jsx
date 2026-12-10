import React, { useRef, useState, useEffect, useCallback, useMemo } from 'react';
import { GameEngine } from './engine/simulation.js';
import SeaCanvas from './components/SeaCanvas.jsx';
import HudOverlay from './components/HudOverlay.jsx';
import PhaseModal from './components/PhaseModal.jsx';

export default function App() {
  const engine = useMemo(() => new GameEngine(), []);

  const worldRef = useRef(null);
  const [, setTick] = useState(0);
  const refresh = useCallback(() => setTick(t => t + 1), []);

  const [modal, setModal] = useState({ type: engine.state.phase, payload: null });
  const [logs, setLogs] = useState(['Botadura en Murano (1948). ¡Todo listo para zarpar!']);
  const [camLabel, setCamLabel] = useState('Órbita');
  const [seaPhys, setSeaPhys] = useState({ x: 0, z: 6 });
  const [castToast, setCastToast] = useState(null);

  useEffect(() => {
    engine.bind({
      onLog: (msg) => {
        const G = engine.state;
        setLogs(prev => [`[${G.year} D${G.day}] ${msg}`, ...prev].slice(0, 30));
      },
      onPhaseChange: (phase, payload = null) => {
        if (phase === 'mar') {
          worldRef.current?.resetBoatToPort();
          worldRef.current?.spawnFlotilla();
          setModal({ type: 'hidden', payload: null });
        } else {
          setModal({ type: phase, payload });
        }
        refresh();
      },
      onVisualSync: () => worldRef.current?.syncVisuals()
    });
  }, [engine, refresh]);

  const actions = {
    startAlba: () => engine.startAlba(),
    openPrep: () => {
      if (engine.state.ship.aparejos <= 0) return alert('Aparejos al 0%. Repáralos en Tierra.');
      setModal({ type: 'prep', payload: null });
    },
    backToAlba: () => setModal({ type: 'alba', payload: null }),
    stayInPort: () => {
      engine.state.phase = 'tierra';
      engine.state.dayState.tierraActionsLeft = 3;
      setModal({ type: 'tierra', payload: '' });
      refresh();
    },
    resolveEvent: (opt) => engine.resolveHistoricalEvent(opt),
    depart: (opts) => engine.prepareDeparture(opts),
    resolveCriba: (rel, juv, zoneId) => {
      const st = engine.resolveCriba(rel, juv, zoneId);
      worldRef.current?.syncVisuals();
      if (st === 'storm') {
        const info = engine.prepareStorm();
        if (info.fatal) setModal({ type: 'defeat', payload: null });
        else setModal({ type: 'storm', payload: { ...info, escortName: info.hasEscort ? worldRef.current?.setStormEscort(true) : null } });
      } else {
        setModal({ type: 'hidden', payload: null });
      }
      refresh();
    },
    resolveStorm: (dmg, lighten, wind) => {
      worldRef.current?.setStormEscort(false);
      if (engine.applyStormDamage(dmg, lighten, wind)) {
        worldRef.current?.syncVisuals();
        setModal({ type: 'hidden', payload: null });
      }
      refresh();
    },
    closeModal: () => setModal({ type: 'hidden', payload: null }),
    sell: (amt, fac, lbl) => {
      engine.sellCatch(amt, fac, lbl);
      worldRef.current?.syncVisuals();
    },
    tierraAct: (kind) => {
      const G = engine.state;
      if (kind === 'casa') G.moral = Math.min(100, G.moral + 6);
      if (kind === 'muelle') G.ship.aparejos = Math.min(100, G.ship.aparejos + 15);
      if (kind === 'pueblo') G.factions.Pueblo = Math.min(100, G.factions.Pueblo + 4);
      if (kind === 'trattoria') { G.money -= 8; G.factions.Flotilla = Math.min(100, G.factions.Flotilla + 5); }
      G.dayState.tierraActionsLeft--;
      engine.save();
      if (G.dayState.tierraActionsLeft <= 0) engine.endDay();
      else refresh();
    },
    teachHeir: (path) => {
      engine.teachHeir(path);
      engine.state.dayState.tierraActionsLeft--;
      engine.save();
      if (engine.state.dayState.tierraActionsLeft <= 0) engine.endDay();
      else refresh();
    },
    openSquero: () => setModal({ type: 'squero', payload: null }),
    backToTierra: () => setModal({ type: 'tierra', payload: '' }),
    squeroAction: (kind) => {
      const G = engine.state;
      if (kind === 'trad') { G.money -= 18; ['casco','jarcia','velas','pintura'].forEach(k => G.ship[k] = Math.min(100, G.ship[k] + 25)); G.dayState.tierraActionsLeft--; }
      if (kind === 'fast') { G.money -= 9; G.ship.casco = Math.min(100, G.ship.casco + 20); G.ship.pintura = Math.max(0, G.ship.pintura - 4); G.dayState.tierraActionsLeft--; }
      if (kind === 'motor') {
        if (G.money >= 180) G.money -= 180; else for (let i = 0; i < 8; i++) G.bills.push({ amount: 26, due: 'Ansaldo', orig: false });
        G.ship.hasMotor = true; G.ship.motor = 100;
      }
      engine.save();
      setModal({ type: 'tierra', payload: '' });
      refresh();
    },
    paintHeraldry: (heraldry) => {
      const G = engine.state;
      G.money -= 6;
      G.ship.heraldry = heraldry;
      G.ship.pintura = 100;
      worldRef.current?.syncVisuals();
      engine.save();
      refresh();
    },
    endDay: () => engine.endDay(),
    nextSeason: () => {
      if (engine.state.stats.bankrupt) setModal({ type: 'defeat', payload: null });
      else engine.startAlba();
    },
    reset: () => engine.resetCampaign(),
    closeFactions: () => {
      const p = engine.state.phase;
      setModal({ type: p === 'mar' ? 'hidden' : p, payload: null });
    }
  };

  return (
    <>
      <SeaCanvas
        ref={worldRef}
        getState={() => engine.state}
        onArrived={() => setLogs(l => ['Has llegado al caladero. Ya puedes echar el aparejo.', ...l])}
        onSeaTick={(phys) => setSeaPhys(phys)}
        onPatrolIntercept={(closedBank) => {
          const res = engine.resolvePatrolInspection(closedBank);
          setModal({ type: 'patrol', payload: res });
          refresh();
        }}
      />

      <HudOverlay
        state={engine.state}
        logs={logs}
        camLabel={camLabel}
        seaPhys={seaPhys}
        target={engine.getActiveTarget()}
        onToggleCam={() => setCamLabel(worldRef.current?.toggleCameraMode() || 'Órbita')}
        onOpenFactions={() => setModal({ type: 'factions', payload: null })}
        onReset={() => { if (confirm('¿Reiniciar la campaña desde 1948?')) engine.resetCampaign(); }}
        onHelmKey={(k, down) => worldRef.current?.setKey(k, down)}
        onAutopilot={() => {
          const t = engine.getActiveTarget();
          const G = engine.state;
          const bNav = G.ship.hasMotor && G.dayState.fuelBought > 0 ? 1 : t.blocks;
          if (G.ship.hasMotor && G.dayState.fuelBought > 0) G.dayState.fuelBought--;
          engine.advanceBlocks(bNav);
          worldRef.current?.setAutopilot(t);
          refresh();
        }}
        onCast={() => {
          worldRef.current?.triggerCastAnimation();
          const res = engine.performCast();
          worldRef.current?.syncVisuals();
          if (res.status === 'criba') setModal({ type: 'criba', payload: res });
          else if (res.status === 'storm') {
            const info = engine.prepareStorm();
            if (info.fatal) setModal({ type: 'defeat', payload: null });
            else setModal({ type: 'storm', payload: { ...info, escortName: info.hasEscort ? worldRef.current?.setStormEscort(true) : null } });
          } else {
            setCastToast({ msg: 'Red echada. Captura registrada en bodega.', t: Date.now() });
            setTimeout(() => setCastToast(null), 2500);
          }
          refresh();
        }}
        onReturn={() => engine.finishSeaDay()}
      />

      {castToast && (
        <div className="card" style={{
          position: 'fixed', bottom: 24, left: '50%', transform: 'translateX(-50%)',
          background: 'var(--ok)', color: '#0b2a1e', padding: '10px 16px',
          borderRadius: 8,           border: '1px solid var(--ok)', zIndex: 50,
          boxShadow: '0 4px 12px rgba(0,0,0,0.35)', fontWeight: 600, fontSize: '0.95rem'
        }}>{castToast.msg}</div>
      )}

      <PhaseModal modal={modal} state={engine.state} actions={actions} />
    </>
  );
}