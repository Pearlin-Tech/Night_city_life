import type { Metadata } from "next";
import Link from "next/link";
import { RoomPreviewSequence } from "@/components/room/RoomPreviewSequence";

export const metadata: Metadata = {
  title: "Studio Room Preview — Pearlin Dadhania",
  description:
    "Standalone scroll-driven 3D room preview for Pearlin Dadhania’s cozy apartment workspace, built and profiled independently before full city integration.",
};

export default function RoomPreviewPage() {
  return (
    <main>
      <RoomPreviewSequence />

      <section
        id="room-overview"
        tabIndex={-1}
        className="intro-overview"
        aria-labelledby="room-overview-heading"
      >
        <div className="intro-overview__inner">
          <div>
            <p className="intro-overview__kicker">Isolated Room Review</p>
            <h2 id="room-overview-heading" className="intro-overview__heading">
              Studio Workspace &amp; Scroll Camera Preview
            </h2>
            <p className="intro-overview__body">
              This route renders the rebuilt room interior in isolation from the
              city blocks so memory footprint, practical vs. city-blue lighting
              balance, character likeness, and asset craft can be verified cleanly
              before final scene integration.
            </p>
          </div>

          <aside className="intro-overview__meta" aria-label="Room components">
            <div>
              <p className="intro-overview__meta-label">Scene Architecture</p>
              <p className="intro-overview__meta-value">
                Single WebGLRenderer with capped DPR, resolution-independent GLSL
                river &amp; Manhattan window vista, sculpted PS5 + TV station,
                calico cat on draped bedding, mirrorless camera rig, and
                Pearlin’s seated character likeness.
              </p>
            </div>

            <div className="intro-overview__links">
              <Link href="/" className="profile-link">
                Return to City Opening
              </Link>
            </div>
          </aside>
        </div>
      </section>
    </main>
  );
}
