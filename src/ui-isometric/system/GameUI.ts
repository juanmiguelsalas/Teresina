/**
 * GameUI — connects the PixiJS isometric UI system to the existing Zustand
 * game store. Subscribes to game state, maps phases/eras to screens, and
 * routes UI actions back to store actions.
 */
import {
  useGameStore,
  AppTab,
  DayChoice,
  SqueroWorkMode,
  SqueroPaymentMethod,
} from '../../app/store'
import { PixiUIRoot } from '../layout/PixiUIRoot'
import { TitleScreen as PixiTitleScreen } from '../screens/PixiTitleScreen'
import { HarborScreen as PixiHarborScreen } from '../screens/PixiHarborScreen'
import { SeaScreen as PixiSeaScreen } from '../screens/PixiSeaScreen'
import { MarketScreen as PixiMarketScreen } from '../screens/PixiMarketScreen'
import { SqueroScreen as PixiSqueroScreen } from '../screens/PixiSqueroScreen'
import { LogbookScreen as PixiLogbookScreen } from '../screens/PixiLogbookScreen'
import { HandoverScreen as PixiHandoverScreen } from '../screens/PixiHandoverScreen'
import {
  EpilogueScreen as PixiEpilogueScreen,
  type EpiloguePart,
} from '../screens/PixiEpilogueScreen'
import type { EraId, ComponentId } from '../../core/types'
import type { PixiComponent } from '../components/PixiComponent'

export interface GameUIOptions {
  canvas: HTMLCanvasElement
}

type StoreState = ReturnType<typeof useGameStore.getState>

export class GameUI {
  private root: PixiUIRoot
  private canvas: HTMLCanvasElement
  private unsubStore: (() => void) | null = null
  private currentScreen: string = ''
  private _lastState: StoreState | null = null

  constructor(options: GameUIOptions) {
    this.canvas = options.canvas
    this.root = new PixiUIRoot({ canvas: options.canvas, width: 800, height: 600 })

    this.root.setOnClick((sx, sy, component) => {
      this.handleClick(sx, sy, component)
    })
  }

  /** Async init — call once before mount(). */
  async init(): Promise<void> {
    await this.root.init()
    this.root.start()
  }

  private handleClick(sx: number, sy: number, component: PixiComponent | null): void {
    if (!component) return
    if (component.getId() === 'title-start') {
      const screen = this.root.getScreen() as PixiTitleScreen | null
      screen?.onStart?.()
    }
  }

  getScreen(): PixiComponent | null {
    return this.root.getScreen()
  }

  mount(): void {
    this.unsubStore = useGameStore.subscribe((state, prevState) => {
      if (
        !prevState ||
        prevState.activeTab !== state.activeTab ||
        prevState.game.era !== state.game.era ||
        prevState.game.phase !== state.game.phase ||
        prevState.game.cash !== state.game.cash ||
        JSON.stringify(prevState.game.boat.condition) !==
          JSON.stringify(state.game.boat.condition) ||
        prevState.game.boat.hasEngine !== state.game.boat.hasEngine ||
        prevState.game.recognition !== state.game.recognition ||
        prevState.game.notes.length !== state.game.notes.length ||
        prevState.game.log.length !== state.game.log.length ||
        prevState.game.scars.length !== state.game.scars.length ||
        prevState.game.sortie?.zone !== state.game.sortie?.zone ||
        prevState.game.sortie?.tension !== state.game.sortie?.tension ||
        prevState.game.sortie?.stamina !== state.game.sortie?.stamina ||
        prevState.game.sortie?.fuel !== state.game.sortie?.fuel ||
        prevState.game.sortie?.prevailingWind?.direction !==
          state.game.sortie?.prevailingWind?.direction
      ) {
        this.syncToUI(state)
      }
    })
    this.syncToUI(useGameStore.getState())
  }

  private syncToUI(state: StoreState): void {
    const { game: _game, activeTab } = state

    let screenId: string
    if (activeTab === AppTab.Title) screenId = 'title'
    else if (activeTab === AppTab.Handover) screenId = 'handover'
    else if (activeTab === AppTab.Epilogue) screenId = 'epilogue'
    else if (activeTab === AppTab.Logbook) screenId = 'logbook'
    else if (
      activeTab === AppTab.Squero ||
      activeTab === AppTab.SailEditor ||
      activeTab === AppTab.Lab
    )
      screenId = 'squero'
    else if (activeTab === AppTab.Settlement) screenId = 'market'
    else if (activeTab === AppTab.SeaTable || activeTab === AppTab.Game) screenId = 'sea'
    else screenId = 'harbor'

    // When era changes on the same screen, force recreation so era-dependent
    // visuals (label, palette) are rebuilt with the new era.
    const prevState = this._lastState
    const eraChanged = prevState && prevState.game.era !== state.game.era

    if (screenId === this.currentScreen && !eraChanged) {
      this.updateScreenProps(state)
      return
    }

    this.currentScreen = screenId
    const screen = this.createScreen(screenId, state)
    this.root.setScreen(screen)
    this._lastState = state
  }

  private createScreen(screenId: string, state: StoreState): PixiComponent {
    const { game } = state
    const era = game.era as EraId
    const prevState = this._lastState

    switch (screenId) {
      case 'title': {
        const screen = new PixiTitleScreen()
        screen.onStart = () => {
          useGameStore.getState().initGame()
        }
        return screen
      }

      case 'harbor': {
        const screen = new PixiHarborScreen({
          era,
          cash: game.cash,
          boatCondition: game.boat.condition,
          onGoToSea: () => {
            useGameStore.getState().decideDay(DayChoice.Sea)
            this.root.setScreen(
              new PixiSeaScreen({
                era,
                zone: state.game.sortie?.zone ?? 'sotto_costa',
                tension: state.game.sortie?.tension ?? 0,
                stamina: state.game.sortie?.stamina ?? 8,
                fuel: state.game.sortie?.fuel ?? 0,
                boatCondition: game.boat.condition,
                weather: this.formatWeather(state.game.sortie?.prevailingWind),
                onReturn: () => {
                  useGameStore.getState().concludeSortie()
                  useGameStore.getState().setActiveTab(AppTab.Harbor)
                },
                onHaul: () => {
                  useGameStore.getState().stepSea({ type: 'HAUL' })
                },
                onMoveZone: (_zone) => console.log('Move to', _zone),
                onSailTrim: (_trim) => console.log('Trim', _trim),
              }),
            )
          },
          onVisitSquero: () => {
            useGameStore.getState().setActiveTab(AppTab.Squero)
          },
          onVisitPescheria: () => {
            useGameStore.getState().setActiveTab(AppTab.Harbor)
          },
          onVisitOsteria: () => {
            useGameStore.getState().setActiveTab(AppTab.Harbor)
          },
          onVisitChurch: () => {
            useGameStore.getState().setActiveTab(AppTab.Harbor)
          },
          onVisitHome: () => {
            useGameStore.getState().setActiveTab(AppTab.Harbor)
          },
        })
        return screen
      }

      case 'sea': {
        const screen = new PixiSeaScreen({
          era,
          zone: state.game.sortie?.zone ?? 'sotto_costa',
          tension: state.game.sortie?.tension ?? 0,
          stamina: state.game.sortie?.stamina ?? 8,
          fuel: state.game.sortie?.fuel ?? 0,
          boatCondition: game.boat.condition,
          weather: this.formatWeather(state.game.sortie?.prevailingWind),
          onReturn: () => {
            useGameStore.getState().concludeSortie()
            useGameStore.getState().setActiveTab(AppTab.Harbor)
          },
          onHaul: () => {
            useGameStore.getState().stepSea({ type: 'HAUL' })
          },
          onMoveZone: (_zone) => console.log('Move to', _zone),
          onSailTrim: (_trim) => console.log('Trim', _trim),
        })
        return screen
      }

      case 'market': {
        const screen = new PixiMarketScreen({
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
            useGameStore.getState().setActiveTab(AppTab.Harbor)
          },
          onDone: () => useGameStore.getState().setActiveTab(AppTab.Harbor),
        })
        return screen
      }

      case 'squero': {
        const screen = new PixiSqueroScreen({
          era,
          cash: game.cash,
          boatCondition: game.boat.condition,
          hasEngine: game.boat.hasEngine,
          onRepair: (component, mode) => {
            useGameStore.getState().applySqueroWork({
              component: component as ComponentId,
              mode: mode === 'traditional' ? SqueroWorkMode.Traditional : SqueroWorkMode.Quick,
              payment: SqueroPaymentMethod.Cash,
            })
          },
          onInstallEngine: (mode) => {
            useGameStore
              .getState()
              .installBoatEngine(
                mode === 'careful' ? SqueroWorkMode.Traditional : SqueroWorkMode.Quick,
              )
          },
          onDone: () => useGameStore.getState().setActiveTab(AppTab.Harbor),
        })
        return screen
      }

      case 'logbook': {
        const screen = new PixiLogbookScreen({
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
        })
        return screen
      }

      case 'handover': {
        const screen = new PixiHandoverScreen({
          record: {
            from: prevState?.game.era ?? state.game.era,
            to: state.game.era,
            knowledgePassed: this.extractKnowledgePassed(prevState, state),
            knowledgeQuota: 0,
            recognitionBefore: prevState?.game.recognition ?? state.game.recognition,
            recognitionAfter: state.game.recognition,
            prejudiceApplied: state.game.flags.fleetPrejudice === true,
            inheritedNotes: game.notes.length,
            inheritedDebt: game.notes.reduce((sum, n) => sum + n.amount, 0),
          },
          onContinue: () => {
            useGameStore.getState().setActiveTab(AppTab.Game)
          },
        })
        return screen
      }

      case 'epilogue': {
        const screen = new PixiEpilogueScreen({
          parts: this.deriveEpilogueParts(game.boat.condition),
          memories: this.deriveEpilogueMemories(game.log),
          honest: true,
          onFinish: (_assignments, _honest) => {
            useGameStore.getState().setActiveTab(AppTab.Title)
          },
        })
        return screen
      }

      default: {
        return this.createScreen('harbor', state)
      }
    }
  }

  private formatWeather(wind: { direction: string; strength: number } | undefined): string {
    if (!wind) return 'Calm'
    const dir = wind.direction
    const str = wind.strength
    if (str === 0) return 'Calm'
    return `${dir} ${str}`
  }

  private extractKnowledgePassed(prevState: StoreState | null, state: StoreState): string[] {
    if (!prevState) return []
    const newEntries = state.game.log.filter(
      (entry) => !prevState.game.log.some((e) => e.id === entry.id),
    )
    return newEntries.filter((e) => e.importance >= 2).map((e) => e.templateKey)
  }

  private deriveEpilogueParts(condition: Record<string, number>): EpiloguePart[] {
    const options: EpiloguePart['option'][] = ['conserve', 'traditional', 'faithful', 'modern']
    const components: { id: string; name: string; key: string }[] = [
      { id: 'hull', name: 'Hull', key: 'hull' },
      { id: 'rigging', name: 'Rigging', key: 'rigging' },
      { id: 'sails', name: 'Sails', key: 'sails' },
      { id: 'paint', name: 'Paint', key: 'paint' },
      { id: 'gear', name: 'Gear', key: 'gear' },
    ]
    return components
      .filter((c) => (condition[c.key] ?? 100) < 70)
      .map((c, idx) => ({
        id: c.id,
        name: c.name,
        option: options[idx % options.length] ?? 'conserve',
      }))
  }

  private deriveEpilogueMemories(
    log: Array<{ importance: number; templateKey: string }>,
  ): [string, string, string] {
    const memories = log.filter((e) => e.importance === 3).map((e) => e.templateKey)
    return [
      memories[0] ?? 'First voyage',
      memories[1] ?? 'The storm of 1956',
      memories[2] ?? 'The last haul',
    ]
  }

  private updateScreenProps(state: StoreState): void {
    const screen = this.root.getScreen()
    if (!screen) return

    const updatable = screen as {
      updateCash?: (v: number) => void
      updateCondition?: (part: string, v: number) => void
      updateTension?: (v: number) => void
      updateEra?: (era: string) => void
      updateZone?: (zone: string) => void
      updateWeather?: (weather: string) => void
      updateStamina?: (v: number) => void
      updateFuel?: (v: number) => void
    }

    if (updatable.updateCash) {
      updatable.updateCash(state.game.cash)
    }

    if (updatable.updateCondition) {
      Object.entries(state.game.boat.condition).forEach(([part, val]) => {
        updatable.updateCondition!(part, val)
      })
    }

    if (updatable.updateTension) {
      updatable.updateTension(state.game.sortie?.tension ?? 0)
    }

    if (updatable.updateEra) {
      updatable.updateEra(state.game.era)
    }

    if (updatable.updateZone) {
      updatable.updateZone(state.game.sortie?.zone ?? '')
    }

    if (updatable.updateWeather) {
      updatable.updateWeather(state.game.sortie?.prevailingWind?.direction ?? 'calm')
    }

    if (updatable.updateStamina) {
      updatable.updateStamina(state.game.sortie?.stamina ?? 0)
    }

    if (updatable.updateFuel) {
      updatable.updateFuel(state.game.sortie?.fuel ?? 0)
    }
  }

  resize(): void {
    this.root.resize()
  }

  destroy(): void {
    this.root.destroy()
    if (this.unsubStore) this.unsubStore()
  }

  getCanvas(): HTMLCanvasElement {
    return this.canvas
  }
}
