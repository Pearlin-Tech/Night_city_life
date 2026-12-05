"use client";

import { useEffect, useRef, useState } from "react";
import {
  APPROVED_PHOTOGRAPHY,
  CONFIRMED_SKILLS,
  PEARLIN_ABOUT,
  SITE_META,
  VERIFIED_PROJECTS,
} from "@/data/site";

export type StudioPanelId = "projects" | "photography" | "skills" | "about";

const PANEL_TABS: ReadonlyArray<{
  id: StudioPanelId;
  label: string;
  sourceObject: string;
}> = [
  { id: "projects", label: "Projects", sourceObject: "Workstation Computer" },
  { id: "photography", label: "Photography", sourceObject: "Desk Camera" },
  { id: "skills", label: "Skills", sourceObject: "Studio Bookshelf" },
  { id: "about", label: "About", sourceObject: "Pearlin at Desk" },
] as const;

export function StudioPanelModal({
  panel,
  onSelectPanel,
  onClose,
}: {
  panel: StudioPanelId | null;
  onSelectPanel: (panel: StudioPanelId) => void;
  onClose: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const lastOpenPanelRef = useRef<StudioPanelId>("projects");
  const [photoIdx, setPhotoIdx] = useState(0);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (panel) {
      lastOpenPanelRef.current = panel;
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [panel]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleClose = () => {
      dialog.returnValue = "";
      onClose();
      // Restore focus politely to a persistent navigation button without recapturing pointer lock
      window.requestAnimationFrame(() => {
        const triggerBtn = document.querySelector<HTMLElement>(
          `[data-studio-panel-trigger="${lastOpenPanelRef.current}"]`,
        );
        triggerBtn?.focus();
      });
    };
    dialog.addEventListener("close", handleClose);

    // Light-dismiss fallback for browsers lacking <dialog closedby="any">
    let pressedOutside = false;
    const isOutside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect();
      return (
        e.clientX < r.left ||
        e.clientX > r.right ||
        e.clientY < r.top ||
        e.clientY > r.bottom
      );
    };
    const onPointerDown = (e: PointerEvent) => {
      pressedOutside = isOutside(e);
    };
    const onPointerUp = (e: PointerEvent) => {
      if (pressedOutside && isOutside(e) && dialog.open) {
        dialog.close();
      }
    };

    const supportsClosedBy = "closedBy" in HTMLDialogElement.prototype;
    if (!supportsClosedBy) {
      dialog.addEventListener("pointerdown", onPointerDown);
      dialog.addEventListener("pointerup", onPointerUp);
    }

    return () => {
      dialog.removeEventListener("close", handleClose);
      if (!supportsClosedBy) {
        dialog.removeEventListener("pointerdown", onPointerDown);
        dialog.removeEventListener("pointerup", onPointerUp);
      }
    };
  }, [onClose]);

  // Keyboard gallery navigation when Photography panel is open
  useEffect(() => {
    if (panel !== "photography" || APPROVED_PHOTOGRAPHY.length === 0) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") {
        setPhotoIdx((idx) => (idx + 1) % APPROVED_PHOTOGRAPHY.length);
      } else if (e.key === "ArrowLeft") {
        setPhotoIdx(
          (idx) =>
            (idx - 1 + APPROVED_PHOTOGRAPHY.length) % APPROVED_PHOTOGRAPHY.length,
        );
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [panel]);

  const activeMeta =
    PANEL_TABS.find((t) => t.id === (panel ?? "projects")) ?? PANEL_TABS[0];

  const totalPhotos = APPROVED_PHOTOGRAPHY.length;
  const activePhoto = totalPhotos > 0 ? APPROVED_PHOTOGRAPHY[photoIdx % totalPhotos] : null;

  return (
    <dialog
      ref={dialogRef}
      {...({ closedby: "any" } as Record<string, string>)}
      aria-labelledby="studio-panel-title"
      className="studio-dialog"
    >
      <div className="studio-dialog__header">
        <div>
          <p className="studio-dialog__kicker">{activeMeta.sourceObject}</p>
          <h1 id="studio-panel-title" className="studio-dialog__title">
            {activeMeta.id === "projects" && "Workstation · Selected Projects"}
            {activeMeta.id === "photography" && "Camera · Photography Gallery"}
            {activeMeta.id === "skills" && "Bookshelf · Confirmed Skills"}
            {activeMeta.id === "about" && "Studio · About Pearlin Dadhania"}
          </h1>
        </div>
        <button
          type="button"
          onClick={onClose}
          autoFocus
          className="studio-dialog__close"
          aria-label="Close studio panel"
        >
          Close
        </button>
      </div>

      <nav className="studio-dialog__tabs" aria-label="Studio panel sections">
        {PANEL_TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => onSelectPanel(tab.id)}
            aria-current={panel === tab.id ? "page" : undefined}
            className="studio-dialog__tab"
          >
            {tab.label}
          </button>
        ))}
      </nav>

      {/* 1. PROJECTS PANEL */}
      {panel === "projects" && (
        <div className="studio-dialog__section">
          <p className="studio-dialog__lead">
            Verified frontend &amp; UI/UX builds with explicit team contributions
            and confirmed repository links.
          </p>
          <ul className="studio-projects-list">
            {VERIFIED_PROJECTS.map((project, idx) => (
              <li key={project.slug} className="studio-project-card">
                <div className="studio-project-card__head">
                  <div className="studio-project-card__title-group">
                    <span className="studio-project-card__index">
                      {String(idx + 1).padStart(2, "0")}
                    </span>
                    <h2 className="studio-project-card__title">
                      {project.title}
                    </h2>
                  </div>
                  <span className="studio-project-card__role">{project.role}</span>
                </div>

                <p className="studio-project-card__summary">{project.summary}</p>

                <div className="studio-tech-row" aria-label="Confirmed scope and focus">
                  {project.stack.map((tech) => (
                    <span key={tech} className="studio-tech-pill">
                      {tech}
                    </span>
                  ))}
                </div>

                <p className="studio-project-card__status">
                  {project.statusNote}
                </p>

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
      )}

      {/* 2. PHOTOGRAPHY GALLERY PANEL */}
      {panel === "photography" && (
        <div className="studio-dialog__section">
          {activePhoto ? (
            <div className="studio-gallery-view">
              <figure className="studio-gallery-figure">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={activePhoto.src}
                  alt={activePhoto.alt}
                  width={activePhoto.width}
                  height={activePhoto.height}
                  className="studio-gallery-img"
                />
                <figcaption className="studio-gallery-caption">
                  {activePhoto.caption}
                </figcaption>
              </figure>
              <div className="studio-gallery-controls">
                <button
                  type="button"
                  onClick={() =>
                    setPhotoIdx((i) => (i - 1 + totalPhotos) % totalPhotos)
                  }
                  className="room-btn room-btn--ghost"
                >
                  Previous photo
                </button>
                <span className="studio-gallery-counter">
                  {photoIdx + 1} / {totalPhotos}
                </span>
                <button
                  type="button"
                  onClick={() => setPhotoIdx((i) => (i + 1) % totalPhotos)}
                  className="room-btn room-btn--secondary"
                >
                  Next photo
                </button>
              </div>
            </div>
          ) : (
            <div className="studio-empty-state">
              <p className="studio-empty-state__badge">Gallery Ready · Awaiting Photos</p>
              <h2 className="studio-empty-state__title">
                No approved photography files added yet
              </h2>
              <p className="studio-dialog__lead">
                To display real photography here without stock stand-ins, place
                Pearlin’s curated WebP/AVIF shots in{" "}
                <code>public/photography/</code> and register them in{" "}
                <code>APPROVED_PHOTOGRAPHY</code> inside{" "}
                <code>src/data/site.ts</code>.
              </p>
              <div className="studio-gallery-controls" aria-label="Gallery navigation controls">
                <button
                  type="button"
                  disabled
                  className="room-btn room-btn--ghost"
                >
                  Previous photo
                </button>
                <span className="studio-gallery-counter">0 / 0</span>
                <button
                  type="button"
                  disabled
                  className="room-btn room-btn--ghost"
                >
                  Next photo
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 3. SKILLS PANEL */}
      {panel === "skills" && (
        <div className="studio-dialog__section">
          <p className="studio-dialog__lead">
            Confirmed tools and capabilities documented across the portfolio brief
            and live codebase.
          </p>
          <ul className="studio-projects-list">
            {CONFIRMED_SKILLS.map((group) => (
              <li key={group.category} className="studio-project-card">
                <h2 className="studio-project-card__title">{group.category}</h2>
                <div className="studio-tech-row studio-tech-row--skills">
                  {group.items.map((item) => (
                    <span key={item} className="studio-tech-pill">
                      {item}
                    </span>
                  ))}
                </div>
                <p className="studio-project-card__status">{group.note}</p>
              </li>
            ))}
          </ul>
          <p className="studio-resume-note">
            Résumé download: pending approved résumé PDF placement in{" "}
            <code>public/</code>.
          </p>
        </div>
      )}

      {/* 4. ABOUT PANEL */}
      {panel === "about" && (
        <div className="studio-dialog__section">
          <div className="studio-project-card">
            <p className="studio-dialog__kicker">{PEARLIN_ABOUT.education}</p>
            <h2 className="studio-project-card__title">{PEARLIN_ABOUT.name}</h2>
            <p className="studio-project-card__role">{PEARLIN_ABOUT.role}</p>
            <p className="studio-project-card__summary studio-about-copy">
              {PEARLIN_ABOUT.summary}
            </p>
            <div className="studio-project-card__links">
              {SITE_META.confirmedLinks.map((link) => (
                <a
                  key={link.label}
                  href={link.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="profile-link"
                >
                  {link.label}
                </a>
              ))}
            </div>
          </div>
        </div>
      )}
    </dialog>
  );
}
