/**
 * Screen — base class for all isometric game screens. Generic over props
 * so getProps() returns the correct screen-specific type.
 */
import { UIComponent, type ComponentProps } from '../components/UIComponent';

export abstract class Screen<P extends ComponentProps = ComponentProps> extends UIComponent<P> {
  protected onEnter?: () => void;
  protected onExit?: () => void;

  enter(): void {
    this.onEnter?.();
  }

  exit(): void {
    this.onExit?.();
  }
}
