# Working on Vesperwake

Use Node 24 and npm ci. Keep state transitions and damage independent of the DOM. The renderer reads physics and emits no gameplay outcomes. Preserve fixed-step behaviour and the identity of existing saves. Give incompatible saves a migration or a separate version key.

Run npm test and npm run build. Exercise a production preview with tools/smoke.mjs and use tools/endings.mjs for checkpoint and finale changes. Review real screenshots and audio after a presentation change. Keep generated masters, local testing profiles and credentials out of Git. Record licence origin and transformations before introducing assets. Update the relevant docs and changelog with behaviour changes.
