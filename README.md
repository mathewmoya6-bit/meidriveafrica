# MEI DRIVE AFRICA — Mobile App Package

This package turns your site into **two** kinds of mobile app:

1. **PWA (installable web app)** — works today, no app store needed.
2. **Native Android/iOS app** — via Capacitor, for the Play Store / App Store.

## What's in here

```
mei-drive-africa/
├── index.html            ← your site, with PWA tags wired up
├── manifest.json         ← PWA manifest (name, icons, colors)
├── service-worker.js     ← offline caching (skips Supabase/API/payment calls)
├── icons/                ← generated app icons (192, 512, maskable, apple-touch)
├── www/                  ← copy of the above, this is what Capacitor wraps
├── package.json          ← Capacitor dependencies
├── capacitor.config.json ← native app config
└── README.md             ← this file
```

**Important — one missing file:** your `index.html` loads `<script src="supabase.js">`.
That file wasn't in what you pasted me, so copy your real `supabase.js` into
the root folder **and** into `www/` before deploying, or the app will show
"Configuration Error" on load.

---

## Part 1 — PWA (do this first, it's quick)

1. Upload the whole folder (`index.html`, `manifest.json`, `service-worker.js`,
   `icons/`, plus your `supabase.js`) to your web host, keeping the same
   folder structure (icons must stay at `/icons/...`).
2. Visit the site on a phone. On Android/Chrome you'll see the "Install App"
   banner already built into your page. On iPhone/Safari: Share → **Add to
   Home Screen**.
3. Once installed it opens full-screen (no browser bar), has your icon on the
   home screen, and the service worker caches the app shell so it loads
   instantly and works even with a flaky connection. Live data (courses,
   quiz questions, auth, M-Pesa payments) still needs internet — only the
   static shell is cached.

That's it — no app store review, no build step, updates go live the moment
you re-upload `index.html`.

---

## Part 2 — Native app (Play Store / App Store) via Capacitor

This wraps your existing site in a real native app shell. You'll need
Node.js installed locally (this can't be built inside this chat — Android
Studio / Xcode aren't available here).

### One-time setup

```bash
cd mei-drive-africa
npm install
npx cap init "MEI DRIVE AFRICA" "africa.meidrive.app" --web-dir=www
```
(`cap init` will detect `capacitor.config.json` already exists — that's fine,
say yes to reuse it.)

### Add Android and/or iOS

```bash
npm install @capacitor/android @capacitor/ios
npx cap add android   # requires Android Studio installed
npx cap add ios        # requires Xcode, macOS only
```

### Every time you change your site

```bash
npx cap sync
```
This copies the latest `www/` files into the native projects.

### Build & run

```bash
npx cap open android   # opens Android Studio → Run ▶ or Build > Generate Signed APK/AAB
npx cap open ios       # opens Xcode → Run ▶ or Product > Archive
```

From Android Studio you build a signed `.aab` to upload to Google Play.
From Xcode you archive and upload to App Store Connect.

### Notes specific to your app

- **M-Pesa payments & Supabase auth** need real internet — they'll work
  fine in the native app since it's just your web content in a native
  shell with full network access.
- **App icon / splash screen**: the generated icons in `icons/` are simple
  placeholders (green "M" on navy). Before submitting to app stores, run
  them through [Capacitor Assets](https://capacitorjs.com/docs/guides/splash-screens-and-icons)
  or design proper icon/splash assets — store reviewers can reject bare
  placeholder art.
- **App Store / Play Store accounts**: you'll need a Google Play Developer
  account ($25 one-time) and/or Apple Developer account ($99/year) to
  actually publish.
