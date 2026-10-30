# Reporte de auditoría detallado — 5 puntos

**Fecha:** 2026-10-11
**Alcance:** los 5 puntos que indiqué en el resumen.

---

## 1. Persistencia inconsistente (workshopLog + land actions log)

### 1.1 Workshop log

**Estado actual:** `workshopLog` vive en el store (`src/app/store.ts`) pero **no** en `GameState`. El save guarda `state`, y `workshopLog` no está dentro. Esto quiere decir que al recargar, se pierde el historial del taller.

**Evidencia:**

- `src/app/store.ts` define `workshopLog: WorkshopEntry[]` y lo actualiza en `repairPart`, `applySqueroWork`, `installBoatEngine`, `updateSailDesign`.
- NINGUNA de esas funciones lo escribe en `state`. Solo hace `set({ workshopLog: ... })`.
- `saveToSlot` guarda `state`, y `workshopLog` no está ahí.
- `loadGame` restaura `state` sin `workshopLog`.

**Consecuencia:** si el jugador hace una reparación y recarga, el registro de taller desaparece. Contrasta con `log` (logbook) que sí está en `GameState` y persiste.

**Riesgo:** pérdida de información del jugador. Para una partida de una sesión puede ser aceptable (solo historial de sesión), pero es inconsistente con el resto del sistema de registros.

**Decisión pendiente:** ¿Debe `workshopLog` persistir? Si sí, hay que añadir `workshopLog: WorkshopEntry[]` a `GameState`, migrar (o documentar que las partidas antiguas empiezan vacío), y hacer que las funciones del store lo guarden en `state`.

### 1.2 Land actions log

**Estado actual:** `LandScreen` mantiene un `useState<string[]>([])` local para el log de acciones terrestres. Al recargar, se pierde.

**Evidencia:**

- `src/ui/screens/LandScreen.tsx`: `const [log, setLog] = useState<string[]>([])`.
- Los handlers `handleRest`, `handleMend` hacen `setLog(prev => [...prev, ...])`.
- No hay persistencia.

**Consecuencia:** igual que el taller. Si el jugador recarga, pierde el registro de lo que hizo en tierra.

**Riesgo:** pérdida de información. Menos crítico que el taller porque es un log transaccional de la acción, pero igual es información del jugador.

**Decisión pendiente:** ¿Persistir? Si sí, podría ser un campo en `GameState` (ej. `landLog: string[]`), similar a `log`.

**Nota:** `LandScreen` también tiene la acción real en el store. El log es solo presentacional. Si se quiere persistir, hay que añadir un campo en el state.

---

## 2. Interpolación i18n sin escaping

### 2.1 Transcripción del código

**Archivo:** `src/i18n/index.ts`

```ts
export function translate(
  lang: Language,
  path: string,
  params?: Record<string, string | number>,
): string {
  const catalog = getCatalog(lang)
  let text = resolvePath(catalog, path)
  if (text === null) {
    const fallback = getCatalog(Language.EN)
    text = resolvePath(fallback, path) ?? path
  }
  if (!params) return text
  for (const [key, value] of Object.entries(params)) {
    text = text.replaceAll(`{${key}}`, String(value))
  }
  return text
}
```

### 2.2 Cuestión de seguridad

Cuando un texto de contenido contiene `{algo}` y luego se interpolan valores, hay peligro de sustitución accidental.

Ejemplo hipotético: si un texto de catálogo dice `"El precio {x} es correcto"` y luego se pasa `{x: '5'}`, el replaceAll sustituirá `{x}` aunque la intención fuera mostrar `{x}` literal. Hoy no es un bug porque nunca se pasa un valor con `{...}` y los textos de contenido no tienen llaves. Pero es un vector latente si se añaden textos dinámicos.

**Posibles ataques:**

- Un usuario malintencionado no puede inyectar aquí porque los valores son strings/numbers y las keys vienen del código, no del usuario. El riesgo es solo de interpolación accidental, no de XSS o inyección.
- Pero si algún día se permite que el usuario escriba textos con llaves, habría que escapar.

### 2.3 Recomendación

Opciones:

1. **Escapar llaves en el texto antes de interpolar:** reemplazar `{` por `{{` y `}` por `}}`, luego hacer el replaceAll, luego revertir. Complejo.
2. **Usar un símbolo de placeholder que no pueda aparecer en textos:** ej. `%{key}` en vez de `{key}`. Más simple.
3. **Documentar que las llaves en textos de contenido son placeholders reservados** y prohibir `{` literal en los textos de contenido. Simplest, pero requiere validación en content:check.

**Mi recomendación:** opción 3 ahora, opción 2 si se quiere robustez futura. No es urgente porque hoy no hay bug.

---

## 3. Bug real documentado: literal 8 en store.ts

### 3.1 Transcripción del código

**Archivo:** `src/app/store.ts`, línea ~169 (función `sellCatch`):

```ts
const beforeMarket = (game.sortie?.block ?? 0) <= 8
```

### 3.2 Análisis

El valor `8` es `BLOCKS_PER_DAY`. Pero el store no lo importa; usa el literal. El núcleo usa `balance.ts` que lee de `balance.json`. Si §5.1 cambiara el día a 10 bloques, el core lo haría, pero el store seguiría usando 8.

**Impacto:** `beforeMarket` determina si el pescheria está abierto al llegar. Un valor incorrecto cambia qué crates venden a precio listo. Hoy no hay problema porque 8 = BLOCKS_PER_DAY, pero es un défaut real documentado en `docs/CODE_AUDIT.md`.

**Fix:** importar `BLOCKS_PER_DAY` de `../core/balance.js` y usarlo. También la función `finishDay` tiene lógica similar con season length que está duplicada.

**Nota:** este fix no es trivial porque `store.ts` ya importa de balance.js otras cosas. Solo hay que añadir `BLOCKS_PER_DAY` al import existente.

---

## 4. SortiePrepScreen round-trip blocks — revisado

### 4.1 Transcripción del código

**Archivo:** `src/ui/screens/SortiePrepScreen.tsx`

```ts
function worstCaseRoundTripBlocks(zone: ZoneId): number {
  const distance = ZONES[zone]?.distance ?? 1
  const out = 1 // cheapest outbound, §5.3.3 median
  const back = travelCost({ direction: 'garbino' as const, strength: 3 } as never, 'back', {
    engine: false,
    sailing: true,
    sailPenaltyBlocks: 0,
  }).blocks // dearest return, sail-only
  return distance * out + distance * back
}
```

### 4.2 Análisis

**Buena noticia:** el código actual ya NO usa números literales hardcodeados. Usa `travelCost` con `garbino` strength 3 para calcular el peor caso. Esto es correcto y mejor que el hallazgo original de CODE_AUDIT.md que decía "hardcodea 2/4/6".

**Pero hay un detalle:** `out = 1` está hardcodeado como el "mejor caso outbound". El comentario dice "§5.3.3 median", pero el valor 1 es el mejor caso (calma? no, calma es 0 progreso). Revisar `travelCost`:

```ts
export function travelCost(wind, direction, opts): TravelCost {
  if (wind.direction === 'calm' && opts.sailing && !opts.engine) {
    return { blocks: 1, progress: CALM_PROGRESS, tension: 0 }
  }
  let blocks = travelBlocks(direction, wind.direction)
  if (wind.strength >= 3) blocks += 1
  if (opts.sailing && !opts.engine) blocks += opts.sailPenaltyBlocks
  return { blocks, progress: 1, tension: 0 }
}
```

`travelBlocks` devuelve 1 por defecto. Así que `out = 1` es correcto para la situación másfavorable (viento que cuesta 1 bloque por unidad). Pero no es necesariamente la mediana. La mediana dependería de la distribución de vientos.

**Hallazgo menor:** el comentario dice "median" pero el cálculo usa 1 (mejor caso). Esto es intencional para el cálculo del peor caso total (mejor outbound + peor return). Pero si se quiere ser estricto, el outbound también debería usar el peor caso para el "peor caso total". O se acepta que el outbound es casi siempre barato.

**Decisión:** el cálculo actual es defensável. El peor caso total usa el mejor outbound porque el outbound es generalmente más barato que el return (la guía dice eso). Si se quiere ser conservador, usar el peor caso en ambos. Pero la lógica actual tiene sentido.

---

## 5. Modales y navegación (Settings, Event, Save, dialog focus)

### 5.1 useDialog — revisado

**Archivo:** `src/ui/useDialog.ts`

- **Escape para cerrar:** OK. Handler de keydown chequea `e.key === 'Escape'` y llama a `onClose`.
- **Focus trap:** OK. Usa `FOCUSABLE` query, mueve focus al primer elemento al abrir, y mantiene focus dentro con Tab/Shift+Tab.
- **Devolución de focus:** OK. Al cerrar, devuelve focus al elemento que tenía antes (`opener?.focus()`).

**Puntos débiles:**

- `FOCUSABLE` query usa `button:not(:disabled)` entre otros. Si un botón está disabled al abrir, no se incluye. Esto es correcto.
- Si el dialog no tiene focusable elements, `controls()[0]` es undefined y no hace focus. Esto es aceptable.

### 5.2 SettingsMenu — revisado

**Archivo:** `src/ui/components/SettingsMenu.tsx`

- **Open/close:** OK. Click en gear abre, click fuera o Escape cierra.
- **Focus:** No hace focus al menú al abrir (solo el trigger tiene focus). Esto es una pérdida leve de accesibilidad: al abrir, el primer item no tiene focus. Pero el menú es corto y visible, así que no es grave.
- **Rol:** OK. Usa `role="menu"` y `role="menuitem"`/`menuitemcheckbox`.
- **Aria:** OK. `aria-haspopup`, `aria-expanded`, `aria-checked`.

**Puntos débiles:**

- No hay focus al primer item al abrir. Podría mejorar con `controls()[0]?.focus()` similar a useDialog.
- El menú se posiciona con `absolute right-0 top-12`. Si la pantalla es estrecha, podría desbordarse. No lo he probado visualmente.

### 5.3 EventModal — revisado

**Archivo:** `src/ui/components/EventModal.tsx`

- **Sin dismiss:** OK. `NO_DISMISS` es una función vacía, y `DialogDismiss.Blocked`. Así el jugador debe responder.
- **Contenido:** carga narrative de `getEventNarrative(event.id, lang)`. Si no hay narrative, usa `formatEventText(event.id)` como fallback. Esto es robusto.
- **Choices:** muestra cada choice con coste si hay. Si no puede pagar, disabled. Hay un botón "pass" si ninguna choice es asequible. Correcto.
- **Accesibilidad:** usa DialogShell con role="dialog", aria-modal, aria-labelledby. OK.

**Puntos débiles:**

- `formatEventText` es un "fallback feo": transforma `e1_blessing_of_boats` en `"E1 Blessing Of Boats"`. No es bonito pero funciona.
- Si `getEventNarrative` falla o devuelve null, el texto es el formatted event id. Podría ser confuso para el jugador pero no es un bug.

### 5.4 SaveModal — revisado

**Archivo:** `src/ui/components/SaveModal.tsx`

- **Slots:** 3 slots manuales (slot_1, slot_2, slot_3). Carga, guarda, exporta, importa, borra.
- **Export:** crea Blob, URL object, click en anchor. Correcto.
- **Import:** FileReader, parse JSON, importSaveJson. Maneja error. Correcto.
- **Confirm delete:** usa `window.confirm`. Correcto (aunque es el confirm nativo, no custom).

**Puntos débiles:**

- `window.confirm` es 괜찮 pero un dialog custom sería más coherente con el estilo. No es un bug.
- El modal no hace focus trap explícito (hereda de DialogShell que usa useDialog). OK.
- Los archivos importados se parsean con `JSON.parse`. Si el JSON es de una versión futura, `migrateSaveEnvelope` debería manejarlo. Eso está en el save system, no aquí.

### 5.5 Navegación general

- **TopNav:** tiene 4 tabs (SeaTable, Harbor, Squero, Logbook). Cada pantalla sabe a qué tab pertenece. Correcto.
- **AppTab enum:** tiene los valores correctos. `GameShell` hace routing por phase. Correcto.
- **SettingsMenu:** tiene language cycling, dyslexia toggle, density toggle, save slots, return to title. Correcto.

**Puntos débiles:**

- No hay focus management al abrir los menús (Settings, Save). Solo Escape y click outside.
- Los dialogs no tienen `aria-describedby` para el contenido. Tienen `aria-labelledby` para el título. Podría añadirse.

---

## Resumen de los 5 puntos

| #   | Punto                           | Hallazgo                                     | Severidad                              |
| --- | ------------------------------- | -------------------------------------------- | -------------------------------------- |
| 1   | Persistencia inconsistente      | workshopLog y land actions log no persisten  | 🟡 Diseño/decisión                     |
| 2   | Interpolación i18n sin escaping | replaceAll sin sanitize                      | 🟡 Latente                             |
| 3   | Literal 8 en store.ts           | Duplica BLOCKS_PER_DAY                       | 🟡 Real, documentado                   |
| 4   | SortiePrepScreen round-trip     | Usa travelCost, no hardcodeado               | 🟢 Mejorado vs hallazgo original       |
| 5   | Modales y navegación            | Focus trap OK, pero falta focus en menu open | 🟢 Mayormente OK, levemejoras posibles |

---

_Reporte generado tras revisión en profundidad de los 5 puntos._
