"use client";

import { useCallback, useEffect, useRef, useSyncExternalStore } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Link from "next/link";
import { OPENING_BEATS, SITE_META } from "@/data/site";
import { ChapterHeader } from "./ChapterHeader";
import { CitySceneWrapper } from "./CitySceneWrapper";

gsap.registerPlugin(ScrollTrigger);

function subscribeMotionPreference(callback: () => void) {
  const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  mediaQuery.addEventListener("change", callback);
  return () => mediaQuery.removeEventListener("change", callback);
}

function getMotionSnapshot() {
  return !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function getServerMotionSnapshot() {
  return false;
}

const TOTAL_BEATS = OPENING_BEATS.length;

function getBeatNumberFromProgress(progress: number): number {
  if (progress < 0.14) return 1;
  if (progress < 0.41) return 2;
  if (progress < 0.58) return 3;
  if (progress < 0.78) return 4;
  if (progress < 0.89) return 5;
  return 6;
}

export function OpeningSequence() {
  const sectionRef = useRef<HTMLElement>(null);
  const posterLayerRef = useRef<HTMLDivElement>(null);
  const streetFallbackRef = useRef<HTMLImageElement>(null);
  const skylineFallbackRef = useRef<HTMLImageElement>(null);
  const windowFallbackRef = useRef<HTMLImageElement>(null);
  const roomFallbackRef = useRef<HTMLImageElement>(null);
  const transitionCurtainRef = useRef<HTMLDivElement>(null);
  const scrollCueRef = useRef<HTMLDivElement>(null);

  const whoAmIRef = useRef<HTMLDivElement>(null);
  const imPearlinRef = useRef<HTMLDivElement>(null);
  const identityScrimRef = useRef<HTMLDivElement>(null);
  const positioningRef = useRef<HTMLDivElement>(null);
  const positioningScrimRef = useRef<HTMLDivElement>(null);
  const skillRefs = useRef<Array<HTMLDivElement | null>>([]);
  const skillsScrimRef = useRef<HTMLDivElement>(null);
  const windowCopyRef = useRef<HTMLDivElement>(null);
  const windowScrimRef = useRef<HTMLDivElement>(null);
  const roomWelcomeRef = useRef<HTMLDivElement>(null);
  const roomScrimRef = useRef<HTMLDivElement>(null);

  const progressRef = useRef(0);
  const webglActiveRef = useRef(false);
  const lastBeatRef = useRef(1);

  const enhanced = useSyncExternalStore(
    subscribeMotionPreference,
    getMotionSnapshot,
    getServerMotionSnapshot,
  );

  const handleWebGLStateChange = useCallback((active: boolean) => {
    webglActiveRef.current = active;
    if (posterLayerRef.current) {
      posterLayerRef.current.dataset.webglActive = active ? "true" : "false";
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
      "[data-progress-label]",
    );
    const formattedTotal = String(TOTAL_BEATS).padStart(2, "0");

    // 4-plate multi-depth CSS fallback when WebGL is unavailable or before canvas mount completes
    const updateFallbackLayers = (p: number) => {
      const street = streetFallbackRef.current;
      const skyline = skylineFallbackRef.current;
      const win = windowFallbackRef.current;
      const room = roomFallbackRef.current;
      if (!street || !skyline || !win || !room) return;

      // 1. Avenue forward travel (0.0 -> 0.34)
      const streetScale = 1.0 + Math.min(1, p / 0.34) * 0.14;
      const streetOp = p < 0.2 ? 1 : Math.max(0, 1 - (p - 0.2) / 0.12);
      street.style.transform = `scale(${streetScale.toFixed(4)})`;
      street.style.opacity = streetOp.toFixed(3);

      // 2. Skyline & river rise reveal (0.20 -> 0.78)
      const skyProg = Math.max(0, Math.min(1, (p - 0.18) / 0.56));
      const skyScale = 1.04 + skyProg * 0.08;
      const skyY = 2.5 - skyProg * 5.0;
      const skyOp =
        p < 0.18
          ? 0
          : p < 0.3
            ? (p - 0.18) / 0.12
            : p < 0.68
              ? 1
              : Math.max(0, 1 - (p - 0.68) / 0.1);
      skyline.style.transform = `translate3d(0, ${skyY.toFixed(2)}%, 0) scale(${skyScale.toFixed(4)})`;
      skyline.style.opacity = skyOp.toFixed(3);

      // 3. Window exterior approach (0.68 -> 0.90)
      const winProg = Math.max(0, Math.min(1, (p - 0.68) / 0.2));
      const winScale = 1.0 + winProg * 0.12;
      const winOp =
        p < 0.68
          ? 0
          : p < 0.77
            ? (p - 0.68) / 0.09
            : p < 0.85
              ? 1
              : Math.max(0, 1 - (p - 0.85) / 0.06);
      win.style.transform = `scale(${winScale.toFixed(4)})`;
      win.style.opacity = winOp.toFixed(3);

      // 4. Cozy studio room interior (0.85 -> 1.00)
      const roomProg = Math.max(0, Math.min(1, (p - 0.85) / 0.15));
      const roomScale = 1.05 - roomProg * 0.05;
      const roomOp = p < 0.85 ? 0 : Math.min(1, (p - 0.85) / 0.07);
      room.style.transform = `scale(${roomScale.toFixed(4)})`;
      room.style.opacity = roomOp.toFixed(3);
    };

    const ctx = gsap.context(() => {
      const scrollCue = scrollCueRef.current;
      const whoAmI = whoAmIRef.current;
      const imPearlin = imPearlinRef.current;
      const identityScrim = identityScrimRef.current;
      const positioning = positioningRef.current;
      const positioningScrim = positioningScrimRef.current;
      const skillsScrim = skillsScrimRef.current;
      const windowCopy = windowCopyRef.current;
      const windowScrim = windowScrimRef.current;
      const roomWelcome = roomWelcomeRef.current;
      const roomScrim = roomScrimRef.current;
      const curtain = transitionCurtainRef.current;
      const skillEls = skillRefs.current.filter(
        (el): el is HTMLDivElement => el !== null,
      );

      if (
        !scrollCue ||
        !whoAmI ||
        !imPearlin ||
        !identityScrim ||
        !positioning ||
        !positioningScrim ||
        !skillsScrim ||
        !windowCopy ||
        !windowScrim ||
        !roomWelcome ||
        !roomScrim ||
        !curtain ||
        skillEls.length !== SITE_META.skills.length
      ) {
        return;
      }

      gsap.set(scrollCue, { opacity: 1, y: 0 });
      gsap.set(
        [whoAmI, imPearlin, positioning, windowCopy, ...skillEls],
        { opacity: 0, y: 18 },
      );
      gsap.set(roomWelcome, { autoAlpha: 0, y: 18 });
      gsap.set(
        [
          identityScrim,
          positioningScrim,
          skillsScrim,
          windowScrim,
          roomScrim,
          curtain,
        ],
        { opacity: 0 },
      );

      const tl = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: {
          trigger: section,
          start: "top top",
          end: "bottom bottom",
          scrub: 1.4,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            progressRef.current = self.progress;
            document.documentElement.style.setProperty(
              "--opening-progress",
              `${Math.max(0.05, self.progress)}`,
            );

            if (!webglActiveRef.current) {
              updateFallbackLayers(self.progress);
            }

            const beatNum = getBeatNumberFromProgress(self.progress);
            if (beatNum !== lastBeatRef.current) {
              lastBeatRef.current = beatNum;
              if (progressLabelEl) {
                progressLabelEl.textContent = `${String(beatNum).padStart(2, "0")} / ${formattedTotal}`;
              }
            }
          },
        },
      });

      // 20-unit continuous narrative timeline across 820svh:
      // Beat 1 (0.0 -> 2.8): Avenue street forward travel + discreet scroll cue
      tl.addLabel("beat-1-street", 0)
        .to(scrollCue, { opacity: 0, y: 10, duration: 1.1 }, 1.3)

        // Beat 2 (2.9 -> 8.2): Crane up to skyline & river -> "Who am I?" then "I'm Pearlin."
        .addLabel("beat-2-skyline-identity", 2.9)
        .to(
          identityScrim,
          { opacity: 1, duration: 0.9, ease: "power1.out" },
          2.9,
        )
        .to(
          whoAmI,
          { opacity: 1, y: 0, duration: 0.9, ease: "power2.out" },
          2.9,
        )
        .to(
          whoAmI,
          { opacity: 0, y: -12, duration: 0.75, ease: "power1.in" },
          4.8,
        )
        .to(
          imPearlin,
          { opacity: 1, y: 0, duration: 0.9, ease: "power2.out" },
          5.7,
        )
        .to(
          imPearlin,
          { opacity: 0, y: -12, duration: 0.75, ease: "power1.in" },
          7.4,
        )
        .to(identityScrim, { opacity: 0, duration: 0.7 }, 7.5)

        // Beat 3 (8.4 -> 11.5): Positioning intro over elevated city & river
        .addLabel("beat-3-positioning", 8.4)
        .to(
          positioningScrim,
          { opacity: 1, duration: 0.9, ease: "power1.out" },
          8.4,
        )
        .to(
          positioning,
          { opacity: 1, y: 0, duration: 1.0, ease: "power2.out" },
          8.5,
        )
        .to(
          positioning,
          { opacity: 0, y: -12, duration: 0.8, ease: "power1.in" },
          10.6,
        )
        .to(positioningScrim, { opacity: 0, duration: 0.75 }, 10.65)

        // Beat 4 (11.6 -> 15.6): Skills revealed one at a time in forward motion
        .addLabel("beat-4-skills", 11.6)
        .to(
          skillsScrim,
          { opacity: 1, duration: 0.7, ease: "power1.out" },
          11.6,
        )
        .to(
          skillEls[0],
          { opacity: 1, y: 0, duration: 0.55, ease: "power2.out" },
          11.6,
        )
        .to(
          skillEls[0],
          { opacity: 0, y: -10, duration: 0.45, ease: "power1.in" },
          12.45,
        )
        .to(
          skillEls[1],
          { opacity: 1, y: 0, duration: 0.55, ease: "power2.out" },
          13.0,
        )
        .to(
          skillEls[1],
          { opacity: 0, y: -10, duration: 0.45, ease: "power1.in" },
          13.85,
        )
        .to(
          skillEls[2],
          { opacity: 1, y: 0, duration: 0.55, ease: "power2.out" },
          14.4,
        )
        .to(
          skillEls[2],
          { opacity: 0, y: -10, duration: 0.45, ease: "power1.in" },
          15.25,
        )
        .to(skillsScrim, { opacity: 0, duration: 0.5 }, 15.25)

        // Beat 5 (15.7 -> 17.6): Approaching the chosen warm apartment window
        .addLabel("beat-5-window", 15.7)
        .to(
          windowScrim,
          { opacity: 1, duration: 0.6, ease: "power1.out" },
          15.7,
        )
        .to(
          windowCopy,
          { opacity: 1, y: 0, duration: 0.7, ease: "power2.out" },
          15.75,
        )
        .to(
          windowCopy,
          { opacity: 0, y: -8, duration: 0.55, ease: "power1.in" },
          16.95,
        )
        .to(windowScrim, { opacity: 0, duration: 0.55 }, 16.95)

        // Beat 6 (17.9 -> 20.0): Smoothly inside the cozy room + calm welcoming title
        .addLabel("beat-6-room", 17.9)
        .to(
          roomScrim,
          { opacity: 1, duration: 0.85, ease: "power1.out" },
          18.0,
        )
        .to(
          roomWelcome,
          { autoAlpha: 1, y: 0, duration: 0.95, ease: "power2.out" },
          18.1,
        )
        .to(curtain, { opacity: 1, duration: 0.65, ease: "power1.inOut" }, 19.35)
        .to({}, { duration: 0.65 }, 19.35);

      updateFallbackLayers(0);
    }, section);

    const onFontsReady = () => {
      ScrollTrigger.refresh();
    };
    if (document.fonts && document.fonts.ready) {
      void document.fonts.ready.then(onFontsReady);
    }

    return () => {
      ctx.revert();
      document.documentElement.style.removeProperty("--opening-progress");
    };
  }, [enhanced]);

  const handleScrollCueClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (!enhanced || !sectionRef.current) return;
    e.preventDefault();
    const sectionTop =
      sectionRef.current.getBoundingClientRect().top + window.scrollY;
    const totalScrollable =
      sectionRef.current.offsetHeight - window.innerHeight;
    const targetY = sectionTop + totalScrollable * 0.21;

    window.scrollTo({ top: targetY, behavior: "smooth" });
  };

  return (
    <>
      <ChapterHeader totalBeats={TOTAL_BEATS} />

      <section
        ref={sectionRef}
        id="city-opening"
        className="opening-sequence"
        data-enhanced={enhanced ? "true" : "false"}
        aria-label="Continuous night city to cozy studio sequence"
      >
        {enhanced ? (
          <div className="opening-stage">
            <div className="opening-environment">
              {/* Multi-layer high-res fallback immediately visible before WebGL loads & when WebGL is disabled */}
              <div
                ref={posterLayerRef}
                className="opening-poster"
                data-webgl-active="false"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  ref={streetFallbackRef}
                  src="/images/nyc-street.webp"
                  width={1376}
                  height={768}
                  fetchPriority="high"
                  decoding="async"
                  alt=""
                  className="opening-poster__layer opening-poster__layer--street"
                />
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  ref={skylineFallbackRef}
                  src="/images/nyc-skyline-river.webp"
                  width={1376}
                  height={768}
                  decoding="async"
                  alt=""
                  className="opening-poster__layer opening-poster__layer--skyline"
                />
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  ref={windowFallbackRef}
                  src="/images/city-apartment.webp"
                  width={1376}
                  height={768}
                  decoding="async"
                  alt=""
                  className="opening-poster__layer opening-poster__layer--window"
                />
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  ref={roomFallbackRef}
                  src="/images/cozy-studio-room.webp"
                  width={1376}
                  height={768}
                  decoding="async"
                  alt=""
                  className="opening-poster__layer opening-poster__layer--room"
                />
              </div>

              <div className="opening-haze" aria-hidden="true" />

              <CitySceneWrapper
                progressRef={progressRef}
                onWebGLStateChange={handleWebGLStateChange}
                onSceneReady={handleSceneReady}
              />
            </div>

            <div className="opening-edge-scrim" aria-hidden="true" />

            <div
              ref={identityScrimRef}
              className="opening-center-scrim"
              aria-hidden="true"
            />
            <div
              ref={positioningScrimRef}
              className="opening-center-scrim opening-center-scrim--intro"
              aria-hidden="true"
            />
            <div
              ref={skillsScrimRef}
              className="opening-center-scrim opening-center-scrim--skills"
              aria-hidden="true"
            />
            <div
              ref={windowScrimRef}
              className="opening-arrival-scrim"
              aria-hidden="true"
            />
            <div
              ref={roomScrimRef}
              className="opening-arrival-scrim"
              aria-hidden="true"
            />

            {/* Beat 1: Discreet scroll cue */}
            <div ref={scrollCueRef} className="opening-beat opening-beat--cue">
              <a
                href="#beat-2-identity"
                onClick={handleScrollCueClick}
                className="scroll-cue"
              >
                <span className="scroll-cue__line" aria-hidden="true" />
                <span>{SITE_META.scrollCue}</span>
              </a>
            </div>

            {/* Beat 2a: Who am I? */}
            <div ref={whoAmIRef} className="opening-beat opening-beat--center">
              <div className="opening-center-wrap">
                <h1 className="welcome-title">{SITE_META.whoAmIHeading}</h1>
              </div>
            </div>

            {/* Beat 2b: I'm Pearlin. */}
            <div ref={imPearlinRef} className="opening-beat opening-beat--center">
              <div className="opening-center-wrap">
                <p className="welcome-title">{SITE_META.imPearlinHeading}</p>
              </div>
            </div>

            {/* Beat 3: Positioning intro */}
            <div
              ref={positioningRef}
              className="opening-beat opening-beat--center"
            >
              <div className="opening-center-wrap">
                <p className="approach-intro-copy">
                  {SITE_META.positioningCopy}
                </p>
              </div>
            </div>

            {/* Beat 4: Skills revealed one at a time */}
            {SITE_META.skills.map((skill, idx) => (
              <div
                key={skill.id}
                ref={(el) => {
                  skillRefs.current[idx] = el;
                }}
                className="opening-beat opening-beat--center"
              >
                <div className="opening-center-wrap skill-beat-wrap">
                  <p className="skill-beat__index">
                    {String(idx + 1).padStart(2, "0")}
                  </p>
                  <h2 className="skill-beat__title">{skill.title}</h2>
                  <p className="skill-beat__statement">{skill.statement}</p>
                </div>
              </div>
            ))}

            {/* Beat 5: Quiet caption outside chosen apartment window */}
            <div
              ref={windowCopyRef}
              className="opening-beat opening-beat--arrival"
            >
              <div className="opening-center-wrap">
                <p className="arrival-caption">{SITE_META.windowCopy}</p>
              </div>
            </div>

            {/* Beat 6: Cozy studio room welcome */}
            <div
              ref={roomWelcomeRef}
              className="opening-beat opening-beat--arrival"
              style={{ visibility: "hidden" }}
            >
              <div className="opening-center-wrap">
                <p className="room-welcome-title">
                  {SITE_META.roomWelcomeHeading}
                </p>
                <div className="opening-arrival-actions">
                  <Link href="/room" className="room-btn room-btn--primary">
                    Enter Studio &amp; Explore
                  </Link>
                  <Link href="/room#room-overview" className="room-btn room-btn--secondary">
                    View Projects
                  </Link>
                </div>
              </div>
            </div>

            <div
              ref={transitionCurtainRef}
              className="opening-transition-curtain"
              aria-hidden="true"
            />
          </div>
        ) : (
          /* Reduced-Motion / No-JS Static 6-Beat Narrative Fallback */
          <div className="opening-static-beats">
            <div className="static-beat">
              <div className="opening-environment">
                <div className="opening-poster">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/images/nyc-street.webp"
                    width={1376}
                    height={768}
                    fetchPriority="high"
                    alt="Nighttime city avenue looking straight down wet asphalt toward illuminated skyscrapers"
                    className="opening-poster__layer"
                  />
                </div>
              </div>
              <div className="opening-edge-scrim" aria-hidden="true" />
              <div className="opening-beat opening-beat--cue">
                <a href="#beat-2-identity" className="scroll-cue">
                  <span className="scroll-cue__line" aria-hidden="true" />
                  <span>{SITE_META.scrollCue}</span>
                </a>
              </div>
            </div>

            <div id="beat-2-identity" className="static-beat">
              <div className="opening-environment">
                <div className="opening-poster">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/images/nyc-skyline-river.webp"
                    width={1376}
                    height={768}
                    alt="Wide night city skyline with a shimmering river and illuminated bridge"
                    className="opening-poster__layer"
                  />
                </div>
              </div>
              <div
                className="opening-center-scrim"
                style={{ opacity: 1 }}
                aria-hidden="true"
              />
              <div className="opening-beat opening-beat--center">
                <div className="opening-center-wrap">
                  <h1 className="welcome-title">{SITE_META.whoAmIHeading}</h1>
                  <p className="static-sub-identity">
                    {SITE_META.imPearlinHeading}
                  </p>
                </div>
              </div>
            </div>

            <div id="beat-3-positioning" className="static-beat">
              <div className="opening-environment">
                <div className="opening-poster">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/images/nyc-skyline-river.webp"
                    width={1376}
                    height={768}
                    alt=""
                    className="opening-poster__layer"
                  />
                </div>
              </div>
              <div
                className="opening-center-scrim opening-center-scrim--intro"
                style={{ opacity: 1 }}
                aria-hidden="true"
              />
              <div className="opening-beat opening-beat--center">
                <div className="opening-center-wrap">
                  <p className="approach-intro-copy">
                    {SITE_META.positioningCopy}
                  </p>
                </div>
              </div>
            </div>

            <div id="beat-4-skills" className="static-beat static-beat--skills">
              <div className="opening-environment">
                <div className="opening-poster">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/images/city-apartment.webp"
                    width={1376}
                    height={768}
                    alt="Residential apartment facade with a warm lit middle-floor window"
                    className="opening-poster__layer"
                  />
                </div>
              </div>
              <div
                className="opening-center-scrim opening-center-scrim--skills"
                style={{ opacity: 1 }}
                aria-hidden="true"
              />
              <div className="opening-beat opening-beat--center">
                <div className="static-skills-grid">
                  {SITE_META.skills.map((skill, idx) => (
                    <div key={skill.id} className="static-skill-card">
                      <p className="skill-beat__index">
                        {String(idx + 1).padStart(2, "0")}
                      </p>
                      <h2 className="static-skill-card__title">
                        {skill.title}
                      </h2>
                      <p className="static-skill-card__statement">
                        {skill.statement}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div id="beat-6-room" className="static-beat">
              <div className="opening-environment">
                <div className="opening-poster">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/images/cozy-studio-room.webp"
                    width={1376}
                    height={768}
                    alt="Cozy bedroom and studio workspace with an empty chair, desk monitor, camera, lamp, bed, plants, and city skyline window"
                    className="opening-poster__layer"
                  />
                </div>
              </div>
              <div
                className="opening-arrival-scrim"
                style={{ opacity: 1 }}
                aria-hidden="true"
              />
              <div className="opening-beat opening-beat--arrival">
                <div className="opening-center-wrap">
                  <p className="room-welcome-title">
                    {SITE_META.roomWelcomeHeading}
                  </p>
                  <div className="opening-arrival-actions">
                    <Link href="/room" className="room-btn room-btn--primary">
                      Enter Studio &amp; Explore
                    </Link>
                    <Link href="/room#room-overview" className="room-btn room-btn--secondary">
                      View Projects
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </section>
    </>
  );
}
