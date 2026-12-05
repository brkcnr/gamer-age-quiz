'use client';

import React, { useState, useMemo, useEffect } from 'react';
import confetti from 'canvas-confetti';
import {
  Gamepad2,
  Sparkles,
  ArrowRight,
  RotateCcw,
  Share2,
  Download,
  Globe,
  CheckCircle2,
  Trophy,
  History,
  HelpCircle,
  X,
} from 'lucide-react';
import { GameItem } from '../data/games';
import {
  TOTAL_ROUNDS,
  createSessionSeed,
  getNextRoundGames,
  calculateFinalGameAge,
  AgePredictionResult,
} from '../lib/ageEngine';
import { Locale, TRANSLATIONS } from '../lib/i18n';
import { GameCard } from './GameCard';
import { generateShareCardDataUrl } from '../lib/shareCanvas';

type QuizStage = 'intro' | 'playing' | 'result';

export function QuizApp() {
  const [locale, setLocale] = useState<Locale>('tr');
  const [stage, setStage] = useState<QuizStage>('intro');
  const [roundIndex, setRoundIndex] = useState<number>(0);
  const [currentRoundGames, setCurrentRoundGames] = useState<GameItem[]>([]);
  const [pickedIds, setPickedIds] = useState<Set<string>>(new Set());
  const [shownIds, setShownIds] = useState<Set<string>>(new Set());
  const [sessionSeed, setSessionSeed] = useState<number>(1);
  const [howToPlayOpen, setHowToPlayOpen] = useState<boolean>(false);

  // Result state
  const [prediction, setPrediction] = useState<AgePredictionResult | null>(null);
  const [realAgeInput, setRealAgeInput] = useState<string>('');
  const [submittedRealAge, setSubmittedRealAge] = useState<number | null>(null);
  const [copiedNotice, setCopiedNotice] = useState<boolean>(false);
  const [shareImageModalUrl, setShareImageModalUrl] = useState<string | null>(null);

  const t = TRANSLATIONS[locale];

  // Start Quiz
  const handleStartQuiz = () => {
    const emptyPicked = new Set<string>();
    const emptyShown = new Set<string>();
    // A fresh seed per playthrough means every run draws a different set of
    // games out of the full 193-game pool, instead of the same 90 every time.
    const seed = createSessionSeed();
    const firstBatch = getNextRoundGames(0, emptyPicked, emptyShown, seed);

    const nextShown = new Set<string>();
    firstBatch.forEach((g) => nextShown.add(g.id));

    setSessionSeed(seed);
    setPickedIds(emptyPicked);
    setShownIds(nextShown);
    setCurrentRoundGames(firstBatch);
    setRoundIndex(0);
    setPrediction(null);
    setSubmittedRealAge(null);
    setRealAgeInput('');
    setStage('playing');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Toggle game selection
  const handleToggleGame = (id: string) => {
    setPickedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  // How many games are picked on the current screen
  const currentScreenPickedCount = useMemo(() => {
    return currentRoundGames.filter((g) => pickedIds.has(g.id)).length;
  }, [currentRoundGames, pickedIds]);

  // Proceed to next screen or finish
  const handleNextRound = () => {
    const nextRound = roundIndex + 1;
    if (nextRound >= TOTAL_ROUNDS) {
      const finalRes = calculateFinalGameAge(pickedIds, shownIds);
      setPrediction(finalRes);
      setStage('result');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      try {
        confetti({
          particleCount: 70,
          spread: 65,
          origin: { y: 0.6 },
        });
      } catch {
        // ignore confetti error in headless environments
      }
      return;
    }

    const nextBatch = getNextRoundGames(nextRound, pickedIds, shownIds, sessionSeed);
    const updatedShown = new Set(shownIds);
    nextBatch.forEach((g) => updatedShown.add(g.id));

    setShownIds(updatedShown);
    setCurrentRoundGames(nextBatch);
    setRoundIndex(nextRound);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Compare with real age
  const handleCompareAge = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseInt(realAgeInput, 10);
    if (!isNaN(parsed) && parsed >= 8 && parsed <= 90) {
      setSubmittedRealAge(parsed);
    }
  };

  // Share text to clipboard
  const handleCopyShare = async () => {
    if (!prediction) return;
    const archetype = t.archetypes[prediction.eraArchetypeKey].title;
    const topGames = prediction.selectedGames
      .slice(0, 5)
      .map((g) => g.title)
      .join(', ');

    const text =
      locale === 'tr'
        ? `🎮 Global Oyuncu Yaşı Testi Sonucum: ${prediction.estimatedAge} Yaş! (Tahmini Doğum: ${prediction.birthYear})\n🕹️ Kuşak: ${archetype}\n🔥 Oynadığım Efsaneler: ${topGames || 'Yok'}`
        : `🎮 My Global Gamer Age: ${prediction.estimatedAge}! (Est. Birth Year: ${prediction.birthYear})\n🕹️ Generation: ${archetype}\n🔥 Classics Played: ${topGames || 'None'}`;

    try {
      await navigator.clipboard.writeText(text);
      setCopiedNotice(true);
      setTimeout(() => setCopiedNotice(false), 2800);
    } catch {
      // Fallback
    }
  };

  // Generate PNG Share Card
  const handleDownloadCard = async () => {
    if (!prediction) return;
    const dataUrl = await generateShareCardDataUrl(prediction, locale, submittedRealAge);
    setShareImageModalUrl(dataUrl);

    const link = document.createElement('a');
    link.download = `gamer-age-${prediction.estimatedAge}.png`;
    link.href = dataUrl;
    link.click();
  };

  // Render Feedback Comparison Message
  const renderAgeComparisonFeedback = () => {
    if (!prediction || submittedRealAge === null) return null;
    const diff = prediction.estimatedAge - submittedRealAge;
    const absDiff = Math.abs(diff);

    if (absDiff === 0) {
      return t.feedbackSpotOn;
    }
    if (absDiff <= 2) {
      return t.feedbackClose.replace('{diff}', String(absDiff));
    }
    if (diff > 0) {
      return t.feedbackOlderSoul.replace('{diff}', String(absDiff));
    }
    return t.feedbackYoungerSoul.replace('{diff}', String(absDiff));
  };

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 flex flex-col selection:bg-emerald-500 selection:text-zinc-950">
      {/* Ambient Background Glow */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden z-0">
        <div className="absolute -top-40 left-1/2 -translate-x-1/2 h-96 w-[42rem] rounded-full bg-emerald-500/10 blur-[120px]" />
        <div className="absolute top-1/2 -right-32 h-80 w-80 rounded-full bg-indigo-500/10 blur-[120px]" />
      </div>

      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-zinc-950/80 backdrop-blur-xl">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-3">
          <button
            type="button"
            onClick={() => setStage('intro')}
            className="flex items-center gap-2.5 text-left group cursor-pointer"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 group-hover:bg-emerald-500 group-hover:text-zinc-950 transition-colors">
              <Gamepad2 className="h-5 w-5" />
            </div>
            <div>
              <span className="font-bold tracking-tight text-white text-sm sm:text-base">
                GamerAge<span className="text-emerald-400">.global</span>
              </span>
              <span className="hidden sm:inline-block ml-2 rounded-full bg-white/5 px-2 py-0.5 text-[10px] font-medium text-zinc-400 border border-white/10">
                1980–2026
              </span>
            </div>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setHowToPlayOpen(true)}
              className="flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-2.5 py-1.5 text-xs font-medium text-zinc-300 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
              title={t.howToPlayTitle}
            >
              <HelpCircle className="h-3.5 w-3.5 text-emerald-400" />
              <span className="hidden sm:inline">{t.howToPlayTitle}</span>
            </button>

            {/* Language Switcher */}
            <div className="flex items-center rounded-xl border border-white/10 bg-zinc-900 p-0.5 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setLocale('tr')}
                className={`rounded-lg px-2.5 py-1 transition-colors cursor-pointer ${
                  locale === 'tr'
                    ? 'bg-emerald-500 text-zinc-950'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                TR
              </button>
              <button
                type="button"
                onClick={() => setLocale('en')}
                className={`rounded-lg px-2.5 py-1 transition-colors cursor-pointer ${
                  locale === 'en'
                    ? 'bg-emerald-500 text-zinc-950'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                EN
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="relative z-10 mx-auto w-full max-w-4xl flex-1 px-4 py-6 sm:py-10">
        {/* ========================================== */}
        {/* STAGE 1: INTRO SCREEN                      */}
        {/* ========================================== */}
        {stage === 'intro' && (
          <div className="flex flex-col items-center text-center py-6 sm:py-12">
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-1.5 text-xs font-semibold text-emerald-300 mb-6">
              <Globe className="h-3.5 w-3.5" />
              <span>{t.badge}</span>
            </div>

            <h1 className="text-4xl sm:text-6xl font-black tracking-tight text-white max-w-2xl leading-[1.1]">
              {t.heroTitle1}{' '}
              <span className="block mt-1 bg-gradient-to-r from-emerald-400 via-teal-300 to-cyan-400 bg-clip-text text-transparent italic">
                {t.heroTitle2}
              </span>
            </h1>

            <p className="mt-5 max-w-xl text-sm sm:text-base text-zinc-400 leading-relaxed">
              {t.heroSub}
            </p>

            <button
              type="button"
              onClick={handleStartQuiz}
              className="mt-8 group relative inline-flex items-center gap-3 rounded-2xl bg-emerald-500 px-8 py-4 text-base sm:text-lg font-extrabold text-zinc-950 shadow-[0_0_40px_-5px_rgba(16,185,129,0.6)] hover:bg-emerald-400 hover:scale-[1.02] active:scale-[0.99] transition-all cursor-pointer"
            >
              <span>{t.startBtn}</span>
              <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-1" />
            </button>

            {/* How to Play Steps Card */}
            <div className="mt-14 w-full max-w-2xl rounded-3xl border border-white/10 bg-zinc-900/60 p-6 sm:p-8 text-left backdrop-blur-md">
              <h2 className="text-lg font-bold text-white flex items-center gap-2 mb-5">
                <Sparkles className="h-5 w-5 text-emerald-400" />
                {t.howToPlayTitle}
              </h2>
              <ol className="grid gap-4 sm:grid-cols-2 text-xs sm:text-sm text-zinc-300">
                <li className="flex gap-3 rounded-2xl bg-white/5 p-3.5 border border-white/5">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-300 font-bold text-xs">
                    1
                  </span>
                  <span>{t.step1}</span>
                </li>
                <li className="flex gap-3 rounded-2xl bg-white/5 p-3.5 border border-white/5">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-300 font-bold text-xs">
                    2
                  </span>
                  <span>{t.step2}</span>
                </li>
                <li className="flex gap-3 rounded-2xl bg-white/5 p-3.5 border border-white/5">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-300 font-bold text-xs">
                    3
                  </span>
                  <span>{t.step3}</span>
                </li>
                <li className="flex gap-3 rounded-2xl bg-white/5 p-3.5 border border-white/5">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-300 font-bold text-xs">
                    4
                  </span>
                  <span>{t.step4}</span>
                </li>
              </ol>
            </div>
          </div>
        )}

        {/* ========================================== */}
        {/* STAGE 2: 10-ROUND ADAPTIVE 3x3 GRID        */}
        {/* ========================================== */}
        {stage === 'playing' && (
          <div className="flex flex-col pb-24">
            {/* Progress Header */}
            <div className="mb-5 flex flex-col gap-3">
              <div className="flex items-center justify-between text-xs sm:text-sm">
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center rounded-lg bg-emerald-500/15 border border-emerald-500/30 px-2.5 py-1 font-bold text-emerald-300">
                    {t.screenLabel} {roundIndex + 1} / {TOTAL_ROUNDS}
                  </span>
                  <span className="text-zinc-400 hidden sm:inline">• {t.tapPlayedPrompt}</span>
                </div>

                <div className="flex items-center gap-1.5 text-zinc-300 font-medium">
                  <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                  <span>
                    {t.selectedCountLabel}: <strong className="text-white">{pickedIds.size}</strong>
                  </span>
                </div>
              </div>

              {/* 10-Step Progress Bar */}
              <div className="grid grid-cols-10 gap-1.5">
                {Array.from({ length: TOTAL_ROUNDS }).map((_, i) => (
                  <div
                    key={i}
                    className={`h-1.5 rounded-full transition-all duration-300 ${
                      i < roundIndex
                        ? 'bg-emerald-500'
                        : i === roundIndex
                        ? 'bg-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.8)]'
                        : 'bg-white/10'
                    }`}
                  />
                ))}
              </div>
              <p className="text-xs text-zinc-400 sm:hidden">{t.tapPlayedPrompt}</p>
            </div>

            {/* 3x3 Game Grid */}
            <div className="grid grid-cols-3 gap-2.5 sm:gap-4">
              {currentRoundGames.map((game) => (
                <GameCard
                  key={game.id}
                  game={game}
                  selected={pickedIds.has(game.id)}
                  onToggle={handleToggleGame}
                  selectedLabel={t.selectedTag}
                />
              ))}
            </div>

            {/* Sticky Bottom Action Bar */}
            <div className="fixed bottom-0 left-0 right-0 z-30 border-t border-white/10 bg-zinc-950/90 backdrop-blur-xl px-4 py-3.5">
              <div className="mx-auto flex max-w-4xl items-center justify-between gap-4">
                <div className="text-xs sm:text-sm text-zinc-400">
                  {currentScreenPickedCount > 0 ? (
                    <span className="text-emerald-400 font-semibold">
                      +{currentScreenPickedCount} {locale === 'tr' ? 'oyun seçildi' : 'picked on this screen'}
                    </span>
                  ) : (
                    <span>
                      {locale === 'tr'
                        ? 'Oynadığın varsa dokun, yoksa devam et'
                        : 'Tap games you played, or continue'}
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  onClick={handleNextRound}
                  className={`inline-flex items-center gap-2 rounded-xl px-6 py-3 text-sm sm:text-base font-bold transition-all cursor-pointer ${
                    roundIndex + 1 === TOTAL_ROUNDS
                      ? 'bg-gradient-to-r from-emerald-400 to-teal-400 text-zinc-950 shadow-[0_0_25px_-5px_rgba(16,185,129,0.7)]'
                      : currentScreenPickedCount > 0
                      ? 'bg-emerald-500 text-zinc-950 hover:bg-emerald-400'
                      : 'bg-white/10 text-white hover:bg-white/20 border border-white/15'
                  }`}
                >
                  <span>
                    {roundIndex + 1 === TOTAL_ROUNDS
                      ? t.finishQuizBtn
                      : currentScreenPickedCount > 0
                      ? t.nextScreenBtn
                      : t.skipScreenBtn}
                  </span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ========================================== */}
        {/* STAGE 3: RESULT & SHARE SCREEN             */}
        {/* ========================================== */}
        {stage === 'result' && prediction && (
          <div className="flex flex-col items-center space-y-6 pb-12">
            {/* Hero Result Card */}
            <div className="relative w-full overflow-hidden rounded-3xl border border-emerald-500/30 bg-gradient-to-b from-zinc-900 via-zinc-900/95 to-emerald-950/30 p-6 sm:p-10 text-center shadow-2xl">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 px-3 py-1 text-xs font-bold tracking-wider text-emerald-300 uppercase">
                <Trophy className="h-3.5 w-3.5" />
                {t.resultHeader}
              </div>

              <div className="mt-4 flex items-baseline justify-center gap-2">
                <span className="text-7xl sm:text-8xl font-black tracking-tighter text-white drop-shadow-[0_0_35px_rgba(16,185,129,0.35)]">
                  {prediction.estimatedAge}
                </span>
                <span className="text-xl sm:text-2xl font-bold text-emerald-400">
                  {t.yearsOld}
                </span>
              </div>

              {/* Sub-metrics */}
              <div className="mt-6 grid grid-cols-3 gap-2 sm:gap-4 max-w-lg mx-auto">
                <div className="rounded-2xl bg-black/40 border border-white/10 p-3">
                  <div className="text-[11px] text-zinc-400">{t.birthYearEst}</div>
                  <div className="mt-0.5 text-lg sm:text-xl font-extrabold text-white">
                    {prediction.birthYear}
                  </div>
                </div>
                <div className="rounded-2xl bg-black/40 border border-white/10 p-3">
                  <div className="text-[11px] text-zinc-400">{t.ageRangeEst}</div>
                  <div className="mt-0.5 text-lg sm:text-xl font-extrabold text-emerald-300">
                    {prediction.ageRange[0]}–{prediction.ageRange[1]}
                  </div>
                </div>
                <div className="rounded-2xl bg-black/40 border border-white/10 p-3">
                  <div className="text-[11px] text-zinc-400">{t.confidenceLabel}</div>
                  <div className="mt-0.5 text-lg sm:text-xl font-extrabold text-cyan-300">
                    %{prediction.confidence}
                  </div>
                </div>
              </div>

              {/* Generation Archetype Box */}
              <div className="mt-7 rounded-2xl border border-emerald-500/25 bg-emerald-950/30 p-5 text-left max-w-2xl mx-auto">
                <div className="text-xs font-bold uppercase tracking-wider text-emerald-400">
                  {t.archetypeTitle}
                </div>
                <h2 className="mt-1 text-lg sm:text-xl font-extrabold text-white">
                  {t.archetypes[prediction.eraArchetypeKey].title}
                </h2>
                <p className="mt-2 text-xs sm:text-sm text-zinc-300 leading-relaxed">
                  {t.archetypes[prediction.eraArchetypeKey].desc}
                </p>
              </div>

              {/* Share Buttons */}
              <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={handleCopyShare}
                  className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-5 py-3 text-sm font-bold text-zinc-950 hover:bg-emerald-400 transition-all cursor-pointer"
                >
                  <Share2 className="h-4 w-4" />
                  <span>{copiedNotice ? t.copiedToast : t.shareCardBtn}</span>
                </button>

                <button
                  type="button"
                  onClick={handleDownloadCard}
                  className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/10 px-5 py-3 text-sm font-bold text-white hover:bg-white/15 transition-all cursor-pointer"
                >
                  <Download className="h-4 w-4 text-emerald-400" />
                  <span>{t.downloadImageBtn}</span>
                </button>

                <button
                  type="button"
                  onClick={handleStartQuiz}
                  className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-zinc-900 px-4 py-3 text-sm font-semibold text-zinc-300 hover:text-white hover:bg-zinc-800 transition-all cursor-pointer"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span>{t.playAgainBtn}</span>
                </button>
              </div>
            </div>

            {/* Real Age Calibration Card */}
            <div className="w-full rounded-3xl border border-white/10 bg-zinc-900/70 p-6 sm:p-8">
              <h3 className="text-base sm:text-lg font-bold text-white">{t.feedbackTitle}</h3>
              <p className="mt-1 text-xs sm:text-sm text-zinc-400">{t.feedbackSub}</p>

              <form onSubmit={handleCompareAge} className="mt-4 flex items-center gap-3 max-w-sm">
                <input
                  type="number"
                  min={8}
                  max={90}
                  value={realAgeInput}
                  onChange={(e) => setRealAgeInput(e.target.value)}
                  placeholder={locale === 'tr' ? 'Örn: 28' : 'e.g. 28'}
                  className="w-32 rounded-xl border border-white/15 bg-zinc-950 px-4 py-2.5 text-sm font-bold text-white placeholder:text-zinc-600 focus:border-emerald-400 focus:outline-none"
                />
                <button
                  type="submit"
                  className="rounded-xl bg-white/10 border border-white/15 px-5 py-2.5 text-sm font-bold text-white hover:bg-emerald-500 hover:text-zinc-950 hover:border-emerald-500 transition-colors cursor-pointer"
                >
                  {t.feedbackBtn}
                </button>
              </form>

              {submittedRealAge !== null && (
                <div className="mt-4 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm font-medium text-emerald-200">
                  {renderAgeComparisonFeedback()}
                </div>
              )}
            </div>

            {/* Era Breakdown & Highlights */}
            <div className="grid w-full gap-6 sm:grid-cols-2">
              {/* Era Distribution Bars */}
              <div className="rounded-3xl border border-white/10 bg-zinc-900/70 p-6">
                <h3 className="text-sm font-bold uppercase tracking-wider text-zinc-400 flex items-center gap-2 mb-4">
                  <History className="h-4 w-4 text-emerald-400" />
                  {t.eraBreakdownTitle}
                </h3>
                <div className="space-y-3.5">
                  {prediction.eraDistribution.map((bucket) => (
                    <div key={bucket.label}>
                      <div className="flex justify-between text-xs font-semibold mb-1">
                        <span className="text-zinc-300">{bucket.label}</span>
                        <span className="text-emerald-400">%{bucket.percentage}</span>
                      </div>
                      <div className="h-2.5 w-full overflow-hidden rounded-full bg-zinc-800">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-400 transition-all duration-500"
                          style={{ width: `${bucket.percentage}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Oldest & Newest Game Stats */}
              <div className="rounded-3xl border border-white/10 bg-zinc-900/70 p-6 flex flex-col justify-between gap-4">
                <div className="flex items-center justify-between border-b border-white/10 pb-3">
                  <span className="text-xs text-zinc-400">{t.statsPlayed}</span>
                  <span className="text-lg font-extrabold text-white">
                    {prediction.selectedGames.length} / {TOTAL_ROUNDS * 9}
                  </span>
                </div>
                <div className="flex items-center justify-between border-b border-white/10 pb-3">
                  <span className="text-xs text-zinc-400">{t.statsOldest}</span>
                  <span className="text-sm font-bold text-amber-300 text-right">
                    {prediction.oldestGame
                      ? `${prediction.oldestGame.title} (${prediction.oldestGame.year})`
                      : '-'}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-xs text-zinc-400">{t.statsNewest}</span>
                  <span className="text-sm font-bold text-cyan-300 text-right">
                    {prediction.newestGame
                      ? `${prediction.newestGame.title} (${prediction.newestGame.year})`
                      : '-'}
                  </span>
                </div>
              </div>
            </div>

            {/* Picked Games Badges */}
            {prediction.selectedGames.length > 0 && (
              <div className="w-full rounded-3xl border border-white/10 bg-zinc-900/70 p-6">
                <h3 className="text-sm font-bold uppercase tracking-wider text-zinc-400 mb-4">
                  {t.pickedGamesListTitle} ({prediction.selectedGames.length})
                </h3>
                <div className="flex flex-wrap gap-2">
                  {prediction.selectedGames
                    .sort((a, b) => a.year - b.year)
                    .map((g) => (
                      <span
                        key={g.id}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-medium text-zinc-200"
                      >
                        <span>{g.title}</span>
                        <span className="text-[10px] font-mono text-emerald-400">({g.year})</span>
                      </span>
                    ))}
                </div>
              </div>
            )}
          </div>
        )}
      </main>

      {/* How To Play Modal */}
      {howToPlayOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="relative w-full max-w-lg rounded-3xl border border-white/15 bg-zinc-900 p-6 shadow-2xl">
            <button
              type="button"
              onClick={() => setHowToPlayOpen(false)}
              className="absolute top-4 right-4 rounded-full bg-white/10 p-2 text-zinc-400 hover:text-white cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
            <h3 className="text-lg font-bold text-white mb-4">{t.howToPlayTitle}</h3>
            <ol className="space-y-3 text-sm text-zinc-300 list-decimal list-inside">
              <li>{t.step1}</li>
              <li>{t.step2}</li>
              <li>{t.step3}</li>
              <li>{t.step4}</li>
            </ol>
          </div>
        </div>
      )}

      {/* Share Image Preview Modal */}
      {shareImageModalUrl && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
          <div className="relative flex flex-col items-center max-w-md w-full rounded-3xl border border-white/15 bg-zinc-900 p-5 shadow-2xl">
            <button
              type="button"
              onClick={() => setShareImageModalUrl(null)}
              className="absolute top-3 right-3 rounded-full bg-white/10 p-2 text-zinc-300 hover:text-white cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
            <h4 className="text-sm font-bold text-zinc-200 mb-3">
              {locale === 'tr' ? 'Paylaşım Kartın Hazır!' : 'Your Share Card is Ready!'}
            </h4>
            <img
              src={shareImageModalUrl}
              alt="Gamer Age Result Card"
              className="w-full max-h-[65vh] object-contain rounded-2xl border border-white/10"
            />
          </div>
        </div>
      )}
    </div>
  );
}
