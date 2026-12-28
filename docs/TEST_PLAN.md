# Verification

Use Node 24, npm ci, npm test, npm run build, then npm run preview. The deterministic suite covers version rejection, corrupt JSON, puzzle order, ending eligibility, guard and dodge timing, phase decisions, Sentry AI, full traversal by a simulated input player, jumps, gate blocking, visibility and camera casts, debris lifetime, shockwave height, finite joint matrices, skinning weights and sword motion.

With local Chrome and Edge installed run the following commands in another terminal.

```
node tools/smoke.mjs http://localhost:4173/ chrome
node tools/smoke.mjs http://localhost:4173/ msedge
node tools/smoke.mjs http://localhost:4173/ chrome native
node tools/endings.mjs http://localhost:4173/
```

Change the URL to the Pages route for a deployment check. The smoke script starts a fresh profile, enables the meter, loads cutscenes, records request failures and page errors, measures animation frames, opens the journal and map, walks into combat, holds a light strike, remaps jump, reloads and continues. The ending script loads isolated checkpoint fixtures in its own temporary browser. It checks all outcomes, the final boss introduction, death and respawn. These tests do not modify a player's browser storage.

## Manual regression checklist

- Make a clean save. Listen for surf and music. Turn music off, verify effects independently and inspect the three speaking roles. Skip one line mid-word. The previous recording should stop.
- Sprint, coast and roll against a side wall. Jump under each arch, drag the camera into posts, displace a cask and split it. Check that the camera stays on the playable side.
- Collect the right-hand check first. Talk to Pell, inspect three flasks. Approach both guards. On a fresh run try the eastern bell first, then west and east. Inspect both gates from either side.
- Take the left check before the Knocker. Test low stamina, perfect guard, jumping an expanding ring, standing in a throw and retreating behind masonry. Reach the right check past the gate. Inspect the third ending.
- Verify focus loss, rejected replacement of an existing save, fullscreen, custom controls, low and high presets. Record any HUD overlap at 1280×720 and 2560×1440.
- For a release soak, exercise the entire route repeatedly on a hot GPU and integrated graphics. Measure GPU time, VRAM and long frame distributions separately. Manual checklist items are procedures, not assertions of completed runs.

## Release results

[Release build](https://github.com/UtkarshRampal/vesperwake/actions/runs/52354568519) at revision 6c5caa5 passed all eight Node tests. A separate simulation detour picked up all three checks and unlocked the relief watch on a fresh game. The live Pages build passed the Chrome and Edge smoke checks. The Chrome checkpoint replay test on Pages selected all three endings, triggered Maud’s scene and verified death and restart in her court. The browser replay uses fixtures. The full input traversal runs against the simulation without the renderer. All 43 hosted responses matched the local production tree. npm audit reported zero known vulnerabilities at the time of testing.
