import { AgePredictionResult } from './ageEngine';
import { Locale, TRANSLATIONS } from './i18n';

export async function generateShareCardDataUrl(
  result: AgePredictionResult,
  locale: Locale,
  realAge?: number | null
): Promise<string> {
  const t = TRANSLATIONS[locale];
  const archetype = t.archetypes[result.eraArchetypeKey];

  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1350;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas not supported');

  // Background gradient
  const bgGrad = ctx.createLinearGradient(0, 0, 1080, 1350);
  bgGrad.addColorStop(0, '#09090b');
  bgGrad.addColorStop(0.5, '#111827');
  bgGrad.addColorStop(1, '#052e16');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, 1080, 1350);

  // Decorative glow circle
  const radial = ctx.createRadialGradient(540, 380, 20, 540, 380, 460);
  radial.addColorStop(0, 'rgba(16, 185, 129, 0.25)');
  radial.addColorStop(1, 'rgba(16, 185, 129, 0)');
  ctx.fillStyle = radial;
  ctx.fillRect(0, 0, 1080, 1350);

  // Outer Card Border
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
  ctx.lineWidth = 4;
  ctx.strokeRect(48, 48, 984, 1254);

  // Header Brand
  ctx.fillStyle = '#10B981';
  ctx.font = 'bold 28px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('GLOBAL GAMER AGE QUIZ', 540, 130);

  // Subtitle
  ctx.fillStyle = '#A1A1AA';
  ctx.font = '600 24px system-ui, -apple-system, sans-serif';
  ctx.fillText(t.resultHeader, 540, 210);

  // Giant Estimated Age
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 210px system-ui, -apple-system, sans-serif';
  ctx.fillText(`${result.estimatedAge}`, 540, 415);

  // Birth Year & Range pill
  ctx.fillStyle = '#34D399';
  ctx.font = 'bold 32px system-ui, -apple-system, sans-serif';
  const birthLine =
    locale === 'tr'
      ? `Tahmini Doğum Yılı: ${result.birthYear}  •  Aralık: ${result.ageRange[0]}-${result.ageRange[1]}`
      : `Est. Birth Year: ${result.birthYear}  •  Range: ${result.ageRange[0]}-${result.ageRange[1]}`;
  ctx.fillText(birthLine, 540, 485);

  if (realAge) {
    ctx.fillStyle = '#FBBF24';
    ctx.font = 'bold 28px system-ui, -apple-system, sans-serif';
    const realText =
      locale === 'tr' ? `Gerçek Yaşım: ${realAge}` : `My Actual Age: ${realAge}`;
    ctx.fillText(realText, 540, 535);
  }

  // Archetype Box
  ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
  ctx.fillRect(100, 580, 880, 170);
  ctx.strokeStyle = 'rgba(16, 185, 129, 0.4)';
  ctx.lineWidth = 2;
  ctx.strokeRect(100, 580, 880, 170);

  ctx.fillStyle = '#A7F3D0';
  ctx.font = 'bold 24px system-ui, -apple-system, sans-serif';
  ctx.fillText(t.archetypeTitle.toUpperCase(), 540, 635);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 34px system-ui, -apple-system, sans-serif';
  ctx.fillText(archetype.title, 540, 695);

  // Top Games Section
  ctx.fillStyle = '#E4E4E7';
  ctx.font = 'bold 28px system-ui, -apple-system, sans-serif';
  ctx.fillText(
    locale === 'tr'
      ? `SEÇİLEN EFSANE OYUNLAR (${result.selectedGames.length})`
      : `ICONIC GAMES PLAYED (${result.selectedGames.length})`,
    540,
    830
  );

  const sampleGames = result.selectedGames.slice(0, 12);
  ctx.font = '600 24px system-ui, -apple-system, sans-serif';
  ctx.fillStyle = '#D4D4D8';

  const startY = 890;
  const rowHeight = 52;
  sampleGames.forEach((g, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const x = col === 0 ? 310 : 770;
    const y = startY + row * rowHeight;
    const titleShort = g.title.length > 26 ? g.title.slice(0, 24) + '…' : g.title;
    ctx.fillText(`• ${titleShort} (${g.year})`, x, y);
  });

  // Footer
  ctx.fillStyle = '#71717A';
  ctx.font = '500 24px system-ui, -apple-system, sans-serif';
  ctx.fillText('Global Gamer Age Quiz • 1980–2026 Gaming DNA', 540, 1255);

  return canvas.toDataURL('image/png');
}
