"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Link from "next/link";
import { STUDIO_SLICE_META } from "@/data/site";
import { RoomPreviewCanvas } from "./RoomPreviewCanvas";
import type { HotspotId } from "./roomInteriorBuilder";
import type { RoomSceneHandle, StudioMode } from "./roomScene";
import { StudioPanelModal, type StudioPanelId } from "./StudioPanelModal";

gsap.registerPlugin(ScrollTrigger);

const HOTSPOT_LABELS: Record<
  HotspotId,
  { title: string; action: string; hint: string }
> = {
  computer: {
    title: "Workstation Monitor",
    action: "View Projects",
    hint: "Press E or Click",
  },
  camera: {
    title: "Mirrorless Camera",
    action: "Open Photography",
    hint: "Press E or Click",
  },
  cat: {
    title: "Miso the Calico",
    action: "Pet cat",
    hint: "Press E or Click",
  },
  tv: {
    title: "OLED Television",
    action: "Toggle power",
    hint: "Press E or Click",
  },
  bookshelf: {
    title: "Studio Bookshelf",
    action: "View Skills",
    hint: "Press E or Click",
  },
  character: {
    title: "Pearlin Dadhania",
    action: "Read About",
    hint: "Press E or Click",
  },
};

function subscribeMotion(cb: () => void) {
  const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
}

function getMotionEnabled() {
  return !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function getServerMotion() {
  return false;
}

function getRoomBeat(p: number): number {
  if (p < 0.28) return 1;
  if (p < 0.62) return 2;
  if (p < 0.88) return 3;
  return 4;
}

/** Synthesizes a subtle, non-intrusive low purr using Web Audio API (no external asset needed). */
function playSoftCatPurr() {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const duration = 0.85;

    const master = ctx.createGain();
    master.gain.setValueAtTime(0.0001, now);
    master.gain.exponentialRampToValueAtTime(0.055, now + 0.16);
    master.gain.exponentialRampToValueAtTime(0.042, now + 0.55);
    master.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(175, now);

    const baseOsc = ctx.createOscillator();
    baseOsc.type = "triangle";
    baseOsc.frequency.setValueAtTime(27, now);

    const harmonicOsc = ctx.createOscillator();
    harmonicOsc.type = "sine";
    harmonicOsc.frequency.setValueAtTime(54, now);

    const harmonicGain = ctx.createGain();
    harmonicGain.gain.setValueAtTime(0.35, now);

    baseOsc.connect(filter);
    harmonicOsc.connect(harmonicGain);
    harmonicGain.connect(filter);
    filter.connect(master);
    master.connect(ctx.destination);

    baseOsc.start(now);
    harmonicOsc.start(now);
    baseOsc.stop(now + duration);
    harmonicOsc.stop(now + duration);

    window.setTimeout(() => {
      void ctx.close().catch(() => {});
    }, 1050);
  } catch {
    // Ignore audio context restrictions gracefully
  }
}

export function RoomPreviewSequence() {
  const sectionRef = useRef<HTMLElement>(null);
  const posterRef = useRef<HTMLDivElement>(null);
  const posterImgRef = useRef<HTMLImageElement>(null);
  const sceneHandleRef = useRef<RoomSceneHandle | null>(null);
  const progressRef = useRef(0);
  const lastBeatRef = useRef(1);
  const soundEnabledRef = useRef(false);
  const activePanelRef = useRef<StudioPanelId | null>(null);
  const guidedPausedRef = useRef(false);
  const pausedForPanelRef = useRef(false);
  const savedScrollYRef = useRef<number | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const lookDragRef = useRef<{ active: boolean; x: number; y: number }>({
    active: false,
    x: 0,
    y: 0,
  });

  const [mode, setMode] = useState<StudioMode>("launch");
  const [activePanel, setActivePanel] = useState<StudioPanelId | null>(null);
  const [activeHotspot, setActiveHotspot] = useState<HotspotId | null>(null);
  const [pointerLocked, setPointerLocked] = useState(false);
  const [webglReady, setWebglReady] = useState(false);
  const [guidedBeat, setGuidedBeat] = useState(1);
  const [guidedPaused, setGuidedPaused] = useState(false);
  const [tvPowerOn, setTvPowerOn] = useState(true);
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [statusToast, setStatusToast] = useState<string | null>(null);

  useEffect(() => {
    soundEnabledRef.current = soundEnabled;
  }, [soundEnabled]);

  useEffect(() => {
    activePanelRef.current = activePanel;
  }, [activePanel]);

  useEffect(() => {
    guidedPausedRef.current = guidedPaused;
  }, [guidedPaused]);

  const showToast = useCallback((message: string) => {
    setStatusToast(message);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setStatusToast(null);
      toastTimerRef.current = null;
    }, 2800);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const handleWebGLStateChange = useCallback((active: boolean) => {
    setWebglReady(active);
    if (posterRef.current) {
      posterRef.current.dataset.webglActive = active ? "true" : "false";
    }
  }, []);

  const handleSceneReady = useCallback(() => {
    ScrollTrigger.refresh();
  }, []);

  const openPanel = useCallback(
    (panel: StudioPanelId) => {
      sceneHandleRef.current?.releasePointerLock();
      if (mode === "guided" && !guidedPausedRef.current) {
        savedScrollYRef.current = window.scrollY;
        pausedForPanelRef.current = true;
        setGuidedPaused(true);
      }
      setActivePanel(panel);
    },
    [mode],
  );

  const closePanel = useCallback(() => {
    setActivePanel(null);
    if (pausedForPanelRef.current) {
      pausedForPanelRef.current = false;
      const restoreY = savedScrollYRef.current;
      savedScrollYRef.current = null;
      if (restoreY !== null && Math.abs(window.scrollY - restoreY) > 2) {
        window.scrollTo({ top: restoreY, behavior: "instant" });
      }
      setGuidedPaused(false);
    }
  }, []);

  const handleInteractHotspot = useCallback(
    (id: HotspotId) => {
      if (activePanelRef.current !== null) return;

      switch (id) {
        case "computer":
          openPanel("projects");
          return;
        case "camera":
          openPanel("photography");
          return;
        case "bookshelf":
          openPanel("skills");
          return;
        case "character":
          openPanel("about");
          return;
        case "cat": {
          sceneHandleRef.current?.petCat();
          if (soundEnabledRef.current) {
            playSoftCatPurr();
          }
          showToast(
            soundEnabledRef.current
              ? "Miso stretches and purrs softly."
              : "Miso stretches and blinks slowly.",
          );
          return;
        }
        case "tv": {
          const nextOn = sceneHandleRef.current?.toggleTvPower();
          if (typeof nextOn === "boolean") {
            setTvPowerOn(nextOn);
            showToast(
              nextOn ? "TV screen turned on." : "TV turned off.",
            );
          }
          return;
        }
      }
    },
    [openPanel, showToast],
  );

  const startGuidedTour = useCallback(() => {
    sceneHandleRef.current?.releasePointerLock();
    pausedForPanelRef.current = false;
    savedScrollYRef.current = null;
    setGuidedPaused(false);
    setActiveHotspot(null);
    setMode("guided");
    window.requestAnimationFrame(() => {
      ScrollTrigger.refresh();
    });
  }, []);

  const startExploreMode = useCallback(() => {
    pausedForPanelRef.current = false;
    savedScrollYRef.current = null;
    setGuidedPaused(false);
    setActiveHotspot(null);
    setMode("explore");
    if (sectionRef.current) {
      const top = sectionRef.current.getBoundingClientRect().top + window.scrollY;
      if (Math.abs(window.scrollY - top) > 10) {
        window.scrollTo({ top, behavior: "instant" });
      }
    }
    sceneHandleRef.current?.requestPointerLock();
  }, []);

  const toggleGuidedPause = useCallback(() => {
    setGuidedPaused((prev) => {
      const next = !prev;
      if (!next) {
        const restoreY = savedScrollYRef.current;
        savedScrollYRef.current = null;
        if (restoreY !== null && Math.abs(window.scrollY - restoreY) > 2) {
          window.scrollTo({ top: restoreY, behavior: "instant" });
        }
      } else {
        savedScrollYRef.current = window.scrollY;
      }
      return next;
    });
  }, []);

  const enhanced = useSyncExternalStore(
    subscribeMotion,
    getMotionEnabled,
    getServerMotion,
  );

  const guidedSettled = guidedBeat === 4;
  const guidedInteractive =
    mode === "guided" && (guidedPaused || guidedSettled);
  const canInteractInStage =
    (mode === "explore" || guidedInteractive) && activePanel === null;

  // Guided scroll animation runs ONLY when mode === "guided" and enhanced motion is enabled.
  useEffect(() => {
    if (!enhanced || mode !== "guided") {
      return;
    }
    const section = sectionRef.current;
    if (!section) return;

    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: section,
        start: "top top",
        end: "bottom bottom",
        scrub: 1.25,
        invalidateOnRefresh: true,
        onUpdate: (self) => {
          if (guidedPausedRef.current || activePanelRef.current !== null) {
            return;
          }
          const p = self.progress;
          progressRef.current = p;

          document.documentElement.style.setProperty(
            "--room-progress",
            Math.max(0.08, p).toFixed(4),
          );

          if (posterImgRef.current) {
            const scale = 1.0 + p * 0.08;
            posterImgRef.current.style.transform = `scale(${scale.toFixed(4)})`;
          }

          const beat = getRoomBeat(p);
          if (beat !== lastBeatRef.current) {
            lastBeatRef.current = beat;
            setGuidedBeat(beat);
          }
        },
      });
    }, section);

    return () => ctx.revert();
  }, [enhanced, mode]);

  const setTouchMove = (x: number, y: number) => {
    sceneHandleRef.current?.setTouchMove(x, y);
  };

  const hotspotMeta = activeHotspot ? HOTSPOT_LABELS[activeHotspot] : null;

  return (
    <>
      <a href="#room-overview" className="skip-to-content">
        Skip to studio overview &amp; projects
      </a>

      <header className="chapter-hud room-hud" aria-label="Studio controls menu">
        <div className="room-hud__left">
          <Link href="/" className="room-back-pill">
            City Opening
          </Link>
          <div className="room-mode-tabs" role="group" aria-label="Experience mode">
            <button
              type="button"
              onClick={startGuidedTour}
              aria-pressed={mode === "guided"}
              className="room-mode-btn"
            >
              Guided tour
            </button>
            <button
              type="button"
              onClick={startExploreMode}
              aria-pressed={mode === "explore"}
              className="room-mode-btn"
            >
              Explore
            </button>
            {mode === "guided" && (
              <button
                type="button"
                onClick={toggleGuidedPause}
                aria-pressed={guidedPaused}
                className="room-mode-btn"
              >
                {guidedPaused ? "Resume" : "Pause"}
              </button>
            )}
          </div>

          <div className="room-mode-tabs" role="group" aria-label="Studio panels">
            <button
              type="button"
              data-studio-panel-trigger="projects"
              aria-pressed={activePanel === "projects"}
              onClick={() => openPanel("projects")}
              className="room-mode-btn room-mode-btn--accent"
            >
              Projects
            </button>
            <button
              type="button"
              data-studio-panel-trigger="photography"
              aria-pressed={activePanel === "photography"}
              onClick={() => openPanel("photography")}
              className="room-mode-btn"
            >
              Photos
            </button>
            <button
              type="button"
              data-studio-panel-trigger="skills"
              aria-pressed={activePanel === "skills"}
              onClick={() => openPanel("skills")}
              className="room-mode-btn"
            >
              Skills
            </button>
            <button
              type="button"
              data-studio-panel-trigger="about"
              aria-pressed={activePanel === "about"}
              onClick={() => openPanel("about")}
              className="room-mode-btn"
            >
              About
            </button>
          </div>
        </div>

        <div className="room-hud__right">
          <button
            type="button"
            onClick={() => setSoundEnabled((prev) => !prev)}
            aria-pressed={soundEnabled}
            className="room-mode-btn"
          >
            Sound: {soundEnabled ? "On" : "Off"}
          </button>

          {mode === "guided" && (
            <div className="progress-cue" aria-label="Guided tour progress">
              <span className="progress-cue__label" data-room-progress-label="">
                {String(guidedBeat).padStart(2, "0")} / 04
              </span>
              <span className="progress-cue__track" aria-hidden="true">
                <span className="progress-cue__fill room-progress-fill" />
              </span>
            </div>
          )}
        </div>
      </header>

      <section
        id="room-preview"
        ref={sectionRef}
        className="opening-sequence room-preview-sequence"
        data-enhanced={enhanced ? "true" : "false"}
        data-mode={mode}
        aria-label="Night City Life studio exploration"
      >
        {enhanced ? (
          <div className="opening-stage">
            <div className="opening-environment">
              <div
                ref={posterRef}
                className="opening-poster"
                data-webgl-active="false"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  ref={posterImgRef}
                  src="/images/cozy-studio-room.webp"
                  alt="Night City Life apartment studio interior"
                  width={1376}
                  height={768}
                  decoding="async"
                  fetchPriority="high"
                  className="opening-poster__layer"
                />
              </div>

              <RoomPreviewCanvas
                mode={mode}
                progressRef={progressRef}
                guidedInteractive={guidedInteractive}
                inputPaused={activePanel !== null}
                sceneHandleRef={sceneHandleRef}
                onWebGLStateChange={handleWebGLStateChange}
                onSceneReady={handleSceneReady}
                onActiveHotspotChange={setActiveHotspot}
                onInteractHotspot={handleInteractHotspot}
                onTvPowerChange={setTvPowerOn}
                onPointerLockChange={setPointerLocked}
              />
            </div>

            <div className="opening-edge-scrim" aria-hidden="true" />

            {/* Concise Onboarding Launch Card */}
            {mode === "launch" && (
              <div className="room-launch-backdrop">
                <div className="room-launch-card" role="region" aria-label="Choose studio mode">
                  <p className="room-launch-card__kicker">
                    {STUDIO_SLICE_META.projectTitle}
                  </p>
                  <h1 className="room-launch-card__title">
                    {STUDIO_SLICE_META.tagline}
                  </h1>
                  <p className="room-launch-card__body">
                    Take a scroll-guided pass through Pearlin’s night studio or
                    walk around in Explore mode to inspect the monitor, camera,
                    TV, bookshelf, Miso, and Pearlin.
                  </p>
                  <div className="room-launch-card__actions">
                    <button
                      type="button"
                      onClick={startGuidedTour}
                      className="room-btn room-btn--primary"
                    >
                      Guided tour
                    </button>
                    <button
                      type="button"
                      onClick={startExploreMode}
                      className="room-btn room-btn--secondary"
                      disabled={!webglReady}
                    >
                      Explore studio
                    </button>
                    <button
                      type="button"
                      onClick={() => openPanel("projects")}
                      className="room-btn room-btn--ghost"
                    >
                      View Projects
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Explore Crosshair */}
            {mode === "explore" && (
              <div
                className="explore-reticle"
                data-focused={Boolean(hotspotMeta && activePanel === null)}
                aria-hidden="true"
              />
            )}

            {/* Unified Interactive Prompt */}
            {canInteractInStage && hotspotMeta && activeHotspot && (
              <div className="explore-prompt-wrap">
                <button
                  type="button"
                  onClick={() => handleInteractHotspot(activeHotspot)}
                  className="explore-prompt-pill"
                >
                  <strong>{hotspotMeta.title}</strong> · {hotspotMeta.hint}:{" "}
                  {hotspotMeta.action}
                  {activeHotspot === "tv"
                    ? ` (${tvPowerOn ? "Currently On" : "Currently Off"})`
                    : ""}
                </button>
              </div>
            )}

            {/* Non-blocking interaction feedback toast (Cat pet / TV power) */}
            {statusToast && (
              <div className="studio-toast" role="status" aria-live="polite">
                {statusToast}
              </div>
            )}

            {/* Explore On-Screen Controls + Touch Pad */}
            {mode === "explore" && (
              <div
                className="explore-controls-bar"
                role="region"
                aria-label="Studio navigation controls"
              >
                <div className="explore-controls-hints">
                  <span>
                    <kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> or Arrows: Move
                  </span>
                  <span>
                    {pointerLocked
                      ? "Mouse look active · Esc releases cursor"
                      : "Click view to lock cursor · or drag look pad"}
                  </span>
                  <span>
                    <kbd>E</kbd> / Click highlighted prop to interact
                  </span>
                </div>

                <div className="explore-touch-pad">
                  <div className="explore-dpad" aria-label="Movement controls">
                    <button
                      type="button"
                      aria-label="Move forward"
                      onPointerDown={() => setTouchMove(0, 1)}
                      onPointerUp={() => setTouchMove(0, 0)}
                      onPointerLeave={() => setTouchMove(0, 0)}
                    >
                      ▲
                    </button>
                    <div className="explore-dpad__mid">
                      <button
                        type="button"
                        aria-label="Move left"
                        onPointerDown={() => setTouchMove(-1, 0)}
                        onPointerUp={() => setTouchMove(0, 0)}
                        onPointerLeave={() => setTouchMove(0, 0)}
                      >
                        ◀
                      </button>
                      <button
                        type="button"
                        aria-label="Move backward"
                        onPointerDown={() => setTouchMove(0, -1)}
                        onPointerUp={() => setTouchMove(0, 0)}
                        onPointerLeave={() => setTouchMove(0, 0)}
                      >
                        ▼
                      </button>
                      <button
                        type="button"
                        aria-label="Move right"
                        onPointerDown={() => setTouchMove(1, 0)}
                        onPointerUp={() => setTouchMove(0, 0)}
                        onPointerLeave={() => setTouchMove(0, 0)}
                      >
                        ▶
                      </button>
                    </div>
                  </div>

                  <div
                    className="explore-look-pad"
                    role="application"
                    aria-label="Drag to look around"
                      onPointerDown={(e) => {
                        lookDragRef.current = {
                          active: true,
                          x: e.clientX,
                          y: e.clientY,
                        };
                        try {
                          e.currentTarget.setPointerCapture(e.pointerId);
                        } catch {
                          // Synthetic pointer events may not carry an active browser pointerId
                        }
                      }}
                    onPointerMove={(e) => {
                      if (!lookDragRef.current.active) return;
                      const dx = e.clientX - lookDragRef.current.x;
                      const dy = e.clientY - lookDragRef.current.y;
                      lookDragRef.current.x = e.clientX;
                      lookDragRef.current.y = e.clientY;
                      sceneHandleRef.current?.nudgeLook(dx, dy);
                    }}
                    onPointerUp={() => {
                      lookDragRef.current.active = false;
                    }}
                    onPointerCancel={() => {
                      lookDragRef.current.active = false;
                    }}
                  >
                    Drag to look
                  </div>
                </div>
              </div>
            )}

            {/* Guided Scroll Cue */}
            {mode === "guided" && (
              <div className="scroll-cue" aria-hidden="true">
                <span className="scroll-cue__line" />
                <span>
                  {guidedInteractive
                    ? "Tour interactive · Hover or click Monitor, Camera, TV, Bookshelf, Cat, or Pearlin"
                    : "Scroll guided tour · Pause anytime or use HUD tabs"}
                </span>
              </div>
            )}
          </div>
        ) : (
          <article className="static-beat" aria-label="Night City Life static fallback">
            <div className="opening-environment" aria-hidden="true">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/cozy-studio-room.webp"
                alt="Pearlin Dadhania's cozy night studio bedroom overlooking the city skyline"
                width={1376}
                height={768}
                className="opening-poster__layer"
              />
            </div>
            <div className="opening-edge-scrim" aria-hidden="true" />
            <div className="room-launch-backdrop">
              <div className="room-launch-card">
                <p className="room-launch-card__kicker">
                  {STUDIO_SLICE_META.projectTitle} · Reduced Motion
                </p>
                <h1 className="room-launch-card__title">
                  {STUDIO_SLICE_META.tagline}
                </h1>
                <p className="room-launch-card__body">
                  3D motion is paused automatically for reduced-motion preferences.
                  Open any studio station panel directly or browse everything below.
                </p>
                <div className="room-launch-card__actions">
                  <button
                    type="button"
                    data-studio-panel-trigger="projects"
                    onClick={() => openPanel("projects")}
                    className="room-btn room-btn--primary"
                  >
                    Projects
                  </button>
                  <button
                    type="button"
                    data-studio-panel-trigger="photography"
                    onClick={() => openPanel("photography")}
                    className="room-btn room-btn--secondary"
                  >
                    Photography
                  </button>
                  <button
                    type="button"
                    data-studio-panel-trigger="skills"
                    onClick={() => openPanel("skills")}
                    className="room-btn room-btn--secondary"
                  >
                    Skills
                  </button>
                  <button
                    type="button"
                    data-studio-panel-trigger="about"
                    onClick={() => openPanel("about")}
                    className="room-btn room-btn--ghost"
                  >
                    About
                  </button>
                </div>
              </div>
            </div>
          </article>
        )}
      </section>

      <StudioPanelModal
        panel={activePanel}
        onSelectPanel={openPanel}
        onClose={closePanel}
      />
    </>
  );
}
