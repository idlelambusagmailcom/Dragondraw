import React, { useState } from 'react';
import { Award, Flame, Heart, Home, Shield, Sparkles, Trophy, X } from 'lucide-react';
import { DragonLevelProgress, DragonPalette, DragonPatternId, EquippedCosmetics } from '../game/constants';
import { soundFX } from '../utils/sound';

interface CozyHomeModalProps {
  playerName: string;
  scales: number;
  levelProgress: DragonLevelProgress;
  playerPalette: DragonPalette;
  playerPattern: DragonPatternId;
  playerCosmetics: EquippedCosmetics;
  bestBattleScore: number;
  onAddScales: (amount: number) => void;
  onClose: () => void;
}

export const CozyHomeModal: React.FC<CozyHomeModalProps> = ({
  playerName,
  scales,
  levelProgress,
  playerPalette,
  playerCosmetics,
  bestBattleScore,
  onAddScales,
  onClose,
}) => {
  const [nestVariant, setNestVariant] = useState<'gold' | 'ruby' | 'sapphire' | 'amethyst'>('gold');
  const [fireplaceLit, setFireplaceLit] = useState(true);
  const [restedNotice, setRestedNotice] = useState(false);

  const handleRestInNest = () => {
    soundFX.playGem();
    onAddScales(15); // bonus relaxing scales
    setRestedNotice(true);
    window.setTimeout(() => setRestedNotice(false), 3000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-md p-4">
      <div className="w-full max-w-2xl bg-gradient-to-b from-slate-900 via-slate-900 to-slate-950 border border-pink-500/40 rounded-3xl shadow-2xl text-slate-100 overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-slate-800 bg-pink-950/20">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-pink-500/20 border border-pink-400/50 flex items-center justify-center text-pink-300 shadow-lg shadow-pink-500/20">
              <Home className="w-6 h-6" />
            </div>
            <div>
              <h2 className="font-display text-xl font-bold text-pink-300">
                {playerName}&apos;s Cozy Hoard Lair
              </h2>
              <p className="text-xs text-pink-200/70 font-mono-num">
                Royal Courtyard Outer Layer · Private Sanctuary & Scale Vault
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white cursor-pointer transition-colors"
            aria-label="Exit Cozy Lair"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 space-y-6 overflow-y-auto flex-1">
          {/* Lair Showcase Banner */}
          <div
            className={`rounded-2xl border p-5 transition-all duration-300 relative overflow-hidden ${
              nestVariant === 'ruby'
                ? 'bg-gradient-to-r from-red-950/40 via-rose-950/30 to-slate-900 border-red-500/40'
                : nestVariant === 'sapphire'
                  ? 'bg-gradient-to-r from-sky-950/40 via-indigo-950/30 to-slate-900 border-sky-500/40'
                  : nestVariant === 'amethyst'
                    ? 'bg-gradient-to-r from-purple-950/40 via-violet-950/30 to-slate-900 border-purple-500/40'
                    : 'bg-gradient-to-r from-amber-950/40 via-pink-950/30 to-slate-900 border-amber-500/40'
            }`}
          >
            <div className="absolute -right-6 -bottom-6 w-36 h-36 rounded-full bg-pink-500/10 blur-2xl pointer-events-none" />

            <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div
                  className="w-20 h-20 rounded-2xl border-2 border-amber-400/60 shadow-xl flex items-center justify-center relative"
                  style={{ backgroundColor: playerPalette.primary }}
                >
                  <span className="text-3xl filter drop-shadow">🐲</span>
                  {playerCosmetics.hat && (
                    <span className="absolute -top-3 -right-2 text-xl">👑</span>
                  )}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-pink-500/20 text-pink-300 border border-pink-400/30">
                      Level {levelProgress.level} Hoard
                    </span>
                    <span className="text-xs text-amber-300 font-mono-num font-bold">
                      {scales.toLocaleString()} Scales Vaulted
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-white mt-1">
                    Plush Dragon Nest & Gold Pile
                  </h3>
                  <p className="text-xs text-slate-300 mt-0.5">
                    {fireplaceLit ? '🔥 Fireplace roaring · Cozy warmth active' : '🕯️ Fireplace unlit'}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleRestInNest}
                className="px-5 py-2.5 rounded-xl bg-pink-500 hover:bg-pink-400 text-slate-950 font-bold text-xs shadow-lg shadow-pink-500/25 flex items-center gap-2 cursor-pointer transition-transform active:scale-95"
              >
                <Heart className="w-4 h-4 text-slate-950 fill-current" />
                Rest in Nest (+15 Scales)
              </button>
            </div>

            {restedNotice && (
              <div className="mt-3 py-2 px-3 rounded-xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-xs font-semibold text-center animate-bounce">
                ✨ You rested comfortably in your plush nest! +15 Scales collected from your hoard pillows!
              </div>
            )}
          </div>

          {/* Nest Customization & Fireplace Toggle */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="bg-slate-950/60 border border-slate-800 rounded-2xl p-4">
              <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider mb-3">
                Nest Cushion Theme
              </h4>
              <div className="grid grid-cols-4 gap-2">
                {[
                  { id: 'gold', label: 'Gold', color: 'bg-amber-400' },
                  { id: 'ruby', label: 'Ruby', color: 'bg-rose-500' },
                  { id: 'sapphire', label: 'Sapphire', color: 'bg-sky-400' },
                  { id: 'amethyst', label: 'Amethyst', color: 'bg-purple-500' },
                ].map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => {
                      setNestVariant(c.id as any);
                      soundFX.playEmote();
                    }}
                    className={`py-2 px-3 rounded-xl border text-xs font-bold flex flex-col items-center gap-1 cursor-pointer transition-colors ${
                      nestVariant === c.id
                        ? 'bg-pink-500/20 border-pink-400 text-pink-300'
                        : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
                    }`}
                  >
                    <span className={`w-4 h-4 rounded-full ${c.color} shadow`} />
                    {c.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="bg-slate-950/60 border border-slate-800 rounded-2xl p-4 flex flex-col justify-between">
              <div>
                <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider mb-2">
                  Lair Hearth Fireplace
                </h4>
                <p className="text-xs text-slate-400">
                  Keep the cozy hearth burning to welcome visiting Courtyard dragons.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setFireplaceLit((v) => !v);
                  soundFX.playFlame();
                }}
                className={`mt-3 py-2 px-4 rounded-xl text-xs font-bold border transition-colors flex items-center justify-center gap-2 cursor-pointer ${
                  fireplaceLit
                    ? 'bg-orange-500/20 border-orange-400/50 text-orange-300 hover:bg-orange-500/30'
                    : 'bg-slate-800 border-slate-700 text-slate-400 hover:text-white'
                }`}
              >
                <Flame className="w-4 h-4" />
                {fireplaceLit ? 'Hearth Blazing (Active)' : 'Hearth Unlit (Click to Ignite)'}
              </button>
            </div>
          </div>

          {/* Trophies & Records Shelf */}
          <div>
            <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider mb-3 flex items-center gap-2">
              <Trophy className="w-4 h-4 text-amber-400" />
              Trophy & Combat Showcase
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="bg-slate-950/60 border border-slate-800 rounded-2xl p-3.5 flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-400/15 border border-amber-400/40 flex items-center justify-center text-amber-300">
                  <Award className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-[11px] text-slate-400">Battle High Score</div>
                  <div className="text-sm font-bold font-mono-num text-amber-300">
                    {bestBattleScore.toLocaleString()} pts
                  </div>
                </div>
              </div>

              <div className="bg-slate-950/60 border border-slate-800 rounded-2xl p-3.5 flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-sky-400/15 border border-sky-400/40 flex items-center justify-center text-sky-300">
                  <Shield className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-[11px] text-slate-400">Courtyard Radius</div>
                  <div className="text-sm font-bold font-mono-num text-sky-300">
                    {levelProgress.courtyardRadius} Size
                  </div>
                </div>
              </div>

              <div className="bg-slate-950/60 border border-slate-800 rounded-2xl p-3.5 flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-400/15 border border-emerald-400/40 flex items-center justify-center text-emerald-300">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-[11px] text-slate-400">Hoard Status</div>
                  <div className="text-sm font-bold font-mono-num text-emerald-300">
                    Grand Hoard Tier
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-slate-800 bg-slate-950/60 flex items-center justify-between">
          <span className="text-xs text-slate-400">
            Tip: Press <kbd className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-200">Enter</kbd> near your Lair door anytime to return here.
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white font-bold text-xs cursor-pointer transition-colors"
          >
            Back to Courtyard
          </button>
        </div>
      </div>
    </div>
  );
};
