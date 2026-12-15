import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  Check,
  ChevronRight,
  Copy,
  ExternalLink,
  Flame,
  Layers,
  Moon,
  Search,
  Shield,
  Skull,
  Sparkles,
  Sword,
  Target,
  User,
  Zap,
} from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';

export interface LoreEntry {
  id: string;
  name: string;
  title: string;
  role: 'hero' | 'ally' | 'nemesis' | 'undead-vampire' | 'elemental' | 'beast-titan';
  roleBadge: string;
  element: 'Earth' | 'Fire' | 'Void' | 'Water' | 'Lightning' | 'Holy' | 'Poison';
  power: number;
  attack: number;
  health: number;
  summary: string;
  realStory: string;
  combatMotivation: string;
  extractZBlueprint: {
    frameStyle: string;
    stage1: string;
    stage2: string;
    stage3: string;
    stage4: string;
    stage5: string;
    stage6: string;
  };
  promptTemplate: string;
}

export const LORE_ENTRIES: LoreEntry[] = [
  {
    id: 'terrabane',
    name: 'Terrabane',
    title: 'The Basalt Sentinel · Level 1: Basalt Initiate',
    role: 'hero',
    roleBadge: 'CENTRAL HERO OF ABYSSAL LEGENDS',
    element: 'Earth',
    power: 12,
    attack: 13,
    health: 86,
    summary:
      'The unyielding protagonist of Abyssal Legends — wielder of the primordial Basalt Warhammer and chosen guardian of Aethelgard.',
    realStory:
      'Born beneath the towering peaks of Mount Basaltion, Terrabane was chosen by the ancient Granite Monolith when the Abyssal Cataclysm tore the world asunder. When necrotic rifts cracked open the tectonic plate, releasing Vesperion’s shadow legions, Terrabane swore the Stone Warden’s eternal vow: to stand as the unbroken shield against the dark. His skin hardens into basalt plate armor under pressure, and his warhammer channels the living weight of the earth mantle.',
    combatMotivation:
      'Terrabane fights to protect mortal life and seal the abyssal fissures. He trusts his brother-in-arms Malakor unconditionally: Terrabane breaks the enemy vanguard, and Malakor incinerates whatever dares threaten his flank.',
    extractZBlueprint: {
      frameStyle:
        'Compact battlefield card frame (BattleCardTile): Earth emblem top-left, gold orb 12 top-right, full-bleed warrior art, sleek bottom bar [13 | Diamond | 86] + "Level 1: Basalt Initiate". No top title banner.',
      stage1: 'Combat Ready Guard: Terrabane stands poised inside the compact stone frame holding his heavy warhammer low, amber earth energy crackling.',
      stage2: 'Monolith Windup: Terrabane heaves the massive stone warhammer overhead; levitating basalt shards and runic circles gather.',
      stage3: '3D Frame Breakout Swing: Terrabane steps forward and swings the stone hammer outside the card border in 3D perspective with a luminous golden arc trail.',
      stage4: 'Earth Impact Slam: The warhammer crashes into the cavern ground beneath the card, detonating deep golden fissures in the floor.',
      stage5: 'Radial Basalt Shockwave: Flying rock shards and an explosive amber dust wave erupt outward in front of the card.',
      stage6: 'Field Stance Settle: Dust settles cleanly as Terrabane returns locked inside the crisp, unbroken compact battlefield frame.',
    },
    promptTemplate:
      'A 6-panel 2x3 animated sprite sheet on a pure solid pitch-black background (#000000) for a fantasy card game action strike called Extract Z Terrabane Basalt Hammer Strike. Terrabane in green-patina basalt plate armor wielding a stone warhammer. CRITICAL: Every panel uses the compact battlefield frame (Earth emblem top-left, orb 12 top-right, bottom bar 13 hammer, diamond, 86 shield, Level 1: Basalt Initiate; NO top name header). 6 panels show: 1) Ready guard in frame 2) Overhead windup with amber runes 3) 3D frame breakout swing outside border with golden arc 4) Hammer slam on ground beneath card 5) Radial earth shockwave 6) Clean settle inside frame.',
  },
  {
    id: 'malakor',
    name: 'Malakor',
    title: 'The Caldera Juggernaut · Level 1: Caldera Brute',
    role: 'ally',
    roleBadge: 'HERO’S LOYAL FRIEND & BROTHER-IN-ARMS',
    element: 'Fire',
    power: 15,
    attack: 17,
    health: 92,
    summary:
      'Terrabane’s closest companion and loyal brother-in-arms — a volcanic berserker who wields twin flaming mauls straight from the core caldera.',
    realStory:
      'Malakor was once the supreme forgemaster of the Deep Caldera. When Vesperion’s void infiltrators ambushed his forge guild to poison the molten magma veins, Malakor dipped his twin war-mauls into the liquid fire core and single-handedly pulverized forty shadow fiends. When Terrabane marched into the burning depths to assist, the two warriors fought back-to-back for three days. Since that hour, Malakor has never left Terrabane’s side, bellowing volcanic laughter into the darkest battles.',
    combatMotivation:
      'Malakor fights for his brotherhood with Terrabane and vengeance against Vesperion’s desecration of the earth. When Terrabane calls, Malakor unleashes the full fury of the volcano.',
    extractZBlueprint: {
      frameStyle:
        'Compact battlefield card frame (BattleCardTile): Crimson fire emblem top-left, red orb 15 top-right, full-bleed berserker art, sleek bottom bar [17 | Pentagon | 92] + "Level 1: Caldera Brute". No top title banner.',
      stage1: 'Caldera Guard Stance: Malakor in dark iron mail and bucket helm holds dual glowing heated magma mauls ready inside the crimson frame.',
      stage2: 'Dual Maul Flame Hoist: Malakor raises both flaming mauls high overhead as volcanic sparks and fiery embers shower down.',
      stage3: '3D Frame Breakout Leap: Malakor surges forward breaking past the crimson card border in 3D perspective, swinging a blazing fire arc outward.',
      stage4: 'Twin Maul Heavy Slam: Both glowing hammerheads smash down into the volcanic floor just beneath the card frame, detonating molten lava cracks.',
      stage5: 'Caldera Eruption Blast: Explosive volcanic fire, flying burning obsidian rock fragments, and bright orange shockwave burst wide.',
      stage6: 'Molten Stance Locked: Volcanic flames subside smoothly into embers as Malakor settles back inside the compact battlefield frame.',
    },
    promptTemplate:
      'A 6-panel 2x3 animated sprite sheet on a pure solid pitch-black background (#000000) for a fantasy card game action strike called Extract Z Malakor Twin-Maul Caldera Strike. Malakor in dark iron chainmail with executioner bucket helm wielding two glowing fiery magma mauls. CRITICAL: Every panel uses the compact battlefield frame (Fire emblem top-left, red orb 15 top-right, bottom bar 17 flame, pentagon, 92 shield, Level 1: Caldera Brute; NO top name header). 6 panels show: 1) Molten guard in frame 2) Dual maul flame hoist 3) 3D frame breakout leap with crescent fire arc 4) Twin hammer ground slam 5) Explosive caldera shockwave 6) Clean settle inside frame.',
  },
  {
    id: 'vesperion',
    name: 'Vesperion',
    title: 'Lord of the Abyssal Void · Supreme Nemesis',
    role: 'nemesis',
    roleBadge: 'THE OVERARCHING EVIL & GAME ANTAGONIST',
    element: 'Void',
    power: 25,
    attack: 28,
    health: 120,
    summary:
      'The supreme villain and architect of the Abyssal Cataclysm — a sovereign dark tyrant seeking to drown Aethelgard in eternal shadow.',
    realStory:
      'Centuries ago, Vesperion was the highest archivist of the High Arcane Council. Obsessed with achieving eternal dominion beyond mortal decay, he shattered the cosmic seal beneath the ocean abyss and drank directly from the primordial Void. Now transformed into a terrifying sovereign of necrotic darkness, Vesperion commands legions of shadow fiends, undead titans, and blood-sucking horrors from the Obsidian Spire. He seeks to extinguish the sun, shatter mortal souls into dark fuel, and rewrite reality as a dead void.',
    combatMotivation:
      'Vesperion views Terrabane as the sole obstacle preventing his void expansion; Terrabane’s basalt shield has deflected Vesperion’s dark death rays twice. Vesperion’s greatest dark desire is to corrupt Terrabane into a hollow dark vanguard and extinguish Malakor’s hearth fire.',
    extractZBlueprint: {
      frameStyle:
        'Compact battlefield card frame (BattleCardTile): Violet void vortex emblem top-left, pulsing purple void orb 25 top-right, full-bleed shadow tyrant art, sleek bottom bar [28 | Hexagon | 120] + "Arch-Nemesis: Void Tyrant". No top title banner.',
      stage1: 'Void Sovereign Poise: Vesperion hovers inside the obsidian card frame crowned with void horns, violet dark tendrils wafting from his claws.',
      stage2: 'Necrotic Sigil Conjuration: Violet occult runes ignite around his levitating form as dark matter coalesces in his palms.',
      stage3: '3D Frame Breakout Thrust: Vesperion surges forward past the card border in 3D space, launching a spiraling void singularity orb forward.',
      stage4: 'Cosmic Singularity Detonation: The void orb crashes into the battlefield floor below the card, crushing stone into a black hole depression.',
      stage5: 'Spectral Void Cataclysm: Screaming ghostly skulls, violet plasma lightning, and dark antimatter shockwaves burst forward.',
      stage6: 'Shadow Sovereign Settle: Dark mist folds inward like wings as Vesperion levitates smoothly back inside the compact obsidian frame.',
    },
    promptTemplate:
      'A 6-panel 2x3 animated sprite sheet on a pure solid pitch-black background (#000000) for a fantasy card game action strike called Extract Z Vesperion Void Cataclysm. Vesperion, a tall dark-armored void sorcerer crowned with jagged horns and a tattered shadow cloak. CRITICAL: Compact battlefield frame (Void emblem top-left, purple orb 25 top-right, bottom bar 28, hexagon, 120; NO top name header). 6 panels show: 1) Sovereign levitation 2) Necrotic sigil conjuration 3) 3D frame breakout void orb thrust 4) Singularity impact crushing ground 5) Spectral purple shockwave with skulls 6) Smooth settle back into frame.',
  },
  {
    id: 'vampire-bloodcaller',
    name: 'Crimson Bloodcaller',
    title: 'Vampire of the Dark · Blood Cult Sovereign',
    role: 'undead-vampire',
    roleBadge: 'BLOOD-THIRSTY CREATURE OF THE DARK',
    element: 'Void',
    power: 14,
    attack: 16,
    health: 78,
    summary:
      'A nocturnal vampire lurking in the pitch-black catacombs beneath Aethelgard, driven by an insatiable hunger for warm mortal blood.',
    realStory:
      'In the sunken crypts where sunlight has never reached, the Crimson Bloodcaller presides over the Feast of Shadows. Cursed with eternal night and blood thirst, he hunts warriors who stray into the deep caverns. When he senses a pulse, his aristocratic silhouette dissolves into a swarm of crimson bats before materializing with razor fangs and blood-leech talons. He drains the vitality of his victims to fuel dark sanguinary curses.',
    combatMotivation:
      'The vampire wants mortal blood above all else — each strike drains health directly into his own veins, making him deadlier as the duel stretches on.',
    extractZBlueprint: {
      frameStyle:
        'Compact battlefield card frame (BattleCardTile): Crimson bat-skull emblem top-left, blood orb 14 top-right, aristocratic vampire art, sleek bottom bar [16 | Diamond | 78] + "Level 1: Nightstalker".',
      stage1: 'Shadowed Poise: Aristocratic vampire stands with glowing red eyes inside the dark iron frame, cloak wrapped like folded bat wings.',
      stage2: 'Sanguine Awakening: Cloak whips wide, razor fangs bared, red blood mist and bat silhouettes swirling around the frame.',
      stage3: '3D Frame Breakout Pounce: Vampire leaps directly out of the card toward the camera in 3D with extended blood-soaked talons.',
      stage4: 'Blood-Drain Siphon Bite: Talons and fangs latch onto the ground target below the card, siphoning bright scarlet lifeforce ribbons.',
      stage5: 'Sanguine Mist Explosion: A violent scarlet blood shockwave and fluttering shadow bats explode laterally across the battlefield.',
      stage6: 'Aristocratic Return: The vampire wipes his mouth and folds his cloak back cleanly inside the compact battlefield frame.',
    },
    promptTemplate:
      'A 6-panel 2x3 animated sprite sheet on a pure solid pitch-black background (#000000) for a fantasy card game action strike called Extract Z Vampire Bloodcaller Siphon. Elegant gothic vampire in dark crimson velvet coat with glowing red eyes and razor fangs. CRITICAL: Compact battlefield frame (blood emblem top-left, orb 14 top-right, bottom bar 16, diamond, 78; NO top name header). 6 panels show: 1) Shadowed poise in frame 2) Bat cloak whip with red mist 3) 3D frame breakout pounce 4) Blood drain bite below card 5) Sanguine shockwave with bats 6) Settle back into aristocratic stance.',
  },
  {
    id: 'ironclad-warrior',
    name: 'Ironclad Warrior',
    title: 'The Mountain Bastion · Heavy Vanguard',
    role: 'elemental',
    roleBadge: 'DWARVEN CITADEL GUARDIAN',
    element: 'Earth',
    power: 9,
    attack: 14,
    health: 68,
    summary:
      'Dwarven fortress guardian encased in forged gromril plate, anchoring the battle lines with colossal tower shields.',
    realStory:
      'Veterans of the Iron Redoubt, the Ironclad Warriors were trained to hold subterranean chokepoints against endless swarms of abyssal horrors. Their armor is bolted directly to their framework, making them walking siege towers.',
    combatMotivation:
      'Unstoppable frontline defense — slamming heavy tower shields forward to stun enemies and shield allies from deadly attacks.',
    extractZBlueprint: {
      frameStyle:
        'Compact battlefield card frame: Earth emblem top-left, blue orb 9 top-right, bottom bar [14 | Shield | 68] + "Level 1: Heavy Vanguard".',
      stage1: 'Shield Plant: Heavy tower shield planted into the stone floor, war hammer held in reserve.',
      stage2: 'Bash Windup: Reversing grip, he pulls the heavy spiked shield back with grinding iron sparks.',
      stage3: '3D Frame Breakout Rush: Charges forward breaking outside the card border in 3D with a heavy iron surge.',
      stage4: 'Fortress Shield Slam: Smashes the shield directly downward into the ground, creating stone splinter craters.',
      stage5: 'Tremor Shockwave: A wide concussive earth shockwave and flying iron rivets erupt forward.',
      stage6: 'Bastion Locked: Sits firmly back behind his tower shield inside the compact frame.',
    },
    promptTemplate:
      'A 6-panel 2x3 animated sprite sheet on pure black (#000000) for Extract Z Ironclad Shield Slam. Heavy dwarven armored warrior with giant tower shield. Compact battlefield frame (Earth emblem top-left, orb 9 top-right, bottom bar 14, shield, 68). 6 panels show shield plant, windup, 3D breakout rush, shield slam, tremor shockwave, and bastion lock.',
  },
  {
    id: 'emberfang-warrior',
    name: 'Emberfang Flameblade',
    title: 'Drake Knight · Dragonheart Vanguard',
    role: 'elemental',
    roleBadge: 'DRAGONHEART KNIGHT',
    element: 'Fire',
    power: 8,
    attack: 13,
    health: 65,
    summary:
      'Dragon-blooded knight wielding curved drake scimitars ignited with internal dragonfire.',
    realStory:
      'Initiated into the Order of the Emberfang atop active volcanic peaks, these warriors consume sacred magma drafts to infuse their blood with dragon essence.',
    combatMotivation:
      'Blistering melee speed — unleashing sweeping fire slashes that ignite targets with burning damage over time.',
    extractZBlueprint: {
      frameStyle:
        'Compact battlefield card frame: Fire emblem top-left, gold orb 8 top-right, bottom bar [13 | Diamond | 65] + "Level 1: Flameblade".',
      stage1: 'Curved Blade Ready: Emberfang holds curved blade low, blade glowing dull crimson.',
      stage2: 'Dragon Breath Flare: Ignites blade into bright blazing flame, sparks curling overhead.',
      stage3: '3D Frame Breakout Leap: Leaps forward slicing outward past the card border in 3D.',
      stage4: 'Molten Cleave Strike: Slices across the target zone below the card with a blazing arc.',
      stage5: 'Firestorm Wave: Explosive fan-shaped flame wave and flying fire embers burst forward.',
      stage6: 'Sheathe Return: Slips smoothly back into fighting stance inside the compact frame.',
    },
    promptTemplate:
      'A 6-panel 2x3 animated sprite sheet on pure black (#000000) for Extract Z Emberfang Fire Cleave. Dragon-armored warrior with glowing curved scimitar. Compact battlefield frame (Fire emblem top-left, orb 8 top-right, bottom bar 13, diamond, 65). 6 panels show ready stance, ignition, 3D breakout leap, molten cleave, firestorm wave, and sheathe return.',
  },
  {
    id: 'frostveil-glacial',
    name: 'Frostveil Glacial Warden',
    title: 'The Frozen Spire · Ice Arch-Mage',
    role: 'elemental',
    roleBadge: 'SUB-ZERO CRYO-GUARDIAN',
    element: 'Water',
    power: 11,
    attack: 12,
    health: 80,
    summary:
      'Cryo-sorceress from the northern spires who seals void fissures with impenetrable permafrost glaciers.',
    realStory:
      'When Vesperion tried to melt the Northern Caps to flood the mortal realms, the Frostveil maidens channeled the absolute zero of the stars, freezing the void waters into diamond-hard ice.',
    combatMotivation:
      'Freezing crowd control — halting enemy attacks in their tracks with sub-zero ice pillars and crystalline shockwaves.',
    extractZBlueprint: {
      frameStyle:
        'Compact battlefield card frame: Ice snowflake emblem top-left, cyan orb 11 top-right, bottom bar [12 | Diamond | 80] + "Level 1: Glacial Warden".',
      stage1: 'Frost Glyph Hover: Glacial warden holds crystalline staff, frost runes swirling.',
      stage2: 'Ice Shard Gathering: Raises staff as giant sharp icicles form in the air around the frame.',
      stage3: '3D Frame Breakout Thrust: Lunges forward projecting ice spears outside the border in 3D.',
      stage4: 'Glacial Floor Impact: Staff strikes the ground, freezing terrain into glowing frost fissures.',
      stage5: 'Blizzard Nova Eruption: Massive radial burst of snow, ice spikes, and cyan frost mist.',
      stage6: 'Cryo Stance Restored: Frost mist clears as she settles back inside the compact frame.',
    },
    promptTemplate:
      'A 6-panel 2x3 animated sprite sheet on pure black (#000000) for Extract Z Frostveil Glacial Nova. Ice mage in frosted robes with crystal staff. Compact battlefield frame (Ice emblem top-left, cyan orb 11 top-right, bottom bar 12, diamond, 80). 6 panels show frost glyph, icicle gather, 3D breakout thrust, floor impact, blizzard nova, and cryo stance settle.',
  },
  {
    id: 'voltreaver-storm',
    name: 'Voltreaver Stormcaller',
    title: 'Tempest Assassin · Lightning Vanguard',
    role: 'elemental',
    roleBadge: 'HIGH-VOLTAGE TEMPEST BLADE',
    element: 'Lightning',
    power: 10,
    attack: 15,
    health: 72,
    summary:
      'Dual-dagger tempest blade who moves faster than sound, striking like a focused lightning bolt.',
    realStory:
      'The Voltreavers live on the electrified ridges of the Thunder Peaks, capturing lightning coils in superconducting daggers to strike with the speed of light.',
    combatMotivation:
      'Supersonic burst damage — darting across enemy ranks to inflict critical electrical overcharge.',
    extractZBlueprint: {
      frameStyle:
        'Compact battlefield card frame: Lightning bolt emblem top-left, yellow orb 10 top-right, bottom bar [15 | Lightning | 72] + "Level 1: Stormcaller".',
      stage1: 'Static Ready: Holds dual thunder daggers, blue-gold sparks jumping between knuckles.',
      stage2: 'Volt Overcharge: Daggers discharge blinding lightning arcs crackling beyond the border.',
      stage3: '3D Frame Breakout Flash: Blinks forward outside the card border in a zig-zag lightning trail in 3D.',
      stage4: 'Thunderbolt X-Slash: Crosses daggers in a high-impact slash striking the floor below.',
      stage5: 'Electrical Discharge Burst: Blinding radial lightning storm and plasma sparks erupt outward.',
      stage6: 'Static Reset: Dissipates into sparks and locks back inside the compact frame.',
    },
    promptTemplate:
      'A 6-panel 2x3 animated sprite sheet on pure black (#000000) for Extract Z Voltreaver Lightning Dash. Dual-dagger lightning rogue in storm mail. Compact battlefield frame (Lightning emblem top-left, yellow orb 10 top-right, bottom bar 15, lightning, 72). 6 panels show static ready, overcharge, 3D lightning breakout, thunderbolt x-slash, electrical burst, and static reset.',
  },
  {
    id: 'shadow-fiend',
    name: 'Shadow Fiend',
    title: 'Phantom of the Rift · Void Stalker',
    role: 'nemesis',
    roleBadge: 'ABYSSAL HORROR MINION',
    element: 'Void',
    power: 10,
    attack: 16,
    health: 60,
    summary:
      'Amorphous nightmare born from Vesperion’s deepest whispers, phasing through walls to rend mortal flesh.',
    realStory:
      'Spawned from the soul remnants discarded in the abyssal pits, shadow fiends possess no physical skeleton — only razor shadows that slice on contact.',
    combatMotivation:
      'Terror and life-siphoning — ambushing backline casters from shadow portals before vanishing.',
    extractZBlueprint: {
      frameStyle:
        'Compact battlefield card frame: Shadow skull emblem top-left, purple orb 10 top-right, bottom bar [16 | Hexagon | 60] + "Level 1: Shadow Fiend".',
      stage1: 'Smoke Concealment: Slender shadowy horror crouches in dense black-purple mist.',
      stage2: 'Phantom Claws Extended: Dark claws stretch outward, red pin-prick eyes flashing.',
      stage3: '3D Frame Breakout Pounce: Slithers forward past the frame edges in 3D shadowy tendrils.',
      stage4: 'Shadow Rake Slam: Claws rip through the target area below the card in deep void gashes.',
      stage5: 'Dark Miasma Shockwave: A rolling wave of dark purple smoke and spectral wails expands wide.',
      stage6: 'Smoke Recoil: Shadow collapses back into the compact frame and resumes waiting.',
    },
    promptTemplate:
      'A 6-panel 2x3 animated sprite sheet on pure black (#000000) for Extract Z Shadow Fiend Pounce. Ethereal shadow monster with purple smoky aura and glowing red eyes. Compact battlefield frame (Skull emblem top-left, purple orb 10 top-right, bottom bar 16, hexagon, 60). 6 panels show smoke crouch, claw extend, 3D breakout pounce, shadow rake slam, dark miasma wave, and smoke recoil.',
  },
  {
    id: 'solar-valkyrie',
    name: 'Solar Valkyrie',
    title: 'Dawn’s Vengeance · Celestial Spear',
    role: 'elemental',
    roleBadge: 'CELESTIAL SUN CHAMPION',
    element: 'Holy',
    power: 16,
    attack: 18,
    health: 85,
    summary:
      'Winged celestial warrior from the Sun Citadel swooping from the upper stratosphere with blinding dawn-spears.',
    realStory:
      'When the Abyssal Void eclipsed the northern sky, the Solar Valkyries descended like falling stars, burning away the necrotic miasma with pure solar fire.',
    combatMotivation:
      'Purging darkness with unyielding radiant beams and sun-spear thrusts.',
    extractZBlueprint: {
      frameStyle:
        'Compact battlefield card frame: Sun emblem top-left, radiant gold orb 16 top-right, bottom bar [18 | Sun | 85] + "Level 1: Solar Valkyrie".',
      stage1: 'Golden Wing Stance: Valkyrie hovers with golden wings folded, spear tip pointing down.',
      stage2: 'Solar Ignition: Wings spread wide, spear blade igniting with blinding daylight brilliance.',
      stage3: '3D Frame Breakout Dive: Swoops forward outside the card border in 3D with radiant feather trails.',
      stage4: 'Dawn Spear Impact: Drives spear head down into the earth, detonating holy light rays.',
      stage5: 'Sunburst Nova: Explosive radial sunburst and golden angelic feathers burst outward.',
      stage6: 'Hover Settle: Ascends smoothly back inside the compact golden frame.',
    },
    promptTemplate:
      'A 6-panel 2x3 animated sprite sheet on pure black (#000000) for Extract Z Solar Valkyrie Spear Dive. Winged celestial warrior in gold armor with blazing sun spear. Compact battlefield frame (Sun emblem top-left, gold orb 16 top-right, bottom bar 18, sun, 85). 6 panels show golden wing stance, solar ignition, 3D breakout dive, dawn spear impact, sunburst nova, and hover settle.',
  },
  {
    id: 'abyssal-titan',
    name: 'Abyssal Titan',
    title: 'Colossus of the Deep · Monolith Behemoth',
    role: 'beast-titan',
    roleBadge: 'PRIMORDIAL COLOSSUS',
    element: 'Earth',
    power: 18,
    attack: 20,
    health: 110,
    summary:
      'A tectonic behemoth awakened from the seabed trench, crushing entire armies beneath granite fists.',
    realStory:
      'Chained during the First Age beneath the abyssal plate, the titan’s slumber was broken when Vesperion split the bedrock. Now he wanders the battlefield like a walking mountain.',
    combatMotivation:
      'Raw, unmitigated crushing force — flattening anything in its path with tectonic shockwaves.',
    extractZBlueprint: {
      frameStyle:
        'Compact battlefield card frame: Titan fist emblem top-left, stone orb 18 top-right, bottom bar [20 | Shield | 110] + "Level 1: Colossus".',
      stage1: 'Mountain Guard: Colossal stone giant hunches forward with mossy shoulders.',
      stage2: 'Megaton Windup: Heaves giant stone fist back over his shoulder with groaning tectonic rocks.',
      stage3: '3D Frame Breakout Slam: Steps forward smashing fist outside the card frame in 3D.',
      stage4: 'Tectonic Crater Strike: Fist smashes into the floor below the card, shattering massive boulders.',
      stage5: 'Earthquake Shockwave: Giant flying rock slabs and dusty earth fissures explode outward.',
      stage6: 'Colossus Settle: Stone giant straightens up and locks back inside the compact frame.',
    },
    promptTemplate:
      'A 6-panel 2x3 animated sprite sheet on pure black (#000000) for Extract Z Abyssal Titan Fist Slam. Giant rocky stone titan with mossy boulders. Compact battlefield frame (Titan emblem top-left, stone orb 18 top-right, bottom bar 20, shield, 110). 6 panels show mountain guard, megaton windup, 3D breakout slam, crater strike, earthquake shockwave, and colossus settle.',
  },
  {
    id: 'arachnea-crypt',
    name: 'Arachnea',
    title: 'Crypt Weaver · Eight-Eyed Horror',
    role: 'beast-titan',
    roleBadge: 'SUBTERRANEAN BROOD MOTHER',
    element: 'Poison',
    power: 11,
    attack: 14,
    health: 74,
    summary:
      'Eight-legged crypt matriarch weaving neurotoxic silk traps across ancient subterranean tombs.',
    realStory:
      'Dwelling in the forgotten ossuaries below the capital, Arachnea feeds on the corpses left by the war. She binds intruders in unbreakable web cocoons before injecting digestive acid.',
    combatMotivation:
      'Web-tether immobilizations and fatal neurotoxic venom bites.',
    extractZBlueprint: {
      frameStyle:
        'Compact battlefield card frame: Spider emblem top-left, green orb 11 top-right, bottom bar [14 | Diamond | 74] + "Level 1: Crypt Weaver".',
      stage1: 'Web Crouch: Giant chitinous spider crouches on silk strands inside the dark frame.',
      stage2: 'Venom Fangs Drip: Rears up on front legs, green acidic venom dripping from chelicerae.',
      stage3: '3D Frame Breakout Pounce: Launches forward outside the card border in 3D with silk tethers.',
      stage4: 'Toxic Fang Bite: Drives venomous fangs down into the target zone below the card.',
      stage5: 'Acid Pool Eruption: A splashing ring of neon green acidic venom and sticky webs expands.',
      stage6: 'Chitin Reset: Scuttles smoothly back inside the compact frame onto her web.',
    },
    promptTemplate:
      'A 6-panel 2x3 animated sprite sheet on pure black (#000000) for Extract Z Arachnea Venom Pounce. Giant black-and-green armored crypt spider with glowing red eyes. Compact battlefield frame (Spider emblem top-left, green orb 11 top-right, bottom bar 14, diamond, 74). 6 panels show web crouch, venom drip, 3D breakout pounce, toxic fang bite, acid pool eruption, and chitin reset.',
  },
];

interface StoryAndExtractZCodexProps {
  onNavigateToArtForge?: (subTab: 'abilities-animations' | 'card-forge' | 'movie') => void;
}

export const StoryAndExtractZCodex: React.FC<StoryAndExtractZCodexProps> = ({
  onNavigateToArtForge,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedRoleFilter, setSelectedRoleFilter] = useState<string>('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [activeLoreModalId, setActiveLoreModalId] = useState<string | null>('terrabane');

  const filteredEntries = useMemo(() => {
    return LORE_ENTRIES.filter((entry) => {
      const matchRole =
        selectedRoleFilter === 'all'
          ? true
          : selectedRoleFilter === 'triad'
          ? entry.role === 'hero' || entry.role === 'ally' || entry.role === 'nemesis'
          : entry.role === selectedRoleFilter;
      const q = searchQuery.trim().toLowerCase();
      const matchSearch =
        !q ||
        entry.name.toLowerCase().includes(q) ||
        entry.title.toLowerCase().includes(q) ||
        entry.realStory.toLowerCase().includes(q) ||
        entry.element.toLowerCase().includes(q) ||
        entry.roleBadge.toLowerCase().includes(q);
      return matchRole && matchSearch;
    });
  }, [searchQuery, selectedRoleFilter]);

  const activeModalEntry = useMemo(
    () => LORE_ENTRIES.find((e) => e.id === activeLoreModalId) ?? LORE_ENTRIES[0],
    [activeLoreModalId]
  );

  const handleCopyPrompt = (entry: LoreEntry) => {
    soundEngine.playClick();
    if (navigator?.clipboard?.writeText) {
      navigator.clipboard.writeText(entry.promptTemplate);
    }
    setCopiedId(entry.id);
    setTimeout(() => setCopiedId((curr) => (curr === entry.id ? null : curr)), 2200);
  };

  return (
    <div className="space-y-8">
      {/* ================= HERO HEADER ================= */}
      <div className="fantasy-panel rounded-xl p-6 border border-amber-500/50 bg-gradient-to-r from-[#1c1209] via-[#2a1b0e] to-[#140e0a] shadow-[0_12px_36px_rgba(0,0,0,0.8)] space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-amber-500/30 to-orange-700/20 border-2 border-amber-400/60 flex items-center justify-center text-amber-300 shadow-[0_0_16px_rgba(251,191,36,0.25)]">
              <BookOpen className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded text-[10px] font-display font-extrabold tracking-wider uppercase bg-amber-500/25 border border-amber-400/50 text-amber-200">
                  World Lore &amp; Extract Z Standard
                </span>
                <span className="px-2 py-0.5 rounded text-[10px] font-display font-bold uppercase bg-emerald-950/60 border border-emerald-500/40 text-emerald-300">
                  Ready For Sheet Generation
                </span>
              </div>
              <h1 className="font-display text-xl sm:text-2xl font-bold tracking-wider text-[#f8dda4] mt-1">
                LORE OF AETHELGARD &amp; EXTRACT Z ACTION CODEX
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {onNavigateToArtForge && (
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  onNavigateToArtForge('abilities-animations');
                }}
                className="btn-bronze-gold px-3.5 py-2 rounded-lg font-display text-xs font-bold tracking-wider flex items-center gap-1.5 cursor-pointer shadow"
              >
                <Zap className="w-3.5 h-3.5" /> Action Studio
              </button>
            )}
          </div>
        </div>

        <p className="text-xs sm:text-sm text-[#d8c7ad] leading-relaxed max-w-4xl">
          The living chronicles of <strong>Abyssal Legends</strong>: follow{' '}
          <strong className="text-amber-200">Terrabane</strong> the central hero, his loyal
          brother-in-arms <strong className="text-orange-300">Malakor</strong>, and the overarching
          arch-nemesis <strong className="text-purple-300">Vesperion</strong>. Below each entry is the{' '}
          <strong className="text-emerald-300">Fast Extract Z Blueprint</strong> — pre-configured
          battlefield-frame motion specs and 1-click copyable prompts so future card sheets can be
          generated with zero guesswork!
        </p>

        {/* 3 Golden Standard Callouts */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
          <div className="p-3 rounded-lg bg-[#110d0a] border border-[#503b26] flex items-start gap-2.5">
            <Shield className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
            <div>
              <div className="text-[11px] font-display font-bold text-amber-200">
                1. BATTLEFIELD FRAME ONLY
              </div>
              <p className="text-[10px] text-[#b3a38d] leading-snug mt-0.5">
                No hand preview headers. Compact frame with top-left emblem, power orb, and bottom stats.
              </p>
            </div>
          </div>

          <div className="p-3 rounded-lg bg-[#110d0a] border border-[#503b26] flex items-start gap-2.5">
            <Sword className="w-4 h-4 text-orange-400 shrink-0 mt-0.5" />
            <div>
              <div className="text-[11px] font-display font-bold text-orange-200">
                2. 3D BREAKOUT &amp; RETURN
              </div>
              <p className="text-[10px] text-[#b3a38d] leading-snug mt-0.5">
                Weapons, sparks, and character lunge OUTSIDE borders, then settle cleanly onto the board.
              </p>
            </div>
          </div>

          <div className="p-3 rounded-lg bg-[#110d0a] border border-[#503b26] flex items-start gap-2.5">
            <Sparkles className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            <div>
              <div className="text-[11px] font-display font-bold text-emerald-200">
                3. PURE BLACK #000000
              </div>
              <p className="text-[10px] text-[#b3a38d] leading-snug mt-0.5">
                Edge-flooded alpha cutout with feathering yields lossless 60fps WebP without boxy seams.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* ================= THE TRIAD SPOTLIGHT ================= */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-amber-400" />
            <h2 className="font-display text-base sm:text-lg font-bold tracking-wider text-[#f5d28c]">
              THE EPIC TRIAD: HERO, BROTHER-IN-ARMS &amp; ARCH-NEMESIS
            </h2>
          </div>
          <span className="text-[10px] font-display font-bold text-[#a9987e] uppercase">
            Core Story Arc
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {/* Terrabane Card */}
          <div className="fantasy-panel rounded-xl p-5 border-2 border-amber-500/60 bg-gradient-to-b from-[#1b140d] to-[#120e0a] space-y-3.5 flex flex-col justify-between shadow-[0_8px_24px_rgba(0,0,0,0.6)]">
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="px-2 py-0.5 rounded text-[9.5px] font-display font-extrabold uppercase bg-amber-500/25 border border-amber-400/50 text-amber-200">
                  THE HERO
                </span>
                <span className="text-[10px] font-display font-bold text-amber-300">
                  Power 12 · Earth
                </span>
              </div>
              <h3 className="font-display text-base font-bold text-[#f5cf87] tracking-wider">
                TERRABANE · BASALT SENTINEL
              </h3>
              <p className="text-[11.5px] text-[#c9b79f] leading-relaxed">
                Chosen by the Granite Monolith. Skin hardens into living basalt plate armor to repel
                void corruption. Wields the runic warhammer that grounds abyssal cataclysms.
              </p>
              <div className="p-2.5 rounded bg-[#0d0a08] border border-amber-500/30 text-[10.5px] text-[#e0d3be] italic">
                &ldquo;Though fire and stone are rivals, Malakor is my brother. I break the line, he
                scatters the ashes.&rdquo;
              </div>
            </div>

            <div className="pt-2 border-t border-[#413120] flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  setActiveLoreModalId('terrabane');
                }}
                className="btn-bronze-stone px-3 py-1.5 rounded text-[11px] font-display font-bold text-amber-100 flex items-center gap-1 cursor-pointer"
              >
                View Full Codex <ChevronRight className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => handleCopyPrompt(LORE_ENTRIES[0])}
                className="btn-bronze-gold px-3 py-1.5 rounded text-[11px] font-display font-bold tracking-wider flex items-center gap-1 cursor-pointer"
              >
                {copiedId === 'terrabane' ? <Check className="w-3.5 h-3.5 text-emerald-300" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedId === 'terrabane' ? 'Copied!' : 'Copy Prompt'}
              </button>
            </div>
          </div>

          {/* Malakor Card */}
          <div className="fantasy-panel rounded-xl p-5 border-2 border-orange-500/60 bg-gradient-to-b from-[#1f120c] to-[#140c07] space-y-3.5 flex flex-col justify-between shadow-[0_8px_24px_rgba(0,0,0,0.6)]">
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="px-2 py-0.5 rounded text-[9.5px] font-display font-extrabold uppercase bg-orange-500/25 border border-orange-400/50 text-orange-200">
                  LOYAL BROTHER
                </span>
                <span className="text-[10px] font-display font-bold text-orange-300">
                  Power 15 · Fire
                </span>
              </div>
              <h3 className="font-display text-base font-bold text-[#f5cf87] tracking-wider">
                MALAKOR · CALDERA BRUTE
              </h3>
              <p className="text-[11.5px] text-[#c9b79f] leading-relaxed">
                Deep Caldera forgemaster who dipped twin mauls directly into core magma. Bellows
                laughter amidst hellfire, guarding Terrabane’s flanks with explosive shockwaves.
              </p>
              <div className="p-2.5 rounded bg-[#0d0a08] border border-orange-500/30 text-[10.5px] text-[#e0d3be] italic">
                &ldquo;Let the void demons come! My hammers are hungry and the caldera never sleeps!&rdquo;
              </div>
            </div>

            <div className="pt-2 border-t border-[#413120] flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  setActiveLoreModalId('malakor');
                }}
                className="btn-bronze-stone px-3 py-1.5 rounded text-[11px] font-display font-bold text-amber-100 flex items-center gap-1 cursor-pointer"
              >
                View Full Codex <ChevronRight className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => handleCopyPrompt(LORE_ENTRIES[1])}
                className="btn-bronze-gold px-3 py-1.5 rounded text-[11px] font-display font-bold tracking-wider flex items-center gap-1 cursor-pointer"
              >
                {copiedId === 'malakor' ? <Check className="w-3.5 h-3.5 text-emerald-300" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedId === 'malakor' ? 'Copied!' : 'Copy Prompt'}
              </button>
            </div>
          </div>

          {/* Vesperion Card */}
          <div className="fantasy-panel rounded-xl p-5 border-2 border-purple-500/60 bg-gradient-to-b from-[#1a101f] to-[#100914] space-y-3.5 flex flex-col justify-between shadow-[0_8px_24px_rgba(0,0,0,0.6)]">
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="px-2 py-0.5 rounded text-[9.5px] font-display font-extrabold uppercase bg-purple-500/25 border border-purple-400/50 text-purple-200">
                  ARCH-NEMESIS
                </span>
                <span className="text-[10px] font-display font-bold text-purple-300">
                  Power 25 · Void
                </span>
              </div>
              <h3 className="font-display text-base font-bold text-[#f5cf87] tracking-wider">
                VESPERION · VOID TYRANT
              </h3>
              <p className="text-[11.5px] text-[#c9b79f] leading-relaxed">
                Ancient archivist who drank from the cosmic void. Seeks to blot out sunlight, harvest
                mortal lifeforce into dark soul-fuel, and drown Aethelgard in dead space.
              </p>
              <div className="p-2.5 rounded bg-[#0d0a08] border border-purple-500/30 text-[10.5px] text-[#e0d3be] italic">
                &ldquo;Stone shatters, fire dies to ash. Only the void is eternal, little sentinel.&rdquo;
              </div>
            </div>

            <div className="pt-2 border-t border-[#413120] flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  setActiveLoreModalId('vesperion');
                }}
                className="btn-bronze-stone px-3 py-1.5 rounded text-[11px] font-display font-bold text-amber-100 flex items-center gap-1 cursor-pointer"
              >
                View Full Codex <ChevronRight className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => handleCopyPrompt(LORE_ENTRIES[2])}
                className="btn-bronze-gold px-3 py-1.5 rounded text-[11px] font-display font-bold tracking-wider flex items-center gap-1 cursor-pointer"
              >
                {copiedId === 'vesperion' ? <Check className="w-3.5 h-3.5 text-emerald-300" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedId === 'vesperion' ? 'Copied!' : 'Copy Prompt'}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* ================= SEARCH & FACTION FILTER ================= */}
      <div className="fantasy-panel rounded-xl p-4 space-y-3 border border-[#4d3824]">
        <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-amber-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Fast extract search (e.g. vampire, blood, hammer, void)..."
              className="w-full pl-9 pr-3 py-2 rounded-lg bg-[#0e0b09] border border-[#5a422a] text-xs text-amber-100 placeholder-[#8a7b66] focus:outline-none focus:border-amber-400"
            />
          </div>

          <div className="flex flex-wrap gap-1.5">
            {[
              { id: 'all', label: 'All Characters' },
              { id: 'triad', label: 'Core Triad' },
              { id: 'undead-vampire', label: 'Vampires & Blood' },
              { id: 'elemental', label: 'Elemental Wardens' },
              { id: 'nemesis', label: 'Void Legion' },
              { id: 'beast-titan', label: 'Titans & Beasts' },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  setSelectedRoleFilter(f.id);
                }}
                className={`px-3 py-1.5 rounded-md font-display text-[11px] font-bold tracking-wider cursor-pointer transition-all border ${
                  selectedRoleFilter === f.id
                    ? 'btn-bronze-gold text-amber-100 border-amber-400 shadow'
                    : 'bg-[#15110e] text-[#a9987e] border-[#443220] hover:text-[#d4c3aa]'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* ================= FAST EXTRACT CHARACTER ARCHIVES ================= */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <span className="font-display text-sm font-bold tracking-wider text-amber-300">
            FAST EXTRACT Z BLUEPRINTS ({filteredEntries.length} CARDS)
          </span>
          <span className="text-[11px] text-[#a9987e]">
            Click any entry to inspect or copy generation prompts
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredEntries.map((entry) => (
            <div
              key={entry.id}
              className={`p-4 rounded-xl border transition-all space-y-3 cursor-pointer ${
                activeLoreModalId === entry.id
                  ? 'bg-[#1b140e] border-amber-400 shadow-[0_0_16px_rgba(251,191,36,0.25)]'
                  : 'bg-[#120e0b] border-[#443220] hover:border-[#6d5134]'
              }`}
              onClick={() => {
                soundEngine.playClick();
                setActiveLoreModalId(entry.id);
              }}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div
                    className={`w-9 h-9 rounded-lg flex items-center justify-center font-display font-extrabold text-sm border ${
                      entry.element === 'Fire'
                        ? 'bg-orange-950/80 border-orange-500 text-orange-200'
                        : entry.element === 'Earth'
                        ? 'bg-amber-950/80 border-amber-500 text-amber-200'
                        : entry.element === 'Void'
                        ? 'bg-purple-950/80 border-purple-500 text-purple-200'
                        : entry.element === 'Water'
                        ? 'bg-sky-950/80 border-sky-500 text-sky-200'
                        : entry.element === 'Lightning'
                        ? 'bg-yellow-950/80 border-yellow-500 text-yellow-200'
                        : 'bg-emerald-950/80 border-emerald-500 text-emerald-200'
                    }`}
                  >
                    {entry.power}
                  </div>
                  <div>
                    <h4 className="font-display text-sm font-bold text-[#f5d28c]">
                      {entry.name}
                    </h4>
                    <span className="text-[10.5px] text-[#a9987e] font-display">
                      {entry.title}
                    </span>
                  </div>
                </div>

                <span className="px-2 py-0.5 rounded text-[9px] font-display font-extrabold tracking-wider uppercase bg-[#1d1611] border border-[#503b27] text-amber-200 whitespace-nowrap">
                  {entry.element}
                </span>
              </div>

              <p className="text-[11px] text-[#cbb89f] leading-snug">
                {entry.summary}
              </p>

              <div className="p-2.5 rounded-lg bg-[#0a0806] border border-[#362719] text-[10.5px] space-y-1">
                <div className="font-display font-bold text-amber-300 flex items-center gap-1 text-[10px]">
                  <Sparkles className="w-3 h-3" /> EXTRACT Z 3D ACTION HOOK:
                </div>
                <p className="text-[#e2d5c2] leading-snug">
                  {entry.extractZBlueprint.stage3}
                </p>
              </div>

              <div className="flex items-center justify-between pt-1">
                <span className="text-[10px] text-[#9a8972] font-display">
                  Stats: ATK {entry.attack} · HP {entry.health}
                </span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleCopyPrompt(entry);
                  }}
                  className="btn-bronze-gold px-2.5 py-1 rounded text-[10px] font-display font-bold tracking-wider flex items-center gap-1 cursor-pointer"
                >
                  {copiedId === entry.id ? <Check className="w-3 h-3 text-emerald-300" /> : <Copy className="w-3 h-3" />}
                  {copiedId === entry.id ? 'Copied Prompt' : 'Copy Sheet Prompt'}
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* ================= DETAILED FAST EXTRACT DRAWER / MODAL ================= */}
      {activeModalEntry && (
        <div className="fantasy-panel rounded-xl p-6 border-2 border-amber-500/70 bg-[#16100b] space-y-5 shadow-[0_16px_40px_rgba(0,0,0,0.85)]">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#443220] pb-4">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-lg bg-amber-500/20 border border-amber-400/50 flex items-center justify-center text-amber-300 text-lg font-display font-extrabold">
                {activeModalEntry.power}
              </div>
              <div>
                <span className="px-2 py-0.5 rounded text-[10px] font-display font-bold tracking-wider uppercase bg-amber-500/20 border border-amber-400/40 text-amber-200">
                  {activeModalEntry.roleBadge}
                </span>
                <h3 className="font-display text-lg font-bold tracking-wider text-[#f8dda4] mt-0.5">
                  {activeModalEntry.name} — {activeModalEntry.title}
                </h3>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleCopyPrompt(activeModalEntry)}
                className="btn-bronze-gold px-3.5 py-2 rounded-lg font-display text-xs font-bold tracking-wider flex items-center gap-1.5 cursor-pointer shadow"
              >
                {copiedId === activeModalEntry.id ? (
                  <Check className="w-3.5 h-3.5 text-emerald-300" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                {copiedId === activeModalEntry.id
                  ? 'Copied Extract Z Prompt!'
                  : 'Copy Complete 6-Stage Sheet Prompt'}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Story & Lore */}
            <div className="lg:col-span-6 space-y-4">
              <div className="fantasy-inset rounded-lg p-4 space-y-2 border border-[#4a3622]">
                <h4 className="font-display text-xs font-bold text-amber-300 tracking-wider flex items-center gap-1.5">
                  <BookOpen className="w-3.5 h-3.5" /> REAL CANON STORY &amp; ORIGIN
                </h4>
                <p className="text-xs text-[#d8c7ad] leading-relaxed">
                  {activeModalEntry.realStory}
                </p>
              </div>

              <div className="fantasy-inset rounded-lg p-4 space-y-2 border border-[#4a3622]">
                <h4 className="font-display text-xs font-bold text-orange-400 tracking-wider flex items-center gap-1.5">
                  <Target className="w-3.5 h-3.5" /> COMBAT MOTIVATION &amp; TACTICAL DRIVE
                </h4>
                <p className="text-xs text-[#d8c7ad] leading-relaxed">
                  {activeModalEntry.combatMotivation}
                </p>
              </div>
            </div>

            {/* 6-Stage Extract Z Blueprint */}
            <div className="lg:col-span-6 space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="font-display text-xs font-bold text-emerald-300 tracking-wider flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" /> 6-STAGE EXTRACT Z ACTION BLUEPRINT
                </h4>
                <span className="text-[10px] font-display font-bold text-[#a9987e]">
                  2×3 Grid · Pure Black #000000
                </span>
              </div>

              <div className="p-3 rounded-lg bg-[#0e0a07] border border-amber-500/30 text-[11px] text-[#e3d7c3]">
                <strong className="text-amber-200">Frame Specification:</strong>{' '}
                {activeModalEntry.extractZBlueprint.frameStyle}
              </div>

              <div className="space-y-1.5 text-[11px]">
                {[
                  { n: 1, label: 'STAGE 1 · GUARD', desc: activeModalEntry.extractZBlueprint.stage1 },
                  { n: 2, label: 'STAGE 2 · WINDUP', desc: activeModalEntry.extractZBlueprint.stage2 },
                  { n: 3, label: 'STAGE 3 · 3D BREAKOUT', desc: activeModalEntry.extractZBlueprint.stage3 },
                  { n: 4, label: 'STAGE 4 · IMPACT SLAM', desc: activeModalEntry.extractZBlueprint.stage4 },
                  { n: 5, label: 'STAGE 5 · SHOCKWAVE', desc: activeModalEntry.extractZBlueprint.stage5 },
                  { n: 6, label: 'STAGE 6 · SETTLE', desc: activeModalEntry.extractZBlueprint.stage6 },
                ].map((s) => (
                  <div
                    key={s.n}
                    className="p-2 rounded bg-[#0d0907] border border-[#342417] flex items-start gap-2"
                  >
                    <span className="px-1.5 py-0.5 rounded bg-[#1e140d] border border-amber-500/30 text-[9px] font-display font-extrabold text-amber-200 whitespace-nowrap mt-0.5">
                      {s.label}
                    </span>
                    <p className="text-[#cbb89e] leading-snug">{s.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
