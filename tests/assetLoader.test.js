import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { AssetLoader, bindBoatGlb, bindDockGlb, BOAT_NODE } from '../src/scene3d/AssetLoader.js';

test('AssetLoader con manifest vacío no inicializa loaders ni falla', async () => {
  const loader = new AssetLoader('/models/manifest.json');
  const loaded = await loader.hydrateScene({
    fetchImpl: async () => ({
      ok: true,
      json: async () => ({ dracoDecoderPath: '/draco/', models: {} })
    })
  });

  assert.deepEqual(loaded, []);
  assert.equal(loader.gltfLoader, null);
  assert.equal(loader.dracoLoader, null);
  loader.dispose();
});

test('AssetLoader hace fallback silencioso cuando manifest falla', async () => {
  const loader = new AssetLoader('/models/manifest.json');
  const loaded = await loader.hydrateScene({
    fetchImpl: async () => {
      throw new Error('offline');
    }
  });

  assert.deepEqual(loaded, []);
  loader.dispose();
});

test('bindBoatGlb oculta proceduralRoot y enlaza nodos nombrados', () => {
  const rig = {
    group: new THREE.Group(),
    proceduralRoot: new THREE.Group(),
    rudderGroup: new THREE.Group(),
    peneloPivot: new THREE.Group()
  };
  rig.group.add(rig.proceduralRoot);

  const glbScene = new THREE.Group();
  const rudder = new THREE.Group();
  rudder.name = BOAT_NODE.RUDDER;
  const sailMesh = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial());
  sailMesh.name = 'sail_main';
  glbScene.add(rudder, sailMesh);

  const fakeTex = new THREE.Texture();
  bindBoatGlb(rig, { scene: glbScene }, { scale: 1.2 }, fakeTex);

  assert.equal(rig.proceduralRoot.visible, false);
  assert.equal(rig.rudderGroup, rudder);
  assert.equal(rig.glbRoot, glbScene);
  assert.equal(glbScene.scale.x, 1.2);
  assert.equal(sailMesh.material.map, fakeTex);
});

test('bindDockGlb oculta mallas procedurales y conserva userData.pick', () => {
  const dockRoot = new THREE.Group();
  dockRoot.userData.pick = { kind: 'dock', id: 'squero' };
  const procChild = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial());
  dockRoot.add(procChild);

  const glbScene = new THREE.Group();
  bindDockGlb(dockRoot, { scene: glbScene }, { position: [1, 2, 3] });

  assert.equal(procChild.visible, false);
  assert.equal(dockRoot.userData.pick.id, 'squero');
  assert.equal(glbScene.position.y, 2);
});

test('bindBoatGlb enlaza velas GLB y libera textura previa del material', () => {
  const rig = {
    group: new THREE.Group(),
    proceduralRoot: new THREE.Group(),
    sails: [{ pivot: new THREE.Group(), mesh: new THREE.Mesh() }, { pivot: new THREE.Group(), mesh: new THREE.Mesh() }]
  };
  const glbScene = new THREE.Group();
  const prevTex = new THREE.Texture();
  let disposedPrev = false;
  prevTex.dispose = () => { disposedPrev = true; };

  const fore = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial({ map: prevTex }));
  fore.name = BOAT_NODE.SAIL_FORE;
  const main = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial());
  main.name = BOAT_NODE.SAIL_MAIN;
  glbScene.add(fore, main);

  const sailTex = new THREE.Texture();
  bindBoatGlb(rig, { scene: glbScene }, {}, sailTex);

  assert.equal(disposedPrev, true, 'debe liberar la textura previa del GLB');
  assert.equal(rig.glbSails.length, 2);
});
