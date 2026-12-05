"use client";

import { useEffect, useRef, useState, type MutableRefObject } from "react";
import type { CitySceneHandle } from "./cityScene";

function canEnhanceWithWebGL(): boolean {
  if (typeof window === "undefined") return false;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    return false;
  }
  try {
    const canvas = document.createElement("canvas");
    return Boolean(
      canvas.getContext("webgl2") ||
        canvas.getContext("webgl") ||
        canvas.getContext("experimental-webgl"),
    );
  } catch {
    return false;
  }
}

export function CityCanvas({
  progressRef,
  onWebGLStateChange,
  onSceneReady,
}: {
  progressRef?: MutableRefObject<number>;
  onWebGLStateChange?: (active: boolean) => void;
  onSceneReady?: () => void;
}) {
  const hostRef = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const [disabled, setDisabled] = useState(() => !canEnhanceWithWebGL());

  useEffect(() => {
    if (disabled) {
      onWebGLStateChange?.(false);
      return;
    }
    const host = hostRef.current;
    if (!host) return;

    let disposed = false;
    let sceneHandle: CitySceneHandle | null = null;
    let observer: IntersectionObserver | null = null;
    let syncRaf = 0;

    const syncProgress = () => {
      if (disposed) return;
      sceneHandle?.setProgress(progressRef?.current ?? 0);
      syncRaf = window.requestAnimationFrame(syncProgress);
    };

    const mount = async () => {
      const { mountCityScene } = await import("./cityScene");
      if (disposed || !hostRef.current) return;

      sceneHandle = mountCityScene(hostRef.current, {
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

      syncRaf = window.requestAnimationFrame(syncProgress);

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

    const rafHandle = window.requestAnimationFrame(() => {
      void mount();
    });

    return () => {
      disposed = true;
      window.cancelAnimationFrame(rafHandle);
      window.cancelAnimationFrame(syncRaf);
      observer?.disconnect();
      sceneHandle?.dispose();
    };
  }, [disabled, onSceneReady, onWebGLStateChange, progressRef]);

  if (disabled) {
    return null;
  }

  return (
    <div
      ref={hostRef}
      className="city-webgl-layer"
      data-ready={ready ? "true" : "false"}
      aria-hidden="true"
    />
  );
}
