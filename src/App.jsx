import React, { useRef, useState, useEffect, useCallback, useMemo } from 'react';
import { GameEngine } from './engine/simulation.js';
import { HARBOR_DOCKS } from './data/gameData.js';
import { getNearestDock, getDockDistances } from './engine/harborNav.js';
import { NAV_MODE } from './scene3d/WorldScene.js';
import SeaCanvas from './components/SeaCanvas.jsx';
import HudOverlay from './components/HudOverlay.jsx';
import PhaseModal from './components/PhaseModal.jsx';

const CAST_RANGE_M = 24;
const TOAST_MS = 2500;

function resolveInitialModal(engine) {
  const G = engine.state;
  if (G.phase === 'mar') { return { type: 'hidden', payload: null }; }
  if (G.phase === 'alba') {
    const pending = engine.getPending();
    if (pending) { return { type: pending.kind, payload: pending.data }; }
  }
  if ((G.phase === 'settlement' || G.phase === 'interlude') && G.pendingModal) {
    return { type: G.phase, payload: G.pendingModal };
  }
  return { type: G.phase, payload: null };
}

export default function App() {
  const engine = useMemo(() => new GameEngine(), []);

  const worldRef = useRef(null);
  const prevModalRef = useRef(null);
  const toastTimerRef = useRef(null);
  const [, setTick] = useState(0);
  const refresh = useCallback(() => setTick((t) => t + 1), []);

  const [modal, setModal] = useState(() => resolveInitialModal(engine));
  const [logs, setLogs] = useState(['Botadura en Murano (1948). ¡Todo listo para zarpar!']);
  const [camLabel, setCamLabel] = useState('Órbita');
  const [seaPhys, setSeaPhys] = useState({ x: 0, z: 6 });
  const [castToast, setCastToast] = useState(null);

  const showToast = useCallback((msg) => {
    if (toastTimerRef.current) { clearTimeout(toastTimerRef.current); }
    setCastToast({ msg, t: Date.now() });
    toastTimerRef.current = setTimeout(() => {
      setCastToast(null);
      toastTimerRef.current = null;
    }, TOAST_MS);
  }, []);

  useEffect(() => () => {
    if (toastTimerRef.current) { clearTimeout(toastTimerRef.current); }
  }, []);

  useEffect(() => {
    if (engine.state.phase === 'mar') {
      worldRef.current?.spawnFlotilla();
    }
  }, [engine]);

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

  useEffect(() => {
    const mode = engine.state.phase === 'tierra' && modal.type === 'hidden'
      ? NAV_MODE.HARBOR
      : NAV_MODE.LOCKED;
    worldRef.current?.setHarborNav(mode);
  }, [engine.state.phase, modal.type]);

  const nearestDock = engine.state.phase === 'tierra'
    ? getNearestDock(seaPhys.x, seaPhys.z)
    : null;
  const dockDistances = useMemo(
    () => getDockDistances(seaPhys.x, seaPhys.z),
    [seaPhys.x, seaPhys.z]
  );

  useEffect(() => {
    const onKey = (e) => {
      if (e.key.toLowerCase() !== 'e') { return; }
      if (engine.state.phase !== 'tierra' || modal.type !== 'hidden' || !nearestDock) { return; }
      setModal({ type: nearestDock.modal, payload: null });
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [engine, modal.type, nearestDock]);

  const actions = {
    startAlba: () => engine.startAlba(),
    openPrep: () => {
      if (engine.state.ship.aparejos <= 0) return alert('Aparejos al 0%. Repáralos en Tierra.');
      setModal({ type: 'prep', payload: null });
    },
    backToAlba: () => setModal({ type: 'alba', payload: null }),
    stayInPort: () => engine.stayInPort(),
    resolveEvent: (opt) => engine.resolveHistoricalEvent(opt),
    resolveDilemma: (opt) => engine.resolveDilemma(opt),
    depart: (opts) => engine.prepareDeparture(opts),
    resolveCriba: (rel, juv, zoneId) => {
      const st = engine.resolveCriba(rel, juv, zoneId);
      worldRef.current?.syncVisuals();
      if (st === 'storm') {
        const info = engine.prepareStorm();
        if (info.fatal) { setModal({ type: 'defeat', payload: null }); }
        else { setModal({ type: 'storm', payload: { ...info, escortName: info.hasEscort ? worldRef.current?.setStormEscort(true) : null } }); }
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
    getLonjaPrices: () => engine.getLonjaPrices(),
    sell: (amt, fac, lbl) => {
      engine.sellCatch(amt, fac, lbl);
      worldRef.current?.syncVisuals();
    },
    tierraAct: (kind) => engine.performTierraAction(kind),
    teachHeir: (path) => {
      if (engine.teachHeir(path)) {
        engine.consumeTierraAction();
      }
    },
    openSquero: () => setModal({ type: 'squero', payload: null }),
    openVeleria: () => setModal({ type: 'veleria', payload: null }),
    exploreHarbor: () => {
      worldRef.current?.syncVisuals();
      setModal({ type: 'hidden', payload: null });
    },
    sailToDock: (dockId) => {
      worldRef.current?.syncVisuals();
      setModal({ type: 'hidden', payload: null });
      worldRef.current?.sailToDock(dockId);
    },
    previewHeraldry: (heraldry) => worldRef.current?.previewHeraldry(heraldry),
    backToTierra: () => {
      worldRef.current?.syncVisuals();
      setModal({ type: 'tierra', payload: '' });
    },
    squeroAction: (kind) => engine.performSqueroAction(kind),
    paintHeraldry: (heraldry) => engine.paintHeraldry(heraldry),
    endDay: () => engine.endDay(),
    nextSeason: () => {
      if (engine.state.stats.bankrupt) { setModal({ type: 'defeat', payload: null }); }
      else { engine.startAlba(); }
    },
    reset: () => engine.resetCampaign(),
    closeFactions: () => {
      const prev = prevModalRef.current;
      prevModalRef.current = null;
      if (prev) {
        setModal(prev);
        return;
      }
      setModal(resolveInitialModal(engine));
    }
  };

  return (
    <>
      <SeaCanvas
        ref={worldRef}
        getState={() => engine.state}
        onArrived={(dockId) => {
          if (dockId && HARBOR_DOCKS[dockId]) {
            const dock = HARBOR_DOCKS[dockId];
            setLogs(l => [`Atracado en ${dock.name}.`, ...l]);
            setModal({ type: dock.modal, payload: null });
            return;
          }
          setLogs(l => ['Has llegado al caladero. Ya puedes echar el aparejo.', ...l]);
        }}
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
        harborNav={engine.state.phase === 'tierra' && modal.type === 'hidden'}
        nearestDock={nearestDock}
        dockDistances={dockDistances}
        onEnterDock={(dock) => setModal({ type: dock.modal, payload: null })}
        onSailToDock={(dockId) => actions.sailToDock(dockId)}
        onOpenTierraMenu={() => setModal({ type: 'tierra', payload: '' })}
        onToggleCam={() => setCamLabel(worldRef.current?.toggleCameraMode() || 'Órbita')}
        onOpenFactions={() => {
          if (modal.type !== 'factions') { prevModalRef.current = modal; }
          setModal({ type: 'factions', payload: null });
        }}
        onReset={() => { if (confirm('¿Reiniciar la campaña desde 1948?')) { engine.resetCampaign(); } }}
        onHelmKey={(k, down) => worldRef.current?.setKey(k, down)}
        onAutopilot={() => {
          const t = engine.getActiveTarget();
          const dist = Math.hypot(t.x - seaPhys.x, t.z - seaPhys.z);
          if (worldRef.current?.isAutopilotActive() || dist < CAST_RANGE_M) { return; }
          const G = engine.state;
          const bNav = G.ship.hasMotor && G.dayState.fuelBought > 0 ? 1 : t.blocks;
          if (G.ship.hasMotor && G.dayState.fuelBought > 0) { G.dayState.fuelBought--; }
          engine.advanceBlocks(bNav);
          worldRef.current?.setAutopilot(t);
          refresh();
        }}
        onCast={() => {
          const res = engine.performCast();
          if (res.status === 'night' || res.status === 'closed') {
            refresh();
            return;
          }
          worldRef.current?.triggerCastAnimation();
          worldRef.current?.syncVisuals();
          if (res.status === 'criba') {
            setModal({ type: 'criba', payload: res });
          } else if (res.status === 'storm') {
            const info = engine.prepareStorm();
            if (info.fatal) { setModal({ type: 'defeat', payload: null }); }
            else { setModal({ type: 'storm', payload: { ...info, escortName: info.hasEscort ? worldRef.current?.setStormEscort(true) : null } }); }
          } else {
            showToast('Red echada. Captura registrada en bodega.');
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