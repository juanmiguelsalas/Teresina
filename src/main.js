import './styles/main.css';
import { GameEngine } from './engine/simulation.js';
import { World3D } from './scene3d/WorldScene.js';
import { UIController } from './ui/UIController.js';

const engine = new GameEngine();
const world = new World3D(document.getElementById('canvas3d'), () => engine.state);
const ui = new UIController(engine, world);

engine.bind({
  onLog: (msg) => ui.addLog(msg),
  onPhaseChange: (phase, payload) => ui.renderPhase(phase, payload),
  onVisualSync: () => world.syncVisuals()
});

world.init({
  onArrived: () => {
    ui.addLog('Has llegado al caladero. Ya puedes echar el aparejo.');
    ui.updateSeaHUD(world.boatPhys);
  },
  onSeaTick: (boatPhys) => ui.updateSeaHUD(boatPhys)
});

world.syncVisuals();
ui.updateHUD();
ui.addLog('Botadura en el astillero de Mastro Anzolo (Murano, 1948).');
ui.renderPhase(engine.state.phase);