import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

function createLoftedHullGeometry() {
  const stations = 22;
  const profilePts = 11;
  const positions = [], uvs = [], indices = [];

  for (let i = 0; i <= stations; i++) {
    const t = i / stations;
    const z = -4.9 + t * 9.8;
    const beam = t < 0.45
      ? Math.sin((t / 0.45) * (Math.PI / 2)) * 1.62
      : 1.62 - Math.pow((t - 0.45) / 0.55, 1.5) * 0.92;

    const sheerY = 1.16 + Math.pow(1 - t, 2.2) * 0.45 + Math.pow(t, 2.5) * 0.18;
    const chineY = t < 0.12 ? 0.38 - (t / 0.12) * 0.55 : (t > 0.88 ? -0.17 + ((t - 0.88) / 0.12) * 0.42 : -0.17);
    const keelY = chineY - 0.14;

    const rowPts = [
      [-beam, sheerY], [-beam * 0.98, (sheerY + chineY) * 0.52], [-beam * 0.86, chineY + 0.18],
      [-beam * 0.65, chineY], [-beam * 0.30, keelY], [0, keelY - 0.05],
      [beam * 0.30, keelY], [beam * 0.65, chineY], [beam * 0.86, chineY + 0.18],
      [beam * 0.98, (sheerY + chineY) * 0.52], [beam, sheerY]
    ];

    for (let j = 0; j < profilePts; j++) {
      positions.push(rowPts[j][0], rowPts[j][1], z);
      uvs.push(t * 2.2, j / (profilePts - 1));
    }
  }

  for (let i = 0; i < stations; i++) {
    for (let j = 0; j < profilePts - 1; j++) {
      const a = i * profilePts + j, b = (i + 1) * profilePts + j;
      const c = i * profilePts + (j + 1), d = (i + 1) * profilePts + (j + 1);
      indices.push(a, c, b, c, d, b);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function createLugSailGeometry(topFore, topAft, botFore, botAft) {
  const segU = 12, segV = 10;
  const pos = [], uvs = [], idx = [], base = [];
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
      const a = v * cols + u, b = v * cols + (u + 1);
      const c = (v + 1) * cols + u, d = (v + 1) * cols + (u + 1);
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
    map: textures.oakTex.map, bumpMap: textures.oakTex.bumpMap, bumpScale: 0.04,
    color: isCompanion ? 0xa9856a : 0xffffff, roughness: 0.72, metalness: 0.05,
    side: THREE.DoubleSide
  });
  const hullMesh = new THREE.Mesh(createLoftedHullGeometry(), hullMat);
  hullMesh.castShadow = true; hullMesh.receiveShadow = true;
  proceduralRoot.add(hullMesh);

  const trimMat = new THREE.MeshStandardMaterial({ color: isCompanion ? 0x265947 : 0x1d4b63, roughness: 0.65 });
  const trimLeft = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.18, 8.9), trimMat);
  trimLeft.position.set(-1.38, 1.15, 0.2);
  const trimRight = trimLeft.clone(); trimRight.position.x = 1.38;
  proceduralRoot.add(trimLeft, trimRight);

  const deckShape = new THREE.Shape();
  deckShape.moveTo(0, -4.5);
  deckShape.quadraticCurveTo(1.52, -2.0, 1.44, 0.8);
  deckShape.quadraticCurveTo(1.22, 3.8, 0.64, 4.55);
  deckShape.lineTo(-0.64, 4.55);
  deckShape.quadraticCurveTo(-1.22, 3.8, -1.44, 0.8);
  deckShape.quadraticCurveTo(-1.52, -2.0, 0, -4.5);
  const deckGeo = new THREE.ExtrudeGeometry(deckShape, { depth: 0.08, bevelEnabled: false });
  deckGeo.rotateX(Math.PI / 2);
  const deck = new THREE.Mesh(deckGeo, new THREE.MeshStandardMaterial({
    map: textures.larchTex.map, bumpMap: textures.larchTex.bumpMap, bumpScale: 0.03, roughness: 0.82
  }));
  deck.position.y = 0.86; deck.receiveShadow = true;
  proceduralRoot.add(deck);

  const stemCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.1, -4.75),
    new THREE.Vector3(0, 0.9, -4.95),
    new THREE.Vector3(0, 2.05, -4.78)
  ]);
  const stemMat = new THREE.MeshStandardMaterial({ color: 0x2d1b0e, roughness: 0.7 });
  const stem = new THREE.Mesh(new THREE.TubeGeometry(stemCurve, 10, 0.11, 8, false), stemMat);
  stem.castShadow = true;
  proceduralRoot.add(stem);

  const eyeMat = new THREE.MeshStandardMaterial({ color: 0xf0e4c8, roughness: 0.5 });
  const pupilMat = new THREE.MeshStandardMaterial({ color: 0x132b3c, roughness: 0.4 });
  [-1, 1].forEach(side => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), eyeMat);
    eye.scale.set(0.3, 0.7, 1.3);
    eye.position.set(side * 0.62, 1.12, -3.95);
    eye.rotation.y = side * 0.42;
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 8), pupilMat);
    pupil.position.set(side * 0.65, 1.12, -3.95);
    proceduralRoot.add(eye, pupil);
  });

  const rudderGroup = new THREE.Group();
  rudderGroup.position.set(0, 0.55, 4.92);
  const rudderBlade = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.55, 0.95), stemMat);
  rudderBlade.position.set(0, -0.15, 0.45);
  const tiller = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 1.35, 6), stemMat);
  tiller.rotation.x = Math.PI / 2; tiller.position.set(0, 0.72, -0.45);
  rudderGroup.add(rudderBlade, tiller);
  proceduralRoot.add(rudderGroup);

  const hatch = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.36, 1.85), new THREE.MeshStandardMaterial({
    map: textures.oakTex.map, roughness: 0.8
  }));
  hatch.position.set(0, 1.0, 0.1); hatch.castShadow = true;
  proceduralRoot.add(hatch);

  const ironMat = new THREE.MeshStandardMaterial({ color: 0x2a2d30, metalness: 0.75, roughness: 0.45 });
  const sparMat = new THREE.MeshStandardMaterial({ color: 0x86592d, roughness: 0.78 });
  const ropeMat = new THREE.MeshStandardMaterial({ color: 0x5c4a32, roughness: 0.95 });
  const sailMat = sailTex
    ? new THREE.MeshStandardMaterial({ map: sailTex, bumpMap: textures.canvasBump, bumpScale: 0.015, side: THREE.DoubleSide, roughness: 0.85 })
    : new THREE.MeshStandardMaterial({ color: 0xb86b35, bumpMap: textures.canvasBump, bumpScale: 0.015, side: THREE.DoubleSide, roughness: 0.85 });

  const sails = [];
  function addLugRig(zMast, mastH, foreLen, aftLen, footY, tiltX) {
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.115, mastH, 10), sparMat);
    mast.position.set(0, 0.8 + mastH / 2, zMast);
    mast.rotation.x = tiltX; mast.castShadow = true;
    proceduralRoot.add(mast);

    [-1.32, 1.32].forEach(sideX => {
      const curve = new THREE.LineCurve3(new THREE.Vector3(0, 0.8 + mastH * 0.82, zMast), new THREE.Vector3(sideX, 1.15, zMast + 0.55));
      proceduralRoot.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 1, 0.018, 4, false), ropeMat));
    });

    const topFore = new THREE.Vector3(0.08, footY + mastH * 0.52, zMast - foreLen);
    const topAft = new THREE.Vector3(0.10, footY + mastH * 0.78, zMast + aftLen * 0.85);
    const botFore = new THREE.Vector3(0.08, footY, zMast - foreLen * 0.85);
    const botAft = new THREE.Vector3(0.12, footY + 0.25, zMast + aftLen);

    proceduralRoot.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.LineCurve3(topFore, topAft), 4, 0.045, 6, false), sparMat));
    proceduralRoot.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.LineCurve3(botFore, botAft), 4, 0.04, 6, false), sparMat));

    const { geo, base } = createLugSailGeometry(topFore, topAft, botFore, botAft);
    const sail = new THREE.Mesh(geo, sailMat);
    sail.castShadow = true; sail.receiveShadow = true;
    proceduralRoot.add(sail);
    sails.push({ mesh: sail, basePos: base });
  }

  addLugRig(-2.15, 5.8, 1.25, 1.95, 1.75, 0.06);
  addLugRig(1.25, 7.1, 1.15, 2.55, 1.85, -0.04);

  const lanternLight = new THREE.PointLight(0xffb44c, 0, 22);
  lanternLight.position.set(0, 4.9, -2.3);
  boat.add(lanternLight);

  const exhaustGroup = new THREE.Group();
  const engineBox = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.55, 1.1), ironMat);
  engineBox.position.set(0, 1.12, 2.1);
  const exhaustPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 1.85, 8), ironMat);
  exhaustPipe.position.set(-0.55, 1.85, 2.3);
  exhaustGroup.add(engineBox, exhaustPipe);
  exhaustGroup.visible = false;
  boat.add(exhaustGroup);

  const dredgeGroup = new THREE.Group();
  const gantry = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.16, 1.3), new THREE.MeshStandardMaterial({ color: 0x3b5360, metalness: 0.7 }));
  gantry.position.set(0, 1.3, -3.2);
  dredgeGroup.add(gantry);
  dredgeGroup.visible = false;
  boat.add(dredgeGroup);

  const hullScarsGroup = new THREE.Group();
  boat.add(hullScarsGroup);

  return { group: boat, proceduralRoot, rudderGroup, sails, lanternLight, exhaustGroup, dredgeGroup, hullScarsGroup, trimMat };
}

// Hincha las velas con el viento: puff ~ 0.3 (brisa) a 1.0 (temporal).
const PUFF_EPS = 0.005;

export function flutterSails(rig, puff) {
  if (rig._lastPuff !== undefined && Math.abs(puff - rig._lastPuff) < PUFF_EPS) { return; }
  rig._lastPuff = puff;
  rig.sails.forEach((s) => {
    const attr = s.mesh.geometry.attributes.position;
    const uvs = s.mesh.geometry.attributes.uv;
    for (let i = 0; i < attr.count; i++) {
      const u = uvs.getX(i);
      const v = uvs.getY(i);
      attr.setX(i, s.basePos[i * 3] + Math.sin(u * Math.PI) * Math.sin(v * Math.PI) * puff);
    }
    attr.needsUpdate = true;
    s.mesh.geometry.computeVertexNormals();
  });
}

/**
 * Carga opcional de modelo .glb exportado desde Blender en public/models/teresina.glb.
 * Si no existe el archivo, conserva automáticamente el Bragozzo procedural.
 */
export function tryLoadBlenderModel(boatRig, url = '/models/teresina.glb') {
  const loader = new GLTFLoader();
  loader.load(
    url,
    (gltf) => {
      const model = gltf.scene;
      model.traverse(node => {
        if (node.isMesh) { node.castShadow = true; node.receiveShadow = true; }
      });
      boatRig.proceduralRoot.visible = false;
      boatRig.group.add(model);
      console.info('Modelo Blender .glb cargado para Teresina:', url);
    },
    undefined,
    () => {
      // Silencioso: si aún no has exportado el .glb desde Blender, usa el Bragozzo procedural
    }
  );
}