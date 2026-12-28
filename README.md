# Vesperwake — The Drowned Choir

[Play in a desktop browser](https://utkarshrampal.github.io/vesperwake/) · [Story bible](docs/STORY_BIBLE.md) · [Performance](docs/PERFORMANCE_REPORT.md) · [Test plan](docs/TEST_PLAN.md)

Twelve boats are coming home in a storm. The harbour bell has lost its clapper. You are Iven, the founder who riveted the names of drowned workers into the bronze. Every toll wears away another letter.

A short, single-player, third-person action adventure. Follow the coastal causeway, break through the armoured watch and sound the signal bells in order. The diver and his mother each have a different reason to stop you. Recover three brass wage checks for a third way to end the watch.

![Gameplay at the entrance to Orra](docs/screens/road.jpg)

## How to play

Choose **New Game**. Click or press Space to advance the voiced scenes. Pell is on the left as you arrive. Look for small gold checks near the sea walls. Keep stamina in reserve for a roll or perfect guard. When the second toll sends a ring across the stones, jump before it reaches full size.

|Action|Default|
|---|---|
|Move, sprint, jump|W A S D, left Shift, Space|
|Look, lock on|Drag with left mouse or left/right arrows, Q|
|Light combo, heavy strike|Click or J, K. Hold J or K to repeat|
|Guard or parry|Hold right mouse or F. Start within 0.2 s of impact to counter|
|Dodge, heal|C, R|
|Speak, collect, ring|E|
|Journal and inventory, map|Tab, M|
|Pause and settings|Escape|

Autosave tracks milestones and finds on this device. Continue restores the checkpoint and supplies. Revisit the bell after an ending to choose again. Storage belongs to the browser origin. A local preview and the public site do not share saves.

![Maud in the high court](docs/screens/duel.jpg)

## Run from source

Use Node 24 and a recent desktop browser with hardware-accelerated WebGL2, WebAssembly and audio. The reference PC has a GTX 1650 with 4 GB and 16 GB system memory. This is a tested configuration, not a minimum. Use Medium first. Reduce render scale or choose Low for slower hardware. Keyboard and mouse are the intended controls.

```sh
git clone https://github.com/UtkarshRampal/vesperwake.git
cd vesperwake
npm ci
npm run dev
```

Run `npm test` for simulations, `npm run build` for type checking and production output in dist, and `npm run preview` to serve that build. Use a local HTTP server. Opening the HTML directly from disk will not load the module graph. Browser checks are described in the [test plan](docs/TEST_PLAN.md). The Pages workflow tests and builds on Linux and deploys main with relative asset URLs. Documentation-only changes do not republish the game.

## Implementation

TypeScript and Vite package a Three.js WebGL2 renderer and Rapier WASM simulation. src/core coordinates a 60 Hz game loop, attacks, quest transitions and storage. src/physics owns sweeps and rigid bodies. src/characters and src/animation build and pose the skinned cast. src/levels and src/world define Orra. src/rendering, src/audio and src/ui present the results. See [architecture](docs/TECHNICAL_ARCHITECTURE.md), [physics](docs/PHYSICS_DESIGN.md) and [rendering](docs/RENDERING_PIPELINE.md).

This release has one compact route and a complete ending sequence. It uses procedural motion, helmeted characters and stylised environments. [Scope and future work](docs/ROADMAP.md) describes the production limits.

## Sources and rights

The original story reinterprets themes from Beowulf through J. Lesslie Hall’s 1892 translation. Read the [ten-source comparison](docs/STORY_RESEARCH.md) and [rights review](docs/COPYRIGHT_RESEARCH.md). Environment maps are CC0 from Poly Haven. Original title art and synthetic audio were made with OpenAI Image and Sound. Cinzel and Manrope are bundled under OFL. See [asset credits](docs/ASSET_CREDITS.md), [third-party notices](docs/THIRD_PARTY_NOTICES.md) and [project licence](LICENSE).
