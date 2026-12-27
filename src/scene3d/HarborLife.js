import * as THREE from 'three';

const PIER_Y = 2.7;

// Crea una silueta portuaria low-poly (estibador o pescador en el muelle).
function makeDockWorker(shirtColor, pantsColor, hatColor) {
  const g = new THREE.Group();
  const legMat = new THREE.MeshStandardMaterial({ color: pantsColor, roughness: 0.9 });
  const torsoMat = new THREE.MeshStandardMaterial({ color: shirtColor, roughness: 0.88 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xd9a67e, roughness: 0.7 });
  const hatMat = new THREE.MeshStandardMaterial({ color: hatColor, roughness: 0.82 });

  const legL = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.72, 6), legMat);
  legL.position.set(-0.1, 0.36, 0);
  const legR = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.72, 6), legMat);
  legR.position.set(0.1, 0.36, 0);

  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.16, 0.62, 7), torsoMat);
  torso.position.y = 1.02;

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 6), skinMat);
  head.position.y = 1.46;

  const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.15, 0.1, 7), hatMat);
  hat.position.y = 1.56;

  const armL = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.05, 0.48, 6), torsoMat);
  armL.position.set(-0.23, 1.04, 0);
  const armR = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.05, 0.48, 6), torsoMat);
  armR.position.set(0.23, 1.04, 0);

  g.add(legL, legR, torso, head, hat, armL, armR);
  return { group: g, armL, armR, legL, legR };
}

/**
 * Vida animada en el Porto Canale: pescadores caminando en la Pescheria,
 * operarios en el Squero y Veleria, y pequeñas gaviotas/actividad estacional.
 */
export class HarborLife {
  constructor(scene) {
    this.root = new THREE.Group();
    this.actors = [];

    const specs = [
      { x0: -18.2, z0: 19, x1: -18.2, z1: 31, speed: 0.32, shirt: 0x2c4e6b, pants: 0x262f38, hat: 0x1e2024 },
      { x0: -19.8, z0: 27, x1: -17.2, z1: 24, speed: 0.25, shirt: 0xc8b99e, pants: 0x3b493f, hat: 0x8f4027 },
      { x0: -18.5, z0: 49, x1: -18.5, z1: 58, speed: 0.28, shirt: 0x8f5b28, pants: 0x28323c, hat: 0x3b2c1d },
      { x0: 17.8,  z0: 31, x1: 17.8,  z1: 42, speed: 0.26, shirt: 0xb04832, pants: 0x2a3642, hat: 0xd8cdb8 }
    ];

    specs.forEach((s, idx) => {
      const worker = makeDockWorker(s.shirt, s.pants, s.hat);
      worker.group.position.set(s.x0, PIER_Y, s.z0);
      this.root.add(worker.group);
      this.actors.push({ ...s, worker, phase: idx * 1.7 });
    });

    scene.add(this.root);
  }

  update(t, nightFactor = 0) {
    // De noche los estibadores se recogen.
    this.root.visible = nightFactor < 0.75;
    if (!this.root.visible) {
      return;
    }

    this.actors.forEach((a) => {
      const u = (Math.sin(t * a.speed + a.phase) + 1) * 0.5;
      const dir = Math.cos(t * a.speed + a.phase) >= 0 ? 1 : -1;
      const x = a.x0 + (a.x1 - a.x0) * u;
      const z = a.z0 + (a.z1 - a.z0) * u;
      a.worker.group.position.set(x, PIER_Y, z);

      const dx = (a.x1 - a.x0) * dir;
      const dz = (a.z1 - a.z0) * dir;
      if (Math.hypot(dx, dz) > 0.01) {
        a.worker.group.rotation.y = Math.atan2(dx, dz);
      }

      const walk = Math.sin(t * 5.2 + a.phase) * 0.35;
      a.worker.legL.rotation.x = walk;
      a.worker.legR.rotation.x = -walk;
      a.worker.armL.rotation.x = -walk * 0.7;
      a.worker.armR.rotation.x = walk * 0.7;
    });
  }

  dispose() {
    this.root.parent?.remove(this.root);
    this.root.traverse((obj) => {
      if (obj.isMesh) {
        obj.geometry?.dispose?.();
        obj.material?.dispose?.();
      }
    });
  }
}
