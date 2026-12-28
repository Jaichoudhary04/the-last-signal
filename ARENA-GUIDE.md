# NEXORA 4.0 — Arena guide

Created and directed by Jai Choudhary.

## Final encounter

Choose either ending option at the central terminal. The energy burst transports the crew to the arena. Approach ORION and punch to reduce his health. Shield or dodge the expanding interference waves, or fly over them. ORION's waves speed up as his health falls. After his health reaches zero, activate the three seals around his body in the indicated realities.

## Controls

| Input | Action |
| --- | --- |
| WASD / arrow keys | Move |
| Mouse / drag view | Look |
| K / PUNCH | Punch nearby ORION or a teammate |
| Hold L / SHIELD | Block interference and friendly punches |
| R / DODGE | Dodge using stamina |
| J / FLY | Toggle the flight pack |
| Space / RISE | Climb in flight |
| Left Ctrl / DOWN | Descend in flight |
| E / USE | Interact and activate seals |
| Q / LAYER | Switch reality |
| F / SCAN | Scan |
| Escape | Pause |

Friendly fire starts enabled in co-op. The host can toggle it in the lobby. Knocked-out players respawn at the current checkpoint or arena spawn. Punches, shields and flight are visible to teammates. The crew shares ORION's health and seal progress.

## Running and deploying

Open dist/index.html for offline solo play. For co-op, run the Node server.

    node tools/build.mjs
    node tools/serve.mjs

Open http://127.0.0.1:4173 on the host computer. To publish online, upload the complete source to a Node web service. On Render use build command `node tools/build.mjs` and start command `node tools/serve.mjs`. Leave Root Directory blank if package.json is at the repository root. All players open the same hosted address and join using the lobby code.

Static hosting supports solo play. Online co-op requires the Node server. Run `npm ci` followed by `npm test` for automated checks.
