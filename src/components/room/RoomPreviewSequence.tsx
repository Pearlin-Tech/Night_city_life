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
import { ProjectsModal } from "./ProjectsModal";
import { RoomPreviewCanvas } from "./RoomPreviewCanvas";
import type { RoomSceneHandle, StudioMode } from "./roomScene";

gsap.registerPlugin(ScrollTrigger);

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

export function RoomPreviewSequence() {
  const sectionRef = useRef<HTMLElement>(null);
  const posterRef = useRef<HTMLDivElement>(null);
  const posterImgRef = useRef<HTMLImageElement>(null);
  const sceneHandleRef = useRef<RoomSceneHandle | null>(null);
  const progressRef = useRef(0);
  const lastBeatRef = useRef(1);
  const lookDragRef = useRef<{ active: boolean; x: number; y: number }>({
    active: false,
    x: 0,
    y: 0,
  });

  const [mode, setMode] = useState<StudioMode>("launch");
  const [projectsOpen, setProjectsOpen] = useState(false);
  const [computerFocused, setComputerFocused] = useState(false);
  const [pointerLocked, setPointerLocked] = useState(false);
  const [webglReady, setWebglReady] = useState(false);
  const [guidedBeat, setGuidedBeat] = useState(1);

  const enhanced = useSyncExternalStore(
    subscribeMotion,
    getMotionEnabled,
    getServerMotion,
  );

  const handleWebGLStateChange = useCallback((active: boolean) => {
    setWebglReady(active);
    if (posterRef.current) {
      posterRef.current.dataset.webglActive = active ? "true" : "false";
    }
  }, []);

  const handleSceneReady = useCallback(() => {
    ScrollTrigger.refresh();
  }, []);

  const handleOpenProjects = useCallback(() => {
    sceneHandleRef.current?.releasePointerLock();
    setProjectsOpen(true);
  }, []);

  const handleCloseProjects = useCallback(() => {
    setProjectsOpen(false);
  }, []);

  const startGuidedTour = useCallback(() => {
    sceneHandleRef.current?.releasePointerLock();
    setMode("guided");
    window.requestAnimationFrame(() => {
      ScrollTrigger.refresh();
    });
  }, []);

  const startExploreMode = useCallback(() => {
    setMode("explore");
    // Scroll viewport cleanly to top of sticky stage so Explore occupies full viewport
    if (sectionRef.current) {
      const top = sectionRef.current.getBoundingClientRect().top + window.scrollY;
      if (Math.abs(window.scrollY - top) > 10) {
        window.scrollTo({ top, behavior: "instant" });
      }
    }
    sceneHandleRef.current?.requestPointerLock();
  }, []);

  // Guided scroll animation runs ONLY when mode === "guided" and enhanced motion is enabled.
  // In Explore or Launch mode, scrolling never moves the 3D Explore camera.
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
            <button
              type="button"
              onClick={handleOpenProjects}
              className="room-mode-btn room-mode-btn--accent"
            >
              Projects
            </button>
          </div>
        </div>

        <div className="room-hud__right">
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
                inputPaused={projectsOpen}
                sceneHandleRef={sceneHandleRef}
                onWebGLStateChange={handleWebGLStateChange}
                onSceneReady={handleSceneReady}
                onComputerFocusChange={setComputerFocused}
                onInteractComputer={handleOpenProjects}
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
                    Take a quick scroll-guided pass through Pearlin’s night studio or
                    walk around freely in Explore mode to inspect the workstation.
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
                      onClick={handleOpenProjects}
                      className="room-btn room-btn--ghost"
                    >
                      View Projects
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Explore Mode Crosshair Reticle + Interactive Prompt + On-Screen Controls */}
            {mode === "explore" && (
              <>
                <div
                  className="explore-reticle"
                  data-focused={computerFocused ? "true" : "false"}
                  aria-hidden="true"
                />

                {computerFocused && !projectsOpen && (
                  <div className="explore-prompt-wrap">
                    <button
                      type="button"
                      onClick={handleOpenProjects}
                      className="explore-prompt-pill"
                    >
                      <strong>Workstation Monitor</strong> · Press <kbd>E</kbd> or Click to view Projects
                    </button>
                  </div>
                )}

                <div className="explore-controls-bar" role="region" aria-label="Studio navigation controls">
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
                      <kbd>E</kbd> / Click monitor: Projects
                    </span>
                  </div>

                  {/* Visible Touch & Pointer Accessibility Pad */}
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
                        e.currentTarget.setPointerCapture(e.pointerId);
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
              </>
            )}

            {/* Guided Scroll Cue */}
            {mode === "guided" && (
              <div className="scroll-cue" aria-hidden="true">
                <span className="scroll-cue__line" />
                <span>Scroll guided tour · Click monitor or Projects anytime</span>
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
                  Browse Pearlin’s projects directly below or open the Projects panel.
                </p>
                <div className="room-launch-card__actions">
                  <button
                    type="button"
                    onClick={handleOpenProjects}
                    className="room-btn room-btn--primary"
                  >
                    Open Projects
                  </button>
                </div>
              </div>
            </div>
          </article>
        )}
      </section>

      <ProjectsModal open={projectsOpen} onClose={handleCloseProjects} />
    </>
  );
}
