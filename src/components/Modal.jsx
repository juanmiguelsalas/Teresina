import { useEffect, useRef } from 'react';
import { useGame } from '../context/GameContext.jsx';
import { SABERES, ERAS } from '../data/constants.js';

export function Modal() {
  const { state, dispatch } = useGame();
  const modalRef = useRef(null);
  const lastFocusedRef = useRef(null);

  // Focus trap
  useEffect(() => {
    const modal = modalRef.current;
    if (!modal) return;
    
    const focusableElements = modal.querySelectorAll(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    );
    const firstElement = focusableElements[0];
    const lastElement = focusableElements[focusableElements.length - 1];
    
    lastFocusedRef.current = document.activeElement;
    firstElement?.focus();
    
    const handleTab = (e) => {
      if (e.key !== 'Tab') return;
      if (e.shiftKey) {
        if (document.activeElement === firstElement) {
          e.preventDefault();
          lastElement?.focus();
        }
      } else {
        if (document.activeElement === lastElement) {
          e.preventDefault();
          firstElement?.focus();
        }
      }
    };
    
    modal.addEventListener('keydown', handleTab);
    return () => {
      modal.removeEventListener('keydown', handleTab);
      lastFocusedRef.current?.focus();
    };
  }, []);

  if (!state.modalContent) return null;

  return (
    <div id="modal-overlay" className="modal-overlay" onClick={(e) => { if (e.target === e.currentTarget) dispatch({ type: 'CLOSE_MODAL' }); }}>
      <div id="modal-box" ref={modalRef} role="dialog" aria-modal="true" aria-labelledby="modal-title">
        <div dangerouslySetInnerHTML={{ __html: state.modalContent }} />
      </div>
    </div>
  );
}