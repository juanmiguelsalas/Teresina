import * as THREE from 'three';

// Dimensiones canónicas del Bragozzo chioggiotto (en metros).
// Exportadas para que EraKit, DeckProps y cicatrices se anclen sin atravesar el casco.
export const HULL_LEN = 9.8;
export const HULL_Z_MIN = -4.9;
export const HULL_Z_MAX = 4.9;
export const DECK_Y = 0.86;
export const BULWARK_THICK = 0.095;

const STATIONS = 32;
const PROFILE_STEPS = 12;
const MAX_BEAM = 1.62;
const PUFF_EPS = 0.005;

const WOOD_DARK = 0x2a180c;
const WOOD_SPAR = 0x86592d;
const IRON_DARK = 0x25282c;
const BRASS_COLOR = 0xc59a3d;
const ROPE_COLOR = 0x6b563a;
const WATERLINE_Y = 0.28;
const BOOT_TOP_Y = 0.42;
const ANTIFOUL_HEX = 0x6f261b;
const BOOT_TOP_HEX = 0xd8cdb6;
const TOPSIDE_HEX = 0xffffff;
const INNER_WOOD_HEX = 0x4b2f19;

// Convierte coordenada longitudinal Z [-4.9..4.9] a parámetro normalizado t [0..1].
function zToT(z) {
  return Math.max(0, Math.min(1, (z - HULL_Z_MIN) / HULL_LEN));
}

// Semimanga exterior del casco en la regala para una Z dada.
export function hullBeamAt(z) {
  const t = zToT(z);
  if (t < 0.45) {
    return Math.sin((t / 0.45) * (Math.PI / 2)) * MAX_BEAM;
  }
  return MAX_BEAM - Math.pow((t - 0.45) / 0.55, 1.5) * 0.92;
}

// Altura de la regala (sheer line) para una Z dada.
export function hullSheerAt(z) {
  const t = zToT(z);
  return 1.18 + Math.pow(1 - t, 2.2) * 0.48 + Math.pow(t, 2.5) * 0.2;
}

// Altura del pantoque (chine) para una Z dada.
export function hullChineAt(z) {
  const t = zToT(z);
  if (t < 0.12) {
    return 0.38 - (t / 0.12) * 0.55;
  }
  if (t > 0.88) {
    return -0.17 + ((t - 0.88) / 0.12) * 0.42;
  }
  return -0.17;
}

// Semimanga aproximada del costado a una altura Y concreta (entre pantoque y regala).
export function hullSurfaceX(z, y) {
  const beam = hullBeamAt(z);
  const sheer = hullSheerAt(z);
  const chine = hullChineAt(z);
  const u = Math.max(0, Math.min(1, (y - chine) / Math.max(0.05, sheer - chine)));
  // Perfil ligeramente abombado en el costado
  const factor = 0.68 + 0.32 * Math.sin(u * Math.PI * 0.5);
  return beam * factor;
}

// Ángulo de tangente horizontal del costado para alinear ojos, defensas y parches.
export function hullSlopeY(z) {
  const dz = 0.15;
  const b0 = hullBeamAt(z - dz);
  const b1 = hullBeamAt(z + dz);
  return Math.atan2(b1 - b0, dz * 2);
}

// Genera el perfil transversal (13 puntos de babor a estribor) en la estación t.
function sampleSection(z) {
  const beam = hullBeamAt(z);
  const sheerY = hullSheerAt(z);
  const chineY = hullChineAt(z);
  const keelY = chineY - 0.15;
  const midY = (sheerY + chineY) * 0.52;

  return [
    [-beam, sheerY],
    [-beam * 0.99, sheerY - (sheerY - midY) * 0.45],
    [-beam * 0.95, midY],
    [-beam * 0.85, chineY + 0.19],
    [-beam * 0.65, chineY],
    [-beam * 0.32, keelY],
    [0, keelY - 0.05],
    [beam * 0.32, keelY],
    [beam * 0.65, chineY],
    [beam * 0.85, chineY + 0.19],
    [beam * 0.95, midY],
    [beam * 0.99, sheerY - (sheerY - midY) * 0.45],
    [beam, sheerY]
  ];
}

// Casco lofted exterior con pintura de obra viva (patente roja + línea de flotación) y espejo de popa.
function createLoftedHullGeometry() {
  const ptsPerRow = PROFILE_STEPS + 1;
  const positions = [];
  const uvs = [];
  const colors = [];
  const indices = [];

  const cAntifoul = new THREE.Color(ANTIFOUL_HEX);
  const cBoot = new THREE.Color(BOOT_TOP_HEX);
  const cTop = new THREE.Color(TOPSIDE_HEX);
  const cTmp = new THREE.Color();

  for (let i = 0; i <= STATIONS; i++) {
    const t = i / STATIONS;
    const z = HULL_Z_MIN + t * HULL_LEN;
    const row = sampleSection(z);
    for (let j = 0; j < ptsPerRow; j++) {
      const py = row[j][1];
      positions.push(row[j][0], py, z);
      uvs.push(t * 2.6, j / PROFILE_STEPS);

      // Obra viva roja bajo flotación, franja clara de boot-top y madera natural arriba.
      if (py < WATERLINE_Y) {
        const keelShade = 0.78 + 0.22 * Math.max(0, (py + 0.35) / 0.65);
        cTmp.copy(cAntifoul).multiplyScalar(keelShade);
      } else if (py < BOOT_TOP_Y) {
        cTmp.copy(cBoot);
      } else {
        const saltFade = Math.min(1, (py - BOOT_TOP_Y) / 0.25);
        cTmp.copy(cBoot).lerp(cTop, 0.72 + saltFade * 0.28);
      }
      colors.push(cTmp.r, cTmp.g, cTmp.b);
    }
  }

  for (let i = 0; i < STATIONS; i++) {
    for (let j = 0; j < PROFILE_STEPS; j++) {
      const a = i * ptsPerRow + j;
      const b = (i + 1) * ptsPerRow + j;
      const c = i * ptsPerRow + (j + 1);
      const d = (i + 1) * ptsPerRow + (j + 1);
      indices.push(a, c, b, c, d, b);
    }
  }

  // Espejo de popa (transom) cerrado en HULL_Z_MAX
  const sternCenterIdx = positions.length / 3;
  const sternMidY = (hullSheerAt(HULL_Z_MAX) + hullChineAt(HULL_Z_MAX)) * 0.5;
  positions.push(0, sternMidY, HULL_Z_MAX);
  uvs.push(0.5, 0.5);
  colors.push(cTop.r * 0.9, cTop.g * 0.9, cTop.b * 0.9);

  const lastRowBase = STATIONS * ptsPerRow;
  for (let j = 0; j < PROFILE_STEPS; j++) {
    indices.push(sternCenterIdx, lastRowBase + j, lastRowBase + j + 1);
  }
  indices.push(sternCenterIdx, lastRowBase + PROFILE_STEPS, lastRowBase);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

// Forro interior de la amurada para dar grosor real a la borda desde cubierta hasta regala.
function createInnerBulwarkGeo() {
  const positions = [];
  const uvs = [];
  const indices = [];
  const steps = 26;
  const zStart = HULL_Z_MIN + 0.34;
  const zEnd = HULL_Z_MAX - 0.08;

  [-1, 1].forEach((side) => {
    const baseIdx = positions.length / 3;
    for (let i = 0; i <= steps; i++) {
      const tz = i / steps;
      const z = zStart + tz * (zEnd - zStart);
      const sy = hullSheerAt(z) + 0.01;
      const xBot = Math.max(0.05, hullSurfaceX(z, DECK_Y) - BULWARK_THICK);
      const xTop = Math.max(0.05, hullBeamAt(z) - BULWARK_THICK);

      positions.push(side * xBot, DECK_Y, z);
      uvs.push(tz * 4, 0);
      positions.push(side * xTop, sy, z);
      uvs.push(tz * 4, 1);
    }

    for (let i = 0; i < steps; i++) {
      const a = baseIdx + i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      if (side === 1) {
        indices.push(a, b, c, b, d, c);
      } else {
        indices.push(a, c, b, b, c, d);
      }
    }
  });

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

// Cubierta arqueada (camber) ajustada exactamente al interior del casco en DECK_Y.
function createCamberedDeckGeometry() {
  const positions = [];
  const uvs = [];
  const indices = [];
  const across = 6;
  const zStart = HULL_Z_MIN + 0.32;
  const zEnd = HULL_Z_MAX - 0.08;
  const rows = 26;

  for (let i = 0; i <= rows; i++) {
    const tz = i / rows;
    const z = zStart + tz * (zEnd - zStart);
    const halfW = Math.max(0.02, hullSurfaceX(z, DECK_Y) - BULWARK_THICK * 0.85);
    for (let j = 0; j <= across; j++) {
      const tx = j / across;
      const u = tx * 2 - 1;
      const x = u * halfW;
      const camber = (1 - u * u) * 0.045;
      positions.push(x, DECK_Y + camber, z);
      uvs.push(tx * 2.2, tz * 5.2);
    }
  }

  const cols = across + 1;
  for (let i = 0; i < rows; i++) {
    for (let j = 0; j < across; j++) {
      const a = i * cols + j;
      const b = (i + 1) * cols + j;
      const c = i * cols + (j + 1);
      const d = (i + 1) * cols + (j + 1);
      indices.push(a, b, c, b, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

// Regala (tapa de borda) y cinta exterior (wale) que siguen exactamente la curva del casco.
function buildGunwaleAndWales(parent, trimMat, capMat) {
  [-1, 1].forEach((side) => {
    const capPts = [];
    const walePts = [];
    const steps = 28;

    for (let i = 0; i <= steps; i++) {
      const z = HULL_Z_MIN + 0.08 + (i / steps) * (HULL_LEN - 0.14);
      const bx = hullBeamAt(z);
      const sy = hullSheerAt(z);
      capPts.push(new THREE.Vector3(side * (bx - 0.02), sy + 0.035, z));

      const wy = sy - 0.16;
      const wx = hullSurfaceX(z, wy) + 0.032;
      walePts.push(new THREE.Vector3(side * wx, wy, z));
    }

    const capCurve = new THREE.CatmullRomCurve3(capPts);
    const capMesh = new THREE.Mesh(new THREE.TubeGeometry(capCurve, 36, 0.068, 6, false), capMat);
    capMesh.scale.set(1.15, 0.72, 1);
    capMesh.castShadow = true;
    parent.add(capMesh);

    const waleCurve = new THREE.CatmullRomCurve3(walePts);
    const waleMesh = new THREE.Mesh(new THREE.TubeGeometry(waleCurve, 36, 0.055, 6, false), trimMat);
    waleMesh.castShadow = true;
    parent.add(waleMesh);
  });

  // Tapa de regala transversal en el espejo de popa
  const sternB = hullBeamAt(HULL_Z_MAX);
  const sternY = hullSheerAt(HULL_Z_MAX);
  const sternRail = new THREE.Mesh(new THREE.BoxGeometry(sternB * 2.04, 0.1, 0.14), capMat);
  sternRail.position.set(0, sternY + 0.03, HULL_Z_MAX - 0.03);
  sternRail.castShadow = true;
  parent.add(sternRail);

  // Barraganetes (costillas interiores de la amurada entre cubierta y regala)
  for (let z = -3.6; z <= 4.2; z += 0.78) {
    const sy = hullSheerAt(z);
    const h = Math.max(0.2, sy - DECK_Y);
    [-1, 1].forEach((side) => {
      const bx = hullSurfaceX(z, DECK_Y + h * 0.5) - BULWARK_THICK;
      const knee = new THREE.Mesh(new THREE.BoxGeometry(0.065, h, 0.075), capMat);
      knee.position.set(side * bx, DECK_Y + h * 0.5, z);
      knee.rotation.y = side * hullSlopeY(z);
      parent.add(knee);
    });
  }
}

// Quilla exterior, roda curvada con remate tradicional y codaste de popa.
function buildKeelAndStems(parent, darkMat, brassMat) {
  const keelPts = [];
  for (let i = 0; i <= 14; i++) {
    const z = HULL_Z_MIN + 0.15 + (i / 14) * (HULL_LEN - 0.25);
    keelPts.push(new THREE.Vector3(0, hullChineAt(z) - 0.22, z));
  }
  const keelCurve = new THREE.CatmullRomCurve3(keelPts);
  const keel = new THREE.Mesh(new THREE.TubeGeometry(keelCurve, 20, 0.085, 6, false), darkMat);
  parent.add(keel);

  // Roda de proa curvada hacia arriba con perolo tallado
  const stemCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.12, HULL_Z_MIN + 0.25),
    new THREE.Vector3(0, 0.95, HULL_Z_MIN - 0.05),
    new THREE.Vector3(0, 1.72, HULL_Z_MIN - 0.02),
    new THREE.Vector3(0, 2.28, HULL_Z_MIN + 0.12)
  ]);
  const stem = new THREE.Mesh(new THREE.TubeGeometry(stemCurve, 18, 0.105, 8, false), darkMat);
  stem.castShadow = true;
  parent.add(stem);

  // Remate superior del perolo con aro de latón
  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), brassMat);
  finial.position.set(0, 2.34, HULL_Z_MIN + 0.14);
  finial.scale.set(0.85, 1.15, 0.85);
  parent.add(finial);

  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.125, 0.08, 10), brassMat);
  collar.position.set(0, 2.15, HULL_Z_MIN + 0.09);
  parent.add(collar);
}

// Ojos apotropaicos de Chioggia asentados sobre la curva exacta de la amura.
function buildBowEyes(parent) {
  const z = -3.72;
  const y = 1.24;
  const surfX = hullSurfaceX(z, y);
  const slope = hullSlopeY(z);

  const rimMat = new THREE.MeshStandardMaterial({ color: 0xc9963a, roughness: 0.45, metalness: 0.3 });
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0xf4ead2, roughness: 0.45 });
  const irisMat = new THREE.MeshStandardMaterial({ color: 0x184260, roughness: 0.35 });
  const pupilMat = new THREE.MeshStandardMaterial({ color: 0x0d1216, roughness: 0.3 });

  [-1, 1].forEach((side) => {
    const g = new THREE.Group();
    g.position.set(side * (surfX + 0.015), y, z);
    g.rotation.y = side * slope;

    const rim = new THREE.Mesh(new THREE.SphereGeometry(0.165, 12, 10), rimMat);
    rim.scale.set(0.22, 0.72, 1.38);
    const white = new THREE.Mesh(new THREE.SphereGeometry(0.145, 12, 10), eyeMat);
    white.scale.set(0.24, 0.62, 1.2);
    white.position.x = side * 0.012;
    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 8), irisMat);
    iris.scale.set(0.28, 0.85, 0.85);
    iris.position.x = side * 0.025;
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), pupilMat);
    pupil.scale.set(0.32, 0.85, 0.85);
    pupil.position.x = side * 0.036;

    g.add(rim, white, iris, pupil);
    parent.add(g);
  });
}

// Timón veneciano profundo con herrajes de hierro y caña curvada.
function buildRudder(darkMat, ironMat, brassMat) {
  const rudderGroup = new THREE.Group();
  rudderGroup.position.set(0, 0.62, HULL_Z_MAX + 0.06);

  const bladeShape = new THREE.Shape();
  bladeShape.moveTo(0, 0.82);
  bladeShape.lineTo(0.22, 0.82);
  bladeShape.quadraticCurveTo(0.75, 0.35, 1.05, -0.35);
  bladeShape.quadraticCurveTo(1.12, -0.88, 0.85, -1.05);
  bladeShape.lineTo(0, -0.95);
  bladeShape.closePath();

  const bladeGeo = new THREE.ExtrudeGeometry(bladeShape, {
    depth: 0.11,
    bevelEnabled: true,
    bevelThickness: 0.015,
    bevelSize: 0.015,
    bevelSegments: 2
  });
  bladeGeo.translate(0, 0, -0.055);
  bladeGeo.rotateY(-Math.PI / 2);

  const blade = new THREE.Mesh(bladeGeo, darkMat);
  blade.castShadow = true;
  rudderGroup.add(blade);

  // Herrajes (machos y hembras)
  [-0.45, 0.15, 0.62].forEach((hy) => {
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.145, 0.065, 0.42), ironMat);
    strap.position.set(0, hy, 0.18);
    rudderGroup.add(strap);
  });

  // Caña curvada hacia la cubierta de popa
  const tillerCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.84, 0.08),
    new THREE.Vector3(0, 0.86, -0.55),
    new THREE.Vector3(0, 0.78, -1.18)
  ]);
  const tiller = new THREE.Mesh(new THREE.TubeGeometry(tillerCurve, 12, 0.042, 8, false), darkMat);
  tiller.castShadow = true;
  rudderGroup.add(tiller);

  const grip = new THREE.Mesh(new THREE.SphereGeometry(0.052, 8, 8), brassMat);
  grip.position.set(0, 0.78, -1.2);
  rudderGroup.add(grip);

  return rudderGroup;
}

// Escotilla central con brazola, tapa listonada, barras de cierre y argollas.
function buildHatch(parent, oakTex, darkMat, ironMat) {
  const g = new THREE.Group();
  g.position.set(0, DECK_Y + 0.02, 0.05);

  const coamingMat = new THREE.MeshStandardMaterial({
    map: oakTex.map,
    normalMap: oakTex.normalMap,
    normalScale: new THREE.Vector2(0.7, 0.7),
    roughnessMap: oakTex.roughnessMap,
    roughness: 0.88
  });

  // Brazola perimetral
  const coaming = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.28, 1.78), coamingMat);
  coaming.position.y = 0.14;
  coaming.castShadow = true;
  coaming.receiveShadow = true;
  g.add(coaming);

  // Tapa ligeramente sobresaliente con bisel
  const lid = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.08, 1.86), darkMat);
  lid.position.y = 0.31;
  lid.castShadow = true;
  lid.receiveShadow = true;
  g.add(lid);

  // Listones de cierre transversales
  [-0.58, 0, 0.58].forEach((lz) => {
    const batten = new THREE.Mesh(new THREE.BoxGeometry(1.44, 0.04, 0.08), ironMat);
    batten.position.set(0, 0.36, lz);
    g.add(batten);
  });

  // Argollas de izado
  [-0.65, 0.65].forEach((rz) => {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.014, 6, 12), ironMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(0, 0.37, rz);
    g.add(ring);
  });

  parent.add(g);
}

// Herrajes de cubierta: bitas de amarre, cabos adujados y ancla de proa.
function buildDeckHardware(parent, darkMat, ironMat, ropeMat) {
  // Bitas dobles de amarre en proa y popa
  const addBollard = (x, z) => {
    const b = new THREE.Group();
    b.position.set(x, DECK_Y + 0.02, z);
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.06, 0.34), darkMat);
    base.position.y = 0.03;
    const postA = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.052, 0.32, 8), darkMat);
    postA.position.set(0, 0.19, -0.07);
    const postB = postA.clone();
    postB.position.z = 0.07;
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.28, 6), ironMat);
    bar.rotation.x = Math.PI / 2;
    bar.position.set(0, 0.27, 0);
    b.add(base, postA, postB, bar);
    parent.add(b);
  };

  addBollard(-0.52, -3.35);
  addBollard(0.52, -3.35);
  addBollard(-0.62, 4.15);
  addBollard(0.62, 4.15);

  // Cabos adujados sobre la cubierta de proa
  const addRopeCoil = (x, z, radius) => {
    const coil = new THREE.Group();
    coil.position.set(x, DECK_Y + 0.04, z);
    for (let i = 0; i < 3; i++) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(radius - i * 0.045, 0.022, 6, 16), ropeMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = i * 0.015;
      coil.add(ring);
    }
    parent.add(coil);
  };

  addRopeCoil(-0.68, -2.55, 0.22);
  addRopeCoil(0.66, -2.55, 0.19);

  // Ancla de almirantazgo estibada en la amura de babor
  const anchor = new THREE.Group();
  anchor.position.set(-0.28, DECK_Y + 0.12, -3.95);
  anchor.rotation.set(0.18, 0.35, 0.12);
  const shank = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.032, 0.78, 6), ironMat);
  shank.rotation.x = Math.PI / 2;
  const stock = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.46, 6), darkMat);
  stock.rotation.z = Math.PI / 2;
  stock.position.z = -0.3;
  const crown = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.024, 6, 12, Math.PI), ironMat);
  crown.rotation.x = Math.PI / 2;
  crown.rotation.z = Math.PI;
  crown.position.z = 0.26;
  anchor.add(shank, stock, crown);
  parent.add(anchor);
}

// Farol de latón colgado en el palo trinquete.
function buildMastLantern(parent, ironMat, brassMat) {
  const g = new THREE.Group();
  g.position.set(0, 4.9, -2.36);

  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.12, 8), brassMat);
  cap.position.y = 0.18;
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.07, 8), brassMat);
  base.position.y = -0.14;
  const glass = new THREE.Mesh(
    new THREE.CylinderGeometry(0.095, 0.085, 0.24, 8),
    new THREE.MeshStandardMaterial({
      color: 0xffe4aa,
      emissive: 0xffa834,
      emissiveIntensity: 0.45,
      roughness: 0.2
    })
  );
  const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 0.28), ironMat);
  bracket.position.set(0, 0.22, 0.14);

  g.add(cap, base, glass, bracket);
  parent.add(g);
}

function createLugSailGeometry(topFore, topAft, botFore, botAft) {
  const segU = 14;
  const segV = 12;
  const pos = [];
  const uvs = [];
  const idx = [];
  const base = [];

  for (let v = 0; v <= segV; v++) {
    const tv = v / segV;
    const lFore = new THREE.Vector3().lerpVectors(botFore, topFore, tv);
    const lAft = new THREE.Vector3().lerpVectors(botAft, topAft, tv);
    for (let u = 0; u <= segU; u++) {
      const tu = u / segU;
      const p = new THREE.Vector3().lerpVectors(lFore, lAft, tu);
      pos.push(p.x, p.y, p.z);
      base.push(p.x, p.y, p.z);
      uvs.push(tu, 1 - tv);
    }
  }

  const cols = segU + 1;
  for (let v = 0; v < segV; v++) {
    for (let u = 0; u < segU; u++) {
      const a = v * cols + u;
      const b = v * cols + (u + 1);
      const c = (v + 1) * cols + u;
      const d = (v + 1) * cols + (u + 1);
      idx.push(a, b, c, b, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return { geo, base };
}

export function buildDetailedBragozzo({ textures, sailTex, isCompanion = false }) {
  const boat = new THREE.Group();
  const proceduralRoot = new THREE.Group();
  boat.add(proceduralRoot);

  const hullMat = new THREE.MeshStandardMaterial({
    map: textures.oakTex.map,
    normalMap: textures.oakTex.normalMap,
    normalScale: new THREE.Vector2(1.05, 1.05),
    roughnessMap: textures.oakTex.roughnessMap,
    vertexColors: true,
    color: isCompanion ? 0xb99a82 : 0xffffff,
    roughness: 0.76,
    metalness: 0.05,
    side: THREE.DoubleSide
  });
  const hullMesh = new THREE.Mesh(createLoftedHullGeometry(), hullMat);
  hullMesh.castShadow = true;
  hullMesh.receiveShadow = true;
  proceduralRoot.add(hullMesh);

  const innerBulwarkMat = new THREE.MeshStandardMaterial({
    map: textures.oakTex.map,
    normalMap: textures.oakTex.normalMap,
    normalScale: new THREE.Vector2(0.85, 0.85),
    color: INNER_WOOD_HEX,
    roughness: 0.85
  });
  const innerBulwark = new THREE.Mesh(createInnerBulwarkGeo(), innerBulwarkMat);
  innerBulwark.receiveShadow = true;
  proceduralRoot.add(innerBulwark);

  const trimMat = new THREE.MeshStandardMaterial({
    color: isCompanion ? 0x265947 : 0x1d4b63,
    roughness: 0.62
  });
  const darkWoodMat = new THREE.MeshStandardMaterial({ color: WOOD_DARK, roughness: 0.72 });
  const ironMat = new THREE.MeshStandardMaterial({ color: IRON_DARK, metalness: 0.78, roughness: 0.42 });
  const brassMat = new THREE.MeshStandardMaterial({ color: BRASS_COLOR, metalness: 0.82, roughness: 0.28 });
  const sparMat = new THREE.MeshStandardMaterial({ color: WOOD_SPAR, roughness: 0.76 });
  const ropeMat = new THREE.MeshStandardMaterial({ color: ROPE_COLOR, roughness: 0.94 });

  buildGunwaleAndWales(proceduralRoot, trimMat, darkWoodMat);

  const deckMat = new THREE.MeshStandardMaterial({
    map: textures.larchTex.map,
    normalMap: textures.larchTex.normalMap,
    normalScale: new THREE.Vector2(0.9, 0.9),
    roughnessMap: textures.larchTex.roughnessMap,
    roughness: 0.86
  });
  const deck = new THREE.Mesh(createCamberedDeckGeometry(), deckMat);
  deck.receiveShadow = true;
  proceduralRoot.add(deck);

  buildKeelAndStems(proceduralRoot, darkWoodMat, brassMat);
  buildBowEyes(proceduralRoot);
  buildHatch(proceduralRoot, textures.oakTex, darkWoodMat, ironMat);
  buildDeckHardware(proceduralRoot, darkWoodMat, ironMat, ropeMat);

  const rudderGroup = buildRudder(darkWoodMat, ironMat, brassMat);
  proceduralRoot.add(rudderGroup);

  const sailMat = sailTex
    ? new THREE.MeshStandardMaterial({
        map: sailTex,
        bumpMap: textures.canvasBump,
        bumpScale: 0.018,
        side: THREE.DoubleSide,
        roughness: 0.85
      })
    : new THREE.MeshStandardMaterial({
        color: 0xb86b35,
        bumpMap: textures.canvasBump,
        bumpScale: 0.018,
        side: THREE.DoubleSide,
        roughness: 0.85
      });

  const sails = [];

  function addLugRig(zMast, mastH, foreLen, aftLen, footY, tiltX) {
    // Fogonadura (collar reforzado en cubierta)
    const partner = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.21, 0.14, 10), darkWoodMat);
    partner.position.set(0, DECK_Y + 0.08, zMast);
    proceduralRoot.add(partner);

    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.115, mastH, 12), sparMat);
    mast.position.set(0, DECK_Y + mastH / 2, zMast);
    mast.rotation.x = tiltX;
    mast.castShadow = true;
    proceduralRoot.add(mast);

    // Remate de perilla en la punta del palo
    const topZ = zMast + Math.sin(tiltX) * (mastH / 2);
    const truck = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 8), brassMat);
    truck.position.set(0, DECK_Y + mastH + 0.04, topZ);
    proceduralRoot.add(truck);

    // Aros de hierro en el palo
    [0.25, 0.55, 0.82].forEach((f) => {
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.105 - f * 0.03, 0.108 - f * 0.03, 0.055, 10), ironMat);
      band.position.set(0, DECK_Y + mastH * f, zMast + Math.sin(tiltX) * (mastH * (f - 0.5)));
      proceduralRoot.add(band);
    });

    // Obenques anclados exactamente a la regala del casco
    const shroudZ = zMast + 0.58;
    const anchorX = hullBeamAt(shroudZ) - 0.04;
    const anchorY = hullSheerAt(shroudZ) + 0.04;
    const houndY = DECK_Y + mastH * 0.84;
    const houndZ = zMast + Math.sin(tiltX) * (mastH * 0.34);

    [-1, 1].forEach((side) => {
      const curve = new THREE.LineCurve3(
        new THREE.Vector3(0, houndY, houndZ),
        new THREE.Vector3(side * anchorX, anchorY, shroudZ)
      );
      proceduralRoot.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 1, 0.017, 5, false), ropeMat));

      // Vigota (deadeye) en la base del obenque
      const deadeye = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.035, 8), darkWoodMat);
      deadeye.rotation.z = Math.PI / 2;
      deadeye.position.set(side * anchorX, anchorY + 0.06, shroudZ);
      proceduralRoot.add(deadeye);
    });

    const sailPivot = new THREE.Group();
    sailPivot.position.set(0, 0, zMast);
    proceduralRoot.add(sailPivot);

    const topFore = new THREE.Vector3(0.09, footY + mastH * 0.52, -foreLen);
    const topAft = new THREE.Vector3(0.11, footY + mastH * 0.78, aftLen * 0.85);
    const botFore = new THREE.Vector3(0.09, footY, -foreLen * 0.85);
    const botAft = new THREE.Vector3(0.12, footY + 0.25, aftLen);

    // Entena superior y botavara inferior
    const yard = new THREE.Mesh(new THREE.TubeGeometry(new THREE.LineCurve3(topFore, topAft), 6, 0.046, 8, false), sparMat);
    yard.castShadow = true;
    const boom = new THREE.Mesh(new THREE.TubeGeometry(new THREE.LineCurve3(botFore, botAft), 6, 0.04, 8, false), sparMat);
    boom.castShadow = true;
    sailPivot.add(yard, boom);

    // Driza con motón superior en el palo y escota con catenaria hacia cubierta.
    const yardMid = new THREE.Vector3().lerpVectors(topFore, topAft, 0.38);
    const mastHoundLocal = new THREE.Vector3(0, houndY, houndZ - zMast);
    const halyard = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.LineCurve3(yardMid, mastHoundLocal), 1, 0.015, 4, false),
      ropeMat
    );
    sailPivot.add(halyard);

    const mastBlock = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.042, 8), darkWoodMat);
    mastBlock.rotation.z = Math.PI / 2;
    mastBlock.position.copy(mastHoundLocal).add(new THREE.Vector3(0, -0.06, 0.08));
    sailPivot.add(mastBlock);

    const sheetStart = new THREE.Vector3().lerpVectors(botFore, botAft, 0.84);
    const sheetEnd = new THREE.Vector3(0.18, DECK_Y + 0.14, Math.min(aftLen * 0.75, 1.8));
    const sheetMid = sheetStart.clone().lerp(sheetEnd, 0.5);
    sheetMid.y -= 0.24;
    const sheetCurve = new THREE.CatmullRomCurve3([sheetStart, sheetMid, sheetEnd]);
    sailPivot.add(new THREE.Mesh(new THREE.TubeGeometry(sheetCurve, 8, 0.014, 4, false), ropeMat));

    const { geo, base } = createLugSailGeometry(topFore, topAft, botFore, botAft);
    const sail = new THREE.Mesh(geo, sailMat);
    sail.castShadow = true;
    sail.receiveShadow = true;
    sailPivot.add(sail);
    sails.push({ mesh: sail, basePos: base, pivot: sailPivot });
  }

  addLugRig(-2.15, 5.8, 1.22, 1.85, 1.78, 0.05);
  addLugRig(1.25, 7.1, 1.12, 2.45, 1.88, -0.04);

  // Penelo (veleta tradicional del bragozzo) en la perilla del palo mayor.
  const peneloPivot = new THREE.Group();
  peneloPivot.position.set(0, DECK_Y + 7.22, 1.25 - Math.sin(0.04) * 7.1 * 0.5);
  const peneloRod = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.025, 0.42, 6), brassMat);
  peneloRod.position.y = 0.2;
  const peneloVane = new THREE.Mesh(
    new THREE.BoxGeometry(0.03, 0.16, 0.78),
    new THREE.MeshStandardMaterial({ color: 0xc8892b, roughness: 0.65 })
  );
  peneloVane.position.set(0, 0.34, 0.34);
  const peneloTip = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.16, 6), brassMat);
  peneloTip.rotation.x = -Math.PI / 2;
  peneloTip.position.set(0, 0.34, -0.08);
  peneloPivot.add(peneloRod, peneloVane, peneloTip);
  proceduralRoot.add(peneloPivot);

  // Estay de proa (del palo trinquete a la roda)
  const forestay = new THREE.Mesh(
    new THREE.TubeGeometry(
      new THREE.LineCurve3(new THREE.Vector3(0, DECK_Y + 5.8 * 0.86, -2.0), new THREE.Vector3(0, 2.05, HULL_Z_MIN + 0.06)),
      1, 0.016, 4, false
    ),
    ropeMat
  );
  proceduralRoot.add(forestay);

  buildMastLantern(proceduralRoot, ironMat, brassMat);

  const lanternLight = new THREE.PointLight(0xffb44c, 0, 22);
  lanternLight.position.set(0, 4.9, -2.36);
  boat.add(lanternLight);

  // Escape del motor (Era II+): montado en babor de la timonera sin atravesar el techo.
  const exhaustGroup = new THREE.Group();
  const muffler = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.52, 10), ironMat);
  muffler.position.set(-0.84, DECK_Y + 0.92, 2.45);
  const exhaustPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.075, 1.75, 10), ironMat);
  exhaustPipe.position.set(-0.84, DECK_Y + 1.48, 2.45);
  const exhaustCap = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.075, 0.1, 10), brassMat);
  exhaustCap.position.set(-0.84, DECK_Y + 2.38, 2.45);
  const pipeBracket = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.06, 0.08), ironMat);
  pipeBracket.position.set(-0.76, DECK_Y + 1.25, 2.45);
  exhaustGroup.add(muffler, exhaustPipe, exhaustCap, pipeBracket);
  exhaustGroup.visible = false;
  boat.add(exhaustGroup);

  // Grupo reservado para compatibilidad con WorldScene (la draga completa vive en EraKit).
  const dredgeGroup = new THREE.Group();
  dredgeGroup.visible = false;
  boat.add(dredgeGroup);

  const hullScarsGroup = new THREE.Group();
  boat.add(hullScarsGroup);

  return {
    group: boat,
    proceduralRoot,
    rudderGroup,
    sails,
    peneloPivot,
    lanternLight,
    exhaustGroup,
    dredgeGroup,
    hullScarsGroup,
    trimMat
  };
}

// Hincha las velas con el viento: puff ~ 0.3 (brisa) a 1.0 (temporal), con pliegues sutiles.
export function flutterSails(rig, puff) {
  // Cuantiza puff para evitar recalcular normales en CPU cada frame durante el flameo.
  const qPuff = Math.round(puff * 20) / 20;
  if (rig._lastPuff !== undefined && Math.abs(qPuff - rig._lastPuff) < PUFF_EPS) {
    return;
  }
  rig._lastPuff = qPuff;
  rig.sails.forEach((s) => {
    if (!s.mesh.visible || s.pivot?.visible === false) {
      return;
    }
    const attr = s.mesh.geometry.attributes.position;
    const uvs = s.mesh.geometry.attributes.uv;
    for (let i = 0; i < attr.count; i++) {
      const u = uvs.getX(i);
      const v = uvs.getY(i);
      const env = Math.sin(u * Math.PI) * Math.sin(v * Math.PI);
      const ripple = Math.sin(u * Math.PI * 5) * 0.045 * qPuff * env;
      const camber = env * (0.88 + 0.24 * Math.sin(v * Math.PI * 0.85)) * qPuff;
      attr.setX(i, s.basePos[i * 3] + camber + ripple);
    }
    attr.needsUpdate = true;
    s.mesh.geometry.computeVertexNormals();
  });
}
