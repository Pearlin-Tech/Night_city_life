"use client";

import { useEffect, useRef, useState, type MutableRefObject } from "react";
import type { HotspotId, RoomSceneHandle, StudioMode } from "./roomScene";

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
  mode,
  progressRef,
  guidedInteractive,
  inputPaused,
  sceneHandleRef,
  onWebGLStateChange,
  onSceneReady,
  onActiveHotspotChange,
  onInteractHotspot,
  onTvPowerChange,
  onPointerLockChange,
}: {
  mode: StudioMode;
  progressRef: MutableRefObject<number>;
  guidedInteractive: boolean;
  inputPaused: boolean;
  sceneHandleRef: MutableRefObject<RoomSceneHandle | null>;
  onWebGLStateChange?: (active: boolean) => void;
  onSceneReady?: () => void;
  onActiveHotspotChange?: (id: HotspotId | null) => void;
  onInteractHotspot?: (id: HotspotId) => void;
  onTvPowerChange?: (on: boolean) => void;
  onPointerLockChange?: (locked: boolean) => void;
}) {
  const hostRef = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const [disabled, setDisabled] = useState(() => !canUseWebGL());

  const callbacksRef = useRef({
    onWebGLStateChange,
    onSceneReady,
    onActiveHotspotChange,
    onInteractHotspot,
    onTvPowerChange,
    onPointerLockChange,
  });

  useEffect(() => {
    callbacksRef.current = {
      onWebGLStateChange,
      onSceneReady,
      onActiveHotspotChange,
      onInteractHotspot,
      onTvPowerChange,
      onPointerLockChange,
    };
  }, [
    onWebGLStateChange,
    onSceneReady,
    onActiveHotspotChange,
    onInteractHotspot,
    onTvPowerChange,
    onPointerLockChange,
  ]);

  useEffect(() => {
    if (disabled) {
      callbacksRef.current.onWebGLStateChange?.(false);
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
            callbacksRef.current.onWebGLStateChange?.(true);
            callbacksRef.current.onSceneReady?.();
          }
        },
        onContextLost: () => {
          if (!disposed) {
            setReady(false);
            setDisabled(true);
            callbacksRef.current.onWebGLStateChange?.(false);
          }
        },
        onActiveHotspotChange: (hotspot) => {
          if (!disposed) callbacksRef.current.onActiveHotspotChange?.(hotspot);
        },
        onInteractHotspot: (hotspot) => {
          if (!disposed) callbacksRef.current.onInteractHotspot?.(hotspot);
        },
        onTvPowerChange: (on) => {
          if (!disposed) callbacksRef.current.onTvPowerChange?.(on);
        },
        onPointerLockChange: (locked) => {
          if (!disposed) callbacksRef.current.onPointerLockChange?.(locked);
        },
      });

      if (!sceneHandle) {
        if (!disposed) {
          setDisabled(true);
          callbacksRef.current.onWebGLStateChange?.(false);
        }
        return;
      }

      sceneHandleRef.current = sceneHandle;
      sceneHandle.setMode(mode);
      sceneHandle.setGuidedInteractive(guidedInteractive);
      sceneHandle.setInputPaused(inputPaused);
      syncRaf = window.requestAnimationFrame(syncLoop);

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
      sceneHandleRef.current = null;
    };
    // Mount WebGL renderer strictly once per route lifetime
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [disabled, progressRef, sceneHandleRef]);

  useEffect(() => {
    sceneHandleRef.current?.setMode(mode);
  }, [mode, sceneHandleRef]);

  useEffect(() => {
    sceneHandleRef.current?.setGuidedInteractive(guidedInteractive);
  }, [guidedInteractive, sceneHandleRef]);

  useEffect(() => {
    sceneHandleRef.current?.setInputPaused(inputPaused);
  }, [inputPaused, sceneHandleRef]);

  if (disabled) return null;

  return (
    <div
      ref={hostRef}
      className="city-webgl-layer room-webgl-layer"
      data-ready={ready ? "true" : "false"}
      data-mode={mode}
      aria-hidden="true"
    />
  );
}
