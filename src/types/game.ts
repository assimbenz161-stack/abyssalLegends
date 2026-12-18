export type ElementType =
  | 'DARK'
  | 'FIRE'
  | 'LIGHT'
  | 'POISON / DARK'
  | 'LIGHTNING'
  | 'FROST'
  | 'EARTH';

export type RarityTier = 'COMMON' | 'UNCOMMON' | 'RARE' | 'EPIC' | 'LEGENDARY';

export type PowerSocketId =
  | 'burn'
  | 'armor'
  | 'haste'
  | 'drain'
  | 'crit'
  | 'poison'
  | 'fury'
  | 'curse'
  | 'blood'
  | 'thorns'
  | 'ice'
  | 'ward'
  | 'freeze'
  | 'speed'
  | 'pierce'
  | 'storm'
  | 'dark'
  | 'earth'
  | 'guard'
  | 'fortify'
  | 'fire'
  | 'heal'
  | 'rebirth'
  | 'spell';

export type ArtPresetKey =
  | 'ironclad-warrior'
  | 'emberfang-warrior'
  | 'emberfang-blade'
  | 'emberfang-flameblade'
  | 'frostveil-initiate'
  | 'frostveil-warden'
  | 'frostveil-archon'
  | 'frostveil-sovereign'
  | 'voltreaver-squire'
  | 'voltreaver-striker'
  | 'voltreaver-archon'
  | 'voltreaver-sovereign'
  | 'terrabane-warden'
  | 'terrabane-lvl1'
  | 'terrabane-lvl2'
  | 'terrabane-lvl3'
  | 'terrabane-lvl4'
  | 'terrabane-lvl5'
  | 'terrabane-lvl6'
  | 'blightfang-reaper'
  | 'blightfang-lvl1'
  | 'blightfang-lvl2'
  | 'blightfang-lvl3'
  | 'blightfang-lvl4'
  | 'blightfang-lvl5'
  | 'blightfang-lvl6'
  | 'dawnblade-paladin'
  | 'dawnblade-lvl1'
  | 'dawnblade-lvl2'
  | 'dawnblade-lvl3'
  | 'dawnblade-lvl4'
  | 'dawnblade-lvl5'
  | 'dawnblade-lvl6'
  | 'duskweaver-warlock'
  | 'duskweaver-lvl1'
  | 'duskweaver-lvl2'
  | 'duskweaver-lvl3'
  | 'duskweaver-lvl4'
  | 'duskweaver-lvl5'
  | 'duskweaver-lvl6'
  | 'crimsonhorn-vanguard'
  | 'crimsonhorn-lvl1'
  | 'crimsonhorn-lvl2'
  | 'crimsonhorn-lvl3'
  | 'crimsonhorn-lvl4'
  | 'crimsonhorn-lvl5'
  | 'crimsonhorn-lvl6'
  | 'tidemir-depths'
  | 'tidemir-lvl1'
  | 'tidemir-lvl2'
  | 'tidemir-lvl3'
  | 'tidemir-lvl4'
  | 'tidemir-lvl5'
  | 'tidemir-lvl6'
  | 'zephyra-tempest'
  | 'zephyra-lvl1'
  | 'zephyra-lvl2'
  | 'zephyra-lvl3'
  | 'zephyra-lvl4'
  | 'zephyra-lvl5'
  | 'zephyra-lvl6'
  | 'gravehowl-nether'
  | 'gravehowl-lvl1'
  | 'gravehowl-lvl2'
  | 'gravehowl-lvl3'
  | 'gravehowl-lvl4'
  | 'gravehowl-lvl5'
  | 'gravehowl-lvl6'
  | 'ironvow-steelforge'
  | 'ironvow-lvl1'
  | 'ironvow-lvl2'
  | 'ironvow-lvl3'
  | 'ironvow-lvl4'
  | 'ironvow-lvl5'
  | 'ironvow-lvl6'
  | 'pyresoul-solstice'
  | 'pyresoul-lvl1'
  | 'pyresoul-lvl2'
  | 'pyresoul-lvl3'
  | 'pyresoul-lvl4'
  | 'pyresoul-lvl5'
  | 'pyresoul-lvl6'
  | 'drakos-depths'
  | 'drakos-lvl1'
  | 'drakos-lvl2'
  | 'drakos-lvl3'
  | 'drakos-lvl4'
  | 'drakos-lvl5'
  | 'drakos-lvl6'
  | 'valoris-tempest'
  | 'valoris-lvl1'
  | 'valoris-lvl2'
  | 'valoris-lvl3'
  | 'valoris-lvl4'
  | 'valoris-lvl5'
  | 'valoris-lvl6'
  | 'umbris-nether'
  | 'umbris-lvl1'
  | 'umbris-lvl2'
  | 'umbris-lvl3'
  | 'umbris-lvl4'
  | 'umbris-lvl5'
  | 'umbris-lvl6'
  | 'sylphora-depths'
  | 'sylphora-lvl1'
  | 'sylphora-lvl2'
  | 'sylphora-lvl3'
  | 'sylphora-lvl4'
  | 'sylphora-lvl5'
  | 'sylphora-lvl6'
  | 'vorgrim-nether'
  | 'vorgrim-lvl1'
  | 'vorgrim-lvl2'
  | 'vorgrim-lvl3'
  | 'vorgrim-lvl4'
  | 'vorgrim-lvl5'
  | 'vorgrim-lvl6'
  | 'astralon-cosmos'
  | 'astralon-lvl1'
  | 'astralon-lvl2'
  | 'astralon-lvl3'
  | 'astralon-lvl4'
  | 'astralon-lvl5'
  | 'astralon-lvl6'
  | 'malakor-caldera'
  | 'malakor-lvl1'
  | 'malakor-lvl2'
  | 'malakor-lvl3'
  | 'malakor-lvl4'
  | 'malakor-lvl5'
  | 'malakor-lvl6'
  | 'nyxaris-nightshade'
  | 'nyxaris-lvl1'
  | 'nyxaris-lvl2'
  | 'nyxaris-lvl3'
  | 'nyxaris-lvl4'
  | 'nyxaris-lvl5'
  | 'nyxaris-lvl6'
  | 'thornguard-grove'
  | 'thornguard-lvl1'
  | 'thornguard-lvl2'
  | 'thornguard-lvl3'
  | 'thornguard-lvl4'
  | 'thornguard-lvl5'
  | 'thornguard-lvl6'
  | 'kryovex-citadel'
  | 'kryovex-lvl1'
  | 'kryovex-lvl2'
  | 'kryovex-lvl3'
  | 'kryovex-lvl4'
  | 'kryovex-lvl5'
  | 'kryovex-lvl6'
  | 'aurelius-sanctum'
  | 'aurelius-lvl1'
  | 'aurelius-lvl2'
  | 'aurelius-lvl3'
  | 'aurelius-lvl4'
  | 'aurelius-lvl5'
  | 'aurelius-lvl6'
  | 'voltcaliber-foundry'
  | 'voltcaliber-lvl1'
  | 'voltcaliber-lvl2'
  | 'voltcaliber-lvl3'
  | 'voltcaliber-lvl4'
  | 'voltcaliber-lvl5'
  | 'voltcaliber-lvl6'
  | 'veilwing-shroud'
  | 'veilwing-lvl1'
  | 'veilwing-lvl2'
  | 'veilwing-lvl3'
  | 'veilwing-lvl4'
  | 'veilwing-lvl5'
  | 'veilwing-lvl6'
  | 'cindermaw-furnace'
  | 'cindermaw-lvl1'
  | 'cindermaw-lvl2'
  | 'cindermaw-lvl3'
  | 'cindermaw-lvl4'
  | 'cindermaw-lvl5'
  | 'cindermaw-lvl6'
  | 'basaltion-monolith'
  | 'basaltion-lvl1'
  | 'basaltion-lvl2'
  | 'basaltion-lvl3'
  | 'basaltion-lvl4'
  | 'basaltion-lvl5'
  | 'basaltion-lvl6'
  | 'solarion-aegis'
  | 'solarion-lvl1'
  | 'solarion-lvl2'
  | 'solarion-lvl3'
  | 'solarion-lvl4'
  | 'solarion-lvl5'
  | 'solarion-lvl6'
  | 'plagueborn-vial'
  | 'plagueborn-lvl1'
  | 'plagueborn-lvl2'
  | 'plagueborn-lvl3'
  | 'plagueborn-lvl4'
  | 'plagueborn-lvl5'
  | 'plagueborn-lvl6'
  | 'riftwarden-chronos'
  | 'riftwarden-lvl1'
  | 'riftwarden-lvl2'
  | 'riftwarden-lvl3'
  | 'riftwarden-lvl4'
  | 'riftwarden-lvl5'
  | 'riftwarden-lvl6'
  | 'glaciermaw-permafrost'
  | 'glaciermaw-lvl1'
  | 'glaciermaw-lvl2'
  | 'glaciermaw-lvl3'
  | 'glaciermaw-lvl4'
  | 'glaciermaw-lvl5'
  | 'glaciermaw-lvl6'
  | 'morgatha-gravebinder'
  | 'morgatha-lvl1'
  | 'morgatha-lvl2'
  | 'morgatha-lvl3'
  | 'morgatha-lvl4'
  | 'morgatha-lvl5'
  | 'morgatha-lvl6'
  | 'kenjira-thunderblade'
  | 'kenjira-lvl1'
  | 'kenjira-lvl2'
  | 'kenjira-lvl3'
  | 'kenjira-lvl4'
  | 'kenjira-lvl5'
  | 'kenjira-lvl6'
  | 'thalassor-abyss'
  | 'thalassor-lvl1'
  | 'thalassor-lvl2'
  | 'thalassor-lvl3'
  | 'thalassor-lvl4'
  | 'thalassor-lvl5'
  | 'thalassor-lvl6'
  | 'vesperion-crimson'
  | 'vesperion-lvl1'
  | 'vesperion-lvl2'
  | 'vesperion-lvl3'
  | 'vesperion-lvl4'
  | 'vesperion-lvl5'
  | 'vesperion-lvl6'
  | 'kairozen-sunfist'
  | 'kairozen-lvl1'
  | 'kairozen-lvl2'
  | 'kairozen-lvl3'
  | 'kairozen-lvl4'
  | 'kairozen-lvl5'
  | 'kairozen-lvl6'
  | 'ursarion-wildwood'
  | 'ursarion-lvl1'
  | 'ursarion-lvl2'
  | 'ursarion-lvl3'
  | 'ursarion-lvl4'
  | 'ursarion-lvl5'
  | 'ursarion-lvl6'
  | 'ravenna-gale'
  | 'ravenna-lvl1'
  | 'ravenna-lvl2'
  | 'ravenna-lvl3'
  | 'ravenna-lvl4'
  | 'ravenna-lvl5'
  | 'ravenna-lvl6'
  | 'luminara-lantern'
  | 'luminara-lvl1'
  | 'luminara-lvl2'
  | 'luminara-lvl3'
  | 'luminara-lvl4'
  | 'luminara-lvl5'
  | 'luminara-lvl6'
  | 'vanta-emberhunt'
  | 'vanta-lvl1'
  | 'vanta-lvl2'
  | 'vanta-lvl3'
  | 'vanta-lvl4'
  | 'vanta-lvl5'
  | 'vanta-lvl6'
  | 'chelonar-tideback'
  | 'chelonar-lvl1'
  | 'chelonar-lvl2'
  | 'chelonar-lvl3'
  | 'chelonar-lvl4'
  | 'chelonar-lvl5'
  | 'chelonar-lvl6'
  | 'kitsara-stormtails'
  | 'kitsara-lvl1'
  | 'kitsara-lvl2'
  | 'kitsara-lvl3'
  | 'kitsara-lvl4'
  | 'kitsara-lvl5'
  | 'kitsara-lvl6'
  | 'arachnea-voidwidow'
  | 'arachnea-lvl1'
  | 'arachnea-lvl2'
  | 'arachnea-lvl3'
  | 'arachnea-lvl4'
  | 'arachnea-lvl5'
  | 'arachnea-lvl6'
  | 'celestara-dawnstar'
  | 'celestara-lvl1'
  | 'celestara-lvl2'
  | 'celestara-lvl3'
  | 'celestara-lvl4'
  | 'celestara-lvl5'
  | 'celestara-lvl6'
  | 'halvor-emberfrost'
  | 'halvor-lvl1'
  | 'halvor-lvl2'
  | 'halvor-lvl3'
  | 'halvor-lvl4'
  | 'halvor-lvl5'
  | 'halvor-lvl6'
  | 'sekhara-sunstone'
  | 'sekhara-lvl1'
  | 'sekhara-lvl2'
  | 'sekhara-lvl3'
  | 'sekhara-lvl4'
  | 'sekhara-lvl5'
  | 'sekhara-lvl6'
  | 'mycelia-sporelight'
  | 'mycelia-lvl1'
  | 'mycelia-lvl2'
  | 'mycelia-lvl3'
  | 'mycelia-lvl4'
  | 'mycelia-lvl5'
  | 'mycelia-lvl6'
  | 'nephara-cloudback'
  | 'nephara-lvl1'
  | 'nephara-lvl2'
  | 'nephara-lvl3'
  | 'nephara-lvl4'
  | 'nephara-lvl5'
  | 'nephara-lvl6'
  | 'gorokan-irononi'
  | 'gorokan-lvl1'
  | 'gorokan-lvl2'
  | 'gorokan-lvl3'
  | 'gorokan-lvl4'
  | 'gorokan-lvl5'
  | 'gorokan-lvl6'
  | 'nerion-trenchborn'
  | 'nerion-lvl1'
  | 'nerion-lvl2'
  | 'nerion-lvl3'
  | 'nerion-lvl4'
  | 'nerion-lvl5'
  | 'nerion-lvl6'
  | 'valseira-clockwork'
  | 'valseira-lvl1'
  | 'valseira-lvl2'
  | 'valseira-lvl3'
  | 'valseira-lvl4'
  | 'valseira-lvl5'
  | 'valseira-lvl6'
  | 'uros-ouroboros'
  | 'uros-lvl1'
  | 'uros-lvl2'
  | 'uros-lvl3'
  | 'uros-lvl4'
  | 'uros-lvl5'
  | 'uros-lvl6'
  | 'somnia-dreamwarden'
  | 'somnia-lvl1'
  | 'somnia-lvl2'
  | 'somnia-lvl3'
  | 'somnia-lvl4'
  | 'somnia-lvl5'
  | 'somnia-lvl6'
  | 'antlerjack-dustbowl'
  | 'antlerjack-lvl1'
  | 'antlerjack-lvl2'
  | 'antlerjack-lvl3'
  | 'antlerjack-lvl4'
  | 'antlerjack-lvl5'
  | 'antlerjack-lvl6'
  | 'karkinos-bastion'
  | 'karkinos-lvl1'
  | 'karkinos-lvl2'
  | 'karkinos-lvl3'
  | 'karkinos-lvl4'
  | 'karkinos-lvl5'
  | 'karkinos-lvl6'
  | 'lilithra-hexheart'
  | 'lilithra-lvl1'
  | 'lilithra-lvl2'
  | 'lilithra-lvl3'
  | 'lilithra-lvl4'
  | 'lilithra-lvl5'
  | 'lilithra-lvl6'
  | 'vexhold-hollowplate'
  | 'vexhold-lvl1'
  | 'vexhold-lvl2'
  | 'vexhold-lvl3'
  | 'vexhold-lvl4'
  | 'vexhold-lvl5'
  | 'vexhold-lvl6'
  | 'zafira-sirocco'
  | 'zafira-lvl1'
  | 'zafira-lvl2'
  | 'zafira-lvl3'
  | 'zafira-lvl4'
  | 'zafira-lvl5'
  | 'zafira-lvl6'
  | 'elkarion-heartwood'
  | 'elkarion-lvl1'
  | 'elkarion-lvl2'
  | 'elkarion-lvl3'
  | 'elkarion-lvl4'
  | 'elkarion-lvl5'
  | 'elkarion-lvl6'
  | 'bristleback-ironhide'
  | 'bristleback-lvl1'
  | 'bristleback-lvl2'
  | 'bristleback-lvl3'
  | 'bristleback-lvl4'
  | 'bristleback-lvl5'
  | 'bristleback-lvl6'
  | 'noctua-moonmoth'
  | 'noctua-lvl1'
  | 'noctua-lvl2'
  | 'noctua-lvl3'
  | 'noctua-lvl4'
  | 'noctua-lvl5'
  | 'noctua-lvl6'
  | 'lokomar-steamforge'
  | 'lokomar-lvl1'
  | 'lokomar-lvl2'
  | 'lokomar-lvl3'
  | 'lokomar-lvl4'
  | 'lokomar-lvl5'
  | 'lokomar-lvl6'
  | 'aerissa-tempestalon'
  | 'aerissa-lvl1'
  | 'aerissa-lvl2'
  | 'aerissa-lvl3'
  | 'aerissa-lvl4'
  | 'aerissa-lvl5'
  | 'aerissa-lvl6'
  | 'petriss-stonegaze'
  | 'petriss-lvl1'
  | 'petriss-lvl2'
  | 'petriss-lvl3'
  | 'petriss-lvl4'
  | 'petriss-lvl5'
  | 'petriss-lvl6'
  | 'medusara-gorgon'
  | 'medusara-lvl1'
  | 'medusara-lvl2'
  | 'medusara-lvl3'
  | 'medusara-lvl4'
  | 'medusara-lvl5'
  | 'medusara-lvl6'
  | 'khimara-triad'
  | 'khimara-lvl1'
  | 'khimara-lvl2'
  | 'khimara-lvl3'
  | 'khimara-lvl4'
  | 'khimara-lvl5'
  | 'khimara-lvl6'
  | 'alarion-stormmane'
  | 'alarion-lvl1'
  | 'alarion-lvl2'
  | 'alarion-lvl3'
  | 'alarion-lvl4'
  | 'alarion-lvl5'
  | 'alarion-lvl6'
  | 'vektis-voidscythe'
  | 'vektis-lvl1'
  | 'vektis-lvl2'
  | 'vektis-lvl3'
  | 'vektis-lvl4'
  | 'vektis-lvl5'
  | 'vektis-lvl6'
  | 'prismal-prism'
  | 'prismal-lvl1'
  | 'prismal-lvl2'
  | 'prismal-lvl3'
  | 'prismal-lvl4'
  | 'prismal-lvl5'
  | 'prismal-lvl6'
  | 'nix-voidpanther'
  | 'nix-lvl1'
  | 'nix-lvl2'
  | 'nix-lvl3'
  | 'nix-lvl4'
  | 'nix-lvl5'
  | 'nix-lvl6'
  | 'borin-emberforge'
  | 'borin-lvl1'
  | 'borin-lvl2'
  | 'borin-lvl3'
  | 'borin-lvl4'
  | 'borin-lvl5'
  | 'borin-lvl6'
  | 'aeliana-thornwood'
  | 'aeliana-lvl1'
  | 'aeliana-lvl2'
  | 'aeliana-lvl3'
  | 'aeliana-lvl4'
  | 'aeliana-lvl5'
  | 'aeliana-lvl6'
  | 'malachar-hexblood'
  | 'malachar-lvl1'
  | 'malachar-lvl2'
  | 'malachar-lvl3'
  | 'malachar-lvl4'
  | 'malachar-lvl5'
  | 'malachar-lvl6'
  | 'ignissa-magmaheart'
  | 'ignissa-lvl1'
  | 'ignissa-lvl2'
  | 'ignissa-lvl3'
  | 'ignissa-lvl4'
  | 'ignissa-lvl5'
  | 'ignissa-lvl6'
  | 'spell-soul-reaping'
  | 'spell-cinder-tempest'
  | 'spell-glacial-ward'
  | 'spell-aether-surge'
  | 'spell-venom-blight'
  | 'spell-sanctum-mend';

export type SkillVfxType =
  | 'flame'
  | 'shield'
  | 'lightning'
  | 'dark'
  | 'void'
  | 'slash'
  | 'poison'
  | 'skull'
  | 'blood';

export interface PowerSocketDef {
  id: PowerSocketId;
  name: string;
  archetypeTag: string;
  triggerTitle: string;
  shortLabel: string;
  formulaText: string;
  effectText: string;
  cooldownTurns: number;
  powerValue: number;
  baseDamage: number;
  attackScaling?: number;
  healAmount?: number;
  armorGain?: number;
  reflectRatio?: number;
  statusApplied?: {
    kind: 'burn' | 'curse' | 'poison' | 'armor' | 'haste';
    label: string;
    stacks: number;
    turns?: number;
  };
  beamColor: string;
  beamSecondary: string;
  ringBg: string;
  ringBorder: string;
  vfxType: SkillVfxType;
}

/**
 * Summoning art picked in the Summoning Arts forge: the colours of the portal ring,
 * the rising beams and the sparks. 'element' follows the card's own element.
 */
export type SummonArtId =
  | 'element'
  | 'soul-rift'
  | 'azure-ascent'
  | 'emerald-veil'
  | 'crimson-forge'
  | 'golden-halo'
  | 'frost-gate'
  | 'void-storm'
  | 'earth-monolith'
  | 'hero-smoke'
  | 'blood-ritual';

/**
 * Attack projectile / beam / VFX art picked in Attack Modes forge.
 * 'element' follows the card's own element automatically.
 */
export type AttackArtId =
  | 'element'
  | 'frost-beam'
  | 'shadow-beam'
  | 'flame-beam'
  | 'storm-lightning'
  | 'solar-beam'
  | 'venom-beam'
  | 'earth-beam'
  | 'flame-slash'
  | 'aegis-ward'
  | 'storm-surge'
  | 'void-rift'
  | 'crimson-slash'
  | 'venom-fang'
  | 'titan-roar'
  | 'skull-curse'
  | 'blood-pact'
  | 'spike-carapace';

export type CardFrameId =
  | 'default'
  | 'flame-x'
  | 'void-abyss'
  | 'runic-gold'
  | 'frost-iron'
  | 'venom-thorns'
  | 'evo-l1-rectangle'
  | 'evo-l2-chamfered'
  | 'evo-l3-notched'
  | 'evo-l4-winged'
  | 'evo-l5-battle-shield'
  | 'evo-l6-mythic-apex'
  | 'ember-l1-rectangle'
  | 'ember-l2-chamfered'
  | 'ember-l3-notched'
  | 'ember-l4-demon-wings'
  | 'ember-l5-battle-shield'
  | 'ember-l6-mythic-apex'
  | 'frost-l1-crystal'
  | 'frost-l2-chamfer'
  | 'frost-l3-spire'
  | 'frost-l4-winged'
  | 'frost-l5-bastion'
  | 'frost-l6-sovereign'
  | 'volt-l1-conduit'
  | 'volt-l2-bevel'
  | 'volt-l3-horned'
  | 'volt-l4-thunder-wings'
  | 'volt-l5-rune-archon'
  | 'volt-l6-maelstrom'
  | 'terra-l1-slate'
  | 'terra-l2-bevel'
  | 'terra-l3-runic'
  | 'terra-l4-crag-wings'
  | 'terra-l5-titan-bastion'
  | 'terra-l6-obsidian-apex'
  | 'blight-l1-scale'
  | 'blight-l2-fang'
  | 'blight-l3-barbed'
  | 'blight-l4-viper-wings'
  | 'blight-l5-plague-aegis'
  | 'blight-l6-hydra-apex'
  | 'dawn-l1-ivory'
  | 'dawn-l2-gilded'
  | 'dawn-l3-sanctum'
  | 'dawn-l4-seraph-wings'
  | 'dawn-l5-temple-aegis'
  | 'dawn-l6-celestial-apex'
  | 'dusk-l1-sigil'
  | 'dusk-l2-eclipse'
  | 'dusk-l3-spire'
  | 'dusk-l4-astral-wings'
  | 'dusk-l5-rift-bastion'
  | 'dusk-l6-abyssal-apex'
  | 'crimson-l1-plate'
  | 'crimson-l2-bevel'
  | 'crimson-l3-horned'
  | 'crimson-l4-blood-wings'
  | 'crimson-l5-warlord-aegis'
  | 'crimson-l6-abyssal-apex'
  | 'tide-l1-shell'
  | 'tide-l2-coral'
  | 'tide-l3-abyssal'
  | 'tide-l4-kraken-fins'
  | 'tide-l5-maelstrom-aegis'
  | 'tide-l6-leviathan-apex'
  | 'zephyr-l1-feather'
  | 'zephyr-l2-arrow'
  | 'zephyr-l3-storm-quiver'
  | 'zephyr-l4-falcon-wings'
  | 'zephyr-l5-tempest-bastion'
  | 'zephyr-l6-sky-apex'
  | 'howl-l1-bone'
  | 'howl-l2-fang-bevel'
  | 'howl-l3-spectral'
  | 'howl-l4-shadow-wings'
  | 'howl-l5-nether-aegis'
  | 'howl-l6-cerberus-apex'
  | 'vow-l1-rivet'
  | 'vow-l2-iron-plate'
  | 'vow-l3-furnace'
  | 'vow-l4-steam-wings'
  | 'vow-l5-dreadnought-aegis'
  | 'vow-l6-colossus-apex'
  | 'pyre-l1-ash'
  | 'pyre-l2-cinder'
  | 'pyre-l3-solar-crest'
  | 'pyre-l4-phoenix-wings'
  | 'pyre-l5-solstice-aegis'
  | 'pyre-l6-supernova-apex'
  | 'drak-l1-plate'
  | 'drak-l2-bevel'
  | 'drak-l3-crag'
  | 'drak-l4-wings'
  | 'drak-l5-aegis'
  | 'drak-l6-apex'
  | 'val-l1-plate'
  | 'val-l2-bevel'
  | 'val-l3-sanctum'
  | 'val-l4-wings'
  | 'val-l5-aegis'
  | 'val-l6-apex'
  | 'umb-l1-plate'
  | 'umb-l2-bevel'
  | 'umb-l3-spire'
  | 'umb-l4-wings'
  | 'umb-l5-aegis'
  | 'umb-l6-apex'
  | 'tide-l1-deep-shell'
  | 'tide-l2-coral-ridge'
  | 'tide-l3-ocean-spire'
  | 'tide-l4-leviathan-wings'
  | 'tide-l5-abyssal-bastion'
  | 'tide-l6-trench-apex'
  | 'zephyr-l1-breeze-ring'
  | 'zephyr-l2-whirl-hex'
  | 'zephyr-l3-cyclone-cog'
  | 'zephyr-l4-storm-wings'
  | 'zephyr-l5-typhoon-shield'
  | 'zephyr-l6-sky-zenith'
  | 'howl-l1-bone-jaw'
  | 'howl-l2-crypt-hex'
  | 'howl-l3-grave-iron'
  | 'howl-l4-phantom-wings'
  | 'howl-l5-nether-aegis'
  | 'howl-l6-styx-apex'
  | 'vow-l1-bronze-plate'
  | 'vow-l2-steel-hex'
  | 'vow-l3-foundry-iron'
  | 'vow-l4-clockwork-wings'
  | 'vow-l5-colossus-bulwark'
  | 'vow-l6-eternal-bastion'
  | 'pyre-l1-ember-disc'
  | 'pyre-l2-blaze-hex'
  | 'pyre-l3-solar-gear'
  | 'pyre-l4-phoenix-wings'
  | 'pyre-l5-radiant-aegis'
  | 'pyre-l6-solstice-apex'
  | 'sylph-l1-plate'
  | 'sylph-l2-bevel'
  | 'sylph-l3-antler'
  | 'sylph-l4-wings'
  | 'sylph-l5-aegis'
  | 'sylph-l6-apex'
  | 'vorg-l1-plate'
  | 'vorg-l2-bevel'
  | 'vorg-l3-scythe'
  | 'vorg-l4-wings'
  | 'vorg-l5-aegis'
  | 'vorg-l6-apex'
  | 'astr-l1-plate'
  | 'astr-l2-bevel'
  | 'astr-l3-orrery'
  | 'astr-l4-wings'
  | 'astr-l5-aegis'
  | 'astr-l6-apex'
  | 'mala-l1-plate'
  | 'mala-l2-bevel'
  | 'mala-l3-horns'
  | 'mala-l4-wings'
  | 'mala-l5-aegis'
  | 'mala-l6-apex'
  | 'nyx-l1-plate'
  | 'nyx-l2-bevel'
  | 'nyx-l3-fangs'
  | 'nyx-l4-wings'
  | 'nyx-l5-aegis'
  | 'nyx-l6-apex'
  | 'thorn-l1-plate'
  | 'thorn-l2-bevel'
  | 'thorn-l3-antlers'
  | 'thorn-l4-wings'
  | 'thorn-l5-aegis'
  | 'thorn-l6-apex'
  | 'kryo-l1-plate'
  | 'kryo-l2-bevel'
  | 'kryo-l3-spires'
  | 'kryo-l4-wings'
  | 'kryo-l5-aegis'
  | 'kryo-l6-apex'
  | 'aure-l1-plate'
  | 'aure-l2-bevel'
  | 'aure-l3-crest'
  | 'aure-l4-wings'
  | 'aure-l5-aegis'
  | 'aure-l6-apex'
  | 'vcal-l1-plate'
  | 'vcal-l2-bevel'
  | 'vcal-l3-coils'
  | 'vcal-l4-wings'
  | 'vcal-l5-aegis'
  | 'vcal-l6-apex'
  | 'vwng-l1-plate'
  | 'vwng-l2-bevel'
  | 'vwng-l3-crescents'
  | 'vwng-l4-wings'
  | 'vwng-l5-aegis'
  | 'vwng-l6-apex'
  | 'cind-l1-plate'
  | 'cind-l2-bevel'
  | 'cind-l3-fangs'
  | 'cind-l4-wings'
  | 'cind-l5-aegis'
  | 'cind-l6-apex'
  | 'bslt-l1-plate'
  | 'bslt-l2-bevel'
  | 'bslt-l3-crags'
  | 'bslt-l4-wings'
  | 'bslt-l5-aegis'
  | 'bslt-l6-apex'
  | 'slrn-l1-plate'
  | 'slrn-l2-bevel'
  | 'slrn-l3-halos'
  | 'slrn-l4-wings'
  | 'slrn-l5-aegis'
  | 'slrn-l6-apex'
  | 'plag-l1-plate'
  | 'plag-l2-bevel'
  | 'plag-l3-horns'
  | 'plag-l4-wings'
  | 'plag-l5-aegis'
  | 'plag-l6-apex'
  | 'rftw-l1-plate'
  | 'rftw-l2-bevel'
  | 'rftw-l3-spires'
  | 'rftw-l4-wings'
  | 'rftw-l5-aegis'
  | 'rftw-l6-apex'
  | 'glac-l1-plate'
  | 'glac-l2-bevel'
  | 'glac-l3-fangs'
  | 'glac-l4-wings'
  | 'glac-l5-aegis'
  | 'glac-l6-apex'
  | 'morg-l1-plate'
  | 'morg-l2-bevel'
  | 'morg-l3-bones'
  | 'morg-l4-wings'
  | 'morg-l5-aegis'
  | 'morg-l6-apex'
  | 'kenj-l1-plate'
  | 'kenj-l2-bevel'
  | 'kenj-l3-guard'
  | 'kenj-l4-wings'
  | 'kenj-l5-aegis'
  | 'kenj-l6-apex'
  | 'thal-l1-plate'
  | 'thal-l2-bevel'
  | 'thal-l3-tentacles'
  | 'thal-l4-wings'
  | 'thal-l5-aegis'
  | 'thal-l6-apex'
  | 'vesp-l1-plate'
  | 'vesp-l2-bevel'
  | 'vesp-l3-fangs'
  | 'vesp-l4-wings'
  | 'vesp-l5-aegis'
  | 'vesp-l6-apex'
  | 'kair-l1-plate'
  | 'kair-l2-bevel'
  | 'kair-l3-fists'
  | 'kair-l4-wings'
  | 'kair-l5-aegis'
  | 'kair-l6-apex'
  | 'ursa-l1-plate'
  | 'ursa-l2-bevel'
  | 'ursa-l3-claws'
  | 'ursa-l4-wings'
  | 'ursa-l5-aegis'
  | 'ursa-l6-apex'
  | 'rave-l1-plate'
  | 'rave-l2-bevel'
  | 'rave-l3-cutlasses'
  | 'rave-l4-wings'
  | 'rave-l5-aegis'
  | 'rave-l6-apex'
  | 'lumi-l1-plate'
  | 'lumi-l2-bevel'
  | 'lumi-l3-lanterns'
  | 'lumi-l4-wings'
  | 'lumi-l5-aegis'
  | 'lumi-l6-apex'
  | 'vant-l1-plate'
  | 'vant-l2-bevel'
  | 'vant-l3-bolts'
  | 'vant-l4-wings'
  | 'vant-l5-aegis'
  | 'vant-l6-apex'
  | 'chel-l1-plate'
  | 'chel-l2-bevel'
  | 'chel-l3-shell'
  | 'chel-l4-wings'
  | 'chel-l5-aegis'
  | 'chel-l6-apex'
  | 'kits-l1-plate'
  | 'kits-l2-bevel'
  | 'kits-l3-tails'
  | 'kits-l4-wings'
  | 'kits-l5-aegis'
  | 'kits-l6-apex'
  | 'arac-l1-plate'
  | 'arac-l2-bevel'
  | 'arac-l3-fangs'
  | 'arac-l4-wings'
  | 'arac-l5-aegis'
  | 'arac-l6-apex'
  | 'cele-l1-plate'
  | 'cele-l2-bevel'
  | 'cele-l3-horn'
  | 'cele-l4-wings'
  | 'cele-l5-aegis'
  | 'cele-l6-apex'
  | 'halv-l1-plate'
  | 'halv-l2-bevel'
  | 'halv-l3-axes'
  | 'halv-l4-wings'
  | 'halv-l5-aegis'
  | 'halv-l6-apex'
  | 'sekh-l1-plate'
  | 'sekh-l2-bevel'
  | 'sekh-l3-disk'
  | 'sekh-l4-wings'
  | 'sekh-l5-aegis'
  | 'sekh-l6-apex'
  | 'myce-l1-plate'
  | 'myce-l2-bevel'
  | 'myce-l3-cap'
  | 'myce-l4-wings'
  | 'myce-l5-aegis'
  | 'myce-l6-apex'
  | 'neph-l1-plate'
  | 'neph-l2-bevel'
  | 'neph-l3-fin'
  | 'neph-l4-wings'
  | 'neph-l5-aegis'
  | 'neph-l6-apex'
  | 'goro-l1-plate'
  | 'goro-l2-bevel'
  | 'goro-l3-club'
  | 'goro-l4-wings'
  | 'goro-l5-aegis'
  | 'goro-l6-apex'
  | 'neri-l1-plate'
  | 'neri-l2-bevel'
  | 'neri-l3-trident'
  | 'neri-l4-wings'
  | 'neri-l5-aegis'
  | 'neri-l6-apex'
  | 'vals-l1-plate'
  | 'vals-l2-bevel'
  | 'vals-l3-gears'
  | 'vals-l4-wings'
  | 'vals-l5-aegis'
  | 'vals-l6-apex'
  | 'uros-l1-plate'
  | 'uros-l2-bevel'
  | 'uros-l3-coils'
  | 'uros-l4-wings'
  | 'uros-l5-aegis'
  | 'uros-l6-apex'
  | 'somn-l1-plate'
  | 'somn-l2-bevel'
  | 'somn-l3-net'
  | 'somn-l4-wings'
  | 'somn-l5-aegis'
  | 'somn-l6-apex'
  | 'antl-l1-plate'
  | 'antl-l2-bevel'
  | 'antl-l3-antlers'
  | 'antl-l4-wings'
  | 'antl-l5-aegis'
  | 'antl-l6-apex'
  | 'kark-l1-plate'
  | 'kark-l2-bevel'
  | 'kark-l3-claws'
  | 'kark-l4-wings'
  | 'kark-l5-aegis'
  | 'kark-l6-apex'
  | 'lili-l1-plate'
  | 'lili-l2-bevel'
  | 'lili-l3-hex'
  | 'lili-l4-wings'
  | 'lili-l5-aegis'
  | 'lili-l6-apex'
  | 'vexh-l1-plate'
  | 'vexh-l2-bevel'
  | 'vexh-l3-helm'
  | 'vexh-l4-wings'
  | 'vexh-l5-aegis'
  | 'vexh-l6-apex'
  | 'zafi-l1-plate'
  | 'zafi-l2-bevel'
  | 'zafi-l3-smoke'
  | 'zafi-l4-wings'
  | 'zafi-l5-aegis'
  | 'zafi-l6-apex'
  | 'elka-l1-plate'
  | 'elka-l2-bevel'
  | 'elka-l3-antlers'
  | 'elka-l4-wings'
  | 'elka-l5-aegis'
  | 'elka-l6-apex'
  | 'bris-l1-plate'
  | 'bris-l2-bevel'
  | 'bris-l3-tusks'
  | 'bris-l4-wings'
  | 'bris-l5-aegis'
  | 'bris-l6-apex'
  | 'noct-l1-plate'
  | 'noct-l2-bevel'
  | 'noct-l3-moon'
  | 'noct-l4-wings'
  | 'noct-l5-aegis'
  | 'noct-l6-apex'
  | 'loko-l1-plate'
  | 'loko-l2-bevel'
  | 'loko-l3-boiler'
  | 'loko-l4-wings'
  | 'loko-l5-aegis'
  | 'loko-l6-apex'
  | 'aeri-l1-plate'
  | 'aeri-l2-bevel'
  | 'aeri-l3-talons'
  | 'aeri-l4-wings'
  | 'aeri-l5-aegis'
  | 'aeri-l6-apex'
  | 'petr-l1-plate'
  | 'petr-l2-bevel'
  | 'petr-l3-gaze'
  | 'petr-l4-wings'
  | 'petr-l5-aegis'
  | 'petr-l6-apex'
  | 'medu-l1-plate'
  | 'medu-l2-bevel'
  | 'medu-l3-serpents'
  | 'medu-l4-wings'
  | 'medu-l5-aegis'
  | 'medu-l6-apex'
  | 'khim-l1-plate'
  | 'khim-l2-bevel'
  | 'khim-l3-triad'
  | 'khim-l4-wings'
  | 'khim-l5-aegis'
  | 'khim-l6-apex'
  | 'alar-l1-plate'
  | 'alar-l2-bevel'
  | 'alar-l3-mane'
  | 'alar-l4-wings'
  | 'alar-l5-aegis'
  | 'alar-l6-apex'
  | 'vekt-l1-plate'
  | 'vekt-l2-bevel'
  | 'vekt-l3-blades'
  | 'vekt-l4-wings'
  | 'vekt-l5-aegis'
  | 'vekt-l6-apex'
  | 'pris-l1-plate'
  | 'pris-l2-bevel'
  | 'pris-l3-prism'
  | 'pris-l4-wings'
  | 'pris-l5-aegis'
  | 'pris-l6-apex'
  | 'nix-l1-plate'
  | 'nix-l2-bevel'
  | 'nix-l3-fangs'
  | 'nix-l4-wings'
  | 'nix-l5-aegis'
  | 'nix-l6-apex'
  | 'bori-l1-plate'
  | 'bori-l2-bevel'
  | 'bori-l3-anvil'
  | 'bori-l4-wings'
  | 'bori-l5-aegis'
  | 'bori-l6-apex'
  | 'aeli-l1-plate'
  | 'aeli-l2-bevel'
  | 'aeli-l3-thorns'
  | 'aeli-l4-wings'
  | 'aeli-l5-aegis'
  | 'aeli-l6-apex'
  | 'malc-l1-plate'
  | 'malc-l2-bevel'
  | 'malc-l3-hex'
  | 'malc-l4-wings'
  | 'malc-l5-aegis'
  | 'malc-l6-apex'
  | 'igni-l1-plate'
  | 'igni-l2-bevel'
  | 'igni-l3-magma'
  | 'igni-l4-wings'
  | 'igni-l5-aegis'
  | 'igni-l6-apex';

export type CardStyleId =
  | 'classic'
  | 'unclassic-basic'
  | 'obsidian-royal'
  | 'crimson-gothic'
  | 'arcane-runic'
  | 'emerald-sylvan'
  | 'ironclad-steel'
  | 'emberfang-charcoal'
  | 'frostveil-glacial'
  | 'voltreaver-storm'
  | 'terrabane-monolith'
  | 'blightfang-venom'
  | 'dawnblade-radiant'
  | 'duskweaver-astral'
  | 'crimsonhorn-bloodiron'
  | 'tidemir-depths'
  | 'zephyra-tempest'
  | 'gravehowl-nether'
  | 'ironvow-steelforge'
  | 'pyresoul-solstice'
  | 'drakos-inferno'
  | 'valoris-solstice'
  | 'umbris-void'
  | 'sylphora-glade'
  | 'vorgrim-necropolis'
  | 'astralon-starforge'
  | 'malakor-caldera'
  | 'nyxaris-umbra'
  | 'thornguard-grove'
  | 'kryovex-citadel'
  | 'aurelius-sanctum'
  | 'voltcaliber-foundry'
  | 'veilwing-shroud'
  | 'cindermaw-furnace'
  | 'basaltion-monolith'
  | 'solarion-aegis'
  | 'plagueborn-vial'
  | 'riftwarden-chronos'
  | 'glaciermaw-permafrost'
  | 'morgatha-gravebinder'
  | 'kenjira-thunderblade'
  | 'thalassor-abyss'
  | 'vesperion-crimson'
  | 'kairozen-sunfist'
  | 'ursarion-wildwood'
  | 'ravenna-gale'
  | 'luminara-lantern'
  | 'vanta-emberhunt'
  | 'chelonar-tideback'
  | 'kitsara-stormtails'
  | 'arachnea-voidwidow'
  | 'celestara-dawnstar'
  | 'halvor-emberfrost'
  | 'sekhara-sunstone'
  | 'mycelia-sporelight'
  | 'nephara-cloudback'
  | 'gorokan-irononi'
  | 'nerion-trenchborn'
  | 'valseira-clockwork'
  | 'uros-ouroboros'
  | 'somnia-dreamwarden'
  | 'antlerjack-dustbowl'
  | 'karkinos-bastion'
  | 'lilithra-hexheart'
  | 'vexhold-hollowplate'
  | 'zafira-sirocco'
  | 'elkarion-heartwood'
  | 'bristleback-ironhide'
  | 'noctua-moonmoth'
  | 'lokomar-steamforge'
  | 'aerissa-tempestalon'
  | 'petriss-stonegaze'
  | 'medusara-gorgon'
  | 'khimara-triad'
  | 'alarion-stormmane'
  | 'vektis-voidscythe'
  | 'prismal-prism'
  | 'nix-voidpanther'
  | 'borin-emberforge'
  | 'aeliana-thornwood'
  | 'malachar-hexblood'
  | 'ignissa-magmaheart';

export type CrestButtonId =
  | 'default'
  | 'l1-iron-shield'
  | 'l2-hex-plate'
  | 'l3-winged-diamond'
  | 'l4-golden-wings'
  | 'l5-battle-crest'
  | 'l6-mythic-starburst'
  | 'ef-l1-riveted-square'
  | 'ef-l2-faceted-shield'
  | 'ef-l3-inverted-delta'
  | 'ef-l4-demon-wings'
  | 'ef-l5-crossed-swords'
  | 'ef-l6-flame-crown'
  | 'fv-l1-shard'
  | 'fv-l2-rune-hex'
  | 'fv-l3-winged-prism'
  | 'fv-l4-frost-wings'
  | 'fv-l5-bastion-aegis'
  | 'fv-l6-arctic-crown'
  | 'vr-l1-spark'
  | 'vr-l2-chevron'
  | 'vr-l3-twin-blades'
  | 'vr-l4-storm-wings'
  | 'vr-l5-rune-ring'
  | 'vr-l6-maelstrom-crown'
  | 'tb-l1-stone-tablet'
  | 'tb-l2-magma-hex'
  | 'tb-l3-twin-pillars'
  | 'tb-l4-crag-wings'
  | 'tb-l5-monolith-aegis'
  | 'tb-l6-caldera-crown'
  | 'bf-l1-drop'
  | 'bf-l2-viper-hex'
  | 'bf-l3-twin-fangs'
  | 'bf-l4-serpent-wings'
  | 'bf-l5-plague-shield'
  | 'bf-l6-venom-crown'
  | 'db-l1-sun-crest'
  | 'db-l2-radiant-hex'
  | 'db-l3-winged-blade'
  | 'db-l4-seraph-wings'
  | 'db-l5-templar-aegis'
  | 'db-l6-solar-crown'
  | 'dw-l1-void-orb'
  | 'dw-l2-astral-hex'
  | 'dw-l3-twin-crescents'
  | 'dw-l4-void-wings'
  | 'dw-l5-nexus-aegis'
  | 'dw-l6-eclipse-crown'
  | 'ch-l1-blood-diamond'
  | 'ch-l2-iron-hex'
  | 'ch-l3-twin-axes'
  | 'ch-l4-demon-wings'
  | 'ch-l5-blood-aegis'
  | 'ch-l6-crimson-crown'
  | 'tm-l1-pearl'
  | 'tm-l2-coral-hex'
  | 'tm-l3-twin-tridents'
  | 'tm-l4-kraken-fins'
  | 'tm-l5-abyssal-crest'
  | 'tm-l6-ocean-crown'
  | 'zp-l1-arrowhead'
  | 'zp-l2-storm-chevron'
  | 'zp-l3-twin-arrows'
  | 'zp-l4-falcon-wings'
  | 'zp-l5-storm-aegis'
  | 'zp-l6-tempest-crown'
  | 'gh-l1-claw'
  | 'gh-l2-wolf-hex'
  | 'gh-l3-twin-fangs'
  | 'gh-l4-spectral-wings'
  | 'gh-l5-nether-shield'
  | 'gh-l6-abyssal-howl-crown'
  | 'iv-l1-iron-cog'
  | 'iv-l2-forge-hex'
  | 'iv-l3-twin-hammers'
  | 'iv-l4-steam-wings'
  | 'iv-l5-dreadnought-shield'
  | 'iv-l6-colossus-crown'
  | 'ps-l1-flame-drop'
  | 'ps-l2-cinder-hex'
  | 'ps-l3-twin-talons'
  | 'ps-l4-phoenix-wings'
  | 'ps-l5-solstice-shield'
  | 'ps-l6-supernova-crown'
  | 'drak-l1-gem'
  | 'drak-l2-hex'
  | 'drak-l3-axes'
  | 'drak-l4-wings'
  | 'drak-l5-shield'
  | 'drak-l6-crown'
  | 'val-l1-gem'
  | 'val-l2-hex'
  | 'val-l3-sanctum'
  | 'val-l4-wings'
  | 'val-l5-shield'
  | 'val-l6-crown'
  | 'umb-l1-gem'
  | 'umb-l2-hex'
  | 'umb-l3-spire'
  | 'umb-l4-wings'
  | 'umb-l5-shield'
  | 'umb-l6-crown'
  | 'zephyr-l3-gear'
  | 'zephyr-l4-wings'
  | 'zephyr-l5-shield'
  | 'zephyr-l6-crown'
  | 'howl-l1-skull'
  | 'howl-l2-claw'
  | 'howl-l3-gear'
  | 'howl-l4-wings'
  | 'howl-l5-shield'
  | 'howl-l6-crown'
  | 'vow-l1-gear'
  | 'vow-l2-iron'
  | 'vow-l3-cog'
  | 'vow-l4-wings'
  | 'vow-l5-rampart'
  | 'vow-l6-crown'
  | 'pyre-l1-disc'
  | 'pyre-l2-fire'
  | 'pyre-l3-cog'
  | 'pyre-l4-wings'
  | 'pyre-l5-shield'
  | 'pyre-l6-crown'
  | 'tide-l1-pearl'
  | 'tide-l2-wave'
  | 'tide-l3-gear'
  | 'tide-l4-wings'
  | 'tide-l5-bastion'
  | 'tide-l6-crown'
  | 'zephyr-l1-feather'
  | 'zephyr-l2-arrow'
  | 'sylph-l1-gem'
  | 'sylph-l2-hex'
  | 'sylph-l3-prism'
  | 'sylph-l4-wings'
  | 'sylph-l5-shield'
  | 'sylph-l6-crown'
  | 'vorg-l1-gem'
  | 'vorg-l2-hex'
  | 'vorg-l3-scythes'
  | 'vorg-l4-wings'
  | 'vorg-l5-shield'
  | 'vorg-l6-crown'
  | 'astr-l1-gem'
  | 'astr-l2-hex'
  | 'astr-l3-orrery'
  | 'astr-l4-wings'
  | 'astr-l5-shield'
  | 'astr-l6-crown'
  | 'mala-l1-gem'
  | 'mala-l2-hex'
  | 'mala-l3-maul'
  | 'mala-l4-wings'
  | 'mala-l5-shield'
  | 'mala-l6-crown'
  | 'nyx-l1-gem'
  | 'nyx-l2-hex'
  | 'nyx-l3-daggers'
  | 'nyx-l4-wings'
  | 'nyx-l5-shield'
  | 'nyx-l6-crown'
  | 'thorn-l1-gem'
  | 'thorn-l2-hex'
  | 'thorn-l3-antlers'
  | 'thorn-l4-wings'
  | 'thorn-l5-shield'
  | 'thorn-l6-crown'
  | 'kryo-l1-gem'
  | 'kryo-l2-hex'
  | 'kryo-l3-halberd'
  | 'kryo-l4-wings'
  | 'kryo-l5-shield'
  | 'kryo-l6-crown'
  | 'aure-l1-gem'
  | 'aure-l2-hex'
  | 'aure-l3-lion'
  | 'aure-l4-wings'
  | 'aure-l5-shield'
  | 'aure-l6-crown'
  | 'vcal-l1-gem'
  | 'vcal-l2-hex'
  | 'vcal-l3-coils'
  | 'vcal-l4-wings'
  | 'vcal-l5-shield'
  | 'vcal-l6-crown'
  | 'vwng-l1-gem'
  | 'vwng-l2-hex'
  | 'vwng-l3-crescents'
  | 'vwng-l4-wings'
  | 'vwng-l5-shield'
  | 'vwng-l6-crown'
  | 'cind-l1-gem'
  | 'cind-l2-hex'
  | 'cind-l3-fangs'
  | 'cind-l4-wings'
  | 'cind-l5-shield'
  | 'cind-l6-crown'
  | 'bslt-l1-gem'
  | 'bslt-l2-hex'
  | 'bslt-l3-monolith'
  | 'bslt-l4-wings'
  | 'bslt-l5-shield'
  | 'bslt-l6-crown'
  | 'slrn-l1-gem'
  | 'slrn-l2-hex'
  | 'slrn-l3-lance'
  | 'slrn-l4-wings'
  | 'slrn-l5-shield'
  | 'slrn-l6-crown'
  | 'plag-l1-gem'
  | 'plag-l2-hex'
  | 'plag-l3-vials'
  | 'plag-l4-wings'
  | 'plag-l5-shield'
  | 'plag-l6-crown'
  | 'rftw-l1-gem'
  | 'rftw-l2-hex'
  | 'rftw-l3-hourglass'
  | 'rftw-l4-wings'
  | 'rftw-l5-shield'
  | 'rftw-l6-crown'
  | 'glac-l1-gem'
  | 'glac-l2-hex'
  | 'glac-l3-fangs'
  | 'glac-l4-wings'
  | 'glac-l5-shield'
  | 'glac-l6-crown'
  | 'morg-l1-gem'
  | 'morg-l2-hex'
  | 'morg-l3-skulls'
  | 'morg-l4-wings'
  | 'morg-l5-shield'
  | 'morg-l6-crown'
  | 'kenj-l1-gem'
  | 'kenj-l2-hex'
  | 'kenj-l3-blades'
  | 'kenj-l4-wings'
  | 'kenj-l5-shield'
  | 'kenj-l6-crown'
  | 'thal-l1-gem'
  | 'thal-l2-hex'
  | 'thal-l3-coils'
  | 'thal-l4-wings'
  | 'thal-l5-shield'
  | 'thal-l6-crown'
  | 'vesp-l1-gem'
  | 'vesp-l2-hex'
  | 'vesp-l3-fangs'
  | 'vesp-l4-wings'
  | 'vesp-l5-shield'
  | 'vesp-l6-crown'
  | 'kair-l1-gem'
  | 'kair-l2-hex'
  | 'kair-l3-fists'
  | 'kair-l4-wings'
  | 'kair-l5-shield'
  | 'kair-l6-crown'
  | 'ursa-l1-gem'
  | 'ursa-l2-hex'
  | 'ursa-l3-claws'
  | 'ursa-l4-wings'
  | 'ursa-l5-shield'
  | 'ursa-l6-crown'
  | 'rave-l1-gem'
  | 'rave-l2-hex'
  | 'rave-l3-cutlasses'
  | 'rave-l4-wings'
  | 'rave-l5-shield'
  | 'rave-l6-crown'
  | 'lumi-l1-gem'
  | 'lumi-l2-hex'
  | 'lumi-l3-lanterns'
  | 'lumi-l4-wings'
  | 'lumi-l5-shield'
  | 'lumi-l6-crown'
  | 'vant-l1-gem'
  | 'vant-l2-hex'
  | 'vant-l3-bolts'
  | 'vant-l4-wings'
  | 'vant-l5-shield'
  | 'vant-l6-crown'
  | 'chel-l1-gem'
  | 'chel-l2-hex'
  | 'chel-l3-shell'
  | 'chel-l4-wings'
  | 'chel-l5-shield'
  | 'chel-l6-crown'
  | 'kits-l1-gem'
  | 'kits-l2-hex'
  | 'kits-l3-tails'
  | 'kits-l4-wings'
  | 'kits-l5-shield'
  | 'kits-l6-crown'
  | 'arac-l1-gem'
  | 'arac-l2-hex'
  | 'arac-l3-fangs'
  | 'arac-l4-wings'
  | 'arac-l5-shield'
  | 'arac-l6-crown'
  | 'cele-l1-gem'
  | 'cele-l2-hex'
  | 'cele-l3-horn'
  | 'cele-l4-wings'
  | 'cele-l5-shield'
  | 'cele-l6-crown'
  | 'halv-l1-gem'
  | 'halv-l2-hex'
  | 'halv-l3-axes'
  | 'halv-l4-wings'
  | 'halv-l5-shield'
  | 'halv-l6-crown'
  | 'sekh-l1-gem'
  | 'sekh-l2-hex'
  | 'sekh-l3-disk'
  | 'sekh-l4-wings'
  | 'sekh-l5-shield'
  | 'sekh-l6-crown'
  | 'myce-l1-gem'
  | 'myce-l2-hex'
  | 'myce-l3-cap'
  | 'myce-l4-wings'
  | 'myce-l5-shield'
  | 'myce-l6-crown'
  | 'neph-l1-gem'
  | 'neph-l2-hex'
  | 'neph-l3-fin'
  | 'neph-l4-wings'
  | 'neph-l5-shield'
  | 'neph-l6-crown'
  | 'goro-l1-gem'
  | 'goro-l2-hex'
  | 'goro-l3-club'
  | 'goro-l4-wings'
  | 'goro-l5-shield'
  | 'goro-l6-crown'
  | 'neri-l1-gem'
  | 'neri-l2-hex'
  | 'neri-l3-trident'
  | 'neri-l4-wings'
  | 'neri-l5-shield'
  | 'neri-l6-crown'
  | 'vals-l1-gem'
  | 'vals-l2-hex'
  | 'vals-l3-gears'
  | 'vals-l4-wings'
  | 'vals-l5-shield'
  | 'vals-l6-crown'
  | 'uros-l1-gem'
  | 'uros-l2-hex'
  | 'uros-l3-coils'
  | 'uros-l4-wings'
  | 'uros-l5-shield'
  | 'uros-l6-crown'
  | 'somn-l1-gem'
  | 'somn-l2-hex'
  | 'somn-l3-net'
  | 'somn-l4-wings'
  | 'somn-l5-shield'
  | 'somn-l6-crown'
  | 'antl-l1-gem'
  | 'antl-l2-hex'
  | 'antl-l3-antlers'
  | 'antl-l4-wings'
  | 'antl-l5-shield'
  | 'antl-l6-crown'
  | 'kark-l1-gem'
  | 'kark-l2-hex'
  | 'kark-l3-claws'
  | 'kark-l4-wings'
  | 'kark-l5-shield'
  | 'kark-l6-crown'
  | 'lili-l1-gem'
  | 'lili-l2-hex'
  | 'lili-l3-hex'
  | 'lili-l4-wings'
  | 'lili-l5-shield'
  | 'lili-l6-crown'
  | 'vexh-l1-gem'
  | 'vexh-l2-hex'
  | 'vexh-l3-helm'
  | 'vexh-l4-wings'
  | 'vexh-l5-shield'
  | 'vexh-l6-crown'
  | 'zafi-l1-gem'
  | 'zafi-l2-hex'
  | 'zafi-l3-smoke'
  | 'zafi-l4-wings'
  | 'zafi-l5-shield'
  | 'zafi-l6-crown'
  | 'elka-l1-gem'
  | 'elka-l2-hex'
  | 'elka-l3-antlers'
  | 'elka-l4-wings'
  | 'elka-l5-shield'
  | 'elka-l6-crown'
  | 'bris-l1-gem'
  | 'bris-l2-hex'
  | 'bris-l3-tusks'
  | 'bris-l4-wings'
  | 'bris-l5-shield'
  | 'bris-l6-crown'
  | 'noct-l1-gem'
  | 'noct-l2-hex'
  | 'noct-l3-moon'
  | 'noct-l4-wings'
  | 'noct-l5-shield'
  | 'noct-l6-crown'
  | 'loko-l1-gem'
  | 'loko-l2-hex'
  | 'loko-l3-boiler'
  | 'loko-l4-wings'
  | 'loko-l5-shield'
  | 'loko-l6-crown'
  | 'aeri-l1-gem'
  | 'aeri-l2-hex'
  | 'aeri-l3-talons'
  | 'aeri-l4-wings'
  | 'aeri-l5-shield'
  | 'aeri-l6-crown'
  | 'petr-l1-gem'
  | 'petr-l2-hex'
  | 'petr-l3-gaze'
  | 'petr-l4-wings'
  | 'petr-l5-shield'
  | 'petr-l6-crown'
  | 'medu-l1-gem'
  | 'medu-l2-hex'
  | 'medu-l3-serpents'
  | 'medu-l4-wings'
  | 'medu-l5-shield'
  | 'medu-l6-crown'
  | 'khim-l1-gem'
  | 'khim-l2-hex'
  | 'khim-l3-triad'
  | 'khim-l4-wings'
  | 'khim-l5-shield'
  | 'khim-l6-crown'
  | 'alar-l1-gem'
  | 'alar-l2-hex'
  | 'alar-l3-mane'
  | 'alar-l4-wings'
  | 'alar-l5-shield'
  | 'alar-l6-crown'
  | 'vekt-l1-gem'
  | 'vekt-l2-hex'
  | 'vekt-l3-blades'
  | 'vekt-l4-wings'
  | 'vekt-l5-shield'
  | 'vekt-l6-crown'
  | 'pris-l1-gem'
  | 'pris-l2-hex'
  | 'pris-l3-prism'
  | 'pris-l4-wings'
  | 'pris-l5-shield'
  | 'pris-l6-crown'
  | 'nix-l1-gem'
  | 'nix-l2-hex'
  | 'nix-l3-fangs'
  | 'nix-l4-wings'
  | 'nix-l5-shield'
  | 'nix-l6-crown'
  | 'bori-l1-gem'
  | 'bori-l2-hex'
  | 'bori-l3-anvil'
  | 'bori-l4-wings'
  | 'bori-l5-shield'
  | 'bori-l6-crown'
  | 'aeli-l1-gem'
  | 'aeli-l2-hex'
  | 'aeli-l3-thorns'
  | 'aeli-l4-wings'
  | 'aeli-l5-shield'
  | 'aeli-l6-crown'
  | 'malc-l1-gem'
  | 'malc-l2-hex'
  | 'malc-l3-hex'
  | 'malc-l4-wings'
  | 'malc-l5-shield'
  | 'malc-l6-crown'
  | 'igni-l1-gem'
  | 'igni-l2-hex'
  | 'igni-l3-magma'
  | 'igni-l4-wings'
  | 'igni-l5-shield'
  | 'igni-l6-crown';

export type PowerStyleId =
  | 'default'
  | 'sapphire-crest'
  | 'ironclad-sapphire'
  | 'crimson-core'
  | 'solar-gold'
  | 'void-amethyst'
  | 'emerald-jade'
  | 'gunmetal-steel'
  | 'ember-steel-disc'
  | 'ember-octagon'
  | 'ember-cogwheel'
  | 'ember-winged-orb'
  | 'ember-shield-seal'
  | 'ember-mythic-star'
  | 'frost-l1-prism'
  | 'frost-l2-hex-seal'
  | 'frost-l3-shard-gear'
  | 'frost-l4-wing-crest'
  | 'frost-l5-aegis-shield'
  | 'frost-l6-sovereign'
  | 'volt-l1-capacitor'
  | 'volt-l2-hex-coil'
  | 'volt-l3-spark-gear'
  | 'volt-l4-wing-dynamo'
  | 'volt-l5-storm-aegis'
  | 'volt-l6-maelstrom-seal'
  | 'terra-l1-boulder'
  | 'terra-l2-hex-granite'
  | 'terra-l3-rune-gear'
  | 'terra-l4-crag-wings'
  | 'terra-l5-bulwark'
  | 'terra-l6-caldera-star'
  | 'blight-l1-vial'
  | 'blight-l2-scale-hex'
  | 'blight-l3-thorn-gear'
  | 'blight-l4-viper-wings'
  | 'blight-l5-toxin-shield'
  | 'blight-l6-hydra-seal'
  | 'dawn-l1-sunorb'
  | 'dawn-l2-prism-hex'
  | 'dawn-l3-halo-gear'
  | 'dawn-l4-seraph-wings'
  | 'dawn-l5-holy-aegis'
  | 'dawn-l6-celestial-star'
  | 'dusk-l1-eclipse'
  | 'dusk-l2-astral-hex'
  | 'dusk-l3-astrolabe'
  | 'dusk-l4-void-wings'
  | 'dusk-l5-rift-shield'
  | 'dusk-l6-astral-star'
  | 'crimson-l1-ruby'
  | 'crimson-l2-forged-hex'
  | 'crimson-l3-war-gear'
  | 'crimson-l4-blood-wings'
  | 'crimson-l5-iron-aegis'
  | 'crimson-l6-infernal-star'
  | 'tide-l1-pearl'
  | 'tide-l2-hex-wave'
  | 'tide-l3-maelstrom-gear'
  | 'tide-l4-kraken-wings'
  | 'tide-l5-abyssal-bulwark'
  | 'tide-l6-leviathan-star'
  | 'zephyr-l1-feather'
  | 'zephyr-l2-hex-arrow'
  | 'zephyr-l3-storm-gear'
  | 'zephyr-l4-falcon-wings'
  | 'zephyr-l5-sky-shield'
  | 'zephyr-l6-tempest-star'
  | 'howl-l1-skull-disc'
  | 'howl-l2-hex-claw'
  | 'howl-l3-spectral-gear'
  | 'howl-l4-nether-wings'
  | 'howl-l5-bone-shield'
  | 'howl-l6-cerberus-star'
  | 'vow-l1-gear-disc'
  | 'vow-l2-hex-iron'
  | 'vow-l3-furnace-cog'
  | 'vow-l4-steam-dynamo'
  | 'vow-l5-rampart-aegis'
  | 'vow-l6-colossus-star'
  | 'pyre-l1-solar-disc'
  | 'pyre-l2-hex-fire'
  | 'pyre-l3-sun-cogwheel'
  | 'pyre-l4-phoenix-wings'
  | 'pyre-l5-solstice-shield'
  | 'pyre-l6-supernova-star'
  | 'drak-l1-gem'
  | 'drak-l2-hex'
  | 'drak-l3-gear'
  | 'drak-l4-wing'
  | 'drak-l5-shield'
  | 'drak-l6-star'
  | 'val-l1-gem'
  | 'val-l2-hex'
  | 'val-l3-gear'
  | 'val-l4-wing'
  | 'val-l5-shield'
  | 'val-l6-star'
  | 'umb-l1-gem'
  | 'umb-l2-hex'
  | 'umb-l3-gear'
  | 'umb-l4-wing'
  | 'umb-l5-shield'
  | 'umb-l6-star'
  | 'zephyr-l3-cyclone-cog'
  | 'zephyr-l4-thunder-wings'
  | 'zephyr-l5-typhoon-aegis'
  | 'zephyr-l6-tempest-star'
  | 'tide-l1-pearl-orb'
  | 'tide-l2-wave-hex'
  | 'tide-l3-current-cog'
  | 'tide-l4-trench-wings'
  | 'tide-l5-deep-bulwark'
  | 'tide-l6-oceanic-star'
  | 'zephyr-l1-gale-feather'
  | 'zephyr-l2-arrow-hex'
  | 'sylph-l1-gem'
  | 'sylph-l2-hex'
  | 'sylph-l3-gear'
  | 'sylph-l4-wing'
  | 'sylph-l5-shield'
  | 'sylph-l6-star'
  | 'vorg-l1-gem'
  | 'vorg-l2-hex'
  | 'vorg-l3-gear'
  | 'vorg-l4-wing'
  | 'vorg-l5-shield'
  | 'vorg-l6-star'
  | 'astr-l1-gem'
  | 'astr-l2-hex'
  | 'astr-l3-gear'
  | 'astr-l4-wing'
  | 'astr-l5-shield'
  | 'astr-l6-star'
  | 'mala-l1-gem'
  | 'mala-l2-hex'
  | 'mala-l3-gear'
  | 'mala-l4-wing'
  | 'mala-l5-shield'
  | 'mala-l6-star'
  | 'nyx-l1-gem'
  | 'nyx-l2-hex'
  | 'nyx-l3-gear'
  | 'nyx-l4-wing'
  | 'nyx-l5-shield'
  | 'nyx-l6-star'
  | 'thorn-l1-gem'
  | 'thorn-l2-hex'
  | 'thorn-l3-gear'
  | 'thorn-l4-wing'
  | 'thorn-l5-shield'
  | 'thorn-l6-star'
  | 'kryo-l1-gem'
  | 'kryo-l2-hex'
  | 'kryo-l3-gear'
  | 'kryo-l4-wing'
  | 'kryo-l5-shield'
  | 'kryo-l6-star'
  | 'aure-l1-gem'
  | 'aure-l2-hex'
  | 'aure-l3-gear'
  | 'aure-l4-wing'
  | 'aure-l5-shield'
  | 'aure-l6-star'
  | 'vcal-l1-gem'
  | 'vcal-l2-hex'
  | 'vcal-l3-gear'
  | 'vcal-l4-wing'
  | 'vcal-l5-shield'
  | 'vcal-l6-star'
  | 'vwng-l1-gem'
  | 'vwng-l2-hex'
  | 'vwng-l3-gear'
  | 'vwng-l4-wing'
  | 'vwng-l5-shield'
  | 'vwng-l6-star'
  | 'cind-l1-gem'
  | 'cind-l2-hex'
  | 'cind-l3-gear'
  | 'cind-l4-wing'
  | 'cind-l5-shield'
  | 'cind-l6-star'
  | 'bslt-l1-gem'
  | 'bslt-l2-hex'
  | 'bslt-l3-gear'
  | 'bslt-l4-wing'
  | 'bslt-l5-shield'
  | 'bslt-l6-star'
  | 'slrn-l1-gem'
  | 'slrn-l2-hex'
  | 'slrn-l3-gear'
  | 'slrn-l4-wing'
  | 'slrn-l5-shield'
  | 'slrn-l6-star'
  | 'plag-l1-gem'
  | 'plag-l2-hex'
  | 'plag-l3-gear'
  | 'plag-l4-wing'
  | 'plag-l5-shield'
  | 'plag-l6-star'
  | 'rftw-l1-gem'
  | 'rftw-l2-hex'
  | 'rftw-l3-gear'
  | 'rftw-l4-wing'
  | 'rftw-l5-shield'
  | 'rftw-l6-star'
  | 'glac-l1-gem'
  | 'glac-l2-hex'
  | 'glac-l3-gear'
  | 'glac-l4-wing'
  | 'glac-l5-shield'
  | 'glac-l6-star'
  | 'morg-l1-gem'
  | 'morg-l2-hex'
  | 'morg-l3-gear'
  | 'morg-l4-wing'
  | 'morg-l5-shield'
  | 'morg-l6-star'
  | 'kenj-l1-gem'
  | 'kenj-l2-hex'
  | 'kenj-l3-gear'
  | 'kenj-l4-wing'
  | 'kenj-l5-shield'
  | 'kenj-l6-star'
  | 'thal-l1-gem'
  | 'thal-l2-hex'
  | 'thal-l3-gear'
  | 'thal-l4-wing'
  | 'thal-l5-shield'
  | 'thal-l6-star'
  | 'vesp-l1-gem'
  | 'vesp-l2-hex'
  | 'vesp-l3-gear'
  | 'vesp-l4-wing'
  | 'vesp-l5-shield'
  | 'vesp-l6-star'
  | 'kair-l1-gem'
  | 'kair-l2-hex'
  | 'kair-l3-gear'
  | 'kair-l4-wing'
  | 'kair-l5-shield'
  | 'kair-l6-star'
  | 'ursa-l1-gem'
  | 'ursa-l2-hex'
  | 'ursa-l3-gear'
  | 'ursa-l4-wing'
  | 'ursa-l5-shield'
  | 'ursa-l6-star'
  | 'rave-l1-gem'
  | 'rave-l2-hex'
  | 'rave-l3-gear'
  | 'rave-l4-wing'
  | 'rave-l5-shield'
  | 'rave-l6-star'
  | 'lumi-l1-gem'
  | 'lumi-l2-hex'
  | 'lumi-l3-gear'
  | 'lumi-l4-wing'
  | 'lumi-l5-shield'
  | 'lumi-l6-star'
  | 'vant-l1-gem'
  | 'vant-l2-hex'
  | 'vant-l3-gear'
  | 'vant-l4-wing'
  | 'vant-l5-shield'
  | 'vant-l6-star'
  | 'chel-l1-gem'
  | 'chel-l2-hex'
  | 'chel-l3-gear'
  | 'chel-l4-wing'
  | 'chel-l5-shield'
  | 'chel-l6-star'
  | 'kits-l1-gem'
  | 'kits-l2-hex'
  | 'kits-l3-gear'
  | 'kits-l4-wing'
  | 'kits-l5-shield'
  | 'kits-l6-star'
  | 'arac-l1-gem'
  | 'arac-l2-hex'
  | 'arac-l3-gear'
  | 'arac-l4-wing'
  | 'arac-l5-shield'
  | 'arac-l6-star'
  | 'cele-l1-gem'
  | 'cele-l2-hex'
  | 'cele-l3-gear'
  | 'cele-l4-wing'
  | 'cele-l5-shield'
  | 'cele-l6-star'
  | 'halv-l1-gem'
  | 'halv-l2-hex'
  | 'halv-l3-gear'
  | 'halv-l4-wing'
  | 'halv-l5-shield'
  | 'halv-l6-star'
  | 'sekh-l1-gem'
  | 'sekh-l2-hex'
  | 'sekh-l3-gear'
  | 'sekh-l4-wing'
  | 'sekh-l5-shield'
  | 'sekh-l6-star'
  | 'myce-l1-gem'
  | 'myce-l2-hex'
  | 'myce-l3-gear'
  | 'myce-l4-wing'
  | 'myce-l5-shield'
  | 'myce-l6-star'
  | 'neph-l1-gem'
  | 'neph-l2-hex'
  | 'neph-l3-gear'
  | 'neph-l4-wing'
  | 'neph-l5-shield'
  | 'neph-l6-star'
  | 'goro-l1-gem'
  | 'goro-l2-hex'
  | 'goro-l3-gear'
  | 'goro-l4-wing'
  | 'goro-l5-shield'
  | 'goro-l6-star'
  | 'neri-l1-gem'
  | 'neri-l2-hex'
  | 'neri-l3-gear'
  | 'neri-l4-wing'
  | 'neri-l5-shield'
  | 'neri-l6-star'
  | 'vals-l1-gem'
  | 'vals-l2-hex'
  | 'vals-l3-gear'
  | 'vals-l4-wing'
  | 'vals-l5-shield'
  | 'vals-l6-star'
  | 'uros-l1-gem'
  | 'uros-l2-hex'
  | 'uros-l3-gear'
  | 'uros-l4-wing'
  | 'uros-l5-shield'
  | 'uros-l6-star'
  | 'somn-l1-gem'
  | 'somn-l2-hex'
  | 'somn-l3-gear'
  | 'somn-l4-wing'
  | 'somn-l5-shield'
  | 'somn-l6-star'
  | 'antl-l1-gem'
  | 'antl-l2-hex'
  | 'antl-l3-gear'
  | 'antl-l4-wing'
  | 'antl-l5-shield'
  | 'antl-l6-star'
  | 'kark-l1-gem'
  | 'kark-l2-hex'
  | 'kark-l3-gear'
  | 'kark-l4-wing'
  | 'kark-l5-shield'
  | 'kark-l6-star'
  | 'lili-l1-gem'
  | 'lili-l2-hex'
  | 'lili-l3-gear'
  | 'lili-l4-wing'
  | 'lili-l5-shield'
  | 'lili-l6-star'
  | 'vexh-l1-gem'
  | 'vexh-l2-hex'
  | 'vexh-l3-gear'
  | 'vexh-l4-wing'
  | 'vexh-l5-shield'
  | 'vexh-l6-star'
  | 'zafi-l1-gem'
  | 'zafi-l2-hex'
  | 'zafi-l3-gear'
  | 'zafi-l4-wing'
  | 'zafi-l5-shield'
  | 'zafi-l6-star'
  | 'elka-l1-gem'
  | 'elka-l2-hex'
  | 'elka-l3-gear'
  | 'elka-l4-wing'
  | 'elka-l5-shield'
  | 'elka-l6-star'
  | 'bris-l1-gem'
  | 'bris-l2-hex'
  | 'bris-l3-gear'
  | 'bris-l4-wing'
  | 'bris-l5-shield'
  | 'bris-l6-star'
  | 'noct-l1-gem'
  | 'noct-l2-hex'
  | 'noct-l3-gear'
  | 'noct-l4-wing'
  | 'noct-l5-shield'
  | 'noct-l6-star'
  | 'loko-l1-gem'
  | 'loko-l2-hex'
  | 'loko-l3-gear'
  | 'loko-l4-wing'
  | 'loko-l5-shield'
  | 'loko-l6-star'
  | 'aeri-l1-gem'
  | 'aeri-l2-hex'
  | 'aeri-l3-gear'
  | 'aeri-l4-wing'
  | 'aeri-l5-shield'
  | 'aeri-l6-star'
  | 'petr-l1-gem'
  | 'petr-l2-hex'
  | 'petr-l3-gear'
  | 'petr-l4-wing'
  | 'petr-l5-shield'
  | 'petr-l6-star'
  | 'medu-l1-gem'
  | 'medu-l2-hex'
  | 'medu-l3-gear'
  | 'medu-l4-wing'
  | 'medu-l5-shield'
  | 'medu-l6-star'
  | 'khim-l1-gem'
  | 'khim-l2-hex'
  | 'khim-l3-gear'
  | 'khim-l4-wing'
  | 'khim-l5-shield'
  | 'khim-l6-star'
  | 'alar-l1-gem'
  | 'alar-l2-hex'
  | 'alar-l3-gear'
  | 'alar-l4-wing'
  | 'alar-l5-shield'
  | 'alar-l6-star'
  | 'vekt-l1-gem'
  | 'vekt-l2-hex'
  | 'vekt-l3-gear'
  | 'vekt-l4-wing'
  | 'vekt-l5-shield'
  | 'vekt-l6-star'
  | 'pris-l1-gem'
  | 'pris-l2-hex'
  | 'pris-l3-gear'
  | 'pris-l4-wing'
  | 'pris-l5-shield'
  | 'pris-l6-star'
  | 'nix-l1-gem'
  | 'nix-l2-hex'
  | 'nix-l3-gear'
  | 'nix-l4-wing'
  | 'nix-l5-shield'
  | 'nix-l6-star'
  | 'bori-l1-gem'
  | 'bori-l2-hex'
  | 'bori-l3-gear'
  | 'bori-l4-wing'
  | 'bori-l5-shield'
  | 'bori-l6-star'
  | 'aeli-l1-gem'
  | 'aeli-l2-hex'
  | 'aeli-l3-gear'
  | 'aeli-l4-wing'
  | 'aeli-l5-shield'
  | 'aeli-l6-star'
  | 'malc-l1-gem'
  | 'malc-l2-hex'
  | 'malc-l3-gear'
  | 'malc-l4-wing'
  | 'malc-l5-shield'
  | 'malc-l6-star'
  | 'igni-l1-gem'
  | 'igni-l2-hex'
  | 'igni-l3-gear'
  | 'igni-l4-wing'
  | 'igni-l5-shield'
  | 'igni-l6-star';

export type TypeShapeId =
  | 'default'
  | 'warrior-helm'
  | 'ember-medallion'
  | 'frost-crystal'
  | 'storm-coil'
  | 'earth-monolith'
  | 'venom-chalice'
  | 'solar-halo'
  | 'void-astrolabe'
  | 'blood-signet'
  | 'tidal-trident'
  | 'tempest-bow'
  | 'wolf-fang'
  | 'cog-anvil'
  | 'phoenix-feather'
  | 'sylph-blossom'
  | 'dread-scythe'
  | 'astral-orrery'
  | 'hellfire-maul'
  | 'venom-dagger'
  | 'thorn-totem'
  | 'cryo-halberd'
  | 'radiant-lion'
  | 'plasma-coil'
  | 'banshee-wing'
  | 'hellhound-fang'
  | 'obsidian-bastion'
  | 'celestial-lance'
  | 'alchemical-flask'
  | 'chrono-hourglass'
  | 'glacier-crest'
  | 'grave-sigil'
  | 'storm-katana'
  | 'kraken-coil'
  | 'crimson-goblet'
  | 'sunfist-seal'
  | 'bear-totem'
  | 'storm-compass'
  | 'lantern-sigil'
  | 'hunter-cross'
  | 'world-shell'
  | 'nine-tails'
  | 'widow-sigil'
  | 'dawn-horn'
  | 'berserk-rune'
  | 'sphinx-eye'
  | 'spore-cap'
  | 'cloud-fin'
  | 'oni-mask'
  | 'abyss-trident'
  | 'clockwork-key'
  | 'ouroboros-ring'
  | 'dreamcatcher'
  | 'jackalope-horn'
  | 'crystal-claw'
  | 'hex-heart'
  | 'hollow-helm'
  | 'djinn-lamp'
  | 'heartwood-antler'
  | 'boar-tusk'
  | 'lunar-moth'
  | 'iron-boiler'
  | 'storm-talons'
  | 'stonegaze-eye'
  | 'serpent-lock'
  | 'triad-fang'
  | 'storm-feather'
  | 'void-claw'
  | 'prism-heart'
  | 'void-fang'
  | 'forge-anvil'
  | 'thorn-bow'
  | 'hexblood-sigil'
  | 'magma-core'
  | 'hexagon'
  | 'diamond'
  | 'shield'
  | 'octagon'
  | 'square';

export type CardAttackRange = 'melee' | 'ranged' | 'hybrid' | 'flank';

export type AttackIconId =
  | 'sword'
  | 'swords'
  | 'axe'
  | 'flame'
  | 'zap'
  | 'bolt'
  | 'skull'
  | 'crosshair'
  | 'none';

export type HealthIconId =
  | 'heart'
  | 'shield'
  | 'heart-pulse'
  | 'sparkles'
  | 'droplet'
  | 'plus'
  | 'gem'
  | 'none';

export type CardType = 'unit' | 'spell';

export type SpellTargetMode =
  | 'enemy-unit'
  | 'ally-unit'
  | 'any-unit'
  | 'all-enemies'
  | 'all-allies'
  | 'none';

export type SpellEffectKind =
  | 'slay-below-hp'
  | 'damage'
  | 'aoe-damage'
  | 'heal'
  | 'shield'
  | 'draw'
  | 'gain-power'
  | 'curse-burn'
  | 'curse-poison';

export interface SpellEffectConfig {
  kind: SpellEffectKind;
  /** HP threshold for conditional execute spells such as Soul Reaping (< 200 HP). */
  thresholdHp?: number;
  /** Primary numeric magnitude (damage, heal, shield, draw count, etc.). */
  value?: number;
  /** Bonus Power added to the caster's current pool on cast (e.g. +2 Power). */
  bonusPower?: number;
  /** Optional turn duration for lingering burn/poison/shield effects. */
  durationTurns?: number;
}

export type SpellPortraitFrameStyle = 'none' | 'stone' | 'bronze' | 'iron' | 'emerald' | 'gold';

export interface SpellScrollConfig {
  /** Whether to show the bottom card title overlay ("SOUL REAPING") while rolled shut (default false). */
  showClosedTitle?: boolean;
  /** School banner text scale % (65 - 140, default 100). */
  bannerScale?: number;
  /** Banner text curved arch amount (-16 to +16, default 4). */
  bannerCurve?: number;
  /** Banner text line incline/tilt degrees (-12 to +12, default 0). */
  bannerTiltDeg?: number;
  /** Banner vertical offset % (-6 to +6, default -0.4). */
  bannerOffsetY?: number;
  /** Banner letter spacing in em (0 - 0.25, default 0.05). */
  bannerLetterSpacing?: number;
  /** Banner text color preset ('bone' = classic cream-white, 'element' = school tint). */
  bannerColor?: 'bone' | 'element';
  /** Inner portrait aperture width % (48 - 74, default 60.5). */
  portraitWidthPct?: number;
  /** Inner portrait aperture height % (50 - 78, default 65.5). */
  portraitHeightPct?: number;
  /** Inner portrait aperture horizontal offset % (-10 to +10, default -0.3). */
  portraitOffsetX?: number;
  /** Inner portrait aperture vertical offset % (-10 to +10, default -0.8). */
  portraitOffsetY?: number;
  /** Inner frame style around portrait inside scroll ('none' | 'stone' | 'bronze' | 'iron' | 'emerald' | 'gold'). */
  portraitFrameStyle?: SpellPortraitFrameStyle;
  /** Inner portrait frame border thickness px (0 - 8, default 0). */
  portraitBorderPx?: number;
  /** Inner portrait corner radius px (0 - 20, default 0). */
  portraitRadiusPx?: number;
  /** Outer scroll frame horizontal scale % (80 - 120, default 100). */
  scrollFrameScaleX?: number;
  /** Outer scroll frame vertical scale % (80 - 120, default 100). */
  scrollFrameScaleY?: number;
  /** Bottom wooden/brass scroll rod vertical thickness % (30 - 125, default 100). */
  bottomBarThickness?: number;
  /** Bottom scroll rod vertical position adjustment % (-10 to +10, default 0). */
  bottomBarOffsetY?: number;
  /** Unified scroll card width % (60 - 160, default 100). Scales frame + portrait + parchment together. */
  scrollWidthPct?: number;
  /** Unified scroll card length/height % (60 - 160, default 100). Scales frame + portrait + parchment together. */
  scrollHeightPct?: number;
  /** Power badge horizontal offset % (-12 to +12, default 0). */
  powerOffsetX?: number;
  /** Power badge vertical offset % (-12 to +12, default 0). */
  powerOffsetY?: number;
  /** Power badge text scale % (65 - 150, default 100). */
  powerScale?: number;
  /** School banner horizontal offset % (-12 to +12, default 0). */
  bannerOffsetX?: number;
  /** Unrolled parchment copy horizontal offset % (-24 to +24, default 0). */
  textOffsetX?: number;
  /** Unrolled parchment copy vertical offset % (-24 to +24, default 0). */
  textOffsetY?: number;
  /** Unrolled parchment copy master scale % (65 - 150, default 100). */
  textScale?: number;
  /** Card title extra vertical nudge inside parchment (-20 to +20 px, default 0). */
  titleOffsetY?: number;
  /** Card title font scale % (70 - 150, default 100). */
  titleFontScale?: number;
  /** Effect body extra vertical nudge inside parchment (-20 to +20 px, default 0). */
  effectTextOffsetY?: number;
  /** Effect body font scale % (70 - 150, default 100). */
  effectFontScale?: number;
  /** Effect body line-height multiplier (1.0 - 1.8, default 1.35). */
  textLineHeight?: number;
}

export interface CardData {
  id: string;
  name: string;
  /** Card category: 'unit' (default monster/hero) or 'spell' (chained scroll spell). */
  cardType?: CardType;
  /** Spell school ribbon label on chained scroll header (e.g. 'NECROMANCY', 'PYROMANCY'). */
  spellSchool?: string;
  /** Targeting rule when casting this spell from hand. */
  spellTarget?: SpellTargetMode;
  /** Structured gameplay effect configuration executed when the spell resolves. */
  spellEffect?: SpellEffectConfig;
  /** Per-card chained spell scroll layout, banner, portrait fit, scale & text positioning. */
  spellScrollConfig?: SpellScrollConfig;
  /** Optional Target Impact VFX effect ID played on target units when casting this spell. */
  spellImpactEffect?: TargetImpactEffectId;
  /** Optional cast trigger behavior note/timing ('instant-burst' | 'on-cast' | 'lingering-turn'). */
  spellCastTrigger?: 'instant-burst' | 'on-cast' | 'lingering-turn';
  element: ElementType;
  /** Optional second element/type (up to 2 types per forged card). */
  secondaryElement?: ElementType;
  power: number; // 0 - 100
  attack: number; // 0 - 1000
  health: number; // 0 - 1000 (0 allowed for spells)
  rarity: RarityTier;
  effectText: string;
  artKey: ArtPresetKey;
  customArtUrl?: string;
  sockets: PowerSocketId[]; // Up to 5
  /** Optional subtitle / epithet shown on card forge & unclassic style footer. */
  subtitle?: string;
  /** Custom hex text color for the card name. */
  nameColor?: string;
  /** Optional creature classification (e.g. DEMON / FIEND, DRAGON, UNDEAD). */
  classification?: string;
  /** Custom hex text color for the card classification/subline. */
  classificationColor?: string;
  /** Preferred combat lane / attack range tag from Card Forge. */
  attackRange?: CardAttackRange;
  /** Decorative card frame preset (e.g. default, flame-x). */
  cardFrame?: CardFrameId;
  /** Card layout/badge presentation style (classic or unclassic-basic). */
  cardStyle?: CardStyleId;
  /** Optional bottom-center crest button emblem preset. */
  crestButton?: CrestButtonId;
  /** Power orb / badge visual style preset. */
  powerStyle?: PowerStyleId;
  /** Element / Type emblem silhouette shape (default circle or custom shapes). */
  typeShape?: TypeShapeId;
  /** Legacy uniform Element / Type emblem size percentage (kept for backward compatibility). */
  typeScale?: number;
  /** Element / Type emblem width percentage (25 - 300, default 100). */
  typeWidth?: number;
  /** Element / Type emblem height percentage (25 - 300, default 100). */
  typeHeight?: number;
  /** Element / Type emblem horizontal offset in pixels (-40 to 40, default 0). */
  typeOffsetX?: number;
  /** Element / Type emblem vertical offset in pixels (-40 to 40, default 0). */
  typeOffsetY?: number;
  /** Legacy uniform per-card size percentage (kept for backward compatibility). */
  cardScale?: number;
  /** Per-card width percentage (50 - 200, default 100). */
  cardWidth?: number;
  /** Per-card height percentage (50 - 200, default 100). */
  cardHeight?: number;
  /** Portrait zoom scale percentage (80 - 150, default 100). */
  artScale?: number;
  /** Portrait horizontal pan percentage (-50 to 50, default 0). */
  artPanX?: number;
  /** Portrait vertical pan percentage (-50 to 50, default 0). */
  artPanY?: number;
  /** Custom ATK icon preset (default 'sword'). */
  attackIcon?: AttackIconId;
  /** Custom hex color for ATK stat value. */
  attackColor?: string;
  /** Custom hex color for ATK icon. */
  attackIconColor?: string;
  /** ATK stat & icon size percentage (60 - 160, default 100). */
  attackSize?: number;
  /** ATK horizontal offset in pixels (-24 to 24, default 0). */
  attackOffsetX?: number;
  /** ATK vertical offset in pixels (-24 to 24, default 0). */
  attackOffsetY?: number;
  /** Custom HEALTH icon preset (default 'heart'). */
  healthIcon?: HealthIconId;
  /** Custom hex color for HEALTH stat value. */
  healthColor?: string;
  /** Custom hex color for HEALTH icon. */
  healthIconColor?: string;
  /** HEALTH stat & icon size percentage (60 - 160, default 100). */
  healthSize?: number;
  /** HEALTH horizontal offset in pixels (-24 to 24, default 0). */
  healthOffsetX?: number;
  /** HEALTH vertical offset in pixels (-24 to 24, default 0). */
  healthOffsetY?: number;
  /** When summoned, draw this many cards from your deck into your hand. */
  drawOnSummon?: number;
  isCustom?: boolean;
  createdAt?: number;
  /** Effect Trigger forge recipe (effect + visual + duration), when configured. */
  effectTrigger?: EffectTriggerRecipe;
  /** Artwork saved per effect mode, so switching modes in step 2 recalls it. */
  effectArtByMode?: EffectArtByMode;
  /** Trigger duration saved per effect mode, so each effect keeps its own. */
  effectDurationByMode?: EffectDurationByMode;
  /** Default attack mode used in battle (wheel selection). */
  attackMode?: EffectModeId;
  /** Default attack projectile/beam art chosen in the Attack Modes forge. */
  attackArt?: AttackArtId;
  /** Attack projectile/beam art saved per attack mode. */
  attackArtByMode?: Partial<Record<EffectModeId, AttackArtId>>;
  /** Summoning art this card rises with (ring, beams and sparks). */
  summonArt?: SummonArtId;
  /** Up to 5 ability wheel slots configured in Trigger Abilities. */
  effectSlots?: CardWheelSlot[];
  /** Visual aura artwork customized per 5-slot wheel ability in Art & Arena Forge. */
  effectArtByWheel?: WheelEffectArtMap;
  /** Aura trigger duration customized per wheel ability (null = infinite). */
  effectDurationByWheel?: WheelEffectDurationMap;
  /** Attack / cast VFX projectile art customized per wheel ability. */
  attackArtByWheel?: WheelAttackArtMap;
  /** Scroll wheel node socket shape customized for this card. */
  wheelShape?: WheelShapeId;
  /** Extended trigger & behavior rules configured in Card Effects Studio. */
  effectRuleMeta?: CardEffectRuleMeta;
  /** Animated card attack sequence (e.g. 6-frame GIF + sprite sheet attack). */
  attackSequence?: CardAttackSequenceId;
  /** Per-card attack animation playback speed multiplier (0.25 to 3.0, default 1.0). */
  attackSpeed?: number;
  /** Per-card attack animation smoothness (0 to 100, default 70). */
  attackSmoothness?: number;
  /** When true on Extract Z1/Z2, keeps the empty scene location backdrop visible inside the static card frame. */
  attackBreakoutShowLocation?: boolean;
  /** Current or default Extract Z3 Super Power hold duration cap in ms (starts at 2000ms, upgrades 2000 -> 4000 -> 6000). */
  superPowerCapMs?: number;
  /** Custom transparent animated GIF exported from Movie Studio for this card. */
  customAttackGifUrl?: string;
  /** Custom horizontal transparent RGBA sprite strip for smooth variable-speed playback. */
  customAttackStripUrl?: string;
  /** Frame count in customAttackStripUrl (default 6). */
  customAttackFrameCount?: number;
  /** When true, a custom-movie-gif hides and replaces the static card art during strike (Extract Y mode). */
  customAttackReplacesCard?: boolean;
  /** Custom attack overlay width % relative to the card slot (default 145). */
  customAttackBoxWidthPct?: number;
  /** Custom attack overlay height % relative to the card slot (default 145). */
  customAttackBoxHeightPct?: number;
  /** Custom attack overlay horizontal center % relative to the card slot (default 50). */
  customAttackCenterLeftPct?: number;
  /** Custom attack overlay vertical center % relative to the card slot (default 50). */
  customAttackCenterTopPct?: number;
  /** Animated card summoning-into-the-field sequence (Extract Y HD portal emergence). */
  summonSequence?: CardSummonSequenceId;
  /** Per-card summon animation playback speed multiplier (0.25 to 3.0, default 1.0). */
  summonSpeed?: number;
  /** Per-card summon animation smoothness (0 to 100, default 85). */
  summonSmoothness?: number;
  /** Custom transparent animated GIF exported from Movie Studio for summoning. */
  customSummonGifUrl?: string;
  /** Custom horizontal transparent RGBA sprite strip for HD 60fps summoning. */
  customSummonStripUrl?: string;
  /** Frame count in customSummonStripUrl (default 6). */
  customSummonFrameCount?: number;
  /** When true, custom summon sequence replaces the static card shell during emergence. */
  customSummonReplacesCard?: boolean;
  /** Custom summon overlay width % relative to the card slot. */
  customSummonBoxWidthPct?: number;
  /** Custom summon overlay height % relative to the card slot. */
  customSummonBoxHeightPct?: number;
  /** Custom summon overlay horizontal center % relative to the card slot. */
  customSummonCenterLeftPct?: number;
  /** Custom summon overlay vertical center % relative to the card slot. */
  customSummonCenterTopPct?: number;
  /** Animated card ability-activation sequence (e.g. Extract Y Draw Card). */
  abilitySequence?: CardAbilitySequenceId;
  /** Per-card ability animation playback speed multiplier (0.25 to 3.0, default 1.0). */
  abilitySpeed?: number;
  /** Per-card ability animation smoothness (0 to 100, default 85). */
  abilitySmoothness?: number;
  /** Custom transparent animated GIF exported from Movie Studio for wheel ability activation. */
  customAbilityGifUrl?: string;
  /** Custom horizontal transparent RGBA sprite strip for HD 60fps wheel ability playback. */
  customAbilityStripUrl?: string;
  /** Frame count in customAbilityStripUrl (default 6). */
  customAbilityFrameCount?: number;
  /** When true, custom ability sequence replaces static card art while activating. */
  customAbilityReplacesCard?: boolean;
  /** Custom ability overlay width % relative to the card slot. */
  customAbilityBoxWidthPct?: number;
  /** Custom ability overlay height % relative to the card slot. */
  customAbilityBoxHeightPct?: number;
  /** Custom ability overlay horizontal center % relative to the card slot. */
  customAbilityCenterLeftPct?: number;
  /** Custom ability overlay vertical center % relative to the card slot. */
  customAbilityCenterTopPct?: number;
}

export type CardAttackSequenceId =
  | 'none'
  | 'terrabane-hammer-strike'
  | 'terrabane-extract-z1-strike'
  | 'terrabane-extract-z2-strike'
  | 'terrabane-lvl1-xxv-breakout-strike'
  | 'terrabane-lvl2-monolith-quake'
  | 'terrabane-lvl2-basalt-cleave'
  /** @deprecated Legacy LVL 2 attack; resolves to 'terrabane-lvl2-monolith-quake' (kept for saved cards/presets). */
  | 'terrabane-lvl2-fury-strike'
  | 'malakor-caldera-strike'
  | 'custom-movie-gif';

export type CardSummonSequenceId =
  | 'none'
  | 'terrabane-summon-rise'
  | 'malakor-summon-erupt'
  | 'custom-movie-summon';

export type CardAbilitySequenceId =
  | 'none'
  | 'terrabane-ability-draw'
  | 'spell-scroll-unroll'
  | 'custom-movie-ability';

export interface ExtractYPreset {
  id: string;
  name: string;
  characterKey: 'malakor' | 'terrabane';
  mode: 'summon' | 'ability' | 'attack';
  vfxCategory: BattlefieldVfxCategoryId;
  vfxIntensity: number;
  vfxSpeed: number;
  vfxColorPreset: 'magma' | 'void' | 'emerald' | 'frost';
  attackSequence: CardAttackSequenceId;
  attackSpeed: number;
  attackSmoothness: number;
  summonSequence: CardSummonSequenceId;
  summonSpeed: number;
  summonSmoothness: number;
  abilitySequence?: CardAbilitySequenceId;
  abilitySpeed?: number;
  abilitySmoothness?: number;
  updatedAt: number;
  isBuiltIn?: boolean;
}

export interface CharacterAbilityPreset {
  id: string;
  name: string;
  cardId: string;
  cardName: string;
  wheelShape: WheelShapeId;
  effectSlots: CardWheelSlot[];
  effectRuleMeta?: CardEffectRuleMeta;
  abilitySequence?: CardAbilitySequenceId;
  abilitySpeed?: number;
  abilitySmoothness?: number;
  summonSequence?: CardSummonSequenceId;
  summonSpeed?: number;
  summonSmoothness?: number;
  attackSequence?: CardAttackSequenceId;
  attackSpeed?: number;
  attackSmoothness?: number;
  attackBreakoutShowLocation?: boolean;
  superPowerCapMs?: number;
  updatedAt: number;
  isAutoSaved?: boolean;
  isBuiltIn?: boolean;
}

export interface ForgePreset {
  id: string;
  name: string;
  power: number;
  attack: number;
  health: number;
  cardFrame: CardFrameId;
  cardStyle: CardStyleId;
  crestButton?: CrestButtonId;
  powerStyle: PowerStyleId;
  typeShape: TypeShapeId;
  typeWidth: number;
  typeHeight: number;
  typeOffsetX: number;
  typeOffsetY: number;
  cardWidth: number;
  cardHeight: number;
  nameColor?: string;
  classificationColor?: string;
  attackIcon?: AttackIconId;
  attackColor?: string;
  attackIconColor?: string;
  attackSize?: number;
  attackOffsetX?: number;
  attackOffsetY?: number;
  healthIcon?: HealthIconId;
  healthColor?: string;
  healthIconColor?: string;
  healthSize?: number;
  healthOffsetX?: number;
  healthOffsetY?: number;
  cardName?: string;
  subtitle?: string;
  subtitleEnabled?: boolean;
  rarity?: RarityTier;
  elements?: ElementType[];
  classification?: string;
  attackRange?: CardAttackRange;
  effectText?: string;
  effectTextEnabled?: boolean;
  artKey?: ArtPresetKey;
  customArtUrl?: string;
  artScale?: number;
  artPanX?: number;
  artPanY?: number;
  cardType?: CardType;
  spellSchool?: string;
  spellTarget?: SpellTargetMode;
  spellEffect?: SpellEffectConfig;
  spellScrollConfig?: SpellScrollConfig;
  createdAt: number;
}

export interface StatusState {
  burn: number; // damage per turn tick
  burnTurns: number; // remaining burn turns
  curse: number; // skull curse stacks (up to 2 orbiting skulls; weakens ATK 25% & steals 60 HP on enemy skill)
  poison: number; // toxic tick damage
  poisonTurns: number; // remaining poison turns
  armor: number; // absorb shield
  reflectRatio: number; // 0..0.30 reflected damage while shield/ward active
  haste: number; // boosts next ability/attack damage & overcharge
}

export interface CombatantState {
  card: CardData;
  currentHealth: number;
  maxHealth: number;
  usedSocketIndices: number[]; // indices currently on cooldown (> 0 turns)
  socketCooldowns: Record<number, number>; // socket index 0..4 -> remaining cooldown turns
  statuses: StatusState;
}

export interface CombatTriggerCallout {
  id: number;
  side: 'player' | 'enemy';
  abilityName: string;
  damage: number;
  heal?: number;
  armor?: number;
  reflectedDamage?: number;
  bonusStrikeDamage?: number;
  statusText?: string;
  isCrit?: boolean;
}

export type PlayMode = 'duel' | 'battle';

/** The five legacy battlefield effect modes (used by Attack Modes and existing recipes). */
export type EffectModeId = 'strike' | 'heal' | 'shield' | 'lightning' | 'curse';

/** All ability effects supported in the 5-slot Card Scroll Wheel Forge. */
export type WheelEffectId =
  | 'strike'
  | 'draw'
  | 'drag'
  | 'heal'
  | 'shield'
  | 'burn'
  | 'curse'
  | 'overcharge'
  | 'poison'
  | 'acidic-corrosion'
  | 'drain'
  | 'blood'
  | 'fury'
  | 'thorns'
  | 'crit'
  | 'summon-burst'
  | 'summon-bless'
  | 'transform'
  | 'super-power'
  | 'upgrade-super-power';

export type WheelShapeId = 'hexagon' | 'octagon' | 'circle' | 'diamond' | 'shield';

export interface CardEffectRuleMeta {
  triggerCondition?: 'manual' | 'on-summon' | 'on-turn-start' | 'on-death' | 'when-attacked';
  targeting?: 'single' | 'neighbors-aoe' | 'all-enemies' | 'self-buff';
  statusDurationTurns?: number;
  maxStacks?: number;
  onTurnStart?: 'none' | 'burn-tick' | 'heal-pulse' | 'poison-tick' | 'shield-refresh';
  environmental?: 'none' | 'ignites-terrain' | 'storm-field' | 'shadow-mist';
  triggerTiming?: 'instant' | 'delay-1.5s' | 'delay-3s' | 'channeled-2.5s';
  durationOnEnemy?: '1-turn' | 'end-of-turn' | '3-turns' | 'permanent';
  screenShake?: 'none' | 'light' | 'medium' | 'heavy';
}

/** Single slot configuration (Slots 1-5) stored on a card's scroll wheel. */
export interface CardWheelSlot {
  slotNumber: 1 | 2 | 3 | 4 | 5;
  effectId: WheelEffectId | null;
  enabled: boolean;
  durationMs: number;
  /** Per-slot tweaked potency/value (e.g. number of cards drawn, heal HP, burn DMG). */
  value?: number;
  /** For 'transform': turns unit must survive on the field before this slot unlocks (default 2 -> Turn 3). */
  requiredTurns?: number;
  /** For 'transform': target evolved card ID (e.g. 'card-terrabane-lvl2'). */
  targetCardId?: string;
}

/**
 * Visual artwork overlay painted onto a card in Effect Triggers step 3 ('none' = bare card).
 * Each effect mode owns its own set: strike → ember-strike, heal → life-fountain,
 * shield → aegis-dome, lightning → storm-bolt, curse → hex-bloom.
 */
export type VisualArtId =
  | 'none'
  | 'ember-strike'
  | 'life-fountain'
  | 'aegis-dome'
  | 'storm-bolt'
  | 'hex-bloom';

/**
 * Artwork a card has saved for each effect mode. Changing the mode in step 2
 * looks the mode up here instead of clearing the artwork.
 */
export type EffectArtByMode = Partial<Record<EffectModeId, VisualArtId>>;

/** Trigger duration a card has saved for each effect mode, in milliseconds. `null` means infinite. */
export type EffectDurationByMode = Partial<Record<EffectModeId, number | null>>;

/** Visual aura artwork saved per wheel ability ('draw', 'heal', 'shield', etc.). */
export type WheelEffectArtMap = Partial<Record<WheelEffectId, VisualArtId>>;

/** Trigger duration saved per wheel ability (ms, or null for infinite). */
export type WheelEffectDurationMap = Partial<Record<WheelEffectId, number | null>>;

/** Attack / cast VFX beam art saved per wheel ability. */
export type WheelAttackArtMap = Partial<Record<WheelEffectId, AttackArtId>>;

/**
 * The recipe assembled by Effect Triggers steps 1-4 and stored per card, so battle
 * can replay the exact preview the user configured for that specific card.
 */
export interface EffectTriggerRecipe {
  mode: EffectModeId;
  visualArt: VisualArtId;
  /**
   * How long the visual plays for when the trigger fires, in milliseconds.
   * `null` means infinite — the visual never stops on its own (the default).
   */
  durationMs: number | null;
}

export type TargetImpactEffectId =
  | 'strike'
  | 'heal'
  | 'shield'
  | 'burn'
  | 'curse'
  | 'overcharge'
  | 'poison'
  | 'acidic-corrosion'
  | 'drain';

export type TargetImpactTiming = 'start-of-turn' | 'end-of-turn' | 'always';

export type TargetImpactArtworkId =
  | 'fire-burning'
  | 'hellfire-conflagration'
  | 'ember-smoke'
  | 'volcanic-rupture'
  | 'crimson-slash-impact'
  | 'divine-radiance'
  | 'aegis-barrier'
  | 'soul-hex-miasma'
  | 'storm-surge-arc'
  | 'venom-cloud'
  | 'acidic-corrosion-layer'
  | 'void-corruption'
  | 'none';

export interface TargetImpactConfig {
  effectId: TargetImpactEffectId;
  artworkId: TargetImpactArtworkId;
  timing: TargetImpactTiming;
  /** Animation speed multiplier (0.5 to 2.0). */
  speed: number;
  /** Visual overlay opacity percentage (20 to 100). */
  transparency: number;
}

export type TargetImpactsMap = Record<TargetImpactEffectId, TargetImpactConfig>;

export interface ActiveBoardTargetImpact {
  effectId: TargetImpactEffectId;
  artworkId: TargetImpactArtworkId;
  timing: TargetImpactTiming;
  speed: number;
  transparency: number;
  turnsRemaining: number;
  tickDamage: number;
  tickHeal: number;
  sourceCardName: string;
}

export type BattlefieldVfxCategoryId =
  | 'summoning-effect'
  | 'ability-trigger-effect'
  | 'death-effect'
  | 'touched-by-effect'
  | 'scroll-wheel-interaction'
  | 'effect-impact';

export interface BattlefieldVfxSlotConfig {
  categoryId: BattlefieldVfxCategoryId;
  enabled: boolean;
  presetId: string;
  primaryColor: string;
  secondaryColor: string;
  /** Visual intensity percentage (50 to 150). */
  intensity: number;
  /** Animation speed multiplier (0.5 to 2.0). */
  speed: number;
}

export type BattlefieldVfxConfigMap = Record<BattlefieldVfxCategoryId, BattlefieldVfxSlotConfig>;

export type AppScreen =
  | 'title'
  | 'campaign'
  | 'battle'
  | 'battle-grid'
  | 'deck-edit-select'
  | 'deck-edit'
  | 'battle-deck-edit'
  | 'create-card'
  | 'battle-card-forge'
  | 'libraries';

export interface GameSettings {
  soundVolume: number; // 0 - 100, default 70
  ambientEnabled: boolean; // default true
  adminActivated: boolean;
  /** How hovering a hand card behaves: show the big card preview or enlarge the card. */
  handPreviewMode: 'preview' | 'enlarge';
  /** Scale multiplier for hand card enlarge mode. Default 1.3 (30% larger). Range 1.0 to 2.0. */
  handEnlargeScale: number;
  /** Fade-in duration (ms) for the hand card preview. */
  handPreviewFadeInMs: number;
  /** Fade-out duration (ms) for the hand card preview. */
  handPreviewFadeOutMs: number;
  /** Fade-in duration (ms) for the field card preview. */
  fieldPreviewFadeInMs: number;
  /** Fade-out duration (ms) for the field card preview. */
  fieldPreviewFadeOutMs: number;
  /** Hover dwell (ms) before the hand card preview appears. Default 1000. */
  handPreviewAppearMs: number;
  /** Delay (ms) after leaving a hand card/preview before it starts disappearing. Default 300. */
  handPreviewDisappearMs: number;
  /** Hover dwell (ms) before the field card preview appears. Default 2000. */
  fieldPreviewAppearMs: number;
  /** Delay (ms) after leaving a field card/preview before it starts disappearing. Default 500. */
  fieldPreviewDisappearMs: number;
  /** Total flight time (ms) of the card draw animation from deck to hand. Default 2800. */
  cardDrawSpeedMs: number;
  /** How long (ms) the hand takes to spread aside and make room for a drawn card. Default 2600. */
  handSpreadSpeedMs: number;
  /** Scale multiplier for monster slot cards. Default 1.0. Range 0.6 to 1.5. */
  monsterSlotScale: number;
  /** Scale multiplier for hero slot cards. Default 1.0. Range 0.6 to 1.5. */
  heroSlotScale: number;
  /** Scale multiplier for hand cards. Default 1.0. Range 0.6 to 1.5. */
  handCardScale: number;
  /** Visual width multiplier for spell scroll cards in hand (keeps outer slot box identical). Default 1.0. Range 0.7 to 1.5. */
  spellHandWidthScale?: number;
  /** Visual height multiplier for spell scroll cards in hand (keeps outer slot box identical). Default 1.0. Range 0.7 to 1.5. */
  spellHandHeightScale?: number;
  /** Outer playable/selected highlight border thickness (px) on spell cards in hand (0 = off, ~1.5 = matches monster card thin blue border). */
  spellHighlightThickness?: number;
  /** Scale multiplier for enemy hand cards. Default 1.0. Range 0.6 to 1.5. */
  enemyHandCardScale: number;
  /** Scale multiplier for deck piles. Default 1.0. Range 0.6 to 1.5. */
  deckScale: number;
  /** Scale multiplier for graveyard piles. Default 1.0. Range 0.6 to 1.5. */
  graveyardScale: number;
  /** Scale multiplier for slot gap spacing. Default 1.0. Range 0.5 to 2.0. */
  slotGapScale: number;
  /** Scale multiplier for small direct-hover zoom on cards. Default 1.15. Range 1.0 to 1.5. */
  smallHoverScale: number;
  /** Hover dwell (ms) before the small direct-hover scale engages. Default 0. Range 0 to 2000. */
  smallHoverDelayMs: number;
  /** Transition speed (ms) of the small direct-hover scale animation. Default 150. Range 50 to 1000. */
  smallHoverDurationMs: number;
  /** Scale multiplier for right-click card preview (big preview). Default 1.0. Range 0.5 to 2.0. */
  rightClickPreviewScale: number;
  /** Scale multiplier for hover card preview (longer hover). Default 1.0. Range 0.5 to 2.0. */
  hoverPreviewScale: number;
  /** Size multiplier for the POWER badge on big cards. Default 1.0. Range 0.6 to 1.6. */
  powerBadgeScale: number;
  /** Horizontal shift in px of the POWER badge from its default spot. Default 0. Range -60 to 60. */
  powerBadgeOffsetX: number;
  /** Vertical shift in px of the POWER badge from its default spot. Default 0. Range -60 to 60. */
  powerBadgeOffsetY: number;
  /** Position mode shared by hover and right-click previews. */
  previewPositionMode: 'center' | 'follow-card';
  /** Base delay (ms) between AI control actions. Default 520. Higher is slower. */
  aiControlSpeedMs: number;
  /** Base delay (ms) for AI summon decisions after a draw. Default 520. */
  aiSummonDelayMs: number;
  /** Base delay (ms) between AI attacks. Default 560. */
  aiAttackDelayMs: number;
  /** Base delay (ms) for AI turn transitions (end turn / return turn). Default 420. */
  aiTransitionDelayMs: number;
  /** Flight time (ms) of the card the enemy drags from hand to field when summoning. Default 450. */
  cardDragSpeedMs: number;
  /** Speed multiplier base for drawing multiple cards at once. Higher is faster. When drawing N cards, per-card draw speed is divided by (drawMultipleSpeed * N). Default 2. */
  drawMultipleSpeed: number;
  /** Duration (ms) of the hero entrance (summon effect + screen shake) at battle start. Default 900. */
  heroStartSpeedMs: number;
  /** Duration (ms) the dark-fantasy start alert stays on screen. Default 2200. */
  startAlertSpeedMs: number;
  /** Size multiplier for the dark-fantasy start alert. Default 1.0. Range 0.6 to 1.6. */
  startAlertSize: number;
  /** Play the battle-start intro (hero summon). false skips it and goes to the first draw. */
  playBattleIntro: boolean;
  /** Delay (ms) after a monster is summoned before its grow-and-settle pop starts. Default 150. */
  summonEnlargeDelayMs: number;
  /** Fade-in duration (ms) of the whole battle view at battle start. Default 1000. */
  introFadeInMs: number;
  /** How long (ms) the smoking hero cards stay on screen before summoning. Default 3000. */
  heroPortraitShowMs: number;
  /** Duration (ms) of the hero card grow before it travels to the field. Default 700. */
  heroCardTransformMs: number;
  /** Duration (ms) of the transition that summons both heroes from the portrait cards into the field. Default 1200. */
  heroSummonTransitionMs: number;
  /** Typewriter text reveal speed for Campaign & Battle dialogues ('slow' | 'normal' | 'fast' | 'instant'). */
  dialogueSpeed?: DialogueSpeed;
  /** Backdrop darkness opacity (0.0 to 0.95) behind in-battle dialogue scrolls. Default 0.35. */
  dialogueBackdropOpacity?: number;
  /** Horizontal offset (px) of the start-combat 3D text on the field. Default 0. Range -400 to 400. */
  introTextOffsetX: number;
  /** Vertical offset (px) of the start-combat 3D text on the field. Default 0. Range -300 to 300. */
  introTextOffsetY: number;
  /** Depth (px) of the start-combat 3D text along the field Z axis. Default 0. Range -600 to 600. */
  introTextDepth: number;
  /** X-axis rotation (deg) of the start-combat 3D text. Default 0. Range -90 to 90. */
  introTextRotateX: number;
  /** Y-axis rotation (deg) of the start-combat 3D text. Default 0. Range -90 to 90. */
  introTextRotateY: number;
  /** Z-axis rotation (deg) of the start-combat 3D text. Default 0. Range -180 to 180. */
  introTextRotateZ: number;
  /** Duration (ms) the curved scroll wheel stays visible beside field cards after scrolling. Default 2000. */
  scrollWheelDurationMs: number;
  /** Size multiplier for the scroll wheel beside field cards. Default 1.0. Range 0.6 to 1.8. */
  scrollWheelScale: number;
  /** Opacity of the scroll wheel beside field cards. Default 1.0. Range 0.2 to 1.0. */
  scrollWheelOpacity: number;
  /**
   * Side of the card where the wheel opens, one entry per board slot (1-9).
   * 'auto' uses the side that has room.
   */
  scrollWheelSideBySlot: ('auto' | 'left' | 'right')[];
  /** Default socket shape for the 5-slot card scroll wheel. */
  scrollWheelShape?: WheelShapeId;
  /** Visual frame and badge style for the top explain text banner. */
  explainTextStyle: 'hover-nameplate' | 'classic-bronze' | 'runic-stone' | 'minimal-onyx';
  /** Typographic font family for the top explain text banner. */
  explainTextFont: 'display' | 'serif' | 'gothic' | 'sans';
  /** Whether hovering over cards updates the top explain banner with card name and action prompt. Default true. */
  explainTextHoverEnabled: boolean;
  /** Whether to show the floating name tag directly on cards on hover (field and hand). Default false. */
  showCardHoverNameplates: boolean;
  /** When true, every card costs 1 Power to summon in battle (for testing). Default false. */
  allCardsCostOnePower: boolean;
  /** How much max Power increases/grows each turn in battle (Default 2, range 1 to 20). Turn 1 = powerPerTurnGrowth, Turn N = N * powerPerTurnGrowth. */
  powerPerTurnGrowth?: number;
  /** When true, heroes never drop below 1 HP and cannot be KO'd in battle (for testing). Default false. */
  heroesNeverDie?: boolean;
  /** Scope for heroesNeverDie: 'player' (player hero only) or 'both' (both player and enemy heroes). Default 'player'. */
  heroesNeverDieScope?: 'player' | 'both';
  /** When true, the card subtitle text (classification line + subtitle pill) is hidden on HAND cards. Default false. */
  disableSubtitleInHand?: boolean;
  /** When true, the card NAME text (e.g. "TERRABANE LV1" printed over the artwork) is hidden on HAND cards. Default false. */
  disableNameInHand?: boolean;
  /** When true, the card subtitle text is hidden on FIELD cards (and field previews). Default false. */
  disableSubtitleInField?: boolean;
  /**
   * When true, field (battlefield) cards do NOT scale/lift/tilt on hover
   * ("FIELD CARD SCALE ON HOVER" off): hovering a field card produces no
   * transform at all — no direct-hover zoom, lift, 3D tilt/sheen, and no
   * tilt re-renders. Cards that already acted (spent) never scale on hover
   * even when this is false. Default false (feature stays on).
   */
  disableFieldCardHoverScale?: boolean;
  /**
   * When true, the rarity/crest button on battlefield cards and heroes does not toggle or show
   * the card effect text overlay (clicks on it select/target the unit instead). Default true.
   */
  disableRarityEffectInField?: boolean;
  /**
   * When true, the rarity/crest button no longer toggles the card effect overlay anywhere
   * (hand, field, small hover preview, normal long-hover preview, big right-click preview).
   * The button renders inert and the effect overlay stays closed. Default false.
   */
  disableRarityEffectButton?: boolean;
  /** Hero roster & circular battlefield Hero frame customization (Libraries -> Heroes). */
  heroConfig?: HeroFieldConfig;
  /** Open/closed state of each collapsible Options block, saved by block id. */
  optionsSectionsOpen: Record<string, boolean>;
}

export type HeroCircleFrameStyle =
  | 'gilded-bronze'
  | 'spiked-iron'
  | 'runic-obsidian'
  | 'emerald-grove'
  | 'solar-crown';

export type FieldDividerStyle = 'sleek-plus' | 'carved-rune';

export type DialogueSpeed = 'slow' | 'normal' | 'fast' | 'instant';

export type HeroSummonMode = 'fade' | 'sheet';

export interface HeroRoleProfile {
  /** Optional explicit Health override when this exact card serves as Hero Commander (1 - 9999). */
  customHealth?: number;
  /** Optional explicit Attack override when this exact card serves as Hero Commander (0 - 9999). */
  customAttack?: number;
  /** Whether this Hero can perform basic attacks (default true). When false, Attack becomes 0 and badge hides. */
  canAttack?: boolean;
  /** Whether this Hero is allowed to transform in their Hero slot (default false — most Heroes hold their form). */
  allowTransform?: boolean;
  /** Assigned starting battlefield slot (1..9, default 5). Moving off Slot 5 turns Slot 5 into a normal unit slot. */
  startingSlot?: number;
  /** Preferred entrance summon animation when entering the battlefield ('fade' = clean fade-in with no sheet, 'sheet' = full sprite sheet). */
  heroSummonMode?: HeroSummonMode;
  /** Optional dedicated 4-slot Hero ability wheel used in their Hero slot instead of normal unit wheel slots. */
  heroEffectSlots?: CardWheelSlot[];
}

export interface HeroFieldConfig {
  /** Normalized base character names (uppercase, without LVL suffix) allowed to be Lead Heroes. */
  heroNames: string[];
  /** Master switch inside Libraries -> Heroes toggling whether per-Hero stat/ability overrides apply. */
  heroOverridesEnabled?: boolean;
  /** Optional exact card IDs assigned as Lead Heroes (e.g. only Terrabane LVL 1 without LVL 2-6). */
  heroCardIds?: string[];
  /** Per-cardId Commander profiles defining Hero Health, Attack, Can-Attack, Transform, Starting Slot, and Hero Abilities. */
  heroProfilesByCardId?: Record<string, HeroRoleProfile>;
  /** Default entrance summon mode for Heroes entering combat ('fade' = clean fade-in with no sprite sheet, 'sheet' = sprite sheet overlay). */
  heroSummonMode?: HeroSummonMode;
  /** Render center Slot 5 Heroes on the battlefield as circular medallions. */
  circleShapeEnabled: boolean;
  /** Outer sculpted ring style for Player Hero Circle. */
  playerFrameStyle: HeroCircleFrameStyle;
  /** Outer sculpted ring style for Enemy Hero Circle. */
  enemyFrameStyle: HeroCircleFrameStyle;
  /** Custom hex accent ring color for Player Hero Circle. */
  playerRingColor: string;
  /** Custom hex accent ring color for Enemy Hero Circle. */
  enemyRingColor: string;
  /** Ring border thickness in px (2 - 8). */
  ringThickness: number;
  /** Outer aura glow intensity (0 - 100). */
  glowIntensity: number;
  /** Diameter scale factor for circular Hero medallions (0.8 - 1.35). */
  circleScale: number;
  /** Horizontal divider look between Enemy and Player rows ('sleek-plus' or 'carved-rune'). */
  fieldDividerStyle: FieldDividerStyle;
  /** Carved dark-stone pedestal slots for empty board positions (1-4 & 6-9). */
  stonePedestalSlots: boolean;
  /** Optional transparent PNG overlay extracted for the Player Hero Circle Frame. */
  customPlayerFrameUrl?: string;
  /** Optional transparent PNG overlay extracted for the Enemy Hero Circle Frame. */
  customEnemyFrameUrl?: string;
  /** Overall Hero size multiplier (0.4 to 5.0, default 1.0). Allows scaling up dramatically. */
  heroScale?: number;
  /** Width size percentage of the Hero (40% to 400%, default 100). */
  heroWidthScale?: number;
  /** Height size percentage of the Hero (40% to 400%, default 100). */
  heroHeightScale?: number;
  /** Horizontal position offset in px for Hero (-300 to 300, default 0). */
  heroOffsetX?: number;
  /** Vertical position offset in px for Hero (-300 to 300, default 0). */
  heroOffsetY?: number;
  /** Size percentage for Top-Left Element/Type emblem (30% to 300%, default 100). */
  typeSize?: number;
  /** Automatically snap Type emblem magnetically onto the circular Hero ring bezel. */
  typeAutoMagnet?: boolean;
  /** Horizontal position offset in px for Top-Left Element/Type emblem (-150 to 150, default 0). */
  typeOffsetX?: number;
  /** Vertical position offset in px for Top-Left Element/Type emblem (-150 to 150, default 0). */
  typeOffsetY?: number;
  /** Size percentage for Top-Right Power orb (30% to 300%, default 100). */
  powerSize?: number;
  /** Automatically snap Power orb magnetically onto the circular Hero ring bezel. */
  powerAutoMagnet?: boolean;
  /** Horizontal position offset in px for Top-Right Power orb (-150 to 150, default 0). */
  powerOffsetX?: number;
  /** Vertical position offset in px for Top-Right Power orb (-150 to 150, default 0). */
  powerOffsetY?: number;
  /** Auto-center Attack & Health stats cleanly inside each Hero medallion's left/right frame plaques. */
  statAutoMagnet?: boolean;
  /** Size percentage for Attack & Health badges inside Hero medallions (50% to 200%, default 100). */
  statSize?: number;
  /** Manual horizontal offset in px for Attack plaque (-120 to 120, default 0). */
  atkOffsetX?: number;
  /** Manual vertical offset in px for Attack plaque (-120 to 120, default 0). */
  atkOffsetY?: number;
  /** Manual horizontal offset in px for Health plaque (-120 to 120, default 0). */
  hpOffsetX?: number;
  /** Manual vertical offset in px for Health plaque (-120 to 120, default 0). */
  hpOffsetY?: number;
  /** Manual vertical offset in px for Bottom-Center Rarity clasp (-60 to 60, default 0). */
  claspOffsetY?: number;
  /** When true, Hero Commanders start unarmed with 0 Attack (Attack icon & value disappear until a weapon grants Attack > 0). */
  heroNoAttack?: boolean;
}

export interface BattleStatsSnapshot {
  turns: number;
  totalDamageDealt: number;
  abilitiesTriggered: number;
  enemiesDefeated: number;
  totalEnemies: number;
  heroesRemaining: number;
  victory: boolean;
}

export interface BattleBoardUnit {
  uid: string;
  card: CardData;
  currentHealth: number;
  maxHealth: number;
  attack: number;
  isCommander: boolean;
  hasAttacked: boolean;
  /** Resolved whether this Commander can perform basic Strike attacks (defaults true). */
  canAttack?: boolean;
  /** Resolved whether this Commander can use Transform wheel effects (defaults false when Hero overrides active). */
  allowTransform?: boolean;
  /** Optional dedicated Hero Commander wheel slots decoupled from normal deck copies. */
  heroEffectSlots?: CardWheelSlot[];
  /** Completed player turns survived on the battlefield since summon/last transform (0 on summon turn). */
  turnsSurvived?: number;
  /** Number of field-drag repositions used by this unit during the current turn. */
  dragsUsedThisTurn?: number;
  /** Continuous Target Impact visuals/DoTs attached to this unit on the field. */
  activeImpacts?: ActiveBoardTargetImpact[];
  /** Current Extract Z3 Super Power hold duration cap in ms (starts at 2000ms, upgrades 2000 -> 4000 -> 6000). */
  superPowerCapMs?: number;
}

export interface BattleGridSnapshot {
  turns: number;
  totalDamageDealt: number;
  unitsSummoned: number;
  enemiesDefeated: number;
  victory: boolean;
}

/** A saved tactical-battle army deck built in the Battle Deck Builder. */
export interface BattleDeckEntry {
  name: string;
  /** Card id placed in the center commander slot (Slot 5) at battle start. */
  leadHeroId: string;
  /** Expanded decklist — one entry per copy (duplicates allowed), Lead Hero excluded at battle start. */
  cardIds: string[];
  /** When true (Test Mode), allows placing evolved LVL 2–6 cards directly in the deck & Lead Hero slot. */
  testMode?: boolean;
}

export interface BattleDecksState {
  decks: BattleDeckEntry[];
  equippedIndex: number;
  /** Optional saved enemy army decks built in Battle Deck Builder (team mode: 'enemy'). */
  enemyDecks?: BattleDeckEntry[];
  enemyEquippedIndex?: number;
}

export type DeletedArchiveItem =
  | {
      id: string;
      deletedAt: number;
      kind: 'card';
      card: CardData;
    }
  | {
      id: string;
      deletedAt: number;
      kind: 'forge-preset';
      preset: ForgePreset;
    }
  | {
      id: string;
      deletedAt: number;
      kind: 'effect';
      title: string;
      summary: string;
      scope: 'all-effects' | 'card-effects' | 'wheel-slot';
      cardSnapshots?: CardData[];
      battlefieldVfxSnapshot?: BattlefieldVfxConfigMap;
    };

export type BackupCategoryId =
  | 'settings'
  | 'decks'
  | 'cards'
  | 'targetImpacts'
  | 'battlefieldVfx'
  | 'deletedItems'
  | 'customArt'
  | 'campaign';

export interface FullGameBackupFile {
  format: 'abyssal-legends-full-backup';
  version: 2 | 3;
  exportedAt: string;
  categories: BackupCategoryId[];
  settings?: GameSettings;
  battleDecks?: BattleDecksState;
  chosenHeroIds?: string[];
  cards?: CardData[];
  forgePresets?: ForgePreset[];
  abilityPresets?: CharacterAbilityPreset[];
  deletedSeedIds?: string[];
  targetImpacts?: TargetImpactsMap;
  battlefieldVfx?: Record<string, unknown>;
  deletedItems?: DeletedArchiveItem[];
  customArt?: Record<string, string>;
  customCardBackKeys?: string[];
  campaignState?: CampaignState;
  campaignDialogues?: CampaignDialogueStore;
  campaignStageOverrides?: CampaignStageOverrideStore;
}

export type CampaignStageType = 'skirmish' | 'ally' | 'boss' | 'final-boss';

export type CampaignActTheme =
  | 'verdant'
  | 'scorched'
  | 'frost'
  | 'swamp'
  | 'abyss'
  | 'shadow'
  | 'ash'
  | 'wastes'
  | 'bloodfire'
  | 'throne';

export interface CampaignActDefinition {
  actNumber: number;
  title: string;
  subtitle: string;
  startStage: number;
  endStage: number;
  theme: CampaignActTheme;
}

export type CampaignUnlockedEffectStyle =
  | 'auto'
  | 'emerald-pulse'
  | 'golden-burst'
  | 'arcane-flame'
  | 'none';

export type CampaignAllyDeckMode = 'inherit' | 'delta' | 'custom';

export interface CampaignStageOverrideConfig {
  stageNumber: number;
  title?: string;
  description?: string;
  missionObjective?: string;
  stageType?: CampaignStageType;
  enemyLevel?: number;
  enemyHeroId?: string | null;
  enemyHeroIds?: string[];
  enemyCardIds?: string[];
  enemyAssigned?: boolean;
  /** How player/ally deck resolves for this stage: inherit campaign deck, add/lose friend cards ('delta'), or replace with custom ally hero & deck ('custom'). */
  allyMode?: CampaignAllyDeckMode;
  allyHeroId?: string | null;
  allyHeroIds?: string[];
  allyCardIds?: string[];
  /** Friend/reward cards gained or deployed on this stage (used in 'delta' mode). */
  addedAllyCardIds?: string[];
  /** Friend cards lost on this stage (e.g. Stage 87 volcano casualties). */
  lostAllyCardIds?: string[];
  /** When true, delta additions/losses also update the player's persistent Campaign Deck & pool upon clearing the stage. */
  applyDeltaToProgression?: boolean;
  /** Fantasy unlock / defeated monster effect shown on the Campaign Map node button. */
  unlockedEffectStyle?: CampaignUnlockedEffectStyle;
  /** Explicit reward card IDs earned for clearing this stage (claimable via Campaign Deck screen). */
  rewardCardIds?: string[];
}

export type CampaignStageOverrideStore = Record<number, CampaignStageOverrideConfig>;

export interface CampaignStageDefinition {
  stageNumber: number;
  actNumber: number;
  title: string;
  description: string;
  missionObjective?: string;
  stageType: CampaignStageType;
  enemyLevel: number;
  /** Assigned boss/enemy hero card id, or null while awaiting boss assignment. */
  enemyHeroId: string | null;
  enemyHeroIds?: string[];
  /** Assigned enemy deck card ids (up to 50), or empty while awaiting assignment. */
  enemyCardIds: string[];
  enemyAssigned: boolean;
  rewardPacks: number;
  rewardGold: number;
  rewardNote: string;
  rewardHeroUnlockId?: string | null;
  /** Explicit reward card IDs granted when clearing this stage (claimable via Campaign Deck screen). */
  rewardCardIds?: string[];
  unlockedEffectStyle?: CampaignUnlockedEffectStyle;
  allyHeroIds?: string[];
}

export interface CampaignPack {
  id: string;
  sourceStage: number;
  label: string;
  cardCount: 3;
  earnedAt: number;
}

export interface CampaignOpenedPackRecord {
  packId: string;
  openedAt: number;
  cardIds: string[];
}

export interface CampaignDeck {
  /** Selected lead hero id; null when empty. */
  leadHeroId: string | null;
  /** Starts with 10-card Terrabane starter squad; expandable up to 50 cards max. */
  cardIds: string[];
}

export interface CampaignState {
  highestUnlockedStage: number;
  defeatedStages: number[];
  selectedStage: number;
  gold: number;
  unopenedPacks: CampaignPack[];
  totalPacksEarned: number;
  openedHistory: CampaignOpenedPackRecord[];
  /** Card IDs unlocked through campaign starter squad, packs, or mission rewards. */
  unlockedCardIds: string[];
  /** Reward card IDs earned from cleared stages waiting to be claimed via Campaign Deck screen. */
  pendingRewardCardIds?: string[];
  /** Reward card IDs explicitly claimed by the player (always preserved alongside Stage Editor cards). */
  claimedRewardCardIds?: string[];
  campaignDeck: CampaignDeck;
  /** Saved Campaign decks created in the Campaign Deck Editor (up to 50 cards max each). */
  campaignDecks?: BattleDeckEntry[];
  /** Active/equipped index inside campaignDecks. */
  campaignEquippedDeckIndex?: number;
}

export type CampaignDialogueTrigger = 'battle-start' | 'battle-end';

export interface CampaignDialogueLine {
  id: string;
  speakerCardId: string;
  speakerTitleOverride?: string;
  side: 'enemy' | 'player' | 'ally';
  text: string;
  ctaLabel?: string;
  extractedAvatarUrl?: string;
  /** When true, summon the speaker (or summonCardId) onto the battlefield when this dialogue line appears. */
  summonOnShow?: boolean;
  /** Optional override card ID to summon when this line appears (defaults to speakerCardId). */
  summonCardId?: string;
  /** Optional target board side override when summoning on this dialogue line. */
  summonSide?: 'enemy' | 'player' | 'ally';
  /** Optional 1..9 battlefield slot override for summoning this unit/partner (Heroes use their Hero startingSlot if omitted). */
  summonSlot?: number;
}

export interface CampaignTurnEvent {
  id: string;
  /** Turn number (1-based) on which this scripted event pauses combat to present dialogue/actions. */
  triggerTurn: number;
  phase?: 'player-start' | 'enemy-start';
  lines: CampaignDialogueLine[];
}

export interface CampaignStageDialogueKit {
  stageNumber: number;
  trigger: CampaignDialogueTrigger;
  enabled: boolean;
  /** When true, battle opens with an empty field & empty hands and summons characters progressively as dialogue unfolds. */
  emptyFieldIntro?: boolean;
  lines: CampaignDialogueLine[];
  /** Optional post-victory dialogue sequence played after defeating the stage enemy (even if trigger is 'battle-start'). */
  endDialogueEnabled?: boolean;
  endLines?: CampaignDialogueLine[];
  /** Optional scripted mid-battle events triggered on specific turns (e.g. Turn 8 dialogue or reinforcements). */
  turnEvents?: CampaignTurnEvent[];
}

export type CampaignDialogueStore = Record<number, CampaignStageDialogueKit>;


