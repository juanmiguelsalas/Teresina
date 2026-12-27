import * as THREE from 'three';

const RING_COLOR = 0xe3b459;
const INNER_COLOR = 0xf5e8cc;
const RING_Y = 0.25;
const PULSE_SPEED = 3.2;

/**
 * Marcador flotante en la superficie del agua cuando el usuario fija rumbo 3D.
 */
export class WaypointFx {
  constructor(scene) {
    this.scene = scene;
    this.active = false;

    this.group = new THREE.Group();
    this.group.visible = false;

    const outerGeo = new THREE.RingGeometry(1.4, 1.85, 32);
    outerGeo.rotateX(-Math.PI / 2);
    this._outerMat = new THREE.MeshBasicMaterial({
      color: RING_COLOR,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    this._outer = new THREE.Mesh(outerGeo, this._outerMat);

    const innerGeo = new THREE.RingGeometry(0.35, 0.6, 24);
    innerGeo.rotateX(-Math.PI / 2);
    this._innerMat = new THREE.MeshBasicMaterial({
      color: INNER_COLOR,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    this._inner = new THREE.Mesh(innerGeo, this._innerMat);

    this.group.add(this._outer, this._inner);
    this.scene.add(this.group);
  }

  setTarget(x, z) {
    this.active = true;
    this.group.visible = true;
    this.group.position.set(x, RING_Y, z);
  }

  clear() {
    this.active = false;
    this.group.visible = false;
  }

  update(t, waveY) {
    if (!this.active) { return; }

    this.group.position.y = waveY + RING_Y;
    const pulse = 0.88 + Math.sin(t * PULSE_SPEED) * 0.16;
    this._outer.scale.set(pulse, 1, pulse);
    this._outerMat.opacity = 0.55 + Math.sin(t * PULSE_SPEED) * 0.25;
  }

  dispose() {
    this.scene.remove(this.group);
    this._outer.geometry.dispose();
    this._outerMat.dispose();
    this._inner.geometry.dispose();
    this._innerMat.dispose();
  }
}
