# Teresina — Living Specification

This directory contains the authoritative design documents. All `§` citations in source code (`src/**/*.ts*`) must resolve to a section in these files.

## Core Spec

| File | Description |
|------|-------------|
| `TERESINA_DESIGN_GUIDE.md` | Master design guide (version 1.0, 2026-09-26). Contains all `§` references. |
| `ART_BIBLE.md` | Visual/art direction, palette contracts, era grading. |
| `CAMPAIGN.md` | Campaign structure, eras, handovers, epilogue. |
| `SEA_TABLE.md` | Sea table mechanics, zones, weather, hauls. |
| `CODE_AUDIT.md` | Code audit findings and remediation. |

## Supporting Documents

| File | Description |
|------|-------------|
| `DIEGETIC_DESK_UI_PLAN.md` | Diegetic desk UI architecture. |
| `UI_MODERNIZATION_PLAN.md` | UI modernization roadmap. |
| `UI_REFRESH.md` | UI refresh notes. |

## Audit History (immutable)

| File | Description |
|------|-------------|
| `AUDITORIA_*.md` | Detailed audit reports (2026-10-11, 2026-10-12). |
| `TAREAS_AUDITORIA.md` | Audit task tracking. |

---

**Rule:** No new `§` citation may be added to code without a corresponding section in `TERESINA_DESIGN_GUIDE.md` or a companion doc. CI enforces this via `npm run spec:check` (to be added).