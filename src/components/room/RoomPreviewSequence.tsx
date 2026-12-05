"use client";

import { useCallback, useEffect, useRef, useSyncExternalStore } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Link from "next/link";
import { RoomPreviewCanvas } from "./RoomPreviewCanvas";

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
  if (p < 0.22) return 1;
  if (p < 0.54) return 2;
  if (p < 0.8) return 3;
  return 4;
}

export function RoomPreviewSequence() {
  const sectionRef = useRef<HTMLElement>(null);
  const posterRef = useRef<HTMLDivElement>(null);
  const posterImgRef = useRef<HTMLImageElement>(null);
  const scrollCueRef = useRef<HTMLDivElement>(null);
  const entryCaptionRef = useRef<HTMLDivElement>(null);
  const settleCaptionRef = useRef<HTMLDivElement>(null);

  const progressRef = useRef(0);
  const lastBeatRef = useRef(1);

  const enhanced = useSyncExternalStore(
    subscribeMotion,
    getMotionEnabled,
    getServerMotion,
  );

  const handleWebGLStateChange = useCallback((active: boolean) => {
    if (posterRef.current) {
      posterRef.current.dataset.webglActive = active ? "true" : "false";
    }
  }, []);

  const handleSceneReady = useCallback(() => {
    ScrollTrigger.refresh();
  }, []);

  useEffect(() => {
    if (!enhanced) return;
    const section = sectionRef.current;
    if (!section) return;

    const progressLabelEl = document.querySelector<HTMLElement>(
      "[data-room-progress-label]",
    );

    const ctx = gsap.context(() => {
      if (scrollCueRef.current) {
        gsap.set(scrollCueRef.current, { opacity: 1, y: 0 });
      }
      if (entryCaptionRef.current) {
        gsap.set(entryCaptionRef.current, { opacity: 0.96, y: 0 });
      }
      if (settleCaptionRef.current) {
        gsap.set(settleCaptionRef.current, { opacity: 0, y: 12 });
      }

      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: section,
          start: "top top",
          end: "bottom bottom",
          scrub: 1.35,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            const p = self.progress;
            progressRef.current = p;

            document.documentElement.style.setProperty(
              "--room-progress",
              Math.max(0.06, p).toFixed(4),
            );

            // Subtle static poster motion fallback if WebGL disabled/failed mid-session
            if (posterImgRef.current) {
              const scale = 1.0 + p * 0.08;
              posterImgRef.current.style.transform = `scale(${scale.toFixed(4)})`;
            }

            const beat = getRoomBeat(p);
            if (progressLabelEl && beat !== lastBeatRef.current) {
              lastBeatRef.current = beat;
              progressLabelEl.textContent = `${String(beat).padStart(2, "0")} / 04`;
            }
          },
        },
      });

      // Sparse synchronized sparse captions tucked cleanly in upper-left negative space
      tl.to(scrollCueRef.current, { opacity: 0, y: -6, duration: 0.06 }, 0.02);
      tl.to(entryCaptionRef.current, { opacity: 0, y: -10, duration: 0.1 }, 0.12);
      tl.to(settleCaptionRef.current, { opacity: 1, y: 0, duration: 0.14 }, 0.78);
    }, section);

    return () => ctx.revert();
  }, [enhanced]);

  return (
    <>
      <a href="#room-overview" className="skip-to-content">
        Skip to room details
      </a>

      <header className="chapter-hud room-hud" aria-label="Room preview navigation">
        <Link href="/" className="room-back-pill">
          City Opening
        </Link>
        <div className="progress-cue" aria-label="Room preview progress">
          <span className="progress-cue__label" data-room-progress-label="">
            01 / 04
          </span>
          <span className="progress-cue__track" aria-hidden="true">
            <span className="progress-cue__fill room-progress-fill" />
          </span>
        </div>
      </header>

      <section
        id="room-preview"
        ref={sectionRef}
        className="opening-sequence room-preview-sequence"
        data-enhanced={enhanced ? "true" : "false"}
        aria-label="Pearlin Dadhania studio room preview"
      >
        {enhanced ? (
          <div className="opening-stage">
            <div className="opening-environment" aria-hidden="true">
              <div
                ref={posterRef}
                className="opening-poster"
                data-webgl-active="false"
              >
                {/* Designed fallback studio still (also used when WebGL is disabled) */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  ref={posterImgRef}
                  src="/images/cozy-studio-room.webp"
                  alt=""
                  width={1376}
                  height={768}
                  decoding="async"
                  fetchPriority="high"
                  className="opening-poster__layer"
                />
              </div>

              <RoomPreviewCanvas
                progressRef={progressRef}
                onWebGLStateChange={handleWebGLStateChange}
                onSceneReady={handleSceneReady}
              />
            </div>

            <div className="opening-edge-scrim" aria-hidden="true" />

            <div className="opening-narrative room-narrative">
              <div ref={entryCaptionRef} className="room-corner-caption">
                <p className="room-corner-caption__kicker">Room Preview · 01</p>
                <h1 className="room-corner-caption__title">
                  Crossing the threshold
                </h1>
              </div>

              <div ref={settleCaptionRef} className="room-corner-caption">
                <p className="room-corner-caption__kicker">Destination · 04</p>
                <p className="room-corner-caption__title">
                  Pearlin’s Studio
                </p>
              </div>
            </div>

            <div ref={scrollCueRef} className="scroll-cue">
              <span className="scroll-cue__line" aria-hidden="true" />
              <span>Scroll to enter the room</span>
            </div>
          </div>
        ) : (
          <article className="static-beat" aria-label="Pearlin studio static fallback">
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
            <div className="opening-narrative room-narrative">
              <div className="room-corner-caption">
                <p className="room-corner-caption__kicker">Static Studio View</p>
                <h1 className="room-corner-caption__title">Pearlin’s Studio</h1>
              </div>
            </div>
          </article>
        )}
      </section>
    </>
  );
}
