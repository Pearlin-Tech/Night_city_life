"use client";

import Link from "next/link";
import { OPENING_BEATS, SITE_META } from "@/data/site";

type ChapterHeaderProps = {
  totalBeats?: number;
};

export function ChapterHeader({
  totalBeats = OPENING_BEATS.length,
}: ChapterHeaderProps) {
  const formattedTotal = String(totalBeats).padStart(2, "0");

  return (
    <header className="chapter-hud chapter-hud--city" aria-label="Introduction navigation">
      <a className="skip-to-content" href="#intro-overview">
        {SITE_META.skipToContent}
      </a>

      <nav className="city-hud-nav" aria-label="Studio navigation">
        <Link href="/room" className="room-back-pill city-hud-pill--accent">
          Explore Studio
        </Link>
        <Link href="/room#room-overview" className="room-back-pill">
          Projects
        </Link>
      </nav>

      <div className="progress-cue" aria-hidden="true">
        <span className="progress-cue__label" data-progress-label="">
          01 / {formattedTotal}
        </span>
        <span className="progress-cue__track">
          <span className="progress-cue__fill" />
        </span>
      </div>
    </header>
  );
}
