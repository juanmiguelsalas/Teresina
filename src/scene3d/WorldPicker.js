import * as THREE from 'three';
import { HARBOR_OBSTACLES } from '../data/gameData.js';

export const PICK_KIND = Object.freeze({
  DOCK: 'dock',
  PORT: 'port',
  BOAT: 'boat',
  ZONE: 'zone',
  WATER: 'water'
});

const CLICK_DRAG_PX = 6;
const WATER_PLANE_Y = 0;
const HOVER_THROTTLE_MS = 40;
const MAX_WATER_PICK_DIST = 650;
const WATER_BOUNDS = Object.freeze({ MIN_X: -520, MAX_X: 520, MIN_Z: -400, MAX_Z: 82 });

// Comprueba que toda la cadena de ancestros esté visible (Raycaster no filtra hijos ocultos).
function isHierarchyVisible(obj) {
  let cur = obj;
  while (cur) {
    if (!cur.visible) {
      return false;
    }
    cur = cur.parent;
  }
  return true;
}

// Sube por la jerarquía 3D hasta encontrar metadatos de objeto clicable.
function findPickData(obj) {
  let cur = obj;
  while (cur) {
    if (cur.userData && cur.userData.pick) {
      return cur.userData.pick;
    }
    cur = cur.parent;
  }
  return null;
}

/**
 * Encapsula raycasting sobre edificios, boyas, barco y plano del agua.
 * Distingue clic corto de arrastre de cámara para no interferir con la órbita.
 */
export class WorldPicker {
  constructor(canvas, camera, getPickables, callbacks) {
    this.canvas = canvas;
    this.camera = camera;
    this.getPickables = getPickables;
    this.callbacks = callbacks;

    this._raycaster = new THREE.Raycaster();
    this._ndc = new THREE.Vector2();
    this._waterPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -WATER_PLANE_Y);
    this._waterHit = new THREE.Vector3();
    this._downPos = { x: 0, y: 0 };
    this._pointerDown = false;
    this._lastHoverId = null;
    this._lastHoverTime = 0;

    this._bind();
  }

  _bind() {
    this._onDown = (e) => {
      if (e.button !== 0) { return; }
      this._pointerDown = true;
      this._downPos.x = e.clientX;
      this._downPos.y = e.clientY;
      this._clearHover();
    };

    this._onUp = (e) => {
      if (!this._pointerDown) { return; }
      this._pointerDown = false;
      this._clearHover();

      const dist = Math.hypot(e.clientX - this._downPos.x, e.clientY - this._downPos.y);
      if (dist > CLICK_DRAG_PX) { return; }

      const hit = this._pickAt(e.clientX, e.clientY);
      if (hit) {
        this.callbacks.onPick?.(hit);
      }
    };

    this._onCancel = () => {
      this._pointerDown = false;
      this._clearHover();
    };

    this._onMove = (e) => {
      if (this._pointerDown) {
        this._clearHover();
        return;
      }

      const now = performance.now();
      if (now - this._lastHoverTime < HOVER_THROTTLE_MS) {
        return;
      }
      this._lastHoverTime = now;

      const hit = this._pickObject(e.clientX, e.clientY);
      if (!hit) {
        this._clearHover();
        return;
      }

      this.canvas.style.cursor = 'pointer';
      this._lastHoverId = `${hit.kind}:${hit.id}`;
      this.callbacks.onHover?.({
        ...hit,
        screenX: e.clientX,
        screenY: e.clientY
      });
    };

    this._onLeave = () => {
      this._pointerDown = false;
      this._clearHover();
    };

    this.canvas.addEventListener('pointerdown', this._onDown);
    window.addEventListener('pointerup', this._onUp);
    window.addEventListener('pointercancel', this._onCancel);
    this.canvas.addEventListener('pointermove', this._onMove);
    this.canvas.addEventListener('pointerleave', this._onLeave);
  }

  _clearHover() {
    if (this._lastHoverId !== null) {
      this._lastHoverId = null;
      this.canvas.style.cursor = 'grab';
      this.callbacks.onHover?.(null);
    }
  }

  _setRay(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    this._ndc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this._ndc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    this._raycaster.setFromCamera(this._ndc, this.camera);
  }

  _pickObject(clientX, clientY) {
    this._setRay(clientX, clientY);
    const list = this.getPickables();
    if (!list || list.length === 0) { return null; }

    const visibleList = list.filter((obj) => obj.visible);
    if (visibleList.length === 0) { return null; }

    const hits = this._raycaster.intersectObjects(visibleList, true);
    for (const h of hits) {
      if (!isHierarchyVisible(h.object)) {
        continue;
      }
      const data = findPickData(h.object);
      if (data) {
        return {
          kind: data.kind,
          id: data.id,
          label: data.label,
          x: h.point.x,
          z: h.point.z
        };
      }
    }
    return null;
  }

  _pickAt(clientX, clientY) {
    const objHit = this._pickObject(clientX, clientY);
    if (objHit) { return objHit; }

    this._setRay(clientX, clientY);
    const hitPoint = this._raycaster.ray.intersectPlane(this._waterPlane, this._waterHit);
    if (!hitPoint) { return null; }

    const camDist = this.camera.position.distanceTo(hitPoint);
    if (camDist > MAX_WATER_PICK_DIST) { return null; }
    if (
      hitPoint.x < WATER_BOUNDS.MIN_X || hitPoint.x > WATER_BOUNDS.MAX_X ||
      hitPoint.z < WATER_BOUNDS.MIN_Z || hitPoint.z > WATER_BOUNDS.MAX_Z
    ) {
      return null;
    }

    // Rechaza clics sobre tierra firme, playas, moli o escolleras proyectados al plano y=0.
    for (let i = 0; i < HARBOR_OBSTACLES.length; i++) {
      const o = HARBOR_OBSTACLES[i];
      if (hitPoint.x >= o.minX && hitPoint.x <= o.maxX && hitPoint.z >= o.minZ && hitPoint.z <= o.maxZ) {
        return null;
      }
    }

    return {
      kind: PICK_KIND.WATER,
      id: 'water',
      label: 'Rumbo',
      x: hitPoint.x,
      z: hitPoint.z
    };
  }

  dispose() {
    this.canvas.removeEventListener('pointerdown', this._onDown);
    window.removeEventListener('pointerup', this._onUp);
    window.removeEventListener('pointercancel', this._onCancel);
    this.canvas.removeEventListener('pointermove', this._onMove);
    this.canvas.removeEventListener('pointerleave', this._onLeave);
    this.canvas.style.cursor = '';
  }
}
