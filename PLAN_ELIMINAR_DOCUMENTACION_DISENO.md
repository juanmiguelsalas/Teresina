# Plan: Eliminar Texto Informativo de Diseño y Documentos Directivos

**Objetivo:** Remover del código todo texto informativo escrito para **definir** el diseño del juego (gráficos, jugabilidad, balance, arte, UI) y eliminar todos los documentos que **dirigen** estos temas. El juego debe poder crecer sin fronteras teóricas prescriptivas.

**Principio rector:** Conservar solo lo **ejecutable** (valores, reglas, assets, tests que validan comportamiento). Eliminar lo **prescriptivo/narrativo** (comentarios "por qué", referencias § a guía externa, prose de dirección artística, planes/auditorías que fijan límites).

---

## 1. Inventario de Objetivos a Eliminar

### 1.1 Documentos Markdown (23 archivos, ~600 KB)

| Archivo                                         | Tamaño | Clasificación                                      | Acción                        | Riesgo                                                                 |
| ----------------------------------------------- | ------ | -------------------------------------------------- | ----------------------------- | ---------------------------------------------------------------------- |
| `TERESINA_DESIGN_GUIDE.md`                      | 187 KB | **A** Contrato prescriptivo (origen de 941 refs §) | **ELIMINAR**                  | Refs § en 52 archivos src quedan colgados (no validados)               |
| `docs/ART_BIBLE.md`                             | 22 KB  | **A** Contrato prescriptivo (deriva §10)           | **ELIMINAR**                  | `prompts.json` comenta §10; ESLint `no-generated-text` no lee .md      |
| `docs/UI_REFRESH.md`                            | 2 KB   | **A** Contrato prescriptivo (enmienda §10/12)      | **ELIMINAR**                  | Sin consumidores mecánicos                                             |
| `docs/SEA_TABLE.md`                             | 10 KB  | **A/B** Mixto (prose + preguntas abiertas)         | **ELIMINAR**                  | Pesos en `species.json`; scarThreshold en `weather.json`               |
| `docs/CAMPAIGN.md`                              | 43 KB  | **B** Auditoría hallazgos + diseño                 | **ELIMINAR**                  | Sin consumidores                                                       |
| `docs/UI_MODERNIZATION_PLAN.md`                 | 15 KB  | **C** Plan completado + follow-ups                 | **ELIMINAR**                  | Tokens CSS en `src/styles.css` (ya materializados)                     |
| `docs/DIEGETIC_DESK_UI_PLAN.md`                 | 7 KB   | **C** Plan futuro                                  | **ELIMINAR**                  | Sin consumidores                                                       |
| `docs/CODE_AUDIT.md`                            | 19 KB  | **B** Auditoría código                             | **ELIMINAR**                  | Identifica constantes → ya en `balance.json`                           |
| `BALANCE_LOG.md`                                | 177 KB | **B** Changelog vivo §14.4                         | **ELIMINAR**                  | Documenta origen de valores en `balance.json` (mover notas clave allí) |
| `GAMEABILITY_AUDIT.md`                          | 23 KB  | **B** Auditoría jugabilidad                        | **ELIMINAR**                  | Sin consumidores                                                       |
| `IMPLEMENTATION_PLAN.md`                        | 14 KB  | **C** Plan 10 semanas                              | **ELIMINAR**                  | Sin consumidores                                                       |
| `ANIMATED_GAME_REBUILD_PLAN.md`                 | 31 KB  | **C** Plan rewrite Pixi                            | **ELIMINAR**                  | Sin consumidores                                                       |
| `REVIEW_FIX_PLAN.md`                            | 35 KB  | **C** Plan fix two-axis                            | **ELIMINAR**                  | Sin consumidores (gates ya pasan)                                      |
| `AUDITORIA_2026-10-12.md`                       | 89 KB  | **B** Auditoría secciones                          | **ELIMINAR**                  | Histórico                                                              |
| `AUDITORIA_COMPLETA_FALLAS_GATES_2026-10-11.md` | 18 KB  | **B** Auditoría gates rotos                        | **ELIMINAR**                  | Histórico (ya fixado)                                                  |
| `AUDITORIA_CSS_ESTILO_2026-10-11.md`            | 16 KB  | **B** Auditoría CSS                                | **ELIMINAR**                  | Histórico                                                              |
| `AUDITORIA_DETALLE_5_PUNTOS.md`                 | 13 KB  | **B** Deep-dive 5 puntos                           | **ELIMINAR**                  | Histórico                                                              |
| `AUDITORIA_TERESINA_2026-10-11.md`              | 22 KB  | **B** Auditoría completa                           | **ELIMINAR**                  | Histórico (superado)                                                   |
| `TAREAS_AUDITORIA.md`                           | 1 KB   | **E** Índice navegacional                          | **ELIMINAR**                  | Sin consumidores                                                       |
| `docs/README.md`                                | 1 KB   | **E** Índice `docs/`                               | **ELIMINAR**                  | Sin consumidores                                                       |
| **COBERTURA_CATALOGO.md**                       | 28 KB  | **D** Reporte generado                             | **CONSERVAR** (hacer efímero) | Gate duro: test byte-for-byte, pre-push hook, CI                       |
| **LISTA_TRADUCCION.md**                         | 2 KB   | **D** Reporte generado (gitignored)                | **CONSERVAR** (hacer efímero) | Gate suave: memoria ticks traductores                                  |

> **Total a eliminar:** 21 archivos markdown (~570 KB). **Solo 2 generados se conservan** (desacoplados).

### 1.2 Prosa de Diseño en Código Fuente (`src/**/*.ts, *.tsx`)

~180 bloques de comentarios con refs § + prose prescriptiva. Categorías:

| Categoría                          | Qué elimina                                                  | Qué conserva                                                        |
| ---------------------------------- | ------------------------------------------------------------ | ------------------------------------------------------------------- |
| **(a) §-referenced prescriptions** | Comentarios JSDoc/bloque que citan § y justifican regla      | Firma de función, tipos, contratos mecánicos                        |
| **(b) Art-direction prose**        | "strokes have no edge...", "warm sepia", rationales visuales | Parámetros numéricos (paleta, era-grade)                            |
| **(c) Gameplay-rule rationale**    | "Credit is the only exit the guide offers..."                | Lógica ejecutable, constantes, validaciones                         |
| **(d) Technical/mechanical**       | —                                                            | **CONSERVAR**: explicaciones de algoritmos, edge cases, migraciones |

**Archivos con mayor densidad (prioridad):**

- `src/core/squero.ts` (28 § refs, yard economics, HI, credit)
- `src/core/economy.ts` (42 § refs, settlement, seizure, reputation)
- `src/core/sea/sortie.ts` (38 § refs, storm, travel, catch)
- `src/ui/navalLab.ts` (31 § refs, debug UI documentando reglas)
- `src/core/campaign/bots.ts` (22 § refs, estrategias bot transcritas)
- `src/core/sea/policy.ts` (14 § refs, márgenes decisión bot)
- `src/app/store.ts` (18 § refs, action handlers)
- `src/game/assets/procedural.ts` (6 refs, rationale ondas/ink-wash)
- `src/ui/theme.ts`, `src/styles.css` (density/dyslexia, logbook hands)

### 1.3 Prosa de Diseño en Archivos de Datos

| Archivo                         | Campos Prosa                                                                      | Acción                                                                                                                |
| ------------------------------- | --------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| `balance.json`                  | 90+ campos `$note`/`$XxxNote` con rationale §, mediciones, departures             | **ELIMINAR campos prose**; conservar solo valores + claves mínimas (`$comment` autoritativo si necesario)             |
| `content/art/prompts.json`      | 36 `blocks` (STYLE, ERA_*, NEGATIVE...), 27 `templates[vars]` + `templates[tail]` | **CONSERVAR** (son la dirección de arte ejecutable); eliminar comentarios introductorios                              |
| `content/art/palette.json`      | 12 `use`, 7 `mood`, 1600+ `gameInkWash.use`                                       | **CONSERVAR** `use` (autoridad paleta §10.2), `mood` (era-grade §10.3); eliminar `gameInkWash` si no usado en runtime |
| `content/art/manifest.json`     | 100+ `$note` por asset                                                            | **ELIMINAR** `$note`; conservar metadatos técnicos (class, layer, source)                                             |
| `content/rules/weather.json`    | 15 `text` (descripciones carta)                                                   | **CONSERVAR** (content de juego, no diseño)                                                                           |
| `content/rules/passengers.json` | 10 `prompt`/`goodChoice`/`badChoice`                                              | **CONSERVAR** (content diseño cartas turistas §5.17)                                                                  |
| `content/rules/knowledge.json`  | 24 `description`/`effect`/`source`                                                | **CONSERVAR** (content cartas conocimiento §5.13)                                                                     |
| `content/rules/logbook.json`    | 48 `templates`                                                                    | **CONSERVAR** (product content narrativo)                                                                             |

### 1.4 Especificaciones Ejecutables que Codifican la Teoría (tools/** + tests/**)

| Archivo                                                                        | Qué codifica                                                          | Decisión                                                            |
| ------------------------------------------------------------------------------ | --------------------------------------------------------------------- | ------------------------------------------------------------------- |
| `tools/rules/targets.ts`                                                       | Bandas §14.3 hardcodeadas (cautious 70-85%, greedy 64-76%...)         | **CONSERVAR** — son los targets ejecutables; eliminar comentarios § |
| `tools/rules/simulate.ts`                                                      | Metodología §14.2/14.4 (era-chain, seed-families, engine flag)        | **CONSERVAR** — motor de medición; eliminar prose §                 |
| `tools/rules/validate-rules.ts`                                                | Gate build §13.6 (identity counts, target structure, pair valueShare) | **CONSERVAR** — validador contenido; eliminar prose §               |
| `tools/eslint/no-generated-text.js`                                            | Regla §4.6/§10.1 (modelos imagen no deletrean)                        | **CONSERVAR** — regla estructural; eliminar comentarios §           |
| `tools/eslint/no-nondeterminism.js`                                            | Regla §13.5 (core puro)                                               | **CONSERVAR** — regla arquitectural; eliminar comentarios §         |
| `tools/style/validate-tokens.ts` + `lib.ts`                                    | Paridad paleta §10.2                                                  | **CONSERVAR** — validador; eliminar comentarios §                   |
| `tests/unit/balance-contract.test.ts`                                          | Contrato §15.2 (balance.json single source)                           | **CONSERVAR** — test contrato; eliminar refs § en asserts           |
| `tests/unit/targets.test.ts`                                                   | Valida targets.ts contra bandas guía                                  | **CONSERVAR** — test; eliminar refs §                               |
| `tests/unit/era.test.ts`, `clam.test.ts`, `reputation.test.ts`, `yard.test.ts` | Reglas guía como asserts                                              | **CONSERVAR** — tests comportamiento; eliminar refs §               |

---

## 2. Plan de Ejecución por Fases (Orden Seguro)

### FASE 0 — Preparación y Desacople Reportes Generados (1 día)

| Paso | Acción                                                                                                                               | Verificación                                                    |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------- |
| 0.1  | Mover memoria ticks de `LISTA_TRADUCCION.md` → `.translation-ticks.json` (sidecar JSON)                                              | `catalog:worklist` lee/escribe JSON; test `.gitignore` pasa     |
| 0.2  | Hacer `COBERTURA_CATALOGO.md` puramente efímero: generar en `.cache/`, no commitear; CI/hhook comparan contra regeneración in-memory | `catalog:coverage:check` sin archivo commiteado; push/CI verdes |
| 0.3  | Actualizar `.gitignore`, `.prettierignore`, `catalog-coverage.test.ts`, `translation-worklist.test.ts`                               | `npm run test && npm run lint` verdes                           |

> **Por qué primero:** Único acoplamiento mecánico real. Sin esto, fases posteriores rompen CI/push.

### FASE 1 — Eliminar Documentos Markdown Prescriptivos/Audit/Plan (1 día)

| Paso | Archivos                                                                                                                  | Verificación                                                                    |
| ---- | ------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| 1.1  | `git rm` 21 archivos listados en 1.1 (excluyendo 2 generados)                                                             | `git status` limpio; `npm run test && npm run lint && npm run typecheck` verdes |
| 1.2  | Eliminar referencias a docs eliminados en `REVIEW_FIX_PLAN.md` (ya eliminado), `IMPLEMENTATION_PLAN.md` (eliminado), etc. | Grep `§` en `.md` restantes → 0                                                 |
| 1.3  | Verificar que no hay `import`/`require`/`readFileSync` de .md en src/tools/tests                                          | `rg '\.md'` en src/tools/tests → solo tests de catalog-coverage                 |

> **Nota:** Los § refs en código quedan colgados — **no hay validador hoy**. Se abordan en Fase 2.

### FASE 2 — Limpiar Prosa de Diseño en Código Fuente `src/` (3-4 días)

**Estrategia:** Por archivo, eliminar comentarios categorías (a)(b)(c), conservar (d). Usar regla heurística:

- **Eliminar:** bloques que citan `§`, justifican "por qué" con referencia a guía, prose artística
- **Conservar:** firmas, tipos, `@param`/`@returns` mecánicos, explicaciones de algoritmos complejos, `// TODO`/`// FIXME`, migraciones save

| Sprint | Archivos (prioridad)                                                                     | Estimación |
| ------ | ---------------------------------------------------------------------------------------- | ---------- |
| 2.1    | `src/core/squero.ts`, `src/core/economy.ts`, `src/core/sea/sortie.ts`                    | 1 día      |
| 2.2    | `src/ui/navalLab.ts`, `src/core/campaign/bots.ts`, `src/core/sea/policy.ts`              | 1 día      |
| 2.3    | `src/app/store.ts`, `src/game/assets/procedural.ts`, `src/ui/theme.ts`, `src/styles.css` | 0.5 día    |
| 2.4    | Resto `src/` (47 archivos con ≤10 § refs)                                                | 1 día      |

**Verificación por sprint:** `npm run typecheck && npm run test && npm run lint` verdes. Spot-check: `rg '§' src/` → 0 matches.

### FASE 3 — Limpiar Prosa en Archivos de Datos (1 día)

| Paso | Archivo                                                                                                                                                                                       | Acción exacta                                                                                                                                                                                                                  | Verificación                                                          |
| ---- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------- |
| 3.1  | `balance.json`                                                                                                                                                                                | Eliminar TODOS los campos `$note`, `$XxxNote`, `$debtNote`, `$reserveNote`, etc. Conservar solo valores numéricos + claves estructurales. Opcional: un `$comment` raíz: "Single source of truth for all tunable coefficients." | `npm run content:check` verde; `balance.ts` compila; simulación corre |
| 3.2  | `content/art/manifest.json`                                                                                                                                                                   | Eliminar todos los `$note` por asset. Conservar `class`, `layer`, `source`, `variants`, `paletteRef`                                                                                                                           | `npm run art:gen` regenera sin diff; `npm run content:check` verde    |
| 3.3  | `content/art/palette.json`                                                                                                                                                                    | Eliminar `gameInkWashEraRules` (arrays vacíos) y `gameInkWash` si no usado en runtime (verificar `src/game/art/ink.ts`). Conservar `core[].use`, `core[].mood`, `eraGrading`                                                   | `npm run art:gen`, `npm run art:grade`, `npm run tokens:check` verdes |
| 3.4  | `content/art/prompts.json`                                                                                                                                                                    | Eliminar `$comment` introductorios. Conservar `blocks`, `templates[vars]`, `templates[tail]`, `$textExceptionBlocks`                                                                                                           | `npm run art:compose` (si existe) sin errores                         |
| 3.5  | Verificar `content/rules/*.json` — NO tocar `weather.json.text`, `passengers.json.prompt/choices`, `knowledge.json.description/effect/source`, `logbook.json.templates` (son product content) | `npm run content:check` verde                                                                                                                                                                                                  |

### FASE 4 — Limpiar Comentarios § en tools/ y tests/ (1 día)

| Paso | Archivos                                                                                                                      | Acción                                                                                                          |
| ---- | ----------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| 4.1  | `tools/rules/targets.ts`, `simulate.ts`, `validate-rules.ts`                                                                  | Eliminar comentarios JSDoc/bloque con `§`. Conservar lógica, constantes, nombres de variables autoexplicativos. |
| 4.2  | `tools/eslint/no-generated-text.js`, `no-nondeterminism.js`                                                                   | Eliminar comentarios § en headers. Conservar lógica de regla.                                                   |
| 4.3  | `tools/style/lib.ts`, `validate-tokens.ts`                                                                                    | Eliminar comentarios §.                                                                                         |
| 4.4  | `tests/unit/balance-contract.test.ts`, `targets.test.ts`, `era.test.ts`, `clam.test.ts`, `reputation.test.ts`, `yard.test.ts` | Eliminar refs `§` en nombres de test/descripciones/assert messages. Conservar asserts de comportamiento.        |
| 4.5  | `tools/art/gen-manifest.ts`                                                                                                   | Eliminar `$note` strings en comentarios.                                                                        |

**Verificación:** `npm run test && npm run lint && npm run typecheck && npm run content:check` verdes. `rg '§' tools/ tests/` → 0 matches.

### FASE 5 — Limpieza Final y Validación Completa (0.5 día)

| Paso | Acción                                                                                                                                                   |
| ---- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 5.1  | `rg '§' . --exclude-dir=node_modules --exclude-dir=dist --exclude-dir=.git` → debe dar 0 (salvo quizás `.translation-ticks.json` si contiene § — evitar) |
| 5.2  | `npm run build` exitoso                                                                                                                                  |
| 5.3  | `npm run test` suite completa verde                                                                                                                      |
| 5.4  | `npm run lint` limpio                                                                                                                                    |
| 5.5  | `npm run content:check` limpio                                                                                                                           |
| 5.6  | Verificar que `COBERTURA_CATALOGO.md` no existe commiteado (`.gitignore`), `LISTA_TRADUCCION.md` gitignored                                              |
| 5.7  | Commit único: "chore: remove design-defining prose and prescriptive documents"                                                                           |

---

## 3. Evaluación de Riesgos y Mitigación

| Riesgo                                                                                     | Probabilidad | Impacto                | Mitigación                                                                                                                                                   |
| ------------------------------------------------------------------------------------------ | ------------ | ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Romper `balance.json` estructura esperada por `balance.ts` / `validate-rules.ts`           | Media        | Alto (build/test fail) | Fase 3.1: eliminar solo campos `$*Note`, no tocar claves de datos. Verificar `content:check` tras cada edición.                                              |
| Eliminar `$note` que `validate-rules.ts` lee dinámicamente                                 | Baja         | Medio                  | Revisar `validate-rules.ts`: solo lee campos estructurales (`targets`, `weather`, `knowledge`, `passengers`, `pair.valueShare`, `cambiali`). No lee `$note`. |
| `navalLab.ts` debug UI pierde documentación inline                                         | Baja         | Bajo (solo debug)      | `navalLab.ts` es UI de desarrollo; tras Fase 2.2 funciona sin comments. No afecta juego.                                                                     |
| Tests fallan por asserts que esperaban mensaje con §                                       | Baja         | Medio                  | Fase 4.4: actualizar mensajes de test a describir comportamiento, no sección guía.                                                                           |
| Perder trazabilidad "por qué este valor" para futuros maintainers                          | Cierta       | Bajo (diseño)          | Los valores viven en `balance.json` y `targets.ts`; el historial git preserva rationale. El código es la spec.                                               |
| `prompts.json` blocks/templates son dirección de arte — si se eliminan, pipeline art rompe | N/A          | —                      | **NO se eliminan** (Fase 3.4 solo quita comentarios intro). Son la spec de arte ejecutable.                                                                  |

---

## 4. Criterios de Terminación (Definition of Done)

- [ ] 0 referencias `§` en todo el repo (excluyendo `node_modules`, `dist`, `.git`, `.translation-ticks.json`)
- [ ] 0 archivos `.md` commiteados en raíz y `docs/` (excepto `COBERTURA_CATALOGO.md` que no existe commiteado)
- [ ] `COBERTURA_CATALOGO.md` generado en `.cache/` por CI, no commiteado
- [ ] `LISTA_TRADUCCION.md` puramente efímero (gitignored), ticks en `.translation-ticks.json`
- [ ] `balance.json` sin campos `$*Note` (solo datos + 1 `$comment` opcional raíz)
- [ ] `content/art/manifest.json` sin campos `$note`
- [ ] `content/art/palette.json` sin `gameInkWash` (si no usado runtime)
- [ ] Todos los gates verdes: `typecheck`, `test`, `lint`, `content:check`, `build`
- [ ] Pre-push hook pasa sin `COBERTURA_CATALOGO.md` commiteado
- [ ] CI pipeline completa sin errores

---

## 5. Estimación Total

| Fase                       | Días         | Notas                                 |
| -------------------------- | ------------ | ------------------------------------- |
| 0. Desacople reportes      | 1            | Crítico para no bloquear CI           |
| 1. Eliminar 21 .md         | 1            | `git rm` masivo, verificación rápida  |
| 2. Limpiar `src/` comments | 3-4          | Mayor esfuerzo; por sprints con gates |
| 3. Limpiar data files      | 1            | `balance.json` es el crítico          |
| 4. Limpiar tools/tests §   | 1            | Mejora higiene, sin riesgo funcional  |
| 5. Validación final        | 0.5          | Smoke test completo                   |
| **Total**                  | **7.5 días** | ~1.5 semanas trabajo enfocado         |

---

## 6. Qué NO se Toca (Fuera de Alcance)

- **Product content / strings de juego:** `src/i18n/translations/*.ts`, `content/rules/logbook.json`, `content/rules/weather.json.text`, `passengers.json` prompts/choices, `knowledge.json` description/effect/source — son contenido jugable, no diseño prescriptivo.
- **Valores numéricos y reglas ejecutables:** `balance.json` valores, `targets.ts` bandas, `simulate.ts` metodología, `validate-rules.ts` gates, `palette.json` hexes, `prompts.json` blocks/templates, `era-grade.ts` matrices — son la spec viva.
- **Reglas estructurales ESLint:** `no-generated-text`, `no-nondeterminism` — enforzan arquitectura, no diseño de juego.
- **Tests de comportamiento:** validan que el juego funciona, no que cumple una guía externa.
- **Pipeline de arte:** `tools/art/*`, `content/art/*` (excepto prose `$note`) — generan assets, no definen teoría.

---

**Resultado esperado:** Un código base donde el diseño **emerge** de la implementación (valores, reglas, assets, tests) en lugar de ser **impuesto** por una capa documental teórica. El juego puede crecer modificando `balance.json`, `targets.ts`, `prompts.json`, `palette.json` y tests — sin editar una guía muerta.
