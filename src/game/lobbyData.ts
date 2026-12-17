import {
  COSMETIC_CATALOG,
  DRAGON_PALETTES,
  DRAGON_PATTERNS,
  PLAZA_HEIGHT,
  PLAZA_WIDTH,
} from './constants';
import { createDoodleDragonSprite } from './customSprite';
import {
  DragonCosmeticId,
  DragonSocialRecord,
  EquippedCosmetics,
  LobbyAiDragon,
  LobbyZone,
} from '../types/game';

export interface AiDragonSeed {
  id: string;
  name: string;
  archetype: LobbyAiDragon['archetype'];
  radius: number;
  personality: string;
  mood: string;
  favoriteGame: string;
  bio: string;
  baseBestScore: number;
  initialLiveStatus: string;
  startX: number;
  startY: number;
  greetingBubbles: string[];
  doodleVariant?: 'sketchy' | 'chibi' | 'derpy';
  cosmetics?: EquippedCosmetics;
  level: number;
  titleTag: string;
}

export const LOBBY_AI_SEEDS: AiDragonSeed[] = [
  {
    id: 'ai-pyrowing',
    name: 'xX_PyroWing_Xx',
    archetype: 'trash_talker',
    radius: 34,
    personality:
      'Competitive trash-talker gamer who hangs in Ember Caldera, brags about Battle Mode & Fireball Blitz KD ratios, roasts bad flying, uses casual gamer slang ("gg", "skill issue", "bet"), and hates boring cozy tasks.',
    mood: 'Competitive',
    favoriteGame: 'Battle Mode',
    bio: 'Claims to be undefeated in Battle Mode & Fireball Blitz.',
    baseBestScore: 1680,
    initialLiveStatus: 'Ember Caldera · 1v1s',
    startX: 1850,
    startY: 1120,
    greetingBubbles: [
      '1v1 me at Battle Colosseum or Fireball Blitz rn',
      'ur prolly scared to fight me in Ember Caldera ngl',
      'who wants teh smoke rn?? drop ur best score',
    ],
    cosmetics: { hat: 'hat_crown', accessory: 'acc_glasses', trail: 'trail_flame' },
    level: 34,
    titleTag: 'Arena Ace',
  },
  {
    id: 'ai-cozyhoard',
    name: 'CozyHoard99',
    archetype: 'chill_collector',
    radius: 28,
    personality:
      'Super chill collector who shops at Blossom Bazaar & hangs by the Fountain collecting Scales and shiny loot, refuses sweaty tryhard duels unless offered good vibes.',
    mood: 'Chill',
    favoriteGame: 'Coin Shower',
    bio: 'Saving Scales for every hat in Blossom Bazaar.',
    baseBestScore: 740,
    initialLiveStatus: 'Blossom Bazaar · Shopping',
    startX: 2150,
    startY: 3920,
    greetingBubbles: [
      'just vibing and grabbin Scales by Blossom Bazaar tbh',
      'trying on new hats in teh Dressing Room rn wbu',
      'coin shower is lowkey teh best chill game fr',
    ],
    cosmetics: { hat: 'hat_sakura', accessory: 'acc_bowtie', trail: null },
    level: 18,
    titleTag: 'Scale Collector',
  },
  {
    id: 'ai-snoozewyrm',
    name: 'snooze_wyrm',
    archetype: 'sleepy_afk',
    radius: 30,
    personality:
      'Sleepy AFK player who half-pays-attention near Frostpeak Glade or the Fountain, types lowercase sleepy replies ("zzz", "mb alt-tabbed", "too tired rn"), and frequently declines challenges to nap.',
    mood: 'Sleepy AFK',
    favoriteGame: 'Cloud Hide & Seek',
    bio: 'Hides in clouds just to take uninterrupted naps.',
    baseBestScore: 285,
    initialLiveStatus: 'AFK · Napping',
    startX: 3340,
    startY: 2820,
    greetingBubbles: [
      'zzz... waittt who pinged me',
      'mb was afk grabbin snacks wat did i miss',
      'youyr flying is loud let me sleeppp zzz',
    ],
    doodleVariant: 'chibi',
    cosmetics: { hat: 'hat_beanie', accessory: null, trail: null },
    level: 9,
    titleTag: 'Cloud Napper',
  },
  {
    id: 'ai-skyguide',
    name: 'SkyGuide_Kai',
    archetype: 'friendly_helper',
    radius: 32,
    personality:
      'Warm, supportive friendly helper who welcomes newcomers in the Royal Courtyard, shows them Dressing Room, Scale Shop & all 10 minigames, cheers people on, and accepts friendly games.',
    mood: 'Helpful',
    favoriteGame: 'Sky Ring Dash',
    bio: 'Tours players through all 5 huge biomes & 10 minigames.',
    baseBestScore: 980,
    initialLiveStatus: 'Royal Courtyard · Guiding',
    startX: 3820,
    startY: 2560,
    greetingBubbles: [
      'check out Blossom Bazaar SW for Dressing Room & Scale Shop!',
      'add me if u wanna run Sky Ring Dash or Elder Siege Raid!!',
      'watch out: attacking dragons in Courtyard calls Armored Soldiers!',
    ],
    cosmetics: { hat: 'hat_halo', accessory: 'acc_cape', trail: 'trail_starlight' },
    level: 26,
    titleTag: 'Courtyard Guide',
  },
  {
    id: 'ai-doodledrake',
    name: 'doodle_drake42',
    archetype: 'doodle_artist',
    radius: 27,
    personality:
      'Quirky artist who spent 20 minutes drawing their own goofy dragon inside Dressing Room, hangs out in Blossom Bazaar rating outfits/hats and pitching wild dares.',
    mood: 'Playful',
    favoriteGame: 'Crown Tag Frenzy',
    bio: 'Lives inside Dressing Room testing wild outfits.',
    baseBestScore: 690,
    initialLiveStatus: 'Dressing Room · Styling',
    startX: 1620,
    startY: 3680,
    greetingBubbles: [
      'rate my hand-drawn wingss & hat combo 1-10 pls',
      'lmaoo i spent 20 mins drawign this dragon in Dressing Room',
      'youyr outfit goes hard ngl wanna Crown Tag 1v1',
    ],
    doodleVariant: 'derpy',
    cosmetics: { hat: 'hat_wizard', accessory: 'acc_glasses', trail: 'trail_rainbow' },
    level: 15,
    titleTag: 'Boutique Stylist',
  },
  {
    id: 'ai-turbozoomz',
    name: 'TurboZoomz',
    archetype: 'speedrunner',
    radius: 26,
    personality:
      'Hyperactive speedrunner obsessed with Sky Ring Dash, Frostglide Slalom & Gem Rush Relay PBs, talks super fast, zooms across Frostpeak & Crystal Ruins, and turns down slow games.',
    mood: 'Hyped',
    favoriteGame: 'Frostglide Slalom',
    bio: 'Grinding Frostglide Slalom & Sky Ring Dash speedrun PBs.',
    baseBestScore: 1340,
    initialLiveStatus: 'Frostpeak · Speedrunning',
    startX: 5250,
    startY: 1380,
    greetingBubbles: [
      'gotta go fastt!! race me at Frostglide Slalom or Sky Ring Dash rn!!',
      'yr never catchin my frostpeak pb ngl',
      'stacked Turbo Wing Fuel from Scale Shop lets goooo',
    ],
    cosmetics: { hat: null, accessory: 'acc_glasses', trail: 'trail_rainbow' },
    level: 31,
    titleTag: 'Sky Speedrunner',
  },
  {
    id: 'ai-mochibeans',
    name: 'MochiBeans_',
    archetype: 'doodle_artist',
    radius: 25,
    personality:
      'Chatty, funny memer exploring Crystal Ruins & Blossom Bazaar, loves randomly DMing people dares, playing tag/chase, and farming Scales for cute accessories.',
    mood: 'Goofy',
    favoriteGame: 'Crown Tag Frenzy',
    bio: 'Chases friends across all 5 expanded Courtyard biomes.',
    baseBestScore: 590,
    initialLiveStatus: 'Crystal Ruins · Playing Tag',
    startX: 5340,
    startY: 3680,
    greetingBubbles: [
      'tag ur it!! catch me across Crystal Ruins',
      'hehe im gonna dm random dares to soemoen rn',
      'try Crown Tag Frenzy in Blossom Bazaar besties!!',
    ],
    doodleVariant: 'sketchy',
    cosmetics: { hat: 'hat_sakura', accessory: 'acc_bowtie', trail: 'trail_starlight' },
    level: 14,
    titleTag: 'Tag Champion',
  },
  {
    id: 'ai-kronos',
    name: 'BigBossKronos',
    archetype: 'trash_talker',
    radius: 56,
    personality:
      'Salty veteran Giant Elder dragon patrolling Ember Caldera & the Colosseum, acts hard-to-impress, refuses weak dares unless you prove yourself in Battle, Lava Leap, or Elder Siege Raid.',
    mood: 'Salty',
    favoriteGame: 'Elder Siege Raid',
    bio: 'Level 99 Giant Elder guarding Ember Caldera.',
    baseBestScore: 2450,
    initialLiveStatus: 'Guarding Colosseum',
    startX: 1520,
    startY: 1220,
    greetingBubbles: [
      'imagine not owning Royal Crown yet smh',
      'beat my 2450 battle score first kid lol',
      'try surviving Lava Leap or Elder Siege Raid before challenging me',
    ],
    cosmetics: { hat: 'hat_crown', accessory: 'acc_cape', trail: 'trail_flame' },
    level: 99,
    titleTag: 'Elder Guardian',
  },
];

export const LOBBY_ZONES: LobbyZone[] = [
  {
    id: 'fountain',
    title: 'Fountain of Sparks',
    subtitle: 'Royal Courtyard Hub · Hang out & scoop +10 bonus Scales (once per day)',
    biome: 'Royal Courtyard',
    x: 3600,
    y: 2700,
    radius: 115,
    accentColor: '#A78BFA',
  },
  {
    id: 'cozy_home',
    title: "Player's Cozy Hoard Lair",
    subtitle: 'Royal Courtyard Outer Layer · Rest in your plush dragon nest & inspect your treasure vault',
    biome: 'Royal Courtyard',
    x: 3600,
    y: 2280,
    radius: 105,
    accentColor: '#F472B6',
  },
  {
    id: 'armory',
    title: 'Royal Guard Armory',
    subtitle: 'Royal Courtyard Outer Layer · Inspect elite halberds, knight shields & guard barracks',
    biome: 'Royal Courtyard',
    x: 3120,
    y: 2700,
    radius: 100,
    accentColor: '#38BDF8',
  },
  {
    id: 'alchemist',
    title: "Alchemist's Arcane Sanctum",
    subtitle: 'Royal Courtyard Outer Layer · Brew flame boosters & mystical flight elixirs',
    biome: 'Royal Courtyard',
    x: 4080,
    y: 2700,
    radius: 100,
    accentColor: '#C084FC',
  },
  {
    id: 'portal',
    title: 'Enter Portal',
    subtitle: 'Royal Courtyard · The glowing gate where every dragon first arrives',
    biome: 'Royal Courtyard',
    x: 3600,
    y: 3140,
    radius: 96,
    accentColor: '#5EEAD4',
  },
  {
    id: 'hatchery',
    title: 'Royal Hatchery & Playroom',
    subtitle: 'Royal Courtyard · Tap eggs to hatch dragonets & play with them',
    biome: 'Royal Courtyard',
    x: 3060,
    y: 2260,
    radius: 100,
    accentColor: '#FBBF24',
  },
  {
    id: 'training',
    title: 'Training Hall',
    subtitle: 'Royal Courtyard · Console to train every minigame in the kingdom',
    biome: 'Royal Courtyard',
    x: 4140,
    y: 2260,
    radius: 100,
    accentColor: '#FB923C',
  },
  {
    id: 'flamehopper',
    title: 'Flame Hopper Arcade',
    subtitle: 'Royal Courtyard · 2D lava dash — hold D forward, Space to flap',
    biome: 'Royal Courtyard',
    x: 3600,
    y: 2140,
    radius: 100,
    accentColor: '#F87171',
  },
  {
    id: 'battle',
    title: 'Battle Colosseum',
    subtitle: 'Ember Caldera · Eat treasure, hide in clouds, top the Top-10 leaderboard',
    biome: 'Ember Caldera',
    x: 1680,
    y: 960,
    radius: 126,
    accentColor: '#F59E0B',
  },
  {
    id: 'fireball',
    title: 'Fireball Target Blitz',
    subtitle: 'Ember Caldera · Blast moving volcanic targets & golden bullseyes',
    biome: 'Ember Caldera',
    x: 860,
    y: 1520,
    radius: 105,
    accentColor: '#F97316',
  },
  {
    id: 'lavaleap',
    title: 'Lava Leap Survival',
    subtitle: 'Ember Caldera · Dodge erupting magma & meteors while hoarding ember shards',
    biome: 'Ember Caldera',
    x: 2480,
    y: 1220,
    radius: 106,
    accentColor: '#EF4444',
  },
  {
    id: 'rings',
    title: 'Sky Ring Dash',
    subtitle: 'Frostpeak Glade · Soar through icy sky hoops before time runs out',
    biome: 'Frostpeak Glade',
    x: 5480,
    y: 980,
    radius: 108,
    accentColor: '#38BDF8',
  },
  {
    id: 'cloudseek',
    title: 'Cloud Hide & Seek',
    subtitle: 'Frostpeak Glade · Snatch frost gems while dodging Giant Elders inside clouds',
    biome: 'Frostpeak Glade',
    x: 6260,
    y: 1540,
    radius: 106,
    accentColor: '#93C5FD',
  },
  {
    id: 'frostglide',
    title: 'Frostglide Slalom',
    subtitle: 'Frostpeak Glade · Thread glacial boost gates & evade rolling snowballs',
    biome: 'Frostpeak Glade',
    x: 4680,
    y: 1180,
    radius: 104,
    accentColor: '#67E8F9',
  },
  {
    id: 'dressing',
    title: 'Dressing Room Boutique',
    subtitle: 'Blossom Bazaar · Change dragon name, colors, hand-drawings & equip cosmetics',
    biome: 'Blossom Bazaar',
    x: 1520,
    y: 3820,
    radius: 112,
    accentColor: '#F472B6',
  },
  {
    id: 'shop',
    title: 'Dragon Scale Shop',
    subtitle: 'Blossom Bazaar · Spend Scales on hats, capes, aura trails, palettes & boosts',
    biome: 'Blossom Bazaar',
    x: 2320,
    y: 4120,
    radius: 112,
    accentColor: '#34D399',
  },
  {
    id: 'coins',
    title: 'Coin Shower Frenzy',
    subtitle: 'Blossom Bazaar · Catch falling treasure & dodge storm bolts',
    biome: 'Blossom Bazaar',
    x: 820,
    y: 3420,
    radius: 104,
    accentColor: '#FBBF24',
  },
  {
    id: 'crowntag',
    title: 'Crown Tag Frenzy',
    subtitle: 'Blossom Bazaar · Steal the Golden Sky Crown with R Roar or direct tags',
    biome: 'Blossom Bazaar',
    x: 1780,
    y: 4580,
    radius: 106,
    accentColor: '#FDE047',
  },
  {
    id: 'gemrush',
    title: 'Gem Rush Relay',
    subtitle: 'Crystal Ruins · Haul heavy Arcane Crystals to the Shrine vs your rival',
    biome: 'Crystal Ruins',
    x: 5480,
    y: 4060,
    radius: 114,
    accentColor: '#C084FC',
  },
  {
    id: 'elderboss',
    title: 'Elder Siege Raid',
    subtitle: 'Crystal Ruins · Blast the Armored Void Elder Boss & snag radiant cores',
    biome: 'Crystal Ruins',
    x: 6180,
    y: 3420,
    radius: 116,
    accentColor: '#E879F9',
  },
];

export function createInitialSocialRecords(): Record<string, DragonSocialRecord> {
  const records: Record<string, DragonSocialRecord> = {};
  for (const seed of LOBBY_AI_SEEDS) {
    records[seed.id] = {
      dragonId: seed.id,
      friendStatus: 'none',
      bestScore: seed.baseBestScore,
      lastScore: Math.round(seed.baseBestScore * 0.65),
      wins: 0,
      losses: 0,
      liveStatus: seed.initialLiveStatus,
    };
  }
  return records;
}

function pickRandomCosmetics(): EquippedCosmetics {
  const hats = COSMETIC_CATALOG.filter((c) => c.slot === 'hat').map((c) => c.id);
  const accs = COSMETIC_CATALOG.filter((c) => c.slot === 'accessory').map((c) => c.id);
  const trails = COSMETIC_CATALOG.filter((c) => c.slot === 'trail').map((c) => c.id);

  return {
    hat: Math.random() < 0.7 ? hats[Math.floor(Math.random() * hats.length)] : null,
    accessory: Math.random() < 0.55 ? accs[Math.floor(Math.random() * accs.length)] : null,
    trail: Math.random() < 0.45 ? trails[Math.floor(Math.random() * trails.length)] : null,
  };
}

export function createLobbyAiDragons(): LobbyAiDragon[] {
  return LOBBY_AI_SEEDS.map((seed) => {
    const angle = Math.random() * Math.PI * 2;
    const palette = DRAGON_PALETTES[Math.floor(Math.random() * DRAGON_PALETTES.length)];
    const pattern = DRAGON_PATTERNS[Math.floor(Math.random() * DRAGON_PATTERNS.length)].id;

    const customSprite = seed.doodleVariant
      ? createDoodleDragonSprite(seed.doodleVariant, palette.primary, palette.accent)
      : null;

    const isSleepy = seed.archetype === 'sleepy_afk';
    const greeting =
      seed.greetingBubbles[Math.floor(Math.random() * seed.greetingBubbles.length)];

    const cosmetics: EquippedCosmetics = seed.cosmetics
      ? { ...seed.cosmetics }
      : pickRandomCosmetics();

    return {
      id: seed.id,
      name: seed.name,
      isPlayer: false,
      x: seed.startX,
      y: seed.startY,
      vx: 0,
      vy: 0,
      angle,
      targetAngle: angle,
      speed: isSleepy ? 0 : 128,
      radius: seed.radius,
      mass: 0,
      score: seed.baseBestScore,
      palette,
      pattern,
      customSprite,
      customEyesOverlay: false,
      cosmetics,
      wingPhase: Math.random() * Math.PI * 2,
      tailPhase: Math.random() * Math.PI * 2,
      blinkTimer: 1.5 + Math.random() * 3,
      isBlinking: false,
      stamina: 100,
      isBoosting: false,
      isHiddenInCloud: false,
      cloudId: null,
      spawnProtection: 0,
      eatFlash: 0,
      hp: seed.radius > 45 ? 160 : 110,
      maxHp: seed.radius > 45 ? 160 : 110,
      roarCooldown: 3 + Math.random() * 5,
      evadeCooldown: 2 + Math.random() * 4,
      evadeTimer: 0,
      flameTrailTimer: 0,
      archetype: seed.archetype,
      personality: seed.personality,
      mood: seed.mood,
      favoriteGame: seed.favoriteGame,
      bio: seed.bio,
      baseBestScore: seed.baseBestScore,
      speechBubble: greeting,
      speechTimer: 5 + Math.random() * 4,
      isTyping: false,
      lobbyAction: isSleepy ? 'afk' : 'none',
      lobbyActionTimer: isSleepy ? 8 : 0,
      chaseTargetId: null,
      waypointX: Math.max(
        260,
        Math.min(PLAZA_WIDTH - 260, seed.startX + (Math.random() - 0.5) * 650)
      ),
      waypointY: Math.max(
        260,
        Math.min(PLAZA_HEIGHT - 260, seed.startY + (Math.random() - 0.5) * 580)
      ),
      waitTimer: isSleepy ? 6 : 1 + Math.random() * 2,
      liveStatus: seed.initialLiveStatus,
      level: seed.level,
      titleTag: seed.titleTag,
      activeEmote: null,
      activeEmoteTimer: 0,
      lastBountyShoutAt: 0,
    };
  });
}

// Keep unused type reference avoided cleanly
export type { DragonCosmeticId };
