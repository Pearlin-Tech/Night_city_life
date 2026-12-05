"use client";

import { useEffect, useRef, useState, type MutableRefObject } from "react";
import type { RoomSceneHandle } from "./roomScene";

function canUseWebGL(): boolean {
  if (typeof window === "undefined") return false;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    return false;
  }
  try {
    const c = document.createElement("canvas");
    return Boolean(
      c.getContext("webgl2") ||
        c.getContext("webgl") ||
        c.getContext("experimental-webgl"),
    );
  } catch {
    return false;
  }
}

export function RoomPreviewCanvas({
  progressRef,
  onWebGLStateChange,
  onSceneReady,
}: {
  progressRef: MutableRefObject<number>;
  onWebGLStateChange?: (active: boolean) => void;
  onSceneReady?: () => void;
}) {
  const hostRef = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const [disabled, setDisabled] = useState(() => !canUseWebGL());

  useEffect(() => {
    if (disabled) {
      onWebGLStateChange?.(false);
      return;
    }
    const host = hostRef.current;
    if (!host) return;

    let disposed = false;
    let sceneHandle: RoomSceneHandle | null = null;
    let observer: IntersectionObserver | null = null;
    let syncRaf = 0;

    const syncLoop = () => {
      if (disposed) return;
      sceneHandle?.setProgress(progressRef.current);
      syncRaf = window.requestAnimationFrame(syncLoop);
    };

    const onContentVisibilityChange = (event: Event) => {
      const skipped = (event as Event & { skipped?: boolean }).skipped;
      if (typeof skipped === "boolean" && sceneHandle) {
        sceneHandle.setActive(!skipped);
      }
    };

    const mount = async () => {
      const { mountRoomPreviewScene } = await import("./roomScene");
      if (disposed || !hostRef.current) return;

      sceneHandle = mountRoomPreviewScene(hostRef.current, {
        onReady: () => {
          if (!disposed) {
            setReady(true);
            onWebGLStateChange?.(true);
            onSceneReady?.();
          }
        },
        onContextLost: () => {
          if (!disposed) {
            setReady(false);
            setDisabled(true);
            onWebGLStateChange?.(false);
          }
        },
      });

      if (!sceneHandle) {
        if (!disposed) {
          setDisabled(true);
          onWebGLStateChange?.(false);
        }
        return;
      }

      syncRaf = window.requestAnimationFrame(syncLoop);

      // Pause background WebGL rendering automatically via content-visibility & IntersectionObserver
      hostRef.current.addEventListener(
        "contentvisibilityautostatechange",
        onContentVisibilityChange,
      );
      observer = new IntersectionObserver(
        (entries) => {
          const entry = entries[0];
          if (entry && sceneHandle) {
            sceneHandle.setActive(entry.isIntersecting);
          }
        },
        { threshold: 0.02 },
      );
      observer.observe(hostRef.current);
    };

    const startRaf = window.requestAnimationFrame(() => {
      void mount();
    });

    return () => {
      disposed = true;
      window.cancelAnimationFrame(startRaf);
      window.cancelAnimationFrame(syncRaf);
      observer?.disconnect();
      host.removeEventListener(
        "contentvisibilityautostatechange",
        onContentVisibilityChange,
      );
      sceneHandle?.dispose();
    };
  }, [disabled, onSceneReady, onWebGLStateChange, progressRef]);

  if (disabled) return null;

  return (
    <div
      ref={hostRef}
      className="city-webgl-layer room-webgl-layer"
      data-ready={ready ? "true" : "false"}
      aria-hidden="true"
    />
  );
}
