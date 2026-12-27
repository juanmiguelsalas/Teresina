import * as THREE from 'three';

const DEFAULT_MANIFEST_URL = '/models/manifest.json';
const DEFAULT_DRACO_PATH = 'https://www.gstatic.com/draco/versioned/decoders/1.5.7/';

export const MODEL_KEY = Object.freeze({
  TERESINA: 'teresina',
  PESCHERIA: 'pescheria',
  SQUERO: 'squero',
  VELERIA: 'veleria'
});

// Nodos opcionales dentro de teresina.glb para mantener control de timón, velas y eras.
export const BOAT_NODE = Object.freeze({
  RUDDER: 'rudder',
  PENELO: 'penelo',
  EXHAUST: 'exhaust',
  DREDGE: 'dredge_kit',
  SAIL_FORE: 'sail_fore',
  SAIL_MAIN: 'sail_main'
});

function applyTransform(obj, entry) {
  if (typeof entry.scale === 'number') {
    obj.scale.setScalar(entry.scale);
  }
  if (Array.isArray(entry.position) && entry.position.length === 3) {
    obj.position.set(entry.position[0], entry.position[1], entry.position[2]);
  }
  if (Array.isArray(entry.rotation) && entry.rotation.length === 3) {
    obj.rotation.set(entry.rotation[0], entry.rotation[1], entry.rotation[2]);
  }
}

function enableShadows(root) {
  root.traverse((node) => {
    if (!node.isMesh) {
      return;
    }
    node.castShadow = true;
    node.receiveShadow = true;
  });
}

const TEX_SLOTS = ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap', 'aoMap'];

function disposeObject3D(root) {
  if (!root) { return; }
  root.traverse((node) => {
    if (node.geometry) { node.geometry.dispose(); }
    if (!node.material) { return; }
    const mats = Array.isArray(node.material) ? node.material : [node.material];
    mats.forEach((m) => {
      TEX_SLOTS.forEach((slot) => { m[slot]?.dispose?.(); });
      m.dispose?.();
    });
  });
}

// Reemplaza la malla procedural del barco por el .glb y enlaza nodos nombrados si existen.
export function bindBoatGlb(rig, gltf, entry = {}, sailTex = null) {
  if (!rig || !gltf?.scene) {
    return null;
  }

  const root = gltf.scene;
  applyTransform(root, entry);
  enableShadows(root);

  if (sailTex) {
    root.traverse((node) => {
      if (!node.isMesh || !node.name) {
        return;
      }
      if (node.name.toLowerCase().includes('sail') && node.material && 'map' in node.material) {
        if (node.material.map && node.material.map !== sailTex) {
          node.material.map.dispose?.();
        }
        node.material.map = sailTex;
        node.material.needsUpdate = true;
      }
    });
  }

  const rudder = root.getObjectByName(BOAT_NODE.RUDDER);
  if (rudder) {
    rig.rudderGroup = rudder;
  }

  const penelo = root.getObjectByName(BOAT_NODE.PENELO);
  if (penelo) {
    rig.peneloPivot = penelo;
  }

  const exhaust = root.getObjectByName(BOAT_NODE.EXHAUST);
  if (exhaust) {
    rig.exhaustGroup = exhaust;
  }

  const dredge = root.getObjectByName(BOAT_NODE.DREDGE);
  if (dredge) {
    rig.dredgeGroup = dredge;
  }

  const sailFore = root.getObjectByName(BOAT_NODE.SAIL_FORE);
  const sailMain = root.getObjectByName(BOAT_NODE.SAIL_MAIN);
  rig.glbSails = [sailFore, sailMain].filter(Boolean);

  if (rig.proceduralRoot) {
    rig.proceduralRoot.visible = false;
  }

  rig.group.add(root);
  rig.glbRoot = root;
  return root;
}

// Sustituye un edificio portuario manteniendo su nodo raíz (y userData.pick para raycasting).
export function bindDockGlb(dockRoot, gltf, entry = {}) {
  if (!dockRoot || !gltf?.scene) {
    return null;
  }

  const root = gltf.scene;
  applyTransform(root, entry);
  enableShadows(root);

  dockRoot.children.forEach((child) => {
    child.visible = false;
  });
  dockRoot.add(root);
  return root;
}

/**
 * Cargador perezoso de activos .glb con Draco y fallback silencioso al 3D procedural.
 *
 *   manifest.json vacío ──► 0 imports de loaders, 0 peticiones .glb
 *   manifest.json activo ─► import() GLTFLoader + DRACOLoader ──► swap de nodos
 */
export class AssetLoader {
  constructor(manifestUrl = DEFAULT_MANIFEST_URL) {
    this.manifestUrl = manifestUrl;
    this.mixers = [];
    this.dracoLoader = null;
    this.gltfLoader = null;
    this.disposed = false;
  }

  async loadManifest(fetchImpl = globalThis.fetch) {
    if (typeof fetchImpl !== 'function') {
      return { dracoDecoderPath: DEFAULT_DRACO_PATH, models: {} };
    }

    try {
      const res = await fetchImpl(this.manifestUrl);
      if (!res || !res.ok) {
        return { dracoDecoderPath: DEFAULT_DRACO_PATH, models: {} };
      }
      const data = await res.json();
      const models = data && typeof data.models === 'object' && data.models ? data.models : {};
      return {
        dracoDecoderPath: data?.dracoDecoderPath || DEFAULT_DRACO_PATH,
        models
      };
    } catch {
      return { dracoDecoderPath: DEFAULT_DRACO_PATH, models: {} };
    }
  }

  async initLoaders(dracoDecoderPath) {
    if (this.gltfLoader) {
      return this.gltfLoader;
    }

    const [{ GLTFLoader }, { DRACOLoader }] = await Promise.all([
      import('three/examples/jsm/loaders/GLTFLoader.js'),
      import('three/examples/jsm/loaders/DRACOLoader.js')
    ]);

    if (this.disposed) {
      return null;
    }

    const draco = new DRACOLoader();
    draco.setDecoderPath(dracoDecoderPath || DEFAULT_DRACO_PATH);

    const gltf = new GLTFLoader();
    gltf.setDRACOLoader(draco);

    this.dracoLoader = draco;
    this.gltfLoader = gltf;
    return gltf;
  }

  async loadModel(url, dracoDecoderPath) {
    const loader = await this.initLoaders(dracoDecoderPath);
    if (!loader) {
      return null;
    }
    return new Promise((resolve, reject) => {
      loader.load(url, resolve, undefined, reject);
    });
  }

  // Carga los .glb declarados en manifest.json y los engancha sin bloquear el render inicial.
  async hydrateScene({ teresinaRig, sailTex, dockMap = {}, fetchImpl } = {}) {
    const manifest = await this.loadManifest(fetchImpl);
    const entries = Object.entries(manifest.models);
    if (entries.length === 0 || this.disposed) {
      return [];
    }

    const loaded = [];
    for (const [key, entry] of entries) {
      if (this.disposed || !entry?.url) {
        continue;
      }

      try {
        const gltf = await this.loadModel(entry.url, manifest.dracoDecoderPath);
        if (!gltf) {
          return loaded;
        }
        if (this.disposed) {
          disposeObject3D(gltf.scene);
          return loaded;
        }

        if (key === MODEL_KEY.TERESINA && teresinaRig) {
          bindBoatGlb(teresinaRig, gltf, entry, sailTex);
        } else if (dockMap[key]) {
          bindDockGlb(dockMap[key], gltf, entry);
        } else {
          disposeObject3D(gltf.scene);
          continue;
        }

        if (gltf.animations?.length) {
          const mixer = new THREE.AnimationMixer(gltf.scene);
          mixer.clipAction(gltf.animations[0]).play();
          this.mixers.push(mixer);
        }

        loaded.push(key);
      } catch {
        // Fallback silencioso: se mantiene la geometría procedural.
      }
    }

    return loaded;
  }

  update(dt) {
    for (const mixer of this.mixers) {
      mixer.update(dt);
    }
  }

  dispose() {
    this.disposed = true;
    this.mixers.forEach((m) => {
      m.stopAllAction();
      m.uncacheRoot(m.getRoot());
    });
    this.mixers = [];
    this.dracoLoader?.dispose?.();
    this.dracoLoader = null;
    this.gltfLoader = null;
  }
}
