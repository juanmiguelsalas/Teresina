/**
 * Layout engine for the isometric UI.
 *
 * AnchorLayout — positions HUD/UI elements in screen space using anchor points
 * (top-left, top-right, bottom-left, bottom-right, center). Used for KPI bars,
 * buttons, panels that stay fixed on screen.
 *
 * GridLayout — positions components on an isometric grid using grid coordinates.
 * Used for the harbor/world tiles and buildings.
 */

export type Anchor =
  | 'top-left'
  | 'top-right'
  | 'bottom-left'
  | 'bottom-right'
  | 'center'
  | 'top-center'
  | 'bottom-center';

export interface AnchorSpec {
  anchor: Anchor;
  offsetX: number;
  offsetY: number;
}

export interface GridSpec {
  gx: number;
  gy: number;
  z?: number;
}

/**
 * Computes screen position from an anchor spec and container size.
 */
export function anchorPosition(
  spec: AnchorSpec,
  containerW: number,
  containerH: number,
  elementW: number,
  elementH: number
): { x: number; y: number } {
  const { anchor, offsetX, offsetY } = spec;
  let x = 0;
  let y = 0;

  switch (anchor) {
    case 'top-left':
      x = offsetX;
      y = offsetY;
      break;
    case 'top-right':
      x = containerW - elementW - offsetX;
      y = offsetY;
      break;
    case 'bottom-left':
      x = offsetX;
      y = containerH - elementH - offsetY;
      break;
    case 'bottom-right':
      x = containerW - elementW - offsetX;
      y = containerH - elementH - offsetY;
      break;
    case 'center':
      x = (containerW - elementW) / 2 + offsetX;
      y = (containerH - elementH) / 2 + offsetY;
      break;
    case 'top-center':
      x = (containerW - elementW) / 2 + offsetX;
      y = offsetY;
      break;
    case 'bottom-center':
      x = (containerW - elementW) / 2 + offsetX;
      y = containerH - elementH - offsetY;
      break;
  }

  return { x, y };
}

/**
 * LayoutContext — applies anchor layouts to a set of components each frame.
 */
export class AnchorLayout {
  private specs: Map<string, AnchorSpec> = new Map();
  private elements: Map<string, { w: number; h: number }> = new Map();

  register(id: string, spec: AnchorSpec, w: number, h: number): void {
    this.specs.set(id, spec);
    this.elements.set(id, { w, h });
  }

  unregister(id: string): void {
    this.specs.delete(id);
    this.elements.delete(id);
  }

  apply(id: string, containerW: number, containerH: number): { x: number; y: number } | null {
    const spec = this.specs.get(id);
    const el = this.elements.get(id);
    if (!spec || !el) return null;
    return anchorPosition(spec, containerW, containerH, el.w, el.h);
  }

  applyAll(containerW: number, containerH: number): Map<string, { x: number; y: number }> {
    const result = new Map<string, { x: number; y: number }>();
    this.specs.forEach((spec, id) => {
      const el = this.elements.get(id);
      if (el) {
        result.set(id, anchorPosition(spec, containerW, containerH, el.w, el.h));
      }
    });
    return result;
  }
}

/**
 * GridSnap — snaps a screen position to the nearest isometric grid cell.
 */
export function gridSnap(
  sx: number,
  sy: number,
  tileW = 64,
  tileH = 32
): { gx: number; gy: number } {
  const gx = Math.round(sx / (tileW / 2) + sy / (tileH / 2)) / 2;
  const gy = Math.round(sy / (tileH / 2) - sx / (tileW / 2)) / 2;
  return { gx: Math.round(gx), gy: Math.round(gy) };
}
