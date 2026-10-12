# Auditoría de Teresina — sección por sección (2026-10-12)

**Alcance:** `src/` completo (core, app/store+save, i18n, render, ui), `tools/`, `tests/`, `content/`, `balance.json`, config de build.
**Método:** lectura manual archivo por archivo + ejecución real de los gates (`typecheck`, `lint`, `test`, `content:check`) sobre el árbol actual (working tree limpio), búsqueda dirigida de patrones de riesgo y verificación de assets en disco.
**Estado del árbol:** `git status` limpio, rama `main`.

> Nota: el reporte previo [AUDITORIA_COMPLETA_FALLAS_GATES_2026-10-11.md](AUDITORIA_COMPLETA_FALLAS_GATES_2026-10-11.md) describía un branch a medio aplicar con los gates rojos. Ese estado **ya no existe**: hoy los cuatro gates pasan. Este documento refleja el árbol real de hoy.

---

## 0. Gates automáticos — todo verde

| Gate                  | Comando                 | Resultado                                          |
| --------------------- | ----------------------- | -------------------------------------------------- |
| Typecheck             | `npm run typecheck`     | ✅ 0 errores (strict + `noUncheckedIndexedAccess`) |
| Lint + formato        | `npm run lint`          | ✅ eslint + prettier OK                            |
| Tests                 | `npm test`              | ✅ **56 archivos, 800 tests** pasan                |
| Contenido/arte/tokens | `npm run content:check` | ✅ ok (con warnings, ver §9)                       |

No quedan tests `.skip`/`.only`. Hay reglas de lint propias para no-determinismo (`tools/eslint/no-nondeterminism.js`) y no-generación-de-texto (`tools/eslint/no-generated-text.js`), lo que es una señal de disciplina poco habitual.

---

## 1. Resumen ejecutivo de hallazgos

| # | Hallazgo | Severidad | Estado |
| --- | ---------------------------------------------------------------------------------------------------------------- | ----------------------- | -------- || 1 | **Osteria: confunde Liras con monedas (1:1)** — premia y cobra contra `game.cash` (monedas) con etiqueta "L." | 🔴 Alta (bug funcional) | ✅ Resuelto (monedas) | | 2 | **El render Pixi está muerto**: `PixiStage` no se monta en ninguna pantalla; ~1.000 líneas + `pixi.js` sin usar | 🔴 Alta (funcional/deuda) | ✅ Resuelto (eliminado) |
| 3 | **NavalLab: años de era inventados y solapados** (e3 `1966–2003`, e4 `1975–2003`) que contradicen `balance.json` | 🟠 Media | ✅ Resuelto (derivado de `balance.json`) |
| 4 | **i18n incompleto**: textos fijos en italiano en Squero, Osteria y NavalLab; sufijos de moneda `M.`/`L.` fijos | 🟠 Media | ✅ Resuelto (catálogos + guarda) |
| 5 | **Semántica de moneda caótica** en toda la UI (coins / M. / L.), con etiquetas incorrectas en varias pantallas | 🟠 Media | ✅ Resuelto (monedas) |
| 6 | `src/core/harbor/familyLife.ts`: módulo muerto cuyas constantes contradicen al store | 🟡 Baja | ✅ Resuelto (eliminado) |
| 7 | Módulos de juego muertos: `factionContracts`, `tavern/tournament`, `tavern/opponents` (solo usados por tests) | 🟡 Baja | ✅ Resuelto (eliminados) |
| 8 | `EventModal` "pass" resuelve `choices[0]` (la opción que no se puede pagar) y consume el evento sin efecto | 🟡 Baja | ✅ Resuelto (`skipEvent`) |
| 9 | `dateFallsOn` ignora `dayOfMonth`: festivales de fecha real disparan cualquier día del mes | 🟡 Baja | ✅ Resuelto (día del mes) |
| 10 | Números mágicos duplicados (defaults de condición, `LIRE_PER_COIN`, coste motor 180/25) | 🟡 Baja | ✅ Resuelto |
| 11 | `PixiStage`: reconstruye toda la escena cada frame (churn de GC/WebGL) y ternario sin sentido | 🟡 Baja | ✅ Resuelto (subsistema eliminado, §7) |
| 12 | `index.html` fija `lang="en"`; primer paint siempre en inglés | 🟢 Menor | Conocido |
| 13 | `TitleScreen` llama `getSlotMetas()` (parsea todos los saves) en cada render | 🟢 Menor | ✅ Resuelto (memoizado) |
| 14 | NavalLab "Lanzar era" reinicia la partida entera (acción destructiva) tras un `confirm` | 🟢 Menor/diseño | ✅ Resuelto (aviso en 2 pasos) |

### Segunda pasada de corrección (2026-10-12)

- **#3 NavalLab:** los rangos de era se derivan de `balance.json` con `eraStartYear`/`eraEndYear` (`eraPeriod`), así que e3/e4 ya no se solapan ni inventan años. Cubierto por [tests/unit/naval-lab.test.tsx](tests/unit/naval-lab.test.tsx): las etiquetas renderizadas contienen el span que da `balance.json` y ninguna era abre antes de que cierre la anterior.
- **#14 NavalLab "Lanzar era":** ya no reinicia la partida de un clic detrás de un diálogo nativo. El botón solo arma un aviso en la tarjeta que nombra la partida que se pierde (era actual, año) y la era que la sustituye, y el reinicio exige un segundo clic en una acción marcada como peligrosa, con cancelar al lado; cambiar de era desarma el aviso. La copia sustituye la vaga `resetConfirm` por `resetWarningTitle`/`resetWarningBody`/`resetConfirmBtn`/`resetCancelBtn` en EN/IT/ES. Cubierto por el mismo test, que comprueba que un clic no toca la partida, que cancelar la conserva y que solo la confirmación la reinicia.
- **#4 i18n:** los textos fijos de [SqueroDiagnostics.tsx](src/ui/screens/squero/SqueroDiagnostics.tsx) (+ comentarios de sección), [SqueroBlueprint.tsx](src/ui/screens/squero/SqueroBlueprint.tsx), [TeresinaBoatSvg.tsx](src/ui/screens/squero/TeresinaBoatSvg.tsx) (cartela técnica, anotaciones y `aria-label`), [OsteriaModal.tsx](src/ui/components/OsteriaModal.tsx) y las etiquetas de `specs` de [NavalLabScreen.tsx](src/ui/screens/NavalLabScreen.tsx) se movieron a los catálogos (EN/IT/ES) y al tipo `TranslationDictionary`. Las claves de `squero.blueprint` que ya existían y no se usaban ahora sí se consumen. Nuevos espacios `osteria` (23 claves) y claves de cartela/sumario de velas en `squero.blueprint`. Guarda doble en [tests/unit/i18n-screens.test.tsx](tests/unit/i18n-screens.test.tsx): renderiza las cuatro vistas en inglés (falla si reaparece un literal o un sufijo `L.`/`M.`) **y** escanea el código de las seis fuentes que pintan copia de estas pantallas, con autocomprobación de que el escáner sí detecta italiano en código e ignora comentarios.
- **#5 monedas:** [LogbookFishCollection.tsx](src/ui/screens/logbook/LogbookFishCollection.tsx) rotulaba monedas como `L.`; `marketQuotes.ts` renombró `basePriceLiras`/`todayPriceLiras`/`ice|saltCostLiras` a `*Coins` y el boletín y sus cabeceras hablan de monedas/kg; `SqueroBlueprint` ya no rotula la valoración como `L.`; los `M.` de `SqueroDiagnostics`/`SqueroWorkshopLog` pasan a `strings.common.coins`, y los de `eventTexts.ts` a la palabra completa por idioma.
- **#6/#7 módulos muertos:** eliminados `harbor/familyLife.ts`, `contracts/factionContracts.ts`, `tavern/tournament.ts`, `tavern/opponents.ts` (y sus tests acoplados).
- **#8 `EventModal` pass:** nueva `skipEvent(state, event)` en [engine.ts](src/core/events/engine.ts) que registra la ocurrencia sin resolver ninguna opción ni aplicar efectos.
- **#9 `dateFallsOn`:** ahora honra `dayOfMonth` repartiendo el mes real (1–30) entre los días jugables de la ventana de mes, con el último día alcanzando el 30.
- **#10 números mágicos:** defaults de condición centralizados; coste de mantenimiento del motor y coste de instalación leídos de la misma cita/`balance.json` (`ENGINE.installCost`).
- **#13 `getSlotMetas`:** memoizado en [TitleScreen.tsx](src/ui/screens/TitleScreen.tsx).
- **Límite conocido que queda:** las etiquetas de araldica de [heraldic.tsx](src/ui/screens/squero/heraldic.tsx) (`HERALDIC_PALETTE`, `HERALDIC_EMBLEMS`, `HERALDIC_PATTERNS`, presets, `sailColorLabel`, `sailSymbolLabel`) siguen siendo literales del módulo — y por tanto italianos en cualquier idioma — y alimentan el chip de [SqueroBlueprint.tsx](src/ui/screens/squero/SqueroBlueprint.tsx) y el editor de velas. Migrarlas es la siguiente tarea natural de i18n; el escáner cubre los literales de esos `.tsx`, pero no puede leer los nombres de color y emblema que `heraldic.tsx` inyecta en el chip del blueprint.

### Tercera pasada: contenido narrativo (2026-10-12)

Los textos que vivían en `core`/`app` y se pintaban en pantalla se movieron a los catálogos, y el registro del squero dejó de guardar prosa:

- **Rumores de la osteria:** [rumors.ts](src/core/tavern/rumors.ts) ya no contiene los textos. `TavernRumor` expone `textKey` (`osteria.rumors.<categoría>_<índice>`) y el `id` pasa a ser el del texto, no el de la visita, así que desbloquear un rumor no puede desbloquear otro. [OsteriaModal.tsx](src/ui/components/OsteriaModal.tsx) los resuelve al dibujarlos. 9 textos nuevos × 3 idiomas.
- **Registro del squero:** [WorkshopEntry](src/core/types.ts#L760) ya no tiene `date`/`place`/`text` sino `textKey`/`params`/`placeKey` y la fecha jugable (`season`/`year`), y `squero.workshop`/`squero.yards` cubren las 9 líneas y los 4 talleres. Los 7 puntos de escritura del store y las 2 entradas del prólogo se convirtieron. **La consecuencia de diseño:** antes la fecha se guardaba como `` `${season} ${year}` `` con la estación en crudo y sin traducir (`spring 1948`); ahora la etiqueta se construye desde el catálogo, así que las dos entradas del prólogo pasan de `Aprile 1948`/`Ottobre 1952` a la estación de la campaña (primavera 1948, otoño 1952) y el registro se lee en el idioma activo en vez de congelarse en el que se escribió. La tarifa de repintado ya no se repite en prosa: la muestra el chip `costCoins`.
- **Migración de guardado v3:** un registro v2 era prosa sin clave detrás, así que no se puede traducir _desde_ nada. [migrations.ts](src/app/save/migrations.ts) mueve `date`/`place`/`text` a `legacy` tal cual, [types.ts](src/app/save/types.ts) sube `CURRENT_SAVE_VERSION` a 3 y una entrada que ya trae clave o `legacy` se deja intacta (seguro sobre un guardado a medio migrar). [formatWorkshopEntry](src/i18n/index.ts) devuelve la historia antigua como está en lugar de perderla.
- **Guarda:** [narrative-localization.test.ts](tests/unit/narrative-localization.test.ts) conduce los productores reales (9 rumores por temporada×era; los 7 caminos del squero + el prólogo) y resuelve cada clave **contra cada catálogo directamente**, no vía `translate`, porque el respaldo a inglés no distingue una línea española ausente de una traducida. Además recorre los espacios `squero.workshop`, `squero.yards` y `osteria.rumors` completos, que es lo que hace fallar una traducción borrada de un idioma aunque ningún productor la escriba hoy. Comprobado por mutación: vaciar `osteria.rumors.market_2` (ES) y `squero.workshop.ordinaryRepair` (IT) produce 3 fallos con el mensaje exacto.

Verificado tras esta pasada: `npm run typecheck` (0), `npm run lint` (eslint + prettier ok) y `npm test` (58 archivos, 817 tests).

---

## 2. Configuración y puerta de entrada

- [package.json](package.json), [tsconfig.json](tsconfig.json), [vite.config.ts](vite.config.ts), [postcss.config.js](postcss.config.js), [index.html](index.html): coherentes. `strict` + `noUncheckedIndexedAccess`, targets es2022, alias `@`.
- **Hallazgo 2 (raíz):** el comentario de [vite.config.ts](vite.config.ts) afirma que "PixiJS is loaded per-era as a dynamic import from the scene component". **No existe tal import dinámico ni tal componente de escena montado** (ver §7). El import de pixi en [PixiStage.tsx](src/render/pixi/PixiStage.tsx) es estático y el módulo no se importa desde la app.
- **Hallazgo 12:** [index.html](index.html) sirve `<html lang="en">`; se corrige tras hidratar con `useDocumentLang` ([src/i18n/index.ts](src/i18n/index.ts)). Falso para lectores de pantalla antes del hydrate.
- Assets: verifiqué en disco las 18 imágenes `.webp` referenciadas por las pantallas — **todas existen** (`public/assets/illustrations/`, 19 archivos con `logo_emblem.svg`). Sin imágenes rotas.

---

## 3. i18n

- [src/i18n/index.ts](src/i18n/index.ts): `translate()` ya usa el esquema `%{key}` (el frente i18n del reporte previo quedó resuelto). `resolvePath`, fallback a EN, `formatLogEvent` exhaustivo: correcto.
- **Hallazgo 4 — textos sin traducir (hardcode italiano) en pantallas con selector EN/IT/ES:**
  - [SqueroDiagnostics.tsx](src/ui/screens/squero/SqueroDiagnostics.tsx): títulos ("Scafo in Rovere & Fasciame", "Vele al Terzo", "Manovre, Timone & Sartie", "Attrezzi & Rete da Pesca"), subtítulos, y notas dinámicas ("Usura: +1.2%/uscita", "Nessuno strappo", "Tensione salda", "Compromessa: richiede sostituzione", `{gearCond < 62 ? … }`). Además sufijos de moneda fijos `M.` y `gg`.
  - [SqueroBlueprint.tsx](src/ui/screens/squero/SqueroBlueprint.tsx): `PINS`, `PIN_DETAILS`, "Scafo Legno", "Barometro di Cantiere", "Valore: … L.", "Rischio: Minimo/Attenzione", "Perizia di Bottega".
  - [OsteriaModal.tsx](src/ui/components/OsteriaModal.tsx): **todo el modal** ("Voci di Banchina", "Tavolo di Briscola", "Offri Vino", "Esci dall'Osteria", "Gioca un'altra mano", "Il vecchio patrón intasca…"). No usa `useTranslation`.
  - [SeaTableScreen.tsx](src/ui/screens/SeaTableScreen.tsx): etiquetas de `DEPTH_OPTIONS`/`HEADING_OPTIONS`/`TRIM_OPTIONS` en italiano (hoy inertes porque se renderiza `strings.sea.*[id]`, pero son deuda).
  - [NavalLabScreen.tsx](src/ui/screens/NavalLabScreen.tsx): `specs` con claves fijas `'Propulsione'`, `'Velocità'`, `'Stiva'`, `'Equipaggio'`, `'Carburante'`, `'Autonomia'`.
- Consecuencia: la app promete 3 idiomas, pero varias secciones nunca traducen. El `i18n.test.ts` pasa porque solo valida catálogos, no el uso.

---

## 4. Store y sistema de guardado

[src/app/store.ts](src/app/store.ts) + [src/app/save/](src/app/save/). Bien resuelto el frente de persistencia (workshopLog/landLog viven en `GameState` y migran v2). Hallazgos:

- **Hallazgo 6:** `restFamily` (+5 moral), `mendGear` (+15 gear), `visitFamily` (+1 rep) son los efectos reales, pero [familyLife.ts](src/core/harbor/familyLife.ts) define `MEAL_MORALE_BOOST=6`, `MENDING_GEAR_BOOST=12`, `COMMUNITY_REP_BOOST=2` y `getFamilyResult()` que **nadie usa**. Dos fuentes de verdad contradictorias para las mismas acciones de tierra.
- **Hallazgo 10:** `repairPart` usa defaults mágicos `?? 92 / ?? 90 / ?? 85 / ?? 88` ([store.ts](src/app/store.ts) ~L497-500) y `mendGear` `?? 88`, duplicando los `DEFAULT_HULL…` de [SqueroScreen.tsx](src/ui/screens/SqueroScreen.tsx#L37-L40) y el `gearCond = 88` de [SqueroDiagnostics.tsx](src/ui/screens/squero/SqueroDiagnostics.tsx). Un cambio de balance puede dejar las tres copias desincronizadas.
- `updateSailDesign` hace `cashAfter = Math.max(0, cash - cost)` ([store.ts](src/app/store.ts) ~L965): si el coste excediera el efectivo, **cobraría todo el efectivo y aplicaría la vela igualmente**. Hoy está protegido por el guard `canAfford` de [SailEditorScreen.tsx](src/ui/screens/SailEditorScreen.tsx), pero es una defensa frágil (el clamp oculta un fallo de fondos en vez de rechazarlo).
- `loadGame` resetea `landActionsLeft` a `LAND_ACTIONS_MAX` aunque la partida guardada sea de fase `land`: menor, cambia el presupuesto de acciones al cargar.
- `seedPrologueWorkshopLog` inyecta entradas fechadas 1948/1952 con independencia de la era/seed (cosmético).

---

## 5. Núcleo (core)

Calidad muy alta, con comentarios de trazabilidad a la guía y a `BALANCE_LOG.md`. Los tests de núcleo son densos (campaign, sea-loop, reputation, yard, clam, era, events). Hallazgos no cubiertos por tests:

- **Hallazgo 9:** [events/engine.ts:214](src/core/events/engine.ts#L214) `dateFallsOn(date, month, _dayOfMonth)` **ignora el día del mes** (`_dayOfMonth` sin usar). El disparador declara `month`+`dayOfMonth`, pero un festival "9 de febrero" salta en cualquier día jugable mapeado a febrero. Nombre y datos prometen precisión que el código no da.
- **Hallazgo 7:** módulos de juego sin cablear a la UI:
  - [factionContracts.ts](src/core/contracts/factionContracts.ts) — solo lo usa su test.
  - [tavern/tournament.ts](src/core/tavern/tournament.ts) — solo test.
  - [tavern/opponents.ts](src/core/tavern/opponents.ts) — solo test; además sus `barkWin/barkLose` están **en español** con nombres italianos (inconsistente). `OsteriaModal` usa manos fijas, no `chooseCard`.
- Nota menor: `marketQuotes.ts` deriva `basePriceLiras = spec.baseValue`, donde `baseValue` es un valor en **monedas** (§5.6), rotulado como Liras → misma familia de error que el hallazgo 1/5.
- `resolverTrick` de briscola y la lógica de temporada/rng/fleet/policy se ven correctos y están testeados.

---

## 6. Pantallas

- [DawnScreen](src/ui/screens/DawnScreen.tsx), [NightScreen](src/ui/screens/NightScreen.tsx), [MarketScreen](src/ui/screens/MarketScreen.tsx): correctas. En MarketScreen el pie de "gross proceeds" muestra `game.cash` (tesorería), no el bruto de la venta: etiqueta imprecisa.
- [SettlementScreen.tsx](src/ui/screens/SettlementScreen.tsx): reconstruye `grossRevenue = net + livingPaid + notesPaid` (aproximación, ignora intereses) y lo muestra con sufijo fijo `M`. Mezcla unidades.
- [LandScreen.tsx](src/ui/screens/LandScreen.tsx): usa `game.landLog` persistente (bien). Detalle: `{landActionsLeft} / 3 {strings.land.actionsLogTitle}` reutiliza el título "registro de acciones" como etiqueta del contador.
- [TitleScreen.tsx](src/ui/screens/TitleScreen.tsx): **Hallazgo 13** — `const metas = getSlotMetas()` en el cuerpo del render parsea **todos** los saves (localStorage + JSON) en cada render, no memoizado.
- [NavalLabScreen.tsx](src/ui/screens/NavalLabScreen.tsx): **Hallazgo 3** — `ERAS_META` (`1948–1954`, `1955–1965`, `1966–2003`, `1975–2003`) contradice las eras reales de `balance.json` (`e1 1948/1952/1956`, `e2 1959/1963/1966`, `e3 1972/1976/1980`, `e4 1983/1986/1989`) y solapa e3/e4 hasta 2003. Además:
  - **Hallazgo 14** — "Lanzar era" llama `initGame(seed, era)`, que **descarta la partida en curso** creando una campaña nueva, solo con `window.confirm`.
  - Todo el "simulador hidrodinámico" (`speedCalc`, `driftAngleDeg`, `safetyScore`, `thrustText`, `NET_YIELD`) son números inventados no conectados al core; es decorativo.
  - Selector raro: `useGameStore((s) => (s.game ? s.initGame : () => {}))`.
- [SqueroDiagnostics.tsx](src/ui/screens/squero/SqueroDiagnostics.tsx): botón de mantenimiento de motor llama `handleAction('engine', …, 25)` → `applySqueroWork({component:'engine'})`, mientras la etiqueta dice "(25 M.)" fija (el precio real lo recalcula el store). La instalación muestra "(180 M.)" fijo en vez de `ENGINE.installCost`.
- [SeaTableScreen.tsx](src/ui/screens/SeaTableScreen.tsx): el control de **profundidad de red** (`trawlDepth`) solo alimenta el resumen visual; `HAUL`/`SELECT_CATCH` no lo reciben, así que **no afecta a la simulación**. Control cosmético que parece mecánico.
- [SqueroBlueprint.tsx](src/ui/screens/squero/SqueroBlueprint.tsx): `shipValuation` ("L.") es una fórmula propia (500 + 400·…) sin relación con la economía.

---

## 7. Render Pixi — subsistema muerto (hallazgo 2)

> **RESUELTO (2026-10-12).** Se eliminó el subsistema completo `src/render/` (7 archivos), la dependencia `pixi.js` de `package.json` y los tests acoplados al renderer; se corrigió el comentario de `vite.config.ts`. Verificado con `typecheck`, `lint` (prettier incluido), `test` (799 pasan) y `npm run build`. La descripción siguiente se conserva como registro del hallazgo.

- [PixiStage.tsx](src/render/pixi/PixiStage.tsx) define el componente `PixiStage`, pero **ninguna pantalla ni componente lo importa**. Tampoco [HarborScene.ts](src/render/pixi/HarborScene.ts), [WeatherFx.ts](src/render/pixi/WeatherFx.ts) ni [EraColorMatrix.ts](src/render/pixi/EraColorMatrix.ts) se usan en la app (solo `BoatRenderer`/`SailRenderer`/`palette` aparecen en tests).
- Efecto neto: la app **no tiene render animado**; el "14-layer boat renderer" y la escena de puerto nunca se ven en juego. `pixi.js` no llega al bundle (nada lo importa), contradiciendo el comentario de `vite.config.ts`.
- **Hallazgo 11:** aun si se montara, `tick()` **destruye y reconstruye** toda la jerarquía de `Graphics`/`Text` cada frame (`removeChildren` + `destroy` + recrear `HarborScene`/`BoatRenderer`/`WeatherFx`) → churn de GC y re-subida de buffers WebGL a 60 fps.
- Línea [PixiStage.tsx:196](src/render/pixi/PixiStage.tsx#L196): `…contains(app.canvas) ? app.canvas : app.canvas` — ternario con ramas idénticas, lógica muerta.

---

## 8. UI: shell, componentes y modales

- [GameShell](src/ui/components/GameShell.tsx), [TopNav](src/ui/components/TopNav.tsx), [AppFooter](src/ui/components/AppFooter.tsx), [DialogShell](src/ui/components/DialogShell.tsx), [useDialog](src/ui/useDialog.ts), [SaveModal](src/ui/components/SaveModal.tsx), [SettingsMenu](src/ui/components/SettingsMenu.tsx), [theme](src/ui/theme.ts), [useNavHeight](src/ui/useNavHeight.ts): sólidos. `useDialog` hace focus trap, Escape modal-aware y devuelve foco. El botón de borrar de SaveModal **ya tiene texto** (el bug del reporte CSS previo quedó corregido).
- [EventModal.tsx](src/ui/components/EventModal.tsx): **Hallazgo 8** — el botón "pass" aparece cuando ninguna opción es pagable, pero resuelve `event.choices[0]` (la opción carа), y `applyChoice` en [engine.ts](src/core/events/engine.ts) marca el evento como disparado y **retorna sin aplicar efectos** si no hay fondos. Neto: "pasar" consume el evento sin efecto — defendible como "saltar", pero opaco y no lo que el texto sugiere. Además el guard solo mira `cost.cash` (otros costes no deshabilitan).
- `SettingsMenu` no mueve el foco al primer ítem al abrir (mejora a11y ya anotada).
- [OsteriaModal.tsx](src/ui/components/OsteriaModal.tsx): ver hallazgo 1 abajo.

### Hallazgo 1 (detalle) — bug de moneda en la Osteria

> **RESUELTO (2026-10-12).** La Osteria se denomina ahora en monedas: `rumors.ts` expone `costCoins` (se eliminó `costLiras`), y [OsteriaModal.tsx](src/ui/components/OsteriaModal.tsx) usa la unidad localizada `strings.common.coins` y las constantes `WIN_PRIZE_COINS`/`LOSS_STAKE_COINS`. Añadido [tests/unit/tavern-economy.test.tsx](tests/unit/tavern-economy.test.tsx) (precio del fiasco en monedas, deltas de `spendTavern`, y el premio de 50 monedas al ganar al briscola). Verificado con typecheck, lint y 804 tests.

En [OsteriaModal.tsx](src/ui/components/OsteriaModal.tsx):

- `WIN_PRIZE_LIRAS = 50`, `LOSS_STAKE_LIRAS = -20` (L32/L34), y `spendTavern(WIN_PRIZE_LIRAS, …)` en L116 → el store [spendTavern](src/app/store.ts) suma/resta directamente sobre `game.cash`, que está en **monedas**.
- La tirada de rumor cobra `rumor.costLiras` (35, de [rumors.ts](src/core/tavern/rumors.ts)) como monedas (L76), y la UI lo rotula `L.` (L199).
- Pero el resto de la app usa la tasa **1 moneda = 500 Liras** ([TopNav.tsx:18](src/ui/components/TopNav.tsx#L18) `LIRE_PER_COIN = 500`, [LogbookAccounts.tsx:21](src/ui/screens/logbook/LogbookAccounts.tsx#L21)).

Resultado: ganar al briscola paga **50 monedas (=25.000 Liras)** mientras el juego declara 50 "Liras"; y un fiasco cuesta 35 monedas rotuladas como 35 Liras. La Osteria trata Liras = monedas 1:1. O la etiqueta `L.` es errónea (debería ser monedas) o las cantidades lo son. Hay un test que arregló esto mismo en `EventModal` (`ui-audit-fixes.test.tsx`: "renders cost in coins rather than lire L."), pero no se aplicó a la Osteria.

---

## 9. Content y assets

- `content:check` verde con warnings:
  - `harbor backgrounds: 7 en el manifest, §10.5 dice 5`.
  - zonas `largo` y `bed_fondo`: 3 unidades con el peor viento = 12 bloques de una jornada de 8 → **no completables en días duros**.
  - `assets 241 (224 ready, 17 pending)` — 17 assets generativos (clase A) aún por generar; no afectan a las ilustraciones `.webp` usadas (verificadas en disco).
- Las reglas (§14.3 target, era I, eras) se validan y cuadran.

---

## 10. Tests y cobertura

- 803 tests / 56 archivos, sin skips. Cubren núcleo (mar, campaña, era, reputación, yard, clam, eventos, balance), save system, i18n, RNG-aislamiento y varias pantallas UI.
- Huecos de cobertura detectados por esta auditoría: **no hay test que monte `PixiStage`** (por eso el código muerto del §7 pasó desapercibido), ni test de unidades de moneda de la Osteria, ni del `dateFallsOn` con día concreto.

---

## 11. Plan de corrección sugerido (valor/esfuerzo)

1. ~~**Osteria (bug real):** unificar unidades.~~ — **hecho:** denominada en monedas y con test de economía.
2. ~~**Pixi (decisión de producto)**~~ — **hecho:** el subsistema se eliminó y el comentario de `vite.config.ts` se corrigió a la realidad del build.
3. **NavalLab (15 min):** derivar los rangos de era de `balance.json` (ya existe `eraStartYear`/`eraEndYear`) en vez de literales, y hacer que "Lanzar era" no destruya la partida sin un aviso claro.
4. **i18n (1-2 h):** mover a catálogos los textos fijos de Squero, Osteria, NavalLab y los sufijos de moneda; añadir un test de "no quedan literales italianos en tsx".
5. **Limpiar duplicados (30 min):** `LIRE_PER_COIN`, defaults de condición, y precios de motor/instalación leídos de `balance.json`; borrar/derivar `familyLife.ts` y los módulos muertos de contratos/tavern o cablearlos.
6. **Menores:** `dateFallsOn` con día real, memoizar `getSlotMetas`, endurecer `updateSailDesign` para rechazar fondos insuficientes.

---

## 12. Limitaciones de esta auditoría

- No ejecuté la app en un navegador real (sin build/dev server): no audité experiencia visual, animaciones ni accesibilidad en vivo. El hallazgo de Pixi se basa en el grafo de imports, no en observación en pantalla.
- No leí íntegramente los JSON de contenido ni `i18n/eventTexts.ts` línea a línea; me apoyé en los gates y en muestras.
- Los "números inventados" de NavalLab y de la valoración del Squero se reportan como desconexión del core, no como incumplimiento de una regla concreta de la guía (no verifiqué si la guía los exige).

---

_Reporte generado tras lectura manual sección por sección + ejecución real de typecheck/lint/test/content:check sobre el working tree actual._

---

## 13. Cuarta pasada — recorrido de la jornada en los tres idiomas

**Qué se añadió.** [tests/unit/phase-language-walk.test.tsx](tests/unit/phase-language-walk.test.tsx) monta `App` una vez y conduce el bucle real por el store — amanecer, preparación, mar, mercado, noche, día a tierra, noche y liquidación de temporada — en EN, IT y ES. En cada fase lee lo que hay en pantalla y falla si una línea de esa fase no está en el idioma activo o si sigue apareciendo su texto en otro idioma. [tests/helpers/catalog.ts](tests/helpers/catalog.ts) da la lectura directa de catálogo (sin el respaldo a inglés de `translate`), que es lo que permite distinguir «falta la traducción» de «se tradujo».

**Por qué compara nodos de texto y no la pantalla entera.** El primer intento buscaba la traducción extranjera como subcadena del `textContent` completo y daba un falso positivo real: EN `Quay (Banchina)` contiene la línea italiana `Banchina`, y el guarda lo leía como fuga. Ahora se recorren los nodos de texto uno a uno (saltando los `aria-hidden`, que son las ligaduras de los iconos), de modo que una línea está en el idioma equivocado solo cuando el nodo mismo lo está. El test se autocomprueba: un sondeo cuyas tres traducciones coincidan falla en vez de pasar en silencio.

**Verificado por mutación, no por confianza.** Se sustituyó el texto de cada fase por un literal italiano en el tsx (mercado, preparación, noche y liquidación, una pasada por fase) y el recorrido falló con el mensaje esperado en cada caso — p. ej. `night.sleepBtn still shows its it text: "Dormi fino alla Prossima Alba"` —; los archivos se restauraron y `git diff` quedó vacío.

**Bug real encontrado por la guarda (corregido).** [DawnScreen.tsx](src/ui/screens/DawnScreen.tsx#L59-L77) indexaba las tres cartas de previsión por `cardId` y decidía si estaban boca arriba con `forecast.revealed.includes(cardId)`. El mazo del día reparte catorce cartas con reemplazo, así que la misma carta puede salir dos veces: React avisaba de claves duplicadas (`scirocco_2`, `bonaccia`) y, peor, la copia que debía quedar boca abajo se pintaba boca arriba cuando su gemela estaba revelada. Ahora la carta se identifica por su hueco (`revealedAt.includes(cardIndex)`), que es exactamente para lo que existe `revealedAt` según su comentario en [weather.ts](src/core/sea/weather.ts#L115-L127). El aviso de React desapareció del recorrido.

**Estado de los gates tras el cambio.** `npm run typecheck` 0 errores · `npm run lint` (eslint + prettier) limpio · `npm test -- --run` 59 archivos, **819 tests**, ninguno falló ni quedó sin ejecutar.

**Límite que queda.** El recorrido usa un sondeo por fase (las líneas que esa pantalla dibuja siempre), no todas las cadenas de la pantalla: una línea que solo aparece en una rama concreta —el desglose de venta del mercado, los diálogos de evento— sigue cubierta solo por los tests por pantalla, no por este.

---

## 14. Quinta pasada — un solo patrón de confirmación destructiva

**Qué era el problema.** Había dos maneras de confirmar algo irreversible y ninguna era la misma. `SaveModal` borraba una ranura con `window.confirm`: un diálogo que el navegador puede suprimir —y entonces el primer clic ya destruye—, que no puede nombrar lo que se pierde y que no lleva nada del tema. `NavalLabScreen` tenía su propia confirmación en dos pasos escrita a mano dentro del componente (estado `confirmingLaunch` + tarjeta de aviso), con etiquetas propias.

**El patrón.** [DangerConfirm.tsx](src/ui/components/DangerConfirm.tsx) es ahora el único sitio donde vive esto. El primer clic solo arma el aviso; la acción necesita un segundo clic en un botón de peligro dentro del panel. El panel ocupa el lugar del disparador, así que el aviso se lee donde vive la acción. Dos gestos hacen que el segundo paso sea deliberado y no reflejo: el foco se mueve a la acción segura al abrirse el panel, y Escape lo desarma devolviendo el foco al disparador. `armed` lo posee quien lo usa, porque un aviso armado para un objetivo no debe seguir armado cuando el objetivo cambia: en el Naval Lab al cambiar de época, y en el modal al tocar cualquier otra acción de esa ranura o al cerrarlo.

**Verificado en la app, no solo en los tests.** Con `npm run dev` en http://127.0.0.1:5199/: en el modal, `Delete` de la ranura 1 muestra el aviso que nombra la ranura («The voyage kept in Slot 1 is erased for good…»), el panel se coloca en su propia línea dentro de la fila de botones (ancho 428 = ancho de la fila, sin desbordar) con el foco en `Cancel`; el segundo clic borra la ranura de verdad («Slot 1 / Empty Slot») y el panel desaparece. En el Naval Lab, el disparador sigue siendo `btn-primary btn-block` como antes, el aviso confirma en `btn-danger btn-sm` con el foco en «Keep playing», y Escape desarma devolviendo el foco al disparador con la campaña intacta. Sin errores ni avisos en consola.

**Gates.** `typecheck` 0 errores · `lint` limpio · `npm test -- --run` 60 archivos, **824 tests** · `content:check` con los 2 avisos de zonas que ya venían de antes. El test nuevo ([danger-confirm.test.tsx](tests/unit/danger-confirm.test.tsx)) cubre el patrón (dos pasos, foco en la acción segura, Escape y cancelar devolviendo el foco) y los dos consumidores, con un espía sobre `window.confirm` que falla si algún consumidor vuelve a usarlo. Verificado por mutación: hacer que el disparador ejecute la acción hace fallar 4 tests, y devolver `window.confirm` al borrado hace fallar el suyo; los archivos se restauraron.

**Nota de estilo.** `Button` pasó a `forwardRef` para poder devolver el foco al disparador cuando el panel se cierra; el patrón no podía hacerlo de otra forma sin consultar el DOM a mano.
