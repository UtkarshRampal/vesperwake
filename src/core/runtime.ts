// Deferred until a save slot is chosen. The title can render without WASM or the world.
export { default as R } from "@dimforge/rapier3d-compat";
export { Game } from "./game.ts";
export { Stage } from "../rendering/stage.ts";
export { materials } from "../rendering/view.ts";
export { dt as step } from "../physics/simulation.ts";
