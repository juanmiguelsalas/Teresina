# AUDITORÍA DE ESTILO CSS — TERESINA (2026-10-11)

**Alcance:** diseño visual del juego — [src/styles.css](src/styles.css) (644 líneas), [tailwind.config.js](tailwind.config.js), [src/fonts.css](src/fonts.css), [index.html](index.html), el kit de componentes (`src/ui/components/kit.tsx`, `DialogShell`, `TopNav`, `SaveModal`, `EventModal`) y el uso de clases en las 43 pantallas de `src/ui/`.

**Método:** lectura línea a línea del CSS + compilación real con Tailwind (`npx tailwindcss`, build OK en 267 ms, 3 492 líneas emitidas) para auditar el CSS final + cruce de cada clase definida contra su uso real en el código + cálculo real de ratios de contraste WCAG con las parejas de color del sistema + ejecución del validador de tokens del proyecto (`npm run tokens:check` → **ok**) y de Prettier (→ todo formateado).

---

## 0. Veredicto ejecutivo

🟢 **El CSS del diseño NO tiene errores que rompan el build.** La hoja compila sin warnings de clases desconocidas, el validador de tokens pasa, Prettier pasa, y no se detectó ninguna clase usada que no exista. La capa visual es la más sólida del proyecto hoy (muy distinta de la capa store/i18n, rota por un branch a medio aplicar — ver `AUDITORIA_COMPLETA_FALLAS_GATES_2026-10-11.md`).

Aun así, la auditoría detallada encontró **2 bugs reales en pantallas**, **4 riesgos de cumplimiento del propio contrato de tokens**, y un puñado de deudas de diseño y accesibilidad.

| Veredicto                                    | Hallazgos |
| -------------------------------------------- | --------- |
| 🔴 Bug funcional visible                     | 2         |
| 🟠 Riesgo medio (contrato de diseño / drift) | 4         |
| 🟡 Deuda de estilo / consistencia            | 6         |
| 💡 Mejoras de accesibilidad y UX             | 5         |

---

## 1. Qué está bien (para no re-inventarlo)

1. **Contrato de tokens real, no decorativo.** `tools/style/scanStylesheet` detecta hexes fuera del tier de tokens, `color-mix()` y variables de paleta crudas; `tokens:check` corre verde. Comentarios y strings se blanquean antes del match (evita falsos positivos como el literal `'liga'`).
2. **Densidad mediante variables CSS.** `--space-*` se re-punta en `[data-density='compact']`; los componentes nunca tocan px. Compact no redefine `--space-xs` (0.25rem) — decisión válida: los radios y badges no deben encoger.
3. **Offset del nav dinámico.** `.page { padding-top: calc(var(--topnav-h, 6.5rem) + ...) }` con `useNavHeight` + `ResizeObserver` publica la altura real del header que flex-wraps. Fallback 6.5rem razonable para el primer paint.
4. **Contraste WCAG de todo el sistema pasa AA** (calculado con las parejas reales, no estimado):

   |                                          Pareja | Ratio | AA normal | Nota                     |
   | ----------------------------------------------: | ----: | --------: | ------------------------ |
   |                  on-surface / surface-container |   ~13 |     ✓ AAA | texto base               |
   |         chip-primary (primary en primary-fixed) |   7.6 |     ✓ AAA |                          |
   | chip-teal (on-tertiary-fixed en tertiary-fixed) |  13.3 |     ✓ AAA |                          |
   |   btn-primary (on-primary en primary-container) |   6.8 |     ✓ AAA |                          |
   |        kpi-label (outline en surface-container) |   4.9 |         ✓ | el más justo del sistema |
   |                  btn-danger (on-error en error) |   6.5 |     ✓ AAA |                          |

   Todos ≥ 4.5:1 → el sistema cumple WCAG 2.1 AA para texto (y hasta AAA en varios).

5. **Focus visible global** `:focus-visible { outline 2px primary-container }`, y el patrón `focus-within:outline-2 …` en el label de importación de `SaveModal` (input `sr-only`) bien resuelto.
6. **Diálogos con la ceremonia completa:** `useDialog` hace focus trap (wrap de Tab), Escape con modalidad (blocked/allowed), focus de vuelta al opener, `role="dialog"` `aria-modal` `aria-labelledby`. `EventModal` bloquea el dismiss mientras haya evento pendiente — correcto para el flujo de decisiones.
7. **`prefers-reduced-motion`** cubre animaciones y transiciones globalmente. `card-flip` y `fade-up` son cortas y sin loop.
8. **Material Symbols** en `@layer components` con `font-size: 20px` por defecto; los overrides `text-[14px]/[16px]/[18px]` ganan porque las utilidades van en capa posterior. Verificado en el CSS emitido.
9. **Scrollbar cross-browser:** pseudo-elementos WebKit + `scrollbar-width/color` para Firefox en `html`, documentado en el propio archivo.
10. **`max-h-modal: 90dvh`** usa `dvh`, que evita el salto con el teclado en iOS. Buen detalle.

---

## 2. 🔴 Bug 1 — `SaveModal`: botón de borrar sin contenido ([SaveModal.tsx:175-184](src/ui/components/SaveModal.tsx#L175-L184))

```tsx
<Button variant={ButtonVariant.Danger} size={ButtonSize.Small} icon="delete" ... />
```

El `Button` del kit renderiza `{children}` después del icono; aquí no hay children, así que el botón queda **solo con el glyph «delete»** — sin texto visible ni accesible. Entre botones con texto (“Salvar (Slot 1)”, “Cargar”, “Exportar”, “Importar”) se lee como decoración; el `title="Eliminar"` no sirve para teclado ni lectores de pantalla (los tooltips no son accesibles de forma fiable) ni en táctil. **Fix mínimo:** darle texto: `{strings.save.deleteBtn}`.

---

## 3. 🔴 Bug 2 — Abuso de `!important` sobre `canvas-viewport` ([SailEditorScreen.tsx:207](src/ui/screens/SailEditorScreen.tsx#L207), [SqueroBlueprint.tsx:135](src/ui/screens/squero/SqueroBlueprint.tsx#L135))

Dos pantallas usan `canvas-viewport !h-auto flex justify-center p-space-md bg-surface-container-low rounded-lg` (y SailEditor añade más overrides) para anular `max-w-4xl`, `aspect-plate` y el borde/redondeo que la clase base fija. Cuando una clase necesita 3+ `!important` en sus dos usos principales (hay 12 en total), la definición base no corresponde a los usos: cada override es frágil y gana por especificidad forzada, no por diseño. **Fix:** crear una variante `.canvas-viewport--flat` (sin aspect, sin clip, sin fondo) en `styles.css` y eliminar los `!` de los usos.

---

## 4. 🟠 Riesgos de contrato de tokens (lo que el validador NO caza)

El validador solo mira `styles.css`/`fonts.css`. Fuera de ese perímetro se le escapan cosas ya verificadas:

**4.1 — `tailwind.config.js` tiene 24 hexes que NO están en `content/art/palette.json`** (verificado por diff). La config declara los tokens semánticos de UI (`#fff8f4`, `#faf2ed`, `#f4ece7`, …) que no pertenecen a la paleta cerrada de 12 colores de §10.2 (ochre, brick_red, pitch_black, salt_white…). Hoy no es un bug: el comentario del propio styles.css dice que la config es «the only place a raw colour value is written». **El riesgo vivo es el vínculo nombrado:** la config coincide con la paleta exactamente en un valor (`ochre: '#c8902e'`), y es coincidencia, no derivación. Si un día paleta-ochre cambia, el UI no se entera (y viceversa). Acción barata: extender `validate-tokens.ts` para verificar por nombre (ochre, brick_red) que config sigue a la paleta.

**4.2 — La paleta §10.2 tiene 6 colores que el UI nunca consume** (salt_white, sand, warm_wood, filler_grey, synthetic_red/orange/green; los últimos 3 son de arte, correcto). Coherente, pero confirma que el vínculo paleta↔UI es nominal.

**4.3 — `content:check` no mira el CSS emitido.** `tokens:check` valida la fuente; el CSS final que Tailwind genera nunca se escanea. Si alguien mete `bg-primary/40` directo en un componente, el validador ve `@apply`, no el hex resultante. Sugerencia: en CI, compilar Tailwind (<300 ms) y pasar el output por `scanStylesheet`.

**4.4 — Iconos cargan de fonts.googleapis.com.** El propio `fonts.css` lo documenta como decisión («the variable file is several MB»), pero la degradación es fea y silenciosa: si Google falla o va lento en cold load, los iconos del juego se muestran como texto crudo («water», «payments») porque el ligature-fallback requiere la fuente. Colchón barato: ocultar el texto del span con el patrón estándar de icon-font-loading (visibilidad condicionada a `document.fonts.ready`).

---

## 5. 🟡 Deudas de estilo (drift lento, no errores)

**5.1 — Sombras duplicadas y ya divergentes.** Las sombras «card-raised / card-register / btn-primary / plate» están escritas dos veces: como token `boxShadow.card` en la config y re-expandidas a mano en [styles.css:210-212, 244-246, 333-335, 546-548](src/styles.css#L210-L212). Ya divergen: `shadow-card` del token no lleva el highlight `inset`; las reglas manuales sí. Un cambio global en `boxShadow.card` no se propagará. Mover el `inset` a la config o borrar los tokens no usados.

**5.2 — `.modal` sin techo por defecto.** `.overlay` centra con `items-center`, y `.modal` no tiene `max-height`; los dos modales existentes recuerdan a mano `max-h-modal`. Un futuro modal que lo olvide se sale de la pantalla con contenido alto. Un `max-height: 90dvh` (u `overflow-y-auto`) por defecto en `.modal` hace imposible el bug.

**5.3 — Grids utilitarias inconsistentes.** El CSS emitido contiene tanto `lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]` (1024px) como `xl:grid-cols-[5fr_7fr]` (1280px): mismas 2 columnas, sintaxis distinta, un breakpoint de diferencia. El token `gridTemplateColumns.page-aside` que ya existe en la config sirve exactamente para esto; consolidar y borrar los arbitrarios.

**5.4 — `.field-select` solo puede poner el icono a la derecha.** El kit ordena `<select>` y luego `<Icon>` (hermano posterior), y la clase posiciona absolute a la derecha. Un futuro campo a la izquierda requerirá otra clase. Documentado aquí para cuando pase.

**5.5 —`.stat-value` fijado `text-sm` y pisado con normalidad.** `NightScreen`/`MarketScreen` aplican `text-lg` sobre `stat-value`, y `LogbookToday`/`Harbor` usan `stat-value num text-primary` con utilidades encima. Funciona (utilities ganan), pero significa que `.stat-value` no puede cambiar tamaño globalmente sin tocar N pantallas. Mismo patrón con `.muted` + `text-xs`.

**5.6 — `.quote` depende de un `m-0` en el call-site.** El reset global `p { margin: 0 }` salva `<p>` pero no `<blockquote>`; `SettlementScreen:125` lo compensa con `m-0`. Sería más robusto que `blockquote` entrara en el reset de `@layer base`.

---

## 6. 💡 Mejoras de accesibilidad y UX

**6.1 — `.hotspot` sin `:focus-visible` propio.** Heredan el outline general `primary-container`; sobre `bg-primary-container` con `border-surface` el ring es rojo sobre rojo y prácticamente invisible para navegación por teclado sobre el grabado claro. Un `outline-color` contraste (o doble ring) de 2 líneas lo resuelve. Es el caso de a11y más real del sistema.

**6.2 — Focus ring global usa `primary-container` (#9e3b26),** el mismo rojo de los botones primarios. Sobre `btn-primary` hover (`bg-primary` #7e2411) el ring rojo pierde contraste. En el 95% de superficies va bien; el 5% rojo es justo el que importa. Considerar ring neutro (`outline-variant` + sangrado blanco) o al menos doble contorno.

**6.3 — `hotspot:hover:scale-110` y reduced-motion.** El bloque global anula `transition-duration` (así que el escalado es instantáneo, sin animación de vértigo), pero el escalado en sí ocurre igual al hover. Cumplimiento estricto de §12.4: añadir `@media (prefers-reduced-motion: reduce) { .hotspot:hover { transform: none } }`. Riesgo real: bajo.

6.4 — **`Meter` con `role="meter"` + ranges + aria-label: correcto.** Ningún otro elemento del juego reclama `role="progressbar"`; consistencia ARIA limpia. Sin acción.

**6.5 — `theme-color: #fff8f4` vs topnav translúcido.** `.topnav` es `bg-surface-container-low/95` + `backdrop-blur`; el `theme-color` del html es el fondo plano. En iOS Safari la barra del browser pintará un color ligeramente distinto al del nav real. Menor.

---

## 7. Clases definidas vs usadas (verificado por conteo)

| Clase                                                                                                                                                           |             Usos en src/ui | Estado                                                              |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------: | ------------------------------------------------------------------- |
| `stack` / `muted` / `num`                                                                                                                                       |             110 / 83 / 107 | base del proyecto                                                   |
| `kicker` / `quote` / `card-inset`                                                                                                                               |                28 / 1 / 20 | vivas                                                               |
| `stat-value` / `stat-label` / `canvas-viewport`                                                                                                                 |               11 / 13 / 12 | vivas (con overrides frecuentes, §5.5)                              |
| `row-divided` / `page-grid` / `grid-cards-2/3`                                                                                                                  |              14 / 13 / 7+9 | base                                                                |
| `card-register(-header)` / `heading-2..4` / `section-heading`                                                                                                   |            9+4 / 6 c/u / 9 | vivas                                                               |
| `chip-teal`, `chip-outline`, `btn-ghost`, `btn-tonal`, `btn-danger`, `meter-fill-warn/ochre/teal/blue`, `card-dashed`, `field-select`, `icon-btn`, `topnav-tab` |                 1 cada una | vivas pero con UN único uso — candidatas a inline si se refactoriza |
| `stamp-badge(-ochre)` / `display` / `plate-caption` / `topnav-*`                                                                                                |                         ≤5 | vivas                                                               |
| keyframes `card-flip`, `fade-up`                                                                                                                                | vía `.card-up`, `.log-row` | vivas (Dawn/Land/SeaTable)                                          |

Ninguna clase de `styles.css` quedó huérfana.

---

## 8. Estado de los gates hoy (contexto del árbol)

- `npm run tokens:check`: ✅ **ok**.
- `npx prettier --check` (styles/config/html): ✅.
- Compilación Tailwind real: ✅ 3 492 líneas, sin warnings de clases desconocidas.
- **Nota:** `typecheck`/`test`/`lint` del repo completo están ROTOS por el branch a medio aplicar en `store.ts`/`i18n` — sin relación con CSS. Ver `AUDITORIA_COMPLETA_FALLAS_GATES_2026-10-11.md` para el plan de reparación. Los hallazgos de este reporte son independientes y siguen recomendados tras el merge.

---

## 9. Plan de acción sugerido (valor/esfuerzo)

1. (5 min, bug visible) Texto en el botón Danger de `SaveModal`.
2. (10 min) Variante `.canvas-viewport--flat` y quitar los `!` en `SailEditorScreen`/`SqueroBlueprint`.
3. (10 min) `max-height: 90dvh` por defecto en `.modal` (anti-regresión de modales futuros).
4. (10 min) Chequeo de paridad paleta↔tailwind.config en `validate-tokens.ts`.
5. (15 min, a11y) `hotspot:focus-visible` + ring de dos tonos.
6. (30 min) Consolidar grids arbitrarios `lg:grid-cols-[5fr_7fr]` → `lg:grid-cols-page-aside`.
7. (Opcional) Compilar Tailwind en CI y pasarle el CSS emitido al validador de tokens.

---

_Reporte generado leyendo styles.css, tailwind.config.js, kit.tsx, TopNav.tsx, SaveModal.tsx, EventModal.tsx, DialogShell.tsx, useDialog.ts, theme.ts, fonts.css, index.html; compilando Tailwind para auditar el CSS emitido; contando el uso de cada clase por grep; y calculando ratios WCAG de las parejas de color reales del sistema._
