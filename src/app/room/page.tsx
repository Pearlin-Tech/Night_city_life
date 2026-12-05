import type { Metadata } from "next";
import Link from "next/link";
import { RoomPreviewSequence } from "@/components/room/RoomPreviewSequence";
import {
  APPROVED_PHOTOGRAPHY,
  CONFIRMED_SKILLS,
  PEARLIN_ABOUT,
  SITE_META,
  STUDIO_SLICE_META,
  VERIFIED_PROJECTS,
} from "@/data/site";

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
            <p className="intro-overview__kicker">Direct Studio Access</p>
            <h2 id="room-overview-heading" className="intro-overview__heading">
              Workspace, Skills, Photography &amp; About
            </h2>
            <p className="intro-overview__body">
              Switch between Guided tour and bounded first-person Explore mode
              above, or inspect Pearlin Dadhania’s verified work, photography
              status, and background directly below without needing WebGL.
            </p>

            <h3 className="room-overview-subheading">Verified Projects</h3>
            <ul className="studio-projects-list studio-projects-list--page">
              {VERIFIED_PROJECTS.map((project) => (
                <li key={project.slug} className="studio-project-card">
                  <div className="studio-project-card__head">
                    <h4 className="studio-project-card__title">{project.title}</h4>
                    <span className="studio-project-card__role">{project.role}</span>
                  </div>
                  <p className="studio-project-card__summary">{project.summary}</p>
                  {project.stack.length > 0 && (
                    <ul className="studio-tag-list" aria-label="Technologies">
                      {project.stack.map((tech) => (
                        <li key={tech} className="studio-tag">
                          {tech}
                        </li>
                      ))}
                    </ul>
                  )}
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

            <h3 className="room-overview-subheading">Confirmed Skills</h3>
            <div className="studio-skills-grid">
              {CONFIRMED_SKILLS.map((group) => (
                <div key={group.category} className="studio-skill-group">
                  <h4 className="studio-skill-group__title">{group.category}</h4>
                  <ul className="studio-tag-list">
                    {group.items.map((item) => (
                      <li key={item} className="studio-tag">
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
            <p className="studio-project-card__status studio-resume-note">
              Résumé PDF: not yet added to <code>public/</code>.
            </p>

            <h3 className="room-overview-subheading">Photography Gallery</h3>
            {APPROVED_PHOTOGRAPHY.length === 0 ? (
              <div className="studio-empty-state">
                <p className="studio-empty-state__title">
                  No approved photos added yet
                </p>
                <p className="studio-empty-state__body">
                  Place approved exports in <code>public/photography/</code> and
                  list them in <code>APPROVED_PHOTOGRAPHY</code> inside{" "}
                  <code>src/data/site.ts</code>.
                </p>
              </div>
            ) : null}
          </div>

          <aside className="intro-overview__meta" aria-label="About Pearlin and studio controls">
            <div>
              <p className="intro-overview__meta-label">About</p>
              <p className="intro-overview__meta-value">
                <strong>{PEARLIN_ABOUT.name}</strong> — {PEARLIN_ABOUT.role}
              </p>
              <p className="intro-overview__meta-value studio-meta-spaced">
                {PEARLIN_ABOUT.education}. {PEARLIN_ABOUT.summary}
              </p>
            </div>

            <div>
              <p className="intro-overview__meta-label">Studio Interactions</p>
              <p className="intro-overview__meta-value">
                Desktop: W/A/S/D or Arrows to move, click viewport for mouse look,
                Escape to release, and E or Click on the Monitor (Projects),
                Camera (Photos), TV (Power), Bookshelf (Skills), Calico Cat (Pet),
                or Seated Character (About). Sound starts Off.
              </p>
            </div>

            <div className="intro-overview__links">
              <Link href="/" className="profile-link">
                City Opening
              </Link>
              {SITE_META.confirmedLinks.map((item) => (
                <a
                  key={item.label}
                  href={item.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="profile-link"
                >
                  {item.label}
                </a>
              ))}
            </div>
          </aside>
        </div>
      </section>
    </main>
  );
}
