"use client";

import dynamic from "next/dynamic";
import type { MutableRefObject } from "react";

const DynamicCityCanvas = dynamic(
  () => import("./CityCanvas").then((mod) => mod.CityCanvas),
  { ssr: false },
);

export function CitySceneWrapper({
  progressRef,
  onWebGLStateChange,
  onSceneReady,
}: {
  progressRef: MutableRefObject<number>;
  onWebGLStateChange?: (active: boolean) => void;
  onSceneReady?: () => void;
}) {
  return (
    <DynamicCityCanvas
      progressRef={progressRef}
      onWebGLStateChange={onWebGLStateChange}
      onSceneReady={onSceneReady}
    />
  );
}
