import * as THREE from 'three';
import { DECK_Y, hullBeamAt, hullSheerAt } from './BragozzoBuilder.js';
import { createFishGeometry } from './SeaLife.js';

const CAST_DURATION = 2.4;
const SPLASH_COUNT = 34;
const DAVIT_Z = -0.35;

// Textura procedural de red de rombos con transparencia real entre los cabos.
function makeNetMeshTex() {
  const size = 128;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, size, size);

  ctx.strokeStyle = '#5a432b';
  ctx.lineWidth = 4;
  const step = 16;
  for (let i = -size; i <= size * 2; i += step) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + size, size);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(i, size);
    ctx.lineTo(i + size, 0);
    ctx.stroke();
  }

  // Nudos pequeños en los cruces
  ctx.fillStyle = '#3b2b1a';
  for (let y = 0; y <= size; y += step / 2) {
    for (let x = 0; x <= size; x += step / 2) {
      if ((Math.round(x / (step / 2)) + Math.round(y / (step / 2))) % 2 === 0) {
        ctx.beginPath();
        ctx.arc(x, y, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  return tex;
}

// Textura radial suave de rocío/gotas para salpicaduras al calar la red.
function makeSplashTex() {
  const size = 64;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const cx = size / 2;

  const grad = ctx.createRadialGradient(cx, cx, 2, cx, cx, cx);
  grad.addColorStop(0, 'rgba(248,253,255,0.95)');
  grad.addColorStop(0.45, 'rgba(225,243,248,0.5)');
  grad.addColorStop(1, 'rgba(210,235,244,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  return new THREE.CanvasTexture(c);
}

const HAT_STYLE = Object.freeze({
  CAP: 'cap',
  BEANIE: 'beanie'
});

const BEARD_STYLE = Object.freeze({
  FULL: 'full',
  NONE: 'none'
});

// Perfil torneado para chaquetón marinero con cintura, pecho y cuello vuelto.
function createJacketGeo() {
  const pts = [
    new THREE.Vector2(0.185, 0.0),
    new THREE.Vector2(0.175, 0.14),
    new THREE.Vector2(0.155, 0.24),
    new THREE.Vector2(0.195, 0.44),
    new THREE.Vector2(0.205, 0.56),
    new THREE.Vector2(0.115, 0.62),
    new THREE.Vector2(0.085, 0.66)
  ];
  const geo = new THREE.LatheGeometry(pts, 12);
  geo.scale(1.06, 1, 0.78);
  return geo;
}

// Construye un marinero esculpido con chaquetón torneado, brazos en 2 tramos (codo) y rostro.
function makeSailor({ shirtColor, vestColor, hatColor, hatStyle = HAT_STYLE.BEANIE, beardStyle = BEARD_STYLE.FULL }) {
  const g = new THREE.Group();
  const bootMat = new THREE.MeshStandardMaterial({ color: 0x1b1917, roughness: 0.85 });
  const legMat = new THREE.MeshStandardMaterial({ color: 0x263442, roughness: 0.9 });
  const torsoMat = new THREE.MeshStandardMaterial({ color: shirtColor, roughness: 0.88 });
  const vestMat = new THREE.MeshStandardMaterial({ color: vestColor, roughness: 0.78 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xd9a67e, roughness: 0.68 });
  const beardMat = new THREE.MeshStandardMaterial({ color: 0x3b2b1e, roughness: 0.92 });
  const hatMat = new THREE.MeshStandardMaterial({ color: hatColor, roughness: 0.8 });

  // Piernas con bota de agua, rodilla y muslo apoyadas exactamente en y = 0.
  [-0.098, 0.098].forEach((lx) => {
    const boot = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.064, 0.3, 10), bootMat);
    boot.position.set(lx, 0.15, 0);
    const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.014, 6, 10), bootMat);
    cuff.rotation.x = Math.PI / 2;
    cuff.position.set(lx, 0.3, 0);
    const foot = new THREE.Mesh(new THREE.CapsuleGeometry(0.048, 0.12, 4, 8), bootMat);
    foot.rotation.x = Math.PI / 2;
    foot.position.set(lx, 0.048, -0.045);
    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.078, 0.066, 0.42, 10), legMat);
    thigh.position.set(lx, 0.5, 0);
    g.add(boot, cuff, foot, thigh);
  });

  // Torso pivoteable en cintura con chaquetón y chaleco esculpido.
  const torso = new THREE.Group();
  torso.position.set(0, 0.66, 0);

  const jacket = new THREE.Mesh(createJacketGeo(), torsoMat);
  const vest = new THREE.Mesh(createJacketGeo(), vestMat);
  vest.scale.set(1.04, 0.82, 0.96);
  vest.position.y = 0.07;

  // Hombros redondeados para evitar cortes bruscos con los brazos.
  [-0.2, 0.2].forEach((sx) => {
    const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.078, 10, 8), torsoMat);
    shoulder.position.set(sx, 0.54, 0);
    torso.add(shoulder);
  });

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.068, 0.11, 10), skinMat);
  neck.position.y = 0.67;

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.124, 14, 12), skinMat);
  head.position.y = 0.81;
  head.scale.set(0.92, 1.08, 0.98);

  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.052, 6), skinMat);
  nose.rotation.x = -Math.PI / 2;
  nose.position.set(0, 0.8, -0.125);
  torso.add(nose);

  if (beardStyle === BEARD_STYLE.FULL) {
    const beard = new THREE.Mesh(new THREE.SphereGeometry(0.092, 10, 8), beardMat);
    beard.position.set(0, 0.735, -0.062);
    beard.scale.set(0.92, 0.82, 0.78);
    torso.add(beard);
  }

  const hat = new THREE.Group();
  hat.position.set(0, 0.9, 0);
  const crown = new THREE.Mesh(new THREE.SphereGeometry(0.132, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), hatMat);
  crown.scale.set(0.98, 0.92, 1.04);
  hat.add(crown);
  if (hatStyle === HAT_STYLE.CAP) {
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.132, 0.136, 0.045, 12), hatMat);
    band.position.y = 0.01;
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.02, 0.13), bootMat);
    visor.position.set(0, -0.01, -0.13);
    visor.rotation.x = 0.18;
    hat.add(band, visor);
  } else {
    const fold = new THREE.Mesh(new THREE.TorusGeometry(0.128, 0.026, 8, 14), hatMat);
    fold.rotation.x = Math.PI / 2;
    fold.position.y = 0.01;
    hat.add(fold);
  }

  // Brazos articulados en dos segmentos (hombro -> codo -> antebrazo y mano).
  const makeArm = (side) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.22, 0.55, 0);
    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.16, 4, 8), torsoMat);
    upper.position.y = -0.11;

    const elbow = new THREE.Group();
    elbow.position.set(0, -0.22, 0);
    const forearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.044, 0.15, 4, 8), torsoMat);
    forearm.position.y = -0.1;
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.046, 8, 8), skinMat);
    hand.position.y = -0.22;
    elbow.add(forearm, hand);

    pivot.add(upper, elbow);
    return { pivot, elbow };
  };

  const armL = makeArm(-1);
  const armR = makeArm(1);
  torso.add(jacket, vest, neck, head, hat, armL.pivot, armR.pivot);
  g.add(torso);

  g.traverse((m) => {
    if (m.isMesh) {
      m.castShadow = true;
    }
  });
  return {
    group: g,
    armL: armL.pivot,
    armR: armR.pivot,
    elbowL: armL.elbow,
    elbowR: armR.elbow,
    torso
  };
}

// Crea una caja listonada de pescado reutilizando geometrias compartidas (evita fugas GPU).
function buildFishCrate(geos, crateMat, darkMat, fishMat) {
  const g = new THREE.Group();
  const base = new THREE.Mesh(geos.crateBase, crateMat);
  base.position.y = 0.015;
  g.add(base);

  // Esquinas y listones laterales
  [-0.22, 0.22].forEach((x) => {
    [-0.17, 0.17].forEach((z) => {
      const post = new THREE.Mesh(geos.cratePost, darkMat);
      post.position.set(x, 0.11, z);
      g.add(post);
    });
  });

  [0.07, 0.17].forEach((sy) => {
    [-0.175, 0.175].forEach((z) => {
      const slat = new THREE.Mesh(geos.crateSlatX, crateMat);
      slat.position.set(0, sy, z);
      g.add(slat);
    });
    [-0.225, 0.225].forEach((x) => {
      const slat = new THREE.Mesh(geos.crateSlatZ, crateMat);
      slat.position.set(x, sy, 0);
      g.add(slat);
    });
  });

  // Pescado brillante 3D dentro de la caja
  [-0.11, 0, 0.11].forEach((fx, idx) => {
    const fish = new THREE.Mesh(geos.fish, fishMat);
    fish.scale.setScalar(0.36);
    fish.position.set(fx, 0.085, (idx % 2 === 0 ? -0.02 : 0.02));
    fish.rotation.set(0, (idx - 1) * 0.25, Math.PI / 2);
    g.add(fish);
  });

  g.traverse((m) => {
    if (m.isMesh) {
      m.castShadow = true;
    }
  });
  return g;
}

// Crea un saco de arpillera atado reutilizando geometrias compartidas.
function buildClamSack(geos, sackMat, ropeMat) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(geos.sackBody, sackMat);
  body.scale.set(1.05, 0.92, 0.95);
  body.position.y = 0.18;

  const tie = new THREE.Mesh(geos.sackTie, ropeMat);
  tie.rotation.x = Math.PI / 2;
  tie.position.y = 0.35;

  const ruffle = new THREE.Mesh(geos.sackRuffle, sackMat);
  ruffle.rotation.x = Math.PI;
  ruffle.position.y = 0.4;

  g.add(body, tie, ruffle);
  g.traverse((m) => {
    if (m.isMesh) {
      m.castShadow = true;
    }
  });
  return g;
}

export function createDeckProps(boatGroup, textures) {
  const propsGroup = new THREE.Group();
  boatGroup.add(propsGroup);

  // --- 1. Tripulación asentada exactamente sobre la cubierta ---
  const patron = makeSailor({
    shirtColor: 0x2a455e,
    vestColor: 0x8f5b28,
    hatColor: 0x1b1e22,
    hatStyle: HAT_STYLE.CAP
  });
  patron.group.position.set(0.28, DECK_Y + 0.03, 3.72);
  propsGroup.add(patron.group);

  const deckhand = makeSailor({
    shirtColor: 0xc9beaa,
    vestColor: 0x3b4d3e,
    hatColor: 0x993e24,
    hatStyle: HAT_STYLE.BEANIE
  });
  deckhand.group.position.set(-0.35, DECK_Y + 0.03, -1.35);
  propsGroup.add(deckhand.group);

  // Heredera (Marta Scarpa): se incorpora a bordo desde Era II o cuando seaCall >= 50.
  const heirSailor = makeSailor({
    shirtColor: 0x9c3f34,
    vestColor: 0x263c52,
    hatColor: 0xd8c9a8,
    hatStyle: HAT_STYLE.BEANIE,
    beardStyle: BEARD_STYLE.NONE
  });
  // Adelantada fuera de la timonera de Eras II-IV (que comienza en z = 1.85).
  heirSailor.group.position.set(-0.62, DECK_Y + 0.03, 1.32);
  heirSailor.group.scale.setScalar(0.92);
  heirSailor.group.visible = false;
  propsGroup.add(heirSailor.group);

  // --- 2. Pescante lateral anclado a la regala de estribor + red con boyas de corcho ---
  const davitX = hullBeamAt(DAVIT_Z) - 0.05;
  const davitY = hullSheerAt(DAVIT_Z);

  const netRig = new THREE.Group();
  netRig.position.set(davitX, davitY, DAVIT_Z);

  const woodMat = new THREE.MeshStandardMaterial({ color: 0x6b4524, roughness: 0.78 });
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x26292e, metalness: 0.78, roughness: 0.42 });
  const ropeMat = new THREE.MeshStandardMaterial({ color: 0x6b563a, roughness: 0.94 });
  const corkMat = new THREE.MeshStandardMaterial({ color: 0xb8864c, roughness: 0.9 });

  // Herraje base atornillado a la regala
  const mount = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.16, 0.18), ironMat);
  mount.position.set(0, 0.04, 0);
  netRig.add(mount);

  // Brazo curvado del pescante sobresaliendo por estribor
  const davitCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.05, 0),
    new THREE.Vector3(0.28, 0.85, 0),
    new THREE.Vector3(0.95, 1.15, 0)
  ]);
  const davit = new THREE.Mesh(new THREE.TubeGeometry(davitCurve, 12, 0.044, 8, false), woodMat);
  davit.castShadow = true;
  netRig.add(davit);

  // Motón (polea) en la punta del pescante
  const block = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.06, 10), ironMat);
  block.rotation.x = Math.PI / 2;
  block.position.set(0.95, 1.08, 0);
  netRig.add(block);

  const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 1.0, 6), ropeMat);
  rope.position.set(0.95, 0.56, 0);
  netRig.add(rope);

  // Copo de la red con aro de corchos
  const netBag = new THREE.Group();
  netBag.position.set(0.95, -0.05, 0);

  // Copo de la red torneado con malla romboidal alfa (sin wireframe)
  const netTex = makeNetMeshTex();
  const netMat = new THREE.MeshStandardMaterial({
    map: netTex,
    transparent: true,
    alphaTest: 0.25,
    side: THREE.DoubleSide,
    roughness: 0.92
  });
  const netProfile = [
    new THREE.Vector2(0.06, -0.9),
    new THREE.Vector2(0.16, -0.72),
    new THREE.Vector2(0.31, -0.32),
    new THREE.Vector2(0.41, 0.16)
  ];
  const netMesh = new THREE.Mesh(new THREE.LatheGeometry(netProfile, 14), netMat);
  netBag.add(netMesh);

  // Boyas de corcho alrededor de la boca de la red
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const cork = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.08, 6), corkMat);
    cork.rotation.z = Math.PI / 2;
    cork.rotation.y = -a;
    cork.position.set(Math.cos(a) * 0.4, 0.16, Math.sin(a) * 0.4);
    netBag.add(cork);
  }

  netRig.add(netBag);
  propsGroup.add(netRig);

  // --- 3. Cajas de pescado y sacos en pasillo de estribor (libres de la escotilla) ---
  const holdPropsGroup = new THREE.Group();
  propsGroup.add(holdPropsGroup);

  const crateMat = new THREE.MeshStandardMaterial({ map: textures.larchTex.map, roughness: 0.86 });
  const darkWoodMat = new THREE.MeshStandardMaterial({ color: 0x5c3c1e, roughness: 0.88 });
  const fishMat = new THREE.MeshStandardMaterial({ color: 0x9fb5c2, metalness: 0.65, roughness: 0.3 });
  const sackMat = new THREE.MeshStandardMaterial({ color: 0xc2b08d, roughness: 0.95 });

  // Geometrias compartidas de carga para evitar asignaciones repetidas en syncDeckCargo.
  const cargoGeos = {
    crateBase: new THREE.BoxGeometry(0.46, 0.03, 0.36),
    cratePost: new THREE.BoxGeometry(0.035, 0.22, 0.035),
    crateSlatX: new THREE.BoxGeometry(0.47, 0.065, 0.02),
    crateSlatZ: new THREE.BoxGeometry(0.02, 0.065, 0.36),
    fish: createFishGeometry(),
    sackBody: new THREE.SphereGeometry(0.2, 10, 8),
    sackTie: new THREE.TorusGeometry(0.065, 0.016, 6, 10),
    sackRuffle: new THREE.ConeGeometry(0.095, 0.1, 8)
  };

  function syncDeckCargo(hold) {
    while (holdPropsGroup.children.length) {
      holdPropsGroup.remove(holdPropsGroup.children[0]);
    }
    const count = Math.min(8, hold.length);
    for (let i = 0; i < count; i++) {
      const item = hold[i];
      const prop = item.isClam
        ? buildClamSack(cargoGeos, sackMat, ropeMat)
        : buildFishCrate(cargoGeos, crateMat, darkWoodMat, fishMat);

      const slot = i % 4;
      const layer = Math.floor(i / 4);
      const pz = -0.58 + slot * 0.46;
      // Pasillo de estribor: escotilla acaba en x = 0.70, amurada en ~1.45
      prop.position.set(1.03, DECK_Y + 0.03 + layer * 0.24, pz);
      prop.rotation.y = (i % 3 - 1) * 0.08;
      holdPropsGroup.add(prop);
    }
  }

  // --- 4. Partículas de salpicadura suaves al calar la red ---
  const splashTex = makeSplashTex();
  const splashSeeds = Array.from({ length: SPLASH_COUNT }, (_, i) => ({
    ang: (i / SPLASH_COUNT) * Math.PI * 2 + Math.random() * 0.4,
    rad: 0.35 + Math.random() * 0.85,
    peak: 0.45 + Math.random() * 0.7,
    phase: Math.random()
  }));
  const splashPos = new Float32Array(SPLASH_COUNT * 3);
  const splashGeo = new THREE.BufferGeometry();
  splashGeo.setAttribute('position', new THREE.BufferAttribute(splashPos, 3));
  const splashPoints = new THREE.Points(
    splashGeo,
    new THREE.PointsMaterial({
      map: splashTex,
      color: 0xeaf6fa,
      size: 0.72,
      transparent: true,
      opacity: 0.85,
      alphaTest: 0.01,
      depthWrite: false
    })
  );
  splashPoints.visible = false;
  propsGroup.add(splashPoints);

  let castTimer = 0;

  function triggerCastAnimation() {
    castTimer = CAST_DURATION;
  }

  function syncCrew(G) {
    const showHeir = G.eraIdx >= 1 || (G.heir?.seaCall || 0) >= 50;
    heirSailor.group.visible = showHeir;
  }

  function update(dt, t, steerInput, windForce = 1) {
    // El patrón acompaña el timón con flexión natural en codos.
    const brace = windForce >= 3 ? 0.14 : 0;
    patron.group.rotation.z = steerInput * 0.1;
    patron.torso.rotation.x = brace;
    patron.armL.rotation.x = 0.42 + Math.sin(t * 2) * 0.06;
    patron.elbowL.rotation.x = 0.55;
    patron.armR.rotation.x = 0.25;
    patron.elbowR.rotation.x = 0.42;

    if (heirSailor.group.visible) {
      heirSailor.torso.rotation.x = brace * 0.85 + Math.sin(t * 1.6) * 0.04;
      heirSailor.armL.rotation.x = 0.3 + Math.sin(t * 2.2) * 0.08;
      heirSailor.elbowL.rotation.x = 0.45;
      heirSailor.armR.rotation.x = 0.2;
      heirSailor.elbowR.rotation.x = 0.35;
    }

    if (castTimer > 0) {
      castTimer = Math.max(0, castTimer - dt);
      const depth = Math.sin((castTimer / CAST_DURATION) * Math.PI);
      rope.scale.y = 1 + depth * 2.5;
      rope.position.y = 0.56 - depth * 1.15;
      netBag.position.y = -0.05 - depth * 2.05;
      netBag.rotation.z = Math.sin(t * 5) * 0.16;

      // El marinero hala la driza alternando hombros y codos.
      deckhand.armL.rotation.x = 0.72 + Math.sin(t * 8) * 0.38;
      deckhand.elbowL.rotation.x = 0.75 + Math.cos(t * 8) * 0.25;
      deckhand.armR.rotation.x = 0.72 - Math.sin(t * 8) * 0.38;
      deckhand.elbowR.rotation.x = 0.75 - Math.cos(t * 8) * 0.25;
      deckhand.torso.rotation.x = Math.sin(t * 4) * 0.12;

      splashPoints.visible = depth > 0.35;
      if (splashPoints.visible) {
        const sp = splashGeo.attributes.position;
        for (let i = 0; i < SPLASH_COUNT; i++) {
          const s = splashSeeds[i];
          const u = (t * 1.9 + s.phase) % 1;
          const dist = s.rad * (0.25 + u * 0.95);
          const arcY = -0.25 + Math.sin(u * Math.PI) * s.peak;
          sp.setXYZ(
            i,
            davitX + 0.95 + Math.cos(s.ang) * dist,
            arcY,
            DAVIT_Z + Math.sin(s.ang) * dist
          );
        }
        sp.needsUpdate = true;
      }
    } else {
      rope.scale.y = 1;
      rope.position.y = 0.56;
      netBag.position.y = -0.05;
      deckhand.armL.rotation.x = 0.25;
      deckhand.elbowL.rotation.x = 0.32;
      deckhand.armR.rotation.x = 0.25;
      deckhand.elbowR.rotation.x = 0.32;
      deckhand.torso.rotation.x = 0;
      splashPoints.visible = false;
    }
  }

  function dispose() {
    const freedGeos = new Set();
    const freedMats = new Set();
    propsGroup.traverse((node) => {
      if (node.geometry && !freedGeos.has(node.geometry)) {
        freedGeos.add(node.geometry);
        node.geometry.dispose();
      }
      if (node.material) {
        const mats = Array.isArray(node.material) ? node.material : [node.material];
        mats.forEach((m) => {
          if (!freedMats.has(m)) {
            freedMats.add(m);
            m.dispose();
          }
        });
      }
    });
    boatGroup.remove(propsGroup);
    Object.values(cargoGeos).forEach((g) => { if (!freedGeos.has(g)) { g.dispose(); } });
    [crateMat, darkWoodMat, fishMat, sackMat, woodMat, ironMat, ropeMat, corkMat, netMat].forEach((m) => {
      if (!freedMats.has(m)) { m.dispose(); }
    });
    netTex.dispose();
    splashTex.dispose();
  }

  return { syncDeckCargo, syncCrew, triggerCastAnimation, update, dispose };
}
