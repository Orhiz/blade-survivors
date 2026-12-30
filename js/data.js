const SAVE_KEY = 'ubw_blade_survivors_v1';
const STAGE_DURATION = 600; // 10:00 minutes to final boss

const WEAPONS = {
  // Archer (EMIYA) — Projections
  kanshou:    { id: 'kanshou',    name: 'Kanshou & Bakuya', icon: '⚔️', pair: 'azoth',      evoId: 'overedge',        evoName: 'K&B: Overedge',     desc: 'Throws married black & white blades that boomerang back.',   maxLv: 8, baseDmg: 15, baseCd: 1.18, baseCount: 2, baseArea: 1.0 },
  caladbolg:  { id: 'caladbolg',  name: 'Caladbolg II',     icon: '🏹', pair: 'jewel',      evoId: 'caladbolg_evo',   evoName: 'Spatial Phantasm',  desc: 'Broken Phantasm spiral arrow that explodes & twists space.', maxLv: 8, baseDmg: 38, baseCd: 2.35, baseCount: 1, baseArea: 1.0 },
  hrunting:   { id: 'hrunting',   name: 'Hrunting',         icon: '🔺', pair: 'hawkeye',    evoId: 'hrunting_evo',    evoName: 'Red Plains Hound',  desc: 'Crimson homing arrow that chains across multiple foes.',     maxLv: 8, baseDmg: 22, baseCd: 1.55, baseCount: 1, baseArea: 1.0 },
  rho_aias:   { id: 'rho_aias',   name: 'Rho Aias',         icon: '🛡️', pair: 'shroud',     evoId: 'rho_aias_evo',    evoName: 'Seven-Petal Aegis', desc: 'Orbiting conceptual petal shield; destroys enemy shots.',    maxLv: 8, baseDmg: 15, baseCd: 4.5,  baseCount: 2, baseArea: 1.0 },
  blade_rain: { id: 'blade_rain', name: 'Trace Rain',       icon: '🗡️', pair: 'circuit',    evoId: 'blade_rain_evo',  evoName: 'Sword Barrel',      desc: 'Projects blades overhead that slam onto nearby enemies.',    maxLv: 8, baseDmg: 28, baseCd: 2.0,  baseCount: 2, baseArea: 1.0 },
  caliburn:   { id: 'caliburn',   name: 'Caliburn Image',   icon: '✨', pair: 'pendant',    evoId: 'caliburn_evo',    evoName: 'Excalibur Image',   desc: 'Radiant golden slash wave sweeping forward with knockback.', maxLv: 8, baseDmg: 30, baseCd: 1.85, baseCount: 1, baseArea: 1.0 },
  black_keys: { id: 'black_keys', name: 'Black Keys',       icon: '⚫', pair: 'reinforce',  evoId: 'black_keys_evo',  evoName: 'Judgement Keys',    desc: 'Rapid straight volley of Church throwing blades.',           maxLv: 8, baseDmg: 14, baseCd: 0.92, baseCount: 2, baseArea: 1.0 },

  // Assassin (Sasaki Kojirou) — Swordsmanship
  monohoshizao:   { id: 'monohoshizao',   name: 'Monohoshizao',        icon: '🌙', pair: 'vitrification', evoId: 'ganryuu',         evoName: 'Hiken: Ganryuu',     desc: 'Every 3rd swing triggers guaranteed-crit 3-arc Refraction!',    maxLv: 8, baseDmg: 24, baseCd: 0.90, baseCount: 1, baseArea: 1.15 },
  swallow_flurry: { id: 'swallow_flurry', name: 'Swallow Cut',         icon: '〰️', pair: 'footwork',      evoId: 'gale_swallow',    evoName: 'Gale of Swallows',   desc: 'Rapid steel thrusts; +40% speed & +1 pierce while Vitrified.',  maxLv: 8, baseDmg: 16, baseCd: 0.72, baseCount: 2, baseArea: 1.0 },
  tempest_guard:  { id: 'tempest_guard',  name: 'Steel Windmill',      icon: '🌀', pair: 'stillness',     evoId: 'iron_tempest',    evoName: 'Iron Tempest',       desc: 'Spins faster while Vitrified; parrying shots charges +2.5% NP.', maxLv: 8, baseDmg: 16, baseCd: 4.0,  baseCount: 2, baseArea: 1.0 },
  moon_split:     { id: 'moon_split',     name: 'Moonlit Cross',       icon: '✖️', pair: 'whetstone',     evoId: 'twin_eclipse',    evoName: 'Twin Eclipse',       desc: 'X-cleaves; hits BOTH front & rear while Vitrified!',            maxLv: 8, baseDmg: 21, baseCd: 1.48, baseCount: 2, baseArea: 1.05 },
  temple_dash:    { id: 'temple_dash',    name: 'Crescent Step',       icon: '🌑', pair: 'gale_step',     evoId: 'gatekeeper_fall', evoName: "Gatekeeper's Fall",  desc: 'Drops a forward duel line of shadow ambush slashes.',           maxLv: 8, baseDmg: 29, baseCd: 1.85, baseCount: 2, baseArea: 1.0 },
  iai_draw:       { id: 'iai_draw',       name: 'Iaijutsu: Quickdraw', icon: '💨', pair: 'kodachi_oil',   evoId: 'vacuum_wave',     evoName: 'Vacuum Severance',   desc: 'Wind-blade draw; +55% dmg & +35% width when Vitrified!',        maxLv: 8, baseDmg: 27, baseCd: 1.55, baseCount: 1, baseArea: 1.0 },

  // Dexter Morgan (Original Series — Miami) — Kill Tools
  kill_knife:    { id: 'kill_knife',    name: 'Kill Knife',        icon: '🔪', pair: 'code_of_harry',      evoId: 'bay_harbor_blade', evoName: 'Bay Harbor Blade',  desc: 'Narrow stab prioritizing Vetted foes; EXECUTES sedated enemies!',  maxLv: 8, baseDmg: 22, baseCd: 0.86, baseCount: 1, baseArea: 1.05 },
  m99_syringe:   { id: 'm99_syringe',   name: 'M99 Syringe',       icon: '💉', pair: 'veterinarian_alias', evoId: 'lethal_etorphine', evoName: 'Lethal Etorphine',  desc: 'Seeks unsedated foes first, slowing 60% & priming for Execute.',    maxLv: 8, baseDmg: 14, baseCd: 1.12, baseCount: 2, baseArea: 1.0 },
  blood_slides:  { id: 'blood_slides',  name: 'Blood Slides',      icon: '🩸', pair: 'wooden_slide_box',   evoId: 'trophy_collection',evoName: 'Trophy Collection', desc: 'Orbiting trophy slides (+4% dmg per collected Blood Slide!).',      maxLv: 8, baseDmg: 14, baseCd: 4.0,  baseCount: 2, baseArea: 1.0 },
  bone_saw:      { id: 'bone_saw',      name: 'Bone Saw',          icon: '🪚', pair: 'apron_kit',          evoId: 'dismember_saw',    evoName: 'Dismemberment Kit', desc: 'Boomerang saw blade; deals EXECUTE bonus damage vs sedated foes!',  maxLv: 8, baseDmg: 21, baseCd: 1.42, baseCount: 1, baseArea: 1.05 },
  plastic_drop:  { id: 'plastic_drop',  name: 'Plastic Wrap',      icon: '📦', pair: 'duct_tape',          evoId: 'the_kill_room',    evoName: 'The Kill Room',     desc: 'Lingering taped Kill Room tarp trapping (70% slow) & slicing foes.', maxLv: 8, baseDmg: 16, baseCd: 2.35, baseCount: 2, baseArea: 1.0 },
  cleaver_throw: { id: 'cleaver_throw', name: "Butcher's Cleaver", icon: '🪓', pair: 'nitrile_gloves',     evoId: 'miami_butcher',    evoName: 'Miami Butcher',     desc: 'Heavy high-impact meat cleaver ripping straight through lines.',     maxLv: 8, baseDmg: 32, baseCd: 1.65, baseCount: 1, baseArea: 1.0 }
};

const PASSIVES = {
  // Archer
  azoth:     { id: 'azoth',     name: 'Azoth Blade',    icon: '💎', maxLv: 5, desc: '+10% Damage (Might) per level.',         pairW: 'kanshou' },
  jewel:     { id: 'jewel',     name: 'Tohsaka Jewel',  icon: '♦️', maxLv: 5, desc: '+12% Weapon Area per level.',            pairW: 'caladbolg' },
  hawkeye:   { id: 'hawkeye',   name: 'Clairvoyance',   icon: '👁️', maxLv: 5, desc: '+15% Projectile Speed & +4% Crit/lv.',   pairW: 'hrunting' },
  shroud:    { id: 'shroud',    name: 'Holy Shroud',    icon: '🧣', maxLv: 5, desc: '+1 Armor & +12 Max HP per level.',       pairW: 'rho_aias' },
  circuit:   { id: 'circuit',   name: 'Magic Circuit',  icon: '⚡', maxLv: 5, desc: '-8% Weapon Cooldown per level.',         pairW: 'blade_rain' },
  pendant:   { id: 'pendant',   name: "Rin's Pendant",  icon: '❤️', maxLv: 5, desc: '+14% Duration & +0.4 HP/s per level.',   pairW: 'caliburn' },
  reinforce: { id: 'reinforce', name: 'Reinforcement',  icon: '🌀', maxLv: 5, desc: '+14% Move Speed & +22% Magnet/lv.',      pairW: 'black_keys' },
  golden:    { id: 'golden',    name: 'Golden Rule',    icon: '👑', maxLv: 5, desc: '+15% QP, +10% Luck & +6% XP/lv.',        pairW: null },

  // Assassin
  whetstone:     { id: 'whetstone',     name: 'Fine Whetstone',      icon: '🪨', maxLv: 5, desc: '+10% Damage (Might) per level.',        pairW: 'moon_split' },
  vitrification: { id: 'vitrification', name: 'Vitrification',       icon: '💠', maxLv: 5, desc: '+15% Blade Speed & +5% Crit/lv.',       pairW: 'monohoshizao' },
  footwork:      { id: 'footwork',      name: 'Swallow Footwork',    icon: '🍃', maxLv: 5, desc: '+14% Move Speed & +18% Magnet/lv.',     pairW: 'swallow_flurry' },
  stillness:     { id: 'stillness',     name: 'Stance of Stillness', icon: '🥋', maxLv: 5, desc: '+1 Armor & +12 Max HP per level.',      pairW: 'tempest_guard' },
  gale_step:     { id: 'gale_step',     name: 'Breath Control',      icon: '🌬️', maxLv: 5, desc: '-8% Attack Cooldown per level.',        pairW: 'temple_dash' },
  kodachi_oil:   { id: 'kodachi_oil',   name: 'Blade Oil',           icon: '🧴', maxLv: 5, desc: '+12% Area & +10% Duration per level.',  pairW: 'iai_draw' },
  discipline:    { id: 'discipline',    name: 'Way of the Sword',    icon: '📜', maxLv: 5, desc: '+14% QP, +10% Luck & +6% XP/lv.',       pairW: null },

  // Dexter Morgan (Original Series — Miami)
  code_of_harry:      { id: 'code_of_harry',      name: 'Code of Harry',    icon: '📓', maxLv: 5, desc: '+10% Damage (Might) per level.',         pairW: 'kill_knife' },
  veterinarian_alias: { id: 'veterinarian_alias', name: 'Vet Alias (M99)',  icon: '🧪', maxLv: 5, desc: '+15% Dart Speed & +4% Crit/lv.',         pairW: 'm99_syringe' },
  wooden_slide_box:   { id: 'wooden_slide_box',   name: 'Slide Box',        icon: '🧰', maxLv: 5, desc: '+1 Armor & +12 Max HP per level.',       pairW: 'blood_slides' },
  apron_kit:          { id: 'apron_kit',          name: 'Kill Roll',        icon: '🎒', maxLv: 5, desc: '-8% Attack Cooldown per level.',         pairW: 'bone_saw' },
  duct_tape:          { id: 'duct_tape',          name: 'Industrial Tape',  icon: '🩹', maxLv: 5, desc: '+12% Area & +10% Duration per level.',   pairW: 'plastic_drop' },
  nitrile_gloves:     { id: 'nitrile_gloves',     name: 'Rubber Gloves',    icon: '🧤', maxLv: 5, desc: '+14% Move Speed & +18% Magnet/lv.',      pairW: 'cleaver_throw' },
  neat_monster:       { id: 'neat_monster',       name: 'Neat Monster',     icon: '🕶️', maxLv: 5, desc: '+14% QP, +10% Luck & +6% XP/lv.',        pairW: null }
};

const CHARS = {
  archer: {
    id: 'archer', name: 'EMIYA', title: 'EMIYA (Archer)', clsLabel: 'Archer-Class Servant',
    tag: 'Archer · Counter Guardian', cost: 0, startWeapon: 'kanshou',
    hpMult: 1.0, spdMult: 1.0, baseCrit: 0.10,
    npLabel: 'UBW', npName: 'Unlimited Blade Works',
    archLabel: 'Ranged / Projection',
    weapons: ['kanshou', 'caladbolg', 'hrunting', 'rho_aias', 'blade_rain', 'caliburn', 'black_keys'],
    passives: ['azoth', 'jewel', 'hawkeye', 'shroud', 'circuit', 'pendant', 'reinforce', 'golden'],
    levelTitle: 'Trace On!', levelSub: 'Choose 1 Projection',
    winQuote: '"So as I pray... Unlimited Blade Works. Fuyuki survives another dawn."',
    loseQuote: '"Yet, those hands will never hold anything... Spend your QP to grow stronger."',
    bio: "Wields projected twin swords Kanshou & Bakuya. Passive Mind's Eye (Projection) grants +10% Crit Chance. Exclusive pool: 7 Projections & 8 Magecraft passives."
  },
  assassin: {
    id: 'assassin', name: 'Sasaki Kojirou', title: 'Kojirou (Assassin)', clsLabel: 'Assassin-Class Servant',
    tag: 'Assassin · Melee Swordsman', cost: 1500, startWeapon: 'monohoshizao',
    hpMult: 0.90, spdMult: 1.12, baseCrit: 0.18,
    npLabel: 'TG', npName: 'Tsubame Gaeshi',
    archLabel: 'Melee / Swordsmanship',
    weapons: ['monohoshizao', 'swallow_flurry', 'tempest_guard', 'moon_split', 'temple_dash', 'iai_draw'],
    passives: ['whetstone', 'vitrification', 'footwork', 'stillness', 'gale_step', 'kodachi_oil', 'discipline'],
    levelTitle: 'Vitrification', levelSub: 'Choose 1 Technique',
    winQuote: '"The swallows fall, the gate remains uncrossed. A fine night of steel."',
    loseQuote: '"Even a nameless blade must be honed again... Spend QP to sharpen your edge."',
    bio: 'Unique Loop — STILLNESS -> PARRY -> RIPOSTE: Stand still (~0.4s) to enter VITRIFIED stance (-32% CD, +22% Range, +25% Crit, & auto-PARRY riposte!). Stepping out fires Iaijutsu Step! Every 3rd Monohoshizao swing triggers guaranteed-crit 3-arc Refraction.'
  },
  dexter: {
    id: 'dexter', name: 'Dexter Morgan', title: 'Dexter Morgan (Miami)', clsLabel: 'Blood Spatter Analyst',
    tag: 'Miami Metro · Bay Harbor Butcher', cost: 2000, startWeapon: 'kill_knife',
    hpMult: 1.05, spdMult: 1.04, baseCrit: 0.16,
    npLabel: 'DP', npName: 'Dark Passenger',
    archLabel: 'Stealth / Forensics',
    weapons: ['kill_knife', 'm99_syringe', 'blood_slides', 'bone_saw', 'plastic_drop', 'cleaver_throw'],
    passives: ['code_of_harry', 'veterinarian_alias', 'wooden_slide_box', 'apron_kit', 'duct_tape', 'nitrile_gloves', 'neat_monster'],
    levelTitle: "Tonight's the Night", levelSub: 'Choose 1 Tool',
    winQuote: '"Tonight\'s the night. And it\'s going to happen again and again."',
    loseQuote: '"Even the neatest monster makes a mistake. Review the Code and try again."',
    bio: 'Unique Loop — VET -> SEDATE -> EXECUTE: Flags a VET target (+75% dmg) that drops collectible Blood Slides (+1.5% Might, +1% Crit, +4 HP). M99/Plastic primes enemies for Kill Knife & Bone Saw EXECUTE! Unhit 3s+ activates NO TRACE speed & crit dmg bonus.'
  }
};

const POWERUPS = [
  { id: 'might',     name: 'Might',       icon: '⚔️', max: 5, base: 260,  desc: '+5% Damage per rank' },
  { id: 'armor',     name: 'Armor',       icon: '🛡️', max: 3, base: 650,  desc: '-1 Incoming damage per rank' },
  { id: 'maxHp',     name: 'Max Health',  icon: '❤️', max: 3, base: 250,  desc: '+10% Max HP per rank' },
  { id: 'recovery',  name: 'Recovery',    icon: '🧪', max: 5, base: 300,  desc: '+0.2 HP/sec per rank' },
  { id: 'cooldown',  name: 'Cooldown',    icon: '⏱️', max: 2, base: 950,  desc: '-4% Weapon cooldown per rank' },
  { id: 'area',      name: 'Area',        icon: '💥', max: 2, base: 400,  desc: '+8% Attack area per rank' },
  { id: 'speed',     name: 'Proj. Speed', icon: '💨', max: 2, base: 400,  desc: '+12% Projectile speed per rank' },
  { id: 'duration',  name: 'Duration',    icon: '⏳', max: 2, base: 400,  desc: '+15% Effect duration per rank' },
  { id: 'amount',    name: 'Amount',      icon: '➕', max: 1, base: 5000, desc: '+1 Projectile on weapons' },
  { id: 'moveSpeed', name: 'Move Speed',  icon: '👢', max: 2, base: 400,  desc: '+7% Move speed per rank' },
  { id: 'magnet',    name: 'Magnet',      icon: '🧲', max: 2, base: 360,  desc: '+25% Pickup radius per rank' },
  { id: 'luck',      name: 'Luck',        icon: '🍀', max: 3, base: 600,  desc: '+10% Luck (drops/crits) per rank' },
  { id: 'growth',    name: 'Growth',      icon: '📘', max: 5, base: 700,  desc: '+6% XP gained per rank' },
  { id: 'greed',     name: 'Greed',       icon: '💰', max: 5, base: 260,  desc: '+15% QP gained per rank' },
  { id: 'npRate',    name: 'NP Charge',   icon: '🔥', max: 3, base: 650,  desc: '+15% Faster NP charge/rank' },
  { id: 'revival',   name: 'Revival',     icon: '🕊️', max: 1, base: 6800, desc: '+1 Extra life (50% HP burst)' },
  { id: 'reroll',    name: 'Reroll',      icon: '↻',  max: 4, base: 750,  desc: '+1 Level-up reroll per run' },
  { id: 'skip',      name: 'Skip',        icon: '⏭️', max: 3, base: 280,  desc: '+1 Skip (+10 QP) per run' },
  { id: 'curse',     name: 'Curse',       icon: '☠️', max: 5, base: 950,  desc: '+10% Foe HP/Spd/Qty (+10% QP)' }
];

const ENEMY_DEFS = {
  skeleton: { name: 'Dragon Warrior', hp: 28,   spd: 78,  r: 12, dmg: 12, xp: 1,   qp: 1,   npVal: 1.0,  color: '#e2e8f0', burst: '#cbd5e1', kb: 0.1 },
  wisp:     { name: 'Shadow Wisp',    hp: 22,   spd: 118, r: 10, dmg: 11, xp: 2,   qp: 2,   npVal: 0.85, color: '#a855f7', burst: '#c084fc', kb: 0.2 },
  mud:      { name: 'Grail Mud',      hp: 92,   spd: 66,  r: 16, dmg: 19, xp: 3,   qp: 2,   npVal: 1.3,  color: '#991b1b', burst: '#ef4444', kb: 0.6 },
  hassan:   { name: 'Hassan Phantom', hp: 72,   spd: 142, r: 12, dmg: 20, xp: 4,   qp: 3,   npVal: 1.4,  color: '#374151', burst: '#e5e7eb', kb: 0.25 },
  hound:    { name: 'Shadow Hound',   hp: 560,  spd: 126, r: 22, dmg: 26, xp: 16,  qp: 25,  npVal: 8,    color: '#dc2626', burst: '#f87171', kb: 0.85, elite: true },
  golem:    { name: 'Demonic Golem',  hp: 1850, spd: 74,  r: 28, dmg: 30, xp: 30,  qp: 55,  npVal: 14,   color: '#57534e', burst: '#fb923c', kb: 0.95, boss: true, shooter: true },
  knight:   { name: 'Dark Knight',    hp: 2700, spd: 110, r: 26, dmg: 36, xp: 40,  qp: 75,  npVal: 16,   color: '#1e1b4b', burst: '#818cf8', kb: 0.92, boss: true, shooter: true },
  giant:    { name: 'Shadow Giant',   hp: 9600, spd: 86,  r: 44, dmg: 44, xp: 120, qp: 220, npVal: 25,   color: '#450a0a', burst: '#ef4444', kb: 0.99, boss: true, finalBoss: true, shooter: true }
};

const UBW_QUOTES = [
  '"I am the bone of my sword."',
  '"Steel is my body, and fire is my blood."',
  '"I have created over a thousand blades."',
  '"Yet, those hands will never hold anything."',
  '"So as I pray — Unlimited Blade Works!"'
];
