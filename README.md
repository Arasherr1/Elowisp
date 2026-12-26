# Elowisp

[Play Elowisp](https://elowisp.arasher1200.workers.dev/) · [Opening scene](docs/opening.png) · [River checkpoint](docs/river.png) · [Aiming](docs/aim.png)

A portrait browser adventure for touch devices. Carry a little light through three meadows and wake the sleeping forest. The game is in English.

## Play

Tap to skip the opening view of the forest or wait for **Start**. Drag anywhere on the left to walk. The little spirit with eyes follows you. Walk into a glowing gate to enter a meadow. Move right across the river, collect the light and bring it to the exit. The number of crystals over each open gate identifies the meadow.

- Tap the hand to pick up a light. Tap the star to put it down.
- Tap a reachable gold stone or floating leaf to throw straight to it. A ripple marks the next reachable target.
- Or hold the star until the dotted guide appears. A white ring with a star means the throw is aimed. Release whenever you like while the ring is there. Drag to choose another direction or charge a free throw. Watch for wind changes and fully charge the wind meadow’s hidden throw.
- Jump with the arrow. Carry light for protection or leave it on the ground to open nearby lilies.
- Pause to return to a safe stone or view your private recovery code. Keep the code safe. Anyone with it can load your save.
- On a keyboard, use WASD or arrows, Space, E and Escape with a portrait viewport.

The four planting places become visible once you have a flower. Stand beside a mushroom or leaf and tap the light button. Pick up a planted flower from solid ground to move its power to another spot. The glow stays.

## Develop

Use Node.js 22.12+ and npm. Run `npm ci`, `npm run build`, then `npm run worker:dev` to start the local Worker and emulated D1 on port 8787. Run `npm run dev` in another terminal for Vite with API proxying. No remote credentials are needed for local play.

- `npm run typecheck`, `npm test`, `npm run build` verify both TypeScript targets, simulation and production bundle.
- `node scripts/verify-release.mjs` compares the local build to the published site without creating a player. With a proxy on Node 24, set `NODE_USE_ENV_PROXY=1`.
- `npm run test:api` tests the local Worker. This creates a disposable local player and consumes the local recovery limit for 15 minutes.
- `node scripts/menu-test.mjs` checks the menu against Vite with mocked API traffic. `node scripts/play.mjs` checks mobile movement and jump. `node scripts/touch-test.mjs` checks the joystick, assisted aiming and direct taps on both sides of the screen.
- Use Chromium or set `CHROMIUM_PATH`. Run `npm run capture -- 'http://localhost:5173/?frame=0' home.png` for the original reference angle without UI. Use `?frame=4.2` for the [new opening view](docs/opening.png). Use a fresh browser context to compare with [the reference](reference/frame-00s.png). Vite also accepts `?level=2&stone=1` or `?forest` to inspect gameplay without live saving.

## Cloudflare

Worker `elowisp` serves Vite's `dist` and routes `/api/*` to the Worker. The D1 binding `DB` is configured in `wrangler.jsonc`. For Workers Builds connect this repository's main branch with `npm run build` and `npm run deploy`. The deploy command applies non-destructive migrations before uploading the Worker and assets. The build token needs Worker deployment and D1 Edit permissions. Never commit an API token or a recovery code.
