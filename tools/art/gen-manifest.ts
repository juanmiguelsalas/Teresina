/**
 * Generates content/art/manifest.json.
 *
 * The manifest is data, and this script is its source. Adding a species is one
 * line here, not one line of hand-written JSON. Output is sorted and
 * deterministically formatted so diffs stay readable.
 *
 *   npx tsx tools/art/gen-manifest.ts
 */
import { writeFileSync } from 'node:fs'
import { ERA_BLOCK, PATHS, type AssetSpec, type EraId } from './lib.js'

const MODEL = 'placeholder'
const REVIEWER = 'unreviewed'

function license(date: string) {
  return { model: MODEL, promptHash: '', date, reviewer: REVIEWER }
}

const assets: AssetSpec[] = []

type AddSpec = Omit<AssetSpec, 'license' | 'status' | 'post'> & {
  post?: AssetSpec['post']
  status?: AssetSpec['status']
}

function add(spec: AddSpec): void {
  assets.push({
    status: 'ready',
    // Defaults to no post-processing. Assets that are still placeholders for
    // procedural work declare `post: ['svg']` or none at all; validate.ts
    // fails if a `ready` asset declares no pipeline step it can actually run.
    post: [],
    ...spec,
    license: license('2026-09-26'),
  })
}

// ---------------------------------------------------------------------------
// Harbors — 5 (§10.5: one per era + epilogue; seasons come from props/grading)
// The prologue's arrival reuses the Era I canal.
// ---------------------------------------------------------------------------

const HARBOR_PROP: Record<string, string> = {
  e1: 'crowded beach umbrellas, bathing huts, hand-built fishing boats only',
  e2: 'first bathing tourists, sun loungers, a few small outboard motors',
  e3: 'hotel towers behind the dunes, parasols in tight rows, a disco frontage',
  e4: 'thick green algal slick on the water, half-shuttered hotels, almost no boats',
  epilogue: 'the canal with the restored boat moored among museum boats, a small crowd of visitors',
}

for (const era of ['e1', 'e2', 'e3', 'e4', 'epilogue'] as EraId[]) {
  add({
    key: `harbor.portocanale.${era}`,
    template: 'harbor',
    era,
    blocks: [ERA_BLOCK[era]],
    vars: { ERA_PROP: HARBOR_PROP[era]! },
    post: ['palette_snap', 'era_grade'],
  })
}

add({
  key: 'harbor.portocanale.e1.winter1956',
  template: 'harbor',
  era: 'e1',
  blocks: [ERA_BLOCK.e1, 'LIGHT_WINTER'],
  vars: { ERA_PROP: 'snow lying on the moored boats and the dunes, bare fig trees' },
  post: ['palette_snap', 'era_grade'],
})

add({
  key: 'harbor.portocanale.e2.mareggiata1966',
  template: 'harbor',
  era: 'e2',
  blocks: [ERA_BLOCK.e2, 'LIGHT_WINTER'],
  vars: {
    ERA_PROP:
      'storm surge, seawater over the whole square, overturned beach chairs, one boat driven up against the quay',
  },
  post: ['palette_snap', 'era_grade'],
  $note: '§2.4: 4 November 1966 storm surge. Local impact at Bellaria is [VERIFY].',
})

// ---------------------------------------------------------------------------
// Village maps — 4 (the hotels growing is the visible argument of §6)
// ---------------------------------------------------------------------------

const VILLAGE_GROWTH: Record<string, string> = {
  e1: 'low houses, no hotels, the square still used for drying nets',
  e2: 'two new hotel blocks on the dunes, the square with parked cars',
  e3: 'hotels fill the skyline, a disco with a lit sign, streets busy in summer',
  e4: 'concrete holiday blocks half-shuttered, an abandoned season, a shuttered disco',
}

for (const era of ['e1', 'e2', 'e3', 'e4'] as EraId[]) {
  add({
    key: `village.map.${era}`,
    template: 'village',
    era,
    blocks: [ERA_BLOCK[era]],
    vars: { ERA_GROWTH: VILLAGE_GROWTH[era]! },
    post: ['palette_snap', 'era_grade'],
  })
}

// ---------------------------------------------------------------------------
// Squeros — 5 (Murano, then one per era)
// ---------------------------------------------------------------------------

const SQUERO: Record<string, { era: EraId; desc: string }> = {
  murano: {
    era: 'prologue',
    desc: 'a small Venetian squero: sloped slipway, adzes and caulking irons, stacked timber ribs, the raw hull of a boat under construction',
  },
  e1: {
    era: 'e1',
    desc: 'a wooden fishing boatyard: an old master shipwright adzing a plank, tar burning, a boat up on trestles',
  },
  e2: {
    era: 'e2',
    desc: 'a wooden boatyard with an outboard motor on the bench and a radio on the wall, the master younger',
  },
  e3: {
    era: 'e3',
    desc: 'a half-empty boatyard: white fiberglass hulls on trestles, one wooden boat left working on, stacks of synthetic sailcloth',
  },
  e4: {
    era: 'e4',
    desc: 'a boatyard switched to fiberglass, tools gathering dust, an old man working a plank in the corner by hand',
  },
}

for (const [key, def] of Object.entries(SQUERO)) {
  add({
    key: `squero.${key}`,
    template: 'location',
    era: def.era,
    blocks: [ERA_BLOCK[def.era]],
    vars: { SUBJECT: def.desc, LIGHT_BLOCK: 'LIGHT_WORKSHOP' },
    post: ['palette_snap', 'era_grade'],
  })
}

// ---------------------------------------------------------------------------
// Other locations — 12 (home x4, then pescheria, osteria, church, capitaneria,
// hotel, bank, Chioggia, epilogue workshop)
// ---------------------------------------------------------------------------

const LOCATIONS: { key: string; era: EraId; desc: string; light?: string }[] = [
  {
    key: 'home.e1',
    era: 'e1',
    desc: 'a small fisherman house: a low table, a hanging oil lamp, nets drying over a bench, a stove',
  },
  {
    key: 'home.e2',
    era: 'e2',
    desc: 'the same house with a new radio on the shelf, a sewing machine, and a cupboard for money',
  },
  {
    key: 'home.e3',
    era: 'e3',
    desc: 'the same house with a colour television, a fan, and a calendar from a Rimini travel agency',
  },
  {
    key: 'home.e4',
    era: 'e4',
    desc: 'the same house dimmer, a bill from the boatyard on the table, the radio switched off',
  },
  {
    key: 'pescheria',
    era: 'e1',
    desc: 'a fish market counter: crushed ice, crates of small silver fish, a hanging scale, a price board on the wall',
  },
  {
    key: 'osteria',
    era: 'e1',
    desc: 'a village osteria: bare tables, a counter, a radio, men standing at the bar, a window over the canal',
  },
  {
    key: 'church',
    era: 'e1',
    desc: 'a village church square: a stone parish church, a bell, bunting strung between the houses, flags for the feast',
  },
  {
    key: 'capitaneria',
    era: 'e1',
    desc: 'a harbour authority office: a wooden counter, marine charts on the wall, a stamp and an ink pad, ledgers',
  },
  {
    key: 'hotel',
    era: 'e2',
    desc: 'a small seaside hotel reception: a brass bell, a rack of keys, net photos on the wall',
  },
  {
    key: 'bank',
    era: 'e2',
    desc: 'a provincial bank desk: a grille, a ledger, a fountain pen, a portrait of the head of state',
  },
  {
    key: 'chioggia',
    era: 'prologue',
    desc: 'a Venetian fishing street at Chioggia: tall houses, drying nets on the quay, boats, salt in the air',
  },
  {
    key: 'workshop',
    era: 'epilogue',
    desc: 'a boat restoration workshop: the boat in pieces on trestles, larch shavings, a vice, measuring tools, a drawing pinned up',
  },
]

for (const loc of LOCATIONS) {
  add({
    key: `location.${loc.key}`,
    template: 'location',
    era: loc.era,
    blocks: [ERA_BLOCK[loc.era], loc.light ?? 'LIGHT_WARM'],
    vars: { SUBJECT: loc.desc },
    post: ['palette_snap', 'era_grade'],
  })
}

// ---------------------------------------------------------------------------
// Sea table background — 1 (the one legitimate text exception)
// ---------------------------------------------------------------------------

add({
  key: 'seatable.chart',
  template: 'sea_chart',
  post: ['palette_snap', 'text_composite'],
  $note: 'Place labels and zone names are composited with a real font, never generated.',
})

// ---------------------------------------------------------------------------
// Portraits — 30 (Nina and Ivo at 3 ages, Bepi and Lucia at 2; §10.5)
// Each expands to 3 expressions via `variants`.
// ---------------------------------------------------------------------------

interface Face {
  id: string
  era: EraId
  age: string
  desc: string
}

const FACES: Face[] = [
  {
    id: 'bepi',
    era: 'e1',
    age: 'a',
    desc: 'a lean man in his late thirties, dark weathered face, thick black brows, stubble, calloused hands out of frame',
  },
  {
    id: 'bepi',
    era: 'e3',
    age: 'b',
    desc: 'the same man in his late forties, heavier, grey at the temples, a permanently stooped shoulder from hauling nets',
  },
  {
    id: 'lucia',
    era: 'e1',
    age: 'a',
    desc: 'a woman in her early thirties, strong forearms, dark hair pinned back, a plain kerchief',
  },
  {
    id: 'lucia',
    era: 'e3',
    age: 'b',
    desc: 'the same woman in her late forties, hair greying, deeper lines, a needle still in her hand',
  },
  {
    id: 'nina',
    era: 'e1',
    age: 'child',
    desc: 'a girl of six, sharp dark eyes, hair in two braids, missing a front tooth',
  },
  {
    id: 'nina',
    era: 'e1',
    age: 'teen',
    desc: 'a girl of fourteen, angular young face, hair in a braid over one shoulder, serious expression, sunburnt nose',
  },
  {
    id: 'nina',
    era: 'e2',
    age: 'a',
    desc: "a woman of seventeen, thin face, cropped dark hair, a man's knit cap pushed back",
  },
  {
    id: 'nina',
    era: 'e3',
    age: 'b',
    desc: 'the same woman in her early thirties, lined face, steady tired eyes, a woollen sweater',
  },
  {
    id: 'ivo',
    era: 'e3',
    age: 'child',
    desc: 'a boy of ten, tousled hair, sunburnt shoulders, a scraped knee',
  },
  {
    id: 'ivo',
    era: 'e3',
    age: 'teen',
    desc: 'a boy of seventeen, dark curly hair, longer, holding himself like a man trying to look older',
  },
  {
    id: 'ivo',
    era: 'e4',
    age: 'a',
    desc: 'a young man of twenty-one, the same jaw as his mother, a short beard, tired eyes',
  },
  {
    id: 'tonino',
    era: 'e1',
    age: 'a',
    desc: "a man in his late thirties, five children's worth of worry, cautious weather eye, always checking the sky",
  },
  {
    id: 'tonino',
    era: 'e2',
    age: 'b',
    desc: "the same man in his early fifties, prosperous, well fed, a hotelier's shirt",
  },
  {
    id: 'dario',
    era: 'e2',
    age: 'a',
    desc: 'a shipwright in his late thirties, broad back, adze calluses, sawdust on his forearms',
  },
  {
    id: 'dario',
    era: 'e4',
    age: 'b',
    desc: 'the same man in his early sixties, greying, fewer boats behind him, hands still steady',
  },
  {
    id: 'franco',
    era: 'e2',
    age: 'a',
    desc: 'a mechanic in his twenties, oil-stained fingers, a rag over his shoulder, wary of engines',
  },
  {
    id: 'franco',
    era: 'e4',
    age: 'b',
    desc: "the same man in his late forties, greying, mechanic's hands, a bad back",
  },
  {
    id: 'mirko',
    era: 'e3',
    age: 'a',
    desc: 'a young man of twenty, restless, fashionable for the decade, always looking past the speaker',
  },
  {
    id: 'mirko',
    era: 'e4',
    age: 'b',
    desc: 'the same man in his late twenties, harder, thinner, a dredge job he is no longer proud of',
  },
  {
    id: 'adelmo',
    era: 'e4',
    age: 'a',
    desc: 'a very old fisherman, weathered face like folded leather, slow careful eyes, white stubble',
  },
  {
    id: 'marta',
    era: 'epilogue',
    age: 'a',
    desc: "a woman of thirty-four, short practical hair, a carpenter's pencil behind her ear, steady hands",
  },
  {
    id: 'nonno_checco',
    era: 'e1',
    age: 'a',
    desc: 'a very old man in his sixties, white beard, a knit cap, eyes that have read the weather for sixty years',
  },
  {
    id: 'gianna',
    era: 'e1',
    age: 'a',
    desc: 'an old shipwright in his fifties, stern, adze in hand, a small square of a man',
  },
  {
    id: 'remo',
    era: 'e1',
    age: 'a',
    desc: 'a young sailor in his late teens, eager, sunburned, always first to the rail',
  },
  {
    id: 'sante',
    era: 'e1',
    age: 'a',
    desc: 'an old ferryman, weathered, folded jumper, a chain across his shoulders',
  },
  {
    id: 'sante',
    era: 'e4',
    age: 'b',
    desc: 'his grandson in his late twenties, the same stance, the same chain, quieter',
  },
  {
    id: 'ines',
    era: 'e1',
    age: 'a',
    desc: 'a woman in her forties behind the fish counter, an apron, quick assessing eyes',
  },
  {
    id: 'don_aldo',
    era: 'e1',
    age: 'a',
    desc: 'a parish priest in his fifties, round face, cassock, a stole over one arm',
  },
  {
    id: 'aldrovandi',
    era: 'e2',
    age: 'a',
    desc: 'a bank clerk in his fifties, collar and tie, a gold pen, an official politeness',
  },
  {
    id: 'walter',
    era: 'e3',
    age: 'a',
    desc: "a smooth salesman in his thirties, white suit, sunglasses pushed up, a confident salesman's smile",
  },
  {
    id: 'serra',
    era: 'e4',
    age: 'a',
    desc: 'a harbour officer in his late forties, peaked cap, clipboard, a permanent squint against the glare',
  },
]

for (const face of FACES) {
  const key = `portrait.${face.id}.${face.age}`
  // §10.5 asks for exactly three expressions. Each is a separate generation
  // sharing this entry's seed family, so the three read as one person.
  add({
    key,
    template: 'portrait',
    era: face.era,
    blocks: [ERA_BLOCK[face.era], 'LIGHT_WARM'],
    vars: { CHAR_DESC: face.desc, PERIOD: 'plain period-correct clothing' },
    variants: {
      // The body already appends " expression", so the variant supplies only
      // the adjective. Writing "warm expression" here composes to
      // "warm expression expression".
      neutral: { EXPRESSION: 'neutral' },
      warm: { EXPRESSION: 'warm' },
      worried: { EXPRESSION: 'worried' },
    },
    post: ['palette_snap', 'era_grade'],
    $note: `Reference for ageing variants: portrait.${face.id}.a.`,
  })
}

// ---------------------------------------------------------------------------
// Weather cards — 16 (§5.2.1)
// ---------------------------------------------------------------------------

const WEATHER: { id: string; wind: string; sea: string; strength: string }[] = [
  {
    id: 'maestrale_1',
    wind: 'north-westerly wind, light whitecaps, crisp clear air',
    sea: 'small clean sea',
    strength: 'light air',
  },
  {
    id: 'maestrale_2',
    wind: 'north-westerly wind, firm whitecaps, streaks of foam',
    sea: 'moderate clean sea, good visibility',
    strength: 'moderate air',
  },
  {
    id: 'bonaccia',
    wind: 'dead calm, glassy still air, no wind at all',
    sea: 'mirror-flat water, a horizon like a ruled line',
    strength: 'calm',
  },
  {
    id: 'scirocco_1',
    wind: 'southerly wind, hazy warm air, long oily swell',
    sea: 'long low swell, flat hazy horizon',
    strength: 'light air',
  },
  {
    id: 'scirocco_2',
    wind: 'southerly wind strengthening, humid haze, dirty looking water',
    sea: 'long heavy swell, poor visibility',
    strength: 'moderate air',
  },
  {
    id: 'scirocco_3',
    wind: 'strong southerly wind, driving spray, the horizon gone',
    sea: 'high confused swell, a heaving horizon',
    strength: 'strong air, gusting',
  },
  {
    id: 'bora_1',
    wind: 'north-easterly wind, hard clean air, short chop',
    sea: 'steep short waves, spray blowing off the tops',
    strength: 'light air',
  },
  {
    id: 'bora_2',
    wind: 'north-easterly wind, driving spray, cold and hard',
    sea: 'steep short waves, white water, rough water',
    strength: 'moderate air',
  },
  {
    id: 'bora_3',
    wind: 'violent north-easterly, spume torn off the crests, shouting wind',
    sea: 'very steep short waves, breaking crests, dangerous water',
    strength: 'strong air, near storm force',
  },
  {
    id: 'garbino_1',
    wind: 'south-westerly wind, dirty warm gusts, confused surface',
    sea: 'confused chop, poor visibility',
    strength: 'light air',
  },
  {
    id: 'garbino_2',
    wind: 'south-westerly wind, dirty water, pushing offshore',
    sea: 'confused chop and a confused swell, brown water',
    strength: 'moderate air',
  },
  {
    id: 'garbino_3',
    wind: 'strong south-westerly, brown water, gusts that shove the boat offshore',
    sea: 'big confused sea, brown and dirty',
    strength: 'strong air',
  },
  {
    id: 'fog',
    wind: 'calm, low fog, no horizon at all',
    sea: 'a blank grey wall of fog on the water',
    strength: 'calm',
  },
  {
    id: 'squall',
    wind: 'a black squall line, a curtain of rain, the light going',
    sea: 'a dark heaving sea under a black sky',
    strength: 'rising squall',
  },
  {
    id: 'clearing',
    wind: 'the wind dropping, the sky opening, a break in the cloud',
    sea: 'the sea calming, a bright band of light on the horizon',
    strength: 'easing',
  },
]

for (const w of WEATHER) {
  add({
    key: `weather.${w.id}`,
    template: 'weather',
    blocks: ['LIGHT_WARM'],
    vars: { WIND_DESC: w.wind, SEA_STATE: w.sea, STRENGTH: w.strength },
    post: ['palette_snap'],
    $note:
      'Bora and scirocco are opposite damage profiles in §5.2.4 and must be visually distinct at a glance.',
  })
}

// ---------------------------------------------------------------------------
// Species — 14 (§5.4.1). One illustration each; S/M/L is the frame, not new art.
// ---------------------------------------------------------------------------

const SPECIES: { id: string; desc: string; season?: string }[] = [
  { id: 'mixed_fish', desc: 'a mixed handful of small silver fish, no single species' },
  { id: 'anchovy', desc: 'a single anchovy, slim, silver-blue, a dark eye' },
  { id: 'sardine', desc: 'a single sardine, deeper-bodied, blue-green back, scattered dark spots' },
  { id: 'cuttlefish', desc: 'a cuttlefish, broad oval body, short arms, speckled brown' },
  { id: 'mantis_shrimp', desc: 'a mantis shrimp, segmented, banded, feathery antennae' },
  { id: 'red_mullet', desc: 'a red mullet, pink-red, two long barbels under the chin' },
  { id: 'hake', desc: 'a hake, long and pale, a dark lateral line, wide mouth' },
  { id: 'musky_octopus', desc: 'a small octopus, brown, warty, one eye larger than the other' },
  { id: 'squid', desc: 'a squid, torpedo body, triangular fins, two long tentacles' },
  { id: 'prawn', desc: 'a caramote prawn, banded grey-blue, long antennae' },
  { id: 'sole', desc: 'a common sole, flat oval, mottled brown, both eyes on one side' },
  { id: 'turbot', desc: 'a turbot, a large flat fish, knobbly skin, dark blotches' },
  { id: 'striped_venus', desc: 'a striped venus clam, ribbed shell, brown and cream stripes' },
  { id: 'smooth_clam', desc: 'a smooth clam, a plain dark grey-brown shell, heavy and rounded' },
]

for (const s of SPECIES) {
  add({
    key: `species.${s.id}`,
    template: 'species',
    post: ['palette_snap', 'text_composite'],
    vars: { SPECIES: s.desc },
    $note: 'Species name is composited with a real font, never generated.',
  })
}

// ---------------------------------------------------------------------------
// Special catch cards — 6 (§5.4.2)
// ---------------------------------------------------------------------------

const SPECIAL: { id: string; desc: string; note?: string }[] = [
  { id: 'weed', desc: 'a tangle of brown seaweed, heavy and dripping' },
  { id: 'debris', desc: 'a rusted tin and a broken bottle snagged in netting' },
  { id: 'torn_net', desc: 'a fishing net with a long ragged tear through the mesh' },
  {
    id: 'war_relic',
    desc: 'a rusted steel cylinder crusted with barnacles, about the length of an arm',
  },
  { id: 'gull_thief', desc: 'a herring gull with one fish in its beak, close up' },
  { id: 'lost_gear', desc: 'a small lost fishing implement, an old brass fitting' },
]

for (const s of SPECIAL) {
  add({
    key: `special.${s.id}`,
    template: 'special',
    post: ['palette_snap'],
    vars: { SPECIES: s.desc },
    $note: s.note,
  })
}

// ---------------------------------------------------------------------------
// Knowledge icons — 24 (§9.3). Class C: procedural SVG, never an image model.
// Image models cannot keep 24 icons in a consistent set.
// ---------------------------------------------------------------------------

const KNOWLEDGE: string[] = [
  'chioggia_blood',
  'dove_and_angel',
  'read_the_bora',
  'storm_sense',
  'net_mender',
  'maestros_hands',
  'market_eye',
  'bepis_bank',
  'sponteri_trick',
  'canal_lore',
  'lighten_smart',
  'sole_whisperer',
  'fleet_reader',
  'night_market',
  'tonino_friend',
  'engine_ear',
  'hotel_friend',
  'tourist_tales',
  'careful_accounts',
  'radio_voice',
  'sieve_honesty',
  'bed_reader',
  'doubt',
  'grief',
]

for (const k of KNOWLEDGE) {
  add({
    key: `knowledge.${k}`,
    template: 'icon',
    post: ['svg'],
    $note: 'Procedural SVG from render-svg.ts.',
  })
}

// ---------------------------------------------------------------------------
// Passenger cards — 10 (§9.5)
// ---------------------------------------------------------------------------

const PASSENGERS: { id: string; desc: string; era: EraId }[] = [
  { id: 'seasick_child', desc: 'a pale child of about eight being sick over the rail', era: 'e2' },
  {
    id: 'photographer',
    desc: 'a man in his thirties with a heavy camera, eager, sunburnt',
    era: 'e2',
  },
  {
    id: 'honeymooners',
    desc: 'a young couple in their twenties, plainly dressed, holding hands',
    era: 'e2',
  },
  {
    id: 'german_family',
    desc: 'a family with two children, all in pale summer clothes, camera ready',
    era: 'e2',
  },
  {
    id: 'local_notable',
    desc: 'a town councillor in his sixties, dark suit, an important air',
    era: 'e2',
  },
  {
    id: 'teacher',
    desc: 'a schoolteacher in her thirties, notebook in hand, genuinely interested',
    era: 'e2',
  },
  {
    id: 'singers',
    desc: 'a small choir of six adults, well dressed, bursting to start',
    era: 'e3',
  },
  {
    id: 'old_fisherman',
    desc: 'an old fisherman who emigrated abroad, quiet, watching the water',
    era: 'e3',
  },
  {
    id: 'journalist',
    desc: 'a woman reporter in her thirties, notepad, a professional smile',
    era: 'e3',
  },
  { id: 'priest', desc: 'a visiting priest in his fifties, dog collar, folded hands', era: 'e3' },
]

for (const p of PASSENGERS) {
  add({
    key: `passenger.${p.id}`,
    template: 'passenger',
    era: p.era,
    blocks: [ERA_BLOCK[p.era]],
    vars: { CHAR_DESC: p.desc, PERIOD: 'plain period-correct tourist clothing' },
    post: ['palette_snap', 'era_grade'],
  })
}

// ---------------------------------------------------------------------------
// Event vignettes — scoped to prologue + Era I, which is what M0-M8 needs.
// The rest are declared pending so the gap is visible rather than silent.
// ---------------------------------------------------------------------------

const VIGNETTES: { id: string; era: EraId; desc: string; status?: 'pending' }[] = [
  {
    id: 'prologue.squero_murano',
    era: 'prologue',
    desc: 'the new hull steaming in the cold shed, the master shipwright turning away',
  },
  {
    id: 'prologue.first_note',
    era: 'prologue',
    desc: 'a hand signing a paper on a scarred table, an inkwell, nobody looks up',
  },
  {
    id: 'prologue.chioggia',
    era: 'prologue',
    desc: "a grandmother's hand closing a traveller's fingers around a carved wooden vane",
  },
  {
    id: 'prologue.first_storm',
    era: 'prologue',
    desc: 'a boat under bare canvas in a rising sea, spray over the rail, no faces',
  },
  {
    id: 'prologue.arrival',
    era: 'prologue',
    desc: 'a canal at dusk, a family on the quay, a boat being made fast',
  },
  {
    id: 'e1.arrival_week',
    era: 'e1',
    desc: 'the village on a spring morning, nets out, the church bell, a boy running',
  },
  {
    id: 'e1.first_good_catch',
    era: 'e1',
    desc: 'a counter covered in fish and ice, a scale, a hand slapping coins down',
  },
  {
    id: 'e1.remo_asks_work',
    era: 'e1',
    desc: 'a young man leaning in a quay doorway, cap in his hands, asking',
  },
  {
    id: 'e1.signori',
    era: 'e1',
    desc: 'a smart city family on a quay looking at a fishermen house, a key in a hand',
  },
  {
    id: 'e1.capitaneria_papers',
    era: 'e1',
    desc: 'a harbour office window, papers being passed, a stamp pressed',
  },
  {
    id: 'e1.nonno_last_autumn',
    era: 'e1',
    desc: 'an old man sitting low on the thwart in a heavy sea, holding the sheet',
  },
  {
    id: 'e1.war_relic',
    era: 'e1',
    desc: 'a net coming up heavy in a flat sea, something long and wrong among the fish',
  },
  { id: 'e1.tonino_loan', era: 'e1', desc: 'two boats lying alongside, coins counted into a palm' },
  {
    id: 'e1.sant_apollonia',
    era: 'e1',
    desc: 'a feast day in the square, bunting, a band, a blessing of the boats',
  },
  {
    id: 'e1.haul_out_reminder',
    era: 'e1',
    desc: 'an old shipwright pointing at a dry hull, pitch pot, a ladder in the boat',
  },
  {
    id: 'e1.chioggia_cousins',
    era: 'e1',
    desc: 'two young arrivals standing uncertain at the end of a net-shed street',
  },
  {
    id: 'e1.mistaken_sail',
    era: 'e1',
    desc: 'two boats at anchor with the same painted sail, an argument on the water',
  },
  {
    id: 'e1.blessing_of_boats',
    era: 'e1',
    desc: 'a priest with a sprinkler walking down a line of decorated boats',
  },
  {
    id: 'e1.trattoria_order',
    era: 'e1',
    desc: 'an osteria table with a paper-wrapped crate on it',
  },
  {
    id: 'e1.big_bora_1952',
    era: 'e1',
    desc: 'a hard week on the coast, the whole fleet stayed in, shutters closed',
  },
  {
    id: 'e1.lost_gear_owner',
    era: 'e1',
    desc: 'an old man turning a small brass fitting over in his palm',
  },
  {
    id: 'e1.tonino_leaves',
    era: 'e1',
    desc: 'a boat pulling away to join another, two nets strung between different masts',
  },
  {
    id: 'e1.tonino_reconcile',
    era: 'e1',
    desc: 'two captains hauling the same net again, neither speaking',
  },
  {
    id: 'e1.great_freeze_1956',
    era: 'e1',
    desc: 'a hard frozen village, spars burning in a barrel, ice on the rigging',
  },
  {
    id: 'e1.nina_first_sortie',
    era: 'e1',
    desc: 'a girl of fourteen taking the tiller, a man watching her hands',
  },
  {
    id: 'e1.remo_leaves',
    era: 'e1',
    desc: 'a young man with a case getting onto a bus, someone waving from a window',
  },
  {
    id: 'e1.bepis_back',
    era: 'e1',
    desc: 'a stooped man watching from a quay as a girl hauls a net alone',
  },
  {
    id: 'e2.engine',
    era: 'e2',
    desc: 'an engine being lifted into a boat, a mechanic on the thwarts, watches on the quay',
  },
  {
    id: 'e2.first_tourists',
    era: 'e2',
    desc: 'foreign tourists on the sand at dawn, a fish box carried down to them',
  },
  {
    id: 'e2.hotel_assunta',
    era: 'e2',
    desc: 'a boat with her name over the door of a new hotel, men taking down a mast',
  },
  {
    id: 'e2.photo_postcard',
    era: 'e2',
    desc: 'a photographer setting up a tripod for a painted black boat on a calm canal',
  },
  {
    id: 'e2.mareggiata_1966',
    era: 'e2',
    desc: 'seawater over a town square, a chair overturned, boats against a house',
  },
  {
    id: 'e2.after_the_sea',
    era: 'e2',
    desc: 'neighbours with muckets and brooms, a boat propped in a street',
  },
  {
    id: 'e3.fiberglass_offer',
    era: 'e3',
    desc: 'a smooth white hull shell in a yard, an old wooden boat watching',
  },
  {
    id: 'e3.synthetic_sails',
    era: 'e3',
    desc: 'a new bright sail unrolled, plastic sheen, an old canvas sail folded away',
  },
  {
    id: 'e3.disco_nights',
    era: 'e3',
    desc: 'a lit disco front on a street where the nets used to hang',
  },
  {
    id: 'e3.squero_closed_season',
    era: 'e3',
    desc: 'a boatyard gate closed, a notice, an empty slipway',
  },
  {
    id: 'e3.tonino_sells_hotel',
    era: 'e3',
    desc: 'a hotel reception gaining a new name, a manager with a telephone',
  },
  { id: 'e4.conversion', era: 'e4', desc: 'a dredge crane being bolted to a hull, men in a yard' },
  {
    id: 'e4.first_dredge_day',
    era: 'e4',
    desc: 'a dredge over the side, a sieve of shells on a deck',
  },
  {
    id: 'e4.mucilage',
    era: 'e4',
    desc: 'a slick of green algal slime across a beach, empty sun loungers',
  },
  {
    id: 'e4.last_sortie',
    era: 'e4',
    desc: 'a boat moored in a canal for the last time, a rope coiled, nobody on board',
  },
]

for (const v of VIGNETTES) {
  add({
    key: `vignette.${v.id}`,
    template: 'vignette',
    era: v.era,
    blocks: [ERA_BLOCK[v.era]],
    vars: { SCENE_DESC: v.desc },
    post: ['palette_snap', 'era_grade'],
  })
}

add({
  key: 'vignette.set.eras2to4.remaining',
  template: 'vignette',
  era: 'e2',
  status: 'pending',
  $note: 'M9-M11 scope. The remaining §9.4 events and their vignette art.',
})

// ---------------------------------------------------------------------------
// Scar close-ups — 12 (generic memory vignettes, §10.5)
// ---------------------------------------------------------------------------

const SCAR_CLOSEUPS: { id: string; desc: string }[] = [
  { id: 'hull.minor', desc: 'a shallow dent and a rubbed patch in old planking' },
  { id: 'hull.major', desc: 'a sprung frame showing through a split in the planking' },
  { id: 'hull.grave', desc: 'a great gouge along the keel, the wood splintered open' },
  {
    id: 'hull.repaired_traditional',
    desc: 'a warm new larch patch let into old tarred wood, oakum visible at the seam',
  },
  { id: 'hull.repaired_quick', desc: 'a grey filler patch over a scar, badly faired, brush marks' },
  { id: 'hull.repaired_replaced', desc: 'a whole new plank of brighter wood among old ones' },
  { id: 'sails.minor', desc: 'a small tear in old canvas, running stitches' },
  { id: 'sails.major', desc: 'a sail shredded across a seam, patches of different cloth' },
  { id: 'bow.minor', desc: 'paint loss on a bow panel, the black thinning to grey' },
  { id: 'bow.major', desc: 'a gouge through painted bow art, a bird shape half gone' },
  { id: 'rudder.minor', desc: 'a worn rudder blade at the waterline, scored by sand' },
  { id: 'rudder.major', desc: 'a cracked rudder stock, old timber split along the grain' },
]

for (const s of SCAR_CLOSEUPS) {
  add({
    key: `scar.${s.id}`,
    template: 'scar',
    post: ['palette_snap'],
    vars: { SUBJECT: s.desc },
  })
}

// ---------------------------------------------------------------------------
// Boat layer stack — 61 (§10.4)
// ---------------------------------------------------------------------------

add({
  key: 'boat.base',
  template: 'boat_base',
  post: ['palette_snap'],
  $note: 'Class B base plate. Every other boat layer is cropped or derived from it.',
})

add({
  key: 'boat.wood_variation',
  template: 'boat_base',
  status: 'pending',
  $note: 'Procedural noise, not generated. Layer 2.',
})

const BOW_ART: { id: string; desc: string; wear: string }[] = [
  {
    id: 'dove',
    desc: 'a white dove in flight, wings open, one plain eye',
    wear: 'fresh paint, brush edges still clean',
  },
  {
    id: 'angel',
    desc: 'a small angel playing a pipe, simple robes, downcast eyes',
    wear: 'paint worn thin, the black showing through',
  },
  {
    id: 'dove.worn',
    desc: 'a white dove in flight, wings open, one plain eye',
    wear: 'badly worn, flaking, half the shape lost',
  },
]

for (const b of BOW_ART) {
  add({
    key: `boat.bow_art.${b.id}`,
    template: 'bow_art',
    post: ['palette_snap'],
    vars: { SUBJECT: b.desc, WEAR: b.wear },
    $note:
      "The dove and the angel are fixed by history [H] §2.1 and are the epilogue's first memory.",
  })
}

add({
  key: 'boat.masts',
  template: 'boat_base',
  status: 'pending',
  $note: 'Cropped from boat.base and vectorised. Layer 10.',
})
add({
  key: 'boat.rigging_lines',
  template: 'boat_base',
  status: 'pending',
  $note: 'Vector lines. Layer 11.',
})
add({
  key: 'boat.crew_figures',
  template: 'portrait',
  status: 'pending',
  $note: 'Silhouettes at working scale, not faces. Layer 16.',
})

// 36 scar decals: 3 variants x 3 severities x 4 region types
for (const region of ['hull', 'sail', 'bow', 'rudder'] as const) {
  for (const severity of ['minor', 'major', 'grave'] as const) {
    for (let v = 1; v <= 3; v++) {
      add({
        key: `boat.decal.${region}.${severity}.v${v}`,
        template: 'scar',
        post: ['palette_snap'],
        vars: {
          SUBJECT: `a single ${severity} damage mark on ${region}, isolated, plain background`,
        },
      })
    }
  }
}

// Deterministic repair overlays. The colour IS the narrative: warm wood reads
// as a traditional repair, grey filler as a quick one (§5.7.5).
for (const [id, note] of [
  ['traditional', 'warm wood — a traditional repair, HI unchanged'],
  ['quick', 'grey filler — a quick repair, HI loss'],
  ['replaced', 'a new plank — a replacement, HI loss'],
] as const) {
  add({
    key: `boat.repair.${id}`,
    template: 'scar',
    status: 'pending',
    post: ['palette_snap'],
    vars: { SUBJECT: `an isolated repair overlay: ${note}` },
  })
}

for (const [key, note, post] of [
  ['boat.water_back', 'Layer 0, water behind the hull.', ['palette_snap']],
  ['boat.foam', 'Layer 17, foam and wake.', ['palette_snap']],
  ['boat.paint_wear_mask', 'Layer 6, procedural mask from paint condition.', ['palette_snap']],
  ['boat.deck_hatches', 'Layer 9, changes with refits.', ['palette_snap']],
  ['boat.penelo', 'Layer 13, the heirloom masthead vane.', ['palette_snap']],
  ['boat.engine_exhaust', 'Layer 14, Era II+.', ['palette_snap']],
  ['boat.dredge_frame', 'Layer 15, Era IV.', ['palette_snap']],
  ['boat.sail_foresail', 'Layer 12, procedural MeshPlane per §10.4.', ['svg']],
  ['boat.sail_mainsail', 'Layer 12, procedural MeshPlane per §10.4.', ['svg']],
] as [string, string, AssetSpec['post']][]) {
  add({
    key,
    template: 'scar',
    status: 'pending',
    post,
    $note: note,
  })
}

// The name board is the one piece of text on the boat. It is class C and
// ready today: composited with a real font, never generated (§4.6).
add({
  key: 'boat.name_board',
  template: 'scar',
  post: ['text_composite'],
  $note: 'Layer 8, "TERESINA". Composited with IM Fell English by text-composite.ts.',
})

// ---------------------------------------------------------------------------
// Emit
// ---------------------------------------------------------------------------

const seen = new Set<string>()
for (const a of assets) {
  if (seen.has(a.key)) throw new Error(`Duplicate asset key: ${a.key}`)
  seen.add(a.key)
}

assets.sort((a, b) => a.key.localeCompare(b.key))

const output = {
  version: 1,
  $comment:
    'Generated by tools/art/gen-manifest.ts — edit the generator, not this file. Every asset is class A (generative), B (composite base plate) or C (procedural code). Seeds are derived from the key unless set explicitly, so they can never desync.',
  assets,
}

writeFileSync(PATHS.manifest, JSON.stringify(output, null, 2) + '\n', 'utf8')

const classOf = (a: AssetSpec): string => {
  if (a.template === 'icon') return 'C'
  if (a.template === 'boat_base' || a.template === 'bow_art') return 'B'
  return 'A'
}

const counts = assets.reduce<Record<string, number>>((acc, a) => {
  acc[classOf(a)] = (acc[classOf(a)] ?? 0) + 1
  return acc
}, {})

console.log(`wrote ${PATHS.manifest}`)
console.log(
  `  ${assets.length} assets  (A generative: ${counts.A ?? 0}, B composite: ${counts.B ?? 0}, C procedural: ${counts.C ?? 0})`,
)
console.log(
  `  ${assets.filter((a) => a.status === 'ready').length} ready, ${assets.filter((a) => a.status === 'pending').length} pending`,
)
