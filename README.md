<p align="center">
  <img src="docs/media/banner.svg" alt="Night City Life: a night skyline above the title and the tagline 'A city after hours. A studio full of stories.'" width="100%">
</p>

<p align="center">
  <b>Scroll through a city after dark. Step through a lit window. Walk into a studio full of stories.</b><br>
  An interactive 3D web experience and portfolio case study by <a href="#the-author">Pearlin Dadhania</a>.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Next.js-16-000000?style=for-the-badge&logo=nextdotjs&logoColor=white" alt="Next.js 16">
  <img src="https://img.shields.io/badge/React-19-149ECA?style=for-the-badge&logo=react&logoColor=white" alt="React 19">
  <img src="https://img.shields.io/badge/Three.js-WebGL-000000?style=for-the-badge&logo=threedotjs&logoColor=white" alt="Three.js WebGL">
  <img src="https://img.shields.io/badge/GSAP-ScrollTrigger-88CE02?style=for-the-badge&logo=greensock&logoColor=white" alt="GSAP ScrollTrigger">
  <img src="https://img.shields.io/badge/TypeScript-strict-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript">
  <img src="https://img.shields.io/badge/status-work_in_progress-orange?style=for-the-badge" alt="Status: work in progress">
</p>

<p align="center">
  <a href="https://nightcitylife.vercel.app"><b>Live site</b></a> ·
  <a href="docs/media/night-city-life-demo.mp4"><b>Watch the film</b></a> ·
  <a href="#the-journey">The journey</a> ·
  <a href="#inside-the-studio">The studio</a> ·
  <a href="#under-the-hood">Under the hood</a> ·
  <a href="#run-it-locally">Run it</a>
</p>

<p align="center">
  <a href="docs/media/night-city-life-demo.mp4">
    <img src="docs/media/night-city-life-preview.gif" alt="Animated preview: a camera glides down a night street, rises past lit skyscraper windows, and settles outside a warm studio window" width="720">
  </a>
  <br>
  <sub>Silent preview, sped up. <a href="docs/media/night-city-life-demo.mp4"><b>Watch the 60-second film with voiceover and captions</b></a>.</sub>
</p>

<!--
INLINE VIDEO PLAYER (optional): GitHub only plays videos that it hosts itself.
To get a player in place of the link above, edit this README on github.com, drag
docs/media/night-city-life-demo.mp4 into the editor, and let GitHub insert its
own https://github.com/user-attachments/... link on a line by itself.
-->

---

## Contents

1. [The idea](#the-idea)
2. [The journey](#the-journey)
3. [Inside the studio](#inside-the-studio)
4. [Two ways to explore](#two-ways-to-explore)
5. [Built to be reachable](#built-to-be-reachable)
6. [Under the hood](#under-the-hood)
7. [Run it locally](#run-it-locally)
8. [Honest content, by design](#honest-content-by-design)
9. [Status and roadmap](#status-and-roadmap)
10. [Known limitations](#known-limitations)
11. [About the media](#about-the-media)
12. [The author](#the-author)

---

## The idea

Most portfolios are a list of links. *Night City Life* is a short story instead.

A visitor arrives on a quiet street after dark and scrolls. The city asks a question, **"Who am I?"**, and answers it. Three ideas surface. The camera finds a single lit window, then steps inside to a warm studio where the work lives: a monitor with projects, a bookshelf of skills, a camera for photography, a TV, and a cat.

It is deliberately small. One street, one studio, a handful of purposeful interactions, and a direct route to the real work for anyone who just wants the projects.

> **Tagline:** *A city after hours. A studio full of stories.*

---

## The journey

The opening is a single scroll-driven film. A GSAP master timeline moves one Three.js camera through six labelled beats, from the street to the studio.

### Chapter 1 · The street

It begins on a quiet street after dark. Windows glow, cars drift past, and a crosswalk leads the eye toward the skyline. A small *Scroll to explore* cue is the only instruction.

<p align="center">
  <img src="docs/media/01-the-street.jpg" alt="A night street seen from the road: a crosswalk, a double yellow line, two cars, street lamps and glowing skyscraper windows" width="860">
</p>

### Chapter 2 · Who am I?

The camera rises between towers. The words *Who am I?* appear in the dark, then *I'm Pearlin.* followed by a one-line positioning: a product-minded frontend developer and UI/UX designer who turns user needs into thoughtful interfaces.

<p align="center">
  <img src="docs/media/02-who-am-i.jpg" alt="Dark skyscraper walls with the serif words 'I'm Pearlin.' centred on screen" width="860">
</p>

### Chapter 3 · Three ideas

Three short statements follow, one at a time: **Product thinking** (*I start with the problem*), **UI/UX design** (*I make the experience clear*) and **Frontend development** (*I bring it to life in the browser*).

<p align="center">
  <img src="docs/media/03-product-thinking.jpg" alt="Faded city windows with the heading 'Product thinking' and the line 'I start with the problem'" width="860">
</p>

### Chapter 4 · The window

One window is warmer than the rest. The camera settles outside it, and a quiet caption appears: *One idea at a time. One experience made real.*

<p align="center">
  <img src="docs/media/04-the-window.jpg" alt="A lit studio window in a dark building, glowing warm against the blue night, with a bed, desk and monitor visible inside" width="860">
</p>

### Chapter 5 · Welcome

The camera steps inside. *Welcome to Pearlin's World* offers two choices: **Enter Studio & Explore** or **View Projects**.

<p align="center">
  <img src="docs/media/05-the-studio.jpg" alt="The studio at night: a bookshelf, a framed car illustration on the wall, a bedside lamp, and a seated character at a desk with a monitor beside a tall window" width="860">
</p>

### Chapter 6 · Discover

Inside the studio, six objects open real content. The next section covers them.

---

## Inside the studio

The standalone room lives at **`/room`**. Every interaction opens a clean HTML panel, so the content stays readable, focusable and searchable instead of being trapped inside a canvas.

| Object | What it opens |
|---|---|
| **Monitor** | Selected projects: CropDoctor, CosplayBook AI, DharaWatch. Each lists the role, a summary, confirmed tags and repository or demo links. |
| **Camera** | A photography gallery with previous/next controls. It shows an explicit empty state until approved photographs are added. |
| **Bookshelf** | Confirmed skills grouped by category, plus a note that a résumé PDF is pending. |
| **Seated character** | An About panel with a short bio and links to GitHub and LinkedIn. |
| **Miso the calico cat** | A small pet interaction: idle breathing, blinking and tail sway, and a turn, stretch and slow blink when petted. An optional synthesized purr plays only if Sound is turned on. |
| **OLED television** | Switches between a dark reflective off-state and a quiet night-city ambient screen. |

<table>
  <tr>
    <td width="50%"><img src="docs/media/panel-projects.jpg" alt="The Workstation panel listing CropDoctor and CosplayBook AI with roles, summaries, tags and Live Demo and GitHub Repository buttons"></td>
    <td width="50%"><img src="docs/media/panel-skills.jpg" alt="The Bookshelf panel listing confirmed skills in three groups: Frontend Development, UI/UX and Product Thinking, and Interactive 3D and Motion"></td>
  </tr>
  <tr>
    <td align="center"><sub>Monitor → Projects</sub></td>
    <td align="center"><sub>Bookshelf → Skills</sub></td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/media/panel-photos.jpg" alt="The Camera panel showing the Photography Gallery with a 'No approved photography files added yet' empty state"></td>
    <td width="50%"><img src="docs/media/panel-about.jpg" alt="The About panel with a short bio and links"></td>
  </tr>
  <tr>
    <td align="center"><sub>Camera → Photography (empty state until photos are approved)</sub></td>
    <td align="center"><sub>Seated character → About</sub></td>
  </tr>
</table>

---

## Two ways to explore

The same small world supports two modes.

| | **Guided tour** | **Explore** |
|---|---|---|
| **Feel** | A short, controlled camera journey. Pause and resume at any time. | A bounded first-person walkthrough of the studio. |
| **Start** | The default path. | Chosen explicitly, so the mouse is never captured unexpectedly. |

### Controls

| Input | Action |
|---|---|
| `W` `A` `S` `D` or arrow keys | Move (Explore) |
| Mouse | Look around, after pointer lock starts in Explore |
| `E` or click | Interact with the focused object |
| `Esc` | Release the cursor |
| Touch screens | On-screen D-pad and a drag-to-look pad |
| **Sound** toggle | Audio is **off** by default |

---

## Built to be reachable

A 3D scene should not be the only way to reach the work.

- **Content outside the canvas.** The project, skills, photography-status and about content is also rendered as ordinary HTML below the scene, readable without WebGL.
- **WebGL fallback.** If WebGL can't start, the page falls back to the non-3D content instead of showing a blank screen.
- **Reduced motion.** The scroll film and the room respect `prefers-reduced-motion` with static behavior.
- **Native dialogs.** Panels use the browser's `<dialog>` element for modal focus handling and Escape-to-close, with keyboard-operable controls.
- **Touch and keyboard.** Touch controls are visible on touch screens, and no interaction requires a mouse.
- **Quiet by default.** Sound starts off and only plays when the visitor turns it on.

---

## Under the hood

```mermaid
flowchart TB
    subgraph Next["Next.js App Router"]
        HOME["/ (city opening)"]
        ROOM["/room (studio slice)"]
    end

    subgraph City["City opening"]
        OS["OpeningSequence.tsx<br/>GSAP ScrollTrigger master timeline<br/>6 labelled beats"]
        CC["CityCanvas.tsx<br/>WebGL check + fallback"]
        CS["cityScene.ts<br/>Three.js scene, shaders, textures, street life"]
    end

    subgraph Studio["Studio slice"]
        RS["RoomPreviewSequence.tsx<br/>Guided tour, Explore, HUD, touch pad"]
        RC["RoomPreviewCanvas.tsx<br/>one isolated renderer, offscreen pause"]
        RSC["roomScene.ts<br/>props, interior, character, textures"]
        MODAL["StudioPanelModal.tsx<br/>native dialog panels"]
    end

    DATA["data/site.ts<br/>typed, verified content"]

    HOME --> OS --> CC --> CS
    ROOM --> RS --> RC --> RSC
    RS --> MODAL
    DATA --> MODAL
    DATA --> HOME
    DATA --> ROOM
```

### Design decisions

| Decision | Why |
|---|---|
| **One WebGL renderer per route** | Keeps memory pressure down. The city and the room are never mounted at the same time. |
| **Scenes built in code** | Geometry and textures are procedural, so there are no model files to download or license. |
| **Pixel ratio clamped to 1.25 / 1.5** | Caps GPU cost on dense displays, using the lower value on low-memory devices. |
| **Offscreen rendering pauses** | The studio stops rendering when it scrolls out of view. |
| **GSAP master timeline** | One timeline with named beats keeps the camera story coherent and easy to tune. |
| **Typed content module** | Projects, skills, photography and bio live in `src/data/site.ts`, so the panels and the HTML fallback show the same facts. |
| **HTML for every panel** | Real text is readable, focusable and searchable. |

### Stack

| Layer | Technology |
|---|---|
| Framework | Next.js `^16.5.0` (App Router), React `^19.3.1` |
| Language | TypeScript `^6.0.3` |
| 3D | Three.js `^0.187.0`, custom GLSL shaders, procedural canvas textures |
| Motion | GSAP `^3.15.1` with ScrollTrigger |
| Fonts | Manrope and DM Serif Display, self-hosted |
| Tooling | ESLint `^9.39.5` |

### Repository map

```text
Night_city_life/
├── src/
│   ├── app/
│   │   ├── page.tsx              # City opening route "/"
│   │   ├── room/page.tsx         # Studio slice route "/room"
│   │   ├── layout.tsx
│   │   └── globals.css
│   ├── components/
│   │   ├── city/                 # Scroll film: scene, shaders, textures, street life
│   │   └── room/                 # Studio: scene, props, interior, character, panels
│   └── data/
│       └── site.ts               # Verified projects, skills, photography, bio
├── public/images/                # Reference images
├── docs/
│   ├── media/                    # Banner, film, GIF preview, screenshots
│   └── PROJECT_BRIEF.md          # The original product and build brief
├── AGENTS.md
└── package.json
```

---

## Run it locally

**Requirements:** Node.js `20.9` or newer (the Next.js 16 requirement) and npm.

```bash
git clone https://github.com/Pearlin-Tech/Night_city_life.git
cd Night_city_life
npm ci
npm run dev
```

Open <http://localhost:3000>. The city opening is at `/`, and the studio slice is at `/room`.

| Script | Purpose |
|---|---|
| `npm run dev` | Start the development server |
| `npm run build` | Production build |
| `npm start` | Serve the production build |
| `npm run lint` | Lint with ESLint |
| `npm run typecheck` | Type-check with `tsc --noEmit` |

`npm ci` followed by `npm run build` completes successfully on the current code and produces the two static routes `/` and `/room`.

---

## Honest content, by design

The panels only show facts the author has confirmed.

- **Projects** list the real role and contribution for each one, including where collaborators built other parts.
- **Photography** stays empty until approved photographs are added to `public/photography/` and registered in `APPROVED_PHOTOGRAPHY`. The gallery never uses stock photos as stand-ins.
- **Résumé** is marked pending until a PDF is added.
- **DharaWatch** links stay hidden until the repository and deployment URLs are confirmed.

---

## Status and roadmap

The project is a work in progress. The build plan has five phases, summarised from [`docs/PROJECT_BRIEF.md`](docs/PROJECT_BRIEF.md).

| Phase | Goal | Status |
|---|---|---|
| **1 · Studio slice** | One polished room with bounded movement and the first interaction | Built; visual polish continuing |
| **2 · Core exploration** | Character, camera and bookshelf panels, guided tour, mode toggle, touch, reduced motion | Largely in place for the studio |
| **3 · Scene continuity** | Street and room in one renderer, with a clean doorway transition | Not started: city and room are separate routes today |
| **4 · Performance and release** | Profile in Safari, Chrome and mobile; fix memory pressure | Pending: physical Safari and iOS profiling still open |
| **5 · Case study** | Screenshots, film, architecture notes, measured results | In progress (this README) |

---

## Known limitations

- **Performance is not yet measured.** No frame-time, memory or load figures are published, and none will be until they are measured on real devices.
- **Safari and iOS profiling is still open.** An earlier Safari "significant memory" reload warning is the reason for the one-renderer-per-route design, but the fix is not yet verified on physical hardware.
- **The city and the studio are separate routes.** The seamless doorway transition between them is planned, not built.
- **Photography and résumé are pending.** Those panels show clear empty or pending states.
- **Art direction is still being refined.** Props are procedurally built, and detail and polish are ongoing.

---

## About the media

- The **film** and **screenshots** were captured from the running production build, using headless Chrome with software WebGL, at 1280 × 720. Scroll positions were stepped frame by frame and then blended into smooth motion.
- The **voiceover is synthetic**, generated offline with [Kokoro](https://github.com/thewh1teagle/kokoro-onnx) text-to-speech. It is not a recording of a person.
- The **banner** is an original animated SVG.

---

## The author

**Pearlin Dadhania** is a product-minded frontend developer and UI/UX designer, studying integrated CSE + MBA at Nirma University.

- GitHub: [Pearlin-Tech](https://github.com/Pearlin-Tech)
- LinkedIn: [Pearlin Dadhania](https://www.linkedin.com/in/pearlin-dadhania-11b27732a/)

Other projects: [CropDoctor](https://github.com/Pearlin-Tech/CROPOCTOR) · [CosplayBook AI](https://github.com/Pearlin-Tech/CosplayBook-Ai)

**License:** a license has not been selected yet. Until a `LICENSE` file is added, all rights are reserved by the author.
