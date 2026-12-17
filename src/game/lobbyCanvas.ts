import { computeRandomOppositeEvadeAngle } from './abilities';
import { PLAZA_HEIGHT, PLAZA_WIDTH } from './constants';
import { LOBBY_ZONES } from './lobbyData';
import { drawCuteDragon, drawEnergyBlasts, drawScorchMarks } from './renderer';
import {
  DailyChallengeEvent,
  Dragon,
  EnergyBlast,
  FloatingText,
  LobbyAiDragon,
  LobbyGuardSoldier,
  LobbyZone,
  ScorchMark,
} from '../types/game';
import { soundFX } from '../utils/sound';

export interface PlazaScalePickup {
  id: string;
  x: number;
  y: number;
  phase: number;
  respawnTimer: number;
}

export interface LobbyParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
  label?: string;
}

export interface LobbyScorchOwnerMark extends ScorchMark {
  ownerId?: string;
}

export interface LobbyWorldState {
  terrainCanvas: HTMLCanvasElement;
  player: Dragon;
  aiDragons: LobbyAiDragon[];
  guards: LobbyGuardSoldier[];
  sparkCoins: PlazaScalePickup[];
  ambientParticles: LobbyParticle[];
  scorchMarks: LobbyScorchOwnerMark[];
  energyBlasts: EnergyBlast[];
  floatingTexts: FloatingText[];
  flameMarkAccum?: number;
  playerSpeechBubble: string | null;
  playerSpeechTimer: number;
  playerEmoteAction: {
    kind: 'wave' | 'heart' | 'flame' | 'dance' | 'gg' | 'roar';
    timer: number;
  } | null;
  trackedTarget: { kind: 'dragon' | 'zone'; id: string } | null;
  currentBiome: string;
  cameraX: number;
  cameraY: number;
  time: number;
  hoveredDragonId: string | null;
  selectedDragonId: string | null;
  nearbyZone: LobbyZone | null;
  fountainClaimedToday?: boolean;
  wantedTimer: number;
  bountyLevel: number;
  hadGuardBattle: boolean;
  captureNotice: string | null;
  captureNoticeTimer: number;
  reinforceTimer: number;
  onChallengeEvent?: (ev: DailyChallengeEvent, amount?: number) => void;
  onGuardDefeatedReward?: (scales: number, xp: number) => void;
  onCapturedFine?: () => void;
}

const HUB_X = PLAZA_WIDTH / 2; // 3600
const HUB_Y = PLAZA_HEIGHT / 2; // 2700

export function getBiomeAtPosition(x: number, y: number): string {
  const distToHub = Math.hypot(x - HUB_X, y - HUB_Y);
  if (distToHub < 620) return 'Royal Courtyard';
  if (x < HUB_X && y < HUB_Y) return 'Ember Caldera';
  if (x >= HUB_X && y < HUB_Y) return 'Frostpeak Glade';
  if (x < HUB_X && y >= HUB_Y) return 'Blossom Bazaar';
  return 'Starlight Crystal Ruins';
}

export function createPlazaTerrainCanvas(): HTMLCanvasElement {
  const scale = 0.35; // 7200x5400 -> 2520x1890 sharp & GPU-light
  const w = Math.floor(PLAZA_WIDTH * scale);
  const h = Math.floor(PLAZA_HEIGHT * scale);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(scale, scale);

  // Outer floating cliff shadow
  ctx.fillStyle = 'rgba(2, 6, 23, 0.52)';
  ctx.beginPath();
  ctx.roundRect(84, 96, PLAZA_WIDTH - 148, PLAZA_HEIGHT - 148, 150);
  ctx.fill();

  // Base Island Courtyard clipping region
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(68, 68, PLAZA_WIDTH - 136, PLAZA_HEIGHT - 136, 138);
  ctx.clip();

  // 1. Center Base Royal Emerald Lawn
  const baseGrad = ctx.createRadialGradient(HUB_X, HUB_Y, 320, HUB_X, HUB_Y, 3900);
  baseGrad.addColorStop(0, '#59A96A');
  baseGrad.addColorStop(0.55, '#478C55');
  baseGrad.addColorStop(1, '#346640');
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, PLAZA_WIDTH, PLAZA_HEIGHT);

  // 2. NW BIOME: Ember Caldera (Volcanic Ash & Magma)
  const emberGrad = ctx.createRadialGradient(1680, 1260, 220, 1720, 1300, 2150);
  emberGrad.addColorStop(0, '#3F2E2E');
  emberGrad.addColorStop(0.58, '#573B36');
  emberGrad.addColorStop(0.84, 'rgba(87, 68, 56, 0.55)');
  emberGrad.addColorStop(1, 'rgba(71, 140, 85, 0)');
  ctx.fillStyle = emberGrad;
  ctx.fillRect(0, 0, HUB_X + 120, HUB_Y + 120);

  // Glowing lava pools in NW
  const lavaPools = [
    { x: 640, y: 760, rx: 220, ry: 140, rot: 0.25 },
    { x: 2420, y: 660, rx: 175, ry: 112, rot: -0.3 },
    { x: 760, y: 2150, rx: 185, ry: 105, rot: 0.15 },
    { x: 1880, y: 1820, rx: 155, ry: 95, rot: -0.18 },
  ];
  for (const lp of lavaPools) {
    ctx.save();
    ctx.translate(lp.x, lp.y);
    ctx.rotate(lp.rot);
    ctx.fillStyle = '#7C2D12';
    ctx.beginPath();
    ctx.ellipse(0, 0, lp.rx + 22, lp.ry + 18, 0, 0, Math.PI * 2);
    ctx.fill();
    const lg = ctx.createRadialGradient(0, 0, 14, 0, 0, lp.rx);
    lg.addColorStop(0, '#FEF08A');
    lg.addColorStop(0.45, '#F97316');
    lg.addColorStop(1, '#DC2626');
    ctx.fillStyle = lg;
    ctx.beginPath();
    ctx.ellipse(0, 0, lp.rx, lp.ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Volcanic rock boulders in NW
  ctx.fillStyle = '#292524';
  const rocks = [
    [520, 1280, 44], [1340, 620, 38], [2240, 1540, 34], [1480, 2060, 36], [2860, 820, 32],
  ];
  for (const [rx, ry, rr] of rocks) {
    ctx.beginPath();
    ctx.arc(rx, ry, rr, 0, Math.PI * 2);
    ctx.fill();
  }

  // 3. NE BIOME: Frostpeak Glade (Snow & Ice Lakes)
  const frostGrad = ctx.createRadialGradient(5560, 1280, 220, 5480, 1340, 2150);
  frostGrad.addColorStop(0, '#E0F2FE');
  frostGrad.addColorStop(0.55, '#BAE6FD');
  frostGrad.addColorStop(0.84, 'rgba(186, 230, 253, 0.45)');
  frostGrad.addColorStop(1, 'rgba(71, 140, 85, 0)');
  ctx.fillStyle = frostGrad;
  ctx.fillRect(HUB_X - 120, 0, HUB_X + 120, HUB_Y + 120);

  // Frozen Ice Ponds in NE
  for (const pond of [
    { x: 6180, y: 920, rx: 290, ry: 165, rot: -0.22 },
    { x: 5120, y: 1860, rx: 210, ry: 120, rot: 0.18 },
  ]) {
    ctx.save();
    ctx.translate(pond.x, pond.y);
    ctx.rotate(pond.rot);
    ctx.fillStyle = '#7DD3FC';
    ctx.strokeStyle = '#F8FAFC';
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.ellipse(0, 0, pond.rx, pond.ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.65)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-pond.rx * 0.55, -25);
    ctx.lineTo(-40, 25);
    ctx.lineTo(pond.rx * 0.35, -20);
    ctx.stroke();
    ctx.restore();
  }

  // Snow-dusted pine trees in NE
  const pines = [
    [4540, 680], [4780, 560], [5820, 620], [6560, 1420], [6480, 2180], [4620, 1780], [5460, 2060],
  ];
  for (const [px, py] of pines) {
    ctx.fillStyle = '#1E3A5F';
    ctx.beginPath();
    ctx.arc(px, py, 44, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#F1F5F9';
    ctx.beginPath();
    ctx.arc(px - 5, py - 5, 29, 0, Math.PI * 2);
    ctx.fill();
  }

  // 4. SW BIOME: Blossom Bazaar (Sakura Meadow & Artisan Quarter)
  const sakuraGrad = ctx.createRadialGradient(1740, 3920, 220, 1820, 3860, 2150);
  sakuraGrad.addColorStop(0, '#6E9F68');
  sakuraGrad.addColorStop(0.6, '#56945A');
  sakuraGrad.addColorStop(1, 'rgba(71, 140, 85, 0)');
  ctx.fillStyle = sakuraGrad;
  ctx.fillRect(0, HUB_Y - 120, HUB_X + 120, HUB_Y + 120);

  // Fallen pink sakura petal drifts
  const sakuraSpots = [
    [960, 4080], [1340, 4440], [2180, 4480], [2760, 3680], [1360, 3240], [2280, 3560], [1080, 4680],
  ];
  for (const [sx, sy] of sakuraSpots) {
    ctx.fillStyle = 'rgba(249, 168, 212, 0.35)';
    ctx.beginPath();
    ctx.ellipse(sx, sy, 125, 75, 0.4, 0, Math.PI * 2);
    ctx.fill();
  }
  const sakuraTrees = [
    [680, 4120], [1160, 4560], [2280, 4760], [2840, 4340], [740, 2980], [2820, 3440], [1380, 3420],
  ];
  for (const [tx, ty] of sakuraTrees) {
    ctx.fillStyle = 'rgba(15, 23, 42, 0.16)';
    ctx.beginPath();
    ctx.arc(tx + 10, ty + 12, 54, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#F472B6';
    ctx.beginPath();
    ctx.arc(tx, ty, 52, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FBCFE8';
    ctx.beginPath();
    ctx.arc(tx - 12, ty - 12, 31, 0, Math.PI * 2);
    ctx.fill();
  }

  // 5. SE BIOME: Starlight Crystal Ruins (Twilight Turf & Amethyst Spires)
  const ruinsGrad = ctx.createRadialGradient(5520, 3940, 220, 5420, 3900, 2150);
  ruinsGrad.addColorStop(0, '#312E5B');
  ruinsGrad.addColorStop(0.58, '#3B426E');
  ruinsGrad.addColorStop(0.86, 'rgba(59, 66, 110, 0.42)');
  ruinsGrad.addColorStop(1, 'rgba(71, 140, 85, 0)');
  ctx.fillStyle = ruinsGrad;
  ctx.fillRect(HUB_X - 120, HUB_Y - 120, HUB_X + 120, HUB_Y + 120);

  ctx.strokeStyle = 'rgba(192, 132, 252, 0.35)';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(5480, 4060, 380, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(4620, 4480, 180, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(6180, 3420, 250, 0, Math.PI * 2);
  ctx.stroke();

  const crystals = [
    [4580, 3460], [6420, 3940], [6340, 4640], [4680, 4520], [5460, 4740], [5080, 3360],
  ];
  for (const [cx, cy] of crystals) {
    ctx.fillStyle = '#A855F7';
    ctx.strokeStyle = '#E9D5FF';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cx, cy - 48);
    ctx.lineTo(cx + 28, cy - 8);
    ctx.lineTo(cx + 16, cy + 36);
    ctx.lineTo(cx - 24, cy + 32);
    ctx.lineTo(cx - 32, cy - 10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Cobblestone Grand Boulevards linking Fountain to all 13 Biome Zones
  const roadSegments: Array<[number, number, number, number]> = [
    [HUB_X, HUB_Y, 1680, 960],  // Hub -> Battle Colosseum
    [1680, 960, 860, 1520],     // Battle -> Fireball Blitz
    [1680, 960, 2480, 1220],    // Battle -> Lava Leap
    [HUB_X, HUB_Y, 5480, 980],  // Hub -> Sky Ring Dash
    [5480, 980, 6260, 1540],    // Rings -> Cloud Seek
    [HUB_X, HUB_Y, 4680, 1180], // Hub -> Frostglide
    [HUB_X, HUB_Y, 1520, 3820], // Hub -> Dressing Room
    [1520, 3820, 2320, 4120],   // Dressing -> Shop
    [1520, 3820, 820, 3420],    // Dressing -> Coin Shower
    [1520, 3820, 1780, 4580],   // Dressing -> Crown Tag
    [HUB_X, HUB_Y, 5480, 4060], // Hub -> Gem Rush
    [5480, 4060, 6180, 3420],   // Gem Rush -> Elder Boss
  ];

  ctx.lineCap = 'round';
  ctx.strokeStyle = '#A8967A';
  ctx.lineWidth = 112;
  for (const [x1, y1, x2, y2] of roadSegments) {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }
  ctx.strokeStyle = '#D8C7AE';
  ctx.lineWidth = 82;
  for (const [x1, y1, x2, y2] of roadSegments) {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }

  // Central Royal Courtyard Marble Plaza Ring
  ctx.fillStyle = '#C9B79C';
  ctx.strokeStyle = '#9C8A70';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(HUB_X, HUB_Y, 420, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Courtyard Hedges around Central Plaza
  ctx.fillStyle = '#166534';
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + 0.26;
    const hx = HUB_X + Math.cos(a) * 465;
    const hy = HUB_Y + Math.sin(a) * 465;
    ctx.beginPath();
    ctx.arc(hx, hy, 32, 0, Math.PI * 2);
    ctx.fill();
  }

  // Scenic Landmarks
  drawStaticBuilding(ctx, 2940, 3180, 'tavern');
  drawStaticBuilding(ctx, 4340, 2120, 'observatory');

  ctx.restore();

  // Warm sandstone courtyard border rim
  ctx.strokeStyle = '#D6C3A5';
  ctx.lineWidth = 28;
  ctx.beginPath();
  ctx.roundRect(68, 68, PLAZA_WIDTH - 136, PLAZA_HEIGHT - 136, 138);
  ctx.stroke();

  return canvas;
}

function drawStaticBuilding(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  kind: 'tavern' | 'observatory'
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = 'rgba(15, 23, 42, 0.25)';
  ctx.beginPath();
  ctx.roundRect(-72, -50, 156, 114, 18);
  ctx.fill();

  if (kind === 'tavern') {
    ctx.fillStyle = '#78350F';
    ctx.strokeStyle = '#F59E0B';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(-74, -56, 148, 112, 16);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#92400E';
    ctx.beginPath();
    ctx.roundRect(-64, -44, 128, 44, 8);
    ctx.fill();
    ctx.fillStyle = '#FEF08A';
    ctx.font = '700 14px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('WYRM TAVERN', 0, 28);
  } else {
    ctx.fillStyle = '#1E293B';
    ctx.strokeStyle = '#7DD3FC';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, 64, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#38BDF8';
    ctx.beginPath();
    ctx.arc(0, 0, 28, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#E0F2FE';
    ctx.font = '700 13px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('OBSERVATORY', 0, 80);
  }
  ctx.restore();
}

export function createPlazaSparkCoins(): PlazaScalePickup[] {
  const pickups: PlazaScalePickup[] = [];
  // Inner Fountain Ring: 16 scales
  for (let i = 0; i < 16; i++) {
    const angle = (i / 16) * Math.PI * 2;
    const dist = i % 2 === 0 ? 270 : 510;
    pickups.push({
      id: `scale-hub-${i}`,
      x: HUB_X + Math.cos(angle) * dist,
      y: HUB_Y + Math.sin(angle) * dist * 0.85,
      phase: i * 0.65,
      respawnTimer: 0,
    });
  }
  const biomeCenters = [
    { x: 1680, y: 1220 }, // Ember Caldera
    { x: 5480, y: 1260 }, // Frostpeak Glade
    { x: 1680, y: 3980 }, // Blossom Bazaar
    { x: 5520, y: 3960 }, // Crystal Ruins
  ];
  let idx = 0;
  for (const bc of biomeCenters) {
    for (let k = 0; k < 11; k++) {
      const a = (k / 11) * Math.PI * 2;
      const dist = 240 + (k % 3) * 210;
      pickups.push({
        id: `scale-b-${idx++}`,
        x: Math.max(200, Math.min(PLAZA_WIDTH - 200, bc.x + Math.cos(a) * dist)),
        y: Math.max(200, Math.min(PLAZA_HEIGHT - 200, bc.y + Math.sin(a) * dist)),
        phase: idx * 0.5,
        respawnTimer: 0,
      });
    }
  }
  return pickups;
}

const GUARD_TITLES = [
  'Capt. Ironscale',
  'Vanguard Thorne',
  'Sentinel Kael',
  'Warden Brask',
  'Marshal Garrick',
  'Bastion Hal',
];

function spawnArmoredGuards(lobby: LobbyWorldState, count: number) {
  const p = lobby.player;
  let added = 0;
  for (let i = 0; i < count && lobby.guards.length < 6; i++) {
    // Spawn guards charging out from the Royal Castle Gates / Throne entrance!
    const gateOffsetX = (Math.random() - 0.5) * 260;
    const gx = HUB_X + gateOffsetX;
    const gy = HUB_Y - 480 - Math.random() * 60;
    const maxHp = 240 + Math.min(120, lobby.bountyLevel * 35);
    lobby.guards.push({
      id: `guard-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: GUARD_TITLES[Math.floor(Math.random() * GUARD_TITLES.length)],
      x: gx,
      y: gy,
      angle: Math.atan2(p.y - gy, p.x - gx),
      speed: 230 + Math.min(60, lobby.bountyLevel * 15),
      radius: 25,
      hp: maxHp,
      maxHp,
      armor: 0.25,
      attackCooldown: 0.4 + Math.random() * 0.4,
      hitFlash: 0,
      swingPhase: 0,
      shieldColor: lobby.bountyLevel >= 2 ? '#F59E0B' : '#94A3B8',
    });
    added++;

    for (let k = 0; k < 12; k++) {
      const pa = (k / 12) * Math.PI * 2;
      lobby.ambientParticles.push({
        x: gx,
        y: gy,
        vx: Math.cos(pa) * (140 + Math.random() * 90),
        vy: Math.sin(pa) * (140 + Math.random() * 90),
        r: 3 + Math.random() * 3,
        color: '#FB7185',
        alpha: 0.95,
        life: 0.7,
        maxLife: 0.7,
      });
    }
  }
  if (added > 0) {
    lobby.hadGuardBattle = true;
    soundFX.playGuardAlert();
    lobby.floatingTexts.push({
      x: p.x,
      y: p.y - p.radius - 30,
      text: `WANTED! ${added} ARMORED GUARDS DEPLOYED!`,
      color: '#FB7185',
      life: 1.8,
      maxLife: 1.8,
      scale: 1.12,
    });
  }
}

function escalateWanted(lobby: LobbyWorldState, aiAttacked: boolean) {
  lobby.bountyLevel = Math.min(4, Math.max(1, lobby.bountyLevel + (aiAttacked ? 1 : 0)));
  lobby.wantedTimer = 35;
  lobby.reinforceTimer = 5.0; // 5 seconds later more guards appear!
  const targetGuards = Math.min(3, 1 + lobby.bountyLevel);
  if (lobby.guards.length < targetGuards) {
    spawnArmoredGuards(lobby, targetGuards - lobby.guards.length);
  }
}

function pushFloatingText(
  lobby: LobbyWorldState,
  x: number,
  y: number,
  text: string,
  color: string,
  scale = 1
) {
  lobby.floatingTexts.push({
    x,
    y,
    text,
    color,
    life: 1.15,
    maxLife: 1.15,
    scale,
  });
  if (lobby.floatingTexts.length > 45) {
    lobby.floatingTexts.shift();
  }
}

/** Player Roar (R) in Courtyard: gamble steal ~50 scales from AI dragons (if they have scales) and blast Armored Soldiers */
export function triggerLobbyRoar(
  lobby: LobbyWorldState,
  onCollectScale: (amount: number) => void
) {
  const p = lobby.player;
  const bx = p.x + Math.cos(p.angle) * (p.radius * 0.8);
  const by = p.y + Math.sin(p.angle) * (p.radius * 0.8);
  const blastRange = 335;

  lobby.energyBlasts.push({
    x: bx,
    y: by,
    angle: p.angle,
    radius: 26,
    maxRadius: blastRange,
    color: '#38BDF8',
    life: 0.65,
    maxLife: 0.65,
  });

  soundFX.playRoar();

  if ((p.roarCooldown ?? 0) > 0) return;
  p.roarCooldown = 2.6;

  let stoleFromDragon = false;

  // Hit Courtyard AI Dragons (Roar Roar Gamble Steal ~50 scales)
  for (const ai of lobby.aiDragons) {
    const dx = ai.x - p.x;
    const dy = ai.y - p.y;
    const d = Math.hypot(dx, dy);
    if (d > blastRange + ai.radius) continue;
    let angDiff = Math.atan2(dy, dx) - p.angle;
    while (angDiff > Math.PI) angDiff -= Math.PI * 2;
    while (angDiff < -Math.PI) angDiff += Math.PI * 2;
    if (Math.abs(angDiff) <= 0.86 || d < 92) {
      const push = 62;
      ai.x = Math.max(150, Math.min(PLAZA_WIDTH - 150, ai.x + Math.cos(p.angle) * push));
      ai.y = Math.max(150, Math.min(PLAZA_HEIGHT - 150, ai.y + Math.sin(p.angle) * push));

      const gambleScales = 35 + Math.floor(Math.random() * 30); // ~50 scales gamble
      const targetAvailable = Math.round(ai.score * 0.25) + 15;
      const stolen = Math.min(gambleScales, targetAvailable);

      if (stolen > 12) {
        onCollectScale(stolen);
        stoleFromDragon = true;
        ai.score = Math.max(0, ai.score - stolen);
        ai.hp = Math.max(0, (ai.hp ?? 110) - 20);
        ai.eatFlash = 0.38;
        ai.activeEmote = '⚡';
        ai.activeEmoteTimer = 2.4;
        ai.lobbyAction = 'spin';
        ai.lobbyActionTimer = 1.1;
        ai.speechBubble = `GUARDS!! They roared and stole ~${stolen} scales from me!`;
        ai.speechTimer = 3.6;
        pushFloatingText(lobby, ai.x, ai.y - ai.radius - 16, `ROAR STEAL! +${stolen} SCALES!`, '#FDE047', 1.05);
      } else {
        pushFloatingText(lobby, ai.x, ai.y - ai.radius - 16, 'GAMBLE FAILED: TARGET BROKE (0 SCALES)', '#94A3B8', 0.95);
        ai.speechBubble = 'Nice try, I have zero scales left!';
        ai.speechTimer = 3.0;
      }
    }
  }

  if (stoleFromDragon) {
    soundFX.playSteal();
    lobby.onChallengeEvent?.('roar_steal', 1);
    escalateWanted(lobby, true);
  }

  // Hit Armored Guard Soldiers
  for (let i = lobby.guards.length - 1; i >= 0; i--) {
    const g = lobby.guards[i];
    const dx = g.x - p.x;
    const dy = g.y - p.y;
    const d = Math.hypot(dx, dy);
    if (d > blastRange + g.radius) continue;
    let angDiff = Math.atan2(dy, dx) - p.angle;
    while (angDiff > Math.PI) angDiff -= Math.PI * 2;
    while (angDiff < -Math.PI) angDiff += Math.PI * 2;
    if (Math.abs(angDiff) <= 0.88 || d < 95) {
      const dmg = Math.round(52 * (1 - g.armor * 0.35));
      g.hp -= dmg;
      g.hitFlash = 0.25;
      g.x = Math.max(150, Math.min(PLAZA_WIDTH - 150, g.x + Math.cos(p.angle) * 58));
      g.y = Math.max(150, Math.min(PLAZA_HEIGHT - 150, g.y + Math.sin(p.angle) * 58));
      pushFloatingText(lobby, g.x, g.y - g.radius - 16, `-${dmg} ARMOR HIT!`, '#38BDF8', 1);
      if (g.hp <= 0) {
        defeatGuard(lobby, i);
      }
    }
  }
}

/** Player Flame (F) in Courtyard: HP damage (-38 HP) + leaves burning scorch marks */
export function triggerLobbyFlameBurst(lobby: LobbyWorldState) {
  const p = lobby.player;
  p.flameTrailTimer = 3.8;
  lobby.scorchMarks.push({
    x: p.x,
    y: p.y,
    radius: 15,
    angle: p.angle,
    life: 4.5,
    maxLife: 4.5,
    variant: 0,
    ownerId: 'player',
  });
  soundFX.playFlame();
  lobby.onChallengeEvent?.('flame_cast', 1);

  let hitAi = false;
  for (const ai of lobby.aiDragons) {
    const d = Math.hypot(ai.x - p.x, ai.y - p.y);
    if (d < p.radius + ai.radius + 95) {
      ai.hp = Math.max(0, (ai.hp ?? 110) - 38); // Fire = HP damage (-38 HP)
      ai.eatFlash = 0.38;
      ai.speechBubble = 'HOT!! GUARDS!! Fire scorched my HP (-38 HP)!';
      ai.speechTimer = 3.2;
      pushFloatingText(lobby, ai.x, ai.y - ai.radius - 14, '-38 HP FIRE DAMAGE!', '#FB923C', 1);
      hitAi = true;
    }
  }
  if (hitAi) {
    escalateWanted(lobby, true);
  }

  for (let i = lobby.guards.length - 1; i >= 0; i--) {
    const g = lobby.guards[i];
    if (Math.hypot(g.x - p.x, g.y - p.y) < p.radius + g.radius + 115) {
      const dmg = 42;
      g.hp -= dmg;
      g.hitFlash = 0.28;
      pushFloatingText(lobby, g.x, g.y - g.radius - 14, `-${dmg} FIRE!`, '#FB923C', 1);
      if (g.hp <= 0) {
        defeatGuard(lobby, i);
      }
    }
  }
}

function defeatGuard(lobby: LobbyWorldState, index: number) {
  const g = lobby.guards[index];
  lobby.guards.splice(index, 1);

  for (let k = 0; k < 14; k++) {
    const a = (k / 14) * Math.PI * 2;
    lobby.ambientParticles.push({
      x: g.x,
      y: g.y,
      vx: Math.cos(a) * (100 + Math.random() * 90),
      vy: Math.sin(a) * (100 + Math.random() * 90),
      r: 3 + Math.random() * 2.5,
      color: k % 2 === 0 ? '#FDE047' : '#94A3B8',
      alpha: 0.95,
      life: 0.7,
      maxLife: 0.7,
    });
  }
  pushFloatingText(lobby, g.x, g.y - 28, 'GUARD DEFEATED! +18 Scales', '#34D399', 1.05);
  soundFX.playChest();
  lobby.onGuardDefeatedReward?.(18, 28);
  lobby.onChallengeEvent?.('defeat_guard', 1);

  if (lobby.guards.length === 0 && lobby.hadGuardBattle) {
    lobby.bountyLevel = 0;
    lobby.wantedTimer = 0;
    lobby.hadGuardBattle = false;
    lobby.captureNotice = 'Guards Fought Off · You Are Safe!';
    lobby.captureNoticeTimer = 3.8;
    lobby.playerSpeechBubble = 'Fought off the Armored Guards!!';
    lobby.playerSpeechTimer = 3.4;
    pushFloatingText(lobby, lobby.player.x, lobby.player.y - 44, 'SAFE! BOUNTY CLEARED', '#34D399', 1.15);
  }
}

export function stepLobbyWorld(
  lobby: LobbyWorldState,
  dt: number,
  input: {
    keyDirX: number;
    keyDirY: number;
    boost: boolean;
  },
  onCollectScale: (amount: number) => void
) {
  const clampedDt = Math.min(dt, 0.05);
  lobby.time += clampedDt;

  if (lobby.captureNoticeTimer > 0) {
    lobby.captureNoticeTimer = Math.max(0, lobby.captureNoticeTimer - clampedDt);
    if (lobby.captureNoticeTimer === 0) lobby.captureNotice = null;
  }

  if (lobby.playerSpeechTimer > 0) {
    lobby.playerSpeechTimer = Math.max(0, lobby.playerSpeechTimer - clampedDt);
    if (lobby.playerSpeechTimer === 0) lobby.playerSpeechBubble = null;
  }

  // Bounty / Wanted decay if hiding far without active combat
  if (lobby.wantedTimer > 0 && lobby.guards.length === 0) {
    lobby.wantedTimer = Math.max(0, lobby.wantedTimer - clampedDt);
    if (lobby.wantedTimer === 0) {
      lobby.bountyLevel = 0;
    }
  }

  if (lobby.reinforceTimer > 0 && lobby.bountyLevel > 0) {
    lobby.reinforceTimer = Math.max(0, lobby.reinforceTimer - clampedDt);
    if (lobby.reinforceTimer === 0) {
      spawnArmoredGuards(lobby, 2);
      soundFX.playGuardAlert();
      pushFloatingText(lobby, lobby.player.x, lobby.player.y - lobby.player.radius - 35, 'REINFORCEMENTS ARRIVED AFTER 5s!', '#FB7185', 1.15);
    }
  }

  // Tick player & AI overhead active emote timers + cooldowns
  const p = lobby.player;
  if ((p.activeEmoteTimer ?? 0) > 0) {
    p.activeEmoteTimer = Math.max(0, (p.activeEmoteTimer ?? 0) - clampedDt);
    if (p.activeEmoteTimer === 0) p.activeEmote = null;
  }
  if ((p.roarCooldown ?? 0) > 0) {
    p.roarCooldown = Math.max(0, (p.roarCooldown ?? 0) - clampedDt);
  }
  if ((p.evadeCooldown ?? 0) > 0) {
    p.evadeCooldown = Math.max(0, (p.evadeCooldown ?? 0) - clampedDt);
  }
  if (typeof p.maxHp !== 'number') p.maxHp = 120;
  if (typeof p.hp !== 'number') p.hp = 120;
  // Slow passive HP recovery when not swarmed
  if (lobby.guards.length === 0 && p.hp < p.maxHp) {
    p.hp = Math.min(p.maxHp, p.hp + 5 * clampedDt);
  }

  for (const ai of lobby.aiDragons) {
    if ((ai.activeEmoteTimer ?? 0) > 0) {
      ai.activeEmoteTimer = Math.max(0, (ai.activeEmoteTimer ?? 0) - clampedDt);
      if (ai.activeEmoteTimer === 0) ai.activeEmote = null;
    }
    if ((ai.roarCooldown ?? 0) > 0) {
      ai.roarCooldown = Math.max(0, (ai.roarCooldown ?? 0) - clampedDt);
    }
    if ((ai.evadeCooldown ?? 0) > 0) {
      ai.evadeCooldown = Math.max(0, (ai.evadeCooldown ?? 0) - clampedDt);
    }
    if (typeof ai.maxHp !== 'number') ai.maxHp = ai.radius > 45 ? 160 : 110;
    if (typeof ai.hp !== 'number') ai.hp = ai.maxHp;
    if (ai.hp < ai.maxHp) {
      ai.hp = Math.min(ai.maxHp, ai.hp + 2.5 * clampedDt);
    }
  }

  // 1. Move Player Dragon smoothly via WASD / Arrow keys + Space/Shift boost + Q Evade
  let desiredSpeed = 0;
  if (input.keyDirX !== 0 || input.keyDirY !== 0) {
    p.targetAngle = Math.atan2(input.keyDirY, input.keyDirX);
    desiredSpeed = input.boost ? 390 : 280;
  }

  let diff = p.targetAngle - p.angle;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  const maxTurn = 7.8 * clampedDt;
  p.angle = Math.abs(diff) <= maxTurn ? p.targetAngle : p.angle + Math.sign(diff) * maxTurn;
  while (p.angle > Math.PI) p.angle -= Math.PI * 2;
  while (p.angle < -Math.PI) p.angle += Math.PI * 2;

  if ((p.flameTrailTimer ?? 0) > 0) {
    p.flameTrailTimer = Math.max(0, (p.flameTrailTimer ?? 0) - clampedDt);
    lobby.flameMarkAccum = (lobby.flameMarkAccum ?? 0) + clampedDt;
    const stampInterval = desiredSpeed > 25 ? 0.065 : 0.19;
    if ((lobby.flameMarkAccum ?? 0) >= stampInterval) {
      lobby.flameMarkAccum = 0;
      const tailOffset = p.radius * 0.68;
      const mx = p.x - Math.cos(p.angle) * tailOffset + (Math.random() - 0.5) * 8;
      const my = p.y - Math.sin(p.angle) * tailOffset + (Math.random() - 0.5) * 8;
      lobby.scorchMarks.push({
        x: mx,
        y: my,
        radius: 11 + Math.random() * 6,
        angle: p.angle + (Math.random() - 0.5) * 0.5,
        life: 4.5,
        maxLife: 4.5,
        variant: Math.floor(Math.random() * 4),
        ownerId: 'player',
      });
      if (lobby.scorchMarks.length > 160) lobby.scorchMarks.shift();

      // Burn guards who step directly on fresh player fire trail!
      for (let i = lobby.guards.length - 1; i >= 0; i--) {
        const g = lobby.guards[i];
        if (Math.hypot(g.x - mx, g.y - my) < g.radius + 18) {
          g.hp -= 12;
          g.hitFlash = 0.18;
          if (g.hp <= 0) defeatGuard(lobby, i);
        }
      }
    }
  }

  for (let i = lobby.scorchMarks.length - 1; i >= 0; i--) {
    lobby.scorchMarks[i].life -= clampedDt;
    if (lobby.scorchMarks[i].life <= 0) lobby.scorchMarks.splice(i, 1);
  }
  for (let i = lobby.energyBlasts.length - 1; i >= 0; i--) {
    lobby.energyBlasts[i].life -= clampedDt;
    if (lobby.energyBlasts[i].life <= 0) lobby.energyBlasts.splice(i, 1);
  }
  for (let i = lobby.floatingTexts.length - 1; i >= 0; i--) {
    lobby.floatingTexts[i].y -= 28 * clampedDt;
    lobby.floatingTexts[i].life -= clampedDt;
    if (lobby.floatingTexts[i].life <= 0) lobby.floatingTexts.splice(i, 1);
  }

  if (lobby.playerEmoteAction && lobby.playerEmoteAction.timer > 0) {
    lobby.playerEmoteAction.timer = Math.max(0, lobby.playerEmoteAction.timer - clampedDt);
    const kind = lobby.playerEmoteAction.kind;
    if (kind === 'dance') {
      p.angle += Math.sin(lobby.time * 13) * 5.8 * clampedDt;
      p.wingPhase += 12 * clampedDt;
    } else if (kind === 'roar' || kind === 'flame') {
      p.wingPhase += 10 * clampedDt;
      if (Math.random() < 0.55 && lobby.ambientParticles.length < 130) {
        const fx = p.x + Math.cos(p.angle) * (p.radius * 1.1);
        const fy = p.y + Math.sin(p.angle) * (p.radius * 1.1);
        lobby.ambientParticles.push({
          x: fx,
          y: fy,
          vx: Math.cos(p.angle + (Math.random() - 0.5) * 0.65) * (150 + Math.random() * 90),
          vy: Math.sin(p.angle + (Math.random() - 0.5) * 0.65) * (150 + Math.random() * 90),
          r: 3 + Math.random() * 3.5,
          color: kind === 'flame' ? '#F97316' : '#38BDF8',
          alpha: 0.9,
          life: 0.55,
          maxLife: 0.55,
        });
      }
    }
    if (lobby.playerEmoteAction.timer === 0) lobby.playerEmoteAction = null;
  }

  if ((p.evadeTimer ?? 0) > 0) {
    p.evadeTimer = Math.max(0, (p.evadeTimer ?? 0) - clampedDt);
    const eAng = p.evadeAngle ?? p.angle;
    p.angle = eAng;
    p.targetAngle = eAng;
    p.isBoosting = true;
    p.speed = 670;
    if (lobby.ambientParticles.length < 130) {
      lobby.ambientParticles.push({
        x: p.x,
        y: p.y,
        vx: -Math.cos(eAng) * 90 + (Math.random() - 0.5) * 40,
        vy: -Math.sin(eAng) * 90 + (Math.random() - 0.5) * 40,
        r: 3 + Math.random() * 2,
        color: '#A5F3FC',
        alpha: 0.85,
        life: 0.35,
        maxLife: 0.35,
      });
    }
  } else {
    p.isBoosting = input.boost && desiredSpeed > 60;
    p.speed += (desiredSpeed - p.speed) * (1 - Math.exp(-10 * clampedDt));
  }
  p.x += Math.cos(p.angle) * p.speed * clampedDt;
  p.y += Math.sin(p.angle) * p.speed * clampedDt;
  p.x = Math.max(120, Math.min(PLAZA_WIDTH - 120, p.x));
  p.y = Math.max(120, Math.min(PLAZA_HEIGHT - 120, p.y));

  p.wingPhase += clampedDt * (6.2 + (p.speed / 200) * 5.0);
  p.tailPhase += clampedDt * (4.5 + (p.speed / 200) * 3.0);
  p.blinkTimer -= clampedDt;
  if (p.blinkTimer <= 0) {
    p.isBlinking = !p.isBlinking;
    p.blinkTimer = p.isBlinking ? 0.13 : 2.2 + Math.random() * 3.0;
  }

  lobby.currentBiome = getBiomeAtPosition(p.x, p.y);

  if (lobby.trackedTarget?.kind === 'zone') {
    const tz = LOBBY_ZONES.find((z) => z.id === lobby.trackedTarget?.id);
    if (tz && Math.hypot(p.x - tz.x, p.y - tz.y) < tz.radius + 35) lobby.trackedTarget = null;
  } else if (lobby.trackedTarget?.kind === 'dragon') {
    const td = lobby.aiDragons.find((a) => a.id === lobby.trackedTarget?.id);
    if (td && Math.hypot(p.x - td.x, p.y - td.y) < 115) lobby.trackedTarget = null;
  }

  // Biome atmosphere particles
  if (lobby.ambientParticles.length < 75 && Math.random() < 0.44) {
    const px = lobby.cameraX + (Math.random() - 0.5) * 1400;
    const py = lobby.cameraY + (Math.random() - 0.5) * 900;
    const b = getBiomeAtPosition(px, py);
    lobby.ambientParticles.push({
      x: px,
      y: py,
      vx: b === 'Frostpeak Glade' ? 16 : b === 'Blossom Bazaar' ? 24 : (Math.random() - 0.5) * 16,
      vy: b === 'Frostpeak Glade' || b === 'Blossom Bazaar' ? 16 : -20 - Math.random() * 16,
      r: 2.2 + Math.random() * 2,
      color:
        b === 'Ember Caldera'
          ? Math.random() < 0.5
            ? '#FB923C'
            : '#FDE047'
          : b === 'Frostpeak Glade'
            ? '#E0F2FE'
            : b === 'Blossom Bazaar'
              ? '#F9A8D4'
              : b === 'Starlight Crystal Ruins'
                ? '#C084FC'
                : '#FEF08A',
      alpha: 0.72,
      life: 2.3,
      maxLife: 2.3,
    });
  }

  for (let i = lobby.ambientParticles.length - 1; i >= 0; i--) {
    const pt = lobby.ambientParticles[i];
    pt.x += pt.vx * clampedDt;
    pt.y += pt.vy * clampedDt;
    pt.life -= clampedDt;
    if (pt.life <= 0) lobby.ambientParticles.splice(i, 1);
  }

  // 2. Collect Courtyard Dragon Scales (Player + AI bots!)
  for (const sc of lobby.sparkCoins) {
    if (sc.respawnTimer > 0) {
      sc.respawnTimer = Math.max(0, sc.respawnTimer - clampedDt);
      continue;
    }
    if (Math.hypot(p.x - sc.x, p.y - sc.y) < p.radius + 16) {
      sc.respawnTimer = 10;
      p.eatFlash = 0.25;
      onCollectScale(5);
      continue;
    }
    for (const ai of lobby.aiDragons) {
      if (Math.hypot(ai.x - sc.x, ai.y - sc.y) < ai.radius + 14) {
        sc.respawnTimer = 10;
        ai.eatFlash = 0.22;
        break;
      }
    }
  }
  if (p.eatFlash > 0) p.eatFlash = Math.max(0, p.eatFlash - clampedDt);

  // 3. Detect nearby Lobby Zone / Building
  let closestZone: LobbyZone | null = null;
  let closestZoneDist = Infinity;
  for (const z of LOBBY_ZONES) {
    const dist = Math.hypot(p.x - z.x, p.y - z.y);
    if (dist <= z.radius + p.radius * 0.65 && dist < closestZoneDist) {
      closestZone = z;
      closestZoneDist = dist;
    }
  }
  lobby.nearbyZone = closestZone;

  const playerIsWanted = lobby.bountyLevel > 0 || lobby.guards.length > 0;

  // 4. Autonomous Courtyard AI Dragons WITH FULL PLAYER PARITY (Evade, Roar, Fire, Emotes, Boost + Bounty Hunting!)
  for (const ai of lobby.aiDragons) {
    if (ai.speechTimer > 0) {
      ai.speechTimer = Math.max(0, ai.speechTimer - clampedDt);
      if (ai.speechTimer === 0) ai.speechBubble = null;
    }
    if (ai.eatFlash > 0) ai.eatFlash = Math.max(0, ai.eatFlash - clampedDt);

    // Stamp AI flame blackmarks when AI uses Flame [F]!
    if ((ai.flameTrailTimer ?? 0) > 0) {
      ai.flameTrailTimer = Math.max(0, (ai.flameTrailTimer ?? 0) - clampedDt);
      if (Math.random() < clampedDt * 11) {
        lobby.scorchMarks.push({
          x: ai.x - Math.cos(ai.angle) * (ai.radius * 0.7),
          y: ai.y - Math.sin(ai.angle) * (ai.radius * 0.7),
          radius: 9 + Math.random() * 5,
          angle: ai.angle,
          life: 4.5,
          maxLife: 4.5,
          variant: Math.floor(Math.random() * 4),
          ownerId: ai.id,
        });
        if (lobby.scorchMarks.length > 160) lobby.scorchMarks.shift();
      }
    }

    // AI Q Evade dash burst
    if ((ai.evadeTimer ?? 0) > 0) {
      ai.evadeTimer = Math.max(0, (ai.evadeTimer ?? 0) - clampedDt);
      const eAng = ai.evadeAngle ?? ai.angle;
      ai.angle = eAng;
      ai.targetAngle = eAng;
      ai.isBoosting = true;
      ai.speed = 610;
    }

    // Wanted player retaliation: AI dragons inside Courtyard can safely attack Wanted player without getting a bounty!
    const distToPlayer = Math.hypot(p.x - ai.x, p.y - ai.y);
    if (
      playerIsWanted &&
      ai.archetype !== 'sleepy_afk' &&
      distToPlayer < 460 &&
      (ai.evadeTimer ?? 0) <= 0
    ) {
      ai.waypointX = p.x;
      ai.waypointY = p.y;
      ai.waitTimer = 0;
      ai.isBoosting = true;
      ai.liveStatus = 'Hunting Wanted Outlaw!';
      if (lobby.time - (ai.lastBountyShoutAt ?? 0) > 10) {
        ai.lastBountyShoutAt = lobby.time;
        ai.speechBubble = 'Wanted outlaw! Free attacks on u — no bounty!';
        ai.speechTimer = 3.2;
      }

      if ((ai.roarCooldown ?? 0) <= 0 && distToPlayer < 260) {
        ai.roarCooldown = 5.5 + Math.random() * 2.5;
        const aimAng = Math.atan2(p.y - ai.y, p.x - ai.x);
        ai.angle = aimAng;
        ai.activeEmote = '⚡';
        ai.activeEmoteTimer = 2.0;
        lobby.energyBlasts.push({
          x: ai.x + Math.cos(aimAng) * (ai.radius * 0.8),
          y: ai.y + Math.sin(aimAng) * (ai.radius * 0.8),
          angle: aimAng,
          radius: 22,
          maxRadius: 270,
          color: '#FB7185',
          life: 0.55,
          maxLife: 0.55,
        });
        if ((p.evadeTimer ?? 0) <= 0 && distToPlayer < 275) {
          p.hp = Math.max(0, (p.hp ?? 120) - 16);
          p.eatFlash = 0.25;
          pushFloatingText(lobby, p.x, p.y - 26, `${ai.name} ROAR -16 HP!`, '#FB7185', 0.95);
        }
      } else if ((ai.flameTrailTimer ?? 0) <= 0 && Math.random() < 0.014) {
        ai.flameTrailTimer = 2.8;
        ai.activeEmote = '🔥';
        ai.activeEmoteTimer = 2.8;
      }
    } else if (ai.archetype !== 'sleepy_afk' && (ai.evadeTimer ?? 0) <= 0) {
      // Autonomous Bot Actions in Courtyard: Emote wheel, Fire trail, Q Evade, R Roar play
      if ((ai.evadeCooldown ?? 0) <= 0 && distToPlayer < 130 && Math.random() < 0.02) {
        const eAng = computeRandomOppositeEvadeAngle(ai.x, ai.y, ai.angle, [p]);
        ai.evadeCooldown = 5.0 + Math.random() * 3.0;
        ai.evadeTimer = 0.22;
        ai.evadeAngle = eAng;
        ai.activeEmote = '💨';
        ai.activeEmoteTimer = 1.6;
      } else if ((ai.flameTrailTimer ?? 0) <= 0 && Math.random() < 0.0025) {
        ai.flameTrailTimer = 2.8;
        ai.activeEmote = '🔥';
        ai.activeEmoteTimer = 2.8;
      } else if ((ai.roarCooldown ?? 0) <= 0 && Math.random() < 0.0022) {
        ai.roarCooldown = 7 + Math.random() * 4;
        ai.activeEmote = '⚡';
        ai.activeEmoteTimer = 2.0;
        lobby.energyBlasts.push({
          x: ai.x + Math.cos(ai.angle) * (ai.radius * 0.8),
          y: ai.y + Math.sin(ai.angle) * (ai.radius * 0.8),
          angle: ai.angle,
          radius: 20,
          maxRadius: 230,
          color: '#38BDF8',
          life: 0.5,
          maxLife: 0.5,
        });
      } else if (!ai.activeEmote && Math.random() < 0.004) {
        const picks = ['👋', '❤️', '💃', 'GG!'];
        ai.activeEmote = picks[Math.floor(Math.random() * picks.length)];
        ai.activeEmoteTimer = 2.4;
      }
    }

    if (ai.lobbyAction === 'afk' && Math.random() < 0.035 && lobby.ambientParticles.length < 110) {
      lobby.ambientParticles.push({
        x: ai.x + 8,
        y: ai.y - ai.radius - 8,
        vx: 8,
        vy: -24,
        r: 4,
        color: '#BAE6FD',
        alpha: 0.9,
        life: 1.5,
        maxLife: 1.5,
        label: 'z',
      });
    }

    if ((ai.evadeTimer ?? 0) <= 0) {
      if (ai.lobbyActionTimer > 0) {
        ai.lobbyActionTimer = Math.max(0, ai.lobbyActionTimer - clampedDt);
        if (ai.lobbyAction === 'spin') {
          ai.angle += 9.8 * clampedDt;
          ai.wingPhase += 12 * clampedDt;
          ai.tailPhase += 8 * clampedDt;
          continue;
        } else if (ai.lobbyAction === 'dance') {
          ai.angle += Math.sin(lobby.time * 9) * 5.2 * clampedDt;
          ai.x += Math.cos(lobby.time * 5) * 35 * clampedDt;
          ai.y += Math.sin(lobby.time * 6) * 35 * clampedDt;
          ai.wingPhase += 14 * clampedDt;
          ai.tailPhase += 12 * clampedDt;
          ai.liveStatus = 'Emoting · Dancing';
          if (ai.lobbyActionTimer === 0) ai.lobbyAction = 'none';
          continue;
        } else if (ai.lobbyAction === 'showoff') {
          ai.angle += 3.6 * clampedDt;
          ai.x += Math.cos(ai.angle) * 185 * clampedDt;
          ai.y += Math.sin(ai.angle) * 185 * clampedDt;
          ai.isBoosting = true;
          ai.wingPhase += 12 * clampedDt;
          ai.tailPhase += 9 * clampedDt;
          ai.liveStatus = 'Flexing Cosmetics';
          if (ai.lobbyActionTimer === 0) {
            ai.lobbyAction = 'none';
            ai.isBoosting = false;
          }
          continue;
        } else if (ai.lobbyAction === 'afk' && !playerIsWanted) {
          ai.speed += (0 - ai.speed) * (1 - Math.exp(-8 * clampedDt));
          ai.wingPhase += clampedDt * 2.2;
          ai.tailPhase += clampedDt * 1.6;
          if (ai.lobbyActionTimer === 0) {
            ai.lobbyAction = 'none';
            ai.waitTimer = 1.5;
            ai.liveStatus = 'Waking up · In Courtyard';
          }
          continue;
        } else if (ai.lobbyAction === 'follow') {
          ai.waypointX = p.x - Math.cos(p.angle) * 105;
          ai.waypointY = p.y - Math.sin(p.angle) * 105;
          ai.waitTimer = 0;
          ai.liveStatus = 'Flying With You';
        } else if (ai.lobbyAction === 'chase' && ai.chaseTargetId) {
          const prey = lobby.aiDragons.find((other) => other.id === ai.chaseTargetId);
          if (prey) {
            ai.waypointX = prey.x;
            ai.waypointY = prey.y;
            ai.waitTimer = 0;
            ai.isBoosting = true;
            ai.liveStatus = `Playing / Chasing ${prey.name}`;
          }
        } else if (ai.lobbyAction === 'zoom') {
          ai.isBoosting = true;
          ai.liveStatus = 'Zooming · Courtyard';
        }
        if (ai.lobbyActionTimer === 0) {
          ai.lobbyAction = 'none';
          ai.chaseTargetId = null;
          ai.isBoosting = false;
        }
      }

      if (ai.waitTimer > 0) {
        ai.waitTimer = Math.max(0, ai.waitTimer - clampedDt);
        ai.speed += (0 - ai.speed) * (1 - Math.exp(-6 * clampedDt));
      } else {
        const dx = ai.waypointX - ai.x;
        const dy = ai.waypointY - ai.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 56) {
          const roll = Math.random();
          if (ai.archetype === 'sleepy_afk' && roll < 0.55) {
            ai.lobbyAction = 'afk';
            ai.lobbyActionTimer = 6 + Math.random() * 7;
            ai.waitTimer = 2;
            ai.liveStatus = 'AFK · Napping';
          } else if (roll < 0.18) {
            ai.lobbyAction = Math.random() < 0.5 ? 'dance' : 'showoff';
            ai.lobbyActionTimer = 2.8 + Math.random() * 1.5;
          } else if (
            (ai.archetype === 'speedrunner' || ai.archetype === 'doodle_artist' || ai.archetype === 'trash_talker') &&
            roll < 0.42
          ) {
            const candidates = lobby.aiDragons.filter((o) => o.id !== ai.id);
            const target = candidates[Math.floor(Math.random() * candidates.length)];
            if (target) {
              ai.lobbyAction = 'chase';
              ai.chaseTargetId = target.id;
              ai.lobbyActionTimer = 4 + Math.random() * 3.5;
              ai.liveStatus = `Chasing ${target.name}`;
            }
          } else {
            ai.waitTimer =
              ai.archetype === 'speedrunner' ? 0.5 + Math.random() * 0.9 : 1.4 + Math.random() * 2.8;
            if (Math.random() < 0.75) {
              const z = LOBBY_ZONES[Math.floor(Math.random() * LOBBY_ZONES.length)];
              const a = Math.random() * Math.PI * 2;
              ai.waypointX = Math.max(240, Math.min(PLAZA_WIDTH - 240, z.x + Math.cos(a) * (z.radius + 95)));
              ai.waypointY = Math.max(240, Math.min(PLAZA_HEIGHT - 240, z.y + Math.sin(a) * (z.radius + 95)));
              ai.liveStatus = `At ${z.title}`;
            } else {
              ai.waypointX = 320 + Math.random() * (PLAZA_WIDTH - 640);
              ai.waypointY = 320 + Math.random() * (PLAZA_HEIGHT - 640);
              ai.liveStatus = 'Exploring Biomes';
            }
          }
        } else {
          ai.targetAngle = Math.atan2(dy, dx);
          const baseAiSpd =
            ai.archetype === 'speedrunner' ? 215 : ai.archetype === 'sleepy_afk' ? 102 : 155;
          const aiTargetSpd =
            ai.lobbyAction === 'zoom' || ai.lobbyAction === 'chase' || ai.isBoosting
              ? baseAiSpd * 1.65
              : baseAiSpd;
          ai.speed += (aiTargetSpd - ai.speed) * (1 - Math.exp(-6 * clampedDt));
        }
      }

      let adiff = ai.targetAngle - ai.angle;
      while (adiff > Math.PI) adiff -= Math.PI * 2;
      while (adiff < -Math.PI) adiff += Math.PI * 2;
      const turn = 4.6 * clampedDt;
      ai.angle = Math.abs(adiff) <= turn ? ai.targetAngle : ai.angle + Math.sign(adiff) * turn;
    }

    ai.x += Math.cos(ai.angle) * ai.speed * clampedDt;
    ai.y += Math.sin(ai.angle) * ai.speed * clampedDt;
    ai.x = Math.max(140, Math.min(PLAZA_WIDTH - 140, ai.x));
    ai.y = Math.max(140, Math.min(PLAZA_HEIGHT - 140, ai.y));

    ai.wingPhase += clampedDt * (6.0 + (ai.speed / 150) * 4.2);
    ai.tailPhase += clampedDt * (4.4 + (ai.speed / 150) * 2.8);
    ai.blinkTimer -= clampedDt;
    if (ai.blinkTimer <= 0) {
      ai.isBlinking = !ai.isBlinking;
      ai.blinkTimer = ai.isBlinking ? 0.13 : 2.0 + Math.random() * 3.5;
    }
  }

  // 5. Armored Guard Soldiers (patrol peacefully until player attacks first, then chase & attack)
  for (let i = lobby.guards.length - 1; i >= 0; i--) {
    const g = lobby.guards[i];
    if (g.hitFlash > 0) g.hitFlash = Math.max(0, g.hitFlash - clampedDt);
    if (g.attackCooldown > 0) g.attackCooldown = Math.max(0, g.attackCooldown - clampedDt);

    const isHostile = lobby.bountyLevel > 0 || lobby.hadGuardBattle;
    const targetX = isHostile ? p.x : HUB_X + Math.cos(lobby.time * 0.5 + i * 2) * 220;
    const targetY = isHostile ? p.y : HUB_Y + Math.sin(lobby.time * 0.5 + i * 2) * 220;

    const dx = targetX - g.x;
    const dy = targetY - g.y;
    const dist = Math.hypot(dx, dy);
    const targetAng = Math.atan2(dy, dx);
    let gdiff = targetAng - g.angle;
    while (gdiff > Math.PI) gdiff -= Math.PI * 2;
    while (gdiff < -Math.PI) gdiff += Math.PI * 2;
    g.angle += Math.sign(gdiff) * Math.min(Math.abs(gdiff), 5.4 * clampedDt);
    g.swingPhase += clampedDt * (isHostile ? 9 : 2);

    const moveSpd = !isHostile ? 85 : dist > p.radius + g.radius ? g.speed : g.speed * 0.45;
    g.x = Math.max(120, Math.min(PLAZA_WIDTH - 120, g.x + Math.cos(g.angle) * moveSpd * clampedDt));
    g.y = Math.max(120, Math.min(PLAZA_HEIGHT - 120, g.y + Math.sin(g.angle) * moveSpd * clampedDt));

    // Halberd Strike & Capture Attempt only when hostile and within reach
    if (isHostile && dist < p.radius + g.radius + 16 && g.attackCooldown <= 0 && (p.evadeTimer ?? 0) <= 0) {
      g.attackCooldown = 1.05;
      p.hp = Math.max(0, (p.hp ?? 120) - 18);
      p.eatFlash = 0.25;
      soundFX.playChomp();
      pushFloatingText(lobby, p.x, p.y - p.radius - 20, 'GUARD STRIKE -18 HP!', '#FB7185', 1);
    }
  }

  // Handle Player Capture if HP drops to 0 during Wanted Guard / Retaliation combat
  if ((p.hp ?? 120) <= 0) {
    p.hp = p.maxHp ?? 120;
    p.x = HUB_X;
    p.y = HUB_Y + 185;
    p.speed = 0;
    lobby.guards = [];
    lobby.bountyLevel = 0;
    lobby.wantedTimer = 0;
    lobby.hadGuardBattle = false;
    lobby.captureNotice = 'Captured by Armored Guards! Returned to Fountain (-15 Scales Bail)';
    lobby.captureNoticeTimer = 4.2;
    lobby.playerSpeechBubble = 'Captured! Guards took 15 Scales bail...';
    lobby.playerSpeechTimer = 3.5;
    soundFX.playGameOver();
    lobby.onCapturedFine?.();
  }

  // 6. Smooth Camera Follow
  const camLerp = 1 - Math.exp(-7.5 * clampedDt);
  lobby.cameraX += (p.x - lobby.cameraX) * camLerp;
  lobby.cameraY += (p.y - lobby.cameraY) * camLerp;
}

export function renderLobbyWorld(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  lobby: LobbyWorldState
) {
  const { terrainCanvas, cameraX, cameraY, time } = lobby;

  ctx.save();
  const skyGrad = ctx.createLinearGradient(0, 0, 0, height);
  skyGrad.addColorStop(0, '#0B1120');
  skyGrad.addColorStop(1, '#1E293B');
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, width, height);

  ctx.translate(width / 2 - cameraX, height / 2 - cameraY);

  // 1. Blit pre-rendered 5-Biome Courtyard Island
  const terrainScale = terrainCanvas.width / PLAZA_WIDTH;
  const minX = cameraX - width / 2 - 140;
  const maxX = cameraX + width / 2 + 140;
  const minY = cameraY - height / 2 - 140;
  const maxY = cameraY + height / 2 + 140;

  const sx = Math.max(0, Math.floor(minX * terrainScale));
  const sy = Math.max(0, Math.floor(minY * terrainScale));
  const sx2 = Math.min(terrainCanvas.width, Math.ceil(maxX * terrainScale));
  const sy2 = Math.min(terrainCanvas.height, Math.ceil(maxY * terrainScale));
  const sw = sx2 - sx;
  const sh = sy2 - sy;

  if (sw > 0 && sh > 0) {
    ctx.drawImage(
      terrainCanvas,
      sx,
      sy,
      sw,
      sh,
      sx / terrainScale,
      sy / terrainScale,
      sw / terrainScale,
      sh / terrainScale
    );
  }

  // Biome Signposts near borders
  drawBiomeLabel(ctx, 1680, 620, 'EMBER CALDERA · VOLCANIC ARENAS & LAVA TRIALS', '#FDBA74');
  drawBiomeLabel(ctx, 5480, 620, 'FROSTPEAK GLADE · SKY & GLACIAL TRIALS', '#BAE6FD');
  drawBiomeLabel(ctx, 1680, 4860, 'BLOSSOM BAZAAR · SHOP, BOUTIQUE & CROWN TAG', '#FBCFE8');
  drawBiomeLabel(ctx, 5480, 4860, 'STARLIGHT CRYSTAL RUINS · GEM & ELDER RAIDS', '#DDD6FE');

  if (lobby.scorchMarks.length > 0) {
    drawScorchMarks(ctx, lobby.scorchMarks, minX, maxX, minY, maxY);
  }

  // 2. Render Plaza Interactive Buildings & Zones
  for (const zone of LOBBY_ZONES) {
    if (
      zone.x + 240 < minX ||
      zone.x - 240 > maxX ||
      zone.y + 240 < minY ||
      zone.y - 240 > maxY
    ) {
      continue;
    }
    const isNear = lobby.nearbyZone?.id === zone.id;
    drawLobbyBuildingZone(ctx, zone, time, isNear, Boolean(lobby.fountainClaimedToday));
  }

  // 3. Courtyard Dragon Scales pickups
  for (const sc of lobby.sparkCoins) {
    if (sc.respawnTimer > 0) continue;
    if (sc.x < minX || sc.x > maxX || sc.y < minY || sc.y > maxY) continue;
    const bob = Math.sin(time * 3.5 + sc.phase) * 2.8;
    ctx.save();
    ctx.translate(sc.x, sc.y + bob);
    ctx.fillStyle = '#34D399';
    ctx.strokeStyle = '#FDE047';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(0, -11);
    ctx.lineTo(9, 0);
    ctx.lineTo(0, 11);
    ctx.lineTo(-9, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FEF08A';
    ctx.beginPath();
    ctx.arc(0, -1, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 4. Armored Guard Soldiers
  for (const g of lobby.guards) {
    if (g.x < minX || g.x > maxX || g.y < minY || g.y > maxY) continue;
    drawArmoredSoldier(ctx, g, time);
  }

  // 5. Draw AI Dragons + Player Dragon
  const allToDraw: Array<{ dragon: Dragon; isSelected: boolean; isHovered: boolean }> = [
    ...lobby.aiDragons.map((ai) => ({
      dragon: ai,
      isSelected: lobby.selectedDragonId === ai.id,
      isHovered: lobby.hoveredDragonId === ai.id,
    })),
    { dragon: lobby.player, isSelected: false, isHovered: false },
  ];

  for (const item of allToDraw) {
    const d = item.dragon;
    if (d.x < minX || d.x > maxX || d.y < minY || d.y > maxY) continue;
    ctx.save();
    ctx.translate(d.x + d.radius * 0.45, d.y + d.radius * 0.72);
    ctx.rotate(d.angle);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.24)';
    ctx.beginPath();
    ctx.ellipse(0, 0, d.radius * 0.95, d.radius * 0.56, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  for (const item of allToDraw) {
    const d = item.dragon;
    if (d.x < minX || d.x > maxX || d.y < minY || d.y > maxY) continue;
    if (item.isSelected || item.isHovered) {
      ctx.save();
      ctx.strokeStyle = item.isSelected ? '#FDE047' : '#38BDF8';
      ctx.lineWidth = item.isSelected ? 3.5 : 2.5;
      ctx.setLineDash([7, 5]);
      ctx.beginPath();
      ctx.arc(d.x, d.y, d.radius * 1.42, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    drawCuteDragon(ctx, d, time, false, d.isPlayer ? 'self' : 'neutral');
  }

  // 6. Energy Blasts, Particles & Floating Combat Text
  if (lobby.energyBlasts.length > 0) {
    drawEnergyBlasts(ctx, lobby.energyBlasts);
  }

  for (const pt of lobby.ambientParticles) {
    if (pt.x < minX || pt.x > maxX || pt.y < minY || pt.y > maxY) continue;
    const lifeRatio = Math.max(0, pt.life / pt.maxLife);
    ctx.save();
    ctx.globalAlpha = pt.alpha * lifeRatio;
    if (pt.label) {
      ctx.font = '700 13px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = pt.color;
      ctx.textAlign = 'center';
      ctx.fillText(pt.label, pt.x, pt.y);
    } else {
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  for (const ft of lobby.floatingTexts) {
    if (ft.x < minX || ft.x > maxX || ft.y < minY || ft.y > maxY) continue;
    const progress = 1 - ft.life / ft.maxLife;
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - progress * progress);
    ctx.font = `700 ${Math.round(14 * ft.scale)}px "Plus Jakarta Sans", sans-serif`;
    ctx.textAlign = 'center';
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.9)';
    ctx.strokeText(ft.text, ft.x, ft.y);
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, ft.x, ft.y);
    ctx.restore();
  }

  // 7. MMO Wayfinder Compass Arrow
  if (lobby.trackedTarget) {
    let tx = 0;
    let ty = 0;
    let tColor = '#FBBF24';
    let found = false;
    if (lobby.trackedTarget.kind === 'dragon') {
      const td = lobby.aiDragons.find((a) => a.id === lobby.trackedTarget?.id);
      if (td) {
        tx = td.x;
        ty = td.y;
        tColor = '#38BDF8';
        found = true;
      }
    } else {
      const tz = LOBBY_ZONES.find((z) => z.id === lobby.trackedTarget?.id);
      if (tz) {
        tx = tz.x;
        ty = tz.y;
        tColor = tz.accentColor;
        found = true;
      }
    }
    if (found) {
      const dx = tx - lobby.player.x;
      const dy = ty - lobby.player.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 75) {
        const ang = Math.atan2(dy, dx);
        const orbitR = lobby.player.radius * 2.15 + 10;
        const ax = lobby.player.x + Math.cos(ang) * orbitR;
        const ay = lobby.player.y + Math.sin(ang) * orbitR;
        ctx.save();
        ctx.translate(ax, ay);
        ctx.rotate(ang);
        ctx.fillStyle = tColor;
        ctx.strokeStyle = '#0F172A';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(11, 0);
        ctx.lineTo(-7, -6.5);
        ctx.lineTo(-3.5, 0);
        ctx.lineTo(-7, 6.5);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();

        ctx.save();
        ctx.font = '700 10.5px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.lineWidth = 3;
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.9)';
        const mDist = `${Math.round(dist / 10)}m`;
        ctx.strokeText(mDist, ax, ay + 15);
        ctx.fillStyle = tColor;
        ctx.fillText(mDist, ax, ay + 15);
        ctx.restore();
      }
    }
  }

  // 8. Speech & Typing Bubbles
  for (const ai of lobby.aiDragons) {
    if (ai.x < minX || ai.x > maxX || ai.y < minY || ai.y > maxY) continue;
    if (ai.isTyping) {
      drawTypingBubble(ctx, ai.x, ai.y - ai.radius * 1.45 - 30, time);
    } else if (ai.speechBubble) {
      drawSpeechBubble(ctx, ai.x, ai.y - ai.radius * 1.45 - 30, ai.speechBubble, false);
    }
  }
  if (lobby.playerSpeechBubble) {
    drawSpeechBubble(
      ctx,
      lobby.player.x,
      lobby.player.y - lobby.player.radius * 1.45 - 30,
      lobby.playerSpeechBubble,
      true
    );
  }

  ctx.restore();
}

function drawArmoredSoldier(
  ctx: CanvasRenderingContext2D,
  g: LobbyGuardSoldier,
  time: number
) {
  ctx.save();
  ctx.translate(g.x, g.y);

  // Drop shadow
  ctx.fillStyle = 'rgba(15, 23, 42, 0.34)';
  ctx.beginPath();
  ctx.ellipse(3, 14, g.radius * 0.9, g.radius * 0.55, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.rotate(g.angle);

  // Steel Shoulder Pauldrons
  ctx.fillStyle = g.hitFlash > 0 ? '#FECACA' : '#64748B';
  ctx.strokeStyle = '#0F172A';
  ctx.lineWidth = 2.5;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(-2, side * (g.radius * 0.65), g.radius * 0.45, g.radius * 0.34, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Heavy Plate Cuirass Body
  ctx.fillStyle = g.hitFlash > 0 ? '#FCA5A5' : '#94A3B8';
  ctx.beginPath();
  ctx.arc(0, 0, g.radius * 0.86, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Golden / Iron Kite Shield (front left)
  ctx.fillStyle = g.shieldColor;
  ctx.strokeStyle = '#1E293B';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(g.radius * 0.4, -g.radius * 0.72, 11, g.radius * 0.88, 4);
  ctx.fill();
  ctx.stroke();

  // Halberd Lance Spear (front right, animates swing)
  const poke = Math.sin(g.swingPhase) * 5;
  ctx.strokeStyle = '#78350F';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-6, g.radius * 0.62);
  ctx.lineTo(g.radius * 1.45 + poke, g.radius * 0.52);
  ctx.stroke();
  ctx.fillStyle = '#E2E8F0';
  ctx.beginPath();
  ctx.moveTo(g.radius * 1.45 + poke, g.radius * 0.36);
  ctx.lineTo(g.radius * 1.9 + poke, g.radius * 0.52);
  ctx.lineTo(g.radius * 1.45 + poke, g.radius * 0.68);
  ctx.closePath();
  ctx.fill();

  // Knight Helmet with Plume & glowing red visor
  ctx.fillStyle = '#CBD5E1';
  ctx.strokeStyle = '#0F172A';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(2, 0, g.radius * 0.58, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#EF4444';
  ctx.fillRect(g.radius * 0.25, -7, 5, 14);
  // Crimson crest plume
  ctx.fillStyle = '#DC2626';
  ctx.beginPath();
  ctx.ellipse(-g.radius * 0.28, 0, 10, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();

  // Unrotated Guard Nameplate & Thick Armor HP Bar
  const hpRatio = Math.max(0, Math.min(1, g.hp / g.maxHp));
  const barW = 58;
  const barY = -g.radius - 16;
  ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
  ctx.beginPath();
  ctx.roundRect(-barW / 2, barY, barW, 6, 3);
  ctx.fill();
  ctx.fillStyle = '#F59E0B';
  if (hpRatio > 0) {
    ctx.beginPath();
    ctx.roundRect(-barW / 2 + 1, barY + 1, Math.max(3, (barW - 2) * hpRatio), 4, 2);
    ctx.fill();
  }

  ctx.font = '700 10.5px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.95)';
  const label = `🛡 ${g.name} (${Math.ceil(g.hp)}/${g.maxHp})`;
  ctx.strokeText(label, 0, barY - 6);
  ctx.fillStyle = '#FDE047';
  ctx.fillText(label, 0, barY - 6);

  // Capture pulse ring
  ctx.strokeStyle = `rgba(248, 113, 113, ${0.28 + Math.sin(time * 6) * 0.14})`;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, g.radius + 14, 0, Math.PI * 2);
  ctx.stroke();

  ctx.restore();
}

export function renderPlazaMinimap(
  ctx: CanvasRenderingContext2D,
  size: number,
  lobby: LobbyWorldState
) {
  ctx.clearRect(0, 0, size, size);
  ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
  ctx.fillRect(0, 0, size, size);

  const half = size / 2;
  ctx.fillStyle = 'rgba(239, 68, 68, 0.14)';
  ctx.fillRect(0, 0, half, half);
  ctx.fillStyle = 'rgba(56, 189, 248, 0.14)';
  ctx.fillRect(half, 0, half, half);
  ctx.fillStyle = 'rgba(244, 114, 182, 0.14)';
  ctx.fillRect(0, half, half, half);
  ctx.fillStyle = 'rgba(168, 85, 247, 0.16)';
  ctx.fillRect(half, half, half, half);

  ctx.strokeStyle = 'rgba(148, 163, 184, 0.12)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(half, 0);
  ctx.lineTo(half, size);
  ctx.moveTo(0, half);
  ctx.lineTo(size, half);
  ctx.stroke();

  const sx = size / PLAZA_WIDTH;
  const sy = size / PLAZA_HEIGHT;

  for (const z of LOBBY_ZONES) {
    const isTracked = lobby.trackedTarget?.kind === 'zone' && lobby.trackedTarget.id === z.id;
    ctx.fillStyle = z.accentColor;
    ctx.beginPath();
    ctx.arc(z.x * sx, z.y * sy, z.id === 'dressing' || z.id === 'shop' ? 3.5 : 2.6, 0, Math.PI * 2);
    ctx.fill();
    if (isTracked) {
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(z.x * sx, z.y * sy, 6, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  for (const ai of lobby.aiDragons) {
    const isTracked = lobby.trackedTarget?.kind === 'dragon' && lobby.trackedTarget.id === ai.id;
    ctx.fillStyle =
      ai.id === lobby.selectedDragonId || isTracked
        ? '#38BDF8'
        : ai.isFriend
          ? '#6EE7B7'
          : '#CBD5E1';
    ctx.beginPath();
    ctx.arc(ai.x * sx, ai.y * sy, isTracked ? 3.2 : 2.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Armored Guards on Minimap (crimson/amber)
  for (const g of lobby.guards) {
    ctx.fillStyle = '#FB7185';
    ctx.strokeStyle = '#FEF08A';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(g.x * sx, g.y * sy, 3.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Player dot
  ctx.fillStyle = '#FDE047';
  ctx.strokeStyle = '#0F172A';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(lobby.player.x * sx, lobby.player.y * sy, 3.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
}

function drawBiomeLabel(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  label: string,
  color: string
) {
  ctx.save();
  ctx.font = '700 14px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(15, 23, 42, 0.6)';
  ctx.beginPath();
  ctx.roundRect(x - 200, y - 16, 400, 28, 8);
  ctx.fill();
  ctx.fillStyle = color;
  ctx.fillText(label, x, y + 3);
  ctx.restore();
}

function drawLobbyBuildingZone(
  ctx: CanvasRenderingContext2D,
  zone: LobbyZone,
  time: number,
  isNear: boolean,
  fountainClaimedToday: boolean
) {
  ctx.save();
  ctx.translate(zone.x, zone.y);

  const pulse = 1 + Math.sin(time * 2.8) * 0.03;
  const zoneDimmed = zone.id === 'fountain' && fountainClaimedToday;
  ctx.fillStyle = isNear ? 'rgba(255, 255, 255, 0.24)' : 'rgba(15, 23, 42, 0.22)';
  ctx.strokeStyle = zoneDimmed ? '#64748B' : zone.accentColor;
  ctx.lineWidth = isNear ? 5 : 2.8;
  ctx.beginPath();
  ctx.arc(0, 0, zone.radius * pulse, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  if (zone.id === 'battle') {
    ctx.fillStyle = '#44403C';
    ctx.strokeStyle = '#A8A29E';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, 76, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    const grad = ctx.createRadialGradient(0, 0, 8, 0, 0, 56);
    grad.addColorStop(0, '#FEF08A');
    grad.addColorStop(0.55, '#F59E0B');
    grad.addColorStop(1, '#9A3412');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, 56, 0, Math.PI * 2);
    ctx.fill();
  } else if (zone.id === 'fireball') {
    ctx.fillStyle = '#431407';
    ctx.strokeStyle = '#F97316';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(-56, -42, 112, 84, 14);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(0, 0, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#EF4444';
    ctx.beginPath();
    ctx.arc(0, 0, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FDE047';
    ctx.beginPath();
    ctx.arc(0, 0, 8, 0, Math.PI * 2);
    ctx.fill();
  } else if (zone.id === 'lavaleap') {
    ctx.fillStyle = '#450A0A';
    ctx.strokeStyle = '#EF4444';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, 62, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#F97316';
    ctx.beginPath();
    ctx.arc(0, 0, 40, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FEF08A';
    ctx.beginPath();
    ctx.arc(0, 0, 18, 0, Math.PI * 2);
    ctx.fill();
  } else if (zone.id === 'rings') {
    for (let i = -1; i <= 1; i++) {
      ctx.strokeStyle = i === 0 ? '#E0F2FE' : '#38BDF8';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.ellipse(i * 24, i * -8, 30, 48, 0.25, 0, Math.PI * 2);
      ctx.stroke();
    }
  } else if (zone.id === 'cloudseek') {
    ctx.fillStyle = '#1E3A8A';
    ctx.strokeStyle = '#93C5FD';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(-52, -38, 104, 76, 14);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#F8FAFC';
    for (const [cx, cy, cr] of [[-24, -4, 22], [0, -10, 26], [24, -4, 22], [-10, 12, 18], [14, 12, 18]]) {
      ctx.beginPath();
      ctx.arc(cx, cy, cr, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (zone.id === 'frostglide') {
    ctx.fillStyle = '#0E7490';
    ctx.strokeStyle = '#67E8F9';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(-54, -38, 108, 76, 16);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#ECFEFF';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-26, -18);
    ctx.lineTo(0, 18);
    ctx.lineTo(26, -18);
    ctx.stroke();
  } else if (zone.id === 'dressing') {
    ctx.fillStyle = '#831843';
    ctx.strokeStyle = '#F9A8D4';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(-64, -48, 128, 96, 16);
    ctx.fill();
    ctx.stroke();
    for (let s = -2; s <= 2; s++) {
      ctx.fillStyle = s % 2 === 0 ? '#F472B6' : '#FDF2F8';
      ctx.fillRect(s * 22 - 11, -48, 22, 24);
    }
    ctx.fillStyle = '#BAE6FD';
    ctx.strokeStyle = '#FDE047';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.ellipse(0, 12, 24, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (zone.id === 'shop') {
    ctx.fillStyle = '#064E3B';
    ctx.strokeStyle = '#34D399';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(-64, -48, 128, 96, 16);
    ctx.fill();
    ctx.stroke();
    for (let s = -2; s <= 2; s++) {
      ctx.fillStyle = s % 2 === 0 ? '#10B981' : '#FEF3C7';
      ctx.fillRect(s * 22 - 11, -48, 22, 24);
    }
    ctx.fillStyle = '#34D399';
    ctx.strokeStyle = '#FDE047';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, -10);
    ctx.lineTo(18, 12);
    ctx.lineTo(0, 34);
    ctx.lineTo(-18, 12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (zone.id === 'coins') {
    ctx.fillStyle = '#92400E';
    ctx.strokeStyle = '#FBBF24';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(-48, -36, 96, 72, 14);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FDE047';
    ctx.beginPath();
    ctx.arc(-18, -6, 11, 0, Math.PI * 2);
    ctx.arc(16, 10, 13, 0, Math.PI * 2);
    ctx.arc(4, -14, 9, 0, Math.PI * 2);
    ctx.fill();
  } else if (zone.id === 'crowntag') {
    ctx.fillStyle = '#713F12';
    ctx.strokeStyle = '#FDE047';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, 56, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FDE047';
    ctx.beginPath();
    ctx.moveTo(-24, 16);
    ctx.lineTo(-24, -12);
    ctx.lineTo(-10, 4);
    ctx.lineTo(0, -18);
    ctx.lineTo(10, 4);
    ctx.lineTo(24, -12);
    ctx.lineTo(24, 16);
    ctx.closePath();
    ctx.fill();
  } else if (zone.id === 'gemrush') {
    ctx.fillStyle = '#2E1065';
    ctx.strokeStyle = '#C084FC';
    ctx.lineWidth = 4;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const rad = 58;
      if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
      else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#E879F9';
    ctx.beginPath();
    ctx.moveTo(0, -32);
    ctx.lineTo(22, 0);
    ctx.lineTo(0, 32);
    ctx.lineTo(-22, 0);
    ctx.closePath();
    ctx.fill();
  } else if (zone.id === 'elderboss') {
    ctx.fillStyle = '#4C1D95';
    ctx.strokeStyle = '#E879F9';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, 62, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#F43F5E';
    ctx.beginPath();
    ctx.arc(0, 0, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FDE047';
    ctx.beginPath();
    ctx.arc(0, 0, 10, 0, Math.PI * 2);
    ctx.fill();
  } else if (zone.id === 'portal') {
    const swirl = time * 1.6;
    ctx.strokeStyle = '#5EEAD4';
    ctx.lineWidth = 5;
    ctx.fillStyle = 'rgba(19, 78, 74, 0.92)';
    ctx.beginPath();
    ctx.ellipse(0, 0, 52, 66, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = 'rgba(94, 234, 212, 0.75)';
    ctx.lineWidth = 3;
    for (let k = 0; k < 3; k++) {
      ctx.beginPath();
      ctx.arc(0, 0, 14 + k * 13, swirl + k * 1.4, swirl + k * 1.4 + 4.1);
      ctx.stroke();
    }
    ctx.fillStyle = '#CCFBF1';
    ctx.beginPath();
    ctx.arc(0, 0, 6 + Math.sin(time * 4) * 1.6, 0, Math.PI * 2);
    ctx.fill();
  } else if (zone.id === 'hatchery') {
    ctx.fillStyle = '#78350F';
    ctx.strokeStyle = '#FBBF24';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(-62, -46, 124, 92, 14);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FDE68A';
    ctx.beginPath();
    ctx.ellipse(0, 4, 20, 26, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#B45309';
    ctx.beginPath();
    ctx.arc(-6, -2, 3.2, 0, Math.PI * 2);
    ctx.arc(7, 1, 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FEF3C7';
    ctx.font = '700 10px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('HATCHERY', 0, -30);
  } else if (zone.id === 'training') {
    ctx.fillStyle = '#1C1917';
    ctx.strokeStyle = '#FB923C';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(-62, -46, 124, 92, 14);
    ctx.fill();
    ctx.stroke();
    // Console screen
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.roundRect(-34, -22, 68, 40, 6);
    ctx.fill();
    ctx.fillStyle = Math.sin(time * 5) > 0 ? '#4ADE80' : '#22D3EE';
    ctx.font = '700 9px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('TRAIN ▶', 0, 2);
    ctx.fillStyle = '#FDBA74';
    ctx.font = '700 10px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('TRAINING HALL', 0, -32);
  } else if (zone.id === 'flamehopper') {
    ctx.fillStyle = '#450A0A';
    ctx.strokeStyle = '#F87171';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(-62, -46, 124, 92, 14);
    ctx.fill();
    ctx.stroke();
    // Mini 2D arcade screen: columns + flyer
    ctx.fillStyle = '#7C2D12';
    ctx.fillRect(-40, -18, 12, 44);
    ctx.fillRect(-8, 6, 12, 20);
    ctx.fillRect(26, -26, 12, 52);
    ctx.fillStyle = '#FDE047';
    ctx.beginPath();
    ctx.arc(-2, -14, 5 + Math.sin(time * 6) * 1.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FCA5A5';
    ctx.font = '700 10px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('FLAME HOPPER', 0, -34);
  } else if (zone.id === 'fountain') {
    ctx.fillStyle = fountainClaimedToday ? '#CBD5E1' : '#E2E8F0';
    ctx.strokeStyle = '#64748B';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, 68, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = fountainClaimedToday ? '#1E3A5F' : '#38BDF8';
    ctx.beginPath();
    ctx.arc(0, 0, 52, 0, Math.PI * 2);
    ctx.fill();

    if (!fountainClaimedToday) {
      const ripple = (time * 24) % 48;
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 8 + ripple, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.fillStyle = fountainClaimedToday ? '#64748B' : '#FDE047';
    ctx.beginPath();
    ctx.arc(0, 0, fountainClaimedToday ? 12 : 15, 0, Math.PI * 2);
    ctx.fill();
  }

  const labelText =
    zone.id === 'fountain' && fountainClaimedToday
      ? `${zone.title} (Claimed Today)`
      : zone.title;
  ctx.font = '700 14px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.lineWidth = 4.5;
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.92)';
  ctx.strokeText(labelText, 0, zone.radius + 10);
  ctx.fillStyle = isNear ? '#FDE047' : zone.id === 'fountain' && fountainClaimedToday ? '#94A3B8' : '#F8FAFC';
  ctx.fillText(labelText, 0, zone.radius + 10);

  ctx.restore();
}

function drawSpeechBubble(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  text: string,
  isPlayer: boolean
) {
  ctx.save();
  ctx.font = '600 12px "Plus Jakarta Sans", sans-serif';
  const maxW = 195;
  const words = text.split(' ');
  const lines: string[] = [];
  let current = '';
  for (const w of words) {
    const test = current ? `${current} ${w}` : w;
    if (ctx.measureText(test).width > maxW && current) {
      lines.push(current);
      current = w;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);

  const lineH = 16;
  const padX = 11;
  const padY = 7;
  const boxW = Math.min(
    maxW + padX * 2,
    Math.max(...lines.map((l) => ctx.measureText(l).width)) + padX * 2
  );
  const boxH = lines.length * lineH + padY * 2;
  const left = x - boxW / 2;
  const top = y - boxH;

  ctx.fillStyle = isPlayer ? '#FEF3C7' : '#FFFFFF';
  ctx.strokeStyle = isPlayer ? '#D97706' : '#334155';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(left, top, boxW, boxH, 10);
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(x - 6, top + boxH - 1);
  ctx.lineTo(x, top + boxH + 7);
  ctx.lineTo(x + 6, top + boxH - 1);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#0F172A';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let i = 0; i < lines.length; i++) {
    ctx.fillText(lines[i], x, top + padY + lineH * (i + 0.5));
  }

  ctx.restore();
}

function drawTypingBubble(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  time: number
) {
  ctx.save();
  const boxW = 48;
  const boxH = 26;
  const left = x - boxW / 2;
  const top = y - boxH;

  ctx.fillStyle = '#F8FAFC';
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(left, top, boxW, boxH, 11);
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(x - 5, top + boxH - 1);
  ctx.lineTo(x, top + boxH + 6);
  ctx.lineTo(x + 5, top + boxH - 1);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  for (let i = 0; i < 3; i++) {
    const bounce = Math.sin(time * 8 - i * 0.9) * 2.5;
    ctx.fillStyle = '#475569';
    ctx.beginPath();
    ctx.arc(x - 10 + i * 10, top + boxH / 2 + bounce, 2.7, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}
