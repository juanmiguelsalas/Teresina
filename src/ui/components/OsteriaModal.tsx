/**
 * Osteria dei Pescatori modal dialog.
 * Interactive harbor tavern offering traditional Briscola cards and port rumors.
 */

import { useState } from 'react'
import { useGameStore } from '../../app/store.js'
import { SoundDriver, SoundFx } from '../audio/SoundDriver.js'
import {
  BriscolaWinner,
  CardSuit,
  calcMatchScore,
  createCard,
  resolveTrick,
  type BriscolaCard,
} from '../../core/tavern/briscola.js'
import { getDailyRumors, type TavernRumor } from '../../core/tavern/rumors.js'
import { DialogDismiss } from '../useDialog.js'
import { DialogShell } from './DialogShell.js'
import { Button, ButtonSize, ButtonVariant, Card, CardTone, Chip, ChipTone, Icon } from './kit.js'

export enum OsteriaTab {
  Rumors = 'rumors',
  Briscola = 'briscola',
}

export interface OsteriaModalProps {
  readonly onClose: () => void
}

const BRISCOLA_SUIT = CardSuit.Coins
const WIN_PRIZE_LIRAS = 50
const WIN_MORALE_BOOST = 5
const LOSS_STAKE_LIRAS = -20
const LOSS_MORALE_PENALTY = -2
const WINE_MORALE_BOOST = 2

const INITIAL_PLAYER_HAND = [
  createCard(CardSuit.Coins, 1),
  createCard(CardSuit.Cups, 3),
  createCard(CardSuit.Swords, 7),
]

const INITIAL_OPPONENT_HAND = [
  createCard(CardSuit.Coins, 10),
  createCard(CardSuit.Cups, 9),
  createCard(CardSuit.Clubs, 2),
]

export function OsteriaModal({ onClose }: OsteriaModalProps): JSX.Element {
  const game = useGameStore((s) => s.game)
  const spendTavern = useGameStore((s) => s.spendTavern)

  const [activeTab, setActiveTab] = useState<OsteriaTab>(OsteriaTab.Rumors)
  const [unlockedRumors, setUnlockedRumors] = useState<Record<string, boolean>>({})

  const [playerHand, setPlayerHand] = useState<BriscolaCard[]>(INITIAL_PLAYER_HAND)
  const [opponentHand, setOpponentHand] = useState<BriscolaCard[]>(INITIAL_OPPONENT_HAND)
  const [playerScore, setPlayerScore] = useState<number>(0)
  const [opponentScore, setOpponentScore] = useState<number>(0)
  const [matchDone, setMatchDone] = useState<boolean>(false)
  const [matchResult, setMatchResult] = useState<BriscolaWinner | null>(null)
  const [lastTrickMessage, setLastTrickMessage] = useState<string | null>(null)

  const rumors: readonly TavernRumor[] = getDailyRumors(game.date.season, game.era)

  const handleUnlockRumor = (rumor: TavernRumor): void => {
    if (game.cash < rumor.costLiras) {
      return
    }

    if (unlockedRumors[rumor.id]) {
      return
    }

    spendTavern(-rumor.costLiras, WINE_MORALE_BOOST)
    setUnlockedRumors((prev) => ({ ...prev, [rumor.id]: true }))
    SoundDriver.get().play(SoundFx.Bell)
  }

  const handlePlayCard = (playerCard: BriscolaCard, index: number): void => {
    if (matchDone || opponentHand.length === 0) {
      return
    }

    const opponentCard = opponentHand[0]!
    const trick = resolveTrick(playerCard, opponentCard, BRISCOLA_SUIT)

    let nextPlayerScore = playerScore
    let nextOpponentScore = opponentScore

    if (trick.winnerIsLead) {
      nextPlayerScore += trick.points
      setLastTrickMessage(`Hai vinto la mano! (+${trick.points} pt)`)
    } else {
      nextOpponentScore += trick.points
      setLastTrickMessage(`Il vecchio pescatore prende la mano! (+${trick.points} pt)`)
    }

    setPlayerScore(nextPlayerScore)
    setOpponentScore(nextOpponentScore)

    const nextPlayerHand = playerHand.filter((_, i) => i !== index)
    const nextOpponentHand = opponentHand.slice(1)

    setPlayerHand(nextPlayerHand)
    setOpponentHand(nextOpponentHand)
    SoundDriver.get().play(SoundFx.Catch)

    if (nextPlayerHand.length === 0) {
      const winner = calcMatchScore(nextPlayerScore, nextOpponentScore)
      setMatchDone(true)
      setMatchResult(winner)

      if (winner === BriscolaWinner.Player) {
        spendTavern(WIN_PRIZE_LIRAS, WIN_MORALE_BOOST)
      } else if (winner === BriscolaWinner.Opponent) {
        spendTavern(LOSS_STAKE_LIRAS, LOSS_MORALE_PENALTY)
      }
    }
  }

  const handleResetMatch = (): void => {
    setPlayerHand(INITIAL_PLAYER_HAND)
    setOpponentHand(INITIAL_OPPONENT_HAND)
    setPlayerScore(0)
    setOpponentScore(0)
    setMatchDone(false)
    setMatchResult(null)
    setLastTrickMessage(null)
  }

  return (
    <DialogShell
      titleId="osteria-title"
      onClose={onClose}
      dismiss={DialogDismiss.Allowed}
      className="max-w-xl w-full p-space-lg stack"
    >
      {/* Tavern Header */}
      <div className="flex items-start justify-between border-b border-outline-variant/30 pb-space-sm">
        <div>
          <h2 id="osteria-title" className="heading-3 flex items-center gap-space-xs">
            <Icon name="local_bar" className="text-primary text-[18px]" />
            Osteria dei Pescatori
          </h2>
          <p className="text-xs text-outline italic">
            Borgo di Bellaria • Vino romagnolo & briscola
          </p>
        </div>

        <Chip tone={ChipTone.Teal} className="font-mono text-xs">
          Cassa: {game.cash} L.
        </Chip>
      </div>

      {/* Tabs */}
      <div className="flex gap-space-xs border-b border-outline-variant/20 pt-space-xs">
        <Button
          size={ButtonSize.Small}
          variant={activeTab === OsteriaTab.Rumors ? ButtonVariant.Primary : ButtonVariant.Ghost}
          onClick={() => setActiveTab(OsteriaTab.Rumors)}
        >
          Voci di Banchina
        </Button>
        <Button
          size={ButtonSize.Small}
          variant={activeTab === OsteriaTab.Briscola ? ButtonVariant.Primary : ButtonVariant.Ghost}
          onClick={() => setActiveTab(OsteriaTab.Briscola)}
        >
          Tavolo di Briscola
        </Button>
      </div>

      {/* Tab: Rumors */}
      {activeTab === OsteriaTab.Rumors && (
        <div className="stack gap-space-sm pt-space-xs">
          <p className="text-xs text-secondary leading-relaxed">
            I vecchi marinai seduti ai tavoli di pioppo conoscono ogni secca e ogni vento. Offri un
            fiasco di Sangiovese per ascoltare i loro avvertimenti.
          </p>

          <div className="stack gap-space-xs">
            {rumors.map((rumor) => {
              const unlocked = unlockedRumors[rumor.id] ?? false

              return (
                <Card
                  key={rumor.id}
                  tone={unlocked ? CardTone.Raised : CardTone.Plain}
                  className="p-space-sm flex flex-col justify-between gap-space-xs border border-outline-variant/30"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-outline font-mono">
                      {rumor.category}
                    </span>
                    {!unlocked && (
                      <span className="text-xs font-mono text-tertiary">
                        {rumor.costLiras} L. (Fiasco)
                      </span>
                    )}
                  </div>

                  {unlocked ? (
                    <p className="text-xs leading-relaxed text-on-surface font-serif italic">
                      «{rumor.text}»
                    </p>
                  ) : (
                    <div className="flex items-center justify-between pt-space-xs">
                      <span className="text-xs text-outline italic">
                        I marinai bisbigliano fitto nel fumo delle pipe...
                      </span>
                      <Button
                        size={ButtonSize.Small}
                        variant={ButtonVariant.Secondary}
                        onClick={() => handleUnlockRumor(rumor)}
                        disabled={game.cash < rumor.costLiras}
                      >
                        Offri Vino
                      </Button>
                    </div>
                  )}
                </Card>
              )
            })}
          </div>
        </div>
      )}

      {/* Tab: Briscola */}
      {activeTab === OsteriaTab.Briscola && (
        <div className="stack gap-space-sm pt-space-xs">
          <div className="flex items-center justify-between text-xs font-mono bg-surface-container p-space-xs rounded">
            <span>
              Briscola: <strong className="text-primary uppercase font-bold">DENARI (Oro)</strong>
            </span>
            <span>
              Tu: {playerScore} pt | Vecchio: {opponentScore} pt
            </span>
          </div>

          {lastTrickMessage && (
            <p className="text-xs font-serif italic text-primary text-center">{lastTrickMessage}</p>
          )}

          {!matchDone ? (
            <div className="stack gap-space-xs">
              <p className="text-xs text-secondary">Scegli una carta da giocare sul tavolo:</p>
              <div className="grid grid-cols-3 gap-space-xs">
                {playerHand.map((c, idx) => (
                  <Button
                    key={`${c.suit}-${c.rank}-${idx}`}
                    size={ButtonSize.Small}
                    variant={ButtonVariant.Secondary}
                    onClick={() => handlePlayCard(c, idx)}
                    className="flex flex-col items-center py-space-sm gap-space-xs"
                  >
                    <span className="font-bold text-sm">{c.rank}</span>
                    <span className="text-xs uppercase font-mono">{c.suit}</span>
                    <span className="text-xs text-tertiary font-bold">{c.points} pt</span>
                  </Button>
                ))}
              </div>
            </div>
          ) : (
            <Card tone={CardTone.Raised} className="p-space-md text-center stack gap-space-xs">
              <h3 className="heading-4 font-bold text-primary">
                {matchResult === BriscolaWinner.Player && 'Vittoria al Tavolo!'}
                {matchResult === BriscolaWinner.Opponent && 'Sconfitta...'}
                {matchResult === BriscolaWinner.Draw && 'Patta sul Fiume.'}
              </h3>
              <p className="text-xs text-secondary">
                {matchResult === BriscolaWinner.Player &&
                  `Hai riscosso ${WIN_PRIZE_LIRAS} Liras e guadagnato rispetto tra i pescatori.`}
                {matchResult === BriscolaWinner.Opponent &&
                  `Il vecchio patrón intasca la posta di ${Math.abs(LOSS_STAKE_LIRAS)} Liras.`}
                {matchResult === BriscolaWinner.Draw && 'Bicchieri alzati e conti pari.'}
              </p>
              <div className="pt-space-xs flex justify-center">
                <Button
                  size={ButtonSize.Small}
                  variant={ButtonVariant.Primary}
                  onClick={handleResetMatch}
                >
                  Gioca un'altra mano
                </Button>
              </div>
            </Card>
          )}
        </div>
      )}

      {/* Footer */}
      <div className="flex justify-end pt-space-sm border-t border-outline-variant/30">
        <Button variant={ButtonVariant.Ghost} onClick={onClose}>
          Esci dall'Osteria
        </Button>
      </div>
    </DialogShell>
  )
}
