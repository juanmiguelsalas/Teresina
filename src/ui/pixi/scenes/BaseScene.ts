import { Container } from 'pixi.js'
import type { Application } from 'pixi.js'
import type { SceneContext } from '../sync/GameStateSync'

export abstract class BaseScene {
  protected app: Application
  protected container: Container
  protected mounted = false

  constructor(app: Application) {
    this.app = app
    this.container = new Container()
    this.container.sortableChildren = true
  }

  mount(): void {
    if (!this.mounted) {
      this.app.stage.addChild(this.container)
      this.onMount()
      this.mounted = true
    }
  }

  unmount(): void {
    if (this.mounted) {
      this.onUnmount()
      this.container.destroy({ children: true })
      this.mounted = false
    }
  }

  update(context: SceneContext): void {
    if (this.mounted) {
      this.onUpdate(context)
    }
  }

  protected abstract onMount(): void
  protected abstract onUnmount(): void
  protected abstract onUpdate(context: SceneContext): void

  protected destroy(): void {
    this.unmount()
  }
}
