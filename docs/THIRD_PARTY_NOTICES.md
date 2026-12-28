# Dependencies

Full redistributed licence texts are in [public/notices.txt](../public/notices.txt). Regenerate with `node tools/notices.mjs` after any dependency change. Check package-lock.json for resolved versions and integrity values.

- [Three.js r180](https://github.com/mrdoob/three.js) and its examples utilities, HDR loader and postprocessing modules are MIT. The engine and type package are paired to the same revision. The browser path requires WebGL2.
- [Rapier 3D compat 0.21](https://github.com/dimforge/rapier.js) is Apache-2.0. The package contains its own WebAssembly payload. No modified physics source is redistributed.
- [Cinzel](https://github.com/NDISCOVER/Cinzel) and [Manrope](https://github.com/googlefonts/manrope) are SIL Open Font License 1.1. The shipped Latin subsets come through Fontsource. The project does not rename or modify the fonts.
- CC0 asset pages and preparation details appear in [ASSET_CREDITS](ASSET_CREDITS.md).
- Build and verification tools only include [Vite](https://github.com/vitejs/vite) (MIT), TypeScript (Apache-2.0), Prettier (MIT), Playwright (Apache-2.0) and Three declarations (MIT). FFmpeg prepared media locally and is not part of the browser distribution.

Installed package metadata and runtime licence files were inspected. Check upstream releases before updates, especially rendering APIs, examples loaders and the WASM bindings. The project uses a lockfile, dependency audit workflow and a clean CI build. No entire sample game or third-party game project is included.
