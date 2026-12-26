import * as THREE from 'three';
import { HERALDRY_COLORS } from '../data/gameData.js';

function makeWoodTextures(baseHex, darkHex, plankCount = 8) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 512;
  const ctx = c.getContext('2d');
  const b = document.createElement('canvas'); b.width = 512; b.height = 512;
  const bctx = b.getContext('2d');

  ctx.fillStyle = baseHex; ctx.fillRect(0, 0, 512, 512);
  bctx.fillStyle = '#808080'; bctx.fillRect(0, 0, 512, 512);

  const ph = 512 / plankCount;
  for (let p = 0; p < plankCount; p++) {
    const y0 = p * ph;
    ctx.fillStyle = p % 2 === 0 ? 'rgba(0,0,0,0.04)' : 'rgba(255,255,255,0.03)';
    ctx.fillRect(0, y0, 512, ph);

    for (let i = 0; i < 45; i++) {
      const gy = y0 + Math.random() * ph;
      ctx.strokeStyle = darkHex;
      ctx.globalAlpha = 0.12 + Math.random() * 0.16;
      ctx.lineWidth = 1 + Math.random() * 2;
      ctx.beginPath(); ctx.moveTo(0, gy);
      ctx.bezierCurveTo(170, gy + (Math.random()-0.5)*7, 340, gy + (Math.random()-0.5)*7, 512, gy);
      ctx.stroke();

      bctx.strokeStyle = '#606060'; bctx.globalAlpha = 0.25;
      bctx.beginPath(); bctx.moveTo(0, gy); bctx.lineTo(512, gy); bctx.stroke();
    }
    ctx.globalAlpha = 1; bctx.globalAlpha = 1;

    ctx.fillStyle = '#18110b'; ctx.fillRect(0, y0, 512, 3);
    bctx.fillStyle = '#202020'; bctx.fillRect(0, y0, 512, 3);

    ctx.fillStyle = '#8c5a32';
    for (let nx = 28; nx < 512; nx += 128) {
      ctx.beginPath(); ctx.arc(nx, y0 + 8, 2.2, 0, Math.PI*2); ctx.fill();
      ctx.beginPath(); ctx.arc(nx, y0 + ph - 8, 2.2, 0, Math.PI*2); ctx.fill();
    }
  }
  const map = new THREE.CanvasTexture(c); map.wrapS = map.wrapT = THREE.RepeatWrapping;
  const bumpMap = new THREE.CanvasTexture(b); bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  return { map, bumpMap };
}

function makeStoneTexture(c1, c2, cols = 8, rows = 6) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = c2; ctx.fillRect(0, 0, 512, 512);
  const w = 512 / cols, h = 512 / rows;
  for (let r = 0; r < rows; r++) {
    const off = (r % 2) * (w * 0.5);
    for (let col = -1; col <= cols; col++) {
      ctx.fillStyle = c1;
      ctx.globalAlpha = 0.85 + Math.random() * 0.25;
      ctx.fillRect(col * w + off + 2, r * h + 2, w - 4, h - 4);
    }
  }
  ctx.globalAlpha = 1;
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

function makeCanvasBump() {
  const b = document.createElement('canvas'); b.width = 256; b.height = 256;
  const ctx = b.getContext('2d');
  ctx.fillStyle = '#808080'; ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = '#9a9a9a'; ctx.lineWidth = 1;
  for (let i = 0; i < 256; i += 4) {
    ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 256); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(256, i); ctx.stroke();
  }
  const t = new THREE.CanvasTexture(b); t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

export function createPBRTextures() {
  const stoneTex = makeStoneTexture('#968b77', '#696050', 8, 8);
  stoneTex.repeat.set(4, 1.5);
  const brickTex = makeStoneTexture('#9d4e34', '#723a28', 10, 14);
  brickTex.repeat.set(2, 2);
  const roofTex = makeStoneTexture('#8d3f28', '#542316', 12, 10);
  roofTex.repeat.set(3, 2);

  return {
    oakTex: makeWoodTextures('#5e371c', '#2c1709', 10),
    larchTex: makeWoodTextures('#b68b57', '#6c4923', 12),
    stoneTex,
    brickTex,
    roofTex,
    canvasBump: makeCanvasBump()
  };
}

export function createSailTextureController() {
  const canvas = document.createElement('canvas');
  canvas.width = 512; canvas.height = 512;
  const texture = new THREE.CanvasTexture(canvas);

  function redraw(ship) {
    const ctx = canvas.getContext('2d');
    const h = ship.heraldry;
    const baseHex = (HERALDRY_COLORS.find(c => c.id === h.base) || HERALDRY_COLORS[0]).hex;
    const accHex = (HERALDRY_COLORS.find(c => c.id === h.accent) || HERALDRY_COLORS[1]).hex;

    ctx.fillStyle = baseHex; ctx.fillRect(0, 0, 512, 512);
    ctx.fillStyle = accHex;
    if (h.geom === 'Franja doble') {
      ctx.fillRect(0, 75, 512, 62); ctx.fillRect(0, 355, 512, 62);
    } else if (h.geom === 'Diagonal') {
      ctx.beginPath(); ctx.moveTo(0,0); ctx.lineTo(512,380); ctx.lineTo(512,512); ctx.lineTo(0,130); ctx.closePath(); ctx.fill();
    } else if (h.geom === 'Cuartelado') {
      ctx.fillRect(0,0,256,256); ctx.fillRect(256,256,256,256);
    } else if (h.geom === 'Partido vertical') {
      ctx.fillRect(256,0,256,512);
    } else {
      ctx.lineWidth = 42; ctx.strokeStyle = accHex; ctx.strokeRect(21,21,470,470);
    }

    ctx.save(); ctx.translate(256, 256);
    ctx.strokeStyle = '#18120c'; ctx.fillStyle = '#f6eedc'; ctx.lineWidth = 7;
    if (h.emblem === 'Rueda solar Scarpa') {
      ctx.beginPath(); ctx.arc(0,0,76,0,Math.PI*2); ctx.fill(); ctx.stroke();
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        ctx.beginPath(); ctx.moveTo(0,0); ctx.lineTo(Math.cos(a)*76, Math.sin(a)*76); ctx.stroke();
      }
    } else if (h.emblem === 'Estrella 7 mares') {
      ctx.beginPath();
      for (let i = 0; i < 14; i++) {
        const r = i % 2 === 0 ? 82 : 34; const a = (i * Math.PI) / 7;
        ctx.lineTo(Math.cos(a)*r, Math.sin(a)*r);
      }
      ctx.closePath(); ctx.fill(); ctx.stroke();
    } else if (h.emblem === 'Ojo apotropaico') {
      ctx.beginPath(); ctx.ellipse(0,0,84,44,0,0,Math.PI*2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#17384f'; ctx.beginPath(); ctx.arc(0,0,24,0,Math.PI*2); ctx.fill();
    } else if (h.emblem === 'Cruz / Ancla') {
      ctx.beginPath(); ctx.moveTo(0,-72); ctx.lineTo(0,68); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-44,-32); ctx.lineTo(44,-32); ctx.stroke();
      ctx.beginPath(); ctx.arc(0,30,42,0.15*Math.PI,0.85*Math.PI); ctx.stroke();
      ctx.beginPath(); ctx.arc(0,-72,14,0,Math.PI*2); ctx.fill(); ctx.stroke();
    } else if (h.emblem === 'Caballa') {
      ctx.beginPath(); ctx.ellipse(-10,0,72,26,0,0,Math.PI*2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(56,0); ctx.lineTo(90,-28); ctx.lineTo(90,28); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#18120c'; ctx.beginPath(); ctx.arc(-48,-5,6,0,Math.PI*2); ctx.fill();
    } else if (h.emblem === 'Media luna') {
      ctx.beginPath(); ctx.arc(0,0,66,0.25*Math.PI,1.75*Math.PI); ctx.arc(24,0,52,1.65*Math.PI,0.35*Math.PI,true); ctx.closePath(); ctx.fill(); ctx.stroke();
    } else {
      ctx.beginPath(); ctx.arc(0,0,58,0,Math.PI*2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#18120c'; ctx.font = 'bold 52px Georgia'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(h.emblem[0], 0, 4);
    }
    ctx.restore();

    ctx.strokeStyle = 'rgba(35,24,14,0.22)'; ctx.lineWidth = 2;
    for (let x = 64; x < 512; x += 64) {
      ctx.beginPath(); ctx.moveTo(x,0); ctx.lineTo(x,512); ctx.stroke();
    }
    const grad = ctx.createLinearGradient(0, 380, 0, 512);
    grad.addColorStop(0, 'rgba(30,20,10,0)'); grad.addColorStop(1, 'rgba(30,20,10,0.28)');
    ctx.fillStyle = grad; ctx.fillRect(0, 380, 512, 132);

    ship.scars.filter(s => s.part === 'velas' || s.part === 'jarcia').forEach((_, idx) => {
      const px = 70 + ((idx * 133) % 340);
      const py = 90 + ((idx * 107) % 300);
      ctx.fillStyle = '#dfd3bc'; ctx.fillRect(px, py, 52, 42);
      ctx.strokeStyle = '#3b2c1a'; ctx.lineWidth = 3; ctx.strokeRect(px, py, 52, 42);
    });

    texture.needsUpdate = true;
  }

  return { texture, redraw };
}