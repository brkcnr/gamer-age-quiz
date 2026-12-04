# GamerAge.global

Oynadığın oyunlardan yaşını tahmin eden, **global** oyun kültürüne odaklı 10 ekranlık interaktif test.
(gamerbio.me/age-quiz mantığı, ama Japonya yerine dünya geneli oyun tarihi.)

- 1978 → 2026 arası **193 oyun**, tek tek ayrı kayıtlar (birleşik "FIFA 24/25" tarzı kart yok)
- 3x3 grid, 10 ekran, adaptif oyun seçimi
- TR / EN arayüz
- Sonuç ekranı: tahmini yaş, doğum yılı, kuşak arketipi, gerçek yaş karşılaştırması, PNG paylaşım kartı

## Geliştirme

```bash
npm install
npm run dev
```

## Statik build (GitHub Pages için)

```bash
npm run build   # çıktı: out/
```

`next.config.ts` içinde `output: "export"` açık; çıktı tamamen statiktir, sunucu gerekmez.

## GitHub Pages'e yayınlama

`.github/workflows/deploy.yml` hazır. Yapman gerekenler:

1. GitHub'da yeni bir repo oluştur ve bu projeyi push'la:
   ```bash
   git remote add origin https://github.com/<kullanici>/<repo>.git
   git branch -M main
   git push -u origin main
   ```
2. Repo → **Settings → Pages → Build and deployment → Source: GitHub Actions** seç.
3. `main` branch'ine her push'ta site otomatik yayınlanır.

Adresler:

- `<kullanici>.github.io` reposu ise → `https://<kullanici>.github.io/`
- Normal repo ise → `https://<kullanici>.github.io/<repo>/`

Workflow, proje repolarında `basePath`'i otomatik ayarlar (`NEXT_PUBLIC_BASE_PATH`).

## Kapak görselleri

Tüm kapaklar build zamanında doğrulanmış statik URL'lerdir (Wikipedia/Wikimedia + resmi mağaza ikonları).
API anahtarı gerekmez, tarayıcıya gizli anahtar sızmaz. IGDB/Twitch anahtarı kullanmak istersen
`src/data/games.ts` içindeki `coverUrl` alanlarını dolduran bir script ekleyip aynı şemayı koruyabilirsin.
