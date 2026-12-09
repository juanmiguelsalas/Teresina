import { GameProvider, useGame } from './context/GameContext.jsx';
import { Scene3D } from './components/Scene3D.jsx';
import { HUDTop } from './components/HUDTop.jsx';
import { HUDRight } from './components/HUDRight.jsx';
import { HUDBottom } from './components/HUDBottom.jsx';
import { Modal } from './components/Modal.jsx';
import './styles/main.css';

function AppContent() {
  const { state, dispatch } = useGame();
  
  return (
    <div className="app">
      <Scene3D />
      <HUDTop />
      <HUDRight />
      <HUDBottom />
      <Modal />
      {state.gameOver && (
        <div className="game-over-overlay">
          <div className="game-over-content">
            <h1>Epílogo — 1990+: El Museo de la Laguna</h1>
            <div className="quote">"Lo que queda: el casco, las velas, las cuentas saldadas, el nombre en la proa." — Marta Scarpa</div>
            <button className="primary" onClick={() => dispatch({ type: 'RESET_GAME' })}>
              Nueva Partida
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <GameProvider>
      <AppContent />
    </GameProvider>
  );
}