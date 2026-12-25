# Elowisp

Read AGENTS.md and DESIGN.md before resuming. Each entry records the state at its commit. Every step runs npm run typecheck, npm test, npm run build and a mobile browser check. Use Node 22.12+ and npm ci. Run npm run dev, then npm run capture -- http://localhost:5173/ home.png (Chromium, default 360×640 at DPR 2).

## 0 · Scaffold
Vite, strict TypeScript, Three.js, Vitest, mobile shell, Playwright and Wrangler static deployment configured. All three checks passed, 1 test. Chromium portrait screenshot verified and deploy dry run passed. No earlier progress file. Working on a feature branch to keep main deployment under owner control. Next: home, then steps 2–9.
