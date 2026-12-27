import * as THREE from 'three';

const WINDOW_COLOR = 0xffc66b;
const LAMP_COLOR = 0xffd08a;
const LAMP_XS = [-28, -9, 9, 28];
const LAMP_LIGHT_XS = [-9, 9];
const DOCK_LANTERNS = [
  { x: -24.2, y: 1.45, z: 11.2, h: 2.5, hasLight: true },
  { x: 34.8, y: 1.45, z: -4.2, h: 2.5, hasLight: true }
];
const PIER_EDGE_Z = 16.5;
const PIER_TOP_Y = 2.7;
const POLE_HEIGHT = 3.4;
const LAMP_LIGHT_POWER = 14;
const LAMP_LIGHT_RANGE = 34;
const FLICKER_SPEED = 3.1;

let glowTexture = null;

function getGlowTexture() {
  if (glowTexture) { return glowTexture; }
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(32, 32, 1, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.25, 'rgba(255,255,255,0.45)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  glowTexture = new THREE.CanvasTexture(c);
  return glowTexture;
}

// Halo aditivo para faroles: se ve de lejos de noche aunque la luz real sea corta.
export function createGlowSprite(parent, position, size, color = LAMP_COLOR) {
  const mat = new THREE.SpriteMaterial({
    map: getGlowTexture(), color, transparent: true, opacity: 0,
    blending: THREE.AdditiveBlending, depthWrite: false
  });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(size, size, 1);
  sprite.position.copy(position);
  parent.add(sprite);
  return sprite;
}

/**
 * Luces del puerto: ventanas del squero y la lonja, farolas del muelle
 * y barrido del faro. Se encienden al caer el sol (lamps 0..1).
 */
export function createHarborLights(scene) {
  const group = new THREE.Group();
  const windows = [];

  const windowMat = new THREE.MeshStandardMaterial({
    color: 0x1a1612, emissive: WINDOW_COLOR, emissiveIntensity: 0, roughness: 0.6
  });
  const addWindows = (cx, y, z, xs) => {
    xs.forEach((dx) => {
      const w = new THREE.Mesh(new THREE.PlaneGeometry(1.36, 1.54), windowMat);
      w.rotation.y = Math.PI;
      w.position.set(cx + dx, y, z);
      group.add(w);
      windows.push(w);
    });
  };
  addWindows(-16, 6.4, 23.94, [-4.5, -1.5, 1.5, 4.5]);
  addWindows(14, 6.6, 24.44, [-6.5, -3.2, 0, 3.2, 6.5]);

  // Ventanas de la Veleria mirando al oeste (-X, x = 41.84)
  [-3.2, 0, 3.2].forEach((dz) => {
    const w = new THREE.Mesh(new THREE.PlaneGeometry(1.36, 1.54), windowMat);
    w.rotation.y = -Math.PI / 2;
    w.position.set(41.84, 6.5, -2.2 + dz);
    group.add(w);
    windows.push(w);
  });

  const bulbMat = new THREE.MeshStandardMaterial({ color: 0x222222, emissive: LAMP_COLOR, emissiveIntensity: 0 });
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x24282b, metalness: 0.6, roughness: 0.5 });
  const glows = [];
  const lights = [];

  LAMP_XS.forEach((x) => {
    // Pedestal octogonal de fundición + fuste + farol veneciano con caperuza
    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 0.55, 8), poleMat);
    plinth.position.set(x, PIER_TOP_Y + 0.28, PIER_EDGE_Z);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.11, POLE_HEIGHT - 0.5, 8), poleMat);
    pole.position.set(x, PIER_TOP_Y + 0.5 + (POLE_HEIGHT - 0.5) / 2, PIER_EDGE_Z);
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.1, 0.14, 8), poleMat);
    collar.position.set(x, PIER_TOP_Y + POLE_HEIGHT - 0.04, PIER_EDGE_Z);

    const bulb = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.18, 0.42, 6), bulbMat);
    const topPos = new THREE.Vector3(x, PIER_TOP_Y + POLE_HEIGHT + 0.24, PIER_EDGE_Z);
    bulb.position.copy(topPos);

    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.24, 6), poleMat);
    cap.position.set(x, PIER_TOP_Y + POLE_HEIGHT + 0.56, PIER_EDGE_Z);

    group.add(plinth, pole, collar, bulb, cap);
    glows.push(createGlowSprite(group, topPos, 5.5));

    if (!LAMP_LIGHT_XS.includes(x)) { return; }
    const light = new THREE.PointLight(LAMP_COLOR, 0, LAMP_LIGHT_RANGE);
    light.position.copy(topPos);
    group.add(light);
    lights.push(light);
  });

  // Faroles de señalización en los pantalanes del Squero y la Veleria
  DOCK_LANTERNS.forEach((dl) => {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, dl.h, 8), poleMat);
    pole.position.set(dl.x, dl.y + dl.h / 2, dl.z);
    const bulb = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.16, 0.38, 6), bulbMat);
    const topPos = new THREE.Vector3(dl.x, dl.y + dl.h + 0.2, dl.z);
    bulb.position.copy(topPos);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.22, 6), poleMat);
    cap.position.set(dl.x, dl.y + dl.h + 0.48, dl.z);
    group.add(pole, bulb, cap);
    glows.push(createGlowSprite(group, topPos, 5.2));
    if (dl.hasLight) {
      const light = new THREE.PointLight(LAMP_COLOR, 0, 26);
      light.position.copy(topPos);
      group.add(light);
      lights.push(light);
    }
  });

  scene.add(group);

  function update(lamps, t) {
    const flicker = 0.94 + Math.sin(t * FLICKER_SPEED) * 0.03 + Math.sin(t * 7.7) * 0.02;
    windowMat.emissiveIntensity = lamps * 2.2;
    bulbMat.emissiveIntensity = lamps * 3;
    glows.forEach((g) => { g.material.opacity = lamps * 0.85 * flicker; });
    lights.forEach((l) => { l.intensity = lamps * LAMP_LIGHT_POWER * flicker; });
  }

  function dispose() {
    group.traverse((node) => {
      if (node.isMesh || node.isSprite) {
        if (node.geometry) { node.geometry.dispose(); }
        if (node.isSprite && node.material) { node.material.dispose(); }
      }
    });
    scene.remove(group);
    windowMat.dispose();
    bulbMat.dispose();
    poleMat.dispose();
    if (glowTexture) {
      glowTexture.dispose();
      glowTexture = null;
    }
  }

  return { group, update, dispose };
}
