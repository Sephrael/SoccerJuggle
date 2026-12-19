# JuggleLog

A minimalist, mobile-first soccer juggling tracker built with **Vite + React + TypeScript + Tailwind CSS**, designed to deploy directly to **GitHub Pages** and pin to a phone home screen as a PWA.

## Features (v0.1 Prototype)
- **Sideline quick entry:** Big touch-friendly counter (`-1`, `+1`, `+5`, `+10`) or direct numeric keypad input.
- **Focus tags:** `Any`, `Right`, `Left`, `Alternating`, `Thighs` + optional notes.
- **Live metrics:** All-time PR, today's best & total touches, consecutive practice day streak, and target goal progress bar.
- **Progress chart:** Lightweight SVG bar chart toggling between **Recent Sets** and **Daily Best** with a target goal line.
- **Private local storage + JSON backup:** Saved privately in browser `localStorage` with one-tap Export/Import JSON.

## Local Development
```bash
npm install
npm run dev
```

## Deploying to GitHub Pages
1. Push this repo to GitHub on the `main` branch.
2. In GitHub, open **Settings → Pages** and set **Build and deployment → Source** to **GitHub Actions**.
3. The included workflow (`.github/workflows/deploy.yml`) builds and publishes automatically on every push to `main`.
4. Open the published URL on your phone and tap **Share → Add to Home Screen** (iOS) or **Install app** (Android).
