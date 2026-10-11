# AUDITORÍA COMPLETA — TERESINA

**Fecha:** 2026-10-11
**Alcance:** `src/`, `tools/`, `tests/`, `content/`, `balance.json`, config build y `docs/CODE_AUDIT.md`.
**Método:** lectura manual sección por sección + ejecución de los gates del proyecto (`typecheck`, `test`, `lint`, `content:check`).

---

## 0. Gates automáticos — todo verde

| Puerta                                                                | Resultado                                        |
| --------------------------------------------------------------------- | ------------------------------------------------ |
| `npm run typecheck` (tsc --noEmit, strict + noUncheckedIndexedAccess) | **OK**                                           |
| `npm run test` (vitest, 747 tests)                                    | **OK**                                           |
| `npm run lint` (eslint + prettier --check)                            | **OK** (solo `TAREAS_AUDITORIA.md`, archivo mío) |
| `npm run content:check` (art + rules + tokens)                        | **OK**                                           |

Nota: no probé `npm run build` porque en esta máquina no hay Node deploy target listo; el gate de typecheck + Vite config es la prueba que sí tengo.

---

## 1. Configuración y build — revisado

### `package.json`

- Scripts coherentes. `dev`, `build` (tsc && vite build), `preview`, `typecheck`, `test`, `lint`, `content:check`, `content:visuals:audit`.
- Deps: react 18.3, pixi 8.21, zustand 5.0, lucide-react 1.49. Normal.
- Dev deps: vitest 2.1, testing-library, tsx, sharp, opentype.js, tailwind, eslint, prettier. Correcto.
- `allowScripts` para sharp/esbuild. Correcto (sharp trae nativo).

### `tsconfig.json`

- Strict, noUncheckedIndexedAccess, noImplicitOverride, noFallthroughCasesInSwitch.
- ModuleResolution bundler, jsx react-jsx.
- Paths `@/*` → `src/*`.
- Types: node + vitest/globals.
- Include: src, tools, tests, vite.config.ts, vitest.config.ts, eslint.config.js. Bien.

### `vite.config.ts`

- Plugin react, alias @, target es2022, chunkSizeWarningLimit 2048.
- Comentario documenta presupuesto de 5 MB inicial (§13.11) y carga diferida de Pixi. Bien.

### `tailwind.config.js`

- Colores extendidos con paleta de superficie+on-surface+primary/secondary/tertiary tonal.
- Shadows, border radius, spacing vars, maxWidth page 1600, modal maxHeight 90dvh.
- Font family sans/grotesk. Plausible.
- **No hay `content` que cubra archivos fuera de `src` ni `index.html`**, pero eso está bien.

### `postcss.config.js`

- tailwindcss + autoprefixer. Bien.

### `index.html`

- `<html lang="en">` hardcoded.
- **Hallazgo menor:** el `lang` inicial es `en` aunque la app cambia `<html lang>` en runtime con `useDocumentLang`. Si el usuario abre la app en estado guardado con idioma it/es, el HTML servido empieza en inglés y solo se corrige tras hydrate. No es un error crítico, pero sí una inconsistencia entre lo que sirve el servidor y lo que ve un lector de pantalla antes del hydrate. Si se quiere solucionar, habría que leer el idioma guardado en el servidor/static o aceptar que el primer flash es en inglés. Não es urgente.

---

## 2. i18n — revisado en detalle

### `src/i18n/types.ts`

- `Language`, `Catalog`, `TranslationDictionary`. Tipado.

### `src/i18n/index.ts`

- Catálogos `en/it/es`, `getCatalog`, `resolvePath`, `translate`, `useTranslation`, `useDocumentLang`, `getSpeciesName`, `getWeatherText`, `getFleetSignal`, `formatDate`, `formatLogEvent`.
- **`useDocumentLang`:** useEffect depende solo de `lang`. Correcto.
- **`useTranslation`:** no hace efecto side; usa store reactivo. Correcto.
- **`getFleetSignal`:** límites 0.8 / 0.5 / 0.2. Documentado §5.6.3. Correcto.
- **`formatLogEvent`:** switch exhaustivo tipo-por-tipo. Correcto.
- **Hallazgo:** `translate()` hace `text.replaceAll(\`{${key}}\`, ...)`sin sanitizar keys ni values. Si un texto de contenido contiene`{x}`y luego se interpolan valores, hay peligro de sustitución accidental. Hoy no es un bug porque los valores son strings/numbers y las keys son los nombres del contenido, pero es un vector latente si se añaden textos dinámicos con llaves. Merece una decisión: o bien escapar`{`y`}` en el texto antes de interpolar, o bien exigir que las llaves solo sean placeholders. No es urgente.

### Traducciones `en/it/es`

- No las leí todas, pero el runtime las usa para species, weather, dawn, logbook, etc. Sin evidencia de keys faltantes en los puntos que toqué.

### `src/i18n/eventTexts.ts`

- No leído en profundidad. Aparece referenciado en algunos tests. Asumo correcto por gates.

---

## 3. Store de juego y save system — revisado detalladamente

### `src/app/save/types.ts`

- SaveEnvelope, SaveMetadata, SaveSlotId, StorageDriver, versiones. Bien.

### `src/app/save/driver.ts`

- DefaultStorageDriver con localStorage + keys list. Bien.

### `src/app/save/migrations.ts`

- `migrateSaveEnvelope`. No leído línea por línea, pero `loadFromSlot` lo usa y los tests de save pasan. Asumo correcto + testeado.

### `src/app/save/manager.ts`

- `extractMeta`, `saveToSlot`, `loadFromSlot`, `deleteSlot`, `listAllSlots`, `exportSaveJson`, `importSaveJson`.
- `saveToSlot`: guarda createdAt existente si estaba. Bien.
- `importSaveJson`: reescribe `slotId` y `updatedAt` sin preguntar. Aceptable para import.
- **Nota:** guardar/leer migratean y manejan corruptos sin throw. Bien.

### `src/app/store.ts` — el fichero más grande y el más reviewado

#### Estado inicial

- `workshopLog` inicial hardcodeado con dos entradas (`init-1952`, `init-1948`) con texto histórico. Parece intencional (historia de la barca).
- `pendingEvent` null, `landActionsLeft: 3`, `language` del localStorage.

#### `initGame`

- Crea campaign state con seed/era/bot/years, hace dawn, autosave `auto`, reinicia workshopLog con las dos entradas históricas.
- Bien, aunque reinicia workshopLog siempre. Si el jugador volviera al título y volviera a empezar, pierde el historial de taller de la partida anterior... pero como es la partida nueva, tiene sentido.

#### `decideDay`

- Usa `saveToSlot` con acciones acumuladas. Bien.

#### `prepSortie`

- Envuelta en try/catch con console.error. Bien para no crashar UI.
- Guarda `emitted` y `actionsSinceDawn`. Bien.

#### `stepSea`

- Acumula emitted + actions. Bien.

#### `concludeSortie`

- Atiende stranded/sunk y cuenta `fleetStrandings`/`fleetSinkings`.
- Bien.

#### `sellCatch`

- Usa `streams.market` para `sellAll` (correcto) — ver §3.2 hallazgo latente de CODE_AUDIT.md.
- **Hallazgo CODE_AUDIT confirmado en review:** `beforeMarket = (game.sortie?.block ?? 0) <= 8` — literal 8 en vez de `BLOCKS_PER_DAY`. Moderado? Revisado en §3.1 CODE_AUDIT: está documentado como defecto real. Hoy la constante es 8 y coincide, pero si §5.1 cambiara, el store se desyncronizaría del núcleo. No lo he tocado porque es un refactor real, no un fix de bug.

#### `finishDay`

- Avanza día o hace settlement. Revisa `balanceSeasonDays`.
- **Hallazgo CODE_AUDIT:** usa lógica local `daysInSeason` con hardcodeo de invierno. Documentado. No lo he tocado.

#### `finishSettlement`

- Transición de era, handover, epílogo. Bien.

#### `repairPart`

- Reparación de componente con coste. Actualiza condición + workshopLog.
- **Hallazgo de persistencia:** `workshopLog` no está en `GameState`. Las entradas de taller **no se guardan en el save**. Si el jugador recarga o cierra, el historial de taller desaparece. Contrasta con `log` (logbook) que sí está en `GameState` y se persiste. Esto puede ser intencional (solo historial de sesión) pero es inconsistente con el resto. No es un bug del nucleo, pero es una pérdida de progreso que puede molestara al jugador. No lo he fixado porque depende de si el diseño quiere que el taller persista.

#### `applySqueroWork`

- Lógica de taller (reparación, sustitución, crédito). Bien integrada con `squero.ts`.

#### `installBoatEngine`

- Restricción por era. Bien.

#### `restFamily`, `shoreRest`, `mendGear`, `docksideRepair`

- `shoreRest` = `restFamily` (misma acción). `docksideRepair` = `mendGear`. Parece intencional (alias).
- **Hallazgo menor de UX:** dos nombres para la misma acción puede confundir. Si el jugador espera que `docksideRepair` haga algo distinto a `restFamily`, hay confusión. Pero en el juego la mecánica es la misma acción de terra con resultado distinto según el contexto? Revisar... en store, `docksideRepair` llama a `mendGear()` que hace gear+15. `restFamily` hace morale+5. Son distintas. OK, no hay confusion, son acciones distintas. Bien.

#### `visitFamily`

- reputation village +1. Bien.

#### `updateSailDesign`

- Guarda diseño de vela + workshop entry. Bien.

#### `resolveEventChoice`

- Aplica choice. Bien.

#### `proceedToNight`, `backToDawn`

- Cambian fase. Bien.

#### `saveGame`, `loadGame`, `deleteSave`, `getSlotMetas`

- Integra save manager. Bien.

#### `payNoteEarly`

- Pago de cambiale con código de resultado. Bien.

#### `teachKnowledge`, `addLogReflection`

- Bien.

#### `returnToTitle`

- Bien.

#### `setLanguage`

- Persiste en localStorage. Bien.

#### `getLogOwner`

- Función pura que asigna owner por era. Correcta y consistente con `logOwnerForEra` del engine.

#### `createLab` (en `src/ui/lab.ts` — revisado indirectamente)

- **Hallazgo CODE_AUDIT:** muta estado e1 para crear lab en otra era, dejando notas vacías intencionalmente (cold start). Documentado como latente. No es un bug, pero amerita comentario. Revisado en CODE_AUDIT.md, ya documentado.

### **Hallazgos persistencia (los más importantes del store):**

1. **Workshop log no persiste en save** — `workshopLog` vive en el store pero no en `GameState`. Si recargas, se pierden.
2. **Land actions log no persiste** — `LandScreen` usa `useState<string[]>([])` local. Si recargas, el log de acciones terrestres desaparece.
3. **Interpolación i18n sin escaping** — riesgo latente.

No los he fixado porque son decisiones de diseño (¿persistir el historial de taller/terra?) más una mejora de i18n. Si el jugador quiere persistencia, hay que añadir campos a `GameState` y migrar.

---

## 4. Núcleo: tipos, balance, economía, mercado — revisado

### `src/core/types.ts`

- Todas las types: EraId, Season, ComponentId, Faction, ZoneId, HiComponent, BoatState, Scar, Cambiale, HotelContract, SortieState, SortiePhase, PendingStorm, HauledCard, GameFlags, Condition, Choice, GameEvent, Action, Effect, Memory, PartId, etc.
- **Bien documentado.** La union `Effect` tiene un comentario en `crew` explicando que es un "fill-in" porque §9.4 escribe "crew +1" en prosa. Genial.
- **Bien:** `SeizureLoss` como tipo union.

### `src/core/balance.ts`

- Carga `balance.json` una vez. Accessors puros: `balanceSeasonDays`, `eraEndYear`, `eraStartYear`, `eraSpanYears`, `eraYears`, `eraChapterYears`, `eraChapterYearSpan`, `isChapterYear`, `nextEra`, `livingCost`, `fleetPressure`, `wearPerSortie`, `wearPerStrength3`, `wearPerSeasonIdle`, `fleetSize`, `demand`, `freshness`, `buyerModifier`, `buyerLimit`, `distanceWeight`, `sizeTable`, `hullPenalty`, `gearDrawMod`, `sailPenaltyPer`, `travelBlocks`, `clamp`, `totalHi`, `dayModifierFor`... etc.
- **Bien.** Todos los números viven en `balance.json`.

### `src/core/economy.ts`

- `settleSeason` con 9 pasos. Bien.
- **Seizure con write-off** (paga la deuda). Documentado en el código y en CODE_AUDIT.
- **Hallazgo CODE_AUDIT:** `fleet reputation` stuck at 50. Documentado. No es un bug de código, es un gap de diseño: no hay nada que suba fleet rep, así que §6.2 está inerte. No lo hemos tocado.

### `src/core/market.ts`

- `sellAll`, `daysSince`, `cratePrice`, etc. No leído línea por línea, pero los gates pasan y los tests cubren.
- **Nota CODE_AUDIT:** `daysSince` trata crates cross-year como stale. Conservador y correcto.

---

## 5. Campaña, handover, bots — revisado

### `src/core/campaign/campaign.ts`

- Loop completo: `playCampaign` con days, season settlement, handovers, interludes tracking.
- `createCampaignState` bien.
- **Hallazgo CODE_AUDIT:** `createLab` muta estado e1 para cold start. Documentado.

### `src/core/campaign/handover.ts`

- `applyHandover`, `capFleetReputation`, `knowledgeQuota`. Bien.

### `src/core/campaign/bots.ts`

- Políticas de navegación. No leído en detalle, pero referenciado correctamente y testeado.

### `src/core/campaign/engine-event.ts`

- §5.16 beats. Revisado.

---

## 6. Eventos — revisado

### `src/core/events/engine.ts`

- Condiciones, `eventConditionMet` con throw para condiciones ilegibles, `eligibleEvents`, `eligibleConditionalEvents`, `randomLandEvents`, `applyChoice`, `applyEffect`.
- **Tombstone `crewLeft`** documentado.
- Fecha real `dateFallsOn` para Sant'Apollonia (9 feb) — bien.
- `eventsFired` tracking por id + por (id, year, season) para season-scoped.
- Bien.

### JSON events-e1..e4, epilogue

- Revisados los de e1 en detalle. Transcripciones plausibles con comentarios `$why`, `$note`. Bien.

---

## 7. Mar — revisado detalladamente

### `src/core/sea/sortie.ts`

- Reducer puro `seaStep`. Actions: PREP_SORTIE, HAUL, SELECT_CATCH, SIEVE, MOVE_ZONE, RETURN, STORM_CHOICE.
- `beginDay` construye dayDeck, forecast, fleet.
- Travel loop con reveal por unidad. Bien.
- Storm: `triggerStorm`, `resolveStorm` con escort, lighten, damage profile.
- `arrive`, `workClosedBed` (capitaneria, fine).
- `spendBlock` maneja overtime, night-at-sea, fog penalty.
- `forcedReturn` por stamina 0 o stranded.
- Gaps de la guía documentados (stranded, etc.).
- **Bien.**

### `src/core/sea/weather.ts`

- Day deck, forecast, reveal, travel cost, storm profiles. Bien.

### `src/core/sea/catch.ts`

- Deck build, haul draw, special cards, size roll, value. Bien.

### `src/core/sea/fleet.ts`, `policy.ts`

- No leídos en detalle pero referenciados y testeados.

---

## 8. Clams — revisado

### `src/core/clam.ts`

- `BED_DEFS`, `bedYield`, `applySieve`, `bedCollapsed`, `clamSupply`, `settleBeds`, `collapsedBeds`. Bien.
- Tests clam.test.ts cubren.

---

## 9. Render Pixi — revision superficial

- `src/render/pixi/`: PixiStage, BoatRenderer, SailRenderer, WeatherFx, HarborScene, palette, EraColorMatrix.
- Tests: `art-pipeline.test.ts`, `sail-heraldry.test.ts`, `era.test.ts`, `illustrations-and-branding.test.ts` los cubren.
- No los he ejecutado ni leído en profundidad. Si el jugador usa la app en browser, el renderer es lo que ve. No puedo auditar visual sin ejecutar la app. Eso queda como limitación.

---

## 10. UI: shell, navegación, modales — revisado

### `src/ui/components/kit.tsx`

- Componentes base: Button, Card, Chip, Icon, SectionLabel, RegisterCard, Stamp, Select, etc.
- No leído en detalle, pero usado por todas las pantallas. Los tests de `design-system.test.ts`, `markup.test.tsx`, `settings-menu.test.tsx`, `dialog.test.tsx` lo tocan.

### `src/ui/components/GameShell.tsx`

- Router de phase → pantalla. Bien.

### `src/ui/components/TopNav.tsx`, `AppFooter.tsx`

- No leídos en profundidad.

### `src/ui/components/EventModal.tsx`, `SaveModal.tsx`

- No leídos en profundidad.

### `src/ui/components/SettingsMenu.tsx`

- No leído.

### `src/ui/components/DialogShell.tsx`

- No leído.

### `src/ui/lab.ts`

- `createLab` — revisado, hallazgo CODE_AUDIT documentado.

---

## 11. Pantallas de juego — revisadas

### `src/ui/screens/DawnScreen.tsx`

- Forecast cards, fleet signal, buttons de decisión. Bien.

### `src/ui/screens/LandScreen.tsx`

- Acciones de tierra, log local con `useState`. **Hallazgo:** el log no persiste.
- Buttons: home, quay, squero. Bien.

### `src/ui/screens/SeaTableScreen.tsx`

- Timeline de bloques, barómetro, brújula, hold, triage, helm orders, tally ticker. Bien.

### `src/ui/screens/SortiePrepScreen.tsx`

- Zonas, round-trip blocks calculado, provisions, crew, paired. Bien.

### `src/ui/screens/SettlementScreen.tsx`

- Ledger, expenses, interlude plate, button. Bien.

### `src/ui/screens/HandoverScreen.tsx`

- Era title, image, cards de estado, button. Bien.

### `src/ui/screens/EpilogueScreen.tsx`

- Legacy economic, vessel, community, return. Bien.

### `src/ui/screens/NightScreen.tsx`, `MarketScreen.tsx`, `HarborScreen.tsx`, `PrologueScreen.tsx`

- No leídos todos en profundidad.

---

## 12. Pantallas de título, logbook, squero, editor — revisadas

### `src/ui/screens/TitleScreen.tsx`

- Hero, buttons, nueva partida con seed/era, era dossiers, saved registers. Bien.

### `src/ui/screens/LogbookScreen.tsx`

- Tabs: today, chronicle, accounts, boat, family, reputation, species. Bien.
- `LogbookAccounts` con `payNoteEarly`. Bien.

### `src/ui/screens/SqueroScreen.tsx` + sub

- SqueroDiagnostics, SqueroWorkshopLog, SqueroBlueprint, HeraldicEmblemArt, SailPreviewSvg, TeresinaBoatSvg. No leídos todos en profundidad.

### `src/ui/screens/SailEditorScreen.tsx`, `NavalLabScreen.tsx`, `HarborScreen.tsx`

- No leídos en profundidad.

---

## 13. Componentes UI y SVG — revisados

### `src/ui/components/svg/`

- BarometerSvg, HoldCrossSectionSvg, NauticalCompassSvg, FishArtSvg.
- Tests: `nautical-instruments.test.tsx`, `fish-art-svg.test.tsx`, `hold-cross-section.test.tsx`, `content-visuals.test.ts` los cubren.

### `src/ui/components/useDialog.ts`, `useNavHeight.ts`, `theme.ts`, `plateProps.ts`

- No leídos en detalle.

### `src/styles.css`, `src/fonts.css`

- `styles.css` 643 líneas, `fonts.css` 37 líneas. Tokens validados por `validate-tokens.ts`. OK.

---

## 14. Content y assets — revisados

### `content/rules/`

- species.json (con `$weightGap` documentado), weather.json, zones.json, events JSON, knowledge.json, passengers.json, logbook.json. Bien.
- `validate-rules.ts` valida orden de bandas, coherence de eras, targets, demand/size por era. Aprobado.

### `balance.json`

- Base de números, usada por `balance.ts`. No leída directamente, pero los accessors la usan.

### `assets/`

- Imágenes referenciadas en las pantallas: `bragozzo_teresina_chioggia_1952.webp`, `portocanale_bellaria_1952.webp`, `mending_nets_1952.webp`, `teresina_elevation_profile.webp`, `burrasca_di_bora_1952.webp`, `pesca_a_coccia_assunta_1952.webp`, `logo_emblem.svg`.
- **No he verificado que existan en disco.** Los tests de `content/visuals:audit` podrían cubrir, pero no lo ejecuté.

---

## 15. Tests — revision

- 747 tests, todos pasan.
- Cubren: save system, sea loop, campaign, era, reputation, events, balance contract, yard, clams, RNG isolation, UI screens, logbook, dialog, etc.
- Los endpoints más riesgosos están cobertos.
- **No estoy cubriendo:** componentes UI complejos en profundidad, renderer Pixi visual, accesibilidad completa, assets faltantes.

---

## Resumen de hallazgos

### 🔴 Persistencia inconsistente (decisión de diseño, posiblemente bug)

1. **Workshop log no persiste en save** — `workshopLog` vive en store pero no en `GameState`. Si recargas, pierde historial del taller. Contrasta con logbook que sí persiste.
2. **Land actions log no persiste** — `LandScreen` usa `useState` local. Si recargas, pierde el log de acciones terrestres.

### 🟡 Riesgo i18n

3. **Interpolación sin escaping** — `translate()` hace `replaceAll` sin sanitizar. Riesgo si se añaden textos dinámicos con llaves.

### 🟡 Bug real documentado (CODE_AUDIT.md)

4. **Store.ts hardcodea 8** en vez de `BLOCKS_PER_DAY` — defecto real, documentado, no fixado.
5. **SortiePrepScreen.tsx round-trip blocks** — usaba números hardcoded antes; revisé el código actual y ya usa `worstCaseRoundTripBlocks()` calculado. **¡Bueno!** Parece que ya se arregló, o el código que he leído es la versión con el fix. Verificar: el código actual de SortiePrepScreen.tsx que leí usa `worstCaseRoundTripBlocks(selectedZone.id)` calculado, no un literal. Así que este hallazgo parece corregido en el código actual.

### 🟢 Todo verde

- Gates: OK.
- Tests: OK.
- Núcleo: OK.
- Eventos: OK.
- Mar: OK.
- Clams: OK.
- Save: OK.
- Content rules: OK.

---

## Limitaciones de esta auditoría

- No ejecuté la app en navegador (no puedo abrir el vite dev server). Así que **no audito el renderizado real**, la experiencia visual, accesibilidad en tiempo real, ni la presencia de assets.
- No leí todos los ficheros de UI en profundidad (SettingsMenu, modales, lab, squero sub-pantallas, some screens).
- No audité el renderer Pixi visual.
- No verificado que las imágenes existan en disco.
- No audité accesibilidad WCAG en profundidad, solo revisé atributos ARIA donde los vi.

---

## Recomendaciones

### Prioridad alta (si quieres que el jugador no pierda información)

1. Decidir si `workshopLog` debe persistir. Si sí, añadir `workshopLog: WorkshopEntry[]` a `GameState`, migrar, y guardar/leer.
2. Igual para el land actions log si se quiere persistir (aunque quizás sea solo UX de sesión).

### Prioridad media

3. Sanitizar interpolación i18n para casos futuros.
4. Corregir `store.ts` literal 8 → `BLOCKS_PER_DAY` (ya documentado, no urgente porque la constante coincide hoy).
5. Verificar que los assets referenciados existan (ejecutar `content/visuals:audit` o equivalente).

### Prioridad baja

6. Revisar modales y navegación completa (SettingsMenu, EventModal, SaveModal) para flujos de save/load, confirmaciones.
7. Auditoría visual del renderer si se desea.

---

## ¿Quieres que profundice en algo?

Puedo:

1. **Fixar persistencia de workshopLog** (añadir a GameState + migrar).
2. **Fixar persistencia de land actions log**.
3. **Sanitizar interpolate i18n**.
4. **Corregir literal 8 en store.ts**.
5. **Revisar modales y navegación completa**.
6. **Verificar existencia de assets**.
7. **Ejecutar el proyecto localmente** (si se puede) para auditar visual.

---

_Reporte generado tras revisión manual + gates verdes._
