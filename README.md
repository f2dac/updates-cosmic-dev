# THECOSMIC.DEV — Interactive 3D Cosmic Portfolio

Interactive 3D storytelling portfolio and 3rd-person space explorer for **Pirapat Thananopparit** — AI Transformation Manager at **Aurora Design Public Company Limited (CEO Office | AI Transformation)**.

- **Live Site (GitHub Pages):** https://f2dac.github.io/updates-cosmic-dev/
- **Tech Stack:** Bun · ElysiaJS · Tailwind CSS v4 · Three.js · React 19 · Lenis

## Highlights
- **3 Seamless 3D Perspectives:**
  - **Story Mode** — Lenis scroll-driven cinematic flight across 7 cosmic chapters.
  - **360° Orbit Mode** — Drag to spin 360° around the Solar Center or any clicked planet, scroll/pinch to zoom.
  - **Pilot Mode** — 3rd-person Super Starfury flight (`WASD`, `Space`/`Shift`, Right-Click 360° inspect camera, plus mobile/tablet Touch Flight Pad).
- **Persistent Auto Play Storytelling** — Keeps advancing across `Story`, `360° Orbit`, and `Pilot` perspectives until you press **Stop**.
- **60 FPS+ Custom GLSL Shaders & Real 2K Textures** — Milky Way skybox, NASA/Solar System Scope Sun photosphere, Mars, Earth (day + night city lights + specular + rotating clouds), Neptune (Aegis Shield + 6 AISEC satellites), Venus, Jupiter, Saturn (radial Cassini rings), and woven carbon-titanium Starfury hull.
- **8-Language Switcher with SVG Nation Flags:** `TH / EN / ES / RU / KR / JP / CH / ZH`
- **Full Light/Dark Mode & Responsive Layout** — Desktop, Tablet, and Mobile (`390×844`).
- **6 Verified AISEC University Credentials** (`10.5` training hours, direct `aisec.university/verify/...` links).

## Local Development

```bash
bun install
bun run dev       # Hot-reloading Bun + ElysiaJS server on http://localhost:3000
bun run typecheck # TypeScript check
bun run build     # Production build to ./dist
bun run start     # Serve ./dist via ElysiaJS
```

## Asset Attribution
- Planetary & Milky Way textures: [Solar System Scope](https://www.solarsystemscope.com/textures/) (**CC BY 4.0** / NASA imagery & elevation data).
- Earth clouds, ocean specular & carbon weave textures: [Three.js](https://github.com/mrdoob/three.js) (**MIT**).
