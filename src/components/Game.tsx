"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Game as Engine, Panel, View } from "@/game/engine";
import { BUILDING_NAMES, FLOOR_LOCK, RANKS, STORIES } from "@/game/stories";
import { levelOf, rankOf, sealCount } from "@/game/progress";

const FILTER_CSS = [
  "none",
  "contrast(1.18) saturate(1.25) sepia(0.12)",
  "grayscale(1) contrast(1.3) brightness(1.08)",
  "saturate(1.6) brightness(1.12) hue-rotate(-12deg)",
];
const FILTER_NAMES = ["Natural", "Cinema", "Noir", "Dream"];

export function Game({ photos }: { photos: string[] }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [view, setView] = useState<View | null>(null);
  const [game, setGame] = useState<Engine | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let dead = false;
    let created: Engine | null = null;
    import("@/game/engine")
      .then(async ({ Game }) => {
        if (dead || !canvas.current) return;
        created = new Game(canvas.current, photos, (v) => !dead && setView(v));
        setGame(created);
        await created.init();
      })
      .catch((e: unknown) => {
        console.error(e);
        if (!dead) setError("The city could not start. This experience needs WebGL and a recent browser.");
      });
    return () => {
      dead = true;
      created?.dispose();
    };
  }, [photos]);

  const run = (fn: (e: Engine) => void) => () => {
    if (game) fn(game);
  };
  const openPanel = (p: Panel) => run((e) => e.open(p));

  return (
    <div className="game" data-lens={view?.lens}>
      <canvas
        ref={canvas}
        tabIndex={0}
        aria-label="3D night city. Move with W A S D, interact with E. Press H for all controls."
        style={{ filter: view?.lens ? FILTER_CSS[view.filter] : undefined }}
      />

      {(!view?.started || error) && <Title view={view} error={error} onStart={(s) => game?.start(s)} />}

      {view?.started && !view.lens && <Hud view={view} run={run} openPanel={openPanel} />}

      {view?.lens && (
        <div className="lens">
          <div className="lens__frame" />
          <p className="lens__label">ECHO LENS · {FILTER_NAMES[view.filter]}</p>
          <div className="lens__bar">
            <button onClick={run((e) => e.cycleFilter())}>Filter (V)</button>
            <button className="lens__shutter" aria-label="Take photo" onClick={run((e) => e.capture())} />
            <button onClick={run((e) => e.toggleLens())}>Close (C)</button>
          </div>
        </div>
      )}
      {!!view?.flash && <div key={view.flash} className="flash" />}

      {view?.started && view.prompt && (
        <button className="prompt" onClick={run((e) => e.interact())}>
          <kbd>E</kbd> {view.prompt}
        </button>
      )}

      <div aria-live="polite">
        {view?.started && view.toast && <p key={view.toast.id} className="toast">{view.toast.text}</p>}
        {view?.started && view.banner && (
          <div key={view.banner.id} className="banner">
            <strong>{view.banner.title}</strong>
            <span>{view.banner.sub}</span>
          </div>
        )}
      </div>

      {view?.started && <Touch run={run} />}

      {view?.panel && game && <Panels view={view} game={game} photos={photos} />}
    </div>
  );
}

type Run = (fn: (e: Engine) => void) => () => void;

function Title({ view, error, onStart }: { view: View | null; error: string | null; onStart: (sound: boolean) => void }) {
  const resume = view && sealCount(view.progress) > 0;
  return (
    <section className="title">
      <p className="title__kicker">An interactive 3D story city</p>
      <h1>
        Night City Life<span>The Lantern Hours</span>
      </h1>
      <p className="title__lede">
        At midnight, small gates open above the windows where something was left unsaid. You are the only one who can see
        them. Twelve floors, twelve stories. Listen, and climb from rank E to S.
      </p>
      {error ? (
        <p className="title__error" role="alert">{error}</p>
      ) : view?.ready ? (
        <div className="title__actions">
          <button className="btn btn--primary" onClick={() => onStart(true)}>
            {resume ? "Continue the night" : "Awaken"} with sound
          </button>
          <button className="btn" onClick={() => onStart(false)}>Play silently</button>
        </div>
      ) : (
        <p className="title__load" role="status">Lighting the lanterns… {view?.load ?? 0}%</p>
      )}
      <p className="title__keys">WASD move · Shift run · E interact · F lantern pulse · C camera · drag to look</p>
      <p className="title__credit">
        Made by Pearlin Dadhania · Modelled in Blender, running on Three.js ·{" "}
        <a href="https://github.com/Pearlin-Tech" target="_blank" rel="noopener noreferrer">GitHub</a> ·{" "}
        <a href="https://www.linkedin.com/in/pearlin-dadhania-11b27732a/" target="_blank" rel="noopener noreferrer">LinkedIn</a>
      </p>
    </section>
  );
}

function Hud({ view, run, openPanel }: { view: View; run: Run; openPanel: (p: Panel) => () => void }) {
  const p = view.progress;
  const rank = rankOf(p);
  const { level, into } = levelOf(p.xp);
  return (
    <>
      <div className="status window">
        <span className="status__rank">{rank.letter}</span>
        <div>
          <p className="status__title">{rank.title}</p>
          <p className="status__meta">Lv {level} · ◆ {p.shards} shards · ♥ {Math.min(p.trust, 99)}</p>
          <div className="status__xp" role="progressbar" aria-label="Experience" aria-valuenow={into}>
            <i style={{ width: `${into}%` }} />
          </div>
          <div className="status__seals" aria-label={`${sealCount(p)} of 12 story seals`}>
            {p.stories.map((s, i) => <i key={i} data-on={s.done} data-best={s.best} />)}
          </div>
        </div>
      </div>
      <div className="quest window">
        <p>QUEST</p>
        <strong>
          {view.room === null
            ? view.objective
            : p.stories[view.room].done
              ? "Story sealed. Leave when you like (Esc)."
              : p.stories[view.room].found.length < 3
                ? `Find clues ${p.stories[view.room].found.length}/3 — one shows only through the lens (C)`
                : `Talk to ${STORIES[view.room].resident}`}
        </strong>
      </div>
      <nav className="dock" aria-label="Game menu">
        {view.room !== null && <button onClick={run((e) => e.leaveRoom())}>← Street</button>}
        <button onClick={openPanel({ type: "journal" })}>Journal <kbd>Q</kbd></button>
        <button onClick={openPanel({ type: "album" })}>Album <kbd>B</kbd></button>
        <button onClick={run((e) => e.toggleLens())}>Lens <kbd>C</kbd></button>
        <button aria-pressed={view.sound} onClick={run((e) => e.toggleSound())}>Sound {view.sound ? "on" : "off"}</button>
        <button aria-pressed={view.rain} onClick={run((e) => e.toggleRain())}>Rain {view.rain ? "on" : "off"}</button>
        <button onClick={run((e) => e.toggleQuality())}>Detail: {view.quality}</button>
        <button onClick={openPanel({ type: "help" })}>Help <kbd>H</kbd></button>
      </nav>
    </>
  );
}

function Touch({ run }: { run: Run }) {
  const knob = useRef<HTMLElement>(null);
  const move = useCallback(
    (e: React.PointerEvent<HTMLDivElement>, active: boolean) => {
      const r = e.currentTarget.getBoundingClientRect();
      let x = active ? (e.clientX - r.left - r.width / 2) / (r.width / 2) : 0;
      let y = active ? (e.clientY - r.top - r.height / 2) / (r.height / 2) : 0;
      const l = Math.max(1, Math.hypot(x, y));
      x /= l;
      y /= l;
      if (knob.current) knob.current.style.transform = `translate(${x * 34}px, ${y * 34}px)`;
      run((g) => g.setStick(x, y))();
    },
    [run],
  );
  return (
    <div className="touch">
      <div
        className="touch__stick"
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          move(e, true);
        }}
        onPointerMove={(e) => e.currentTarget.hasPointerCapture(e.pointerId) && move(e, true)}
        onPointerUp={(e) => move(e, false)}
        onPointerCancel={(e) => move(e, false)}
      >
        <i ref={knob} />
      </div>
      <div className="touch__buttons">
        <button onClick={run((g) => g.pulse())}>Pulse</button>
        <button onClick={run((g) => g.jump())}>Jump</button>
        <button onClick={run((g) => g.interact())}>Act</button>
      </div>
    </div>
  );
}

function Panels({ view, game, photos }: { view: View; game: Engine; photos: string[] }) {
  const panel = view.panel!;
  const ref = useRef<HTMLDivElement>(null);
  const p = view.progress;
  const seals = sealCount(p);

  const step = panel.type === "talk" ? panel.choice : null;

  useEffect(() => {
    ref.current?.querySelector<HTMLElement>("[data-autofocus], button:not(:disabled)")?.focus();
  }, [panel.type, step]);

  let title = "";
  let body: React.ReactNode = null;

  if (panel.type === "elevator") {
    title = BUILDING_NAMES[panel.building];
    body = (
      <>
        <p className="muted">Choose a floor. A different story is happening behind each window.</p>
        <ul className="list">
          {[2, 1, 0].map((f) => {
            const i = panel.building * 3 + f;
            const locked = seals < FLOOR_LOCK[f];
            const done = p.stories[i].done;
            return (
              <li key={f}>
                <button disabled={locked} onClick={() => game.enterRoom(i)}>
                  <b>{STORIES[i].floorLabel}</b>
                  <span>{locked ? `Sealed: needs ${FLOOR_LOCK[f]} seals` : done ? `✓ ${STORIES[i].title}` : STORIES[i].title}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </>
    );
  } else if (panel.type === "clue") {
    const c = STORIES[panel.story].clues[panel.clue];
    title = c.name;
    body = (
      <>
        <p className="big">{c.text}</p>
        <button className="btn btn--primary" onClick={() => game.close()}>Keep looking</button>
      </>
    );
  } else if (panel.type === "talk") {
    const s = STORIES[panel.story];
    const found = p.stories[panel.story].found.length;
    title = s.resident;
    if (panel.choice !== null) {
      const c = s.choices[panel.choice];
      body = (
        <>
          <p className="big">{c.reply}</p>
          <p className="epilogue">{c.best ? s.epilogue : "Something still feels unfinished. You can come back and answer differently."}</p>
          <button className="btn btn--primary" onClick={() => game.close()}>Continue</button>
        </>
      );
    } else if (found < 3) {
      body = (
        <>
          <p className="big">{s.opening}</p>
          <p className="muted">Look around first: {found} of 3 clues found. Press C for the Echo Lens to find the hidden one.</p>
          <button className="btn btn--primary" onClick={() => game.close()}>Look around</button>
        </>
      );
    } else {
      body = (
        <>
          <p className="big">{p.stories[panel.story].best ? s.epilogue : s.question}</p>
          <ul className="list">
            {s.choices.map((c, i) => (
              <li key={c.label}>
                <button onClick={() => game.answer(panel.story, i)}><b>{c.label}</b></button>
              </li>
            ))}
          </ul>
        </>
      );
    }
  } else if (panel.type === "cat") {
    title = "Miso";
    body = (
      <>
        <p className="muted">Trust {Math.min(p.trust, 8)}/8 {p.trust >= 3 ? "· Miso now shows you hidden memory lights" : "· at 3, Miso shows you something"}</p>
        <div className="grid">
          <button className="btn" onClick={() => game.catAction("pet")}>Pet</button>
          <button className="btn" onClick={() => game.catAction("treat")}>Give a treat (◆1)</button>
          <button className="btn" onClick={() => game.catAction("lead")}>“Show me the way”</button>
          <button className="btn" onClick={() => game.catAction("stay")}>Stay here</button>
          <button className="btn" onClick={() => game.catAction("follow")}>Come with me</button>
          <button className="btn" disabled={p.trust < 8} onClick={() => game.catAction("ride")}>
            {p.trust < 8 ? "Shoulder ride (trust 8)" : "Hop on my shoulder"}
          </button>
        </div>
      </>
    );
  } else if (panel.type === "vending") {
    title = "Vending machine";
    body = (
      <>
        <p className="muted">You have ◆ {p.shards}.</p>
        <button className="btn btn--primary" onClick={() => game.drink()}>Moonlight Soda (◆1): move faster</button>
      </>
    );
  } else if (panel.type === "taxi") {
    title = "Night taxi";
    body = (
      <ul className="list">
        {BUILDING_NAMES.map((n, i) => (
          <li key={n}>
            <button onClick={() => game.travel(i)}>
              <b>{n}</b>
              <span>{[0, 1, 2].filter((f) => p.stories[i * 3 + f].done).length}/3 sealed</span>
            </button>
          </li>
        ))}
      </ul>
    );
  } else if (panel.type === "journal") {
    title = "Night journal";
    body = (
      <>
        <p className="muted">
          Rank {rankOf(p).letter} · {seals}/12 seals · {p.fireflies.length}/5 memories. Ranks:{" "}
          {RANKS.map((r) => `${r.letter} at ${r.seals}`).join(", ")}.
        </p>
        {BUILDING_NAMES.map((n, b) => (
          <div key={n}>
            <h3>{n}</h3>
            <ul className="journal">
              {[0, 1, 2].map((f) => {
                const s = STORIES[b * 3 + f];
                const st = p.stories[b * 3 + f];
                return (
                  <li key={f} data-done={st.done}>
                    <b>{st.found.length || st.done ? s.title : "???"}</b>
                    <span>
                      {st.done
                        ? st.best ? s.epilogue : "Sealed, but something is left unsaid."
                        : seals < FLOOR_LOCK[f] ? `${s.floorLabel} is sealed` : st.found.length ? s.hook : `${s.floorLabel}: not yet visited`}
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
        <button className="btn" onClick={() => window.confirm("Forget every story and start the night again?") && game.restart()}>
          Restart the night
        </button>
      </>
    );
  } else if (panel.type === "album") {
    title = "Album";
    body = (
      <>
        {photos.length > 0 && (
          <>
            <h3>Photographs by Pearlin</h3>
            <div className="photos">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {photos.map((src) => <figure key={src}><img src={src} alt="Photograph by Pearlin Dadhania" loading="lazy" /></figure>)}
            </div>
          </>
        )}
        <h3>Your shots from the city</h3>
        {p.shots.length === 0 ? (
          <p className="muted">Nothing developed yet. Press C to raise the Echo Lens, then click or press Space.</p>
        ) : (
          <div className="photos">
            {p.shots.map((s) => (
              <figure key={s.id}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={s.data} alt={`Your photo at ${s.where}`} />
                <figcaption>
                  {s.where}
                  <a href={s.data} download={`night-city-${s.id}.jpg`}>Save</a>
                  <button onClick={() => game.deleteShot(s.id)}>Delete</button>
                </figcaption>
              </figure>
            ))}
          </div>
        )}
      </>
    );
  } else if (panel.type === "help") {
    title = "How to walk the night";
    body = (
      <dl className="keys">
        {[
          ["W A S D / arrows", "Walk"], ["Shift", "Run"], ["Space", "Jump, or shutter in the lens"], ["Drag / wheel", "Look and zoom"],
          ["E", "Interact: doors, clues, people, cat, bench, taxi, crossing"], ["F", "Lantern pulse: banish rift wisps, brighten lamps"],
          ["C · V", "Echo Lens camera and its filters"], ["Q · B", "Journal and album"], ["Esc", "Close, or leave a room"],
        ].map(([k, v]) => (
          <div key={k}><dt>{k}</dt><dd>{v}</dd></div>
        ))}
      </dl>
    );
  } else if (panel.type === "finale") {
    title = "Dawn";
    body = (
      <>
        <p className="big">The Great Gate finds nothing left to feed on. The rain stops, and for the first time in a long while the district sees morning.</p>
        <ul className="journal">
          {STORIES.map((s, i) => (
            <li key={s.title} data-done><b>{s.title}</b><span>{p.stories[i].best ? s.epilogue : "Still waiting for the right words."}</span></li>
          ))}
        </ul>
        <button className="btn btn--primary" onClick={() => game.close()}>Walk into the morning</button>
      </>
    );
  }

  return (
    <div className="scrim" onPointerDown={(e) => e.target === e.currentTarget && game.close()}>
      <div ref={ref} className="panel window" role="dialog" aria-modal="true" aria-label={title}>
        <header>
          <h2>{title}</h2>
          <button aria-label="Close" onClick={() => game.close()}>✕</button>
        </header>
        {body}
      </div>
    </div>
  );
}
