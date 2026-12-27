import React, { useRef, useState, useEffect, useCallback, useMemo } from 'react';
import { GameEngine } from './engine/simulation.js';
import { HARBOR_DOCKS, PORTS } from './data/gameData.js';
import { getNearestDock, getNearestPort, getDockDistances } from './engine/harborNav.js';
import { NAV_MODE, SEA_LOCK, DRAWER_OFFSET } from './scene3d/WorldScene.js';
import { PICK_KIND } from './scene3d/WorldPicker.js';
import SeaCanvas from './components/SeaCanvas.jsx';
import HudOverlay from './components/HudOverlay.jsx';
import LogbookDrawer, { DRAWER_TAB, isCinematicModal, isDrawerLocked } from './components/LogbookDrawer.jsx';

const CAST_RANGE_M = 24;
const TOAST_MS = 2800;
const MAX_LOGS = 30;
const INITIAL_LOG = 'Botadura en Murano (1948). ¡Todo listo para zarpar!';
const PORT_SPAWN = Object.freeze({ x: 0, z: 26 });

function resolveInitialModal(engine) {
  const G = engine.state;
  if (G.phase === 'mar') {
    if (G.pendingModal && (G.pendingModal.type === 'criba' || G.pendingModal.type === 'storm')) {
      return G.pendingModal;
    }
    return { type: 'hidden', payload: null };
  }
  if (G.phase === 'alba') {
    const pending = engine.getPending();
    if (pending) { return { type: pending.kind, payload: pending.data }; }
  }
  if (G.phase === 'settlement' || G.phase === 'interlude') {
    if (G.pendingModal) {
      return { type: G.phase, payload: G.pendingModal };
    }
    return { type: 'alba', payload: null };
  }
  return { type: G.phase, payload: null };
}

export default function App() {
  const engine = useMemo(() => new GameEngine(), []);

  const worldRef = useRef(null);
  const toastTimerRef = useRef(null);
  const [, setTick] = useState(0);
  const refresh = useCallback(() => setTick((t) => t + 1), []);

  const [modal, setModal] = useState(() => resolveInitialModal(engine));
  const [drawerOpen, setDrawerOpen] = useState(() => {
    const init = resolveInitialModal(engine);
    return init.type !== 'hidden' && !isCinematicModal(init.type);
  });
  const [activeTab, setActiveTab] = useState(DRAWER_TAB.PHASE);
  const [logs, setLogs] = useState([INITIAL_LOG]);
  const [camLabel, setCamLabel] = useState('Órbita');
  const [seaPhys, setSeaPhys] = useState({ ...PORT_SPAWN });
  const [toast, setToast] = useState(null);
  const [hoverHit, setHoverHit] = useState(null);
  const [muted, setMuted] = useState(false);

  const pushLog = useCallback((msg) => {
    const G = engine.state;
    setLogs((prev) => [`[${G.year} D${G.day}] ${msg}`, ...prev].slice(0, MAX_LOGS));
  }, [engine]);

  const showToast = useCallback((msg) => {
    if (toastTimerRef.current) { clearTimeout(toastTimerRef.current); }
    setToast({ msg, t: Date.now() });
    toastTimerRef.current = setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, TOAST_MS);
  }, []);

  const openModalView = useCallback((type, payload = null) => {
    setHoverHit(null);
    setModal({ type, payload });
    if (type === 'hidden') {
      setDrawerOpen(false);
      return;
    }
    if (isCinematicModal(type)) {
      setDrawerOpen(false);
      return;
    }
    setActiveTab(DRAWER_TAB.PHASE);
    setDrawerOpen(true);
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
        pushLog(msg);
        showToast(msg);
      },
      onPhaseChange: (phase, payload = null) => {
        if (phase === 'mar') {
          worldRef.current?.resetBoatToPort();
          setSeaPhys({ ...PORT_SPAWN });
          worldRef.current?.spawnFlotilla();
          openModalView('hidden', null);
        } else {
          const shouldResetBoat =
            (phase === 'tierra' && payload !== '') ||
            phase === 'lonja' || phase === 'prologue' || phase === 'defeat' || phase === 'epilogue';
          if (shouldResetBoat) {
            worldRef.current?.resetBoatToPort();
            setSeaPhys({ ...PORT_SPAWN });
          }
          openModalView(phase, payload);
        }
        refresh();
      },
      onVisualSync: () => worldRef.current?.syncVisuals()
    });
  }, [engine, refresh, openModalView, showToast, pushLog]);

  // Habilita navegación en puerto cuando estamos en tierra sin bloqueo ni cuaderno abierto.
  const seaLocked = engine.state.phase === 'mar' && (isDrawerLocked(modal.type) || modal.type === 'secondary_port');
  const harborNav = engine.state.phase === 'tierra' && !drawerOpen && !isCinematicModal(modal.type);

  useEffect(() => {
    const mode = harborNav && !isDrawerLocked(modal.type)
      ? NAV_MODE.HARBOR
      : NAV_MODE.LOCKED;
    worldRef.current?.setHarborNav(mode);
  }, [harborNav, modal.type]);

  useEffect(() => {
    worldRef.current?.setSeaLocked(seaLocked ? SEA_LOCK.LOCKED : SEA_LOCK.OPEN);
  }, [seaLocked]);

  // Desplaza suavemente el encuadre 3D cuando el cuaderno lateral está visible.
  useEffect(() => {
    const visibleDrawer = drawerOpen && !isCinematicModal(modal.type);
    worldRef.current?.setDrawerOffset(visibleDrawer ? DRAWER_OFFSET.OPEN : DRAWER_OFFSET.CLOSED);
  }, [drawerOpen, modal.type]);

  const nearestDock = engine.state.phase === 'tierra'
    ? getNearestDock(seaPhys.x, seaPhys.z)
    : null;
  const nearestPort = engine.state.phase === 'mar'
    ? getNearestPort(seaPhys.x, seaPhys.z)
    : null;
  const dockDistances = useMemo(
    () => getDockDistances(seaPhys.x, seaPhys.z),
    [seaPhys.x, seaPhys.z]
  );

  useEffect(() => {
    const onKey = (e) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) { return; }
      if (e.key.toLowerCase() !== 'e') { return; }
      if (harborNav && nearestDock) {
        openModalView(nearestDock.modal, null);
        return;
      }
      if (engine.state.phase === 'mar' && !seaLocked && nearestPort) {
        openModalView('secondary_port', { portId: nearestPort.id });
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [engine, harborNav, nearestDock, nearestPort, seaLocked, openModalView]);

  const handlePick3D = useCallback((hit) => {
    const G = engine.state;
    if (isCinematicModal(modal.type) || isDrawerLocked(modal.type)) { return; }

    if (hit.kind === PICK_KIND.BOAT) {
      setActiveTab(DRAWER_TAB.SHIP);
      setDrawerOpen(true);
      return;
    }

    if (hit.kind === PICK_KIND.DOCK && G.phase === 'tierra') {
      if (modal.type === 'veleria') {
        worldRef.current?.syncVisuals();
      }
      const dock = HARBOR_DOCKS[hit.id];
      if (!dock) { return; }

      const dist = Math.hypot(dock.x - seaPhys.x, dock.z - seaPhys.z);
      if (dist <= dock.radius) {
        openModalView(dock.modal, null);
      } else {
        setDrawerOpen(false);
        setModal({ type: 'hidden', payload: null });
        worldRef.current?.sailToDock(dock.id);
        showToast(`Rumbo a ${dock.name}`);
      }
      return;
    }

    if (hit.kind === PICK_KIND.PORT && G.phase === 'mar') {
      const port = PORTS[hit.id];
      if (!port) { return; }
      const dist = Math.hypot(port.x - seaPhys.x, port.z - seaPhys.z);
      if (dist <= port.radius) {
        openModalView('secondary_port', { portId: port.id });
      } else {
        worldRef.current?.sailToPort(port.id);
        showToast(`Rumbo hacia ${port.shortName}`);
      }
      return;
    }

    if (hit.kind === PICK_KIND.ZONE && G.phase === 'mar') {
      const zone = engine.selectSeaTarget(hit.id);
      if (!zone) {
        showToast('Este caladero no está disponible en esta era o está cerrado.');
        return;
      }
      const dist = Math.hypot(zone.x - seaPhys.x, zone.z - seaPhys.z);
      if (dist >= CAST_RANGE_M) {
        engine.chargeNavLeg(zone);
      }
      worldRef.current?.setAutopilot(zone);
      showToast(`Rumbo hacia ${zone.name}`);
      refresh();
      return;
    }

    if (hit.kind === PICK_KIND.WATER && (G.phase === 'mar' || G.phase === 'tierra')) {
      if (G.phase === 'tierra' && drawerOpen) {
        if (modal.type === 'veleria') {
          worldRef.current?.syncVisuals();
        }
        openModalView('hidden', null);
      }
      worldRef.current?.sailToPoint(hit.x, hit.z);
    }
  }, [engine, modal.type, drawerOpen, seaPhys.x, seaPhys.z, openModalView, showToast, refresh]);

  // Revierte vista previa no pagada de Veleria y limpia modal plegable al cerrar el cuaderno.
  const closeDrawerSafe = useCallback(() => {
    if (modal.type === 'veleria') {
      worldRef.current?.syncVisuals();
    }
    if (!isDrawerLocked(modal.type)) {
      setModal({ type: 'hidden', payload: null });
    }
    setDrawerOpen(false);
  }, [modal.type]);

  const actions = {
    startAlba: () => engine.startAlba(),
    openPrep: () => {
      if (engine.state.ship.aparejos <= 0) {
        showToast('Aparejos al 0%. Repáralos en Tierra.');
        return;
      }
      openModalView('prep', null);
    },
    backToAlba: () => openModalView('alba', null),
    stayInPort: () => engine.stayInPort(),
    resolveEvent: (opt) => engine.resolveHistoricalEvent(opt),
    resolveDilemma: (opt) => engine.resolveDilemma(opt),
    depart: (opts) => engine.prepareDeparture(opts),
    resolveCriba: (rel, juv, zoneId) => {
      const st = engine.resolveCriba(rel, juv, zoneId);
      worldRef.current?.syncVisuals();
      if (st === 'storm') {
        const info = engine.prepareStorm();
        if (!info.fatal) {
          openModalView('storm', {
            ...info,
            escortName: info.hasEscort ? worldRef.current?.setStormEscort(true) : null
          });
        }
      } else {
        openModalView('hidden', null);
      }
      refresh();
    },
    resolveStorm: (dmg, lighten, wind) => {
      worldRef.current?.setStormEscort(false);
      if (engine.applyStormDamage(dmg, lighten, wind)) {
        worldRef.current?.syncVisuals();
        openModalView('hidden', null);
      }
      refresh();
    },
    closeModal: () => openModalView('hidden', null),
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
    openSquero: () => openModalView('squero', null),
    openVeleria: () => openModalView('veleria', null),
    exploreHarbor: () => {
      worldRef.current?.syncVisuals();
      openModalView('hidden', null);
    },
    sailToDock: (dockId) => {
      worldRef.current?.syncVisuals();
      openModalView('hidden', null);
      worldRef.current?.sailToDock(dockId);
    },
    sailToPort: (portId) => {
      worldRef.current?.playClick();
      setDrawerOpen(false);
      worldRef.current?.sailToPort(portId);
      const port = PORTS[portId];
      if (port) {
        showToast(`Rumbo hacia ${port.shortName}`);
      }
    },
    sellAtPort: (portId) => {
      engine.sellAtPort(portId);
      worldRef.current?.playBell();
      refresh();
    },
    repairAtPort: (portId) => {
      engine.repairAtPort(portId);
      worldRef.current?.playClick();
      refresh();
    },
    shelterAtPort: (portId) => {
      engine.shelterAtPort(portId);
      worldRef.current?.playClick();
      refresh();
    },
    addChartMark: (mark) => {
      engine.addChartMark(mark);
      worldRef.current?.playClick();
      refresh();
    },
    removeChartMark: (id) => {
      engine.removeChartMark(id);
      refresh();
    },
    previewHeraldry: (heraldry) => worldRef.current?.previewHeraldry(heraldry),
    backToTierra: () => {
      worldRef.current?.syncVisuals();
      openModalView('tierra', '');
    },
    squeroAction: (kind) => engine.performSqueroAction(kind),
    paintHeraldry: (heraldry) => engine.paintHeraldry(heraldry),
    endDay: () => engine.endDay(),
    nextSeason: () => engine.startAlba(),
    reset: () => {
      setLogs([INITIAL_LOG]);
      engine.resetCampaign();
    }
  };

  return (
    <div className="app-shell" data-era={engine.state.eraIdx}>
      <SeaCanvas
        ref={worldRef}
        getState={() => engine.state}
        onPick={handlePick3D}
        onHover={(hit) => setHoverHit(hit)}
        onArrived={(dockId, portId) => {
          if (dockId && HARBOR_DOCKS[dockId]) {
            const dock = HARBOR_DOCKS[dockId];
            pushLog(`Atracado en ${dock.name}.`);
            worldRef.current?.playBell();
            openModalView(dock.modal, null);
            return;
          }
          if (portId && PORTS[portId]) {
            const port = PORTS[portId];
            pushLog(`Arribada a ${port.name}.`);
            worldRef.current?.playBell();
            openModalView('secondary_port', { portId: port.id });
            return;
          }
          pushLog('Has llegado al caladero. Ya puedes echar el aparejo.');
          showToast('Llegada al caladero. ¡Listo para echar aparejo!');
        }}
        onSeaTick={(phys) => setSeaPhys(phys)}
        onPatrolIntercept={(closedBank) => {
          const res = engine.resolvePatrolInspection(closedBank);
          openModalView('patrol', res);
          refresh();
        }}
      />

      <HudOverlay
        state={engine.state}
        camLabel={camLabel}
        seaPhys={seaPhys}
        target={engine.getActiveTarget()}
        seaLocked={seaLocked}
        harborNav={harborNav}
        nearestDock={nearestDock}
        nearestPort={nearestPort}
        drawerOpen={drawerOpen}
        drawerLocked={isDrawerLocked(modal.type)}
        cinematicOpen={isCinematicModal(modal.type)}
        hoverHit={(() => {
          if (!hoverHit || isCinematicModal(modal.type) || isDrawerLocked(modal.type)) { return null; }
          const phase = engine.state.phase;
          if (hoverHit.kind === PICK_KIND.DOCK && phase !== 'tierra') { return null; }
          if ((hoverHit.kind === PICK_KIND.ZONE || hoverHit.kind === PICK_KIND.PORT) && phase !== 'mar') { return null; }
          return hoverHit;
        })()}
        muted={muted}
        onToggleDrawer={() => {
          if (isDrawerLocked(modal.type)) { return; }
          worldRef.current?.playClick();
          if (drawerOpen) {
            closeDrawerSafe();
            return;
          }
          setDrawerOpen(true);
        }}
        onToggleMute={() => setMuted(worldRef.current?.toggleMute() || false)}
        onEnterDock={(dock) => openModalView(dock.modal, null)}
        onEnterPort={(port) => openModalView('secondary_port', { portId: port.id })}
        onOpenTierraMenu={() => openModalView('tierra', '')}
        onToggleCam={() => setCamLabel(worldRef.current?.toggleCameraMode() || 'Órbita')}
        onReset={() => {
          if (confirm('¿Reiniciar la campaña desde 1948? Se registrará el legado de la partida actual.')) {
            setLogs([INITIAL_LOG]);
            engine.resetCampaign();
          }
        }}
        onAutopilot={() => {
          const t = engine.getActiveTarget();
          const dist = Math.hypot(t.x - seaPhys.x, t.z - seaPhys.z);
          if (engine.state.block >= 8 || dist < CAST_RANGE_M) {
            return;
          }
          engine.chargeNavLeg(t);
          worldRef.current?.setAutopilot(t);
          refresh();
        }}
        onCast={() => {
          const res = engine.performCast();
          if (res.status === 'night' || res.status === 'closed' || res.status === 'no_gear') {
            refresh();
            return;
          }
          worldRef.current?.triggerCastAnimation();
          worldRef.current?.syncVisuals();
          if (res.status === 'criba') {
            openModalView('criba', res);
          } else if (res.status === 'storm') {
            const info = engine.prepareStorm();
            if (!info.fatal) {
              openModalView('storm', {
                ...info,
                escortName: info.hasEscort ? worldRef.current?.setStormEscort(true) : null
              });
            }
          } else {
            showToast('Red echada. Captura registrada en bodega.');
          }
          refresh();
        }}
        onReturn={() => engine.finishSeaDay()}
      />

      <LogbookDrawer
        modal={modal}
        state={engine.state}
        logs={logs}
        seaPhys={seaPhys}
        target={engine.getActiveTarget()}
        dockDistances={dockDistances}
        open={drawerOpen}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        onCloseDrawer={closeDrawerSafe}
        actions={actions}
      />

      {toast && <div className="toast-pill">{toast.msg}</div>}
    </div>
  );
}
