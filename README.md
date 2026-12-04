# Global Gamer Age Quiz

**Your games give away your age.** A 10-screen adaptive quiz that guesses your age from the global games you've played — from 1978 arcades to 2026 blockbusters.

Built as a global alternative to region-locked (Japan-only) "game age" quizzes: the catalog is worldwide, with no region-specific titles.

- **193 individual games** (1978 → 2026), one game per card — no combined entries like "FIFA 24/25"
- 3×3 grid, 10 screens, picks adapt the next round (era anchoring → narrowing → tie-breakers)
- Turkish + English UI
- Result screen: estimated age, birth year, age range, confidence, generation archetype, real-age comparison, and a downloadable PNG share card
- Fully static (Next.js `output: "export"`), no backend or API keys required

## Tech stack

Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS · canvas-confetti

## Local development

```bash
npm install
npm run dev
```

## Static build

```bash
npm run build   # outputs to out/
```

## Deployment (GitHub Pages)

`.github/workflows/deploy.yml` builds and publishes the site on every push to `main`.

One-time setup:

1. **Settings → Pages → Build and deployment → Source: GitHub Actions**
2. Push to `main` — the site is published automatically.

URLs:

- User/organization site (`<user>.github.io`) → `https://<user>.github.io/`
- Project site → `https://<user>.github.io/<repo>/`

The workflow sets `NEXT_PUBLIC_BASE_PATH` automatically for project sites.

## Cover art

Every cover is a statically verified URL (Wikipedia/Wikimedia box art plus official store icons), checked to return HTTP 200 at build time. No runtime API calls and no secrets in the browser. To swap in IGDB later, fill the `coverUrl` field in `src/data/games.ts` from a build-time script — the schema stays the same.

## How the age engine works

`src/lib/ageEngine.ts`:

1. Round 1 shows anchor games spread across every era to detect the generation fast.
2. Later rounds weight each picked game by how era-specific it is, giving extra weight to a player's earliest formative games (an older gamer still plays new releases; a teenager almost never played 1990s DOS classics).
3. The estimate narrows each round, with boundary probes slightly older/younger than the current guess.
4. The final age blends the weighted mean with the 25th percentile of picked games' peak years, then maps the result to a generation archetype.

## License

MIT
