import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { PostProcess } from '../src/scene3d/PostProcess.js';

function makeMockRenderer() {
  return {
    capabilities: { isWebGL2: true },
    getPixelRatio: () => 1,
    getSize: (target) => target.set(800, 600),
    getDrawingBufferSize: (target) => target.set(800, 600)
  };
}

test('GTAOPass oculta sprites de halo y mallas transparentes sin depthWrite durante el pase G-buffer', () => {
  const prevWindow = globalThis.window;
  globalThis.window = { innerWidth: 800, innerHeight: 600 };

  try {
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(48, 800 / 600, 0.5, 2600);

    const opaqueMesh = new THREE.Mesh(
      new THREE.BoxGeometry(1, 1, 1),
      new THREE.MeshStandardMaterial({ color: 0xffffff })
    );
    const glowSprite = new THREE.Sprite(
      new THREE.SpriteMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })
    );
    const hiddenSprite = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthWrite: false }));
    hiddenSprite.visible = false;

    const wakeMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(2, 2),
      new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false })
    );
    const line = new THREE.Line(new THREE.BufferGeometry(), new THREE.LineBasicMaterial());

    scene.add(opaqueMesh, glowSprite, hiddenSprite, wakeMesh, line);

    const post = new PostProcess(makeMockRenderer(), scene, camera);
    assert.equal(post.enabled, true, 'PostProcess debe inicializar composer');

    post.gtaoPass.overrideVisibility();

    assert.equal(opaqueMesh.visible, true, 'malla opaca debe contribuir a AO');
    assert.equal(glowSprite.visible, false, 'sprite de halo no debe escribir en G-buffer de GTAO');
    assert.equal(wakeMesh.visible, false, 'malla transparente sin depthWrite no debe escribir en G-buffer de GTAO');
    assert.equal(line.visible, false, 'líneas no deben contribuir a AO');

    post.gtaoPass.restoreVisibility();

    assert.equal(opaqueMesh.visible, true);
    assert.equal(glowSprite.visible, true);
    assert.equal(hiddenSprite.visible, false);
    assert.equal(wakeMesh.visible, true);
    assert.equal(line.visible, true);

    post.dispose();
  } finally {
    if (prevWindow === undefined) {
      delete globalThis.window;
    } else {
      globalThis.window = prevWindow;
    }
  }
});
