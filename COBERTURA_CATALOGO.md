# Cobertura del catálogo, por espacio

Generado por `npm run catalog:coverage` ([tools/i18n/catalog-coverage.ts](tools/i18n/catalog-coverage.ts)); `tests/unit/catalog-coverage.test.ts` lo regenera y falla si este archivo y el escáner se separan, así que los números son tan viejos como la última pasada de tests. No se edita a mano.

**Las tres columnas.** Cada hoja del catálogo inglés cae en una sola:

- **estática** — un archivo de `src` nombra la hoja (`strings.land.title`, un alias suyo, o un literal que es el camino de la hoja).
- **calculada** — ningún lector la nombra, pero una consulta en tiempo de ejecución **declarada** cubre su subárbol (`strings.species[id]`, `Object.entries(t.eras)`).
- **reservada** — ni una cosa ni la otra, con el motivo escrito. Hoy está vacía por construcción: la guarda no admite reservas desde que la pantalla de pasajeros (§5.17) llegó, así que una hoja aquí es la fuga que `catalog-usage.test.ts` hace fallar.

El **×3** es que cada hoja existe en tres idiomas: son las cadenas que hay que mantener, no las claves. Que existan en tres no dice que las tres estén traducidas: eso lo miden las columnas de idioma de cada tabla y la sección *Idioma: qué línea es la inglesa*.

## Resumen

- Hojas del catálogo: **1.094** (3.282 cadenas).
- Leídas de forma estática: **685** (62.6 %).
- Cubiertas por una clave calculada declarada: **409** (37.4 %), en 41 raíces.
- Raíces por encima de su presupuesto: **0** (el tope está en [computed-reads.ts](tools/i18n/computed-reads.ts)).
- Reservadas con motivo: **0**.
- Sin lector y sin motivo: **0**
- Copian el inglés sin excepción acordada: **0** (0 en `it`, 0 en `es`).
- Comparten el inglés con una excepción escrita ([shared-english.ts](tools/i18n/shared-english.ts)): **45** hojas.

## Por espacio

Las tres últimas columnas son la mitad de idioma: `it = en` y `es = en` cuentan las hojas de ese espacio cuya línea italiana o española es **la inglesa** sin una excepción acordada detrás — lo que `catalog-completeness.test.ts` hace fallar — y `acordadas` cuenta las que sí están en [shared-english.ts](tools/i18n/shared-english.ts). Se miden sobre las hojas del espacio, así que una hoja copiada en los dos idiomas cuenta en las dos columnas.

| espacio | hojas | ×3 | estáticas | calculadas | reservadas | % estáticas | it = en | es = en | acordadas |
| --- | --: | --: | --: | --: | --: | --: | --: | --: | --: |
| `logbook` | 183 | 549 | 93 | 90 | 0 | 8.5 % | 0 | 0 | 8 |
| `squero` | 141 | 423 | 139 | 2 | 0 | 12.7 % | 0 | 0 | 4 |
| `sailEditor` | 87 | 261 | 31 | 56 | 0 | 2.8 % | 0 | 0 | 6 |
| `knowledge` | 72 | 216 | 0 | 72 | 0 | 0.0 % | 0 | 0 | 0 |
| `sea` | 72 | 216 | 54 | 18 | 0 | 4.9 % | 0 | 0 | 1 |
| `harbor` | 55 | 165 | 45 | 10 | 0 | 4.1 % | 0 | 0 | 1 |
| `navalLab` | 52 | 156 | 44 | 8 | 0 | 4.0 % | 0 | 0 | 0 |
| `prep` | 47 | 141 | 17 | 30 | 0 | 1.6 % | 0 | 0 | 5 |
| `passengers` | 40 | 120 | 0 | 40 | 0 | 0.0 % | 0 | 0 | 0 |
| `market` | 33 | 99 | 28 | 5 | 0 | 2.6 % | 0 | 0 | 2 |
| `osteria` | 32 | 96 | 23 | 9 | 0 | 2.1 % | 0 | 0 | 2 |
| `common` | 31 | 93 | 18 | 13 | 0 | 1.6 % | 0 | 0 | 1 |
| `settlement` | 27 | 81 | 19 | 8 | 0 | 1.7 % | 0 | 0 | 0 |
| `nav` | 26 | 78 | 20 | 6 | 0 | 1.8 % | 0 | 0 | 1 |
| `charter` | 25 | 75 | 25 | 0 | 0 | 2.3 % | 0 | 0 | 0 |
| `dawn` | 24 | 72 | 16 | 8 | 0 | 1.5 % | 0 | 0 | 7 |
| `prologue` | 22 | 66 | 22 | 0 | 0 | 2.0 % | 0 | 0 | 0 |
| `land` | 18 | 54 | 18 | 0 | 0 | 1.6 % | 0 | 0 | 1 |
| `title` | 18 | 54 | 14 | 4 | 0 | 1.3 % | 0 | 0 | 1 |
| `weather` | 15 | 45 | 0 | 15 | 0 | 0.0 % | 0 | 0 | 3 |
| `save` | 14 | 42 | 14 | 0 | 0 | 1.3 % | 0 | 0 | 1 |
| `species` | 14 | 42 | 0 | 14 | 0 | 0.0 % | 0 | 0 | 0 |
| `epilogue` | 13 | 39 | 13 | 0 | 0 | 1.2 % | 0 | 0 | 0 |
| `handover` | 12 | 36 | 12 | 0 | 0 | 1.1 % | 0 | 0 | 0 |
| `art` | 9 | 27 | 8 | 1 | 0 | 0.7 % | 0 | 0 | 1 |
| `night` | 6 | 18 | 6 | 0 | 0 | 0.5 % | 0 | 0 | 0 |
| `eventModal` | 4 | 12 | 4 | 0 | 0 | 0.4 % | 0 | 0 | 0 |
| `footer` | 2 | 6 | 2 | 0 | 0 | 0.2 % | 0 | 0 | 0 |
| `total` | 1.094 | 3.282 | 685 | 409 | 0 | 62.6 % | 0 | 0 | 45 |

## Por subespacio (los de 8 hojas o más, de mayor a menor)

| subespacio | hojas | ×3 | estáticas | calculadas | reservadas | it = en | es = en | acordadas |
| --- | --: | --: | --: | --: | --: | --: | --: | --: |
| `logbook.templates` | 48 | 144 | 0 | 48 | 0 | 0 | 0 | 1 |
| `squero.blueprint` | 45 | 135 | 45 | 0 | 0 | 0 | 0 | 1 |
| `squero.diagnostics` | 45 | 135 | 45 | 0 | 0 | 0 | 0 | 1 |
| `logbook.boat` | 36 | 108 | 19 | 17 | 0 | 0 | 0 | 0 |
| `logbook.chronicle` | 26 | 78 | 14 | 12 | 0 | 0 | 0 | 0 |
| `sea.events` | 26 | 78 | 26 | 0 | 0 | 0 | 0 | 0 |
| `logbook.family` | 22 | 66 | 13 | 9 | 0 | 0 | 0 | 0 |
| `prep.zones` | 21 | 63 | 0 | 21 | 0 | 0 | 0 | 0 |
| `sailEditor.emblems` | 20 | 60 | 0 | 20 | 0 | 0 | 0 | 2 |
| `harbor.landmarks` | 15 | 45 | 15 | 0 | 0 | 0 | 0 | 0 |
| `logbook.accounts` | 15 | 45 | 15 | 0 | 0 | 0 | 0 | 1 |
| `sailEditor.patterns` | 14 | 42 | 0 | 14 | 0 | 0 | 0 | 0 |
| `squero.outcomes` | 13 | 39 | 13 | 0 | 0 | 0 | 0 | 0 |
| `logbook.reputation` | 12 | 36 | 12 | 0 | 0 | 0 | 0 | 3 |
| `market.buyerSpecs` | 12 | 36 | 12 | 0 | 0 | 0 | 0 | 1 |
| `sailEditor.presets` | 12 | 36 | 0 | 12 | 0 | 0 | 0 | 3 |
| `squero.log` | 12 | 36 | 12 | 0 | 0 | 0 | 0 | 0 |
| `prologue.specs` | 10 | 30 | 10 | 0 | 0 | 0 | 0 | 0 |
| `sailEditor.palette` | 10 | 30 | 0 | 10 | 0 | 0 | 0 | 0 |
| `art.alts` | 9 | 27 | 8 | 1 | 0 | 0 | 0 | 1 |
| `common.phases` | 9 | 27 | 0 | 9 | 0 | 0 | 0 | 0 |
| `harbor.homeOptions` | 9 | 27 | 9 | 0 | 0 | 0 | 0 | 0 |
| `osteria.rumors` | 9 | 27 | 0 | 9 | 0 | 0 | 0 | 0 |
| `prep.crewRoster` | 9 | 27 | 0 | 9 | 0 | 0 | 0 | 3 |
| `squero.workshop` | 9 | 27 | 9 | 0 | 0 | 0 | 0 | 0 |
| `dawn.windDirections` | 8 | 24 | 0 | 8 | 0 | 0 | 0 | 7 |
| `navalLab.eras` | 8 | 24 | 0 | 8 | 0 | 0 | 0 | 0 |
| `settlement.seasonalInterludes` | 8 | 24 | 0 | 8 | 0 | 0 | 0 | 0 |

## Idioma: qué línea es la inglesa

`catalog-completeness.test.ts` exige que cada hoja italiana y española **difiera** de la inglesa salvo donde [shared-english.ts](tools/i18n/shared-english.ts) lo permite por escrito. Esto es esa misma medida leída como mapa: primero las copias —el inglés en `it` o `es` sin excepción— y después las excepciones que hoy están en vigor, con las que ya no describen nada aparte.

**Ninguna hoja copia el inglés sin acuerdo:** 0 en `it` y 0 en `es`. Las 45 hojas compartidas que cuentan las columnas `acordadas` son las que la lista escrita justifica.

La lista acordada tiene **45** hojas compartidas. Por espacio —sobre el total de hojas del espacio—:

| espacio | acordadas | hojas | hojas acordadas |
| --- | --: | --: | --- |
| `logbook` | 8 | 183 | `logbook.accounts.lire`, `logbook.creditors.pescheria`, `logbook.creditors.squero`, `logbook.reputation.capitaneria`, `logbook.reputation.pescheria`, `logbook.reputation.squero`, `logbook.tabs.species`, `logbook.templates.log.event.generic` |
| `squero` | 4 | 141 | `squero.blueprint.yardLocation`, `squero.boatTitle`, `squero.diagnostics.daysShort`, `squero.yards.bellaria` |
| `sailEditor` | 6 | 87 | `sailEditor.emblems.heart.origin`, `sailEditor.emblems.scarpa-sun.origin`, `sailEditor.pointsUnit`, `sailEditor.presets.boscolo.family`, `sailEditor.presets.tiozzo.family`, `sailEditor.presets.vianello.name` |
| `sea` | 1 | 72 | `sea.routePlanCode` |
| `harbor` | 1 | 55 | `harbor.marketBaseHeader` |
| `prep` | 5 | 47 | `prep.crewRegisterCode`, `prep.crewRoster.bepi.name`, `prep.crewRoster.nina.name`, `prep.crewRoster.tonino.name`, `prep.provisionsStandard` |
| `market` | 2 | 33 | `market.buyerSpecs.chioggia.multiplier`, `market.sidebarTitle` |
| `osteria` | 2 | 32 | `osteria.title`, `osteria.trumpLabel` |
| `common` | 1 | 31 | `common.cambiali` |
| `nav` | 1 | 26 | `nav.morale` |
| `dawn` | 7 | 24 | `dawn.windDirections.bora`, `dawn.windDirections.garbino`, `dawn.windDirections.levante`, `dawn.windDirections.maestrale`, `dawn.windDirections.ostria`, `dawn.windDirections.ponente`, `dawn.windDirections.tramontana` |
| `land` | 1 | 18 | `land.squeroTitle` |
| `title` | 1 | 18 | `title.eras.e3` |
| `weather` | 3 | 15 | `weather.bora_1`, `weather.bora_2`, `weather.maestrale_2` |
| `save` | 1 | 14 | `save.slotLabel` |
| `art` | 1 | 9 | `art.alts.titleHero` |

Los espacios sin ninguna hoja acordada (12 de 28) se leen enteros como traducción: `knowledge`, `navalLab`, `passengers`, `settlement`, `charter`, `prologue`, `species`, `epilogue`, `handover`, `night`, `eventModal`, `footer`.

## Lectores calculados: qué carga cada uno

`hojas` es el tamaño del subárbol; `sólo por cálculo` son las hojas de ese subárbol que ningún archivo nombra, es decir las que esa única línea está sosteniendo. **El presupuesto se mide sobre esa segunda cifra** y `holgura` es lo que le queda: `⚠` marca las raíces sin holgura (`0`) y `⚠⚠` las que ya lo pasaron. Ordenado por la segunda columna.

| | raíz | hojas | sólo por cálculo | presupuesto | holgura | declarada como | archivo |
| --- | --- | --: | --: | --: | --: | --- | --- |
| ⚠ | `knowledge` | 72 | 72 | 72 | 0 | `LogbookKnowledgeAside: knowledge[cardId]` | `src/ui/screens/logbook/LogbookKnowledgeAside.tsx` |
| ⚠ | `logbook.templates` | 48 | 48 | 48 | 0 | `i18n/index: logbook.templates[entry.templateKey]` | `src/i18n/index.ts` |
| ⚠ | `passengers` | 40 | 40 | 40 | 0 | `CharterScreen: passengers[id], the ten-card deck of §5.17` | `src/ui/screens/CharterScreen.tsx` |
|  | `prep.zones` | 21 | 21 | 24 | 3 | `LogbookToday: prep.zones[game.sortie.zone]` | `src/ui/screens/logbook/LogbookToday.tsx` |
|  | `sailEditor.emblems` | 20 | 20 | 24 | 4 | `SqueroBlueprint: sailEditor.emblems[symbolId]` | `src/ui/screens/squero/SqueroBlueprint.tsx` |
|  | `logbook.boat` | 36 | 17 | 24 | 7 | `LogbookBoat: t[scar.component as keyof typeof t]` | `src/ui/screens/logbook/LogbookBoat.tsx` |
|  | `weather` | 15 | 15 | 24 | 9 | `NavalLabScreen: weather[cardId]` | `src/ui/screens/NavalLabScreen.tsx` |
|  | `sailEditor.patterns` | 14 | 14 | 24 | 10 | `SailEditorScreen: sailEditor.patterns[pattern.id]` | `src/ui/screens/SailEditorScreen.tsx` |
|  | `species` | 14 | 14 | 24 | 10 | `i18n/index: species[fish.id]` | `src/i18n/index.ts` |
|  | `sailEditor.presets` | 12 | 12 | 24 | 12 | `SailEditorScreen: sailEditor.presets[preset.id]` | `src/ui/screens/SailEditorScreen.tsx` |
|  | `logbook.boat.heirlooms` | 10 | 10 | 24 | 14 | `LogbookBoat: t.heirlooms[heirloomKey]` | `src/ui/screens/logbook/LogbookBoat.tsx` |
|  | `sailEditor.palette` | 10 | 10 | 24 | 14 | `SqueroBlueprint: sailEditor.palette[baseId]` | `src/ui/screens/squero/SqueroBlueprint.tsx` |
|  | `common.phases` | 9 | 9 | 24 | 15 | `LogbookToday: common.phases[game.phase]` | `src/ui/screens/logbook/LogbookToday.tsx` |
|  | `osteria.rumors` | 9 | 9 | 24 | 15 | `core/tavern/rumors: osteria.rumors[id]` | `src/core/tavern/rumors.ts` |
|  | `prep.crewRoster` | 9 | 9 | 24 | 15 | `LogbookFamily: prep.crewRoster[id]` | `src/ui/screens/logbook/LogbookFamily.tsx` |
|  | `dawn.windDirections` | 8 | 8 | 24 | 16 | `NavalLabScreen: dawn.windDirections[wind]` | `src/ui/screens/NavalLabScreen.tsx` |
|  | `navalLab.eras` | 8 | 8 | 24 | 16 | `NavalLabScreen: navalLab.eras[era]` | `src/ui/screens/NavalLabScreen.tsx` |
|  | `settlement.seasonalInterludes` | 8 | 8 | 24 | 16 | `SettlementScreen: seasonalInterludes[season]` | `src/ui/screens/SettlementScreen.tsx` |
|  | `logbook.chronicle.eras` | 7 | 7 | 24 | 17 | `LogbookChronicle: Object.entries(t.eras)` | `src/ui/screens/logbook/LogbookChronicle.tsx` |
|  | `logbook.family.promises` | 6 | 6 | 24 | 18 | `LogbookFamily: t.promises[promiseId]` | `src/ui/screens/logbook/LogbookFamily.tsx` |
|  | `nav.eras` | 6 | 6 | 24 | 18 | `HarborScreen: nav.eras[game.era]` | `src/ui/screens/HarborScreen.tsx` |
|  | `logbook.boat.causes` | 5 | 5 | 24 | 19 | `LogbookBoat: t.causes[scar.cause]` | `src/ui/screens/logbook/LogbookBoat.tsx` |
|  | `logbook.chronicle.owners` | 5 | 5 | 24 | 19 | `LogbookChronicle: t.owners[entry.owner]` | `src/ui/screens/logbook/LogbookChronicle.tsx` |
|  | `market.buyers` | 5 | 5 | 24 | 19 | `MarketScreen: market.buyers[buyer]` | `src/ui/screens/MarketScreen.tsx` |
|  | `common.seasons` | 4 | 4 | 24 | 20 | `LogbookToday: common.seasons[game.date.season]` | `src/ui/screens/logbook/LogbookToday.tsx` |
|  | `harbor.tidePhases` | 4 | 4 | 24 | 20 | `HarborScreen: harbor.tidePhases[hydro.tidePhase]` | `src/ui/screens/HarborScreen.tsx` |
|  | `logbook.creditors` | 4 | 4 | 24 | 20 | `LogbookAccounts: t.creditors[note.creditor]` | `src/ui/screens/logbook/LogbookAccounts.tsx` |
|  | `title.eras` | 4 | 4 | 24 | 20 | `TitleScreen: title.eras[era]` | `src/ui/screens/TitleScreen.tsx` |
|  | `harbor.barStatuses` | 3 | 3 | 24 | 21 | `HarborScreen: harbor.barStatuses[hydro.status]` | `src/ui/screens/HarborScreen.tsx` |
|  | `harbor.trends` | 3 | 3 | 24 | 21 | `HarborScreen: harbor.trends[quote.trend]` | `src/ui/screens/HarborScreen.tsx` |
|  | `logbook.family.promiseStatuses` | 3 | 3 | 24 | 21 | `LogbookFamily: t.promiseStatuses[status]` | `src/ui/screens/logbook/LogbookFamily.tsx` |
|  | `sea.depths` | 3 | 3 | 24 | 21 | `SeaTableScreen: sea.depths[depth]` | `src/ui/screens/SeaTableScreen.tsx` |
|  | `sea.depthSummaries` | 3 | 3 | 24 | 21 | `SeaTableScreen: sea.depthSummaries[depth]` | `src/ui/screens/SeaTableScreen.tsx` |
|  | `sea.headings` | 3 | 3 | 24 | 21 | `SeaTableScreen: sea.headings[heading]` | `src/ui/screens/SeaTableScreen.tsx` |
|  | `sea.headingSummaries` | 3 | 3 | 24 | 21 | `SeaTableScreen: sea.headingSummaries[heading]` | `src/ui/screens/SeaTableScreen.tsx` |
|  | `sea.trims` | 3 | 3 | 24 | 21 | `SeaTableScreen: sea.trims[trim]` | `src/ui/screens/SeaTableScreen.tsx` |
|  | `sea.trimSummaries` | 3 | 3 | 24 | 21 | `SeaTableScreen: sea.trimSummaries[trim]` | `src/ui/screens/SeaTableScreen.tsx` |
|  | `logbook.boat.severities` | 2 | 2 | 24 | 22 | `LogbookBoat: t.severities[scar.severity]` | `src/ui/screens/logbook/LogbookBoat.tsx` |
|  | `squero.workModes` | 2 | 2 | 24 | 22 | `i18n/index: squero.workModes[mode]` | `src/i18n/index.ts` |
|  | `art.alts` | 9 | 1 | 24 | 23 | `EventModal: art.alts[event.kind]` | `src/ui/components/EventModal.tsx` |
|  | `logbook.reputation` | 12 | 0 | 24 | 24 | `CharterScreen: logbook.reputation[faction]` | `src/ui/screens/CharterScreen.tsx` |

## Dónde puede crecer copy sin lector

**Nada está sin leer hoy:** las reservadas son 0, así que no hay copy huérfana. El riesgo que este informe mide no es ese, sino el otro: dónde una hoja *nueva* entra ya leída.

Las raíces calculadas que más hojas sostienen solas:

- `knowledge` — 72 hojas sin lector estático, cubiertas por `LogbookKnowledgeAside: knowledge[cardId]` (src/ui/screens/logbook/LogbookKnowledgeAside.tsx).
- `logbook.templates` — 48 hojas sin lector estático, cubiertas por `i18n/index: logbook.templates[entry.templateKey]` (src/i18n/index.ts).
- `passengers` — 40 hojas sin lector estático, cubiertas por `CharterScreen: passengers[id], the ten-card deck of §5.17` (src/ui/screens/CharterScreen.tsx).
- `prep.zones` — 21 hojas sin lector estático, cubiertas por `LogbookToday: prep.zones[game.sortie.zone]` (src/ui/screens/logbook/LogbookToday.tsx).
- `sailEditor.emblems` — 20 hojas sin lector estático, cubiertas por `SqueroBlueprint: sailEditor.emblems[symbolId]` (src/ui/screens/squero/SqueroBlueprint.tsx).

Una hoja añadida dentro de cualquiera de esos subárboles cuenta como leída el día que nace, sin que nadie toque una pantalla: eso es lo que la guarda no puede distinguir y lo que conviene mirar cuando alguna de esas raíces crece.

Los espacios más grandes son `logbook` (183), `squero` (141), `sailEditor` (87): ahí es donde más caro sale una clave huérfana, porque cada una son tres cadenas.

## Presupuesto de los lectores calculados

Cada lector calculado puede sostener **24** hojas sin holgura, salvo los que se nombran abajo porque su tamaño lo pone el contenido y no la interfaz. El umbral y sus excepciones viven en un solo sitio ([computed-reads.ts](tools/i18n/computed-reads.ts)) y `tests/unit/catalog-coverage.test.ts` falla si alguna raíz lo pasa: crecer dentro de un lector calculado es una decisión, no un accidente.

Las excepciones, y el contenido que las justifica:

- `knowledge` — 72 hojas. §9.3: 24 cartas × nombre, descripción y efecto.
- `logbook.templates` — 48 hojas. §9.7: una plantilla por línea, en los tres idiomas.
- `passengers` — 40 hojas. §5.17: diez fichas × título, prompt y las dos decisiones.

Los que se llenan antes: `knowledge` (72/72), `logbook.templates` (48/48), `passengers` (40/40), `prep.zones` (21/24). Una hoja nueva dentro de cualquiera de ellos pone la guarda en rojo hasta que alguien decida qué es esa copy.

