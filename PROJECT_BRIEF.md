# Night City Life — Interactive 3D Experience

**Project type:** Standalone interactive web experience and portfolio case study  
**Working tagline:** *A city after hours. A studio full of stories.*  
**Owner:** Pearlin Dadhania  
**Status:** Product redefinition — build one polished room-sized playable slice first

This project is no longer the opening animation for Pearlin’s personal portfolio. It is a standalone, compact 3D night-city experience that can later be featured as a project on his portfolio.

Read this file before each Antigravity phase. Work in small reviewable stages, keep this scope authoritative, and do not try to build the whole experience in one prompt.

---

## The project in one sentence

Let a visitor arrive in a cinematic night city, explore one short street, step into a warm studio, and discover Pearlin’s projects, photography, and story through a few purposeful interactions.

## Why this is a strong portfolio project

The experience should demonstrate product thinking and implementation through visible evidence:

- A clear onboarding choice between a short guided tour and hands-on exploration.
- A small, authored 3D world with a coherent art direction.
- Comfortable keyboard, mouse, touch, and reduced-motion alternatives.
- Reusable scene assets and a thoughtful loading strategy.
- A memorable way to present project work and photography.
- A public case study with screenshots, a short capture of the interaction, architecture notes, trade-offs, and measured performance results.

The interactive world is the hook. The case study must still make the problem, design decisions, technical work, and lessons easy to understand for a hiring reviewer. Do not claim performance results until they have been measured.

---

## Product direction

### Two ways to experience the same small world

1. **Guided tour — default path:** a short, controlled cinematic journey from the night street through the studio door. Visitors can use scroll to move through the camera story, pause, skip, or exit to the project index.
2. **Explore mode — optional:** a bounded first-person walkthrough of the same compact street and room. On desktop, use WASD or arrow keys to move, mouse look only after the visitor selects Explore, E or click to interact, and Escape to release the pointer. On touch screens, provide visible movement/look controls or tap-to-move; never require a keyboard.

This is a small interactive experience, not Minecraft or an open-world game. Do not add crafting, combat, inventory, quests, physics puzzles, a sprawling city, or a controllable third-person avatar. Keep the world to one street block and one studio so the visual quality stays high and the experience is quick to understand.

A persistent, quiet menu should offer **Guided tour**, **Explore**, **Projects**, **Photography**, and **About**. Keep a direct route to projects and contact visible so recruiters never have to finish the experience to find the work.

### The story path

1. **Arrival:** a concise title card introduces *Night City Life*. Visitors choose a guided tour or exploration. Audio is off by default.
2. **Night street:** a short, richly composed street gives a sense of city scale. The visitor can look around and walk only within a carefully bounded area.
3. **Studio entrance:** a clearly visible warm-lit doorway leads into Pearlin’s studio. No maze or hidden-object hunt.
4. **Studio reveal:** the visitor enters a cozy, detailed workspace. The room is the main environment and focal point.
5. **Discover:** a few discoverable objects open clean HTML panels with real content.
6. **Exit:** visitors can return to the street or open the full project index and contact details.

The guided tour and Explore mode should share the same environment and story facts. Do not duplicate the experience into separate city and room worlds.

---

## Interaction design

Keep the interaction set small, obvious, and useful. Show a brief prompt near an object only when it is in range or focused. Every 3D interaction also needs a keyboard-accessible HTML control.

- **Computer / monitor → Projects:** show a curated project list with Pearlin’s exact role, collaborators where relevant, what works, and links to verified repositories or demos. Start with DharaWatch, CropDoctor, and CosplayBook AI only after checking current links and feature state.
- **Camera → Photography:** open a gallery of Pearlin’s approved photographs. Do not use generic stock photos as his work.
- **Seated person → About Pearlin:** show a concise approved bio. Keep the character anonymous/back-facing until Pearlin supplies an approved likeness. Do not invent facial likeness or biographical facts.
- **Bookshelf → Skills / résumé:** show confirmed skills and an approved résumé link. Do not turn each book into an unsupported credential.
- **Exit door / menu → Navigation:** return to the street, switch to guided tour, or go directly to projects/contact.

Use pointer picking only for the small number of intended hotspots. The rest of the environment is scenery, not a collection of hidden click targets.

---

## Visual direction

The Dec 5 room screenshots show a more complete arrangement—bed, bookshelf, desk, computer, camera, lighting, and a seated character—but it still reads as a staged, low-detail 3D set. The city outside the window is soft and repetitive, and the current sequence does not yet communicate what visitors can explore.

Choose one consistent art direction and execute it deliberately: **cinematic, high-detail anime-inspired 3D with realistic proportions and materials**. Use dramatic composition, deep blue night ambience, warm practical lights, rich but controlled shadows, subtle atmospheric depth, and purposeful environmental storytelling. Use high-end anime environments as broad mood references only; do not reproduce any show’s frames, characters, branding, or distinctive assets.

Do not keep chasing literal photorealism by layering random image plates over basic shapes. Do not present primitive boxes, flat SVG/vector props, repeated window grids, billboard city backdrops, or untextured color planes as finished art. Build or source detailed, well-lit 3D assets with good silhouettes, bevels, material variation, correct scale, and contact with the ground. Every third-party asset must have a compatible license and attribution recorded.

### City art requirements

- One short, navigable street block with a clear route to the studio entrance.
- A readable street surface, sidewalk, storefronts, street furniture, a few distant vehicles, and a small number of pedestrians.
- Varied building heights and façades with windows that have depth, restrained lit interiors, and distinct rooflines.
- A coherent distant skyline and river view that matches the foreground perspective and lighting.
- A clear road ending, intersection, or turn; traffic must never appear to drive into a wall or vanish at a building.
- Use detailed near geometry and level-of-detail or appropriately sized distant scenery; do not stretch a small image into a close-up.

### Studio art requirements

- A believable room layout with a clear entrance-to-workstation path.
- A detailed desk and monitor, camera, chair, bookshelf, bed with layered bedding, lamp, curtains, and a small number of plants/personal objects.
- A natural anonymous seated character that does not block the interactable desk objects.
- Warm desk lighting balanced with cool city light through the window; retain detail in highlights and shadows.
- A window view aligned to the room’s perspective, with the same city/river environment outside.

No single frame should carry every object, label, or message. Preserve negative space and guide attention from the room entrance to the seated character and interactable objects.

---

## Technology plan

Keep the existing **Next.js + TypeScript** app. Do not switch to Vite just to pursue a performance checklist.

- **Rendering:** Three.js through React Three Fiber for the shared city/studio scene. Use Drei for focused helpers such as keyboard controls, pointer-lock controls, and raycasting when they fit the existing versions.
- **Guided tour:** GSAP/ScrollTrigger can control the guided camera route. Keep one master timeline. In Explore mode, stop scroll from moving the camera.
- **Player movement:** use bounded first-person movement, camera pitch limits, simple collision against room/building bounds, and a clear pointer-lock exit. Consider Rapier only if collision behavior becomes complex enough to justify a physics engine.
- **Interactions:** use a small, typed hotspot registry and HTML panels; avoid keeping per-frame state in React. Raycast only against interactable objects.
- **Assets:** author/source scene props as GLB models. Use glTF transforms/optimization and mesh or texture compression appropriate to each asset. Keep source files and asset credits organized.
- **Loading:** one renderer for the active experience; split/lazy-load the 3D scene and load nearby content when needed. Do not mount city and room canvases simultaneously. Release scene-specific textures/geometries when they are truly no longer used; take care with cached/shared resources.
- **Performance:** investigate Safari’s earlier “reloaded because it was using significant memory” warning before expanding the scene. Measure memory, frame time, draw calls, texture sizes, and load behavior. Clamp DPR (start around 1–1.5 and tune on real devices); adapt quality when frame rates fall. Demand rendering is suitable while idle, but every active camera/player animation must reliably request frames.
- **Fallback and accessibility:** server-render the title, navigation, project content, and fallback preview. Respect reduced motion; provide a non-WebGL path, visible keyboard instructions, focusable object alternatives, an Escape/exit path, and usable touch controls.
- **SEO and sharing:** use a descriptive page title/description, social preview image, semantic case-study text, and canonical URLs. The Canvas cannot be the only source of project information.

Install libraries only when a specific feature needs them. A long dependency list is not a substitute for good scene assets or measured performance.

---

## Build phases

Each phase should end with a reviewable result and a short change summary. Do not silently skip a phase or start later features early.

### Phase 0 — audit and reset direction

Inspect the current app, README, scene code, assets, and deployment. Confirm the actual framework and 3D libraries, identify why Safari reported significant memory, and inventory which current assets can be retained. Remove or archive the old portfolio-intro assumptions without deleting useful project work. Report the current route, render loop, asset sizes, memory risks, reusable work, and destructive changes to avoid before changing the product flow.

**Accept when:** there is a clear current-state inventory and a small, ordered plan; no code or valuable asset has been discarded without review.

### Phase 1 — art target and studio slice

Create one high-quality studio preview route using the final art direction and a compact set of properly authored/licensed assets. Make the room work as a static scene first. Then add one bounded first-person movement area and one interaction: the computer opens a sample Projects panel. Use placeholder panel structure, not invented project claims.

**Accept when:** the room reads as a deliberate environment at normal viewport size, the city outside aligns, movement stays within bounds, and the first interaction is clear and reversible.

### Phase 2 — core exploration

Add the street block, entrance transition, character/About panel, camera/Photography panel, and bookshelf/Skills panel. Add the guided-tour mode and a clear mode toggle. Add visible controls, pointer-lock exit, keyboard alternatives, touch input, and reduced-motion/static behavior.

**Accept when:** visitors can complete the experience without getting stuck, and each interaction exposes real content rather than decorative UI.

### Phase 3 — scene continuity and art polish

Join the street and room in one renderer with a clean doorway transition. Refine the street/room assets, lighting, materials, window view, character pose, traffic direction, and camera framing. Remove visible seams, clipping, placeholder geometry, blurry close-up textures, and obstructed routes.

**Accept when:** both Guided tour and Explore mode use the same coherent world and transition correctly on desktop/mobile without visual jumps.

### Phase 4 — performance and release

Profile in Safari, Chrome, and a mobile browser. Resolve the memory-reload issue, compress and stream assets, set responsive quality limits, ensure cleanup/caching is safe, and verify fallbacks. Test load, movement, panels, scroll, pointer lock, focus, touch, and reduced motion.

**Accept when:** no browser reloads from memory pressure in a representative session; motion is responsive on target devices; core work remains available if WebGL fails.

### Phase 5 — GitHub case study

Prepare a polished repository with setup instructions, controls, screenshots/GIF, architecture diagram, asset credits/licenses, accessibility and performance decisions, known limitations, and deployment link. Add actual profiling results only after measuring them. Link this project from Pearlin’s main portfolio as an independent project.

---

## First Antigravity prompt

> We are redefining this repository as **Night City Life — Interactive 3D Experience**, a standalone project that can later be featured in Pearlin Dadhania’s portfolio. The current portfolio-intro / scroll-only brief is superseded by the root README. Read the README fully before editing and treat it as the product source of truth.
>
> First inspect the current repository, running implementation, deployment configuration, scene code, and assets. The latest screenshots show a more complete room but still a staged low-detail set; earlier Safari showed a significant-memory reload warning. Do not immediately generate or rewrite the whole app. Produce a concise Phase 0 audit: current framework/libraries, routes and scene structure, asset inventory and sizes, render loop, likely memory pressure points, reusable work, and destructive changes to avoid. Confirm whether we can create a standalone room preview route without mounting a second renderer alongside the city.
>
> Then propose the smallest ordered implementation plan to deliver Phase 1: one visually polished studio preview, followed by bounded first-person movement and one working computer-to-projects interaction. The intended future product has two modes: a guided cinematic tour and optional Explore mode using WASD/arrows, mouse look after an explicit choice, Escape to release pointer lock, and visible touch controls on mobile. Keep the scope to one night street block and one studio. No open-world expansion, crafting, combat, inventory, or extra interactions until the first vertical slice is approved.
>
> Use a consistent high-detail cinematic anime-inspired 3D art direction with realistic proportions and materials. Do not use SVG or flat vector props, crude boxes as finished furniture, repetitive window grids, or low-resolution city wallpaper. Use authored or properly licensed 3D assets and record credits. Do not imitate specific film/anime frames or invent a recognizable likeness for Pearlin; use a non-identifiable back-facing seated character until an approved likeness is provided.
>
> Preserve Next.js + TypeScript if that is the current framework. Use React Three Fiber/Three.js for the scene and only add focused dependencies when needed. Keep one renderer for the active scene, lazy-load assets, cap DPR, optimize GLB/textures, and avoid setState in frame loops. Demand rendering may be used while idle only if active camera/player updates reliably invalidate. Diagnose the Safari memory warning before combining city and room assets. Keep semantic HTML, SEO text, reduced-motion/static fallback, keyboard/touch alternatives, and direct project navigation outside the Canvas.
>
> For this first response, complete the audit and plan only. Do not edit code, download assets, add libraries, delete files, or start Phase 1 until the plan clearly identifies what current work can be reused and how the memory issue will be addressed.

---

## Confirmed personal content for interactive panels

- Display name: **Pearlin Dadhania**.
- Positioning: product-minded frontend developer and UI/UX designer; photographer and visual storyteller.
- Education supplied by Pearlin: integrated CSE + MBA student at Nirma University.
- Projects supplied by Pearlin: DharaWatch, CropDoctor/CROPOCTOR, and CosplayBook AI.
- GitHub: https://github.com/Pearlin-Tech
- LinkedIn: https://www.linkedin.com/in/pearlin-dadhania-11b27732a/
- Project repositories supplied: https://github.com/Pearlin-Tech/DHARAWATCH, https://github.com/Pearlin-Tech/CROPOCTOR, https://github.com/Pearlin-Tech/CosplayBook-Ai

Verify repository/demo links, project state, exact contributions, skill claims, email, Instagram, photographs, and awards before showing them publicly. Do not infer phone numbers or present prototypes as production products.

---

## Design and implementation references

Use references to study interaction and craft; do not copy identity, layout, or assets.

- 3D interaction reference: https://bruno-simon.com/
- Immersive web story reference: https://www.cssdesignawards.com/sites/hatom/46463/
- Scroll animation: https://gsap.com/docs/v3/Plugins/ScrollTrigger/
- React Three Fiber performance: https://r3f.docs.pmnd.rs/advanced/scaling-performance
- Three.js pointer lock: https://threejs.org/docs/pages/PointerLockControls.html
- Drei helpers: https://github.com/pmndrs/drei
- Optional Rapier physics: https://github.com/pmndrs/react-three-rapier
- Next.js lazy loading: https://nextjs.org/docs/app/guides/lazy-loading
- Core Web Vitals: https://web.dev/articles/defining-core-web-vitals-thresholds

## Latest implementation report

The standalone `/room` studio exploration slice (`Night City Life`) runs inside a single Three.js WebGL renderer (`RoomPreviewCanvas`) with Launch, Guided tour (with Pause/Resume), and Explore modes; bounded `WASD` / Arrow movement; pointer-lock mouse look (`Escape` releases cursor); mobile/touch D-pad + drag look pad; `prefers-reduced-motion` static fallback; and six studio object interactions (`E` or Click when focused in Explore mode, or while paused/settled in Guided tour):

1. **Workstation Monitor → Projects:** Opens the keyboard-accessible workstation dialog (`CropDoctor`, `CosplayBook AI`, `DharaWatch`) with verified summaries, contributions, confirmed tech tags, and working repository/demo links.
2. **Camera → Photography:** Opens the keyboard-accessible photography gallery (`ArrowLeft` / `ArrowRight`, Previous / Next, Close) with a clear empty state explaining `public/photography/` and `APPROVED_PHOTOGRAPHY` until approved photos are added.
3. **Calico Cat (Miso) → Pet interaction:** Subtle idle breathing, ear twitch, blink, and tail sway; petting triggers a smooth turn/stretch/slow blink response plus an optional soft synthesized Web Audio purr strictly gated behind the HUD `Sound: Off / On` toggle (default Off).
4. **OLED Television → Power toggle:** Switches between dark reflective glass off-state and a quiet original night-city ambient screen.
5. **Studio Bookshelf → Skills:** Displays confirmed skills grouped by category and notes that a résumé PDF is pending placement in `public/`.
6. **Seated Character → About:** Presents Pearlin Dadhania's confirmed biography, Nirma University integrated CSE + MBA context, and verified GitHub / LinkedIn links.

The room route keeps one isolated WebGL renderer (`src/components/room/roomScene.ts`), clamps pixel ratio (`1.25 / 1.5`), uses bounded procedural canvas textures, and pauses offscreen rendering. Physical Safari/macOS/iOS GPU profiling remains open until the combined city/room transition is integrated and measured on Safari hardware.

**Current status:** Studio exploration slice now includes all six coherent interactions, Pause/Resume for the Guided tour, and an explicit Sound Off default. Continue visual art polish and physical Safari verification before integrating the full city-to-room transition.
