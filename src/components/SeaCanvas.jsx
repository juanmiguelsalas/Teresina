import React, { useEffect, useRef, forwardRef, useImperativeHandle } from 'react';
import { World3D } from '../scene3d/WorldScene.js';

const SeaCanvas = forwardRef(({ getState, onArrived, onSeaTick, onPatrolIntercept }, ref) => {
  const canvasRef = useRef(null);
  const worldRef = useRef(null);
  const lastTickRef = useRef(0);

  useEffect(() => {
    if (!canvasRef.current) return;
    const world = new World3D(canvasRef.current, getState);
    worldRef.current = world;

    world.init({
      onArrived: (dockId) => onArrived?.(dockId),
      onPatrolIntercept: (closedBank) => onPatrolIntercept?.(closedBank),
      onSeaTick: (boatPhys) => {
        const now = performance.now();
        if (now - lastTickRef.current > 120) {
          lastTickRef.current = now;
          onSeaTick?.({ ...boatPhys });
        }
      }
    });
    world.syncVisuals();

    return () => {
      world.dispose();
      worldRef.current = null;
    };
  }, []);

  useImperativeHandle(ref, () => ({
    syncVisuals: () => worldRef.current?.syncVisuals(),
    spawnFlotilla: () => worldRef.current?.spawnFlotilla(),
    triggerCastAnimation: () => worldRef.current?.triggerCastAnimation(),
    setAutopilot: (target) => worldRef.current?.setAutopilot(target),
    setHarborNav: (mode) => worldRef.current?.setHarborNav(mode),
    sailToDock: (dockId) => worldRef.current?.sailToDock(dockId),
    previewHeraldry: (heraldry) => worldRef.current?.previewHeraldry(heraldry),
    isAutopilotActive: () => Boolean(worldRef.current?.boatPhys?.autopilot),
    resetBoatToPort: () => worldRef.current?.resetBoatToPort(),
    toggleCameraMode: () => worldRef.current?.toggleCameraMode() || 'Órbita',
    setKey: (k, down) => worldRef.current?.setKey(k, down),
    setStormEscort: (active) => worldRef.current?.setStormEscort(active),
    loadScultaModel: (code, position, opts) => worldRef.current?.loadScultaModel(code, position, opts),
    loadScultaModelAtBoat: (code, opts) => worldRef.current?.loadScultaModelAtBoat(code, opts)
  }));

  return <canvas id="canvas3d" ref={canvasRef} />;
});

export default SeaCanvas;