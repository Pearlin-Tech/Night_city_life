# Night City Life: The Lantern Hours

An interactive 3D story city that runs in the browser. At midnight, small gates open above the windows where something was left unsaid. You are the only one who can see them.

Walk a rain-lit, New York style avenue with your cat, enter twelve floors with twelve original stories, photograph hidden echoes and rise from rank E to S.

![Night City Life gameplay](docs/preview.gif)

**[Watch the full clip](docs/demo.mp4)** · all images below are captured from the running game.

| | |
|---|---|
| ![Looking up the avenue](docs/boulevard.jpg)<br>The avenue | ![Street rift](docs/rift.jpg)<br>A rift on the street |
| ![Moon Noodle House](docs/kitchen.jpg)<br>Moon Noodle House | ![Echo Lens view](docs/lens.jpg)<br>Through the Echo Lens |
| ![Observatory](docs/observatory.jpg)<br>The observatory | ![Arcade](docs/arcade.jpg)<br>The arcade |

![Dawn at the Great Gate](docs/dawn.jpg)

## Run it

```bash
npm install
npm run dev
```

## What you can do

| | |
|---|---|
| **12 stories** | Four buildings, three floors each. Find three clues, talk to the resident, choose what to say. Stories reference each other. |
| **Rank system** | Seals raise your rank (E → S) and unlock upper floors. |
| **Echo Lens** | A first-person camera with four filters. The third clue in every room is visible only through it. |
| **Street rifts** | Wisps spill out of small gates; dispel them with a lantern pulse. |
| **Miso the cat** | Follows, sits, watches you, can be petted and fed, leads you to the next story, shows hidden memory lights and eventually rides on your shoulder. |
| **A living road** | Traffic yields to you and to the crossing signal, pedestrians chat, puddles ripple, lamps brighten, a taxi fast-travels, a bench slows the night down. |
| **Finale** | Seal all twelve and walk through the Great Gate to bring on the dawn. |

## Controls

`W A S D` walk · `Shift` run · `Space` jump · drag to look · wheel to zoom · `E` interact · `F` pulse · `C` lens · `V` filter · `Q` journal · `B` album · `H` help · `Esc` back. Touch screens get an on-screen stick and buttons.

## How it is built

- **Blender 5.3, scripted.** [`blender/build_city.py`](blender/build_city.py) models every building, room, prop, vehicle and character from code. No downloaded assets. `npm run assets` rebuilds the GLB files (needs `blender` on your PATH) and saves `blender/night_city.blend`.
- **Three.js** without a wrapper library: third-person controller with collision and camera occlusion, custom wet-road reflection and anime sky shaders, bloom, static batching.
- **Next.js, React and TypeScript** for the shell and interface. The 3D engine is loaded on demand and talks to React through one state snapshot.
- **Web Audio** synthesises all sound, so there are no audio files. Sound is opt-in.

### Performance decisions

- Static geometry is merged by material in Blender to keep draw calls low.
- Models are Draco compressed (about 2.7 MB in total).
- Only the six lamps nearest the player cast real light; the rest are glow and light pools.
- A Low detail profile turns off reflections and caps pixel ratio; it switches on by itself if frames run slow.

### Project layout

```
blender/            asset generator and .blend
public/models/      exported GLB files and layout.json (colliders, doors, clue positions)
src/game/           engine, street life, cat, rifts, stories, audio, progress
src/components/     React interface
public/photography/ drop photos here
```

## Photography

Put your own images in `public/photography/`. They hang on the walls of the Silver Halide darkroom and appear in the Album. Visitors' in-game shots fill the remaining frames and stay in their browser.

## Known limitations

- Not yet profiled on Safari or on physical phones; no frame-rate figures are claimed.
- Characters are stylised and animated in code, without skinned rigs.
- Progress is saved per browser only.

## Ideas for next versions

Voiced or typed-out dialogue, a second district reached by the elevated train, weather and season changes, a shareable postcard from the lens, skinned character animation from Blender, and WebGPU rendering.

## Credits

Made by **Pearlin Dadhania**: [GitHub](https://github.com/Pearlin-Tech) · [LinkedIn](https://www.linkedin.com/in/pearlin-dadhania-11b27732a/)

Original world, stories and characters. The idea of gates and ranks is a nod to the hunter genre of anime and web comics; nothing is taken from any existing series. Fonts: DM Serif Display and Manrope (SIL Open Font License). The Draco decoder in `public/draco/` is from Google, Apache 2.0.
