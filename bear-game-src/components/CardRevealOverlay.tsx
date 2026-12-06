import React, { useEffect, useState } from 'react';
import { Card, CardType } from '../types';
import {
  Swords,
  Shield,
  Map as MapIcon,
  Apple,
  Footprints,
  Sparkles,
  Crown,
} from 'lucide-react';

interface CardRevealOverlayProps {
  playerName: string;
  card: Card;
  isOrchardChoice: boolean;
  orchardBonus: number;
  isBot: boolean;
  onChooseOrchardFruit: () => void;
  onChooseOrchardMove: () => void;
  onDismiss: () => void;
}

const SUIT_SYMBOL: Record<Card['suit'], string> = {
  HEARTS: '♥',
  DIAMONDS: '♦',
  CLUBS: '♣',
  SPADES: '♠',
  JOKER: '★',
};

const SUIT_NAME_ZH: Record<Card['suit'], string> = {
  HEARTS: '紅心',
  DIAMONDS: '方塊',
  CLUBS: '梅花',
  SPADES: '黑桃',
  JOKER: '鬼牌',
};

/**
 * Classic playing card pip positions in percentages (x%, y%, inverted?)
 * Arranged inside the central pip area for ranks 2..10.
 */
const PIP_LAYOUTS: Record<number, Array<{ x: number; y: number; flip?: boolean }>> = {
  2: [
    { x: 50, y: 16 },
    { x: 50, y: 84, flip: true },
  ],
  3: [
    { x: 50, y: 15 },
    { x: 50, y: 50 },
    { x: 50, y: 85, flip: true },
  ],
  4: [
    { x: 28, y: 16 },
    { x: 72, y: 16 },
    { x: 28, y: 84, flip: true },
    { x: 72, y: 84, flip: true },
  ],
  5: [
    { x: 28, y: 16 },
    { x: 72, y: 16 },
    { x: 50, y: 50 },
    { x: 28, y: 84, flip: true },
    { x: 72, y: 84, flip: true },
  ],
  6: [
    { x: 28, y: 15 },
    { x: 72, y: 15 },
    { x: 28, y: 50 },
    { x: 72, y: 50 },
    { x: 28, y: 85, flip: true },
    { x: 72, y: 85, flip: true },
  ],
  7: [
    { x: 28, y: 15 },
    { x: 72, y: 15 },
    { x: 50, y: 32 },
    { x: 28, y: 50 },
    { x: 72, y: 50 },
    { x: 28, y: 85, flip: true },
    { x: 72, y: 85, flip: true },
  ],
  8: [
    { x: 28, y: 15 },
    { x: 72, y: 15 },
    { x: 50, y: 32 },
    { x: 28, y: 50 },
    { x: 72, y: 50 },
    { x: 50, y: 68, flip: true },
    { x: 28, y: 85, flip: true },
    { x: 72, y: 85, flip: true },
  ],
  9: [
    { x: 28, y: 14 },
    { x: 72, y: 14 },
    { x: 28, y: 38 },
    { x: 72, y: 38 },
    { x: 50, y: 50 },
    { x: 28, y: 62, flip: true },
    { x: 72, y: 62, flip: true },
    { x: 28, y: 86, flip: true },
    { x: 72, y: 86, flip: true },
  ],
  10: [
    { x: 28, y: 14 },
    { x: 72, y: 14 },
    { x: 50, y: 26 },
    { x: 28, y: 38 },
    { x: 72, y: 38 },
    { x: 28, y: 62, flip: true },
    { x: 72, y: 62, flip: true },
    { x: 50, y: 74, flip: true },
    { x: 28, y: 86, flip: true },
    { x: 72, y: 86, flip: true },
  ],
};

export const CardRevealOverlay: React.FC<CardRevealOverlayProps> = ({
  playerName,
  card,
  isOrchardChoice,
  orchardBonus,
  isBot,
  onChooseOrchardFruit,
  onChooseOrchardMove,
  onDismiss,
}) => {
  const [flipped, setFlipped] = useState(false);

  useEffect(() => {
    setFlipped(false);
    const t = setTimeout(() => setFlipped(true), 120);
    return () => clearTimeout(t);
  }, [card]);

  const isRed = card.suit === 'HEARTS' || card.suit === 'DIAMONDS';
  const suitChar = SUIT_SYMBOL[card.suit];
  const isTreasure =
    card.type === CardType.ACE ||
    card.type === CardType.FACE ||
    card.type === CardType.JOKER;

  const inkClass =
    card.type === CardType.JOKER
      ? 'text-amber-300'
      : isRed
      ? 'text-red-600'
      : 'text-stone-900';

  const getTreasureMeta = () => {
    if (card.type === CardType.ACE) {
      return {
        title: '獲得武器：魔法劍！',
        subtitle: '可一刀斬殺野熊，或驅逐對手並搶奪寶物',
        badge: '稀有武器',
        gradient: 'from-amber-400 via-yellow-300 to-orange-500',
        glow: 'shadow-[0_0_50px_rgba(251,191,36,0.65)]',
        icon: <Swords size={44} className="text-amber-200 drop-shadow-[0_0_16px_rgba(251,191,36,0.9)]" />,
      };
    }
    if (card.type === CardType.FACE) {
      return {
        title: '獲得鎧甲：騎士護甲！',
        subtitle: '可抵禦一次野獸攻擊、造成 1 點傷害或燒毀木橋',
        badge: '防禦裝備',
        gradient: 'from-sky-400 via-cyan-300 to-indigo-500',
        glow: 'shadow-[0_0_50px_rgba(56,189,248,0.6)]',
        icon: <Shield size={44} className="text-sky-200 drop-shadow-[0_0_16px_rgba(56,189,248,0.9)]" />,
      };
    }
    return {
      title: '獲得寶物：藏寶圖！',
      subtitle: '前往左側懸崖寶箱 (-4, 0) 即可奪取皇家寶藏！',
      badge: '傳說秘寶',
      gradient: 'from-purple-400 via-fuchsia-300 to-amber-400',
      glow: 'shadow-[0_0_55px_rgba(192,132,252,0.7)]',
      icon: <MapIcon size={44} className="text-purple-200 drop-shadow-[0_0_16px_rgba(192,132,252,0.9)]" />,
    };
  };

  const treasureMeta = isTreasure ? getTreasureMeta() : null;
  const pips = card.type === CardType.NUMBER ? PIP_LAYOUTS[card.value] || [] : [];

  const renderCardCenter = () => {
    if (card.type === CardType.NUMBER) {
      return (
        <div className="relative w-full h-full flex flex-col">
          <div className="relative flex-1 w-full">
            {pips.map((pip, idx) => (
              <span
                key={idx}
                style={{
                  left: `${pip.x}%`,
                  top: `${pip.y}%`,
                  transform: `translate(-50%, -50%) ${pip.flip ? 'rotate(180deg)' : ''}`,
                }}
                className={`absolute select-none leading-none font-serif ${
                  card.value >= 9 ? 'text-[20px]' : card.value >= 6 ? 'text-[23px]' : 'text-[26px]'
                } ${inkClass}`}
              >
                {suitChar}
              </span>
            ))}
          </div>
          <div className="mt-auto pt-1 flex justify-center">
            <span className="px-2 py-0.5 rounded-full bg-emerald-700 text-white text-[10px] font-extrabold tracking-wide shadow-sm whitespace-nowrap">
              {isOrchardChoice
                ? `🍎+${card.value + orchardBonus} / 🥾${card.value}步`
                : `🥾 移動 ${card.value} 步`}
            </span>
          </div>
        </div>
      );
    }

    if (card.type === CardType.ACE) {
      return (
        <div className="relative w-full h-full flex flex-col items-center justify-center">
          <div className="relative flex items-center justify-center">
            <span className={`text-[74px] leading-none select-none drop-shadow-sm ${inkClass}`}>
              {suitChar}
            </span>
            <div className="absolute -bottom-1 -right-2 p-1.5 rounded-full bg-amber-100 border border-amber-500 shadow">
              <Swords size={18} className="text-amber-700" />
            </div>
          </div>
          <span className="mt-1.5 text-[10px] font-extrabold tracking-wider text-amber-950 bg-amber-300 px-2 py-0.5 rounded-full border border-amber-500 shadow-sm whitespace-nowrap">
            ⚔️ 武器・魔法劍
          </span>
        </div>
      );
    }

    if (card.type === CardType.FACE) {
      const courtLabel = card.rank === 'K' ? '國王' : card.rank === 'Q' ? '皇后' : '騎士';
      return (
        <div
          className={`w-full h-full rounded-lg border-2 ${
            isRed ? 'border-red-300 bg-red-50/60' : 'border-stone-400 bg-stone-100/70'
          } flex flex-col items-center justify-between py-2 px-1 relative overflow-hidden`}
        >
          <div className={`flex items-center gap-1 text-xs font-bold ${inkClass}`}>
            <span>{suitChar}</span>
            <Crown size={13} className="text-amber-600" />
            <span>{suitChar}</span>
          </div>

          <div className="flex flex-col items-center justify-center">
            <div
              className={`w-12 h-12 rounded-full border-2 flex items-center justify-center shadow-inner ${
                isRed
                  ? 'border-red-400/70 bg-gradient-to-b from-amber-100 to-red-100'
                  : 'border-stone-500/60 bg-gradient-to-b from-amber-100 to-stone-200'
              }`}
            >
              <Shield size={24} className={isRed ? 'text-red-700' : 'text-stone-800'} />
            </div>
            <span className={`mt-1 text-[10px] font-black tracking-wider ${inkClass}`}>
              {courtLabel} ({card.rank})
            </span>
            <span className="mt-0.5 text-[10px] font-extrabold text-sky-950 bg-sky-200 px-2 py-0.5 rounded-full border border-sky-400 whitespace-nowrap">
              🛡️ 鎧甲・防禦
            </span>
          </div>

          <div className={`flex items-center gap-1 text-xs font-bold rotate-180 ${inkClass}`}>
            <span>{suitChar}</span>
            <Crown size={13} className="text-amber-600" />
            <span>{suitChar}</span>
          </div>
        </div>
      );
    }

    return (
      <div className="w-full h-full rounded-lg border border-purple-400/50 bg-[radial-gradient(circle_at_center,rgba(168,85,247,0.28)_0%,transparent_75%)] flex flex-col items-center justify-center p-2 text-center">
        <div className="p-3 rounded-full bg-purple-900/80 border-2 border-amber-400/80 shadow-[0_0_20px_rgba(251,191,36,0.45)] mb-2">
          <MapIcon size={36} className="text-amber-300" />
        </div>
        <span className="text-sm font-black tracking-[0.2em] text-amber-200">JOKER</span>
        <span className="mt-1 px-2 py-0.5 rounded-full bg-purple-700/90 border border-amber-400/70 text-[10px] font-extrabold text-amber-200 whitespace-nowrap">
          🗺️ 寶物・藏寶圖
        </span>
      </div>
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
      onClick={!isOrchardChoice ? onDismiss : undefined}
    >
      <div
        className="relative flex flex-col items-center max-w-sm w-full"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Banner */}
        <div className="mb-3 px-4 py-1.5 rounded-full bg-stone-900/95 border border-amber-500/50 text-amber-200 text-xs font-bold tracking-widest shadow-lg flex items-center gap-2">
          <Sparkles size={14} className="text-amber-400 animate-pulse" />
          <span>
            {playerName} 抽到了【{SUIT_NAME_ZH[card.suit]} {card.rank === 'Joker' ? '' : card.rank}】
          </span>
        </div>

        {/* 3D Flipping Playing Card (explicit inline 3D styles to prevent browser flattening) */}
        <div className="w-48 h-72 mb-4" style={{ perspective: '1000px' }}>
          <div
            className="relative w-full h-full"
            style={{
              transformStyle: 'preserve-3d',
              transition: 'transform 0.7s cubic-bezier(0.22, 1, 0.36, 1)',
              transform: flipped ? 'rotateY(180deg) scale(1)' : 'rotateY(0deg) scale(0.88)',
            }}
          >
            {/* Classic Card Back */}
            <div
              className="absolute inset-0 rounded-2xl bg-[#fdfbf7] p-2 shadow-2xl border border-stone-300"
              style={{
                backfaceVisibility: 'hidden',
                WebkitBackfaceVisibility: 'hidden',
                transform: 'rotateY(0deg)',
                zIndex: flipped ? 0 : 2,
              }}
            >
              <div
                className="w-full h-full rounded-xl bg-emerald-950 border-2 border-amber-500/80 flex flex-col items-center justify-center p-2 relative overflow-hidden"
                style={{
                  backgroundImage:
                    'repeating-linear-gradient(45deg, rgba(245,158,11,0.12) 0px, rgba(245,158,11,0.12) 6px, transparent 6px, transparent 12px), repeating-linear-gradient(-45deg, rgba(245,158,11,0.12) 0px, rgba(245,158,11,0.12) 6px, transparent 6px, transparent 12px)',
                }}
              >
                <div className="w-full h-full rounded-lg border border-amber-400/50 flex flex-col items-center justify-center gap-2">
                  <div className="p-2.5 rounded-full bg-stone-950/70 border border-amber-400/60 shadow-inner">
                    <Crown size={28} className="text-amber-400" />
                  </div>
                  <span className="text-[9px] tracking-[0.25em] text-amber-300/85 font-bold uppercase">
                    Orchard Horror
                  </span>
                </div>
              </div>
            </div>

            {/* Classic Playing Card Front */}
            <div
              className={`absolute inset-0 rounded-2xl border-2 shadow-2xl p-2.5 flex flex-col justify-between ${
                card.type === CardType.JOKER
                  ? 'bg-gradient-to-br from-purple-950 via-stone-900 to-indigo-950 border-amber-400'
                  : 'bg-[#fdfbf7] border-stone-300'
              } ${isTreasure && treasureMeta ? treasureMeta.glow : ''}`}
              style={{
                backfaceVisibility: 'hidden',
                WebkitBackfaceVisibility: 'hidden',
                transform: 'rotateY(180deg)',
                zIndex: flipped ? 2 : 0,
              }}
            >
              {isTreasure && (
                <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-2xl z-20">
                  <div className="w-1/2 h-full bg-gradient-to-r from-transparent via-white/35 to-transparent animate-shimmer" />
                </div>
              )}

              {/* Classic Inner Frame */}
              <div
                className={`relative w-full h-full rounded-xl border ${
                  card.type === CardType.JOKER ? 'border-amber-400/40' : 'border-stone-300/80'
                } p-1.5 flex items-stretch overflow-hidden`}
              >
                {/* Top-Left Corner Index */}
                <div className={`flex flex-col items-center leading-none w-7 shrink-0 pt-0.5 font-serif ${inkClass}`}>
                  <span className="text-xl font-black tracking-tighter">
                    {card.rank === 'Joker' ? 'J' : card.rank}
                  </span>
                  <span className="text-base mt-0.5">{suitChar}</span>
                </div>

                {/* Center Pip / Court Art Area */}
                <div className="flex-1 py-1.5 px-0.5">{renderCardCenter()}</div>

                {/* Bottom-Right Mirrored Corner Index */}
                <div className={`flex flex-col items-center leading-none w-7 shrink-0 pt-0.5 rotate-180 font-serif ${inkClass}`}>
                  <span className="text-xl font-black tracking-tighter">
                    {card.rank === 'Joker' ? 'J' : card.rank}
                  </span>
                  <span className="text-base mt-0.5">{suitChar}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Step Pill for Number Cards */}
        {card.type === CardType.NUMBER && (
          <div className="mb-3 px-4 py-1.5 rounded-full bg-emerald-950/90 border border-emerald-500/60 text-emerald-200 text-xs font-bold flex items-center gap-1.5 shadow-lg">
            <Footprints size={14} className="text-emerald-400" />
            <span>數字牌點數：{card.value} 步</span>
          </div>
        )}

        {/* Treasure Acquisition Showcase Animation */}
        {isTreasure && treasureMeta && (
          <div className="animate-treasure-pop w-full relative rounded-2xl bg-stone-950/95 border border-amber-400/60 p-4 text-center shadow-2xl overflow-hidden">
            <div className="pointer-events-none absolute -top-16 left-1/2 -translate-x-1/2 w-56 h-56 rounded-full bg-[conic-gradient(from_0deg,transparent_0deg,rgba(251,191,36,0.2)_20deg,transparent_40deg,rgba(251,191,36,0.2)_60deg,transparent_80deg,rgba(251,191,36,0.2)_100deg,transparent_120deg)] animate-spin-slow" />
            <div className="relative z-10 flex flex-col items-center">
              <span
                className={`text-[10px] font-extrabold uppercase tracking-widest px-2.5 py-0.5 rounded-full bg-gradient-to-r ${treasureMeta.gradient} text-stone-950 mb-2 shadow`}
              >
                ✨ {treasureMeta.badge} ✨
              </span>
              <div className="mb-1.5">{treasureMeta.icon}</div>
              <h3 className="text-lg font-extrabold text-amber-200 mb-1">{treasureMeta.title}</h3>
              <p className="text-xs text-stone-300 mb-3 leading-relaxed">{treasureMeta.subtitle}</p>
              {!isBot && (
                <button
                  onClick={onDismiss}
                  className="px-6 py-2 rounded-full bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 text-stone-950 font-extrabold text-xs tracking-wider shadow-lg transition-transform hover:scale-105"
                >
                  收入背包
                </button>
              )}
            </div>
          </div>
        )}

        {/* Orchard Number Card Choice */}
        {!isTreasure && isOrchardChoice && !isBot && (
          <div className="animate-treasure-pop w-full rounded-2xl bg-stone-950/95 border border-emerald-500/60 p-4 text-center shadow-2xl">
            <div className="text-xs text-emerald-300 font-bold tracking-widest mb-1">
              🍎 身處豐收果園
            </div>
            <h3 className="text-base font-bold text-amber-100 mb-3">
              抽到數字 {card.value}！要摘果子還是移動？
            </h3>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                onClick={onChooseOrchardFruit}
                className="py-3 px-3 rounded-xl bg-gradient-to-b from-red-600 to-red-800 hover:from-red-500 hover:to-red-700 border-b-4 border-red-950 text-white font-bold text-xs flex flex-col items-center gap-1 shadow-lg transition-transform active:scale-95"
              >
                <Apple size={20} />
                <span>摘果子</span>
                <span className="text-[10px] text-red-100">
                  +{card.value}{orchardBonus > 0 ? ` (+${orchardBonus} 豐收)` : ''} 蘋果
                </span>
              </button>
              <button
                onClick={onChooseOrchardMove}
                className="py-3 px-3 rounded-xl bg-gradient-to-b from-emerald-600 to-emerald-800 hover:from-emerald-500 hover:to-emerald-700 border-b-4 border-emerald-950 text-white font-bold text-xs flex flex-col items-center gap-1 shadow-lg transition-transform active:scale-95"
              >
                <Footprints size={20} />
                <span>移動</span>
                <span className="text-[10px] text-emerald-100">移動 {card.value} 步</span>
              </button>
            </div>
          </div>
        )}

        {/* Normal Number Card Footer */}
        {!isTreasure && !isOrchardChoice && !isBot && (
          <button
            onClick={onDismiss}
            className="mt-1 px-6 py-2 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs tracking-wider shadow-lg transition-transform hover:scale-105"
          >
            開始移動 ({card.value} 步)
          </button>
        )}
      </div>
    </div>
  );
};
