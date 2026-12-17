import React, { useCallback, useEffect, useRef, useState } from 'react';
import { DressingRoomModal } from './components/DressingRoomModal';
import {
  EMOTE_WHEEL_OPTIONS,
  EmojiWheel,
  EmoteKind,
  getEmoteFromCursorOffset,
} from './components/EmojiWheel';
import { GameOverModal } from './components/GameOverModal';
import { HomeCenterView } from './components/HomeCenterView';
import { HudOverlay } from './components/HudOverlay';
import { CloudSeekGame } from './components/minigames/CloudSeekGame';
import { CoinShowerGame } from './components/minigames/CoinShowerGame';
import { FireballBlitzGame } from './components/minigames/FireballBlitzGame';
import { GemRushGame } from './components/minigames/GemRushGame';
import { SkyRingDash } from './components/minigames/SkyRingDash';
import { LavaLeapGame } from './components/minigames/LavaLeapGame';
import { FrostglideGame } from './components/minigames/FrostglideGame';
import { ElderBossGame } from './components/minigames/ElderBossGame';
import { CrownTagGame } from './components/minigames/CrownTagGame';
import { PauseModal } from './components/PauseModal';
import { ShopModal } from './components/ShopModal';
import { CozyHomeModal } from './components/CozyHomeModal';
import {
  DRAGON_PALETTES,
  DRAGON_PATTERNS,
  getDragonLevelProgress,
  getDragonTier,
  PLAYER_CONFIG_STORAGE_KEY,
  SCALES_STORAGE_KEY,
  SHOP_INVENTORY_STORAGE_KEY,
  SHOP_PALETTES,
  SOCIAL_STATE_STORAGE_KEY,
  XP_STORAGE_KEY,
} from './game/constants';
import { dataUrlToSpriteCanvas } from './game/customSprite';
import {
  BattleBoostConfig,
  buildGameSummary,
  computeLeaderboard,
  createInitialSimulation,
  loadBestScore,
  SimulationState,
  stepSimulation,
  triggerBattleEmote,
  triggerBattleEvade,
} from './game/engine';
import { createInitialSocialRecords } from './game/lobbyData';
import { renderGameWorld } from './game/renderer';
import { generateKingdomWorld, KingdomWorld } from './game/worldGen';
import {
  ActiveChallenge,
  AppScreen,
  ArenaFeedItem,
  CosmeticSlot,
  DragonCosmeticId,
  DragonCustomizationMode,
  DragonPalette,
  DragonPatternId,
  DragonSocialRecord,
  DragonTierName,
  GameState,
  GameSummary,
  LeaderboardEntry,
  LobbyAiDragon,
  MatchBoostId,
  MinigameId,
  RivalTelemetry,
  ShopInventoryState,
} from './types/game';
import { soundFX } from './utils/sound';

interface StoredPlayerConfig {
  name: string;
  paletteId: string;
  patternId: DragonPatternId;
  mode: DragonCustomizationMode;
  customDrawingDataUrl: string;
  customEyesOverlay: boolean;
}

const ALL_PALETTES: DragonPalette[] = [...DRAGON_PALETTES, ...SHOP_PALETTES];

const DEFAULT_SHOP_INVENTORY: ShopInventoryState = {
  ownedCosmetics: [],
  ownedPalettes: [],
  equippedCosmetics: {
    hat: null,
    accessory: null,
    trail: null,
  },
  boostCharges: {
    boost_turbo: 0,
    boost_magnet: 0,
    boost_shield: 0,
    boost_feast: 0,
    boost_crown: 0,
  },
  swiftWingLevel: 0,
  scaleCharmLevel: 0,
  staminaCoreLevel: 0,
};

function loadPlayerConfig(): StoredPlayerConfig {
  try {
    const raw = localStorage.getItem(PLAYER_CONFIG_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<StoredPlayerConfig>;
      return {
        name: typeof parsed.name === 'string' ? parsed.name : 'Pip',
        paletteId: typeof parsed.paletteId === 'string' ? parsed.paletteId : DRAGON_PALETTES[0].id,
        patternId: DRAGON_PATTERNS.some((p) => p.id === parsed.patternId)
          ? (parsed.patternId as DragonPatternId)
          : 'classic',
        mode: parsed.mode === 'custom' ? 'custom' : 'preset',
        customDrawingDataUrl:
          typeof parsed.customDrawingDataUrl === 'string'
            ? parsed.customDrawingDataUrl
            : '',
        customEyesOverlay:
          typeof parsed.customEyesOverlay === 'boolean'
            ? parsed.customEyesOverlay
            : true,
      };
    }
  } catch {
    // ignore storage errors
  }
  return {
    name: 'Pip',
    paletteId: DRAGON_PALETTES[0].id,
    patternId: 'classic',
    mode: 'preset',
    customDrawingDataUrl: '',
    customEyesOverlay: true,
  };
}

function loadScales(): number {
  try {
    const raw = localStorage.getItem(SCALES_STORAGE_KEY);
    return raw ? Math.max(0, parseInt(raw, 10) || 0) : 120;
  } catch {
    return 120;
  }
}

function loadXp(): number {
  try {
    const raw = localStorage.getItem(XP_STORAGE_KEY);
    return raw ? Math.max(0, parseInt(raw, 10) || 0) : 0;
  } catch {
    return 0;
  }
}

function loadShopInventory(): ShopInventoryState {
  try {
    const raw = localStorage.getItem(SHOP_INVENTORY_STORAGE_KEY);
    if (!raw) return DEFAULT_SHOP_INVENTORY;
    const parsed = JSON.parse(raw) as Partial<ShopInventoryState>;
    return {
      ownedCosmetics: Array.isArray(parsed.ownedCosmetics) ? parsed.ownedCosmetics : [],
      ownedPalettes: Array.isArray(parsed.ownedPalettes) ? parsed.ownedPalettes : [],
      equippedCosmetics: {
        hat: parsed.equippedCosmetics?.hat ?? null,
        accessory: parsed.equippedCosmetics?.accessory ?? null,
        trail: parsed.equippedCosmetics?.trail ?? null,
      },
      boostCharges: {
        boost_turbo: Math.max(0, parsed.boostCharges?.boost_turbo ?? 0),
        boost_magnet: Math.max(0, parsed.boostCharges?.boost_magnet ?? 0),
        boost_shield: Math.max(0, parsed.boostCharges?.boost_shield ?? 0),
        boost_feast: Math.max(0, parsed.boostCharges?.boost_feast ?? 0),
        boost_crown: Math.max(0, parsed.boostCharges?.boost_crown ?? 0),
      },
      swiftWingLevel: Math.min(3, Math.max(0, parsed.swiftWingLevel ?? 0)),
      scaleCharmLevel: Math.min(3, Math.max(0, parsed.scaleCharmLevel ?? 0)),
      staminaCoreLevel: Math.min(3, Math.max(0, parsed.staminaCoreLevel ?? 0)),
    };
  } catch {
    return DEFAULT_SHOP_INVENTORY;
  }
}

function loadSocialRecords(): Record<string, DragonSocialRecord> {
  const defaults = createInitialSocialRecords();
  try {
    const raw = localStorage.getItem(SOCIAL_STATE_STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Record<string, Partial<DragonSocialRecord>>;
    const merged: Record<string, DragonSocialRecord> = { ...defaults };
    for (const key of Object.keys(defaults)) {
      if (parsed[key]) {
        merged[key] = { ...defaults[key], ...parsed[key], dragonId: key };
      }
    }
    return merged;
  } catch {
    return defaults;
  }
}

const MINIGAME_LABELS: Record<MinigameId, string> = {
  battle: 'Battle Mode',
  rings: 'Sky Ring Dash',
  coins: 'Coin Shower Frenzy',
  fireball: 'Fireball Target Blitz',
  cloudseek: 'Cloud Hide & Seek',
  gemrush: 'Gem Rush Relay',
  lavaleap: 'Lava Leap Survival',
  frostglide: 'Frostglide Slalom',
  elderboss: 'Elder Siege Raid',
  crowntag: 'Crown Tag Frenzy',
};

export default function App() {
  const initialCfg = useRef(loadPlayerConfig());

  const [screen, setScreen] = useState<AppScreen>('HOME_CENTER');
  const [activeModal, setActiveModal] = useState<'none' | 'dressing' | 'shop' | 'cozy'>('none');
  const [battleState, setBattleState] = useState<GameState>('PLAYING');
  const [activeRival, setActiveRival] = useState<LobbyAiDragon | null>(null);
  const [socialRecords, setSocialRecords] = useState<Record<string, DragonSocialRecord>>(() =>
    loadSocialRecords()
  );
  const [activeChallenge, setActiveChallenge] = useState<ActiveChallenge | null>(null);

  const [playerName, setPlayerName] = useState<string>(initialCfg.current.name);
  const [customizationMode, setCustomizationMode] = useState<DragonCustomizationMode>(
    initialCfg.current.mode
  );
  const [selectedPalette, setSelectedPalette] = useState<DragonPalette>(
    () =>
      ALL_PALETTES.find((p) => p.id === initialCfg.current.paletteId) ||
      DRAGON_PALETTES[0]
  );
  const [selectedPattern, setSelectedPattern] = useState<DragonPatternId>(
    initialCfg.current.patternId
  );
  const [customDrawingDataUrl, setCustomDrawingDataUrl] = useState<string>(
    initialCfg.current.customDrawingDataUrl
  );
  const [customEyesOverlay, setCustomEyesOverlay] = useState<boolean>(
    initialCfg.current.customEyesOverlay
  );
  const [customSpriteCanvas, setCustomSpriteCanvas] = useState<HTMLCanvasElement | null>(null);
  const [customAccentColor, setCustomAccentColor] = useState<string>('#34D399');

  const [scales, setScales] = useState<number>(() => loadScales());
  const [totalXp, setTotalXp] = useState<number>(() => loadXp());
  const levelProgress = getDragonLevelProgress(totalXp);
  const [shopInventory, setShopInventory] = useState<ShopInventoryState>(() =>
    loadShopInventory()
  );
  const [bestScore, setBestScore] = useState<number>(() => loadBestScore());
  const [lastBattleScales, setLastBattleScales] = useState<number>(0);
  const [lastBattleXp, setLastBattleXp] = useState<number>(0);
  const [isMuted, setIsMuted] = useState<boolean>(false);

  const [hudData, setHudData] = useState<{
    score: number;
    tier: DragonTierName;
    radius: number;
    stamina: number;
    hp: number;
    maxHp: number;
    roarCooldown: number;
    evadeCooldown: number;
    isHiddenInCloud: boolean;
    top10: LeaderboardEntry[];
    playerRank: number;
    totalDragons: number;
    rivalTelemetry: RivalTelemetry | null;
    arenaFeed: ArenaFeedItem[];
  }>({
    score: 0,
    tier: 'Hatchling',
    radius: 20,
    stamina: 100,
    hp: 100,
    maxHp: 100,
    roarCooldown: 0,
    evadeCooldown: 0,
    isHiddenInCloud: false,
    top10: [],
    playerRank: 1,
    totalDragons: 23,
    rivalTelemetry: null,
    arenaFeed: [],
  });

  const [summary, setSummary] = useState<GameSummary | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const worldRef = useRef<KingdomWorld | null>(null);
  const simRef = useRef<SimulationState | null>(null);
  const screenRef = useRef<AppScreen>(screen);
  screenRef.current = screen;
  const battleStateRef = useRef<GameState>(battleState);
  battleStateRef.current = battleState;

  const pointerScreenRef = useRef<{ x: number; y: number }>({
    x: typeof window !== 'undefined' ? window.innerWidth * 0.5 : 400,
    y: typeof window !== 'undefined' ? window.innerHeight * 0.5 : 300,
  });
  const boostMouseRef = useRef<boolean>(false);
  const battleKeysRef = useRef<Set<string>>(new Set());
  const [battleWheelOpen, setBattleWheelOpen] = useState<boolean>(false);
  const [battleHoveredEmote, setBattleHoveredEmote] = useState<EmoteKind | null>(null);
  const battleWheelOpenRef = useRef<boolean>(false);
  battleWheelOpenRef.current = battleWheelOpen;
  const battleHoveredEmoteRef = useRef<EmoteKind | null>(null);
  battleHoveredEmoteRef.current = battleHoveredEmote;

  // Restore saved custom sprite canvas
  useEffect(() => {
    if (!customDrawingDataUrl) {
      setCustomSpriteCanvas(null);
      return;
    }
    let active = true;
    dataUrlToSpriteCanvas(customDrawingDataUrl).then(({ canvas, hasContent, accentColor }) => {
      if (!active) return;
      setCustomSpriteCanvas(hasContent ? canvas : null);
      setCustomAccentColor(accentColor);
    });
    return () => {
      active = false;
    };
  }, [customDrawingDataUrl]);

  // Persist customization preferences
  useEffect(() => {
    try {
      const cfg: StoredPlayerConfig = {
        name: playerName,
        paletteId: selectedPalette.id,
        patternId: selectedPattern,
        mode: customizationMode,
        customDrawingDataUrl,
        customEyesOverlay,
      };
      localStorage.setItem(PLAYER_CONFIG_STORAGE_KEY, JSON.stringify(cfg));
    } catch {
      // ignore storage errors
    }
  }, [
    playerName,
    selectedPalette,
    selectedPattern,
    customizationMode,
    customDrawingDataUrl,
    customEyesOverlay,
  ]);

  // Persist Scales currency & XP
  useEffect(() => {
    try {
      localStorage.setItem(SCALES_STORAGE_KEY, String(scales));
    } catch {
      // ignore storage errors
    }
  }, [scales]);

  useEffect(() => {
    try {
      localStorage.setItem(XP_STORAGE_KEY, String(totalXp));
    } catch {
      // ignore storage errors
    }
  }, [totalXp]);

  const addXp = useCallback((amount: number) => {
    const gain = Math.max(0, Math.round(amount));
    if (gain === 0) return;
    setTotalXp((prev) => {
      const prevLvl = getDragonLevelProgress(prev).level;
      const nextTotal = prev + gain;
      const nextLvl = getDragonLevelProgress(nextTotal).level;
      if (nextLvl > prevLvl) {
        soundFX.playChest();
      }
      return nextTotal;
    });
  }, []);

  // Persist Shop Inventory & Upgrades
  useEffect(() => {
    try {
      localStorage.setItem(SHOP_INVENTORY_STORAGE_KEY, JSON.stringify(shopInventory));
    } catch {
      // ignore storage errors
    }
  }, [shopInventory]);

  // Persist Friend List & Dragon Scores
  useEffect(() => {
    try {
      localStorage.setItem(SOCIAL_STATE_STORAGE_KEY, JSON.stringify(socialRecords));
    } catch {
      // ignore storage errors
    }
  }, [socialRecords]);

  const addScales = useCallback(
    (amount: number) => {
      const base = Math.max(0, amount);
      if (base === 0) return;
      const bonusMultiplier = 1 + 0.15 * shopInventory.scaleCharmLevel;
      const awarded = Math.max(1, Math.round(base * bonusMultiplier));
      setScales((prev) => prev + awarded);
    },
    [shopInventory.scaleCharmLevel]
  );

  const handleBuyCosmetic = useCallback(
    (id: DragonCosmeticId, price: number, slot: CosmeticSlot) => {
      if (shopInventory.ownedCosmetics.includes(id)) return;
      if (scales < price) return;
      soundFX.playGem();
      setScales((prev) => Math.max(0, prev - price));
      setShopInventory((prev) => ({
        ...prev,
        ownedCosmetics: prev.ownedCosmetics.includes(id)
          ? prev.ownedCosmetics
          : [...prev.ownedCosmetics, id],
        equippedCosmetics: {
          ...prev.equippedCosmetics,
          [slot]: id,
        },
      }));
    },
    [scales, shopInventory.ownedCosmetics]
  );

  const handleEquipCosmetic = useCallback(
    (slot: CosmeticSlot, id: DragonCosmeticId | null) => {
      soundFX.playCoin();
      setShopInventory((prev) => ({
        ...prev,
        equippedCosmetics: {
          ...prev.equippedCosmetics,
          [slot]: id,
        },
      }));
    },
    []
  );

  const handleBuyPalette = useCallback(
    (palette: DragonPalette, price: number) => {
      if (shopInventory.ownedPalettes.includes(palette.id)) {
        setSelectedPalette(palette);
        return;
      }
      if (scales < price) return;
      soundFX.playGem();
      setScales((prev) => Math.max(0, prev - price));
      setShopInventory((prev) => ({
        ...prev,
        ownedPalettes: prev.ownedPalettes.includes(palette.id)
          ? prev.ownedPalettes
          : [...prev.ownedPalettes, palette.id],
      }));
      setSelectedPalette(palette);
      setCustomizationMode('preset');
    },
    [scales, shopInventory.ownedPalettes]
  );

  const handleBuyBoost = useCallback(
    (id: MatchBoostId, price: number) => {
      if (scales < price) return;
      soundFX.playCoin();
      setScales((prev) => Math.max(0, prev - price));
      setShopInventory((prev) => ({
        ...prev,
        boostCharges: {
          ...prev.boostCharges,
          [id]: (prev.boostCharges[id] || 0) + 1,
        },
      }));
    },
    [scales]
  );

  const handleUpgradeSwiftWings = useCallback(
    (price: number) => {
      if (shopInventory.swiftWingLevel >= 3 || scales < price) return;
      soundFX.playChest();
      setScales((prev) => Math.max(0, prev - price));
      setShopInventory((prev) => ({
        ...prev,
        swiftWingLevel: Math.min(3, prev.swiftWingLevel + 1),
      }));
    },
    [scales, shopInventory.swiftWingLevel]
  );

  const handleUpgradeScaleCharm = useCallback(
    (price: number) => {
      if (shopInventory.scaleCharmLevel >= 3 || scales < price) return;
      soundFX.playChest();
      setScales((prev) => Math.max(0, prev - price));
      setShopInventory((prev) => ({
        ...prev,
        scaleCharmLevel: Math.min(3, prev.scaleCharmLevel + 1),
      }));
    },
    [scales, shopInventory.scaleCharmLevel]
  );

  const handleUpgradeStaminaCore = useCallback(
    (price: number) => {
      if (shopInventory.staminaCoreLevel >= 3 || scales < price) return;
      soundFX.playChest();
      setScales((prev) => Math.max(0, prev - price));
      setShopInventory((prev) => ({
        ...prev,
        staminaCoreLevel: Math.min(3, prev.staminaCoreLevel + 1),
      }));
    },
    [scales, shopInventory.staminaCoreLevel]
  );

  const handleUpdateSocialRecord = useCallback(
    (dragonId: string, updater: (prev: DragonSocialRecord) => DragonSocialRecord) => {
      setSocialRecords((prev) => {
        const existing =
          prev[dragonId] ||
          createInitialSocialRecords()[dragonId] || {
            dragonId,
            friendStatus: 'none',
            bestScore: 0,
            lastScore: 0,
            wins: 0,
            losses: 0,
            liveStatus: 'In Plaza',
          };
        return { ...prev, [dragonId]: updater(existing) };
      });
    },
    []
  );

  const handleChangeCustomDrawing = useCallback(
    (
      dataUrl: string,
      spriteCanvas: HTMLCanvasElement | null,
      hasContent: boolean,
      accentColor: string
    ) => {
      setCustomDrawingDataUrl(dataUrl);
      setCustomSpriteCanvas(hasContent ? spriteCanvas : null);
      setCustomAccentColor(accentColor);
    },
    []
  );

  const syncHudFromSim = useCallback((sim: SimulationState) => {
    const lb = computeLeaderboard(sim);
    setHudData({
      score: sim.player.score,
      tier: getDragonTier(sim.player.radius),
      radius: sim.player.radius,
      stamina: sim.player.stamina,
      hp: sim.player.hp ?? 100,
      maxHp: sim.player.maxHp ?? 100,
      roarCooldown: sim.player.roarCooldown ?? 0,
      evadeCooldown: sim.player.evadeCooldown ?? 0,
      isHiddenInCloud: sim.player.isHiddenInCloud,
      top10: lb.top10,
      playerRank: lb.playerRank,
      totalDragons: lb.totalDragons,
      rivalTelemetry: lb.rivalTelemetry,
      arenaFeed: sim.arenaFeed,
    });
    if (lb.rivalTelemetry) {
      setActiveChallenge((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          status: 'in_progress',
          rivalStatusText: `In Battle · ${lb.rivalTelemetry!.status}`,
          playerScore: sim.player.score,
          rivalScore: lb.rivalTelemetry!.score,
          updatedAt: Date.now(),
        };
      });
    }
  }, []);

  const startBattleMode = useCallback(
    (rival: LobbyAiDragon | null = null) => {
      if (!worldRef.current) {
        worldRef.current = generateKingdomWorld();
      }

      const boosts: BattleBoostConfig = {
        turbo: shopInventory.boostCharges.boost_turbo > 0,
        magnet: shopInventory.boostCharges.boost_magnet > 0,
        shield: shopInventory.boostCharges.boost_shield > 0,
        feast: shopInventory.boostCharges.boost_feast > 0,
        crown: shopInventory.boostCharges.boost_crown > 0,
        swiftWingLevel: shopInventory.swiftWingLevel,
        staminaCoreLevel: shopInventory.staminaCoreLevel,
        levelBonusMass: levelProgress.battleBonusMass,
        playerLevel: levelProgress.level,
      };

      if (boosts.turbo || boosts.magnet || boosts.shield || boosts.feast || boosts.crown) {
        setShopInventory((prev) => ({
          ...prev,
          boostCharges: {
            boost_turbo: Math.max(0, prev.boostCharges.boost_turbo - (boosts.turbo ? 1 : 0)),
            boost_magnet: Math.max(0, prev.boostCharges.boost_magnet - (boosts.magnet ? 1 : 0)),
            boost_shield: Math.max(0, prev.boostCharges.boost_shield - (boosts.shield ? 1 : 0)),
            boost_feast: Math.max(0, prev.boostCharges.boost_feast - (boosts.feast ? 1 : 0)),
            boost_crown: Math.max(0, prev.boostCharges.boost_crown - (boosts.crown ? 1 : 0)),
          },
        }));
      }

      const useCustom =
        customizationMode === 'custom' && customSpriteCanvas !== null;
      const sim = createInitialSimulation(
        playerName,
        selectedPalette,
        selectedPattern,
        worldRef.current.initialClouds,
        useCustom ? customSpriteCanvas : null,
        customEyesOverlay,
        useCustom ? customAccentColor : undefined,
        rival,
        shopInventory.equippedCosmetics,
        boosts
      );
      simRef.current = sim;
      setActiveModal('none');
      setActiveRival(rival);
      if (rival) {
        setActiveChallenge((prev) =>
          prev && prev.dragonId === rival.id
            ? {
                ...prev,
                status: 'in_progress',
                rivalStatusText: 'In Battle Arena vs You',
                playerScore: 0,
                rivalScore: 280,
                updatedAt: Date.now(),
              }
            : {
                id: `chal-${Date.now()}`,
                dragonId: rival.id,
                dragonName: rival.name,
                dragonColor: rival.palette.primary,
                type: 'battle',
                label: 'Battle Mode',
                status: 'in_progress',
                rivalStatusText: 'In Battle Arena vs You',
                playerScore: 0,
                rivalScore: 280,
                updatedAt: Date.now(),
              }
        );
      }
      setSummary(null);
      setLastBattleScales(0);
      setLastBattleXp(0);
      syncHudFromSim(sim);
      setBattleState('PLAYING');
      setScreen('BATTLE_MODE');
    },
    [
      playerName,
      customizationMode,
      selectedPalette,
      selectedPattern,
      customSpriteCanvas,
      customEyesOverlay,
      customAccentColor,
      shopInventory,
      levelProgress.battleBonusMass,
      levelProgress.level,
      syncHudFromSim,
    ]
  );

  const handleLaunchMinigame = useCallback(
    (game: MinigameId, rival: LobbyAiDragon | null) => {
      setActiveModal('none');
      setActiveRival(rival);
      if (rival) {
        const label = MINIGAME_LABELS[game] || 'Minigame';
        setActiveChallenge((prev) => ({
          id: prev?.dragonId === rival.id ? prev.id : `chal-${Date.now()}`,
          dragonId: rival.id,
          dragonName: rival.name,
          dragonColor: rival.palette.primary,
          type: game,
          label,
          status: 'in_progress',
          rivalStatusText: `In ${label} vs You`,
          playerScore: 0,
          rivalScore: 0,
          updatedAt: Date.now(),
        }));
      }
      if (game === 'battle') {
        startBattleMode(rival);
      } else if (game === 'rings') {
        setScreen('MINIGAME_RINGS');
      } else if (game === 'coins') {
        setScreen('MINIGAME_COINS');
      } else if (game === 'fireball') {
        setScreen('MINIGAME_FIREBALL');
      } else if (game === 'cloudseek') {
        setScreen('MINIGAME_CLOUDSEEK');
      } else if (game === 'gemrush') {
        setScreen('MINIGAME_GEMRUSH');
      } else if (game === 'lavaleap') {
        setScreen('MINIGAME_LAVALEAP');
      } else if (game === 'frostglide') {
        setScreen('MINIGAME_FROSTGLIDE');
      } else if (game === 'elderboss') {
        setScreen('MINIGAME_ELDERBOSS');
      } else if (game === 'crowntag') {
        setScreen('MINIGAME_CROWNTAG');
      }
    },
    [startBattleMode]
  );

  const handleMinigameLiveScore = useCallback(
    (playerScore: number, rivalScore: number, rivalStatus: string) => {
      setActiveChallenge((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          status: 'in_progress',
          rivalStatusText: rivalStatus,
          playerScore,
          rivalScore,
          updatedAt: Date.now(),
        };
      });
    },
    []
  );

  const handleMinigameComplete = useCallback(
    (scalesEarned: number, playerScore: number, rivalScore: number) => {
      addScales(scalesEarned);
      const earnedXp = Math.max(22, Math.round(scalesEarned * 1.15));
      addXp(earnedXp);
      if (activeRival) {
        const won = playerScore >= rivalScore;
        const winner: 'player' | 'rival' | 'tie' =
          playerScore > rivalScore ? 'player' : playerScore < rivalScore ? 'rival' : 'tie';
        handleUpdateSocialRecord(activeRival.id, (prev) => ({
          ...prev,
          bestScore: Math.max(prev.bestScore, rivalScore),
          lastScore: rivalScore,
          wins: prev.wins + (winner === 'rival' ? 1 : 0),
          losses: prev.losses + (winner === 'player' ? 1 : 0),
        }));
        setActiveChallenge((prev) =>
          prev && prev.dragonId === activeRival.id
            ? {
                ...prev,
                status: 'completed',
                rivalStatusText: won
                  ? `You Won (${playerScore} - ${rivalScore})`
                  : `${activeRival.name} Won (${rivalScore} - ${playerScore})`,
                playerScore,
                rivalScore,
                winner,
                updatedAt: Date.now(),
              }
            : prev
        );
      }
    },
    [addScales, addXp, activeRival, handleUpdateSocialRecord]
  );

  const handleToggleMute = useCallback(() => {
    setIsMuted((prev) => {
      const next = !prev;
      soundFX.setMuted(next);
      return next;
    });
  }, []);

  const triggerBattleWheelEmote = useCallback((kind: EmoteKind) => {
    const sim = simRef.current;
    if (!sim || sim.gameOver) return;
    const opt = EMOTE_WHEEL_OPTIONS.find((item) => item.id === kind);
    if (!opt) return;
    triggerBattleEmote(sim, kind, opt.emoji, opt.color);
  }, []);

  // Battle Mode WASD / Arrow movement + Hold-E Emoji Wheel + Pause shortcuts
  useEffect(() => {
    const updateBattleHovered = (clientX: number, clientY: number) => {
      const dx = clientX - window.innerWidth / 2;
      const dy = clientY - window.innerHeight / 2;
      const pick = getEmoteFromCursorOffset(dx, dy);
      battleHoveredEmoteRef.current = pick;
      setBattleHoveredEmote(pick);
    };

    const onPointerMove = (e: PointerEvent) => {
      pointerScreenRef.current = { x: e.clientX, y: e.clientY };
      if (battleWheelOpenRef.current) {
        updateBattleHovered(e.clientX, e.clientY);
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (screenRef.current !== 'BATTLE_MODE') return;
      battleKeysRef.current.add(e.code);

      if (e.code === 'Space') {
        if (battleStateRef.current === 'PLAYING') {
          e.preventDefault();
        }
      } else if (e.code === 'KeyE') {
        if (battleStateRef.current === 'PLAYING' && !e.repeat && !battleWheelOpenRef.current) {
          battleWheelOpenRef.current = true;
          setBattleWheelOpen(true);
          updateBattleHovered(pointerScreenRef.current.x, pointerScreenRef.current.y);
        }
      } else if (e.code === 'KeyR' && !e.repeat) {
        if (battleStateRef.current === 'PLAYING') {
          triggerBattleWheelEmote('roar');
        }
      } else if (e.code === 'KeyF' && !e.repeat) {
        if (battleStateRef.current === 'PLAYING') {
          triggerBattleWheelEmote('flame');
        }
      } else if (e.code === 'KeyQ' && !e.repeat) {
        if (battleStateRef.current === 'PLAYING' && simRef.current) {
          triggerBattleEvade(simRef.current);
        }
      } else if (e.code === 'Escape' || e.code === 'KeyP') {
        if (battleWheelOpenRef.current) {
          battleWheelOpenRef.current = false;
          setBattleWheelOpen(false);
          setBattleHoveredEmote(null);
          battleHoveredEmoteRef.current = null;
        }
        if (battleStateRef.current === 'PLAYING') {
          setBattleState('PAUSED');
        } else if (battleStateRef.current === 'PAUSED') {
          setBattleState('PLAYING');
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      battleKeysRef.current.delete(e.code);
      if (e.code === 'KeyE' && battleWheelOpenRef.current) {
        const chosen = battleHoveredEmoteRef.current;
        battleWheelOpenRef.current = false;
        setBattleWheelOpen(false);
        setBattleHoveredEmote(null);
        battleHoveredEmoteRef.current = null;
        if (chosen && screenRef.current === 'BATTLE_MODE' && battleStateRef.current === 'PLAYING') {
          triggerBattleWheelEmote(chosen);
        }
      }
    };

    const onBlur = () => {
      battleKeysRef.current.clear();
      boostMouseRef.current = false;
      if (battleWheelOpenRef.current) {
        battleWheelOpenRef.current = false;
        setBattleWheelOpen(false);
        setBattleHoveredEmote(null);
        battleHoveredEmoteRef.current = null;
      }
    };

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [triggerBattleWheelEmote]);

  // Render Loop for BATTLE_MODE
  useEffect(() => {
    if (screen !== 'BATTLE_MODE') return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    let lastTime = performance.now();
    let lastHudSync = 0;
    let passiveXpTimer = 0;

    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const dpr = window.devicePixelRatio || 1;
      const viewW = window.innerWidth;
      const viewH = window.innerHeight;
      if (canvas.width !== Math.floor(viewW * dpr) || canvas.height !== Math.floor(viewH * dpr)) {
        canvas.width = Math.floor(viewW * dpr);
        canvas.height = Math.floor(viewH * dpr);
      }

      const sim = simRef.current;
      const world = worldRef.current;

      if (sim && world) {
        if (battleStateRef.current === 'PLAYING') {
          passiveXpTimer += dt;
          if (passiveXpTimer >= 3.0) {
            passiveXpTimer -= 3.0;
            addXp(1);
          }

          const keys = battleKeysRef.current;
          let kx = 0;
          let ky = 0;
          if (keys.has('KeyW') || keys.has('ArrowUp')) ky -= 1;
          if (keys.has('KeyS') || keys.has('ArrowDown')) ky += 1;
          if (keys.has('KeyA') || keys.has('ArrowLeft')) kx -= 1;
          if (keys.has('KeyD') || keys.has('ArrowRight')) kx += 1;

          stepSimulation(sim, dt, {
            keyDirX: kx,
            keyDirY: ky,
            boostPressed:
              boostMouseRef.current || keys.has('Space') || keys.has('ShiftLeft'),
          });

          if (sim.gameOver) {
            const gameSummary = buildGameSummary(sim);
            const earned = Math.max(12, Math.round(gameSummary.score / 22));
            const earnedXp = Math.max(18, Math.round(gameSummary.score / 20));
            setBestScore(gameSummary.bestScore);
            setLastBattleScales(earned);
            setLastBattleXp(earnedXp);
            addScales(earned);
            addXp(earnedXp);
            setSummary(gameSummary);
            syncHudFromSim(sim);

            if (activeRival && typeof gameSummary.rivalFinalScore === 'number') {
              const rScore = gameSummary.rivalFinalScore;
              const pScore = gameSummary.score;
              const winner: 'player' | 'rival' | 'tie' =
                pScore > rScore ? 'player' : pScore < rScore ? 'rival' : 'tie';
              handleUpdateSocialRecord(activeRival.id, (prev) => ({
                ...prev,
                bestScore: Math.max(prev.bestScore, rScore),
                lastScore: rScore,
                wins: prev.wins + (winner === 'rival' ? 1 : 0),
                losses: prev.losses + (winner === 'player' ? 1 : 0),
              }));
              setActiveChallenge((prev) =>
                prev && prev.dragonId === activeRival.id
                  ? {
                      ...prev,
                      status: 'completed',
                      rivalStatusText:
                        winner === 'player'
                          ? `You Beat ${activeRival.name}!`
                          : `${activeRival.name} Led`,
                      playerScore: pScore,
                      rivalScore: rScore,
                      winner,
                      updatedAt: Date.now(),
                    }
                  : prev
              );
            }

            setBattleState('GAME_OVER');
          } else if (now - lastHudSync > 110) {
            lastHudSync = now;
            syncHudFromSim(sim);
          }
        }

        ctx.save();
        ctx.scale(dpr, dpr);
        renderGameWorld(ctx, viewW, viewH, {
          terrainCanvas: world.terrainCanvas,
          player: sim.player,
          dragons: [sim.player, ...sim.aiDragons],
          treasures: sim.treasures,
          clouds: sim.clouds,
          particles: sim.particles,
          floatingTexts: sim.floatingTexts,
          scorchMarks: sim.scorchMarks,
          energyBlasts: sim.energyBlasts,
          cameraX: sim.cameraX,
          cameraY: sim.cameraY,
          zoom: sim.zoom,
          time: sim.time,
        });
        ctx.restore();
      }

      animId = requestAnimationFrame(frame);
    };

    animId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(animId);
  }, [screen, syncHudFromSim, addScales, addXp, activeRival, handleUpdateSocialRecord]);

  const effectiveUseCustom =
    customizationMode === 'custom' && customSpriteCanvas !== null;

  if (screen === 'HOME_CENTER') {
    return (
      <div className="relative w-full h-full overflow-hidden bg-slate-950">
        <HomeCenterView
          playerName={playerName}
          playerPalette={selectedPalette}
          playerPattern={selectedPattern}
          customSprite={effectiveUseCustom ? customSpriteCanvas : null}
          customEyesOverlay={customEyesOverlay}
          customAccentColor={effectiveUseCustom ? customAccentColor : undefined}
          playerCosmetics={shopInventory.equippedCosmetics}
          scales={scales}
          levelProgress={levelProgress}
          bestBattleScore={bestScore}
          isMuted={isMuted}
          socialRecords={socialRecords}
          activeChallenge={activeChallenge}
          onSetActiveChallenge={setActiveChallenge}
          onUpdateSocialRecord={handleUpdateSocialRecord}
          onToggleMute={handleToggleMute}
          onAddScales={addScales}
          onAddXp={addXp}
          onOpenDressingRoom={() => setActiveModal('dressing')}
          onOpenShop={() => setActiveModal('shop')}
          onOpenCozyHome={() => setActiveModal('cozy')}
          onLaunchMinigame={handleLaunchMinigame}
        />

        {activeModal === 'cozy' && (
          <CozyHomeModal
            playerName={playerName}
            scales={scales}
            levelProgress={levelProgress}
            playerPalette={selectedPalette}
            playerPattern={selectedPattern}
            playerCosmetics={shopInventory.equippedCosmetics}
            bestBattleScore={bestScore}
            onAddScales={addScales}
            onClose={() => setActiveModal('none')}
          />
        )}

        {activeModal === 'dressing' && (
          <DressingRoomModal
            playerName={playerName}
            onChangeName={setPlayerName}
            customizationMode={customizationMode}
            onChangeMode={setCustomizationMode}
            selectedPalette={selectedPalette}
            onSelectPalette={setSelectedPalette}
            selectedPattern={selectedPattern}
            onSelectPattern={setSelectedPattern}
            customDrawingDataUrl={customDrawingDataUrl}
            customEyesOverlay={customEyesOverlay}
            onToggleCustomEyes={setCustomEyesOverlay}
            onChangeCustomDrawing={handleChangeCustomDrawing}
            scales={scales}
            levelProgress={levelProgress}
            shopInventory={shopInventory}
            onBuyCosmetic={handleBuyCosmetic}
            onEquipCosmetic={handleEquipCosmetic}
            onBuyPalette={handleBuyPalette}
            isMuted={isMuted}
            onToggleMute={handleToggleMute}
            onClose={() => setActiveModal('none')}
            onOpenShop={() => setActiveModal('shop')}
          />
        )}

        {activeModal === 'shop' && (
          <ShopModal
            scales={scales}
            shopInventory={shopInventory}
            onBuyCosmetic={handleBuyCosmetic}
            onEquipCosmetic={handleEquipCosmetic}
            onBuyPalette={handleBuyPalette}
            onSelectPalette={(palette) => {
              setSelectedPalette(palette);
              setCustomizationMode('preset');
            }}
            selectedPaletteId={selectedPalette.id}
            onBuyBoost={handleBuyBoost}
            onUpgradeSwiftWings={handleUpgradeSwiftWings}
            onUpgradeScaleCharm={handleUpgradeScaleCharm}
            onUpgradeStaminaCore={handleUpgradeStaminaCore}
            onClose={() => setActiveModal('none')}
            onOpenDressingRoom={() => setActiveModal('dressing')}
          />
        )}
      </div>
    );
  }

  if (screen === 'MINIGAME_RINGS') {
    return (
      <SkyRingDash
        playerName={playerName}
        playerPalette={selectedPalette}
        playerPattern={selectedPattern}
        customSprite={effectiveUseCustom ? customSpriteCanvas : null}
        customEyesOverlay={customEyesOverlay}
        playerCosmetics={shopInventory.equippedCosmetics}
        playerRadius={levelProgress.minigameRadius}
        rival={activeRival}
        onScoreUpdate={handleMinigameLiveScore}
        onComplete={handleMinigameComplete}
        onExit={() => setScreen('HOME_CENTER')}
      />
    );
  }

  if (screen === 'MINIGAME_COINS') {
    return (
      <CoinShowerGame
        playerName={playerName}
        playerPalette={selectedPalette}
        playerPattern={selectedPattern}
        customSprite={effectiveUseCustom ? customSpriteCanvas : null}
        customEyesOverlay={customEyesOverlay}
        playerCosmetics={shopInventory.equippedCosmetics}
        playerRadius={levelProgress.minigameRadius}
        rival={activeRival}
        onScoreUpdate={handleMinigameLiveScore}
        onComplete={handleMinigameComplete}
        onExit={() => setScreen('HOME_CENTER')}
      />
    );
  }

  if (screen === 'MINIGAME_FIREBALL') {
    return (
      <FireballBlitzGame
        playerName={playerName}
        playerPalette={selectedPalette}
        playerPattern={selectedPattern}
        customSprite={effectiveUseCustom ? customSpriteCanvas : null}
        customEyesOverlay={customEyesOverlay}
        playerCosmetics={shopInventory.equippedCosmetics}
        playerRadius={levelProgress.minigameRadius}
        rival={activeRival}
        onScoreUpdate={handleMinigameLiveScore}
        onComplete={handleMinigameComplete}
        onExit={() => setScreen('HOME_CENTER')}
      />
    );
  }

  if (screen === 'MINIGAME_CLOUDSEEK') {
    return (
      <CloudSeekGame
        playerName={playerName}
        playerPalette={selectedPalette}
        playerPattern={selectedPattern}
        customSprite={effectiveUseCustom ? customSpriteCanvas : null}
        customEyesOverlay={customEyesOverlay}
        playerCosmetics={shopInventory.equippedCosmetics}
        playerRadius={levelProgress.minigameRadius}
        rival={activeRival}
        onScoreUpdate={handleMinigameLiveScore}
        onComplete={handleMinigameComplete}
        onExit={() => setScreen('HOME_CENTER')}
      />
    );
  }

  if (screen === 'MINIGAME_GEMRUSH') {
    return (
      <GemRushGame
        playerName={playerName}
        playerPalette={selectedPalette}
        playerPattern={selectedPattern}
        customSprite={effectiveUseCustom ? customSpriteCanvas : null}
        customEyesOverlay={customEyesOverlay}
        playerCosmetics={shopInventory.equippedCosmetics}
        playerRadius={levelProgress.minigameRadius}
        rival={activeRival}
        onScoreUpdate={handleMinigameLiveScore}
        onComplete={handleMinigameComplete}
        onExit={() => setScreen('HOME_CENTER')}
      />
    );
  }

  if (screen === 'MINIGAME_LAVALEAP') {
    return (
      <LavaLeapGame
        playerName={playerName}
        playerPalette={selectedPalette}
        playerPattern={selectedPattern}
        customSprite={effectiveUseCustom ? customSpriteCanvas : null}
        customEyesOverlay={customEyesOverlay}
        playerCosmetics={shopInventory.equippedCosmetics}
        playerRadius={levelProgress.minigameRadius}
        rival={activeRival}
        onScoreUpdate={handleMinigameLiveScore}
        onComplete={handleMinigameComplete}
        onExit={() => setScreen('HOME_CENTER')}
      />
    );
  }

  if (screen === 'MINIGAME_FROSTGLIDE') {
    return (
      <FrostglideGame
        playerName={playerName}
        playerPalette={selectedPalette}
        playerPattern={selectedPattern}
        customSprite={effectiveUseCustom ? customSpriteCanvas : null}
        customEyesOverlay={customEyesOverlay}
        playerCosmetics={shopInventory.equippedCosmetics}
        playerRadius={levelProgress.minigameRadius}
        rival={activeRival}
        onScoreUpdate={handleMinigameLiveScore}
        onComplete={handleMinigameComplete}
        onExit={() => setScreen('HOME_CENTER')}
      />
    );
  }

  if (screen === 'MINIGAME_ELDERBOSS') {
    return (
      <ElderBossGame
        playerName={playerName}
        playerPalette={selectedPalette}
        playerPattern={selectedPattern}
        customSprite={effectiveUseCustom ? customSpriteCanvas : null}
        customEyesOverlay={customEyesOverlay}
        playerCosmetics={shopInventory.equippedCosmetics}
        playerRadius={levelProgress.minigameRadius}
        rival={activeRival}
        onScoreUpdate={handleMinigameLiveScore}
        onComplete={handleMinigameComplete}
        onExit={() => setScreen('HOME_CENTER')}
      />
    );
  }

  if (screen === 'MINIGAME_CROWNTAG') {
    return (
      <CrownTagGame
        playerName={playerName}
        playerPalette={selectedPalette}
        playerPattern={selectedPattern}
        customSprite={effectiveUseCustom ? customSpriteCanvas : null}
        customEyesOverlay={customEyesOverlay}
        playerCosmetics={shopInventory.equippedCosmetics}
        playerRadius={levelProgress.minigameRadius}
        rival={activeRival}
        onScoreUpdate={handleMinigameLiveScore}
        onComplete={handleMinigameComplete}
        onExit={() => setScreen('HOME_CENTER')}
      />
    );
  }

  return (
    <div className="relative w-full h-full overflow-hidden bg-slate-950">
      <canvas
        ref={canvasRef}
        onPointerMove={(e) => {
          pointerScreenRef.current = { x: e.clientX, y: e.clientY };
        }}
        onPointerDown={(e) => {
          pointerScreenRef.current = { x: e.clientX, y: e.clientY };
          if (e.button === 0 && screen === 'BATTLE_MODE' && battleState === 'PLAYING') {
            boostMouseRef.current = true;
          }
        }}
        onPointerUp={() => {
          boostMouseRef.current = false;
        }}
        onPointerCancel={() => {
          boostMouseRef.current = false;
        }}
        onContextMenu={(e) => e.preventDefault()}
        className="block w-full h-full touch-none cursor-crosshair"
      />

      {screen === 'BATTLE_MODE' && battleState === 'PLAYING' && (
        <>
          <HudOverlay
            score={hudData.score}
            tier={hudData.tier}
            dragonLevel={levelProgress.level}
            radius={hudData.radius}
            stamina={hudData.stamina}
            hp={hudData.hp}
            maxHp={hudData.maxHp}
            roarCooldown={hudData.roarCooldown}
            evadeCooldown={hudData.evadeCooldown}
            isHiddenInCloud={hudData.isHiddenInCloud}
            top10={hudData.top10}
            playerRank={hudData.playerRank}
            totalDragons={hudData.totalDragons}
            rivalTelemetry={hudData.rivalTelemetry}
            arenaFeed={hudData.arenaFeed}
            isMuted={isMuted}
            onToggleMute={handleToggleMute}
            onPause={() => setBattleState('PAUSED')}
            minimapStateRef={simRef}
          />
          <EmojiWheel
            open={battleWheelOpen}
            hoveredEmote={battleHoveredEmote}
            onSelectEmote={(kind) => {
              battleWheelOpenRef.current = false;
              setBattleWheelOpen(false);
              setBattleHoveredEmote(null);
              battleHoveredEmoteRef.current = null;
              triggerBattleWheelEmote(kind);
            }}
          />
        </>
      )}

      {screen === 'BATTLE_MODE' && battleState === 'PAUSED' && (
        <PauseModal
          onResume={() => setBattleState('PLAYING')}
          onRestart={() => startBattleMode(activeRival)}
          onReturnToPlaza={() => setScreen('HOME_CENTER')}
        />
      )}

      {screen === 'BATTLE_MODE' && battleState === 'GAME_OVER' && summary && (
        <GameOverModal
          summary={summary}
          plazaCoinsEarned={lastBattleScales}
          xpEarned={lastBattleXp}
          onPlayAgain={() => startBattleMode(activeRival)}
          onReturnToPlaza={() => setScreen('HOME_CENTER')}
        />
      )}
    </div>
  );
}
