/**
 * Raycasting and pointer interaction for the Cartapesta 3D diorama.
 *
 * Resolves hovered and clicked 3D meshes carrying `userData.interactId` while
 * distinguishing genuine clicks (< 6px pointer travel) from camera orbit drags.
 */

import * as THREE from 'three'

const CLICK_DRAG_PX = 6

export type InteractHandler = (interactId: string) => void

export function resolveInteractId(obj: THREE.Object3D | null): string | null {
  let cur: THREE.Object3D | null = obj

  while (cur) {
    const id = cur.userData?.interactId
    if (typeof id === 'string' && id.length > 0) {
      return id
    }
    cur = cur.parent
  }

  return null
}

export function isClickTravel(dx: number, dy: number): boolean {
  return Math.hypot(dx, dy) < CLICK_DRAG_PX
}

export class DioramaRaycaster {
  private readonly raycaster = new THREE.Raycaster()
  private readonly ndc = new THREE.Vector2()
  private hoveredId: string | null = null

  pick(
    clientX: number,
    clientY: number,
    rect: DOMRect,
    camera: THREE.Camera,
    root: THREE.Object3D,
  ): string | null {
    if (rect.width <= 0 || rect.height <= 0) {
      return null
    }

    this.ndc.x = ((clientX - rect.left) / rect.width) * 2 - 1
    this.ndc.y = -((clientY - rect.top) / rect.height) * 2 + 1

    this.raycaster.setFromCamera(this.ndc, camera)
    const hits = this.raycaster.intersectObjects(root.children, true)

    for (const hit of hits) {
      const id = resolveInteractId(hit.object)
      if (id) {
        return id
      }
    }

    return null
  }

  setHovered(id: string | null): boolean {
    if (id === this.hoveredId) {
      return false
    }
    this.hoveredId = id
    return true
  }

  get currentHover(): string | null {
    return this.hoveredId
  }
}
