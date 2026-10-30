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

### Cuarta pasada: mensajes del store y memorias de la bitácora (2026-10-12)

Los resultados que devuelven las acciones del store dejaron de ser prosa y las memorias del cuaderno de bitácora dejaron de estar fijas en inglés:

- **Resultados del store:** cada acción devuelve ahora un `ActionOutcome` (`messageKey` + `params`) en vez de una frase; `formatOutcome` ([src/i18n/index.ts](src/i18n/index.ts)) lo resuelve al dibujarlo, y un token como `traditional`/`quick` se traduce en el catálogo (`squero.workModes`), no en la acción.
- **Memorias del cuaderno de bitácora:** las 48 plantillas `log.*` vivían solo en [logbook.json](content/rules/logbook.json) en inglés, así que una memoria nacía congelada en ese idioma. Ahora viven en `logbook.templates` (EN/IT/ES) y [formatLogEntry](src/i18n/index.ts) las resuelve en el idioma activo; una reflexión escrita por el jugador es prosa y se devuelve tal cual. [LogbookChronicle.tsx](src/ui/screens/logbook/LogbookChronicle.tsx) ya no lee el JSON inglés.
- **Guarda ampliada:** [narrative-localization.test.tsx](tests/unit/narrative-localization.test.tsx) recorre ahora las 48 plantillas contra los tres catálogos (presente, no vacía y distinta por idioma — con `log.event.generic` exento, porque es `%{date}. %{text}` y no tiene palabra que traducir), conduce los productores reales de la crónica (nota pagada, reflexión, préstamo de Tonino en ambos sentidos y el ascenso a capitana) y dibuja una memoria en cada idioma comprobando que no queda la copia de otro. Comprobado por mutación: vaciar `log.bepi.sortie.poor` (ES) falla con el mensaje exacto.

Verificado tras esta pasada: `npm run typecheck` (0), `npm run lint` (eslint + prettier ok), `npm run content:check` (ok) y `npm test` (62 archivos, 869 tests).

### Quinta pasada: heráldica de velas (2026-10-12)

El límite conocido que quedaba señalado más arriba ya está cerrado: [heraldic.tsx](src/ui/screens/squero/heraldic.tsx) era el último módulo que nombraba pigmentos, cargas, patrones y linajes en su propio italiano.

- **Módulo sin prosa:** `HERALDIC_PALETTE`, `HERALDIC_EMBLEMS`, `HERALDIC_PATTERNS` e `HISTORICAL_PRESETS` conservan solo geometría, tokens de color e ids; `sailColorLabel`/`sailSymbolLabel` (que devolvían italiano fijo) se eliminaron. Las palabras viven en `sailEditor.palette`/`emblems`/`patterns`/`presets`, con el tipo en [types.ts](src/i18n/types.ts).
- **Pantallas:** [SqueroBlueprint.tsx](src/ui/screens/squero/SqueroBlueprint.tsx) resuelve el chip de la librea por id desde el catálogo, y [SailEditorScreen.tsx](src/ui/screens/SailEditorScreen.tsx) hace lo mismo con las muestras, los patrones, los emblemas y los presets. Las palabras italianas del borrador (`Ocra Naturale`, etc.) siguen ahí pero solo como traducción italiana.
- **Guarda:** [i18n-screens.test.tsx](tests/unit/i18n-screens.test.tsx) suma el escaneo de `heraldic.tsx` y `SailEditorScreen.tsx` (con tokens nuevos: `Ocra`, `Ruota Solare`, `Fascia`, `Inquartato`, `Monogramma`, `Livrea`), un render en inglés del chip y del estudio, y una comprobación de que cada id tiene entrada no vacía en las tres lenguas y que los nombres de pigmento, carga y patrón difieren entre ellas. Comprobado por mutación: blanquear `palette.lime` (ES) y devolver `'Ocra Naturale'` a `SailEditorScreen.tsx` produce los dos fallos exactos.

Verificado tras esta pasada: `npm run typecheck` (0), `npm run lint` (eslint + prettier ok), `npm run content:check` (ok) y `npm test` (62 archivos, 874 tests).

### Sexta pasada: guarda global del catálogo (2026-10-12)

Las guardas anteriores cubrían el espacio que cada pantalla usa. La nueva [catalog-completeness.test.ts](tests/unit/catalog-completeness.test.ts) recorre el catálogo entero:

- **Presente:** las tres lenguas tienen exactamente las mismas rutas (hoy 1213 hojas cada una), así que una clave añadida a un catálogo y olvidada en otro falla aquí.
- **No vacía:** ninguna hoja es cadena vacía ni espacios.
- **Distinta:** italiano y español deben diferir cada uno del inglés salvo en `SHARED_WITH_ENGLISH` (~50 rutas, agrupadas por motivo: nombres propios y de lugar, códigos y abreviaturas, plantillas que solo son placeholders, y préstamos italianos que el inglés conserva). La lista no puede envejecer en silencio: cada ruta debe ser una hoja real y seguir coincidiendo con el inglés.

La guarda encontró tres fugas reales en el catálogo inglés de `title.eras` (`Era I — Vela`, `Era II — Motore`, `Era IV — Vongolara`, italiano servido como inglés). Se corrigieron a `Sail`/`Engine`/`Clam Dredger`. Comprobado por mutación: copiar una línea inglesa al español y borrar una clave del italiano producen los dos fallos exactos.

Verificado tras esta pasada: `npm run typecheck` (0), `npm run lint` (eslint + prettier ok), `npm run content:check` (ok) y `npm test` (63 archivos, 878 tests).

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

---

## 15. Sexta pasada — el simulador del NavalLab lee el core

**Qué estaba mal.** El «simulador hidrodinámico» corría sobre constantes escritas en la propia pantalla: velocidad máxima por época (5.5 / 7.5 / 9.8 / 10.5 nudos), una escala de viento de 40 nudos, «rendimiento de redes» del 28/92/40 %, un ángulo de abatimiento en grados y una bodega de 32/55/110/160 cajas. El bucle de mar no ha leído nunca un nudo, y sus bodegas son **10 / 12 / 12 / 12** (§5.3.5): la pantalla contradecía al core en el número más visible que mostraba. La copy de las fichas de época ([navalLab.eras](src/i18n/translations/en.ts)) llevaba los mismos inventos al catálogo (nudos, millas, litros/hora, «32 Cajas Sarde»).

**Qué mide el core, en su lugar.** La velocidad no se mide en nudos: §5.3.3 cobra **bloques por unidad de distancia**, §5.1 da ocho bloques al día y §5.3.4 cobra uno por calada. Todo eso está implementado y probado en el core, así que el banco de pruebas ahora informa en esas unidades:

- **Viaje** — `travelCost` por dirección (bora 2 a la ida y 1 a la vuelta), la penalización de fuerza 3, la vela gastada vía `sailPenaltyPer` (y `canSail`: por debajo de 20 no se navega), y la calma bajo vela, que gasta el bloque y no gana terreno.
- **Travesía** — `zoneDistance` × los bloques de cada tramo + recargo de velas: bloques de ida y vuelta contra los 8 del día, lo que queda para pescar y el margen de 3 que guarda la política (`RETURN_RESERVE_BLOCKS`), con aviso cuando no caben los `MIN_FISHING_BLOCKS`.
- **Rendimiento de red** — `haulDrawCount` (extraído del reductor a [catch.ts](src/core/sea/catch.ts) para que la pantalla y la calada real usen **una sola** fórmula): cartas por calada con el desgaste de los aparejos, el bono de pareja y la niebla (`fogPenalty` del propio as de niebla), la bodega real por época y lo que cuesta la carena, y caladas para llenarla. Además, el valor medio de una calada se **mide** tirando 120 veces de la baraja real (`buildCatchDeck` + `drawHaul` + `baseValue`, semilla fija): 12.6 monedas en `sotto_costa`, 23.2 en `largo`, y baja si el banco está esquilmado.
- **Seguridad** — la tensión de `revealCard` contra las reglas de §5.2.4 (burrasca a 10, turbonada a 6), el daño `stormDamage` con su reparto por componente, la cicatriz a partir de 5 en un componente y si una segunda burrasca hundiría el casco real (`shouldSink`). Y la lectura de la flota desde `weatherQuality` / `fleetOutRatio` / `getFleetSignal`, no desde una frase escrita en la pantalla.

**Dónde vive.** [navalLab.ts](src/ui/navalLab.ts) calcula la lectura completa y la pantalla solo la pinta; `allBanks` se exporta desde [sortie.ts](src/core/sea/sortie.ts) para que la vista construya la baraja con el mismo registro que usa la calada, y el `40` literal de `zoneHealth(...) < 40` pasó a ser `LOW_HEALTH_THRESHOLD`.

**Verificado.** [naval-lab-core.test.ts](tests/unit/naval-lab-core.test.ts) (19 tests) contrasta cada cifra con la función del core que la posee y, sobre todo, **mueve las entradas**: motor (quita el recargo de velas, levanta la calma), fuerza 3, velas al 30 %, aparejos al 30 % y a 0, niebla, pareja, bancos pobres, cabos de tensión. [naval-lab.test.tsx](tests/unit/naval-lab.test.tsx) añade que la pantalla pinta exactamente eso — **leyendo fila a fila**, porque varias cifras aparecen dos veces en la pantalla y un `toContain` sobre la tarjeta entera pasaba en verde mientras la fila mostraba otra cosa. Comprobado por mutación: desconectar la aritmética de la travesía en el módulo hace fallar 2 tests, y pintar un literal en la fila hace fallar el suyo; archivos restaurados. En la app real (dev server) el banco muestra «Blocks a unit 2 / 1», «Crossing 3 blocks», «5 / 8», «Cards a haul 3», «Storm damage 20», y en `largo` avisa «leaves fewer than 2 blocks to fish with»; sin nudos en pantalla y sin errores en consola.

**Gates.** `typecheck` 0 errores · `lint` limpio · `npm test -- --run` 61 archivos, **845 tests** · `content:check` en verde. El catálogo de la pantalla y el tipo `navalLab` se limpiaron de las claves inventadas (`propulsionLabel`, `speedLabel`, `crewLabel`, `autonomyLabel`, `thrust*`, `weatherCondition`, `windHeading`, `netEfficiency`, `driftAngle`, `speedCalculated`, `weathers.*` y los campos numéricos de `eras.*`).

**Límite que queda.** El banco lee el estado real de la travesía en curso (motor, condiciones, salud de los bancos) pero la época la toma del selector: es a propósito, para poder comparar épocas, y la pantalla lo dice. `SortiePrepScreen` sigue con su propia cuenta de ida y vuelta y con las distancias escritas a mano (`{ id: 'mezzo', distance: 2 }`), que `ZONES[zone].distance` ya da.

---

## 16. Séptima pasada — el estudio de velas y el plano del squero, dibujados en italiano y español

**Qué estaba a medias.** La guarda de la auditoría #11 demuestra que el estudio y el plano dejaron atrás sus literales italianos: se renderizan en inglés y allí no queda italiano. Pero nada demostraba lo contrario, que **hablan** italiano y español. Y al dibujarlos en esos dos idiomas aparecieron dos fugas que ningún test miraba, porque no venían del catálogo: el estudio imprimía `-2 / staz.` —italiano en pantalla para inglés y español— y el contador de reconocimiento terminaba en `pts`, una abreviatura inglesa dentro del catálogo italiano.

**La guarda.** El bloque nuevo de [i18n-screens.test.tsx](tests/unit/i18n-screens.test.tsx) dibuja las dos pantallas en italiano y español y **lee lo que espera del catálogo del idioma activo**, ruta por ruta: `STUDIO_PATHS` cubre los 26 rótulos del estudio más los cinco pigmentos, diez cargos, siete geometrías y cuatro linajes (nombre y familia) que el catálogo guarda por los ids que expone `heraldic.tsx`; `BLUEPRINT_PATHS` cubre los títulos y etiquetas de los cuatro puntos, la ficha abierta del punto 2, el barómetro y las siete leyendas del plano técnico. `drawnText` recoge los nodos de texto **y** los `aria-label`, `title` y `alt`, que es donde viven los nombres de los pigmentos y los hotspots, y desmonta el árbol antes de devolver el texto, para que una escritura posterior del store no reescriba lo ya capturado. `expectSpeaksLanguage` exige dos cosas de cada ruta: que la línea del idioma activo esté, y que no esté la copia de ninguno de los otros dos. El estudio se dibuja dos veces (la librea inicial, firmada con iniciales, para leer el monograma; y la del ancla, para leer el linaje del cargo activo y la franquicia de repintado), y las dos líneas que el catálogo guarda como plantilla —el chip de la librea y el pie del punto— se componen en el test como las compone la pantalla.

**Tres trampas que la guarda tuvo que resolver para no dar falsos positivos.** Los nombres propios y los cognados que coinciden en varios idiomas no son fuga (se saltan). Una línea extranjera que es **cola** de la propia tampoco —el italiano «Bordura Perimetrale» termina en el español «Bordura Perimetral»—, así que solo se busca la fuga cuando la ajena no está contenida en la nuestra. Y la búsqueda se hace **pieza a pieza**, no sobre el texto concatenado: dos nodos vecinos pueden formar por accidente la palabra del otro idioma.

**Qué se corrigió.** `recognitionDecayValue` (`-2 / season` · `-2 / stagione` · `-2 / temporada`) y `pointsUnit` (`pts` · `pti` · `pts`) entran en el tipo `sailEditor` y en los tres catálogos, y [SailEditorScreen.tsx](src/ui/screens/SailEditorScreen.tsx) lee las dos. `pointsUnit` se añade a `SHARED_WITH_ENGLISH` en la guarda global del catálogo: «pts» es la abreviatura que inglés y español comparten, y el inglés la conserva a propósito. «staz» entra en la lista de literales italianos del escáner, que ya no lo dejaría volver.

**Verificado por mutación, tres veces.** Devolver `-2 / staz.` al componente hace fallar los tres vigilantes a la vez (el estudio en italiano, el estudio en español y el escáner de literales). Fijar el nombre del pigmento en inglés dentro del plano hace fallar los dos casos del chip, uno por idioma. Imprimir `Radice:` junto a la etiqueta localizada hace fallar **solo** el caso español, con el mensaje `still carries the it copy of sailEditor.rootLabel`: la rama de fuga funciona. Archivos restaurados tras cada prueba.

**Gates.** `typecheck` 0 errores · `lint` limpio · `content:check` en verde · `npm test -- --run` 63 archivos, **880 tests**.

**Límite que queda.** La guarda cubre las rutas que dibujan estas dos pantallas y solo cuando la pantalla las alcanza: una rama que el render no abre (el aviso de fondos insuficientes, el sello de guardado) queda fuera, y un literal escrito a mano que no provenga del catálogo solo lo ve el escáner de tokens italianos. Tampoco compara italiano y español entre sí: dos cognados que coinciden no son una fuga, pero una línea española copiada al italiano sin tocar el inglés tampoco se notaría.

---

## 17. Octava pasada — la lista de excepciones del catálogo, entrada por entrada

**Qué se revisó.** Las 51 entradas de `SHARED_WITH_ENGLISH` en [catalog-completeness.test.ts](tests/unit/catalog-completeness.test.ts) son el único lugar donde el catálogo puede decir lo mismo en inglés y en otra lengua. Se leyeron las tres columnas de cada una y se buscó qué componente la usa: una excepción que tapa una frase inglesa no la ve nadie, así que la lista solo vale si cada línea dice la verdad.

**Lo que escondía.** Una sola entrada tenía inglés en italiano y en español: `nav.labButton`, «Lab» en las tres lenguas. Y lo delataba el propio catálogo: el mismo laboratorio se llama **«Laboratorio Navale»** en `squero.subViews.navalLab` y `nav.switchLab` habla de «Passa al **laboratorio** M1 di debug». Traducida a «Laboratorio» en italiano y español y sacada de la lista. Nota al margen: esa clave, `nav.lab` y `nav.switchLab` no las lee ningún componente —solo aparecen en `types.ts`, los tres catálogos y la lista—, así que la fuga llevaba tiempo ahí sin que nadie la viera en pantalla. Se dejan como están: borrarlas es un cambio de interfaz que no pedía esta revisión.

**Lo que la lista decía mal de sí misma, y ahora dice bien.** De las 51, 50 son legítimas, pero dos de los cuatro comentarios de grupo mentían y eso es lo que permite que la lista se pudra: `osteria.trumpLabel` («Briscola:») estaba bajo «códigos y abreviaturas» cuando es el **nombre** del juego, y bajo «préstamos italianos que el inglés conserva» estaban mezcladas palabras que las tres lenguas simplemente comparten —«Base», «era», «Morale», «Fauna», «Standard», «Slot», «Hotel»—, que no son préstamos sino palabras propias. La lista queda en cuatro grupos (nombres · marcas y plantillas · palabras italianas que el inglés conserva · palabras que las tres lenguas ya comparten) y la cabecera enuncia las tres clases admisibles y añade que **una frase no es ninguna de las tres**: una línea inglesa añadida aquí no es una excepción sino una fuga con permiso, y nada aguas abajo la detectaría.

**Lo que se revisó y se dejó a propósito.** Ninguna otra entrada es inglés sentado en italiano o español. Donde el valor no es nombre ni marca, es la palabra propia de esa lengua: el italiano escribe «base», «era», «morale» y «fauna» igual que el inglés, así que no hay otra palabra a la que traducirlas; y «Standard» y «Slot» son los préstamos que ese mismo catálogo ya usa («Slot Vuoto» en `save.emptySlot`, «Slot 1» en `save.slotLabel`), no inglés olvidado.

**Verificado por mutación, dos veces.** Devolver «Lab» al catálogo italiano sin devolver la entrada a la lista hace fallar la guarda con la línea copiada; devolver la entrada a la lista con las dos lenguas ya traducidas hace fallar el control anti-putrefacción con `nav.labButton should be pruned`. Los archivos se restauraron.

**Gates.** `typecheck` 0 errores · `lint` limpio · `content:check` en verde · `npm test -- --run` 63 archivos, **880 tests**.

**Límite que queda.** La lista admite una entrada nueva que sea una frase copiada del inglés: nada la contrasta. Lo único que la frena es esta revisión a mano, y las palabras compartidas se juzgan con un criterio —«¿tiene la otra lengua otra palabra?»— que un test no puede decidir.

---

## 18. Novena pasada — ninguna clave del catálogo sin lector

**Qué se midió.** Las guardas anteriores preguntan si cada hoja existe, no está vacía y está traducida. Ninguna preguntaba si alguien la **lee**. Un barrido del código con el AST de TypeScript ([catalog-usage.ts](tests/helpers/catalog-usage.ts)) encontró que **193 de las 1215 hojas** no las leía ningún archivo de `src`: un 16 % del catálogo, tres traducciones cada una, mantenido a mano y sin que ninguna pantalla pudiera contradecirlo. `nav.labButton` («Lab» en italiano y español, la fuga de la pasada anterior) llevaba meses ahí por eso mismo.

**Lo que sobraba.** Cuatro espacios enteros, sin un solo lector y sin nada que los respalde: `panels` (62 hojas), `lab` (24, la copia del antiguo depurador M1, cuyo botón de navegación y entrada `title.m1Lab` también sobraban), `instruments` (6) y `passengers` (40, que se queda por lo que se explica abajo). Y 54 hojas sueltas dentro de espacios vivos: `sea.*` (17), `logbook.*` (11, como las dos que ya no dibujaba `LogbookFishCollection`), `nav.*` (8), `common.*` (7), `harbor.*` (6, el feedback de puerto que ninguna pantalla pinta), `squero.blueprint.pin1..4Desc` (4 —estos ya aparecieron como muertos en la pasada anterior—), `save.*`, `dawn.*`, `settlement.*`, `title.m1Lab` y `prep.step2Title`. **Se borraron 146 hojas** de `types.ts` y de los tres catálogos: el catálogo baja de 1215 a 1069 hojas, unas 2.000 cadenas menos que mantener.

**Lo que se reserva, con su motivo.** `passengers` se queda: las diez fichas de pasajeros existen como contenido ([passengers.json](content/rules/passengers.json), con su test en `content-visuals.test.ts`) y sus traducciones están escritas antes que la pantalla que las dibujará. La guarda no se cree la excusa: exige que el archivo de contenido exista.

**La guarda.** [catalog-usage.test.ts](tests/unit/catalog-usage.test.ts) escanea `src` —menos los propios catálogos— y resuelve tres maneras de leer una hoja: una cadena de propiedades (`strings.squero.blueprint.pin1Title`), esa misma cadena a través de un alias (`const se = strings.sailEditor` y luego `se.title`, que es como leen casi todas las pantallas) y un literal que nombra la hoja (que es como se resuelven los `messageKey` que devuelve `src/core`). Lo que se calcula en tiempo de ejecución no se puede resolver, así que cubre su subárbol: `strings.weather[id]`, `Object.entries(t.eras)`, `...strings.common.seasons` y una plantilla que abre un camino. Esos son los 39 lectores calculados y están **declarados uno a uno** con la consulta que los hace: la guarda falla si aparece uno nuevo sin declarar, que es lo que impide que un `Object.values(strings.algo)` convierta en «leído» un subárbol muerto entero.

**Tres trampas de la herramienta, dos encontradas por los tests.** La primera versión borró `; action: string` de un tipo escrito en una sola línea (`home: { name: string; …; action: string }`) y se llevó por delante la llave del padre: lo cazó el parseo. La segunda llegó hasta `tsc`, que señaló `Object.entries(t.eras)` en `LogbookChronicle`: el escáner no contemplaba recorrer un objeto entero, y esa regla recuperó 7 hojas que iban a borrarse vivas. La tercera la cazó la guarda global: `nav.title`, `lab.era`, `instruments.windTitle` y las dos plantillas de `panels.events` seguían en la lista de excepciones de la pasada anterior y hubo que podarlas (cinco entradas).

**Verificado por mutación, cuatro veces.** Una clave nueva sin lector falla con `common.unusedProbe`; un lector calculado sin declarar falla con `squero.diagnostics`; leer una hoja reservada falla con «`passengers` is now read and its reservation should be pruned»; y borrar la lectura de una clave viva habría fallado igual que la primera, porque es el mismo camino. Archivos restaurados tras cada prueba. El test de `sea.groundLabel` se reapuntó a `navalLab.groundLabel`, que es la clave viva que hoy lleva esa copy italiana («Fondale», nunca «Fondotinta»).

**Gates.** `typecheck` 0 errores · `lint` limpio · `content:check` en verde · `npm test -- --run` 64 archivos, **885 tests**.

**Límite que queda.** El escáner lee el código tal como está escrito: no ve una sección que se pase a un hijo y se recorra allí con una ruta calculada a partir de otra variable, ni una lectura que escape por `any`. Contra eso quedan el compilador (el tipo del catálogo es espejo de las claves, así que borrar una que se lea de forma tipada rompe `tsc`) y los 885 tests. Y la reserva de `passengers` es una decisión de producto: si esa pantalla no llega a existir, son 40 hojas y 120 cadenas más que deberían caer. **Esa pantalla se construyó en la pasada siguiente y la reserva se podó entonces: la §18 es el estado hasta ese día.**

---

## 19. Décima pasada — la pantalla que cerró la reserva de `passengers`

**Qué se pidió.** Dibujar las diez fichas de pasajeros que el catálogo ya traduce y el contenido ya define, con su pantalla y sus decisiones, para que la única reserva de la guarda deje de ser una excepción.

**La pantalla.** [CharterScreen.tsx](src/ui/screens/CharterScreen.tsx) —la banchina dei villeggianti de §5.17— tiene dos mitades. La **lista del día**: las fichas que hoy esperan en el muelle, cada una con su prompt y sus dos salidas, y al elegir una el recibo de lo que dejó. El **mazo**: las diez fichas enteras, sus dos decisiones y lo que vale cada una, con cuántas veces se ha llevado a bordo ese visitante; se dibuja siempre, también en la era que no fleta, porque es la tabla de §9.5 y una ficha se lee antes del verano que la pide. Se entra desde la jornada de tierra (una cuarta tarjeta que solo aparece cuando el muelle tiene visitantes) y la pestaña que se ilumina es la de puerto.

**Las reglas, en `core`.** [passengers.ts](src/core/harbor/passengers.ts) es el mazo entero y no inventa un número: las diez fichas son el archivo de contenido —el tipo de sus ids es espejo del archivo, así que una ficha nueva es una ficha aquí—, la tarifa y la forma de la lista son `balance.tourism`, y las consecuencias que el contenido escribe (`cash`, `morale`, `recognition`, `rep`) se mapean a la unión de efectos de §13.4. Ese despacho es el que ya aplicaba una elección de evento y ahora está exportado como `applyEffects`, para que una salida y un evento escriban el estado de la familia por el mismo camino; el `recognition: 0` de una mala decisión no se despacha, porque un «+0» es la ficha diciendo que ahí no cuesta nada. `satisfaction` no es una moneda: §5.17 no la gasta en ninguna línea y las fichas ya traen sus efectos explícitos, así que es la puntuación de la salida, y su único escritor aparte del contenido es `tourist_tales`.

**Dos banderas que no leía nadie, y ahora sí.** El muelle abre en las eras que fletan barco (`fareCoins`; una fila de 0 es «aquí nadie contrata una barca») **y** cuando §9.4 ya ha traído visitantes: `touristMarketActive` (`e2_first_tourists`, «bienvenidos») o `touristRideBooked` (`e2_tourist_ride_request`, la excursión reservada en la osteria). Las dos las escribían eventos y ninguna línea de `src` las leía.

**Las tres salidas enseñan a contarlas.** El tercer viaje concede `tourist_tales` —la carta de §9.3 cuyo `source` dice literalmente «3 tourist rides»— y ese mismo viaje se cuenta con ella: la salida que gana la carta es la salida en la que se contaron bien las historias. Su modificador (`modifiers.passengerSatisfactionDelta`, +1 por salida) se lee de [knowledge.json](content/rules/knowledge.json), que es lo que le da lector. Cada salida escribe además su línea de crónica con la plantilla que ya existía y nadie usaba, `log.nina.tourist.ride` (`{date}` y `{income}` en liras, §5.12), y cuesta una de las tres acciones del día.

**Los números, y por qué son declarados.** `balance.tourism`, con un `$note` cada uno: `fareCoins` (6 monedas en 1959, 9 en 1972, 0 en las eras que no fletan), `ridesPerDay` 2, `slateStride` 3 y `ridesToLearnTales` 3. `rules:check` los comprueba como a las demás tablas por era —una fila que falte no es una era barata sino un lector que cae a 0 en silencio— y añade la invariante que de verdad importa: el paso debe ser coprimo con el mazo, o una lista de dos al día recorrería siempre las mismas fichas.

**La guarda pierde su lista.** `RESERVED` desaparece de [catalog-usage.test.ts](tests/unit/catalog-usage.test.ts): no queda ninguna hoja sin lector, así que no queda dónde excusarla. Las cuarenta hojas de `passengers` pasan a estar cubiertas por un lector calculado declarado (`CharterScreen: passengers[id]`) y el test que respaldaba la reserva con el archivo de contenido se sustituye por uno que nombra las 40 hojas **desde ese archivo**, comprueba que ninguna está sin leer y que el lector calculado vive en la pantalla que las dibuja.

**Gates.** `typecheck` 0 errores · `lint` limpio (`eslint .` + `prettier --check .`) · `content:check` en verde · `npm test` **65 archivos, 898 tests** (14 nuevos en [harbor-passengers.test.tsx](tests/unit/harbor-passengers.test.tsx): el mazo y sus decisiones, la puerta por era y bandera, la lista determinista que recorre las diez fichas, el mapeo de efectos, la tarifa y las liras de la crónica, la concesión de Tourist Tales, los cuatro rechazos del store y el render de la pantalla en inglés y en italiano).

**Verificado en el navegador.** Sobre el servidor de Vite que ya estaba en marcha: una familia de Era II en día de tierra, la tarjeta del muelle en la jornada, la pantalla con las dos fichas del día y el mazo de diez, y una salida pulsada («Haul a small demonstration net…»). Caja 25 → 34 (6 de tarifa + 3 de propina), acciones 3 → 2, `flags.touristRides` 1, `passengerSatisfaction` 1 y la entrada de crónica `log.nina.tourist.ride` con `income` 7200 liras; el recibo en pantalla (satisfacción +1, monedas +3, ganadas 9 monedas). Sin errores ni avisos en consola.

**Límite que queda.** La guarda ve que las cuarenta hojas se leen, no que se dibujen: eso lo sostiene el test de la pantalla, y nada prueba que un lector calculado recorra las diez (el escáner solo ve que existe la consulta). Y la puntuación de satisfacción no tiene dónde gastarse porque el manual no se lo da: el `$satisfactionNote` de balance lo declara en vez de inventar una regla, y el día que §5.17 traiga una tabla de clientela, esa tabla es su lector.

---

## 20. Undécima pasada — el informe de cobertura, por espacio

**Qué se pidió.** Publicar, por espacio del catálogo, cuántas hojas se leen de forma estática, cuántas por clave calculada y cuántas quedan reservadas, para ver de un vistazo dónde crece la copy sin lector.

**El informe.** [COBERTURA_CATALOGO.md](COBERTURA_CATALOGO.md), generado por `npm run catalog:coverage` ([catalog-coverage.ts](tools/i18n/catalog-coverage.ts)) y verificado por [catalog-coverage.test.ts](tests/unit/catalog-coverage.test.ts), que lo regenera y falla si el archivo y el escáner se separan: un informe generado que nadie regenera se lee como una medición y es un recuerdo. Trae el resumen (1.094 hojas, 3.282 cadenas: 685 estáticas, 409 calculadas en 41 raíces, **0 reservadas**), la tabla por espacio y por subespacio (de 8 hojas o más), las 41 raíces calculadas con lo que cada una carga sola, y un cierre que nombra las cinco que más sostienen —`knowledge` (72 sin lector estático), `logbook.templates` (48), `passengers` (40), `prep.zones` (21), `sailEditor.emblems` (20)—, que es donde una hoja nueva entra ya leída sin que nadie toque una pantalla.

**El escáner se mudó, no se copió.** [catalog-usage.ts](tools/i18n/catalog-usage.ts) pasa de `tests/helpers/` a `tools/i18n/` y la lista de lectores calculados, de la guarda a [computed-reads.ts](tools/i18n/computed-reads.ts), porque ahora tienen dos lectores (la guarda y el informe) y una segunda respuesta a la misma pregunta es la deriva que ese archivo existe para evitar. Los tests que importan de `tools/` no son novedad aquí (`tools/rules/targets.ts`, `tools/art/lib.ts`). El `.prettierignore` gana una entrada: el informe es generado y su test compara bytes, así que no puede pasar por Prettier —el mismo motivo por el que ya estaban `content/art/manifest.json` y los volcados de prompts.

**Los números, comprobados dos veces.** El recuento independiente de las hojas del catálogo inglés da los mismos 1.094 y los mismos totales por espacio (`charter` 25, `passengers` 40, `knowledge` 72, `logbook.templates` 48), y la tabla por espacio suma el catálogo entero (test). Verificado por mutación: una línea añadida al informe lo hace fallar con «COBERTURA_CATALOGO.md no coincide con el escáner»; regenerado y en verde.

**Una columna por idioma.** Las tres columnas del informe dicen cómo se _lee_ una hoja; ninguna decía si la línea española o italiana es de verdad una traducción. [language-usage.ts](tools/i18n/language-usage.ts) mide eso contra la lista acordada ([shared-english.ts](tools/i18n/shared-english.ts), el mismo archivo que ya leía la guarda: una excepción escrita en dos sitios serían dos excepciones), y cada tabla del informe gana tres columnas: `it = en` y `es = en` —las hojas de ese espacio cuya línea es **la inglesa** sin acuerdo detrás, que es lo que `catalog-completeness.test.ts` hace fallar— y `acordadas`, la otra mitad, para que las dos primeras se puedan leer. La sección _Idioma: qué línea es la inglesa_ nombra cada copia una a una con el texto copiado, agrupa las excepciones en vigor por espacio (45 hojas, concentradas en `logbook` 8, `dawn` 7, `sailEditor` 6, `prep` 5) y avisa de las que ya no describen ninguna hoja compartida. Hoy las dos columnas marcan 0 porque la guarda está verde; lo que aportan es que no pueden quedarse verdes solas: [catalog-coverage.test.ts](tests/unit/catalog-coverage.test.ts) (8 → 13 tests) re-deriva las copias desde los tres catálogos —no desde el ayudante del informe, que si no se leería a sí mismo— y las compara hoja a hoja y espacio a espacio con lo publicado.

**El presupuesto de los lectores calculados.** El informe enseña dónde está el muelle, pero un muelle sin tope no avisa: la sección que sigue pone **un tope por raíz calculada**, en un solo sitio ([computed-reads.ts](tools/i18n/computed-reads.ts), que ya declaraba los lectores). Cada raíz puede sostener **24** hojas sin lector estático por defecto, y las tres tablas de contenido que lo superan llevan su presupuesto con el motivo —`knowledge` 72 (§9.3: 24 cartas × nombre, descripción y efecto), `logbook.templates` 48 (§9.7), `passengers` 40 (§5.17: diez fichas × cuatro líneas)—. El presupuesto se mide sobre lo que la consulta **carga sola**, no sobre el tamaño del subárbol: una hoja que además tiene lector estático no es riesgo. La tabla de raíces gana `presupuesto` y `holgura`, marca con ⚠ las que no tienen holgura y con ⚠⚠ las que ya pasaron; la sección de presupuesto nombra las excepciones con su motivo y las cuatro que se llenan antes; y `npm run catalog:coverage` avisa por stderr en la misma pasada que generó el exceso.

**La guarda del tope, y su anti-putrefacción.** [catalog-coverage.test.ts](tests/unit/catalog-coverage.test.ts) pasa de 4 a 8 tests: ninguna raíz por encima de su presupuesto; todo presupuesto declarado pertenece a una raíz calculada real, con motivo escrito y por encima del umbral (una «excepción» que no supera el defecto se poda); y cada uno de los tres grandes tiene que cuadrar con el contenido que lo justifica (`cards × 3`, `templates`, `fichas × 4`), así que el día que §9.3 o §5.17 crezcan, el número que hay que mirar es el presupuesto.

**Cinco mutaciones.** Umbral por defecto 24 → 8: el CLI avisa por stderr con las 12 raíces que pasan, el informe marca 12 filas con ⚠⚠ y la guarda falla listándolas. Presupuesto de `knowledge` 72 → 60: falla por exceso (`knowledge: 72/60`) y además por el cuadre con el contenido (60 ≠ 24 × 3). Excepción de `prep.zones` a 24 (igual al defecto): falla la anti-putrefacción con «prune it». `it` y `es` de `epilogue.completedBadge` puestas en inglés: la fila de `epilogue` pasa a `1 | 1 | 0`, la sección nombra las dos copias con «Campaign Completed», el CLI avisa por stderr, `catalog-completeness.test.ts` falla —y `catalog-coverage.test.ts` sigue en verde, que es lo que se quería comprobar: el informe retrata el fallo en vez de esconderlo—. `night.title` añadida a la lista acordada sin estar traducida: el informe imprime el `> Aviso:` con la entrada a podar y la guarda falla. Archivos restaurados tras cada una (comprobado byte a byte) e informe regenerado.

**Gates.** `typecheck` 0 errores · `lint` limpio · `npm test` **66 archivos, 911 tests** (13 del informe: 5 del archivo publicado, 5 del idioma y 3 del presupuesto).

---

## 21. Duodécima pasada — la línea que casi es la inglesa

**Qué se pidió.** Añadir al informe una medida de traducciones sospechosas: hojas italianas o españolas que existen pero son casi el inglés —misma longitud, mismas palabras— sin estar en la lista de excepciones acordada.

**El hueco que mide.** La guarda de completitud compara **cadenas**, así que el inglés al que se le quita el punto final, se le bajan las mayúsculas o se le duplican los espacios pasa: la cadena cambió, la línea no. [language-usage.ts](tools/i18n/language-usage.ts) mide ese hueco: parte cada línea en palabras —sin puntuación, sin mayúsculas y **sin números**, porque un año o una eslora se escriben igual en los tres idiomas y contarlos acercaría al umbral líneas que sí están traducidas—, y marca el par que comparte al menos el **80 %** del vocabulario (`wordOverlap`, solapamiento de Jaccard de los conjuntos de palabras) y el **90 %** de la longitud visible (`lengthRatio`, para que un _«Tide, tide»_ no pase por _«Tide»_), con un mínimo de **2** palabras y **8** letras por debajo del cual una coincidencia es un nombre, un código o una unidad, y su sitio es la lista acordada con su motivo. Los cuatro números viven en `NEAR_ENGLISH`, en ese mismo archivo, y el informe los imprime desde la constante: la prosa no puede envejecer detrás del umbral.

**Cuando no marca nada, lo enseña igual.** El informe gana dos columnas de espacio —`it ≈ en` y `es ≈ en`, junto a las tres que ya había: cinco de idioma en total— y una sección propia, _Traducciones sospechosas: qué línea casi es la inglesa_, que imprime el umbral vigente y, si hay marcas, la tabla `idioma | hoja | inglés | esa línea | vocabulario | longitud` con el texto de las dos líneas. Lo que más aporta es lo que hace cuando **no** hay ninguna: imprime los cinco pares más cercanos que no pasan, con sus números, y cuánto falta hasta el umbral. Hoy el más cercano es `logbook.boat.heirlooms.assunta_penelo.name` (_«Assunta Penelo»_ / _«Penelo dell'Assunta»_) con el 67 % del vocabulario, trece puntos de margen. Sin esa lista, un 0 se leería como «nada sospechoso» cuando también puede querer decir «esta medida no está mirando», y sólo una de las dos lecturas es buena noticia.

**Es una medida, no una guarda.** A diferencia de las copias y del presupuesto, no cierra ninguna puerta: marca el par para que alguien lo lea y decida, y puede equivocarse; el informe lo dice con esas palabras. Lo que sí sostiene el test es que la medida es una sola en los dos sitios: [catalog-coverage.test.ts](tests/unit/catalog-coverage.test.ts) (**13 → 18 tests**) comprueba la métrica sobre pares construidos a mano —el punto quitado, la caja cambiada, los espacios duplicados y el orden invertido marcan; una traducción real, una que conserva las fechas, una letra cambiada, una línea demasiado corta y un acento añadido no marcan—, que ningún par marcado sea una copia exacta ni una hoja acordada, que todo par medido o está marcado o falla algún umbral, que el orden sea «lo más parecido primero», y que el informe imprima el umbral que aplica y nombre cada par.

**Dos mutaciones, y la guarda ciega.** `it.epilogue.debtsHonored` puesto en «All debts were faithfully cleared» (el inglés sin el punto final): la fila de `epilogue` pasa a `0 | 1 | 0 | 0 | 0`, la sección imprime el par con sus dos líneas y el 100 % en las dos columnas de números, el CLI avisa por stderr —y `catalog-completeness.test.ts` **pasa**, que es justo el punto: la guarda no puede ver esa línea—. Lo mismo por el otro lado, `es.epilogue.vesselTitle` puesto en «the vessel» (caja y espacios de más): fila `0 | 0 | 0 | 1 | 0`, mismo aviso, misma ceguera. Archivos restaurados byte a byte e informe regenerado.

**Límite, dicho antes.** La coincidencia es **exacta en las palabras**: una letra cambiada no cuenta como las mismas palabras, así que un _«Campaing Completed»_ se le escapa a esta medida —y también a la guarda, que sólo ve que las dos cadenas difieren—. Cerrar eso pide distancia de edición, que es otra medida y traería otro ruido. **Resuelto en §25**, que añade esa segunda medida con su margen medido.

**Gates.** `typecheck` 0 errores · `lint` limpio · `npm test` **66 archivos, 916 tests** (18 del informe).

---

## 22. Decimotercera pasada — el tope de los espacios

**Qué se pidió.** Extender el presupuesto de los lectores calculados a los espacios estáticos: que el informe avise cuando un espacio concreto crece por encima de lo acordado, no sólo cuando lo hace una raíz calculada.

**El hueco.** El tope de las raíces mira las hojas que una consulta calculada sostiene sola. La otra mitad quedaba sin mirar, y es la que el propio informe describe: una hoja que una pantalla nombra una a una rompe la build **en voz alta** el día que se renombra y no dice nada el día que se **añade**. Nada en el repositorio miraba ese crecimiento: [catalog-usage.test.ts](tests/unit/catalog-usage.test.ts) ve que toda hoja tenga lector, [catalog-completeness.test.ts](tests/unit/catalog-completeness.test.ts) que las tres lenguas tengan las mismas, y las raíces ven lo que carga una línea sola. Añadir un heredero al barco —dos hojas dentro de un subárbol calculado— deja los 65 archivos de test en verde; comprobado, y con el tope nuevo es el único rojo del repositorio.

**El tope.** [space-budgets.ts](tools/i18n/space-budgets.ts): cada espacio de primer nivel puede sostener **24** hojas sin decirlo —el mismo número que el defecto de las raíces, y por el mismo motivo: eso es lo que una pantalla nombra una a una—, y los **15** que hoy sostienen más llevan su presupuesto con el motivo escrito, diciendo qué contiene el espacio: el cuaderno y sus 48 plantillas, el astillero con sus dos pantallas de 45 rótulos, el editor de velas y sus cuatro listas por identificador, §9.3, §5.17… Los otros trece espacios viven del defecto. El tope se mide sobre **las hojas del espacio**, no sobre su mitad calculada (una hoja son tres cadenas en los tres idiomas, y eso se paga igual la nombre una pantalla o la sostenga una consulta), y sólo el primer nivel lleva tope: un segundo número para un subespacio sería un segundo acuerdo sobre hojas que el tope del espacio ya cuenta, así que la tabla de subespacios sigue siendo una lente.

**En el informe.** La tabla por espacio gana marca, `presupuesto` y `holgura`, con `⚠` en el tope justo y `⚠⚠` en el pasado; la fila `total` deja las dos celdas en `—` porque lo que se acuerda es un espacio y no el catálogo, y un número ahí se leería como un tope. Hay un apartado propio, _Presupuesto de los espacios_, con el defecto, los quince motivos, los que se llenan antes —hoy `logbook` 183/183, `squero` 141/141, `sailEditor` 87/87, `knowledge` 72/72 y `sea` 72/72, todos clavados— y una segunda lista que el tope de las raíces no necesitaba: los que están cerca **sin** estar clavados, porque con los cinco primeros ocupados por los clavados los candidatos siguientes no se verían nunca (el primero hoy es `prologue`, 22/24). El resumen lo cuenta y `npm run catalog:coverage` avisa por stderr en la pasada que generó el exceso.

**La guarda.** [catalog-coverage.test.ts](tests/unit/catalog-coverage.test.ts) pasa de 18 a 24 tests: ningún espacio por encima de su tope; tope sólo en el primer nivel y con el número que da `spaceBudgetFor`; toda excepción pertenece a un espacio real, supera el defecto y lleva motivo; **las dos mitades del mecanismo siguen en uso** —hay espacios en el defecto y espacios por encima de él—, porque un defecto que nadie usa y un tope que nadie alcanza son dos formas de que la guarda deje de decir nada sin ponerse roja; cada fila lleva la marca que dice su holgura y la fila `total` no lleva tope; y el informe imprime el defecto, cada motivo y los que están cerca.

**Cinco mutaciones.** Un heredero más en el barco (dos hojas dentro de `logbook.boat.heirlooms`): la fila de `logbook` pasa a `⚠⚠ | 185 | 183 | -2`, el CLI avisa (`logbook 185/183`), el apartado lo nombra —y **sólo** falla la guarda del espacio: los otros 65 archivos siguen en verde, incluida la raíz calculada `logbook.boat.heirlooms` (12/24) y la guarda de uso—. Defecto 24 → 8: diez espacios por encima, listados por el CLI. Una excepción para un espacio que no existe: «prune it». Una excepción que no supera el defecto: «prune it». `logbook` de 183 a 100: `logbook: 183/100`. Todo restaurado byte a byte e informe regenerado.

**Gates.** `typecheck` 0 · `lint` limpio · `npm test` **66 archivos, 922 tests** (24 del informe).

---

## 23. Decimocuarta pasada — que el informe no se fusione viejo

**Qué se pidió.** Una comprobación que impida fusionar cambios que dejen el informe de cobertura desactualizado, integrada con los gates existentes del proyecto.

**Lo que ya había, y lo que faltaba.** El informe no podía quedarse viejo en silencio: [catalog-coverage.test.ts](tests/unit/catalog-coverage.test.ts) lo regenera y compara los bytes, así que el gate `test` falla. Lo que faltaba era otra cosa: una barrera **con nombre**, antes de que el cambio aterrice. El historial de este repositorio son pushes directos a `main`, y ahí el CI corre _después_ del push —un rojo llega cuando el informe ya está viejo en la rama—; en una PR sí puede bloquear la fusión, pero sólo si la comprobación tiene nombre y el workflow la declara.

**Los dos lados del mismo comando.** [.githooks/pre-push](.githooks/pre-push) corre `npm run catalog:coverage:check` —el script nuevo: `tsx tools/i18n/catalog-coverage.ts --check`— y para el push con el arreglo escrito; y [.github/workflows/ci.yml](.github/workflows/ci.yml) gana un paso con nombre, _Catalog coverage report_, justo detrás del del manifiesto: el mismo idioma del proyecto para un archivo generado y commiteado (se regenera y se compara). No son dos respuestas a la misma pregunta: es la misma comprobación —la que ya usaba el test— en los dos sitios donde puede decir que no. El gancho tarda dos segundos a propósito, y su cabecera dice por qué no corre los tres gates: un gancho de un minuto se desinstala la primera vez que estorba.

**Instalado, no recordado.** `core.hooksPath` es lo único que hace que git lea un gancho versionado, y no se activa solo: `npm run hooks:install` lo configura y `prepare` lo llama, así que un clon nuevo lo tiene al instalar. Fuera de un repositorio git, `prepare` avisa y sigue, sin romper una instalación. Aquí quedó activo: `git rev-parse --git-path hooks/pre-push` devuelve `.githooks/pre-push`.

**La guarda de la guarda.** [catalog-report-gate.test.ts](tests/unit/catalog-report-gate.test.ts), cuatro tests: el gancho existe, es ejecutable y llama a la comprobación; `prepare` sigue instalando y `catalog:coverage:check` sigue siendo la comprobación de verdad; el workflow la corre y sigue disparándose en `pull_request` y en `push`; y el gancho **se ejecuta** y responde «al día» —mismo comando que el CI, así que una deriva entre los dos sale aquí y no en el push de alguien—. Una barrera que se puede quitar sin que nada se ponga rojo no es una barrera.

**Verificado en las dos direcciones.** Con el informe al día, el gancho sale 0; con una línea añadida a mano, sale 1 con el arreglo escrito, el comando exacto del paso de CI sale 1 y el test del informe falla: las tres capas dicen lo mismo. Cuatro mutaciones de la barrera: quitar el paso del workflow → rojo; quitarle el bit de ejecución al gancho → rojo; borrar `prepare` → rojo; vaciar el gancho (`true` en lugar de la comprobación) → rojo por partida doble. Restaurado byte a byte.

**Límite, dicho antes.** El gancho impide el push **en este clon**, no en los demás, y bloquear una fusión en GitHub depende de que la comprobación sea obligatoria en la protección de rama: eso es un ajuste del repositorio, no un archivo. El paso de CI es lo que le da el nombre que hay que marcar. Y el gancho es shell: Prettier no tiene analizador para él, así que el barrido global de lint lo salta y su formato se mantiene a mano.

**Gates.** `typecheck` 0 · `lint` limpio · `npm test` **67 archivos, 926 tests** (24 del informe y 4 de la barrera).

---

## 24. Decimoquinta pasada — la lista de trabajo de la traductora

**Qué se pidió.** A partir del informe de cobertura, una lista de trabajo por espacio con todas las líneas pendientes —copias y sospechosas—, con la ruta, el inglés y la línea actual, lista para ir tachando.

**El generador.** [translation-worklist.ts](tools/i18n/translation-worklist.ts) lee el mismo escáner que el informe (`coverageOf()`), toma las dos medidas que éste ya publica en sus columnas de idioma —`copies` y `suspicious` de [language-usage.ts](tools/i18n/language-usage.ts)— y las pone en la forma en que se trabajan: un renglón por hoja, `- [ ] \`clave\` — **copia**/**casi** en \`it|es\` · en “…” · it “…”`, agrupado por espacio, con los que la guarda falla primero y dentro de cada clase por clave. `npm run catalog:worklist`escribe`LISTA_TRADUCCION.md`; `--print` la saca por stdout.

**Documento de trabajo, no artefacto.** Los tachones son de quien la lee, así que regenerar la lista los tira, y eso es lo esperado: el archivo entra en `.gitignore` con su motivo y nada lo compara byte a byte. No es una excepción al criterio del proyecto sino su consecuencia: se versiona lo que se puede regenerar sin perder nada, y una checklist a medio tachar no lo es.

**La guarda mira al generador, no al archivo.** Con el árbol verde la lista está **vacía** —0 copias y 0 casi—, así que comparar bytes no demostraría nada: [translation-worklist.test.ts](tests/unit/translation-worklist.test.ts) prueba el generador con líneas construidas a mano e inyectadas en el escáner real (una copia en `it` y una casi en `es`, en dos espacios distintos) y comprueba que cada renglón lleva clave, inglés y línea actual, que la clase se dice, que el agrupado y el orden son los del documento, que la hoja limpia y la acordada **no** aparecen, que la rama vacía sabe explicarse sobre el catálogo real y que el archivo sigue ignorado por git —el día que alguien le quite esa línea, los tachones empiezan a commitearse—.

**Enseñada con datos reales, y restaurada.** Cuatro pendientes de verdad en dos espacios —el inglés entero en `it.epilogue.debtsHonored` y en `es.nav.eras.e1` (copias), y el inglés sin el punto final en `it.epilogue.vesselDesc` y con la caja y los espacios cambiados en `es.epilogue.vesselTitle` (casi)—: la lista salió con `epilogue` (3) antes que `nav` (1), las dos copias por delante de las dos casi, y cada renglón con sus tres datos. Catálogos restaurados byte a byte y lista regenerada, que ya dice «No hay nada pendiente».

**El informe apunta a la lista.** Los dos apartados de idioma del informe cierran con la orden que la escribe, para que quien vea una copia o una marca sepa por dónde seguir. Los dos formateadores de números del informe (`count` y `percent`) pasan a exportarse desde [catalog-coverage.ts](tools/i18n/catalog-coverage.ts) y los usa la lista: un segundo formateador serían dos maneras de leer `1.094`.

**Límite, dicho antes.** La lista sale de las dos medidas del informe, así que hereda su límite: una línea con una letra cambiada no es «las mismas palabras» y no aparece en ella —ni en la guarda—. Y no decide por nadie: pone las dos salidas y deja la elección escrita al lado de cada renglón.

**Gates.** `typecheck` 0 · `lint` limpio · informe al día · `npm test` **68 archivos, 931 tests** (24 del informe, 5 de la lista y 4 de la barrera).

---

## 25. Decimosexta pasada — el inglés con una o dos letras cambiadas

**Qué se pidió.** Extender la medida de traducciones sospechosas para que detecte también el inglés con una o dos letras cambiadas, sin empezar a marcar traducciones reales, y enseñar el margen frente a las legítimas.

**Lo primero fue medir, y la medición cambió el diseño.** Contar la distancia en letras —con la caja, los acentos, la puntuación y los números aparte, porque nada de eso es una letra— sobre las **2.098** parejas del catálogo: **27** líneas legítimas están a **una** letra de la inglesa y **50** a **dos**. Entre ellas, `save.importBtn` (`Import file` / `Importa file`), `logbook.boat.scarRegion` (`Region %{region}` / `Regione %{region}`), `weather.garbino_1` (`Garbino (SW) 1.` / `Garbino (SO) 1.`) y `market.buyerSpecs.bellaria.multiplier` (`x1.35 premium` / `x1.35 premio`). Es decir: **por distancia sola el margen es negativo**, porque la ventana de una o dos letras está llena de traducciones de verdad. Añadir el mínimo compartido que ya existía —**2** palabras y **8** letras— deja fuera 67 de esas 77, pero 10 siguen dentro, y una de ellas (`Importa file`) es el caso más corriente que hay.

**Lo que separa no es cuánto, sino dónde.** Una traducción al italiano o al español toca los **extremos** de la palabra —le añade una vocal (`import` / `importa`), le cambia la terminación (`region` / `regione`), le quita la última del inglés (`premium` / `premio`)— o cambia una palabra entera (`of` / `di`, `SW` / `SO`); una errata sobre el inglés cambia letras **entre** los dos extremos y los deja donde estaban. Ese es el criterio: en [language-usage.ts](tools/i18n/language-usage.ts), `respells()` deja pasar una palabra cambiada solo si es **la palabra inglesa escrita otra vez**, y son dos formas: conserva sus dos extremos (`receive` / `recieve`) **o** tiene las mismas letras en otro orden. La segunda no es decoración: el caso clásico `campaign` / `campaing` **mueve la última letra**, así que la primera forma sola no lo ve —comprobado, `letterChange('Campaign Completed', 'Campaing Completed')` daba `slip: false` antes de añadirla—. `NEAR_ENGLISH` gana un quinto número, `letterChanges: 2`, y `isNearEnglish` pasa a ser la unión de las dos pruebas: `nearEvidence()` las mide una sola vez y devuelve cuál disparó (`by: ['words']`, `['letters']` o las dos), que es lo que imprimen el informe y la lista.

**Los dos lados, medidos.** Contra el catálogo, con un arnés de una sola vez (no queda en el repositorio: la guarda permanente son los pares a mano del test y el margen vivo): **4.090 mutaciones internas inyectadas sobre las propias líneas inglesas —790 de una letra en medio, 836 de dos letras en dos palabras, 790 borrados, 790 inserciones, 884 con las dos últimas letras traspuestas— y **las 4.090 se marcan**, el 100 %**. Los cambios en la **primera** o la **última** letra (899 de cada) no se marcan: es el borde deliberado, y está dicho en el informe con esas palabras. Y del otro lado: **0 líneas legítimas marcadas** en las 2.098 parejas, con las 10 de la ventana libradas por su forma y no por su número.

**El margen, impreso.** La sección del informe pasa a tener dos ventanas y las dos se imprimen con lo que tienen dentro, porque un cero sin ventana no distingue «aquí no hay nada cerca» de «aquí hay diez cosas a un paso». La de letras no se resume en «las cinco más cercanas» —ahí el margen no es una distancia—, así que imprime las 2.098 parejas contadas por tramos (27 a una letra, 50 a dos), las dos compuertas con su recuento (el mínimo deja fuera 67; la forma, las 10 restantes), **la lista entera de esas 10** con la línea inglesa y la del catálogo al lado, y por último la frase legítima más cercana que no pasa ninguna compuerta: hoy `nav.densityCompact` en `it`, a **3** letras (`density — compact` / `densità — compatta`, que es una terminación). La tabla de marcadas gana las columnas `evidencia` y `letras`, y el aviso del CLI nombra la marca con su prueba: `it:path por letras 1 letra(s)`. La lista de trabajo hace lo mismo en su renglón: `**casi** en `it` (1 letra(s) cambiadas: la palabra inglesa escrita otra vez)`.

**La guarda.** [catalog-coverage.test.ts](tests/unit/catalog-coverage.test.ts) pasa de 24 a 25 tests. Los pares a mano ganan los cinco casos que la extensión existe para cazar —una letra en medio, las dos últimas traspuestas, una borrada, una insertada y dos en dos palabras— y **cinco del lado legítimo tomados del propio catálogo**, que son el margen escrito como asertos: una terminación añadida (`Import file` / `Importa file`), una cambiada (`Region %{region}` / `Regione %{region}`), la última letra (`SW` / `SO`), la primera (`Save` / `Aave`) y una palabra corta entera (`of` / `di`). El caso «una letra cambiada» que en §21 se esperaba **no** marcado se mueve al otro lado, que es exactamente lo que se pidió: eso ya no es un límite. Y el test nuevo mide el margen vivo —la ventana no está vacía, y ninguna línea legítima de la ventana es un desliz— con el mensaje que dice qué hacer si algún día lo es.

**Enseñada con datos reales, y restaurada.** Dos pendientes inyectados: `it.squero.diagnostics.netGood` con «In servioe» (una letra cambiada por dentro) y `es.save.importBtn` con «Importa file» (una terminación, legítima). El primero sale marcado en los tres sitios —lista (`1 pendiente(s)`, 0 copias y 1 casi, con la prueba en el renglón), informe (`1 por letras, 0 por palabras`, fila con `letras | 33 % | 100 % | 1`) y aviso del CLI—; el segundo **no** se marca: lo único que hace es correr el margen una línea (27 → 28 a una letra, ventana 10 → 11, y sigue habiendo 0 deslices dentro), que es justo lo que se quiere ver: la medida no lo toca y el informe lo enseña. Catálogos restaurados byte a byte (`cmp`) e informe y lista regenerados.

**Límite, dicho antes.** Es una medida que puede equivocarse, como la de palabras, y su borde conviene decirlo: una errata en la **primera o en la última** letra de una palabra no se marca —ahí es donde viven las terminaciones legítimas—, un cambio que **solo** toque dígitos (`Era I (1948)` / `Era I (1949)`) tampoco, porque los números se leen igual en los tres idiomas, y una línea de una sola palabra no se juzga (el mínimo de 2 palabras). Las tres cosas están en el informe y en los tests, no en un comentario.

**Gates.** `typecheck` 0 · `lint` limpio · informe al día · `npm test` **68 archivos, 932 tests** (25 del informe, 5 de la lista).
