import React, { useRef, useState, useEffect, useCallback, useMemo } from 'react';
import { GameEngine } from './engine/simulation.js';
import { HARBOR_DOCKS, ZONES } from './data/gameData.js';
import { getNearestDock, getDockDistances } from './engine/harborNav.js';
import { NAV_MODE, DRAWER_OFFSET } from './scene3d/WorldScene.js';
import { PICK_KIND } from './scene3d/WorldPicker.js';
import SeaCanvas from './components/SeaCanvas.jsx';
import HudOverlay from './components/HudOverlay.jsx';
import LogbookDrawer, { DRAWER_TAB, isCinematicModal, isDrawerLocked } from './components/LogbookDrawer.jsx';

const CAST_RANGE_M = 24;
const TOAST_MS = 2800;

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
  const toastTimerRef = useRef(null);
  const [, setTick] = useState(0);
  const refresh = useCallback(() => setTick((t) => t + 1), []);

  const [modal, setModal] = useState(() => resolveInitialModal(engine));
  const [drawerOpen, setDrawerOpen] = useState(() => {
    const init = resolveInitialModal(engine);
    return init.type !== 'hidden' && !isCinematicModal(init.type);
  });
  const [activeTab, setActiveTab] = useState(DRAWER_TAB.PHASE);
  const [logs, setLogs] = useState(['Botadura en Murano (1948). ¡Todo listo para zarpar!']);
  const [camLabel, setCamLabel] = useState('Órbita');
  const [seaPhys, setSeaPhys] = useState({ x: 0, z: 6 });
  const [toast, setToast] = useState(null);
  const [hoverHit, setHoverHit] = useState(null);

  const showToast = useCallback((msg) => {
    if (toastTimerRef.current) { clearTimeout(toastTimerRef.current); }
    setToast({ msg, t: Date.now() });
    toastTimerRef.current = setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, TOAST_MS);
  }, []);

  const openModalView = useCallback((type, payload = null) => {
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
        const G = engine.state;
        setLogs((prev) => [`[${G.year} D${G.day}] ${msg}`, ...prev].slice(0, 30));
        showToast(msg);
      },
      onPhaseChange: (phase, payload = null) => {
        if (phase === 'mar') {
          worldRef.current?.resetBoatToPort();
          worldRef.current?.spawnFlotilla();
          openModalView('hidden', null);
        } else {
          openModalView(phase, payload);
        }
        refresh();
      },
      onVisualSync: () => worldRef.current?.syncVisuals()
    });
  }, [engine, refresh, openModalView, showToast]);

  // Habilita navegación en puerto cuando estamos en tierra sin bloqueo.
  const harborNav = engine.state.phase === 'tierra' && !drawerOpen && !isCinematicModal(modal.type);

  useEffect(() => {
    const mode = engine.state.phase === 'tierra' && !isDrawerLocked(modal.type) && !isCinematicModal(modal.type)
      ? NAV_MODE.HARBOR
      : NAV_MODE.LOCKED;
    worldRef.current?.setHarborNav(mode);
  }, [engine.state.phase, modal.type]);

  // Desplaza suavemente el encuadre 3D cuando el cuaderno lateral está visible.
  useEffect(() => {
    const visibleDrawer = drawerOpen && !isCinematicModal(modal.type);
    worldRef.current?.setDrawerOffset(visibleDrawer ? DRAWER_OFFSET.OPEN : DRAWER_OFFSET.CLOSED);
  }, [drawerOpen, modal.type]);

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
      if (!harborNav || !nearestDock) { return; }
      openModalView(nearestDock.modal, null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [harborNav, nearestDock, openModalView]);

  const handlePick3D = useCallback((hit) => {
    const G = engine.state;
    if (isCinematicModal(modal.type) || isDrawerLocked(modal.type)) { return; }

    if (hit.kind === PICK_KIND.BOAT) {
      setActiveTab(DRAWER_TAB.SHIP);
      setDrawerOpen(true);
      return;
    }

    if (hit.kind === PICK_KIND.DOCK && G.phase === 'tierra') {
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

    if (hit.kind === PICK_KIND.ZONE && G.phase === 'mar') {
      const zone = ZONES[hit.id] || G.clamBanks.find((b) => b.id === hit.id);
      if (zone) {
        worldRef.current?.setAutopilot(zone);
        showToast(`Rumbo hacia ${zone.name}`);
      }
      return;
    }

    if (hit.kind === PICK_KIND.WATER && (G.phase === 'mar' || G.phase === 'tierra')) {
      worldRef.current?.sailToPoint(hit.x, hit.z);
    }
  }, [engine, modal.type, seaPhys.x, seaPhys.z, openModalView, showToast]);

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
        if (info.fatal) {
          openModalView('defeat', null);
        } else {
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
    previewHeraldry: (heraldry) => worldRef.current?.previewHeraldry(heraldry),
    backToTierra: () => {
      worldRef.current?.syncVisuals();
      openModalView('tierra', '');
    },
    squeroAction: (kind) => engine.performSqueroAction(kind),
    paintHeraldry: (heraldry) => engine.paintHeraldry(heraldry),
    endDay: () => engine.endDay(),
    nextSeason: () => {
      if (engine.state.stats.bankrupt) {
        openModalView('defeat', null);
      } else {
        engine.startAlba();
      }
    },
    reset: () => engine.resetCampaign()
  };

  return (
    <div className="app-shell" data-era={engine.state.eraIdx}>
      <SeaCanvas
        ref={worldRef}
        getState={() => engine.state}
        onPick={handlePick3D}
        onHover={(hit) => setHoverHit(hit)}
        onArrived={(dockId) => {
          if (dockId && HARBOR_DOCKS[dockId]) {
            const dock = HARBOR_DOCKS[dockId];
            setLogs((l) => [`Atracado en ${dock.name}.`, ...l]);
            openModalView(dock.modal, null);
            return;
          }
          setLogs((l) => ['Has llegado al caladero. Ya puedes echar el aparejo.', ...l]);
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
        harborNav={harborNav}
        nearestDock={nearestDock}
        drawerOpen={drawerOpen}
        hoverHit={isCinematicModal(modal.type) ? null : hoverHit}
        onToggleDrawer={() => {
          if (isDrawerLocked(modal.type)) { return; }
          setDrawerOpen((v) => !v);
        }}
        onEnterDock={(dock) => openModalView(dock.modal, null)}
        onOpenTierraMenu={() => openModalView('tierra', '')}
        onToggleCam={() => setCamLabel(worldRef.current?.toggleCameraMode() || 'Órbita')}
        onReset={() => {
          if (confirm('¿Reiniciar la campaña desde 1948?')) {
            engine.resetCampaign();
          }
        }}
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
            openModalView('criba', res);
          } else if (res.status === 'storm') {
            const info = engine.prepareStorm();
            if (info.fatal) {
              openModalView('defeat', null);
            } else {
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
        onCloseDrawer={() => setDrawerOpen(false)}
        actions={actions}
      />

      {toast && <div className="toast-pill">{toast.msg}</div>}
    </div>
  );
}
