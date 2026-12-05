import type { Metadata } from "next";
import Link from "next/link";
import { RoomPreviewSequence } from "@/components/room/RoomPreviewSequence";
import { STUDIO_SLICE_META, VERIFIED_PROJECTS } from "@/data/site";

export const metadata: Metadata = {
  title: `${STUDIO_SLICE_META.projectTitle} — Studio Exploration Slice`,
  description: STUDIO_SLICE_META.summary,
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
            <p className="intro-overview__kicker">Direct Project Access</p>
            <h2 id="room-overview-heading" className="intro-overview__heading">
              Studio Workspace &amp; Verified Projects
            </h2>
            <p className="intro-overview__body">
              Switch between Guided tour and bounded first-person Explore mode
              above, or inspect Pearlin Dadhania’s confirmed projects directly
              without needing WebGL or keyboard movement.
            </p>

            <ul className="studio-projects-list studio-projects-list--page">
              {VERIFIED_PROJECTS.map((project) => (
                <li key={project.slug} className="studio-project-card">
                  <div className="studio-project-card__head">
                    <h3 className="studio-project-card__title">{project.title}</h3>
                    <span className="studio-project-card__role">{project.role}</span>
                  </div>
                  <p className="studio-project-card__summary">{project.summary}</p>
                  <p className="studio-project-card__status">{project.statusNote}</p>
                  {(project.demoUrl || project.repoUrl) && (
                    <div className="studio-project-card__links">
                      {project.demoUrl && (
                        <a
                          href={project.demoUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="profile-link"
                        >
                          Live Demo
                        </a>
                      )}
                      {project.repoUrl && (
                        <a
                          href={project.repoUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="profile-link"
                        >
                          GitHub Repository
                        </a>
                      )}
                    </div>
                  )}
                </li>
              ))}
            </ul>
          </div>

          <aside className="intro-overview__meta" aria-label="Slice controls and scope">
            <div>
              <p className="intro-overview__meta-label">Explore Controls</p>
              <p className="intro-overview__meta-value">
                Desktop: W/A/S/D or Arrow keys to move, click the viewport to
                toggle Pointer Lock look, Escape to release, and E or Click on the
                monitor to inspect Projects. Mobile/touch: use the on-screen D-pad
                and look pad.
              </p>
            </div>

            <div className="intro-overview__links">
              <Link href="/" className="profile-link">
                City Opening
              </Link>
            </div>
          </aside>
        </div>
      </section>
    </main>
  );
}
