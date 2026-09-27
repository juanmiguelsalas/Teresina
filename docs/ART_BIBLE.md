# Biblia visual — TERESINA

> Documento derivado de `TERESINA_DESIGN_GUIDE.md` §10. Es la referencia para
> producir, revisar y reemplazar el arte del juego.

Los prompts van **en inglés** aunque este documento esté en español: es lo que
entienden los modelos, y mantenerlos en un solo idioma evita derivas de estilo
entre generaciones.

---

## 1. La idea que decide todo: la lista de §10.5 no es una lista de generación

`§10.5` cuenta ~300 assets, pero **no todos son el mismo problema**. El error caro
sería pedirle 18 capas del barco generadas por separado: no van a registrar entre
sí, y la alineación de píxeles no se pide por prompt. La guía ya resuelve esto en
un sitio —las velas son procedurales— y la regla se extiende.

| Clase              | Qué es                                     | Quién lo hace                          | Volumen |
| ------------------ | ------------------------------------------ | -------------------------------------- | ------- |
| **A · Generativo** | Fondos, retratos, viñetas, cartas, climas  | IA + posproceso de paleta              | 210     |
| **B · Compuesto**  | Una lámina base generada + capas derivadas | IA para la base, código para las capas | 7       |
| **C · Procedural** | Velas, iconos, agua, FX, **todo el texto** | Código, sin IA                         | 24      |

**Regla de clase C que no se negocia: la IA nunca dibuja texto.** Un modelo no
ortografía. El name board «TERESINA», los carteles de hotel, el tablón de la
pescheria, los nombres de especie y las etiquetas del portocanale se componen en
`tools/art/text-composite.ts` con fuentes reales.

La regla está blindada en dos capas independientes:

- la regla de ESLint `teresina/no-generated-text`, que falla el build;
- `tools/art/validate.ts`, que es `npm run content:check` y falla en CI.

Ambas aceptan una única excepción documentada, `$textExceptionBlocks` en
`content/art/prompts.json`, y cada entrada debe declarar su motivo.

---

## 2. Paleta: el 12-color como contrato duro

La paleta de §10.2 es cerrada y pequeña. Es una ventaja y se explota con una
técnica concreta:

> **Palette snap post-proceso.** Se genera libremente y después un script mapea
> la imagen a los 12 colores con una máscara de textura de pincel (~70 % al color
> más cercano, ~30 % de ruido de pincel preservado) para que no quede
> posterizada. Después, el grading de era como segunda pasada.

Con esto la deriva de estilo **es imposible por construcción**, sin importar el
modelo ni cuándo se generó cada asset. Es determinista, revisable y barato. Si
más adelante entra arte pintado real, el mismo script pasa a ser el validador de
coherencia.

`tools/art/palette-snap.ts` además **limita el snapping a los colores disponibles
en la era del asset**: un retrato de la Era I no puede derivar en azul de vela, y
nada puede usar los sintéticos salvo en velas de la Era III+.

Reglas de uso:

- **Sail blue `#2F5D7C`** — solo Eras II+.
- **Los tres sintéticos** (`#D2362A`, `#E07A22`, `#3F7F4A`) — solo velas, solo Era III+. Aparecer en cualquier otro sitio es un bug, y `validate.ts` falla si la puerta se cierra.
- **Warm wood `#8A5A34`** = reparación tradicional. **Filler grey `#8C8C88`** = reparación rápida. Esos dos colores _son_ la codificación narrativa de §5.7.5: el jugador debe poder leer el historial del barco en la imagen sin leer una línea.
- **Pitch black `#1E1B18`** es casco _y_ texto. El casco negro de la Teresina es hecho histórico [H] (§2.1), no una decisión estética.
- El outline de una vela es siempre pitch black, sea cual sea el color de la vela.

### Grading por era

`tools/art/era-grade.ts`, con los valores de §10.3. En el juego vivo es un
`ColorMatrixFilter` de PixiJS sobre la **capa de mundo**, nunca sobre la UI
(§10.3). Offline se hornea en el PNG para que el arte exportado y el juego
coincidan.

| Era         | Saturación | Tinte          | Extra                           | Mood                 |
| ----------- | ---------- | -------------- | ------------------------------- | -------------------- |
| Prólogo / I | 0.55       | `#F2D8A7` 12 % | —                               | sepia cálido         |
| II          | 1.15       | —              | contraste +10 %                 | postal saturada      |
| III         | 0.90       | `#F4C9C0` 10 % | sombras levantadas (gamma 0.95) | pastel de hotel      |
| IV          | 0.60       | `#9BA08A` 15 % | —                               | apagado, sucio       |
| Epílogo     | 1.00       | —              | —                               | luz limpia de taller |

---

## 3. Bloques de prompt

Viven en `content/art/prompts.json` y se componen con `{{TOKEN}}`. **Se copian
literalmente**: la deriva entre lotes es exactamente el fallo que este archivo
existe para evitar.

### 3.1 `STYLE` — bloque maestro, verbatim

```
flat-lit 2D painted illustration, visible loose brushwork, naive marine
painting, gouache and oil poster texture, matte flat colors, simplified
shapes, soft edges, Adriatic coastal fishing village, Romagna coast
Italy 1940s-1990s
```

### 3.2 `NEGATIVE` — verbatim

```
photograph, photorealistic, 3d render, cgi, octane, unreal engine, anime,
manga, cartoon line art, cel shading, glossy, neon, lens flare, bokeh,
depth of field, caption, watermark, signature, logo, ui, hud, frame,
border, distorted anatomy, extra fingers, modern clothing, modern boats,
skyscraper, car, smartphone, modern sunglasses
```

`modern` está ahí porque es la fuga número uno: cualquier modelo mete un coche o
un edificio de cristal en un puerto de 1948 si no se le excluye explícitamente.

Este bloque **menciona texto a propósito**, para forbiddinglo. Por eso la regla lo
exime y comprueba lo contrario: que siga conteniendo los términos de exclusión.

### 3.3 Bloques de era

| Bloque         | Clave                                                                                          |
| -------------- | ---------------------------------------------------------------------------------------------- |
| `ERA_PROLOGUE` | Murano 1948, madera húmeda, calafate y brea, luz fría de laguna                                |
| `ERA_I`        | postwar, pobreza, barco negro, casetas alquiladas, lienzo gastado, sin motores                 |
| `ERA_II`       | 1959-66, boom, primeros hoteles de playa, turistas con cámara, primeros motores fuera de borda |
| `ERA_III`      | 1972-80, turismo de masa, neón sobre asfalto mojado, cascos de fibra, tela sintética brillante |
| `ERA_IV`       | 1983-89, puerto cansado, grúa de draga, algas en el casco, luz plana, pintura desvaneciada     |
| `ERA_EPILOGUE` | taller de restauración, luz limpia de norte, herramientas, veta de alerce                      |

Los nombres de era del código son `e1..e4` pero los bloques usan numerales
romanos (`ERA_I`..`ERA_IV`), igual que la guía. Por eso existe el mapa `ERA_BLOCK`
en `tools/art/lib.ts`: construir el nombre con `toUpperCase()` produce `ERA_E1`,
que no existe.

### 3.4 Encuadre, luz y material

`FULL_PANORAMA` (horizonte en el tercio superior, sin figuras en primer plano),
`MIDGROUND`, `BUST` / `BUST_TIGHT` (retrato, tres cuartos mirando a la izquierda,
fondo oscuro liso), `PLATE` y `DETAIL`.

`PLATE` es obligatorio para toda clase B:

```
orthographic side elevation, flat even lighting, no perspective, subject
isolated on a plain flat background, entire subject in frame, centered, wide
margin on all sides, no ground shadow
```

Sin el margen no hay recorte posible.

Luz: `LIGHT_WARM`, `LIGHT_OVERCAST`, `LIGHT_MIDDAY`, `LIGHT_WINTER`,
`LIGHT_WORKSHOP`. Material: `MEDIUM_TEMPERA`, `MEDIUM_GOUACHE`, `MEDIUM_POSTER`,
`MEDIUM_WASH`.

El epílogo usa `MEDIUM_WASH`: §10.1 pide _restorers' technical drawings_ allí, así
que el estilo se aleja del resto del juego a propósito. Es el único momento donde
se rompe la house style, y es deliberado.

### 3.5 Restricciones de tono

```
Q_QUIET         quiet documentary mood, no dramatic gesture, no faces in focus,
                small human figures if any, composition weighted to the
                environment, gentle melancholy
Q_LEGIBLE_320   composition readable when reduced to 320 pixels wide, single
                clear focal point, generous negative space
```

Las dos salen directamente de §8.1. `no dramatic gesture` bloquea la épica por
defecto: las viñetas son observación, no _moments_. `no faces in focus` evita el
Uncanny Valley y hace que la gente sea parte del decorado, que es lo que hace
§8.1 con la muerte y la pérdida.

---

## 4. Plantillas

El orden de emisión es: `STYLE`, luego el **`body`**, luego los bloques de
encuadre, luego el `tail`.

El `body` es la frase que dice _qué_ se pinta, y es donde se usan los `vars`. Sin
él, las variables se declaran y nunca llegan al prompt: un error que ya se
cometió una vez y por eso ahora `validate.ts` falla si una plantilla generativa no
tiene `body`.

| Plantilla   | Clase | Lienzo    | Body                                                      |
| ----------- | ----- | --------- | --------------------------------------------------------- |
| `harbor`    | A     | 2048×1024 | `{{SUBJECT}}, {{ERA_PROP}}`                               |
| `village`   | A     | 2048×1024 | `{{SUBJECT}}, {{ERA_GROWTH}}`                             |
| `location`  | A     | 1536×1024 | `{{SUBJECT}}`                                             |
| `portrait`  | A     | 512×512   | `...{{CHAR_DESC}}, {{EXPRESSION}} expression, {{PERIOD}}` |
| `weather`   | A     | 512×768   | `...{{WIND_DESC}}, {{SEA_STATE}}, {{STRENGTH}}`           |
| `species`   | A     | 512×384   | `a single specimen illustration of one {{SPECIES}}`       |
| `special`   | A     | 512×384   | ídem                                                      |
| `passenger` | A     | 512×512   | ídem de `portrait`                                        |
| `vignette`  | A     | 1024×576  | `{{SCENE_DESC}}`                                          |
| `scar`      | A     | 512×512   | `{{SUBJECT}}`                                             |
| `boat_base` | B     | 2048×1024 | `{{SUBJECT}}`                                             |
| `bow_art`   | B     | 1024×1024 | `{{SUBJECT}}, {{WEAR}}`                                   |
| `sea_chart` | A     | 2048×1024 | `{{SUBJECT}}` — única excepción de texto                  |
| `icon`      | C     | 128×128   | — sin bloques: nunca llega a un modelo                    |

### Notas por plantilla

**`harbor`** — las estaciones no son assets distintos: son `ERA_PROP` sobre la
misma escena más el grading. La nieve de 1956, las sombrillas de verano, la
mareggiata del 66 y el slico de algas del 89 son props, no regeneraciones.

**`village`** — `ERA_GROWTH` es el argumento visual de que el pueblo cambió
(§2.3, §6): de casas bajas sin hoteles a Torres de hormigón a medio cerrar. No es
opcional.

**`weather`** — el `tail` fija horizonte y encuadre idénticos en las 16 cartas.
Sin eso el mazo deja de ser un mazo y el jugador no puede escanearlo, que es la
función de diseño de §5.2.

> **Bora y scirocco tienen perfiles de daño opuestos en §5.2.4 y deben distinguirse
> de un vistazo.** Es información de juego, no decoración. Está anotado en el
> manifest de esos assets para que no se pierda en una revisión.

**`species` / `special`** — 14 ilustraciones, no 42: §10.5 dice _size shown by
frame, not new art_, así que S/M/L cambia el marco y reutiliza la misma imagen.

**`sea_chart`** — es un _documento_. El modelo escribe cifras de sonda ilegibles
como textura, y todas las etiquetas legibles las compone `text-composite.ts` con
una fuente real.

---

## 5. El barco: clase B, y aquí está el trabajo real

`PLATE` es obligatorio y el prompt genera **una sola elevación ortográfica** del
bragozzo. De ahí se derivan las capas de §10.4. La clasificación honesta de cómo
se consigue cada una:

| #      | Capa                              | Cómo                                                                                           |
| ------ | --------------------------------- | ---------------------------------------------------------------------------------------------- |
| 0, 17  | Agua, espuma                      | **C** · shader/partículas. Es clima, no ilustración.                                           |
| 1      | Planchado del casco               | **B** · recorte de la placa base                                                               |
| 2      | Variación de madera               | **B/C** · semilla, ruido multipoctava                                                          |
| 3      | Decales de cicatriz (12 regiones) | **A** · 36 marcas: 3 variantes × 3 severidades × 4 tipos de región                             |
| 4      | Overlays de reparación            | **C** · warm wood / filler grey / plank nueva. Geometría, y **el color es semántica de juego** |
| 5, 6   | Pintura y máscara de desgaste     | **C** · tint + máscara procedural por condición                                                |
| 7      | **Proa: paloma y ángel**          | **A** · lámina propia con su propio prompt                                                     |
| 8      | Name board «TERESINA»             | **C** · texto compuesto con fuente. **Prohibido generar**                                      |
| 9      | Cubierta y escotillas             | **C** · por refit                                                                              |
| 10, 11 | Mástiles y obenque                | **B** · recorte + líneas vectoriales                                                           |
| 12     | Velas                             | **C** · primitivas vectoriales → `RenderTexture` → `MeshPlane` (ya lo especifica §10.4)        |
| 13     | Penèlo                            | **C** · pequeño, se dibuja                                                                     |
| 14     | Escape de motor                   | **C** · partículas, Era II+                                                                    |
| 15     | Bastidor de draga                 | **C** · geometría, Era IV                                                                      |
| 16     | Figuras de tripulación            | **A** como siluetas, o **C**                                                                   |

La paloma y el ángel merecen prompt propio porque están fijados por la historia
[H] (§2.1) y son la primera memoria del epílogo:

```
the painted bow art of an Adriatic fishing boat: a white dove in flight and
a small music-playing angel, hand-painted folk decoration, naive devotional
style, flat opaque paint, slightly uneven brush edges, on black tarred wood,
{{WEAR}}
```

`{{WEAR}}` recorre tres estados: `fresh paint, brush edges still clean`,
`paint worn thin, the black showing through`, `badly worn, flaking, half the
shape lost`. El desgaste de la proa es una de las tres salidas posibles del
epílogo, así que no es un detalle.

---

## 6. Protocolo de consistencia

Cinco reglas, en orden de importancia:

1. **Nada se genera sin `STYLE` y `NEGATIVE` completos.** Ninguna excepción. `validate.ts` falla si una plantilla generativa no los usa.
2. **Seed estable.** Se deriva de la clave del asset con FNV-1a, así que no puede desincronizarse. Un `seed` explícito en el manifest existe para re-tirar un asset a propósito.
3. **Palette snap obligatorio antes de integrar.** Sin él, la coherencia depende de la suerte.
4. **Una revisión humana por lote de 20 assets** antes de que entren al juego. El objetivo no es «se ve bien», es «se ve como el mismo juego».
5. **Referencias antes que descripciones.** Para todo lo que tenga que parecerse a otra cosa ya generada, la imagen de referencia entra en el _conditioning_, no solo su descripción textual.

### Retratos: el problema difícil

Nina e Ivo a 3 edades, Bepi y Lucia a 2, tres expresiones cada uno. La consistencia
no se pide por prompt, se construye por proceso:

1. **Hoja de personaje**: un retrato definitivo por personaje, seed fija.
2. **Derivación por imagen-a-imagen** de esa referencia para cada edad y expresión.
3. Las tres expresiones de una entrada comparten familia de seed, para que se lean como una persona.

En el manifest, un retrato declara `variants` con `neutral` / `warm` / `worried`
(las tres que pide §10.5) y el compositor las expande a archivos `@neutral`,
`@warm`, `@worried`.

> **Fallback**: si la consistencia de ageing falla, bajar a **retratos en
> silueta con paleta** para los personajes de más de 2 edades. Pierde acting,
> gana coherencia, y encaja con el tono. Es preferible a 9 retratos de Nina que
> claramente son tres personas distintas.

### Vistas del progreso

- `npx tsx tools/art/gen-manifest.ts` — regenera `content/art/manifest.json`
- `npx tsx tools/art/compose.ts --write` — resuelve los 303 prompts y escribe `prompts.resolved.json` + `prompts.batch.tsv`
- `npx tsx tools/art/palette-snap.ts --in raw/ --out .` — snapping + informe de dominancia y uso de color
- `npx tsx tools/art/era-grade.ts --in x.png --out y.png --era e3`
- `npx tsx tools/art/render-svg.ts` — 24 iconos + velas de referencia
- `npx tsx tools/art/text-composite.ts` — name board, especies, etiquetas
- `npm run art:fonts` — descarga y verifica las 6 fuentes de §10.6
- `npm run content:check` — todo lo anterior, verificado

---

## 7. Tipografía (§10.6)

| Uso            | Fuente          |
| -------------- | --------------- |
| Títulos        | IM Fell English |
| Cuerpo y UI    | EB Garamond     |
| Diario de Bepi | Reenie Beanie   |
| Diario de Nina | Caveat          |
| Diario de Ivo  | Patrick Hand    |
| Notas de Marta | Kalam           |

`text-composite.ts` **convierte cada glifo en trazado vectorial** con opentype.js,
en vez de referenciar la fuente. Motivo: librsvg —el renderizador dentro de
sharp— **ignora silenciosamente** un `@font-face` con data URI base64 y cae a la
serif por defecto del host. Se comprobó: las seis familias rendereaban con la
misma métrica de tinta (6140 px cada una), es decir, las seis eran la misma.
Convertir a contornos hace la salida exacta y, sobre todo, **idéntica en
cualquier máquina**: CI corre en Linux y quien lo ejecute puede estar donde sea.

Un segundo problema solo aparecía con esta técnica: opentype.js emite un `NaN`
literal en un punto del contorno de la `R` de IM Fell English, y librsvg **no
rechaza el path, simplemente deja de parsear el resto del atributo `d`**. Todas
las letras posteriores a la `R` desaparecían en silencio y el name board ponía
«TERE». `sanitisePath()` repara las coordenadas y avisa por stderr nombrando la
fuente y la cadena; hay un test de regresión para exactamente eso.

Una fuente ausente se **reporta**, nunca se sustituye en silencio.

`npm run art:fonts` descarga las seis desde el repositorio `google/fonts` —no
desde la API de CSS, que sirve subsets y formatos según el User-Agent— junto a
su `OFL.txt`, y escribe `LICENSES.json` con el titular de copyright de cada una.
Las seis son SIL Open Font License 1.1, lo que cubre el punto de §16.2.

Para que el texto quepa, `maxWidth` reduce el cuerpo iterativamente: el name
board tiene un ancho fijo y «TERESINA» a cuerpo fijo se sale por la derecha.

---

## 8. Prohibiciones

- Nada de texto generado, con la única excepción de `$textExceptionBlocks`.
- Nada de `modern` en el prompt: todo modelo moderno mete coches y cristales.
- Nada de clase C enviado a un modelo.
- Nada de estilo fotorrealista, 3D, anime o línea cartoon (§10.1: _painted 2D illustration, never photoreal_).
- Ningún retrato de una persona real. Todos los personajes son ficticios (§2.5), y esa disclaim va en los créditos (§16.2).
- Ninguna variante sintética fuera de velas, y ninguna antes de la Era III.

---

## 9. Discrepancias encontradas en la guía

Registradas aquí porque `content:check` las reporta y para que no se pierdan:

| §10.5 dice         | Realidad                                                                                                        | Resolución                                                                 |
| ------------------ | --------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| 16 cartas de clima | §5.2.1 lista **15** filas: 11 de viento/fuerza, más calma, más las 3 neutras. El «13 wind/strength» está en uno | Se construyen **15**; §5.2.1 es la especificación                          |
| ~60 capas de barco | 57 con el desglose actual                                                                                       | El 18-layer stack de §10.4 es la referencia, no el número                  |
| ~300 assets        | 241 declarados                                                                                                  | 18 están `pending`; el resto es M9–M11                                     |
| ~45 viñetas        | 43 (prólogo + Era I + selectas de II–IV)                                                                        | El resto se declara `pending` explícitamente para que la deuda sea visible |
| ~30 retratos       | 31                                                                                                              | 20 personajes, con edades múltiples en los que atraviesan eras en pantalla |

---

## 10. Procedencia

Cada asset registra modelo, hash del prompt, fecha y revisor. Con arte generado y
una edición comercial en el horizonte, esto no es opcional: es lo que permite
responder de dónde salió cada imagen y qué licencia aplica.

`content:check` avisa cuando un asset tiene fichero generado pero ningún revisor
ha firmado. No avisa mientras no exista fichero, porque en M0 el estado correcto de
todo es «sin revisar» y un aviso que suena 224 veces no es un aviso.
