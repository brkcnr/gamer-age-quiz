'use client';

import React, { useState } from 'react';
import { GameItem } from '../data/games';
import { Check, Gamepad2 } from 'lucide-react';

interface GameCardProps {
  game: GameItem;
  selected: boolean;
  onToggle: (id: string) => void;
  selectedLabel: string;
}

export function GameCard({ game, selected, onToggle, selectedLabel }: GameCardProps) {
  const [imgError, setImgError] = useState(false);
  const coverUrl = game.coverUrl;

  return (
    <button
      type="button"
      onClick={() => onToggle(game.id)}
      aria-pressed={selected}
      className={`group relative flex flex-col overflow-hidden rounded-2xl border text-left transition-all duration-200 select-none cursor-pointer focus:outline-none ${
        selected
          ? 'border-emerald-400 bg-emerald-950/40 ring-2 ring-emerald-400/80 shadow-[0_0_25px_-5px_rgba(16,185,129,0.5)] scale-[0.98]'
          : 'border-white/10 bg-zinc-900/80 hover:border-white/25 hover:bg-zinc-800/80 hover:-translate-y-0.5'
      }`}
    >
      {/* Visual Cover Banner */}
      <div
        className="relative aspect-[16/10] w-full overflow-hidden flex items-center justify-center"
        style={{
          background: `radial-gradient(circle at 30% 20%, ${game.accentColor}dd, #09090b 85%)`,
        }}
      >
        {coverUrl && !imgError ? (
          <img
            src={coverUrl}
            alt={game.title}
            loading="lazy"
            onError={() => setImgError(true)}
            className={`h-full w-full transition-transform duration-300 ${
              game.coverFit === 'contain' ? 'object-contain p-4 sm:p-5' : 'object-cover'
            } ${
              selected ? 'scale-105 brightness-110' : 'group-hover:scale-105 opacity-90 group-hover:opacity-100'
            }`}
          />
        ) : (
          <div className="flex flex-col items-center justify-center p-3 text-center">
            <Gamepad2 className="w-8 h-8 text-white/40 mb-1.5" />
            <span className="text-xs font-bold tracking-wider uppercase text-white/90 line-clamp-2 drop-shadow">
              {game.title}
            </span>
          </div>
        )}

        {/* Gradient overlay for legibility */}
        <div className="absolute inset-0 bg-gradient-to-t from-zinc-950 via-zinc-950/30 to-transparent" />

        {/* Year pill top-left */}
        <span className="absolute top-2 left-2 rounded-md bg-black/75 backdrop-blur-md px-2 py-0.5 text-[11px] font-mono font-semibold text-zinc-200 border border-white/10">
          {game.year}
        </span>

        {/* Check indicator top-right */}
        <div
          className={`absolute top-2 right-2 flex items-center justify-center rounded-full transition-all duration-200 ${
            selected
              ? 'bg-emerald-500 text-zinc-950 px-2 py-0.5 shadow-lg scale-100'
              : 'h-6 w-6 bg-black/60 text-white/40 border border-white/15 group-hover:border-white/40'
          }`}
        >
          {selected ? (
            <span className="flex items-center gap-1 text-[10px] font-extrabold tracking-wider">
              <Check className="w-3 h-3 stroke-[3]" />
              {selectedLabel}
            </span>
          ) : (
            <Check className="w-3.5 h-3.5 opacity-0 group-hover:opacity-60 transition-opacity" />
          )}
        </div>
      </div>

      {/* Game Info Footer */}
      <div className="flex flex-1 flex-col justify-between p-2.5 sm:p-3">
        <h3
          className={`font-semibold text-xs sm:text-sm leading-snug line-clamp-2 transition-colors ${
            selected ? 'text-emerald-300' : 'text-zinc-100 group-hover:text-white'
          }`}
        >
          {game.title}
        </h3>
        <div className="mt-1.5 flex items-center justify-between gap-1 text-[10px] sm:text-[11px] text-zinc-400">
          <span className="truncate">{game.platform}</span>
          <span className="shrink-0 rounded bg-white/5 px-1.5 py-0.5 text-zinc-300">{game.genre}</span>
        </div>
      </div>
    </button>
  );
}
