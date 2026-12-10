import { loadSculta, exportMesh, evalPipe } from 'sculta-3d/edge';

let engine = null;
let enginePromise = null;

export async function getEngine() {
  if (!enginePromise) {
    enginePromise = loadSculta('/wasm/sculta.wasm').then((eng) => {
      engine = eng;
      return eng;
    });
  }
  return enginePromise;
}

export async function modelToGlbUrl(code, opts = {}) {
  const eng = await getEngine();
  const bytes = await exportMesh(code, 'glb', { wasm: eng, ...opts });
  const blob = new Blob([bytes], { type: 'model/gltf-binary' });
  return URL.createObjectURL(blob);
}

export async function evalSculta(code, opts = {}) {
  const eng = await getEngine();
  return evalPipe(code, { wasm: eng, ...opts });
}

export async function revokeGlbUrl(url) {
  URL.revokeObjectURL(url);
}
