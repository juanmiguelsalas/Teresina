# TERESINA — Game Design Guide

> _Five owners. Fifty-five years. One boat that remembers all of them._

|              |                                                                                             |
| ------------ | ------------------------------------------------------------------------------------------- |
| **Version**  | 1.0                                                                                         |
| **Date**     | 2026-09-26                                                                                  |
| **Owner**    | Juanmi                                                                                      |
| **Genre**    | Generational fishing & sailing life-sim with card-driven sea trips                          |
| **Platform** | Web (desktop browser) first; Steam build via desktop wrapper later                          |
| **Stack**    | React + TypeScript + Vite, PixiJS for boat/map rendering, optional Supabase for cloud saves |
| **Language** | All game text and code in English; localization to Italian and Spanish planned              |

---

## Table of contents

0. [How to use this guide](#0-how-to-use-this-guide)
1. [Vision](#1-vision)
2. [Historical foundation](#2-historical-foundation)
3. [Game structure](#3-game-structure)
4. [Core loop](#4-core-loop)
5. [Systems specification](#5-systems-specification)
6. [Eras in detail](#6-eras-in-detail)
7. [Epilogue: the restoration](#7-epilogue-the-restoration)
8. [Narrative bible](#8-narrative-bible)
9. [Content catalogs](#9-content-catalogs)
10. [Art direction](#10-art-direction)
11. [Audio](#11-audio)
12. [UI / UX](#12-ui--ux)
13. [Technical architecture](#13-technical-architecture)
14. [Balancing and simulation](#14-balancing-and-simulation)
15. [Production plan](#15-production-plan)
16. [Risks, legal and business](#16-risks-legal-and-business)
17. [Open questions](#17-open-questions)
18. [Sources](#18-sources)

---

## 0. How to use this guide

This guide is the single source of truth for designing and building _Teresina_. It is written so that a developer (or an AI coding assistant) can implement any system from its section alone.

### 0.1 Conventions

| Tag                     | Meaning                                                                                     |
| ----------------------- | ------------------------------------------------------------------------------------------- |
| **MUST / SHOULD / MAY** | Requirement strength (RFC-style).                                                           |
| **[TUNE]**              | A starting number. Expect it to change after simulation (see §14).                          |
| **[H]**                 | Historical fact, backed by a source in §18.                                                 |
| **[F]**                 | Design fiction: invented for the game, plausible but not documented.                        |
| **[VERIFY]**            | Needs confirmation with local sources (Circolo Nautico, Comune, fishermen) before shipping. |
| `snake_case`            | Content IDs (cards, events, species, flags).                                                |
| `PascalCase`            | TypeScript types.                                                                           |
| **coins**               | The internal currency unit. Constant purchasing power across all eras (see §5.12).          |

### 0.2 Build philosophy

- Design layers are closed **one at a time** before code is written for them (§15).
- Every rule lives in a **pure, deterministic core** that runs both in the browser and in Node for simulation (§13, §14).
- All content (cards, events, species, text) is **data**, not code. Adding an era is adding JSON.

### 0.3 Glossary

| Term                                                 | Language      | Meaning in the game                                                                      |
| ---------------------------------------------------- | ------------- | ---------------------------------------------------------------------------------------- |
| **Bragozzo**                                         | IT/Venetian   | Flat-bottomed Adriatic fishing boat with two masts and lug sails. The Teresina is one.   |
| **Vela al terzo**                                    | IT            | Lug sail. Painted with family colors and symbols.                                        |
| **Trinchetto / Maestra**                             | IT            | Foremast (raked forward) / mainmast. Each carries one sail.                              |
| **Penèlo**                                           | Venetian      | Carved wooden wind vane at the masthead, kept by families. An heirloom item in the game. |
| **Squero**                                           | Venetian      | Small wooden boatyard.                                                                   |
| **Maestro d'ascia**                                  | IT            | Master shipwright ("master of the adze").                                                |
| **Calafatura / pégola**                              | IT / Venetian | Caulking with tarred oakum / pitch coating of the hull.                                  |
| **A coccia**                                         | Venetian      | Pair trawling: two boats drag one net between them.                                      |
| **Spontèri**                                         | Venetian      | Poles at bow and stern used to trawl alone.                                              |
| **Portocanale**                                      | IT            | The canal harbor at the mouth of the Uso river, between Bellaria and Igea Marina.        |
| **Pescheria**                                        | IT            | Fish market.                                                                             |
| **Cambiale (pl. cambiali)**                          | IT            | Promissory note. The game's debt instrument.                                             |
| **Capitaneria di porto**                             | IT            | Harbor authority.                                                                        |
| **Vongolara**                                        | IT            | Clam-dredging boat (hydraulic dredge). The Teresina's role in the 1980s.                 |
| **Bora / Scirocco / Garbino / Maestrale / Bonaccia** | IT/Romagnol   | NE wind / SE wind / SW wind (local name for libeccio) / NW wind / dead calm.             |
| **Sotto costa / Mezzo / Largo**                      | IT            | Inshore / mid-water / offshore fishing zones.                                            |
| **Sortie**                                           | EN (game)     | One trip to sea.                                                                         |
| **Haul**                                             | EN (game)     | One net haul during a sortie.                                                            |
| **Tension**                                          | EN (game)     | Weather danger accumulated during a sortie.                                              |
| **Historical Integrity (HI)**                        | EN (game)     | How much of the original boat survives. Matters only in the epilogue.                    |

---

## 1. Vision

### 1.1 Pitch

_Teresina_ is a fishing-and-sailing life-sim in which you do not play a fisherman. You play a boat's lineage: a real bragozzo built in Murano in 1948, through four owners of one fictional family, until the boat is laid up in 1990 and finally restored as a town monument in 2003.

Every day you decide whether to go to sea. At sea, you play short push-your-luck card hands against the weather. On land, you repair, sell, borrow, and look after a family and a village that is turning from fishing to mass tourism. Everything you do leaves marks on the hull that the next owner inherits.

### 1.2 Player fantasy

**Caring for something that will outlive you.** The player should feel the weight of maintenance and inheritance: a cheap patch that saves this season, a sail design that the grandchildren will recognize, a storm you came back from that is now a scar on the bow.

### 1.3 Pillars and design tests

Every feature MUST pass at least one pillar test and fail none.

| Pillar                                   | Description                                                                                                   | Design test                                                                               |
| ---------------------------------------- | ------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| **The boat is the protagonist**          | People age and leave. The hull, the sails and the logbook persist and accumulate visible marks.               | Does this feature leave a trace on the boat or in the logbook that a later era can see?   |
| **Craft with feel, not hard simulation** | Sails, nets, squero and market feel authentic but are played with cards and decisions, not physics.           | Can the player understand the rule in one sentence, and does it reflect a real practice?  |
| **Time changes the sea**                 | Each era brings a different world: engines, mass tourism, clam dredges, abandonment. Rules change with it.    | Does this rule feel different in at least two eras?                                       |
| **Gentle melancholy**                    | A calm, cozy rhythm, but with real loss: people leave, a craft disappears, a working boat becomes a monument. | Does this create a moment of quiet, or a meaningful loss? Never cruelty for its own sake. |

### 1.4 What the game is NOT

- Not a real-time sailing simulator. There is no steering.
- Not a combat or survival game. Nobody dies at sea by player error; failures cost money, integrity and relationships.
- Not an endless farm. Each era is finite and closes with a handover.
- Not a history lesson with quizzes. History is the setting and the rules, never a test.

### 1.5 Audience and scope

| Item             | Target                                                                                                                     |
| ---------------- | -------------------------------------------------------------------------------------------------------------------------- |
| Audience         | Players of cozy-with-depth games (_Dredge_, _Spiritfarer_, _Stardew Valley_) and deckbuilder fans who like narrative runs. |
| Full game length | 10–14 hours (4 eras × 2–3 h + prologue + epilogue).                                                                        |
| Demo             | Prologue + Era I, first chapter-year (≈ 45 min), playable in browser.                                                      |
| Input            | Mouse/trackpad primary; full keyboard support; touch-friendly layout.                                                      |
| Session length   | A day is the save quantum; a day takes 1–5 minutes.                                                                        |

### 1.6 Reference games

| Game                        | What we take                                          | What we avoid                            |
| --------------------------- | ----------------------------------------------------- | ---------------------------------------- |
| _Dredge_                    | Going out and coming back, the tension of time at sea | Cosmic horror, spatial inventory puzzles |
| _Spiritfarer_               | Tenderness, farewells, the boat as home               | Content scale                            |
| _Sunless Sea_               | Narrative voyages with scarce resources               | Constant hostility                       |
| _Stardew Valley_            | Days and seasons, village relationships               | Infinite expansion                       |
| _Slay the Spire_, _Balatro_ | Readable card rules, push-your-luck, clean feedback   | Meta-progression without memory          |
| _Papers, Please_            | Small daily decisions with moral weight               | Oppressive tone                          |

---

## 2. Historical foundation

### 2.1 The real Teresina [H]

| Fact                                                                                            | Source                    | Game use                                      |
| ----------------------------------------------------------------------------------------------- | ------------------------- | --------------------------------------------- |
| Bragozzo about 10 m long, built in Murano in 1948                                               | Comune / tourism site     | Prologue setting and year                     |
| Built in a small squero by master shipwrights who passed the craft from father to son           | Same                      | The squero system and its decline across eras |
| Long used as a fishing boat, then as a clam boat (vongolara) in the 1980s, inactive since 1990  | Same                      | Eras I–IV and the lay-up                      |
| Bow paintings: a dove and a music-playing angel                                                 | Same                      | Fixed bow art; first memories in the epilogue |
| Black hull                                                                                      | Hotel Agostini town guide | Silhouette on the map; paint system           |
| Restored over 5 years by the Associazione Barche sull'Adriatico and donated to the town in 2003 | Comune / tourism site     | Epilogue dates (1998–2003)                    |
| Today managed by the historic-boats section of the Circolo Nautico Bellaria Igea Marina         | RiminiToday               | Validation and licensing partner              |

### 2.2 The bragozzo as a boat type [H]

These facts drive the boat model, the sail editor and the fishing rules.

- **Flat bottom, no ballast, very solid build.** Made for the shallow canal-harbors of the upper Adriatic and for beaching on sand. _Game: the boat can enter the portocanale in any weather, but is vulnerable to beam seas (scirocco hull damage)._
- **Two masts with lug sails** (foremast raked forward, mainmast near vertical). Sails set on the left side of the masts to keep the right side clear for net work. _Game: two sails in the editor; nets always handled starboard in art._
- **Large rudder that reaches below the keel and can be lifted.** _Game: "rudder & rigging" component; lifting the rudder is how you enter the canal at low water (flavor)._
- **Crew of three to five, usually one family.** Elders were respected for experience and for keeping morale. _Game: crew 2–4; the elder's presence gives a morale buffer._
- **Pair trawling (a coccia)** with one large net between two boats, or **solo trawling** with poles (spontèri). _Game: pair fishing with the partner boat in Era I; solo with spontèri otherwise._
- **Painted sails**, mostly ochre and brick red, often with religious or family symbols; each family customized its own. Masthead wind vanes (penèli) were jealously kept. _Game: the family sail editor and the penèlo heirloom._
- **Construction:** caulking with tarred oakum, pitch coating inside and out; women of the family made the nets. _Game: winter haul-out and pitching; family "mend nets" action._
- **Motorization** changed the bragozzo: masts disappeared and boats grew. _Game: Era II engine; sails become auxiliary and identity._

### 2.3 The fishing community of Bellaria [H]

- Bellaria's seafaring tradition was strengthened in the 19th century by a large immigration of sailors from **Chioggia**. _Game: Bepi's family is of Chioggia origin._
- The **portocanale** sits at the mouth of the **Uso** river and separates Bellaria (north, the older core) from Igea Marina.
- Today over 80 boats still work from the port, including fast motor **battane**.
- A small ferry boat still carries people across the canal. _Game: the ferryman is a recurring minor NPC across all eras._
- Mussels farmed about two miles offshore are sold on the canal in the morning and are nicknamed "amber of the sea". _Game: Era IV side offer._
- The **Torre Saracena** garden displays lug sails whose colors identify fishing families. _Game: the epilogue ends with the restored sail displayed there._
- Sister boats appear at historic-boat gatherings along the Riviera: _Barchet_ and _San Nicolò_ (Cesenatico), _Tre fratelli_ (Cervia), _Piera_ and _Amarcord_ (Rimini), _Saviolina_ (Riccione). _Game: future expansions._

### 2.4 Historical timeline used by the game

| Year       | Event                                                                                                             | Status                                  | Game use                               |
| ---------- | ----------------------------------------------------------------------------------------------------------------- | --------------------------------------- | -------------------------------------- |
| 1944       | The Gothic Line front crosses the Romagna coast                                                                   | [H]                                     | Background: war relics in nets (Era I) |
| 1945–1947  | Allied prisoner-of-war camps ("Enklave Rimini-Bellaria") along the coast                                          | [H]                                     | Background dialogue in 1948            |
| 1948       | Teresina built in Murano                                                                                          | [H]                                     | Prologue                               |
| 1950s      | Bellaria becomes a destination for the Italian middle class, entertainers and clubs                               | [H]                                     | Era II tourism rules                   |
| 4 Nov 1966 | Exceptional storm surge plus high tide floods the Romagna coast (documented from Casal Borsetti to Lido di Savio) | [H] / local impact at Bellaria [VERIFY] | Era II mandatory storm                 |
| 1970s      | Hydraulic clam dredges (turbosoffianti) spread quickly in the Adriatic                                            | [H]                                     | Era IV rules                           |
| 1973–1989  | Nightclub licenses in Rimini-area beach towns rise from 40 to 161                                                 | [H]                                     | Era III nightlife events               |
| mid-1980s  | First summer trawling stop (fermo pesca) in the Adriatic                                                          | [VERIFY exact year]                     | Era IV event                           |
| 8 Jul 1989 | Mucilage covers the Riviera for the whole month; tourism collapses                                                | [H]                                     | Era IV climax                          |
| 1990       | Teresina inactive                                                                                                 | [H]                                     | End of Era IV                          |
| ~1998–2003 | 5-year restoration, donation to the town in 2003                                                                  | [H]                                     | Epilogue                               |

### 2.5 Fiction policy

- **All people are fictional.** No real fishermen, families, owners or officials of Bellaria appear. The Teresina's real owners are not portrayed.
- **Real places are used respectfully** (portocanale, Torre Saracena, Uso river, pescheria, squero, Isola dei Platani).
- **Real events are backdrop**, never exploited for spectacle. The 1966 storm and the 1989 mucilage are experienced through their effect on one family.
- **Real institutions** (Comune, Circolo Nautico, Associazione Barche sull'Adriatico) appear only in the epilogue, only by generic description ("the association"), until permission is obtained (§16).

---

## 3. Game structure

### 3.1 Macro structure

| Part     | Title                    | Years played (chapter-years) | Owner                   | Est. play time |
| -------- | ------------------------ | ---------------------------- | ----------------------- | -------------- |
| Prologue | _Murano_                 | 1948 (delivery voyage)       | Delivery crew with Bepi | 20–30 min      |
| Era I    | _Vela_ (Sail)            | 1948, 1952, 1956             | Bepi                    | 2–3 h          |
| Era II   | _Motore_ (Engine)        | 1959, 1963, 1966             | Nina                    | 2–3 h          |
| Era III  | _Hotel_                  | 1972, 1976, 1980             | Nina, with Ivo as crew  | 2–3 h          |
| Era IV   | _Vongolara_ (Clam boat)  | 1983, 1986, 1989             | Ivo                     | 2–3 h          |
| Epilogue | _Restauro_ (Restoration) | 1998–2003                    | Marta (volunteer)       | 60–90 min      |

**Chapter-years.** Each era plays three full years spaced apart. The years in between are resolved by an **interlude** (§4.6): a short logbook montage with automatic, simplified simulation of wear, income and events.

### 3.2 Time units

| Unit         | Contains                                  | Notes                                                                      |
| ------------ | ----------------------------------------- | -------------------------------------------------------------------------- |
| Chapter-year | 4 seasons                                 | Spring, Summer, Autumn, Winter (in that order; the year starts in spring). |
| Season       | 6 playable days (Winter: 4) [TUNE]        | 22 playable days per year, 66 per era.                                     |
| Day          | 8 time blocks + night                     | Blocks run roughly 04:00–20:00, 2 h each.                                  |
| Block        | 1 action at sea, or part of a land action | Every block spent at sea reveals 1 weather card.                           |

Playable days are **selected days**, not every calendar day. Each season shows a calendar strip with its 6 (or 4) dates, and fixed-date events (e.g., 9 February) are placed on their real dates.

### 3.3 Winning, losing and scoring

- **There is no game over.** A sunk boat is refloated with debt and integrity loss (§5.20). A bankrupt family sells heirlooms. The story always reaches the epilogue.
- **Each era has three Promises** (era goals, §6). Kept promises unlock extra knowledge-card slots at the handover and better epilogue memories.
- **The epilogue grades nothing numerically.** It resolves into one of three main endings plus variants, from Historical Integrity, the memories collected and one final honesty choice (§7).

### 3.4 Saving

- Autosave at every **dawn** (before the forecast is revealed). One save slot per lineage, plus 3 manual lineage slots.
- A sortie cannot be reloaded mid-way: closing the game at sea resumes at the same card.
- Save files are versioned JSON (§13.8).

---

## 4. Core loop

### 4.1 The day

```mermaid
stateDiagram-v2
    [*] --> Dawn
    Dawn --> Forecast: events resolved
    Forecast --> Decide
    Decide --> SortiePrep: go to sea
    Decide --> LandDay: stay ashore
    SortiePrep --> AtSea
    AtSea --> Return: player returns / forced
    Return --> Market
    Market --> Evening
    LandDay --> Evening
    Evening --> Night
    Night --> [*]: logbook written, autosave next dawn
```

| Phase           | What happens                                                                                 | Player decisions                                    | Duration target |
| --------------- | -------------------------------------------------------------------------------------------- | --------------------------------------------------- | --------------- |
| **Dawn**        | Mandatory story events fire; family status shown; debts due this season shown.               | Answer events.                                      | 10–30 s         |
| **Forecast**    | The day's weather deck is built; 2 of the top 3 cards are shown (more with knowledge/radio). | Read it.                                            | 5–10 s          |
| **Decide**      | Go to sea or stay ashore.                                                                    | The first and most important choice of the day.     | —               |
| **Sortie prep** | Choose zone, crew, pair partner, provisions (and fuel from Era II).                          | 3–4 quick choices.                                  | 20–40 s         |
| **At sea**      | Outbound, hauls, return (§5.3).                                                              | Keep/release cards, haul again or return, jettison. | 2–4 min         |
| **Market**      | Sell the catch to buyers (§5.6).                                                             | Which buyer gets which crates.                      | 30–60 s         |
| **Land day**    | 3 action slots (morning, afternoon, evening) in village locations (§4.3).                    | Where to spend time.                                | 1–2 min         |
| **Evening**     | A short family scene if triggered; family actions resolve.                                   | Occasionally a choice.                              | 0–30 s          |
| **Night**       | The logbook entry is written automatically; day summary.                                     | None.                                               | 5 s             |

### 4.2 Dawn and forecast

1. Resolve mandatory events whose date or condition is met (§5.15).
2. Build the **day weather deck** from the season composition (§5.2) with the day's seeded RNG.
3. Reveal the forecast: 2 of the top 3 cards, chosen at random, face up; the third face down.
4. Show the **fleet signal**: how many boats are preparing to go out (derived from the fleet's own forecast reading, §5.6.3). This is a hint, not a guarantee.

### 4.3 Land day

A land day has **3 action slots**: morning, afternoon, evening. Each location offers actions; an action uses 1 slot unless noted.

| Location            | Actions                                                                                                          | Available from |
| ------------------- | ---------------------------------------------------------------------------------------------------------------- | -------------- |
| **Home**            | Rest (crew stamina full), family time (morale +5), teach child (+Sea Call, may unlock a knowledge card teaching) | Era I          |
| **Quay**            | Mend nets with family (gear +15), sell stored catch (quay buyer), talk to the ferryman (rumor)                   | Era I          |
| **Squero**          | Repairs, haul-out, commissions (§5.8). Traditional repairs keep the boat in the yard for days.                   | Era I          |
| **Pescheria**       | Ask for an advance, check price board for tomorrow's trend                                                       | Era I          |
| **Osteria**         | Hear rumors (fleet catch estimate, bank health hints, events), meet NPCs                                         | Era I          |
| **Church / piazza** | Festivals, blessing of the boats, village reputation                                                             | Era I          |
| **Capitaneria**     | Permits, notices (closures from Era IV), report war relics                                                       | Era I          |
| **Partner's boat**  | Visit Tonino: partnership +3, plan pair days                                                                     | Era I–II       |
| **Hotel**           | Contracts, jobs for family members, tourist-ride bookings                                                        | Era II         |
| **Bank**            | Loans for engine, radio, dredge                                                                                  | Era II         |

### 4.4 The season

1. **Season opening card:** tendencies of the weather (in words, e.g., "Autumn: scirocco and the first bora; the best sole of the year"), species in season, price trends, any known fixed-date events.
2. **Playable days.**
3. **Season settlement** (§5.12.3): living costs, cambiali due, interest, wear from idle time, reputation drift, bank health update, family morale check.
4. **Season summary screen:** income, expenses, boat state diff, new scars, reputation changes, new knowledge.

### 4.5 The chapter-year

- Starts with a **year card** (a sepia still of the harbor with the date and one line of world news).
- Ends after the Winter settlement, followed by an **interlude** if another chapter-year follows in the era.

### 4.6 Interludes

Between chapter-years of the same era, the game skips 2–3 years. The interlude:

1. Shows 3–5 **logbook pages** summarizing the skipped time, written from templates and the simulated outcomes.
2. Runs an **auto-simulation** using a fixed "steady" policy: 60% of the player's average income rate, standard wear, no new scars except a roll for 0–1 storm scar per skipped year [TUNE].
3. Ages characters, advances children, and applies world changes of those years (e.g., number of hotels).
4. Offers **one decision** that represents the skipped years (e.g., "Did Bepi take Nina fishing on Sundays?") with a lasting effect.

### 4.7 The era

- **Era intro:** a short scene, the new rules introduced as one-page "what changed" cards, and the three Promises.
- **Three chapter-years** with interludes.
- **Handover** (§5.13.4): the owner chooses which knowledge to pass, which debts to settle, which heirloom to keep; the next era starts from the resulting state.

---

## 5. Systems specification

All numbers are starting values [TUNE] unless marked otherwise. All randomness comes from seeded RNG streams (§13.5).

### 5.1 Calendar and time blocks

- A day has **8 blocks** (B0–B7). At sea, the sortie starts at B0 (≈04:00).
- **Every block spent at sea reveals exactly 1 weather card.** Travel, hauls and waiting all consume blocks.
- If the boat is not back in port at the end of B7: **night at sea**. Apply +3 tension once, then +1 extra tension per further block. The pescheria is closed on arrival; the catch is stored and loses freshness (§5.6.4).
- On land days, the 3 action slots are abstractions of the same 8 blocks; land actions never reveal weather.

### 5.2 Weather

#### 5.2.1 Weather cards

| ID            | Wind           | Strength | Tension | Special effect                                                                       |
| ------------- | -------------- | -------- | ------- | ------------------------------------------------------------------------------------ |
| `maestrale_1` | Maestrale (NW) | 1        | −1      | Clears: fair weather.                                                                |
| `maestrale_2` | Maestrale      | 2        | 0       | —                                                                                    |
| `bonaccia`    | Calm           | 0        | 0       | Sail-only boats cannot move while calm is the prevailing wind.                       |
| `scirocco_1`  | Scirocco (SE)  | 1        | 0       | Return blocks +1 tension each while prevailing.                                      |
| `scirocco_2`  | Scirocco       | 2        | 1       | Same.                                                                                |
| `scirocco_3`  | Scirocco       | 3        | 3       | Same; strength 3 travel penalty.                                                     |
| `bora_1`      | Bora (NE)      | 1        | 1       | —                                                                                    |
| `bora_2`      | Bora           | 2        | 2       | —                                                                                    |
| `bora_3`      | Bora           | 3        | 4       | Strength 3 travel penalty.                                                           |
| `garbino_1`   | Garbino (SW)   | 1        | 0       | —                                                                                    |
| `garbino_2`   | Garbino        | 2        | 1       | —                                                                                    |
| `garbino_3`   | Garbino        | 3        | 3       | Strength 3 travel penalty; a storm under garbino adds +1 distance (pushed offshore). |
| `fog`         | — (keeps wind) | —        | 1       | Next haul draws −1. Hides the next forecast card if drawn at dawn.                   |
| `squall`      | — (keeps wind) | —        | 4       | If tension ≥ 6 after applying, a storm triggers immediately.                         |
| `clearing`    | — (keeps wind) | —        | −2      | —                                                                                    |

**Prevailing wind** = the wind of the most recently revealed card that has a wind. `fog`, `squall` and `clearing` do not change it. The day starts with the wind of the first forecast card that has one.

Tension never goes below 0.

#### 5.2.2 Season deck compositions (30 cards each)

| Card                          | Spring     | Summer     | Autumn     | Winter     |
| ----------------------------- | ---------- | ---------- | ---------- | ---------- |
| `maestrale_1`                 | 4          | 6          | 2          | 2          |
| `maestrale_2`                 | 3          | 4          | 2          | 2          |
| `bonaccia`                    | 3          | 6          | 2          | 1          |
| `scirocco_1`                  | 3          | 2          | 3          | 1          |
| `scirocco_2`                  | 3          | 1          | 4          | 2          |
| `scirocco_3`                  | 1          | 0          | 3          | 2          |
| `bora_1`                      | 3          | 1          | 2          | 3          |
| `bora_2`                      | 2          | 1          | 3          | 5          |
| `bora_3`                      | 1          | 0          | 2          | 5          |
| `garbino_1`                   | 2          | 3          | 1          | 1          |
| `garbino_2`                   | 1          | 2          | 1          | 1          |
| `garbino_3`                   | 0          | 1          | 1          | 0          |
| `fog`                         | 2          | 0          | 2          | 3          |
| `squall`                      | 1          | 2          | 1          | 0          |
| `clearing`                    | 1          | 1          | 1          | 2          |
| **Expected tension per card** | **≈ 0.60** | **≈ 0.30** | **≈ 1.17** | **≈ 1.30** |

Design intent: summer is safe but sells well only from Era II; autumn has the best fish and real danger; winter is for the squero.

#### 5.2.3 Day deck and forecast

1. At dawn, shuffle the season deck with the day's `weather` RNG stream and take the top **14 cards** as the day deck. If a sortie exhausts them, shuffle the remaining 16 and continue.
2. **Forecast:** show 2 of the top 3 cards face up (which 2 is random). The third is face down.
3. Modifiers:
   - Knowledge `read_the_bora`: all 3 face up.
   - Heirloom `penelo`: the face-down card shows its wind (not strength).
   - Radio (Era III+): all 3 face up plus the 4th.
   - `fog` among the top 3: one extra face-down card.

#### 5.2.4 Storms

A storm triggers when tension reaches **10**, or on a `squall` with tension ≥ 6.

1. **Damage** `D = 10 + 5 × S`, where `S` is the strength of the prevailing wind (calm = 0).
2. **Choice — lighten the boat:** throw overboard half the crates (rounded up) to halve `D`.
3. **Escort:** if another boat is nearby, halve `D` again. Chance = `fleetOutRatio × (0.5 + fleetRep/200) × (0.5 + recognition/200)`; always true when pair fishing.
4. **Distribute** `D` across components by wind profile:

   | Prevailing wind           | Hull | Rigging | Sails | Gear                                        |
   | ------------------------- | ---- | ------- | ----- | ------------------------------------------- |
   | Bora                      | 20%  | 30%     | 50%   | —                                           |
   | Scirocco                  | 50%  | 20%     | —     | 30% if a haul was in progress, else to hull |
   | Garbino                   | —    | 60%     | 40%   | —                                           |
   | Maestrale / calm (squall) | 40%  | 30%     | 30%   | —                                           |

   Component modifiers apply (§5.7.3).

5. **Crew stamina** −3.
6. **Tension resets to 6.** No more hauls are allowed: the boat must return.
7. **Second storm in the same sortie** → disaster check: if hull ≤ `D` of the second storm, the boat sinks (§5.20).
8. Any component taking ≥ 10 damage in one storm creates a **scar** (§5.7.5).

### 5.3 The sortie

#### 5.3.1 Preparation

| Choice         | Options                                                        | Effect                                      |
| -------------- | -------------------------------------------------------------- | ------------------------------------------- |
| Zone           | `sotto_costa`, `mezzo`, `largo` (Era IV adds clam beds, §5.19) | Distance, catch deck, draw count            |
| Crew           | Owner + 1–3 (family or hired)                                  | Stamina pool, wages, Sea/Shore Call effects |
| Pair           | With partner boat (Era I–II, mezzo/largo only)                 | +3 draw, shared hold, split value (§5.10)   |
| Provisions     | Standard (2 coins) / Short (0 coins, stamina −2)               | —                                           |
| Fuel (Era II+) | Buy blocks of fuel (1 coin per block)                          | Engine runs only while fuel remains         |

#### 5.3.2 Zones

| Zone          | Distance units | Base draw per haul | Catch tier                  | Bank group(s)                    |
| ------------- | -------------- | ------------------ | --------------------------- | -------------------------------- |
| `sotto_costa` | 1              | 3                  | Coastal species             | `coastal`                        |
| `mezzo`       | 2              | 4                  | Mixed                       | `coastal`, `pelagic`, `offshore` |
| `largo`       | 3              | 5                  | Offshore species, rare fish | `offshore`, `pelagic`            |

Moving between zones during a sortie costs travel for the difference in distance.

#### 5.3.3 Travel

For each distance unit travelled, look at the prevailing wind **at that moment** and spend blocks:

| Prevailing wind          | Outbound (to sea)          | Return (to port)           |
| ------------------------ | -------------------------- | -------------------------- |
| Maestrale                | 1 block                    | 1 block                    |
| Bora                     | 2 blocks                   | 1 block                    |
| Scirocco                 | 1 block                    | 1 block (+1 tension each)  |
| Garbino                  | 1 block                    | 2 blocks                   |
| Calm (sail only)         | Wait: 1 block, no progress | Wait: 1 block, no progress |
| Any, with engine running | 1 block                    | 1 block                    |

- Strength 3 wind: +1 block per unit (sail or engine).
- Sails at 40–69: +1 block per 2 units under sail; below 40: +1 block per unit.
- Each block reveals a weather card, which may change the wind for the next unit.

#### 5.3.4 Hauls

A haul costs **1 block** (reveals 1 weather card first), then:

1. **Draw** `N = zoneDraw + gearMod + pairBonus + knowledgeMods − fogPenalty` catch cards (minimum 1).
   - `gearMod`: gear ≥ 70 → 0; 40–69 → −1; < 40 → −2; 0 → cannot haul.
   - `pairBonus`: +3 when pair fishing.
2. **Resolve** special cards immediately (junk, events).
3. **Keep or release** each fish card. Kept cards need hold space (1 crate each).
4. **Wear:** gear −3; crew stamina −1.
5. **Decide:** haul again, move zone, or return.

A storm during a haul block interrupts it: no cards are drawn, and the scirocco profile sends 30% of damage to gear.

#### 5.3.5 Hold, stamina and forced return

| Parameter     | Value                                                                   |
| ------------- | ----------------------------------------------------------------------- |
| Hold capacity | 10 crates (Era I); 12 after the Era II refit; dredge: 16 sacks (Era IV) |
| Hull 40–69    | Hold −1                                                                 |
| Hull 20–39    | Hold −2 and 10% chance per haul of a leak (stamina −1)                  |
| Stamina pool  | `4 + 2 × crewCount` (owner counts as crew)                              |
| Stamina costs | Haul −1, storm −3, night at sea −2, short provisions −2                 |
| Stamina 0     | Forced return; the crew is **exhausted** and cannot sail the next day   |

#### 5.3.6 Arrival

- Unload into the **catch store** with freshness 0 (same day).
- If arriving before the end of B7: the market opens (§5.6). After B7: store until next morning.
- Log entry fragment created (zone, hauls, weather highlights, storm, scars).

### 5.4 Species and catch cards

#### 5.4.1 Species table

Values are coins per crate for size M in the pescheria, before modifiers.

| ID              | Name (EN / IT)                         | Zones              | Best seasons   | Bank group  | Base value   | Eras |
| --------------- | -------------------------------------- | ------------------ | -------------- | ----------- | ------------ | ---- |
| `mixed_fish`    | Mixed small fish / _pesce misto_       | all                | all            | `coastal`   | 2            | I–IV |
| `anchovy`       | Anchovy / _sardoni_                    | mezzo, largo       | Summer, Autumn | `pelagic`   | 3            | I–IV |
| `sardine`       | Sardine / _sarde_                      | mezzo, largo       | Spring, Summer | `pelagic`   | 3            | I–IV |
| `cuttlefish`    | Cuttlefish / _seppie_                  | sotto_costa        | Spring         | `coastal`   | 6            | I–IV |
| `mantis_shrimp` | Mantis shrimp / _canocchie_            | mezzo              | Autumn, Winter | `offshore`  | 7            | I–IV |
| `red_mullet`    | Red mullet / _triglie_                 | sotto_costa, mezzo | Summer, Autumn | `coastal`   | 7            | I–IV |
| `hake`          | Hake / _naselli_                       | largo              | Winter, Spring | `offshore`  | 6            | I–IV |
| `musky_octopus` | Musky octopus / _moscardini_           | sotto_costa        | Spring, Autumn | `coastal`   | 5            | I–IV |
| `squid`         | Squid / _calamari_                     | mezzo              | Autumn, Winter | `pelagic`   | 8            | I–IV |
| `prawn`         | Caramote prawn / _mazzancolle_         | sotto_costa        | Summer         | `coastal`   | 10           | I–IV |
| `sole`          | Common sole / _sogliole_               | mezzo, largo       | Autumn, Winter | `offshore`  | 12           | I–IV |
| `turbot`        | Turbot / _rombo_                       | largo              | Winter         | `offshore`  | 20           | I–IV |
| `striped_venus` | Striped venus clam / _vongole, lupini_ | clam beds          | all            | `shellfish` | 5 (per sack) | IV   |
| `smooth_clam`   | Smooth clam / _fasolari_               | clam beds (deep)   | all            | `shellfish` | 9 (per sack) | IV   |

Season modifier: in a species' best season its **weight** in the catch deck is ×2 and its price ×0.9 (plenty); out of season weight ×0.5 and price ×1.2. [TUNE]

#### 5.4.2 Building the catch deck (per haul)

For the current zone and season:

1. Weight each eligible species: `baseWeight(zone) × seasonWeight × (0.3 + health/100)`, where `health` is its bank group's health.
2. Each drawn card picks a species by weight, then a size by bank health:

   | Bank health | Small (S) | Medium (M) | Large (L) |
   | ----------- | --------- | ---------- | --------- |
   | ≥ 70        | 20%       | 55%        | 25%       |
   | 40–69       | 35%       | 50%        | 15%       |
   | < 40        | 55%       | 40%        | 5%        |

3. Size multipliers on value: S ×0.4, M ×1.0, L ×1.8. Every fish card is 1 crate.
4. **Special cards** replace a fish card with these chances per card drawn:

   | ID           | Chance          | Effect                                                                   |
   | ------------ | --------------- | ------------------------------------------------------------------------ |
   | `weed`       | 7%              | Nothing. Takes no space.                                                 |
   | `debris`     | 5%              | Gear −5.                                                                 |
   | `torn_net`   | 3%              | Gear −10; if gear ≤ 20 the haul ends.                                    |
   | `war_relic`  | 1% (Era I only) | Event `e1_war_relic` (§9.4).                                             |
   | `gull_thief` | 2%              | Lose your lowest-value kept card this haul.                              |
   | `lost_gear`  | 1%              | Salvage: +1 coin, or return it to its owner at the osteria (+fleet rep). |

   When average bank health of the zone is below 40, add +10% to `weed` and `debris`.

#### 5.4.3 Keeping small fish

- Releasing an S card: its bank group health **+0.3**.
- Keeping an S card: bank health **−0.5**, and if pair fishing, Tonino reacts (§5.10).
- The individual effect is small by design. The moral weight comes from the fleet (§5.5.3).

### 5.5 Fishing grounds and bank health

#### 5.5.1 Bank groups

`coastal`, `pelagic`, `offshore` (Eras I–IV) and `shellfish` (Era IV, per clam bed, §5.19). Health 0–100; Era I starts at 85/80/85.

#### 5.5.2 Seasonal update (at season settlement)

`health += natural − fleetPressure(era, group) + playerNet`

| Term                                   | Value                                                                 |
| -------------------------------------- | --------------------------------------------------------------------- |
| `natural`                              | +3 per season, +5 in winter; ×0.5 if health < 30 (collapse is sticky) |
| `fleetPressure`                        | Era I: 2 · Era II: 4 · Era III: 6 · Era IV: 7 (fish groups) [TUNE]    |
| `playerNet`                            | Sum of release/keep effects during the season                         |
| Fermo pesca (from its event in Era IV) | +6 to fish groups in the summer settlement                            |

Clamp to 0–100.

#### 5.5.3 The fleet follows you

If fleet reputation ≥ 70 **and** the player released at least 70% of S cards over the season, the fleet adopts the practice for the next season: `fleetPressure −1` for that season, and the osteria rumor says so. If fleet reputation ≤ 30, the fleet mocks the practice and the bonus is impossible. This is the only way one boat changes the sea.

### 5.6 Market

#### 5.6.1 Price formula

```
price = base[species]
      × sizeMult[size]
      × seasonPrice[species][season]
      × demand[era][season]
      × supply[group][day]
      × fresh[freshness][iceBox]
      × buyerMod[buyer]
```

Round to 0.1 coins per crate; totals rounded to whole coins.

#### 5.6.2 Demand

| Era           | Spring | Summer          | Autumn | Winter |
| ------------- | ------ | --------------- | ------ | ------ |
| I (1948–56)   | 1.0    | 1.0             | 1.0    | 1.1    |
| II (1959–66)  | 1.0    | 1.3             | 1.0    | 0.9    |
| III (1972–80) | 1.0    | 1.5             | 0.9    | 0.8    |
| IV (1983–89)  | 0.9    | 1.3 (1989: 0.6) | 0.9    | 0.8    |

#### 5.6.3 Supply and the fleet

The fleet is simulated as 30 boats (Era I) → 40 (II) → 50 (III) → 60 (IV) [TUNE], each with a risk threshold uniformly spread between 2 and 7.

1. At dawn, compute `T3` = tension sum of the **true** top 3 weather cards (the fleet reads the sky better than the forecast shows).
2. `fleetOutRatio` = share of boats whose threshold ≥ `T3`. Shown to the player as a **fleet signal** in words:

   | Ratio    | Signal                                    |
   | -------- | ----------------------------------------- |
   | ≥ 0.8    | "The whole canal is rigging sails."       |
   | 0.5–0.79 | "Most boats are going out."               |
   | 0.2–0.49 | "Only the bold are going out."            |
   | < 0.2    | "The old men are staying at the osteria." |

3. `weatherQuality = clamp(1 − avgTension(top 6 cards)/4, 0.3, 1)`
4. `fleetCatch[group] = fleetOutRatio × weatherQuality × (0.3 + health/100) × noise(0.85–1.15)`
5. `supply[group] = clamp(1.25 − 0.5 × fleetCatch[group], 0.6, 1.4)`

Result: on a calm day when everyone goes out, prices drop; on a risky day, the bold boat that comes back sells high.

#### 5.6.4 Freshness

| Days since catch | No ice  | Ice box (Era II+) |
| ---------------- | ------- | ----------------- |
| 0                | 1.0     | 1.0               |
| 1                | 0.7     | 0.9               |
| 2                | 0.4     | 0.7               |
| 3                | spoiled | 0.4               |
| 4+               | spoiled | spoiled           |

Spoiled crates are discarded at dawn (logbook note, family morale −1).

#### 5.6.5 Buyers

| Buyer                        | Price mod  | Payment                     | Limit                                            | Available                   |
| ---------------------------- | ---------- | --------------------------- | ------------------------------------------------ | --------------------------- |
| **Pescheria**                | ×1.0       | Cash                        | Unlimited; closed after B7                       | Always                      |
| **Quay sale** (family sells) | ×1.25      | Cash                        | 3 crates/day; needs a family member ashore       | Era I–II                    |
| **Trattoria order**          | ×1.15      | Cash                        | Weekly order of 2–4 crates of named species      | Era I–IV (village rep ≥ 40) |
| **Hotel contract**           | ×1.10–1.20 | End of season, default risk | Contracted crates per week                       | Era II–IV (§5.18)           |
| **Clam wholesaler**          | ×1.0       | Cash                        | Daily cap (sacks); price falls with fleet supply | Era IV                      |

### 5.7 The boat

#### 5.7.1 Components

| ID        | Component                                    | Counts for HI     | Notes                                 |
| --------- | -------------------------------------------- | ----------------- | ------------------------------------- |
| `hull`    | Hull (planking, frames, keel)                | Yes (weight 0.45) | 0 = sinking                           |
| `rigging` | Rudder & rigging (masts, spars, lines)       | Yes (0.20)        |                                       |
| `sails`   | Both lug sails                               | Yes (0.15)        | Visual from the sail editor           |
| `paint`   | Pitch, hull paint and bow art (dove & angel) | Yes (0.20)        | Protects the hull; drives recognition |
| `gear`    | Net (Eras I–III), dredge (Era IV)            | No (consumable)   |                                       |
| `engine`  | Diesel engine                                | No (added later)  | Era II+                               |

Condition 0–100 for each. Start of Era I (new boat): 100 everywhere except gear 90.

#### 5.7.2 Wear

| Cause                        | Hull                               | Rigging | Sails | Paint | Gear | Engine |
| ---------------------------- | ---------------------------------- | ------- | ----- | ----- | ---- | ------ |
| Per sortie                   | −1                                 | −1      | −1    | −0.5  | —    | −2     |
| Per haul                     | —                                  | —       | —     | —     | −3   | —      |
| Per strength-3 card revealed | —                                  | −1      | −1    | —     | —    | —      |
| Per season (idle)            | −2 if no winter haul-out that year | —       | −1    | −3    | −1   | −1     |
| Paint < 40                   | hull wear ×1.5                     |         |       |       |      |        |

#### 5.7.3 Condition effects

| Component | 70–100 | 40–69                                    | 20–39                                 | < 20                                    |
| --------- | ------ | ---------------------------------------- | ------------------------------------- | --------------------------------------- |
| Hull      | —      | Hold −1                                  | Hold −2; leak chance 10% per haul     | Storm damage ×1.5                       |
| Rigging   | —      | Strength-3 travel +1 block               | Storm damage ×1.25                    | 30% chance a storm dismasts (sails → 0) |
| Sails     | —      | +1 block per 2 units under sail          | +1 block per unit under sail          | Cannot sail (engine only)               |
| Paint     | —      | Recognition gain −25%                    | Recognition gain −50%; hull wear ×1.5 | Same; village rep −1 per season         |
| Gear      | —      | Draw −1                                  | Draw −2                               | 0 = cannot haul                         |
| Engine    | —      | Failure chance per sortie `(60 − c)/100` | Same                                  | Same                                    |

**Engine failure:** the rest of the sortie is under sail; if sails < 20 or calm, drift (+1 tension per block) until wind changes.

#### 5.7.4 Historical Integrity (HI)

HI is tracked per component (hull, rigging, sails, paint), 0–100, starting at 100. Total HI is the weighted average (weights in §5.7.1). The squero shows it as **"Original: NN%"**.

| Action                                          | HI change                                     |
| ----------------------------------------------- | --------------------------------------------- |
| Traditional repair                              | 0                                             |
| Quick repair                                    | −ceil(points repaired / 10) on that component |
| Traditional replacement                         | −6                                            |
| Modern replacement                              | −20                                           |
| Bow art repaint: squero painter / quick painter | −1 / −8 (paint)                               |
| Engine install: careful / quick                 | −5 / −10 (rigging)                            |
| Synthetic sailcloth (Era III+)                  | −30 (sails), once; sail wear halved           |
| Fiberglass sheathing (Era III offer)            | −25 (hull); hull wear halved; hull max +20    |
| Dredge conversion: careful / standard           | −6 / −15 (hull)                               |
| Sinking and refloat                             | −10 (hull)                                    |

HI never increases, with one exception: the epilogue can **conserve** parts (§7).

#### 5.7.5 Scars

A scar is created whenever a component takes ≥ 5 damage in one event.

```ts
interface Scar {
  id: string // "scar_1952_autumn_d3_hull"
  era: EraId
  date: GameDate
  component: ComponentId
  region: number // decal slot on the sprite (§10.4)
  cause: 'storm' | 'debris' | 'leak' | 'collision' | 'event' | 'sinking' | 'age'
  severity: 'minor' | 'major' | 'grave' // 5–9 / 10–19 / 20+
  repair: 'none' | 'traditional' | 'quick' | 'replaced'
  logRef: string // logbook entry id, used by the epilogue
}
```

- Scars are **never deleted**. A repair changes the overlay (warm wood patch for traditional, grey filler for quick, new plank for replaced).
- Visible regions: hull 12, sails 6 per sail, bow 2, rudder 2.

### 5.8 The squero

| Service                                                   | Cost                                              | Time                                   | Effect                                 |
| --------------------------------------------------------- | ------------------------------------------------- | -------------------------------------- | -------------------------------------- |
| Traditional repair                                        | 1.5 coins per point                               | 1 day per 15 points (boat unavailable) | +points; HI unchanged                  |
| Quick repair                                              | 0.8 coins per point                               | Same day (1 land slot)                 | +points; HI loss                       |
| Winter haul-out & pitch                                   | 20 coins                                          | 2 days                                 | Hull +10, paint +20; prevents shipworm |
| Replace component (condition < 20, or below the crossing) | Hull section 80 · rigging 40 · sails 30 · gear 15 | 3 / 2 / 1 / 0 days                     | Condition to 90                        |
| New net                                                   | 15                                                | —                                      | Gear to 100                            |
| Repaint sails (editor)                                    | 10                                                | 1 day                                  | See §5.9                               |
| Repaint bow art                                           | 12 (squero) / 5 (quick painter)                   | 1 day                                  | Paint +20                              |
| Engine install (Era II)                                   | 180                                               | 5 days                                 | See §5.16                              |
| Dredge conversion (Era IV)                                | 250 (careful 330)                                 | 6 days                                 | See §5.19                              |

**Shipworm:** skipping the winter haul-out gives a 40% chance of the `shipworm` event in spring: hull −10, hidden until revealed by a leak or an inspection.

**The crossing [F]:** a mend is priced per point and a substitute is priced
flat, so the table's own two prices meet somewhere above 20 and the cheaper
answer changes hands. Measured on the table as transcribed — a mend at 1.5 a
point back to the level a mend restores, against a substitute's flat price —
the crossing is **condition 62 for gear**, 52 for sails, 45 for the rigging and
18 for a hull, and it moves with every price in the row. Below the crossing a
family that substitutes pays less, loses no days and puts the component higher
than a mend does; above it a mend is genuinely cheaper and a family that keeps
the original plank is playing §5.7.4 rather than racing it. The yard will not do
a replacement above 20 for a player who asks for one — that is the table's floor
and it stands — but a _family_ choosing between the two rows of the same table
is arithmetic, not a rule. This project builds the yard to charge for the work
and to bill it (§14.1's "pays notes first" is a reserve against a _mend_ and not
against the one purchase that turns a dead net back into an earning one), and
`balance.json`'s `targets` carry what the crossing does to §14.3.

**Credit:** the squero accepts unpaid work up to `40 + squeroRep/2` coins, as a cambiale due next season.

**The squero across eras [F]:**

| Era | Master                                                      | Traditional repair cost | Availability                         |
| --- | ----------------------------------------------------------- | ----------------------- | ------------------------------------ |
| I   | Mastro Gigi (old, stern)                                    | ×1.0                    | Always                               |
| II  | Gigi's son Dario                                            | ×1.1                    | Always                               |
| III | Dario, with fewer wooden boats to work on                   | ×1.5                    | Closed in 1 random season per year   |
| IV  | Yard switched to fiberglass; the old master works from home | ×2.0                    | Max 40 points per season, by request |

**Self-repair:** knowledge card `maestros_hands` (§9.3) lets the family do traditional repairs of up to 10 points per land slot at 0.5 coins per point.

### 5.9 The family sail

#### 5.9.1 Editor

Both sails (foresail and mainsail) share one design, with an optional variant for the foresail.

| Element         | Options                                                                                                              |
| --------------- | -------------------------------------------------------------------------------------------------------------------- |
| Base color      | Era I: ochre, brick red, black, white. Era II+: + sea blue. Era III+ (synthetic cloth): + bright red, orange, green. |
| Pattern         | None, 2 horizontal bands, 3 horizontal bands, vertical split, diagonal, quarters, border                             |
| Pattern color   | Same palette                                                                                                         |
| Symbol          | Cross, star, pentacle, sun wheel, moon, heart, anchor, eye (òculus), fish, family initials (2 letters)               |
| Symbol color    | Same palette                                                                                                         |
| Symbol position | Center, upper, lower                                                                                                 |

#### 5.9.2 Uniqueness

Each era generates 20 NPC sails (seeded). Similarity to an NPC sail = number of equal attributes among {base color, pattern, symbol, symbol color}. If similarity ≥ 3 with any NPC sail: **confusion** — recognition gain halved, and the `mistaken_sail` event may fire.

#### 5.9.3 Recognition

| Change                                  | Value       |
| --------------------------------------- | ----------- |
| Start of Era I                          | 10          |
| Sortie in mezzo/largo / sotto_costa     | +2 / +1     |
| Festival attended with paint ≥ 40       | +5          |
| Season decay                            | −2          |
| Repaint keeping the symbol / new symbol | ×0.6 / ×0.2 |

Effects: fleet reputation gains ×(0.5 + recognition/200); storm escort chance (§5.2.4); epilogue sail memories.

#### 5.9.4 Heirlooms

One heirloom slot is carried across each handover.

| ID               | Item                                                 | Effect                                                              |
| ---------------- | ---------------------------------------------------- | ------------------------------------------------------------------- |
| `penelo`         | Carved masthead wind vane from Chioggia grandparents | Forecast: the face-down card shows its wind                         |
| `bepi_knife`     | Bepi's net knife                                     | `torn_net` costs −5 gear instead of −10                             |
| `saint_card`     | Holy card of Sant'Apollonia                          | First storm each season: stamina cost −1                            |
| `ninas_ledger`   | Nina's account book (Era II)                         | Season settlement shows next season's due notes and price trend     |
| `assunta_penelo` | The _Assunta_'s wind vane, given by Tonino (Era II)  | Partnership-style bonus with the fleet: fleet reputation gains +20% |

Heirlooms can be lost by seizure (§5.12.4).

### 5.10 The partner boat (Era I–II)

**Tonino and the _Assunta_** [F]. Partnership 0–100, starts at 60.

| Tonino's profile       | Value                                                                       |
| ---------------------- | --------------------------------------------------------------------------- |
| Weather risk threshold | Wants to return when tension ≥ 7                                            |
| Small fish             | Wants to keep them (five children)                                          |
| Pair days              | Up to 2 per week, agreed at his boat or offered at dawn if partnership ≥ 40 |

| Event                                  | Partnership                  |
| -------------------------------------- | ---------------------------- |
| Visit his boat                         | +3                           |
| Pair sortie completed safely           | +2                           |
| Each haul after tension ≥ 7            | −5                           |
| Releasing S cards during a pair sortie | −1 per card (he loses money) |
| Skipping an agreed pair day            | −8                           |
| Helping him in a storm (escort choice) | +15                          |
| Loan repaid on time / late             | +10 / −10                    |

**Pair sortie rules:** mezzo or largo only; draw +3; combined hold 20 crates; you receive 50% of the total sale value; storm damage ×0.75 on both boats; escort guaranteed.

**Solo fishing** in mezzo/largo uses spontèri: no modifier (base draw).

**Break-up:** partnership < 20 → event `e1_tonino_leaves`. Reconciliation possible through `e1_tonino_reconcile` if partnership recovers above 30 through visits and help.

**End:** in Era II Tonino sells the _Assunta_ and opens a hotel (event `e2_hotel_assunta`), becoming the key hotelier NPC.

### 5.11 Crew and family

#### 5.11.1 Family morale

0–100, starts at 60 each era.

| Cause                                           | Change |
| ----------------------------------------------- | ------ |
| Family time (home action)                       | +5     |
| A land day with at least one home action        | +3     |
| Festival attended                               | +10    |
| Season with positive net income                 | +5     |
| Storm during a sortie                           | −5     |
| Missed payment                                  | −8     |
| Sinking                                         | −10    |
| 3 consecutive sortie days without a home action | −3     |
| Spoiled catch                                   | −1     |

Effects: < 30 → quarrel events; family actions unavailable for 1 day after a quarrel. ≥ 70 at handover → +1 knowledge slot.

#### 5.11.2 Crew

| Crew source                    | Cost                       | Notes                                                            |
| ------------------------------ | -------------------------- | ---------------------------------------------------------------- |
| Family member (≥ 12 years old) | Free                       | Affects Sea/Shore Call and morale                                |
| Elder (nonno)                  | Free                       | Crew morale buffer: first storm per sortie costs stamina −1 less |
| Hired sailor                   | 4 coins per sortie (Era I) | Named NPC; loyalty events                                        |

Minimum crew: 2 (bragozzo). Pair fishing requires 2 per boat.

#### 5.11.3 Sea Call and Shore Call (heirs)

Each heir candidate has **Sea Call** and **Shore Call**, 0–100, both starting at 30.

| Sea Call +                               |     | Shore Call +                     |     |
| ---------------------------------------- | --- | -------------------------------- | --- |
| Heir on a sortie (age ≥ 12)              | +3  | Heir works at a hotel (per slot) | +5  |
| Teaching a knowledge card                | +5  | Storm with heir aboard           | +4  |
| Blessing of the boats festival           | +2  | Season with negative income      | +3  |
| Good catch with heir aboard (≥ 30 coins) | +1  | School season (Era II+)          | +2  |

At handover:

| Condition        | Heir type       | Effect                                                                                            |
| ---------------- | --------------- | ------------------------------------------------------------------------------------------------- |
| Sea ≥ Shore + 20 | Born to the sea | +1 knowledge card; stamina pool +2                                                                |
| Within ±20       | Dutiful         | No modifier                                                                                       |
| Shore ≥ Sea + 20 | Reluctant       | Starting morale −15; the `doubt` card (§9.3) sits in the knowledge hand until removed by an event |

### 5.12 Economy, debt and cambiali

#### 5.12.1 Currency

- Internal unit: **coins**, with **constant purchasing power** across eras. Balancing is done in coins only.
- Displayed as **lire** for flavor: `lire = coins × lireRate[era]`. `lireRate`: I 500 · II 800 · III 1,500 · IV 4,000 [F, cosmetic].

#### 5.12.2 Recurring costs

| Cost                      | Era I | Era II | Era III | Era IV |
| ------------------------- | ----- | ------ | ------- | ------ |
| Family living, per season | 30    | 38     | 45      | 55     |
| Provisions, per sortie    | 2     | 2      | 2       | 2      |
| Hired sailor, per sortie  | 4     | 5      | 6       | 7      |
| Fuel, per block at sea    | —     | 1      | 1       | 1.5    |

#### 5.12.3 Season settlement (in this order)

1. Pay living costs.
2. Pay cambiali due this season.
3. Collect hotel payments (roll default risk).
4. Apply interest on overdue notes (+10% each).
5. Apply idle wear (§5.7.2).
6. Update bank health (§5.5.2).
7. Reputation drift: every faction moves 2 points toward 50.
8. Family morale check and events.
9. Show the season summary.

If cash is insufficient at steps 1–2, the unpaid amount becomes an **overdue note** and adds 1 **strike** with that creditor.

#### 5.12.4 Credit sources

| Source                | Limit              | Cost                                               | Era   |
| --------------------- | ------------------ | -------------------------------------------------- | ----- |
| Pescheria advance     | 40                 | 10% flat, due next season                          | I–IV  |
| Squero credit         | `40 + squeroRep/2` | 0%, due next season                                | I–IV  |
| Partner loan (Tonino) | 30                 | 0%, due next season; partnership stakes            | I–II  |
| Bank loan             | 100–400            | 5% per season, fixed installments over 4–8 seasons | II–IV |

**Seizure:** 3 strikes with the same creditor → the player chooses one to lose: the heirloom, the gear (to 0), or a family festival next year (morale −15). Creditor reputation −10. The boat itself is never seized. **The seizure also settles that creditor's book** [F]: the outstanding cambiales are written off and the strikes clear, so three strikes is a terminal penalty and not a subscription. The guide's own words do not say the debt survives, and a penalty that leaves the debt in place is not a penalty — the family loses the heirloom and still owes for it. Left as the guide writes it, the write-off was measured doing what the interest on its own could not: over the 41-year chain a careful household took 120 seizures in 132 seasons, and with it 7. BALANCE_LOG.md has the measurement.

#### 5.12.5 Target economy (Era I, for simulation)

| Metric                                         | Target      |
| ---------------------------------------------- | ----------- |
| Average sortie gross (spring/autumn)           | 30–50 coins |
| Sorties per season (cautious player)           | 3–4         |
| Net per season after living, notes and repairs | +5 to +25   |

### 5.13 Knowledge (saperi) and inheritance

#### 5.13.1 Card types

- **Passive:** always on (e.g., `read_the_bora`).
- **Active:** used once per sortie or per season; shown in the sea-table hand.
- **Family story:** inherited automatically at every handover; small effect, big meaning.
- **Burden:** negative cards (e.g., `doubt`) removed by events.

#### 5.13.2 Acquisition

| Source                                 | Example                                                              |
| -------------------------------------- | -------------------------------------------------------------------- |
| Mentor (elder, squero master, partner) | Nonno teaches `read_the_bora` after 3 winter sorties with him aboard |
| Milestone                              | Survive 3 storms → `storm_sense`                                     |
| Event choice                           | Helping the ferryman → `canal_lore`                                  |
| Teaching (home action)                 | Owner teaches heir a known card (heir learns it; used at handover)   |

Full catalog in §9.3.

#### 5.13.3 Hand size

The owner can hold up to **6** knowledge cards; the 7th requires forgetting one. Family-story and burden cards do not count against this limit.

#### 5.13.4 Handover

1. Scene: the owner's last sortie or last evening (scripted per era).
2. **Choose knowledge to pass:** `K = 2 + (family morale ≥ 70) + (promises kept ≥ 2) + (heir type is Born to the sea)`, max 5. Cards already taught to the heir do not count against `K`.
3. **Settle debts:** optionally pay overdue notes from cash; remaining debt is inherited.
4. **Heirloom:** keep one.
5. **Sail:** the heir keeps the design (recognition ×0.8) or repaints (§5.9.3).
6. The boat passes as is: condition, scars, HI.
7. A logbook "handover page" is written; it is a key epilogue memory.

### 5.14 Reputation

Factions: `fleet`, `squero`, `pescheria`, `village` (church and piazza), `capitaneria`, `hoteliers` (Era II+). 0–100, start 50. Drift 2 per season toward 50.

| Faction     | ≥ 70 (Respected)                                           | ≤ 30 (Distrusted)                                    |
| ----------- | ---------------------------------------------------------- | ---------------------------------------------------- |
| Fleet       | Escort chance up; better rumors; §5.5.3 practice spread    | No escorts; false rumors possible                    |
| Squero      | Credit limit up; priority (traditional repair time −1 day) | Credit 0; repair time +1 day                         |
| Pescheria   | Advance limit 60; 1 free price-board peek per week         | Advance unavailable; −5% price                       |
| Village     | Festivals give +3 more morale; trattoria orders            | No trattoria orders; quay sale ×1.1 instead of ×1.25 |
| Capitaneria | Notices one season early                                   | Inspections (lose a day)                             |
| Hoteliers   | Better contracts, lower default risk                       | Only bad contracts                                   |

### 5.15 Events

#### 5.15.1 Schema

```ts
interface GameEvent {
  id: string // "e1_war_relic"
  era: EraId | 'any'
  kind: 'story' | 'calendar' | 'conditional' | 'random' | 'sea'
  trigger: {
    date?: { year?: number; season?: Season; day?: number; month?: number; dayOfMonth?: number }
    condition?: Condition // JSON-logic style expression over GameState
    phase: 'dawn' | 'land' | 'evening' | 'sea' | 'settlement' | 'handover'
  }
  weight?: number // for random draws
  once: boolean
  cooldownSeasons?: number
  scene: { textKey: string; art?: string; speaker?: CharacterId }
  choices: Choice[]
}

interface Choice {
  id: string
  textKey: string
  requires?: Condition
  cost?: Partial<Resources>
  effects: Effect[] // typed effect list, see §13.4
  followUp?: string // event id
  logKey?: string // logbook line template
}
```

#### 5.15.2 Scheduling

- **Story** events fire on their date and cannot be skipped.
- **Calendar** events (festivals) fire on real dates when a playable day falls on them; the season calendar is built so that key dates are always playable.
- **Conditional** events are checked at their phase; the first matching one fires (priority order in data).
- **Random land events:** 30% chance per land day; weighted draw among eligible events.
- **Sea events** come from special cards (§5.4.2) or storm outcomes.
- At most **1 non-story event per phase**.

### 5.16 Engine and fuel (Era II+)

| Parameter              | Value                                                                                                       |
| ---------------------- | ----------------------------------------------------------------------------------------------------------- |
| Install cost           | 180 coins (bank loan offered)                                                                               |
| Install options        | Careful (squero, 5 days, rigging HI −5) / quick (mechanic, 2 days, rigging HI −10)                          |
| Travel                 | 1 block per unit regardless of wind (strength 3: +1); calm has no effect                                    |
| Fuel                   | 1 coin per block at sea with the engine running; the player may sail instead when wind allows, to save fuel |
| Failure                | Chance per sortie `max(0, (60 − engine)/100)`                                                               |
| Ice box (Era II refit) | 25 coins; freshness per §5.6.4                                                                              |
| Hold after refit       | 12 crates                                                                                                   |
| Radio (Era III)        | 40 coins; forecast +1 card; daily fleet rumor                                                               |

With the engine, sails still matter: recognition, fuel saving and fallback. Sail wear halves when the engine is the main propulsion.

### 5.17 Tourist rides (Era II–III)

- **When:** summer, calm or maestrale forecast, booked at the hotel the day before.
- **Cost:** the whole day; the boat does not fish.
- **Play:** 3 passenger cards are drawn (e.g., _seasick child_, _photographer_, _honeymoon couple_, _German family_, _local notable_); each asks for a small choice (go closer to shore, show the nets, tell a story). Good answers raise satisfaction.
- **Income:** 20–35 coins by satisfaction; hoteliers rep +3; fleet rep −1 ("a tourist boat"); Shore Call +3 for any heir aboard.
- **Theme:** this is what the boat will one day become. The logbook marks these days differently.

### 5.18 Hotel contracts (Era II–IV)

```ts
interface HotelContract {
  hotelId: string
  species: SpeciesId[] // accepted species
  cratesPerWeek: number // 2–6
  priceMod: number // 1.10–1.20
  seasons: Season[] // usually Summer (+ Spring in Era III)
  defaultRisk: number // chance of not paying at settlement
}
```

| Era | Default risk                | Notes                          |
| --- | --------------------------- | ------------------------------ |
| II  | 10%                         | Few hotels, family-run         |
| III | 15%                         | Many hotels, harsh competition |
| IV  | 15%; **40% in summer 1989** | Mucilage crisis                |

Missing a weekly delivery: hoteliers rep −5 and a penalty of 1 crate's value.

### 5.19 Dredge and clam beds (Era IV)

#### 5.19.1 Conversion

Mandatory at the start of Era IV (historically the Teresina worked as a vongolara in the 1980s). Cost 250 (careful: 330), bank loan offered. Nets are replaced by a hydraulic dredge (`gear`).

#### 5.19.2 Clam beds [F names]

| ID            | Name              | Distance | Starting biomass (sacks) | Species         |
| ------------- | ----------------- | -------- | ------------------------ | --------------- |
| `bed_uso`     | Off the Uso mouth | 1        | 900                      | `striped_venus` |
| `bed_cagnona` | Cagnona sands     | 1        | 700                      | `striped_venus` |
| `bed_torre`   | Tower bank        | 2        | 800                      | `striped_venus` |
| `bed_fondo`   | Deep bank         | 2        | 400                      | `smooth_clam`   |

#### 5.19.3 Dredge haul

- A dredge haul costs 1 block and yields `sacks = min(round(biomass × 0.012 × gearFactor), holdLeft)`, where `gearFactor` = gear/100 [TUNE].
- The **sieve choice** each haul: _strict_ (return undersized: −25% sacks, biomass −sacks) or _loose_ (keep all: full sacks, biomass −1.5 × sacks).
- Gear −4 per haul.

#### 5.19.4 Biomass dynamics (per season)

```
growth   = 0.25 × biomass × (1 − biomass / capacity)     // logistic, capacity = starting biomass × 1.2
fleetTake = fleetDredges(era, year) × 6                  // sacks per season [TUNE]
biomass  = clamp(biomass + growth − fleetTake − playerTake, 0, capacity)
```

- `fleetDredges` rises each chapter-year (1983: 8 → 1986: 14 → 1989: 18) [TUNE].
- A bed below 15% of capacity is **collapsed**: yields ×0.3, and it recovers at half speed.
- The capitaneria may **close** a bed (event). Dredging a closed bed: +50% yield, capitaneria rep −15, 30% chance of a fine (40 coins), and the flag `poached_closed_bed` for the epilogue.

#### 5.19.5 Price

Clam price per sack = `5 × demand × clamSupply`, with `clamSupply = clamp(1.3 − 0.03 × fleetDredges, 0.6, 1.3)`. More dredges, lower prices, more dredging needed to pay the loan: the Era IV trap.

### 5.20 Sinking and refloating

1. Scripted scene: the crew is always rescued (by the partner, the fleet, or swimming to shore in shallows). **No player-caused deaths.**
2. The boat is refloated: cost 120 coins (becomes a cambiale), hull set to 25, hull HI −10, a `grave` scar with cause `sinking`.
3. Family morale −10; the next 4 days are lost.
4. The logbook entry is marked as a key memory.
5. Achievement-style flag `sank_once` (affects epilogue dialogue).

---

## 6. Eras in detail

Each era section follows the same structure: setting, cast, starting state, rules that change, chapter-years with story beats, promises, and handover. Event IDs refer to the catalog in §9.4. Birth years are fixed so ages stay consistent.

### 6.0 Prologue — _Murano_ (1948)

**Purpose:** tutorial disguised as the delivery voyage of the new boat from Murano to Bellaria.

| Step | Where                      | Teaches                       | Content                                                                                                                                                                                                                       |
| ---- | -------------------------- | ----------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1    | Squero in Murano           | Components, HI, scars         | The builder, Mastro Anzolo [F], shows the new hull. Bepi pays the first note. The camera lingers on the dove and the angel being painted. The builder slips something into the keel (flag `maker_note`, revealed only in §7). |
| 2    | Squero                     | Sail editor                   | Bepi and Lucia choose the family sail. The editor opens with a suggested design (ochre, red band, sun wheel) that the player may change.                                                                                      |
| 3    | Leg 1: Murano → Chioggia   | Weather cards, travel, blocks | A fixed tutorial deck with maestrale and a short calm. No hauls.                                                                                                                                                              |
| 4    | Chioggia                   | Heirlooms, family             | Bepi's grandmother's family gives him the `penelo` heirloom.                                                                                                                                                                  |
| 5    | Leg 2: Chioggia → Bellaria | Hauls, keep/release, hold     | Two practice hauls along the coast (fixed catch cards), then a scripted rising bora.                                                                                                                                          |
| 6    | Leg 2 (cont.)              | Storms, lighten choice        | A scripted storm at tension 10. Whatever the player chooses, the first scar is created: `scar_1948_delivery`.                                                                                                                 |
| 7    | Portocanale at dusk        | Arrival, market, family       | Lucia, Nina (6) and nonno Checco on the quay; Tonino helps with the lines. The first logbook page is written.                                                                                                                 |

The tutorial deck and catch are fixed (no RNG) so every player gets the same first memory.

### 6.1 Era I — _Vela_ (1948, 1952, 1956)

#### Setting

Post-war poverty. The coast still bears the traces of the front and of the prisoner-of-war camps. Sail only, pair trawling with the _Assunta_, a village where the fishermen's houses are rented to northern families in summer [H: early 20th-century practice; its continuation in the 1950s is F]. Tourism is small; the sea is healthy.

#### Cast

| Character           | Born | Role                                                                                                |
| ------------------- | ---- | --------------------------------------------------------------------------------------------------- |
| **Bepi** (Giuseppe) | 1914 | Owner. Grandson of Chioggia fishermen. Proud, quiet, in debt for the boat.                          |
| **Lucia**           | 1917 | Bepi's wife. Mends nets, sells at the quay, keeps the family together.                              |
| **Nina** [F]        | 1942 | Their daughter. Heir.                                                                               |
| **Nonno Checco**    | 1881 | Bepi's father. Elder aboard in 1948; mentor for `read_the_bora`. Dies in the 1948→1952 interlude.   |
| **Remo**            | 1930 | Hired sailor, young, loyal if paid on time.                                                         |
| **Tonino**          | 1912 | Owner of the _Assunta_, partner boat. Five children. Cautious with weather, greedy with small fish. |
| **Mastro Gigi**     | 1890 | Squero master in Bellaria.                                                                          |
| **Don Aldo**        | 1905 | Parish priest; blessing of the boats.                                                               |
| **Sante**           | 1900 | The ferryman across the canal (appears in every era; replaced by his grandson in Era IV).           |
| **Signora Ines**    | 1908 | Runs the pescheria counter; source of advances.                                                     |

#### Starting state (Spring 1948)

| Item        | Value                                                            |
| ----------- | ---------------------------------------------------------------- |
| Cash        | 25 coins                                                         |
| Boat notes  | 10 cambiali × 24 coins, one due each season from Summer 1948     |
| Boat        | All components 100 (gear 90); HI 100; 1 scar (delivery)          |
| Hold        | 10 crates                                                        |
| Banks       | coastal 85 · pelagic 80 · offshore 85                            |
| Reputation  | All 50                                                           |
| Partnership | 60                                                               |
| Recognition | 10                                                               |
| Knowledge   | `chioggia_blood` (family story), `dove_and_angel` (family story) |
| Heirloom    | `penelo`                                                         |

#### Rules in effect

- Sail only; calm stops the boat.
- Pair fishing available; quay sale available; no hotels.
- Demand flat; the market is local.
- `war_relic` special cards active.

#### Chapter-year 1948

| Season | Story beats                                                                                       | Other events in pool                       |
| ------ | ------------------------------------------------------------------------------------------------- | ------------------------------------------ |
| Spring | `e1_arrival_week` (tutorial handoff: the village, the osteria, the squero)                        | `e1_first_good_catch`, `e1_remo_asks_work` |
| Summer | `e1_signori` (a Milanese family wants to rent the house; the family would sleep in the beach hut) | `e1_capitaneria_papers`                    |
| Autumn | `e1_nonno_last_autumn` (nonno asks to go out in a rough week)                                     | `e1_war_relic` (sea), `e1_tonino_loan`     |
| Winter | `e1_sant_apollonia` (9 February, patron saint fair)                                               | `e1_haul_out_reminder`                     |

#### Interlude 1948 → 1952

- Nonno Checco dies peacefully (scene on the quay; `grief` burden for one season).
- Auto-sim of 3 years (§4.6).
- **Decision:** "On Sundays, did Bepi take Nina to the boat?" — _Yes:_ Nina Sea Call +10. _No:_ family morale +5 and Nina Shore Call +5.

#### Chapter-year 1952

| Season | Story beats                                                     | Other events in pool                                     |
| ------ | --------------------------------------------------------------- | -------------------------------------------------------- |
| Spring | `e1_chioggia_cousins` (two cousins arrive looking for work)     | `e1_mistaken_sail`                                       |
| Summer | `e1_blessing_of_boats`                                          | `e1_signori` (repeatable), `e1_trattoria_order`          |
| Autumn | `e1_big_bora_1952` [F] (scripted hard week; the fleet stays in) | `e1_lost_gear_owner`                                     |
| Winter | `e1_sant_apollonia`                                             | `e1_tonino_leaves` / `e1_tonino_reconcile` (conditional) |

#### Interlude 1952 → 1956

- Nina finishes school.
- **Decision:** "Where does Nina spend her afternoons?" — _At the squero:_ Nina learns `maestros_hands`. _At the pescheria:_ Nina learns `market_eye`.
- **Closing event of the interlude:** `e1_great_freeze_1956` — the extreme cold of February 1956 [H: European cold wave; local effects VERIFY]. It is played as the last interlude page, just before spring 1956 begins.

#### Chapter-year 1956

| Season | Story beats                                                  | Other events in pool                               |
| ------ | ------------------------------------------------------------ | -------------------------------------------------- |
| Spring | `e1_nina_first_sortie` (Nina, 14, asks to sail)              | `e1_remo_leaves` (Remo emigrates to a factory job) |
| Summer | `e1_blessing_of_boats`                                       | `e1_signori`                                       |
| Autumn | `e1_bepis_back` (Bepi hurts his back; Nina must lead a haul) | `e1_tonino_loan`                                   |
| Winter | `e1_sant_apollonia`                                          | `e1_haul_out_reminder`                             |

#### Promises

| ID               | Promise                | Condition at end of era                       |
| ---------------- | ---------------------- | --------------------------------------------- |
| `p1_pay_for_her` | Pay for the boat       | All 10 boat notes paid                        |
| `p1_the_assunta` | Keep the Assunta close | Partnership ≥ 40, or reconciled after a break |
| `p1_teach_nina`  | Teach Nina             | At least 2 knowledge cards taught to Nina     |

#### Handover (1958)

Scene `h1_bepis_hands`: Bepi can no longer pull the net. On the quay at dawn he gives Nina his knife (heirloom option `bepi_knife`). Standard handover rules (§5.13.4).

### 6.2 Era II — _Motore_ (1959, 1963, 1966)

#### Setting

The economic boom. Hotels rise on the old dunes; northern Europeans arrive in summer; the fleet installs engines. A young woman owning and skippering a fishing boat is unusual; some of the fleet says so. The game treats this as a period attitude that Nina overcomes through her work, never as a joke.

#### Cast

| Character          | Born | Role                                                                                                              |
| ------------------ | ---- | ----------------------------------------------------------------------------------------------------------------- |
| **Nina**           | 1942 | Owner (17 in 1959).                                                                                               |
| **Lucia**          | 1917 | At the quay; sells and mends.                                                                                     |
| **Bepi**           | 1914 | Retired; "Ask Bepi" once per season gives a hint about banks or weather. Dies in the Era II→III interlude (1968). |
| **Franco**         | 1939 | Mechanic; marries Nina in the 1959→1963 interlude. Mentor for `engine_ear`.                                       |
| **Ivo**            | 1962 | Nina's son (born in the interlude).                                                                               |
| **Tonino**         | 1912 | Partner until 1963, then hotel owner (Hotel Assunta).                                                             |
| **Dario**          | 1925 | Squero master, Gigi's son.                                                                                        |
| **Mr. Aldrovandi** | 1920 | Bank clerk; the engine loan.                                                                                      |

#### Starting state (Spring 1959)

Carried over from Era I, plus: fleet reputation **capped at 60** (`fleet_prejudice` flag) until promise `p2_respect` is kept or fleet rep would exceed the cap on 3 separate seasons (then the cap lifts with event `e2_they_call_her_captain`).

#### Rules that change

| Change         | Detail                                                                                                             |
| -------------- | ------------------------------------------------------------------------------------------------------------------ |
| Engine         | Mandatory decision in `e2_engine` (spring 1959): careful or quick install; bank loan of 180 over 8 seasons. §5.16. |
| Hotels         | Contracts (§5.18), hotel buyer; hoteliers faction appears.                                                         |
| Tourist rides  | From 1963 (after `e2_hotel_assunta`).                                                                              |
| Ice box refit  | Offered in 1959 summer (25 coins): hold 12, freshness table.                                                       |
| Pair fishing   | Until the _Assunta_ is sold in 1963.                                                                               |
| Demand         | Summer ×1.3.                                                                                                       |
| Fleet pressure | 4.                                                                                                                 |

#### Chapter-years

| Year | Season | Story beats                                                                                                                                                            | Other events in pool                                           |
| ---- | ------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| 1959 | Spring | `e2_engine`                                                                                                                                                            | `e2_prejudice`                                                 |
| 1959 | Summer | `e2_first_tourists` (Germans on the beach want fish at dawn)                                                                                                           | `e2_hotel_contract_offer`, `e2_ice_box`                        |
| 1959 | Autumn | `e2_bank_visit`                                                                                                                                                        | `e2_engine_failure_scene` (first failure is scripted to teach) |
| 1959 | Winter | `e1_sant_apollonia` (continues as a calendar event)                                                                                                                    | —                                                              |
| 1963 | Spring | `e2_hotel_assunta` (Tonino sells his boat for a hotel and offers a contract; he asks Nina to keep the _Assunta_'s penèlo — second heirloom candidate `assunta_penelo`) | `e2_tourist_ride_request`                                      |
| 1963 | Summer | `e2_summer_rush` (demand spike, hotel deliveries)                                                                                                                      | `e2_hotel_default`                                             |
| 1963 | Autumn | `e2_lucia_tired` (Lucia can no longer sell at the quay every day: quay sale 2 crates max)                                                                              | —                                                              |
| 1966 | Summer | `e2_photo_postcard` (a photographer wants the black boat with the painted sails for a postcard; recognition +10)                                                       | `e2_tourist_ride_request`                                      |
| 1966 | Autumn | **`e2_mareggiata_1966`** (4 November: storm surge and high tide, §9.4)                                                                                                 | —                                                              |
| 1966 | Winter | `e2_after_the_sea` (repair costs, solidarity event with the fleet)                                                                                                     | —                                                              |

#### Interlude choices

- 1959 → 1963: "Franco proposes." _Yes:_ Franco joins the family (engine failure chance halved, `engine_ear` teachable). _Not yet:_ morale −5; Franco still helps as a friend at half effect. (He marries Nina either way before 1962, the difference is in timing and flavor.)
- 1963 → 1966: "Refit the deck for more crates?" _Yes:_ hold 13, hull HI −5. _No:_ nothing changes.

#### Promises

| ID                 | Promise                  | Condition                                          |
| ------------------ | ------------------------ | -------------------------------------------------- |
| `p2_engine_paid`   | Pay the engine           | Engine loan fully repaid                           |
| `p2_keep_the_sail` | Keep the family sail     | Recognition ≥ 50 and the symbol never changed      |
| `p2_respect`       | Earn the fleet's respect | Fleet reputation reaches 60 (the cap) in 3 seasons |

#### Transition to Era III

Not a change of owner: Nina continues. The handover screen is still used ("Nina at 30"), with these differences: no knowledge limit (Nina keeps her hand), Bepi's death happens in the interlude (`grief`), the heirloom slot can switch, and the sail may be repainted.

### 6.3 Era III — _Hotel_ (1972, 1976, 1980)

#### Setting

Mass tourism at its peak. The village lives on summer. The squero has fewer wooden boats every year; fiberglass and synthetic sails arrive. Nightclubs multiply. Ivo grows up between the boat and the hotels.

#### Cast

| Character  | Born | Role                                                                             |
| ---------- | ---- | -------------------------------------------------------------------------------- |
| **Nina**   | 1942 | Owner.                                                                           |
| **Ivo**    | 1962 | Heir, 10 → 18. Sea Call vs Shore Call is the heart of the era.                   |
| **Franco** | 1939 | Works the hotel season; maintains the engine.                                    |
| **Tonino** | 1912 | Hotel Assunta owner; offers Ivo summer jobs every year. Sells the hotel in 1980. |
| **Dario**  | 1925 | Squero master; teaches `maestros_hands` if asked.                                |
| **Walter** | 1950 | Fiberglass salesman [F]; tempting offers.                                        |
| **Mirko**  | 1962 | Ivo's friend; nightlife; later Ivo's crew in Era IV.                             |

#### Rules that change

| Change                            | Detail                                                                          |
| --------------------------------- | ------------------------------------------------------------------------------- |
| Squero                            | Traditional cost ×1.5; closed 1 random season per year.                         |
| Fiberglass offer                  | `e3_fiberglass_offer`: hull sheathing (HI −25, hull wear halved, hull max 120). |
| Synthetic sails                   | `e3_synthetic_sails`: sail HI −30, wear halved, brighter palette.               |
| Radio                             | Offered in 1972 (40 coins).                                                     |
| Demand                            | Summer ×1.5, winter ×0.8.                                                       |
| Fleet pressure                    | 6: banks fall visibly unless §5.5.3 helps.                                      |
| Quay sale                         | Only with capitaneria rep ≥ 50 (new rules on direct sales [F]).                 |
| Tourist rides and hotel contracts | Core summer income.                                                             |

#### Chapter-years

| Year | Story beats                                                                                                                                                                                                                          | Other events in pool                                                |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------- |
| 1972 | `e3_radio_offer` (spring), `e3_hotel_job_ivo` (every summer: Ivo can work at Hotel Assunta), `e3_fiberglass_offer` (autumn)                                                                                                          | `e3_tourist_family_returns`                                         |
| 1976 | `e3_squero_closed_season`, `e3_old_master_lesson` (squero rep ≥ 60), `e3_disco_nights` (Ivo out late: crew stamina −2 next day), `e3_synthetic_sails`                                                                                | `e3_hotel_default`, `e3_banks_thin` (osteria talk about fewer sole) |
| 1980 | `e3_tonino_sells_hotel` (the Hotel Assunta becomes a chain hotel; contract terms worse), `e3_ivo_turns_18` (military service call-up [H: Italian conscription existed; F: timing]; Ivo away for 1 season), `e3_ivos_choice` (winter) | `e3_nina_tired`                                                     |

#### Interlude choices

- 1972 → 1976: "Summers: boat or hotel for Ivo?" _Boat:_ Sea +10. _Hotel:_ Shore +10, cash +40.
- 1976 → 1980: "Accept Walter's fiberglass deal at half price?" (second chance; same effects as the offer).

#### Promises

| ID                   | Promise             | Condition                                                                     |
| -------------------- | ------------------- | ----------------------------------------------------------------------------- |
| `p3_keep_her_wooden` | Keep her wooden     | No fiberglass sheathing, and sails HI ≥ 60                                    |
| `p3_feed_the_town`   | Feed the town       | Village reputation ≥ 65 and no hotel delivery missed in the last chapter-year |
| `p3_ivo_chooses`     | Ivo chooses the sea | Ivo's Sea Call ≥ Shore Call at handover                                       |

#### Handover (1982)

Scene `h3_ninas_accounts`: Nina hands Ivo the account book and says the loan for "what comes next" is already on the table: the clam dredge. Standard handover. If Ivo is Reluctant, he takes the boat because nobody else will.

### 6.4 Era IV — _Vongolara_ (1983, 1986, 1989)

#### Setting

The boat is converted to a hydraulic clam dredge, like many others. The fleet grows, the beds thin, prices fall, loans stay. In July 1989 mucilage covers the sea for a month and the Riviera's tourism collapses [H]. At the end of 1989 the Teresina stops working.

#### Cast

| Character            | Born | Role                                                                       |
| -------------------- | ---- | -------------------------------------------------------------------------- |
| **Ivo**              | 1962 | Owner (21 in 1983).                                                        |
| **Mirko**            | 1962 | Crew; wants to push harder.                                                |
| **Nina**             | 1942 | Ashore; sells, keeps accounts, worries.                                    |
| **Franco**           | 1939 | Retires in 1986.                                                           |
| **Capitano Serra**   | 1940 | Harbor officer [F]; bed closures.                                          |
| **Old Adelmo**       | 1915 | Veteran clam fisher from the hand-dredge days; mentor for `sieve_honesty`. |
| **Sante's grandson** | 1960 | The ferryman now.                                                          |

#### Rules that change

| Change            | Detail                                                                                                                                                    |
| ----------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Dredge conversion | Mandatory `e4_conversion` (spring 1983). §5.19. Nets gone; fish zones still reachable with a spare net at 50% draw (Ivo can still fish as a side option). |
| Clam beds         | 4 beds with biomass; fleet dredges rise each chapter-year.                                                                                                |
| Wholesaler        | Clam buyer with daily cap; price falls with fleet size.                                                                                                   |
| Capitaneria       | Bed closures; fines.                                                                                                                                      |
| Fermo pesca       | From `e4_fermo_pesca` (1986) [VERIFY year]: no trawling for 4 summer days; fish banks +6 that summer.                                                     |
| Squero            | Traditional repairs max 40 points/season via the old master; cost ×2.                                                                                     |
| Demand            | 1989 summer ×0.6; hotel default 40%.                                                                                                                      |

#### Chapter-years

| Year | Story beats                                                                                                                                                                                         | Other events in pool                  |
| ---- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------- |
| 1983 | `e4_conversion`, `e4_first_dredge_day`, `e4_adelmo_sieve` (Adelmo shows the strict sieve)                                                                                                           | `e4_mirko_push`                       |
| 1986 | `e4_bed_closed` (bed_uso closed for a season), `e4_fermo_pesca`, `e4_mussel_coop_offer` (join a mussel-farm cooperative: steady income +15/season, requires 60 coins and Ivo's time 1 day/week [F]) | `e4_price_crash`, `e4_franco_retires` |
| 1989 | **`e4_mucilage`** (8 July: summer demand ×0.6, hotel defaults, tourists gone), `e4_die_off` (inshore beds −30% biomass [F; VERIFY for 1989]), `e4_last_sortie` (December)                           | `e4_hotel_default`, `e4_mirko_leaves` |

#### Promises

| ID                      | Promise                   | Condition                           |
| ----------------------- | ------------------------- | ----------------------------------- |
| `p4_dont_kill_the_beds` | Don't kill the beds       | No bed collapsed at the end of 1989 |
| `p4_never_closed`       | Never dredge a closed bed | Flag `poached_closed_bed` is false  |
| `p4_family_afloat`      | Keep the family afloat    | No seizure during the era           |

#### The lay-up (1990)

Scene `h4_lay_up`: Ivo moors the boat in the canal for the last time. There is no heir and no knowledge choice. One decision:

| Choice                                    | Effect on the epilogue                                      |
| ----------------------------------------- | ----------------------------------------------------------- |
| Cover her with a tarp and store the sails | Decay ×0.5 on hull and paint; sails preserved               |
| Sell the engine and the dredge            | +60 coins now; fewer later parts to remove; no decay change |
| Leave her as she is                       | Normal decay; Ivo's memory "I couldn't look at her"         |

---

## 7. Epilogue: the restoration

### 7.1 Setting

1998. A volunteer association of old-boat enthusiasts finds the Teresina half-sunk in the canal. **Marta** [F], a 34-year-old carpenter and volunteer, leads the work. The player restores the boat over five years, piece by piece, and in doing so recovers the memories of the previous four eras.

### 7.2 Structure

- **10 work phases** (spring and autumn of 1998–2002), then the **launch** in 2003.
- Each phase: allocate volunteer hours and funds to parts; at the end of the phase, finished parts unlock memories.

### 7.3 Starting state: decay

From the lay-up state, apply 8 years of decay (×0.5 on hull and paint with the tarp):

| Component | Decay                                |
| --------- | ------------------------------------ |
| Hull      | −24                                  |
| Paint     | −40                                  |
| Rigging   | −20                                  |
| Sails     | −30 (0 if not stored: "rotted")      |
| Engine    | Seized (must be removed) unless sold |

### 7.4 Resources

| Resource          | Per phase                                        | Source             |
| ----------------- | ------------------------------------------------ | ------------------ |
| Volunteer hours   | `8 + TownMemory/10`                              | Volunteers         |
| Funds             | Start 150; +40 to +80 per year from the festival | Fundraising (§7.6) |
| Original material | Fixed                                            | Total HI at lay-up |

`TownMemory` = average of village reputation at the end of each era + final recognition / 2, scaled 0–100.

### 7.5 The parts board

| Part                  | Source component   | Memories linked                   |
| --------------------- | ------------------ | --------------------------------- |
| Keel                  | hull               | Maker's note (see §7.8)           |
| Frames                | hull               | Storm scars (hull)                |
| Planking              | hull               | Leak and debris scars; sinking    |
| Deck and hatches      | hull               | Refits, hold changes              |
| Foremast              | rigging            | Dismasting, bora storms           |
| Mainmast              | rigging            | Engine install                    |
| Rudder                | rigging            | Garbino storms                    |
| Foresail and mainsail | sails              | Sail designs, repaints, festivals |
| Bow art: dove         | paint              | Blessing of the boats, postcard   |
| Bow art: angel        | paint              | Handover pages                    |
| Name board            | paint              | The name "Teresina"               |
| Penèlo                | heirloom (if kept) | Chioggia, nonno Checco            |
| Engine / dredge       | engine, gear       | Removal choice                    |

Each part has a **state** computed from its component's condition, its component HI, and the number of grave scars. For each part, the player picks one option:

| Option                   | Requires                             | Hours      | Funds       | Authenticity | Memories unlocked          |
| ------------------------ | ------------------------------------ | ---------- | ----------- | ------------ | -------------------------- |
| **Conserve**             | Component HI ≥ 60 and condition ≥ 30 | High (6)   | Low (5)     | +3           | All linked memories        |
| **Traditional repair**   | —                                    | Medium (4) | Medium (15) | +1           | All linked memories        |
| **Faithful replacement** | —                                    | Medium (3) | High (30)   | 0            | 1 memory ("the old piece") |
| **Modern replacement**   | —                                    | Low (1)    | Low (10)    | −2           | None                       |

**Authenticity (A)** = total HI at lay-up (0–100) + sum of option modifiers × 2, clamped 0–100 [TUNE: with 14 parts the modifiers can swing A by up to ±84; simulation must confirm the ending thresholds in §7.10].

### 7.6 Fundraising

Once per year (summer) the historic-boat festival is held. The player chooses one of three pitches (the dove and angel, the family sails, the storm stories). The pitch that matches the most unlocked memories raises the most funds (+40 / +60 / +80).

### 7.7 Memories

Memories are **generated from the save's own history**:

```ts
interface Memory {
  id: string
  era: EraId
  sourceType: 'scar' | 'handover' | 'event' | 'logbook' | 'sail'
  sourceId: string // scar id, event id, etc.
  partIds: PartId[] // parts that unlock it
  importance: 1 | 2 | 3 // 3 = handovers, sinking, 1966, 1989
  titleKey: string // template key
  textKey: string // template with variables from the log entry
  art: string // vignette illustration id
}
```

- Each linked memory is shown as a short illustrated vignette with the original logbook text, in the voice of the owner who wrote it (§8.3).
- Unrestored parts keep their memories locked forever.

### 7.8 The maker's note [F]

If the keel is **conserved** or **traditionally repaired**, Marta finds a small tin box nailed inside the keel by Mastro Anzolo in 1948. The note explains the boat's name: the builder's granddaughter, born the day the keel was laid. This is fiction and MUST be labeled as such in the credits (§16).

### 7.9 Final choices

1. **The sail:** repaint the restored sails with Bepi's, Nina's or Ivo's design (only designs recorded in the save), or a new one.
2. **The sign:** choose 3 unlocked memories to write on the sign that will stand beside the boat on the canal.
3. **Ivo's request:** if any of `poached_closed_bed`, `loose_sieve_majority` (loose sieve on ≥ 70% of Era IV hauls) or `sank_in_era_iv` is true, old Ivo visits the workshop and asks that his years not be on the sign. _Honest:_ include one Era IV memory on the sign anyway. _Kind:_ the sign skips Era IV.

### 7.10 Endings

| Authenticity | Honest                                                                | Kind                                                            |
| ------------ | --------------------------------------------------------------------- | --------------------------------------------------------------- |
| ≥ 60         | **The boat that remembers everything**                                | **The beautiful boat**                                          |
| 30–59        | _A boat like her_ (honest)                                            | _A boat like her_ (kind)                                        |
| < 30         | **The empty boat** (honest: the sign tells the truth about a replica) | **The empty boat** (kind: a pretty replica with a pretty story) |

If Ivo's request never triggers, the honest/kind column is decided by whether the sign includes at least one memory from each era.

**Final scene (all endings):** the launch in 2003; the old sails are displayed in the garden of the Torre Saracena among the other fishing families' sails [H: the garden displays family-colored lug sails]; the camera ends on the boat moored on the canal, as visitors see her today.

---

## 8. Narrative bible

### 8.1 Tone

- **Quiet, specific, warm.** Small details over big statements: the smell of pitch, the cost of a net, the sound of the ferry chain.
- **Loss without melodrama.** Deaths happen off-screen in interludes; the game shows the empty chair, not the deathbed.
- **No villains.** The bank clerk, the fiberglass salesman and the hotel owner all have reasons. The sea is not evil; it is indifferent.
- **Humor is local and gentle:** osteria banter, the ferryman's sayings, tourists' misunderstandings.

### 8.2 Language and dialect

- All text is written in **English**. Italian, Venetian and Romagnol words appear sparingly for things without a good English word (squero, cambiale, bragozzo, garbino, piadina), always with a hover glossary.
- Maximum **one dialect word per line** of dialogue.
- No phonetic spelling of accents.

### 8.3 Logbook voices

Each owner writes the logbook differently. Templates exist per owner.

| Owner     | Voice                                                  | Example                                                                                                                                                                                   |
| --------- | ------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Bepi**  | Terse, practical, numbers first, weather always named. | _"12 Oct. Out at four. Scirocco 2, then bora. Three hauls in the middle. 7 crates, sole good. Tonino wanted home early. He was right."_                                                   |
| **Nina**  | Precise, accounts in the margin, occasional dry humor. | _"14 Jul 1963. Hotel Assunta: 4 crates, paid 'at the end of the season', which is Tonino for 'pray'. Engine coughed twice. Franco says it's the fuel. Franco always says it's the fuel."_ |
| **Ivo**   | Fragments, irony, then sudden honesty.                 | _"Aug '89. Sea like soup. No Germans. The wholesaler paid half. Mirko says next year. Mum didn't say anything, which is worse."_                                                          |
| **Marta** | Modern, careful, a restorer's notes.                   | _"Keel, frame 7. Original larch under three layers of filler. Someone repaired this properly, twice, and someone else in a hurry, once."_                                                 |

### 8.4 Character arcs

| Character | Arc                                                                                                          |
| --------- | ------------------------------------------------------------------------------------------------------------ |
| Bepi      | From debt and pride to trust: learns to come home when Tonino says so.                                       |
| Tonino    | From partner to hotelier; his boat's name survives as a hotel sign, then disappears.                         |
| Nina      | From "the girl" on the quay to the captain the fleet calls by name; later, a mother watching her son choose. |
| Ivo       | Torn between two economies; does what everyone did; carries it quietly.                                      |
| Marta     | An outsider who, through the boat, becomes the keeper of a family she never met.                             |

### 8.5 Sensitive topics

| Topic                             | Handling                                                                                                |
| --------------------------------- | ------------------------------------------------------------------------------------------------------- |
| War relics in nets                | Serious, never comic. The right choice (report to the capitaneria) costs a day and is always available. |
| Prejudice against a woman skipper | Shown through a few lines and a reputation cap; always overcome through play; never mocking Nina.       |
| Deaths (nonno, Bepi)              | Off-screen, in interludes, with a single quiet scene.                                                   |
| Overfishing / dredging            | Shown as a collective trap, not a personal sin; the player can resist it, but the game never lectures.  |
| Religion                          | Respectful: the blessing of the boats and the patron saint are community moments.                       |

### 8.6 Sample event text (format reference)

**`e1_war_relic`**

> The net comes up heavy and wrong. Among the mullet and the weed there is a rusted cylinder as long as an arm, crusted with shells. Remo stops laughing. Bepi remembers the winter of '44, when the front stood on this beach.
>
> - **Lower it back gently and mark the place.** _(Lose the rest of the haul. Report it tomorrow: capitaneria +10, one land slot.)_
> - **Bring it to the capitaneria now.** _(Return immediately. Capitaneria +15, village +5, fleet +3. Nobody sleeps well tonight: morale −3.)_
> - **Cut it loose and say nothing.** _(Gear −15. Keep fishing. Flag `hid_relic`; it may come back.)_

---

## 9. Content catalogs

### 9.1 Weather cards

See §5.2.1 (15 cards) and §5.2.2 (compositions). Art: one illustration per wind type and strength (13) plus fog, squall and clearing.

### 9.2 Special catch cards

See §5.4.2 (6 cards).

### 9.3 Knowledge cards

| ID                 | Name                   | Type             | Era  | Source                                   | Effect                                                                               |
| ------------------ | ---------------------- | ---------------- | ---- | ---------------------------------------- | ------------------------------------------------------------------------------------ |
| `chioggia_blood`   | Chioggia Blood         | Family story     | I+   | Start                                    | Stamina pool +1                                                                      |
| `dove_and_angel`   | The Dove and the Angel | Family story     | I+   | Start                                    | First sortie of each season: the first card revealed adds 1 less tension             |
| `read_the_bora`    | Read the Bora          | Passive          | I+   | Nonno: 3 winter sorties with him aboard  | Forecast: all top 3 cards face up                                                    |
| `storm_sense`      | Storm Sense            | Active, 1/sortie | I+   | Survive 3 storms                         | When a storm would trigger, delay it by 1 block                                      |
| `net_mender`       | Net Mender             | Passive          | I+   | 3 family-time actions with Lucia         | Gear wear per haul −1                                                                |
| `maestros_hands`   | The Master's Hands     | Passive          | I+   | Squero apprenticeship / Dario's lesson   | Self traditional repair up to 10 points per land slot at 0.5 coins/point             |
| `market_eye`       | Market Eye             | Passive          | I+   | Pescheria apprenticeship                 | See today's supply before selling; pescheria price +5%                               |
| `bepis_bank`       | Bepi's Bank            | Passive          | I+   | 10 sorties in `mezzo`                    | +1 draw in `mezzo`                                                                   |
| `sponteri_trick`   | The Pole Trick         | Passive          | I+   | Remo, event                              | Solo fishing in mezzo/largo: +1 draw                                                 |
| `canal_lore`       | Canal Lore             | Passive          | I+   | Help the ferryman (event)                | Night at sea costs +1 tension instead of +3                                          |
| `lighten_smart`    | Lighten Smart          | Passive          | I+   | After a sinking or 2 lighten choices     | Lightening throws 1/3 of crates instead of 1/2                                       |
| `sole_whisperer`   | Sole Whisperer         | Passive          | I+   | Event `e1_lost_gear_owner`               | Sole weight ×1.5 in `largo`                                                          |
| `fleet_reader`     | Fleet Reader           | Passive          | I+   | 10 osteria visits                        | Fleet signal shows exact ratio and `T3`                                              |
| `night_market`     | Night Market           | Active, 1/season | I+   | Trattoria event                          | Sell stored catch at freshness 1.0 to the trattoria                                  |
| `tonino_friend`    | Tonino's Friend        | Passive          | I–II | Help Tonino in a storm                   | Partnership losses halved                                                            |
| `engine_ear`       | Engine Ear             | Passive          | II+  | Franco                                   | Engine failure chance halved                                                         |
| `hotel_friend`     | A Friend at the Hotel  | Passive          | II+  | Hotel Assunta contract honored 2 summers | Hotel default risk −10 points                                                        |
| `tourist_tales`    | Tourist Tales          | Active, 1/ride   | II+  | 3 tourist rides                          | +1 passenger satisfaction                                                            |
| `careful_accounts` | Careful Accounts       | Passive          | II+  | Nina's promise `p2_engine_paid`          | Overdue interest 5% instead of 10%                                                   |
| `radio_voice`      | The Radio Voice        | Passive          | III+ | Radio installed + event                  | With radio: 1 extra forecast card                                                    |
| `sieve_honesty`    | Honest Sieve           | Passive          | IV   | Old Adelmo                               | Strict sieve costs −10% sacks instead of −25%                                        |
| `bed_reader`       | Bed Reader             | Passive          | IV   | 20 dredge hauls                          | See exact bed biomass                                                                |
| `doubt`            | Doubt                  | Burden           | any  | Reluctant heir                           | At dawn, 20% chance the heir refuses to sail (forced land day). Removed by an event. |
| `grief`            | Grief                  | Burden           | any  | A death                                  | Morale gains −50% for 1 season, then removed                                         |

### 9.4 Event catalog

Format: **ID** — trigger — choices → effects. "Story" events are mandatory.

#### Era I

| ID                      | Kind / trigger                                         | Choices → effects                                                                                                                 |
| ----------------------- | ------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------- |
| `e1_arrival_week`       | Story, spring 1948 day 1                               | Guided tour: osteria, squero, pescheria, church. No choice.                                                                       |
| `e1_first_good_catch`   | Conditional: first sortie ≥ 30 coins                   | _Celebrate at the osteria_ (−3 coins, fleet +5) / _Save it_ (morale +2)                                                           |
| `e1_remo_asks_work`     | Random, spring                                         | _Hire Remo_ (crew +1, 4/sortie) / _Not now_ (he asks again next season)                                                           |
| `e1_signori`            | Calendar, summer                                       | _Rent the house_ (+40 coins, morale −5, Nina Shore +2) / _Refuse_ (village −2, morale +2)                                         |
| `e1_capitaneria_papers` | Random, summer                                         | _Pay the registration_ (−8, capitaneria +10) / _Delay_ (capitaneria −5, inspection risk)                                          |
| `e1_nonno_last_autumn`  | Story, autumn 1948                                     | _Take him out_ (sortie with nonno: `read_the_bora` progress +1, morale +5) / _Keep him ashore_ (he is hurt; morale −3)            |
| `e1_war_relic`          | Sea card                                               | See §8.6                                                                                                                          |
| `e1_tonino_loan`        | Random, autumn                                         | Tonino asks 20 coins. _Lend_ (partnership +5; repaid next season 80% chance) / _Refuse_ (partnership −5)                          |
| `e1_sant_apollonia`     | Calendar, 9 Feb                                        | _Go to the fair_ (morale +10, village +5, −5 coins) / _Work_ (+1 land slot)                                                       |
| `e1_haul_out_reminder`  | Conditional: winter, no haul-out booked                | Mastro Gigi reminds about pitch and shipworm. Info only.                                                                          |
| `e1_chioggia_cousins`   | Story, spring 1952                                     | _Take them as crew_ (2 crew at 2/sortie each for a year; morale −2) / _Find them other work_ (village +3)                         |
| `e1_mistaken_sail`      | Conditional: sail confusion                            | A rival is blamed for your catch, or you for his debt. _Repaint_ / _Clear it up at the osteria_ (fleet +3, 1 slot)                |
| `e1_blessing_of_boats`  | Calendar, summer                                       | _Decorate the boat_ (−4, recognition +5, Sea Call +2) / _Attend only_ (village +2)                                                |
| `e1_trattoria_order`    | Random                                                 | Unlocks weekly trattoria order                                                                                                    |
| `e1_big_bora_1952`      | Story, autumn 1952                                     | Scripted week of bora_3; fleet stays in. _Go out anyway on the 3rd day_ (high reward sole run, storm likely) / _Stay_ (land days) |
| `e1_lost_gear_owner`    | Conditional: after `lost_gear`                         | _Return it to old Berto_ (fleet +5, learn `sole_whisperer`) / _Sell it_ (+4)                                                      |
| `e1_tonino_leaves`      | Conditional: partnership < 20                          | Tonino pairs with another boat. Pair fishing lost.                                                                                |
| `e1_tonino_reconcile`   | Conditional: after leaving, partnership ≥ 30           | Pair fishing restored; partnership 45.                                                                                            |
| `e1_great_freeze_1956`  | Story, last page of the 1952→1956 interlude (Feb 1956) | Spring 1956 living cost +10; _Burn old spars for heat_ (rigging HI −2, morale +5) / _Endure_ (morale −5)                          |
| `e1_nina_first_sortie`  | Story, spring 1956                                     | _Take her_ (Sea +10, crew +1) / _Not yet_ (Nina Shore +5)                                                                         |
| `e1_remo_leaves`        | Random, 1956                                           | Remo leaves for a factory in the north; crew −1.                                                                                  |
| `e1_bepis_back`         | Story, autumn 1956                                     | Nina leads a sortie: special sortie where Nina's decisions are shown in her logbook voice (first preview of Era II)               |

#### Era II

| ID                         | Kind / trigger            | Choices → effects                                                                                                                                                                                                                            |
| -------------------------- | ------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `e2_engine`                | Story, spring 1959        | _Careful install_ (squero, 5 days, HI −5) / _Quick install_ (mechanic, 2 days, HI −10); bank loan 180                                                                                                                                        |
| `e2_prejudice`             | Random, 1959              | Fleet remarks. _Answer with a joke_ (fleet +2) / _Ignore_ / _Go out first tomorrow_ (next sortie: if ≥ 35 coins, fleet +8)                                                                                                                   |
| `e2_first_tourists`        | Story, summer 1959        | Tourists buy on the beach at dawn: new quay-like buyer for summer (×1.3, 2 crates)                                                                                                                                                           |
| `e2_hotel_contract_offer`  | Random, summer            | Hotel contract (§5.18)                                                                                                                                                                                                                       |
| `e2_ice_box`               | Story, summer 1959        | _Buy the ice box_ (25) / _Later_                                                                                                                                                                                                             |
| `e2_bank_visit`            | Story, autumn 1959        | Loan schedule explained; option to pay 1 installment early (interest saved)                                                                                                                                                                  |
| `e2_engine_failure_scene`  | Scripted first failure    | Teaches drift and sail fallback                                                                                                                                                                                                              |
| `e2_hotel_assunta`         | Story, spring 1963        | Tonino sells the _Assunta_. _Take her penèlo_ (heirloom candidate) / _Let it go with her_. Contract offer from Hotel Assunta.                                                                                                                |
| `e2_tourist_ride_request`  | Random, summer            | Book a ride (§5.17)                                                                                                                                                                                                                          |
| `e2_summer_rush`           | Story, summer 1963        | Double contract volume for 2 weeks; price ×1.2                                                                                                                                                                                               |
| `e2_hotel_default`         | Settlement roll           | The hotel does not pay. _Accept_ (hoteliers +3) / _Confront_ (50%: paid half; hoteliers −5)                                                                                                                                                  |
| `e2_lucia_tired`           | Story, autumn 1963        | Quay sale max 2 crates                                                                                                                                                                                                                       |
| `e2_photo_postcard`        | Story, summer 1966        | Recognition +10; a postcard of the boat appears in the logbook                                                                                                                                                                               |
| `e2_mareggiata_1966`       | Story, 4 Nov 1966 (night) | _Stay aboard and tend the lines all night_ (boat damage from the surge halved; Nina stamina −2 for the season; morale −10) / _Secure the house and the family_ (hull −25, rigging −15, grave scar "the night the sea came into the streets") |
| `e2_after_the_sea`         | Story, winter 1966        | Fleet solidarity: _Help others first_ (fleet +10, repairs delayed 1 week) / _Fix the Teresina first_                                                                                                                                         |
| `e2_they_call_her_captain` | Conditional               | Fleet cap lifted; a short scene at the osteria.                                                                                                                                                                                              |

#### Era III

| ID                          | Kind / trigger               | Choices → effects                                                                           |
| --------------------------- | ---------------------------- | ------------------------------------------------------------------------------------------- |
| `e3_radio_offer`            | Story, spring 1972           | _Buy_ (40) / _Not yet_ (offer returns next year)                                            |
| `e3_hotel_job_ivo`          | Calendar, every summer       | _Ivo works at the hotel_ (Shore +5/slot, +15 coins/season) / _Ivo sails_ (Sea +3/sortie)    |
| `e3_fiberglass_offer`       | Story, autumn 1972           | Accept (§5.7.4) / Refuse                                                                    |
| `e3_tourist_family_returns` | Random                       | A German family from 1959 returns with grandchildren; tourist ride bonus; a memory          |
| `e3_squero_closed_season`   | Story, 1976                  | Squero closed for one season: only quick repairs                                            |
| `e3_old_master_lesson`      | Conditional: squero rep ≥ 60 | Dario teaches `maestros_hands`                                                              |
| `e3_disco_nights`           | Random, summer               | Ivo out late. _Let him_ (Shore +3, crew stamina −2 next day) / _Forbid_ (morale −5, Sea +1) |
| `e3_synthetic_sails`        | Story, 1976                  | Accept / refuse (§5.7.4)                                                                    |
| `e3_banks_thin`             | Random                       | Osteria talk; bank health hint                                                              |
| `e3_hotel_default`          | Settlement roll              | As `e2_hotel_default`, with Era III default risk (15%)                                      |
| `e3_tonino_sells_hotel`     | Story, 1980                  | Hotel Assunta becomes a chain hotel; contracts worse (default risk +5)                      |
| `e3_ivo_turns_18`           | Story, 1980                  | Ivo away 1 season (military service); crew −1                                               |
| `e3_ivos_choice`            | Story, winter 1980           | Ivo's decision scene, determined by Sea/Shore; no player choice, only a response line       |
| `e3_nina_tired`             | Random, 1980                 | Stamina pool −1 for Nina                                                                    |

#### Era IV

| ID                     | Kind / trigger                  | Choices → effects                                                                                |
| ---------------------- | ------------------------------- | ------------------------------------------------------------------------------------------------ |
| `e4_conversion`        | Story, spring 1983              | _Careful_ (330, HI −6) / _Standard_ (250, HI −15); bank loan                                     |
| `e4_first_dredge_day`  | Story                           | Tutorial of dredge hauls and sieve                                                               |
| `e4_adelmo_sieve`      | Story, 1983                     | Adelmo shows the strict sieve; learn `sieve_honesty` if you use strict sieve on the next 5 hauls |
| `e4_mirko_push`        | Random                          | Mirko wants one more haul / a closed bed. _Agree_ / _Refuse_ (crew morale)                       |
| `e4_bed_closed`        | Story, 1986                     | `bed_uso` closed for a season                                                                    |
| `e4_fermo_pesca`       | Story, summer 1986 [VERIFY]     | Trawling stop; fish banks +6                                                                     |
| `e4_mussel_coop_offer` | Story, 1986                     | _Join_ (−60, +15/season, 1 day/week) / _Decline_                                                 |
| `e4_price_crash`       | Conditional: fleet dredges ≥ 14 | Clam price ×0.8 for a season                                                                     |
| `e4_franco_retires`    | Story, 1986                     | Engine failures back to normal unless `engine_ear` known                                         |
| `e4_mucilage`          | Story, 8 Jul 1989               | Summer demand ×0.6; tourists leave; fish zones draw −1 for summer                                |
| `e4_die_off`           | Story, summer 1989 [F]          | Inshore beds biomass −30%                                                                        |
| `e4_hotel_default`     | Settlement roll                 | As Era II with 40% in 1989 summer                                                                |
| `e4_mirko_leaves`      | Random, 1989                    | Mirko quits for a disco job; crew −1                                                             |
| `e4_last_sortie`       | Story, Dec 1989                 | Ivo's last trip: a calm, scripted short sortie with no fishing; logbook page                     |

### 9.5 Passenger cards (tourist rides)

| ID                | Passenger                      | Good answer                 | Bad answer                 |
| ----------------- | ------------------------------ | --------------------------- | -------------------------- |
| `p_seasick_child` | A seasick child                | Stay close to shore         | Show the big waves         |
| `p_photographer`  | A photographer                 | Raise the painted sail      | Motor only                 |
| `p_honeymooners`  | Honeymooners                   | Stop and be quiet at sunset | Talk about fish prices     |
| `p_german_family` | A German family                | Show how the net works      | Rush back                  |
| `p_local_notable` | A town councillor              | Tell the story of the boat  | Complain about taxes       |
| `p_teacher`       | A curious schoolteacher        | Explain the sail symbols    | Say "it's just decoration" |
| `p_singers`       | A choir group                  | Let them sing               | Turn on the engine loud    |
| `p_old_fisherman` | An old fisherman who emigrated | Let him take the tiller     | Treat him as a tourist     |
| `p_journalist`    | A journalist                   | Honest answers              | Pretend all is well        |
| `p_priest`        | A visiting priest              | Pass by the harbor chapel   | Ignore the request         |

### 9.6 NPC sails

Generated per era: 20 designs from the era palette, with a fixed seed per era so every player sees the same fleet. 3 of them are named families that appear in events (Tonino's _Assunta_: red with white star; the Pagliarani boat [F]: ochre with black moon; the Muccioli boat [F]: black and red quarters).

### 9.7 Logbook templates

Templates are keyed by owner and entry type, with variables filled from the day's result.

```json
{
  "log.bepi.sortie.good": "{date}. Out at four. {windSummary}. {hauls} hauls in the {zone}. {crates} crates, {bestSpecies} good. {partnerLine}",
  "log.bepi.sortie.storm": "{date}. {stormWind} caught us in the {zone}. {lightenLine} {damageLine} Home by {arrivalTime}.",
  "log.nina.sortie.good": "{date}. {crates} crates, {income} lire. {buyerLine} {engineLine}",
  "log.ivo.sortie.dredge": "{date}. {sacks} sacks from {bed}. Wholesaler paid {price}. {mirkoLine}"
}
```

Each variable has per-owner phrasing lists so that the same event reads in each owner's voice.

---

## 10. Art direction

> **Amended:** interface-styling authorizations for the UI refresh (elevation,
> iconography, background texture) live in [docs/UI_REFRESH.md](docs/UI_REFRESH.md)
> and override §10/§12 for the interface only.

### 10.1 Style

Painted 2D illustration with visible brushwork, flat-lit like a naïve marine painting, never photoreal. Reference feeling: the painted bows of Adriatic boats, 1950s tourist postcards, and restorers' technical drawings for the epilogue.

### 10.2 Palette

| Name                                      | Hex                               | Use                  |
| ----------------------------------------- | --------------------------------- | -------------------- |
| Ochre                                     | `#C8902E`                         | Sails, UI accents    |
| Brick red                                 | `#9E3B26`                         | Sails, warnings      |
| Pitch black                               | `#1E1B18`                         | Hull, text           |
| Salt white                                | `#EFE8DA`                         | Paper, UI background |
| Adriatic blue                             | `#3E6E86`                         | Sea, calm states     |
| Sail blue (Era II+)                       | `#2F5D7C`                         | Sails                |
| Sand                                      | `#D9C49A`                         | Beach, secondary UI  |
| Warm wood                                 | `#8A5A34`                         | Traditional repairs  |
| Filler grey                               | `#8C8C88`                         | Quick repairs        |
| Synthetic red / orange / green (Era III+) | `#D2362A` / `#E07A22` / `#3F7F4A` | Synthetic sails only |

### 10.3 Era grading

Implemented as a PixiJS `ColorMatrixFilter` on the world layer (UI stays neutral).

| Era          | Saturation | Tint overlay                     | Mood                 |
| ------------ | ---------- | -------------------------------- | -------------------- |
| Prologue & I | 0.55       | `#F2D8A7` at 12%                 | Warm sepia           |
| II           | 1.15       | none; slight contrast +10%       | Saturated postcard   |
| III          | 0.90       | `#F4C9C0` at 10%, lifted shadows | Pastel hotel         |
| IV           | 0.60       | `#9BA08A` at 15%                 | Murky, tired         |
| Epilogue     | 1.00       | none                             | Clean workshop light |

### 10.4 The boat sprite

- Source canvas **2048 × 1024**, port side view (bow to the left).
- **Layer stack** (bottom to top):

| #   | Layer                                                  | Driven by                              |
| --- | ------------------------------------------------------ | -------------------------------------- |
| 0   | Water (back)                                           | Weather                                |
| 1   | Hull base planking                                     | —                                      |
| 2   | Wood variation                                         | Seed                                   |
| 3   | Scar decals (12 hull regions)                          | `Scar[]`                               |
| 4   | Repair overlays (warm patch / grey filler / new plank) | `Scar.repair`                          |
| 5   | Pitch and paint                                        | `paint` condition                      |
| 6   | Paint wear mask                                        | `paint` condition                      |
| 7   | Bow art: dove and angel, with wear mask                | `paint` condition, repaint history     |
| 8   | Name board "TERESINA"                                  | —                                      |
| 9   | Deck and hatches                                       | Refits                                 |
| 10  | Masts (foremast raked forward, mainmast)               | `rigging`                              |
| 11  | Rigging lines                                          | `rigging`                              |
| 12  | Sails (procedural)                                     | Sail editor + `sails` condition + wind |
| 13  | Penèlo                                                 | Heirloom                               |
| 14  | Engine exhaust                                         | Era II+                                |
| 15  | Dredge frame                                           | Era IV                                 |
| 16  | Crew figures                                           | Crew                                   |
| 17  | Water (front) and foam                                 | Weather                                |

- **Sails** are drawn into a `RenderTexture` from vector primitives (base color, pattern, symbol) and mapped onto a `MeshPlane` with wind-driven vertex offsets (billow scales with strength).
- **Scar decals:** 3 variants per severity per region type (hull, sail, bow, rudder) = 36 decals.

### 10.5 Asset list

| Category                         | Count | Notes                                                                                                       |
| -------------------------------- | ----- | ----------------------------------------------------------------------------------------------------------- |
| Harbor (portocanale) backgrounds | 5     | One per era + epilogue; seasons via grading and props (snow 1956, umbrellas in summer)                      |
| Village map                      | 4     | One per era; hotels grow in Eras II–IV                                                                      |
| Squero interiors                 | 5     | Murano, then one per era                                                                                    |
| Other locations                  | 12    | Home ×4 (per era), pescheria, osteria, church/piazza, capitaneria, hotel, bank, Chioggia, epilogue workshop |
| Sea table background             | 1     | Nautical chart of the coast from Cesenatico to Rimini                                                       |
| Character portraits              | ≈ 30  | Busts, 3 expressions each (neutral, warm, worried); Nina and Ivo at 3 ages, Bepi and Lucia at 2             |
| Weather cards                    | 16    | 13 wind/strength + fog, squall, clearing                                                                    |
| Species cards                    | 14    | Size shown by frame, not new art                                                                            |
| Special catch cards              | 6     |                                                                                                             |
| Knowledge card icons             | 24    |                                                                                                             |
| Passenger cards                  | 10    |                                                                                                             |
| Event vignettes                  | ≈ 45  | Reused as memory vignettes in the epilogue                                                                  |
| Scar close-ups                   | 12    | Generic memory vignettes for scars                                                                          |
| Boat layers                      | ≈ 60  | See §10.4                                                                                                   |

### 10.6 Typography

| Use            | Font (Google Fonts, open license — verify each) |
| -------------- | ----------------------------------------------- |
| Titles         | IM Fell English                                 |
| Body and UI    | EB Garamond                                     |
| Bepi's logbook | Reenie Beanie                                   |
| Nina's logbook | Caveat                                          |
| Ivo's logbook  | Patrick Hand                                    |
| Marta's notes  | Kalam                                           |

### 10.7 Motion

- Boat bobbing proportional to sea state; sail billow proportional to wind strength.
- Weather card reveal: 300 ms flip; tension track fills with a short ease.
- Storm: tint shift, rain particles, camera shake capped at 4 px (disabled with reduced motion).

---

## 11. Audio

### 11.1 Ambience layers

Harbor, calm sea, rough sea, wind (3 strengths), rain, gulls, rigging creaks, engine idle and running (Era II–III and IV variants), dredge pump (Era IV), market chatter, osteria chatter, church bells, workshop tools (epilogue).

### 11.2 Music

All music is **original** (no existing songs, including well-known Romagna songs).

| Era      | Instrumentation                                  | Feel                      |
| -------- | ------------------------------------------------ | ------------------------- |
| I        | Accordion, guitar, mandolin                      | Sparse folk               |
| II       | + small dance band inspired by ballroom _liscio_ | Hopeful, lively           |
| III      | + electric organ, light 70s pop colors           | Busy, slightly hollow     |
| IV       | Synth pads, sparse guitar                        | Tired, beautiful          |
| Epilogue | Solo piano with accordion                        | Restatement of all themes |

- **Leitmotif:** an 8-bar "Teresina theme" appears in every era's arrangement.
- **Adaptive sea music:** layers by tension — 0–4 base; 5–7 adds percussion; 8–9 adds string tremolo; storm plays the full storm cue.

### 11.3 SFX list (≈ 40)

Card draw, card flip, card keep, card release (splash), crate drop, net haul, net tear, knife, bell (church), ferry chain, engine start, engine cough, engine fail, dredge start, sieve rattle, coins, ledger page, pen scratch, stamp (capitaneria), hammer and adze (squero), caulking mallet, pitch bubbling, sail luff, sail fill, rope creak, gull cry, thunder (3), wave hit (3), rain, UI hover, UI confirm, UI back, handover chime, memory unlock, and the launch cheer.

### 11.4 Voice

No voice acting. Optional crowd murmur in Italian for market and osteria.

---

## 12. UI / UX

### 12.1 Screens

| Screen            | Purpose                             | Key elements                                                                              |
| ----------------- | ----------------------------------- | ----------------------------------------------------------------------------------------- |
| Title             | Start, continue, lineages           | The boat on the canal in the current save's era                                           |
| Logbook menu      | Main menu in-game                   | Tabs: Today, Accounts, Knowledge, Family, Boat, Memories                                  |
| Harbor (dawn)     | Daily hub                           | Forecast cards, fleet signal, notes due, "Go to sea" / "Stay ashore"                      |
| Sortie prep       | Choose zone, crew, pair, provisions | Chart with zones; crew portraits; costs                                                   |
| Sea table         | Play the sortie                     | See §12.2                                                                                 |
| Market            | Sell                                | Price board appears after arrival; buyers as columns; drag crates                         |
| Village           | Land day                            | Illustrated map with locations; 3 action slots at top                                     |
| Squero            | Repairs, commissions                | Boat sprite with components highlighted; "Original: NN%"; traditional vs quick per repair |
| Sail editor       | Design sails                        | Live preview on the boat; similarity warning                                              |
| Season summary    | Settlement                          | Income/expenses, boat diff, scars, reputation, bank health                                |
| Interlude         | Time skip                           | Logbook pages, one decision                                                               |
| Handover          | Inheritance                         | Knowledge cards to pass, debts, heirloom, sail                                            |
| Epilogue workshop | Restoration                         | Parts board, hours and funds, memory unlocks                                              |
| Memory viewer     | Read memories                       | Vignette + logbook text in the owner's handwriting                                        |
| Settings          | Options                             | Audio, text size, reduced motion, colorblind mode, language                               |

### 12.2 Sea table layout

```
┌───────────────────────────────────────────────────────────────┐
│ TIME  [B0][B1][B2][B3][B4][B5][B6][B7]      TENSION ▓▓▓▓░░░░░░ 10 │
├──────────────┬────────────────────────────────┬───────────────┤
│ WEATHER      │  CATCH (this haul)             │ HOLD  7 / 10   │
│ deck ▯       │  [card] [card] [card] [card]   │ STAMINA 5 / 8  │
│ last card ▣  │  keep ✓ / release ✗ on each    │ ZONE  mezzo    │
│ wind: BORA 2 │                                │ PAIR  Assunta  │
├──────────────┴────────────────────────────────┴───────────────┤
│ KNOWLEDGE HAND: [storm_sense] [bepis_bank] ...                 │
│ ACTIONS:  [ HAUL ]  [ MOVE ZONE ]  [ RETURN ]  (LIGHTEN in storm) │
└───────────────────────────────────────────────────────────────┘
```

- Every action shows its **cost preview** (blocks, likely cards revealed) on hover.
- The tension track marks 7 (Tonino's comfort line when paired), 10 (storm) and the disaster zone.

### 12.3 Input

| Action              | Mouse                    | Keyboard           |
| ------------------- | ------------------------ | ------------------ |
| Keep / release card | Click card / right-click | Arrow keys + K / R |
| Haul                | Button                   | H                  |
| Return              | Button                   | Enter              |
| Move zone           | Button                   | M                  |
| Open logbook        | Book icon                | L / Esc            |

### 12.4 Accessibility

- Colorblind mode: sail similarity and card states never rely on color alone (symbols and patterns).
- Text size 100–150%; dyslexia-friendly font option for logbook handwriting (switch to body font).
- Reduced motion: no shake, no billow exaggeration.
- All timings are turn-based; nothing requires speed.

### 12.5 Onboarding

- Prologue teaches the sea table, storms and the sail editor.
- Era I spring 1948 teaches the village, market and squero with one-time tooltips.
- Each era intro shows its "what changed" cards (max 4).

---

## 13. Technical architecture

### 13.1 Layers

```mermaid
flowchart TD
  C[Content JSON<br/>cards, events, species, text] --> K[Core rules<br/>pure TypeScript]
  B[balance.json<br/>all TUNE numbers] --> K
  K --> S[App store<br/>Zustand]
  S --> U[React UI]
  S --> P[PixiJS scenes<br/>boat, harbor, weather FX]
  K --> N[Node sim harness]
```

The core has **no** access to DOM, time or `Math.random`. It is imported unchanged by the browser app and the simulation harness.

### 13.2 Folder structure

```
teresina/
  content/
    balance.json            # every [TUNE] number
    weather.json
    species.json
    zones.json
    knowledge.json
    events/
      era1.json era2.json era3.json era4.json epilogue.json
    passengers.json
    text/en/*.json          # localization source
  src/
    core/
      types.ts
      rng.ts
      state.ts              # initial states per era
      step.ts               # reducer entry
      systems/
        weather.ts sortie.ts catch.ts market.ts fleet.ts
        boat.ts squero.ts sail.ts family.ts economy.ts
        knowledge.ts reputation.ts events.ts dredge.ts
        handover.ts interlude.ts epilogue.ts logbook.ts
    content/
      schemas.ts            # zod schemas
      load.ts
    app/
      store.ts
      screens/…             # React screens (§12.1)
      components/…
    render/
      pixi/
        stage.tsx
        BoatRenderer.ts SailTexture.ts HarborScene.ts WeatherFx.ts
  sim/
    bots/ cautious.ts greedy.ts traditionalist.ts random.ts
    run.ts                  # CLI
    metrics.ts
  tests/
    unit/ golden/ property/
```

### 13.3 Core types (excerpt)

```ts
type EraId = 'prologue' | 'e1' | 'e2' | 'e3' | 'e4' | 'epilogue'
type Season = 'spring' | 'summer' | 'autumn' | 'winter'
type ComponentId = 'hull' | 'rigging' | 'sails' | 'paint' | 'gear' | 'engine'
type Faction = 'fleet' | 'squero' | 'pescheria' | 'village' | 'capitaneria' | 'hoteliers'
type ZoneId =
  'sotto_costa' | 'mezzo' | 'largo' | 'bed_uso' | 'bed_cagnona' | 'bed_torre' | 'bed_fondo'

interface GameDate {
  year: number
  season: Season
  day: number
  block?: number
}

interface GameState {
  version: number
  seed: string
  era: EraId
  date: GameDate
  phase:
    | 'dawn'
    | 'forecast'
    | 'decide'
    | 'prep'
    | 'sea'
    | 'market'
    | 'land'
    | 'evening'
    | 'night'
    | 'settlement'
    | 'interlude'
    | 'handover'
    | 'epilogue'
  cash: number
  notes: Cambiale[]
  boat: BoatState
  sail: SailDesign
  recognition: number
  family: FamilyState
  reputation: Record<Faction, number>
  partnership?: number
  banks: Record<'coastal' | 'pelagic' | 'offshore', number>
  beds?: Record<string, { biomass: number; capacity: number; closed: boolean }>
  knowledge: { owner: string[]; taughtToHeir: string[] }
  heirloom?: string
  contracts: HotelContract[]
  catchStore: StoredCrate[]
  sortie?: SortieState
  flags: Record<string, boolean | number>
  promises: Record<string, 'open' | 'kept' | 'failed'>
  log: LogEntry[]
  scars: Scar[]
  rng: RngStreams
}

interface BoatState {
  condition: Record<ComponentId, number>
  hi: Record<'hull' | 'rigging' | 'sails' | 'paint', number>
  hold: number
  hasEngine: boolean
  hasIceBox: boolean
  hasRadio: boolean
  gearType: 'net' | 'dredge'
  fiberglass: boolean
  syntheticSails: boolean
}

interface SortieState {
  zone: ZoneId
  crew: string[]
  paired: boolean
  dayDeck: string[] // weather card ids, in order
  revealed: string[]
  block: number
  tension: number
  prevailingWind: Wind
  stamina: number
  hold: SortieCrate[]
  currentHaul?: CatchCard[]
  stormsThisSortie: number
  phase: 'outbound' | 'fishing' | 'return' | 'arrived' | 'sunk'
  distanceLeft: number
}
```

### 13.4 Actions and effects

```ts
type Action =
  | { type: 'DECIDE'; goToSea: boolean }
  | {
      type: 'PREP_SORTIE'
      zone: ZoneId
      crew: string[]
      paired: boolean
      provisions: 'standard' | 'short'
      fuel: number
    }
  | { type: 'HAUL' }
  | { type: 'SELECT_CATCH'; keep: string[] } // card ids
  | { type: 'MOVE_ZONE'; zone: ZoneId }
  | { type: 'RETURN' }
  | { type: 'STORM_CHOICE'; lighten: boolean }
  | { type: 'USE_KNOWLEDGE'; id: string }
  | { type: 'SELL'; allocations: { crateId: string; buyer: BuyerId }[] }
  | { type: 'LAND_ACTION'; slot: 0 | 1 | 2; location: string; action: string }
  | {
      type: 'SQUERO'
      service: SqueroService
      component?: ComponentId
      points?: number
      mode?: 'traditional' | 'quick'
    }
  | { type: 'EDIT_SAIL'; design: SailDesign }
  | { type: 'EVENT_CHOICE'; eventId: string; choiceId: string }
  | { type: 'HANDOVER'; pass: string[]; payNotes: string[]; heirloom?: string; keepSail: boolean }
  | {
      type: 'EPILOGUE_ASSIGN'
      partId: string
      option: 'conserve' | 'traditional' | 'faithful' | 'modern'
    }
  | { type: 'EPILOGUE_FINAL'; sail: string; memories: [string, string, string]; honest: boolean }
  | { type: 'END_PHASE' }

type Effect =
  | { kind: 'cash'; delta: number }
  | { kind: 'rep'; faction: Faction; delta: number }
  | { kind: 'morale'; delta: number }
  | { kind: 'call'; heir: string; sea?: number; shore?: number }
  | { kind: 'component'; id: ComponentId; delta: number }
  | { kind: 'hi'; id: 'hull' | 'rigging' | 'sails' | 'paint'; delta: number }
  | { kind: 'scar'; component: ComponentId; severity: Scar['severity']; cause: Scar['cause'] }
  | { kind: 'knowledge'; add?: string; remove?: string }
  | { kind: 'flag'; key: string; value: boolean | number }
  | { kind: 'partnership'; delta: number }
  | { kind: 'recognition'; delta: number }
  | { kind: 'note'; creditor: string; amount: number; dueInSeasons: number }
  | { kind: 'bank'; group: string; delta: number }
  | { kind: 'loseDays'; days: number }
  | { kind: 'log'; key: string; vars?: Record<string, string | number> }
```

`step(state, action) → { state, emitted: EmittedEvent[] }` is pure. UI animations are driven by `emitted` (e.g., `CARD_REVEALED`, `STORM`, `SCAR_CREATED`).

### 13.5 Randomness

- PRNG: `sfc32` seeded from a string hash (e.g., `cyrb128`).
- **Independent streams** per subsystem: `weather`, `catch`, `events`, `market`, `fleet`, `interlude`, `npcSails`.
- Per-day seeding: `seed(stream, dayIndex) = hash(saveSeed + stream + dayIndex)`. Adding a new random call in one system never changes another system's results, and a day replays identically.

### 13.6 Content pipeline

- Content is JSON validated by **zod** schemas at build time (`npm run content:check`): unique IDs, valid references (events → knowledge, species → zones), text keys present in `text/en`.
- Balance numbers live only in `balance.json`. Code reads them from the loaded config; no magic numbers in systems.

### 13.7 State management and rendering

- **Zustand** store holds `GameState` and dispatches actions to `step`.
- React renders all UI (cards are DOM elements for crisp text and accessibility).
- **PixiJS v8** renders the boat, harbor, weather effects and the epilogue boat. One `<PixiStage>` component mounts an `Application` and exposes imperative scene objects; scenes subscribe to store slices.
- Assets load in **bundles per era** with PixiJS `Assets`; the next era preloads during the handover.

### 13.8 Save format

```json
{
  "saveVersion": 3,
  "gameVersion": "0.4.0",
  "createdAt": "…",
  "seed": "a1b2c3",
  "state": { "…": "GameState" },
  "actionsSinceDawn": []
}
```

- Stored in `localStorage` (web) and in files (desktop).
- `migrations/` folder with one function per version bump.
- Optional Supabase table `saves(user_id, lineage_id, data jsonb, updated_at)` with anonymous auth (post-MVP).

### 13.9 Localization

- All player-facing strings are keys (`event.e1_war_relic.title`).
- English source; Italian and Spanish added later; logbook templates localized per owner voice.
- Dates and numbers formatted with `Intl`.

### 13.10 Testing and tooling

| Tool              | Use                                                                                                                              |
| ----------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| `tsc --noEmit`    | Type check in CI                                                                                                                 |
| `esbuild`         | Fast bundle check of core and sim                                                                                                |
| Vitest            | Unit tests per system                                                                                                            |
| Golden replays    | `seed + actions → state hash`; any unintended rule change fails the test                                                         |
| fast-check        | Property tests: tension ≥ 0; HI never increases outside the epilogue; scars are never removed; cash changes only through effects |
| ESLint + Prettier | Style                                                                                                                            |
| GitHub Actions    | Runs all of the above plus a 1,000-run smoke simulation                                                                          |

### 13.11 Performance targets

- 60 fps on a mid-range laptop; initial bundle under 5 MB; each era bundle under 25 MB.
- `step()` under 1 ms per action (simulation needs millions of steps).

### 13.12 Desktop build

Tauri or Electron, decided at the Steam milestone (§15). Electron is simpler for Steam integration; Tauri is lighter. The core and UI are unchanged.

---

## 14. Balancing and simulation

### 14.1 Bots

| Bot                | Policy                                                                                                                                                                                   |
| ------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Cautious**       | Goes out if visible forecast tension ≤ 3; returns at tension ≥ 6 or hold full; releases all S cards; pays notes first; traditional repairs when cash allows; always hauls out in winter. |
| **Greedy**         | Goes out unless visible tension ≥ 6; hauls until hold full or tension ≥ 9; keeps everything; quick repairs; loose sieve; dredges closed beds.                                            |
| **Traditionalist** | Cautious, plus: never modern options, refuses fiberglass and synthetic sails, careful installs and conversions.                                                                          |
| **Random**         | Random legal actions (sanity and crash testing).                                                                                                                                         |
| **Pro**            | Greedy expected-value heuristic with risk cap; used to find dominant strategies.                                                                                                         |

### 14.2 Running

```
npm run sim -- --era=e1 --bot=cautious --runs=10000 --seed=base
npm run sim -- --campaign --bot=traditionalist --runs=2000
```

Output: CSV per run and a summary table (means, percentiles, target pass/fail).

### 14.3 Targets

| Era      | Metric                                                 | Target                                                  |
| -------- | ------------------------------------------------------ | ------------------------------------------------------- |
| I        | Cautious pays all boat notes                           | 70–85% of runs                                          |
| I        | Greedy sinks at least once                             | 30–50%                                                  |
| I        | Final cash difference cautious vs greedy               | < 25% (no dominant strategy)                            |
| I        | Traditionalist HI vs greedy HI at era end              | ≥ +40 points                                            |
| All      | Sortie length                                          | 5–8 blocks, 2–4 hauls                                   |
| II       | Cautious repays the engine loan                        | 65–80%                                                  |
| III      | Offshore bank health at era end, default fleet         | 30–60                                                   |
| III      | Same, with the §5.5.3 practice active ≥ 4 seasons      | ≥ 50                                                    |
| IV       | Greedy: at least one bed collapsed                     | ≥ 70%                                                   |
| IV       | Cautious with strict sieve: at least one bed collapsed | ≤ 30%                                                   |
| IV       | Income gap cautious vs greedy                          | Cautious earns 10–25% less (virtue costs, but not ruin) |
| Epilogue | Traditionalist reaches "remembers everything" (A ≥ 60) | ≥ 60%                                                   |
| Epilogue | Greedy reaches "the empty boat" (A < 30)               | ≥ 50%                                                   |
| Campaign | Runs where the family is seized more than twice        | < 10% for cautious                                      |

### 14.4 Process

1. Change numbers only in `balance.json`.
2. Run the full bot suite; compare with the previous summary.
3. Keep a `BALANCE_LOG.md` with each change, reason and result.
4. A layer is closed only when its targets pass for 3 consecutive runs of 10,000 seeds.

---

## 15. Production plan

Estimates assume one full-time developer, with art and music commissioned in parallel.

| Milestone                       | Deliverable                                                   | Exit criteria                                   | Est. weeks     |
| ------------------------------- | ------------------------------------------------------------- | ----------------------------------------------- | -------------- |
| **M0** Pre-production           | Repo, tooling, content schemas, this guide frozen for Layer 1 | CI green; empty game boots                      | 2              |
| **M1** Layer 1 — Sea table      | Weather, travel, hauls, catch, storms (core + sim + debug UI) | §14.3 sortie-length target passes               | 3              |
| **M2** Layer 2 — Economy        | Market, fleet, notes, settlement                              | Era I economy targets pass                      | 3              |
| **M3** Layer 3 — Boat           | Components, wear, scars, squero, HI                           | HI targets pass; golden tests                   | 3              |
| **M4** Layer 4 — Village        | Land days, partner, family, events engine, reputation         | 10 Era I events playable                        | 3              |
| **M5** Layer 5 — Identity       | Sail editor, knowledge, heirlooms, handover                   | Full Era I loop playable in debug UI            | 2              |
| **M6** Era I content            | Prologue + Era I events, logbook templates, interludes        | Era I playable start to handover                | 4              |
| **M7** Vertical slice art/audio | Boat renderer, harbor, sea table art, Era I music             | 60 fps; 30-minute playtest without placeholders | 4              |
| **M8** Browser demo             | Public demo (prologue + 1948)                                 | 50 external playtests; feedback triaged         | 2              |
| **M9** Era II                   | Engine, hotels, tourist rides, 1966                           | Era II targets pass                             | 4              |
| **M10** Era III                 | Squero decline, fiberglass, Ivo                               | Era III targets pass                            | 4              |
| **M11** Era IV                  | Dredge, beds, 1989                                            | Era IV targets pass                             | 4              |
| **M12** Epilogue                | Restoration, memories, endings                                | Ending distribution targets pass                | 4              |
| **M13** Release                 | Localization IT/ES, polish, desktop build, store page         | Release candidate                               | 6              |
| **Total**                       |                                                               |                                                 | **≈ 48 weeks** |

### 15.1 Content volume

| Content           | Count                                                                 |
| ----------------- | --------------------------------------------------------------------- |
| Events            | ≈ 65 (≈ 22 Era I, 16 Era II, 13 Era III, 14 Era IV) + epilogue scenes |
| Knowledge cards   | 24                                                                    |
| Logbook templates | ≈ 120 (≈ 30 per owner voice)                                          |
| Memories          | Generated, ≈ 40 templates                                             |
| Words of text     | ≈ 60,000 (English)                                                    |

### 15.2 Definition of done (every layer)

- Rules implemented in `src/core`, no DOM access.
- All numbers in `balance.json`.
- Unit, golden and property tests pass.
- Simulation targets for the layer pass.
- This guide updated where the implementation changed the design.

---

## 16. Risks, legal and business

### 16.1 Risks

| Risk                                    | Impact                            | Mitigation                                                                              |
| --------------------------------------- | --------------------------------- | --------------------------------------------------------------------------------------- |
| Cozy tone and loss cancel each other    | Game feels flat or depressing     | Few, weighty losses; truly calm days; playtest the tone in M8                           |
| Content volume of four eras             | Scope creep                       | Shared rules; each era adds 1–4 rules; content in data                                  |
| Historical errors about the local fleet | Loss of credibility with the town | Review with the Circolo Nautico and the historic-boat association; [VERIFY] list in §17 |
| Name and image of the Teresina          | Legal / relationship issue        | Ask the Comune and the Circolo Nautico for permission before any public release         |
| Economy exploits (dominant strategy)    | Boring decisions                  | Bot suite with a Pro bot                                                                |
| PixiJS/React integration complexity     | Delays                            | Imperative scenes behind one component; UI stays in DOM                                 |

### 16.2 Legal checklist

- [ ] Written permission to use the name "Teresina" and the boat's likeness (Comune di Bellaria Igea Marina / Circolo Nautico).
- [ ] All characters and families fictional; credits disclaimer: _"The Teresina is a real boat. The people in this story, their families and the maker's note are fiction."_
- [ ] Fonts: verify each license (§10.6).
- [ ] Music: original compositions only, with work-for-hire contracts.
- [ ] If cloud saves are added: privacy policy (GDPR).

### 16.3 Business

- **Premium** release on Steam and itch.io; free browser demo of the prologue and 1948.
- **Institutional edition:** a white-label educational version for the town, maritime museums of the Riviera or schools (shorter, one era, museum mode).
- **Expansions:** the sister boats (_Saviolina_, _Barchet_, _San Nicolò_, _Tre fratelli_) as new campaigns in their own ports, reusing the systems.
- **Partnership opportunity:** the restored boat is a real attraction; a QR code at the canal pointing to the demo is a natural cross-promotion, subject to permission.

---

## 17. Open questions

| #   | Question                                                                                  | Who can answer                   |
| --- | ----------------------------------------------------------------------------------------- | -------------------------------- |
| 1   | Exact local fishing practice of bragozzi in Bellaria (pair trawling frequency, nets used) | Circolo Nautico, older fishermen |
| 2   | Year of the first Adriatic summer fishing stop (mid-1980s?)                               | Fisheries history sources        |
| 3   | Local impact of the 4 November 1966 storm on Bellaria                                     | Local archive, newspapers        |
| 4   | Local effects of the February 1956 cold wave in Bellaria                                  | Local archive                    |
| 5   | Clam die-offs in 1989 near Bellaria                                                       | Regional fisheries records       |
| 6   | Whether the town agrees to the use of the boat's name and image                           | Comune, Circolo Nautico          |
| 7   | Whether the epilogue may name the real association                                        | The association                  |
| 8   | Final era lengths after playtests (3 chapter-years may be too many)                       | Playtests (M8)                   |

---

## 18. Sources

- [Bragozzo Teresina — Bellaria Igea Marina tourism portal](https://www.bellariaigeamarina.org/it/news/3536/BRAGOZZO-TERESINA.html)
- [Bragozzo Teresina and Circolo Nautico — RiminiToday](https://www.riminitoday.it/cronaca/Bragozzo-Teresina-gestione-barche-storiche-circolo-nautico-bellaria.html)
- [La Marineria di Bellaria-Igea Marina — FLAG Costa Emilia-Romagna](https://www.flag-costaemiliaromagna.it/marinerie/marineria-bellaria-igea-marina/)
- [Scopri la città — Hotel Agostini town guide](https://www.hotelagostini.it/it/cose-da-fare-bellaria/156/SCOPRI-LA-CITT%C3%80.html)
- [Bellaria Igea Marina: oltre al mare — Itinerari e Luoghi](https://www.itinerarieluoghi.it/bellaria-igea-marina-oltre-al-mare-ce-di-piu/)
- [Vele al terzo al porto canale — Comune di Cattolica](https://www.cattolica.net/retecivica-citta-di-cattolica/area-istituzionale/comunicati-stampa/le-vele-al-terzo-al-porto-canale-fanno-rivivere-la-tradizione-delle-barche-storiche-della-marineria)
- [Simboli sulle vele — Gabriella Mondardini Morelli](https://gabriellamondardini.it/index.php/multimedia/convegni-e-interviste/convegno-simboli-vele/item/download/59_a6a608f5a67ecffa6443c3c126478dc2)
- [Pesca — Enciclopedia Italiana, Treccani](<https://www.treccani.it/enciclopedia/pesca_(Enciclopedia-Italiana)/>)
- [Bragozzo — Museo della Marineria di Cesenatico (Geometrie Fluide)](https://www.geometriefluide.com/it/bragozzo-barche-mus-marineria-cesenatico-tur/)
- [Bragozzo d'altura — Museo della Marineria di Cesenatico (Geometrie Fluide)](https://www.geometriefluide.com/it/bragozzoaltura-barca-museomarineria-cesenatico-tur/)
- [Bragozzo — Patrimonio Culturale della Pesca](https://www.pcpesca.it/manufatto/bragozzo/)
- [Bragozzo — Carlo Bardelli, ship modelling notes](http://carlobardelli.com/index.php/it/navi-2/bragozzo)
- [Le imbarcazioni — IlovePesce](http://www.ilovepesce.it/la-pesca-nei-primi-decenni-del-900/le-imbarcazioni/)
- [San Mauro Mare — Wikipedia (Enklave Rimini-Bellaria bibliography)](https://en.wikipedia.org/wiki/San_Mauro_Mare)
- [Bellaria: le foto degli utenti — Romagna.com](https://www.romagna.com/bellaria-foto-degli-utenti/)
- [Alta marea e mareggiata: Marina allagata nel 1966 — il Resto del Carlino](https://www.ilrestodelcarlino.it/ravenna/cronaca/alta-marea-e-mareggiata-marina-allagata-nel-1966-4720d258)
- [20 anni fa le mucillagini — newsrimini.it](https://www.newsrimini.it/2009/07/20-anni-fa-le-mucillagini-quando-la-riviera-sfior%C3%B2-il-tracollo/)
- [Mucillagini 8 luglio 1989 — Il Ponte](https://www.ilponte.com/?p=1283837)
- [Dal turismo di massa al turismo relazionale — Treccani](<https://www.treccani.it/enciclopedia/dal-turismo-di-massa-al-turismo-relazionale-la-riviera-romagnola_(L'Italia-e-le-sue-Regioni)/>)
- [Le vongolare da smantellare — Corriere Adriatico](https://www.corriereadriatico.it/editoriali/editoriale_marche_roberto_danovaro_vongolare_posti_lavoro-5046935.html)
- [Il lupino, Chamelea gallina — Il Giornale dei Marinai](https://www.ilgiornaledeimarinai.it/il-lupino-chamelea-gallina)
- [Fermo pesca quanto dura — Coldiretti](https://www.coldiretti.it/economia/stop-al-pesce-fresco-scatta-fermo-biologico)
