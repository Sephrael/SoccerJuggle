# JuggleLog

A minimalist, mobile-first soccer juggling tracker built with **Vite + React + TypeScript + Tailwind CSS**, hosted on **GitHub Pages** with **offline-first local storage** and optional **password-unlocked sync to a private GitHub repo**.

## Features (v0.1 Prototype)
- **Sideline quick entry:** Big touch-friendly counter (`-1`, `+1`, `+5`, `+10`) or direct numeric keypad input.
- **Focus tags:** `Any`, `Right`, `Left`, `Alt`, `Thighs` + optional notes.
- **Live metrics:** All-time PR, today's best & total touches, consecutive practice day streak, and target goal progress bar.
- **Progress chart:** Lightweight SVG bar chart toggling between **Recent Sets** and **Daily Best**, with a dashed target goal line.
- **Offline-first + Private Repo Sync:** Always saves immediately to device `localStorage`, then merges & syncs to a private GitHub repo (`juggling-data.json`) once unlocked with your password.

## Local Development
```bash
npm install
npm run dev
```

## Enabling Password-Unlocked Private Repo Sync (100% GitHub-Only)
Because GitHub Pages serves static files, your public app never stores a plaintext GitHub token. Instead, a one-time local script encrypts a narrowly scoped fine-grained PAT with a password of your choice (**PBKDF2-SHA256 600,000 iterations + AES-256-GCM**) and commits only the encrypted vault:

1. Create a **private** repository on GitHub for your data (e.g. `Sephrael/SoccerJuggleData`) initialized with a README.
2. Create a [fine-grained Personal Access Token](https://github.com/settings/personal-access-tokens/new) scoped **only** to that private data repository with **Repository permissions → Contents: Read and write**.
3. Run the local setup script and pick a simple password:
   ```bash
   npm run setup-sync
   ```
4. Commit and push the updated `src/syncVault.ts`:
   ```bash
   git add src/syncVault.ts
   git commit -m "Configure encrypted sync vault"
   git push
   ```
5. On your phone (or your daughter's phone), open the live site, tap **Unlock Sync**, and enter your password.

## Deploying to GitHub Pages
1. In GitHub (`Sephrael/SoccerJuggle`), go to **Settings → Pages**.
2. Under **Build and deployment → Source**, choose **GitHub Actions**.
3. Every push to `main` automatically builds and publishes via `.github/workflows/deploy.yml`.
4. Open the live URL on your phone and tap **Share → Add to Home Screen** (iOS) or **Install app** (Android).
