/**
 * GameUI — connects the isometric UI system to the existing Zustand game
 * store. Subscribes to game state, maps phases/eras to screens, and routes
 * UI actions back to store actions.
 */
import { useGameStore, AppTab, DayChoice, SqueroWorkMode, SqueroPaymentMethod } from '../../app/store';
import { UIRoot } from '../layout/UIRoot';
import { TitleScreen } from '../screens/TitleScreen';
import { HarborScreen } from '../screens/HarborScreen';
import { SeaScreen } from '../screens/SeaScreen';
import { MarketScreen } from '../screens/MarketScreen';
import { SqueroScreen } from '../screens/SqueroScreen';
import { LogbookScreen } from '../screens/LogbookScreen';
import { HandoverScreen } from '../screens/HandoverScreen';
import { EpilogueScreen } from '../screens/EpilogueScreen';
import type { EraId, ComponentId } from '../../core/types';
import type { UIComponent } from '../components/UIComponent';
import type { Screen } from '../screens/Screen';

export interface GameUIOptions {
  canvas: HTMLCanvasElement;
}

type StoreState = ReturnType<typeof useGameStore.getState>;

export class GameUI {
  private root: UIRoot;
  private canvas: HTMLCanvasElement;
  private unsubStore: (() => void) | null = null;
  private currentScreen: string = '';

  constructor(options: GameUIOptions) {
    this.canvas = options.canvas;
    this.root = new UIRoot({ canvas: options.canvas });

    this.root.setOnClick((sx, sy, component) => {
      this.handleClick(sx, sy, component);
    });

    this.root.start();
  }

  private handleClick(sx: number, sy: number, component: UIComponent | null): void {
    if (!component) return;
    if (component.getId() === 'title-start') {
      const screen = this.root.getScreen() as TitleScreen | null;
      screen?.onStart?.();
    }
  }

  mount(): void {
    this.unsubStore = useGameStore.subscribe((state, prevState) => {
      if (
        !prevState ||
        prevState.activeTab !== state.activeTab ||
        prevState.game.era !== state.game.era ||
        prevState.game.phase !== state.game.phase ||
        prevState.game.cash !== state.game.cash
      ) {
        this.syncToUI(state);
      }
    });
    this.syncToUI(useGameStore.getState());
  }

  private syncToUI(state: StoreState): void {
    const { game: _game, activeTab } = state;

    let screenId: string;
    if (activeTab === AppTab.Title) screenId = 'title';
    else if (activeTab === AppTab.Handover) screenId = 'handover';
    else if (activeTab === AppTab.Epilogue) screenId = 'epilogue';
    else if (activeTab === AppTab.Logbook) screenId = 'logbook';
    else if (activeTab === AppTab.Squero || activeTab === AppTab.SailEditor || activeTab === AppTab.Lab) screenId = 'squero';
    else if (activeTab === AppTab.Settlement) screenId = 'market';
    else if (activeTab === AppTab.SeaTable || activeTab === AppTab.Game) screenId = 'sea';
    else screenId = 'harbor';

    if (screenId === this.currentScreen) {
      this.updateScreenProps(state);
      return;
    }

    this.currentScreen = screenId;
    const screen = this.createScreen(screenId, state);
    this.root.setScreen(screen as unknown as UIComponent);
  }

  private createScreen(screenId: string, state: StoreState): Screen {
    const { game } = state;
    const era = game.era as EraId;

    switch (screenId) {
      case 'title': {
        const screen = new TitleScreen();
        screen.onStart = () => {
          useGameStore.getState().initGame();
        };
        return screen;
      }

      case 'harbor': {
        const screen = new HarborScreen({
          era,
          cash: game.cash,
          boatCondition: game.boat.condition,
          onGoToSea: () => {
            useGameStore.getState().decideDay(DayChoice.Sea);
            this.root.setScreen(new SeaScreen({
              era,
              zone: 'sotto_costa',
              tension: 0,
              stamina: 8,
              fuel: 0,
              boatCondition: game.boat.condition,
              weather: 'Calm',
              onReturn: () => {
                useGameStore.getState().concludeSortie();
                useGameStore.getState().setActiveTab(AppTab.Harbor);
              },
              onHaul: () => {
                useGameStore.getState().stepSea({ type: 'HAUL' });
              },
              onMoveZone: (_zone) => console.log('Move to', _zone),
              onSailTrim: (_trim) => console.log('Trim', _trim),
            }) as unknown as UIComponent);
          },
          onVisitSquero: () => {
            useGameStore.getState().setActiveTab(AppTab.Squero);
          },
          onVisitPescheria: () => {
            useGameStore.getState().setActiveTab(AppTab.Harbor);
          },
          onVisitOsteria: () => {
            useGameStore.getState().setActiveTab(AppTab.Harbor);
          },
          onVisitChurch: () => {
            useGameStore.getState().setActiveTab(AppTab.Harbor);
          },
          onVisitHome: () => {
            useGameStore.getState().setActiveTab(AppTab.Harbor);
          },
        });
        return screen;
      }

      case 'sea': {
        const screen = new SeaScreen({
          era,
          zone: 'sotto_costa',
          tension: 0,
          stamina: 8,
          fuel: 0,
          boatCondition: game.boat.condition,
          weather: 'Calm',
          onReturn: () => {
            useGameStore.getState().concludeSortie();
            useGameStore.getState().setActiveTab(AppTab.Harbor);
          },
          onHaul: () => {
            useGameStore.getState().stepSea({ type: 'HAUL' });
          },
          onMoveZone: (_zone) => console.log('Move to', _zone),
          onSailTrim: (_trim) => console.log('Trim', _trim),
        });
        return screen;
      }

      case 'market': {
        const screen = new MarketScreen({
          era,
          cash: game.cash,
          catchValue: 0,
          buyers: [
            { id: 'pescheria', name: 'Pescheria', modifier: 1, repRequired: 0 },
            { id: 'quay', name: 'Quay', modifier: 1.25, repRequired: 0 },
            { id: 'trattoria', name: 'Trattoria', modifier: 1.15, repRequired: 40 },
            { id: 'hotel', name: 'Hotel', modifier: 1.15, repRequired: 0 },
            { id: 'wholesaler', name: 'Wholesaler', modifier: 1, repRequired: 0 },
          ],
          onSell: (_buyerId) => {
            useGameStore.getState().setActiveTab(AppTab.Harbor);
          },
          onDone: () => useGameStore.getState().setActiveTab(AppTab.Harbor),
        });
        return screen;
      }

      case 'squero': {
        const screen = new SqueroScreen({
          era,
          cash: game.cash,
          boatCondition: game.boat.condition,
          hasEngine: game.boat.hasEngine,
          onRepair: (component, mode) => {
            useGameStore.getState().applySqueroWork({
              component: component as ComponentId,
              mode: mode === 'traditional' ? SqueroWorkMode.Traditional : SqueroWorkMode.Quick,
              payment: SqueroPaymentMethod.Cash,
            });
          },
          onInstallEngine: (mode) => {
            useGameStore.getState().installBoatEngine(mode === 'careful' ? SqueroWorkMode.Traditional : SqueroWorkMode.Quick);
          },
          onDone: () => useGameStore.getState().setActiveTab(AppTab.Harbor),
        });
        return screen;
      }

      case 'logbook': {
        const screen = new LogbookScreen({
          era,
          entries: game.log.map((e) => ({
            id: e.id,
            owner: e.owner,
            date: `${e.date.year}-${e.date.season}`,
            text: e.templateKey,
            importance: e.importance,
          })),
          scars: game.scars.map((s) => ({
            id: s.id,
            component: s.component,
            severity: s.severity,
            date: `${s.date.year}-${s.date.season}`,
          })),
          onClose: () => useGameStore.getState().setActiveTab(AppTab.Game),
        });
        return screen;
      }

      case 'handover': {
        const screen = new HandoverScreen({
          record: {
            from: 'e1',
            to: 'e2',
            knowledgePassed: [],
            knowledgeQuota: 0,
            recognitionBefore: game.recognition,
            recognitionAfter: game.recognition,
            prejudiceApplied: false,
            inheritedNotes: game.notes.length,
            inheritedDebt: game.notes.reduce((sum, n) => sum + n.amount, 0),
          },
          onContinue: () => {
            useGameStore.getState().setActiveTab(AppTab.Game);
          },
        });
        return screen;
      }

      case 'epilogue': {
        const screen = new EpilogueScreen({
          parts: [
            { id: 'keel', name: 'Keel', option: 'conserve' },
            { id: 'frames', name: 'Frames', option: 'traditional' },
            { id: 'planking', name: 'Planking', option: 'faithful' },
            { id: 'mainsail', name: 'Mainsail', option: 'modern' },
            { id: 'foresail', name: 'Foresail', option: 'conserve' },
          ],
          memories: ['First voyage', 'The storm of 1956', 'The last haul'],
          honest: true,
          onFinish: (_assignments, _honest) => {
            useGameStore.getState().setActiveTab(AppTab.Title);
          },
        });
        return screen;
      }

      default: {
        return this.createScreen('harbor', state);
      }
    }
  }

  private updateScreenProps(state: StoreState): void {
    const screen = this.root.getScreen();
    if (!screen) return;

    const updatable = screen as {
      updateCash?: (v: number) => void;
      updateCondition?: (part: string, v: number) => void;
      updateTension?: (v: number) => void;
    };

    if (updatable.updateCash) {
      updatable.updateCash(state.game.cash);
    }

    if (updatable.updateCondition) {
      Object.entries(state.game.boat.condition).forEach(([part, val]) => {
        updatable.updateCondition!(part, val);
      });
    }

    if (updatable.updateTension) {
      updatable.updateTension(0);
    }
  }

  resize(): void {
    this.root.resize();
  }

  destroy(): void {
    this.root.destroy();
    if (this.unsubStore) this.unsubStore();
  }

  getCanvas(): HTMLCanvasElement {
    return this.canvas;
  }
}
