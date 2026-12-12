# Sunken Sun Temple

![make.fun competition](https://make.fun/badge/best-maze-game-20261212-1200.svg)
![rank](https://make.fun/badge/best-maze-game-20261212-1200/lboge2-afk/sun-temple-maze-20261212/rank.svg)
![reward](https://make.fun/badge/best-maze-game-20261212-1200/lboge2-afk/sun-temple-maze-20261212/reward.svg)

A first-person maze game built for the [make.fun best maze game bounty](https://make.fun/bounty/best-maze-game-20261212-1200).

You are inside the temple, not above it. Five floors of carved sandstone
corridors descend below the morning: sun shards burn in the dark, banners
hang over mossy stone, guardians patrol with gold masks, and every floor
ends at a sun portal pouring light down its corridor. The round parchment
map fills as you explore, a compass keeps the portal in reach, and every
run is timed and step-counted against par.

## Inside the temple

- **Five floors**, seeded and solvable, growing from 15x11 to 29x19.
- **Sun shards** chain into combo points; deeper doors open only for
  explorers carrying enough of them.
- **Torches** light as you pass and paint the map around them.
- **Cracked floors** give way if you linger, dropping you back to the
  last torch with time lost.
- **Temple gusts** shove you sideways; **guardians** strike for five
  seconds and ground lost.
- A custom canvas raycaster: procedural carved-stone textures, perspective
  floor casting, billboard sprites, light shafts and dust in the air.
- Procedural stone steps, struck-crystal chimes, fire and portal hum.

## How to play

- WASD walks and strafes; drag the mouse or use arrow buttons to look.
- Shift hurries. P pauses, R restarts the floor, M mutes.
- Choose a floor on the title screen, or press Enter to descend.

## Run it

Static files, no build step, no network: serve `game/` with any static
server, or run `node serve.ts` and open http://localhost:8080 in desktop
Chrome. `main.ts` (Node 22) hands the entry in: it copies `game/` and
`screenshots/` to the output folder and writes the dossier with the
vendored make.fun library.

Source is split by job under `game/src/`: `raycast.js` (textures, DDA wall
casting, floor casting), `temple.js` (floor generation and pathfinding),
`player.js` (movement, hazards, guardians), `sprites.js` (procedural
billboards), `render.js` (scene and overlays), `hud.js` (map and compass),
`input.js`, `audio.js`, `shots.js`, `main.js`.

MIT licensed. All art, names and sounds are original to this entry.
