import { createContext, useContext, useReducer, useEffect, useCallback } from 'react';
import { createInitialState } from '../data/initialState.js';
import { gameReducer } from '../utils/gameReducer.js';

const GameContext = createContext(null);

export function GameProvider({ children }) {
  const [state, dispatch] = useReducer(gameReducer, null, createInitialState);

  // Persist to localStorage
  useEffect(() => {
    const saved = localStorage.getItem('teresina-save');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (parsed.version === 2) {
          dispatch({ type: 'LOAD_GAME', payload: parsed });
        }
      } catch (e) {
        console.warn('Failed to load save:', e);
      }
    }
  }, []);

  useEffect(() => {
    localStorage.setItem('teresina-save', JSON.stringify(state));
  }, [state]);

  const dispatchAction = useCallback((action) => {
    dispatch(action);
  }, []);

  return (
    <GameContext.Provider value={{ state, dispatch: dispatchAction }}>
      {children}
    </GameContext.Provider>
  );
}

export function useGame() {
  const context = useContext(GameContext);
  if (!context) {
    throw new Error('useGame must be used within a GameProvider');
  }
  return context;
}