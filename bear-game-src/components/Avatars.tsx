import React from 'react';

export const ElderAvatar: React.FC<{ className?: string }> = ({ className = 'w-full h-full' }) => (
  <svg viewBox="0 0 100 100" className={`${className} drop-shadow-md overflow-visible`}>
    {/* Studio Background */}
    <circle cx="50" cy="50" r="48" fill="#fef3c7" />
    {/* Light Blue Shirt & Cream Artist Apron */}
    <path d="M20 96 L30 62 L70 62 L80 96 Z" fill="#60a5fa" stroke="#1e3a8a" strokeWidth="2" />
    <path d="M33 64 L67 64 L71 96 L29 96 Z" fill="#fefce8" stroke="#ca8a04" strokeWidth="2" />
    <path d="M36 64 L36 74 M64 64 L64 74" stroke="#ca8a04" strokeWidth="3" strokeLinecap="round" />
    {/* White Hair */}
    <path d="M26 42 Q26 16 50 16 Q74 16 74 42 Q76 32 68 26 Q50 22 32 26 Q24 32 26 42 Z" fill="#f8fafc" stroke="#94a3b8" strokeWidth="1.5" />
    {/* Face */}
    <circle cx="50" cy="44" r="19" fill="#fed7aa" stroke="#9a3412" strokeWidth="1.5" />
    {/* Thick White Eyebrows */}
    <path d="M36 37 Q42 34 46 37" fill="none" stroke="#f8fafc" strokeWidth="3.5" strokeLinecap="round" />
    <path d="M54 37 Q58 34 64 37" fill="none" stroke="#f8fafc" strokeWidth="3.5" strokeLinecap="round" />
    {/* Round Black-Rimmed Glasses (Signature Miyazaki) */}
    <circle cx="42" cy="43" r="6.5" fill="#ffffff" fillOpacity="0.35" stroke="#1e293b" strokeWidth="2.5" />
    <circle cx="58" cy="43" r="6.5" fill="#ffffff" fillOpacity="0.35" stroke="#1e293b" strokeWidth="2.5" />
    <line x1="48.5" y1="43" x2="51.5" y2="43" stroke="#1e293b" strokeWidth="2.5" />
    {/* Warm Eyes */}
    <circle cx="42" cy="43" r="2" fill="#1e293b" />
    <circle cx="58" cy="43" r="2" fill="#1e293b" />
    {/* Thick White Mustache & Beard */}
    <path d="M32 49 Q41 47 50 51 Q59 47 68 49 Q69 64 50 68 Q31 64 32 49 Z" fill="#f8fafc" stroke="#94a3b8" strokeWidth="1.5" />
    <path d="M45 56 Q50 59 55 56" fill="none" stroke="#9a3412" strokeWidth="1.5" strokeLinecap="round" />
    {/* Sketch Pencil */}
    <path d="M72 78 L86 58" stroke="#f59e0b" strokeWidth="4" strokeLinecap="round" />
    <path d="M86 58 L89 54" stroke="#1e293b" strokeWidth="2.5" strokeLinecap="round" />
  </svg>
);

const PORTRAIT_MAP: Record<string, string> = {
  p1: './portraits/redhood.jpg',
  p2: './portraits/tycoon.jpg',
  p3: './portraits/minister.jpg',
  p4: './portraits/hunter.jpg',
  b1: './portraits/bear.jpg',
  b2: './portraits/bear-boss.jpg',
};

export const BearAvatar: React.FC<{ isBoss?: boolean; className?: string }> = ({
  isBoss = false,
  className = 'w-full h-full',
}) => (
  <img
    src={isBoss ? './portraits/bear-boss.jpg' : './portraits/bear.jpg'}
    alt={isBoss ? '狂暴大壞熊' : '大壞熊'}
    className={`${className} rounded-full object-cover object-top`}
  />
);

export const CharacterAvatar: React.FC<{ id: string; className?: string }> = ({
  id,
  className = 'w-full h-full',
}) => {
  const src = PORTRAIT_MAP[id];
  if (src) {
    return (
      <img
        src={src}
        alt={id}
        className={`${className} rounded-full object-cover object-top`}
      />
    );
  }
  return <ElderAvatar className={className} />;
};
