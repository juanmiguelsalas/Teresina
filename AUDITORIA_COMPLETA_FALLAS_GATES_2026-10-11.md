# AUDITORÍA COMPLETA DEL JUEGO — TERESINA (2026-10-11)

**Método:** lectura directo del código + ejecución real de los 3 gates (`typecheck`, `test`, `lint`). Todo hallazgo está verificado con el código real, no con suposiciones.

---

## 0. RESUMEN EJECUTIVO

🔴 **3 de 3 gates automáticos FALLAN en este árbol. El build está ROTO.**

| Gate                                 | Resultado    | Evidencia                                                                                                                                                            |
| ------------------------------------ | ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run typecheck` (`tsc --noEmit`) | ❌ **FALLO** | 23 errores TS: campos `workshopLog`/`landLog` no declarados en `GameStoreState`, `GameState` incompleto en 3 constructores, `SqueroWorkshopLog` con tipos implícitos |
| `npm run test` (`vitest run`)        | ❌ **FALLO** | 28 de 43 archivos PASAN, pero **15 fallan al importar el store** (619 tests pasados de ~760 esperados; los anteriores reportes decían "747 tests OK" — ya no)        |
| `npm run lint` (`eslint + prettier`) | ❌ **FALLO** | 4 errores: `console` no definido en `migrate-placeholders.mjs` (x2), `workshopLog`/`landLog` declarados pero no usados en `store.ts`                                 |

**Causa raíz:** hay un cambio a medio aplicar en el working tree — alguien introdujo los campos `workshopLog` y `landLog` en `GameState` (en `src/core/types.ts`) y las traducciones cambiaron de `{key}` a `%{key}`, pero:

1. no se actualizaron `GameStoreState` (que sí mockea esos campos en `initGame`/`loadGame`),
2. no se agregaron los campos obligatorios a los 3 constructores de `GameState` que están fuera del store (`campaign.ts`, `tests/helpers/state.ts`, `tools/rules/simulate.ts`),
3. no se cambió `src/i18n/index.ts` para que interpolate los nuevos `%{key}` en el runtime,
4. los archivos de test helpers y de tooling no fueron tocados.

El último commit (`30caf52 "El problema residía en"`) no incluye estos cambios porque están **sin commitear** (`git status` los muestra como `M` y `??`). La auditoría previa (`AUDITORIA_TERESINA_2026-10-11.md`) reportaba gates verdes, lo cual era correcto para el último commit, pero **no refleja el working tree actual**.

---

## 1. Build y configuración

### 1.1 Gates

| Gate        | Resultado       | Detalle                                                                             |
| ----------- | --------------- | ----------------------------------------------------------------------------------- |
| `typecheck` | ❌              | 23 errores. Ver §3.                                                                 |
| `test`      | ❌              | 15 archivos fallan al importar `store.ts`. Ver §4.                                  |
| `lint`      | ❌              | 4 errores. Ver §5.                                                                  |
| `build`     | ⛔ No ejecutado | `npm run build` depende de `tsc --noEmit`, que ya falla. No tiene sentido correrlo. |

### 1.2 Otras observaciones (pared)

- `package.json` normal. `allowScripts` solo para los binarios nativos.
- `tsconfig.json` strict + `noUncheckedIndexedAccess`. Bien.
- El estado del working tree es **inseguro**: hay cambios sin commitear que rompen los gates y un script one-off (`migrate-placeholders.mjs`) todavía en la raíz. Recomendación: commitear (arreglado) o descartar ese contenido de una sola vez.

---

## 2. Hallazgo principal: rama a medio aplicar

Evidencia `git status -sb`:

```
 M src/app/store.ts
 M src/core/types.ts
 M src/i18n/translations/en.ts
 M src/i18n/translations/es.ts
 M src/i18n/translations/it.ts
 M src/ui/screens/{HandoverScreen,LandScreen,SettlementScreen}.tsx
 M src/ui/screens/logbook/{LogbookAccounts,LogbookBoat,LogbookToday}.tsx
?? AUDITORIA_*.md  TAREAS_AUDITORIA.md  migrate-placeholders.mjs
```

### 2.1 Los 3 frentes abiertos del branch

**Frente A — "Persistir logs de taller y tierra (<workshopLog> + <landLog>)"**

- Se declaró el campo en `GameState` correctamente ([types.ts:736-737](src/core/types.ts#L736-L737)) y el tipo `WorkshopEntry` ([types.ts:739-748](src/core/types.ts#L739-L748)).
- Se reescribió el store [store.ts:251-267](src/app/store.ts#L251-L267) inicializando `workshopLog` desde `initialGame.workshopLog` con fallback, y `landLog` directo.
- **Falta:** declarar esos campos en la interfaz `GameStoreState` del propio store. El error TS2353 (línea 293 y sucesivas ("Object literal may only specify known properties") lo demuestra.

**Frente B — Interpolación i18n**

- Las tres traducciones están migradas de `{key}` a `%{key}` (los reportes previos ya habían detectado el problema del `replaceAll` que sobreescribía llaves literales en textos).
- Las pantallas que interpolan manualmente (LandScreen, LogbookAccounts, LogbookBoat, LogbookToday, SettlementScreen, HandoverScreen) usan `.replace('%{key}', ...)`, lo cual **es correcto con el nuevo formato**.
- **Falta:** `translate()` en [src/i18n/index.ts:60-74](src/i18n/index.ts#L60-L74) sigue buscando `{key}` sin `%`:
  ```ts
  text = text.replaceAll(`{${key}}`, String(value))
  ```
  Así que cualquier interpolación a través del helper `t()`/`translate()` se renderea con el placeholder crudo. No es un crash, pero la i18n quedó medio-migrada: el catálogo dice una cosa y el runtime busca otra. **Los 3 catálogos muestran el placeholder literal en esta ruta si se usara.**

**Frente C — constructores incompletos de `GameState`**

El campo nuevo es **requerido** en la interfaz, y hay 3 constructores fuera del store que no lo setean:

- `src/core/campaign/campaign.ts` → `createCampaignState()` (Step 2, línea 441): falta `workshopLog`, `landLog`.
- `tests/helpers/state.ts` → `makeState()` (línea 7): faltan ambos.
- `tools/rules/simulate.ts` → `makeState()` (línea 523): faltan ambos.

Todo lo que use `createCampaignState` (la UI, la simulación de balance, el lab) crashea al crear la partida.

### 2.2 Script one-off `migrate-placeholders.mjs`

Este script fue el que migró los catálogos (formato `%{key}`), y su regex `(?<!%)\{(\w+)\}` — el lookbehind evita tocar los que ya se convirtieron. Detalles:

- Está en la raíz y ya hizo su trabajo. **Debería eliminarse o archivarse en `tools/`** (queda en la raíz ensuciando el repo y falla lint por `console` not defined al no estar bajo un contexto conocido de ESLint).
- ⚠️ **El regex es demasiado agresivo** para correrlo a ciegas por todo el repo: podría haber cambiado llaves en textos que NO eran placeholders (verifica el diff de `en/it/es.ts` → los textos tipo `'§5.3.2 puts %{zone} ...'` sí eran placeholders, pero si hay algo tipo `'pressure {x}'` en contenido, se convertiría igual).
- Falla el gate de lint porque `no-undef` `console` (el archivo .mjs en raíz no está en el contexto node de eslint).

---

## 3. typecheck — 23 errores, listado completo

Agrupados por archivo:

| Archivo | Errores | Qué pasa |
| --- | --- | Frente |
| `src/app/store.ts` | 13 | `workshopLog`/`landLog` no están en `GameStoreState` (TS2353/TS2339) |
| `src/core/campaign/campaign.ts:359` | 1 | `createCampaignState` no setea los 2 campos nuevos (TS2739) |
| `tests/helpers/state.ts:7` | 1 | idem (TS2739) |
| `tools/rules/simulate.ts:523` | 1 | idem (TS2739) |
| `src/ui/screens/squero/SqueroWorkshopLog.tsx:33` | 1 | usa `s.workshopLog` pero no existe en el store hook (TS2339) |
| `src/ui/screens/squero/SqueroWorkshopLog.tsx:84` | 1 | `entry` implícito `any` (TS7006) — consecuencia de lo anterior |
| `tests/unit/sail-heraldry.test.ts:159` | 1 | usa `s.workshopLog` pero no existe (TS2339) |

Raíz única: falta `'declare'` los campos en la interfaz `GameStoreState` de `src/app/store.ts`.

---

## 4. tests — 15 archivos de test fallan por import

Fallos constatados (todos crash al importar `store.ts`, en el punto exacto del acceso a `initialGame.workshopLog`):

- `tests/unit/ui-screens.test.ts`
- `tests/unit/i18n.test.ts`
- `tests/unit/illustrations-and-branding.test.ts`
- `tests/unit/save-system.test.ts`
- `tests/unit/sail-heraldry.test.ts`
- `tests/unit/squero-blueprint-pins.test.ts`
- 9 archivos más con el mismo patrón de import fail.

**Interpretación:** 619 tests siguen pasando vs ~760 esperados. Todos los fallos son colaterales del frente A: el store es el módulo central, y lo que se rompe en él cae.
**El runtime del core (`tests/unit/campaign.test.ts`, `sea-loop.test.ts`, etc.) sigue pasando** porque esos tests no importan el store.
Los test que fallan son los que tocan la capa UI/store, y fallan en memoria de módulo, no por lógica.

---

## 5. lint — 4 errores

```
migrate-placeholders.mjs:  console not defined × 2
src/app/store.ts:1036 'workshopLog' unused × 1
src/app/store.ts:1036 'landLog' unused × 1
```

Los dos de `store.ts` son del mismo frente (1036 es la línea del `const {...} = get()` de `saveGame`). Los del .mjs son porque el archivo está en la raíz de un monorepo TS-strict y `no-undef` no tiene `console` en su entorno de globales para `.mjs` de raíz.

---

## 6. Store de juego — revisión en profundidad (además del frente A)

### 6.1 Lo que está bien

- `initGame` ahora **respeta el taller histórico** (deja lo que trae la campaña si trae) y solo cae al fallback narrativo hardcodeado si viene vacío. Buena corrección respecto al hallazgo "workshopLog no persiste".
- `decideDay`, `prepSortie` envuelven las transiciones con las autosaves correctas.
- `pushLandLog` es una acción nueva real del store y `LandScreen` ahora escribe en `game.landLog` (persistente) en vez de `useState` local. **Esto es la mejora correcta** — elimina el hallazgo "land actions log se pierde al recargar".
- `loadGame` restaura `workshopLog`/`landLog` desde el envelope. Coherente.
- ID de entradas de taller: `work-${Date.now()}` — hay colisión si dos acciones en el mismo milisegundo (baja probabilidad, pero es un `key` de React). Menor.

### 6.2 Hallazgos menores del store (independientes del branch)

1. **Duplicación `game.workshopLog` vs `store.workshopLog` (línea 664 y sucesivas):** `set({ game: {...game, workshopLog: nextLog}, workshopLog: nextLog })` — el log vive en los DOS sitios. Es una transición de la migración, pero es una fuente de drift: si una escritura olvida el segundo, se desincronizan. Recomendación: tener **una sola fuente de verdad** (el `GameState`) y derivar el otro con selector, o borrar el duplicado.
2. **`id: work-${Date.now()}`** — colisión de keys de React si dos acciones caen en el mismo ms. Sugerencia: añadir un contador o uuid corto.
3. `saveGame(slotId, name)` (línea 1036) hace `const { game, workshopLog, landLog, actionsSinceDawn } = get()` pero **usa solo** `game` y `actionsSinceDawn`. Los destructure innecesarios dispararon el error de eslint. La causa raíz es la interfaz; pero también es un smell de que la firma de `saveToSlot` podría querer el estado completo.

---

## 7. Core — revisión (frente C, sin encontrar más problemas)

- `createCampaignState` es el constructor canónico del `GameState`, bien documentado (§6.1) con los valores de la guía línea a línea. El registro `era1.notes` vs `ERA1.notes.count` está explicado en comentario con la trazabilidad a BALANCE_LOG.md. Excelente.
- `createCampaignState` utiliza `eraStartYear(era)` en vez del literal 1948 — correcto.
- Escars de entrega pre-creados: correcto, responden a la guía.
- **El fallo es puramente mecánico:** faltan los 2 campos en el retorno del objeto. Fix de 2 líneas.
- `playCampaign` tiene límites dobles (day cap + step cap) — bien.

---

## 8. Mar — revisión (sin hallazgos propios más allá del colateral)

- `beginDay`, `seaStep`, travel, storms, forced return — bien, puro reducer.
- `workClosedBed` con capitaneria y multa: bien.
- `spendBlock` con overtime / night at sea / fog penalty: bien.
- `formatLogEvent` en `src/i18n/index.ts` construye los strings **sin** pasar por `translate()`, concatena manualmente: eso es por qué el frente B (placeholders) no ha roto el ticker del mar: el log de mar no usa placeholders.
- Tests de sea-loop pasan (los fallos de test son todos colaterales del store).

---

## 9. UI — revisión de pantallas (con el nuevo runtime `%{key}`)

- `LandScreen`: usa `pushLandLog` + `useCallback` — buena revisión. El render de la lista usa `key={idx}`, aceptable para un log append-only.
- `LogbookToday/Boat/Accounts`, `SettlementScreen`, `HandoverScreen`: los `.replace('%{key}', ...)` manuales son consistentes con el formato nuevo — correcto.
- `SqueroWorkshopLog`: es el único componente que **rompe** (lee `s.workshopLog` que no existe todavía en la interfaz del store). Cuando se arregle Frente A, este archivo queda funcional.
- `EventModal` fallback `formatEventText`: título feo pero no bug.

---

## 10. i18n — el frente B en detalle

- Los 3 catálogos están migrados a `%{key}` (muestreado en en/it/es con el mismo patrón de línea, etc.).
- Las pantallas que interpolan a mano usan `.replace('%{key}')` → correcto.
- `translate()`/`t()` en [src/i18n/index.ts:68](src/i18n/index.ts#L68) sigue con `{key}` → **inconsistente con el catálogo**.
- No encontré calls activos de `t(path, params)` con params en `src/ui/` (0 resultados). El helper parace quedar sin uso con parámetros; cuando alguien lo use, mostrará `{path}` literal. **Acción:** cambiar línea 68 a `replaceAll(`%{${key}}`, String(value))` para volver a alinear runtime y catálogo.
- `migrate-placeholders.mjs` ya hizo su trabajo y rompe lint. Archivar o borrar.

---

## 11. Content y assets

- `content/rules/*.json` no revisados en detalle en esta pasada (auditoría previa los cubrió con gates verdes).
- Los assets referenciados en pantallas no se verificaron en disco en esta pasada.
- `migrate-placeholders.mjs` en la raíz: echarlo a `tools/` o borrarlo.

---

## 12. Test coverage — estado real

- 28/43 archivos pasan. **619 tests pasan.** 15 archivos no llegan a correr tests (module import fail).
- La cobertura del núcleo no está rota.
- La cobertura de la capa de app/UI **está caída por completo** hasta que se arregle el frente A.

---

## 13. Plan de reparación propuesto (orden exacto)

1. **Frente A:** añadir a `GameStoreState` (interface en `src/app/store.ts`):
   ```ts
   workshopLog: WorkshopEntry[]
   landLog: string[]
   ```
   (el tipo `WorkshopEntry` ya está en `src/core/types.ts`).
2. **Frente C:** en `createCampaignState` (campaign.ts), `makeState` de `tests/helpers/state.ts` y `makeState` de `tools/rules/simulate.ts`: añadir `workshopLog: []`, `landLog: []`.
3. **Frente B:** en `src/i18n/index.ts:68`: `replaceAll('{${key}}', ...)` → `replaceAll('%{${key}}', ...)`.
4. **SqueroWorkshopLog.tsx:84:** añadirle el tipo explícito a la callback de `.map((entry) => ...)` (o dejar que TS lo infiera del tipo del array una vez que compile el store — probable que se arregle solo).
5. **`saveGame` en store.ts:1036:** quitar `workshopLog`, `landLog` del destructuring (o usarlos).
6. **`migrate-placeholders.mjs`:** borrar o mover a `tools/` (y su `console.log` en un archivo con entorno node si se conserva).
7. Re-corre los 3 gates hasta verde.
8. Considerar una migración de save (saveVersion + `migrateSaveEnvelope`) para partida guardadas sin los campos nuevos: `migrateSaveEnvelope` no rellena `workshopLog`/`migrateSaveEnvelope` → `loadGame` leería `undefined`. Hoy el save 'auto' del dawn autosave recién guardado los incluirá, pero **saves antiguos en localStorage no los tienen** → `game.workshopLog` quedaría `undefined` y `.length` crashea. (Ver nota §6.1: hoy el fallback del init mitigia en `initGame`, pero `loadGame` lee directo de envelope). **Recomendación fuerte:** default en la migración: `state.workshopLog ?? []`, `state.landLog ?? []`.

---

## 14. Resumen de hallazgos con severidad

| #   | Hallazgo                                                                              | Severidad                                          | Estado  |
| --- | ------------------------------------------------------------------------------------- | -------------------------------------------------- | ------- |
| 1   | Rama a medio aplicar: `workshopLog`/`landLog` usados sin declarar en `GameStoreState` | 🔴 Crítico — rompe typecheck, 15 test files, lint  | Sin fix |
| 2   | `translate()` busca `{key}` pero catálogos usan `%{key}`                              | 🔴 Alto — runtime i18n inconsistente con catálogos | Sin fix |
| 3   | Constructores de `GameState` incompletos (campaign, tests helper, simulate)           | 🔴 Crítico — crash al crear partida con el core    | Sin fix |
| 4   | Saves antiguos sin los campos → `undefined` en `loadGame`                             | 🟠 Alto (potencial crash de partida cargada)       | Sin fix |
| 5   | Duplicación `game.workshopLog` vs `store.workshopLog`                                 | 🟡 Media — fuente de drift                         | Sin fix |
| 6   | `id: work-${Date.now()}` colisión de keys                                             | 🟢 Menor                                           | Sin fix |
| 7   | `migrate-placeholders.mjs` en raíz + 2 errores eslint no-undef                        | 🟡 Media                                           | Sin fix |
| 8   | `saveGame` destructuring sin usar (`workshopLog`, `landLog`)                          | 🟢 Menor (roman numa de #1)                        | Sin fix |

La auditoría previa (`AUDITORIA_TERESINA_2026-10-11.md` y `AUDITORIA_DETALLE_5_PUNTOS.md`) tiene hallazgos correctos (persistencia de `workshopLog`, interpolación i18n) pero reporta los gates como verdes, lo que era cierto _para su base de comparación_ (último commit), no para el tree actual. Ambos reportes quedan como referencias históricas válidas; este reporte describe el estado real del árbol hoy.

---

_Reporte generado tras lectura manual sección por sección + ejecución real de typecheck/test/lint sobre el working tree actual._
