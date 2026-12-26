import * as THREE from 'three';
import { ZONES, CLAM_BANKS_INIT } from '../data/gameData.js';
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
  return new THREE.CanvasTexture(c);
}

function buildCapitaneriaPatrolBoat() {
  const boat = new THREE.Group();

  const hullMat = new THREE.MeshStandardMaterial({ color: 0x525d68, roughness: 0.55, metalness: 0.25 });
  const cabinMat = new THREE.MeshStandardMaterial({ color: 0xe6e8eb, roughness: 0.45 });
  const stripeMat = new THREE.MeshStandardMaterial({ color: 0x1a4d80, roughness: 0.5 });

  // Casco de lancha rápida
  const hull = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.95, 7.6), hullMat);
  hull.position.y = 0.45;
  hull.castShadow = true;
  boat.add(hull);

  const bow = new THREE.Mesh(new THREE.ConeGeometry(1.15, 2.4, 4), hullMat);
  bow.rotation.x = -Math.PI / 2;
  bow.rotation.z = Math.PI / 4;
  bow.scale.set(0.95, 1, 0.55);
  bow.position.set(0, 0.48, -4.9);
  boat.add(bow);

  const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.16, 7.2), stripeMat);
  stripe.position.set(0, 0.72, -0.1);
  boat.add(stripe);

  // Puente de mando
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.25, 2.5), cabinMat);
  cabin.position.set(0, 1.45, 0.4);
  cabin.castShadow = true;
  boat.add(cabin);

  // Mástil radar y baliza azul
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 1.4, 6), hullMat);
  mast.position.set(0, 2.7, 0.5);
  boat.add(mast);

  const beaconMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.18, 8, 8),
    new THREE.MeshStandardMaterial({ color: 0x3da5ff, emissive: 0x1e88e5, emissiveIntensity: 1.5 })
  );
  beaconMesh.position.set(0, 3.45, 0.5);
  boat.add(beaconMesh);

  const beaconLight = new THREE.PointLight(0x2994ff, 2.5, 26);
  beaconLight.position.set(0, 3.6, 0.5);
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
    this.sailTextures.forEach((tex) => tex.dispose());
    this.sailTextures = [];
    this.npcs.forEach((n) => this.scene.remove(n.rig.group));
    this.scene.remove(this.patrol.group);
  }

  spawnForDay(G) {
    const activeCount = Math.max(1, Math.round(G.dayState.flotillaRatio * this.npcs.length));
    this.escortTargetIdx = -1;
    this.inspectionCooldown = 6; // segundos de gracia al zarpar

    this.npcs.forEach((npc, idx) => {
      npc.active = idx < activeCount;
      npc.rig.group.visible = npc.active;
      npc.x = -24 + idx * 22;
      npc.z = -12 - idx * 8;
      npc.heading = 0;

      if (G.eraIdx === 3) {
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

  update(dt, t, waveAmp, G, playerPhys, onPatrolIntercept, lamps = 0, puff = 0.3) {
    if (G.phase !== 'mar') {
      this.hideAll();
      return;
    }

    if (this.inspectionCooldown > 0) this.inspectionCooldown -= dt;

    // 1. Actualizar barcos de la Flotilla
    this.npcs.forEach((npc, idx) => {
      if (!npc.active) return;
      let tx, tz;

      if (idx === this.escortTargetIdx) {
        // Navega en escolta a 14m por babor de la Teresina
        tx = playerPhys.x - 14;
        tz = playerPhys.z + 2;
      } else if (G.block >= 6) {
        // Regreso a puerto al anochecer
        tx = -20 + idx * 20;
        tz = -10;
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
        npc.x -= Math.sin(npc.heading) * spd * dt;
        npc.z -= Math.cos(npc.heading) * spd * dt;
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
    const shouldIntercept = (distrust || nearClosedBank) && this.inspectionCooldown <= 0;

    let pTx, pTz, pSpeed = 9.5;
    if (shouldIntercept) {
      pTx = playerPhys.x;
      pTz = playerPhys.z;
      pSpeed = 13.5;
    } else {
      p.angle += dt * 0.22;
      pTx = Math.sin(p.angle) * 55;
      pTz = -85 + Math.cos(p.angle * 0.7) * 45;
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
      p.x -= Math.sin(p.heading) * pSpeed * dt;
      p.z -= Math.cos(p.heading) * pSpeed * dt;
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
      onPatrolIntercept(nearClosedBank);
    }
  }
}