import * as THREE from 'three';
import { ZONES, CLAM_BANKS_INIT } from '../data/gameData.js';
import { clampHarborPos } from '../engine/harborNav.js';
import { getOceanHeightJS } from './OceanShader.js';
import { buildDetailedBragozzo, flutterSails } from './BragozzoBuilder.js';
import { createGlowSprite } from './HarborLights.js';

const LINEAGES = [
  { name: 'San Marco (Tiozzo)', sailColor: 0x24577a, trimColor: 0xe8e0cf, homeZone: 'sotto' },
  { name: 'Stella (Boscolo)',   sailColor: 0xa8472e, trimColor: 0xc8892b, homeZone: 'mezzo' },
  { name: 'Bora (Vianello)',    sailColor: 0x26221e, trimColor: 0xc8892b, homeZone: 'largo' }
];

function makeLineageSailTexture(sailColorHex, trimColorHex) {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#' + sailColorHex.toString(16).padStart(6, '0');
  ctx.fillRect(0, 0, 128, 128);
  ctx.fillStyle = '#' + trimColorHex.toString(16).padStart(6, '0');
  ctx.fillRect(0, 24, 128, 18);
  ctx.fillRect(0, 86, 128, 18);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Casco en V lofted para la motovedetta de Capitanería (sin cajas ni conos mal encajados).
function createPatrolHullGeometry() {
  const stations = 18;
  const zMin = -5.2;
  const len = 9.4;
  const positions = [];
  const indices = [];

  for (let i = 0; i <= stations; i++) {
    const t = i / stations;
    const z = zMin + t * len;
    const beam = t < 0.36
      ? Math.sin((t / 0.36) * (Math.PI / 2)) * 1.24
      : 1.24 - Math.pow((t - 0.36) / 0.64, 2) * 0.14;
    const sheerY = 0.92 + Math.pow(1 - t, 2) * 0.42;
    const chineY = t < 0.25 ? 0.35 - (t / 0.25) * 0.38 : -0.03;
    const keelY = chineY - (t < 0.3 ? 0.26 : 0.2);

    const row = [
      [-beam, sheerY],
      [-beam * 0.94, chineY],
      [0, keelY],
      [beam * 0.94, chineY],
      [beam, sheerY]
    ];
    row.forEach(([x, y]) => positions.push(x, y, z));
  }

  const cols = 5;
  for (let i = 0; i < stations; i++) {
    for (let j = 0; j < cols - 1; j++) {
      const a = i * cols + j;
      const b = (i + 1) * cols + j;
      const c = i * cols + (j + 1);
      const d = (i + 1) * cols + (j + 1);
      indices.push(a, c, b, c, d, b);
    }
  }

  // Espejo de popa
  const sternBase = stations * cols;
  const centerIdx = positions.length / 3;
  positions.push(0, 0.45, zMin + len);
  for (let j = 0; j < cols - 1; j++) {
    indices.push(centerIdx, sternBase + j, sternBase + j + 1);
  }
  indices.push(centerIdx, sternBase + cols - 1, sternBase);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function buildCapitaneriaPatrolBoat() {
  const boat = new THREE.Group();

  const hullMat = new THREE.MeshStandardMaterial({ color: 0x4b5763, roughness: 0.48, metalness: 0.3, side: THREE.DoubleSide });
  const deckMat = new THREE.MeshStandardMaterial({ color: 0x7d8790, roughness: 0.65 });
  const cabinMat = new THREE.MeshStandardMaterial({ color: 0xedeff2, roughness: 0.4 });
  const stripeMat = new THREE.MeshStandardMaterial({ color: 0x164a7e, roughness: 0.45 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x112230, roughness: 0.12, metalness: 0.55 });
  const rubberMat = new THREE.MeshStandardMaterial({ color: 0x181a1d, roughness: 0.9 });
  const railMat = new THREE.MeshStandardMaterial({ color: 0xd0d6dc, metalness: 0.85, roughness: 0.25 });
  const orangeMat = new THREE.MeshStandardMaterial({ color: 0xe65322, roughness: 0.5 });

  // Casco lofted en V profunda
  const hull = new THREE.Mesh(createPatrolHullGeometry(), hullMat);
  hull.castShadow = true;
  hull.receiveShadow = true;
  boat.add(hull);

  // Cubierta plana interior ajustada a la proa y popa
  const deckShape = new THREE.Shape();
  deckShape.moveTo(0, -4.95);
  deckShape.quadraticCurveTo(1.18, -3.2, 1.18, -1.6);
  deckShape.lineTo(1.06, 4.1);
  deckShape.lineTo(-1.06, 4.1);
  deckShape.lineTo(-1.18, -1.6);
  deckShape.quadraticCurveTo(-1.18, -3.2, 0, -4.95);
  const deckGeo = new THREE.ExtrudeGeometry(deckShape, { depth: 0.08, bevelEnabled: false });
  deckGeo.rotateX(Math.PI / 2);
  const deck = new THREE.Mesh(deckGeo, deckMat);
  deck.position.y = 0.86;
  boat.add(deck);

  // Defensa perimetral de goma negra y franja azul de Guardia Costera
  [-1, 1].forEach((side) => {
    const rubPts = [];
    for (let i = 0; i <= 14; i++) {
      const t = i / 14;
      const z = -5.1 + t * 9.25;
      const b = t < 0.36 ? Math.sin((t / 0.36) * (Math.PI / 2)) * 1.26 : 1.26 - Math.pow((t - 0.36) / 0.64, 2) * 0.14;
      const y = 0.92 + Math.pow(1 - t, 2) * 0.42;
      rubPts.push(new THREE.Vector3(side * b, y, z));
    }
    boat.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rubPts), 22, 0.055, 6, false), rubberMat));

    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.16, 4.8), stripeMat);
    stripe.position.set(side * 1.21, 0.68, 0.8);
    boat.add(stripe);
  });

  // Barandilla metálica en proa
  [-1, 1].forEach((side) => {
    const railPts = [
      new THREE.Vector3(side * 0.08, 1.72, -4.85),
      new THREE.Vector3(side * 0.95, 1.48, -3.2),
      new THREE.Vector3(side * 1.08, 1.38, -1.2)
    ];
    boat.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(railPts), 12, 0.022, 6, false), railMat));
  });

  // Puente de mando con parabrisas inclinado y ventanas envolventes
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.64, 1.18, 2.75), cabinMat);
  cabin.position.set(0, 1.45, 0.45);
  cabin.castShadow = true;
  boat.add(cabin);

  const roof = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.1, 3.05), cabinMat);
  roof.position.set(0, 2.08, 0.38);
  roof.castShadow = true;
  boat.add(roof);

  // Parabrisas y ventanas laterales tintadas
  const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.52, 0.08), glassMat);
  windshield.position.set(0, 1.66, -0.94);
  windshield.rotation.x = -0.22;
  boat.add(windshield);

  [-0.84, 0.84].forEach((sx) => {
    const sideWin = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.46, 2.05), glassMat);
    sideWin.position.set(sx, 1.66, 0.35);
    boat.add(sideWin);

    const buoy = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.055, 8, 14), orangeMat);
    buoy.rotation.y = Math.PI / 2;
    buoy.position.set(sx + (sx > 0 ? 0.04 : -0.04), 1.18, 1.2);
    boat.add(buoy);
  });

  // Arco de radar, antena y baliza azul sobre el techo
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.08, 1.35, 8), cabinMat);
  mast.position.set(0, 2.76, 0.55);
  boat.add(mast);

  const radarBar = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.12, 0.22), cabinMat);
  radarBar.position.set(0, 2.88, 0.55);
  boat.add(radarBar);

  const beaconMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.16, 0.26, 10),
    new THREE.MeshStandardMaterial({ color: 0x3da5ff, emissive: 0x1e88e5, emissiveIntensity: 1.6 })
  );
  beaconMesh.position.set(0, 3.52, 0.55);
  boat.add(beaconMesh);

  // Dos motores fueraborda en el espejo de popa
  [-0.42, 0.42].forEach((mx) => {
    const motor = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.62, 0.44), rubberMat);
    motor.position.set(mx, 0.72, 4.35);
    boat.add(motor);
  });

  const beaconLight = new THREE.PointLight(0x2994ff, 2.5, 26);
  beaconLight.position.set(0, 3.75, 0.55);
  boat.add(beaconLight);

  return { group: boat, beaconLight, beaconMesh };
}

export class FlotillaManager {
  constructor(scene, textures) {
    this.scene = scene;
    this.textures = textures;
    this.npcs = [];
    this.sailTextures = [];
    this.escortTargetIdx = -1;
    this.inspectionCooldown = 0;

    // Crear 3 bragozzi de linajes históricos
    LINEAGES.forEach((lin, idx) => {
      const sailTex = makeLineageSailTexture(lin.sailColor, lin.trimColor);
      this.sailTextures.push(sailTex);
      const rig = buildDetailedBragozzo({ textures, sailTex, isCompanion: true });
      rig.group.visible = false;
      rig.group.rotation.order = 'YXZ';
      this.scene.add(rig.group);
      const glow = createGlowSprite(rig.group, rig.lanternLight.position, 3.5);

      this.npcs.push({
        lineage: lin,
        rig,
        glow,
        active: false,
        x: -22 + idx * 22,
        z: 6,
        heading: 0,
        speed: 5.5 + idx * 0.6,
        orbitAngle: idx * 2.1,
        targetZone: ZONES[lin.homeZone]
      });
    });

    // Patrullera de Capitanería
    this.patrol = buildCapitaneriaPatrolBoat();
    this.patrol.group.rotation.order = 'YXZ';
    this.patrol.group.visible = false;
    this.scene.add(this.patrol.group);
    this.patrolState = { x: 26, z: -65, heading: Math.PI / 2, angle: 0 };
  }

  dispose() {
    const freeGroup = (root) => {
      root.traverse((node) => {
        if (node.isMesh || node.isSprite || node.isPoints) {
          if (node.geometry) { node.geometry.dispose(); }
          if (node.material) {
            const mats = Array.isArray(node.material) ? node.material : [node.material];
            mats.forEach((m) => m.dispose());
          }
        }
      });
    };

    this.sailTextures.forEach((tex) => tex.dispose());
    this.sailTextures = [];
    this.npcs.forEach((n) => {
      freeGroup(n.rig.group);
      this.scene.remove(n.rig.group);
    });
    freeGroup(this.patrol.group);
    this.scene.remove(this.patrol.group);
  }

  spawnForDay(G) {
    const activeCount = Math.max(1, Math.round(G.dayState.flotillaRatio * this.npcs.length));
    this.escortTargetIdx = -1;
    this.inspectionCooldown = 6; // segundos de gracia al zarpar

    this.npcs.forEach((npc, idx) => {
      npc.active = idx < activeCount;
      npc.rig.group.visible = npc.active;
      npc.x = -18 + idx * 18;
      npc.z = -84 - idx * 10;
      npc.heading = 0;

      if (G.eraIdx === 3 && G.clamBanks?.length > 0) {
        const bank = G.clamBanks[idx % G.clamBanks.length];
        npc.targetZone = bank;
      } else {
        npc.targetZone = ZONES[npc.lineage.homeZone];
      }
    });

    this.patrol.group.visible = G.phase === 'mar';
    this.patrolState = { x: 28, z: -75, heading: Math.PI / 2, angle: 0 };
  }

  hideAll() {
    this.npcs.forEach(n => { n.active = false; n.rig.group.visible = false; });
    this.patrol.group.visible = false;
    this.escortTargetIdx = -1;
  }

  activateStormEscort(playerPos) {
    let bestIdx = -1, bestDist = Infinity;
    this.npcs.forEach((n, idx) => {
      if (!n.active) return;
      const d = Math.hypot(n.x - playerPos.x, n.z - playerPos.z);
      if (d < bestDist) { bestDist = d; bestIdx = idx; }
    });
    this.escortTargetIdx = bestIdx;
    return bestIdx >= 0 ? this.npcs[bestIdx].lineage.name : null;
  }

  clearEscort() {
    this.escortTargetIdx = -1;
  }

  update(dt, t, waveAmp, G, playerPhys, onPatrolIntercept, lamps = 0, puff = 0.3, seaLocked = false) {
    if (G.phase !== 'mar') {
      this.hideAll();
      return;
    }

    if (!seaLocked && this.inspectionCooldown > 0) {
      this.inspectionCooldown -= dt;
    }

    // 1. Actualizar barcos de la Flotilla
    this.npcs.forEach((npc, idx) => {
      if (!npc.active) return;
      let tx, tz;

      if (idx === this.escortTargetIdx) {
        // Navega en escolta a 14m por babor de la Teresina
        tx = playerPhys.x - 14;
        tz = playerPhys.z + 2;
      } else if (G.block >= 6) {
        // Regreso a la bocana del Porto Canale al anochecer (fuera de las puntas de los moli)
        tx = -16 + idx * 16;
        tz = -84;
      } else {
        // Orbitar caladero asignado
        npc.orbitAngle += dt * 0.14;
        tx = npc.targetZone.x + Math.cos(npc.orbitAngle) * 28;
        tz = npc.targetZone.z + Math.sin(npc.orbitAngle) * 28;
      }

      const dx = tx - npc.x;
      const dz = tz - npc.z;
      const dist = Math.hypot(dx, dz);
      if (dist > 3) {
        const desired = Math.atan2(-dx, -dz);
        let diff = desired - npc.heading;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        npc.heading += Math.max(-1.2 * dt, Math.min(1.2 * dt, diff * 2.0 * dt));
        const spd = idx === this.escortTargetIdx ? Math.min(11, dist * 0.8) : npc.speed;
        const clampedNpc = clampHarborPos(
          npc.x - Math.sin(npc.heading) * spd * dt,
          npc.z - Math.cos(npc.heading) * spd * dt
        );
        npc.x = clampedNpc.x;
        npc.z = clampedNpc.z;
      }

      const y = getOceanHeightJS(npc.x, npc.z, t, waveAmp);
      const bowX = npc.x - Math.sin(npc.heading) * 4.2;
      const bowZ = npc.z - Math.cos(npc.heading) * 4.2;
      const yBow = getOceanHeightJS(bowX, bowZ, t, waveAmp);
      npc.rig.group.position.set(npc.x, y - 0.15, npc.z);
      npc.rig.group.rotation.set((yBow - y) * 0.12, npc.heading, Math.sin(t * 1.5 + idx) * 0.04 * waveAmp);
      npc.rig.lanternLight.intensity = lamps * 2.5;
      npc.glow.material.opacity = lamps * 0.8;
      flutterSails(npc.rig, puff);
    });

    // 2. Actualizar Patrullera de Capitanería
    const p = this.patrolState;
    const distrust = G.factions.Capitaneria < 42;
    const nearClosedBank = G.eraIdx === 3 && G.clamBanks.some(b => b.closed && Math.hypot(b.x - playerPhys.x, b.z - playerPhys.z) < 35);
    const shouldIntercept = !seaLocked && (distrust || nearClosedBank) && this.inspectionCooldown <= 0;

    let pTx, pTz, pSpeed = 9.5;
    if (shouldIntercept) {
      pTx = playerPhys.x;
      pTz = playerPhys.z;
      pSpeed = 13.5;
    } else {
      p.angle += dt * 0.22;
      pTx = Math.sin(p.angle) * 65;
      pTz = -112 + Math.cos(p.angle * 0.7) * 30;
    }

    const pdx = pTx - p.x;
    const pdz = pTz - p.z;
    const pdist = Math.hypot(pdx, pdz);
    if (pdist > 2) {
      const desired = Math.atan2(-pdx, -pdz);
      let diff = desired - p.heading;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      p.heading += Math.max(-1.8 * dt, Math.min(1.8 * dt, diff * 3.0 * dt));
      const clampedP = clampHarborPos(
        p.x - Math.sin(p.heading) * pSpeed * dt,
        p.z - Math.cos(p.heading) * pSpeed * dt
      );
      p.x = clampedP.x;
      p.z = clampedP.z;
    }

    const py = getOceanHeightJS(p.x, p.z, t, waveAmp);
    this.patrol.group.position.set(p.x, py - 0.1, p.z);
    this.patrol.group.rotation.y = p.heading;
    this.patrol.group.rotation.x = Math.sin(t * 2.5) * 0.03 * waveAmp;

    // Baliza azul intermitente
    const blink = Math.sin(t * 9) > 0 ? 3.2 : 0.2;
    this.patrol.beaconLight.intensity = blink;

    // Disparo de intercepción si se acerca a menos de 17m
    if (shouldIntercept && Math.hypot(playerPhys.x - p.x, playerPhys.z - p.z) < 17) {
      this.inspectionCooldown = 28; // evita bucle inmediato
      onPatrolIntercept?.(nearClosedBank);
    }
  }
}