# Release measurements

Runtime revision 6c5caa5. Windows laptop with an NVIDIA GeForce GTX 1650, 4096 MiB VRAM, roughly 16 GB of system memory and a second AMD adapter. Playwright launched installed Chrome and Edge headlessly with the high-performance preference. Both WebGL2 probes identified NVIDIA via ANGLE Direct3D 11. A 1920 × 1080 viewport used device scale 1.

The smoke script measured consecutive requestAnimationFrame timestamps starting after loading and a short warmup. Each road run collected 361 intervals over about 6.015 seconds. Combat collected 259 over about 4.315 seconds during the first guard encounter including its recovery. The median interval was 16.7 ms in each run. GPU times below are individual EXT_disjoint_timer_query_webgl2 readings displayed by the overlay at the end of each sample. They are not averages. Draw counts include shadows and postprocessing.

|Build and browser|Internal resolution|Scene|Mean FPS|95th percentile interval|GPU sample|Draws|
|---|---|---|---:|---:|---:|---:|
|Public Medium, Chrome|1593 × 896|Road|60.0|16.9 ms|4.1 ms|182|
|Public Medium, Chrome|1593 × 896|Guard|60.0|16.9 ms|3.9 ms|171|
|Public Medium, Edge|1593 × 896|Road|60.0|16.8 ms|5.4 ms|182|
|Public Medium, Edge|1593 × 896|Guard|60.0|16.9 ms|5.2 ms|171|
|Local production High, Chrome|1920 × 1080|Road|60.0|16.9 ms|7.7 ms|196|
|Local production High, Chrome|1920 × 1080|Guard|60.0|16.8 ms|8.2 ms|185|

These short samples hit the observed 60 Hz cadence. Browser scheduling can mask individual GPU or display stalls. They establish neither a sustained campaign rate nor a minimum FPS. Shader compilation, long sessions, the full range of boss effects, battery operation, 1% lows, VRAM pressure and other adapters need more testing. There is no hard 30 Hz mode. Use Low and the scale slider if a machine falls behind.

## Loading

The final production tree contains 43 files totalling 17,484,921 bytes before transfer encoding. The initial JS bundle is about 216 kB raw. The game module with embedded Rapier WASM is deferred until play. At approximately 4.72 MB raw or 1.75 MB gzip, it exceeds Vite's size advisory. Textures and audio are local files served from Pages. We compared all 43 hosted responses byte for byte with the local build.

## Reproduction

Run `node tools/smoke.mjs https://utkarshrampal.github.io/vesperwake/ chrome` and repeat with msedge. For the High test use `node tools/smoke.mjs http://localhost:4173/ chrome high` after building and starting the preview. Run each browser separately. GPU times appear only where the timer extension is available.
