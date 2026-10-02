# Diegetic Nautical Desk UI Implementation Plan

## 1. System Architecture

```
┌────────────────────────────────────────────────────────────────────────┐
│ UI LAYER                                                               │
│                                                                        │
│  ┌──────────────────────────────────────────────────────────────────┐  │
│  │ Shell & Layout (Desk Surface Base, Leather Strap Header)        │  │
│  └─────────────────────────────────┬────────────────────────────────┘  │
│                                    │                                   │
│  ┌─────────────────────────────────┴────────────────────────────────┐  │
│  │ Core Screens (Parchment Chart Views, Tackle Box, Market Ledger)  │  │
│  └─────────────────────────────────┬────────────────────────────────┘  │
│                                    │                                   │
│  ┌─────────────────────────────────┴────────────────────────────────┐  │
│  │ Atomic Components (Brass Buttons, Wax Badges, Dial Gauges)       │  │
│  └─────────────────────────────────┬────────────────────────────────┘  │
└────────────────────────────────────┼───────────────────────────────────┘
                                     │ (Reads State / Dispatches Events)
┌────────────────────────────────────┴───────────────────────────────────┐
│ GAME STORE & DOMAIN LAYER (Zustand + Core Engine)                      │
└────────────────────────────────────────────────────────────────────────┘
```

---

## 2. Phase Breakdown

### Phase 1: Tokens & Foundational CSS System

**Target:** Replace flat theme tokens with physical material variables and reset layouts.

1. Define CSS variables in `src/styles.css`:
   - Surface colors (Oak table, aged parchment, linen, green baize).
   - Metallic gradients & borders (Polished brass, antique bronze, copper).
   - Inks (Lampblack, faded wash, Prussian blue, wax vermilion/emerald).
   - Shadow & elevation elevations (desk inset, paper lift, brass bezel).
2. Configure typography classes (`font-serif`, `font-cursive`, `font-tabular`).
3. Build utility classes for paper textures, deckled borders, and rivet corners.

### Phase 2: Atomic Diegetic Components

**Target:** Create reusable physical hardware widgets.

1. `BrassButton.tsx`: Stamped metal button with beveled edges, letterpress text, and click throw.
2. `ParchmentCard.tsx`: Aged vellum container with corner rivets, subtle tilt, and paper shadows.
3. `WaxSealBadge.tsx`: Melted stamp badge (Red, Green, Gold) for status, eras, and completion markers.
4. `AnalogDial.tsx`: Circular meter component with rotating needle for barometers, wind, and compass.
5. `SlideRuler.tsx`: Wood-and-brass slider for volume, speed, and quantity adjustments.

### Phase 3: Shell & Global Framework

**Target:** Structure the desk workspace and top status strap.

1. Update `src/ui/components/HeaderBar.tsx`:
   - Render top leather strap with brass grommets.
   - Embed coin pouch counter, pocket watch time readout, and captain ID slip.
2. Update `src/ui/components/GameShell.tsx`:
   - Set full-viewport desk container (`.desk-viewport`).
   - Add bottom brass rail for drawer pull-tabs.
3. Update `src/ui/components/LogbookDrawer.tsx`:
   - Style as a leather-bound folio with brass page tabs.

### Phase 4: Screen Re-architecture

#### 4.1 Title Screen (`src/ui/screens/TitleScreen.tsx`)

- Open sea-chest layout with wax-sealed lineage dossiers.
- Brass plaque buttons for game start and save slot selection.

#### 4.2 Dawn / Forecast Screen (`src/ui/screens/DawnScreen.tsx`)

- Split view: Cartographic forecast map (left) + Brass barometer & wind dial (right).
- Stamped decision stamps: "Prepare Sortie" vs "Remain in Harbor".

#### 4.3 Sortie Prep Screen (`src/ui/screens/SortiePrepScreen.tsx`)

- Baize-lined wooden tackle box for bait/gear assignment.
- Pinned parchment checklist for hull integrity, rations, and ballast.

#### 4.4 Sea Table Screen (`src/ui/screens/SeaTableScreen.tsx`)

- Circular brass bezel viewport framing the active navigation canvas.
- Pelorus compass dial overlay and slatted wooden fish-well cargo rack.

#### 4.5 Market Screen (`src/ui/screens/MarketScreen.tsx`)

- Chalkboard price matrix with chalk-dust textures.
- Brass balancing scale animation for selling catches into coin pouch.

#### 4.6 Settlement & Land Screen (`src/ui/screens/SettlementScreen.tsx`, `LandScreen.tsx`)

- Hand-drawn vintage harbor engraving with landmark callouts.
- Pinned town notices and workshop requisition cards.

#### 4.7 Night Screen (`src/ui/screens/NightScreen.tsx`)

- Candlelit journal spread with cursive narrative log.
- Dynasty ledger summary with wax seal day-end button.

### Phase 5: Micro-interactions & Polish

1. Add SVG ink-draw stroke animations for journal lines and map route paths.
2. Implement physical card-lift shadows on hover (`translateY(-4px)`).
3. Integrate tactile mechanical click sound triggers on button depressions.
4. Verify accessibility contrast on parchment and dark oak substrates.

---

## 3. Verification & Acceptance Checklist

- [ ] All components adhere strictly to the nautical desk material palette.
- [ ] No generic flat-gray UI elements remain visible in any screen.
- [ ] Responsive scale preserves desk composition across 1080p and mobile viewports.
- [ ] Existing game store state bindings and actions remain fully operational.
- [ ] Tests and linter pass with zero regressions.
