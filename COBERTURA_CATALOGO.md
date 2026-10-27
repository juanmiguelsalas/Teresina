# Cobertura del catálogo, por espacio

Generado por `npm run catalog:coverage` ([tools/i18n/catalog-coverage.ts](tools/i18n/catalog-coverage.ts)); `tests/unit/catalog-coverage.test.ts` lo regenera y falla si este archivo y el escáner se separan, así que los números son tan viejos como la última pasada de tests. No se edita a mano.

**Las tres columnas.** Cada hoja del catálogo inglés cae en una sola:

- **estática** — un archivo de `src` nombra la hoja (`strings.land.title`, un alias suyo, o un literal que es el camino de la hoja).
- **calculada** — ningún lector la nombra, pero una consulta en tiempo de ejecución **declarada** cubre su subárbol (`strings.species[id]`, `Object.entries(t.eras)`).
- **reservada** — ni una cosa ni la otra, con el motivo escrito. Hoy está vacía por construcción: la guarda no admite reservas desde que la pantalla de pasajeros (§5.17) llegó, así que una hoja aquí es la fuga que `catalog-usage.test.ts` hace fallar.

El **×3** es que cada hoja existe en tres idiomas: son las cadenas que hay que mantener, no las claves. Que existan en tres no dice que las tres estén traducidas: eso lo miden las columnas de idioma de cada tabla y la sección *Idioma: qué línea es la inglesa*.

## Resumen

- Hojas del catálogo: **1.114** (3.342 cadenas).
- Leídas de forma estática: **667** (59.9 %).
- Cubiertas por una clave calculada declarada: **409** (36.7 %), en 41 raíces.
- Raíces calculadas por encima de su presupuesto: **0** (el tope está en [computed-reads.ts](tools/i18n/computed-reads.ts)).
- Espacios por encima de su presupuesto: **1** (el tope está en [space-budgets.ts](tools/i18n/space-budgets.ts)).
- Reservadas con motivo: **38**.
- Sin lector y sin motivo: **38** — charter.landBtn, charter.landDesc, land.dayLabel, land.endDayBtn, land.gearLabel
- Copian el inglés sin excepción acordada: **0** (0 en `it`, 0 en `es`).
- Traducciones sospechosas —casi el inglés sin acuerdo: **0** (0 en `it`, 0 en `es`), de 2.138 líneas medidas contra los dos umbrales: 80 % del vocabulario con 90 % de la longitud, o 2 letra(s) cambiadas con las palabras inglesas escritas otra vez.
- Comparten el inglés con una excepción escrita ([shared-english.ts](tools/i18n/shared-english.ts)): **45** hojas.

## Por espacio

La primera columna y las dos que siguen a `hojas` son el **presupuesto del espacio**: `⚠` marca el que ya está en su tope (`holgura` `0`) y `⚠⚠` el que lo pasó, y la fila `total` no lleva tope porque lo que se acuerda es un espacio, no el catálogo. El apartado *Presupuesto de los espacios* dice de dónde sale cada número. Las cinco últimas columnas son la mitad de idioma: `it = en` y `es = en` cuentan las hojas de ese espacio cuya línea italiana o española es **la inglesa** sin una excepción acordada detrás —lo que `catalog-completeness.test.ts` hace fallar—, `it ≈ en` y `es ≈ en` las que **casi** lo son (sección *Traducciones sospechosas*), y `acordadas` las que comparten el inglés en [shared-english.ts](tools/i18n/shared-english.ts) con el motivo escrito. Se miden sobre las hojas del espacio, así que una hoja copiada en los dos idiomas cuenta en las dos columnas.

| | espacio | hojas | presupuesto | holgura | ×3 | estáticas | calculadas | reservadas | % estáticas | it = en | it ≈ en | es = en | es ≈ en | acordadas |
| --- | --- | --: | --: | --: | --: | --: | --: | --: | --: | --: | --: | --: | --: | --: |
| ⚠ | `logbook` | 183 | 183 | 0 | 549 | 93 | 90 | 0 | 8.3 % | 0 | 0 | 0 | 0 | 8 |
| ⚠ | `squero` | 141 | 141 | 0 | 423 | 139 | 2 | 0 | 12.5 % | 0 | 0 | 0 | 0 | 4 |
| ⚠ | `sailEditor` | 87 | 87 | 0 | 261 | 31 | 56 | 0 | 2.8 % | 0 | 0 | 0 | 0 | 6 |
| ⚠ | `knowledge` | 72 | 72 | 0 | 216 | 0 | 72 | 0 | 0.0 % | 0 | 0 | 0 | 0 | 0 |
| ⚠ | `sea` | 72 | 72 | 0 | 216 | 54 | 18 | 0 | 4.8 % | 0 | 0 | 0 | 0 | 1 |
| ⚠ | `harbor` | 55 | 55 | 0 | 165 | 45 | 10 | 0 | 4.0 % | 0 | 0 | 0 | 0 | 1 |
| ⚠ | `navalLab` | 52 | 52 | 0 | 156 | 44 | 8 | 0 | 3.9 % | 0 | 0 | 0 | 0 | 0 |
| ⚠ | `prep` | 47 | 47 | 0 | 141 | 17 | 30 | 0 | 1.5 % | 0 | 0 | 0 | 0 | 5 |
| ⚠ | `passengers` | 40 | 40 | 0 | 120 | 0 | 40 | 0 | 0.0 % | 0 | 0 | 0 | 0 | 0 |
| ⚠⚠ | `land` | 38 | 24 | -14 | 114 | 2 | 0 | 36 | 0.2 % | 0 | 0 | 0 | 0 | 1 |
| ⚠ | `market` | 33 | 33 | 0 | 99 | 28 | 5 | 0 | 2.5 % | 0 | 0 | 0 | 0 | 2 |
| ⚠ | `osteria` | 32 | 32 | 0 | 96 | 23 | 9 | 0 | 2.1 % | 0 | 0 | 0 | 0 | 2 |
| ⚠ | `common` | 31 | 31 | 0 | 93 | 18 | 13 | 0 | 1.6 % | 0 | 0 | 0 | 0 | 1 |
| ⚠ | `settlement` | 27 | 27 | 0 | 81 | 19 | 8 | 0 | 1.7 % | 0 | 0 | 0 | 0 | 0 |
| ⚠ | `nav` | 26 | 26 | 0 | 78 | 20 | 6 | 0 | 1.8 % | 0 | 0 | 0 | 0 | 1 |
| ⚠ | `charter` | 25 | 25 | 0 | 75 | 23 | 0 | 2 | 2.1 % | 0 | 0 | 0 | 0 | 0 |
| ⚠ | `dawn` | 24 | 24 | 0 | 72 | 16 | 8 | 0 | 1.4 % | 0 | 0 | 0 | 0 | 7 |
|  | `prologue` | 22 | 24 | 2 | 66 | 22 | 0 | 0 | 2.0 % | 0 | 0 | 0 | 0 | 0 |
|  | `title` | 18 | 24 | 6 | 54 | 14 | 4 | 0 | 1.3 % | 0 | 0 | 0 | 0 | 1 |
|  | `weather` | 15 | 24 | 9 | 45 | 0 | 15 | 0 | 0.0 % | 0 | 0 | 0 | 0 | 3 |
|  | `save` | 14 | 24 | 10 | 42 | 14 | 0 | 0 | 1.3 % | 0 | 0 | 0 | 0 | 1 |
|  | `species` | 14 | 24 | 10 | 42 | 0 | 14 | 0 | 0.0 % | 0 | 0 | 0 | 0 | 0 |
|  | `epilogue` | 13 | 24 | 11 | 39 | 13 | 0 | 0 | 1.2 % | 0 | 0 | 0 | 0 | 0 |
|  | `handover` | 12 | 24 | 12 | 36 | 12 | 0 | 0 | 1.1 % | 0 | 0 | 0 | 0 | 0 |
|  | `art` | 9 | 24 | 15 | 27 | 8 | 1 | 0 | 0.7 % | 0 | 0 | 0 | 0 | 1 |
|  | `night` | 6 | 24 | 18 | 18 | 6 | 0 | 0 | 0.5 % | 0 | 0 | 0 | 0 | 0 |
|  | `eventModal` | 4 | 24 | 20 | 12 | 4 | 0 | 0 | 0.4 % | 0 | 0 | 0 | 0 | 0 |
|  | `footer` | 2 | 24 | 22 | 6 | 2 | 0 | 0 | 0.2 % | 0 | 0 | 0 | 0 | 0 |
|  | `total` | 1.114 | — | — | 3.342 | 667 | 409 | 38 | 59.9 % | 0 | 0 | 0 | 0 | 45 |

## Por subespacio (los de 8 hojas o más, de mayor a menor)

| subespacio | hojas | ×3 | estáticas | calculadas | reservadas | it = en | it ≈ en | es = en | es ≈ en | acordadas |
| --- | --: | --: | --: | --: | --: | --: | --: | --: | --: | --: |
| `logbook.templates` | 48 | 144 | 0 | 48 | 0 | 0 | 0 | 0 | 0 | 1 |
| `squero.blueprint` | 45 | 135 | 45 | 0 | 0 | 0 | 0 | 0 | 0 | 1 |
| `squero.diagnostics` | 45 | 135 | 45 | 0 | 0 | 0 | 0 | 0 | 0 | 1 |
| `logbook.boat` | 36 | 108 | 19 | 17 | 0 | 0 | 0 | 0 | 0 | 0 |
| `logbook.chronicle` | 26 | 78 | 14 | 12 | 0 | 0 | 0 | 0 | 0 | 0 |
| `sea.events` | 26 | 78 | 26 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| `logbook.family` | 22 | 66 | 13 | 9 | 0 | 0 | 0 | 0 | 0 | 0 |
| `prep.zones` | 21 | 63 | 0 | 21 | 0 | 0 | 0 | 0 | 0 | 0 |
| `sailEditor.emblems` | 20 | 60 | 0 | 20 | 0 | 0 | 0 | 0 | 0 | 2 |
| `harbor.landmarks` | 15 | 45 | 15 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| `logbook.accounts` | 15 | 45 | 15 | 0 | 0 | 0 | 0 | 0 | 0 | 1 |
| `sailEditor.patterns` | 14 | 42 | 0 | 14 | 0 | 0 | 0 | 0 | 0 | 0 |
| `squero.outcomes` | 13 | 39 | 13 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| `logbook.reputation` | 12 | 36 | 12 | 0 | 0 | 0 | 0 | 0 | 0 | 3 |
| `market.buyerSpecs` | 12 | 36 | 12 | 0 | 0 | 0 | 0 | 0 | 0 | 1 |
| `sailEditor.presets` | 12 | 36 | 0 | 12 | 0 | 0 | 0 | 0 | 0 | 3 |
| `squero.log` | 12 | 36 | 12 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| `prologue.specs` | 10 | 30 | 10 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| `sailEditor.palette` | 10 | 30 | 0 | 10 | 0 | 0 | 0 | 0 | 0 | 0 |
| `art.alts` | 9 | 27 | 8 | 1 | 0 | 0 | 0 | 0 | 0 | 1 |
| `common.phases` | 9 | 27 | 0 | 9 | 0 | 0 | 0 | 0 | 0 | 0 |
| `harbor.homeOptions` | 9 | 27 | 9 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| `osteria.rumors` | 9 | 27 | 0 | 9 | 0 | 0 | 0 | 0 | 0 | 0 |
| `prep.crewRoster` | 9 | 27 | 0 | 9 | 0 | 0 | 0 | 0 | 0 | 3 |
| `squero.workshop` | 9 | 27 | 9 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| `dawn.windDirections` | 8 | 24 | 0 | 8 | 0 | 0 | 0 | 0 | 0 | 7 |
| `navalLab.eras` | 8 | 24 | 0 | 8 | 0 | 0 | 0 | 0 | 0 | 0 |
| `settlement.seasonalInterludes` | 8 | 24 | 0 | 8 | 0 | 0 | 0 | 0 | 0 | 0 |

## Idioma: qué línea es la inglesa

`catalog-completeness.test.ts` exige que cada hoja italiana y española **difiera** de la inglesa salvo donde [shared-english.ts](tools/i18n/shared-english.ts) lo permite por escrito. Esto es esa misma medida leída como mapa: primero las copias —el inglés en `it` o `es` sin excepción— y después las excepciones que hoy están en vigor, con las que ya no describen nada aparte.

Las copias son coincidencia **exacta de la cadena**. La sección que sigue a esta mide lo que esa comparación deja pasar: la misma línea inglesa con la puntuación, la caja o el espaciado cambiados.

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
| `land` | 1 | 38 | `land.squeroTitle` |
| `market` | 2 | 33 | `market.buyerSpecs.chioggia.multiplier`, `market.sidebarTitle` |
| `osteria` | 2 | 32 | `osteria.title`, `osteria.trumpLabel` |
| `common` | 1 | 31 | `common.cambiali` |
| `nav` | 1 | 26 | `nav.morale` |
| `dawn` | 7 | 24 | `dawn.windDirections.bora`, `dawn.windDirections.garbino`, `dawn.windDirections.levante`, `dawn.windDirections.maestrale`, `dawn.windDirections.ostria`, `dawn.windDirections.ponente`, `dawn.windDirections.tramontana` |
| `title` | 1 | 18 | `title.eras.e3` |
| `weather` | 3 | 15 | `weather.bora_1`, `weather.bora_2`, `weather.maestrale_2` |
| `save` | 1 | 14 | `save.slotLabel` |
| `art` | 1 | 9 | `art.alts.titleHero` |

Los espacios sin ninguna hoja acordada (12 de 28) se leen enteros como traducción: `knowledge`, `navalLab`, `passengers`, `settlement`, `charter`, `prologue`, `species`, `epilogue`, `handover`, `night`, `eventModal`, `footer`.

Para trabajarlo: `npm run catalog:worklist` escribe esas líneas por espacio —la clave, el inglés y lo que el catálogo tiene hoy— en una lista que se puede ir tachando.

## Traducciones sospechosas: qué línea casi es la inglesa

La guarda compara cadenas, así que el inglés al que se le quita el punto final, se le bajan las mayúsculas o se le duplican los espacios **no** es una copia y pasa; y al que se le cambia una letra, tampoco: la cadena cambió. Esta medida es para ese hueco, y son **dos pruebas independientes**: la línea se marca si pasa cualquiera de las dos.

- **Las palabras.** Compara las palabras de las dos líneas —sin puntuación, sin mayúsculas y sin números, porque un año o una eslora se escriben igual en los tres idiomas— y marca cuando se comparte al menos el **80 %** del vocabulario del inglés y el **90 %** de la longitud visible: es el inglés con la puntuación, la caja o el espaciado cambiados.
- **Las letras.** Compara las letras de las dos líneas —con la caja, los acentos, la puntuación y los números aparte, porque nada de eso es una letra— y marca cuando la línea está a **2** letras o menos de la inglesa y cada palabra que cambió es **la palabra inglesa escrita otra vez**: o conserva sus dos extremos (`receive` / `recieve`) o tiene las mismas letras en otro orden (`campaign` / `campaing`). Ese es el inglés con una errata encima, y es lo que la comparación de palabras no puede ver: cambiar una letra dentro de una palabra deja el vocabulario compartido en un tercio, muy por debajo de su umbral.

Las dos comparten los mínimos —**2** palabras y **8** letras— para que un nombre, un código o una unidad no cuenten, y los dos umbrales viven en [language-usage.ts](tools/i18n/language-usage.ts) y no aquí, para que haya un número y no dos.

**Ninguna línea pasa ninguno de los dos umbrales:** 0 en `it` y 0 en `es`, de las 2.138 líneas medidas.

### El margen: qué queda dentro de cada ventana sin llegar a marcarse

Un cero no dice nada por sí solo —«aquí no hay nada cerca» y «aquí hay diez cosas a un paso» son estados distintos del catálogo, y solo el segundo es un margen en el que se puede confiar—, así que cada ventana se imprime con lo que tiene dentro.

**Por palabras.** Lo más cerca que está el catálogo sin pasar ese umbral —de las 2.138 parejas medidas, 2.138 no las marca ninguna de las dos pruebas—:

| idioma | hoja | vocabulario | longitud | inglés | esa línea |
| --- | --- | --: | --: | --- | --- |
| `it` | `logbook.boat.heirlooms.assunta_penelo.name` | 67 % | 74 % | “Assunta Penelo” | “Penelo dell’Assunta” |
| `it` | `harbor.landmarks.home.subtitle` | 67 % | 60 % | “Borgo Marina Quarter” | “Borgo Marina” |
| `es` | `logbook.boat.scarRegion` | 50 % | 100 % | “Region %{region}” | “Región %{region}” |
| `es` | `nav.eras.e1` | 50 % | 100 % | “Era I: Sail” | “Era I: Vela” |
| `it` | `nav.eras.e1` | 50 % | 100 % | “Era I: Sail” | “Era I: Vela” |

El más cercano por vocabulario es `logbook.boat.heirlooms.assunta_penelo.name` en `it`, con el **67 %** del inglés: 13 % por debajo del umbral. Ese es el margen que queda antes de que esta medida tenga algo que decir, y por eso se imprime aunque hoy no marque nada.

**Por letras.** De las 2.138 parejas medidas, **29** líneas legítimas están a una letra de la inglesa y **50** a dos. Contadas así, esas 79 no se distinguen de 79 erratas: la distancia sola no separa nada, y por eso lo que separa es la *forma* del cambio. Dos compuertas las dejan pasar, y las dos son condiciones que el inglés con una errata encima no cumple:

- **El mínimo compartido** —2 palabras y 8 letras— deja fuera 69 de las 79: son etiquetas de una sola palabra, donde una letra distinta es otra palabra y no una errata (`Satisfaction` / `Satisfacción`, `Continue` / `Continua`).
- **La forma** deja fuera las 10 restantes: están abajo, y en ninguna la palabra inglesa está escrita otra vez, que es lo que las hace traducciones y no deslices.

Las 10 que quedan dentro de la ventana de distancia, pasan los mínimos y **no** son un desliz —y que esta medida, por tanto, no marca (todas)—:

| idioma | letras | hoja | inglés | esa línea |
| --- | --: | --- | --- | --- |
| `it` | 1 | `logbook.accounts.lireEquivalent` | “Equivalent in Lire” | “Equivalente in Lire” |
| `it` | 1 | `logbook.boat.scarRegion` | “Region %{region}” | “Regione %{region}” |
| `it` | 1 | `save.importBtn` | “Import file” | “Importa file” |
| `es` | 1 | `squero.diagnostics.riggingNote` | “Tension firm” | “Tensión firme” |
| `it` | 1 | `weather.garbino_1` | “Garbino (SW) 1.” | “Garbino (SO) 1.” |
| `it` | 2 | `market.buyerSpecs.bellaria.multiplier` | “x1.35 premium” | “x1.35 premio” |
| `es` | 2 | `sailEditor.presets.scarpa.family` | “Scarpa of Pellestrina” | “Scarpa de Pellestrina” |
| `it` | 2 | `sailEditor.presets.scarpa.family` | “Scarpa of Pellestrina” | “Scarpa di Pellestrina” |
| `es` | 2 | `sailEditor.presets.vianello.family` | “Vianello of Sottomarina” | “Vianello de Sottomarina” |
| `it` | 2 | `sailEditor.presets.vianello.family` | “Vianello of Sottomarina” | “Vianello di Sottomarina” |

La frase legítima más cercana que **no** pasa ninguna de las dos compuertas —y que esta medida, por tanto, no ve— está a **3** letras: `nav.densityCompact` en `it`, “density — compact” / “densità — compatta”, que es una terminación. Ese es el margen de las letras: no es una distancia sino una forma, y son las terminaciones añadidas o cambiadas y las palabras enteras intercambiadas (`Import file` / `Importa file`, `of` / `di`) las que quedan del lado seguro. Un borde conviene decir en voz alta: una errata en la **primera o en la última** letra de una palabra no se marca, porque ahí es exactamente donde viven las terminaciones legítimas.

Una línea marcada aquí no cierra ninguna puerta —la guarda es `catalog-completeness.test.ts`, y esto es una medida que puede equivocarse—, pero se queda en el informe hasta que alguien la traduzca o explique por qué se lee en inglés. Las marcadas y las copias salen juntas, por espacio, en la lista que escribe `npm run catalog:worklist`.

## Presupuesto de los espacios

Cada espacio de primer nivel puede sostener **24** hojas sin decirlo —el mismo número que el defecto de los lectores calculados, y por el mismo motivo: eso es lo que una pantalla nombra una a una—, salvo los que se nombran abajo porque el juego les pidió más. El tope se mide sobre las hojas del espacio (el primer número de su fila), no sobre la mitad calculada: una hoja son tres cadenas en los tres idiomas, y eso se paga igual si la nombra una pantalla o la sostiene una consulta. El umbral y sus excepciones viven en un solo sitio ([space-budgets.ts](tools/i18n/space-budgets.ts)) y `tests/unit/catalog-coverage.test.ts` falla si algún espacio lo pasa.

**⚠ 1 espacio(s) por encima de su presupuesto** — copy que entró sin que nadie lo decidiera:

- `land`: 38 hojas y un presupuesto de 24 (14 de más). Quita esas hojas de ahí, o sube el presupuesto con su motivo en `space-budgets.ts`.

Los 15 espacios que sostienen más de 24 hojas, y lo que cada uno tiene:

- `logbook` — 183 hojas. el cuaderno entero: las pestañas de jornada, barco, crónica, familia, cuentas y reputación, más las 48 plantillas de §9.7.
- `squero` — 141 hojas. el astillero: el plano (45 rótulos), el diagnóstico (45), el diario de taller y los resultados de la obra.
- `sailEditor` — 87 hojas. el editor de velas: cuatro listas por identificador —emblemas (20), patrones (14), presets (12) y paleta (10)— más sus rótulos.
- `knowledge` — 72 hojas. §9.3: 24 cartas × nombre, descripción y efecto, leídas por `knowledge[cardId]`.
- `sea` — 72 hojas. la tabla del mar: 26 eventos y los resúmenes por profundidad, rumbo y trimado en una pantalla de datos.
- `harbor` — 55 hojas. el puerto: 15 hitos con sus opciones de hogar, más la hidrografía del canal (marea, tendencia y barra).
- `navalLab` — 52 hojas. el laboratorio naval: las lecturas de cada era, viento y carta de tiempo.
- `prep` — 47 hojas. la preparación de la salida: las 21 hojas de las zonas de pesca y el registro de tripulación.
- `passengers` — 40 hojas. §5.17: las diez fichas del muelle de fletamento × título, prompt y las dos decisiones.
- `market` — 33 hojas. la lonja: los compradores con sus especificaciones por puerto y el lado de la pizarra.
- `osteria` — 32 hojas. la taberna: las nueve habladurías y las etiquetas de la briscola.
- `common` — 31 hojas. las palabras que no son de ninguna pantalla: fases, estaciones y unidades, compartidas.
- `settlement` — 27 hojas. la liquidación: los interludios por estación y las etiquetas del balance.
- `nav` — 26 hojas. el marco de navegación: pestañas, eras y moral, presentes en todas las pantallas.
- `charter` — 25 hojas. el muelle de fletamento: sus propios rótulos de §5.17, aparte del mazo de pasajeros.

Los otros 13 espacios del catálogo viven del defecto, sin nada escrito: su tope son las mismas 24 hojas, y una hoja nueva en ellos avisa a partir de ahí.

Los que se llenan antes: `logbook` (183/183), `squero` (141/141), `sailEditor` (87/87), `knowledge` (72/72), `sea` (72/72). Una hoja nueva dentro de cualquiera de ellos pone la guarda en rojo hasta que alguien suba ese número con su motivo.

Sin llegar a su tope, los que están más cerca de él: `prologue` (22/24, 2 de holgura), `title` (18/24, 6 de holgura), `weather` (15/24, 9 de holgura). Una hoja nueva en cualquiera de ellos los deja a una o dos de la guarda.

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

**Nada está sin leer hoy:** las reservadas son 38, así que no hay copy huérfana. El riesgo que este informe mide no es ese, sino el otro: dónde una hoja *nueva* entra ya leída.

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

