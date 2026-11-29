# Realms of Asterra

A browser-based, third-person 3D open-world game starter built with JavaScript, Three.js, and Vite. Its original, colorful cel-shaded art direction brings a storybook feel to a procedural frontier with rolling hills, wildflower meadows, five named towns, and four major dungeon landmarks connected by trails. Explore on foot as an adventurer wearing the Wayfarer starter armor; dungeons are announced when discovered.

## Requirements

- Node.js 18 or newer
- npm
- A modern browser with WebGL support

## Run locally

```sh
npm install
npm run dev -- --host
```

Open the local URL printed by Vite. Click the game view to capture the mouse; press Escape to release it.

## Controls

- **Move:** WASD or the arrow keys
- **Look:** Mouse while the game view has pointer lock
- **Release mouse:** Escape

Movement is clamped to the main map. The location display updates when you enter or leave a town.

## Towns

- Starter Village
- Forest Town
- Desert Town
- Mountain Town
- Coastal Town

## Major dungeons

- Hollowroot Shrine
- Cinderdeep Catacombs
- Crownstone Keep
- Tideglass Archive

## Production build

```sh
npm run build
npm run preview -- --host
```
